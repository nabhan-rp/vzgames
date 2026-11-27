import { Plus, Power, Sparkles, Trash2, Volume2, Workflow } from 'lucide-react';
import type { Language } from '../../types/games';
import {
  addLogicBlock,
  removeLogicBlock,
  toggleLogicBlock,
  type LogicActionKind,
  type LogicBlock,
  type LogicConditionKind,
  type LogicEventKind,
  type StudioProjectState,
} from '../../utils/studioBuilderEngine';

interface StudioLogicBlocksProps {
  lang: Language;
  project: StudioProjectState;
  onChangeProject: (next: StudioProjectState) => void;
}

const EVENT_OPTIONS: { value: LogicEventKind; labelId: string; labelEn: string }[] = [
  { value: 'on_start', labelId: 'Saat Game Mulai', labelEn: 'When Game Starts' },
  { value: 'on_touch_coin', labelId: 'Saat Sentuh Koin', labelEn: 'When Touching Coin' },
  { value: 'on_touch_enemy', labelId: 'Saat Kena Musuh / Ranjau', labelEn: 'When Hitting Enemy / Hazard' },
  { value: 'on_touch_goal', labelId: 'Saat Sentuh Portal Finis', labelEn: 'When Reaching Goal' },
  { value: 'on_click_canvas', labelId: 'Saat Klik / Ketuk Kanvas', labelEn: 'When Clicking Canvas' },
  { value: 'on_online_move', labelId: 'Saat Event Online Masuk', labelEn: 'When Online Sync Arrives' },
];

const CONDITION_OPTIONS: { value: LogicConditionKind; labelId: string; labelEn: string }[] = [
  { value: 'always', labelId: 'Selalu Jalankan', labelEn: 'Always Run' },
  { value: 'score_gte', labelId: 'Skor Minimal >=', labelEn: 'Score At Least >=' },
  { value: 'mode_is_online', labelId: 'Hanya Saat Room Online Aktif', labelEn: 'Only When Online Room Active' },
];

const ACTION_OPTIONS: { value: LogicActionKind; labelId: string; labelEn: string; placeholderId: string; placeholderEn: string }[] = [
  { value: 'add_score', labelId: 'Tambah / Kurangi Skor', labelEn: 'Add / Subtract Score', placeholderId: '25', placeholderEn: '25' },
  { value: 'play_audio', labelId: 'Putar Audio / Backsound', labelEn: 'Play Audio / BGM', placeholderId: 'theme_bgm', placeholderEn: 'theme_bgm' },
  { value: 'show_banner', labelId: 'Tampilkan Pesan Banner', labelEn: 'Show Banner Message', placeholderId: 'Kombo Hebat!', placeholderEn: 'Great Combo!' },
  { value: 'spawn_particles', labelId: 'Ledakan Partikel Animasi', labelEn: 'Spawn Particle Burst', placeholderId: '#38bdf8', placeholderEn: '#38bdf8' },
  { value: 'reset_player', labelId: 'Reset Posisi Pemain', labelEn: 'Reset Player Position', placeholderId: '-10', placeholderEn: '-10' },
  { value: 'broadcast_online', labelId: 'Kirim Event ke Room Online', labelEn: 'Broadcast to Online Room', placeholderId: 'coin_collected', placeholderEn: 'coin_collected' },
  { value: 'win_game', labelId: 'Selesaikan & Menang Game', labelEn: 'Win & Submit Score', placeholderId: 'Misi Selesai!', placeholderEn: 'Mission Complete!' },
];

const PRESET_AUDIO_KEYS = [
  { key: '', labelId: 'Tanpa SFX tambahan', labelEn: 'No extra SFX' },
  { key: 'theme_bgm', labelId: 'Preset: Backsound (BGM)', labelEn: 'Preset: Theme (BGM)' },
  { key: 'pickup_sfx', labelId: 'Preset: Pickup Koin (SFX)', labelEn: 'Preset: Pickup (SFX)' },
  { key: 'hit_sfx', labelId: 'Preset: Benturan (SFX)', labelEn: 'Preset: Hit (SFX)' },
  { key: 'victory_sfx', labelId: 'Preset: Kemenangan (SFX)', labelEn: 'Preset: Victory (SFX)' },
  { key: 'click_ui', labelId: 'Preset: Klik Tombol (UI)', labelEn: 'Preset: Click (UI)' },
];

export function StudioLogicBlocks({
  lang,
  project,
  onChangeProject,
}: StudioLogicBlocksProps) {
  const updateBlock = (blockId: string, patch: Partial<LogicBlock>) => {
    onChangeProject({
      ...project,
      logicBlocks: project.logicBlocks.map((b) =>
        b.id === blockId ? { ...b, ...patch } : b
      ),
    });
  };

  const addQuickPreset = (preset: 'bgm' | 'coin' | 'online' | 'particles') => {
    if (preset === 'bgm') {
      const firstBgm = project.audioAssets.find((a) => a.category === 'bgm' || a.category === 'ambient');
      const key = firstBgm?.key || 'theme_bgm';
      onChangeProject(
        addLogicBlock(project, {
          enabled: true,
          label: lang === 'id' ? 'Putar Backsound Saat Mulai' : 'Play Backsound on Start',
          event: 'on_start',
          condition: 'always',
          conditionValue: 0,
          action: 'play_audio',
          actionValue: key,
          audioKey: key,
        })
      );
      return;
    }
    if (preset === 'coin') {
      onChangeProject(
        addLogicBlock(project, {
          enabled: true,
          label: lang === 'id' ? 'Sentuh Koin -> +25 Skor & SFX' : 'Touch Coin -> +25 Score & SFX',
          event: 'on_touch_coin',
          condition: 'always',
          conditionValue: 0,
          action: 'add_score',
          actionValue: '25',
          audioKey: 'pickup_sfx',
        })
      );
      return;
    }
    if (preset === 'online') {
      onChangeProject(
        addLogicBlock(project, {
          enabled: true,
          label: lang === 'id' ? 'Sinkron Skor ke Room Multiplayer Online' : 'Sync Score to Online Room',
          event: 'on_touch_coin',
          condition: 'mode_is_online',
          conditionValue: 0,
          action: 'broadcast_online',
          actionValue: 'score_sync',
        })
      );
      return;
    }
    onChangeProject(
      addLogicBlock(project, {
        enabled: true,
        label: lang === 'id' ? 'Klik Kanvas -> Partikel & Banner' : 'Click Canvas -> Particles',
        event: 'on_click_canvas',
        condition: 'always',
        conditionValue: 0,
        action: 'spawn_particles',
        actionValue: '#38bdf8',
        audioKey: 'click_ui',
      })
    );
  };

  return (
    <div className="space-y-4" data-testid="studio-logic-blocks">
      {/* Header + Quick Preset Triggers */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-[#232732]">
        <div className="flex items-center gap-2">
          <Workflow className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
          <div>
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
              {lang === 'id' ? 'Blok Logika Visual (Tanpa Koding)' : 'Visual Logic Blocks (No-Code)'}
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {lang === 'id'
                ? 'Susun aturan SAAT (Event) → JIKA (Kondisi) → MAKA (Aksi & Audio).'
                : 'Compose WHEN (Event) → IF (Condition) → THEN (Action & Audio) rules.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          data-testid="logic-add-block-btn"
          onClick={() =>
            onChangeProject(
              addLogicBlock(project, {
                enabled: true,
                label: lang === 'id' ? `Aturan Baru #${project.logicBlocks.length + 1}` : `New Rule #${project.logicBlocks.length + 1}`,
                event: 'on_touch_coin',
                condition: 'always',
                conditionValue: 0,
                action: 'show_banner',
                actionValue: lang === 'id' ? 'Poin bertambah!' : 'Points scored!',
                audioKey: 'pickup_sfx',
              })
            )
          }
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{lang === 'id' ? 'Tambah Blok' : 'Add Block'}</span>
        </button>
      </div>

      {/* 1-Click Quick Rule Presets */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mr-1">
          {lang === 'id' ? 'Preset cepat:' : 'Quick presets:'}
        </span>
        <button
          type="button"
          onClick={() => addQuickPreset('bgm')}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-[#171B24] border border-slate-200 dark:border-[#2A3040] hover:border-blue-500 text-[11px] font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
        >
          <Volume2 className="w-3 h-3 text-emerald-500" />
          <span>{lang === 'id' ? '+ Backsound Otomatis' : '+ Auto Backsound'}</span>
        </button>
        <button
          type="button"
          onClick={() => addQuickPreset('coin')}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-[#171B24] border border-slate-200 dark:border-[#2A3040] hover:border-blue-500 text-[11px] font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
        >
          <Sparkles className="w-3 h-3 text-amber-500" />
          <span>{lang === 'id' ? '+ Skor Koin & SFX' : '+ Coin Score & SFX'}</span>
        </button>
        <button
          type="button"
          onClick={() => addQuickPreset('online')}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-[#171B24] border border-slate-200 dark:border-[#2A3040] hover:border-blue-500 text-[11px] font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
        >
          <Workflow className="w-3 h-3 text-blue-500" />
          <span>{lang === 'id' ? '+ Sinkron Room Online' : '+ Online Room Sync'}</span>
        </button>
        <button
          type="button"
          onClick={() => addQuickPreset('particles')}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-[#171B24] border border-slate-200 dark:border-[#2A3040] hover:border-blue-500 text-[11px] font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
        >
          <Sparkles className="w-3 h-3 text-sky-500" />
          <span>{lang === 'id' ? '+ Partikel Klik' : '+ Click Particles'}</span>
        </button>
      </div>

      {/* Logic Block Stack */}
      {project.logicBlocks.length === 0 ? (
        <div className="p-6 rounded-xl border border-dashed border-slate-300 dark:border-[#2E3648] text-center text-xs text-slate-500 dark:text-slate-400">
          {lang === 'id'
            ? 'Belum ada blok logika. Klik "Tambah Blok" atau pilih preset di atas.'
            : 'No logic blocks yet. Click "Add Block" or choose a preset above.'}
        </div>
      ) : (
        <div className="space-y-2.5">
          {project.logicBlocks.map((blk, idx) => {
            const actionMeta = ACTION_OPTIONS.find((a) => a.value === blk.action);
            return (
              <div
                key={blk.id}
                className={`p-3.5 rounded-xl border transition-opacity ${
                  blk.enabled
                    ? 'bg-slate-50/90 dark:bg-[#0E1117] border-slate-200 dark:border-[#232732]'
                    : 'bg-slate-100/60 dark:bg-[#0B0D11]/60 border-slate-200/70 dark:border-[#1E232F] opacity-60'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <span className="font-mono text-[11px] font-bold text-slate-400 tabular-nums">
                      #{idx + 1}
                    </span>
                    <input
                      type="text"
                      aria-label={`Rule ${idx + 1} label`}
                      value={blk.label}
                      onChange={(e) => updateBlock(blk.id, { label: e.target.value })}
                      className="flex-1 min-w-0 bg-transparent text-xs font-semibold text-slate-900 dark:text-white focus:outline-none border-b border-transparent focus:border-blue-500"
                    />
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onChangeProject(toggleLogicBlock(project, blk.id))}
                      title={blk.enabled ? 'Nonaktifkan blok' : 'Aktifkan blok'}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium cursor-pointer border ${
                        blk.enabled
                          ? 'bg-emerald-50 dark:bg-emerald-950/35 border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                          : 'bg-white dark:bg-[#171B24] border-slate-200 dark:border-[#2A3040] text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      <Power className="w-3 h-3" />
                      <span>{blk.enabled ? 'ON' : 'OFF'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeProject(removeLogicBlock(project, blk.id))}
                      aria-label={`Delete block ${blk.label}`}
                      className="p-1.5 rounded-md border border-slate-200 dark:border-[#2A3040] text-rose-600 dark:text-rose-400 hover:border-rose-500 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Event -> Condition -> Action Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 min-w-0">
                  {/* WHEN / SAAT */}
                  <div className="p-2.5 rounded-lg bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-1 min-w-0">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold text-blue-600 dark:text-blue-400">
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-500 shrink-0" />
                      <span>{lang === 'id' ? 'SAAT (EVENT)' : 'WHEN (EVENT)'}</span>
                    </span>
                    <select
                      value={blk.event}
                      onChange={(e) =>
                        updateBlock(blk.id, { event: e.target.value as LogicEventKind })
                      }
                      className="w-full min-w-0 bg-transparent text-xs font-medium text-slate-900 dark:text-white focus:outline-none"
                    >
                      {EVENT_OPTIONS.map((opt) => (
                        <option
                          key={opt.value}
                          value={opt.value}
                          className="bg-white dark:bg-[#13161C]"
                        >
                          {lang === 'id' ? opt.labelId : opt.labelEn}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* IF / JIKA */}
                  <div className="p-2.5 rounded-lg bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-1 min-w-0">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold text-amber-600 dark:text-amber-400">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
                      <span>{lang === 'id' ? 'JIKA (KONDISI)' : 'IF (CONDITION)'}</span>
                    </span>
                    <div className="flex items-center gap-1.5 min-w-0">
                      <select
                        value={blk.condition}
                        onChange={(e) =>
                          updateBlock(blk.id, {
                            condition: e.target.value as LogicConditionKind,
                          })
                        }
                        className="flex-1 min-w-0 bg-transparent text-xs font-medium text-slate-900 dark:text-white focus:outline-none"
                      >
                        {CONDITION_OPTIONS.map((opt) => (
                          <option
                            key={opt.value}
                            value={opt.value}
                            className="bg-white dark:bg-[#13161C]"
                          >
                            {lang === 'id' ? opt.labelId : opt.labelEn}
                          </option>
                        ))}
                      </select>
                      {blk.condition === 'score_gte' && (
                        <input
                          type="number"
                          value={blk.conditionValue}
                          onChange={(e) =>
                            updateBlock(blk.id, {
                              conditionValue: Number(e.target.value) || 0,
                            })
                          }
                          className="w-16 px-1.5 py-0.5 rounded bg-slate-50 dark:bg-[#0B0D11] border border-slate-200 dark:border-[#2A3040] font-mono text-xs text-slate-900 dark:text-white shrink-0"
                        />
                      )}
                    </div>
                  </div>

                  {/* THEN / MAKA */}
                  <div className="p-2.5 rounded-lg bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-1 min-w-0">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                      <span>{lang === 'id' ? 'MAKA (AKSI)' : 'THEN (ACTION)'}</span>
                    </span>
                    <select
                      value={blk.action}
                      onChange={(e) =>
                        updateBlock(blk.id, { action: e.target.value as LogicActionKind })
                      }
                      className="w-full min-w-0 bg-transparent text-xs font-medium text-slate-900 dark:text-white focus:outline-none"
                    >
                      {ACTION_OPTIONS.map((opt) => (
                        <option
                          key={opt.value}
                          value={opt.value}
                          className="bg-white dark:bg-[#13161C]"
                        >
                          {lang === 'id' ? opt.labelId : opt.labelEn}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Action Parameter + Audio Binding Row */}
                <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <label className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] text-xs">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
                      {lang === 'id' ? 'Nilai:' : 'Value:'}
                    </span>
                    <input
                      type="text"
                      value={blk.actionValue}
                      placeholder={
                        actionMeta
                          ? lang === 'id'
                            ? actionMeta.placeholderId
                            : actionMeta.placeholderEn
                          : ''
                      }
                      onChange={(e) => updateBlock(blk.id, { actionValue: e.target.value })}
                      className="flex-1 min-w-0 bg-transparent font-mono text-xs text-slate-900 dark:text-white focus:outline-none"
                    />
                  </label>

                  <label className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] text-xs">
                    <Volume2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <select
                      value={blk.audioKey || ''}
                      onChange={(e) =>
                        updateBlock(blk.id, { audioKey: e.target.value || undefined })
                      }
                      className="flex-1 min-w-0 bg-transparent text-xs text-slate-900 dark:text-white focus:outline-none"
                    >
                      {PRESET_AUDIO_KEYS.map((p) => (
                        <option
                          key={p.key || 'none'}
                          value={p.key}
                          className="bg-white dark:bg-[#13161C]"
                        >
                          {lang === 'id' ? p.labelId : p.labelEn}
                        </option>
                      ))}
                      {project.audioAssets.length > 0 && (
                        <optgroup label={lang === 'id' ? 'Audio Unggahan Anda' : 'Uploaded Audio'}>
                          {project.audioAssets.map((a) => (
                            <option
                              key={a.id}
                              value={a.key}
                              className="bg-white dark:bg-[#13161C]"
                            >
                              [{a.category.toUpperCase()}] {a.key}
                            </option>
                          ))}
                        </optgroup>
                      )}
                    </select>
                  </label>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
