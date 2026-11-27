import type { LanguageCode, RoleId, TrafficStatus } from '../types/usiru';

export interface LanguageOption {
  code: LanguageCode;
  pillLabel: string;
  englishName: string;
  nativeName: string;
}

export const LANGUAGES: LanguageOption[] = [
  { code: 'en-IN', pillLabel: 'EN', englishName: 'English', nativeName: 'English' },
  { code: 'kn-IN', pillLabel: 'ಕನ್ನಡ', englishName: 'Kannada', nativeName: 'ಕನ್ನಡ' },
  { code: 'hi-IN', pillLabel: 'हिन्दी', englishName: 'Hindi', nativeName: 'हिन्दी' },
  { code: 'ta-IN', pillLabel: 'தமிழ்', englishName: 'Tamil', nativeName: 'தமிழ்' },
  { code: 'te-IN', pillLabel: 'తెలుగు', englishName: 'Telugu', nativeName: 'తెలుగు' },
  { code: 'mr-IN', pillLabel: 'मराठी', englishName: 'Marathi', nativeName: 'मराठी' },
  { code: 'bn-IN', pillLabel: 'বাংলা', englishName: 'Bengali', nativeName: 'বাংলা' },
];

export function getLanguageOption(code: LanguageCode): LanguageOption {
  return LANGUAGES.find((l) => l.code === code) || LANGUAGES[0];
}

export interface UIStrings {
  tabs: {
    planner: string;
    forecast: string;
    recap: string;
  };
  traffic: Record<TrafficStatus, { label: string; description: string }>;
  roles: Record<RoleId, string>;
  gear: {
    mask: string;
    umbrella: string;
    veil: string;
    cap: string;
    essentialTap: string;
  };
  sections: {
    whoTravelling: string;
    selectedCount: string;
    gearAdvisor: string;
    driverAdvisories: string;
    liveTailoredAlerts: string;
    askPlannerTitle: string;
    askPlannerSubtitle: string;
    promptPlaceholder: string;
    liveVoice: string;
    listen: string;
    stop: string;
    askAi: string;
    planning: string;
    groundedAnswer: string;
    fourPillarTitle: string;
    pillar1: string;
    pillar2: string;
    pillar3: string;
    pillar4: string;
    bestVentilationHour: string;
    shareGroupAlert: string;
    schoolRunMapTitle: string;
    cleanAirSpacesTab: string;
    quieterSideRouteTab: string;
    asthmaNoteTitle: string;
    asthmaNoteHint: string;
    simToggleLive: string;
    simToggleActive: string;
    safestLabel: string;
  };
  forecast: {
    safestWindowToday: string;
    safestWindowDesc: string;
    lowestAqi: string;
    chartTitle: string;
    chartSubtitle: string;
    whatIfTitle: string;
    whatIfSubtitle: string;
    outdoorBaseline: string;
    effectiveAqi: string;
    switches: {
      switchBikeToMetro: { label: string; sub: string };
      usePlanBIndoors: { label: string; sub: string };
      acRecirculateMode: { label: string; sub: string };
      wearN95Mask: { label: string; sub: string };
      shiftToSafestWindow: { label: string; sub: string };
    };
  };
  recap: {
    receiptTitle: string;
    howChoicesHelped: string;
    shareRecap: string;
    copiedRecap: string;
  };
  voice: {
    title: string;
    listening: string;
    speaking: string;
    muted: string;
    connecting: string;
    quickPrompt: string;
    mute: string;
    unmute: string;
    endVoice: string;
  };
}

export const TRANSLATIONS: Record<LanguageCode, UIStrings> = {
  'en-IN': {
    tabs: {
      planner: 'Planner',
      forecast: 'Forecast & What-If',
      recap: 'Exposure Recap',
    },
    traffic: {
      SAFE: {
        label: 'SAFE',
        description: 'Clean breathing air — normal outdoor commute and cross-ventilation.',
      },
      CAUTION: {
        label: 'CAUTION',
        description: 'Moderate haze & traffic dust — cover face on main roads, protect sensitive lungs.',
      },
      SEVERE: {
        label: 'SEVERE SMOG',
        description: 'High particulate danger — wear N95 outdoors, use AC recirculate, shift to Plan B.',
      },
    },
    roles: {
      bike: 'Bike Rider',
      car: 'Car Driver',
      auto: 'Auto / Cab',
      walker: 'Walker / Transit',
      toddler: 'Toddler',
      asthma: 'Asthma Care',
      school: 'Teacher / School',
      noPurifier: 'No Purifier',
    },
    gear: {
      mask: 'N95 Mask',
      umbrella: 'Umbrella',
      veil: 'Veil / Scarf',
      cap: 'Sun Cap & Shades',
      essentialTap: 'essential · Tap to pack',
    },
    sections: {
      whoTravelling: "Who's Travelling Today?",
      selectedCount: 'selected',
      gearAdvisor: 'Weather & Smog Gear Advisor',
      driverAdvisories: 'Driver & Role Advisories',
      liveTailoredAlerts: 'Live tailored alerts',
      askPlannerTitle: 'Ask Usiru AI Day Planner',
      askPlannerSubtitle: 'Live Search answers, voice dictation & hands-free voice (English or mixed)',
      promptPlaceholder: 'Ask in English, Kanglish or Hinglish e.g. "Air & rain on Outer Ring Road?"',
      liveVoice: 'Live Voice',
      listen: 'Listen',
      stop: 'Stop',
      askAi: 'Ask AI',
      planning: 'Planning...',
      groundedAnswer: 'Real-Time Grounded Answer',
      fourPillarTitle: '4-Pillar Smog-Smart Plan',
      pillar1: '01. Smog & Weather Translator',
      pillar2: '02. Plan B & Route Optimizer',
      pillar3: '03. Breathe Better on a Budget',
      pillar4: '04. Community Clean-Air Map & Neighbours',
      bestVentilationHour: 'Best Cross-Ventilation Hour',
      shareGroupAlert: 'Copy / Share Neighbour Group Alert',
      schoolRunMapTitle: 'School Run Routes & Clean-Air Refuges',
      cleanAirSpacesTab: 'Clean-Air Spaces',
      quieterSideRouteTab: 'Quieter Side Route',
      asthmaNoteTitle: 'Your Clinician Asthma Care Note',
      asthmaNoteHint: 'Usiru AI plans strictly around your doctor note without inventing medical advice.',
      simToggleLive: 'Live · Sim',
      simToggleActive: 'Sim 360+Rain',
      safestLabel: 'Safest',
    },
    forecast: {
      safestWindowToday: 'Safest Window Today',
      safestWindowDesc: 'Best hour for outdoor errands & 15-min cross-ventilation',
      lowestAqi: 'Lowest AQI',
      chartTitle: '24-Hour AQI & Weather',
      chartSubtitle: 'Tap any hour bar to inspect air & rain forecast',
      whatIfTitle: 'What-If Exposure Simulator',
      whatIfSubtitle: 'Toggle smarter choices to see your effective exposure drop',
      outdoorBaseline: 'Outdoor Baseline',
      effectiveAqi: 'Effective AQI',
      switches: {
        switchBikeToMetro: { label: 'Switch Bike to Metro', sub: 'Avoid direct road tailpipe plumes & dust' },
        usePlanBIndoors: { label: 'Use Plan B Indoors', sub: 'Swap outdoor stop for cleaner indoor space' },
        acRecirculateMode: { label: 'AC Recirculate Mode', sub: 'Block outside exhaust intake in car cabin' },
        wearN95Mask: { label: 'Wear Fitted N95 Mask', sub: 'Filter fine PM2.5 particulate during transit' },
        shiftToSafestWindow: { label: 'Shift to Safest Window', sub: 'Time errands around lowest-AQI dip' },
      },
    },
    recap: {
      receiptTitle: 'USIRU AI · CLEAN-AIR RECEIPT',
      howChoicesHelped: "How Today's Choices Helped",
      shareRecap: 'Share Daily Exposure Recap',
      copiedRecap: 'Exposure Recap Shared / Copied',
    },
    voice: {
      title: 'Hands-Free Voice Companion',
      listening: 'Listening — Speak hands-free',
      speaking: 'Usiru AI is speaking your briefing...',
      muted: 'Microphone Muted',
      connecting: 'Connecting Hands-Free Voice...',
      quickPrompt: 'Should I wear a mask and carry an umbrella right now?',
      mute: 'Mute Mic',
      unmute: 'Unmute Mic',
      endVoice: 'End Voice',
    },
  },

  'kn-IN': {
    tabs: {
      planner: 'ಯೋಜನೆ',
      forecast: 'ಮುನ್ಸೂಚನೆ',
      recap: 'ದಿನದ ವರದಿ',
    },
    traffic: {
      SAFE: {
        label: 'ಸುರಕ್ಷಿತ',
        description: 'ಶುದ್ಧ ಗಾಳಿ ಇದೆ — ಸಾಮಾನ್ಯ ಹೊರಗಿನ ಪ್ರಯಾಣ ಮತ್ತು ಕಿಟಕಿ ತೆರೆಯಲು ಉತ್ತಮ.',
      },
      CAUTION: {
        label: 'ಎಚ್ಚರಿಕೆ',
        description: 'ಮಧ್ಯಮ ಧೂಳು ಮತ್ತು ಹೊಗೆ — ಮುಖ್ಯ ರಸ್ತೆಗಳಲ್ಲಿ ಮುಖ ಮುಚ್ಚಿಕೊಳ್ಳಿ.',
      },
      SEVERE: {
        label: 'ತೀವ್ರ ಹೊಗೆ',
        description: 'ಅಪಾಯಕಾರಿ ವಾಯು ಮಾಲಿನ್ಯ — N95 ಮಾಸ್ಕ್ ಧರಿಸಿ, ಕಾರ್ AC ರಿಸರ್ಕ್ಯುಲೇಟ್ ಹಾಕಿ.',
      },
    },
    roles: {
      bike: 'ಬೈಕ್ ಸವಾರ',
      car: 'ಕಾರ್ ಚಾಲಕ',
      auto: 'ಆಟೋ / ಕ್ಯಾಬ್',
      walker: 'ನಡಿಗೆ / ಮೆಟ್ರೋ',
      toddler: 'ಪುಟ್ಟ ಮಗು',
      asthma: 'ಅಸ್ತಮಾ ಆರೈಕೆ',
      school: 'ಶಿಕ್ಷಕರು / ಶಾಲೆ',
      noPurifier: 'ಪ್ಯೂರಿಫೈಯರ್ ಇಲ್ಲ',
    },
    gear: {
      mask: 'N95 ಮಾಸ್ಕ್',
      umbrella: 'ಕೊಡೆ',
      veil: 'ವೇಲ್ / ಸ್ಕಾರ್ಫ್',
      cap: 'ಟೋಪಿ & ಕನ್ನಡಕ',
      essentialTap: 'ಅಗತ್ಯ · ಪ್ಯಾಕ್ ಮಾಡಿ',
    },
    sections: {
      whoTravelling: 'ಇಂದು ಯಾರು ಪ್ರಯಾಣಿಸುತ್ತಿದ್ದಾರೆ?',
      selectedCount: 'ಆಯ್ಕೆ',
      gearAdvisor: 'ಹವಾಮಾನ ಮತ್ತು ಹೊಗೆ ಗೇರ್ ಸಲಹೆ',
      driverAdvisories: 'ಚಾಲಕ ಮತ್ತು ಪ್ರಯಾಣ ಸಲಹೆಗಳು',
      liveTailoredAlerts: 'ನೇರ ಎಚ್ಚರಿಕೆಗಳು',
      askPlannerTitle: 'ಉಸಿರು AI ದಿನದ ಯೋಜಕನನ್ನು ಕೇಳಿ',
      askPlannerSubtitle: 'ಕನ್ನಡ ಅಥವಾ ಕಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಟೈಪ್ ಮಾಡಿ ಅಥವಾ ಮಾತನಾಡಿ',
      promptPlaceholder: 'ಕನ್ನಡ ಅಥವಾ Kanglish ನಲ್ಲಿ ಕೇಳಿ ಉದಾ: "Outer Ring Road ನಲ್ಲಿ ಗಾಳಿ ಮತ್ತು ಮಳೆ ಹೇಗಿದೆ?"',
      liveVoice: 'ಲೈವ್ ಧ್ವನಿ',
      listen: 'ಆಲಿಸಿ',
      stop: 'ನಿಲ್ಲಿಸಿ',
      askAi: 'AI ಕೇಳಿ',
      planning: 'ಯೋಜಿಸುತ್ತಿದೆ...',
      groundedAnswer: 'ನೇರ ಗೂಗಲ್ ಸರ್ಚ್ ಉತ್ತರ',
      fourPillarTitle: '4-ಹಂತದ ಸ್ಮಾಗ್-ಸ್ಮಾರ್ಟ್ ಯೋಜನೆ',
      pillar1: '01. ಹೊಗೆ & ಹವಾಮಾನ ವಿವರಣೆ',
      pillar2: '02. ಪ್ಲಾನ್ B & ಸುರಕ್ಷಿತ ಮಾರ್ಗ',
      pillar3: '03. ಕಡಿಮೆ ವೆಚ್ಚದ ಮನೆ ಗಾಳಿ ಶುದ್ಧತೆ',
      pillar4: '04. ಸಮುದಾಯ ಶುದ್ಧ-ಗಾಳಿ ನಕ್ಷೆ',
      bestVentilationHour: 'ಕಿಟಕಿ ತೆರೆಯಲು ಉತ್ತಮ ಸಮಯ',
      shareGroupAlert: 'ನೆರೆಹೊರೆಯ ಗುಂಪಿಗೆ ಎಚ್ಚರಿಕೆ ಹಂಚಿ',
      schoolRunMapTitle: 'ಶಾಲಾ ಮಾರ್ಗ & ಶುದ್ಧ-ಗಾಳಿ ಸ್ಥಳಗಳು',
      cleanAirSpacesTab: 'ಶುದ್ಧ-ಗಾಳಿ ಸ್ಥಳಗಳು',
      quieterSideRouteTab: 'ಶಾಂತ ಪಕ್ಕದ ರಸ್ತೆ',
      asthmaNoteTitle: 'ನಿಮ್ಮ ವೈದ್ಯರ ಅಸ್ತಮಾ ಸೂಚನೆ',
      asthmaNoteHint: 'ಉಸಿರು AI ನಿಮ್ಮ ವೈದ್ಯರ ಸೂಚನೆಯಂತೆ ಮಾತ್ರ ಯೋಜಿಸುತ್ತದೆ.',
      simToggleLive: 'ಲೈವ್ · ಡೆಮೊ',
      simToggleActive: 'ಡೆಮೊ 360+ಮಳೆ',
      safestLabel: 'ಅತ್ಯುತ್ತಮ',
    },
    forecast: {
      safestWindowToday: 'ಇಂದಿನ ಅತ್ಯಂತ ಸುರಕ್ಷಿತ ಸಮಯ',
      safestWindowDesc: 'ಹೊರಗಿನ ಕೆಲಸ ಮತ್ತು 15 ನಿಮಿಷ ಕಿಟಕಿ ತೆರೆಯಲು ಉತ್ತಮ ಸಮಯ',
      lowestAqi: 'ಕನಿಷ್ಠ AQI',
      chartTitle: '24-ಗಂಟೆಗಳ AQI & ಹವಾಮಾನ',
      chartSubtitle: 'ಪ್ರತಿ ಗಂಟೆಯ ವಿವರ ನೋಡಲು ಬಾರ್ ಒತ್ತಿರಿ',
      whatIfTitle: 'ವಾಟ್-ಇಫ್ ಮಾಲಿನ್ಯ ಕಡಿತ ಪರೀಕ್ಷಕ',
      whatIfSubtitle: 'ಸ್ಮಾರ್ಟ್ ಬದಲಾವಣೆಗಳನ್ನು ಆನ್ ಮಾಡಿ ವ್ಯತ್ಯಾಸ ನೋಡಿ',
      outdoorBaseline: 'ಹೊರಗಿನ AQI',
      effectiveAqi: 'ನಿಮ್ಮ ಸುರಕ್ಷಿತ AQI',
      switches: {
        switchBikeToMetro: { label: 'ಬೈಕ್ ಬದಲು ಮೆಟ್ರೋ ಬಳಸಿ', sub: 'ರಸ್ತೆ ಹೊಗೆ ಮತ್ತು ಧೂಳನ್ನು ತಪ್ಪಿಸಿ' },
        usePlanBIndoors: { label: 'ಒಳಾಂಗಣ ಪ್ಲಾನ್ B ಬಳಸಿ', sub: 'ಶುದ್ಧ ಒಳಾಂಗಣ ಸ್ಥಳಕ್ಕೆ ಬದಲಾಯಿಸಿ' },
        acRecirculateMode: { label: 'ಕಾರ್ AC ರಿಸರ್ಕ್ಯುಲೇಟ್ ಮೋಡ್', sub: 'ಹೊರಗಿನ ಹೊಗೆ ಒಳಗೆ ಬರದಂತೆ ತಡೆಯಿರಿ' },
        wearN95Mask: { label: 'N95 ಮಾಸ್ಕ್ ಧರಿಸಿ', sub: 'ಸೂಕ್ಷ್ಮ PM2.5 ಧೂಳನ್ನು ಶೋಧಿಸಿ' },
        shiftToSafestWindow: { label: 'ಸುರಕ್ಷಿತ ಸಮಯಕ್ಕೆ ಬದಲಾಯಿಸಿ', sub: 'ಕಡಿಮೆ AQI ಇರುವ ಸಮಯದಲ್ಲಿ ಹೊರಡಿ' },
      },
    },
    recap: {
      receiptTitle: 'ಉಸಿರು AI · ಶುದ್ಧ-ಗಾಳಿ ರಸೀದಿ',
      howChoicesHelped: 'ಇಂದಿನ ನಿಮ್ಮ ಆಯ್ಕೆಗಳು ಹೇಗೆ ರಕ್ಷಿಸಿದವು',
      shareRecap: 'ದಿನದ ವರದಿ ಹಂಚಿಕೊಳ್ಳಿ',
      copiedRecap: 'ವರದಿ ಕಾಪಿ / ಹಂಚಲಾಗಿದೆ',
    },
    voice: {
      title: 'ಕನ್ನಡ ಹ್ಯಾಂಡ್ಸ್-ಫ್ರೀ ಧ್ವನಿ ಸಹಾಯಕ',
      listening: 'ಆಲಿಸುತ್ತಿದೆ — ಕನ್ನಡದಲ್ಲಿ ಮಾತನಾಡಿ',
      speaking: 'ಉಸಿರು AI ಮಾತನಾಡುತ್ತಿದೆ...',
      muted: 'ಮೈಕ್ ಮ್ಯೂಟ್ ಆಗಿದೆ',
      connecting: 'ಧ್ವನಿ ಸಹಾಯಕ ಸಂಪರ್ಕಿಸುತ್ತಿದೆ...',
      quickPrompt: 'ಈಗ ನಾನು ಮಾಸ್ಕ್ ಹಾಕಿಕೊಂಡು ಕೊಡೆ ತೆಗೆದುಕೊಂಡು ಹೋಗಬೇಕಾ?',
      mute: 'ಮ್ಯೂಟ್',
      unmute: 'ಅನ್‌ಮ್ಯೂಟ್',
      endVoice: 'ಕರೆ ನಿಲ್ಲಿಸಿ',
    },
  },

  'hi-IN': {
    tabs: {
      planner: 'प्लानर',
      forecast: 'पूर्वानुमान',
      recap: 'दैनिक रिपोर्ट',
    },
    traffic: {
      SAFE: {
        label: 'सुरक्षित',
        description: 'साफ़ हवा — सामान्य बाहर आना-जाना और घर में क्रॉस-वेंटिलेशन सुरक्षित है।',
      },
      CAUTION: {
        label: 'सावधानी',
        description: 'हल्का स्मॉग और ट्रैफिक धूल — मुख्य सड़कों पर चेहरा ढँक कर चलें।',
      },
      SEVERE: {
        label: 'गंभीर स्मॉग',
        description: 'अधिक प्रदूषण खतरा — बाहर N95 मास्क पहनें, कार AC रीसर्कुलेट पर रखें।',
      },
    },
    roles: {
      bike: 'बाइक सवार',
      car: 'कार चालक',
      auto: 'ऑटो / कैब',
      walker: 'पैदल / मेट्रो',
      toddler: 'छोटा बच्चा',
      asthma: 'अस्थमा केयर',
      school: 'शिक्षक / स्कूल',
      noPurifier: 'बिना प्यूरीफायर',
    },
    gear: {
      mask: 'N95 मास्क',
      umbrella: 'छाता',
      veil: 'दुपट्टा / स्कार्फ',
      cap: 'धूप कैप & चश्मा',
      essentialTap: 'जरूरी · पैक करें',
    },
    sections: {
      whoTravelling: 'आज कौन सफ़र कर रहा है?',
      selectedCount: 'चुने गए',
      gearAdvisor: 'मौसम और स्मॉग गियर सलाहकार',
      driverAdvisories: 'ड्राइवर और यात्रा सलाह',
      liveTailoredAlerts: 'लाइव अलर्ट',
      askPlannerTitle: 'उसिरु AI डे प्लानर से पूछें',
      askPlannerSubtitle: 'हिंदी या हिंग्लिश में लिखें, बोलें या लाइव वॉयस चलाएं',
      promptPlaceholder: 'हिंदी या Hinglish में पूछें जैसे: "Outer Ring Road पर हवा और बारिश कैसी है?"',
      liveVoice: 'लाइव वॉयस',
      listen: 'सुनें',
      stop: 'रोकें',
      askAi: 'AI से पूछें',
      planning: 'योजना बन रही है...',
      groundedAnswer: 'लाइव गूगल सर्च उत्तर',
      fourPillarTitle: '4-स्तंभ स्मॉग-स्मार्ट योजना',
      pillar1: '01. स्मॉग और मौसम सलाह',
      pillar2: '02. प्लान B और शांत रास्ता',
      pillar3: '03. बिना प्यूरीफायर साफ़ घर',
      pillar4: '04. सामुदायिक साफ़-हवा मैप',
      bestVentilationHour: 'खिड़की खोलने का सबसे सही समय',
      shareGroupAlert: 'पड़ोसी ग्रुप अलर्ट कॉपी / शेयर करें',
      schoolRunMapTitle: 'स्कूल रूट और साफ़-हवा स्थान',
      cleanAirSpacesTab: 'साफ़-हवा स्थान',
      quieterSideRouteTab: 'शांत साइड रूट',
      asthmaNoteTitle: 'डॉक्टर का अस्थमा केयर नोट',
      asthmaNoteHint: 'उसिरु AI केवल आपके डॉक्टर के निर्देशों के अनुसार योजना बनाता है।',
      simToggleLive: 'लाइव · डेमो',
      simToggleActive: 'डेमो 360+बारिश',
      safestLabel: 'सबसे साफ़',
    },
    forecast: {
      safestWindowToday: 'आज का सबसे सुरक्षित समय',
      safestWindowDesc: 'बाहरी काम और 15 मिनट क्रॉस-वेंटिलेशन का श्रेष्ठ समय',
      lowestAqi: 'सबसे कम AQI',
      chartTitle: '24-घंटे AQI और मौसम',
      chartSubtitle: 'किसी भी घंटे का विवरण देखने के लिए टैप करें',
      whatIfTitle: 'व्हाट-इफ प्रदूषण सिम्युलेटर',
      whatIfSubtitle: 'बेहतर विकल्प चुनें और कम होता प्रदूषण देखें',
      outdoorBaseline: 'बाहरी AQI',
      effectiveAqi: 'प्रभावी AQI',
      switches: {
        switchBikeToMetro: { label: 'बाइक की जगह मेट्रो चुनें', sub: 'सड़क के धुएं और धूल से बचें' },
        usePlanBIndoors: { label: 'इनडोर प्लान B अपनाएं', sub: 'पार्क के बजाय साफ़ इनडोर स्थान चुनें' },
        acRecirculateMode: { label: 'कार AC रीसर्कुलेट मोड', sub: 'बाहरी धुएं को केबिन में आने से रोकें' },
        wearN95Mask: { label: 'फिटेड N95 मास्क पहनें', sub: 'महीन PM2.5 कणों से बचाव करें' },
        shiftToSafestWindow: { label: 'सबसे सुरक्षित समय चुनें', sub: 'सबसे कम AQI के समय बाहर निकलें' },
      },
    },
    recap: {
      receiptTitle: 'उसिरु AI · साफ़-हवा रसीद',
      howChoicesHelped: 'आज के आपके फ़ैसलों ने कैसे बचाया',
      shareRecap: 'दैनिक रिपोर्ट शेयर करें',
      copiedRecap: 'रिपोर्ट कॉपी / शेयर हो गई',
    },
    voice: {
      title: 'हैंड्स-फ़्री हिंदी वॉयस साथी',
      listening: 'सुन रहा है — हिंदी में बोलें',
      speaking: 'उसिरु AI ब्रीफिंग सुना रहा है...',
      muted: 'माइक म्यूट है',
      connecting: 'लाइव वॉयस जुड़ रहा है...',
      quickPrompt: 'क्या मुझे अभी मास्क पहनना चाहिए और छाता साथ रखना चाहिए?',
      mute: 'म्यूट करें',
      unmute: 'अनम्यूट करें',
      endVoice: 'वॉयस बंद करें',
    },
  },

  'ta-IN': {
    tabs: {
      planner: 'திட்டம்',
      forecast: 'முன்னறிவிப்பு',
      recap: 'தின அறிக்கை',
    },
    traffic: {
      SAFE: {
        label: 'பாதுகாப்பு',
        description: 'சுத்தமான காற்று — வழக்கமான பயணமும் ஜன்னல் காற்றோட்டமும் பாதுகாப்பானது.',
      },
      CAUTION: {
        label: 'எச்சரிக்கை',
        description: 'மிதமான தூசி & புகை — முக்கிய சாலைகளில் முகத்தை மூடிச் செல்லவும்.',
      },
      SEVERE: {
        label: 'கடும் புகை',
        description: 'அதிக மாசு அபாயம் — N95 முகக்கவசம் அணியவும், கார் AC ரீசர்குலேட் ஆன் செய்க.',
      },
    },
    roles: {
      bike: 'பைக் ஓட்டுநர்',
      car: 'கார் ஓட்டுநர்',
      auto: 'ஆட்டோ / கேப்',
      walker: 'நடை / மெட்ரோ',
      toddler: 'சிறு குழந்தை',
      asthma: 'ஆஸ்துமா பராமரிப்பு',
      school: 'ஆசிரியர் / பள்ளி',
      noPurifier: 'பியூரிஃபையர் இல்லை',
    },
    gear: {
      mask: 'N95 முகக்கவசம்',
      umbrella: 'குடை',
      veil: 'துப்பட்டா / ஸ்கார்ஃப்',
      cap: 'தொப்பி & கண்ணாடி',
      essentialTap: 'அவசியம் · எடுத்துக்கொள்ளவும்',
    },
    sections: {
      whoTravelling: 'இன்று யார் பயணம் செய்கிறார்கள்?',
      selectedCount: 'தேர்வு',
      gearAdvisor: 'வானிலை & புகை பாதுகாப்பு கியர்',
      driverAdvisories: 'ஓட்டுநர் & பயண அறிவுரைகள்',
      liveTailoredAlerts: 'நேரடி எச்சரிக்கைகள்',
      askPlannerTitle: 'உசிரு AI திட்ட உதவியாளரிடம் கேளுங்கள்',
      askPlannerSubtitle: 'தமிழ் அல்லது தங்லிஷில் தட்டச்சு செய்யவும் அல்லது பேசவும்',
      promptPlaceholder: 'தமிழ் அல்லது Tanglish-இல் கேளுங்கள்: "இப்போது மழையும் காற்றும் எப்படி?"',
      liveVoice: 'லைவ் குரல்',
      listen: 'கேள்',
      stop: 'நிறுத்து',
      askAi: 'AI கேள்',
      planning: 'திட்டமிடுகிறது...',
      groundedAnswer: 'நேரடி கூகுள் தேடல் பதில்',
      fourPillarTitle: '4-பிரிவு மாசு-தடுப்பு திட்டம்',
      pillar1: '01. காற்று & வானிலை விளக்கம்',
      pillar2: '02. பிளான் B & அமைதியான வழி',
      pillar3: '03. குறைந்த செலவு வீட்டு சுத்தக் காற்று',
      pillar4: '04. சமூக சுத்த-காற்று வரைபடம்',
      bestVentilationHour: 'ஜன்னல் திறக்க சிறந்த நேரம்',
      shareGroupAlert: 'அண்டை குழு எச்சரிக்கை பகிர்',
      schoolRunMapTitle: 'பள்ளி வழி & சுத்த-காற்று இடங்கள்',
      cleanAirSpacesTab: 'சுத்த-காற்று இடங்கள்',
      quieterSideRouteTab: 'அமைதியான பக்க வழி',
      asthmaNoteTitle: 'மருத்துவர் ஆஸ்துமா குறிப்பு',
      asthmaNoteHint: 'உங்கள் மருத்துவரின் அறிவுரையை மட்டுமே பின்பற்றி திட்டமிடும்.',
      simToggleLive: 'லைவ் · டெமோ',
      simToggleActive: 'டெமோ 360+மழை',
      safestLabel: 'சிறந்த நேரம்',
    },
    forecast: {
      safestWindowToday: 'இன்றைய பாதுகாப்பான நேரம்',
      safestWindowDesc: 'வெளி வேலை மற்றும் 15 நிமிட காற்றோட்டத்திற்கு சிறந்த நேரம்',
      lowestAqi: 'குறைந்த AQI',
      chartTitle: '24-மணி நேர AQI & வானிலை',
      chartSubtitle: 'விவரம் காண எந்த மணிநேரத்தையும் தட்டவும்',
      whatIfTitle: 'மாற்றுத் தேர்வு மாசு குறைப்பு',
      whatIfSubtitle: 'பாதுகாப்பு மாற்றங்களை இயக்கவும்',
      outdoorBaseline: 'வெளிப்புற AQI',
      effectiveAqi: 'பாதுகாக்கப்பட்ட AQI',
      switches: {
        switchBikeToMetro: { label: 'பைக் பதிலாக மெட்ரோ', sub: 'சாலை புகையைத் தவிர்க்கவும்' },
        usePlanBIndoors: { label: 'உள்ளரங்க பிளான் B', sub: 'சுத்தமான உள்ளரங்க இடத்திற்கு மாறவும்' },
        acRecirculateMode: { label: 'கார் AC ரீசர்குலேட்', sub: 'வெளிப்புற புகையைத் தடுக்கவும்' },
        wearN95Mask: { label: 'N95 முகக்கவசம்', sub: 'நுண்ணிய PM2.5 தூசியை வடிகட்டவும்' },
        shiftToSafestWindow: { label: 'பாதுகாப்பான நேரத்திற்கு மாற்று', sub: 'குறைந்த AQI நேரத்தில் வெளியே செல்லவும்' },
      },
    },
    recap: {
      receiptTitle: 'உசிரு AI · சுத்த-காற்று ரசீது',
      howChoicesHelped: 'இன்றைய தேர்வுகள் எவ்வாறு காத்தன',
      shareRecap: 'தின அறிக்கையைப் பகிர்',
      copiedRecap: 'அறிக்கை பகிரப்பட்டது',
    },
    voice: {
      title: 'தமிழ் ஹேண்ட்ஸ்-ஃப்ரீ குரல் துணை',
      listening: 'கேட்கிறது — தமிழில் பேசுங்கள்',
      speaking: 'உசிரு AI பேசுகிறது...',
      muted: 'மைக் மியூட்',
      connecting: 'குரல் இணைக்கிறது...',
      quickPrompt: 'இப்போது நான் மாஸ்க் போட்டு குடை எடுத்துச் செல்ல வேண்டுமா?',
      mute: 'மியூட்',
      unmute: 'அன்மியூட்',
      endVoice: 'முடி',
    },
  },

  'te-IN': {
    tabs: {
      planner: 'ప్లానర్',
      forecast: 'అంచనా',
      recap: 'రోజు నివేదిక',
    },
    traffic: {
      SAFE: {
        label: 'సురక్షితం',
        description: 'స్వచ్ఛమైన గాలి — సాధారణ ప్రయాణం మరియు కిటికీలు తెరవడం సురక్షితం.',
      },
      CAUTION: {
        label: 'జాగ్రత్త',
        description: 'మధ్యస్థ పొగ & దుమ్ము — ప్రధాన రహదారులపై ముఖం కప్పుకోండి.',
      },
      SEVERE: {
        label: 'తీవ్ర పొగమంచు',
        description: 'అధిక కాలుష్య ప్రమాదం — N95 మాస్క్ ధరించండి, కారు AC రీసర్క్యులేట్ ఆన్ చేయండి.',
      },
    },
    roles: {
      bike: 'బైక్ రైడర్',
      car: 'కారు డ్రైవర్',
      auto: 'ఆటో / క్యాబ్',
      walker: 'నడక / మెట్రో',
      toddler: 'చిన్నారి',
      asthma: 'ఆస్తమా కేర్',
      school: 'టీచర్ / స్కూల్',
      noPurifier: 'ప్యూరిఫైయర్ లేదు',
    },
    gear: {
      mask: 'N95 మాస్క్',
      umbrella: 'గొడుగు',
      veil: 'చున్నీ / స్కార్ఫ్',
      cap: 'క్యాప్ & కళ్ళద్దాలు',
      essentialTap: 'అవసరం · ప్యాక్ చేయండి',
    },
    sections: {
      whoTravelling: 'ఈరోజు ఎవరు ప్రయాణిస్తున్నారు?',
      selectedCount: 'ఎంపిక',
      gearAdvisor: 'వాతావరణ & స్మాగ్ గేర్ సలహా',
      driverAdvisories: 'డ్రైవర్ & ప్రయాణ సూచనలు',
      liveTailoredAlerts: 'లైవ్ అలర్ట్స్',
      askPlannerTitle: 'ఉసిరు AI డే ప్లానర్‌ను అడగండి',
      askPlannerSubtitle: 'తెలుగు లేదా తెంగ్లిష్‌లో టైప్ చేయండి లేదా మాట్లాడండి',
      promptPlaceholder: 'తెలుగు లేదా Tenglish లో అడగండి: "ఇప్పుడు గాలి మరియు వర్షం ఎలా ఉంది?"',
      liveVoice: 'లైవ్ వాయిస్',
      listen: 'వినండి',
      stop: 'ఆపండి',
      askAi: 'AI అడగండి',
      planning: 'ప్లాన్ చేస్తోంది...',
      groundedAnswer: 'లైవ్ గూగుల్ సెర్చ్ సమాధానం',
      fourPillarTitle: '4-దశల స్మాగ్-స్మార్ట్ ప్రణాళిక',
      pillar1: '01. స్మాగ్ & వాతావరణ వివరణ',
      pillar2: '02. ప్లాన్ B & ప్రశాంత మార్గం',
      pillar3: '03. తక్కువ ఖర్చుతో స్వచ్ఛమైన ఇల్లు',
      pillar4: '04. కమ్యూనిటీ క్లీన్-ఎయిర్ మ్యాప్',
      bestVentilationHour: 'కిటికీలు తెరవడానికి ఉత్తమ సమయం',
      shareGroupAlert: 'పొరుగు గ్రూప్ అలర్ట్ షేర్ చేయండి',
      schoolRunMapTitle: 'స్కూల్ రూట్ & స్వచ్ఛమైన ప్రదేశాలు',
      cleanAirSpacesTab: 'స్వచ్ఛమైన ప్రదేశాలు',
      quieterSideRouteTab: 'ప్రశాంత సైడ్ రూట్',
      asthmaNoteTitle: 'డాక్టర్ ఆస్తమా కేర్ నోట్',
      asthmaNoteHint: 'మీ డాక్టర్ సూచనల ప్రకారం మాత్రమే ప్లాన్ రూపొందిస్తుంది.',
      simToggleLive: 'లైవ్ · డెమో',
      simToggleActive: 'డెమో 360+వర్షం',
      safestLabel: 'ఉత్తమ సమయం',
    },
    forecast: {
      safestWindowToday: 'ఈరోజు అత్యంత సురక్షిత సమయం',
      safestWindowDesc: 'బయటి పనులు & 15 నిమిషాల వెంటిలేషన్‌కు ఉత్తమ సమయం',
      lowestAqi: 'తక్కువ AQI',
      chartTitle: '24-గంటల AQI & వాతావరణం',
      chartSubtitle: 'వివరాలు చూడటానికి ఏదైనా గంటను తాకండి',
      whatIfTitle: 'వాట్-ఇఫ్ కాలుష్య తగ్గింపు',
      whatIfSubtitle: 'స్మార్ట్ మార్పులను ఆన్ చేసి తేడా చూడండి',
      outdoorBaseline: 'బయటి AQI',
      effectiveAqi: 'తగ్గిన AQI',
      switches: {
        switchBikeToMetro: { label: 'బైక్ బదులు మెట్రో', sub: 'రోడ్డు పొగ & దుమ్మును తప్పించుకోండి' },
        usePlanBIndoors: { label: 'ఇండోర్ ప్లాన్ B', sub: 'స్వచ్ఛమైన ఇండోర్ ప్రదేశాన్ని ఎంచుకోండి' },
        acRecirculateMode: { label: 'కారు AC రీసర్క్యులేట్', sub: 'బయటి పొగ లోపలికి రాకుండా ఆపండి' },
        wearN95Mask: { label: 'N95 మాస్క్ ధరించండి', sub: 'సూక్ష్మ PM2.5 ధూళిని ఫిల్టర్ చేయండి' },
        shiftToSafestWindow: { label: 'సురక్షిత సమయానికి మార్చండి', sub: 'తక్కువ AQI ఉన్నప్పుడు బయటకు వెళ్ళండి' },
      },
    },
    recap: {
      receiptTitle: 'ఉసిరు AI · స్వచ్ఛ-గాలి రసీదు',
      howChoicesHelped: 'ఈరోజు మీ నిర్ణయాలు ఎలా కాపాడాయి',
      shareRecap: 'రోజు నివేదిక షేర్ చేయండి',
      copiedRecap: 'నివేదిక షేర్ / కాపీ అయింది',
    },
    voice: {
      title: 'తెలుగు హ్యాండ్స్-ఫ్రీ వాయిస్ సహాయకుడు',
      listening: 'వింటోంది — తెలుగులో మాట్లాడండి',
      speaking: 'ఉసిరు AI మాట్లాడుతోంది...',
      muted: 'మైక్ మ్యూట్',
      connecting: 'వాయిస్ కనెక్ట్ అవుతోంది...',
      quickPrompt: 'ఇప్పుడు నేను మాస్క్ వేసుకుని గొడుగు తీసుకెళ్లాలా?',
      mute: 'మ్యూట్',
      unmute: 'అన్‌మ్యూట్',
      endVoice: 'ముగించు',
    },
  },

  'mr-IN': {
    tabs: {
      planner: 'नियोजक',
      forecast: 'अंदाज',
      recap: 'दैनिक अहवाल',
    },
    traffic: {
      SAFE: {
        label: 'सुरक्षित',
        description: 'स्वच्छ हवा — नेहमीचा प्रवास आणि खिडक्या उघडणे सुरक्षित आहे.',
      },
      CAUTION: {
        label: 'सावधगिरी',
        description: 'मध्यम धुके व धूळ — मुख्य रस्त्यांवर चेहरा झाकून प्रवास करा.',
      },
      SEVERE: {
        label: 'तीव्र धुके',
        description: 'अधिक प्रदूषण धोका — N95 मास्क घाला, कार AC रीसर्क्युलेटवर ठेवा.',
      },
    },
    roles: {
      bike: 'बाईक स्वार',
      car: 'कार चालक',
      auto: 'रिक्षा / कॅब',
      walker: 'पायी / मेट्रो',
      toddler: 'लहान मूल',
      asthma: 'अस्थमा काळजी',
      school: 'शिक्षक / शाळा',
      noPurifier: 'प्युरीफायर नाही',
    },
    gear: {
      mask: 'N95 मास्क',
      umbrella: 'छत्री',
      veil: 'दुपट्टा / स्कार्फ',
      cap: 'टोपी & गॉगल',
      essentialTap: 'आवश्यक · पॅक करा',
    },
    sections: {
      whoTravelling: 'आज कोण प्रवास करत आहे?',
      selectedCount: 'निवडले',
      gearAdvisor: 'हवामान व धूर गियर सल्लागार',
      driverAdvisories: 'चालक व प्रवास सूचना',
      liveTailoredAlerts: 'थेट सूचना',
      askPlannerTitle: 'उसिरू AI डे प्लॅनरला विचारा',
      askPlannerSubtitle: 'मराठी किंवा मिंग्लिशमध्ये टाइप करा किंवा बोला',
      promptPlaceholder: 'मराठीत विचारा उदा: "आता हवामान आणि पावसाची स्थिती कशी आहे?"',
      liveVoice: 'लाइव्ह व्हॉइस',
      listen: 'ऐका',
      stop: 'थांबा',
      askAi: 'AI ला विचारा',
      planning: 'नियोजन सुरू...',
      groundedAnswer: 'थेट गुगल सर्च उत्तर',
      fourPillarTitle: '4-स्तरीय स्मॉग-स्मार्ट योजना',
      pillar1: '01. हवा व हवामान माहिती',
      pillar2: '02. प्लॅन B व शांत मार्ग',
      pillar3: '03. कमी खर्चात स्वच्छ घर',
      pillar4: '04. स्वच्छ-हवा समुदाय नकाशा',
      bestVentilationHour: 'खिडक्या उघडण्याची सर्वोत्तम वेळ',
      shareGroupAlert: 'शेजारी ग्रुप अलर्ट शेअर करा',
      schoolRunMapTitle: 'शाळा मार्ग व स्वच्छ-हवा ठिकाणे',
      cleanAirSpacesTab: 'स्वच्छ-हवा ठिकाणे',
      quieterSideRouteTab: 'शांत आडमार्ग',
      asthmaNoteTitle: 'डॉक्टरांची अस्थमा सूचना',
      asthmaNoteHint: 'उसिरू AI केवळ तुमच्या डॉक्टरांच्या सूचनेनुसार योजना बनवते.',
      simToggleLive: 'लाइव्ह · डेमो',
      simToggleActive: 'डेमो 360+पाऊस',
      safestLabel: 'सुरक्षित वेळ',
    },
    forecast: {
      safestWindowToday: 'आजची सर्वात सुरक्षित वेळ',
      safestWindowDesc: 'बाहेरील कामे व 15 मिनिटे हवा खेळती ठेवण्यासाठी उत्तम वेळ',
      lowestAqi: 'किमान AQI',
      chartTitle: '24-तास AQI व हवामान',
      chartSubtitle: 'तपशील पाहण्यासाठी कोणत्याही तासावर टॅप करा',
      whatIfTitle: 'व्हॉट-इफ प्रदूषण घट सिम्युलेटर',
      whatIfSubtitle: 'स्मार्ट पर्याय निवडा आणि प्रदूषण घट पहा',
      outdoorBaseline: 'बाहेरील AQI',
      effectiveAqi: 'प्रभावी AQI',
      switches: {
        switchBikeToMetro: { label: 'बाईकऐवजी मेट्रो', sub: 'रस्त्यावरील धूर व धूळ टाळा' },
        usePlanBIndoors: { label: 'इनडोअर प्लॅन B', sub: 'स्वच्छ बंदिस्त जागा निवडा' },
        acRecirculateMode: { label: 'कार AC रीसर्क्युलेट', sub: 'बाहेरील धूर आत येण्यापासून रोखा' },
        wearN95Mask: { label: 'N95 मास्क घाला', sub: 'सूक्ष्म PM2.5 कणांपासून संरक्षण' },
        shiftToSafestWindow: { label: 'सुरक्षित वेळ निवडा', sub: 'कमी AQI असताना बाहेर पडा' },
      },
    },
    recap: {
      receiptTitle: 'उसिरू AI · स्वच्छ-हवा पावती',
      howChoicesHelped: 'आजच्या तुमच्या निवडींनी कशी मदत केली',
      shareRecap: 'दैनिक अहवाल शेअर करा',
      copiedRecap: 'अहवाल शेअर / कॉपी झाला',
    },
    voice: {
      title: 'मराठी हँड्स-फ्री व्हॉइस साथीदार',
      listening: 'ऐकत आहे — मराठीत बोला',
      speaking: 'उसिरू AI माहिती सांगत आहे...',
      muted: 'माईक म्यूट',
      connecting: 'लाइव्ह व्हॉइस जोडत आहे...',
      quickPrompt: 'मी आता मास्क घालून छत्री सोबत घ्यावी का?',
      mute: 'म्यूट',
      unmute: 'अनम्यूट',
      endVoice: 'बंद करा',
    },
  },

  'bn-IN': {
    tabs: {
      planner: 'প্ল্যানার',
      forecast: 'পূর্বাভাস',
      recap: 'দৈনিক রিপোর্ট',
    },
    traffic: {
      SAFE: {
        label: 'নিরাপদ',
        description: 'পরিষ্কার বাতাস — স্বাভাবিক যাতায়াত ও জানালা খোলা নিরাপদ।',
      },
      CAUTION: {
        label: 'সতর্কতা',
        description: 'মাঝারি ধোঁয়া ও ধুলো — বড় রাস্তায় মুখ ঢেকে চলুন।',
      },
      SEVERE: {
        label: 'তীব্র ধোঁয়াশা',
        description: 'অত্যধিক দূষণ ঝুঁকি — বাইরে N95 মাস্ক পরুন, গাড়ির AC রিসার্কুলেট চালু করুন।',
      },
    },
    roles: {
      bike: 'বাইক চালক',
      car: 'গাড়ি চালক',
      auto: 'অটো / ক্যাব',
      walker: 'হাঁটা / মেট্রো',
      toddler: 'ছোট শিশু',
      asthma: 'অ্যাজমা কেয়ার',
      school: 'শিক্ষক / স্কুল',
      noPurifier: 'পিউরিফায়ার নেই',
    },
    gear: {
      mask: 'N95 মাস্ক',
      umbrella: 'ছাতা',
      veil: 'ওড়না / স্কার্ফ',
      cap: 'রোদ টুপি & চশমা',
      essentialTap: 'জরুরি · সাথে নিন',
    },
    sections: {
      whoTravelling: 'আজ কারা বাইরে যাচ্ছেন?',
      selectedCount: 'নির্বাচিত',
      gearAdvisor: 'আবহাওয়া ও ধোঁয়াশা গিয়ার পরামর্শ',
      driverAdvisories: 'চালক ও যাতায়াত সতর্কতা',
      liveTailoredAlerts: 'লাইভ সতর্কতা',
      askPlannerTitle: 'উসিরু AI ডে প্ল্যানারকে জিজ্ঞেস করুন',
      askPlannerSubtitle: 'বাংলা বা বাংলিশে লিখুন, বলুন বা লাইভ ভয়েস চালান',
      promptPlaceholder: 'বাংলা বা Banglish-এ জিজ্ঞেস করুন: "এখন বাতাস আর বৃষ্টি কেমন?"',
      liveVoice: 'লাইভ ভয়েস',
      listen: 'শুনুন',
      stop: 'থামান',
      askAi: 'AI জিজ্ঞেস',
      planning: 'পরিকল্পনা চলছে...',
      groundedAnswer: 'লাইভ গুগল সার্চ উত্তর',
      fourPillarTitle: '৪-ধাপের স্মগ-স্মার্ট পরিকল্পনা',
      pillar1: '০১. বাতাস ও আবহাওয়ার বিবরণ',
      pillar2: '০২. প্ল্যান B ও শান্ত রাস্তা',
      pillar3: '০৩. কম খরচে পরিষ্কার ঘর',
      pillar4: '০৪. কমিউনিটি ক্লিন-এয়ার ম্যাপ',
      bestVentilationHour: 'জানালা খোলার সেরা সময়',
      shareGroupAlert: 'প্রতিবেশী গ্রুপ অ্যালার্ট শেয়ার করুন',
      schoolRunMapTitle: 'স্কুল রুট ও পরিষ্কার বাতাসের স্থান',
      cleanAirSpacesTab: 'পরিষ্কার বাতাসের স্থান',
      quieterSideRouteTab: 'শান্ত পাশের রাস্তা',
      asthmaNoteTitle: 'ডাক্তারের অ্যাজমা নির্দেশিকা',
      asthmaNoteHint: 'উসিরু AI শুধুমাত্র আপনার ডাক্তারের নির্দেশ অনুযায়ী পরিকল্পনা করে।',
      simToggleLive: 'লাইভ · ডেমো',
      simToggleActive: 'ডেমো 360+বৃষ্টি',
      safestLabel: 'সেরা সময়',
    },
    forecast: {
      safestWindowToday: 'আজকের সবচেয়ে নিরাপদ সময়',
      safestWindowDesc: 'বাইরের কাজ ও ১৫ মিনিট জানালা খোলার সেরা সময়',
      lowestAqi: 'সর্বনিম্ন AQI',
      chartTitle: '২৪-ঘণ্টার AQI ও আবহাওয়া',
      chartSubtitle: 'বিস্তারিত দেখতে যেকোনো ঘণ্টায় ট্যাপ করুন',
      whatIfTitle: 'হোয়াট-ইফ দূষণ হ্রাস সিমুলেটর',
      whatIfSubtitle: 'স্মার্ট বিকল্প চালু করে পার্থক্য দেখুন',
      outdoorBaseline: 'বাইরের AQI',
      effectiveAqi: 'সুরক্ষিত AQI',
      switches: {
        switchBikeToMetro: { label: 'বাইকের বদলে মেট্রো', sub: 'রাস্তার ধোঁয়া ও ধুলো এড়ান' },
        usePlanBIndoors: { label: 'ইনডোর প্ল্যান B', sub: 'পরিষ্কার ইনডোর স্থান বেছে নিন' },
        acRecirculateMode: { label: 'গাড়ির AC রিসার্কুলেট', sub: 'বাইরের ধোঁয়া ভেতরে আসা বন্ধ করুন' },
        wearN95Mask: { label: 'N95 মাস্ক পরুন', sub: 'সূক্ষ্ম PM2.5 কণা ফিল্টার করুন' },
        shiftToSafestWindow: { label: 'নিরাপদ সময়ে বের হন', sub: 'কম AQI সময়ে বাইরে যান' },
      },
    },
    recap: {
      receiptTitle: 'উসিরু AI · ক্লিন-এয়ার রসিদ',
      howChoicesHelped: 'আজকের সিদ্ধান্তগুলো যেভাবে সুরক্ষা দিয়েছে',
      shareRecap: 'দৈনিক রিপোর্ট শেয়ার করুন',
      copiedRecap: 'রিপোর্ট শেয়ার / কপি হয়েছে',
    },
    voice: {
      title: 'বাংলা হ্যান্ডস-ফ্রি ভয়েস সঙ্গী',
      listening: 'শুনছে — বাংলায় বলুন',
      speaking: 'উসিরু AI ব্রিফিং শোনাচ্ছে...',
      muted: 'মাইক মিউট',
      connecting: 'লাইভ ভয়েস সংযুক্ত হচ্ছে...',
      quickPrompt: 'আমার কি এখন মাস্ক পরা এবং ছাতা সাথে নেওয়া উচিত?',
      mute: 'মিউট',
      unmute: 'আনমিউট',
      endVoice: 'বন্ধ করুন',
    },
  },
};

export function t(code: LanguageCode): UIStrings {
  return TRANSLATIONS[code] || TRANSLATIONS['en-IN'];
}
