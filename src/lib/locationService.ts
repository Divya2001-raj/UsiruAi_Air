import type { TelemetryData, UserLocation } from '../types/usiru';

export interface SearchSuggestion {
  name: string;
  displayName: string;
  lat: number;
  lon: number;
  country?: string;
  source: 'nominatim' | 'open-meteo';
}

export const POPULAR_NEIGHBORHOODS: UserLocation[] = [
  {
    name: 'Talagattapura, Bengaluru',
    displayName: 'Talagattapura, Bengaluru, Karnataka, India',
    lat: 12.8744,
    lon: 77.5355,
    source: 'search',
  },
  {
    name: 'Bellandur, Bengaluru',
    displayName: 'Bellandur, Bengaluru, Karnataka, India',
    lat: 12.9279,
    lon: 77.6762,
    source: 'search',
  },
  {
    name: 'Indiranagar, Bengaluru',
    displayName: 'Indiranagar, Bengaluru, Karnataka, India',
    lat: 12.9784,
    lon: 77.6408,
    source: 'search',
  },
  {
    name: 'Connaught Place, New Delhi',
    displayName: 'Connaught Place, New Delhi, Delhi, India',
    lat: 28.6315,
    lon: 77.2167,
    source: 'search',
  },
  {
    name: 'Bandra West, Mumbai',
    displayName: 'Bandra West, Mumbai, Maharashtra, India',
    lat: 19.0596,
    lon: 72.8295,
    source: 'search',
  },
];

export const DEFAULT_FALLBACK_LOCATION: UserLocation = {
  name: 'Talagattapura, Bengaluru',
  displayName: 'Talagattapura, Bengaluru, India',
  lat: 12.8744,
  lon: 77.5355,
  source: 'default',
};

async function reverseGeocodeBigDataCloud(lat: number, lon: number): Promise<UserLocation> {
  try {
    const res = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`,
      { signal: AbortSignal.timeout(6000) },
    );
    if (res.ok) {
      const data = (await res.json()) as {
        locality?: string;
        city?: string;
        principalSubdivision?: string;
        countryName?: string;
      };
      const neighborhood = data.locality || data.city || 'Current Area';
      const city = data.city || data.principalSubdivision || '';
      const shortName =
        city && city.toLowerCase() !== neighborhood.toLowerCase()
          ? `${neighborhood}, ${city}`
          : neighborhood;
      return {
        name: shortName,
        displayName: [neighborhood, city, data.countryName].filter(Boolean).join(', '),
        lat,
        lon,
        source: 'gps',
      };
    }
  } catch {
    // fallback label with coordinates
  }
  return {
    name: `${lat.toFixed(3)}, ${lon.toFixed(3)}`,
    displayName: `GPS Coordinates (${lat.toFixed(4)}, ${lon.toFixed(4)})`,
    lat,
    lon,
    source: 'gps',
  };
}

export async function detectIpLocation(): Promise<UserLocation | null> {
  try {
    const res = await fetch('https://ipapi.co/json/', { signal: AbortSignal.timeout(5500) });
    if (res.ok) {
      const data = (await res.json()) as {
        city?: string;
        region?: string;
        country_name?: string;
        latitude?: number;
        longitude?: number;
      };
      if (typeof data.latitude === 'number' && typeof data.longitude === 'number') {
        const name = [data.city, data.region].filter(Boolean).join(', ') || 'Detected City';
        return {
          name,
          displayName: [data.city, data.region, data.country_name].filter(Boolean).join(', '),
          lat: data.latitude,
          lon: data.longitude,
          source: 'ip',
        };
      }
    }
  } catch {
    // ignore
  }
  return null;
}

export async function detectBestLocation(): Promise<UserLocation> {
  // Tier 1: Browser GPS + BigDataCloud reverse-geocode
  if (typeof navigator !== 'undefined' && 'geolocation' in navigator) {
    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 6500,
          maximumAge: 180_000,
        });
      });
      return await reverseGeocodeBigDataCloud(
        position.coords.latitude,
        position.coords.longitude,
      );
    } catch {
      // Fall through to IP detection
    }
  }

  // Tier 2: Automatic IP fallback via ipapi.co
  const ipLoc = await detectIpLocation();
  if (ipLoc) return ipLoc;

  // Tier 3: Reliable urban default
  return DEFAULT_FALLBACK_LOCATION;
}

export async function searchNeighborhoods(query: string): Promise<SearchSuggestion[]> {
  const clean = query.trim();
  if (clean.length < 2) return [];

  // Primary: server proxy (Nominatim first with valid User-Agent -> Open-Meteo fallback)
  try {
    const res = await fetch(`/api/geocode?q=${encodeURIComponent(clean)}`, {
      signal: AbortSignal.timeout(7000),
    });
    if (res.ok) {
      const data = (await res.json()) as { results?: SearchSuggestion[] };
      if (Array.isArray(data.results) && data.results.length > 0) {
        return data.results;
      }
    }
  } catch {
    // fall through to direct browser lookup
  }

  // Direct fallback: Nominatim -> Open-Meteo
  try {
    const nomRes = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=6&q=${encodeURIComponent(clean)}`,
      { signal: AbortSignal.timeout(6000) },
    );
    if (nomRes.ok) {
      const items = (await nomRes.json()) as Array<{
        display_name: string;
        lat: string;
        lon: string;
        name?: string;
        address?: Record<string, string>;
      }>;
      if (items.length > 0) {
        return items.map((item) => {
          const addr = item.address || {};
          const hood =
            addr.suburb ||
            addr.neighbourhood ||
            addr.quarter ||
            item.name ||
            item.display_name.split(',')[0];
          const city = addr.city || addr.state_district || addr.state || '';
          return {
            name: city && city !== hood ? `${hood}, ${city}` : hood,
            displayName: item.display_name,
            lat: parseFloat(item.lat),
            lon: parseFloat(item.lon),
            country: addr.country || '',
            source: 'nominatim' as const,
          };
        });
      }
    }
  } catch {
    // fall through
  }

  try {
    const token = clean.split(',')[0].trim();
    const omRes = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(token)}&count=6&language=en&format=json`,
      { signal: AbortSignal.timeout(6000) },
    );
    if (omRes.ok) {
      const data = (await omRes.json()) as {
        results?: Array<{
          name: string;
          admin1?: string;
          country?: string;
          latitude: number;
          longitude: number;
        }>;
      };
      return (data.results || []).map((r) => ({
        name: r.admin1 ? `${r.name}, ${r.admin1}` : r.name,
        displayName: [r.name, r.admin1, r.country].filter(Boolean).join(', '),
        lat: r.latitude,
        lon: r.longitude,
        country: r.country || '',
        source: 'open-meteo' as const,
      }));
    }
  } catch {
    // ignore
  }

  return [];
}

function formatHourLabel(isoString: string): string {
  const match = isoString.match(/T(\d{2}):(\d{2})/);
  if (!match) return isoString;
  const h = parseInt(match[1], 10);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12} ${ampm}`;
}

export async function fetchAirAndWeather(lat: number, lon: number): Promise<TelemetryData> {
  // Primary: server aggregator
  try {
    const res = await fetch(`/api/air-weather?lat=${lat}&lon=${lon}`, {
      signal: AbortSignal.timeout(8500),
    });
    if (res.ok) {
      return (await res.json()) as TelemetryData;
    }
  } catch {
    // fallback directly to Open-Meteo APIs from browser
  }

  const aqUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}&current=us_aqi,pm2_5,pm10,nitrogen_dioxide&hourly=us_aqi,pm2_5&forecast_days=2&timezone=auto`;
  const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,precipitation,rain,wind_speed_10m,uv_index,visibility,weather_code&hourly=temperature_2m,precipitation_probability,uv_index,wind_speed_10m&forecast_days=2&timezone=auto`;

  const [aqRes, weatherRes] = await Promise.all([fetch(aqUrl), fetch(weatherUrl)]);
  if (!aqRes.ok || !weatherRes.ok) {
    throw new Error('Could not load live Open-Meteo air quality and weather data.');
  }

  const aqData = await aqRes.json();
  const wData = await weatherRes.json();

  const aqTimes: string[] = aqData.hourly?.time || [];
  const currentPrefix = String(wData.current?.time || aqData.current?.time || '').slice(0, 13);
  let startIdx = aqTimes.findIndex((t) => t.slice(0, 13) === currentPrefix);
  if (startIdx < 0) startIdx = 0;

  const hourly = [];
  for (let i = startIdx; i < Math.min(startIdx + 24, aqTimes.length); i++) {
    hourly.push({
      time: aqTimes[i],
      hourLabel: formatHourLabel(aqTimes[i]),
      aqi: Math.round(aqData.hourly?.us_aqi?.[i] ?? aqData.current?.us_aqi ?? 55),
      pm25: Number((aqData.hourly?.pm2_5?.[i] ?? 15).toFixed(1)),
      temp: Math.round(wData.hourly?.temperature_2m?.[i] ?? wData.current?.temperature_2m ?? 26),
      precipProb: Math.round(wData.hourly?.precipitation_probability?.[i] ?? 10),
      uvIndex: Number((wData.hourly?.uv_index?.[i] ?? 0).toFixed(1)),
      windSpeed: Number((wData.hourly?.wind_speed_10m?.[i] ?? 10).toFixed(1)),
    });
  }

  let safestIdx = 0;
  let peakIdx = 0;
  for (let i = 1; i < hourly.length; i++) {
    if (hourly[i].aqi < hourly[safestIdx].aqi) safestIdx = i;
    if (hourly[i].aqi > hourly[peakIdx].aqi) peakIdx = i;
  }

  const safest = hourly[safestIdx] || { hourLabel: '2 PM', time: '', aqi: 50 };
  const next = hourly[Math.min(safestIdx + 1, hourly.length - 1)] || safest;
  const peak = hourly[peakIdx] || safest;

  return {
    fetchedAt: new Date().toISOString(),
    current: {
      aqi: Math.round(aqData.current?.us_aqi ?? hourly[0]?.aqi ?? 55),
      pm25: Number((aqData.current?.pm2_5 ?? 14).toFixed(1)),
      pm10: Number((aqData.current?.pm10 ?? 25).toFixed(1)),
      no2: Number((aqData.current?.nitrogen_dioxide ?? 12).toFixed(1)),
      temperature: Number((wData.current?.temperature_2m ?? 26).toFixed(1)),
      precipitation: Number((wData.current?.precipitation ?? 0).toFixed(1)),
      rain: Number((wData.current?.rain ?? 0).toFixed(1)),
      precipitationProbability: hourly[0]?.precipProb ?? 0,
      windSpeed: Number((wData.current?.wind_speed_10m ?? 10).toFixed(1)),
      uvIndex: Number((wData.current?.uv_index ?? 3).toFixed(1)),
      visibility: Number(((wData.current?.visibility ?? 10000) / 1000).toFixed(1)),
      weatherCode: wData.current?.weather_code ?? 1,
    },
    hourly,
    safestWindow: {
      hourLabel: safest.hourLabel,
      endHourLabel: next.hourLabel,
      time: safest.time,
      aqi: safest.aqi,
    },
    peakHour: {
      hourLabel: peak.hourLabel,
      aqi: peak.aqi,
    },
  };
}
