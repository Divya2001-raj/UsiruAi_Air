import React from 'react';
import { Check } from 'lucide-react';
import { getTrafficMeta } from '../lib/aqiUtils';
import { t } from '../lib/i18n';
import type { DriverAdvisory, GearItem, LanguageCode } from '../types/usiru';
import { TrafficLightBadge } from './TrafficLightBadge';

interface GearAndDriverAdvisorProps {
  gearItems: GearItem[];
  equippedGearIds: string[];
  onToggleEquipped: (id: string) => void;
  advisories: DriverAdvisory[];
  language: LanguageCode;
}

export const GearAndDriverAdvisor: React.FC<GearAndDriverAdvisorProps> = ({
  gearItems,
  equippedGearIds,
  onToggleEquipped,
  advisories,
  language,
}) => {
  const ui = t(language);
  const activeCount = gearItems.filter((g) => g.active).length;

  const getGearLabel = (item: GearItem) => {
    if (item.id === 'mask') return ui.gear.mask;
    if (item.id === 'umbrella') return ui.gear.umbrella;
    if (item.id === 'veil') return ui.gear.veil;
    if (item.id === 'cap') return ui.gear.cap;
    return item.label;
  };

  return (
    <section className="space-y-4">
      {/* Animated Weather & Smog Gear Advisor */}
      <div>
        <div className="flex items-baseline justify-between gap-2 mb-2.5 px-0.5">
          <h2 className="text-sm font-bold font-display tracking-tight">
            {ui.sections.gearAdvisor}
          </h2>
          <span
            style={{ color: 'var(--text-muted)' }}
            className="text-xs font-mono-tabular whitespace-nowrap shrink-0"
          >
            {activeCount} {ui.gear.essentialTap}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {gearItems.map((item) => {
            const meta = getTrafficMeta(item.status);
            const isPacked = equippedGearIds.includes(item.id);
            const label = getGearLabel(item);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onToggleEquipped(item.id)}
                aria-pressed={isPacked}
                style={{
                  backgroundColor: item.active ? meta.softBg : 'var(--bg-card)',
                  borderColor: isPacked
                    ? 'var(--tl-safe)'
                    : item.active
                      ? meta.borderColor
                      : 'var(--border-subtle)',
                }}
                className="relative flex flex-col justify-between rounded-2xl border-[1.5px] p-3.5 text-left transition-all active:scale-[0.98] min-h-[124px]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-1 text-3xl leading-none select-none">
                    <span className={item.animationClass} role="img" aria-label={label}>
                      {item.emoji}
                    </span>
                    {item.secondaryEmoji && item.active && (
                      <span className="text-xl opacity-85" aria-hidden="true">
                        {item.secondaryEmoji}
                      </span>
                    )}
                  </div>

                  <span
                    style={{
                      backgroundColor: isPacked ? 'var(--tl-safe)' : 'var(--bg-card-subtle)',
                      color: isPacked ? '#FFFFFF' : 'var(--text-muted)',
                      borderColor: isPacked ? 'var(--tl-safe)' : 'var(--border-subtle)',
                    }}
                    className="w-6 h-6 rounded-full border flex items-center justify-center shrink-0 transition-colors"
                    title={isPacked ? 'Packed' : 'Mark as packed'}
                  >
                    {isPacked ? (
                      <Check className="w-3.5 h-3.5 stroke-[2.6]" />
                    ) : (
                      <span className="text-[10px] font-bold">
                        {item.active ? '!' : '·'}
                      </span>
                    )}
                  </span>
                </div>

                <div className="mt-2.5">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[13px] font-bold font-display leading-tight">
                      {label}
                    </span>
                  </div>
                  <p
                    style={{ color: 'var(--text-secondary)' }}
                    className="text-[11px] leading-snug mt-1 line-clamp-2"
                  >
                    {item.reason}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Role-Specific Driver, Commuter & Family Advisories */}
      {advisories.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex items-baseline justify-between gap-2 px-0.5">
            <h2 className="text-sm font-bold font-display tracking-tight">
              {ui.sections.driverAdvisories}
            </h2>
            <span
              style={{ color: 'var(--text-muted)' }}
              className="text-xs whitespace-nowrap shrink-0"
            >
              {ui.sections.liveTailoredAlerts}
            </span>
          </div>

          {advisories.map((adv) => {
            const meta = getTrafficMeta(adv.status);
            const roleLabel = ui.roles[adv.roleId] || adv.title;
            return (
              <div
                key={adv.roleId}
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: meta.borderColor,
                }}
                className="rounded-2xl border-[1.5px] p-3.5"
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-xl leading-none shrink-0" aria-hidden="true">
                      {adv.emoji}
                    </span>
                    <h3 className="text-[13px] font-bold font-display truncate">{roleLabel}</h3>
                  </div>
                  <TrafficLightBadge status={adv.status} language={language} compact />
                </div>

                <ul className="space-y-1.5">
                  {adv.bullets.map((b, i) => (
                    <li
                      key={i}
                      style={{ color: 'var(--text-secondary)' }}
                      className="text-xs leading-relaxed flex items-start gap-2"
                    >
                      <span
                        style={{ backgroundColor: meta.color }}
                        className="w-1.5 h-1.5 rounded-full mt-1.5 shrink-0"
                      />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
