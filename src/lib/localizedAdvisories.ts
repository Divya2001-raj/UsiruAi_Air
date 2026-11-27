import { getTrafficStatus } from './aqiUtils';
import type {
  DriverAdvisory,
  GearItem,
  LanguageCode,
  RoleId,
  TelemetryData,
  TrafficStatus,
} from '../types/usiru';

export type PollutionLevel = 'LOW' | 'MODERATE' | 'HIGH' | 'DANGER';

export interface PollutionBandMeta {
  level: PollutionLevel;
  stepIndex: 0 | 1 | 2 | 3;
  color: string;
  softBg: string;
  borderColor: string;
  dotColor: string;
  tag: string;
  shortStep: string;
}

const POLLUTION_COPY: Record<
  LanguageCode,
  {
    indexTitle: string;
    steps: [string, string, string, string];
    tags: Record<PollutionLevel, string>;
    levels: { low: string; moderate: string; high: string; danger: string };
    metrics: {
      fineDust: string;
      rainChance: string;
      wind: string;
      sunUv: string;
    };
    demoOff: string;
    demoOn: string;
    updating: string;
    liveSync: string;
  }
> = {
  'en-IN': {
    indexTitle: 'Air Pollution Index',
    steps: ['LOW', 'MODERATE', 'HIGH', 'DANGER'],
    tags: {
      LOW: 'AIR POLLUTION: LOW • SAFE TO BREATHE',
      MODERATE: 'AIR POLLUTION: MODERATE • MILD HAZE',
      HIGH: 'AIR POLLUTION: HIGH • WEAR MASK OUTSIDE',
      DANGER: 'AIR POLLUTION: DANGER • SEVERE SMOG',
    },
    levels: { low: 'Low', moderate: 'Moderate', high: 'High', danger: 'Danger' },
    metrics: {
      fineDust: 'Fine Dust',
      rainChance: 'Rain Chance',
      wind: 'Wind',
      sunUv: 'Sun UV',
    },
    demoOff: 'Test Smog (360)',
    demoOn: 'Demo ON • Exit',
    updating: 'Updating...',
    liveSync: 'Live Sync',
  },
  'kn-IN': {
    indexTitle: 'ವಾಯು ಮಾಲಿನ್ಯ ಸೂಚ್ಯಂಕ',
    steps: ['ಕಡಿಮೆ', 'ಮಧ್ಯಮ', 'ಹೆಚ್ಚು', 'ಅಪಾಯ'],
    tags: {
      LOW: 'ವಾಯು ಮಾಲಿನ್ಯ: ಕಡಿಮೆ • ಉಸಿರಾಡಲು ಸುರಕ್ಷಿತ',
      MODERATE: 'ವಾಯು ಮಾಲಿನ್ಯ: ಮಧ್ಯಮ • ಸೌಮ್ಯ ಮಂಜು',
      HIGH: 'ವಾಯು ಮಾಲಿನ್ಯ: ಹೆಚ್ಚು • ಹೊರಗೆ ಮಾಸ್ಕ್ ಧರಿಸಿ',
      DANGER: 'ವಾಯು ಮಾಲಿನ್ಯ: ಅಪಾಯ • ತೀವ್ರ ಹೊಗೆಮಂಜು',
    },
    levels: { low: 'ಕಡಿಮೆ', moderate: 'ಮಧ್ಯಮ', high: 'ಹೆಚ್ಚು', danger: 'ಅಪಾಯ' },
    metrics: {
      fineDust: 'ಸೂಕ್ಷ್ಮ ಧೂಳು',
      rainChance: 'ಮಳೆ ಸಾಧ್ಯತೆ',
      wind: 'ಗಾಳಿ ವೇಗ',
      sunUv: 'ಬಿಸಿಲು UV',
    },
    demoOff: 'ಸ್ಮಾಗ್ ಪರೀಕ್ಷೆ (360)',
    demoOn: 'ಡೆಮೊ ಚಾಲನೆ • ನಿಲ್ಲಿಸಿ',
    updating: 'ಅಪ್‌ಡೇಟ್ ಆಗುತ್ತಿದೆ...',
    liveSync: 'ಲೈವ್ ಸಿಂಕ್',
  },
  'hi-IN': {
    indexTitle: 'वायु प्रदूषण सूचकांक',
    steps: ['कम', 'मध्यम', 'अधिक', 'खतरा'],
    tags: {
      LOW: 'वायु प्रदूषण: कम • सांस लेना सुरक्षित',
      MODERATE: 'वायु प्रदूषण: मध्यम • हल्का धुंध',
      HIGH: 'वायु प्रदूषण: अधिक • बाहर मास्क पहनें',
      DANGER: 'वायु प्रदूषण: खतरा • गंभीर स्मॉग',
    },
    levels: { low: 'कम', moderate: 'मध्यम', high: 'अधिक', danger: 'खतरा' },
    metrics: {
      fineDust: 'महीन धूल',
      rainChance: 'बारिश संभावना',
      wind: 'हवा की गति',
      sunUv: 'धूप UV',
    },
    demoOff: 'स्मॉग टेस्ट (360)',
    demoOn: 'डेमो चालू • बाहर निकलें',
    updating: 'अपडेट हो रहा है...',
    liveSync: 'लाइव सिंक',
  },
  'ta-IN': {
    indexTitle: 'காற்று மாசு குறியீடு',
    steps: ['குறைவு', 'மிதமானது', 'அதிகம்', 'அபாயம்'],
    tags: {
      LOW: 'காற்று மாசு: குறைவு • சுவாசிக்க பாதுகாப்பானது',
      MODERATE: 'காற்று மாசு: மிதமானது • லேசான பனிப்புகை',
      HIGH: 'காற்று மாசு: அதிகம் • வெளியில் மாஸ்க் அணியவும்',
      DANGER: 'காற்று மாசு: அபாயம் • கடுமையான புகைமூட்டம்',
    },
    levels: { low: 'குறைவு', moderate: 'மிதமானது', high: 'அதிகம்', danger: 'அபாயம்' },
    metrics: {
      fineDust: 'நுண் தூசி',
      rainChance: 'மழை வாய்ப்பு',
      wind: 'காற்று வேகம்',
      sunUv: 'வெயில் UV',
    },
    demoOff: 'புகை சோதனை (360)',
    demoOn: 'டெமோ இயக்கம் • வெளியேறு',
    updating: 'புதுப்பிக்கிறது...',
    liveSync: 'நேரடி தகவல்',
  },
  'te-IN': {
    indexTitle: 'వాయు కాలుష్య సూచిక',
    steps: ['తక్కువ', 'మధ్యస్థం', 'ఎక్కువ', 'ప్రమాదం'],
    tags: {
      LOW: 'వాయు కాలుష్యం: తక్కువ • శ్వాసకు సురక్షితం',
      MODERATE: 'వాయు కాలుష్యం: మధ్యస్థం • తేలికపాటి పొగమంచు',
      HIGH: 'వాయు కాలుష్యం: ఎక్కువ • బయట మాస్క్ ధరించండి',
      DANGER: 'వాయు కాలుష్యం: ప్రమాదం • తీవ్రమైన స్మాగ్',
    },
    levels: { low: 'తక్కువ', moderate: 'మధ్యస్థం', high: 'ఎక్కువ', danger: 'ప్రమాదం' },
    metrics: {
      fineDust: 'సూక్ష్మ ధూళి',
      rainChance: 'వర్షం అవకాశం',
      wind: 'గాలి వేగం',
      sunUv: 'ఎండ UV',
    },
    demoOff: 'స్మాగ్ టెస్ట్ (360)',
    demoOn: 'డెమో ఆన్ • బయటకు',
    updating: 'అప్‌డేట్ అవుతోంది...',
    liveSync: 'లైవ్ సింక్',
  },
  'mr-IN': {
    indexTitle: 'वायू प्रदूषण निर्देशांक',
    steps: ['कमी', 'मध्यम', 'जास्त', 'धोका'],
    tags: {
      LOW: 'वायू प्रदूषण: कमी • श्वास घेणे सुरक्षित',
      MODERATE: 'वायू प्रदूषण: मध्यम • सौम्य धुके',
      HIGH: 'वायू प्रदूषण: जास्त • बाहेर मास्क घाला',
      DANGER: 'वायू प्रदूषण: धोका • तीव्र धुके व धूर',
    },
    levels: { low: 'कमी', moderate: 'मध्यम', high: 'जास्त', danger: 'धोका' },
    metrics: {
      fineDust: 'सूक्ष्म धूळ',
      rainChance: 'पाऊस शक्यता',
      wind: 'वारा वेग',
      sunUv: 'सूर्य UV',
    },
    demoOff: 'स्मॉग चाचणी (360)',
    demoOn: 'डेमो सुरू • बंद करा',
    updating: 'अपडेट होत आहे...',
    liveSync: 'लाइव्ह सिंक',
  },
  'bn-IN': {
    indexTitle: 'বায়ু দূষণ সূচক',
    steps: ['কম', 'মাঝারি', 'বেশি', 'বিপদ'],
    tags: {
      LOW: 'বায়ু দূষণ: কম • শ্বাস নেওয়া নিরাপদ',
      MODERATE: 'বায়ু দূষণ: মাঝারি • হালকা কুয়াশা',
      HIGH: 'বায়ু দূষণ: বেশি • বাইরে মাস্ক পরুন',
      DANGER: 'বায়ু দূষণ: বিপদ • তীব্র ধোঁয়াশা',
    },
    levels: { low: 'কম', moderate: 'মাঝারি', high: 'বেশি', danger: 'বিপদ' },
    metrics: {
      fineDust: 'সূক্ষ্ম ধুলো',
      rainChance: 'বৃষ্টির সম্ভাবনা',
      wind: 'বাতাসের গতি',
      sunUv: 'রোদ UV',
    },
    demoOff: 'স্মগ টেস্ট (360)',
    demoOn: 'ডেমো চালু • বন্ধ করুন',
    updating: 'আপডেট হচ্ছে...',
    liveSync: 'লাইভ সিঙ্ক',
  },
};

export function getHeroStrings(lang: LanguageCode) {
  return POLLUTION_COPY[lang] || POLLUTION_COPY['en-IN'];
}

export function getPollutionBand(aqi: number, lang: LanguageCode): PollutionBandMeta {
  const copy = getHeroStrings(lang);
  if (aqi <= 50) {
    return {
      level: 'LOW',
      stepIndex: 0,
      color: '#10B981',
      softBg: 'rgba(16, 185, 129, 0.14)',
      borderColor: 'rgba(16, 185, 129, 0.45)',
      dotColor: '#10B981',
      tag: copy.tags.LOW,
      shortStep: copy.steps[0],
    };
  }
  if (aqi <= 100) {
    return {
      level: 'MODERATE',
      stepIndex: 1,
      color: '#F59E0B',
      softBg: 'rgba(245, 158, 11, 0.14)',
      borderColor: 'rgba(245, 158, 11, 0.45)',
      dotColor: '#F59E0B',
      tag: copy.tags.MODERATE,
      shortStep: copy.steps[1],
    };
  }
  if (aqi <= 200) {
    return {
      level: 'HIGH',
      stepIndex: 2,
      color: '#F97316',
      softBg: 'rgba(249, 115, 22, 0.15)',
      borderColor: 'rgba(249, 115, 22, 0.50)',
      dotColor: '#F97316',
      tag: copy.tags.HIGH,
      shortStep: copy.steps[2],
    };
  }
  return {
    level: 'DANGER',
    stepIndex: 3,
    color: '#EF4444',
    softBg: 'rgba(239, 68, 68, 0.16)',
    borderColor: 'rgba(239, 68, 68, 0.55)',
    dotColor: '#EF4444',
    tag: copy.tags.DANGER,
    shortStep: copy.steps[3],
  };
}

export function getDustLevelWord(pm25: number, lang: LanguageCode): string {
  const l = getHeroStrings(lang).levels;
  if (pm25 <= 15) return l.low;
  if (pm25 <= 45) return l.moderate;
  if (pm25 <= 100) return l.high;
  return l.danger;
}

export function getUvLevelWord(uv: number, lang: LanguageCode): string {
  const l = getHeroStrings(lang).levels;
  if (uv < 3) return l.low;
  if (uv < 6) return l.moderate;
  return l.high;
}

const WEATHER_LABELS: Record<
  LanguageCode,
  {
    clear: string;
    cloudy: string;
    fog: string;
    drizzle: string;
    rain: string;
    snow: string;
    heavyRain: string;
    thunder: string;
    haze: string;
  }
> = {
  'en-IN': {
    clear: 'Clear Sky',
    cloudy: 'Partly Cloudy',
    fog: 'Hazy Fog',
    drizzle: 'Light Drizzle',
    rain: 'Rain Showers',
    snow: 'Snow / Sleet',
    heavyRain: 'Heavy Rain',
    thunder: 'Thunderstorm',
    haze: 'Urban Haze',
  },
  'kn-IN': {
    clear: 'ಶುಭ್ರ ಆಕಾಶ',
    cloudy: 'ಭಾಗಶಃ ಮೋಡ',
    fog: 'ಮಂಜು & ಹೊಗೆ',
    drizzle: 'ತುಂತುರು ಮಳೆ',
    rain: 'ಮಳೆ ಹನಿಗಳು',
    snow: 'ಹಿಮಪಾತ',
    heavyRain: 'ಭಾರಿ ಮಳೆ',
    thunder: 'ಗುಡುಗು ಮಳೆ',
    haze: 'ನಗರ ಮಂಜು',
  },
  'hi-IN': {
    clear: 'साफ़ आसमान',
    cloudy: 'हल्के बादल',
    fog: 'धुंधला कोहरा',
    drizzle: 'हल्की बूंदाबांदी',
    rain: 'बारिश',
    snow: 'बर्फ़बारी',
    heavyRain: 'तेज़ बारिश',
    thunder: 'आंधी-तूफ़ान',
    haze: 'शहरी धुंध',
  },
  'ta-IN': {
    clear: 'தெளிவான வானம்',
    cloudy: 'மேகமூட்டம்',
    fog: 'பனிப்புகை',
    drizzle: 'தூறல் மழை',
    rain: 'மழை',
    snow: 'பனிப்பொழிவு',
    heavyRain: 'கனமழை',
    thunder: 'இடி மழை',
    haze: 'நகர புகைமூட்டம்',
  },
  'te-IN': {
    clear: 'నిర్మల ఆకాశం',
    cloudy: 'పాక్షిక మేఘాలు',
    fog: 'పొగమంచు',
    drizzle: 'చిరుజల్లులు',
    rain: 'వర్షం',
    snow: 'మంచు',
    heavyRain: 'భారీ వర్షం',
    thunder: 'ఉరుముల వర్షం',
    haze: 'నగర పొగమంచు',
  },
  'mr-IN': {
    clear: 'स्वच्छ आकाश',
    cloudy: 'अंशतः ढगाळ',
    fog: 'धुके',
    drizzle: 'हलका पाऊस',
    rain: 'पावसाच्या सरी',
    snow: 'हिमवर्षाव',
    heavyRain: 'मुसळधार पाऊस',
    thunder: 'वादळी पाऊस',
    haze: 'शहरी धुके',
  },
  'bn-IN': {
    clear: 'পরিষ্কার আকাশ',
    cloudy: 'আংশিক মেঘলা',
    fog: 'ঘন কুয়াশা',
    drizzle: 'গুঁড়ি গুঁড়ি বৃষ্টি',
    rain: 'বৃষ্টিপাত',
    snow: 'তুষারপাত',
    heavyRain: 'ভারী বৃষ্টি',
    thunder: 'বজ্রবৃষ্টি',
    haze: 'শহুরে ধোঁয়াশা',
  },
};

export function describeWeatherLocalized(
  code: number,
  lang: LanguageCode,
): { label: string; emoji: string } {
  const w = WEATHER_LABELS[lang] || WEATHER_LABELS['en-IN'];
  if (code === 0) return { label: w.clear, emoji: '☀️' };
  if (code <= 3) return { label: w.cloudy, emoji: '⛅' };
  if (code === 45 || code === 48) return { label: w.fog, emoji: '🌫️' };
  if (code >= 51 && code <= 57) return { label: w.drizzle, emoji: '🌦️' };
  if (code >= 61 && code <= 67) return { label: w.rain, emoji: '🌧️' };
  if (code >= 71 && code <= 77) return { label: w.snow, emoji: '❄️' };
  if (code >= 80 && code <= 82) return { label: w.heavyRain, emoji: '⛈️' };
  if (code >= 95) return { label: w.thunder, emoji: '🌩️' };
  return { label: w.haze, emoji: '🌤️' };
}

interface GearReasonTemplates {
  maskLabels: string;
  maskSevere: (aqi: number) => string;
  maskTraffic: (pm25: number) => string;
  maskOk: (aqi: number) => string;
  umbrellaLabels: string;
  umbrellaActiveRain: (mm: number) => string;
  umbrellaChance: (pct: number) => string;
  umbrellaDry: (pct: number) => string;
  veilLabels: string;
  veilActive: (wind: number, pm10: number) => string;
  veilCalm: (wind: number) => string;
  capLabels: string;
  capActive: (uv: number, temp: number) => string;
  capMild: (uv: number, temp: number) => string;
}

const GEAR_COPY: Record<LanguageCode, GearReasonTemplates> = {
  'en-IN': {
    maskLabels: 'N95 Mask',
    maskSevere: (aqi) => `Pollution ${aqi} — wear a snug N95 mask outdoors`,
    maskTraffic: (pm25) => `High road dust (${pm25} µg/m³) — wear N95 in traffic`,
    maskOk: (aqi) => `Standby — air is manageable (Index ${aqi})`,
    umbrellaLabels: 'Umbrella',
    umbrellaActiveRain: (mm) => `${mm} mm active rain — carry rain cover`,
    umbrellaChance: (pct) => `${pct}% rain chance — pack an umbrella`,
    umbrellaDry: (pct) => `Dry skies (${pct}% rain chance)`,
    veilLabels: 'Veil / Scarf',
    veilActive: (wind, pm10) => `Wind ${wind} km/h & dust ${pm10} — cover hair, face & neck`,
    veilCalm: (wind) => `Light breeze (${wind} km/h) — optional dust shield`,
    capLabels: 'Sun Cap & Shades',
    capActive: (uv, temp) => `Strong sun UV ${uv} · ${temp}°C — shade eyes & head`,
    capMild: (uv, temp) => `Mild UV ${uv} & ${temp}°C — optional cap`,
  },
  'kn-IN': {
    maskLabels: 'N95 ಮಾಸ್ಕ್',
    maskSevere: (aqi) => `ಮಾಲಿನ್ಯ ${aqi} — ಹೊರಗೆ ಹೋಗುವಾಗ N95 ಮಾಸ್ಕ್ ಕಡ್ಡಾಯ`,
    maskTraffic: (pm25) => `ಹೆಚ್ಚಿನ ರಸ್ತೆ ಧೂಳು (${pm25} µg/m³) — ಟ್ರಾಫಿಕ್‌ನಲ್ಲಿ N95 ಧರಿಸಿ`,
    maskOk: (aqi) => `ಸಿದ್ಧವಾಗಿಡಿ — ಸದ್ಯ ಗಾಳಿ ಸಾಮಾನ್ಯವಾಗಿದೆ (${aqi})`,
    umbrellaLabels: 'ಕೊಡೆ',
    umbrellaActiveRain: (mm) => `${mm} ಮಿ.ಮೀ ಮಳೆ ಸುರಿಯುತ್ತಿದೆ — ಕೊಡೆ ತೆಗೆದುಕೊಳ್ಳಿ`,
    umbrellaChance: (pct) => `${pct}% ಮಳೆ ಸಾಧ್ಯತೆ — ಕೊಡೆ ಜೊತೆಗಿಟ್ಟುಕೊಳ್ಳಿ`,
    umbrellaDry: (pct) => `ಒಣ ಹವಾಮಾನ (${pct}% ಮಳೆ ಸಾಧ್ಯತೆ)`,
    veilLabels: 'ವೇಲ್ / ಸ್ಕಾರ್ಫ್',
    veilActive: (wind, pm10) => `ಗಾಳಿ ${wind} ಕಿ.ಮೀ & ಧೂಳು ${pm10} — ಕೂದಲು, ಮುಖ ಮತ್ತು ಕುತ್ತಿಗೆ ಮುಚ್ಚಿ`,
    veilCalm: (wind) => `ಸೌಮ್ಯ ಗಾಳಿ (${wind} ಕಿ.ಮೀ) — ಅಗತ್ಯವಿದ್ದರೆ ಬಳಸಿ`,
    capLabels: 'ಟೋಪಿ & ಕನ್ನಡಕ',
    capActive: (uv, temp) => `ತೀವ್ರ ಬಿಸಿಲು UV ${uv} · ${temp}°C — ಕಣ್ಣು ಮತ್ತು ತಲೆಗೆ ರಕ್ಷಣೆ`,
    capMild: (uv, temp) => `ಸಾಧಾರಣ UV ${uv} & ${temp}°C`,
  },
  'hi-IN': {
    maskLabels: 'N95 मास्क',
    maskSevere: (aqi) => `प्रदूषण ${aqi} — बाहर फिटेड N95 मास्क ज़रूर पहनें`,
    maskTraffic: (pm25) => `सड़क पर अधिक धूल (${pm25} µg/m³) — ट्रैफिक में N95 पहनें`,
    maskOk: (aqi) => `बैकअप में रखें — हवा अभी ठीक है (इंडेक्स ${aqi})`,
    umbrellaLabels: 'छाता',
    umbrellaActiveRain: (mm) => `${mm} मिमी बारिश हो रही है — छाता साथ लें`,
    umbrellaChance: (pct) => `${pct}% बारिश की संभावना — छाता बैग में रखें`,
    umbrellaDry: (pct) => `सूखा मौसम (${pct}% बारिश की संभावना)`,
    veilLabels: 'दुपट्टा / स्कार्फ',
    veilActive: (wind, pm10) => `हवा ${wind} किमी/घं और धूल ${pm10} — बाल, चेहरा व गर्दन ढँकें`,
    veilCalm: (wind) => `हल्की हवा (${wind} किमी/घं) — धूल कम है`,
    capLabels: 'धूप कैप & चश्मा',
    capActive: (uv, temp) => `तेज़ धूप UV ${uv} · ${temp}°C — आँखों और सिर को बचाएँ`,
    capMild: (uv, temp) => `हल्की UV ${uv} व ${temp}°C`,
  },
  'ta-IN': {
    maskLabels: 'N95 முகக்கவசம்',
    maskSevere: (aqi) => `மாசு ${aqi} — வெளியில் N95 முகக்கவசம் அவசியம்`,
    maskTraffic: (pm25) => `அதிக சாலை தூசி (${pm25} µg/m³) — போக்குவரத்தில் N95 அணியவும்`,
    maskOk: (aqi) => `கையில் வைத்திருங்கள் — காற்று இப்போது சீராக உள்ளது (${aqi})`,
    umbrellaLabels: 'குடை',
    umbrellaActiveRain: (mm) => `${mm} மி.மீ மழை பெய்கிறது — குடை எடுத்துச் செல்லவும்`,
    umbrellaChance: (pct) => `${pct}% மழை வாய்ப்பு — குடை அவசியம்`,
    umbrellaDry: (pct) => `வறண்ட வானிலை (${pct}% மழை வாய்ப்பு)`,
    veilLabels: 'துப்பட்டா / ஸ்கார்ஃப்',
    veilActive: (wind, pm10) => `காற்று ${wind} கி.மீ & தூசி ${pm10} — முடி, முகம் & கழுத்தை மூடவும்`,
    veilCalm: (wind) => `மென்மையான காற்று (${wind} கி.மீ)`,
    capLabels: 'தொப்பி & கண்ணாடி',
    capActive: (uv, temp) => `கடும் வெயில் UV ${uv} · ${temp}°C — கண் & தலையை பாதுகாக்கவும்`,
    capMild: (uv, temp) => `மிதமான UV ${uv} & ${temp}°C`,
  },
  'te-IN': {
    maskLabels: 'N95 మాస్క్',
    maskSevere: (aqi) => `కాలుష్యం ${aqi} — బయట N95 మాస్క్ తప్పనిసరి`,
    maskTraffic: (pm25) => `రోడ్డు దుమ్ము ఎక్కువ (${pm25} µg/m³) — ట్రాఫిక్‌లో N95 వేసుకోండి`,
    maskOk: (aqi) => `సిద్ధంగా ఉంచండి — గాలి ప్రస్తుతం సాధారణం (${aqi})`,
    umbrellaLabels: 'గొడుగు',
    umbrellaActiveRain: (mm) => `${mm} మి.మీ వర్షం పడుతోంది — గొడుగు తీసుకెళ్ళండి`,
    umbrellaChance: (pct) => `${pct}% వర్షం అవకాశం — గొడుగు దగ్గర ఉంచుకోండి`,
    umbrellaDry: (pct) => `పొడి వాతావరణం (${pct}% వర్షం అవకాశం)`,
    veilLabels: 'చున్నీ / స్కార్ఫ్',
    veilActive: (wind, pm10) => `గాలి ${wind} కి.మీ & దుమ్ము ${pm10} — జుట్టు, ముఖం & మెడను కప్పుకోండి`,
    veilCalm: (wind) => `తేలికపాటి గాలి (${wind} కి.మీ)`,
    capLabels: 'క్యాప్ & కళ్ళద్దాలు',
    capActive: (uv, temp) => `తీవ్ర ఎండ UV ${uv} · ${temp}°C — కళ్ళు & తలను రక్షించండి`,
    capMild: (uv, temp) => `సాధారణ UV ${uv} & ${temp}°C`,
  },
  'mr-IN': {
    maskLabels: 'N95 मास्क',
    maskSevere: (aqi) => `प्रदूषण ${aqi} — बाहेर N95 मास्क नक्की घाला`,
    maskTraffic: (pm25) => `रस्त्यावर जास्त धूळ (${pm25} µg/m³) — ट्रॅफिकमध्ये N95 वापरा`,
    maskOk: (aqi) => `जवळ ठेवा — हवा सध्या ठीक आहे (${aqi})`,
    umbrellaLabels: 'छत्री',
    umbrellaActiveRain: (mm) => `${mm} मिमी पाऊस सुरू आहे — छत्री सोबत घ्या`,
    umbrellaChance: (pct) => `${pct}% पावसाची शक्यता — छत्री ठेवा`,
    umbrellaDry: (pct) => `कोरडे हवामान (${pct}% पाऊस शक्यता)`,
    veilLabels: 'दुपट्टा / स्कार्फ',
    veilActive: (wind, pm10) => `वारा ${wind} किमी/तास व धूळ ${pm10} — केस, चेहरा व मान झाका`,
    veilCalm: (wind) => `मंद वारा (${wind} किमी/तास)`,
    capLabels: 'टोपी & गॉगल',
    capActive: (uv, temp) => `कडक ऊन UV ${uv} · ${temp}°C — डोळे व डोक्याचे संरक्षण करा`,
    capMild: (uv, temp) => `सौम्य UV ${uv} व ${temp}°C`,
  },
  'bn-IN': {
    maskLabels: 'N95 মাস্ক',
    maskSevere: (aqi) => `দূষণ ${aqi} — বাইরে ফিট করা N95 মাস্ক পরুন`,
    maskTraffic: (pm25) => `রাস্তায় বেশি ধুলো (${pm25} µg/m³) — ট্র্যাফিকে N95 পরুন`,
    maskOk: (aqi) => `সাথে রাখুন — বাতাস এখন সহনীয় (${aqi})`,
    umbrellaLabels: 'ছাতা',
    umbrellaActiveRain: (mm) => `${mm} মিমি বৃষ্টি হচ্ছে — ছাতা নিন`,
    umbrellaChance: (pct) => `${pct}% বৃষ্টির সম্ভাবনা — ছাতা সাথে রাখুন`,
    umbrellaDry: (pct) => `শুকনো আবহাওয়া (${pct}% বৃষ্টির সম্ভাবনা)`,
    veilLabels: 'ওড়না / স্কার্ফ',
    veilActive: (wind, pm10) => `বাতাস ${wind} কিমি/ঘণ্টা ও ধুলো ${pm10} — চুল, মুখ ও গলা ঢাকুন`,
    veilCalm: (wind) => `হালকা বাতাস (${wind} কিমি/ঘণ্টা)`,
    capLabels: 'রোদ টুপি & চশমা',
    capActive: (uv, temp) => `কড়া রোদ UV ${uv} · ${temp}°C — চোখ ও মাথা ঢেকে রাখুন`,
    capMild: (uv, temp) => `মাঝারি UV ${uv} ও ${temp}°C`,
  },
};

export function computeLocalizedGearAdvisor(
  telemetry: TelemetryData,
  activeRoles: RoleId[],
  lang: LanguageCode,
): GearItem[] {
  const c = telemetry.current;
  const g = GEAR_COPY[lang] || GEAR_COPY['en-IN'];
  const heavyTraffic = activeRoles.includes('bike') || activeRoles.includes('auto');

  const needUmbrella = c.precipitationProbability > 40 || c.rain > 0 || c.precipitation > 0.2;
  const needCap = c.uvIndex >= 6 || c.temperature > 30;
  const needVeil = c.windSpeed > 18 || c.pm10 >= 55 || c.aqi > 75;
  const needMask =
    c.aqi > 100 || (c.aqi > 80 && heavyTraffic) || (c.aqi > 75 && activeRoles.includes('asthma'));

  return [
    {
      id: 'mask',
      emoji: '😷',
      label: g.maskLabels,
      reason: needMask
        ? c.aqi > 100
          ? g.maskSevere(c.aqi)
          : g.maskTraffic(c.pm25)
        : g.maskOk(c.aqi),
      active: needMask,
      animationClass: needMask ? 'animate-mask-pulse' : '',
      status: c.aqi > 150 ? 'SEVERE' : c.aqi > 50 ? 'CAUTION' : 'SAFE',
    },
    {
      id: 'umbrella',
      emoji: '☔',
      label: g.umbrellaLabels,
      reason: needUmbrella
        ? c.rain > 0
          ? g.umbrellaActiveRain(c.rain)
          : g.umbrellaChance(c.precipitationProbability)
        : g.umbrellaDry(c.precipitationProbability),
      active: needUmbrella,
      animationClass: needUmbrella ? 'animate-umbrella-sway' : '',
      status: needUmbrella ? 'CAUTION' : 'SAFE',
    },
    {
      id: 'veil',
      emoji: '🧕',
      secondaryEmoji: '🧣',
      label: g.veilLabels,
      reason: needVeil ? g.veilActive(c.windSpeed, c.pm10) : g.veilCalm(c.windSpeed),
      active: needVeil,
      animationClass: needVeil ? 'animate-veil-wave' : '',
      status: c.aqi > 150 ? 'SEVERE' : needVeil ? 'CAUTION' : 'SAFE',
    },
    {
      id: 'cap',
      emoji: '🧢',
      secondaryEmoji: '🕶️',
      label: g.capLabels,
      reason: needCap ? g.capActive(c.uvIndex, c.temperature) : g.capMild(c.uvIndex, c.temperature),
      active: needCap,
      animationClass: needCap ? 'animate-cap-bounce' : '',
      status: needCap ? 'CAUTION' : 'SAFE',
    },
  ];
}

interface RoleBulletSet {
  bikeSevere: string;
  bikeCaution: string;
  bikeSideStreet: string;
  bikeSafe: string;
  bikeRain: (pct: number) => string;
  carRecirculate: string;
  carFilter: string;
  carSafe: string;
  carLowBeam: (vis: number) => string;
  autoSevere: string;
  autoMild: string;
  autoRain: string;
  autoSafest: (start: string, end: string, aqi: number) => string;
  walkerSevere: string;
  walkerMild: string;
  walkerSafest: (hour: string, aqi: number) => string;
  toddlerSevere: string;
  toddlerCaution: (hour: string, aqi: number) => string;
  toddlerSafe: string;
  toddlerWash: string;
  asthmaNote: (note: string) => string;
  asthmaDefault: string;
  asthmaSevere: string;
  asthmaSafeWindow: (hour: string, aqi: number) => string;
  schoolSevere: string;
  schoolMild: string;
  noPurifierMop: string;
  noPurifierSeal: (peak: string, safeHour: string, safeAqi: number) => string;
}

const ROLE_BULLETS: Record<LanguageCode, RoleBulletSet> = {
  'en-IN': {
    bikeSevere: 'Keep full-face helmet visor down with a fitted N95 mask underneath.',
    bikeCaution: 'Keep helmet visor down with a snug N95 mask or cotton veil underneath.',
    bikeSideStreet: 'Take quieter parallel side streets instead of congested main roads to avoid exhaust plumes.',
    bikeSafe: 'Clear air & visibility — standard helmet visor protection is sufficient.',
    bikeRain: (pct) => `Wet-road braking alert (${pct}% rain): double stopping distance and avoid painted markings.`,
    carRecirculate: 'Switch cabin AC to RECIRCULATE mode to block outside exhaust and dust intake.',
    carFilter: 'Check your cabin air filter and avoid idling with windows down at traffic signals.',
    carSafe: 'Fresh-air intake is fine on open roads; switch to Recirculate in tunnels or dense traffic.',
    carLowBeam: (vis) => `Use low-beam headlights in haze/rain (visibility ${vis} km) — avoid blinding high beams.`,
    autoSevere: 'Wear a sealed N95 mask at traffic signals — open autos sit directly in exhaust fumes.',
    autoMild: 'Prefer a closed-window AC cab or cover nose and mouth with a scarf/veil on busy roads.',
    autoRain: 'Ask the driver to fasten side rain flaps early before splashes build up.',
    autoSafest: (s, e, aqi) => `Cleanest travel window today: ${s}–${e} (Index ${aqi}).`,
    walkerSevere: 'Choose enclosed metro/bus transit over roadside walking and wear an N95 mask at stations.',
    walkerMild: 'Walk along tree-lined inner lanes set back from main traffic.',
    walkerSafest: (h, aqi) => `Best low-pollution walking hour: ${h} (Index ${aqi}).`,
    toddlerSevere: 'Move playtime indoors (library, indoor play zone, or home) — strollers sit close to tailpipes.',
    toddlerCaution: (h, aqi) => `Limit outdoor play to the cleanest hour around ${h} (Index ${aqi}).`,
    toddlerSafe: 'Safe for outdoor park play; carry water and sun protection.',
    toddlerWash: 'Wash face and hands and change outer clothes after returning from busy streets.',
    asthmaNote: (n) => `Following your doctor care note: "${n}"`,
    asthmaDefault: 'Follow your clinician-prescribed asthma action plan; add your care note above to tailor plans.',
    asthmaSevere: 'Avoid outdoor exertion today and keep doors/windows closed during peak smog.',
    asthmaSafeWindow: (h, aqi) => `Plan essential trips near ${h} when pollution dips lowest (Index ${aqi}).`,
    schoolSevere: 'Move sports and assembly indoors; ventilate classrooms briefly only during the cleanest midday dip.',
    schoolMild: 'Request a No-Idling drop-off zone at the school gate to protect children.',
    noPurifierMop: 'Wet-mop floors instead of dry-sweeping so fine dust does not float back into the air.',
    noPurifierSeal: (p, sh, sa) => `Place a rolled damp towel under door gaps during peak haze (${p}), then cross-ventilate at ${sh} (Index ${sa}).`,
  },
  'kn-IN': {
    bikeSevere: 'ಫುಲ್-ಫೇಸ್ ಹೆಲ್ಮೆಟ್ ವೈಸರ್ ಕೆಳಗಿಳಿಸಿ ಒಳಗೆ ಫಿಟ್ ಆದ N95 ಮಾಸ್ಕ್ ಧರಿಸಿ.',
    bikeCaution: 'ಹೆಲ್ಮೆಟ್ ವೈಸರ್ ಕೆಳಗಿಳಿಸಿ ಒಳಗೆ N95 ಮಾಸ್ಕ್ ಅಥವಾ ಹತ್ತಿ ಸ್ಕಾರ್ಫ್ ಕಟ್ಟಿಕೊಳ್ಳಿ.',
    bikeSideStreet: 'ಟ್ರಾಫಿಕ್ ಹೊಗೆ ತಪ್ಪಿಸಲು ಮುಖ್ಯ ರಸ್ತೆ ಬದಲು ಶಾಂತ ಪಕ್ಕದ ಬೀದಿಗಳನ್ನು ಬಳಸಿ.',
    bikeSafe: 'ಶುದ್ಧ ಗಾಳಿ ಮತ್ತು ಸ್ಪಷ್ಟ ದೃಷ್ಟಿ ಇದೆ — ಸಾಮಾನ್ಯ ಹೆಲ್ಮೆಟ್ ವೈಸರ್ ಸಾಕು.',
    bikeRain: (pct) => `ಒದ್ದೆ ರಸ್ತೆ ಬ್ರೇಕಿಂಗ್ ಎಚ್ಚರಿಕೆ (${pct}% ಮಳೆ): ನಿಧಾನವಾಗಿ ಬ್ರೇಕ್ ಹಾಕಿ ಮತ್ತು ಅಂತರ ಕಾಯ್ದುಕೊಳ್ಳಿ.`,
    carRecirculate: 'ಹೊರಗಿನ ಹೊಗೆ ಒಳಗೆ ಬರದಂತೆ ತಕ್ಷಣ ಕಾರ್ AC ಯನ್ನು RECIRCULATE ಮೋಡ್‌ಗೆ ಹಾಕಿ.',
    carFilter: 'ಕ್ಯಾಬಿನ್ ಏರ್ ಫಿಲ್ಟರ್ ಪರಿಶೀಲಿಸಿ ಮತ್ತು ಸಿಗ್ನಲ್‌ಗಳಲ್ಲಿ ಕಿಟಕಿ ಮುಚ್ಚಿಡಿ.',
    carSafe: 'ತೆರೆದ ರಸ್ತೆಗಳಲ್ಲಿ ತಾಜಾ ಗಾಳಿ ಸುರಕ್ಷಿತ; ದಟ್ಟ ಟ್ರಾಫಿಕ್‌ನಲ್ಲಿ Recirculate ಆನ್ ಮಾಡಿ.',
    carLowBeam: (vis) => `ಮಂಜು/ಮಳೆಯಲ್ಲಿ ಲೋ-ಬೀಮ್ ಹೆಡ್‌ಲೈಟ್ ಬಳಸಿ (ದೃಷ್ಟಿ ${vis} ಕಿ.ಮೀ) — ಹೈ-ಬೀಮ್ ತಪ್ಪಿಸಿ.`,
    autoSevere: 'ಸಿಗ್ನಲ್‌ಗಳಲ್ಲಿ N95 ಮಾಸ್ಕ್ ಧರಿಸಿ — ತೆರೆದ ಆಟೋಗಳಲ್ಲಿ ವಾಹನದ ಹೊಗೆ ನೇರವಾಗಿ ಬರುತ್ತದೆ.',
    autoMild: 'ಮುಚ್ಚಿದ ಕಿಟಕಿಯ AC ಕ್ಯಾಬ್ ಆಯ್ಕೆ ಮಾಡಿ ಅಥವಾ ಮುಖ್ಯ ರಸ್ತೆಯಲ್ಲಿ ಸ್ಕಾರ್ಫ್/ವೇಲ್ ಬಳಸಿ.',
    autoRain: 'ಮಳೆ ನೀರು ಒಳಗೆ ಬರದಂತೆ ಚಾಲಕರಿಗೆ ಸೈಡ್ ಕರ್ಟನ್ ಹಾಕಲು ಮೊದಲೇ ತಿಳಿಸಿ.',
    autoSafest: (s, e, aqi) => `ಇಂದು ಪ್ರಯಾಣಿಸಲು ಅತ್ಯಂತ ಶುದ್ಧ ಸಮಯ: ${s}–${e} (ಸೂಚ್ಯಂಕ ${aqi}).`,
    walkerSevere: 'ರಸ್ತೆ ಬದಿ ನಡಿಗೆ ಬದಲು ಮೆಟ್ರೋ/ಬಸ್ ಬಳಸಿ ಮತ್ತು ನಿಲ್ದಾಣದಲ್ಲಿ N95 ಮಾಸ್ಕ್ ಧರಿಸಿ.',
    walkerMild: 'ಮುಖ್ಯ ರಸ್ತೆಯಿಂದ ದೂರವಿರುವ ಮರಗಳಿರುವ ಒಳ ಬೀದಿಗಳಲ್ಲಿ ನಡೆಯಿರಿ.',
    walkerSafest: (h, aqi) => `ನಡಿಗೆಗೆ ಅತ್ಯುತ್ತಮ ಸಮಯ: ${h} (ಸೂಚ್ಯಂಕ ${aqi}).`,
    toddlerSevere: 'ಮಕ್ಕಳ ಆಟವನ್ನು ಒಳಾಂಗಣಕ್ಕೆ (ಗ್ರಂಥಾಲಯ ಅಥವಾ ಮನೆ) ಬದಲಾಯಿಸಿ — ಸ್ಟ್ರಾಲರ್ ಹೊಗೆಗೆ ಹತ್ತಿರವಿರುತ್ತದೆ.',
    toddlerCaution: (h, aqi) => `ಹೊರಗಿನ ಆಟವನ್ನು ${h} ಸುಮಾರಿಗೆ ಸೀಮಿತಗೊಳಿಸಿ (ಸೂಚ್ಯಂಕ ${aqi}).`,
    toddlerSafe: 'ಪಾರ್ಕ್ ಆಟಕ್ಕೆ ಸುರಕ್ಷಿತ; ನೀರು ಮತ್ತು ಬಿಸಿಲಿನ ಟೋಪಿ ಜೊತೆಗಿಟ್ಟುಕೊಳ್ಳಿ.',
    toddlerWash: 'ಹೊರಗಿನಿಂದ ಬಂದ ತಕ್ಷಣ ಮಗುವಿನ ಮುಖ, ಕೈ ತೊಳೆದು ಬಟ್ಟೆ ಬದಲಾಯಿಸಿ.',
    asthmaNote: (n) => `ನಿಮ್ಮ ವೈದ್ಯರ ಸೂಚನೆಯಂತೆ: "${n}"`,
    asthmaDefault: 'ನಿಮ್ಮ ವೈದ್ಯರು ನೀಡಿದ ಅಸ್ತಮಾ ಕ್ರಿಯಾ ಯೋಜನೆಯನ್ನು ಪಾಲಿಸಿ; ಮೇಲಿನ ಬಾಕ್ಸ್‌ನಲ್ಲಿ ಸೂಚನೆ ಸೇರಿಸಿ.',
    asthmaSevere: 'ಇಂದು ಹೊರಗಿನ ಶ್ರಮದಾಯಕ ಕೆಲಸ ತಪ್ಪಿಸಿ ಮತ್ತು ಹೊಗೆ ಹೆಚ್ಚಿದ್ದಾಗ ಕಿಟಕಿ ಮುಚ್ಚಿಡಿ.',
    asthmaSafeWindow: (h, aqi) => `ಅಗತ್ಯ ಕೆಲಸಗಳನ್ನು ${h} ಸಮಯದಲ್ಲಿ ಯೋಜಿಸಿ (ಕನಿಷ್ಠ ಸೂಚ್ಯಂಕ ${aqi}).`,
    schoolSevere: 'ಕ್ರೀಡೆ ಮತ್ತು ಪ್ರಾರ್ಥನೆಯನ್ನು ಒಳಾಂಗಣದಲ್ಲಿ ನಡೆಸಿ; ಮಧ್ಯಾಹ್ನ ಶುದ್ಧ ಸಮಯದಲ್ಲಿ ಮಾತ್ರ ಕಿಟಕಿ ತೆರೆಯಿರಿ.',
    schoolMild: 'ಶಾಲಾ ಗೇಟ್ ಬಳಿ ವಾಹನಗಳ ಎಂಜಿನ್ ಆಫ್ ಮಾಡಲು ಪೋಷಕರಿಗೆ ವಿನಂತಿಸಿ.',
    noPurifierMop: 'ಒಣ ಕಸ ಗುಡಿಸುವ ಬದಲು ಒದ್ದೆ ಬಟ್ಟೆಯಿಂದ ನೆಲ ಒರೆಸಿ, ಇದರಿಂದ ಧೂಳು ಗಾಳಿಗೆ ಹಾರುವುದಿಲ್ಲ.',
    noPurifierSeal: (p, sh, sa) => `ಹೆಚ್ಚು ಹೊಗೆ ಇರುವಾಗ (${p}) ಬಾಗಿಲ ಕೆಳಗೆ ಒದ್ದೆ ಟವೆಲ್ ಇಡಿ, ನಂತರ ${sh} ಕ್ಕೆ ಕಿಟಕಿ ತೆರೆಯಿರಿ (ಸೂಚ್ಯಂಕ ${sa}).`,
  },
  'hi-IN': {
    bikeSevere: 'फुल-फेस हेलमेट का वाइज़र नीचे रखें और अंदर फिटेड N95 मास्क पहनें।',
    bikeCaution: 'हेलमेट वाइज़र बंद रखें और अंदर N95 मास्क या सूती स्कार्फ़ पहनें।',
    bikeSideStreet: 'वाहनों के धुएं से बचने के लिए मुख्य सड़क के बजाय शांत साइड गलियाँ चुनें।',
    bikeSafe: 'साफ़ हवा और अच्छी दृश्यता — सामान्य हेलमेट वाइज़र पर्याप्त है।',
    bikeRain: (pct) => `गीली सड़क पर ब्रेकिंग चेतावनी (${pct}% बारिश): ब्रेकिंग दूरी दोगुनी रखें।`,
    carRecirculate: 'बाहरी धुआँ और धूल रोकने के लिए कार AC को तुरंत RECIRCULATE मोड पर रखें।',
    carFilter: 'केबिन एयर फ़िल्टर जाँचें और ट्रैफ़िक सिग्नल पर खिड़कियाँ बंद रखें।',
    carSafe: 'खुली सड़कों पर ताज़ी हवा ठीक है; भारी ट्रैफ़िक या टनल में Recirculate चालू करें।',
    carLowBeam: (vis) => `धुंध/बारिश में लो-बीम हेडलाइट जलाएँ (दृश्यता ${vis} किमी) — हाई-बीम से बचें।`,
    autoSevere: 'सिग्नल पर N95 मास्क अच्छी तरह पहनें — खुले ऑटो में धुआँ सीधे आता है।',
    autoMild: 'बंद खिड़की वाली AC कैब चुनें या भीड़भाड़ में नाक-मुँह दुपट्टे/स्कार्फ़ से ढँकें।',
    autoRain: 'बारिश की छींटों से पहले ड्राइवर से साइड पर्दे लगवा लें।',
    autoSafest: (s, e, aqi) => `आज सफ़र का सबसे साफ़ समय: ${s}–${e} (इंडेक्स ${aqi})।`,
    walkerSevere: 'सड़क किनारे पैदल चलने के बजाय मेट्रो/बंद बस लें और स्टेशन पर N95 मास्क पहनें।',
    walkerMild: 'मुख्य ट्रैफ़िक से हटकर पेड़ों वाली अंदरूनी गलियों में चलें।',
    walkerSafest: (h, aqi) => `पैदल चलने का सबसे सुरक्षित समय: ${h} (इंडेक्स ${aqi})।`,
    toddlerSevere: 'बच्चे का खेल घर या लाइब्रेरी जैसे इनडोर स्थान पर रखें — स्ट्रोलर धुएं की ऊँचाई पर होता है।',
    toddlerCaution: (h, aqi) => `बाहर खेलना ${h} के आसपास सीमित रखें (इंडेक्स ${aqi})।`,
    toddlerSafe: 'पार्क में खेलने के लिए सुरक्षित; पानी और धूप की टोपी साथ रखें।',
    toddlerWash: 'भीड़भाड़ वाली सड़क से लौटकर चेहरा-हाथ धोएँ और ऊपरी कपड़े बदलें।',
    asthmaNote: (n) => `आपके डॉक्टर के निर्देश के अनुसार: "${n}"`,
    asthmaDefault: 'अपने डॉक्टर के अस्थमा एक्शन प्लान का पालन करें; ऊपर अपना केयर नोट जोड़ें।',
    asthmaSevere: 'आज बाहर भारी व्यायाम न करें और पीक स्मॉग में दरवाज़े-खिड़कियाँ बंद रखें।',
    asthmaSafeWindow: (h, aqi) => `ज़रूरी काम ${h} के आसपास करें जब प्रदूषण सबसे कम हो (इंडेक्स ${aqi})।`,
    schoolSevere: 'खेल और असेंबली इनडोर रखें; केवल सबसे साफ़ दोपहर के समय खिड़कियाँ खोलें।',
    schoolMild: 'स्कूल गेट पर वाहनों का इंजन बंद (नो-आइडलिंग) रखने का अनुरोध करें।',
    noPurifierMop: 'सूखी झाड़ू के बजाय गीला पोछा लगाएँ ताकि जमी धूल फिर हवा में न उड़े।',
    noPurifierSeal: (p, sh, sa) => `अधिक धुंध (${p}) में दरवाज़े के नीचे गीला तौलिया रखें, फिर ${sh} पर क्रॉस-वेंटिलेशन करें (इंडेक्स ${sa})।`,
  },
  'ta-IN': {
    bikeSevere: 'முழு முக ஹெல்மெட் வைசரை மூடி உள்ளே N95 முகக்கவசம் அணியவும்.',
    bikeCaution: 'ஹெல்மெட் வைசரை மூடி உள்ளே N95 மாஸ்க் அல்லது பருத்தி துணி அணியவும்.',
    bikeSideStreet: 'வாகனப் புகையைத் தவிர்க்க முக்கிய சாலையை விட அமைதியான பக்க வீதிகளில் செல்லவும்.',
    bikeSafe: 'தெளிவான காற்று — வழக்கமான ஹெல்மெட் பாதுகாப்பு போதுமானது.',
    bikeRain: (pct) => `ஈரமான சாலை எச்சரிக்கை (${pct}% மழை): மெதுவாக பிரேக் பிடித்து இடைவெளி விடவும்.`,
    carRecirculate: 'வெளிப்புற புகை உள்ளே வராமல் இருக்க கார் AC-ஐ RECIRCULATE மோடில் வைக்கவும்.',
    carFilter: 'கார் கேபின் ஏர் ஃபில்டரை சரிபார்த்து, சிக்னலில் ஜன்னல்களை மூடி வைக்கவும்.',
    carSafe: 'திறந்த சாலையில் புதிய காற்று பாதுகாப்பானது; நெரிசலில் Recirculate இயக்கவும்.',
    carLowBeam: (vis) => `புகை/மழையில் லோ-பீம் விளக்கு பயன்படுத்தவும் (பார்வை ${vis} கி.மீ).`,
    autoSevere: 'சிக்னலில் N95 மாஸ்க் அணியவும் — திறந்த ஆட்டோவில் புகை நேரடியாக வரும்.',
    autoMild: 'மூடிய ஜன்னல் AC கேப் தேர்வு செய்யவும் அல்லது மூக்கை ஸ்கார்ஃப் கொண்டு மூடவும்.',
    autoRain: 'மழை சாரலுக்கு முன் பக்கவாட்டு தடுப்பை மூட ஓட்டுநரிடம் கேட்கவும்.',
    autoSafest: (s, e, aqi) => `இன்றைய சிறந்த பயண நேரம்: ${s}–${e} (குறியீடு ${aqi}).`,
    walkerSevere: 'சாலை நடைக்கு பதிலாக மெட்ரோ/பஸ் பயன்படுத்தி N95 மாஸ்க் அணியவும்.',
    walkerMild: 'மரங்கள் நிறைந்த உள் தெருக்களில் நடந்து செல்லவும்.',
    walkerSafest: (h, aqi) => `நடைப்பயிற்சிக்கு சிறந்த நேரம்: ${h} (குறியீடு ${aqi}).`,
    toddlerSevere: 'குழந்தையின் விளையாட்டை உள்ளரங்கத்திற்கு மாற்றவும் — புகை கீழ் மட்டத்தில் அதிகம் இருக்கும்.',
    toddlerCaution: (h, aqi) => `வெளி விளையாட்டை ${h} மணிக்கு மட்டும் வரம்பிடவும் (குறியீடு ${aqi}).`,
    toddlerSafe: 'பூங்கா விளையாட்டுக்கு பாதுகாப்பானது; தண்ணீர் & தொப்பி எடுத்துச் செல்லவும்.',
    toddlerWash: 'வெளியே சென்று வந்ததும் முகம், கை கழுவி ஆடைகளை மாற்றவும்.',
    asthmaNote: (n) => `மருத்துவர் குறிப்பின்படி: "${n}"`,
    asthmaDefault: 'உங்கள் மருத்துவரின் ஆஸ்துமா வழிமுறையைப் பின்பற்றவும்; மேலே குறிப்பைச் சேர்க்கவும்.',
    asthmaSevere: 'இன்று வெளியில் கடின உழைப்பைத் தவிர்த்து, ஜன்னல்களை மூடி வைக்கவும்.',
    asthmaSafeWindow: (h, aqi) => `முக்கிய வேலைகளை ${h} மணிக்கு திட்டமிடுங்கள் (குறியீடு ${aqi}).`,
    schoolSevere: 'விளையாட்டு & கூட்டங்களை உள்ளரங்கத்தில் நடத்தவும்; சுத்தமான நேரத்தில் மட்டும் ஜன்னல் திறக்கவும்.',
    schoolMild: 'பள்ளி வாசலில் வாகன எஞ்சினை அணைக்க பெற்றோரிடம் கேட்கவும்.',
    noPurifierMop: 'உலர் துடைப்பத்திற்கு பதிலாக ஈரத் துடைப்பு செய்யவும் — தூசி மீண்டும் பறக்காது.',
    noPurifierSeal: (p, sh, sa) => `அதிக புகையில் (${p}) கதவு கீழ் ஈரத் துண்டு வைக்கவும்; ${sh} மணிக்கு ஜன்னல் திறக்கவும் (குறியீடு ${sa}).`,
  },
  'te-IN': {
    bikeSevere: 'ఫుల్-ఫేస్ హెల్మెట్ వైజర్ దించి లోపల ఫిట్ అయిన N95 మాస్క్ ధరించండి.',
    bikeCaution: 'హెల్మెట్ వైజర్ దించి లోపల N95 మాస్క్ లేదా కాటన్ స్కార్ఫ్ కట్టుకోండి.',
    bikeSideStreet: 'వాహనాల పొగ తప్పించుకోవడానికి ప్రధాన రహదారికి బదులు ప్రశాంత సైడ్ వీధుల్లో వెళ్ళండి.',
    bikeSafe: 'స్వచ్ఛమైన గాలి — సాధారణ హెల్మెట్ రక్షణ సరిపోతుంది.',
    bikeRain: (pct) => `తడి రోడ్డు బ్రేకింగ్ హెచ్చరిక (${pct}% వర్షం): రెట్టింపు దూరం పాటించండి.`,
    carRecirculate: 'బయటి పొగ లోపలికి రాకుండా కారు AC ని RECIRCULATE మోడ్‌లో పెట్టండి.',
    carFilter: 'క్యాబిన్ ఎయిర్ ఫిల్టర్ తనిఖీ చేసి సిగ్నల్స్ వద్ద కిటికీలు మూసి ఉంచండి.',
    carSafe: 'తెరిచిన రోడ్లపై తాజా గాలి సురక్షితం; ట్రాఫిక్‌లో Recirculate ఆన్ చేయండి.',
    carLowBeam: (vis) => `పొగమంచు/వర్షంలో లో-బీమ్ హెడ్‌లైట్లు వాడండి (దృశ్యత ${vis} కి.మీ).`,
    autoSevere: 'సిగ్నల్స్ వద్ద N95 మాస్క్ వేసుకోండి — తెరిచిన ఆటోలో పొగ నేరుగా వస్తుంది.',
    autoMild: 'మూసిన కిటికీల AC క్యాబ్ ఎంచుకోండి లేదా రద్దీలో స్కార్ఫ్/చున్నీ వాడండి.',
    autoRain: 'వర్షపు జల్లులు రాకముందే సైడ్ కర్టెన్లు వేయమని డ్రైవర్‌కు చెప్పండి.',
    autoSafest: (s, e, aqi) => `ఈరోజు ప్రయాణానికి స్వచ్ఛమైన సమయం: ${s}–${e} (సూచిక ${aqi}).`,
    walkerSevere: 'రోడ్డు పక్కన నడకకు బదులు మెట్రో/బస్సు వాడి స్టేషన్‌లో N95 మాస్క్ ధరించండి.',
    walkerMild: 'ప్రధాన ట్రాఫిక్‌కు దూరంగా చెట్లు ఉన్న లోపలి వీధుల్లో నడవండి.',
    walkerSafest: (h, aqi) => `నడకకు ఉత్తమ సమయం: ${h} (సూచిక ${aqi}).`,
    toddlerSevere: 'చిన్నారి ఆటను ఇండోర్‌కు (లైబ్రరీ లేదా ఇల్లు) మార్చండి — స్ట్రోలర్ పొగ ఎత్తులో ఉంటుంది.',
    toddlerCaution: (h, aqi) => `బయటి ఆటను ${h} సమయంలో మాత్రమే ఉంచండి (సూచిక ${aqi}).`,
    toddlerSafe: 'పార్క్ ఆటకు సురక్షితం; నీరు & ఎండ క్యాప్ తీసుకెళ్ళండి.',
    toddlerWash: 'బయటి నుండి రాగానే ముఖం, చేతులు కడిగి పై బట్టలు మార్చండి.',
    asthmaNote: (n) => `మీ డాక్టర్ సూచన ప్రకారం: "${n}"`,
    asthmaDefault: 'మీ డాక్టర్ ఆస్తమా యాక్షన్ ప్లాన్ పాటించండి; పైన మీ నోట్ చేర్చండి.',
    asthmaSevere: 'ఈరోజు బయట శ్రమను తగ్గించి, ఎక్కువ పొగమంచులో కిటికీలు మూసి ఉంచండి.',
    asthmaSafeWindow: (h, aqi) => `అవసరమైన పనులను ${h} వద్ద ప్లాన్ చేయండి (తక్కువ సూచిక ${aqi}).`,
    schoolSevere: 'ఆటలు & అసెంబ్లీని లోపల నిర్వహించండి; స్వచ్ఛమైన మధ్యాహ్న సమయంలో మాత్రమే కిటికీలు తెరవండి.',
    schoolMild: 'స్కూల్ గేటు వద్ద వాహనాల ఇంజిన్ ఆపమని (నో-ఐడ్లింగ్) కోరండి.',
    noPurifierMop: 'పొడి చీపురు బదులు తడి మాప్ వాడండి, దుమ్ము మళ్ళీ గాలిలోకి ఎగరదు.',
    noPurifierSeal: (p, sh, sa) => `ఎక్కువ పొగ (${p}) ఉన్నప్పుడు తలుపు కింద తడి టవల్ ఉంచండి; ${sh} వద్ద కిటికీలు తెరవండి (సూచిక ${sa}).`,
  },
  'mr-IN': {
    bikeSevere: 'फुल-फेस हेल्मेटचे व्हायझर खाली ठेवा आणि आत फिटेड N95 मास्क घाला.',
    bikeCaution: 'हेल्मेट व्हायझर बंद ठेवा आणि आत N95 मास्क किंवा सुती स्कार्फ बांधा.',
    bikeSideStreet: 'वाहनांचा धूर टाळण्यासाठी मुख्य रस्त्याऐवजी शांत आडमार्गाचा वापर करा.',
    bikeSafe: 'स्वच्छ हवा व स्पष्ट दृश्यता — नेहमीचे हेल्मेट पुरेसे आहे.',
    bikeRain: (pct) => `ओल्या रस्त्याची ब्रेकिंग सूचना (${pct}% पाऊस): दुप्पट अंतर राखा.`,
    carRecirculate: 'बाहेरील धूर आत येऊ नये म्हणून कारचा AC त्वरित RECIRCULATE मोडवर ठेवा.',
    carFilter: 'केबिन एअर फिल्टर तपासा आणि सिग्नलवर काचा बंद ठेवा.',
    carSafe: 'मोकळ्या रस्त्यावर ताजी हवा सुरक्षित; गर्दीत Recirculate चालू करा.',
    carLowBeam: (vis) => `धुक्यात/पावसात लो-बीम हेडलाइट वापरा (दृश्यता ${vis} किमी).`,
    autoSevere: 'सिग्नलवर N95 मास्क व्यवस्थित घाला — खुल्या रिक्षात धूर थेट येतो.',
    autoMild: 'बंद काचेची AC कॅब निवडा किंवा गर्दीत दुपट्टा/स्कार्फने नाक-तोंड झाका.',
    autoRain: 'पावसाचे शिंतोडे येण्याआधी चालकास बाजूचे पडदे लावायला सांगा.',
    autoSafest: (s, e, aqi) => `आज प्रवासाची सर्वात स्वच्छ वेळ: ${s}–${e} (निर्देशांक ${aqi}).`,
    walkerSevere: 'रस्त्याकडेने चालण्याऐवजी मेट्रो/बस वापरा आणि स्थानकावर N95 मास्क घाला.',
    walkerMild: 'मुख्य रहदारीपासून दूर झाडे असलेल्या आतील गल्ल्यांमधून चाला.',
    walkerSafest: (h, aqi) => `चालण्यासाठी उत्तम वेळ: ${h} (निर्देशांक ${aqi}).`,
    toddlerSevere: 'मुलांचा खेळ बंदिस्त जागेत (वाचनालय किंवा घर) हलवा — स्ट्रॉलर धुराच्या उंचीवर असते.',
    toddlerCaution: (h, aqi) => `बाहेरील खेळ ${h} च्या सुमारास मर्यादित ठेवा (निर्देशांक ${aqi}).`,
    toddlerSafe: 'बागेत खेळण्यासाठी सुरक्षित; पाणी व टोपी सोबत ठेवा.',
    toddlerWash: 'बाहेरून आल्यावर चेहरा-हात धुवा आणि वरचे कपडे बदला.',
    asthmaNote: (n) => `तुमच्या डॉक्टरांच्या सूचनेनुसार: "${n}"`,
    asthmaDefault: 'तुमच्या डॉक्टरांच्या अस्थमा प्लॅनचे पालन करा; वर तुमची सूचना लिहा.',
    asthmaSevere: 'आज बाहेर जड व्यायाम टाळा आणि जास्त धुक्यात दारे-खिडक्या बंद ठेवा.',
    asthmaSafeWindow: (h, aqi) => `महत्त्वाची कामे ${h} च्या सुमारास करा (किमान निर्देशांक ${aqi}).`,
    schoolSevere: 'खेळ व परिपाठ सभागृहात घ्या; दुपारी स्वच्छ वेळेतच खिडक्या उघडा.',
    schoolMild: 'शाळेच्या गेटवर वाहनांचे इंजिन बंद ठेवण्याची विनंती करा.',
    noPurifierMop: 'कोरड्या झाडूपेक्षा ओल्या फडक्याने फरशी पुसा म्हणजे धूळ पुन्हा उडणार नाही.',
    noPurifierSeal: (p, sh, sa) => `जास्त धुक्यात (${p}) दाराखाली ओला टॉवेल ठेवा आणि ${sh} वाजता खिडक्या उघडा (निर्देशांक ${sa}).`,
  },
  'bn-IN': {
    bikeSevere: 'ফুল-ফেস হেলমেটের ভাইজার নামিয়ে ভিতরে ফিট করা N95 মাস্ক পরুন।',
    bikeCaution: 'হেলমেটের ভাইজার বন্ধ রাখুন এবং ভিতরে N95 মাস্ক বা সুতির স্কার্ফ পরুন।',
    bikeSideStreet: 'গাড়ির ধোঁয়া এড়াতে বড় রাস্তার বদলে শান্ত পাশের গলি ব্যবহার করুন।',
    bikeSafe: 'পরিষ্কার বাতাস — সাধারণ হেলমেট সুরক্ষাই যথেষ্ট।',
    bikeRain: (pct) => `ভেজা রাস্তায় ব্রেক সতর্কতা (${pct}% বৃষ্টি): দূরত্ব দ্বিগুণ রাখুন।`,
    carRecirculate: 'বাইরের ধোঁয়া ও ধুলো আটকাতে গাড়ির AC এখনই RECIRCULATE মোডে দিন।',
    carFilter: 'কেবিন এয়ার ফিল্টার পরীক্ষা করুন এবং সিগন্যালে জানালা বন্ধ রাখুন।',
    carSafe: 'খোলা রাস্তায় তাজা বাতাস নিরাপদ; যানজটে Recirculate চালু করুন।',
    carLowBeam: (vis) => `কুয়াশা/বৃষ্টিতে লো-বিম হেডলাইট জ্বালান (দৃশ্যমানতা ${vis} কিমি)।`,
    autoSevere: 'সিগন্যালে ভালো করে N95 মাস্ক পরুন — খোলা অটোতে ধোঁয়া সরাসরি ঢোকে।',
    autoMild: 'বন্ধ জানালার AC ক্যাব নিন বা ব্যস্ত রাস্তায় ওড়না/স্কার্ফ দিয়ে মুখ ঢাকুন।',
    autoRain: 'বৃষ্টির ছাট আসার আগেই চালককে পাশের পর্দা নামাতে বলুন।',
    autoSafest: (s, e, aqi) => `আজ যাতায়াতের সবচেয়ে পরিষ্কার সময়: ${s}–${e} (সূচক ${aqi})।`,
    walkerSevere: 'রাস্তার ধারে হাঁটার বদলে মেট্রো/বাস নিন এবং স্টেশনে N95 মাস্ক পরুন।',
    walkerMild: 'বড় রাস্তা থেকে দূরে গাছঘেরা ভেতরের গলি দিয়ে হাঁটুন।',
    walkerSafest: (h, aqi) => `হাঁটার সেরা সময়: ${h} (সূচক ${aqi})।`,
    toddlerSevere: 'শিশুর খেলা ঘরের ভেতর বা লাইব্রেরিতে সরিয়ে নিন — স্ট্রলার ধোঁয়ার উচ্চতায় থাকে।',
    toddlerCaution: (h, aqi) => `বাইরের খেলা ${h} নাগাদ সীমিত রাখুন (সূচক ${aqi})।`,
    toddlerSafe: 'পার্কে খেলার জন্য নিরাপদ; জল ও রোদের টুপি সাথে রাখুন।',
    toddlerWash: 'রাস্তা থেকে ফিরে মুখ-হাত ধুয়ে ওপরের জামা পাল্টে দিন।',
    asthmaNote: (n) => `আপনার ডাক্তারের নির্দেশ অনুযায়ী: "${n}"`,
    asthmaDefault: 'আপনার ডাক্তারের অ্যাজমা প্ল্যান অনুসরণ করুন; ওপরে আপনার নোট যোগ করুন।',
    asthmaSevere: 'আজ বাইরে পরিশ্রম এড়িয়ে চলুন এবং বেশি ধোঁয়াশায় জানালা বন্ধ রাখুন।',
    asthmaSafeWindow: (h, aqi) => `জরুরি কাজ ${h} নাগাদ সারুন যখন দূষণ সবচেয়ে কম (সূচক ${aqi})।`,
    schoolSevere: 'খেলাধুলা ও অ্যাসেম্বলি ভেতরে করুন; দুপুরে পরিষ্কার সময়ে জানালা খুলুন।',
    schoolMild: 'স্কুল গেটে গাড়ির ইঞ্জিন বন্ধ (নো-আইডলিং) রাখতে অনুরোধ করুন।',
    noPurifierMop: 'শুকনো ঝাঁটার বদলে ভেজা কাপড়ে মেঝে মুছুন যাতে ধুলো আবার বাতাসে না ওড়ে।',
    noPurifierSeal: (p, sh, sa) => `বেশি ধোঁয়াশায় (${p}) দরজার নিচে ভেজা তোয়ালে রাখুন, তারপর ${sh}-এ জানালা খুলুন (সূচক ${sa})।`,
  },
};

export function computeLocalizedDriverAdvisories(
  telemetry: TelemetryData,
  activeRoles: RoleId[],
  asthmaCareNote: string,
  lang: LanguageCode,
): DriverAdvisory[] {
  const c = telemetry.current;
  const status: TrafficStatus = getTrafficStatus(c.aqi);
  const isRain = c.rain > 0 || c.precipitation > 0.2 || c.precipitationProbability > 45;
  const lowVis = c.visibility < 4 || c.aqi > 150;
  const r = ROLE_BULLETS[lang] || ROLE_BULLETS['en-IN'];
  const list: DriverAdvisory[] = [];

  if (activeRoles.includes('bike')) {
    const bullets: string[] = [];
    if (status === 'SEVERE') {
      bullets.push(r.bikeSevere);
      bullets.push(r.bikeSideStreet);
    } else if (status === 'CAUTION') {
      bullets.push(r.bikeCaution);
      bullets.push(r.bikeSideStreet);
    } else {
      bullets.push(r.bikeSafe);
    }
    if (isRain) {
      bullets.push(r.bikeRain(c.precipitationProbability));
    }
    list.push({
      roleId: 'bike',
      emoji: '🏍️',
      title: 'Bike / Scooter',
      status: isRain && status === 'SAFE' ? 'CAUTION' : status,
      bullets,
    });
  }

  if (activeRoles.includes('car')) {
    const bullets: string[] = [];
    if (status === 'SEVERE' || status === 'CAUTION') {
      bullets.push(r.carRecirculate);
      bullets.push(r.carFilter);
    } else {
      bullets.push(r.carSafe);
    }
    if (lowVis || isRain) {
      bullets.push(r.carLowBeam(c.visibility));
    }
    list.push({
      roleId: 'car',
      emoji: '🚗',
      title: 'Car Driver',
      status: lowVis && status === 'SAFE' ? 'CAUTION' : status,
      bullets,
    });
  }

  if (activeRoles.includes('auto')) {
    list.push({
      roleId: 'auto',
      emoji: '🛺',
      title: 'Auto / Cab',
      status,
      bullets: [
        status === 'SEVERE' ? r.autoSevere : r.autoMild,
        isRain
          ? r.autoRain
          : r.autoSafest(
              telemetry.safestWindow.hourLabel,
              telemetry.safestWindow.endHourLabel,
              telemetry.safestWindow.aqi,
            ),
      ],
    });
  }

  if (activeRoles.includes('walker')) {
    list.push({
      roleId: 'walker',
      emoji: '🚶',
      title: 'Walker / Transit',
      status,
      bullets: [
        status === 'SEVERE' ? r.walkerSevere : r.walkerMild,
        r.walkerSafest(telemetry.safestWindow.hourLabel, telemetry.safestWindow.aqi),
      ],
    });
  }

  if (activeRoles.includes('toddler')) {
    list.push({
      roleId: 'toddler',
      emoji: '👶',
      title: 'Toddler / Child',
      status,
      bullets: [
        status === 'SEVERE'
          ? r.toddlerSevere
          : status === 'CAUTION'
            ? r.toddlerCaution(telemetry.safestWindow.hourLabel, telemetry.safestWindow.aqi)
            : r.toddlerSafe,
        r.toddlerWash,
      ],
    });
  }

  if (activeRoles.includes('asthma')) {
    list.push({
      roleId: 'asthma',
      emoji: '🫁',
      title: 'Asthma Care',
      status,
      bullets: [
        asthmaCareNote.trim() ? r.asthmaNote(asthmaCareNote.trim()) : r.asthmaDefault,
        status === 'SEVERE'
          ? r.asthmaSevere
          : r.asthmaSafeWindow(telemetry.safestWindow.hourLabel, telemetry.safestWindow.aqi),
      ],
    });
  }

  if (activeRoles.includes('school')) {
    list.push({
      roleId: 'school',
      emoji: '🏫',
      title: 'Teacher / School',
      status,
      bullets: [status === 'SEVERE' ? r.schoolSevere : r.schoolMild],
    });
  }

  if (activeRoles.includes('noPurifier')) {
    list.push({
      roleId: 'noPurifier',
      emoji: '🚫',
      title: 'No Purifier',
      status,
      bullets: [
        r.noPurifierMop,
        r.noPurifierSeal(
          telemetry.peakHour.hourLabel,
          telemetry.safestWindow.hourLabel,
          telemetry.safestWindow.aqi,
        ),
      ],
    });
  }

  return list;
}

// Map, Route & Nearby Places localized strings (hours, weekdays, accessibility, types)
interface MapLocalizedStrings {
  initializing: string;
  toLabel: string;
  mainCorridor: string;
  quieterSideRoute: string;
  recommendedCorridor: string;
  routeError: string;
  findingPlaces: string;
  wheelchairAccessible: string;
  wheelchairEntrance: string;
  openInMaps: string;
  nearestCorridor: string;
  hoursLabel: string;
  minUnit: string;
  kmUnit: string;
  open24h: string;
  closed: string;
  weekdays: Record<string, string>;
  placeTypes: Record<string, string>;
}

const MAP_STRINGS: Record<LanguageCode, MapLocalizedStrings> = {
  'en-IN': {
    initializing: 'Initializing Google Maps interactive view...',
    toLabel: 'To',
    mainCorridor: 'Main Corridor',
    quieterSideRoute: 'Quieter Side Route',
    recommendedCorridor: 'Recommended Corridor',
    routeError: 'Unable to compute route polylines for this corridor right now.',
    findingPlaces: 'Finding nearby libraries & clean indoor spaces...',
    wheelchairAccessible: 'Wheelchair accessible',
    wheelchairEntrance: 'Wheelchair-accessible entrance',
    openInMaps: 'Open in Google Maps',
    nearestCorridor: 'Nearest Low-Traffic Corridor',
    hoursLabel: 'Hours',
    minUnit: 'min',
    kmUnit: 'km',
    open24h: 'Open 24 hours',
    closed: 'Closed',
    weekdays: {
      Monday: 'Mon',
      Tuesday: 'Tue',
      Wednesday: 'Wed',
      Thursday: 'Thu',
      Friday: 'Fri',
      Saturday: 'Sat',
      Sunday: 'Sun',
    },
    placeTypes: {
      library: 'Public Library',
      community: 'Community Center',
      museum: 'Museum',
      mall: 'Indoor Mall',
      default: 'Indoor Public Space',
    },
  },
  'kn-IN': {
    initializing: 'ಗೂಗಲ್ ಮ್ಯಾಪ್ ಲೋಡ್ ಆಗುತ್ತಿದೆ...',
    toLabel: 'ಗಮ್ಯಸ್ಥಾನ',
    mainCorridor: 'ಮುಖ್ಯ ರಸ್ತೆ',
    quieterSideRoute: 'ಶಾಂತ ಪಕ್ಕದ ರಸ್ತೆ',
    recommendedCorridor: 'ಶಿಫಾರಸು ಮಾರ್ಗ',
    routeError: 'ಈ ಮಾರ್ಗದ ವಿವರ ಈಗ ಲಭ್ಯವಿಲ್ಲ.',
    findingPlaces: 'ಹತ್ತಿರದ ಗ್ರಂಥಾಲಯ ಮತ್ತು ಶುದ್ಧ ಒಳಾಂಗಣ ಸ್ಥಳಗಳನ್ನು ಹುಡುಕುತ್ತಿದೆ...',
    wheelchairAccessible: 'ವೀಲ್‌ಚೇರ್ ಸೌಲಭ್ಯವಿದೆ',
    wheelchairEntrance: 'ವೀಲ್‌ಚೇರ್ ಪ್ರವೇಶ ದ್ವಾರವಿದೆ',
    openInMaps: 'ಗೂಗಲ್ ಮ್ಯಾಪ್‌ನಲ್ಲಿ ತೆರೆಯಿರಿ',
    nearestCorridor: 'ಹತ್ತಿರದ ಶಾಂತ ರಸ್ತೆ',
    hoursLabel: 'ಸಮಯ',
    minUnit: 'ನಿಮಿಷ',
    kmUnit: 'ಕಿ.ಮೀ',
    open24h: '24 ಗಂಟೆ ತೆರೆದಿದೆ',
    closed: 'ಮುಚ್ಚಿದೆ',
    weekdays: {
      Monday: 'ಸೋಮ',
      Tuesday: 'ಮಂಗಳ',
      Wednesday: 'ಬುಧ',
      Thursday: 'ಗುರು',
      Friday: 'ಶುಕ್ರ',
      Saturday: 'ಶನಿ',
      Sunday: 'ಭಾನು',
    },
    placeTypes: {
      library: 'ಸಾರ್ವಜನಿಕ ಗ್ರಂಥಾಲಯ',
      community: 'ಸಮುದಾಯ ಭವನ',
      museum: 'ವಸ್ತುಸಂಗ್ರಹಾಲಯ',
      mall: 'ಒಳಾಂಗಣ ಮಾಲ್',
      default: 'ಶುದ್ಧ ಒಳಾಂಗಣ ಸ್ಥಳ',
    },
  },
  'hi-IN': {
    initializing: 'गूगल मैप लोड हो रहा है...',
    toLabel: 'गंतव्य',
    mainCorridor: 'मुख्य सड़क',
    quieterSideRoute: 'शांत साइड रास्ता',
    recommendedCorridor: 'सुझाया गया रास्ता',
    routeError: 'इस रूट की जानकारी अभी उपलब्ध नहीं है।',
    findingPlaces: 'नज़दीकी लाइब्रेरी और साफ़ इनडोर स्थान खोजे जा रहे हैं...',
    wheelchairAccessible: 'व्हीलचेयर सुलभ',
    wheelchairEntrance: 'व्हीलचेयर सुलभ प्रवेश द्वार',
    openInMaps: 'गूगल मैप्स में खोलें',
    nearestCorridor: 'नज़दीकी शांत मार्ग',
    hoursLabel: 'समय',
    minUnit: 'मिनट',
    kmUnit: 'किमी',
    open24h: '24 घंटे खुला',
    closed: 'बंद',
    weekdays: {
      Monday: 'सोम',
      Tuesday: 'मंगल',
      Wednesday: 'बुध',
      Thursday: 'गुरु',
      Friday: 'शुक्र',
      Saturday: 'शनि',
      Sunday: 'रवि',
    },
    placeTypes: {
      library: 'सार्वजनिक पुस्तकालय',
      community: 'सामुदायिक केंद्र',
      museum: 'संग्रहालय',
      mall: 'इनडोर मॉल',
      default: 'साफ़ इनडोर स्थान',
    },
  },
  'ta-IN': {
    initializing: 'கூகுள் வரைபடம் ஏற்றப்படுகிறது...',
    toLabel: 'இலக்கு',
    mainCorridor: 'முக்கிய சாலை',
    quieterSideRoute: 'அமைதியான பக்க வழி',
    recommendedCorridor: 'பரிந்துரைக்கப்பட்ட வழி',
    routeError: 'இந்த வழித்தட விவரம் இப்போது கிடைக்கவில்லை.',
    findingPlaces: 'அருகிலுள்ள நூலகம் & சுத்தமான உள்ளரங்க இடங்களைத் தேடுகிறது...',
    wheelchairAccessible: 'சக்கர நாற்காலி வசதி உள்ளது',
    wheelchairEntrance: 'சக்கர நாற்காலி நுழைவாயில்',
    openInMaps: 'கூகுள் மேப்பில் திறக்கவும்',
    nearestCorridor: 'அருகிலுள்ள அமைதியான வழி',
    hoursLabel: 'நேரம்',
    minUnit: 'நிமிடம்',
    kmUnit: 'கி.மீ',
    open24h: '24 மணி நேரம் திறந்திருக்கும்',
    closed: 'மூடப்பட்டுள்ளது',
    weekdays: {
      Monday: 'திங்கள்',
      Tuesday: 'செவ்வாய்',
      Wednesday: 'புதன்',
      Thursday: 'வியாழன்',
      Friday: 'வெள்ளி',
      Saturday: 'சனி',
      Sunday: 'ஞாயிறு',
    },
    placeTypes: {
      library: 'பொது நூலகம்',
      community: 'சமூக மையம்',
      museum: 'அருங்காட்சியகம்',
      mall: 'உள்ளரங்க மால்',
      default: 'சுத்தமான உள்ளரங்க இடம்',
    },
  },
  'te-IN': {
    initializing: 'గూగుల్ మ్యాప్ లోడ్ అవుతోంది...',
    toLabel: 'గమ్యం',
    mainCorridor: 'ప్రధాన రహదారి',
    quieterSideRoute: 'ప్రశాంత సైడ్ రూట్',
    recommendedCorridor: 'సూచించిన మార్గం',
    routeError: 'ఈ మార్గం వివరాలు ప్రస్తుతం అందుబాటులో లేవు.',
    findingPlaces: 'దగ్గరలోని లైబ్రరీలు & స్వచ్ఛమైన ఇండోర్ స్థలాలను వెతుకుతోంది...',
    wheelchairAccessible: 'వీల్‌చైర్ సదుపాయం ఉంది',
    wheelchairEntrance: 'వీల్‌చైర్ ప్రవేశ ద్వారం',
    openInMaps: 'గూగుల్ మ్యాప్స్‌లో తెరవండి',
    nearestCorridor: 'దగ్గరలోని ప్రశాంత మార్గం',
    hoursLabel: 'సమయం',
    minUnit: 'నిమి',
    kmUnit: 'కి.మీ',
    open24h: '24 గంటలు తెరిచి ఉంటుంది',
    closed: 'మూసి ఉంది',
    weekdays: {
      Monday: 'సోమ',
      Tuesday: 'మంగళ',
      Wednesday: 'బుధ',
      Thursday: 'గురు',
      Friday: 'శుక్ర',
      Saturday: 'శని',
      Sunday: 'ఆది',
    },
    placeTypes: {
      library: 'పబ్లిక్ లైబ్రరీ',
      community: 'కమ్యూనిటీ సెంటర్',
      museum: 'మ్యూజియం',
      mall: 'ఇండోర్ మాల్',
      default: 'స్వచ్ఛమైన ఇండోర్ ప్రదేశం',
    },
  },
  'mr-IN': {
    initializing: 'गुगल मॅप लोड होत आहे...',
    toLabel: 'गंतव्य',
    mainCorridor: 'मुख्य रस्ता',
    quieterSideRoute: 'शांत आडमार्ग',
    recommendedCorridor: 'सुचवलेला मार्ग',
    routeError: 'या मार्गाची माहिती सध्या उपलब्ध नाही.',
    findingPlaces: 'जवळची वाचनालये व स्वच्छ बंदिस्त ठिकाणे शोधत आहे...',
    wheelchairAccessible: 'व्हीलचेअर प्रवेशयोग्य',
    wheelchairEntrance: 'व्हीलचेअर सुलभ प्रवेशद्वार',
    openInMaps: 'गुगल मॅप्समध्ये उघडा',
    nearestCorridor: 'जवळचा शांत मार्ग',
    hoursLabel: 'वेळ',
    minUnit: 'मिनिटे',
    kmUnit: 'किमी',
    open24h: '२४ तास सुरू',
    closed: 'बंद',
    weekdays: {
      Monday: 'सोम',
      Tuesday: 'मंगळ',
      Wednesday: 'बुध',
      Thursday: 'गुरु',
      Friday: 'शुक्र',
      Saturday: 'शनि',
      Sunday: 'रवि',
    },
    placeTypes: {
      library: 'सार्वजनिक वाचनालय',
      community: 'सामुदायिक केंद्र',
      museum: 'संग्रहालय',
      mall: 'इनडोअर मॉल',
      default: 'स्वच्छ बंदिस्त जागा',
    },
  },
  'bn-IN': {
    initializing: 'গুগল ম্যাপ লোড হচ্ছে...',
    toLabel: 'গন্তব্য',
    mainCorridor: 'প্রধান রাস্তা',
    quieterSideRoute: 'শান্ত পাশের রাস্তা',
    recommendedCorridor: 'প্রস্তাবিত রাস্তা',
    routeError: 'এই রুটের তথ্য এখন পাওয়া যাচ্ছে না।',
    findingPlaces: 'কাছাকাছি লাইব্রেরি ও পরিষ্কার ইনডোর স্থান খোঁজা হচ্ছে...',
    wheelchairAccessible: 'হুইলচেয়ার প্রবেশযোগ্য',
    wheelchairEntrance: 'হুইলচেয়ার প্রবেশপথ আছে',
    openInMaps: 'গুগল ম্যাপে দেখুন',
    nearestCorridor: 'কাছের শান্ত রাস্তা',
    hoursLabel: 'সময়',
    minUnit: 'মিনিট',
    kmUnit: 'কিমি',
    open24h: '২৪ ঘণ্টা খোলা',
    closed: 'বন্ধ',
    weekdays: {
      Monday: 'সোম',
      Tuesday: 'মঙ্গল',
      Wednesday: 'বুধ',
      Thursday: 'বৃহঃ',
      Friday: 'শুক্র',
      Saturday: 'শনি',
      Sunday: 'রবি',
    },
    placeTypes: {
      library: 'পাবলিক লাইব্রেরি',
      community: 'কমিউনিটি সেন্টার',
      museum: 'জাদুঘর',
      mall: 'ইনডোর মল',
      default: 'পরিষ্কার ইনডোর স্থান',
    },
  },
};

export function getMapStrings(lang: LanguageCode): MapLocalizedStrings {
  return MAP_STRINGS[lang] || MAP_STRINGS['en-IN'];
}

export function localizePlaceHours(rawHours: string | undefined, lang: LanguageCode): string | undefined {
  if (!rawHours) return undefined;
  const m = getMapStrings(lang);
  let out = rawHours;
  for (const [enDay, locDay] of Object.entries(m.weekdays)) {
    out = out.replace(new RegExp(`\\b${enDay}\\b`, 'gi'), locDay);
  }
  out = out.replace(/Open 24 hours/gi, m.open24h);
  out = out.replace(/\bClosed\b/gi, m.closed);
  return out;
}

export function localizePlaceType(rawType: string, lang: LanguageCode): string {
  const m = getMapStrings(lang);
  const lower = rawType.toLowerCase();
  if (lower.includes('library')) return m.placeTypes.library;
  if (lower.includes('community') || lower.includes('civic')) return m.placeTypes.community;
  if (lower.includes('museum') || lower.includes('gallery')) return m.placeTypes.museum;
  if (lower.includes('mall') || lower.includes('shopping')) return m.placeTypes.mall;
  return lang === 'en-IN' ? rawType : m.placeTypes.default;
}

// Location Search Sheet localized strings
export function getLocationStrings(lang: LanguageCode) {
  const dict: Record<
    LanguageCode,
    {
      title: string;
      subtitleMaps: string;
      subtitleFallback: string;
      placeholder: string;
      useGps: string;
      quickPick: string;
      suggestions: string;
      searching: string;
      go: string;
      noResults: string;
    }
  > = {
    'en-IN': {
      title: 'Search Neighborhood or Street',
      subtitleMaps: 'Google Places Autocomplete · Live air & map sync',
      subtitleFallback: 'Neighborhood search · Live air & map sync',
      placeholder: 'Search e.g. "Bellandur, Bengaluru" or landmark...',
      useGps: 'Use Live GPS Location',
      quickPick: 'Quick-Pick Neighborhoods',
      suggestions: 'Google Places Suggestions',
      searching: 'Searching places...',
      go: 'Go',
      noResults: 'No matching place found. Try a neighborhood like Bellandur, Bengaluru.',
    },
    'kn-IN': {
      title: 'ಪ್ರದೇಶ ಅಥವಾ ಬೀದಿ ಹುಡುಕಿ',
      subtitleMaps: 'ಗೂಗಲ್ ಪ್ಲೇಸಸ್ · ನೇರ ಗಾಳಿ ಮತ್ತು ನಕ್ಷೆ ಅಪ್‌ಡೇಟ್',
      subtitleFallback: 'ಪ್ರದೇಶ ಹುಡುಕಾಟ · ನೇರ ಗಾಳಿ ಅಪ್‌ಡೇಟ್',
      placeholder: 'ಉದಾ: "Bellandur, Bengaluru" ಹುಡುಕಿ...',
      useGps: 'ಲೈವ್ GPS ಸ್ಥಳ ಬಳಸಿ',
      quickPick: 'ಪ್ರಮುಖ ಪ್ರದೇಶಗಳು',
      suggestions: 'ಗೂಗಲ್ ಪ್ಲೇಸಸ್ ಸಲಹೆಗಳು',
      searching: 'ಸ್ಥಳ ಹುಡುಕುತ್ತಿದೆ...',
      go: 'ಹೋಗಿ',
      noResults: 'ಸ್ಥಳ ಸಿಗಲಿಲ್ಲ. "Bellandur, Bengaluru" ಪ್ರಯತ್ನಿಸಿ.',
    },
    'hi-IN': {
      title: 'इलाका या सड़क खोजें',
      subtitleMaps: 'गूगल प्लेसेज़ · लाइव हवा और मैप अपडेट',
      subtitleFallback: 'इलाका खोज · लाइव हवा अपडेट',
      placeholder: 'खोजें जैसे "Bellandur, Bengaluru"...',
      useGps: 'लाइव GPS लोकेशन चुनें',
      quickPick: 'लोकप्रिय इलाके',
      suggestions: 'गूगल प्लेसेज़ सुझाव',
      searching: 'स्थान खोजा जा रहा है...',
      go: 'खोजें',
      noResults: 'कोई स्थान नहीं मिला। "Bellandur, Bengaluru" आज़माएँ।',
    },
    'ta-IN': {
      title: 'பகுதி அல்லது தெருவைத் தேடுங்கள்',
      subtitleMaps: 'கூகுள் இடங்கள் · நேரடி காற்று & வரைபடம்',
      subtitleFallback: 'பகுதி தேடல் · நேரடி காற்று தகவல்',
      placeholder: 'எ.கா: "Bellandur, Bengaluru" தேடவும்...',
      useGps: 'நேரடி GPS இருப்பிடம்',
      quickPick: 'முக்கிய பகுதிகள்',
      suggestions: 'கூகுள் இடப் பரிந்துரைகள்',
      searching: 'இடங்களைத் தேடுகிறது...',
      go: 'செல்',
      noResults: 'இடம் கிடைக்கவில்லை. "Bellandur, Bengaluru" முயற்சிக்கவும்.',
    },
    'te-IN': {
      title: 'ప్రాంతం లేదా వీధిని వెతకండి',
      subtitleMaps: 'గూగుల్ ప్లేసెస్ · లైవ్ గాలి & మ్యాప్',
      subtitleFallback: 'ప్రాంతం శోధన · లైవ్ గాలి అప్‌డేట్',
      placeholder: 'ఉదా: "Bellandur, Bengaluru" వెతకండి...',
      useGps: 'లైవ్ GPS స్థానం వాడండి',
      quickPick: 'ప్రధాన ప్రాంతాలు',
      suggestions: 'గూగుల్ ప్లేసెస్ సూచనలు',
      searching: 'ప్రాంతాలను వెతుకుతోంది...',
      go: 'వెళ్ళు',
      noResults: 'స్థలం దొరకలేదు. "Bellandur, Bengaluru" ప్రయత్నించండి.',
    },
    'mr-IN': {
      title: 'परिसर किंवा रस्ता शोधा',
      subtitleMaps: 'गुगल प्लेसेस · थेट हवा व नकाशा अपडेट',
      subtitleFallback: 'परिसर शोध · थेट हवा अपडेट',
      placeholder: 'उदा. "Bellandur, Bengaluru" शोधा...',
      useGps: 'थेट GPS लोकेशन वापरा',
      quickPick: 'लोकप्रिय परिसर',
      suggestions: 'गुगल प्लेसेस सूचना',
      searching: 'ठिकाण शोधत आहे...',
      go: 'जा',
      noResults: 'ठिकाण सापडले नाही. "Bellandur, Bengaluru" प्रयत्न करा.',
    },
    'bn-IN': {
      title: 'এলাকা বা রাস্তা খুঁজুন',
      subtitleMaps: 'গুগল প্লেসেস · লাইভ বাতাস ও ম্যাপ আপডেট',
      subtitleFallback: 'এলাকা খুঁজুন · লাইভ বাতাস আপডেট',
      placeholder: 'যেমন "Bellandur, Bengaluru" লিখুন...',
      useGps: 'লাইভ GPS অবস্থান ব্যবহার করুন',
      quickPick: 'জনপ্রিয় এলাকা',
      suggestions: 'গুগল প্লেসেস পরামর্শ',
      searching: 'জায়গা খোঁজা হচ্ছে...',
      go: 'খুঁজুন',
      noResults: 'কোনো জায়গা পাওয়া যায়নি। "Bellandur, Bengaluru" চেষ্টা করুন।',
    },
  };
  return dict[lang] || dict['en-IN'];
}

// Exposure Recap localized rows & qualitative narrative (non-clinical)
export function getRecapStrings(
  lang: LanguageCode,
  params: {
    baseAqi: number;
    effectiveAqi: number;
    safestHour: string;
    safestAqi: number;
    hasActions: boolean;
    equippedNames: string[];
    noPurifier: boolean;
  },
) {
  const labels: Record<
    LanguageCode,
    {
      ambientAqi: string;
      fineDust: string;
      safestWindow: string;
      weather: string;
      rolesAndGear: string;
      profiles: string;
      gearChecklist: string;
      nonePacked: string;
      mitigations: string;
      noMitigations: string;
      active: string;
      planned: string;
      estReduction: string;
      effectiveScore: string;
      disclaimer: string;
      narrative: string[];
    }
  > = {
    'en-IN': {
      ambientAqi: 'OUTDOOR POLLUTION INDEX',
      fineDust: 'FINE DUST (PM2.5 / PM10)',
      safestWindow: 'SAFEST WINDOW',
      weather: 'WEATHER SNAPSHOT',
      rolesAndGear: 'ACTIVE ROLES & GEAR LOG',
      profiles: 'PROFILES',
      gearChecklist: 'GEAR CHECKLIST',
      nonePacked: '0 ITEMS PACKED',
      mitigations: 'WHAT CHANGED MY EXPOSURE?',
      noMitigations: 'No What-If swaps toggled yet.',
      active: 'ACTIVE',
      planned: 'PLANNED',
      estReduction: 'QUALITATIVE REDUCTION EST.',
      effectiveScore: 'ESTIMATED EFFECTIVE INDEX',
      disclaimer: 'Qualitative everyday estimate — not a clinical or personal sensor measurement.',
      narrative: [
        params.hasActions
          ? `Your timing and route swaps helped shift your everyday exposure downward from outdoor index ${params.baseAqi} toward roughly ${params.effectiveAqi}.`
          : `Try toggling switches in Forecast & What-If (Metro swap, AC Recirculate, or Plan B indoors) to see how everyday choices lower exposure from index ${params.baseAqi}.`,
        params.equippedNames.length > 0
          ? `Packing ${params.equippedNames.join(', ')} adds a practical barrier against fine road dust, sun glare, and sudden rain.`
          : 'Tap gear cards on the Planner tab as you pack your mask, scarf, cap, or umbrella to log your protection.',
        ...(params.noPurifier
          ? [
              `At home without a purifier, cross-ventilating briefly around ${params.safestHour} (index ${params.safestAqi}) keeps indoor air fresher at zero cost.`,
            ]
          : []),
      ],
    },
    'kn-IN': {
      ambientAqi: 'ಹೊರಗಿನ ವಾಯು ಮಾಲಿನ್ಯ',
      fineDust: 'ಸೂಕ್ಷ್ಮ ಧೂಳು (PM2.5 / PM10)',
      safestWindow: 'ಅತ್ಯುತ್ತಮ ಸಮಯ',
      weather: 'ಹವಾಮಾನ ವಿವರ',
      rolesAndGear: 'ಪಾತ್ರಗಳು ಮತ್ತು ಗೇರ್ ಪಟ್ಟಿ',
      profiles: 'ಪ್ರೊಫೈಲ್',
      gearChecklist: 'ಗೇರ್ ಪಟ್ಟಿ',
      nonePacked: 'ಯಾವುದೂ ಪ್ಯಾಕ್ ಆಗಿಲ್ಲ',
      mitigations: 'ನನ್ನ ಮಾಲಿನ್ಯ ಕಡಿತ ಹೇಗಾಯಿತು?',
      noMitigations: 'ಇನ್ನೂ ಯಾವುದೇ ವಾಟ್-ಇಫ್ ಆಯ್ಕೆ ಆನ್ ಮಾಡಿಲ್ಲ.',
      active: 'ಸಕ್ರಿಯ',
      planned: 'ಯೋಜಿತ',
      estReduction: 'ಅಂದಾಜು ಮಾಲಿನ್ಯ ಇಳಿಕೆ',
      effectiveScore: 'ಅಂದಾಜು ಸುರಕ್ಷಿತ ಸೂಚ್ಯಂಕ',
      disclaimer: 'ದೈನಂದಿನ ಗುಣಾತ್ಮಕ ಅಂದಾಜು — ವೈದ್ಯಕೀಯ ಅಳತೆ ಅಲ್ಲ.',
      narrative: [
        params.hasActions
          ? `ನಿಮ್ಮ ಸ್ಮಾರ್ಟ್ ಮಾರ್ಗ ಮತ್ತು ಸಮಯದ ಆಯ್ಕೆಗಳು ಹೊರಗಿನ ಮಾಲಿನ್ಯ ${params.baseAqi} ರಿಂದ ಅಂದಾಜು ${params.effectiveAqi} ಗೆ ಇಳಿಸಲು ಸಹಾಯ ಮಾಡಿದವು.`
          : `ಮುನ್ಸೂಚನೆ ಟ್ಯಾಬ್‌ನಲ್ಲಿ ಮೆಟ್ರೋ, ಕಾರ್ AC ರಿಸರ್ಕ್ಯುಲೇಟ್ ಅಥವಾ ಒಳಾಂಗಣ ಪ್ಲಾನ್ B ಆನ್ ಮಾಡಿ ವ್ಯತ್ಯಾಸ ನೋಡಿ.`,
        params.equippedNames.length > 0
          ? `${params.equippedNames.join(', ')} ಜೊತೆಗಿಟ್ಟುಕೊಳ್ಳುವುದು ಧೂಳು, ಬಿಸಿಲು ಮತ್ತು ಮಳೆಯಿಂದ ರಕ್ಷಣೆ ನೀಡುತ್ತದೆ.`
          : 'ಯೋಜನೆ ಟ್ಯಾಬ್‌ನಲ್ಲಿ ಮಾಸ್ಕ್, ಕೊಡೆ, ಸ್ಕಾರ್ಫ್ ಅಥವಾ ಟೋಪಿ ಕಾರ್ಡ್ ಒತ್ತಿ ಪ್ಯಾಕ್ ಮಾಡಿ.',
        ...(params.noPurifier
          ? [
              `ಪ್ಯೂರಿಫೈಯರ್ ಇಲ್ಲದೆ ಮನೆಯಲ್ಲಿ ${params.safestHour} ಸಮಯದಲ್ಲಿ (ಸೂಚ್ಯಂಕ ${params.safestAqi}) ಕಿಟಕಿ ತೆರೆಯುವುದು ಉತ್ತಮ.`,
            ]
          : []),
      ],
    },
    'hi-IN': {
      ambientAqi: 'बाहरी वायु प्रदूषण सूचकांक',
      fineDust: 'महीन धूल (PM2.5 / PM10)',
      safestWindow: 'सबसे सुरक्षित समय',
      weather: 'मौसम झलक',
      rolesAndGear: 'प्रोफ़ाइल और गियर लॉग',
      profiles: 'प्रोफ़ाइल',
      gearChecklist: 'गियर सूची',
      nonePacked: '0 आइटम पैक',
      mitigations: 'मेरा प्रदूषण जोखिम कैसे घटा?',
      noMitigations: 'अभी कोई व्हाट-इफ विकल्प चालू नहीं है।',
      active: 'सक्रिय',
      planned: 'योजनाबद्ध',
      estReduction: 'अनुमानित प्रदूषण कमी',
      effectiveScore: 'अनुमानित प्रभावी सूचकांक',
      disclaimer: 'दैनिक गुणात्मक अनुमान — कोई चिकित्सकीय माप नहीं।',
      narrative: [
        params.hasActions
          ? `आपके रूट और समय के समझदार फ़ैसलों ने बाहरी सूचकांक ${params.baseAqi} से जोखिम को लगभग ${params.effectiveAqi} तक कम किया।`
          : `पूर्वानुमान टैब में मेट्रो, AC रीसर्कुलेट या इनडोर प्लान B चालू करके देखें कि जोखिम कैसे घटता है।`,
        params.equippedNames.length > 0
          ? `${params.equippedNames.join(', ')} साथ रखने से सड़क की धूल, तेज़ धूप और बारिश से व्यावहारिक बचाव मिलता है।`
          : 'प्लानर टैब पर मास्क, छाता, स्कार्फ़ या कैप कार्ड टैप करके पैक करें।',
        ...(params.noPurifier
          ? [
              `बिना प्यूरीफायर घर में ${params.safestHour} के आसपास (सूचकांक ${params.safestAqi}) खिड़की खोलना सबसे सुरक्षित है।`,
            ]
          : []),
      ],
    },
    'ta-IN': {
      ambientAqi: 'வெளிப்புற காற்று மாசு',
      fineDust: 'நுண் தூசி (PM2.5 / PM10)',
      safestWindow: 'பாதுகாப்பான நேரம்',
      weather: 'வானிலை சுருக்கம்',
      rolesAndGear: 'பயண விவரம் & கியர்',
      profiles: 'பயணிகள்',
      gearChecklist: 'கியர் பட்டியல்',
      nonePacked: 'எதுவும் எடுக்கப்படவில்லை',
      mitigations: 'மாசு தாக்கம் எவ்வாறு குறைந்தது?',
      noMitigations: 'மாற்றுத் தேர்வுகள் இன்னும் இயக்கப்படவில்லை.',
      active: 'செயலில்',
      planned: 'திட்டமிட்டது',
      estReduction: 'மதிப்பிடப்பட்ட குறைப்பு',
      effectiveScore: 'பாதுகாக்கப்பட்ட குறியீடு',
      disclaimer: 'தினசரி வழிகாட்டி மதிப்பீடு — மருத்துவ அளவீடு அல்ல.',
      narrative: [
        params.hasActions
          ? `உங்கள் வழி & நேர மாற்றங்கள் வெளிப்புற குறியீடு ${params.baseAqi}-இல் இருந்து சுமார் ${params.effectiveAqi}-ஆக குறைக்க உதவின.`
          : `முன்னறிவிப்பு பகுதியில் மெட்ரோ, AC ரீசர்குலேட் அல்லது உள்ளரங்க திட்டத்தை இயக்கிப் பாருங்கள்.`,
        params.equippedNames.length > 0
          ? `${params.equippedNames.join(', ')} எடுத்துச் செல்வது தூசி, வெயில் மற்றும் மழையிலிருந்து பாதுகாக்கிறது.`
          : 'திட்டம் பகுதியில் உங்கள் மாஸ்க், குடை, ஸ்கார்ஃப் ஆகியவற்றைத் தட்டி சேர்க்கவும்.',
        ...(params.noPurifier
          ? [
              `பியூரிஃபையர் இல்லாமல் ${params.safestHour} மணிக்கு (குறியீடு ${params.safestAqi}) ஜன்னல் திறப்பது பாதுகாப்பானது.`,
            ]
          : []),
      ],
    },
    'te-IN': {
      ambientAqi: 'బయటి వాయు కాలుష్యం',
      fineDust: 'సూక్ష్మ ధూళి (PM2.5 / PM10)',
      safestWindow: 'సురక్షిత సమయం',
      weather: 'వాతావరణ వివరాలు',
      rolesAndGear: 'ప్రొఫైల్స్ & గేర్ జాబితా',
      profiles: 'ప్రొఫైల్స్',
      gearChecklist: 'గేర్ జాబితా',
      nonePacked: '0 వస్తువులు ప్యాక్ అయ్యాయి',
      mitigations: 'నా కాలుష్య ప్రభావం ఎలా తగ్గింది?',
      noMitigations: 'ఇంకా ఏ వాట్-ఇఫ్ మార్పులు ఆన్ చేయలేదు.',
      active: 'ఆన్',
      planned: 'ప్లాన్ అయింది',
      estReduction: 'అంచనా కాలుష్య తగ్గింపు',
      effectiveScore: 'అంచనా సురక్షిత సూచిక',
      disclaimer: 'రోజువారీ గుణాత్మక అంచనా — వైద్య పరీక్ష కొలత కాదు.',
      narrative: [
        params.hasActions
          ? `మీ రూట్ మరియు సమయ మార్పులు బయటి సూచిక ${params.baseAqi} నుండి దాదాపు ${params.effectiveAqi} కు తగ్గించాయి.`
          : `అంచనా ట్యాబ్‌లో మెట్రో, AC రీసర్క్యులేట్ లేదా ఇండోర్ ప్లాన్ B ఆన్ చేసి తేడా చూడండి.`,
        params.equippedNames.length > 0
          ? `${params.equippedNames.join(', ')} తీసుకెళ్లడం దుమ్ము, ఎండ మరియు వర్షం నుండి రక్షణ ఇస్తుంది.`
          : 'ప్లానర్ ట్యాబ్‌లో మాస్క్, గొడుగు, స్కార్ఫ్ లేదా క్యాప్ కార్డులను తాకి ప్యాక్ చేయండి.',
        ...(params.noPurifier
          ? [
              `ప్యూరిఫైయర్ లేకుండా ఇంట్లో ${params.safestHour} వద్ద (సూచిక ${params.safestAqi}) కిటికీలు తెరవడం శ్రేయస్కరం.`,
            ]
          : []),
      ],
    },
    'mr-IN': {
      ambientAqi: 'बाहेरील वायू प्रदूषण',
      fineDust: 'सूक्ष्म धूळ (PM2.5 / PM10)',
      safestWindow: 'सुरक्षित वेळ',
      weather: 'हवामान गोषवारा',
      rolesAndGear: 'प्रोफाईल व गियर नोंद',
      profiles: 'प्रोफाईल',
      gearChecklist: 'गियर यादी',
      nonePacked: '0 वस्तू पॅक',
      mitigations: 'माझा प्रदूषण धोका कसा कमी झाला?',
      noMitigations: 'अद्याप कोणतेही व्हॉट-इफ पर्याय निवडले नाहीत.',
      active: 'सुरू',
      planned: 'नियोजित',
      estReduction: 'अंदाजित प्रदूषण घट',
      effectiveScore: 'अंदाजित प्रभावी निर्देशांक',
      disclaimer: 'दैनंदिन गुणात्मक अंदाज — वैद्यकीय मोजमाप नाही.',
      narrative: [
        params.hasActions
          ? `तुमच्या मार्ग व वेळेच्या स्मार्ट बदलांमुळे बाहेरील निर्देशांक ${params.baseAqi} पासून सुमारे ${params.effectiveAqi} पर्यंत कमी झाला.`
          : `अंदाज टॅबमध्ये मेट्रो, AC रीसर्क्युलेट किंवा इनडोअर प्लॅन B चालू करून घट पहा.`,
        params.equippedNames.length > 0
          ? `${params.equippedNames.join(', ')} सोबत ठेवल्याने रस्त्यावरील धूळ, ऊन आणि पावसापासून संरक्षण मिळते.`
          : 'नियोजक टॅबवर मास्क, छत्री, स्कार्फ किंवा टोपी कार्ड टॅप करून पॅक करा.',
        ...(params.noPurifier
          ? [
              `प्युरीफायरशिवाय घरात ${params.safestHour} वाजता (निर्देशांक ${params.safestAqi}) खिडक्या उघडणे उत्तम.`,
            ]
          : []),
      ],
    },
    'bn-IN': {
      ambientAqi: 'বাইরের বায়ু দূষণ সূচক',
      fineDust: 'সূক্ষ্ম ধুলো (PM2.5 / PM10)',
      safestWindow: 'সবচেয়ে নিরাপদ সময়',
      weather: 'আবহাওয়ার বিবরণ',
      rolesAndGear: 'প্রোফাইল ও গিয়ার তালিকা',
      profiles: 'প্রোফাইল',
      gearChecklist: 'গিয়ার তালিকা',
      nonePacked: '০টি আইটেম নেওয়া হয়েছে',
      mitigations: 'আমার দূষণের ঝুঁকি কীভাবে কমল?',
      noMitigations: 'এখনো কোনো হোয়াট-ইফ বিকল্প চালু হয়নি।',
      active: 'সক্রিয়',
      planned: 'পরিকল্পিত',
      estReduction: 'আনুমানিক দূষণ হ্রাস',
      effectiveScore: 'আনুমানিক সুরক্ষিত সূচক',
      disclaimer: 'দৈনন্দিন গুণগত অনুমান — কোনো চিকিৎসकीय পরিমাপ নয়।',
      narrative: [
        params.hasActions
          ? `আপনার রুট ও সময়ের স্মার্ট পরিবর্তন বাইরের সূচক ${params.baseAqi} থেকে ঝুঁকি প্রায় ${params.effectiveAqi}-এ নামিয়ে এনেছে।`
          : `পূর্বাভাস ট্যাবে মেট্রো, AC রিসার্কুলেট বা ইনডোর প্ল্যান B চালু করে পার্থক্য দেখুন।`,
        params.equippedNames.length > 0
          ? `${params.equippedNames.join(', ')} সাথে রাখা রাস্তার ধুলো, রোদ ও বৃষ্টি থেকে বাস্তব সুরক্ষা দেয়।`
          : 'প্ল্যানার ট্যাবে মাস্ক, ছাতা, স্কার্ফ বা টুপি কার্ডে ট্যাপ করে প্যাক করুন।',
        ...(params.noPurifier
          ? [
              `পিউরিফায়ার ছাড়া বাড়িতে ${params.safestHour}-এ (সূচক ${params.safestAqi}) জানালা খোলা সবচেয়ে ভালো।`,
            ]
          : []),
      ],
    },
  };

  return labels[lang] || labels['en-IN'];
}
