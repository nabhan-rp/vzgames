/**
 * VZ Game Maker Studio Engine (Pure, Deterministic, Unit-Testable)
 * Powers:
 * - Drag & Drop 2D Scene Entities
 * - Visual Event-Condition-Action Logic Blocks
 * - Virtual Folder Tree & Multi-File Code Editor (HTML, CSS, JS, JSON)
 * - Custom Audio Asset Uploads (SFX, Backsound/BGM, UI, Ambient)
 * - Community Multiplayer Modes (Solo, Multiplayer Lokal, Multiplayer Online, Triple Mode)
 * - Live HTML5 Canvas + Web Audio + Multiplayer Bridge Compiler
 */

export type StudioPlayMode = 'solo' | 'local' | 'online' | 'triple';

export type StudioAudioCategory = 'sfx' | 'bgm' | 'ui' | 'ambient';

export interface StudioAudioAsset {
  id: string;
  key: string;
  fileName: string;
  category: StudioAudioCategory;
  mimeType: string;
  dataUrl: string;
  sizeBytes: number;
  loop: boolean;
  volume: number;
}

export type SceneEntityKind =
  | 'player'
  | 'player2'
  | 'platform'
  | 'coin'
  | 'enemy'
  | 'goal'
  | 'hazard'
  | 'label';

export interface SceneEntity {
  id: string;
  kind: SceneEntityKind;
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  speed: number;
  points: number;
  text?: string;
  audioKey?: string;
}

export type LogicEventKind =
  | 'on_start'
  | 'on_touch_coin'
  | 'on_touch_enemy'
  | 'on_touch_goal'
  | 'on_click_canvas'
  | 'on_online_move';

export type LogicConditionKind = 'always' | 'score_gte' | 'mode_is_online';

export type LogicActionKind =
  | 'add_score'
  | 'play_audio'
  | 'show_banner'
  | 'win_game'
  | 'reset_player'
  | 'broadcast_online'
  | 'spawn_particles';

export interface LogicBlock {
  id: string;
  enabled: boolean;
  label: string;
  event: LogicEventKind;
  condition: LogicConditionKind;
  conditionValue: number;
  action: LogicActionKind;
  actionValue: string;
  audioKey?: string;
}

export interface StudioExtraFile {
  path: string;
  language: 'js' | 'css' | 'json';
  content: string;
}

export interface StudioProjectState {
  codeMode: 'visual_sync' | 'manual';
  playMode: StudioPlayMode;
  maxPlayers: number;
  canvasWidth: number;
  canvasHeight: number;
  backgroundColor: string;
  gravity: number;
  entities: SceneEntity[];
  logicBlocks: LogicBlock[];
  audioAssets: StudioAudioAsset[];
  extraFiles: StudioExtraFile[];
}

export const ALLOWED_AUDIO_MIME_TYPES = new Set([
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
  'audio/wave',
  'audio/ogg',
  'audio/webm',
  'audio/mp4',
  'audio/aac',
]);

export const MAX_AUDIO_ASSET_BYTES = 300 * 1024; // 300 KB per uploaded audio clip
export const MAX_TOTAL_AUDIO_BYTES = 900 * 1024; // 900 KB combined audio budget per game
export const STUDIO_MANIFEST_START = '/*__VZ_STUDIO_MANIFEST_START__';
export const STUDIO_MANIFEST_END = '__VZ_STUDIO_MANIFEST_END__*/';

export function sanitizeAudioKey(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/\.[^.]+$/, '')
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 32);
  return cleaned || 'sound_clip';
}

export function validateAudioUpload(params: {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  dataUrl: string;
  existingTotalBytes: number;
}): { ok: true } | { ok: false; errorId: string; errorEn: string } {
  const mime = (params.mimeType || '').toLowerCase().trim();
  const extOk = /\.(mp3|wav|ogg|webm|m4a|aac)$/i.test(params.fileName || '');
  if (!ALLOWED_AUDIO_MIME_TYPES.has(mime) && !extOk) {
    return {
      ok: false,
      errorId: 'Format audio harus MP3, WAV, OGG, WEBM, atau M4A.',
      errorEn: 'Audio format must be MP3, WAV, OGG, WEBM, or M4A.',
    };
  }
  if (!params.dataUrl.startsWith('data:audio/')) {
    return {
      ok: false,
      errorId: 'Data berkas audio tidak valid.',
      errorEn: 'Invalid audio file data.',
    };
  }
  if (params.sizeBytes <= 0 || params.sizeBytes > MAX_AUDIO_ASSET_BYTES) {
    return {
      ok: false,
      errorId: 'Ukuran 1 berkas audio maksimal 300 KB agar ringan di browser & R2.',
      errorEn: 'Each audio file must be under 300 KB for fast web & R2 loading.',
    };
  }
  if (params.existingTotalBytes + params.sizeBytes > MAX_TOTAL_AUDIO_BYTES) {
    return {
      ok: false,
      errorId: 'Total seluruh aset audio melebihi batas 900 KB per game.',
      errorEn: 'Combined audio assets exceed the 900 KB per-game limit.',
    };
  }
  return { ok: true };
}

export function createDefaultStudioProject(
  playMode: StudioPlayMode = 'triple'
): StudioProjectState {
  const entities: SceneEntity[] = [
    {
      id: 'ent-p1',
      kind: 'player',
      name: 'Pemain 1 (WASD)',
      x: 56,
      y: 280,
      w: 36,
      h: 36,
      color: '#2563eb',
      speed: 220,
      points: 0,
    },
    ...(playMode !== 'solo'
      ? [
          {
            id: 'ent-p2',
            kind: 'player2' as SceneEntityKind,
            name: 'Pemain 2 (Panah)',
            x: 540,
            y: 280,
            w: 36,
            h: 36,
            color: '#e11d48',
            speed: 220,
            points: 0,
          },
        ]
      : []),
    {
      id: 'ent-floor',
      kind: 'platform',
      name: 'Lantai Arena',
      x: 20,
      y: 356,
      w: 600,
      h: 26,
      color: '#334155',
      speed: 0,
      points: 0,
    },
    {
      id: 'ent-plat-mid',
      kind: 'platform',
      name: 'Platform Tengah',
      x: 210,
      y: 248,
      w: 220,
      h: 18,
      color: '#475569',
      speed: 0,
      points: 0,
    },
    {
      id: 'ent-coin-1',
      kind: 'coin',
      name: 'Koin Energi A',
      x: 165,
      y: 295,
      w: 26,
      h: 26,
      color: '#f59e0b',
      speed: 0,
      points: 25,
      audioKey: 'pickup_sfx',
    },
    {
      id: 'ent-coin-2',
      kind: 'coin',
      name: 'Koin Energi B',
      x: 306,
      y: 204,
      w: 26,
      h: 26,
      color: '#f59e0b',
      speed: 0,
      points: 35,
      audioKey: 'pickup_sfx',
    },
    {
      id: 'ent-coin-3',
      kind: 'coin',
      name: 'Koin Energi C',
      x: 460,
      y: 295,
      w: 26,
      h: 26,
      color: '#f59e0b',
      speed: 0,
      points: 25,
      audioKey: 'pickup_sfx',
    },
    {
      id: 'ent-enemy-1',
      kind: 'enemy',
      name: 'Drone Patroli',
      x: 298,
      y: 316,
      w: 34,
      h: 34,
      color: '#ef4444',
      speed: 115,
      points: -15,
      audioKey: 'hit_sfx',
    },
    {
      id: 'ent-goal',
      kind: 'goal',
      name: 'Portal Finis',
      x: 296,
      y: 96,
      w: 44,
      h: 44,
      color: '#10b981',
      speed: 0,
      points: 100,
      audioKey: 'victory_sfx',
    },
  ];

  const logicBlocks: LogicBlock[] = [
    {
      id: 'blk-start-bgm',
      enabled: true,
      label: 'Saat Game Mulai → Putar Backsound',
      event: 'on_start',
      condition: 'always',
      conditionValue: 0,
      action: 'play_audio',
      actionValue: 'theme_bgm',
      audioKey: 'theme_bgm',
    },
    {
      id: 'blk-coin-score',
      enabled: true,
      label: 'Sentuh Koin → Tambah +25 Poin & Suara Pickup',
      event: 'on_touch_coin',
      condition: 'always',
      conditionValue: 0,
      action: 'add_score',
      actionValue: '25',
      audioKey: 'pickup_sfx',
    },
    {
      id: 'blk-coin-burst',
      enabled: true,
      label: 'Sentuh Koin → Efek Partikel & Sinkron Online',
      event: 'on_touch_coin',
      condition: 'always',
      conditionValue: 0,
      action: 'broadcast_online',
      actionValue: 'coin_collected',
    },
    {
      id: 'blk-enemy-hit',
      enabled: true,
      label: 'Kena Musuh → Reset Posisi & SFX Benturan',
      event: 'on_touch_enemy',
      condition: 'always',
      conditionValue: 0,
      action: 'reset_player',
      actionValue: '-10',
      audioKey: 'hit_sfx',
    },
    {
      id: 'blk-goal-win',
      enabled: true,
      label: 'Sentuh Portal Finis (Skor >= 50) → Menang!',
      event: 'on_touch_goal',
      condition: 'score_gte',
      conditionValue: 50,
      action: 'win_game',
      actionValue: 'Misi Arena Selesai!',
      audioKey: 'victory_sfx',
    },
  ];

  return {
    codeMode: 'visual_sync',
    playMode,
    maxPlayers: playMode === 'solo' ? 1 : playMode === 'local' ? 2 : 4,
    canvasWidth: 640,
    canvasHeight: 400,
    backgroundColor: '#0f172a',
    gravity: 0,
    entities,
    logicBlocks,
    audioAssets: [],
    extraFiles: [
      {
        path: 'src/audio-map.json',
        language: 'json',
        content: JSON.stringify(
          {
            channels: ['bgm', 'sfx', 'ui', 'ambient'],
            note: 'Unggah berkas MP3/WAV/OGG di tab Aset Suara atau pakai synth bawaan vzAudio.',
          },
          null,
          2
        ),
      },
    ],
  };
}

export function createEntityFromPrefab(
  kind: SceneEntityKind,
  x: number,
  y: number,
  count: number
): SceneEntity {
  const clampedX = Math.max(0, Math.min(580, Math.round(x)));
  const clampedY = Math.max(0, Math.min(350, Math.round(y)));
  const id = `ent-${kind}-${Date.now().toString(36)}-${count}`;
  switch (kind) {
    case 'player':
      return { id, kind, name: 'Pemain 1', x: clampedX, y: clampedY, w: 36, h: 36, color: '#2563eb', speed: 220, points: 0 };
    case 'player2':
      return { id, kind, name: 'Pemain 2', x: clampedX, y: clampedY, w: 36, h: 36, color: '#e11d48', speed: 220, points: 0 };
    case 'platform':
      return { id, kind, name: `Platform ${count + 1}`, x: clampedX, y: clampedY, w: 140, h: 20, color: '#475569', speed: 0, points: 0 };
    case 'coin':
      return { id, kind, name: `Koin ${count + 1}`, x: clampedX, y: clampedY, w: 26, h: 26, color: '#f59e0b', speed: 0, points: 25, audioKey: 'pickup_sfx' };
    case 'enemy':
      return { id, kind, name: `Musuh ${count + 1}`, x: clampedX, y: clampedY, w: 34, h: 34, color: '#ef4444', speed: 120, points: -15, audioKey: 'hit_sfx' };
    case 'goal':
      return { id, kind, name: 'Portal Finis', x: clampedX, y: clampedY, w: 44, h: 44, color: '#10b981', speed: 0, points: 100, audioKey: 'victory_sfx' };
    case 'hazard':
      return { id, kind, name: `Ranjau ${count + 1}`, x: clampedX, y: clampedY, w: 30, h: 30, color: '#f97316', speed: 0, points: -20, audioKey: 'hit_sfx' };
    case 'label':
    default:
      return { id, kind: 'label', name: `Teks ${count + 1}`, x: clampedX, y: clampedY, w: 150, h: 28, color: '#f8fafc', speed: 0, points: 0, text: 'Zona Aksi' };
  }
}

export function moveSceneEntity(
  project: StudioProjectState,
  entityId: string,
  x: number,
  y: number,
  snapGrid = 8
): StudioProjectState {
  const snap = (v: number) => (snapGrid > 1 ? Math.round(v / snapGrid) * snapGrid : Math.round(v));
  return {
    ...project,
    entities: project.entities.map((ent) => {
      if (ent.id !== entityId) return ent;
      const nx = Math.max(0, Math.min(project.canvasWidth - ent.w, snap(x)));
      const ny = Math.max(0, Math.min(project.canvasHeight - ent.h, snap(y)));
      return { ...ent, x: nx, y: ny };
    }),
  };
}

export function updateSceneEntity(
  project: StudioProjectState,
  entityId: string,
  patch: Partial<SceneEntity>
): StudioProjectState {
  return {
    ...project,
    entities: project.entities.map((ent) =>
      ent.id === entityId ? { ...ent, ...patch } : ent
    ),
  };
}

export function removeSceneEntity(
  project: StudioProjectState,
  entityId: string
): StudioProjectState {
  return {
    ...project,
    entities: project.entities.filter((ent) => ent.id !== entityId),
  };
}

export function addLogicBlock(
  project: StudioProjectState,
  block: Omit<LogicBlock, 'id'>
): StudioProjectState {
  return {
    ...project,
    logicBlocks: [
      ...project.logicBlocks,
      { ...block, id: `blk-${Date.now().toString(36)}-${project.logicBlocks.length}` },
    ],
  };
}

export function removeLogicBlock(
  project: StudioProjectState,
  blockId: string
): StudioProjectState {
  return {
    ...project,
    logicBlocks: project.logicBlocks.filter((b) => b.id !== blockId),
  };
}

export function toggleLogicBlock(
  project: StudioProjectState,
  blockId: string
): StudioProjectState {
  return {
    ...project,
    logicBlocks: project.logicBlocks.map((b) =>
      b.id === blockId ? { ...b, enabled: !b.enabled } : b
    ),
  };
}

export function mapPlayModeToRecordMultiplayer(
  playMode: StudioPlayMode
): 'local' | 'online' | undefined {
  if (playMode === 'online' || playMode === 'triple') return 'online';
  if (playMode === 'local') return 'local';
  return undefined;
}

/**
 * Generates an executable HTML/CSS/JS 2D Game Engine bundle from Visual Entities,
 * Logic Blocks, Audio Assets, and Multiplayer Mode.
 */
export function compileStudioProjectToBundle(
  project: StudioProjectState,
  gameTitle = 'VZ Studio Game'
): { html: string; css: string; js: string } {
  const safeConfigJson = JSON.stringify({
    title: gameTitle,
    playMode: project.playMode,
    maxPlayers: project.maxPlayers,
    canvasWidth: project.canvasWidth,
    canvasHeight: project.canvasHeight,
    backgroundColor: project.backgroundColor,
    gravity: project.gravity,
    entities: project.entities,
    logicBlocks: project.logicBlocks.filter((b) => b.enabled),
  }).replace(/<\/script/gi, '<\\/script');

  const html = `<div class="vz-stage-wrap">
  <header class="vz-hud">
    <div class="vz-hud-left">
      <strong id="vz-title">${gameTitle.replace(/</g, '&lt;')}</strong>
      <span id="vz-mode-tag">${project.playMode.toUpperCase()}</span>
    </div>
    <div class="vz-hud-right">
      <span id="vz-p1-score">P1: 0</span>
      <span id="vz-p2-score" style="${project.playMode === 'solo' ? 'display:none' : ''}">P2: 0</span>
      <button id="vz-reset-btn" type="button">Ulang</button>
    </div>
  </header>
  <canvas id="vz-canvas" width="${project.canvasWidth}" height="${project.canvasHeight}"></canvas>
  <footer class="vz-footer">
    <span id="vz-banner">Gerakkan P1 (WASD)${project.playMode !== 'solo' ? ' · P2 (Panah)' : ''} · Klik kanvas untuk burst!</span>
    <span id="vz-mp-status">${project.playMode === 'online' || project.playMode === 'triple' ? 'Siap Sinkron Online' : 'Offline Lokal'}</span>
  </footer>
</div>`;

  const css = `body { background: #090d16; color: #f8fafc; display: flex; align-items: center; justify-content: center; }
.vz-stage-wrap { width: 100%; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; padding: 10px; }
.vz-hud, .vz-footer { width: min(100%, ${project.canvasWidth}px); display: flex; align-items: center; justify-content: space-between; gap: 10px; font-size: 12px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
.vz-hud-left, .vz-hud-right { display: flex; align-items: center; gap: 10px; }
#vz-mode-tag { color: #60a5fa; font-weight: 700; }
#vz-reset-btn { padding: 4px 10px; border-radius: 6px; border: 1px solid #334155; background: #1e293b; color: #f8fafc; cursor: pointer; font-size: 11px; font-weight: 600; }
#vz-reset-btn:hover { border-color: #3b82f6; }
#vz-canvas { width: min(100%, ${project.canvasWidth}px); aspect-ratio: ${project.canvasWidth} / ${project.canvasHeight}; border-radius: 12px; border: 1px solid #1e293b; background: ${project.backgroundColor}; display: block; touch-action: none; }
.vz-footer { color: #94a3b8; font-size: 11px; }`;

  const js = `// Compiled by VZ Game Maker Studio (Visual Canvas + Logic Blocks + Audio + Multiplayer)
const VZ_SCENE = ${safeConfigJson};

const canvas = document.getElementById('vz-canvas');
const ctx = canvas.getContext('2d');
const p1El = document.getElementById('vz-p1-score');
const p2El = document.getElementById('vz-p2-score');
const bannerEl = document.getElementById('vz-banner');
const mpStatusEl = document.getElementById('vz-mp-status');
const resetBtn = document.getElementById('vz-reset-btn');

let entities = [];
let particles = [];
let keys = {};
let scores = { 1: 0, 2: 0 };
let won = false;
let onlinePeers = {};

function cloneEntities() {
  return VZ_SCENE.entities.map(e => ({
    ...e,
    startX: e.x,
    startY: e.y,
    dir: 1,
    collected: false
  }));
}

function triggerAudio(key, fallbackType) {
  if (window.vzAudio) {
    if (key && window.vzAudio.has(key)) {
      window.vzAudio.play(key);
      return;
    }
    window.vzAudio.playPreset(fallbackType || 'pickup');
  }
}

function spawnParticles(x, y, color) {
  for (let i = 0; i < 12; i++) {
    const ang = (Math.PI * 2 * i) / 12;
    const spd = 60 + Math.random() * 90;
    particles.push({ x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, life: 0.45, color });
  }
}

function runLogic(eventName, actorSeat, extra) {
  for (const blk of VZ_SCENE.logicBlocks) {
    if (blk.event !== eventName) continue;
    const actorScore = scores[actorSeat] || 0;
    if (blk.condition === 'score_gte' && actorScore < Number(blk.conditionValue || 0)) continue;
    if (blk.condition === 'mode_is_online' && !(window.vzGamesBridge && window.vzGamesBridge.multiplayer && window.vzGamesBridge.multiplayer.roomCode)) continue;

    if (blk.audioKey) {
      triggerAudio(blk.audioKey, eventName === 'on_touch_enemy' ? 'hit' : eventName === 'on_touch_goal' ? 'victory' : 'pickup');
    }

    if (blk.action === 'add_score') {
      const pts = Number(blk.actionValue) || (extra && extra.points) || 10;
      scores[actorSeat] = (scores[actorSeat] || 0) + pts;
    } else if (blk.action === 'play_audio') {
      triggerAudio(blk.actionValue || blk.audioKey, eventName === 'on_start' ? 'bgm' : 'pickup');
    } else if (blk.action === 'show_banner') {
      bannerEl.textContent = blk.actionValue || 'Aksi dipicu!';
    } else if (blk.action === 'spawn_particles' && extra) {
      spawnParticles(extra.x || 320, extra.y || 200, extra.color || '#38bdf8');
    } else if (blk.action === 'reset_player' && extra && extra.player) {
      extra.player.x = extra.player.startX;
      extra.player.y = extra.player.startY;
      const pen = Number(blk.actionValue) || 0;
      if (pen !== 0) scores[actorSeat] = Math.max(0, (scores[actorSeat] || 0) + pen);
      bannerEl.textContent = 'P' + actorSeat + ' terkena rintangan!';
    } else if (blk.action === 'broadcast_online') {
      if (window.vzGamesBridge && window.vzGamesBridge.multiplayer) {
        window.vzGamesBridge.multiplayer.sendMove({ kind: blk.actionValue || eventName, score: scores[actorSeat] || 0 });
      }
    } else if (blk.action === 'win_game') {
      won = true;
      bannerEl.textContent = (blk.actionValue || 'Menang!') + ' (P' + actorSeat + ': ' + scores[actorSeat] + ' pts)';
      if (window.vzGamesBridge) window.vzGamesBridge.reportScore(scores[actorSeat] || 100, 'Studio Arena');
    }
  }
}

function resetGame() {
  entities = cloneEntities();
  particles = [];
  scores = { 1: 0, 2: 0 };
  won = false;
  bannerEl.textContent = 'Arena siap! Kumpulkan koin & capai Portal Finis.';
  runLogic('on_start', 1, {});
}

function overlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

window.addEventListener('keydown', (e) => {
  keys[e.key.toLowerCase()] = true;
  if (['arrowup','arrowdown','arrowleft','arrowright',' '].includes(e.key.toLowerCase())) e.preventDefault();
});
window.addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });

canvas.addEventListener('pointerdown', (e) => {
  const rect = canvas.getBoundingClientRect();
  const cx = ((e.clientX - rect.left) / rect.width) * canvas.width;
  const cy = ((e.clientY - rect.top) / rect.height) * canvas.height;
  spawnParticles(cx, cy, '#60a5fa');
  triggerAudio('click_ui', 'click');
  runLogic('on_click_canvas', 1, { x: cx, y: cy, color: '#60a5fa' });
  const p1 = entities.find(ent => ent.kind === 'player');
  if (p1 && !won) {
    p1.x = Math.max(0, Math.min(canvas.width - p1.w, cx - p1.w / 2));
    p1.y = Math.max(0, Math.min(canvas.height - p1.h, cy - p1.h / 2));
  }
});

resetBtn.addEventListener('click', () => {
  triggerAudio('click_ui', 'click');
  resetGame();
});

if (window.vzGamesBridge && window.vzGamesBridge.multiplayer) {
  window.vzGamesBridge.multiplayer.onState((snap) => {
    if (!snap) return;
    mpStatusEl.textContent = 'Room ' + (snap.code || '-') + ' · ' + (snap.players ? snap.players.length : 1) + ' Pemain';
    if (snap.state && snap.state.scores) {
      onlinePeers = snap.state.scores;
    }
  });
  window.vzGamesBridge.multiplayer.onSync((msg) => {
    if (msg && msg.payload && msg.fromSeat) {
      onlinePeers[msg.fromSeat] = msg.payload;
      runLogic('on_online_move', msg.fromSeat, msg.payload);
    }
  });
}

let lastTs = performance.now();
let syncAccum = 0;

function update(dt) {
  if (won) return;
  const p1 = entities.find(e => e.kind === 'player');
  const p2 = entities.find(e => e.kind === 'player2');

  if (p1) {
    let dx = 0, dy = 0;
    if (keys['a'] || (VZ_SCENE.playMode === 'solo' && keys['arrowleft'])) dx -= 1;
    if (keys['d'] || (VZ_SCENE.playMode === 'solo' && keys['arrowright'])) dx += 1;
    if (keys['w'] || (VZ_SCENE.playMode === 'solo' && keys['arrowup'])) dy -= 1;
    if (keys['s'] || (VZ_SCENE.playMode === 'solo' && keys['arrowdown'])) dy += 1;
    p1.x = Math.max(0, Math.min(canvas.width - p1.w, p1.x + dx * p1.speed * dt));
    p1.y = Math.max(0, Math.min(canvas.height - p1.h, p1.y + dy * p1.speed * dt));
  }

  if (p2) {
    let dx = 0, dy = 0;
    if (keys['arrowleft']) dx -= 1;
    if (keys['arrowright']) dx += 1;
    if (keys['arrowup']) dy -= 1;
    if (keys['arrowdown']) dy += 1;
    p2.x = Math.max(0, Math.min(canvas.width - p2.w, p2.x + dx * p2.speed * dt));
    p2.y = Math.max(0, Math.min(canvas.height - p2.h, p2.y + dy * p2.speed * dt));
  }

  for (const ent of entities) {
    if (ent.kind === 'enemy' && ent.speed > 0) {
      ent.x += ent.dir * ent.speed * dt;
      if (ent.x <= 16 || ent.x + ent.w >= canvas.width - 16) ent.dir *= -1;
    }
  }

  const players = [
    p1 ? { seat: 1, ent: p1 } : null,
    p2 ? { seat: 2, ent: p2 } : null,
  ].filter(Boolean);

  for (const pl of players) {
    for (const ent of entities) {
      if (ent.collected || ent === pl.ent) continue;
      if (!overlap(pl.ent, ent)) continue;

      if (ent.kind === 'coin') {
        ent.collected = true;
        spawnParticles(ent.x + ent.w / 2, ent.y + ent.h / 2, ent.color);
        if (ent.audioKey) triggerAudio(ent.audioKey, 'pickup');
        runLogic('on_touch_coin', pl.seat, { x: ent.x, y: ent.y, color: ent.color, points: ent.points });
      } else if (ent.kind === 'enemy' || ent.kind === 'hazard') {
        spawnParticles(pl.ent.x + pl.ent.w / 2, pl.ent.y + pl.ent.h / 2, '#ef4444');
        if (ent.audioKey) triggerAudio(ent.audioKey, 'hit');
        runLogic('on_touch_enemy', pl.seat, { player: pl.ent, x: ent.x, y: ent.y });
      } else if (ent.kind === 'goal') {
        runLogic('on_touch_goal', pl.seat, { x: ent.x, y: ent.y, color: ent.color });
      }
    }
  }

  syncAccum += dt;
  if (syncAccum > 0.25 && p1 && window.vzGamesBridge && window.vzGamesBridge.multiplayer && window.vzGamesBridge.multiplayer.roomCode) {
    syncAccum = 0;
    window.vzGamesBridge.multiplayer.sendSync({ x: Math.round(p1.x), y: Math.round(p1.y), score: scores[1] || 0 });
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const pt = particles[i];
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.life -= dt;
    if (pt.life <= 0) particles.splice(i, 1);
  }

  p1El.textContent = 'P1: ' + (scores[1] || 0);
  if (p2El) p2El.textContent = 'P2: ' + (scores[2] || 0);
}

function draw() {
  ctx.fillStyle = VZ_SCENE.backgroundColor || '#0f172a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle grid
  ctx.strokeStyle = 'rgba(148,163,184,0.08)';
  ctx.lineWidth = 1;
  for (let gx = 0; gx < canvas.width; gx += 32) {
    ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, canvas.height); ctx.stroke();
  }
  for (let gy = 0; gy < canvas.height; gy += 32) {
    ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(canvas.width, gy); ctx.stroke();
  }

  for (const ent of entities) {
    if (ent.collected) continue;
    ctx.fillStyle = ent.color;
    if (ent.kind === 'coin' || ent.kind === 'goal') {
      ctx.beginPath();
      ctx.arc(ent.x + ent.w / 2, ent.y + ent.h / 2, Math.min(ent.w, ent.h) / 2, 0, Math.PI * 2);
      ctx.fill();
    } else if (ent.kind === 'label') {
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.fillText(ent.text || ent.name, ent.x, ent.y + 18);
    } else {
      ctx.fillRect(ent.x, ent.y, ent.w, ent.h);
    }
    if (ent.kind === 'player' || ent.kind === 'player2') {
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11px monospace';
      ctx.fillText(ent.kind === 'player' ? 'P1' : 'P2', ent.x + 10, ent.y + 22);
    }
  }

  for (const pt of particles) {
    ctx.globalAlpha = Math.max(0, pt.life * 2);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - 2, pt.y - 2, 5, 5);
  }
  ctx.globalAlpha = 1;
}

function loop(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

resetGame();
requestAnimationFrame(loop);
`;

  return { html, css, js };
}

/**
 * Appends a serialized StudioProjectState comment block onto sourceJs so D1/R2 saves
 * preserve visual scenes, logic blocks, custom audio uploads, extra files, and multiplayer modes.
 */
export function embedStudioProjectManifest(
  sourceJs: string,
  project: StudioProjectState
): string {
  const stripped = stripStudioProjectManifest(sourceJs);
  const serialized = JSON.stringify(project).replace(/\*\//g, '*\\/');
  return `${stripped}\n\n${STUDIO_MANIFEST_START}\n${serialized}\n${STUDIO_MANIFEST_END}`;
}

export function stripStudioProjectManifest(sourceJs: string): string {
  const startIdx = sourceJs.indexOf(STUDIO_MANIFEST_START);
  if (startIdx === -1) return sourceJs;
  const endIdx = sourceJs.indexOf(STUDIO_MANIFEST_END, startIdx);
  if (endIdx === -1) return sourceJs.slice(0, startIdx).trimEnd();
  return (
    sourceJs.slice(0, startIdx) +
    sourceJs.slice(endIdx + STUDIO_MANIFEST_END.length)
  ).trim();
}

export function extractStudioProjectManifest(
  sourceJs?: string
): StudioProjectState | null {
  if (!sourceJs) return null;
  const startIdx = sourceJs.indexOf(STUDIO_MANIFEST_START);
  if (startIdx === -1) return null;
  const endIdx = sourceJs.indexOf(STUDIO_MANIFEST_END, startIdx);
  if (endIdx === -1) return null;
  const raw = sourceJs
    .slice(startIdx + STUDIO_MANIFEST_START.length, endIdx)
    .trim()
    .replace(/\*\\\//g, '*/');
  try {
    const parsed = JSON.parse(raw) as Partial<StudioProjectState>;
    if (!parsed || typeof parsed !== 'object') return null;
    const base = createDefaultStudioProject(parsed.playMode || 'solo');
    return {
      ...base,
      ...parsed,
      entities: Array.isArray(parsed.entities) ? parsed.entities : base.entities,
      logicBlocks: Array.isArray(parsed.logicBlocks) ? parsed.logicBlocks : base.logicBlocks,
      audioAssets: Array.isArray(parsed.audioAssets) ? parsed.audioAssets : [],
      extraFiles: Array.isArray(parsed.extraFiles) ? parsed.extraFiles : base.extraFiles,
    };
  } catch {
    return null;
  }
}
