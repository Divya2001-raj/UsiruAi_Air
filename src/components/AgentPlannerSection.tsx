import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  ExternalLink,
  Globe,
  Loader2,
  MapPin,
  Mic,
  Radio,
  Send,
  Share2,
  Square,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { getTrafficMeta, getTrafficStatus } from '../lib/aqiUtils';
import { getLanguageOption, t } from '../lib/i18n';
import type {
  AgentPlan,
  ColorMode,
  GroundingSource,
  LanguageCode,
  MapsGroundingPlace,
  RoleId,
  RouteStop,
  TelemetryData,
  UserLocation,
} from '../types/usiru';
import { TrafficLightBadge } from './TrafficLightBadge';
import { UsiruInteractiveMap } from './UsiruInteractiveMap';

interface AgentPlannerSectionProps {
  currentLocation: UserLocation;
  telemetry: TelemetryData;
  simulatedMode: boolean;
  colorMode: ColorMode;
  activeRoles: RoleId[];
  asthmaCareNote: string;
  plan: AgentPlan | null;
  sources: GroundingSource[];
  mapsPlaces: MapsGroundingPlace[];
  routeStops: RouteStop[];
  equippedGearIds: string[];
  mapsReady: boolean;
  language: LanguageCode;
  onOpenLiveVoice: () => void;
  onToggleEquipped: (id: string) => void;
  onPlanGenerated: (payload: {
    plan: AgentPlan;
    sources: GroundingSource[];
    mapsPlaces: MapsGroundingPlace[];
    routeStops: RouteStop[];
    resolvedLocation?: { name: string; displayName: string; lat: number; lon: number } | null;
    resolvedTelemetry?: TelemetryData | null;
  }) => void;
}

const QUICK_PROMPTS_BY_LANG: Record<LanguageCode, string[]> = {
  'en-IN': [
    'How is the air and rain on Outer Ring Road right now?',
    "I'm riding my bike from Bellandur to Indiranagar at 8 AM—what should I wear and which route is safer?",
    "I have to take my toddler to the park, the air is poor, and I can't buy a purifier.",
  ],
  'kn-IN': [
    'Outer Ring Road ನಲ್ಲಿ ಈಗ ಗಾಳಿ ಮತ್ತು ಮಳೆ ಹೇಗಿದೆ?',
    'ಬೆಳಗ್ಗೆ 8 ಗಂಟೆಗೆ Bellandur ಇಂದ Indiranagar ಗೆ ಬೈಕ್ ಹೋಗಬೇಕು — ಯಾವ ಗೇರ್ ಮತ್ತು ಶಾಂತ ರಸ್ತೆ ಉತ್ತಮ?',
    'ಪುಟ್ಟ ಮಗುವನ್ನು ಪಾರ್ಕ್‌ಗೆ ಕರೆದುಕೊಂಡು ಹೋಗಬೇಕು, ಗಾಳಿ ಸರಿ ಇಲ್ಲ, ಪ್ಯೂರಿಫೈಯರ್ ಇಲ್ಲ.',
  ],
  'hi-IN': [
    'Outer Ring Road पर अभी हवा और बारिश कैसी है?',
    'सुबह 8 बजे बाइक से ऑफिस जाना है — क्या पहनूं और कौन सा शांत रास्ता सुरक्षित है?',
    'छोटे बच्चे को पार्क ले जाना है, हवा ख़राब है और मेरे पास प्यूरीफायर नहीं है।',
  ],
  'ta-IN': [
    'இப்போது Outer Ring Road-இல் காற்று மற்றும் மழை எப்படி உள்ளது?',
    'காலை 8 மணிக்கு பைக் பயணம் — என்ன பாதுகாப்பு கியர் அணிய வேண்டும்?',
    'சிறு குழந்தையை பூங்காவிற்கு அழைத்துச் செல்ல வேண்டும், பியூரிஃபையர் இல்லை.',
  ],
  'te-IN': [
    'ఇప్పుడు Outer Ring Road లో గాలి మరియు వర్షం ఎలా ఉంది?',
    'ఉదయం 8 గంటలకు బైక్ మీద వెళ్ళాలి — ఏ గేర్ ధరించాలి మరియు ఏ మార్గం సురక్షితం?',
    'చిన్నారిని పార్కుకు తీసుకెళ్లాలి, గాలి బాగోలేదు, ప్యూరిఫైయర్ లేదు.',
  ],
  'mr-IN': [
    'आता Outer Ring Road वर हवा आणि पाऊस कसा आहे?',
    'सकाळी 8 वाजता बाईकने जायचे आहे — कोणते गियर वापरावे आणि कोणता शांत मार्ग सुरक्षित आहे?',
    'लहान मुलाला बागेत न्यायचे आहे, हवा खराब आहे आणि प्युरीफायर नाही.',
  ],
  'bn-IN': [
    'এখন Outer Ring Road-এ বাতাস আর বৃষ্টি কেমন আছে?',
    'সকাল ৮টায় বাইকে বেরোতে হবে — কী গিয়ার পরব এবং কোন শান্ত রাস্তা নিরাপদ?',
    'ছোট শিশুকে পার্কে নিয়ে যেতে হবে, বাতাস খারাপ এবং পিউরিফায়ার নেই।',
  ],
};

export const AgentPlannerSection: React.FC<AgentPlannerSectionProps> = ({
  currentLocation,
  telemetry,
  simulatedMode,
  colorMode,
  activeRoles,
  asthmaCareNote,
  plan,
  sources,
  mapsPlaces,
  routeStops,
  equippedGearIds,
  mapsReady,
  language,
  onOpenLiveVoice,
  onToggleEquipped,
  onPlanGenerated,
}) => {
  const ui = t(language);
  const langOpt = getLanguageOption(language);
  const quickPrompts = QUICK_PROMPTS_BY_LANG[language] || QUICK_PROMPTS_BY_LANG['en-IN'];
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Audio transcription state (gemini-3.5-transcribe)
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);

  const [isSpeaking, setIsSpeaking] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [imageMimeType, setImageMimeType] = useState<string | null>(null);
  const [previewMapMode, setPreviewMapMode] = useState<'clean-air' | 'route'>('clean-air');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const lastSubmittedPromptRef = useRef<string>('');
  const prevLangRef = useRef<LanguageCode>(language);
  const prevLocationKeyRef = useRef<string>(
    `${currentLocation.lat.toFixed(4)},${currentLocation.lon.toFixed(4)}`,
  );
  const requestSeqRef = useRef<number>(0);

  // Record voice clip & transcribe via server /api/transcribe (gemini-3.5-transcribe)
  // Falls back cleanly to Web Speech API with SpeechRecognition.lang = active BCP-47 language
  const handleToggleTranscribe = async () => {
    if (isRecording && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      return;
    }

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      const SpeechRecCtor =
        (window as unknown as Record<string, unknown>).SpeechRecognition ||
        (window as unknown as Record<string, unknown>).webkitSpeechRecognition;
      if (typeof SpeechRecCtor === 'function') {
        try {
          setError(null);
          const recognition = new (SpeechRecCtor as new () => {
            lang: string;
            interimResults: boolean;
            maxAlternatives: number;
            onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
            onerror: (() => void) | null;
            onend: (() => void) | null;
            start: () => void;
          })();
          recognition.lang = language;
          recognition.interimResults = false;
          recognition.maxAlternatives = 1;
          setIsRecording(true);
          recognition.onresult = (ev) => {
            const spoken = ev.results?.[0]?.[0]?.transcript || '';
            if (spoken) {
              setPrompt((prev) => (prev ? `${prev} ${spoken}` : spoken));
            }
          };
          recognition.onerror = () => {
            setIsRecording(false);
            setError('Could not capture voice dictation. Try typing or Hands-Free Live Voice.');
          };
          recognition.onend = () => setIsRecording(false);
          recognition.start();
          return;
        } catch {
          setIsRecording(false);
        }
      }
      setError('Audio recording is not supported in this browser. Try Hands-Free Live Voice or type your question.');
      return;
    }

    try {
      setError(null);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const preferredType = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : MediaRecorder.isTypeSupported('audio/mp4')
          ? 'audio/mp4'
          : '';
      const recorder = preferredType
        ? new MediaRecorder(stream, { mimeType: preferredType })
        : new MediaRecorder(stream);

      recordedChunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) recordedChunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const mimeType = recorder.mimeType || preferredType || 'audio/webm';
        const blob = new Blob(recordedChunksRef.current, { type: mimeType });
        if (blob.size < 200) return;

        setIsTranscribing(true);
        try {
          const base64Audio = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => {
              const dataUrl = String(reader.result || '');
              const idx = dataUrl.indexOf(',');
              resolve(idx !== -1 ? dataUrl.slice(idx + 1) : '');
            };
            reader.onerror = () => reject(new Error('Failed to read audio recording.'));
            reader.readAsDataURL(blob);
          });

          const res = await fetch('/api/transcribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              audioBase64: base64Audio,
              mimeType: mimeType.split(';')[0],
              languageCode: langOpt.code,
              languageName: langOpt.englishName,
            }),
          });
          const data = (await res.json()) as { transcript?: string; error?: string };
          if (!res.ok) {
            throw new Error(data.error || 'Could not transcribe audio.');
          }
          if (data.transcript) {
            setPrompt((prev) => (prev ? `${prev} ${data.transcript}` : data.transcript!));
          }
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Transcription failed.');
        } finally {
          setIsTranscribing(false);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch {
      setIsRecording(false);
      setError('Microphone permission is needed for audio transcription.');
    }
  };

  const handleToggleSpeak = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setError('Voice playback is not supported in this browser.');
      return;
    }

    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    const spokenText =
      plan?.smogTranslator.spokenBriefing ||
      `${currentLocation.name}: AQI ${telemetry.current.aqi}, ${ui.traffic[getTrafficStatus(telemetry.current.aqi)].label}. ${ui.traffic[getTrafficStatus(telemetry.current.aqi)].description}`;

    const utter = new SpeechSynthesisUtterance(spokenText);
    utter.lang = language;
    utter.rate = 0.98;

    // Pick a matching installed regional voice when available
    const voices = window.speechSynthesis.getVoices();
    const langPrefix = language.toLowerCase().split('-')[0];
    const matchedVoice =
      voices.find((v) => v.lang.toLowerCase() === language.toLowerCase()) ||
      voices.find((v) => v.lang.toLowerCase().startsWith(langPrefix));
    if (matchedVoice) {
      utter.voice = matchedVoice;
    }

    utter.onend = () => setIsSpeaking(false);
    utter.onerror = () => setIsSpeaking(false);

    window.speechSynthesis.cancel();
    setIsSpeaking(true);
    window.speechSynthesis.speak(utter);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 6 * 1024 * 1024) {
      setError('Please choose an image smaller than 6 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const commaIdx = dataUrl.indexOf(',');
      if (commaIdx !== -1) {
        setImagePreview(dataUrl);
        setImageBase64(dataUrl.slice(commaIdx + 1));
        setImageMimeType(file.type || 'image/jpeg');
        setError(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const clearImage = () => {
    setImagePreview(null);
    setImageBase64(null);
    setImageMimeType(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (customPrompt?: string, overrideLang?: LanguageCode) => {
    const finalPrompt = (customPrompt ?? prompt).trim();
    if (!finalPrompt && !imageBase64) return;

    if (customPrompt) {
      setPrompt(customPrompt);
    }

    lastSubmittedPromptRef.current = finalPrompt;
    const reqId = ++requestSeqRef.current;
    const activeLangOpt = getLanguageOption(overrideLang ?? language);

    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/agent/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: finalPrompt,
          currentLocation: {
            name: currentLocation.name,
            lat: currentLocation.lat,
            lon: currentLocation.lon,
          },
          currentTelemetry: telemetry,
          simulatedMode,
          activeRoles,
          asthmaCareNote,
          selectedLanguage: activeLangOpt,
          imageBase64,
          imageMimeType,
        }),
      });

      const data = await response.json();
      if (reqId !== requestSeqRef.current) {
        return;
      }
      if (!response.ok) {
        throw new Error(data.error || 'Could not generate your Smog-Smart day plan.');
      }

      onPlanGenerated({
        plan: data.plan,
        sources: data.sources || [],
        mapsPlaces: data.mapsPlaces || [],
        routeStops: data.routeStops || [],
        resolvedLocation: data.resolvedLocation || null,
        resolvedTelemetry: data.resolvedTelemetry || null,
      });
    } catch (err) {
      if (reqId === requestSeqRef.current) {
        setError(err instanceof Error ? err.message : 'Something went wrong while planning.');
      }
    } finally {
      if (reqId === requestSeqRef.current) {
        setLoading(false);
      }
    }
  };

  // Reset transient feedback & stale prompt tracking when location changes
  useEffect(() => {
    const nextKey = `${currentLocation.lat.toFixed(4)},${currentLocation.lon.toFixed(4)}`;
    if (prevLocationKeyRef.current !== nextKey) {
      prevLocationKeyRef.current = nextKey;
      requestSeqRef.current += 1;
      lastSubmittedPromptRef.current = '';
      setError(null);
      setShareFeedback(null);
      setLoading(false);
    }
  }, [currentLocation.lat, currentLocation.lon]);

  // Automatically re-generate any active Gemini plan in the newly selected language
  useEffect(() => {
    if (prevLangRef.current === language) return;
    prevLangRef.current = language;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
    setShareFeedback(null);
    if (lastSubmittedPromptRef.current) {
      void handleSubmit(lastSubmittedPromptRef.current, language);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language]);

  const handleShareAlert = async (text: string) => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: `Usiru AI Air Alert — ${currentLocation.name}`,
          text,
        });
        setShareFeedback('Shared group alert');
      } else {
        await navigator.clipboard.writeText(text);
        setShareFeedback('Alert copied to clipboard');
      }
    } catch {
      try {
        await navigator.clipboard.writeText(text);
        setShareFeedback('Alert copied to clipboard');
      } catch {
        setShareFeedback('Ready to share');
      }
    }
    window.setTimeout(() => setShareFeedback(null), 2600);
  };

  const gearAnimForId = (id: string) => {
    if (id === 'umbrella') return 'animate-umbrella-sway';
    if (id === 'cap') return 'animate-cap-bounce';
    if (id === 'veil') return 'animate-veil-wave';
    if (id === 'mask') return 'animate-mask-pulse';
    return '';
  };

  const liveAqiStatus = getTrafficStatus(telemetry.current.aqi);

  return (
    <section className="space-y-4">
      {/* Conversational AI Input Card (Search Grounding + Audio Transcription + Live Voice + Photo) */}
      <div
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-subtle)',
        }}
        className="rounded-3xl border p-4 shadow-sm"
      >
        <div className="flex items-center justify-between gap-2 mb-3">
          <div>
            <h2 className="text-sm font-bold font-display">{ui.sections.askPlannerTitle}</h2>
            <p style={{ color: 'var(--text-muted)' }} className="text-[11px] mt-0.5">
              {ui.sections.askPlannerSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={handleToggleSpeak}
            style={{
              backgroundColor: isSpeaking ? 'var(--accent)' : 'var(--bg-card-subtle)',
              color: isSpeaking ? 'var(--accent-fg)' : 'var(--text-primary)',
              borderColor: 'var(--border-subtle)',
            }}
            className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-transform active:scale-95"
            aria-label={isSpeaking ? 'Stop audio briefing' : 'Listen to audio briefing'}
          >
            {isSpeaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            <span>{isSpeaking ? ui.sections.stop : ui.sections.listen}</span>
          </button>
        </div>

        {/* Attached photo preview */}
        {imagePreview && (
          <div className="relative mb-3 inline-block">
            <img
              src={imagePreview}
              alt="Uploaded street haze or window preview"
              className="h-24 w-36 object-cover rounded-2xl border"
              style={{ borderColor: 'var(--border-strong)' }}
            />
            <button
              type="button"
              onClick={clearImage}
              className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-black/80 text-white flex items-center justify-center"
              aria-label="Remove attached photo"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Input box */}
        <div
          style={{
            backgroundColor: 'var(--bg-input)',
            borderColor: 'var(--border-strong)',
          }}
          className="rounded-2xl border p-2.5"
        >
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            rows={2}
            placeholder={ui.sections.promptPlaceholder}
            className="w-full resize-none bg-transparent text-sm leading-relaxed outline-none placeholder:opacity-55"
            style={{ color: 'var(--text-primary)' }}
          />

          <div
            className="mt-2 flex items-center justify-between gap-1.5 pt-2 border-t"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <div className="flex items-center gap-1.5">
              {/* Mic Audio Transcription (gemini-3.5-transcribe / BCP-47 SpeechRecognition) */}
              <button
                type="button"
                disabled={isTranscribing}
                onClick={handleToggleTranscribe}
                style={{
                  backgroundColor: isRecording ? 'var(--tl-severe-soft)' : 'var(--bg-card)',
                  borderColor: isRecording ? 'var(--tl-severe)' : 'var(--border-subtle)',
                  color: isRecording ? 'var(--tl-severe)' : 'var(--text-secondary)',
                }}
                className="min-w-[40px] min-h-[40px] px-2 flex items-center justify-center gap-1 rounded-xl border transition-all active:scale-95 disabled:opacity-50"
                title={isRecording ? 'Stop recording to transcribe' : `Dictate in ${langOpt.nativeName} (${langOpt.code})`}
                aria-label={isRecording ? 'Stop audio recording' : 'Record audio to transcribe'}
              >
                {isTranscribing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : isRecording ? (
                  <Square className="w-3.5 h-3.5 fill-current animate-pulse" />
                ) : (
                  <Mic className="w-4 h-4" />
                )}
              </button>

              {/* Hands-Free Gemini Live Voice Companion (gemini-3.8-live) */}
              <button
                type="button"
                onClick={onOpenLiveVoice}
                style={{
                  backgroundColor: 'var(--tl-safe-soft)',
                  borderColor: 'var(--tl-safe-border)',
                  color: 'var(--tl-safe)',
                }}
                className="min-h-[40px] px-2.5 inline-flex items-center gap-1.5 rounded-xl border text-[11px] font-bold whitespace-nowrap transition-all active:scale-95"
                title={`Open Hands-Free Live Voice in ${langOpt.nativeName}`}
              >
                <Radio className="w-3.5 h-3.5" />
                <span>{ui.sections.liveVoice}</span>
              </button>

              {/* Camera / Photo Upload */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                style={{
                  backgroundColor: imagePreview ? 'var(--accent-soft)' : 'var(--bg-card)',
                  borderColor: imagePreview ? 'var(--accent)' : 'var(--border-subtle)',
                  color: imagePreview ? 'var(--accent)' : 'var(--text-secondary)',
                }}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl border transition-all active:scale-95"
                title="Snap hazy street or window photo"
                aria-label="Upload street or window photo"
              >
                <Camera className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={loading || (!prompt.trim() && !imageBase64)}
              onClick={() => handleSubmit()}
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--accent-fg)',
              }}
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-all active:scale-[0.98] disabled:opacity-45 whitespace-nowrap shrink-0"
            >
              {loading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>{ui.sections.planning}</span>
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" />
                  <span>{ui.sections.askAi}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {(isRecording || isTranscribing) && (
          <div
            style={{ color: isRecording ? 'var(--tl-severe)' : 'var(--accent)' }}
            className="mt-2 text-[11px] font-medium flex items-center gap-1.5 px-1"
          >
            <span className="w-2 h-2 rounded-full bg-current animate-pulse" />
            <span>
              {isRecording
                ? `Recording (${langOpt.nativeName} · ${langOpt.code})... tap Stop to transcribe`
                : `Transcribing (${langOpt.nativeName})...`}
            </span>
          </div>
        )}

        {/* Starter prompt rail */}
        <div className="mt-3 flex gap-2 overflow-x-auto no-scrollbar pb-0.5">
          {quickPrompts.map((q, idx) => (
            <button
              key={idx}
              type="button"
              disabled={loading}
              onClick={() => handleSubmit(q)}
              style={{
                backgroundColor: 'var(--bg-card-subtle)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
              className="shrink-0 max-w-[240px] truncate rounded-xl border px-3 py-2 text-[11px] font-medium text-left transition-colors active:scale-[0.98]"
            >
              {q}
            </button>
          ))}
        </div>

        {error && (
          <div className="mt-3 rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2.5 text-xs text-red-400">
            {error}
          </div>
        )}
      </div>

      {/* Live Google Search Grounding Direct Q&A Card (appears immediately when AI responds) */}
      {plan?.liveAnswer && (
        <div
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-strong)',
          }}
          className="rounded-3xl border p-4 space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold font-display">
              <Globe className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
              <span>{ui.sections.groundedAnswer}</span>
            </div>
            <TrafficLightBadge status={plan.smogTranslator.status} language={language} compact />
          </div>

          <p style={{ color: 'var(--text-secondary)' }} className="text-[13px] leading-relaxed">
            {plan.liveAnswer}
          </p>

          {sources.length > 0 && (
            <div className="pt-1 flex flex-wrap gap-1.5">
              {sources.map((src, i) => (
                <a
                  key={i}
                  href={src.uri}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    backgroundColor: 'var(--bg-card-subtle)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--accent)',
                  }}
                  className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium max-w-[200px] hover:opacity-85"
                >
                  <span className="truncate">{src.title}</span>
                  <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                </a>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Route stops autonomously fetched by Gemini function calling */}
      {routeStops.length > 0 && (
        <div
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-subtle)',
          }}
          className="rounded-2xl border p-3"
        >
          <div style={{ color: 'var(--text-muted)' }} className="text-[11px] font-semibold mb-2">
            Autonomous Live Route Lookup
          </div>
          <div className="grid grid-cols-2 gap-2">
            {routeStops.map((stop, i) => (
              <div
                key={i}
                style={{
                  backgroundColor: 'var(--bg-card-subtle)',
                  borderColor: 'var(--border-subtle)',
                }}
                className="rounded-xl border px-3 py-2"
              >
                <div className="text-xs font-bold truncate">{stop.name}</div>
                <div
                  style={{ color: 'var(--text-secondary)' }}
                  className="text-[11px] font-mono-tabular mt-0.5"
                >
                  AQI {stop.aqi} · {stop.temp}°C
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Always-Ready Interactive Google Map Card (shown before first AI plan; moves inside Pillars 2 & 4 once planned) */}
      {!plan && (
        <article
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: getTrafficMeta(liveAqiStatus).borderColor,
          }}
          className="rounded-3xl border-[1.5px] p-4 space-y-3"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div style={{ color: 'var(--text-muted)' }} className="text-[11px] font-medium">
                Google Maps · {currentLocation.name}
              </div>
              <h3 className="text-sm font-bold font-display leading-snug">
                {ui.sections.schoolRunMapTitle}
              </h3>
            </div>
            <TrafficLightBadge status={liveAqiStatus} language={language} compact />
          </div>

          <div
            style={{
              backgroundColor: 'var(--bg-card-subtle)',
              borderColor: 'var(--border-subtle)',
            }}
            className="grid grid-cols-2 gap-1 rounded-2xl border p-1"
          >
            <button
              type="button"
              onClick={() => setPreviewMapMode('clean-air')}
              style={
                previewMapMode === 'clean-air'
                  ? { backgroundColor: 'var(--bg-card)', color: 'var(--text-primary)' }
                  : { color: 'var(--text-muted)' }
              }
              className={`min-h-[38px] rounded-xl text-xs font-semibold transition-all ${
                previewMapMode === 'clean-air' ? 'shadow-sm' : ''
              }`}
            >
              {ui.sections.cleanAirSpacesTab}
            </button>
            <button
              type="button"
              onClick={() => setPreviewMapMode('route')}
              style={
                previewMapMode === 'route'
                  ? { backgroundColor: 'var(--bg-card)', color: 'var(--text-primary)' }
                  : { color: 'var(--text-muted)' }
              }
              className={`min-h-[38px] rounded-xl text-xs font-semibold transition-all ${
                previewMapMode === 'route' ? 'shadow-sm' : ''
              }`}
            >
              {ui.sections.quieterSideRouteTab}
            </button>
          </div>

          <UsiruInteractiveMap
            mode={previewMapMode}
            location={currentLocation}
            colorMode={colorMode}
            activeRoles={activeRoles}
            routeStops={routeStops}
            mapsReady={mapsReady}
            language={language}
          />
        </article>
      )}

      {/* 4-PILLAR SMOG-SMART OUTPUT CARDS */}
      {plan && (
        <div className="space-y-3.5">
          <div className="flex items-baseline justify-between gap-2 px-0.5">
            <h2 className="text-sm font-bold font-display">{ui.sections.fourPillarTitle}</h2>
            <span style={{ color: 'var(--text-muted)' }} className="text-xs truncate">
              {langOpt.nativeName} · {currentLocation.name}
            </span>
          </div>

          {/* Pillar 1: Smog & Weather Translator + Gear Checklist */}
          {(() => {
            const meta = getTrafficMeta(plan.smogTranslator.status);
            return (
              <article
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: meta.borderColor,
                }}
                className="rounded-3xl border-[1.5px] p-4"
              >
                <div className="flex items-start justify-between gap-2 mb-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-2xl leading-none animate-mask-pulse shrink-0">
                      {plan.smogTranslator.emoji || '😷'}
                    </span>
                    <div className="min-w-0">
                      <div style={{ color: 'var(--text-muted)' }} className="text-[11px] font-medium">
                        {ui.sections.pillar1}
                      </div>
                      <h3 className="text-sm font-bold font-display leading-snug">
                        {plan.smogTranslator.headline}
                      </h3>
                    </div>
                  </div>
                  <TrafficLightBadge status={plan.smogTranslator.status} language={language} compact />
                </div>

                <p style={{ color: 'var(--text-secondary)' }} className="text-[13px] leading-relaxed">
                  {plan.smogTranslator.plainSummary}
                </p>

                {plan.smogTranslator.photoInsight && (
                  <div
                    style={{
                      backgroundColor: 'var(--bg-card-subtle)',
                      borderColor: 'var(--border-subtle)',
                    }}
                    className="mt-3 rounded-2xl border p-3 text-xs leading-relaxed"
                  >
                    <span className="font-bold">Photo Inspection: </span>
                    <span style={{ color: 'var(--text-secondary)' }}>
                      {plan.smogTranslator.photoInsight}
                    </span>
                  </div>
                )}

                {plan.smogTranslator.gearChecklist?.length > 0 && (
                  <div className="mt-3.5 space-y-2">
                    <div style={{ color: 'var(--text-muted)' }} className="text-[11px] font-semibold">
                      Gear Checklist (tap to mark packed)
                    </div>
                    <div className="grid grid-cols-1 gap-1.5">
                      {plan.smogTranslator.gearChecklist.map((g, idx) => {
                        const checked = equippedGearIds.includes(g.id);
                        return (
                          <button
                            key={`${g.id}-${idx}`}
                            type="button"
                            onClick={() => onToggleEquipped(g.id)}
                            style={{
                              backgroundColor: checked ? 'var(--tl-safe-soft)' : 'var(--bg-card-subtle)',
                              borderColor: checked ? 'var(--tl-safe-border)' : 'var(--border-subtle)',
                            }}
                            className="w-full min-h-[46px] flex items-center justify-between gap-2.5 rounded-2xl border px-3 py-2 text-left transition-colors"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className={`text-xl leading-none shrink-0 ${gearAnimForId(g.id)}`}>
                                {g.emoji}
                              </span>
                              <div className="min-w-0">
                                <div className="text-xs font-bold truncate">{g.label}</div>
                                <div
                                  style={{ color: 'var(--text-muted)' }}
                                  className="text-[11px] truncate"
                                >
                                  {g.reason}
                                </div>
                              </div>
                            </div>
                            <span
                              style={{
                                backgroundColor: checked ? 'var(--tl-safe)' : 'transparent',
                                borderColor: checked ? 'var(--tl-safe)' : 'var(--border-strong)',
                                color: '#FFFFFF',
                              }}
                              className="w-5 h-5 rounded-full border flex items-center justify-center shrink-0"
                            >
                              {checked && <Check className="w-3 h-3 stroke-[2.5]" />}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </article>
            );
          })()}

          {/* Pillar 2: Plan B Generator & Driver/School Route Optimizer + Interactive Google Route Map */}
          {(() => {
            const meta = getTrafficMeta(plan.planBOptimizer.status);
            return (
              <article
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: meta.borderColor,
                }}
                className="rounded-3xl border-[1.5px] p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-2xl leading-none animate-cap-bounce shrink-0">
                      {plan.planBOptimizer.emoji || '🛣️'}
                    </span>
                    <div className="min-w-0">
                      <div style={{ color: 'var(--text-muted)' }} className="text-[11px] font-medium">
                        {ui.sections.pillar2}
                      </div>
                      <h3 className="text-sm font-bold font-display leading-snug">
                        {plan.planBOptimizer.headline}
                      </h3>
                    </div>
                  </div>
                  <TrafficLightBadge status={plan.planBOptimizer.status} language={language} compact />
                </div>

                {/* Embedded Compact Interactive Google Route Map */}
                <UsiruInteractiveMap
                  mode="route"
                  location={currentLocation}
                  colorMode={colorMode}
                  activeRoles={activeRoles}
                  routeStops={routeStops}
                  mapsReady={mapsReady}
                  language={language}
                />

                <p style={{ color: 'var(--text-muted)' }} className="text-xs leading-relaxed">
                  <strong style={{ color: 'var(--text-primary)' }}>Default risk: </strong>
                  {plan.planBOptimizer.primaryRisk}
                </p>

                <div
                  style={{
                    backgroundColor: 'var(--bg-card-subtle)',
                    borderColor: 'var(--border-subtle)',
                  }}
                  className="rounded-2xl border p-3"
                >
                  <div className="text-xs font-bold mb-1">{plan.planBOptimizer.planBTitle}</div>
                  <p style={{ color: 'var(--text-secondary)' }} className="text-xs leading-relaxed">
                    {plan.planBOptimizer.planBDetails}
                  </p>
                </div>

                {plan.planBOptimizer.routeComparison?.length > 0 && (
                  <div className="space-y-1.5">
                    {plan.planBOptimizer.routeComparison.map((opt, idx) => (
                      <div
                        key={idx}
                        style={{
                          backgroundColor: 'var(--bg-card-subtle)',
                          borderColor: 'var(--border-subtle)',
                        }}
                        className="flex items-center justify-between gap-2 rounded-xl border px-3 py-2"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold truncate">{opt.label}</div>
                          <div style={{ color: 'var(--text-muted)' }} className="text-[11px] truncate">
                            {opt.note}
                          </div>
                        </div>
                        <TrafficLightBadge status={opt.riskLevel} language={language} compact />
                      </div>
                    ))}
                  </div>
                )}
              </article>
            );
          })()}

          {/* Pillar 3: Breathe Better on a Budget (No-Purifier Home Helper) */}
          {(() => {
            const meta = getTrafficMeta(plan.budgetHomeHelper.status);
            return (
              <article
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: meta.borderColor,
                }}
                className="rounded-3xl border-[1.5px] p-4"
              >
                <div className="flex items-start justify-between gap-2 mb-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-2xl leading-none animate-veil-wave shrink-0">
                      {plan.budgetHomeHelper.emoji || '🪟'}
                    </span>
                    <div className="min-w-0">
                      <div style={{ color: 'var(--text-muted)' }} className="text-[11px] font-medium">
                        {ui.sections.pillar3}
                      </div>
                      <h3 className="text-sm font-bold font-display leading-snug">
                        {plan.budgetHomeHelper.headline}
                      </h3>
                    </div>
                  </div>
                  <TrafficLightBadge status={plan.budgetHomeHelper.status} language={language} compact />
                </div>

                <div
                  style={{
                    backgroundColor: 'var(--tl-safe-soft)',
                    borderColor: 'var(--tl-safe-border)',
                  }}
                  className="rounded-2xl border px-3 py-2.5 mb-3 flex items-center justify-between gap-2"
                >
                  <span className="text-xs font-semibold" style={{ color: 'var(--tl-safe)' }}>
                    {ui.sections.bestVentilationHour}
                  </span>
                  <span className="text-xs font-mono-tabular font-bold">
                    {plan.budgetHomeHelper.lowestAqiWindow ||
                      `${telemetry.safestWindow.hourLabel} (AQI ${telemetry.safestWindow.aqi})`}
                  </span>
                </div>

                <div className="space-y-2">
                  {plan.budgetHomeHelper.steps?.map((s, idx) => (
                    <div key={idx} className="text-xs leading-relaxed">
                      <span className="font-bold">
                        {idx + 1}. {s.title}:{' '}
                      </span>
                      <span style={{ color: 'var(--text-secondary)' }}>{s.detail}</span>
                    </div>
                  ))}
                </div>
              </article>
            );
          })()}

          {/* Pillar 4: Community Clean-Air Map & Neighbour Challenge + Interactive Google Places Map + Maps Grounding */}
          {(() => {
            const meta = getTrafficMeta(plan.communityCleanAir.status);
            return (
              <article
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: meta.borderColor,
                }}
                className="rounded-3xl border-[1.5px] p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-2xl leading-none animate-umbrella-sway shrink-0">
                      {plan.communityCleanAir.emoji || '🏛️'}
                    </span>
                    <div className="min-w-0">
                      <div style={{ color: 'var(--text-muted)' }} className="text-[11px] font-medium">
                        {ui.sections.pillar4}
                      </div>
                      <h3 className="text-sm font-bold font-display leading-snug">
                        {plan.communityCleanAir.headline}
                      </h3>
                    </div>
                  </div>
                  <TrafficLightBadge status={plan.communityCleanAir.status} language={language} compact />
                </div>

                {/* Embedded Interactive Clean-Air Public Spaces Map (Live Places API New) */}
                <UsiruInteractiveMap
                  mode="clean-air"
                  location={currentLocation}
                  colorMode={colorMode}
                  activeRoles={activeRoles}
                  mapsReady={mapsReady}
                  language={language}
                />

                {/* Google Maps Grounding Links from Gemini */}
                {mapsPlaces.length > 0 && (
                  <div className="space-y-1.5">
                    <div
                      style={{ color: 'var(--text-muted)' }}
                      className="text-[11px] font-semibold flex items-center gap-1"
                    >
                      <MapPin className="w-3 h-3" />
                      <span>Google Maps Grounded Indoor Spaces</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {mapsPlaces.map((mp, idx) => (
                        <a
                          key={idx}
                          href={mp.uri}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            backgroundColor: 'var(--bg-card-subtle)',
                            borderColor: 'var(--border-subtle)',
                            color: 'var(--accent)',
                          }}
                          className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium max-w-[210px]"
                        >
                          <span className="truncate">{mp.title}</span>
                          <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                <p style={{ color: 'var(--text-secondary)' }} className="text-xs leading-relaxed">
                  {plan.communityCleanAir.neighbourChallenge}
                </p>

                <button
                  type="button"
                  onClick={() =>
                    handleShareAlert(
                      plan.communityCleanAir.shareAlertText ||
                        `Usiru AI (${currentLocation.name}): AQI ${telemetry.current.aqi}. ${ui.sections.safestLabel}: ${telemetry.safestWindow.hourLabel}.`,
                    )
                  }
                  style={{
                    backgroundColor: 'var(--accent)',
                    color: 'var(--accent-fg)',
                  }}
                  className="w-full min-h-[44px] flex items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold transition-transform active:scale-[0.98]"
                >
                  <Share2 className="w-4 h-4" />
                  <span>{shareFeedback || ui.sections.shareGroupAlert}</span>
                </button>
              </article>
            );
          })()}
        </div>
      )}
    </section>
  );
};
