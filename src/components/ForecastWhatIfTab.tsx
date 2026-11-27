import React, { useState } from 'react';
import { CloudRain, ShieldCheck, Sun, Wind } from 'lucide-react';
import {
  calculateWhatIfExposure,
  getTrafficMeta,
  getTrafficStatus,
} from '../lib/aqiUtils';
import { t } from '../lib/i18n';
import type { LanguageCode, TelemetryData, UserLocation, WhatIfState } from '../types/usiru';
import { TrafficLightBadge } from './TrafficLightBadge';

interface ForecastWhatIfTabProps {
  location: UserLocation;
  telemetry: TelemetryData;
  whatIf: WhatIfState;
  onToggleWhatIf: (key: keyof WhatIfState) => void;
  language: LanguageCode;
}

const WHAT_IF_SWITCH_META: Array<{
  key: keyof WhatIfState;
  emoji: string;
}> = [
  { key: 'switchBikeToMetro', emoji: '🚇' },
  { key: 'usePlanBIndoors', emoji: '🏠' },
  { key: 'acRecirculateMode', emoji: '🚗' },
  { key: 'wearN95Mask', emoji: '😷' },
  { key: 'shiftToSafestWindow', emoji: '🕒' },
];

export const ForecastWhatIfTab: React.FC<ForecastWhatIfTabProps> = ({
  location,
  telemetry,
  whatIf,
  onToggleWhatIf,
  language,
}) => {
  const ui = t(language);
  const hourly = telemetry.hourly.slice(0, 24);
  const safestIdx = hourly.reduce(
    (best, pt, idx) => (pt.aqi < hourly[best].aqi ? idx : best),
    0,
  );
  const [selectedIdx, setSelectedIdx] = useState<number>(safestIdx);
  const activePoint = hourly[selectedIdx] || hourly[0];

  const maxAqi = Math.max(180, ...hourly.map((h) => h.aqi));
  const exposure = calculateWhatIfExposure(
    telemetry.current.aqi,
    telemetry.safestWindow.aqi,
    whatIf,
  );
  const baseMeta = getTrafficMeta(getTrafficStatus(telemetry.current.aqi));
  const effectiveMeta = getTrafficMeta(exposure.effectiveStatus);

  return (
    <div className="space-y-4">
      {/* Safest Midday / Ventilation Window Callout */}
      <div
        style={{
          backgroundColor: 'var(--tl-safe-soft)',
          borderColor: 'var(--tl-safe-border)',
        }}
        className="rounded-3xl border-[1.5px] p-4 flex items-center justify-between gap-3"
      >
        <div className="min-w-0">
          <div className="text-xs font-bold" style={{ color: 'var(--tl-safe)' }}>
            {ui.forecast.safestWindowToday} · {location.name}
          </div>
          <div className="text-lg font-extrabold font-display tracking-tight mt-0.5">
            {telemetry.safestWindow.hourLabel} – {telemetry.safestWindow.endHourLabel}
          </div>
          <p style={{ color: 'var(--text-secondary)' }} className="text-xs mt-0.5">
            {ui.forecast.safestWindowDesc}
          </p>
        </div>
        <div className="text-right shrink-0">
          <div className="text-2xl font-mono-tabular font-bold" style={{ color: 'var(--tl-safe)' }}>
            {telemetry.safestWindow.aqi}
          </div>
          <div style={{ color: 'var(--text-muted)' }} className="text-[11px] font-medium">
            {ui.forecast.lowestAqi}
          </div>
        </div>
      </div>

      {/* Interactive 24-Hour AQI & Weather Chart */}
      <div
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-subtle)',
        }}
        className="rounded-3xl border p-4"
      >
        <div className="flex items-center justify-between gap-2 mb-3">
          <div>
            <h2 className="text-sm font-bold font-display">{ui.forecast.chartTitle}</h2>
            <p style={{ color: 'var(--text-muted)' }} className="text-[11px]">
              {ui.forecast.chartSubtitle}
            </p>
          </div>
          {activePoint && (
            <TrafficLightBadge
              status={getTrafficStatus(activePoint.aqi)}
              aqi={activePoint.aqi}
              language={language}
              compact
            />
          )}
        </div>

        {/* Selected Hour Readout Strip */}
        {activePoint && (
          <div
            style={{
              backgroundColor: 'var(--bg-card-subtle)',
              borderColor: 'var(--border-subtle)',
            }}
            className="rounded-2xl border px-3 py-2.5 mb-3.5 grid grid-cols-4 gap-2 text-center"
          >
            <div>
              <div style={{ color: 'var(--text-muted)' }} className="text-[10px]">
                Time
              </div>
              <div className="text-xs font-mono-tabular font-bold mt-0.5">
                {activePoint.hourLabel}
              </div>
            </div>
            <div>
              <div style={{ color: 'var(--text-muted)' }} className="text-[10px]">
                Temp
              </div>
              <div className="text-xs font-mono-tabular font-bold mt-0.5">
                {activePoint.temp}°C
              </div>
            </div>
            <div>
              <div style={{ color: 'var(--text-muted)' }} className="text-[10px] flex items-center justify-center gap-0.5">
                <CloudRain className="w-2.5 h-2.5" /> Rain
              </div>
              <div className="text-xs font-mono-tabular font-bold mt-0.5">
                {activePoint.precipProb}%
              </div>
            </div>
            <div>
              <div style={{ color: 'var(--text-muted)' }} className="text-[10px] flex items-center justify-center gap-0.5">
                <Sun className="w-2.5 h-2.5" /> UV
              </div>
              <div className="text-xs font-mono-tabular font-bold mt-0.5">
                {activePoint.uvIndex}
              </div>
            </div>
          </div>
        )}

        {/* Interactive Bar Chart */}
        <div className="relative pt-4 pb-1">
          <div className="flex items-end gap-[3px] h-36 w-full">
            {hourly.map((pt, idx) => {
              const heightPct = Math.max(12, Math.round((pt.aqi / maxAqi) * 100));
              const ptStatus = getTrafficStatus(pt.aqi);
              const ptMeta = getTrafficMeta(ptStatus);
              const isSelected = idx === selectedIdx;
              const isSafest = idx === safestIdx;

              return (
                <button
                  key={`${pt.time}-${idx}`}
                  type="button"
                  onClick={() => setSelectedIdx(idx)}
                  aria-label={`${pt.hourLabel}: AQI ${pt.aqi}, ${pt.temp} degrees, ${pt.precipProb}% rain`}
                  className="group relative flex-1 min-w-0 flex flex-col items-center justify-end h-full focus-visible:outline-none"
                >
                  {isSafest && (
                    <span
                      style={{ color: 'var(--tl-safe)' }}
                      className="absolute -top-4 text-[10px] font-bold leading-none"
                      title="Safest hour"
                    >
                      ★
                    </span>
                  )}
                  <div
                    style={{
                      height: `${heightPct}%`,
                      backgroundColor: ptMeta.color,
                      opacity: isSelected ? 1 : 0.7,
                      boxShadow: isSelected ? `0 0 12px ${ptMeta.color}66` : 'none',
                    }}
                    className={`w-full rounded-t-sm transition-all duration-150 ${
                      isSelected ? 'ring-2 ring-white/85 dark:ring-white/70' : ''
                    }`}
                  />
                </button>
              );
            })}
          </div>

          {/* Axis ticks */}
          <div
            style={{ color: 'var(--text-muted)' }}
            className="mt-2 flex items-center justify-between text-[10px] font-mono-tabular"
          >
            <span>{hourly[0]?.hourLabel}</span>
            <span>{hourly[6]?.hourLabel}</span>
            <span>{hourly[12]?.hourLabel}</span>
            <span>{hourly[18]?.hourLabel}</span>
            <span>{hourly[hourly.length - 1]?.hourLabel}</span>
          </div>
        </div>

        <div
          style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
          className="mt-3 pt-2.5 border-t flex items-center justify-between text-[11px]"
        >
          <span className="flex items-center gap-1">
            <Wind className="w-3.5 h-3.5" />
            Wind {activePoint?.windSpeed ?? telemetry.current.windSpeed} km/h
          </span>
          <span className="font-mono-tabular">
            PM2.5 {activePoint?.pm25 ?? telemetry.current.pm25} µg/m³
          </span>
        </div>
      </div>

      {/* Interactive What-If Exposure Simulator */}
      <div
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: effectiveMeta.borderColor,
        }}
        className="rounded-3xl border-[1.5px] p-4"
      >
        <div className="flex items-start justify-between gap-2 mb-3">
          <div>
            <h2 className="text-sm font-bold font-display">{ui.forecast.whatIfTitle}</h2>
            <p style={{ color: 'var(--text-muted)' }} className="text-[11px] mt-0.5">
              {ui.forecast.whatIfSubtitle}
            </p>
          </div>
          <TrafficLightBadge status={exposure.effectiveStatus} language={language} compact />
        </div>

        {/* Before vs After Exposure Comparison */}
        <div
          style={{
            backgroundColor: 'var(--bg-card-subtle)',
            borderColor: 'var(--border-subtle)',
          }}
          className="rounded-2xl border p-3.5 mb-3.5 grid grid-cols-3 gap-2 items-center text-center"
        >
          <div>
            <div style={{ color: 'var(--text-muted)' }} className="text-[10px]">
              {ui.forecast.outdoorBaseline}
            </div>
            <div
              style={{ color: baseMeta.color }}
              className="text-xl font-mono-tabular font-extrabold mt-0.5"
            >
              {telemetry.current.aqi}
            </div>
          </div>

          <div className="flex flex-col items-center">
            <ShieldCheck className="w-5 h-5" style={{ color: effectiveMeta.color }} />
            <span
              style={{ color: effectiveMeta.color }}
              className="text-xs font-mono-tabular font-bold mt-0.5"
            >
              -{exposure.reductionPct}%
            </span>
          </div>

          <div>
            <div style={{ color: 'var(--text-muted)' }} className="text-[10px]">
              {ui.forecast.effectiveAqi}
            </div>
            <div
              style={{ color: effectiveMeta.color }}
              className="text-xl font-mono-tabular font-extrabold mt-0.5"
            >
              {exposure.effectiveAqi}
            </div>
          </div>
        </div>

        {/* Toggle Switches */}
        <div className="space-y-2">
          {WHAT_IF_SWITCH_META.map((sw) => {
            const on = whatIf[sw.key];
            const copy = ui.forecast.switches[sw.key];
            return (
              <button
                key={sw.key}
                type="button"
                role="switch"
                aria-checked={on}
                onClick={() => onToggleWhatIf(sw.key)}
                style={{
                  backgroundColor: on ? 'var(--accent-soft)' : 'var(--bg-card-subtle)',
                  borderColor: on ? 'var(--accent)' : 'var(--border-subtle)',
                }}
                className="w-full min-h-[56px] flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 text-left transition-all active:scale-[0.99]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-xl leading-none shrink-0" aria-hidden="true">
                    {sw.emoji}
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-bold truncate">{copy.label}</div>
                    <div style={{ color: 'var(--text-muted)' }} className="text-[11px] truncate">
                      {copy.sub}
                    </div>
                  </div>
                </div>

                {/* Native Android-style pill switch */}
                <span
                  style={{
                    backgroundColor: on ? 'var(--tl-safe)' : 'var(--border-strong)',
                  }}
                  className="relative w-11 h-6 rounded-full transition-colors shrink-0"
                >
                  <span
                    className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                      on ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
