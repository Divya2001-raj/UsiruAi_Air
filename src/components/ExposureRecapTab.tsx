import React, { useState } from 'react';
import { Check, Share2 } from 'lucide-react';
import {
  calculateWhatIfExposure,
  getTrafficMeta,
  getTrafficStatus,
  ROLE_OPTIONS,
} from '../lib/aqiUtils';
import { t } from '../lib/i18n';
import { getRecapStrings } from '../lib/localizedAdvisories';
import type {
  AgentPlan,
  GearItem,
  LanguageCode,
  RoleId,
  TelemetryData,
  UserLocation,
  WhatIfState,
} from '../types/usiru';
import { TrafficLightBadge } from './TrafficLightBadge';

interface ExposureRecapTabProps {
  location: UserLocation;
  telemetry: TelemetryData;
  simulatedMode: boolean;
  activeRoles: RoleId[];
  gearItems: GearItem[];
  equippedGearIds: string[];
  whatIf: WhatIfState;
  plan: AgentPlan | null;
  language: LanguageCode;
}

export const ExposureRecapTab: React.FC<ExposureRecapTabProps> = ({
  location,
  telemetry,
  simulatedMode,
  activeRoles,
  gearItems,
  equippedGearIds,
  whatIf,
  plan,
  language,
}) => {
  const ui = t(language);
  const [copied, setCopied] = useState(false);

  const exposure = calculateWhatIfExposure(
    telemetry.current.aqi,
    telemetry.safestWindow.aqi,
    whatIf,
  );
  const baseStatus = getTrafficStatus(telemetry.current.aqi);
  const effectiveMeta = getTrafficMeta(exposure.effectiveStatus);

  const equippedItems = gearItems.filter((g) => equippedGearIds.includes(g.id));
  const selectedRoleLabels = ROLE_OPTIONS.filter((r) => activeRoles.includes(r.id));

  const getGearLabel = (item: GearItem) => {
    if (item.id === 'mask') return ui.gear.mask;
    if (item.id === 'umbrella') return ui.gear.umbrella;
    if (item.id === 'veil') return ui.gear.veil;
    if (item.id === 'cap') return ui.gear.cap;
    return item.label;
  };

  const todayStr = new Date().toLocaleDateString(language, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const recap = getRecapStrings(language, {
    baseAqi: telemetry.current.aqi,
    effectiveAqi: exposure.effectiveAqi,
    safestHour: telemetry.safestWindow.hourLabel,
    safestAqi: telemetry.safestWindow.aqi,
    hasActions: exposure.appliedActions.length > 0,
    equippedNames: equippedItems.map((i) => getGearLabel(i)),
    noPurifier: activeRoles.includes('noPurifier'),
  });

  const localizedActiveSwitches = (
    Object.keys(whatIf) as Array<keyof WhatIfState>
  )
    .filter((k) => whatIf[k])
    .map((k) => ui.forecast.switches[k].label);

  const handleShareReceipt = async () => {
    const receiptText = [
      `${ui.recap.receiptTitle} (${todayStr})`,
      `${location.name}${simulatedMode ? ' [Demo]' : ''}`,
      `${recap.ambientAqi}: ${telemetry.current.aqi} (${ui.traffic[baseStatus].label}) -> ${exposure.effectiveAqi} (${ui.traffic[exposure.effectiveStatus].label}, -${exposure.reductionPct}%)`,
      `${recap.safestWindow}: ${telemetry.safestWindow.hourLabel} (${telemetry.safestWindow.aqi})`,
      `${recap.gearChecklist}: ${equippedItems.length ? equippedItems.map((i) => `${i.emoji} ${getGearLabel(i)}`).join(', ') : recap.nonePacked}`,
      `${recap.mitigations}: ${localizedActiveSwitches.length ? localizedActiveSwitches.join('; ') : recap.noMitigations}`,
    ].join('\n');

    try {
      if (navigator.share) {
        await navigator.share({ title: ui.recap.receiptTitle, text: receiptText });
      } else {
        await navigator.clipboard.writeText(receiptText);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      try {
        await navigator.clipboard.writeText(receiptText);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2400);
      } catch {
        // ignore
      }
    }
  };

  return (
    <div className="space-y-4 pb-2">
      {/* Thermal Receipt Paper Container */}
      <div className="drop-shadow-lg">
        <div className="receipt-zigzag-top" />
        <div
          style={{
            backgroundColor: 'var(--receipt-bg)',
            color: 'var(--receipt-ink)',
          }}
          className="px-5 py-5 font-mono-tabular"
        >
          {/* Receipt Header */}
          <div className="text-center pb-4 border-b border-dashed" style={{ borderColor: 'var(--border-strong)' }}>
            <div className="text-sm font-extrabold tracking-widest uppercase">
              {ui.recap.receiptTitle}
            </div>
            <div style={{ color: 'var(--text-muted)' }} className="text-[11px] mt-1">
              {todayStr} · {location.name}
            </div>
            <div className="mt-2.5 flex justify-center">
              <TrafficLightBadge
                status={exposure.effectiveStatus}
                aqi={exposure.effectiveAqi}
                language={language}
              />
            </div>
          </div>

          {/* Section 1: Ambient Baseline */}
          <div className="py-3.5 border-b border-dashed space-y-1.5 text-xs" style={{ borderColor: 'var(--border-strong)' }}>
            <div className="flex justify-between gap-2">
              <span style={{ color: 'var(--text-muted)' }}>{recap.ambientAqi}</span>
              <span className="font-bold shrink-0">{telemetry.current.aqi}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span style={{ color: 'var(--text-muted)' }}>{recap.fineDust}</span>
              <span className="shrink-0">
                {telemetry.current.pm25} / {telemetry.current.pm10} µg/m³
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span style={{ color: 'var(--text-muted)' }}>{recap.safestWindow}</span>
              <span style={{ color: 'var(--tl-safe)' }} className="font-bold shrink-0">
                {telemetry.safestWindow.hourLabel} ({telemetry.safestWindow.aqi})
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span style={{ color: 'var(--text-muted)' }}>{recap.weather}</span>
              <span className="shrink-0">
                {telemetry.current.temperature}°C · UV {telemetry.current.uvIndex} · {telemetry.current.precipitationProbability}%
              </span>
            </div>
          </div>

          {/* Section 2: Commuter Profile & Equipped Gear */}
          <div className="py-3.5 border-b border-dashed space-y-2 text-xs" style={{ borderColor: 'var(--border-strong)' }}>
            <div style={{ color: 'var(--text-muted)' }} className="text-[11px] font-bold">
              {recap.rolesAndGear}
            </div>
            <div className="flex justify-between gap-3">
              <span style={{ color: 'var(--text-muted)' }}>{recap.profiles}</span>
              <span className="text-right">
                {selectedRoleLabels.length > 0
                  ? selectedRoleLabels.map((r) => `${r.emoji} ${ui.roles[r.id]}`).join(', ')
                  : '—'}
              </span>
            </div>

            {equippedItems.length > 0 ? (
              equippedItems.map((item) => (
                <div key={item.id} className="flex justify-between gap-2">
                  <span>
                    {item.emoji} {getGearLabel(item)}
                  </span>
                  <span style={{ color: 'var(--tl-safe)' }} className="font-bold">
                    ✓
                  </span>
                </div>
              ))
            ) : (
              <div style={{ color: 'var(--text-muted)' }} className="flex justify-between">
                <span>{recap.gearChecklist}</span>
                <span>{recap.nonePacked}</span>
              </div>
            )}
          </div>

          {/* Section 3: What Changed My Exposure? */}
          <div className="py-3.5 border-b border-dashed space-y-1.5 text-xs" style={{ borderColor: 'var(--border-strong)' }}>
            <div style={{ color: 'var(--text-muted)' }} className="text-[11px] font-bold">
              {recap.mitigations}
            </div>
            {localizedActiveSwitches.length > 0 ? (
              localizedActiveSwitches.map((act, i) => (
                <div key={i} className="flex justify-between gap-2">
                  <span className="truncate">+ {act}</span>
                  <span style={{ color: 'var(--tl-safe)' }} className="shrink-0">
                    {recap.active}
                  </span>
                </div>
              ))
            ) : (
              <div style={{ color: 'var(--text-muted)' }}>
                {recap.noMitigations}
              </div>
            )}
            {plan && (
              <div className="flex justify-between gap-2 pt-1">
                <span className="truncate">+ {plan.planBOptimizer.planBTitle}</span>
                <span style={{ color: 'var(--tl-safe)' }} className="shrink-0">
                  {recap.planned}
                </span>
              </div>
            )}
          </div>

          {/* Section 4: Net Qualitative Exposure Summary */}
          <div className="py-4 border-b border-dashed" style={{ borderColor: 'var(--border-strong)' }}>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-bold">{recap.estReduction}</span>
              <span
                style={{ color: effectiveMeta.color }}
                className="text-2xl font-extrabold shrink-0"
              >
                -{exposure.reductionPct}%
              </span>
            </div>
            <div className="flex justify-between text-[11px] mt-1 gap-2" style={{ color: 'var(--text-muted)' }}>
              <span>{recap.effectiveScore}</span>
              <span className="font-bold shrink-0" style={{ color: effectiveMeta.color }}>
                {exposure.effectiveAqi} ({ui.traffic[exposure.effectiveStatus].label})
              </span>
            </div>
            <p style={{ color: 'var(--text-muted)' }} className="text-[10px] font-sans mt-1.5 leading-snug">
              {recap.disclaimer}
            </p>
          </div>

          {/* Section 5: Qualitative Explanation */}
          <div className="pt-4 space-y-2 font-sans">
            <div className="text-[11px] font-mono-tabular font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              {ui.recap.howChoicesHelped}
            </div>
            {recap.narrative.map((paragraph, idx) => (
              <p
                key={idx}
                style={{ color: 'var(--text-secondary)' }}
                className="text-xs leading-relaxed"
              >
                {paragraph}
              </p>
            ))}
          </div>

          {/* Minimalist thermal receipt barcode footer */}
          <div className="mt-5 pt-3 border-t border-dashed text-center" style={{ borderColor: 'var(--border-strong)' }}>
            <div
              aria-hidden="true"
              className="mx-auto flex items-end justify-center gap-[2px] h-8 opacity-65"
            >
              {[2, 1, 3, 1, 2, 4, 1, 2, 1, 3, 2, 1, 4, 1, 2, 3, 1, 2, 1, 3, 2, 1, 2, 3, 1].map(
                (w, idx) => (
                  <span
                    key={idx}
                    style={{
                      width: `${w}px`,
                      height: idx % 3 === 0 ? '100%' : '82%',
                      backgroundColor: 'var(--receipt-ink)',
                    }}
                  />
                ),
              )}
            </div>
            <div style={{ color: 'var(--text-muted)' }} className="text-[10px] mt-1.5 tracking-widest">
              BREATHE SMART · USIRU AI
            </div>
          </div>
        </div>
        <div className="receipt-zigzag-bottom" />
      </div>

      {/* Share Receipt CTA */}
      <button
        type="button"
        onClick={handleShareReceipt}
        style={{
          backgroundColor: 'var(--accent)',
          color: 'var(--accent-fg)',
        }}
        className="w-full min-h-[48px] flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-bold shadow-sm transition-transform active:scale-[0.98]"
      >
        {copied ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
        <span>{copied ? ui.recap.copiedRecap : ui.recap.shareRecap}</span>
      </button>
    </div>
  );
};
