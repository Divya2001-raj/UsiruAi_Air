import React, { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'full';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'compact' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        style={{
          backgroundColor: 'var(--accent)',
          color: 'var(--accent-fg)',
        }}
        className={
          variant === 'full'
            ? 'w-full min-h-[44px] flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-transform active:scale-[0.98] whitespace-nowrap'
            : 'min-h-[36px] inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-transform active:scale-[0.97] whitespace-nowrap shrink-0'
        }
      >
        <Download className="w-3.5 h-3.5" />
        <span>Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          style={{
            borderColor: 'var(--border-strong)',
            color: 'var(--text-primary)',
            backgroundColor: 'var(--bg-card-subtle)',
          }}
          className={
            variant === 'full'
              ? 'w-full min-h-[44px] flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold whitespace-nowrap'
              : 'min-h-[36px] inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0'
          }
        >
          <Download className="w-3.5 h-3.5" />
          <span>Add to Home</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <div
              style={{
                backgroundColor: 'var(--bg-card)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
              className="w-full max-w-sm rounded-3xl border p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold font-display">Install Usiru AI on iOS</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full"
                  aria-label="Close install instructions"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol
                style={{ color: 'var(--text-secondary)' }}
                className="mt-3 space-y-2.5 text-sm leading-relaxed"
              >
                <li className="flex items-start gap-2">
                  <span className="font-mono-tabular font-bold">1.</span>
                  <span>
                    Tap the <Share className="inline w-4 h-4 mx-0.5 align-text-bottom" />{' '}
                    <strong>Share</strong> button in Safari.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-mono-tabular font-bold">2.</span>
                  <span>
                    Scroll down and tap <strong>Add to Home Screen</strong>.
                  </span>
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                style={{
                  backgroundColor: 'var(--accent)',
                  color: 'var(--accent-fg)',
                }}
                className="mt-5 w-full min-h-[44px] rounded-xl text-sm font-semibold"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  // Subtle helper in theme drawer when browser hasn't fired beforeinstallprompt yet
  if (variant === 'full') {
    return (
      <div
        style={{
          backgroundColor: 'var(--bg-card-subtle)',
          borderColor: 'var(--border-subtle)',
          color: 'var(--text-secondary)',
        }}
        className="rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed"
      >
        <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
          Android PWA Ready:
        </span>{' '}
        Open your browser menu (⋮) and tap <strong>Install app</strong> or{' '}
        <strong>Add to Home screen</strong>.
      </div>
    );
  }

  return null;
};
