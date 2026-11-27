import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useMapsLibrary } from '@vis.gl/react-google-maps';
import { Loader2, LocateFixed, MapPin, Search, X } from 'lucide-react';
import {
  POPULAR_NEIGHBORHOODS,
  searchNeighborhoods,
  type SearchSuggestion,
} from '../lib/locationService';
import { getLocationStrings } from '../lib/localizedAdvisories';
import type { LanguageCode, UserLocation } from '../types/usiru';

interface LocationSearchSheetProps {
  open: boolean;
  onClose: () => void;
  currentLocation: UserLocation;
  detectingGps: boolean;
  onDetectGps: () => void;
  onSelectLocation: (loc: UserLocation) => void;
  mapsReady: boolean;
  language: LanguageCode;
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

// Inner component rendered only inside <APIProvider> when Maps key is loaded
const GooglePlacesAutocompleteBody: React.FC<{
  query: string;
  currentLocation: UserLocation;
  language: LanguageCode;
  onSelectLocation: (loc: UserLocation) => void;
  onClearAndClose: () => void;
}> = ({ query, currentLocation, language, onSelectLocation, onClearAndClose }) => {
  const locText = getLocationStrings(language);
  const placesLib = useMapsLibrary('places');
  const sessionTokenRef = useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const [suggestions, setSuggestions] = useState<google.maps.places.AutocompleteSuggestion[]>([]);
  const [searching, setSearching] = useState(false);
  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const [searchedOnce, setSearchedOnce] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const resetSession = useCallback(() => {
    sessionTokenRef.current = null;
    setSuggestions([]);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (!placesLib || trimmed.length < 2) {
      setSuggestions([]);
      setSearchedOnce(false);
      setErrorMsg(null);
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setSearching(true);
      setErrorMsg(null);
      try {
        const { AutocompleteSessionToken, AutocompleteSuggestion } = placesLib;
        if (!sessionTokenRef.current) {
          sessionTokenRef.current = new AutocompleteSessionToken();
        }
        const request: google.maps.places.AutocompleteRequest = {
          input: trimmed,
          sessionToken: sessionTokenRef.current,
          origin: { lat: currentLocation.lat, lng: currentLocation.lon },
        };
        const res = await AutocompleteSuggestion.fetchAutocompleteSuggestions(request);
        if (!cancelled) {
          setSuggestions(res.suggestions || []);
          setSearchedOnce(true);
        }
      } catch (err) {
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        if (!cancelled) {
          setErrorMsg('Unable to load Google Places suggestions right now.');
          setSuggestions([]);
        }
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 240);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [placesLib, query, currentLocation.lat, currentLocation.lon]);

  const handleSelectPrediction = async (
    suggestion: google.maps.places.AutocompleteSuggestion,
    idx: number,
  ) => {
    if (!suggestion.placePrediction) return;
    const key = suggestion.placePrediction.placeId || String(idx);
    setResolvingId(key);
    try {
      // Modern Places API (New): toPlace() -> fetchFields() -> resetSession()
      const place = suggestion.placePrediction.toPlace();
      await place.fetchFields({
        fields: ['displayName', 'formattedAddress', 'location'],
      });
      const loc = place.location;
      if (loc) {
        const displayName =
          place.formattedAddress ||
          place.displayName ||
          suggestion.placePrediction.text.text;
        const primaryLabel =
          suggestion.placePrediction.mainText?.text ||
          place.displayName ||
          displayName.split(',')[0];
        const secondaryLabel = suggestion.placePrediction.secondaryText?.text?.split(',')[0]?.trim();
        const conciseName =
          secondaryLabel && secondaryLabel.toLowerCase() !== primaryLabel.toLowerCase()
            ? `${primaryLabel}, ${secondaryLabel}`
            : primaryLabel;

        onSelectLocation({
          name: conciseName,
          displayName,
          lat: loc.lat(),
          lon: loc.lng(),
          source: 'search',
        });
        resetSession();
        onClearAndClose();
      }
    } catch (err) {
      if (isQuotaError(err)) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
      }
      setErrorMsg('Could not resolve place coordinates. Please try another selection.');
    } finally {
      setResolvingId(null);
    }
  };

  if (query.trim().length < 2) {
    return (
      <>
        <div style={{ color: 'var(--text-muted)' }} className="text-xs font-medium px-1 pb-1">
          {locText.quickPick}
        </div>
        {POPULAR_NEIGHBORHOODS.map((loc) => (
          <button
            key={loc.name}
            type="button"
            onClick={() => {
              onSelectLocation(loc);
              onClearAndClose();
            }}
            style={{
              backgroundColor: 'var(--bg-card-subtle)',
              borderColor: 'var(--border-subtle)',
            }}
            className="w-full min-h-[54px] flex items-center gap-3 rounded-2xl border px-3.5 py-2.5 text-left transition-transform active:scale-[0.99]"
          >
            <MapPin className="w-4 h-4 shrink-0" style={{ color: 'var(--text-muted)' }} />
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold truncate">{loc.name}</div>
              <div style={{ color: 'var(--text-muted)' }} className="text-xs truncate">
                {loc.displayName}
              </div>
            </div>
          </button>
        ))}
      </>
    );
  }

  return (
    <>
      {searching && (
        <div
          style={{ color: 'var(--text-muted)' }}
          className="flex items-center justify-center gap-2 py-8 text-xs"
        >
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>{locText.searching}</span>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-500">
          {errorMsg}
        </div>
      )}

      {!searching && suggestions.length > 0 && (
        <>
          <div style={{ color: 'var(--text-muted)' }} className="text-xs font-medium px-1 pb-1">
            {locText.suggestions}
          </div>
          {suggestions.map((suggestion, idx) => {
            const pred = suggestion.placePrediction;
            if (!pred) return null;
            const itemKey = pred.placeId || String(idx);
            const isResolving = resolvingId === itemKey;
            return (
              <button
                key={itemKey}
                type="button"
                disabled={Boolean(resolvingId)}
                onClick={() => handleSelectPrediction(suggestion, idx)}
                style={{
                  backgroundColor: 'var(--bg-card-subtle)',
                  borderColor: 'var(--border-subtle)',
                }}
                className="w-full min-h-[56px] flex items-center gap-3 rounded-2xl border px-3.5 py-2.5 text-left transition-transform active:scale-[0.99] disabled:opacity-60"
              >
                {isResolving ? (
                  <Loader2 className="w-4 h-4 shrink-0 animate-spin" style={{ color: 'var(--accent)' }} />
                ) : (
                  <MapPin className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
                )}
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold truncate">
                    {pred.mainText?.text || pred.text.text}
                  </div>
                  {pred.secondaryText?.text && (
                    <div style={{ color: 'var(--text-muted)' }} className="text-xs truncate">
                      {pred.secondaryText.text}
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </>
      )}

      {!searching && searchedOnce && suggestions.length === 0 && !errorMsg && (
        <div
          style={{ color: 'var(--text-muted)' }}
          className="py-8 text-center text-xs leading-relaxed"
        >
          No matching place found for &ldquo;{query}&rdquo;. Try a street, landmark, or neighborhood like{' '}
          <strong>Bellandur, Bengaluru</strong>.
        </div>
      )}
    </>
  );
};

// Fallback search list when Maps SDK is still initializing
const FallbackAutocompleteBody: React.FC<{
  query: string;
  onSelectLocation: (loc: UserLocation) => void;
  onClearAndClose: () => void;
}> = ({ query, onSelectLocation, onClearAndClose }) => {
  const [results, setResults] = useState<SearchSuggestion[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setSearching(true);
      const hits = await searchNeighborhoods(trimmed);
      if (!cancelled) {
        setResults(hits);
        setSearching(false);
      }
    }, 300);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query]);

  if (query.trim().length < 2) {
    return (
      <>
        <div style={{ color: 'var(--text-muted)' }} className="text-xs font-medium px-1 pb-1">
          Quick-Pick Neighborhoods
        </div>
        {POPULAR_NEIGHBORHOODS.map((loc) => (
          <button
            key={loc.name}
            type="button"
            onClick={() => {
              onSelectLocation(loc);
              onClearAndClose();
            }}
            style={{
              backgroundColor: 'var(--bg-card-subtle)',
              borderColor: 'var(--border-subtle)',
            }}
            className="w-full min-h-[54px] flex items-center gap-3 rounded-2xl border px-3.5 py-2.5 text-left"
          >
            <MapPin className="w-4 h-4 shrink-0" style={{ color: 'var(--text-muted)' }} />
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold truncate">{loc.name}</div>
              <div style={{ color: 'var(--text-muted)' }} className="text-xs truncate">
                {loc.displayName}
              </div>
            </div>
          </button>
        ))}
      </>
    );
  }

  return (
    <>
      {searching && (
        <div
          style={{ color: 'var(--text-muted)' }}
          className="flex items-center justify-center gap-2 py-8 text-xs"
        >
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Searching neighborhoods...</span>
        </div>
      )}
      {!searching &&
        results.map((item, idx) => (
          <button
            key={`${item.lat}-${item.lon}-${idx}`}
            type="button"
            onClick={() => {
              onSelectLocation({
                name: item.name,
                displayName: item.displayName,
                lat: item.lat,
                lon: item.lon,
                source: 'search',
              });
              onClearAndClose();
            }}
            style={{
              backgroundColor: 'var(--bg-card-subtle)',
              borderColor: 'var(--border-subtle)',
            }}
            className="w-full min-h-[56px] flex items-center gap-3 rounded-2xl border px-3.5 py-2.5 text-left"
          >
            <MapPin className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} />
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold truncate">{item.name}</div>
              <div style={{ color: 'var(--text-muted)' }} className="text-xs truncate">
                {item.displayName}
              </div>
            </div>
          </button>
        ))}
    </>
  );
};

export const LocationSearchSheet: React.FC<LocationSearchSheetProps> = ({
  open,
  onClose,
  currentLocation,
  detectingGps,
  onDetectGps,
  onSelectLocation,
  mapsReady,
  language,
}) => {
  const locText = getLocationStrings(language);
  const [query, setQuery] = useState('');
  const [submittingDirect, setSubmittingDirect] = useState(false);
  const [directError, setDirectError] = useState<string | null>(null);

  if (!open) return null;

  const handleClearAndClose = () => {
    setQuery('');
    setDirectError(null);
    onClose();
  };

  // Allow pressing Enter or tapping Go to directly resolve any typed neighborhood/city
  const handleDirectSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed.length < 2 || submittingDirect) return;

    setSubmittingDirect(true);
    setDirectError(null);
    try {
      const hits = await searchNeighborhoods(trimmed);
      if (hits.length > 0) {
        const first = hits[0];
        onSelectLocation({
          name: first.name,
          displayName: first.displayName,
          lat: first.lat,
          lon: first.lon,
          source: 'search',
        });
        handleClearAndClose();
      } else {
        setDirectError(locText.noResults);
      }
    } catch {
      setDirectError(locText.noResults);
    } finally {
      setSubmittingDirect(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-subtle)',
          color: 'var(--text-primary)',
        }}
        className="w-full max-w-md max-h-[84vh] flex flex-col rounded-t-3xl border-t px-5 pt-3 pb-6 shadow-2xl"
      >
        {/* Drag handle */}
        <div
          style={{ backgroundColor: 'var(--border-strong)' }}
          className="mx-auto mb-4 h-1.5 w-10 rounded-full shrink-0"
        />

        <div className="flex items-center justify-between mb-3 shrink-0">
          <div>
            <h2 className="text-base font-bold font-display">{locText.title}</h2>
            <p style={{ color: 'var(--text-muted)' }} className="text-xs mt-0.5">
              {mapsReady ? locText.subtitleMaps : locText.subtitleFallback}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{ backgroundColor: 'var(--bg-card-subtle)', color: 'var(--text-secondary)' }}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full"
            aria-label="Close location search"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Autocomplete input + Enter/Go submit */}
        <form
          onSubmit={handleDirectSearchSubmit}
          style={{
            backgroundColor: 'var(--bg-input)',
            borderColor: 'var(--border-strong)',
          }}
          className="flex items-center gap-2 rounded-2xl border px-3 min-h-[48px] mb-2.5 shrink-0"
        >
          <Search className="w-4 h-4 shrink-0" style={{ color: 'var(--text-muted)' }} />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              if (directError) setDirectError(null);
            }}
            placeholder={locText.placeholder}
            autoFocus
            className="w-full bg-transparent text-sm outline-none placeholder:opacity-60"
            style={{ color: 'var(--text-primary)' }}
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setDirectError(null);
              }}
              className="p-1 rounded-full"
              aria-label="Clear search query"
            >
              <X className="w-3.5 h-3.5" style={{ color: 'var(--text-muted)' }} />
            </button>
          )}
          {query.trim().length >= 2 && (
            <button
              type="submit"
              disabled={submittingDirect}
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--accent-fg)',
              }}
              className="min-h-[32px] px-2.5 rounded-xl text-xs font-bold shrink-0 inline-flex items-center gap-1 disabled:opacity-50"
            >
              {submittingDirect ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : locText.go}
            </button>
          )}
        </form>

        {directError && (
          <div className="mb-2.5 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-xs text-amber-500 shrink-0">
            {directError}
          </div>
        )}

        {/* Use Live GPS button */}
        <button
          type="button"
          disabled={detectingGps}
          onClick={() => {
            onDetectGps();
            onClose();
          }}
          style={{
            backgroundColor: 'var(--accent-soft)',
            borderColor: 'var(--border-strong)',
            color: 'var(--text-primary)',
          }}
          className="w-full min-h-[48px] flex items-center justify-between rounded-2xl border px-4 py-2.5 mb-4 text-sm font-semibold shrink-0 transition-transform active:scale-[0.99]"
        >
          <span className="flex items-center gap-2.5">
            {detectingGps ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <LocateFixed className="w-4 h-4" style={{ color: 'var(--tl-safe)' }} />
            )}
            <span>{locText.useGps}</span>
          </span>
          <span
            style={{ color: 'var(--text-muted)' }}
            className="text-xs font-normal truncate max-w-[135px]"
          >
            {currentLocation.name}
          </span>
        </button>

        {/* Suggestions List */}
        <div className="overflow-y-auto flex-1 space-y-1.5 pr-0.5">
          {mapsReady ? (
            <GooglePlacesAutocompleteBody
              query={query}
              currentLocation={currentLocation}
              language={language}
              onSelectLocation={onSelectLocation}
              onClearAndClose={handleClearAndClose}
            />
          ) : (
            <FallbackAutocompleteBody
              query={query}
              onSelectLocation={onSelectLocation}
              onClearAndClose={handleClearAndClose}
            />
          )}
        </div>
      </div>
    </div>
  );
};
