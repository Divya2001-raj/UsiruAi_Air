import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import {
  Activity,
  ChevronDown,
  CloudLightning,
  Compass,
  Droplets,
  HeartPulse,
  Loader2,
  Moon,
  Palette,
  ReceiptText,
  RefreshCw,
  Sun,
  Wind,
} from 'lucide-react';
import { AgentPlannerSection } from './components/AgentPlannerSection';
import { ExposureRecapTab } from './components/ExposureRecapTab';
import { ForecastWhatIfTab } from './components/ForecastWhatIfTab';
import { GearAndDriverAdvisor } from './components/GearAndDriverAdvisor';
import { LiveVoiceModal } from './components/LiveVoiceModal';
import { LocationSearchSheet } from './components/LocationSearchSheet';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { ThemeSwitcherSheet } from './components/ThemeSwitcherSheet';
import { TrafficLightBadge } from './components/TrafficLightBadge';
import { UsiruLogoBadge } from './components/UsiruLogoBadge';
import {
  buildSimulatedSevereTelemetry,
  getTrafficMeta,
  getTrafficStatus,
  ROLE_OPTIONS,
} from './lib/aqiUtils';
import { LANGUAGES, t } from './lib/i18n';
import {
  computeLocalizedDriverAdvisories,
  computeLocalizedGearAdvisor,
  describeWeatherLocalized,
  getDustLevelWord,
  getHeroStrings,
  getPollutionBand,
  getUvLevelWord,
} from './lib/localizedAdvisories';
import {
  DEFAULT_FALLBACK_LOCATION,
  detectBestLocation,
  fetchAirAndWeather,
} from './lib/locationService';
import type {
  AgentPlan,
  AppTab,
  ColorMode,
  GroundingSource,
  LanguageCode,
  MapsGroundingPlace,
  RoleId,
  RouteStop,
  TelemetryData,
  ThemeId,
  UserLocation,
  WhatIfState,
} from './types/usiru';

const THEME_META_COLORS: Record<ThemeId, { dark: string; light: string }> = {
  obsidian: { dark: '#09090B', light: '#FAFAFA' },
  forest: { dark: '#07120E', light: '#F3F7F5' },
  autumn: { dark: '#120D0A', light: '#FAF6F2' },
  nordic: { dark: '#080E1A', light: '#F4F8FB' },
  solar: { dark: '#11100D', light: '#FDFBF7' },
};

const FALLBACK_INITIAL_TELEMETRY: TelemetryData = {
  fetchedAt: new Date().toISOString(),
  current: {
    aqi: 74,
    pm25: 22.4,
    pm10: 41.0,
    no2: 18.2,
    temperature: 27.2,
    precipitation: 0,
    rain: 0,
    precipitationProbability: 20,
    windSpeed: 12.6,
    uvIndex: 5.4,
    visibility: 8.5,
    weatherCode: 2,
  },
  hourly: Array.from({ length: 24 }, (_, i) => {
    const h = (new Date().getHours() + i) % 24;
    const ampm = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 === 0 ? 12 : h % 12;
    const aqi = h >= 12 && h <= 15 ? 46 : h >= 7 && h <= 10 ? 96 : 72;
    return {
      time: new Date(Date.now() + i * 3600_000).toISOString(),
      hourLabel: `${h12} ${ampm}`,
      aqi,
      pm25: Number((aqi * 0.31).toFixed(1)),
      temp: h >= 12 && h <= 16 ? 29 : 23,
      precipProb: h >= 16 && h <= 19 ? 45 : 15,
      uvIndex: h >= 11 && h <= 15 ? 6.5 : 0.8,
      windSpeed: 12,
    };
  }),
  safestWindow: {
    hourLabel: '2 PM',
    endHourLabel: '3 PM',
    time: '',
    aqi: 46,
  },
  peakHour: {
    hourLabel: '9 AM',
    aqi: 96,
  },
};

function loadStored<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('planner');
  const [theme, setTheme] = useState<ThemeId>(() => loadStored<ThemeId>('usiru_theme', 'obsidian'));
  const [colorMode, setColorMode] = useState<ColorMode>(() =>
    loadStored<ColorMode>('usiru_mode', 'dark'),
  );
  const [language, setLanguage] = useState<LanguageCode>(() =>
    loadStored<LanguageCode>('usiru_lang', 'en-IN'),
  );
  const [themeSheetOpen, setThemeSheetOpen] = useState(false);
  const [locationSheetOpen, setLocationSheetOpen] = useState(false);
  const [liveVoiceOpen, setLiveVoiceOpen] = useState(false);

  // Google Maps API key & Demo Key quota banner state
  const [mapsApiKey, setMapsApiKey] = useState<string>(
    () => (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) || '',
  );
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  const [location, setLocation] = useState<UserLocation>(() =>
    loadStored<UserLocation>('usiru_location', DEFAULT_FALLBACK_LOCATION),
  );
  const [liveTelemetry, setLiveTelemetry] = useState<TelemetryData>(() =>
    loadStored<TelemetryData>('usiru_telemetry', FALLBACK_INITIAL_TELEMETRY),
  );
  const [simulatedMode, setSimulatedMode] = useState(false);
  const [detectingGps, setDetectingGps] = useState(false);
  const [loadingTelemetry, setLoadingTelemetry] = useState(false);
  const [telemetryError, setTelemetryError] = useState<string | null>(null);

  const [activeRoles, setActiveRoles] = useState<RoleId[]>(() =>
    loadStored<RoleId[]>('usiru_roles', ['bike', 'noPurifier']),
  );
  const [asthmaCareNote, setAsthmaCareNote] = useState<string>(() =>
    loadStored<string>(
      'usiru_asthma_note',
      'Keep reliever inhaler handy; avoid outdoor exertion above AQI 150',
    ),
  );
  const [equippedGearIds, setEquippedGearIds] = useState<string[]>(['mask']);

  const [whatIf, setWhatIf] = useState<WhatIfState>({
    switchBikeToMetro: false,
    usePlanBIndoors: false,
    acRecirculateMode: true,
    wearN95Mask: true,
    shiftToSafestWindow: false,
  });

  const [agentPlan, setAgentPlan] = useState<AgentPlan | null>(null);
  const [groundingSources, setGroundingSources] = useState<GroundingSource[]>([]);
  const [mapsPlaces, setMapsPlaces] = useState<MapsGroundingPlace[]>([]);
  const [routeStops, setRouteStops] = useState<RouteStop[]>([]);

  const telemetrySeqRef = useRef<number>(0);
  const prevLanguageRef = useRef<LanguageCode>(language);

  // Fetch public Google Maps browser key from backend config if not injected into Vite env
  useEffect(() => {
    if (mapsApiKey) return;
    let cancelled = false;
    fetch('/api/maps-config')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { apiKey?: string } | null) => {
        if (!cancelled && data?.apiKey) {
          setMapsApiKey(data.apiKey);
        }
      })
      .catch(() => {
        // ignore
      });
    return () => {
      cancelled = true;
    };
  }, [mapsApiKey]);

  // Listen to global Google Maps quota-exceeded events (Tier 1 & Tier 2)
  useEffect(() => {
    const onQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  // Sync theme and light/dark mode to <html> and Android PWA status bar theme-color
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    if (colorMode === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', THEME_META_COLORS[theme][colorMode]);
    }

    try {
      localStorage.setItem('usiru_theme', JSON.stringify(theme));
      localStorage.setItem('usiru_mode', JSON.stringify(colorMode));
    } catch {
      // ignore storage quota errors
    }
  }, [theme, colorMode]);

  useEffect(() => {
    document.documentElement.lang = language;
    try {
      localStorage.setItem('usiru_lang', JSON.stringify(language));
    } catch {
      // ignore
    }
    // Clear stale Gemini plans when switching languages (AgentPlannerSection auto-regenerates active prompts)
    if (prevLanguageRef.current !== language) {
      prevLanguageRef.current = language;
      setAgentPlan(null);
      setGroundingSources([]);
      setMapsPlaces([]);
    }
  }, [language]);

  useEffect(() => {
    try {
      localStorage.setItem('usiru_roles', JSON.stringify(activeRoles));
      localStorage.setItem('usiru_asthma_note', JSON.stringify(asthmaCareNote));
    } catch {
      // ignore
    }
  }, [activeRoles, asthmaCareNote]);

  const loadTelemetryForCoords = useCallback(async (lat: number, lon: number) => {
    const seq = ++telemetrySeqRef.current;
    setLoadingTelemetry(true);
    setTelemetryError(null);
    try {
      const data = await fetchAirAndWeather(lat, lon);
      if (seq !== telemetrySeqRef.current) return;
      setLiveTelemetry(data);
      try {
        localStorage.setItem('usiru_telemetry', JSON.stringify(data));
      } catch {
        // ignore
      }
    } catch (err) {
      if (seq !== telemetrySeqRef.current) return;
      setTelemetryError(err instanceof Error ? err.message : 'Unable to refresh live air quality.');
    } finally {
      if (seq === telemetrySeqRef.current) {
        setLoadingTelemetry(false);
      }
    }
  }, []);

  const handleDetectGps = useCallback(async () => {
    setDetectingGps(true);
    setSimulatedMode(false);
    setRouteStops([]);
    setAgentPlan(null);
    setGroundingSources([]);
    setMapsPlaces([]);
    try {
      const detected = await detectBestLocation();
      setLocation(detected);
      try {
        localStorage.setItem('usiru_location', JSON.stringify(detected));
      } catch {
        // ignore
      }
      await loadTelemetryForCoords(detected.lat, detected.lon);
    } finally {
      setDetectingGps(false);
    }
  }, [loadTelemetryForCoords]);

  // Initial automatic GPS -> IP -> Live Open-Meteo load on mount
  useEffect(() => {
    handleDetectGps();
  }, [handleDetectGps]);

  const handleSelectLocation = useCallback(
    async (loc: UserLocation) => {
      setSimulatedMode(false);
      setLocation(loc);
      setRouteStops([]);
      setAgentPlan(null);
      setGroundingSources([]);
      setMapsPlaces([]);
      try {
        localStorage.setItem('usiru_location', JSON.stringify(loc));
      } catch {
        // ignore
      }
      await loadTelemetryForCoords(loc.lat, loc.lon);
    },
    [loadTelemetryForCoords],
  );

  // Active telemetry (either real-time Open-Meteo or Simulated Severe Smog 360 + Rain)
  const activeTelemetry = useMemo(
    () => (simulatedMode ? buildSimulatedSevereTelemetry(liveTelemetry) : liveTelemetry),
    [simulatedMode, liveTelemetry],
  );

  const ui = t(language);
  const hero = getHeroStrings(language);
  const aqiStatus = getTrafficStatus(activeTelemetry.current.aqi);
  const statusMeta = getTrafficMeta(aqiStatus);
  const pollutionBand = getPollutionBand(activeTelemetry.current.aqi, language);
  const weatherDesc = describeWeatherLocalized(activeTelemetry.current.weatherCode, language);

  const gearItems = useMemo(
    () => computeLocalizedGearAdvisor(activeTelemetry, activeRoles, language),
    [activeTelemetry, activeRoles, language],
  );

  const advisories = useMemo(
    () => computeLocalizedDriverAdvisories(activeTelemetry, activeRoles, asthmaCareNote, language),
    [activeTelemetry, activeRoles, asthmaCareNote, language],
  );

  const toggleRole = (roleId: RoleId) => {
    setActiveRoles((prev) =>
      prev.includes(roleId) ? prev.filter((r) => r !== roleId) : [...prev, roleId],
    );
  };

  const toggleEquipped = (id: string) => {
    setEquippedGearIds((prev) =>
      prev.includes(id) ? prev.filter((g) => g !== id) : [...prev, id],
    );
  };

  const toggleWhatIf = (key: keyof WhatIfState) => {
    setWhatIf((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const locationBadgePrefix =
    location.source === 'gps'
      ? 'GPS'
      : location.source === 'ip'
        ? 'IP'
        : location.source === 'agent'
          ? 'AI'
          : 'Area';

  const mapsReady = Boolean(mapsApiKey);

  const shellContent = (
    <div
      style={{ backgroundColor: 'var(--bg-outer)', color: 'var(--text-primary)' }}
      className="min-h-screen w-full flex flex-col items-center"
    >
      {/* Demo Key Quota Banner (Section 8 Case A) */}
      {mapsQuotaExceeded && (
        <div className="w-full bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      {/* Native Mobile App Shell: full-bleed on mobile, centered sleek phone frame on desktop */}
      <div
        style={{
          backgroundColor: 'var(--bg-shell)',
          borderColor: 'var(--border-subtle)',
        }}
        className="relative w-full max-w-md min-h-screen sm:my-4 sm:min-h-[calc(100vh-2rem)] sm:rounded-[34px] sm:border sm:shadow-2xl flex flex-col overflow-x-clip"
      >
        {/* TOP STICKY HEADER */}
        <header
          style={{
            backgroundColor: 'var(--bg-header)',
            borderColor: 'var(--border-subtle)',
          }}
          className="sticky top-0 z-30 backdrop-blur-xl border-b px-4 pt-3 pb-2.5"
        >
          {/* Row 1: Brand Emblem + Title + Utility Switchers */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <UsiruLogoBadge size={34} />
              <span className="text-lg font-extrabold font-display tracking-tight whitespace-nowrap">
                Usiru AI
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <PWAInstallButton variant="compact" />

              {/* Quick Light / Dark toggle */}
              <button
                type="button"
                onClick={() => setColorMode((m) => (m === 'dark' ? 'light' : 'dark'))}
                style={{
                  backgroundColor: 'var(--bg-card-subtle)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl border transition-transform active:scale-95"
                title={colorMode === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                aria-label={colorMode === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              >
                {colorMode === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              {/* 5-Theme Preset Switcher */}
              <button
                type="button"
                onClick={() => setThemeSheetOpen(true)}
                style={{
                  backgroundColor: 'var(--bg-card-subtle)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl border transition-transform active:scale-95"
                title="Change color theme"
                aria-label="Open 5-theme appearance menu"
              >
                <Palette className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Row 2: Location Pill (Google Places Autocomplete) + Clear Demo Mode Toggle */}
          <div className="mt-2.5 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setLocationSheetOpen(true)}
              style={{
                backgroundColor: 'var(--bg-card-subtle)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
              className="min-h-[38px] flex-1 min-w-0 flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-left transition-colors active:scale-[0.99]"
            >
              {loadingTelemetry || detectingGps ? (
                <Loader2
                  className="w-3.5 h-3.5 animate-spin shrink-0"
                  style={{ color: 'var(--accent)' }}
                />
              ) : (
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${statusMeta.dotClass}`}
                  aria-hidden="true"
                />
              )}
              <span
                style={{ color: 'var(--text-muted)' }}
                className="text-[11px] font-mono-tabular font-semibold shrink-0"
              >
                {detectingGps || loadingTelemetry ? hero.updating : locationBadgePrefix}
              </span>
              <span style={{ color: 'var(--text-muted)' }} aria-hidden="true">
                •
              </span>
              <span className="text-xs font-semibold truncate">{location.name}</span>
              <ChevronDown
                className="w-3.5 h-3.5 shrink-0 ml-auto"
                style={{ color: 'var(--text-muted)' }}
              />
            </button>

            {/* Clear Demo Mode Toggle: neutral "Test Smog (360)" when OFF, solid red "Demo ON • Exit" when ON */}
            <button
              type="button"
              onClick={() => setSimulatedMode((s) => !s)}
              aria-pressed={simulatedMode}
              style={
                simulatedMode
                  ? {
                      backgroundColor: '#EF4444',
                      borderColor: '#DC2626',
                      color: '#FFFFFF',
                    }
                  : {
                      backgroundColor: 'var(--bg-card-subtle)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-secondary)',
                    }
              }
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold whitespace-nowrap shrink-0 transition-all active:scale-95 shadow-xs"
              title="Toggle Live Open-Meteo data vs Simulated Severe Smog (AQI 360) + Rain"
            >
              <CloudLightning className="w-3.5 h-3.5 shrink-0" />
              <span>{simulatedMode ? hero.demoOn : hero.demoOff}</span>
            </button>
          </div>

          {/* Row 3: Compact 7-Language Switcher Pill (EN | ಕನ್ನಡ | हिन्दी | தமிழ் | తెలుగు | मराठी | বাংলা) */}
          <div
            role="radiogroup"
            aria-label="Select display and voice language"
            style={{
              backgroundColor: 'var(--bg-card-subtle)',
              borderColor: 'var(--border-subtle)',
            }}
            className="mt-2 flex items-center gap-0.5 overflow-x-auto no-scrollbar rounded-full border p-0.5"
          >
            {LANGUAGES.map((lang) => {
              const active = language === lang.code;
              return (
                <button
                  key={lang.code}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setLanguage(lang.code)}
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--accent)',
                          color: 'var(--accent-fg)',
                        }
                      : {
                          color: 'var(--text-secondary)',
                        }
                  }
                  className="flex-1 min-w-fit min-h-[28px] px-2 py-0.5 rounded-full text-[11px] font-bold whitespace-nowrap transition-all active:scale-95"
                  title={`${lang.englishName} (${lang.code})`}
                >
                  {lang.pillLabel}
                </button>
              );
            })}
          </div>
        </header>

        {/* Offline Connectivity Toast */}
        <OfflineIndicator />

        {/* SCROLLABLE MAIN CONTENT */}
        <main className="flex-1 px-4 pt-3.5 pb-24 space-y-4">
          {activeTab === 'planner' && (
            <>
              {/* LIVE PLAIN-LANGUAGE AIR POLLUTION & 4-STEP METER HERO CARD */}
              <section
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: pollutionBand.borderColor,
                  boxShadow:
                    pollutionBand.level === 'DANGER'
                      ? '0 0 24px rgba(239, 68, 68, 0.16)'
                      : pollutionBand.level === 'HIGH'
                        ? '0 0 20px rgba(249, 115, 22, 0.13)'
                        : pollutionBand.level === 'LOW'
                          ? '0 0 20px rgba(16, 185, 129, 0.11)'
                          : '0 0 18px rgba(245, 158, 11, 0.11)',
                }}
                className="rounded-3xl border-[1.5px] p-4 transition-all"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center flex-wrap gap-1.5">
                      <TrafficLightBadge status={aqiStatus} language={language} />
                      {simulatedMode && (
                        <span
                          style={{
                            backgroundColor: '#EF4444',
                            color: '#FFFFFF',
                          }}
                          className="rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wide"
                        >
                          {hero.demoOn}
                        </span>
                      )}
                    </div>

                    <div className="mt-2.5 flex items-baseline gap-2.5">
                      <span
                        style={{ color: pollutionBand.color }}
                        className="text-5xl font-extrabold font-mono-tabular tracking-tight leading-none"
                      >
                        {activeTelemetry.current.aqi}
                      </span>
                      <div className="leading-tight min-w-0">
                        <div className="text-xs font-bold font-display">{hero.indexTitle}</div>
                        <div style={{ color: 'var(--text-muted)' }} className="text-[11px] truncate">
                          {ui.sections.safestLabel} {activeTelemetry.safestWindow.hourLabel} (
                          {activeTelemetry.safestWindow.aqi})
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Live Weather Right Cluster */}
                  <div className="text-right flex flex-col items-end shrink-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-2xl leading-none" aria-hidden="true">
                        {weatherDesc.emoji}
                      </span>
                      <span className="text-2xl font-extrabold font-mono-tabular">
                        {Math.round(activeTelemetry.current.temperature)}°
                      </span>
                    </div>
                    <div
                      style={{ color: 'var(--text-secondary)' }}
                      className="text-xs font-medium mt-0.5"
                    >
                      {weatherDesc.label}
                    </div>
                    {!simulatedMode && (
                      <button
                        type="button"
                        onClick={() => loadTelemetryForCoords(location.lat, location.lon)}
                        disabled={loadingTelemetry || detectingGps}
                        style={{ color: 'var(--text-muted)' }}
                        className="mt-1.5 inline-flex items-center gap-1 text-[11px] hover:opacity-80"
                        aria-label="Refresh live air quality and weather"
                      >
                        {loadingTelemetry || detectingGps ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <RefreshCw className="w-3 h-3" />
                        )}
                        <span>{loadingTelemetry || detectingGps ? hero.updating : hero.liveSync}</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Plain-Language Pollution Tag Banner */}
                <div
                  style={{
                    backgroundColor: pollutionBand.softBg,
                    borderColor: pollutionBand.borderColor,
                    color: pollutionBand.color,
                  }}
                  className="mt-3 rounded-2xl border px-3 py-2 flex items-center gap-2"
                >
                  <span
                    style={{ backgroundColor: pollutionBand.dotColor }}
                    className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                      pollutionBand.level === 'DANGER'
                        ? 'animate-ping'
                        : pollutionBand.level === 'LOW'
                          ? 'animate-pulse'
                          : ''
                    }`}
                    aria-hidden="true"
                  />
                  <span className="text-[11px] font-extrabold tracking-wide leading-snug">
                    {pollutionBand.tag}
                  </span>
                </div>

                {/* 4-Step Pollution Meter: LOW -> MODERATE -> HIGH -> DANGER */}
                <div className="mt-2.5" aria-label={hero.indexTitle}>
                  <div className="grid grid-cols-4 gap-1.5">
                    {(['#10B981', '#F59E0B', '#F97316', '#EF4444'] as const).map((segColor, idx) => {
                      const isActive = idx === pollutionBand.stepIndex;
                      const isPassed = idx <= pollutionBand.stepIndex;
                      return (
                        <div key={idx} className="space-y-1">
                          <div
                            style={{
                              backgroundColor: segColor,
                              opacity: isActive ? 1 : isPassed ? 0.5 : 0.18,
                              boxShadow: isActive ? `0 0 10px ${segColor}` : 'none',
                            }}
                            className={`rounded-full transition-all ${isActive ? 'h-2.5' : 'h-1.5 mt-0.5'}`}
                          />
                          <div
                            style={{
                              color: isActive ? segColor : 'var(--text-muted)',
                            }}
                            className={`text-[10px] text-center truncate ${
                              isActive ? 'font-extrabold' : 'font-medium opacity-75'
                            }`}
                          >
                            {hero.steps[idx]}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Plain-Language Everyday Metric Strip (2x2 clean grid for full legibility in all 7 scripts) */}
                <div
                  style={{
                    backgroundColor: 'var(--bg-card-subtle)',
                    borderColor: 'var(--border-subtle)',
                  }}
                  className="mt-3 grid grid-cols-2 gap-2 rounded-2xl border p-2.5"
                >
                  <div
                    style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
                    className="rounded-xl border px-2.5 py-2 flex items-center justify-between gap-1.5"
                  >
                    <span
                      style={{ color: 'var(--text-muted)' }}
                      className="text-[11px] font-medium truncate"
                    >
                      {hero.metrics.fineDust}
                    </span>
                    <span className="text-[11px] font-mono-tabular font-bold whitespace-nowrap">
                      {getDustLevelWord(activeTelemetry.current.pm25, language)} (
                      {activeTelemetry.current.pm25})
                    </span>
                  </div>

                  <div
                    style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
                    className="rounded-xl border px-2.5 py-2 flex items-center justify-between gap-1.5"
                  >
                    <span
                      style={{ color: 'var(--text-muted)' }}
                      className="text-[11px] font-medium flex items-center gap-1 truncate"
                    >
                      <Droplets className="w-3 h-3 shrink-0" />
                      <span className="truncate">{hero.metrics.rainChance}</span>
                    </span>
                    <span className="text-[11px] font-mono-tabular font-bold whitespace-nowrap">
                      {activeTelemetry.current.precipitationProbability}%
                    </span>
                  </div>

                  <div
                    style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
                    className="rounded-xl border px-2.5 py-2 flex items-center justify-between gap-1.5"
                  >
                    <span
                      style={{ color: 'var(--text-muted)' }}
                      className="text-[11px] font-medium flex items-center gap-1 truncate"
                    >
                      <Wind className="w-3 h-3 shrink-0" />
                      <span className="truncate">{hero.metrics.wind}</span>
                    </span>
                    <span className="text-[11px] font-mono-tabular font-bold whitespace-nowrap">
                      {Math.round(activeTelemetry.current.windSpeed)} km/h
                    </span>
                  </div>

                  <div
                    style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-subtle)' }}
                    className="rounded-xl border px-2.5 py-2 flex items-center justify-between gap-1.5"
                  >
                    <span
                      style={{ color: 'var(--text-muted)' }}
                      className="text-[11px] font-medium flex items-center gap-1 truncate"
                    >
                      <Sun className="w-3 h-3 shrink-0" />
                      <span className="truncate">{hero.metrics.sunUv}</span>
                    </span>
                    <span className="text-[11px] font-mono-tabular font-bold whitespace-nowrap">
                      {getUvLevelWord(activeTelemetry.current.uvIndex, language)} (
                      {activeTelemetry.current.uvIndex})
                    </span>
                  </div>
                </div>

                {telemetryError && (
                  <div className="mt-2.5 text-[11px] text-amber-500">{telemetryError}</div>
                )}
              </section>

              {/* COMMUTER, DRIVER & FAMILY ROLE CHIPS (Horizontal Scroll) */}
              <section className="space-y-2.5">
                <div className="flex items-baseline justify-between gap-2 px-0.5">
                  <h2 className="text-sm font-bold font-display tracking-tight">
                    {ui.sections.whoTravelling}
                  </h2>
                  <span style={{ color: 'var(--text-muted)' }} className="text-xs whitespace-nowrap shrink-0">
                    {activeRoles.length} {ui.sections.selectedCount}
                  </span>
                </div>

                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4">
                  {ROLE_OPTIONS.map((role) => {
                    const selected = activeRoles.includes(role.id);
                    return (
                      <button
                        key={role.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => toggleRole(role.id)}
                        style={{
                          backgroundColor: selected ? 'var(--accent)' : 'var(--bg-card)',
                          color: selected ? 'var(--accent-fg)' : 'var(--text-primary)',
                          borderColor: selected ? 'var(--accent)' : 'var(--border-subtle)',
                        }}
                        className="min-h-[42px] inline-flex items-center gap-1.5 rounded-2xl border px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-all active:scale-95"
                      >
                        <span aria-hidden="true">{role.emoji}</span>
                        <span>{ui.roles[role.id]}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Asthma-Aware Care Note Panel */}
                {activeRoles.includes('asthma') && (
                  <div
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--tl-caution-border)',
                    }}
                    className="rounded-2xl border-[1.5px] p-3.5 space-y-2"
                  >
                    <div className="flex items-center gap-2">
                      <HeartPulse
                        className="w-4 h-4 shrink-0"
                        style={{ color: 'var(--tl-caution)' }}
                      />
                      <h3 className="text-xs font-bold font-display">
                        {ui.sections.asthmaNoteTitle}
                      </h3>
                    </div>
                    <p
                      style={{ color: 'var(--text-muted)' }}
                      className="text-[11px] leading-relaxed"
                    >
                      {ui.sections.asthmaNoteHint}
                    </p>
                    <input
                      type="text"
                      value={asthmaCareNote}
                      onChange={(e) => setAsthmaCareNote(e.target.value)}
                      placeholder="e.g., Keep reliever inhaler handy; avoid outdoor exertion above AQI 150"
                      style={{
                        backgroundColor: 'var(--bg-input)',
                        borderColor: 'var(--border-strong)',
                        color: 'var(--text-primary)',
                      }}
                      className="w-full min-h-[42px] rounded-xl border px-3 text-xs outline-none"
                    />
                  </div>
                )}
              </section>

              {/* ANIMATED EMOJI GEAR & DRIVER ADVISORY STRIP */}
              <GearAndDriverAdvisor
                gearItems={gearItems}
                equippedGearIds={equippedGearIds}
                onToggleEquipped={toggleEquipped}
                advisories={advisories}
                language={language}
              />

              {/* CONVERSATIONAL GEMINI AI AGENT + GOOGLE MAPS + SEARCH GROUNDING + VOICE */}
              <AgentPlannerSection
                currentLocation={location}
                telemetry={activeTelemetry}
                simulatedMode={simulatedMode}
                colorMode={colorMode}
                activeRoles={activeRoles}
                asthmaCareNote={asthmaCareNote}
                plan={agentPlan}
                sources={groundingSources}
                mapsPlaces={mapsPlaces}
                routeStops={routeStops}
                equippedGearIds={equippedGearIds}
                mapsReady={mapsReady}
                language={language}
                onOpenLiveVoice={() => setLiveVoiceOpen(true)}
                onToggleEquipped={toggleEquipped}
                onPlanGenerated={({
                  plan,
                  sources,
                  mapsPlaces: groundedPlaces,
                  routeStops: stops,
                  resolvedLocation,
                  resolvedTelemetry,
                }) => {
                  setAgentPlan(plan);
                  setGroundingSources(sources);
                  setMapsPlaces(groundedPlaces);
                  setRouteStops(stops);
                  if (resolvedLocation && !simulatedMode) {
                    const nextLoc: UserLocation = {
                      name: resolvedLocation.name,
                      displayName: resolvedLocation.displayName,
                      lat: resolvedLocation.lat,
                      lon: resolvedLocation.lon,
                      source: 'agent',
                    };
                    setLocation(nextLoc);
                    try {
                      localStorage.setItem('usiru_location', JSON.stringify(nextLoc));
                    } catch {
                      // ignore
                    }
                  }
                  if (resolvedTelemetry && !simulatedMode) {
                    setLiveTelemetry(resolvedTelemetry);
                    try {
                      localStorage.setItem('usiru_telemetry', JSON.stringify(resolvedTelemetry));
                    } catch {
                      // ignore
                    }
                  }
                }}
              />
            </>
          )}

          {activeTab === 'forecast' && (
            <ForecastWhatIfTab
              location={location}
              telemetry={activeTelemetry}
              whatIf={whatIf}
              onToggleWhatIf={toggleWhatIf}
              language={language}
            />
          )}

          {activeTab === 'recap' && (
            <ExposureRecapTab
              location={location}
              telemetry={activeTelemetry}
              simulatedMode={simulatedMode}
              activeRoles={activeRoles}
              gearItems={gearItems}
              equippedGearIds={equippedGearIds}
              whatIf={whatIf}
              plan={agentPlan}
              language={language}
            />
          )}
        </main>

        {/* FIXED 3-TAB BOTTOM NAVIGATION BAR (Android Mobile Shell) */}
        <nav
          aria-label="Primary navigation"
          style={{
            backgroundColor: 'var(--bg-header)',
            borderColor: 'var(--border-subtle)',
          }}
          className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md z-40 backdrop-blur-xl border-t sm:rounded-b-[34px] pb-safe"
        >
          <div className="grid grid-cols-3 h-16 items-center px-2">
            {[
              { id: 'planner' as const, label: ui.tabs.planner, Icon: Compass },
              { id: 'forecast' as const, label: ui.tabs.forecast, Icon: Activity },
              { id: 'recap' as const, label: ui.tabs.recap, Icon: ReceiptText },
            ].map(({ id, label, Icon }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  aria-current={isActive ? 'page' : undefined}
                  style={{
                    color: isActive ? 'var(--accent)' : 'var(--text-muted)',
                  }}
                  className="min-h-[48px] flex flex-col items-center justify-center gap-1 rounded-2xl transition-colors"
                >
                  <div
                    style={isActive ? { backgroundColor: 'var(--accent-soft)' } : undefined}
                    className="px-4 py-1 rounded-full transition-colors"
                  >
                    <Icon className="w-5 h-5" strokeWidth={isActive ? 2.4 : 1.9} />
                  </div>
                  <span className="text-[10px] font-semibold tracking-tight whitespace-nowrap truncate max-w-[115px]">
                    {label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>

        {/* Bottom Sheets & Hands-Free Voice Modal */}
        <ThemeSwitcherSheet
          open={themeSheetOpen}
          onClose={() => setThemeSheetOpen(false)}
          theme={theme}
          mode={colorMode}
          onSelectTheme={setTheme}
          onToggleMode={setColorMode}
        />

        <LocationSearchSheet
          open={locationSheetOpen}
          onClose={() => setLocationSheetOpen(false)}
          currentLocation={location}
          detectingGps={detectingGps}
          onDetectGps={handleDetectGps}
          onSelectLocation={handleSelectLocation}
          mapsReady={mapsReady}
          language={language}
        />

        <LiveVoiceModal
          open={liveVoiceOpen}
          onClose={() => setLiveVoiceOpen(false)}
          location={location}
          telemetry={activeTelemetry}
          activeRoles={activeRoles}
          asthmaCareNote={asthmaCareNote}
          gearItems={gearItems}
          language={language}
        />
      </div>
    </div>
  );

  if (mapsApiKey) {
    return (
      <APIProvider
        apiKey={mapsApiKey}
        libraries={['places', 'marker', 'routes']}
        language="en"
        region="IN"
      >
        {shellContent}
      </APIProvider>
    );
  }

  return shellContent;
}
