import React, { useEffect, useRef, useState } from 'react';
import {
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { Accessibility, Clock, ExternalLink, Loader2, Navigation } from 'lucide-react';
import { getMapStrings, localizePlaceHours, localizePlaceType } from '../lib/localizedAdvisories';
import type { ColorMode, LanguageCode, RoleId, RouteStop, UserLocation } from '../types/usiru';

export interface CleanAirPlace {
  id: string;
  name: string;
  typeLabel: string;
  address: string;
  lat: number;
  lng: number;
  isOpenNow?: boolean;
  todayHours?: string;
  wheelchairAccessible?: boolean;
  googleMapsURI?: string;
}

interface ComputedRouteSummary {
  index: number;
  label: string;
  distanceKm: string;
  durationMin: number;
  isQuieter: boolean;
}

function isQuotaError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes('OVER_QUERY_LIMIT') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('QuotaExceeded') ||
    msg.includes('429')
  );
}

// Anchored AdvancedMarker + InfoWindow for a verified Google Place
const CleanPlaceMarker: React.FC<{
  place: CleanAirPlace;
  selected: boolean;
  language: LanguageCode;
  onSelect: () => void;
  onClose: () => void;
}> = ({ place, selected, language, onSelect, onClose }) => {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const m = getMapStrings(language);
  const localizedType = localizePlaceType(place.typeLabel, language);
  const localizedHours = localizePlaceHours(place.todayHours, language);

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat: place.lat, lng: place.lng }}
        title={place.name}
        onClick={onSelect}
      >
        <Pin
          background={selected ? '#059669' : '#10B981'}
          borderColor="#064E3B"
          glyphColor="#FFFFFF"
          scale={selected ? 1.18 : 0.96}
        />
      </AdvancedMarker>
      {selected && marker && (
        <InfoWindow anchor={marker} maxWidth={230} onCloseClick={onClose}>
          <div className="text-slate-900 text-xs space-y-1 p-0.5">
            <div className="font-bold leading-snug">{place.name}</div>
            <div className="text-[11px] text-slate-600">{localizedType}</div>
            {localizedHours && (
              <div className="text-[11px] text-slate-700">{localizedHours}</div>
            )}
            {place.wheelchairAccessible && (
              <div className="text-[11px] font-medium text-emerald-700">
                {m.wheelchairEntrance}
              </div>
            )}
            {place.googleMapsURI && (
              <a
                href={place.googleMapsURI}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 underline pt-0.5"
              >
                {m.openInMaps}
              </a>
            )}
          </div>
        </InfoWindow>
      )}
    </>
  );
};

// Modern Routes API overlay comparing Main Road vs. Quieter Alternate / Side Route
const RouteComparisonOverlay: React.FC<{
  origin: { lat: number; lng: number };
  destination: { lat: number; lng: number };
  travelMode: 'DRIVING' | 'WALKING' | 'TWO_WHEELER';
  selectedRouteIndex: number;
  onRoutesComputed: (summaries: ComputedRouteSummary[]) => void;
  onRouteError: (msg: string | null) => void;
}> = ({
  origin,
  destination,
  travelMode,
  selectedRouteIndex,
  onRoutesComputed,
  onRouteError,
}) => {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');
  const polylinesRef = useRef<google.maps.Polyline[]>([]);

  useEffect(() => {
    if (!map || !routesLib) return;
    let cancelled = false;

    const cleanupPolylines = () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };

    cleanupPolylines();
    onRouteError(null);

    const request = {
      origin,
      destination,
      travelMode,
      computeAlternativeRoutes: true,
      fields: ['path', 'distanceMeters', 'durationMillis', 'viewport', 'legs'],
    };

    // Modern Routes API JS SDK wrapper (bypasses CORS; replaces legacy DirectionsService)
    const RouteClass = (
      routesLib as unknown as {
        Route?: {
          computeRoutes: (req: unknown) => Promise<{
            routes?: Array<{
              distanceMeters?: number;
              durationMillis?: number;
              viewport?: google.maps.LatLngBounds;
              createPolylines: () => google.maps.Polyline[];
            }>;
          }>;
        };
      }
    ).Route;

    if (!RouteClass?.computeRoutes) {
      return cleanupPolylines;
    }

    RouteClass.computeRoutes(request)
      .then(({ routes }) => {
        if (cancelled) return;
        if (!routes || routes.length === 0) {
          onRoutesComputed([]);
          return;
        }

        const summaries: ComputedRouteSummary[] = [];
        const created: google.maps.Polyline[] = [];

        // Draw primary (main road) and alternate (quieter side corridor) polylines
        routes.slice(0, 2).forEach((route, idx) => {
          const isQuieter = routes.length > 1 ? idx === 1 : idx === 0;
          const isHighlighted = idx === Math.min(selectedRouteIndex, routes.length - 1);
          const routePolylines = route.createPolylines();
          routePolylines.forEach((poly) => {
            poly.setOptions({
              strokeColor: isQuieter ? '#10B981' : '#F59E0B',
              strokeWeight: isHighlighted ? 6 : 4,
              strokeOpacity: isHighlighted ? 0.95 : 0.55,
              zIndex: isHighlighted ? 10 : 5,
            });
            poly.setMap(map);
            created.push(poly);
          });

          summaries.push({
            index: idx,
            label:
              routes.length > 1
                ? idx === 0
                  ? 'MAIN'
                  : 'QUIETER'
                : 'RECOMMENDED',
            distanceKm: ((route.distanceMeters ?? 0) / 1000).toFixed(1),
            durationMin: Math.max(1, Math.round((route.durationMillis ?? 0) / 60000)),
            isQuieter,
          });
        });

        polylinesRef.current = created;
        onRoutesComputed(summaries);

        const activeRoute = routes[Math.min(selectedRouteIndex, routes.length - 1)] || routes[0];
        if (activeRoute.viewport) {
          map.fitBounds(activeRoute.viewport, 28);
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        onRouteError('ROUTE_ERROR');
        onRoutesComputed([]);
      });

    return () => {
      cancelled = true;
      cleanupPolylines();
    };
  }, [
    map,
    routesLib,
    origin.lat,
    origin.lng,
    destination.lat,
    destination.lng,
    travelMode,
    selectedRouteIndex,
    onRoutesComputed,
    onRouteError,
  ]);

  return null;
};

// Modern Places API (New) Nearby Search for real libraries & clean indoor civic spaces
const NearbyCleanPlacesLoader: React.FC<{
  center: { lat: number; lng: number };
  onPlacesLoaded: (places: CleanAirPlace[]) => void;
  onLoadingChange: (loading: boolean) => void;
}> = ({ center, onPlacesLoaded, onLoadingChange }) => {
  const placesLib = useMapsLibrary('places');

  useEffect(() => {
    if (!placesLib?.Place?.searchNearby) return;
    let cancelled = false;
    onLoadingChange(true);

    const dayIdx = new Date().getDay(); // 0=Sun..6=Sat; weekdayDescriptions is Mon..Sun
    const weekdayIndex = dayIdx === 0 ? 6 : dayIdx - 1;

    placesLib.Place.searchNearby({
      fields: [
        'id',
        'displayName',
        'formattedAddress',
        'location',
        'regularOpeningHours',
        'accessibilityOptions',
        'googleMapsURI',
        'primaryTypeDisplayName',
      ],
      locationRestriction: {
        center,
        radius: 3500,
      },
      includedPrimaryTypes: ['library', 'community_center', 'museum', 'shopping_mall'],
      maxResultCount: 6,
    })
      .then(({ places }: { places?: google.maps.places.Place[] }) => {
        if (cancelled) return;
        const mapped: CleanAirPlace[] = (places || [])
          .filter((p: google.maps.places.Place) => Boolean(p.location))
          .map((p: google.maps.places.Place) => {
            const loc = p.location!;
            const hoursDesc = p.regularOpeningHours?.weekdayDescriptions?.[weekdayIndex];
            const acc = p.accessibilityOptions as
              | { hasWheelchairAccessibleEntrance?: boolean }
              | undefined;
            return {
              id: p.id || `${loc.lat()}-${loc.lng()}`,
              name: p.displayName || 'Indoor Public Space',
              typeLabel: p.primaryTypeDisplayName || 'Indoor Civic Refuge',
              address: p.formattedAddress || '',
              lat: loc.lat(),
              lng: loc.lng(),
              todayHours: hoursDesc,
              wheelchairAccessible: Boolean(acc?.hasWheelchairAccessibleEntrance),
              googleMapsURI: p.googleMapsURI || undefined,
            };
          });
        onPlacesLoaded(mapped);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        onPlacesLoaded([]);
      })
      .finally(() => {
        if (!cancelled) onLoadingChange(false);
      });

    return () => {
      cancelled = true;
    };
  }, [placesLib, center.lat, center.lng, onPlacesLoaded, onLoadingChange]);

  return null;
};

interface UsiruInteractiveMapProps {
  mode: 'route' | 'clean-air';
  location: UserLocation;
  colorMode: ColorMode;
  activeRoles: RoleId[];
  routeStops?: RouteStop[];
  mapsReady: boolean;
  language: LanguageCode;
}

export const UsiruInteractiveMap: React.FC<UsiruInteractiveMapProps> = ({
  mode,
  location,
  colorMode,
  activeRoles,
  routeStops = [],
  mapsReady,
  language,
}) => {
  const m = getMapStrings(language);
  const [cleanPlaces, setCleanPlaces] = useState<CleanAirPlace[]>([]);
  const [loadingPlaces, setLoadingPlaces] = useState(false);
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);
  const [routeSummaries, setRouteSummaries] = useState<ComputedRouteSummary[]>([]);
  const [selectedRouteIndex, setSelectedRouteIndex] = useState<number>(1);
  const [routeError, setRouteError] = useState<string | null>(null);

  // Immediately clear stale places/routes whenever user switches neighborhood coordinates
  useEffect(() => {
    setCleanPlaces([]);
    setSelectedPlaceId(null);
    setRouteSummaries([]);
    setRouteError(null);
  }, [location.lat, location.lon]);

  const center = { lat: location.lat, lng: location.lon };

  // Determine route origin & destination for Plan B / School Run optimizer
  const routeOrigin =
    routeStops.length >= 2
      ? { lat: routeStops[0].lat, lng: routeStops[0].lon }
      : center;

  const fallbackDestPlace = cleanPlaces[0];
  const routeDestination =
    routeStops.length >= 2
      ? { lat: routeStops[1].lat, lng: routeStops[1].lon }
      : fallbackDestPlace
        ? { lat: fallbackDestPlace.lat, lng: fallbackDestPlace.lng }
        : { lat: location.lat + 0.018, lng: location.lon + 0.016 };

  const routeDestLabel =
    routeStops.length >= 2
      ? routeStops[1].name
      : fallbackDestPlace
        ? fallbackDestPlace.name
        : m.nearestCorridor;

  const travelMode: 'DRIVING' | 'WALKING' | 'TWO_WHEELER' = activeRoles.includes('walker')
    ? 'WALKING'
    : activeRoles.includes('bike')
      ? 'TWO_WHEELER'
      : 'DRIVING';

  const getRouteLabel = (raw: string) => {
    if (raw === 'MAIN') return m.mainCorridor;
    if (raw === 'QUIETER') return m.quieterSideRoute;
    return m.recommendedCorridor;
  };

  if (!mapsReady) {
    return (
      <div
        style={{
          backgroundColor: 'var(--bg-card-subtle)',
          borderColor: 'var(--border-subtle)',
          color: 'var(--text-muted)',
        }}
        className="h-44 rounded-2xl border flex flex-col items-center justify-center gap-2 text-xs px-4 text-center"
      >
        <Loader2 className="w-4 h-4 animate-spin" />
        <span>{m.initializing}</span>
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {/* Compact Interactive Google Map (explicit height required by CF2) */}
      <div
        style={{ borderColor: 'var(--border-strong)' }}
        className="relative w-full h-[210px] rounded-2xl overflow-hidden border"
      >
        <GoogleMap
          key={`${mode}-${location.lat.toFixed(4)}-${location.lon.toFixed(4)}`}
          mapId="DEMO_MAP_ID"
          defaultCenter={center}
          defaultZoom={mode === 'route' ? 13 : 14}
          colorScheme={colorMode === 'dark' ? 'DARK' : 'LIGHT'}
          gestureHandling="greedy"
          disableDefaultUI={true}
          zoomControl={true}
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
          style={{ width: '100%', height: '100%' }}
        >
          {/* Current Neighborhood Origin Pin */}
          <AdvancedMarker position={routeOrigin} title={location.name}>
            <Pin background="#D3380C" borderColor="#7C2D12" glyphColor="#FFFFFF" scale={0.92} />
          </AdvancedMarker>

          {/* Load real nearby indoor places for clean-air map and route fallback destination */}
          <NearbyCleanPlacesLoader
            center={center}
            onPlacesLoaded={setCleanPlaces}
            onLoadingChange={setLoadingPlaces}
          />

          {/* Mode A: Plan B & Route Optimizer polylines */}
          {mode === 'route' && (
            <>
              <AdvancedMarker position={routeDestination} title={routeDestLabel}>
                <Pin background="#10B981" borderColor="#065F46" glyphColor="#FFFFFF" scale={0.95} />
              </AdvancedMarker>
              <RouteComparisonOverlay
                origin={routeOrigin}
                destination={routeDestination}
                travelMode={travelMode}
                selectedRouteIndex={selectedRouteIndex}
                onRoutesComputed={setRouteSummaries}
                onRouteError={setRouteError}
              />
            </>
          )}

          {/* Mode B: Community Clean-Air Map verified indoor public space markers */}
          {mode === 'clean-air' &&
            cleanPlaces.map((place) => (
              <CleanPlaceMarker
                key={place.id}
                place={place}
                selected={selectedPlaceId === place.id}
                language={language}
                onSelect={() => setSelectedPlaceId(place.id)}
                onClose={() => setSelectedPlaceId(null)}
              />
            ))}
        </GoogleMap>
      </div>

      {/* Mode A Footer: Route Comparison Toggle Chips */}
      {mode === 'route' && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px]" style={{ color: 'var(--text-muted)' }}>
            <span className="inline-flex items-center gap-1 truncate">
              <Navigation className="w-3 h-3 shrink-0" />
              <span className="truncate">
                {m.toLabel}: <strong style={{ color: 'var(--text-primary)' }}>{routeDestLabel}</strong>
              </span>
            </span>
            <span className="font-mono-tabular shrink-0">{travelMode.replace('_', ' ')}</span>
          </div>

          {routeSummaries.length > 0 && (
            <div className="grid grid-cols-2 gap-1.5">
              {routeSummaries.map((r) => {
                const active = r.index === Math.min(selectedRouteIndex, routeSummaries.length - 1);
                const routeColor = r.isQuieter ? 'var(--tl-safe)' : 'var(--tl-caution)';
                return (
                  <button
                    key={r.index}
                    type="button"
                    onClick={() => setSelectedRouteIndex(r.index)}
                    style={{
                      backgroundColor: active ? 'var(--bg-card-subtle)' : 'transparent',
                      borderColor: active ? routeColor : 'var(--border-subtle)',
                    }}
                    className="min-h-[46px] rounded-xl border px-2.5 py-1.5 text-left transition-colors"
                  >
                    <div className="flex items-center gap-1.5">
                      <span
                        style={{ backgroundColor: routeColor }}
                        className="w-2 h-2 rounded-full shrink-0"
                      />
                      <span className="text-[11px] font-bold truncate">{getRouteLabel(r.label)}</span>
                    </div>
                    <div
                      style={{ color: 'var(--text-muted)' }}
                      className="text-[11px] font-mono-tabular mt-0.5"
                    >
                      {r.durationMin} {m.minUnit} · {r.distanceKm} {m.kmUnit}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {routeError && (
            <div style={{ color: 'var(--text-muted)' }} className="text-[11px]">
              {m.routeError}
            </div>
          )}
        </div>
      )}

      {/* Mode B Footer: Verified Nearby Clean Indoor Spaces with Live Hours & Accessibility */}
      {mode === 'clean-air' && (
        <div className="space-y-1.5">
          {loadingPlaces && (
            <div
              style={{ color: 'var(--text-muted)' }}
              className="flex items-center gap-2 text-xs py-1"
            >
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>{m.findingPlaces}</span>
            </div>
          )}

          {!loadingPlaces && cleanPlaces.length > 0 && (
            <div className="space-y-1.5">
              {cleanPlaces.slice(0, 4).map((place) => {
                const isSelected = selectedPlaceId === place.id;
                const localizedType = localizePlaceType(place.typeLabel, language);
                const localizedHours = localizePlaceHours(place.todayHours, language);
                return (
                  <div
                    key={place.id}
                    onClick={() => setSelectedPlaceId(place.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') setSelectedPlaceId(place.id);
                    }}
                    style={{
                      backgroundColor: isSelected ? 'var(--tl-safe-soft)' : 'var(--bg-card-subtle)',
                      borderColor: isSelected ? 'var(--tl-safe-border)' : 'var(--border-subtle)',
                    }}
                    className="rounded-2xl border px-3 py-2.5 cursor-pointer transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">{place.name}</div>
                        <div style={{ color: 'var(--text-muted)' }} className="text-[11px] truncate">
                          {localizedType}
                          {place.address ? ` · ${place.address}` : ''}
                        </div>
                      </div>
                      {place.googleMapsURI && (
                        <a
                          href={place.googleMapsURI}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          style={{ color: 'var(--accent)' }}
                          className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg shrink-0"
                          aria-label={`${m.openInMaps}: ${place.name}`}
                          title={m.openInMaps}
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>

                    <div
                      style={{ color: 'var(--text-secondary)' }}
                      className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]"
                    >
                      {localizedHours && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3 shrink-0" style={{ color: 'var(--tl-safe)' }} />
                          <span className="truncate max-w-[215px]">
                            {m.hoursLabel}: {localizedHours}
                          </span>
                        </span>
                      )}
                      {place.wheelchairAccessible && (
                        <span
                          className="inline-flex items-center gap-1 font-medium"
                          style={{ color: 'var(--tl-safe)' }}
                        >
                          <Accessibility className="w-3 h-3 shrink-0" />
                          <span>{m.wheelchairAccessible}</span>
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
