import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  MousePointerClick,
  Music,
  RotateCcw,
  Sliders,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { Language } from '../types/games';
import {
  computeAudioPopoverPosition,
  type PopoverPositionResult,
} from '../utils/audioPopoverPosition';
import {
  soundEngine,
  type AudioChannel,
  type AudioMixerState,
} from '../utils/soundEngine';

interface AudioMixerControlProps {
  lang: Language;
  compact?: boolean;
  align?: 'left' | 'right';
}

const MOBILE_SHEET_BREAKPOINT = 640;

export function AudioMixerControl({
  lang,
  compact = false,
  align = 'right',
}: AudioMixerControlProps) {
  const [open, setOpen] = useState(false);
  const [mixer, setMixer] = useState<AudioMixerState>(() => soundEngine.getState());
  const [isMobileSheet, setIsMobileSheet] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < MOBILE_SHEET_BREAKPOINT : false
  );
  const [popoverPos, setPopoverPos] = useState<PopoverPositionResult | null>(null);

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return soundEngine.subscribe((next) => setMixer(next));
  }, []);

  const updateLayout = useCallback(() => {
    if (typeof window === 'undefined') return;
    const mobile = window.innerWidth < MOBILE_SHEET_BREAKPOINT;
    setIsMobileSheet(mobile);

    if (!mobile && triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();
      const measuredHeight = panelRef.current?.offsetHeight || 368;
      setPopoverPos(
        computeAudioPopoverPosition({
          trigger: {
            top: rect.top,
            bottom: rect.bottom,
            left: rect.left,
            right: rect.right,
            width: rect.width,
            height: rect.height,
          },
          viewportWidth: window.innerWidth,
          viewportHeight: window.innerHeight,
          panelWidth: 320,
          panelHeight: measuredHeight,
          align,
        })
      );
    }
  }, [align]);

  useEffect(() => {
    if (!open) return;
    updateLayout();

    const rafId = window.requestAnimationFrame(updateLayout);
    window.addEventListener('resize', updateLayout);
    window.addEventListener('scroll', updateLayout, true);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', updateLayout);
      window.removeEventListener('scroll', updateLayout, true);
    };
  }, [open, updateLayout]);

  // Lock background page scroll while mobile bottom sheet is open
  useEffect(() => {
    if (!open || !isMobileSheet || typeof document === 'undefined') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open, isMobileSheet]);

  // Close on outside click (desktop) or Escape (desktop & mobile)
  useEffect(() => {
    if (!open) return;
    const onOutsidePointerDown = (event: MouseEvent) => {
      if (isMobileSheet) return;
      const target = event.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        panelRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };
    const onEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutsidePointerDown);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutsidePointerDown);
      document.removeEventListener('keydown', onEsc);
    };
  }, [open, isMobileSheet]);

  const channels: {
    key: AudioChannel;
    labelId: string;
    labelEn: string;
    descId: string;
    descEn: string;
    icon: typeof Volume2;
    onTest?: () => void;
  }[] = [
    {
      key: 'master',
      labelId: 'Volume Utama (Master)',
      labelEn: 'Master Volume',
      descId: 'Kontrol semua suara sekaligus',
      descEn: 'Controls all audio channels',
      icon: Volume2,
    },
    {
      key: 'bgm',
      labelId: 'Backsound / Musik Latar',
      labelEn: 'Background Music (BGM)',
      descId: 'Musik latar otomatis per genre',
      descEn: 'Genre-adaptive background loop',
      icon: Music,
      onTest: () => {
        soundEngine.unlock();
        soundEngine.playTone(440, 0.2, 'sine', 0.08, 'bgm');
      },
    },
    {
      key: 'sfx',
      labelId: 'Efek Aksi & Animasi (SFX)',
      labelEn: 'Action & Animation SFX',
      descId: 'Skor, animasi, tabrakan, menang',
      descEn: 'Scores, animations, hits, victory',
      icon: Sparkles,
      onTest: () => {
        soundEngine.unlock();
        soundEngine.playSuccess();
      },
    },
    {
      key: 'ui',
      labelId: 'Suara Klik Tombol (UI)',
      labelEn: 'Button Click SFX (UI)',
      descId: 'Klik tombol, tab, & menu',
      descEn: 'Buttons, tabs, and menu clicks',
      icon: MousePointerClick,
      onTest: () => {
        soundEngine.unlock();
        soundEngine.playClick();
      },
    },
  ];

  const allSilent =
    mixer.muted.master ||
    (mixer.muted.bgm && mixer.muted.sfx && mixer.muted.ui);

  const mixerBody = (
    <>
      {isMobileSheet && (
        <div
          aria-hidden="true"
          className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-600 mx-auto mb-3"
        />
      )}

      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100 dark:border-[#1E232F]">
        <div className="min-w-0">
          <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white truncate">
            {lang === 'id' ? 'Pengaturan Audio' : 'Audio Mixer'}
          </h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {lang === 'id'
              ? 'Atur volume & mute/unmute per jenis suara'
              : 'Adjust volume & mute each sound channel'}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              soundEngine.resetMixer();
              soundEngine.playClick();
            }}
            aria-label={lang === 'id' ? 'Reset pengaturan audio' : 'Reset audio mixer'}
            title={lang === 'id' ? 'Reset Default' : 'Reset Default'}
            className="min-w-[36px] min-h-[36px] sm:min-w-[30px] sm:min-h-[30px] inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-[#2A3040] text-slate-600 dark:text-slate-300 hover:border-blue-500 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            data-testid="audio-mixer-close"
            onClick={() => setOpen(false)}
            aria-label={lang === 'id' ? 'Tutup pengaturan audio' : 'Close audio mixer'}
            className="min-w-[36px] min-h-[36px] sm:min-w-[30px] sm:min-h-[30px] inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-[#2A3040] text-slate-600 dark:text-slate-300 hover:border-blue-500 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="space-y-3.5 pt-1">
        {channels.map((ch) => {
          const Icon = ch.icon;
          const isMuted = mixer.muted[ch.key];
          const pct = Math.round(mixer.volumes[ch.key] * 100);
          const effectivelyOff =
            isMuted || (ch.key !== 'master' && mixer.muted.master) || pct === 0;

          return (
            <div key={ch.key} className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    data-testid={`audio-mute-${ch.key}`}
                    aria-pressed={isMuted}
                    aria-label={`${isMuted ? 'Unmute' : 'Mute'} ${ch.labelEn}`}
                    onClick={() => {
                      soundEngine.unlock();
                      const nextMuted = soundEngine.toggleMute(ch.key);
                      if (!nextMuted && ch.onTest) {
                        ch.onTest();
                      }
                    }}
                    className={`min-w-[44px] min-h-[44px] sm:min-w-[30px] sm:min-h-[30px] sm:w-7.5 sm:h-7.5 rounded-lg border inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                      isMuted
                        ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800 text-rose-600 dark:text-rose-400'
                        : 'bg-slate-50 dark:bg-[#171B24] border-slate-200 dark:border-[#2A3040] text-slate-700 dark:text-slate-200 hover:border-blue-500'
                    }`}
                  >
                    {isMuted ? (
                      <VolumeX className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                    ) : (
                      <Icon className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                    )}
                  </button>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                      {lang === 'id' ? ch.labelId : ch.labelEn}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {lang === 'id' ? ch.descId : ch.descEn}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {ch.onTest && (
                    <button
                      type="button"
                      onClick={ch.onTest}
                      disabled={effectivelyOff}
                      className="min-h-[32px] sm:min-h-[24px] px-2.5 sm:px-2 py-0.5 rounded-md border border-slate-200 dark:border-[#2A3040] text-[11px] sm:text-[10px] font-semibold text-slate-600 dark:text-slate-300 hover:border-blue-500 disabled:opacity-40 cursor-pointer"
                    >
                      {lang === 'id' ? 'Tes' : 'Test'}
                    </button>
                  )}
                  <span className="font-mono text-xs font-semibold tabular-nums text-slate-700 dark:text-slate-200 w-10 text-right">
                    {isMuted ? 'MUTE' : `${pct}%`}
                  </span>
                </div>
              </div>

              <input
                type="range"
                min={0}
                max={100}
                step={5}
                aria-label={`${lang === 'id' ? ch.labelId : ch.labelEn} slider`}
                data-testid={`audio-slider-${ch.key}`}
                value={pct}
                onChange={(e) => {
                  soundEngine.unlock();
                  soundEngine.setChannelVolume(ch.key, Number(e.target.value) / 100);
                }}
                className="w-full h-2 sm:h-1.5 rounded-lg accent-blue-600 cursor-pointer"
              />
            </div>
          );
        })}
      </div>
    </>
  );

  const overlay =
    open && typeof document !== 'undefined'
      ? createPortal(
          isMobileSheet ? (
            <div
              data-testid="audio-mixer-backdrop"
              onClick={(e) => {
                if (e.target === e.currentTarget) setOpen(false);
              }}
              className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-950/60 backdrop-blur-[2px] px-2 pt-8"
            >
              <div
                ref={panelRef}
                role="dialog"
                aria-modal="true"
                aria-label={lang === 'id' ? 'Mixer Volume Audio' : 'Audio Volume Mixer'}
                data-testid="audio-mixer-panel"
                className="w-full max-w-md rounded-t-2xl bg-white dark:bg-[#13161C] border-t border-x border-slate-200 dark:border-[#232732] shadow-2xl px-4 pt-3 pb-safe-sheet max-h-[85dvh] overflow-y-auto space-y-3"
              >
                {mixerBody}
              </div>
            </div>
          ) : (
            <div
              ref={panelRef}
              role="dialog"
              aria-label={lang === 'id' ? 'Mixer Volume Audio' : 'Audio Volume Mixer'}
              data-testid="audio-mixer-panel"
              style={
                popoverPos
                  ? {
                      top: `${popoverPos.top}px`,
                      left: `${popoverPos.left}px`,
                      width: `${popoverPos.width}px`,
                      maxHeight: `${popoverPos.maxHeight}px`,
                    }
                  : { top: '64px', right: '16px', width: '320px' }
              }
              className="fixed z-[70] rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] shadow-xl p-4 space-y-3 overflow-y-auto"
            >
              {mixerBody}
            </div>
          ),
          document.body
        )
      : null;

  return (
    <div className="relative inline-flex items-center shrink-0">
      <button
        ref={triggerRef}
        type="button"
        data-testid="audio-mixer-toggle"
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={lang === 'id' ? 'Atur Volume & Mute Audio' : 'Audio Mixer & Mute Controls'}
        onClick={() => {
          soundEngine.unlock();
          soundEngine.playSoftTick();
          setOpen((prev) => !prev);
        }}
        className={`min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
          open
            ? 'bg-blue-600 border-blue-600 text-white'
            : allSilent
            ? 'border-rose-300 dark:border-rose-800/70 bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300'
            : 'border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#13161C] text-slate-700 dark:text-slate-200 hover:border-blue-500'
        }`}
      >
        {allSilent ? (
          <VolumeX className="w-3.5 h-3.5 shrink-0" />
        ) : (
          <Sliders className="w-3.5 h-3.5 shrink-0" />
        )}
        {!compact && <span>Audio</span>}
      </button>

      {overlay}
    </div>
  );
}
