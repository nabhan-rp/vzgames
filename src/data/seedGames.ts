import type { DailyChallenge, GameRecord, ScoreEntry } from '../types/games';

export interface StarterTemplate {
  id: string;
  labelId: string;
  labelEn: string;
  summaryId: string;
  summaryEn: string;
  routingKind: 'mini' | 'standalone';
  html: string;
  css: string;
  js: string;
}

export const CREATOR_STARTER_TEMPLATES: StarterTemplate[] = [
  {
    id: 'canvas-arcade',
    labelId: 'Kanvas Arcade 2D',
    labelEn: '2D Canvas Arcade',
    summaryId: 'Template arena refleks berbasis HTML5 Canvas dengan skor langsung ke VZ Games.',
    summaryEn: 'Reflex arena template built with HTML5 Canvas and live score bridge to VZ Games.',
    routingKind: 'standalone',
    html: `<main class="stage">
  <header class="hud">
    <div><span>SKOR</span><strong id="score">0</strong></div>
    <div><span>NYAWA</span><strong id="hp">3</strong></div>
    <button id="btn-reset" type="button">Ulangi</button>
  </header>
  <canvas id="c" width="640" height="400"></canvas>
  <p class="hint">Gerakkan kursor atau sentuh layar untuk menangkap orb biru dan hindari meteor merah.</p>
</main>`,
    css: `body { background: #0b0d11; color: #f8fafc; }
.stage { display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100vh; gap: 12px; padding: 16px; }
.hud { display: flex; align-items: center; gap: 24px; font-size: 13px; }
.hud span { display: block; font-size: 10px; color: #94a3b8; letter-spacing: 0.08em; }
.hud strong { font-size: 20px; font-variant-numeric: tabular-nums; }
.hud button { background: #2563eb; color: #fff; border: 0; border-radius: 8px; padding: 8px 14px; font-weight: 600; cursor: pointer; }
canvas { width: min(100%, 640px); height: auto; aspect-ratio: 16/10; background: #13161c; border: 1px solid #232732; border-radius: 12px; }
.hint { margin: 0; font-size: 12px; color: #94a3b8; }`,
    js: `const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const hpEl = document.getElementById('hp');
let playerX = 320, score = 0, hp = 3, items = [], alive = true;

function reset() {
  score = 0; hp = 3; items = []; alive = true;
  scoreEl.textContent = '0'; hpEl.textContent = '3';
}
document.getElementById('btn-reset').addEventListener('click', reset);

function updatePointer(clientX) {
  const rect = canvas.getBoundingClientRect();
  playerX = Math.max(24, Math.min(canvas.width - 24, ((clientX - rect.left) / rect.width) * canvas.width));
}
canvas.addEventListener('mousemove', (e) => updatePointer(e.clientX));
canvas.addEventListener('touchmove', (e) => { if (e.touches[0]) updatePointer(e.touches[0].clientX); }, { passive: true });

let last = performance.now();
function loop(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  ctx.fillStyle = '#13161c';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (alive) {
    if (Math.random() < dt * 2.4) {
      items.push({ x: 24 + Math.random() * (canvas.width - 48), y: -12, bad: Math.random() < 0.32, v: 130 + Math.random() * 90 });
    }
    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i];
      it.y += it.v * dt;
      ctx.beginPath();
      ctx.arc(it.x, it.y, it.bad ? 11 : 9, 0, Math.PI * 2);
      ctx.fillStyle = it.bad ? '#ef4444' : '#3b82f6';
      ctx.fill();
      if (Math.hypot(it.x - playerX, it.y - 360) < 28) {
        if (it.bad) {
          hp -= 1; hpEl.textContent = String(hp);
          if (hp <= 0) { alive = false; window.vzGamesBridge.reportScore(score, 'Poin'); }
        } else {
          score += 10; scoreEl.textContent = String(score);
        }
        items.splice(i, 1);
      } else if (it.y > canvas.height + 20) {
        items.splice(i, 1);
      }
    }
  } else {
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 26px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText('Permainan Selesai · Skor ' + score, canvas.width / 2, canvas.height / 2);
  }

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(playerX - 28, 354, 56, 12);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);`,
  },
  {
    id: 'trivia-quiz',
    labelId: 'Kuis Wawasan Interaktif',
    labelEn: 'Interactive Trivia Quiz',
    summaryId: 'Kuis pilihan ganda cepat untuk semua usia, cocok untuk mini-game atau subdomain edukasi.',
    summaryEn: 'Fast multiple-choice trivia quiz for all ages, ready for mini-games or standalone subdomains.',
    routingKind: 'mini',
    html: `<main class="wrap">
  <div class="card">
    <p id="meta" class="meta">Pertanyaan 1 / 3</p>
    <h1 id="q">Memuat...</h1>
    <div id="opts" class="opts"></div>
    <p id="status" class="status"></p>
  </div>
</main>`,
    css: `body { background: #fafafa; color: #0f172a; }
.wrap { display: grid; place-items: center; height: 100vh; padding: 20px; }
.card { width: min(100%, 540px); background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 24px; }
.meta { margin: 0 0 8px; font-size: 12px; color: #2563eb; font-weight: 600; }
h1 { margin: 0 0 18px; font-size: 20px; line-height: 1.4; }
.opts { display: grid; gap: 10px; }
.opts button { text-align: left; padding: 12px 14px; border-radius: 10px; border: 1px solid #cbd5e1; background: #fff; font-size: 15px; cursor: pointer; }
.opts button:hover { border-color: #2563eb; background: #eff6ff; }
.status { margin: 16px 0 0; font-size: 13px; color: #475569; font-weight: 600; }`,
    js: `const qs = [
  { q: 'Protokol standar apa yang melayani subdomain *.game.vz.gay secara aman?', a: ['HTTPS / TLS Edge', 'FTP Polos', 'Telnet'], ok: 0 },
  { q: 'Di mana mini-game VZ Games dijalankan?', a: ['Di luar ekosistem', 'Langsung di games.vz.gay', 'Melalui aplikasi desktop'], ok: 1 },
  { q: 'Layanan database SQLite serverless Cloudflare disebut?', a: ['Cloudflare D1', 'LocalStorage', 'MySQL CPanel'], ok: 0 }
];
let idx = 0, score = 0;
function render() {
  const meta = document.getElementById('meta');
  const qEl = document.getElementById('q');
  const opts = document.getElementById('opts');
  const status = document.getElementById('status');
  opts.innerHTML = '';
  if (idx >= qs.length) {
    meta.textContent = 'Selesai';
    qEl.textContent = 'Skor Akhir Anda: ' + score + ' / ' + (qs.length * 100);
    window.vzGamesBridge.reportScore(score, 'Skor Kuis');
    const b = document.createElement('button');
    b.textContent = 'Main Lagi';
    b.onclick = () => { idx = 0; score = 0; status.textContent = ''; render(); };
    opts.appendChild(b);
    return;
  }
  const cur = qs[idx];
  meta.textContent = 'Pertanyaan ' + (idx + 1) + ' / ' + qs.length + ' · Skor ' + score;
  qEl.textContent = cur.q;
  cur.a.forEach((txt, i) => {
    const b = document.createElement('button');
    b.textContent = txt;
    b.onclick = () => {
      if (i === cur.ok) { score += 100; status.textContent = 'Benar! +100 poin'; }
      else { status.textContent = 'Jawaban tepat: ' + cur.a[cur.ok]; }
      idx += 1;
      setTimeout(render, 450);
    };
    opts.appendChild(b);
  });
}
render();`,
  },
  {
    id: 'memory-tap',
    labelId: 'Papan Fokus & Memori',
    labelEn: 'Focus & Memory Board',
    summaryId: 'Papan latihan memori berhuruf besar yang ramah mata untuk pengguna dewasa dan lansia.',
    summaryEn: 'Large-type memory board designed for comfortable play across adults and seniors.',
    routingKind: 'mini',
    html: `<main class="board-wrap">
  <header class="top">
    <strong>Latihan Pasangan Simbol</strong>
    <span id="moves">Langkah: 0</span>
  </header>
  <section id="grid" class="grid"></section>
</main>`,
    css: `body { background: #f8fafc; color: #0f172a; }
.board-wrap { max-width: 440px; margin: 0 auto; padding: 24px 16px; display: flex; flex-direction: column; gap: 16px; }
.top { display: flex; justify-content: space-between; align-items: center; font-size: 16px; }
.grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }
.tile { aspect-ratio: 1; font-size: 26px; font-weight: 700; border-radius: 12px; border: 2px solid #cbd5e1; background: #fff; cursor: pointer; }
.tile.open { background: #eff6ff; border-color: #2563eb; }
.tile.matched { background: #ecfdf5; border-color: #16a34a; color: #15803d; }`,
    js: `const symbols = ['A','B','C','D','E','F','G','H'];
const deck = [...symbols, ...symbols].sort(() => Math.random() - 0.5);
const grid = document.getElementById('grid');
const movesEl = document.getElementById('moves');
let open = [], matched = new Set(), moves = 0;

function draw() {
  grid.innerHTML = '';
  deck.forEach((sym, i) => {
    const btn = document.createElement('button');
    const isOpen = open.includes(i) || matched.has(i);
    btn.className = 'tile' + (matched.has(i) ? ' matched' : isOpen ? ' open' : '');
    btn.textContent = isOpen ? sym : '?';
    btn.onclick = () => {
      if (isOpen || open.length === 2) return;
      open.push(i);
      draw();
      if (open.length === 2) {
        moves += 1; movesEl.textContent = 'Langkah: ' + moves;
        const [a, b] = open;
        if (deck[a] === deck[b]) {
          matched.add(a); matched.add(b); open = [];
          if (matched.size === deck.length) {
            window.vzGamesBridge.reportScore(Math.max(100, 1000 - moves * 20), 'Skor Efisiensi');
          }
          draw();
        } else {
          setTimeout(() => { open = []; draw(); }, 650);
        }
      }
    };
    grid.appendChild(btn);
  });
}
draw();`,
  },
];

export const SEED_GAMES: GameRecord[] = [
  // =========================================================================
  // 6 BUILT-IN MINI GAMES (routingKind: 'mini' -> stays on games.vz.gay/play/:slug)
  // =========================================================================
  {
    id: 'game-kata-nusantara',
    slug: 'kata-nusantara',
    title: 'Kata Nusantara',
    subtitle: 'Tebak kata 5 huruf berbahasa Indonesia & Inggris dengan petunjuk semantik',
    description:
      'Latih perbendaharaan kata dan deduksi logis lewat teka-teki 5 huruf harian maupun bebas. Dirancang dengan ubin kontras tinggi yang nyaman dibaca remaja, dewasa, hingga lansia.',
    routingKind: 'mini',
    category: 'word_language',
    audiences: ['all_ages', 'adults', 'seniors'],
    seniorFriendly: true,
    status: 'published',
    builtinKey: 'kata-nusantara',
    coverTheme: 'cobalt',
    iconName: 'type',
    version: '1.2.0',
    authorId: 'auth0|vz-core-studio',
    authorName: 'VZ Games Studio',
    authorEmail: 'studio@vz.gay',
    playsCount: 18420,
    avgMinutes: 5,
    featured: true,
    createdAt: '2026-10-12T08:00:00.000Z',
    updatedAt: '2026-11-24T10:15:00.000Z',
  },
  {
    id: 'game-cari-kata',
    slug: 'cari-kata',
    title: 'Cari Kata Santai',
    subtitle: 'Pencarian kata berhuruf besar dengan sistem bantuan 4 tingkat tanpa batas waktu',
    description:
      'Permainan pencarian kata tematik yang ramah mata dengan ubin sentuh besar (>=44px), kontras tinggi, serta bantuan bertahap (huruf, arah, baris, posisi awal) tanpa tekanan timer.',
    routingKind: 'mini',
    category: 'memory_focus',
    audiences: ['all_ages', 'adults', 'seniors'],
    seniorFriendly: true,
    status: 'published',
    builtinKey: 'cari-kata',
    coverTheme: 'emerald',
    iconName: 'search',
    version: '1.1.0',
    authorId: 'auth0|vz-core-studio',
    authorName: 'VZ Games Studio',
    authorEmail: 'studio@vz.gay',
    playsCount: 14210,
    avgMinutes: 7,
    featured: true,
    createdAt: '2026-10-18T09:00:00.000Z',
    updatedAt: '2026-11-23T14:20:00.000Z',
  },
  {
    id: 'game-neon-orbit',
    slug: 'neon-orbit',
    title: 'Orbit Reflex',
    subtitle: 'Arcade kanvas 2D berkecepatan tinggi dengan 3 arketipe rintangan & sistem kombo',
    description:
      'Kendalikan wahana pengorbit di jalur konsentris, kumpulkan inti energi, dan hindari Sweeper, Seeker Pulse, serta Orbital Barrier dengan telegraph visual-audio yang presisi.',
    routingKind: 'mini',
    category: 'arcade_reflex',
    audiences: ['teens', 'adults'],
    seniorFriendly: false,
    status: 'published',
    builtinKey: 'neon-orbit',
    coverTheme: 'rose',
    iconName: 'zap',
    version: '1.4.0',
    authorId: 'auth0|vz-core-studio',
    authorName: 'VZ Games Studio',
    authorEmail: 'studio@vz.gay',
    playsCount: 22950,
    avgMinutes: 4,
    featured: true,
    createdAt: '2026-10-20T11:30:00.000Z',
    updatedAt: '2026-11-25T07:45:00.000Z',
  },
  {
    id: 'game-taktik-2048',
    slug: 'taktik-2048',
    title: 'Taktik 2048+',
    subtitle: 'Strategi penggabungan angka papan 4×4 lengkap dengan fitur batal langkah (Undo)',
    description:
      'Susun strategi penggabungan ubin pangkat dua menuju 2048 dan seterusnya. Mendukung tombol arah keyboard (WASD/Panah), tombol navigasi layar, dan 1-langkah Undo.',
    routingKind: 'mini',
    category: 'strategy_board',
    audiences: ['all_ages', 'teens', 'adults'],
    seniorFriendly: true,
    status: 'published',
    builtinKey: 'taktik-2048',
    coverTheme: 'amber',
    iconName: 'grid',
    version: '1.0.5',
    authorId: 'auth0|vz-core-studio',
    authorName: 'VZ Games Studio',
    authorEmail: 'studio@vz.gay',
    playsCount: 16380,
    avgMinutes: 8,
    createdAt: '2026-10-25T10:00:00.000Z',
    updatedAt: '2026-11-22T16:10:00.000Z',
  },
  {
    id: 'game-sudoku-klasik',
    slug: 'sudoku-klasik',
    title: 'Sudoku Klasik',
    subtitle: 'Pilihan papan 6×6 ramah lansia dan papan 9×9 klasik dengan deteksi konflik instan',
    description:
      'Asah ketajaman logika harian dengan dua ukuran papan: mode Santai 6×6 berhuruf ekstra besar dan mode Klasik 9×9, lengkap dengan sorotan konflik otomatis dan petunjuk pintar.',
    routingKind: 'mini',
    category: 'logic_puzzle',
    audiences: ['all_ages', 'adults', 'seniors'],
    seniorFriendly: true,
    status: 'published',
    builtinKey: 'sudoku-klasik',
    coverTheme: 'teal',
    iconName: 'hash',
    version: '1.3.0',
    authorId: 'auth0|vz-core-studio',
    authorName: 'VZ Games Studio',
    authorEmail: 'studio@vz.gay',
    playsCount: 19640,
    avgMinutes: 10,
    createdAt: '2026-11-01T08:00:00.000Z',
    updatedAt: '2026-11-24T19:00:00.000Z',
  },
  {
    id: 'game-sandi-memori',
    slug: 'sandi-memori',
    title: 'Sandi Memori Pro',
    subtitle: 'Latihan memori kerja spasial & urutan nada pentatonik untuk menjaga fokus otak',
    description:
      'Perhatikan pola ubin bernada harmonis lalu ulangi urutannya di setiap ronde. Setiap putaran menambah panjang sekuens untuk melatih daya ingat jangka pendek segala usia.',
    routingKind: 'mini',
    category: 'memory_focus',
    audiences: ['all_ages', 'teens', 'adults', 'seniors'],
    seniorFriendly: true,
    status: 'published',
    builtinKey: 'sandi-memori',
    coverTheme: 'slate',
    iconName: 'brain',
    version: '1.0.2',
    authorId: 'auth0|vz-core-studio',
    authorName: 'VZ Games Studio',
    authorEmail: 'studio@vz.gay',
    playsCount: 11290,
    avgMinutes: 5,
    createdAt: '2026-11-04T09:15:00.000Z',
    updatedAt: '2026-11-21T12:00:00.000Z',
  },
  {
    id: 'game-ranjau-logika',
    slug: 'ranjau-logika',
    title: 'Ranjau Logika',
    subtitle: 'Minesweeper klasik berpetak aman di klik pertama dengan mode Santai 8×8 & Klasik 10×10',
    description:
      'Deduksi lokasi ranjau tersembunyi menggunakan petunjuk angka di sekeliling petak. Dilengkapi tombol khusus Mode Buka dan Mode Bendera agar nyaman di ponsel maupun bagi lansia.',
    routingKind: 'mini',
    category: 'logic_puzzle',
    audiences: ['all_ages', 'teens', 'adults', 'seniors'],
    seniorFriendly: true,
    status: 'published',
    builtinKey: 'ranjau-logika',
    coverTheme: 'slate',
    iconName: 'bomb',
    version: '1.0.0',
    authorId: 'auth0|vz-core-studio',
    authorName: 'VZ Games Studio',
    authorEmail: '',
    playsCount: 9840,
    avgMinutes: 6,
    createdAt: '2026-11-14T08:00:00.000Z',
    updatedAt: '2026-11-26T08:00:00.000Z',
  },
  {
    id: 'game-reversi-duel',
    slug: 'reversi-duel',
    title: 'Reversi Duel',
    subtitle: 'Permainan papan Othello 8×8 melawan bot taktis yang mengincar sudut papan',
    description:
      'Apit keping lawan secara horizontal, vertikal, atau diagonal untuk membalik warnanya. Dilengkapi penanda langkah sah yang jelas untuk belajar strategi dari pemula hingga mahir.',
    routingKind: 'mini',
    category: 'strategy_board',
    audiences: ['all_ages', 'teens', 'adults', 'seniors'],
    seniorFriendly: true,
    status: 'published',
    builtinKey: 'reversi-duel',
    coverTheme: 'emerald',
    iconName: 'disc',
    version: '1.0.0',
    authorId: 'auth0|vz-core-studio',
    authorName: 'VZ Games Studio',
    authorEmail: '',
    playsCount: 8650,
    avgMinutes: 8,
    createdAt: '2026-11-15T08:00:00.000Z',
    updatedAt: '2026-11-26T08:00:00.000Z',
  },
  {
    id: 'game-catur-mini',
    slug: 'catur-mini',
    title: 'Catur Mini 5×6',
    subtitle: 'Duel catur cepat papan 5×6 melawan bot pintar dengan promosi pion otomatis',
    description:
      'Versi ringkas catur klasik dengan Raja, Menteri, Benteng, Kuda, dan Pion di papan 5×6. Cocok untuk sesi taktik cepat 5 menit tanpa harus menyelesaikan partai panjang.',
    routingKind: 'mini',
    category: 'strategy_board',
    audiences: ['all_ages', 'teens', 'adults', 'seniors'],
    seniorFriendly: true,
    status: 'published',
    builtinKey: 'catur-mini',
    coverTheme: 'cobalt',
    iconName: 'crown',
    version: '1.0.0',
    authorId: 'auth0|vz-core-studio',
    authorName: 'VZ Games Studio',
    authorEmail: '',
    playsCount: 10420,
    avgMinutes: 7,
    featured: true,
    createdAt: '2026-11-16T08:00:00.000Z',
    updatedAt: '2026-11-26T08:00:00.000Z',
  },
  {
    id: 'game-nonogram-piksel',
    slug: 'nonogram-piksel',
    title: 'Nonogram Piksel',
    subtitle: 'Teka-teki logika angka untuk mengungkap 6 ilustrasi piksel 5×5 & 7×7',
    description:
      'Gunakan petunjuk angka pada setiap baris dan kolom untuk mengisi kotak yang tepat dan menyingkap gambar piksel tersembunyi. Dilengkapi penanda kosong (X) dan bantuan.',
    routingKind: 'mini',
    category: 'logic_puzzle',
    audiences: ['all_ages', 'teens', 'adults', 'seniors'],
    seniorFriendly: true,
    status: 'published',
    builtinKey: 'nonogram-piksel',
    coverTheme: 'teal',
    iconName: 'grid-3x3',
    version: '1.0.0',
    authorId: 'auth0|vz-core-studio',
    authorName: 'VZ Games Studio',
    authorEmail: '',
    playsCount: 7910,
    avgMinutes: 6,
    createdAt: '2026-11-17T08:00:00.000Z',
    updatedAt: '2026-11-26T08:00:00.000Z',
  },
  {
    id: 'game-hitung-cepat',
    slug: 'hitung-cepat',
    title: 'Hitung Cepat',
    subtitle: 'Latihan aritmetika mental dengan mode Santai tanpa timer & Tantangan 60 detik',
    description:
      'Jaga ketajaman berhitung sehari-hari lewat soal penjumlahan, pengurangan, perkalian, dan pembagian adaptif dengan tombol angka ekstra besar.',
    routingKind: 'mini',
    category: 'memory_focus',
    audiences: ['all_ages', 'teens', 'adults', 'seniors'],
    seniorFriendly: true,
    status: 'published',
    builtinKey: 'hitung-cepat',
    coverTheme: 'amber',
    iconName: 'calculator',
    version: '1.0.0',
    authorId: 'auth0|vz-core-studio',
    authorName: 'VZ Games Studio',
    authorEmail: '',
    playsCount: 9120,
    avgMinutes: 4,
    createdAt: '2026-11-18T08:00:00.000Z',
    updatedAt: '2026-11-26T08:00:00.000Z',
  },
  {
    id: 'game-solitaire-santai',
    slug: 'solitaire-santai',
    title: 'Solitaire Santai',
    subtitle: 'Kartu Klondike klasik di atas meja hijau dengan klik mudah, Undo, & klik ganda otomatis',
    description:
      'Permainan kartu tunggal abadi yang nyaman dimainkan dengan sekali klik tanpa harus menyeret kartu. Dilengkapi tombol Undo dan penataan otomatis ke tumpukan fondasi.',
    routingKind: 'mini',
    category: 'strategy_board',
    audiences: ['all_ages', 'adults', 'seniors'],
    seniorFriendly: true,
    status: 'published',
    builtinKey: 'solitaire-santai',
    coverTheme: 'emerald',
    iconName: 'spade',
    version: '1.0.0',
    authorId: 'auth0|vz-core-studio',
    authorName: 'VZ Games Studio',
    authorEmail: '',
    playsCount: 15320,
    avgMinutes: 10,
    featured: true,
    createdAt: '2026-11-19T08:00:00.000Z',
    updatedAt: '2026-11-26T08:00:00.000Z',
  },
  {
    id: 'game-kuis-nusantara',
    slug: 'kuis-nusantara',
    title: 'Kuis Nusantara',
    subtitle: 'Kuis wawasan geografi Indonesia, budaya, sejarah, dan sains dwibahasa ID/EN',
    description:
      'Uji pengetahuan umum dalam 10 pertanyaan acak setiap sesi lengkap dengan penjelasan fakta singkat seusai menjawab. Menyenangkan untuk dimainkan sendiri maupun bersama keluarga.',
    routingKind: 'mini',
    category: 'word_language',
    audiences: ['all_ages', 'teens', 'adults', 'seniors'],
    seniorFriendly: true,
    status: 'published',
    builtinKey: 'kuis-nusantara',
    coverTheme: 'cobalt',
    iconName: 'globe',
    version: '1.0.0',
    authorId: 'auth0|vz-core-studio',
    authorName: 'VZ Games Studio',
    authorEmail: '',
    playsCount: 12150,
    avgMinutes: 5,
    createdAt: '2026-11-20T08:00:00.000Z',
    updatedAt: '2026-11-26T08:00:00.000Z',
  },
  {
    id: 'game-tts-mini',
    slug: 'tts-mini',
    title: 'Teka-Teki Silang Mini',
    subtitle: '3 edisi TTS 7×7 berbahasa Indonesia lengkap dengan keyboard layar & bantuan huruf',
    description:
      'Isi kata mendatar dan menurun dari petunjuk santai bertema alam, keseharian, dan sains. Dirancang dengan kotak besar dan tombol buka 1 huruf saat menemui kebuntuan.',
    routingKind: 'mini',
    category: 'word_language',
    audiences: ['all_ages', 'adults', 'seniors'],
    seniorFriendly: true,
    status: 'published',
    builtinKey: 'tts-mini',
    coverTheme: 'amber',
    iconName: 'file-text',
    version: '1.0.0',
    authorId: 'auth0|vz-core-studio',
    authorName: 'VZ Games Studio',
    authorEmail: '',
    playsCount: 11840,
    avgMinutes: 8,
    createdAt: '2026-11-21T08:00:00.000Z',
    updatedAt: '2026-11-26T08:00:00.000Z',
  },
  {
    id: 'game-ular-neon',
    slug: 'ular-neon',
    title: 'Ular Neon',
    subtitle: 'Arcade Snake modern dengan 3 pilihan kecepatan, buah bonus emas, & tombol D-Pad',
    description:
      'Kendalikan ular neon mengumpulkan energi hijau dan buah bonus emas di kanvas mulus. Pilih kecepatan Santai, Normal, atau Cepat sesuai kenyamanan refleks Anda.',
    routingKind: 'mini',
    category: 'arcade_reflex',
    audiences: ['all_ages', 'teens', 'adults'],
    seniorFriendly: false,
    status: 'published',
    builtinKey: 'ular-neon',
    coverTheme: 'teal',
    iconName: 'activity',
    version: '1.0.0',
    authorId: 'auth0|vz-core-studio',
    authorName: 'VZ Games Studio',
    authorEmail: '',
    playsCount: 14780,
    avgMinutes: 4,
    createdAt: '2026-11-22T08:00:00.000Z',
    updatedAt: '2026-11-26T08:00:00.000Z',
  },
  {
    id: 'game-pemecah-bata',
    slug: 'pemecah-bata',
    title: 'Pemecah Bata',
    subtitle: 'Brick Breaker 3 level berkecepatan 60fps dengan bata 2-nyawa & power-up papan lebar',
    description:
      'Pantulkan bola energi menembus 3 formasi bata penuh warna. Tangkap kapsul WIDE yang jatuh untuk memperlebar papan pantul dan menuntaskan seluruh level.',
    routingKind: 'mini',
    category: 'arcade_reflex',
    audiences: ['all_ages', 'teens', 'adults'],
    seniorFriendly: false,
    status: 'published',
    builtinKey: 'pemecah-bata',
    coverTheme: 'rose',
    iconName: 'layers',
    version: '1.0.0',
    authorId: 'auth0|vz-core-studio',
    authorName: 'VZ Games Studio',
    authorEmail: '',
    playsCount: 13260,
    avgMinutes: 5,
    createdAt: '2026-11-23T08:00:00.000Z',
    updatedAt: '2026-11-26T08:00:00.000Z',
  },
  {
    id: 'game-benteng-nusantara',
    slug: 'benteng-nusantara',
    title: 'Benteng Nusantara TD',
    subtitle: 'Strategi Tower Defense 5 gelombang dengan 3 tipe menara, peningkatan level, & 3 arketipe penyerbu',
    description:
      'Bangun dan tingkatkan Menara Panah, Meriam Lebur (AoE), serta Menara Kabut Es (Slow) di sepanjang jalur berliku untuk menahan 5 gelombang invasi menuju benteng utama.',
    routingKind: 'mini',
    category: 'strategy_board',
    audiences: ['all_ages', 'teens', 'adults'],
    seniorFriendly: false,
    status: 'published',
    builtinKey: 'benteng-nusantara',
    coverTheme: 'emerald',
    iconName: 'shield',
    version: '1.1.0',
    authorId: 'auth0|vz-core-studio',
    authorName: 'VZ Games Studio',
    authorEmail: '',
    playsCount: 15890,
    avgMinutes: 9,
    featured: true,
    createdAt: '2026-11-24T08:00:00.000Z',
    updatedAt: '2026-11-26T08:30:00.000Z',
  },
  {
    id: 'game-duel-kartu-strategi',
    slug: 'duel-kartu-strategi',
    title: 'Duel Kartu Taktis',
    subtitle: 'Pertarungan kartu deck-builder 3 babak dengan manajemen energi, perisai, racun, & pembacaan niat bos',
    description:
      'Susun kombo kartu Serangan, Perisai, Racun, dan Fokus Batin dalam ekspedisi 3 babak melawan Penjaga Rimba, Golem Perunggu, hingga Raja Bayangan dengan telegraph niat lawan yang transparan.',
    routingKind: 'mini',
    category: 'strategy_board',
    audiences: ['all_ages', 'teens', 'adults'],
    seniorFriendly: true,
    status: 'published',
    builtinKey: 'duel-kartu-strategi',
    coverTheme: 'rose',
    iconName: 'swords',
    version: '1.1.0',
    authorId: 'auth0|vz-core-studio',
    authorName: 'VZ Games Studio',
    authorEmail: '',
    playsCount: 14620,
    avgMinutes: 10,
    featured: true,
    createdAt: '2026-11-24T12:00:00.000Z',
    updatedAt: '2026-11-26T08:30:00.000Z',
  },
  {
    id: 'game-kerajaan-nusantara',
    slug: 'kerajaan-nusantara',
    title: 'Tahta Kerajaan Nusantara',
    subtitle: 'Simulasi kebijakan & tata kelola 4 pilar kerajaan (Kas, Pangan, Militer, Rakyat) selama 12 musim',
    description:
      'Ambil keputusan strategis atas dilema panen, armada selat, pajak pasar, dan proyek infrastruktur kerajaan (Lumbung Raya & Benteng Maritim) tanpa membiarkan satu pun pilar runtuh.',
    routingKind: 'mini',
    category: 'narrative_interactive',
    audiences: ['all_ages', 'teens', 'adults', 'seniors'],
    seniorFriendly: true,
    status: 'published',
    builtinKey: 'kerajaan-nusantara',
    coverTheme: 'amber',
    iconName: 'landmark',
    version: '1.0.5',
    authorId: 'auth0|vz-core-studio',
    authorName: 'VZ Games Studio',
    authorEmail: '',
    playsCount: 12940,
    avgMinutes: 8,
    featured: true,
    createdAt: '2026-11-25T08:00:00.000Z',
    updatedAt: '2026-11-26T08:30:00.000Z',
  },
  {
    id: 'game-jaringan-energi',
    slug: 'jaringan-energi',
    title: 'Jaringan Energi Kuantum',
    subtitle: 'Teka-teki rekayasa sirkuit & aliran daya multi-sektor dengan kalkulasi arus BFS real-time',
    description:
      'Putar konduktor lurus, siku, simpang-T, dan persilangan untuk mengalirkan daya dari generator pusat menuju seluruh terminal di 3 sektor reaktor dengan jumlah putaran seefisien mungkin.',
    routingKind: 'mini',
    category: 'logic_puzzle',
    audiences: ['all_ages', 'teens', 'adults', 'seniors'],
    seniorFriendly: true,
    status: 'published',
    builtinKey: 'jaringan-energi',
    coverTheme: 'teal',
    iconName: 'cpu',
    version: '1.0.5',
    authorId: 'auth0|vz-core-studio',
    authorName: 'VZ Games Studio',
    authorEmail: '',
    playsCount: 11430,
    avgMinutes: 7,
    createdAt: '2026-11-25T14:00:00.000Z',
    updatedAt: '2026-11-26T08:30:00.000Z',
  },
  {
    id: 'game-dam-taktis',
    slug: 'dam-taktis',
    title: 'Dam Taktis 8×8',
    subtitle: 'Permainan papan Draughts / Checkers 8×8 lengkap dengan aturan wajib makan beruntun & promosi Raja Dam',
    description:
      'Hadapi bot taktis berpenalaran 2-langkah di papan 8×8. Kuasai teknik lompatan ganda/beruntun dalam satu giliran dan promosikan keping Anda menjadi Raja Dam (♔) yang bebas bergerak ke segala arah diagonal.',
    routingKind: 'mini',
    category: 'strategy_board',
    audiences: ['all_ages', 'teens', 'adults', 'seniors'],
    seniorFriendly: true,
    status: 'published',
    builtinKey: 'dam-taktis',
    coverTheme: 'cobalt',
    iconName: 'crown',
    version: '1.1.0',
    authorId: 'auth0|vz-core-studio',
    authorName: 'VZ Games Studio',
    authorEmail: '',
    playsCount: 13750,
    avgMinutes: 9,
    createdAt: '2026-11-26T06:00:00.000Z',
    updatedAt: '2026-11-26T08:30:00.000Z',
  },
  {
    id: 'game-congklak-nusantara',
    slug: 'congklak-nusantara',
    title: 'Congklak Nusantara',
    subtitle: 'Permainan papan tradisional 7×2 lubang dengan aturan tebar biji, giliran bonus lumbung, & nembak vs Bot',
    description:
      'Lestarikan strategi congklak tradisional Nusantara di layar Anda. Tebar 7 biji dari tiap lubang, raih giliran bonus saat biji terakhir masuk lumbung sendiri, dan lakukan tembakan cerdas untuk menyapu biji lawan.',
    routingKind: 'mini',
    category: 'strategy_board',
    audiences: ['all_ages', 'kids', 'teens', 'adults', 'seniors'],
    seniorFriendly: true,
    status: 'published',
    builtinKey: 'congklak-nusantara',
    coverTheme: 'amber',
    iconName: 'circle-dot',
    version: '1.0.0',
    authorId: 'auth0|vz-core-studio',
    authorName: 'VZ Games Studio',
    authorEmail: '',
    playsCount: 9420,
    avgMinutes: 7,
    featured: true,
    createdAt: '2026-11-26T10:00:00.000Z',
    updatedAt: '2026-11-26T18:00:00.000Z',
  },
  {
    id: 'game-balok-jatuh',
    slug: 'balok-jatuh',
    title: 'Balok Jatuh Klasik',
    subtitle: 'Tetris 10×20 lengkap dengan bayangan jatuh (Ghost Piece), slot Hold, pratinjau Next, & kontrol sentuh HP',
    description:
      'Susun 7 bentuk tetromino klasik di papan 10×20 untuk menghapus garis sekaligus meraih bonus Tetris 4-garis. Mendukung keyboard maupun tombol sentuh besar untuk bermain nyaman di ponsel.',
    routingKind: 'mini',
    category: 'arcade_reflex',
    audiences: ['all_ages', 'kids', 'teens', 'adults'],
    seniorFriendly: false,
    status: 'published',
    builtinKey: 'balok-jatuh',
    coverTheme: 'cobalt',
    iconName: 'blocks',
    version: '1.0.0',
    authorId: 'auth0|vz-core-studio',
    authorName: 'VZ Games Studio',
    authorEmail: '',
    playsCount: 16240,
    avgMinutes: 6,
    featured: true,
    createdAt: '2026-11-26T10:15:00.000Z',
    updatedAt: '2026-11-26T18:00:00.000Z',
  },
  {
    id: 'game-mahjong-santuy',
    slug: 'mahjong-santuy',
    title: 'Mahjong Solitaire Santai',
    subtitle: 'Tumpukan 48 ubin bertingkat 3 lapis berikon kontras tinggi lengkap dengan Petunjuk, Undo, & Acak Ulang',
    description:
      'Cocokkan pasangan ubin bebas di sisi kiri atau kanan pada piramida Mahjong 3 lapis tanpa batas waktu yang menekan. Dirancang khusus dengan simbol besar yang ramah mata dan lansia.',
    routingKind: 'mini',
    category: 'memory_focus',
    audiences: ['all_ages', 'adults', 'seniors'],
    seniorFriendly: true,
    status: 'published',
    builtinKey: 'mahjong-santuy',
    coverTheme: 'emerald',
    iconName: 'layout-grid',
    version: '1.0.0',
    authorId: 'auth0|vz-core-studio',
    authorName: 'VZ Games Studio',
    authorEmail: '',
    playsCount: 11880,
    avgMinutes: 8,
    createdAt: '2026-11-26T10:30:00.000Z',
    updatedAt: '2026-11-26T18:00:00.000Z',
  },
  {
    id: 'game-empat-beruntun',
    slug: 'empat-beruntun',
    title: 'Empat Beruntun Taktis',
    subtitle: 'Connect 4 papan 7×6 melawan Bot AI Minimax 3 tingkat kesulitan (Santai, Taktis, Master)',
    description:
      'Jatuhkan keping warna secara bergantian untuk membentuk 4 garis beruntun secara mendatar, tegak, atau diagonal sambil memblokir jebakan lawan di papan taktis 7×6.',
    routingKind: 'mini',
    category: 'strategy_board',
    audiences: ['all_ages', 'kids', 'teens', 'adults', 'seniors'],
    seniorFriendly: true,
    status: 'published',
    builtinKey: 'empat-beruntun',
    coverTheme: 'rose',
    iconName: 'grid',
    version: '1.0.0',
    authorId: 'auth0|vz-core-studio',
    authorName: 'VZ Games Studio',
    authorEmail: '',
    playsCount: 10540,
    avgMinutes: 5,
    createdAt: '2026-11-26T10:45:00.000Z',
    updatedAt: '2026-11-26T18:00:00.000Z',
  },
  {
    id: 'game-gudang-logika',
    slug: 'gudang-logika',
    title: 'Gudang Logika (Sokoban)',
    subtitle: '8 level puzzle dorong peti logistik dengan tombol Undo tak terbatas & D-Pad sentuh mobile',
    description:
      'Dorong seluruh peti kargo ke titik target gudang tanpa membuat peti terjepit di sudut. Dilengkapi 8 ruangan buatan tangan, perhitungan langkah par, serta fitur Undo tanpa batas.',
    routingKind: 'mini',
    category: 'logic_puzzle',
    audiences: ['all_ages', 'kids', 'teens', 'adults', 'seniors'],
    seniorFriendly: true,
    status: 'published',
    builtinKey: 'gudang-logika',
    coverTheme: 'slate',
    iconName: 'box',
    version: '1.0.0',
    authorId: 'auth0|vz-core-studio',
    authorName: 'VZ Games Studio',
    authorEmail: '',
    playsCount: 8790,
    avgMinutes: 7,
    createdAt: '2026-11-26T11:00:00.000Z',
    updatedAt: '2026-11-26T18:00:00.000Z',
  },
  {
    id: 'game-terbang-nusantara',
    slug: 'terbang-nusantara',
    title: 'Terbang Nusantara',
    subtitle: 'Arcade refleks satu ketukan 60fps melintasi gerbang langit & mengumpulkan bintang emas',
    description:
      'Ketuk layar atau tekan Spasi untuk menjaga pesawat glider Nusantara tetap melayang melewati celah pilar bambu sambil mengumpulkan bintang emas bonus.',
    routingKind: 'mini',
    category: 'arcade_reflex',
    audiences: ['all_ages', 'kids', 'teens', 'adults'],
    seniorFriendly: false,
    status: 'published',
    builtinKey: 'terbang-nusantara',
    coverTheme: 'teal',
    iconName: 'plane',
    version: '1.0.0',
    authorId: 'auth0|vz-core-studio',
    authorName: 'VZ Games Studio',
    authorEmail: '',
    playsCount: 12150,
    avgMinutes: 4,
    createdAt: '2026-11-26T11:15:00.000Z',
    updatedAt: '2026-11-26T18:00:00.000Z',
  },
  {
    id: 'game-tangkap-bintang',
    slug: 'tangkap-bintang',
    title: 'Tangkap Bintang & Buah',
    subtitle: 'Game ramah anak & remaja: geser keranjang untuk menangkap bintang & mangga, hindari awan petir',
    description:
      'Geser keranjang di layar sentuh atau gunakan tombol panah untuk menangkap bintang dan buah mangga tropis demi kombo skor tertinggi sambil menghindari awan hujan petir.',
    routingKind: 'mini',
    category: 'arcade_reflex',
    audiences: ['kids', 'teens', 'all_ages'],
    seniorFriendly: true,
    status: 'published',
    builtinKey: 'tangkap-bintang',
    coverTheme: 'amber',
    iconName: 'star',
    version: '1.0.0',
    authorId: 'auth0|vz-core-studio',
    authorName: 'VZ Games Studio',
    authorEmail: '',
    playsCount: 8340,
    avgMinutes: 4,
    createdAt: '2026-11-26T11:30:00.000Z',
    updatedAt: '2026-11-26T18:00:00.000Z',
  },
  {
    id: 'game-cocok-kartu-satwa',
    slug: 'cocok-kartu-satwa',
    title: 'Cocok Kartu Satwa Nusantara',
    subtitle: 'Permainan memori edukatif anak & remaja berlevel 3×4, 4×4, hingga 4×5 lengkap dengan fakta satwa',
    description:
      'Buka dan cocokkan pasangan kartu satwa kebanggaan Nusantara seperti Komodo, Orangutan, Elang Jawa, hingga Penyu Hijau sambil membuka fakta menarik setiap pasangan ditemukan.',
    routingKind: 'mini',
    category: 'memory_focus',
    audiences: ['kids', 'teens', 'all_ages'],
    seniorFriendly: true,
    status: 'published',
    builtinKey: 'cocok-kartu-satwa',
    coverTheme: 'emerald',
    iconName: 'paw-print',
    version: '1.0.0',
    authorId: 'auth0|vz-core-studio',
    authorName: 'VZ Games Studio',
    authorEmail: '',
    playsCount: 9120,
    avgMinutes: 5,
    createdAt: '2026-11-26T11:45:00.000Z',
    updatedAt: '2026-11-26T18:00:00.000Z',
  },
  {
    id: 'game-kanvas-piksel',
    slug: 'kanvas-piksel',
    title: 'Studio Piksel Ceria',
    subtitle: 'Lukis piksel 10×10 ramah anak & remaja dengan 4 pola panduan (Hati, Roket, Pohon, Kucing) & mode bebas',
    description:
      'Latih kreativitas dan ketelitian warna pada kanvas 10×10. Ikuti panduan warna pola untuk mencapai akurasi 100%, atau beralih ke Mode Bebas untuk menggambar karya piksel sendiri.',
    routingKind: 'mini',
    category: 'logic_puzzle',
    audiences: ['kids', 'teens', 'all_ages'],
    seniorFriendly: true,
    status: 'published',
    builtinKey: 'kanvas-piksel',
    coverTheme: 'rose',
    iconName: 'palette',
    version: '1.0.0',
    authorId: 'auth0|vz-core-studio',
    authorName: 'VZ Games Studio',
    authorEmail: '',
    playsCount: 7850,
    avgMinutes: 6,
    createdAt: '2026-11-26T12:00:00.000Z',
    updatedAt: '2026-11-26T18:00:00.000Z',
  },
  {
    id: 'game-tangga-kata-ceria',
    slug: 'tangga-kata-ceria',
    title: 'Susun Kata Ceria',
    subtitle: 'Eja kata seru ramah anak & remaja cukup dengan mengetuk huruf acak beserta petunjuk emoji & kategori',
    description:
      'Asah kosakata bahasa Indonesia maupun Inggris tanpa perlu mengetik. Ketuk ubin huruf berwarna untuk menyusun kata dari petunjuk emoji dan bangun rantai skor beruntun.',
    routingKind: 'mini',
    category: 'word_language',
    audiences: ['kids', 'teens', 'all_ages'],
    seniorFriendly: true,
    status: 'published',
    builtinKey: 'tangga-kata-ceria',
    coverTheme: 'cobalt',
    iconName: 'spell-check',
    version: '1.0.0',
    authorId: 'auth0|vz-core-studio',
    authorName: 'VZ Games Studio',
    authorEmail: '',
    playsCount: 8610,
    avgMinutes: 5,
    createdAt: '2026-11-26T12:15:00.000Z',
    updatedAt: '2026-11-26T18:00:00.000Z',
  },

  // =========================================================================
  // STANDALONE GAMES (routingKind: 'standalone' -> routes to *.game.vz.gay)
  // =========================================================================
  {
    id: 'game-inkframeflipbook',
    slug: 'inkframeflipbook',
    title: 'InkFrame Flipbook',
    subtitle: 'Pengalaman flipbook interaktif & narasi literasi digital di subdomain mandiri',
    description:
      'Aplikasi permainan buku lipat (flipbook) dan penceritaan visual interaktif yang berjalan mandiri pada subdomain inkframeflipbook.game.vz.gay (terhubung pula dengan ekosistem semangatliterasi.orgz.top).',
    routingKind: 'standalone',
    category: 'narrative_interactive',
    audiences: ['all_ages', 'teens', 'adults', 'seniors'],
    seniorFriendly: true,
    status: 'published',
    externalSubdomainUrl: 'https://inkframeflipbook.game.vz.gay',
    altDomain: 'flipbook.semangatliterasi.orgz.top',
    coverTheme: 'cobalt',
    iconName: 'book-open',
    version: '2.1.0',
    authorId: 'auth0|galbay-creator',
    authorName: 'Nabhan RP · Galbay',
    authorEmail: 'nabhan@vz.gay',
    playsCount: 31400,
    avgMinutes: 12,
    featured: true,
    createdAt: '2026-09-10T08:00:00.000Z',
    updatedAt: '2026-11-24T09:30:00.000Z',
  },
  {
    id: 'game-republikjomokerto',
    slug: 'republikjomokerto',
    title: 'Republik Jomokerto',
    subtitle: 'Simulasi komunitas, ekonomi kota, & kebijakan publik berbasis web mandiri',
    description:
      'Game simulasi tata kota dan dinamika komunitas dengan skenario keputusan warga. Dijalankan pada subdomain terpisah republikjomokerto.game.vz.gay untuk performa aset penuh.',
    routingKind: 'standalone',
    category: 'strategy_board',
    audiences: ['teens', 'adults'],
    seniorFriendly: false,
    status: 'published',
    externalSubdomainUrl: 'https://republikjomokerto.game.vz.gay',
    coverTheme: 'amber',
    iconName: 'landmark',
    version: '1.8.0',
    authorId: 'auth0|galbay-creator',
    authorName: 'Komunitas VZ Play',
    authorEmail: 'community@vz.gay',
    playsCount: 27840,
    avgMinutes: 18,
    createdAt: '2026-09-22T10:00:00.000Z',
    updatedAt: '2026-11-23T18:00:00.000Z',
  },
  {
    id: 'game-reaksi-cepat',
    slug: 'reaksi-cepat',
    title: 'Uji Refleks & Kognisi',
    subtitle: 'Game HTML5 kreator di subdomain reaksi-cepat.game.vz.gay (Hosted di R2)',
    description:
      'Contoh game mandiri hasil publikasi Creator Studio VZ Games yang langsung mendapatkan isolasi subdomain *.game.vz.gay serta pengiriman skor ke papan peringkat global.',
    routingKind: 'standalone',
    category: 'arcade_reflex',
    audiences: ['teens', 'adults', 'seniors'],
    seniorFriendly: true,
    status: 'published',
    sourceHtml: `<main class="box">
  <p class="kicker">reaksi-cepat.game.vz.gay</p>
  <h1>Uji Kecepatan Reaksi</h1>
  <p id="desc" class="desc">Klik tombol mulai, tunggu panel berubah menjadi hijau, lalu klik secepat mungkin.</p>
  <button id="pad" class="pad idle" type="button">Klik untuk Mulai</button>
  <p id="best" class="best">Rekor terbaik sesi ini: —</p>
</main>`,
    sourceCss: `body { background: #0b0d11; color: #f8fafc; }
.box { max-width: 520px; margin: 0 auto; height: 100vh; display: flex; flex-direction: column; justify-content: center; gap: 16px; padding: 24px; text-align: center; }
.kicker { margin: 0; font-family: ui-monospace, monospace; font-size: 12px; color: #60a5fa; }
h1 { margin: 0; font-size: 28px; }
.desc { margin: 0; font-size: 14px; color: #94a3b8; }
.pad { height: 180px; border-radius: 16px; border: 1px solid #334155; font-size: 20px; font-weight: 700; cursor: pointer; color: #fff; transition: background 0.12s ease; }
.pad.idle { background: #1e293b; }
.pad.wait { background: #92400e; }
.pad.go { background: #15803d; }
.best { margin: 0; font-size: 13px; color: #cbd5e1; font-family: ui-monospace, monospace; }`,
    sourceJs: `const pad = document.getElementById('pad');
const bestEl = document.getElementById('best');
let state = 'idle', startAt = 0, timer = null, bestMs = Infinity;

pad.addEventListener('click', () => {
  if (state === 'idle') {
    state = 'wait';
    pad.className = 'pad wait';
    pad.textContent = 'Tunggu warna HIJAU...';
    timer = setTimeout(() => {
      state = 'go';
      startAt = performance.now();
      pad.className = 'pad go';
      pad.textContent = 'KLIK SEKARANG!';
    }, 1200 + Math.random() * 2200);
  } else if (state === 'wait') {
    clearTimeout(timer);
    state = 'idle';
    pad.className = 'pad idle';
    pad.textContent = 'Terlalu cepat! Klik untuk coba lagi';
  } else if (state === 'go') {
    const ms = Math.round(performance.now() - startAt);
    bestMs = Math.min(bestMs, ms);
    const score = Math.max(50, 1000 - ms);
    bestEl.textContent = 'Rekor terbaik sesi ini: ' + bestMs + ' ms (Skor ' + score + ')';
    window.vzGamesBridge.reportScore(score, ms + ' ms');
    state = 'idle';
    pad.className = 'pad idle';
    pad.textContent = ms + ' ms! Klik untuk ronde baru';
  }
});`,
    coverTheme: 'teal',
    iconName: 'gauge',
    version: '1.0.0',
    authorId: 'auth0|galbay-creator',
    authorName: 'Nabhan RP · Galbay',
    authorEmail: 'nabhan@vz.gay',
    playsCount: 6420,
    avgMinutes: 3,
    createdAt: '2026-11-12T10:00:00.000Z',
    updatedAt: '2026-11-24T11:20:00.000Z',
  },
];

export const SEED_SCORES: ScoreEntry[] = [
  {
    id: 'sc-1',
    gameSlug: 'neon-orbit',
    playerName: 'Raka Pratama',
    score: 1840,
    metricLabel: 'Poin',
    createdAt: '2026-11-25T05:10:00.000Z',
  },
  {
    id: 'sc-2',
    gameSlug: 'kata-nusantara',
    playerName: 'Ibu Sari W.',
    score: 600,
    metricLabel: 'Tebak 2/6',
    createdAt: '2026-11-25T04:40:00.000Z',
  },
  {
    id: 'sc-3',
    gameSlug: 'taktik-2048',
    playerName: 'Dinda Kusuma',
    score: 4920,
    metricLabel: 'Ubin 512',
    createdAt: '2026-11-24T22:15:00.000Z',
  },
  {
    id: 'sc-4',
    gameSlug: 'sudoku-klasik',
    playerName: 'Pak Hendra',
    score: 950,
    metricLabel: '9×9 Selesai',
    createdAt: '2026-11-24T19:05:00.000Z',
  },
  {
    id: 'sc-5',
    gameSlug: 'cari-kata',
    playerName: 'Nadia Putri',
    score: 800,
    metricLabel: '6/6 Kata',
    createdAt: '2026-11-24T17:30:00.000Z',
  },
  {
    id: 'sc-6',
    gameSlug: 'sandi-memori',
    playerName: 'Budi Santoso',
    score: 720,
    metricLabel: 'Ronde 8',
    createdAt: '2026-11-24T15:00:00.000Z',
  },
];

export function getDailyChallengeForToday(): DailyChallenge {
  const dateKey = new Date().toISOString().slice(0, 10);
  return {
    dateKey,
    gameSlug: 'kata-nusantara',
    gameTitle: 'Kata Nusantara',
    targetScore: 400,
    rewardPoints: 150,
    descriptionId: 'Selesaikan 1 teka-teki Kata Nusantara hari ini langsung di games.vz.gay (tanpa keluar subdomain).',
    descriptionEn: 'Solve 1 Kata Nusantara word puzzle today directly inside games.vz.gay (no subdomain exit).',
  };
}
