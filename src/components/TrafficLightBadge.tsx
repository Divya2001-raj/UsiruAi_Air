import React from 'react';
import { getTrafficMeta } from '../lib/aqiUtils';
import { t } from '../lib/i18n';
import type { LanguageCode, TrafficStatus } from '../types/usiru';

interface TrafficLightBadgeProps {
  status: TrafficStatus;
  aqi?: number;
  compact?: boolean;
  language?: LanguageCode;
}

export const TrafficLightBadge: React.FC<TrafficLightBadgeProps> = ({
  status,
  aqi,
  compact = false,
  language = 'en-IN',
}) => {
  const meta = getTrafficMeta(status);
  const label = t(language).traffic[status].label;

  return (
    <span
      style={{
        backgroundColor: meta.softBg,
        borderColor: meta.borderColor,
        color: meta.color,
      }}
      className={`inline-flex items-center gap-1.5 rounded-full border font-display font-bold tracking-tight whitespace-nowrap shrink-0 ${
        compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
      }`}
    >
      <span
        aria-hidden="true"
        className={`rounded-full shrink-0 ${compact ? 'w-2 h-2' : 'w-2.5 h-2.5'} ${meta.dotClass}`}
      />
      <span>{label}</span>
      {typeof aqi === 'number' && (
        <span className="font-mono-tabular opacity-90">· {aqi}</span>
      )}
    </span>
  );
};
