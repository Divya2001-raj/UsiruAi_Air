import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer } from 'ws';
import { GoogleGenAI, Modality, Type } from '@google/genai';
import type { FunctionDeclaration, LiveServerMessage } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Shared server-side Gemini SDK client with required telemetry User-Agent header
function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

interface GeoResult {
  name: string;
  displayName: string;
  lat: number;
  lon: number;
  country?: string;
  source: 'google-places' | 'nominatim' | 'open-meteo';
}

interface HourlyPoint {
  time: string;
  hourLabel: string;
  aqi: number;
  pm25: number;
  temp: number;
  precipProb: number;
  uvIndex: number;
  windSpeed: number;
}

interface TelemetryBundle {
  fetchedAt: string;
  current: {
    aqi: number;
    pm25: number;
    pm10: number;
    no2: number;
    temperature: number;
    precipitation: number;
    rain: number;
    precipitationProbability: number;
    windSpeed: number;
    uvIndex: number;
    visibility: number;
    weatherCode: number;
  };
  hourly: HourlyPoint[];
  safestWindow: {
    hourLabel: string;
    time: string;
    aqi: number;
    endHourLabel: string;
  };
  peakHour: {
    hourLabel: string;
    aqi: number;
  };
}

function formatHourLabel(isoString: string): string {
  const match = isoString.match(/T(\d{2}):(\d{2})/);
  if (!match) return isoString;
  const h = parseInt(match[1], 10);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12} ${ampm}`;
}

async function geocodeLocation(query: string): Promise<GeoResult[]> {
  const cleanQuery = query.trim();
  if (!cleanQuery) return [];

  // 0. Try Google Places API (New) Text Search first when server key is configured
  const mapsKey = process.env.GOOGLE_MAPS_API_KEY || process.env.VITE_GOOGLE_MAPS_API_KEY;
  if (mapsKey) {
    try {
      const gpRes = await fetch('https://places.googleapis.com/v1/places:searchText', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': mapsKey,
          'X-Goog-FieldMask': 'places.displayName,places.formattedAddress,places.location',
        },
        body: JSON.stringify({
          textQuery: cleanQuery,
          maxResultCount: 5,
        }),
        signal: AbortSignal.timeout(4500),
      });
      if (gpRes.ok) {
        const gpData = (await gpRes.json()) as {
          places?: Array<{
            displayName?: { text?: string };
            formattedAddress?: string;
            location?: { latitude?: number; longitude?: number };
          }>;
        };
        const valid = (gpData.places || []).filter(
          (p) => typeof p.location?.latitude === 'number' && typeof p.location?.longitude === 'number',
        );
        if (valid.length > 0) {
          return valid.map((p) => {
            const addr = p.formattedAddress || p.displayName?.text || cleanQuery;
            const title = p.displayName?.text || addr.split(',')[0].trim();
            const parts = addr.split(',').map((s) => s.trim());
            const cityPart = parts.length > 1 ? parts[1] : '';
            const shortName =
              cityPart && cityPart.toLowerCase() !== title.toLowerCase()
                ? `${title}, ${cityPart}`
                : title;
            return {
              name: shortName,
              displayName: addr,
              lat: p.location!.latitude!,
              lon: p.location!.longitude!,
              source: 'google-places' as const,
            };
          });
        }
      }
    } catch {
      // Fall through cleanly to Nominatim + Open-Meteo
    }
  }

  // 1. Try OpenStreetMap Nominatim next
  try {
    const nomUrl = `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=6&q=${encodeURIComponent(cleanQuery)}`;
    const nomRes = await fetch(nomUrl, {
      headers: {
        'User-Agent': 'UsiruAI-PWA/1.0 (urban-air-planner)',
        'Accept-Language': 'en',
      },
      signal: AbortSignal.timeout(6500),
    });
    if (nomRes.ok) {
      const items = (await nomRes.json()) as Array<{
        display_name: string;
        lat: string;
        lon: string;
        name?: string;
        address?: Record<string, string>;
      }>;
      if (Array.isArray(items) && items.length > 0) {
        return items.map((item) => {
          const addr = item.address || {};
          const neighbourhood =
            addr.suburb ||
            addr.neighbourhood ||
            addr.quarter ||
            addr.village ||
            addr.town ||
            item.name ||
            item.display_name.split(',')[0];
          const city =
            addr.city ||
            addr.state_district ||
            addr.county ||
            addr.state ||
            '';
          const shortName =
            city && city.toLowerCase() !== neighbourhood.toLowerCase()
              ? `${neighbourhood}, ${city}`
              : neighbourhood;
          return {
            name: shortName,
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
    // Fall through to Open-Meteo geocoding
  }

  // 2. Fallback to Open-Meteo Geocoding API
  try {
    const primaryToken = cleanQuery.split(',')[0].trim();
    const omUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(primaryToken)}&count=6&language=en&format=json`;
    const omRes = await fetch(omUrl, { signal: AbortSignal.timeout(6500) });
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
      if (data.results && data.results.length > 0) {
        return data.results.map((r) => {
          const parts = [r.name, r.admin1, r.country].filter(Boolean);
          return {
            name: r.admin1 ? `${r.name}, ${r.admin1}` : r.name,
            displayName: parts.join(', '),
            lat: r.latitude,
            lon: r.longitude,
            country: r.country || '',
            source: 'open-meteo' as const,
          };
        });
      }
    }
  } catch {
    // ignore
  }

  return [];
}

async function fetchLiveAirAndWeather(lat: number, lon: number): Promise<TelemetryBundle> {
  const aqUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}&current=us_aqi,pm2_5,pm10,nitrogen_dioxide&hourly=us_aqi,pm2_5&forecast_days=2&timezone=auto`;
  const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,precipitation,rain,wind_speed_10m,uv_index,visibility,weather_code&hourly=temperature_2m,precipitation_probability,uv_index,wind_speed_10m&forecast_days=2&timezone=auto`;

  const [aqRes, weatherRes] = await Promise.all([
    fetch(aqUrl, { signal: AbortSignal.timeout(8000) }),
    fetch(weatherUrl, { signal: AbortSignal.timeout(8000) }),
  ]);

  if (!aqRes.ok || !weatherRes.ok) {
    throw new Error('Failed to fetch live air quality or weather data from Open-Meteo.');
  }

  const aqData = (await aqRes.json()) as {
    current?: {
      time?: string;
      us_aqi?: number;
      pm2_5?: number;
      pm10?: number;
      nitrogen_dioxide?: number;
    };
    hourly?: {
      time?: string[];
      us_aqi?: Array<number | null>;
      pm2_5?: Array<number | null>;
    };
  };

  const wData = (await weatherRes.json()) as {
    current?: {
      time?: string;
      temperature_2m?: number;
      precipitation?: number;
      rain?: number;
      wind_speed_10m?: number;
      uv_index?: number;
      visibility?: number;
      weather_code?: number;
    };
    hourly?: {
      time?: string[];
      temperature_2m?: Array<number | null>;
      precipitation_probability?: Array<number | null>;
      uv_index?: Array<number | null>;
      wind_speed_10m?: Array<number | null>;
    };
  };

  const aqTimes = aqData.hourly?.time || [];
  const currentTimePrefix = (wData.current?.time || aqData.current?.time || '').slice(0, 13);
  let startIndex = aqTimes.findIndex((t) => t.slice(0, 13) === currentTimePrefix);
  if (startIndex < 0) startIndex = 0;

  const hourly: HourlyPoint[] = [];
  for (let i = startIndex; i < Math.min(startIndex + 24, aqTimes.length); i++) {
    const time = aqTimes[i];
    const aqi = Math.round(aqData.hourly?.us_aqi?.[i] ?? aqData.current?.us_aqi ?? 55);
    const pm25 = Number((aqData.hourly?.pm2_5?.[i] ?? aqData.current?.pm2_5 ?? 15).toFixed(1));
    const temp = Math.round(wData.hourly?.temperature_2m?.[i] ?? wData.current?.temperature_2m ?? 26);
    const precipProb = Math.round(wData.hourly?.precipitation_probability?.[i] ?? 10);
    const uvIndex = Number((wData.hourly?.uv_index?.[i] ?? 0).toFixed(1));
    const windSpeed = Number(
      (wData.hourly?.wind_speed_10m?.[i] ?? wData.current?.wind_speed_10m ?? 10).toFixed(1),
    );

    hourly.push({
      time,
      hourLabel: formatHourLabel(time),
      aqi,
      pm25,
      temp,
      precipProb,
      uvIndex,
      windSpeed,
    });
  }

  let safestIdx = 0;
  let peakIdx = 0;
  for (let i = 1; i < hourly.length; i++) {
    if (hourly[i].aqi < hourly[safestIdx].aqi) safestIdx = i;
    if (hourly[i].aqi > hourly[peakIdx].aqi) peakIdx = i;
  }

  const safestPoint = hourly[safestIdx] || {
    hourLabel: '2 PM',
    time: '',
    aqi: Math.round(aqData.current?.us_aqi ?? 60),
  };
  const nextHourPoint = hourly[Math.min(safestIdx + 1, hourly.length - 1)] || safestPoint;
  const peakPoint = hourly[peakIdx] || safestPoint;

  return {
    fetchedAt: new Date().toISOString(),
    current: {
      aqi: Math.round(aqData.current?.us_aqi ?? hourly[0]?.aqi ?? 60),
      pm25: Number((aqData.current?.pm2_5 ?? 16).toFixed(1)),
      pm10: Number((aqData.current?.pm10 ?? 28).toFixed(1)),
      no2: Number((aqData.current?.nitrogen_dioxide ?? 14).toFixed(1)),
      temperature: Number((wData.current?.temperature_2m ?? 26).toFixed(1)),
      precipitation: Number((wData.current?.precipitation ?? 0).toFixed(1)),
      rain: Number((wData.current?.rain ?? 0).toFixed(1)),
      precipitationProbability: hourly[0]?.precipProb ?? 0,
      windSpeed: Number((wData.current?.wind_speed_10m ?? 11).toFixed(1)),
      uvIndex: Number((wData.current?.uv_index ?? 4).toFixed(1)),
      visibility: Number(((wData.current?.visibility ?? 10000) / 1000).toFixed(1)),
      weatherCode: wData.current?.weather_code ?? 1,
    },
    hourly,
    safestWindow: {
      hourLabel: safestPoint.hourLabel,
      endHourLabel: nextHourPoint.hourLabel,
      time: safestPoint.time,
      aqi: safestPoint.aqi,
    },
    peakHour: {
      hourLabel: peakPoint.hourLabel,
      aqi: peakPoint.aqi,
    },
  };
}

function extractJsonObject(raw: string): Record<string, unknown> | null {
  const trimmed = raw.trim();
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenceMatch ? fenceMatch[1].trim() : trimmed;

  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) return null;

  try {
    return JSON.parse(candidate.slice(start, end + 1)) as Record<string, unknown>;
  } catch {
    return null;
  }
}

const getLocationAirQualityTool: FunctionDeclaration = {
  name: 'get_location_air_quality_and_weather',
  description:
    'Look up live US AQI, PM2.5, PM10, temperature, UV index, rain, wind speed, visibility, and 24-hour safest air window for any neighborhood, road, or city mentioned by the user.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      location_name: {
        type: Type.STRING,
        description:
          'Neighborhood, street, or city name to resolve, e.g. "Bellandur, Bengaluru", "Outer Ring Road, Bengaluru", "Indiranagar, Bengaluru".',
      },
    },
    required: ['location_name'],
  },
};

async function queryGoogleMapsGrounding(
  ai: GoogleGenAI,
  lat: number,
  lon: number,
  areaName: string,
  userPrompt: string,
): Promise<{
  summary: string;
  places: Array<{ title: string; uri: string; snippet?: string }>;
}> {
  try {
    // Note: googleMaps grounding MUST NOT set responseMimeType or responseSchema
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Find 3 real, cleaner indoor public spaces (public libraries, community centers, indoor civic halls, or metro hubs with wheelchair access if available) near ${areaName} relevant to: "${userPrompt || 'clean indoor air refuge'}". Mention live opening hours and accessibility briefly.`,
      config: {
        tools: [{ googleMaps: {} }],
        toolConfig: {
          retrievalConfig: {
            latLng: {
              latitude: lat,
              longitude: lon,
            },
          },
        },
      },
    });

    const chunks =
      (response.candidates?.[0]?.groundingMetadata?.groundingChunks as Array<{
        maps?: {
          uri?: string;
          title?: string;
          placeAnswerSources?: {
            reviewSnippets?: Array<{ content?: string }>;
          };
        };
      }>) || [];

    const places = chunks
      .map((c) => {
        if (!c.maps?.uri) return null;
        const snippet = c.maps.placeAnswerSources?.reviewSnippets?.[0]?.content;
        return {
          title: c.maps.title || 'Google Maps Place',
          uri: c.maps.uri,
          snippet,
        };
      })
      .filter(
        (p): p is { title: string; uri: string; snippet: string | undefined } => p !== null,
      )
      .slice(0, 6);

    return {
      summary: response.text || '',
      places,
    };
  } catch {
    return { summary: '', places: [] };
  }
}

async function startServer() {
  const app = express();
  const server = http.createServer(app);
  app.use(express.json({ limit: '16mb' }));

  // 0. Public Maps JS browser key config (never exposes GEMINI_API_KEY)
  app.get('/api/maps-config', (_req, res) => {
    const apiKey =
      process.env.VITE_GOOGLE_MAPS_API_KEY || process.env.GOOGLE_MAPS_API_KEY || '';
    res.json({ apiKey });
  });

  // 1. Fallback Geocoding proxy (used when Maps JS Places library is unavailable or server-side tool resolves areas)
  app.get('/api/geocode', async (req, res) => {
    const q = String(req.query.q || '').trim();
    if (!q || q.length < 2) {
      res.json({ results: [] });
      return;
    }
    try {
      const results = await geocodeLocation(q);
      res.json({ results });
    } catch (err) {
      res.status(502).json({
        error: 'Unable to search locations right now.',
        details: err instanceof Error ? err.message : String(err),
      });
    }
  });

  // 2. Live Open-Meteo Air Quality + Weather aggregator
  app.get('/api/air-weather', async (req, res) => {
    const lat = Number(req.query.lat);
    const lon = Number(req.query.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
      res.status(400).json({ error: 'Valid lat and lon query parameters are required.' });
      return;
    }
    try {
      const bundle = await fetchLiveAirAndWeather(lat, lon);
      res.json(bundle);
    } catch (err) {
      res.status(502).json({
        error: 'Unable to fetch live air quality and weather data.',
        details: err instanceof Error ? err.message : String(err),
      });
    }
  });

  // 3. Dedicated Audio Transcription endpoint using gemini-3.5-transcribe
  app.post('/api/transcribe', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(500).json({
        error:
          'Gemini API key is not configured on the server. Check Settings > Secrets.',
      });
      return;
    }

    const { audioBase64, mimeType, languageCode = 'en-IN', languageName = 'English' } = req.body as {
      audioBase64?: string;
      mimeType?: string;
      languageCode?: string;
      languageName?: string;
    };

    if (!audioBase64) {
      res.status(400).json({ error: 'Audio recording payload is required.' });
      return;
    }

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3.5-transcribe',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: mimeType || 'audio/webm',
                data: audioBase64,
              },
            },
            {
              text: `Transcribe the spoken audio accurately. The speaker's active language is ${languageName} (${languageCode}), and they may speak in native ${languageName} or natural regional+English code-mixed speech (e.g., Kanglish, Hinglish, Tanglish, Tenglish, Banglish). Return ONLY the transcribed text without extra commentary.`,
            },
          ],
        },
      });

      res.json({ transcript: (response.text || '').trim() });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      res.status(500).json({ error: `Audio transcription failed: ${message}` });
    }
  });

  // 4. Standalone Google Maps Grounding lookup for nearby clean-air refuges (gemini-4-hydrogen + googleMaps)
  app.post('/api/agent/maps-grounding', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(500).json({ error: 'Gemini API key is not configured on the server.' });
      return;
    }
    const { lat, lon, areaName, prompt } = req.body as {
      lat?: number;
      lon?: number;
      areaName?: string;
      prompt?: string;
    };
    if (typeof lat !== 'number' || typeof lon !== 'number') {
      res.status(400).json({ error: 'Valid lat and lon are required.' });
      return;
    }
    const grounded = await queryGoogleMapsGrounding(
      ai,
      lat,
      lon,
      areaName || 'current neighborhood',
      prompt || 'nearby public library and clean indoor community center',
    );
    res.json(grounded);
  });

  // 5. Autonomous Gemini 4 Hydrogen Day Planner (Function Calling + Google Search Grounding + Google Maps Grounding + Multimodal)
  app.post('/api/agent/plan', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(500).json({
        error:
          'Gemini API key is not configured on the server. Please check Settings > Secrets.',
      });
      return;
    }

    const {
      prompt,
      currentLocation,
      currentTelemetry,
      simulatedMode,
      activeRoles = [],
      asthmaCareNote = '',
      imageBase64,
      imageMimeType,
      selectedLanguage = { code: 'en-IN', englishName: 'English', nativeName: 'English' },
    } = req.body as {
      prompt?: string;
      currentLocation?: { name: string; lat: number; lon: number };
      currentTelemetry?: TelemetryBundle;
      simulatedMode?: boolean;
      activeRoles?: string[];
      asthmaCareNote?: string;
      imageBase64?: string;
      imageMimeType?: string;
      selectedLanguage?: { code: string; englishName: string; nativeName: string };
    };

    const userPrompt = (prompt || '').trim();
    if (!userPrompt && !imageBase64) {
      res.status(400).json({ error: 'Please enter a day plan question or attach a photo.' });
      return;
    }

    try {
      let resolvedLocation: GeoResult | null = null;
      let resolvedTelemetry: TelemetryBundle | null = null;
      const routeStops: Array<{ location: GeoResult; telemetry: TelemetryBundle }> = [];
      let toolUsed = false;

      // STEP 1: Autonomous location tool resolution via gemini-4-hydrogen
      if (userPrompt.length > 0 && !simulatedMode) {
        const toolCheckPrompt = `Current active location in app: ${currentLocation?.name || 'Unknown'}.
User request: "${userPrompt}"
If the user mentions ANY specific neighborhood, road (like Outer Ring Road), landmark, or city (or an origin and destination) to check air quality, rain, weather, or commute between, call get_location_air_quality_and_weather for each mentioned location (up to 2). If the user only refers to "here" or their current area without naming another place, reply "USE_CURRENT".`;

        const step1Res = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: toolCheckPrompt,
          config: {
            tools: [{ functionDeclarations: [getLocationAirQualityTool] }],
          },
        });

        const calls = step1Res.functionCalls || [];
        if (calls.length > 0) {
          toolUsed = true;
          for (const call of calls.slice(0, 2)) {
            if (call.name === 'get_location_air_quality_and_weather') {
              const locQuery = String(
                (call.args as Record<string, unknown>)?.location_name || '',
              ).trim();
              if (locQuery) {
                const geoMatches = await geocodeLocation(locQuery);
                if (geoMatches.length > 0) {
                  const topMatch = geoMatches[0];
                  try {
                    const liveData = await fetchLiveAirAndWeather(topMatch.lat, topMatch.lon);
                    routeStops.push({ location: topMatch, telemetry: liveData });
                    if (!resolvedLocation) {
                      resolvedLocation = topMatch;
                      resolvedTelemetry = liveData;
                    }
                  } catch {
                    // continue
                  }
                }
              }
            }
          }
        }
      }

      const activeLocName = resolvedLocation?.name || currentLocation?.name || 'Current Location';
      const activeLat = resolvedLocation?.lat ?? currentLocation?.lat ?? 12.9716;
      const activeLon = resolvedLocation?.lon ?? currentLocation?.lon ?? 77.5946;
      const activeData = resolvedTelemetry || currentTelemetry;

      const stopsContext =
        routeStops.length > 0
          ? routeStops
              .map(
                (s) =>
                  `- ${s.location.name} (${s.location.lat.toFixed(4)}, ${s.location.lon.toFixed(4)}): US AQI ${s.telemetry.current.aqi}, PM2.5 ${s.telemetry.current.pm25} µg/m³, PM10 ${s.telemetry.current.pm10} µg/m³, Temp ${s.telemetry.current.temperature}°C, Rain ${s.telemetry.current.rain} mm (${s.telemetry.current.precipitationProbability}% prob), Wind ${s.telemetry.current.windSpeed} km/h, UV ${s.telemetry.current.uvIndex}, Visibility ${s.telemetry.current.visibility} km, Lowest-AQI hour: ${s.telemetry.safestWindow.hourLabel} (AQI ${s.telemetry.safestWindow.aqi}).`,
              )
              .join('\n')
          : activeData
            ? `- ${activeLocName}: US AQI ${activeData.current.aqi}, PM2.5 ${activeData.current.pm25} µg/m³, PM10 ${activeData.current.pm10} µg/m³, Temp ${activeData.current.temperature}°C, Rain ${activeData.current.rain} mm (${activeData.current.precipitationProbability}% prob), Wind ${activeData.current.windSpeed} km/h, UV ${activeData.current.uvIndex}, Visibility ${activeData.current.visibility} km, Lowest-AQI hour: ${activeData.safestWindow.hourLabel}–${activeData.safestWindow.endHourLabel} (AQI ${activeData.safestWindow.aqi}), Peak AQI hour: ${activeData.peakHour.hourLabel} (AQI ${activeData.peakHour.aqi}).`
            : `- ${activeLocName}: Use Google Search for latest local air quality and weather.`;

      const isAsthmaActive = activeRoles.includes('asthma');
      const asthmaPolicy = isAsthmaActive
        ? `ASTHMA CARE MODE IS ACTIVE.
User's clinician-provided care note: "${asthmaCareNote.trim() || 'No custom note entered yet — remind user to follow their personal doctor-prescribed asthma action plan.'}"
STRICT SAFETY RULE: Plan strictly around the user's stated clinician instructions. NEVER invent medical advice or diagnoses.`
        : 'Asthma care mode is not toggled.';

      const langCode = selectedLanguage?.code || 'en-IN';
      const langEnglish = selectedLanguage?.englishName || 'English';
      const langNative = selectedLanguage?.nativeName || 'English';
      const isNonEnglish = langCode !== 'en-IN';

      const languageDirective = isNonEnglish
        ? `CRITICAL MULTILINGUAL OUTPUT RULE:
- Active user language: ${langEnglish} (${langNative}, BCP-47: ${langCode}).
- Keep ALL JSON keys strictly in English, and keep "status" / "riskLevel" strictly as "SAFE" | "CAUTION" | "SEVERE", and gearChecklist "id" strictly as "umbrella" | "cap" | "veil" | "mask" | "recirculate" | "helmet".
- Write EVERY single user-facing string value (liveAnswer, headline, plainSummary, photoInsight, gearChecklist label & reason, spokenBriefing, primaryRisk, planBTitle, planBDetails, routeComparison label & note, lowestAqiWindow, steps title & detail, cleanSpots, neighbourChallenge, and shareAlertText) NATURALLY AND FLUENTLY IN ${langEnglish} USING NATIVE ${langNative} SCRIPT!
- Understand regional+English code-mixed user inputs effortlessly (such as Kanglish, Hinglish, Tanglish, Tenglish, Banglish) and respond clearly in warm, everyday conversational ${langEnglish} (${langNative} script).`
        : `Active user language: English (en-IN). Understand English or regional code-mixed prompts (Kanglish, Hinglish, Tanglish, etc.) and answer warmly and concisely in clear everyday English.`;

      const systemInstruction = `You are Usiru AI, a street-smart Urban Air Quality, Weather Gear & Smog-Smart Day Planner powered by Google Search grounding.
${languageDirective}
Answer the user's real-time question directly in "liveAnswer" using live telemetry and Google Search findings, then fill all 4 Smog-Smart pillars.
IMPORTANT: Do NOT invent or hallucinate fake business hours or unverified addresses for local venues in communityCleanAir.cleanSpots — keep recommendations grounded in live search or general venue guidance (the interactive Google Map card renders verified Google Places data directly).
You MUST respond with ONLY a valid JSON object (wrapped in \`\`\`json ... \`\`\`) following this exact schema:
{
  "liveAnswer": "2-3 crisp, real-time sentences directly answering the user's specific question (e.g. current air, rain, traffic haze on the road/area they asked about) backed by live Search & telemetry.",
  "smogTranslator": {
    "status": "SAFE" | "CAUTION" | "SEVERE",
    "emoji": "single expressive emoji like 😷 or ☔ or 🌿",
    "headline": "Short punchy 5-8 word headline",
    "plainSummary": "2-3 clear plain-language sentences translating AQI, rain/weather, and active commuter roles into immediate action.",
    "photoInsight": "If an image was attached, describe visible haze/dust/draft clues and action; otherwise empty string.",
    "gearChecklist": [
      {
        "id": "umbrella" | "cap" | "veil" | "mask" | "recirculate" | "helmet",
        "emoji": "☔" | "🧢" | "🧕" | "😷" | "🚗" | "🏍️",
        "label": "Short gear label",
        "reason": "1 concise reason tied to live AQI/weather",
        "required": true
      }
    ],
    "spokenBriefing": "A concise 2-3 sentence spoken briefing with Red/Amber/Green gear alerts."
  },
  "planBOptimizer": {
    "status": "SAFE" | "CAUTION" | "SEVERE",
    "emoji": "single emoji like 🚇 or 🛣️ or 🏠",
    "headline": "Short Plan B or route optimization title",
    "primaryRisk": "1 sentence on what makes the default route/activity higher exposure",
    "planBTitle": "Specific lower-exposure Plan B or quieter side-street swap",
    "planBDetails": "2 concise sentences with concrete timing, vehicle, or quieter corridor guidance.",
    "routeComparison": [
      { "label": "Main Road Corridor", "riskLevel": "SAFE" | "CAUTION" | "SEVERE", "note": "short exposure trade-off" },
      { "label": "Quieter Side-Street / Plan B", "riskLevel": "SAFE" | "CAUTION" | "SEVERE", "note": "short exposure trade-off" }
    ]
  },
  "budgetHomeHelper": {
    "status": "SAFE" | "CAUTION" | "SEVERE",
    "emoji": "single emoji like 🪟 or 🧽 or 🌿",
    "headline": "Zero-cost indoor clean air strategy",
    "lowestAqiWindow": "Exact lowest-AQI window from the 24h forecast, e.g. 2 PM – 3 PM (AQI 48)",
    "steps": [
      { "title": "Wet-mop & damp cloth wipe", "detail": "Concrete practical tip" },
      { "title": "Damp-towel door draft seal", "detail": "Concrete practical tip" },
      { "title": "Timed cross-ventilation", "detail": "Reference the exact lowest-AQI hour" }
    ]
  },
  "communityCleanAir": {
    "status": "SAFE" | "CAUTION" | "SEVERE",
    "emoji": "single emoji like 🏛️ or 🤝 or 📍",
    "headline": "Cleaner nearby spots & neighbour action",
    "cleanSpots": [
      { "name": "Cleaner indoor space category or verified local refuge", "type": "Library / Community Center / Metro", "tip": "Why it helps today" }
    ],
    "neighbourChallenge": "1 uplifting practical neighbourhood challenge.",
    "shareAlertText": "Short WhatsApp/SMS-ready alert summary with location, AQI status, gear needed, and safest hour."
  }
}
Status mapping rule: AQI 0-50 = "SAFE", AQI 51-150 = "CAUTION", AQI 151+ = "SEVERE".`;

      const synthesisText = `LIVE CONTEXT (${simulatedMode ? 'SIMULATED SEVERE SMOG + RAIN DEMO MODE' : 'REAL-TIME TELEMETRY'}):
${stopsContext}

ACTIVE ROLES / PROFILES: ${activeRoles.length > 0 ? activeRoles.join(', ') : 'General commuter'}
${asthmaPolicy}

USER REQUEST:
"${userPrompt || 'Analyze my attached street/window photo for haze, dust, or draft leaks and build my 4-pillar Smog-Smart day plan.'}"

Use Google Search grounding for real-time local conditions and build the JSON response.`;

      const userParts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [];
      if (imageBase64 && imageMimeType) {
        userParts.push({
          inlineData: {
            mimeType: imageMimeType,
            data: imageBase64,
          },
        });
      }
      userParts.push({ text: synthesisText });

      // STEP 2 & 3 in parallel: Search-Grounded Plan + Google Maps Grounding places
      const [step2Res, mapsGrounded] = await Promise.all([
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: [{ role: 'user', parts: userParts }],
          config: {
            systemInstruction,
            tools: [{ googleSearch: {} }],
          },
        }),
        queryGoogleMapsGrounding(ai, activeLat, activeLon, activeLocName, userPrompt),
      ]);

      const rawText = step2Res.text || '';
      const parsedPlan = extractJsonObject(rawText);

      if (!parsedPlan) {
        res.status(502).json({
          error: 'Usiru AI returned an unexpected response format. Please try again.',
          rawPreview: rawText.slice(0, 300),
        });
        return;
      }

      // Extract Google Search grounding sources
      const chunks = step2Res.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
      const sources = chunks
        .map((c: { web?: { uri?: string; title?: string } }) =>
          c.web?.uri ? { title: c.web.title || c.web.uri, uri: c.web.uri } : null,
        )
        .filter((s): s is { title: string; uri: string } => s !== null)
        .slice(0, 6);

      res.json({
        plan: parsedPlan,
        resolvedLocation,
        resolvedTelemetry,
        routeStops: routeStops.map((s) => ({
          name: s.location.name,
          lat: s.location.lat,
          lon: s.location.lon,
          aqi: s.telemetry.current.aqi,
          temp: s.telemetry.current.temperature,
          rain: s.telemetry.current.rain,
        })),
        sources,
        mapsPlaces: mapsGrounded.places,
        toolUsed,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      res.status(500).json({
        error: `Gemini planning failed: ${message}`,
      });
    }
  });

  // 6. Gemini Live Voice Companion WebSocket bridge (/api/live-voice -> gemini-3.8-live)
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (request, socket, head) => {
    const reqUrl = new URL(request.url || '/', `http://${request.headers.host}`);
    if (reqUrl.pathname === '/api/live-voice') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    }
  });

  wss.on('connection', (clientWs) => {
    const ai = getGeminiClient();
    if (!ai) {
      clientWs.send(
        JSON.stringify({
          type: 'error',
          message: 'Gemini API key is not configured on the server.',
        }),
      );
      clientWs.close();
      return;
    }

    let liveSession: Awaited<ReturnType<typeof ai.live.connect>> | null = null;
    let isClosing = false;

    const closeAll = () => {
      if (isClosing) return;
      isClosing = true;
      try {
        liveSession?.close();
      } catch {
        // ignore
      }
      liveSession = null;
    };

    clientWs.on('message', async (rawData) => {
      try {
        const msg = JSON.parse(rawData.toString()) as {
          type?: string;
          audio?: string;
          text?: string;
          context?: {
            locationName?: string;
            aqi?: number;
            status?: string;
            temp?: number;
            rainProb?: number;
            uvIndex?: number;
            windSpeed?: number;
            safestWindow?: string;
            activeRoles?: string[];
            asthmaCareNote?: string;
            gearSummary?: string;
            languageCode?: string;
            languageName?: string;
            languageNative?: string;
          };
        };

        if (msg.type === 'setup' && !liveSession) {
          const ctx = msg.context || {};
          const vLangCode = ctx.languageCode || 'en-IN';
          const vLangName = ctx.languageName || 'English';
          const vLangNative = ctx.languageNative || 'English';

          const systemInstruction = `You are Usiru AI, a warm, concise, hands-free Urban Air Quality & Weather Voice Companion built for bike riders, car drivers, commuters, parents, and seniors.
LANGUAGE REQUIREMENT:
- Speak ONLY in natural, warm, conversational ${vLangName} (${vLangNative}, locale ${vLangCode}).
- Understand the user even if they speak in ${vLangName}, English, or mixed regional+English (Kanglish, Hinglish, Tanglish, Tenglish, Banglish), and always answer aloud in natural ${vLangName}.

Current live conditions for ${ctx.locationName || 'the user'}:
- US AQI: ${ctx.aqi ?? 'unknown'} (${ctx.status || 'CAUTION'} zone)
- Temperature: ${ctx.temp ?? 27}°C, Rain chance: ${ctx.rainProb ?? 15}%, UV Index: ${ctx.uvIndex ?? 4}, Wind: ${ctx.windSpeed ?? 12} km/h
- Safest lowest-AQI hour today: ${ctx.safestWindow || 'midday'}
- Active commuter/family roles: ${(ctx.activeRoles || []).join(', ') || 'General commuter'}
- Active gear alerts: ${ctx.gearSummary || 'Standard commuter gear'}
${ctx.asthmaCareNote ? `- User clinician asthma care note (follow strictly, never invent medical advice): "${ctx.asthmaCareNote}"` : ''}

SPEAKING STYLE:
- Keep every spoken answer short (2 to 3 crisp sentences max), clear, and easy to understand while riding, driving, or walking.
- Always lead with the traffic-light zone (Green SAFE, Amber CAUTION, or Red SEVERE SMOG translated naturally into ${vLangName}) and the exact gear needed (N95 mask, umbrella, veil/scarf, sun cap, or car AC recirculate).
- Never invent medical advice.`;

          liveSession = await ai.live.connect({
            model: 'gemini-3.8-live',
            config: {
              responseModalities: [Modality.AUDIO],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: 'Zephyr' },
                },
              },
              inputAudioTranscription: {},
              outputAudioTranscription: {},
              systemInstruction,
            },
            callbacks: {
              onmessage: (serverMsg: LiveServerMessage) => {
                if (clientWs.readyState !== clientWs.OPEN) return;
                const sc = serverMsg.serverContent;
                if (sc?.inputTranscription?.text) {
                  clientWs.send(
                    JSON.stringify({
                      type: 'inputTranscript',
                      text: sc.inputTranscription.text,
                    }),
                  );
                }
                if (sc?.outputTranscription?.text) {
                  clientWs.send(
                    JSON.stringify({
                      type: 'outputTranscript',
                      text: sc.outputTranscription.text,
                    }),
                  );
                }
                for (const part of sc?.modelTurn?.parts ?? []) {
                  if (part.inlineData?.data) {
                    clientWs.send(
                      JSON.stringify({
                        type: 'audio',
                        audio: part.inlineData.data,
                      }),
                    );
                  }
                }
                if (sc?.interrupted) {
                  clientWs.send(JSON.stringify({ type: 'interrupted' }));
                }
                if (sc?.turnComplete) {
                  clientWs.send(JSON.stringify({ type: 'turnComplete' }));
                }
              },
              onerror: (e: unknown) => {
                if (clientWs.readyState === clientWs.OPEN) {
                  clientWs.send(
                    JSON.stringify({
                      type: 'error',
                      message: e instanceof Error ? e.message : 'Live voice stream error.',
                    }),
                  );
                }
              },
              onclose: () => {
                if (clientWs.readyState === clientWs.OPEN) {
                  clientWs.send(JSON.stringify({ type: 'closed' }));
                }
              },
            },
          });

          if (clientWs.readyState === clientWs.OPEN) {
            clientWs.send(JSON.stringify({ type: 'ready' }));
          }
          return;
        }

        if (msg.type === 'audio' && msg.audio && liveSession) {
          liveSession.sendRealtimeInput({
            audio: {
              data: msg.audio,
              mimeType: 'audio/pcm;rate=16000',
            },
          });
          return;
        }

        if (msg.type === 'text' && msg.text && liveSession) {
          liveSession.sendRealtimeInput({
            text: msg.text,
          });
        }
      } catch (err) {
        if (clientWs.readyState === clientWs.OPEN) {
          clientWs.send(
            JSON.stringify({
              type: 'error',
              message: err instanceof Error ? err.message : 'Voice session failed.',
            }),
          );
        }
      }
    });

    clientWs.on('close', closeAll);
    clientWs.on('error', closeAll);
  });

  // Mount Vite dev middleware in development or serve built dist/ in production
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        ws: { server },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Usiru AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
