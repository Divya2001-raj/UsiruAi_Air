import React from 'react';
import { Check, Moon, Sun, X } from 'lucide-react';
import { THEME_PRESETS } from '../lib/aqiUtils';
import type { ColorMode, ThemeId } from '../types/usiru';
import { PWAInstallButton } from './PWAInstallButton';

interface ThemeSwitcherSheetProps {
  open: boolean;
  onClose: () => void;
  theme: ThemeId;
  mode: ColorMode;
  onSelectTheme: (theme: ThemeId) => void;
  onToggleMode: (mode: ColorMode) => void;
}

export const ThemeSwitcherSheet: React.FC<ThemeSwitcherSheetProps> = ({
  open,
  onClose,
  theme,
  mode,
  onSelectTheme,
  onToggleMode,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-subtle)',
          color: 'var(--text-primary)',
        }}
        className="w-full max-w-md rounded-t-3xl border-t px-5 pt-3 pb-7 shadow-2xl"
      >
        {/* Drag handle */}
        <div
          style={{ backgroundColor: 'var(--border-strong)' }}
          className="mx-auto mb-4 h-1.5 w-10 rounded-full"
        />

        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-bold font-display">Appearance & Themes</h2>
            <p style={{ color: 'var(--text-muted)' }} className="text-xs mt-0.5">
              5 curated color palettes with Light & Dark modes
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{ backgroundColor: 'var(--bg-card-subtle)', color: 'var(--text-secondary)' }}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full"
            aria-label="Close appearance settings"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Light / Dark Segmented Control */}
        <div
          style={{
            backgroundColor: 'var(--bg-card-subtle)',
            borderColor: 'var(--border-subtle)',
          }}
          className="grid grid-cols-2 gap-1.5 rounded-2xl border p-1 mb-4"
        >
          <button
            type="button"
            onClick={() => onToggleMode('light')}
            style={
              mode === 'light'
                ? {
                    backgroundColor: 'var(--bg-card)',
                    color: 'var(--text-primary)',
                  }
                : { color: 'var(--text-muted)' }
            }
            className={`min-h-[44px] flex items-center justify-center gap-2 rounded-xl text-xs font-semibold transition-all ${
              mode === 'light' ? 'shadow-sm' : ''
            }`}
          >
            <Sun className="w-4 h-4" />
            <span>Light Mode</span>
          </button>
          <button
            type="button"
            onClick={() => onToggleMode('dark')}
            style={
              mode === 'dark'
                ? {
                    backgroundColor: 'var(--bg-card)',
                    color: 'var(--text-primary)',
                  }
                : { color: 'var(--text-muted)' }
            }
            className={`min-h-[44px] flex items-center justify-center gap-2 rounded-xl text-xs font-semibold transition-all ${
              mode === 'dark' ? 'shadow-sm' : ''
            }`}
          >
            <Moon className="w-4 h-4" />
            <span>Dark Mode</span>
          </button>
        </div>

        {/* 5 Theme Presets */}
        <div className="space-y-2 mb-5">
          {THEME_PRESETS.map((preset) => {
            const active = preset.id === theme;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectTheme(preset.id)}
                style={{
                  backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-card-subtle)',
                  borderColor: active ? 'var(--accent)' : 'var(--border-subtle)',
                }}
                className="w-full min-h-[54px] flex items-center justify-between rounded-2xl border px-3.5 py-2.5 text-left transition-all active:scale-[0.99]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex items-center -space-x-1.5 shrink-0">
                    <span
                      style={{ backgroundColor: preset.darkSwatch }}
                      className="w-5 h-5 rounded-full ring-2 ring-white/20"
                    />
                    <span
                      style={{ backgroundColor: preset.lightSwatch }}
                      className="w-5 h-5 rounded-full ring-2 ring-black/15"
                    />
                    <span
                      style={{ backgroundColor: preset.accentSwatch }}
                      className="w-5 h-5 rounded-full ring-2 ring-white/25"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold truncate">{preset.name}</div>
                    <div style={{ color: 'var(--text-muted)' }} className="text-xs truncate">
                      {preset.tagline}
                    </div>
                  </div>
                </div>
                {active && (
                  <span
                    style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
                    className="w-6 h-6 rounded-full flex items-center justify-center shrink-0"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* PWA Install Prompt */}
        <PWAInstallButton variant="full" />
      </div>
    </div>
  );
};
