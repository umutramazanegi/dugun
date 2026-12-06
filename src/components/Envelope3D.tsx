import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Music2, Play } from 'lucide-react';
import type { Theme } from '../data/themes';

interface Props {
  theme: Theme;
  couple: string;
  dateText: string;
  typeLabel: string;
  guestName: string;
  invitationText?: string | null;
  /** Called synchronously inside the user gesture so audio may auto-play. */
  onActivate?: () => void;
  /** Called once the 3D sequence has finished. */
  onComplete: () => void;
}

export const ENVELOPE_TIMING = { seal: 480, flap: 1150, reveal: 2200 };

/**
 * Luxury 3D envelope with a wax seal.
 *
 * The envelope is built from depth layers (back → card → pocket → flap → seal)
 * inside a preserve-3d context, so the flap really folds behind the card rather
 * than faking it with opacity. Every layer except the seal and the button is
 * pointer-events:none, which is what made the old "Zarfı Aç" feel dead.
 */
export function Envelope3D({
  theme,
  couple,
  dateText,
  typeLabel,
  guestName,
  invitationText,
  onActivate,
  onComplete,
}: Props) {
  const [opening, setOpening] = useState(false);
  const [burst, setBurst] = useState(false);
  const lock = useRef(false);

  const activate = useCallback(() => {
    // One tap must open the envelope exactly once: touch + click can both fire.
    if (lock.current) return;
    lock.current = true;
    setOpening(true);
    setBurst(true);
    onActivate?.();
    window.setTimeout(() => setBurst(false), 2600);
    window.setTimeout(() => onComplete(), ENVELOPE_TIMING.reveal);
  }, [onActivate, onComplete]);

  const handleTouch = useCallback(
    (event: React.TouchEvent) => {
      event.preventDefault();
      activate();
    },
    [activate],
  );

  // Deterministic sparkle layout: the same envelope shimmers the same way.
  const sparks = useMemo(
    () =>
      Array.from({ length: 26 }, (_, i) => ({
        left: (i * 37 + 11) % 100,
        delay: ((i * 7) % 9) * 0.07,
        duration: 1.5 + ((i * 3) % 5) * 0.24,
        size: 4 + ((i * 5) % 4) * 2,
        color: i % 3 === 0 ? '#e5c67a' : i % 3 === 1 ? '#f7ecd6' : theme.colors.accent,
      })),
    [theme.colors.accent],
  );

  const initials = useMemo(() => {
    const parts = couple.split('&').map((p) => p.trim()).filter(Boolean);
    if (parts.length >= 2) return `${parts[0][0] ?? ''} & ${parts[1][0] ?? ''}`;
    return couple.slice(0, 1) || 'P';
  }, [couple]);

  const paper = `linear-gradient(160deg, ${theme.colors.surface} 0%, ${theme.colors.bg} 58%, ${theme.colors.accentSoft} 100%)`;
  const flapPaper = `linear-gradient(180deg, ${theme.colors.accentSoft} 0%, ${theme.colors.bg} 55%, ${theme.colors.surface} 100%)`;

  return (
    <div className={`env-stage ${opening ? 'is-opening' : ''}`} style={{ background: theme.colors.bg }}>
      {/* Soft studio light so the envelope sits in a scene, not on a flat page */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(ellipse at 50% 32%, ${theme.colors.surface} 0%, ${theme.colors.bg} 60%, ${theme.colors.ink}26 100%)`,
        }}
      />

      {burst && (
        <div className="pointer-events-none fixed inset-0 z-40 overflow-hidden">
          {sparks.map((s, i) => (
            <span
              key={i}
              className="env-spark"
              style={{
                left: `${s.left}%`,
                width: s.size,
                height: s.size,
                background: s.color,
                animationDelay: `${s.delay}s`,
                animationDuration: `${s.duration}s`,
              }}
            />
          ))}
        </div>
      )}

      <div className="relative z-10 flex min-h-screen flex-col items-center justify-center px-5 py-10">
        <div className="env-scene">
          <div
            className="env-body"
            style={{ background: paper, borderColor: theme.colors.line }}
            onClick={activate}
            onTouchEnd={handleTouch}
            role="button"
            tabIndex={0}
            aria-label="Zarfı aç"
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                activate();
              }
            }}
          >
            <div className="env-back" style={{ background: paper }} />

            {/* Card that slides out of the pocket */}
            <div className="env-card" style={{ background: theme.colors.surface, borderColor: theme.colors.line }}>
              <p className="env-card-label" style={{ color: theme.colors.muted }}>{typeLabel}</p>
              <p className="env-card-names" style={{ fontFamily: theme.fonts.display, color: theme.colors.ink }}>
                {couple}
              </p>
              <span className="env-card-line" style={{ background: theme.colors.accent }} />
              <p className="env-card-date" style={{ color: theme.colors.muted }}>{dateText}</p>
            </div>

            {/* Front pocket hides the card until it rises */}
            <div className="env-pocket" style={{ background: paper, borderColor: theme.colors.line }}>
              <div className="env-fold" style={{ color: theme.colors.line }} />
              <p className="env-front-label" style={{ color: theme.colors.muted }}>Özel Davetiye</p>
              <p className="env-front-guest" style={{ fontFamily: theme.fonts.display, color: theme.colors.ink }}>
                {guestName ? `Sayın ${guestName}` : 'Sizleri aramızda görmekten mutluluk duyarız'}
              </p>
            </div>

            {/* Top flap folds up and behind the card */}
            <div className="env-flap">
              <div
                className="env-flap-shape"
                style={{ background: flapPaper, border: `1px solid ${theme.colors.line}`, borderBottom: 0 }}
              >
                <div className="env-flap-shade" />
              </div>
            </div>

            {/* Wax seal */}
            <button
              type="button"
              className="env-seal"
              aria-label="Zarfı aç"
              onClick={(e) => {
                e.stopPropagation();
                activate();
              }}
              onTouchEnd={(e) => {
                e.preventDefault();
                e.stopPropagation();
                activate();
              }}
            >
              <span
                className="env-seal-face"
                style={{
                  background: `radial-gradient(circle at 34% 28%, ${theme.colors.accentSoft} 0%, ${theme.colors.accent} 46%, ${theme.colors.ink} 100%)`,
                }}
              >
                <span className="env-seal-initials" style={{ color: theme.colors.surface }}>{initials}</span>
              </span>
            </button>
          </div>
        </div>

        <button
          type="button"
          className="env-open-btn"
          onClick={activate}
          onTouchEnd={handleTouch}
          aria-label="Zarfı aç"
          style={{
            background: `${theme.colors.surface}e6`,
            borderColor: theme.colors.line,
            color: theme.colors.ink,
          }}
        >
          <Play className="h-3.5 w-3.5" />
          Zarfı Aç
        </button>

        <p className="env-hint" style={{ color: theme.colors.ink }}>
          {invitationText || 'Davetiyeniz sizi bekliyor'}
        </p>

        <Music2 className="env-hint-icon" style={{ color: theme.colors.ink }} aria-hidden="true" />
      </div>
    </div>
  );
}
