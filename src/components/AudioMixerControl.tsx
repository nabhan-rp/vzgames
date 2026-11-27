import { useEffect, useRef, useState } from 'react';
import {
  MousePointerClick,
  Music,
  RotateCcw,
  Sliders,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { Language } from '../types/games';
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

export function AudioMixerControl({
  lang,
  compact = false,
  align = 'right',
}: AudioMixerControlProps) {
  const [open, setOpen] = useState(false);
  const [mixer, setMixer] = useState<AudioMixerState>(() => soundEngine.getState());
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return soundEngine.subscribe((next) => setMixer(next));
  }, []);

  useEffect(() => {
    if (!open) return;
    const onOutsideClick = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutsideClick);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutsideClick);
      document.removeEventListener('keydown', onEsc);
    };
  }, [open]);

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

  return (
    <div ref={containerRef} className="relative inline-flex items-center">
      <button
        type="button"
        data-testid="audio-mixer-toggle"
        aria-expanded={open}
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
        {!compact && (
          <span>
            {lang === 'id' ? 'Audio' : 'Audio'}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={lang === 'id' ? 'Mixer Volume Audio' : 'Audio Volume Mixer'}
          data-testid="audio-mixer-panel"
          className={`absolute top-full mt-2 z-50 w-80 max-w-[92vw] rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] shadow-xl p-4 space-y-3.5 ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          <div className="flex items-center justify-between pb-2.5 border-b border-slate-100 dark:border-[#1E232F]">
            <div>
              <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                {lang === 'id' ? 'Pengaturan Audio' : 'Audio Mixer'}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {lang === 'id'
                  ? 'Atur volume & mute/unmute per jenis suara'
                  : 'Adjust volume & mute each sound channel'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                soundEngine.resetMixer();
                soundEngine.playClick();
              }}
              aria-label={lang === 'id' ? 'Reset pengaturan audio' : 'Reset audio mixer'}
              title={lang === 'id' ? 'Reset Default' : 'Reset Default'}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] text-slate-600 dark:text-slate-300 hover:border-blue-500 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-3">
            {channels.map((ch) => {
              const Icon = ch.icon;
              const isMuted = mixer.muted[ch.key];
              const pct = Math.round(mixer.volumes[ch.key] * 100);
              const effectivelyOff =
                isMuted || (ch.key !== 'master' && mixer.muted.master) || pct === 0;

              return (
                <div key={ch.key} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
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
                        className={`w-7 h-7 rounded-lg border inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                          isMuted
                            ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800 text-rose-600 dark:text-rose-400'
                            : 'bg-slate-50 dark:bg-[#171B24] border-slate-200 dark:border-[#2A3040] text-slate-700 dark:text-slate-200 hover:border-blue-500'
                        }`}
                      >
                        {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Icon className="w-3.5 h-3.5" />}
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
                          className="px-2 py-0.5 rounded-md border border-slate-200 dark:border-[#2A3040] text-[10px] font-semibold text-slate-600 dark:text-slate-300 hover:border-blue-500 disabled:opacity-40 cursor-pointer"
                        >
                          {lang === 'id' ? 'Tes' : 'Test'}
                        </button>
                      )}
                      <span className="font-mono text-xs font-semibold tabular-nums text-slate-700 dark:text-slate-200 w-9 text-right">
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
                    className="w-full h-1.5 rounded-lg accent-blue-600 cursor-pointer"
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
