import { useMemo, useRef, useState } from 'react';
import { CheckCircle2, Eraser, RotateCcw, Undo2 } from 'lucide-react';
import type { Language } from '../../types/games';
import {
  PIXEL_PALETTE,
  PIXEL_TEMPLATES,
  evaluatePixelTemplateMatch,
} from '../../utils/newArcadeEngines';

interface KanvasPikselGameProps {
  lang: Language;
  onScoreSubmit: (score: number, metricLabel: string) => void;
}

function createBlankGrid(): string[][] {
  return Array.from({ length: 10 }, () => Array<string>(10).fill('.'));
}

export function KanvasPikselGame({ lang, onScoreSubmit }: KanvasPikselGameProps) {
  const [mode, setMode] = useState<'guided' | 'free'>('guided');
  const [templateIdx, setTemplateIdx] = useState(0);
  const [canvas, setCanvas] = useState<string[][]>(() => createBlankGrid());
  const [activeColor, setActiveColor] = useState<string>('R');
  const [undoStack, setUndoStack] = useState<string[][][]>([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const completedTemplatesRef = useRef<Set<string>>(new Set());

  const template = PIXEL_TEMPLATES[templateIdx];
  const progress = useMemo(
    () => evaluatePixelTemplateMatch(canvas, template),
    [canvas, template]
  );

  const selectTemplate = (idx: number) => {
    setTemplateIdx(idx);
    setMode('guided');
    setCanvas(createBlankGrid());
    setUndoStack([]);
  };

  const paintCell = (r: number, c: number, pushHistory = true) => {
    setCanvas((prev) => {
      if (prev[r][c] === activeColor) return prev;
      if (pushHistory) {
        setUndoStack((hist) => [...hist.slice(-30), prev.map((row) => [...row])]);
      }
      const next = prev.map((row) => [...row]);
      next[r][c] = activeColor;

      if (mode === 'guided') {
        const evalRes = evaluatePixelTemplateMatch(next, template);
        if (
          evalRes.accuracyPct === 100 &&
          !completedTemplatesRef.current.has(template.id)
        ) {
          completedTemplatesRef.current.add(template.id);
          onScoreSubmit(
            1000,
            lang === 'id' ? `Pola ${template.titleId} 100%` : `${template.titleEn} 100%`
          );
        }
      }
      return next;
    });
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setCanvas(prev);
    setUndoStack((h) => h.slice(0, -1));
  };

  const paletteKeys = Object.keys(PIXEL_PALETTE);

  return (
    <div
      onPointerUp={() => setIsDrawing(false)}
      onPointerLeave={() => setIsDrawing(false)}
      className="max-w-3xl mx-auto rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] p-4 sm:p-6 space-y-5"
    >
      {/* Mode & Template Picker */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {PIXEL_TEMPLATES.map((tpl, idx) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => selectTemplate(idx)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                mode === 'guided' && templateIdx === idx
                  ? 'bg-rose-600 text-white border-rose-600'
                  : 'bg-slate-50 dark:bg-[#171B24] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-[#282F40]'
              }`}
            >
              {lang === 'id' ? tpl.titleId : tpl.titleEn}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setMode('free');
              setCanvas(createBlankGrid());
              setUndoStack([]);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
              mode === 'free'
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-slate-50 dark:bg-[#171B24] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-[#282F40]'
            }`}
          >
            {lang === 'id' ? 'Mode Bebas' : 'Free Draw'}
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleUndo}
            disabled={undoStack.length === 0}
            className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#181C26] text-xs font-semibold text-slate-700 dark:text-slate-200 disabled:opacity-40 cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" />
            <span>Undo</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setCanvas(createBlankGrid());
              setUndoStack([]);
            }}
            className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#181C26] text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{lang === 'id' ? 'Bersihkan' : 'Clear'}</span>
          </button>
        </div>
      </div>

      {/* Main Canvas + Palette */}
      <div className="grid grid-cols-1 md:grid-cols-[1fr_220px] gap-6 items-start">
        <div className="mx-auto w-full max-w-[360px]">
          <div className="grid grid-cols-10 gap-1 p-2.5 rounded-2xl bg-slate-100 dark:bg-[#0D1017] border border-slate-200 dark:border-[#252B3B] select-none touch-none">
            {canvas.flatMap((row, r) =>
              row.map((cellKey, c) => {
                const paintedHex = PIXEL_PALETTE[cellKey]?.hex || 'transparent';
                const guideKey = mode === 'guided' ? template.grid[r]?.[c] || '.' : '.';
                const guideHex = PIXEL_PALETTE[guideKey]?.hex || 'transparent';
                const showGuide = mode === 'guided' && cellKey === '.' && guideKey !== '.';

                return (
                  <button
                    key={`${r}-${c}`}
                    type="button"
                    onPointerDown={() => {
                      setIsDrawing(true);
                      paintCell(r, c, true);
                    }}
                    onPointerEnter={() => {
                      if (isDrawing) paintCell(r, c, false);
                    }}
                    aria-label={`Pixel ${r + 1},${c + 1}`}
                    className="aspect-square rounded-[4px] border border-slate-300/70 dark:border-slate-700/70 flex items-center justify-center cursor-crosshair transition-transform active:scale-95"
                    style={{
                      backgroundColor:
                        cellKey !== '.'
                          ? paintedHex
                          : showGuide
                          ? `${guideHex}2e`
                          : 'transparent',
                    }}
                  >
                    {showGuide && (
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: guideHex }}
                      />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Color Palette & Accuracy Status */}
        <div className="space-y-4">
          {mode === 'guided' && (
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#171B24] border border-slate-200 dark:border-[#252B3B] space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-slate-600 dark:text-slate-300">
                  {lang === 'id' ? 'Akurasi Pola' : 'Pattern Match'}
                </span>
                <span className="font-mono text-rose-600 dark:text-rose-400 tabular-nums">
                  {progress.accuracyPct}%
                </span>
              </div>
              <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-emerald-500 transition-all"
                  style={{ width: `${progress.accuracyPct}%` }}
                />
              </div>
              {progress.accuracyPct === 100 && (
                <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 pt-1">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{lang === 'id' ? 'Karya Sempurna!' : 'Masterpiece Complete!'}</span>
                </div>
              )}
            </div>
          )}

          <div>
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 mb-2">
              {lang === 'id' ? 'Palet Warna' : 'Color Palette'}
            </p>
            <div className="grid grid-cols-3 gap-2">
              {paletteKeys.map((key) => {
                const info = PIXEL_PALETTE[key];
                const isSelected = activeColor === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setActiveColor(key)}
                    className={`min-h-[44px] rounded-xl border-2 flex flex-col items-center justify-center gap-1 p-1.5 text-[11px] font-medium cursor-pointer transition-all ${
                      isSelected
                        ? 'border-blue-600 ring-2 ring-blue-400/50 bg-blue-50/50 dark:bg-blue-950/30'
                        : 'border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#181C26]'
                    }`}
                  >
                    {key === '.' ? (
                      <Eraser className="w-4 h-4 text-slate-600 dark:text-slate-300" />
                    ) : (
                      <span
                        className="w-5 h-5 rounded-full border border-black/15"
                        style={{ backgroundColor: info.hex }}
                      />
                    )}
                    <span className="text-slate-700 dark:text-slate-200 truncate max-w-full">
                      {lang === 'id' ? info.nameId : info.nameEn}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
