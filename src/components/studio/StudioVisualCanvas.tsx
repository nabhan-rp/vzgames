import { useRef, useState } from 'react';
import {
  Copy,
  Flag,
  Flame,
  Grid,
  Move,
  Plus,
  Sparkles,
  Square,
  Trash2,
  Type,
  User,
  Users,
  Volume2,
  Zap,
} from 'lucide-react';
import type { Language } from '../../types/games';
import {
  createEntityFromPrefab,
  moveSceneEntity,
  removeSceneEntity,
  updateSceneEntity,
  type SceneEntity,
  type SceneEntityKind,
  type StudioProjectState,
} from '../../utils/studioBuilderEngine';

interface StudioVisualCanvasProps {
  lang: Language;
  project: StudioProjectState;
  selectedEntityId: string | null;
  onSelectEntity: (id: string | null) => void;
  onChangeProject: (next: StudioProjectState) => void;
}

const PREFABS: {
  kind: SceneEntityKind;
  labelId: string;
  labelEn: string;
  accent: string;
}[] = [
  { kind: 'player', labelId: 'Pemain 1', labelEn: 'Player 1', accent: 'text-blue-600 dark:text-blue-400' },
  { kind: 'player2', labelId: 'Pemain 2', labelEn: 'Player 2', accent: 'text-rose-600 dark:text-rose-400' },
  { kind: 'platform', labelId: 'Platform', labelEn: 'Platform', accent: 'text-slate-600 dark:text-slate-300' },
  { kind: 'coin', labelId: 'Koin', labelEn: 'Coin', accent: 'text-amber-600 dark:text-amber-400' },
  { kind: 'enemy', labelId: 'Musuh', labelEn: 'Enemy', accent: 'text-red-600 dark:text-red-400' },
  { kind: 'hazard', labelId: 'Ranjau', labelEn: 'Hazard', accent: 'text-orange-600 dark:text-orange-400' },
  { kind: 'goal', labelId: 'Finis', labelEn: 'Goal', accent: 'text-emerald-600 dark:text-emerald-400' },
  { kind: 'label', labelId: 'Label', labelEn: 'Label', accent: 'text-indigo-600 dark:text-indigo-400' },
];

const BUILTIN_AUDIO_PRESETS = [
  { key: '', labelId: 'Tanpa suara', labelEn: 'No sound' },
  { key: 'pickup_sfx', labelId: 'Preset: Pickup Koin (SFX)', labelEn: 'Preset: Coin Pickup (SFX)' },
  { key: 'hit_sfx', labelId: 'Preset: Benturan (SFX)', labelEn: 'Preset: Impact Hit (SFX)' },
  { key: 'victory_sfx', labelId: 'Preset: Menang (SFX)', labelEn: 'Preset: Victory Fanfare (SFX)' },
  { key: 'click_ui', labelId: 'Preset: Klik Tombol (UI)', labelEn: 'Preset: Button Click (UI)' },
  { key: 'theme_bgm', labelId: 'Preset: Backsound Arena (BGM)', labelEn: 'Preset: Arena Theme (BGM)' },
];

function PrefabIcon({ kind }: { kind: SceneEntityKind }) {
  const cls = 'w-3.5 h-3.5 shrink-0';
  switch (kind) {
    case 'player':
      return <User className={cls} />;
    case 'player2':
      return <Users className={cls} />;
    case 'platform':
      return <Square className={cls} />;
    case 'coin':
      return <Sparkles className={cls} />;
    case 'enemy':
      return <Zap className={cls} />;
    case 'hazard':
      return <Flame className={cls} />;
    case 'goal':
      return <Flag className={cls} />;
    case 'label':
    default:
      return <Type className={cls} />;
  }
}

export function StudioVisualCanvas({
  lang,
  project,
  selectedEntityId,
  onSelectEntity,
  onChangeProject,
}: StudioVisualCanvasProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [snapGrid, setSnapGrid] = useState<number>(8);
  const [dragState, setDragState] = useState<{
    entityId: string;
    offsetX: number;
    offsetY: number;
  } | null>(null);

  const selectedEntity: SceneEntity | null =
    project.entities.find((e) => e.id === selectedEntityId) || null;

  const clientToStage = (clientX: number, clientY: number) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) {
      return { x: 120, y: 120 };
    }
    const x = ((clientX - rect.left) / rect.width) * project.canvasWidth;
    const y = ((clientY - rect.top) / rect.height) * project.canvasHeight;
    return { x, y };
  };

  const handleAddPrefab = (kind: SceneEntityKind, dropX?: number, dropY?: number) => {
    const idx = project.entities.length;
    const x = dropX ?? 72 + ((idx * 44) % 440);
    const y = dropY ?? 72 + ((idx * 34) % 220);
    const created = createEntityFromPrefab(kind, x, y, idx);
    onChangeProject({
      ...project,
      entities: [...project.entities, created],
    });
    onSelectEntity(created.id);
  };

  const handleDuplicateSelected = () => {
    if (!selectedEntity) return;
    const copy: SceneEntity = {
      ...selectedEntity,
      id: `ent-${selectedEntity.kind}-${Date.now().toString(36)}`,
      name: `${selectedEntity.name} Copy`,
      x: Math.min(project.canvasWidth - selectedEntity.w, selectedEntity.x + 24),
      y: Math.min(project.canvasHeight - selectedEntity.h, selectedEntity.y + 24),
    };
    onChangeProject({
      ...project,
      entities: [...project.entities, copy],
    });
    onSelectEntity(copy.id);
  };

  const handleEntityPointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    ent: SceneEntity
  ) => {
    e.stopPropagation();
    onSelectEntity(ent.id);
    const pos = clientToStage(e.clientX, e.clientY);
    setDragState({
      entityId: ent.id,
      offsetX: pos.x - ent.x,
      offsetY: pos.y - ent.y,
    });
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleEntityPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragState) return;
    const pos = clientToStage(e.clientX, e.clientY);
    const nextX = pos.x - dragState.offsetX;
    const nextY = pos.y - dragState.offsetY;
    onChangeProject(moveSceneEntity(project, dragState.entityId, nextX, nextY, snapGrid));
  };

  const handleEntityPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragState && e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setDragState(null);
  };

  const handleStageDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  };

  const handleStageDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const kind = e.dataTransfer.getData('application/x-vz-prefab') as SceneEntityKind;
    if (!kind) return;
    const pos = clientToStage(e.clientX, e.clientY);
    handleAddPrefab(kind, pos.x - 18, pos.y - 18);
  };

  return (
    <div className="space-y-3" data-testid="studio-visual-canvas">
      {/* Prefab Palette & Canvas Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-[#232732]">
        <div className="flex flex-wrap items-center gap-1.5">
          {PREFABS.map((item) => (
            <button
              key={item.kind}
              type="button"
              draggable
              onDragStart={(e) => {
                e.dataTransfer.setData('application/x-vz-prefab', item.kind);
                e.dataTransfer.effectAllowed = 'copy';
              }}
              onClick={() => handleAddPrefab(item.kind)}
              data-testid={`prefab-add-${item.kind}`}
              title={
                lang === 'id'
                  ? `Klik atau seret ke kanvas untuk menambah ${item.labelId}`
                  : `Click or drag onto canvas to add ${item.labelEn}`
              }
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-[#171B24] border border-slate-200 dark:border-[#2A3040] hover:border-blue-500 text-xs font-medium text-slate-800 dark:text-slate-200 cursor-grab active:cursor-grabbing whitespace-nowrap shrink-0 transition-colors"
            >
              <span className={item.accent}>
                <PrefabIcon kind={item.kind} />
              </span>
              <Plus className="w-3 h-3 text-slate-400 -ml-1" />
              <span>{lang === 'id' ? item.labelId : item.labelEn}</span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSnapGrid((prev) => (prev === 8 ? 1 : 8))}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-mono cursor-pointer whitespace-nowrap shrink-0 ${
              snapGrid === 8
                ? 'bg-blue-50 dark:bg-blue-950/35 border-blue-500 text-blue-700 dark:text-blue-300'
                : 'bg-slate-50 dark:bg-[#171B24] border-slate-200 dark:border-[#2A3040] text-slate-600 dark:text-slate-400'
            }`}
          >
            <Grid className="w-3.5 h-3.5" />
            <span>{snapGrid === 8 ? 'Snap 8px' : 'Snap Off'}</span>
          </button>

          <label className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border border-slate-200 dark:border-[#2A3040] bg-slate-50 dark:bg-[#171B24] text-xs text-slate-600 dark:text-slate-300 cursor-pointer whitespace-nowrap shrink-0">
            <span>{lang === 'id' ? 'Latar' : 'BG'}</span>
            <input
              type="color"
              aria-label="Canvas background color"
              value={project.backgroundColor}
              onChange={(e) =>
                onChangeProject({ ...project, backgroundColor: e.target.value })
              }
              className="w-5 h-5 rounded border-0 bg-transparent cursor-pointer"
            />
          </label>
        </div>
      </div>

      {/* Interactive Drag & Drop 2D Stage */}
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5 min-w-0">
            <Move className="w-3.5 h-3.5 text-blue-500 shrink-0" />
            <span>
              {lang === 'id'
                ? 'Seret objek langsung di kanvas atau seret tombol prefab di atas ke dalam arena.'
                : 'Drag entities directly on the stage or drag any prefab button above onto the canvas.'}
            </span>
          </span>
          <span className="font-mono tabular-nums shrink-0">
            {project.canvasWidth}×{project.canvasHeight} · {project.entities.length}{' '}
            {lang === 'id' ? 'objek' : 'entities'}
          </span>
        </div>

        <div
          ref={stageRef}
          onDragOver={handleStageDragOver}
          onDrop={handleStageDrop}
          onPointerDown={() => onSelectEntity(null)}
          style={{
            backgroundColor: project.backgroundColor,
            backgroundImage:
              'linear-gradient(to right, rgba(148,163,184,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.12) 1px, transparent 1px)',
            backgroundSize: '5% 8%',
          }}
          className="relative w-full aspect-[640/400] rounded-xl border border-slate-300 dark:border-[#2C3344] overflow-hidden select-none touch-none shadow-inner"
        >
          {project.entities.map((ent) => {
            const isSelected = ent.id === selectedEntityId;
            const leftPct = (ent.x / project.canvasWidth) * 100;
            const topPct = (ent.y / project.canvasHeight) * 100;
            const widthPct = (ent.w / project.canvasWidth) * 100;
            const heightPct = (ent.h / project.canvasHeight) * 100;
            const isRound = ent.kind === 'coin' || ent.kind === 'goal';

            return (
              <div
                key={ent.id}
                role="button"
                tabIndex={0}
                aria-label={`${ent.name} (${ent.x}, ${ent.y})`}
                onPointerDown={(e) => handleEntityPointerDown(e, ent)}
                onPointerMove={handleEntityPointerMove}
                onPointerUp={handleEntityPointerUp}
                onKeyDown={(e) => {
                  const step = snapGrid === 8 ? 8 : 4;
                  if (e.key === 'ArrowLeft') {
                    e.preventDefault();
                    onChangeProject(moveSceneEntity(project, ent.id, ent.x - step, ent.y, snapGrid));
                  } else if (e.key === 'ArrowRight') {
                    e.preventDefault();
                    onChangeProject(moveSceneEntity(project, ent.id, ent.x + step, ent.y, snapGrid));
                  } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    onChangeProject(moveSceneEntity(project, ent.id, ent.x, ent.y - step, snapGrid));
                  } else if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    onChangeProject(moveSceneEntity(project, ent.id, ent.x, ent.y + step, snapGrid));
                  } else if (e.key === 'Delete' || e.key === 'Backspace') {
                    e.preventDefault();
                    onChangeProject(removeSceneEntity(project, ent.id));
                    onSelectEntity(null);
                  }
                }}
                style={{
                  left: `${leftPct}%`,
                  top: `${topPct}%`,
                  width: `${widthPct}%`,
                  height: `${heightPct}%`,
                  backgroundColor: ent.kind === 'label' ? 'transparent' : ent.color,
                  borderRadius: isRound ? '9999px' : '6px',
                }}
                className={`absolute flex items-center justify-center cursor-move transition-shadow ${
                  isSelected
                    ? 'ring-2 ring-white shadow-[0_0_0_4px_rgba(37,99,235,0.65)] z-20'
                    : 'hover:ring-2 hover:ring-sky-300/70 z-10'
                }`}
              >
                {ent.kind === 'label' ? (
                  <span
                    style={{ color: ent.color }}
                    className="text-[11px] sm:text-xs font-bold whitespace-nowrap px-1"
                  >
                    {ent.text || ent.name}
                  </span>
                ) : (
                  <span className="text-[10px] font-mono font-bold text-white drop-shadow-xs truncate px-1">
                    {ent.kind === 'player'
                      ? 'P1'
                      : ent.kind === 'player2'
                      ? 'P2'
                      : ent.kind === 'goal'
                      ? 'FIN'
                      : ent.kind === 'coin'
                      ? '★'
                      : ent.kind === 'enemy'
                      ? 'AI'
                      : ent.kind === 'hazard'
                      ? '!'
                      : ''}
                  </span>
                )}

                {isSelected && (
                  <span className="pointer-events-none absolute -top-5 left-0 px-1.5 py-0.5 rounded bg-slate-950/90 text-[10px] font-mono text-sky-300 whitespace-nowrap">
                    {ent.name} ({ent.x},{ent.y})
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Selected Entity Property Inspector OR Quick Entity Hierarchy */}
      {selectedEntity ? (
        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#0E1117] border border-slate-200 dark:border-[#232732] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span
                className="w-3 h-3 rounded-xs shrink-0"
                style={{ backgroundColor: selectedEntity.color }}
              />
              <h3 className="font-display text-xs font-bold text-slate-900 dark:text-white">
                {lang === 'id' ? 'Inspektor Objek' : 'Entity Inspector'} ·{' '}
                <span className="font-mono text-blue-600 dark:text-blue-400">
                  {selectedEntity.kind}
                </span>
              </h3>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleDuplicateSelected}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#171B24] text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:border-blue-500 cursor-pointer"
              >
                <Copy className="w-3 h-3" />
                <span>{lang === 'id' ? 'Duplikat' : 'Duplicate'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onChangeProject(removeSceneEntity(project, selectedEntity.id));
                  onSelectEntity(null);
                }}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 text-[11px] font-medium text-rose-700 dark:text-rose-300 hover:border-rose-500 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
                <span>{lang === 'id' ? 'Hapus' : 'Delete'}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs min-w-0">
            <label className="col-span-2 space-y-1 min-w-0">
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {lang === 'id' ? 'Nama Objek' : 'Entity Name'}
              </span>
              <input
                type="text"
                value={selectedEntity.name}
                onChange={(e) =>
                  onChangeProject(
                    updateSceneEntity(project, selectedEntity.id, { name: e.target.value })
                  )
                }
                className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#2A3040] text-xs text-slate-900 dark:text-white"
              />
            </label>

            <label className="space-y-1">
              <span className="text-[11px] text-slate-500 dark:text-slate-400">X</span>
              <input
                type="number"
                value={selectedEntity.x}
                onChange={(e) =>
                  onChangeProject(
                    moveSceneEntity(
                      project,
                      selectedEntity.id,
                      Number(e.target.value) || 0,
                      selectedEntity.y,
                      1
                    )
                  )
                }
                className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#2A3040] font-mono text-xs text-slate-900 dark:text-white"
              />
            </label>

            <label className="space-y-1">
              <span className="text-[11px] text-slate-500 dark:text-slate-400">Y</span>
              <input
                type="number"
                value={selectedEntity.y}
                onChange={(e) =>
                  onChangeProject(
                    moveSceneEntity(
                      project,
                      selectedEntity.id,
                      selectedEntity.x,
                      Number(e.target.value) || 0,
                      1
                    )
                  )
                }
                className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#2A3040] font-mono text-xs text-slate-900 dark:text-white"
              />
            </label>

            <label className="space-y-1">
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {lang === 'id' ? 'Lebar (W)' : 'Width'}
              </span>
              <input
                type="number"
                min={12}
                max={640}
                value={selectedEntity.w}
                onChange={(e) =>
                  onChangeProject(
                    updateSceneEntity(project, selectedEntity.id, {
                      w: Math.max(12, Math.min(640, Number(e.target.value) || 24)),
                    })
                  )
                }
                className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#2A3040] font-mono text-xs text-slate-900 dark:text-white"
              />
            </label>

            <label className="space-y-1">
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {lang === 'id' ? 'Tinggi (H)' : 'Height'}
              </span>
              <input
                type="number"
                min={12}
                max={400}
                value={selectedEntity.h}
                onChange={(e) =>
                  onChangeProject(
                    updateSceneEntity(project, selectedEntity.id, {
                      h: Math.max(12, Math.min(400, Number(e.target.value) || 24)),
                    })
                  )
                }
                className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#2A3040] font-mono text-xs text-slate-900 dark:text-white"
              />
            </label>

            <label className="space-y-1">
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {lang === 'id' ? 'Kecepatan' : 'Speed'}
              </span>
              <input
                type="number"
                min={0}
                max={600}
                value={selectedEntity.speed}
                onChange={(e) =>
                  onChangeProject(
                    updateSceneEntity(project, selectedEntity.id, {
                      speed: Math.max(0, Math.min(600, Number(e.target.value) || 0)),
                    })
                  )
                }
                className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#2A3040] font-mono text-xs text-slate-900 dark:text-white"
              />
            </label>

            <label className="space-y-1">
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {lang === 'id' ? 'Poin' : 'Points'}
              </span>
              <input
                type="number"
                min={-500}
                max={1000}
                value={selectedEntity.points}
                onChange={(e) =>
                  onChangeProject(
                    updateSceneEntity(project, selectedEntity.id, {
                      points: Number(e.target.value) || 0,
                    })
                  )
                }
                className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#2A3040] font-mono text-xs text-slate-900 dark:text-white"
              />
            </label>

            <label className="space-y-1">
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {lang === 'id' ? 'Warna' : 'Color'}
              </span>
              <div className="flex items-center gap-1.5">
                <input
                  type="color"
                  value={selectedEntity.color}
                  onChange={(e) =>
                    onChangeProject(
                      updateSceneEntity(project, selectedEntity.id, { color: e.target.value })
                    )
                  }
                  className="w-7 h-7 rounded border border-slate-200 dark:border-[#2A3040] bg-transparent cursor-pointer shrink-0"
                />
                <input
                  type="text"
                  value={selectedEntity.color}
                  onChange={(e) =>
                    onChangeProject(
                      updateSceneEntity(project, selectedEntity.id, { color: e.target.value })
                    )
                  }
                  className="w-full px-2 py-1.5 rounded-lg bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#2A3040] font-mono text-[11px] text-slate-900 dark:text-white"
                />
              </div>
            </label>

            <label className="col-span-2 sm:col-span-3 space-y-1">
              <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                <Volume2 className="w-3 h-3" />
                <span>{lang === 'id' ? 'Suara Saat Disentuh / Dipicu' : 'Trigger Audio Asset'}</span>
              </span>
              <select
                value={selectedEntity.audioKey || ''}
                onChange={(e) =>
                  onChangeProject(
                    updateSceneEntity(project, selectedEntity.id, {
                      audioKey: e.target.value || undefined,
                    })
                  )
                }
                className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#2A3040] text-xs text-slate-900 dark:text-white"
              >
                {BUILTIN_AUDIO_PRESETS.map((p) => (
                  <option key={p.key || 'none'} value={p.key}>
                    {lang === 'id' ? p.labelId : p.labelEn}
                  </option>
                ))}
                {project.audioAssets.length > 0 && (
                  <optgroup label={lang === 'id' ? 'Audio Unggahan Anda' : 'Your Uploaded Audio'}>
                    {project.audioAssets.map((a) => (
                      <option key={a.id} value={a.key}>
                        [{a.category.toUpperCase()}] {a.key} ({a.fileName})
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
            </label>

            {selectedEntity.kind === 'label' && (
              <label className="col-span-2 sm:col-span-4 space-y-1">
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  {lang === 'id' ? 'Isi Teks Label' : 'Label Text'}
                </span>
                <input
                  type="text"
                  value={selectedEntity.text || ''}
                  onChange={(e) =>
                    onChangeProject(
                      updateSceneEntity(project, selectedEntity.id, { text: e.target.value })
                    )
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#2A3040] text-xs text-slate-900 dark:text-white"
                />
              </label>
            )}
          </div>
        </div>
      ) : (
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#0E1117] border border-slate-200 dark:border-[#232732]">
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-2">
            {lang === 'id'
              ? 'Klik objek pada kanvas atau pilih dari daftar di bawah untuk mengubah properti:'
              : 'Click an object on the canvas or select one below to edit its properties:'}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {project.entities.map((ent) => (
              <button
                key={ent.id}
                type="button"
                onClick={() => onSelectEntity(ent.id)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white dark:bg-[#171B24] border border-slate-200 dark:border-[#2A3040] hover:border-blue-500 text-xs text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <span
                  className="w-2.5 h-2.5 rounded-xs shrink-0"
                  style={{ backgroundColor: ent.color }}
                />
                <span>{ent.name}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
