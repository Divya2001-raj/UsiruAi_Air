import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2, Mic, MicOff, PhoneOff, Radio, Volume2, X } from 'lucide-react';
import { getTrafficMeta, getTrafficStatus } from '../lib/aqiUtils';
import { getLanguageOption, t } from '../lib/i18n';
import type { GearItem, LanguageCode, RoleId, TelemetryData, UserLocation } from '../types/usiru';
import { TrafficLightBadge } from './TrafficLightBadge';

interface LiveVoiceModalProps {
  open: boolean;
  onClose: () => void;
  location: UserLocation;
  telemetry: TelemetryData;
  activeRoles: RoleId[];
  asthmaCareNote: string;
  gearItems: GearItem[];
  language: LanguageCode;
}

interface TranscriptLine {
  id: number;
  speaker: 'you' | 'usiru';
  text: string;
}

// Convert Float32 microphone samples (-1..1) into raw 16-bit little-endian PCM base64
function float32ToPcm16Base64(float32: Float32Array): string {
  const buffer = new ArrayBuffer(float32.length * 2);
  const view = new DataView(buffer);
  for (let i = 0; i < float32.length; i++) {
    const s = Math.max(-1, Math.min(1, float32[i]));
    view.setInt16(i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

// Decode raw 24kHz 16-bit LE PCM base64 from Gemini Live into Float32Array
function pcm16Base64ToFloat32(base64: string): Float32Array<ArrayBuffer> {
  const binary = atob(base64);
  const byteLen = binary.length;
  const bytes = new Uint8Array(byteLen);
  for (let i = 0; i < byteLen; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const view = new DataView(bytes.buffer);
  const sampleCount = Math.floor(byteLen / 2);
  const float32 = new Float32Array(new ArrayBuffer(sampleCount * 4));
  for (let i = 0; i < sampleCount; i++) {
    float32[i] = view.getInt16(i * 2, true) / 32768;
  }
  return float32;
}

export const LiveVoiceModal: React.FC<LiveVoiceModalProps> = ({
  open,
  onClose,
  location,
  telemetry,
  activeRoles,
  asthmaCareNote,
  gearItems,
  language,
}) => {
  const ui = t(language);
  const langOpt = getLanguageOption(language);
  const [status, setStatus] = useState<'connecting' | 'live' | 'error'>('connecting');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [aiSpeaking, setAiSpeaking] = useState(false);
  const [transcript, setTranscript] = useState<TranscriptLine[]>([]);

  // Refs prevent stale closures inside ScriptProcessor & WebSocket handlers
  const wsRef = useRef<WebSocket | null>(null);
  const isMutedRef = useRef(false);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const activeSourcesRef = useRef<AudioBufferSourceNode[]>([]);
  const lineCounterRef = useRef<number>(1);

  const aqiStatus = getTrafficStatus(telemetry.current.aqi);
  const statusMeta = getTrafficMeta(aqiStatus);

  const stopPlaybackQueue = useCallback(() => {
    activeSourcesRef.current.forEach((src) => {
      try {
        src.stop();
      } catch {
        // ignore already-stopped sources
      }
    });
    activeSourcesRef.current = [];
    if (outputCtxRef.current) {
      nextStartTimeRef.current = outputCtxRef.current.currentTime;
    }
    setAiSpeaking(false);
  }, []);

  const schedulePcmChunk = useCallback((base64Audio: string) => {
    const outCtx = outputCtxRef.current;
    if (!outCtx) return;

    if (outCtx.state === 'suspended') {
      void outCtx.resume();
    }

    const samples = pcm16Base64ToFloat32(base64Audio);
    const audioBuffer = outCtx.createBuffer(1, samples.length, 24000);
    audioBuffer.copyToChannel(samples, 0);

    const source = outCtx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(outCtx.destination);

    const now = outCtx.currentTime;
    if (nextStartTimeRef.current < now) {
      nextStartTimeRef.current = now + 0.02;
    }
    source.start(nextStartTimeRef.current);
    nextStartTimeRef.current += audioBuffer.duration;

    activeSourcesRef.current.push(source);
    setAiSpeaking(true);

    source.onended = () => {
      activeSourcesRef.current = activeSourcesRef.current.filter((s) => s !== source);
      if (activeSourcesRef.current.length === 0) {
        setAiSpeaking(false);
      }
    };
  }, []);

  const cleanupSession = useCallback(() => {
    stopPlaybackQueue();

    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current.onaudioprocess = null;
      processorRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    if (inputCtxRef.current) {
      void inputCtxRef.current.close();
      inputCtxRef.current = null;
    }
    if (outputCtxRef.current) {
      void outputCtxRef.current.close();
      outputCtxRef.current = null;
    }
    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // ignore
      }
      wsRef.current = null;
    }
  }, [stopPlaybackQueue]);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  useEffect(() => {
    if (!open) {
      cleanupSession();
      return;
    }

    let cancelled = false;
    setStatus('connecting');
    setErrorMsg(null);
    setTranscript([]);
    setIsMuted(false);
    isMutedRef.current = false;

    const startLiveCompanion = async () => {
      try {
        // 1. Acquire microphone permission & initialize 16kHz input + 24kHz output AudioContexts
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        mediaStreamRef.current = stream;

        const inputCtx = new AudioContext({ sampleRate: 16000 });
        const outputCtx = new AudioContext({ sampleRate: 24000 });
        inputCtxRef.current = inputCtx;
        outputCtxRef.current = outputCtx;
        nextStartTimeRef.current = outputCtx.currentTime;

        // 2. Connect WebSocket to server Gemini 3.8 Live bridge
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const ws = new WebSocket(`${protocol}//${window.location.host}/api/live-voice`);
        wsRef.current = ws;

        ws.onopen = () => {
          const activeGearText = gearItems
            .filter((g) => g.active)
            .map((g) => `${g.label} (${g.reason})`)
            .join('; ');

          ws.send(
            JSON.stringify({
              type: 'setup',
              context: {
                locationName: location.name,
                aqi: telemetry.current.aqi,
                status: aqiStatus,
                temp: telemetry.current.temperature,
                rainProb: telemetry.current.precipitationProbability,
                uvIndex: telemetry.current.uvIndex,
                windSpeed: telemetry.current.windSpeed,
                safestWindow: `${telemetry.safestWindow.hourLabel} (AQI ${telemetry.safestWindow.aqi})`,
                activeRoles,
                asthmaCareNote: activeRoles.includes('asthma') ? asthmaCareNote : '',
                gearSummary: activeGearText || 'No special smog or rain gear required right now',
                languageCode: langOpt.code,
                languageName: langOpt.englishName,
                languageNative: langOpt.nativeName,
              },
            }),
          );
        };

        ws.onmessage = (event) => {
          const msg = JSON.parse(event.data) as {
            type?: string;
            audio?: string;
            text?: string;
            message?: string;
          };

          if (msg.type === 'ready') {
            setStatus('live');
            // Wire 16kHz microphone capture once Gemini Live session is ready
            const source = inputCtx.createMediaStreamSource(stream);
            const processor = inputCtx.createScriptProcessor(4096, 1, 1);
            processorRef.current = processor;

            processor.onaudioprocess = (e) => {
              if (isMutedRef.current) return;
              if (ws.readyState !== WebSocket.OPEN) return;
              const pcmBase64 = float32ToPcm16Base64(e.inputBuffer.getChannelData(0));
              ws.send(JSON.stringify({ type: 'audio', audio: pcmBase64 }));
            };

            source.connect(processor);
            processor.connect(inputCtx.destination);
            return;
          }

          if (msg.type === 'audio' && msg.audio) {
            schedulePcmChunk(msg.audio);
            return;
          }

          if (msg.type === 'interrupted') {
            stopPlaybackQueue();
            return;
          }

          if (msg.type === 'inputTranscript' && msg.text) {
            const chunk = msg.text;
            setTranscript((prev) => {
              const last = prev[prev.length - 1];
              if (last && last.speaker === 'you') {
                return [...prev.slice(0, -1), { ...last, text: `${last.text}${chunk}` }];
              }
              return [...prev.slice(-6), { id: lineCounterRef.current++, speaker: 'you', text: chunk }];
            });
            return;
          }

          if (msg.type === 'outputTranscript' && msg.text) {
            const chunk = msg.text;
            setTranscript((prev) => {
              const last = prev[prev.length - 1];
              if (last && last.speaker === 'usiru') {
                return [...prev.slice(0, -1), { ...last, text: `${last.text}${chunk}` }];
              }
              return [
                ...prev.slice(-6),
                { id: lineCounterRef.current++, speaker: 'usiru', text: chunk },
              ];
            });
            return;
          }

          if (msg.type === 'error') {
            setStatus('error');
            setErrorMsg(msg.message || 'Voice companion disconnected.');
          }
        };

        ws.onerror = () => {
          if (!cancelled) {
            setStatus('error');
            setErrorMsg('Could not reach the Gemini Live voice bridge.');
          }
        };
      } catch (err) {
        if (!cancelled) {
          setStatus('error');
          setErrorMsg(
            err instanceof Error
              ? err.message
              : 'Microphone permission is required for hands-free voice mode.',
          );
        }
      }
    };

    void startLiveCompanion();

    return () => {
      cancelled = true;
      cleanupSession();
    };
  }, [
    open,
    location.name,
    telemetry,
    aqiStatus,
    activeRoles,
    asthmaCareNote,
    gearItems,
    langOpt.code,
    langOpt.englishName,
    langOpt.nativeName,
    cleanupSession,
    schedulePcmChunk,
    stopPlaybackQueue,
  ]);

  const sendQuickVoiceQuestion = (question: string) => {
    if (wsRef.current?.readyState !== WebSocket.OPEN) return;
    setTranscript((prev) => [
      ...prev.slice(-6),
      { id: lineCounterRef.current++, speaker: 'you', text: question },
    ]);
    wsRef.current.send(JSON.stringify({ type: 'text', text: question }));
  };

  if (!open) return null;

  const activeGear = gearItems.filter((g) => g.active);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: statusMeta.borderColor,
          color: 'var(--text-primary)',
        }}
        className="w-full max-w-md max-h-[90vh] flex flex-col rounded-t-3xl border-t-2 px-5 pt-3 pb-7 shadow-2xl"
      >
        <div
          style={{ backgroundColor: 'var(--border-strong)' }}
          className="mx-auto mb-3.5 h-1.5 w-10 rounded-full shrink-0"
        />

        {/* Header */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 min-w-0">
            <Radio
              className={`w-4 h-4 shrink-0 ${status === 'live' ? 'animate-pulse' : ''}`}
              style={{ color: status === 'live' ? 'var(--tl-safe)' : 'var(--accent)' }}
            />
            <div className="min-w-0">
              <h2 className="text-base font-bold font-display truncate">
                {ui.voice.title}
              </h2>
              <p style={{ color: 'var(--text-muted)' }} className="text-[11px] truncate">
                {langOpt.nativeName} ({langOpt.code}) · {location.name}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            style={{ backgroundColor: 'var(--bg-card-subtle)', color: 'var(--text-secondary)' }}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full shrink-0"
            aria-label="Close live voice companion"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* High-Contrast Glanceable Traffic-Light Gear Bar for Drivers & Seniors */}
        <div
          style={{
            backgroundColor: statusMeta.softBg,
            borderColor: statusMeta.borderColor,
          }}
          className="rounded-2xl border-[1.5px] p-3 mb-3.5"
        >
          <div className="flex items-center justify-between gap-2">
            <TrafficLightBadge status={aqiStatus} aqi={telemetry.current.aqi} language={language} />
            <span className="text-xs font-mono-tabular font-bold">
              {Math.round(telemetry.current.temperature)}°C · {telemetry.current.precipitationProbability}% Rain
            </span>
          </div>

          <div className="mt-2.5 flex items-center gap-2 flex-wrap">
            {activeGear.length > 0 ? (
              activeGear.map((g) => {
                const localizedLabel =
                  g.id === 'mask'
                    ? ui.gear.mask
                    : g.id === 'umbrella'
                      ? ui.gear.umbrella
                      : g.id === 'veil'
                        ? ui.gear.veil
                        : g.id === 'cap'
                          ? ui.gear.cap
                          : g.label;
                return (
                  <span
                    key={g.id}
                    style={{
                      backgroundColor: 'var(--bg-card)',
                      borderColor: 'var(--border-subtle)',
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs font-bold"
                  >
                    <span className={`text-base ${g.animationClass}`}>{g.emoji}</span>
                    <span>{localizedLabel}</span>
                  </span>
                );
              })
            ) : (
              <span style={{ color: 'var(--text-secondary)' }} className="text-xs font-medium">
                🌿 {ui.traffic.SAFE.description}
              </span>
            )}
          </div>
        </div>

        {/* Live Voice Wave / State Indicator */}
        <div
          style={{
            backgroundColor: 'var(--bg-card-subtle)',
            borderColor: 'var(--border-subtle)',
          }}
          className="rounded-2xl border p-4 mb-3 flex flex-col items-center text-center"
        >
          {status === 'connecting' && (
            <>
              <Loader2 className="w-7 h-7 animate-spin mb-2" style={{ color: 'var(--accent)' }} />
              <div className="text-sm font-bold font-display">{ui.voice.connecting}</div>
              <p style={{ color: 'var(--text-muted)' }} className="text-xs mt-0.5">
                {langOpt.nativeName} · {langOpt.code}
              </p>
            </>
          )}

          {status === 'live' && (
            <>
              <div
                style={{
                  backgroundColor: aiSpeaking
                    ? 'var(--tl-safe-soft)'
                    : isMuted
                      ? 'var(--bg-card)'
                      : 'var(--accent-soft)',
                  borderColor: aiSpeaking ? 'var(--tl-safe)' : 'var(--border-strong)',
                }}
                className="w-16 h-16 rounded-full border-2 flex items-center justify-center mb-2.5 transition-all"
              >
                {aiSpeaking ? (
                  <Volume2 className="w-7 h-7 animate-pulse" style={{ color: 'var(--tl-safe)' }} />
                ) : isMuted ? (
                  <MicOff className="w-7 h-7" style={{ color: 'var(--text-muted)' }} />
                ) : (
                  <Mic className="w-7 h-7 animate-pulse" style={{ color: 'var(--accent)' }} />
                )}
              </div>
              <div className="text-sm font-bold font-display">
                {aiSpeaking
                  ? ui.voice.speaking
                  : isMuted
                    ? ui.voice.muted
                    : ui.voice.listening}
              </div>
              <p style={{ color: 'var(--text-muted)' }} className="text-xs mt-0.5">
                &ldquo;{ui.voice.quickPrompt}&rdquo;
              </p>
            </>
          )}

          {status === 'error' && (
            <div className="text-xs text-red-400 leading-relaxed py-2">
              {errorMsg || 'Unable to connect Live Voice right now.'}
            </div>
          )}
        </div>

        {/* Live Captions */}
        {transcript.length > 0 && (
          <div
            style={{
              backgroundColor: 'var(--bg-input)',
              borderColor: 'var(--border-subtle)',
            }}
            className="rounded-2xl border p-3 mb-3 max-h-36 overflow-y-auto space-y-2 text-xs"
          >
            {transcript.map((line) => (
              <div key={line.id} className="leading-relaxed">
                <span
                  style={{
                    color: line.speaker === 'usiru' ? 'var(--tl-safe)' : 'var(--text-muted)',
                  }}
                  className="font-bold mr-1.5"
                >
                  {line.speaker === 'usiru' ? 'Usiru AI:' : 'You:'}
                </span>
                <span style={{ color: 'var(--text-primary)' }}>{line.text}</span>
              </div>
            ))}
          </div>
        )}

        {/* Quick 1-Tap Prompt for Testing While Driving/Demo */}
        {status === 'live' && (
          <button
            type="button"
            onClick={() => sendQuickVoiceQuestion(ui.voice.quickPrompt)}
            style={{
              backgroundColor: 'var(--bg-card-subtle)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-secondary)',
            }}
            className="w-full min-h-[42px] rounded-xl border px-3 py-2 text-xs font-medium mb-3.5 text-center truncate"
          >
            &ldquo;{ui.voice.quickPrompt}&rdquo;
          </button>
        )}

        {/* Large Thumb-Zone Controls */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={status !== 'live'}
            onClick={() => setIsMuted((m) => !m)}
            style={{
              backgroundColor: isMuted ? 'var(--tl-caution-soft)' : 'var(--bg-card-subtle)',
              borderColor: isMuted ? 'var(--tl-caution)' : 'var(--border-strong)',
              color: isMuted ? 'var(--tl-caution)' : 'var(--text-primary)',
            }}
            className="min-h-[52px] flex items-center justify-center gap-2 rounded-2xl border text-sm font-bold disabled:opacity-40"
          >
            {isMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            <span>{isMuted ? ui.voice.unmute : ui.voice.mute}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            style={{
              backgroundColor: 'var(--tl-severe)',
              color: '#FFFFFF',
            }}
            className="min-h-[52px] flex items-center justify-center gap-2 rounded-2xl text-sm font-bold shadow-sm"
          >
            <PhoneOff className="w-4 h-4" />
            <span>{ui.voice.endVoice}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
