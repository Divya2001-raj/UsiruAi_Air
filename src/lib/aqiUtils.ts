import type {
  DriverAdvisory,
  GearItem,
  RoleId,
  TelemetryData,
  ThemeId,
  TrafficStatus,
  WhatIfState,
} from '../types/usiru';

export const THEME_PRESETS: Array<{
  id: ThemeId;
  name: string;
  tagline: string;
  darkSwatch: string;
  lightSwatch: string;
  accentSwatch: string;
}> = [
  {
    id: 'obsidian',
    name: 'Obsidian Monochrome',
    tagline: 'Pitch-black & paper-white',
    darkSwatch: '#09090B',
    lightSwatch: '#FAFAFA',
    accentSwatch: '#71717A',
  },
  {
    id: 'forest',
    name: 'Usiru Forest',
    tagline: 'Deep pine & misty sage',
    darkSwatch: '#07120E',
    lightSwatch: '#F3F7F5',
    accentSwatch: '#10B981',
  },
  {
    id: 'autumn',
    name: 'Autumn Wind',
    tagline: 'Espresso, terracotta & moss',
    darkSwatch: '#120D0A',
    lightSwatch: '#FAF6F2',
    accentSwatch: '#D3380C',
  },
  {
    id: 'nordic',
    name: 'Nordic Ozone',
    tagline: 'Midnight navy & glacier cyan',
    darkSwatch: '#080E1A',
    lightSwatch: '#F4F8FB',
    accentSwatch: '#38BDF8',
  },
  {
    id: 'solar',
    name: 'Solar Amber',
    tagline: 'Volcanic slate & warm ochre',
    darkSwatch: '#11100D',
    lightSwatch: '#FDFBF7',
    accentSwatch: '#F59E0B',
  },
];

export const ROLE_OPTIONS: Array<{
  id: RoleId;
  emoji: string;
  label: string;
  shortLabel: string;
}> = [
  { id: 'bike', emoji: '🏍️', label: 'Bike / Scooter', shortLabel: 'Bike / Scooter' },
  { id: 'car', emoji: '🚗', label: 'Car Driver', shortLabel: 'Car Driver' },
  { id: 'auto', emoji: '🛺', label: 'Auto / Cab', shortLabel: 'Auto / Cab' },
  { id: 'walker', emoji: '🚶', label: 'Walker / Transit', shortLabel: 'Walker / Transit' },
  { id: 'toddler', emoji: '👶', label: 'Toddler / Child', shortLabel: 'Toddler / Child' },
  { id: 'asthma', emoji: '🫁', label: 'Asthma Care', shortLabel: 'Asthma Care' },
  { id: 'school', emoji: '🏫', label: 'Teacher / School', shortLabel: 'Teacher / School' },
  { id: 'noPurifier', emoji: '🚫', label: 'No Purifier', shortLabel: 'No Purifier' },
];

export function getTrafficStatus(aqi: number): TrafficStatus {
  if (aqi <= 50) return 'SAFE';
  if (aqi <= 150) return 'CAUTION';
  return 'SEVERE';
}

export function getTrafficMeta(status: TrafficStatus): {
  label: string;
  shortLabel: string;
  color: string;
  softBg: string;
  borderColor: string;
  dotClass: string;
  description: string;
} {
  if (status === 'SAFE') {
    return {
      label: 'SAFE',
      shortLabel: 'SAFE',
      color: '#10B981',
      softBg: 'var(--tl-safe-soft)',
      borderColor: 'var(--tl-safe-border)',
      dotClass: 'tl-dot-safe',
      description: 'Clean breathing air — normal outdoor commute and cross-ventilation.',
    };
  }
  if (status === 'CAUTION') {
    return {
      label: 'CAUTION',
      shortLabel: 'CAUTION',
      color: '#F59E0B',
      softBg: 'var(--tl-caution-soft)',
      borderColor: 'var(--tl-caution-border)',
      dotClass: 'tl-dot-caution',
      description: 'Moderate haze & traffic particulate — cover face on main roads, protect sensitive lungs.',
    };
  }
  return {
    label: 'SEVERE SMOG',
    shortLabel: 'SEVERE SMOG',
    color: '#EF4444',
    softBg: 'var(--tl-severe-soft)',
    borderColor: 'var(--tl-severe-border)',
    dotClass: 'tl-dot-severe',
    description: 'High particulate danger — wear N95 outdoors, switch AC to recirculate, shift to Plan B.',
  };
}

export function describeWeatherCode(code: number): { label: string; emoji: string } {
  if (code === 0) return { label: 'Clear Sky', emoji: '☀️' };
  if (code <= 3) return { label: 'Partly Cloudy', emoji: '⛅' };
  if (code === 45 || code === 48) return { label: 'Hazy Fog', emoji: '🌫️' };
  if (code >= 51 && code <= 57) return { label: 'Light Drizzle', emoji: '🌦️' };
  if (code >= 61 && code <= 67) return { label: 'Rain Showers', emoji: '🌧️' };
  if (code >= 71 && code <= 77) return { label: 'Snow / Sleet', emoji: '❄️' };
  if (code >= 80 && code <= 82) return { label: 'Heavy Rain', emoji: '⛈️' };
  if (code >= 95) return { label: 'Thunderstorm', emoji: '🌩️' };
  return { label: 'Urban Haze', emoji: '🌤️' };
}

export function buildSimulatedSevereTelemetry(base?: TelemetryData | null): TelemetryData {
  const now = new Date();
  const baseHour = now.getHours();
  const curveOffsets = [
    0, -18, -32, -55, -85, -135, -175, -195, -180, -145, -105, -65, -30, -10, 12, 22, 15, -5,
    -25, -45, -75, -110, -140, -120,
  ];

  const hourly = curveOffsets.map((delta, i) => {
    const h = (baseHour + i) % 24;
    const ampm = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 === 0 ? 12 : h % 12;
    const aqi = Math.max(128, Math.min(390, 360 + delta));
    return {
      time: new Date(now.getTime() + i * 3600_000).toISOString(),
      hourLabel: `${h12} ${ampm}`,
      aqi,
      pm25: Number((aqi * 0.62).toFixed(1)),
      temp: h >= 12 && h <= 16 ? 31 : 24,
      precipProb: i < 5 ? 82 : i < 10 ? 55 : 25,
      uvIndex: h >= 11 && h <= 15 ? 6.8 : 1.2,
      windSpeed: i < 6 ? 24.5 : 14.0,
    };
  });

  let safestIdx = 0;
  let peakIdx = 0;
  for (let i = 1; i < hourly.length; i++) {
    if (hourly[i].aqi < hourly[safestIdx].aqi) safestIdx = i;
    if (hourly[i].aqi > hourly[peakIdx].aqi) peakIdx = i;
  }

  return {
    fetchedAt: now.toISOString(),
    current: {
      aqi: 360,
      pm25: 234.6,
      pm10: 348.2,
      no2: 86.4,
      temperature: base ? Math.max(25, Math.round(base.current.temperature)) : 28.5,
      precipitation: 4.8,
      rain: 4.6,
      precipitationProbability: 86,
      windSpeed: 24.4,
      uvIndex: 6.4,
      visibility: 1.4,
      weatherCode: 63,
    },
    hourly,
    safestWindow: {
      hourLabel: hourly[safestIdx].hourLabel,
      endHourLabel: hourly[Math.min(safestIdx + 1, hourly.length - 1)].hourLabel,
      time: hourly[safestIdx].time,
      aqi: hourly[safestIdx].aqi,
    },
    peakHour: {
      hourLabel: hourly[peakIdx].hourLabel,
      aqi: hourly[peakIdx].aqi,
    },
  };
}

export function computeGearAdvisor(
  telemetry: TelemetryData,
  activeRoles: RoleId[],
): GearItem[] {
  const c = telemetry.current;
  const heavyTraffic = activeRoles.includes('bike') || activeRoles.includes('auto');

  const needUmbrella = c.precipitationProbability > 40 || c.rain > 0 || c.precipitation > 0.2;
  const needCap = c.uvIndex >= 6 || c.temperature > 30;
  const needVeil = c.windSpeed > 18 || c.pm10 >= 55 || c.aqi > 75;
  const needMask = c.aqi > 150 || (c.aqi > 100 && heavyTraffic) || (c.aqi > 80 && activeRoles.includes('asthma'));

  return [
    {
      id: 'mask',
      emoji: '😷',
      label: 'N95 Mask',
      reason: needMask
        ? c.aqi > 150
          ? `AQI ${c.aqi} severe smog — sealed N95 required`
          : `Heavy traffic particulate (PM2.5 ${c.pm25})`
        : `Standby — air is manageable (AQI ${c.aqi})`,
      active: needMask,
      animationClass: needMask ? 'animate-mask-pulse' : '',
      status: c.aqi > 150 ? 'SEVERE' : c.aqi > 50 ? 'CAUTION' : 'SAFE',
    },
    {
      id: 'umbrella',
      emoji: '☔',
      label: 'Umbrella',
      reason: needUmbrella
        ? `${c.rain > 0 ? `${c.rain} mm active rain` : `${c.precipitationProbability}% rain chance`} — carry rain cover`
        : `Dry skies (${c.precipitationProbability}% rain chance)`,
      active: needUmbrella,
      animationClass: needUmbrella ? 'animate-umbrella-sway' : '',
      status: needUmbrella ? 'CAUTION' : 'SAFE',
    },
    {
      id: 'veil',
      emoji: '🧕',
      secondaryEmoji: '🧣',
      label: 'Veil / Scarf',
      reason: needVeil
        ? `Wind ${c.windSpeed} km/h & PM10 ${c.pm10} — shield hair, face & neck`
        : `Calm dust drift (Wind ${c.windSpeed} km/h)`,
      active: needVeil,
      animationClass: needVeil ? 'animate-veil-wave' : '',
      status: c.aqi > 150 ? 'SEVERE' : needVeil ? 'CAUTION' : 'SAFE',
    },
    {
      id: 'cap',
      emoji: '🧢',
      secondaryEmoji: '🕶️',
      label: 'Sun Cap & Shades',
      reason: needCap
        ? `UV ${c.uvIndex} · ${c.temperature}°C — shade eyes & scalp`
        : `Mild UV (${c.uvIndex}) & ${c.temperature}°C`,
      active: needCap,
      animationClass: needCap ? 'animate-cap-bounce' : '',
      status: needCap ? 'CAUTION' : 'SAFE',
    },
  ];
}

export function computeDriverAdvisories(
  telemetry: TelemetryData,
  activeRoles: RoleId[],
  asthmaCareNote: string,
): DriverAdvisory[] {
  const c = telemetry.current;
  const status = getTrafficStatus(c.aqi);
  const isRain = c.rain > 0 || c.precipitation > 0.2 || c.precipitationProbability > 45;
  const lowVis = c.visibility < 4 || c.aqi > 150;
  const list: DriverAdvisory[] = [];

  if (activeRoles.includes('bike')) {
    const bullets: string[] = [];
    if (status === 'SEVERE' || status === 'CAUTION') {
      bullets.push(
        `Keep full-face helmet visor down with a fitted ${status === 'SEVERE' ? 'N95 mask' : 'N95 mask or snug cotton veil'} underneath.`,
      );
      bullets.push(
        'Take parallel residential side streets instead of arterial bumper-to-bumper corridors to cut tailpipe PM2.5.',
      );
    } else {
      bullets.push('Clear visibility and low particulate — standard visor protection is sufficient.');
    }
    if (isRain) {
      bullets.push(
        `Wet-road braking alert (${c.precipitationProbability}% rain): increase stopping distance by 2x and avoid painted lane markings.`,
      );
    }
    list.push({
      roleId: 'bike',
      emoji: '🏍️',
      title: 'Bike / Scooter Rider Advisory',
      status: isRain && status === 'SAFE' ? 'CAUTION' : status,
      bullets,
    });
  }

  if (activeRoles.includes('car')) {
    const bullets: string[] = [];
    if (status === 'SEVERE' || status === 'CAUTION') {
      bullets.push(
        'Switch cabin AC to RECIRCULATE mode immediately to block outside diesel & exhaust intake.',
      );
      bullets.push(
        'Check your cabin air filter (upgrade to HEPA/activated carbon if overdue) and avoid idling at junctions.',
      );
    } else {
      bullets.push('Fresh-air intake is safe on open stretches; toggle Recirculate inside tunnels or dense traffic.');
    }
    if (lowVis || isRain) {
      bullets.push(
        `Low-beam headlight alert (visibility ${c.visibility} km${isRain ? ', wet roads' : ''}) — avoid high beams in smog/haze.`,
      );
    }
    list.push({
      roleId: 'car',
      emoji: '🚗',
      title: 'Car Driver Cabin Advisory',
      status: lowVis && status === 'SAFE' ? 'CAUTION' : status,
      bullets,
    });
  }

  if (activeRoles.includes('auto')) {
    list.push({
      roleId: 'auto',
      emoji: '🛺',
      title: 'Auto / Cab Passenger Advisory',
      status,
      bullets: [
        status === 'SEVERE'
          ? 'Keep an N95 mask sealed while waiting at signals — open auto-rickshaws sit directly in exhaust plumes.'
          : 'Prefer closed-window AC cab or wear a scarf/veil across nose & mouth on congested roads.',
        isRain
          ? 'Ask driver to fasten side rain flaps early before waterlogging builds.'
          : `Best low-smog window to travel today: ${telemetry.safestWindow.hourLabel}–${telemetry.safestWindow.endHourLabel} (AQI ${telemetry.safestWindow.aqi}).`,
      ],
    });
  }

  if (activeRoles.includes('walker')) {
    list.push({
      roleId: 'walker',
      emoji: '🚶',
      title: 'Walker & Transit Commuter',
      status,
      bullets: [
        status === 'SEVERE'
          ? 'Swap roadside walks for enclosed metro/bus corridors and wear an N95 mask at stations.'
          : 'Walk on tree-lined inner footpaths set back from main traffic lanes.',
        `Lowest-AQI outdoor walking window: ${telemetry.safestWindow.hourLabel} (AQI ${telemetry.safestWindow.aqi}).`,
      ],
    });
  }

  if (activeRoles.includes('toddler')) {
    list.push({
      roleId: 'toddler',
      emoji: '👶',
      title: 'Toddler / Child Protection',
      status,
      bullets: [
        status === 'SEVERE'
          ? 'Move playground time indoors (library, indoor play zone, or home sensory play) — strollers sit closer to exhaust height.'
          : status === 'CAUTION'
            ? `Limit active outdoor play to ${telemetry.safestWindow.hourLabel} when AQI dips to ${telemetry.safestWindow.aqi}.`
            : 'Safe for outdoor park play; carry water and sun protection.',
        'Wash face, hands, and change outer clothes after returning from busy roads.',
      ],
    });
  }

  if (activeRoles.includes('asthma')) {
    list.push({
      roleId: 'asthma',
      emoji: '🫁',
      title: 'Asthma-Aware Care Alignment',
      status,
      bullets: [
        asthmaCareNote.trim()
          ? `Following your clinician note: "${asthmaCareNote.trim()}"`
          : 'Follow your personal clinician-prescribed asthma action plan; add your care instructions above so Usiru AI plans around them.',
        status === 'SEVERE'
          ? 'Avoid outdoor exertion today and keep indoor doors sealed during peak haze.'
          : `Schedule essential errands near ${telemetry.safestWindow.hourLabel} (lowest AQI ${telemetry.safestWindow.aqi}).`,
      ],
    });
  }

  if (activeRoles.includes('school')) {
    list.push({
      roleId: 'school',
      emoji: '🏫',
      title: 'Teacher / School Operations',
      status,
      bullets: [
        status === 'SEVERE'
          ? 'Move PE and assembly indoors; keep classroom windows closed except during the briefest low-AQI midday dip.'
          : 'Ask drop-off vehicles to turn off engines at the school gate (No-Idling Zone).',
      ],
    });
  }

  if (activeRoles.includes('noPurifier')) {
    list.push({
      roleId: 'noPurifier',
      emoji: '🚫',
      title: 'No-Purifier Budget Home Tip',
      status,
      bullets: [
        'Wet-mop floors instead of dry-sweeping so settled PM2.5/PM10 does not re-suspend.',
        `Seal front-door gaps with a rolled damp towel during peak haze (${telemetry.peakHour.hourLabel}), then cross-ventilate at ${telemetry.safestWindow.hourLabel} (AQI ${telemetry.safestWindow.aqi}).`,
      ],
    });
  }

  return list;
}

export function calculateWhatIfExposure(
  baseAqi: number,
  safestAqi: number,
  whatIf: WhatIfState,
): {
  effectiveAqi: number;
  reductionPct: number;
  effectiveStatus: TrafficStatus;
  appliedActions: string[];
} {
  let aqi = baseAqi;
  const appliedActions: string[] = [];

  if (whatIf.shiftToSafestWindow && safestAqi < aqi) {
    aqi = Math.round(aqi * 0.3 + safestAqi * 0.7);
    appliedActions.push('Shifted outing to lowest-AQI window');
  }
  if (whatIf.usePlanBIndoors) {
    aqi = Math.round(aqi * 0.52);
    appliedActions.push('Switched to indoor Plan B space');
  }
  if (whatIf.switchBikeToMetro) {
    aqi = Math.round(aqi * 0.62);
    appliedActions.push('Swapped exposed bike ride for enclosed Metro');
  }
  if (whatIf.acRecirculateMode) {
    aqi = Math.round(aqi * 0.68);
    appliedActions.push('Enabled Car AC Recirculate mode');
  }
  if (whatIf.wearN95Mask) {
    aqi = Math.round(aqi * 0.35);
    appliedActions.push('Wore fitted N95 particulate mask');
  }

  const effectiveAqi = Math.max(8, Math.min(baseAqi, aqi));
  const reductionPct =
    baseAqi > 0 ? Math.max(0, Math.round(((baseAqi - effectiveAqi) / baseAqi) * 100)) : 0;

  return {
    effectiveAqi,
    reductionPct,
    effectiveStatus: getTrafficStatus(effectiveAqi),
    appliedActions,
  };
}
