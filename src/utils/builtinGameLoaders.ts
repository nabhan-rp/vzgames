import type { BuiltinGameKey } from '../types/games';

/**
 * Registry mapping every built-in mini-game key to its real lazy chunk loader
 * and approximate bundle footprint in bytes.
 *
 * Calling `preloadBuiltinGameModule(key)` triggers Vite's real dynamic `import()`,
 * which is intercepted and stored persistently by the Service Worker runtime
 * `vz-game-chunks-v1` (CacheFirst) cache so the game works 100% offline.
 */
interface BuiltinLoaderEntry {
  estimatedBytes: number;
  load: (() => Promise<unknown>) | null; // null => already inline in app shell
}

const loadTripleModeGenre = () => import('../components/games/TripleModeGenreGames');
const loadCulturalWave1 = () => import('../components/games/CulturalMultilingualGames');
const loadCulturalWave2 = () => import('../components/games/CulturalWave2Games');

export const BUILTIN_GAME_LOADERS: Record<BuiltinGameKey, BuiltinLoaderEntry> = {
  // Core 6 starter games already bundled inline in the portal shell
  'kata-nusantara': { estimatedBytes: 18_000, load: null },
  'cari-kata': { estimatedBytes: 16_000, load: null },
  'taktik-2048': { estimatedBytes: 14_000, load: null },
  'neon-orbit': { estimatedBytes: 16_000, load: null },
  'sudoku-klasik': { estimatedBytes: 18_000, load: null },
  'sandi-memori': { estimatedBytes: 15_000, load: null },

  // Individual lazy-loaded mini-game chunks
  'ranjau-logika': { estimatedBytes: 22_000, load: () => import('../components/games/RanjauLogikaGame') },
  'reversi-duel': { estimatedBytes: 20_000, load: () => import('../components/games/ReversiDuelGame') },
  'catur-mini': { estimatedBytes: 24_000, load: () => import('../components/games/CaturMiniGame') },
  'nonogram-piksel': { estimatedBytes: 22_000, load: () => import('../components/games/NonogramPikselGame') },
  'hitung-cepat': { estimatedBytes: 21_000, load: () => import('../components/games/HitungCepatGame') },
  'solitaire-santai': { estimatedBytes: 28_000, load: () => import('../components/games/SolitaireSantaiGame') },
  'kuis-nusantara': { estimatedBytes: 26_000, load: () => import('../components/games/KuisNusantaraGame') },
  'tts-mini': { estimatedBytes: 25_000, load: () => import('../components/games/TtsMiniGame') },
  'ular-neon': { estimatedBytes: 24_000, load: () => import('../components/games/UlarNeonGame') },
  'pemecah-bata': { estimatedBytes: 25_000, load: () => import('../components/games/PemecahBataGame') },
  'dam-taktis': { estimatedBytes: 23_000, load: () => import('../components/games/DamTaktisGame') },
  'jaringan-energi': { estimatedBytes: 22_000, load: () => import('../components/games/JaringanEnergiGame') },
  'duel-kartu-strategi': { estimatedBytes: 28_000, load: () => import('../components/games/DuelKartuGame') },
  'kerajaan-nusantara': { estimatedBytes: 28_000, load: () => import('../components/games/KerajaanNusantaraGame') },
  'benteng-nusantara': { estimatedBytes: 27_000, load: () => import('../components/games/BentengNusantaraGame') },
  'congklak-nusantara': { estimatedBytes: 20_000, load: () => import('../components/games/CongklakNusantaraGame') },
  'balok-jatuh': { estimatedBytes: 28_000, load: () => import('../components/games/BalokJatuhGame') },
  'mahjong-santuy': { estimatedBytes: 22_000, load: () => import('../components/games/MahjongSantuyGame') },
  'empat-beruntun': { estimatedBytes: 18_000, load: () => import('../components/games/EmpatBeruntunGame') },
  'gudang-logika': { estimatedBytes: 22_000, load: () => import('../components/games/GudangLogikaGame') },
  'terbang-nusantara': { estimatedBytes: 20_000, load: () => import('../components/games/TerbangNusantaraGame') },
  'tangkap-bintang': { estimatedBytes: 21_000, load: () => import('../components/games/TangkapBintangGame') },
  'cocok-kartu-satwa': { estimatedBytes: 18_000, load: () => import('../components/games/CocokKartuSatwaGame') },
  'kanvas-piksel': { estimatedBytes: 20_000, load: () => import('../components/games/KanvasPikselGame') },
  'tangga-kata-ceria': { estimatedBytes: 21_000, load: () => import('../components/games/TanggaKataCeriaGame') },
  'batu-gunting-strategi': { estimatedBytes: 19_000, load: () => import('../components/games/SuitNusantaraGame') },
  'tebak-bendera-dunia': { estimatedBytes: 19_000, load: () => import('../components/games/TebakBenderaGame') },
  'bubble-pop-ceria': { estimatedBytes: 18_000, load: () => import('../components/games/BubblePopGame') },
  'blackjack-21': { estimatedBytes: 20_000, load: () => import('../components/games/Blackjack21Game') },
  'penjaga-galaksi': { estimatedBytes: 24_000, load: () => import('../components/games/PenjagaGalaksiGame') },
  'uno-warna-nusantara': { estimatedBytes: 24_000, load: () => import('../components/games/UnoWarnaGame') },
  'lab-kimia-unsur': { estimatedBytes: 18_000, load: () => import('../components/games/LabKimiaGame') },
  'lampu-logika': { estimatedBytes: 18_000, load: () => import('../components/games/LampuLogikaGame') },
  'arena-bertahan-aksi': { estimatedBytes: 36_000, load: () => import('../components/games/ArenaBertahanGame') },
  'warung-kopi-tycoon': { estimatedBytes: 34_000, load: () => import('../components/games/WarungKopiTycoonGame') },
  'gomoku-lima-baris': { estimatedBytes: 19_000, load: () => import('../components/games/GomokuLimaGame') },
  'perang-armada-laut': { estimatedBytes: 23_000, load: () => import('../components/games/PerangArmadaGame') },
  'tic-tac-toe-duel': { estimatedBytes: 18_000, load: () => import('../components/games/TicTacToeDuelGame') },
  'dots-and-boxes': { estimatedBytes: 19_000, load: () => import('../components/games/DotsBoxesGame') },
  'duel-pong-neon': { estimatedBytes: 23_000, load: () => import('../components/games/DuelPongNeonGame') },
  'math-duel-arena': { estimatedBytes: 20_000, load: () => import('../components/games/MathDuelArenaGame') },
  'ular-tangga-nusantara': { estimatedBytes: 20_000, load: () => import('../components/games/UlarTanggaGame') },
  'ludo-mini-nusantara': { estimatedBytes: 22_000, load: () => import('../components/games/LudoMiniGame') },
  'bom-taktis-arena': { estimatedBytes: 27_000, load: () => import('../components/games/BomTaktisGame') },
  'undercover-kata-rahasia': { estimatedBytes: 26_000, load: () => import('../components/games/UndercoverKataGame') },
  'kuis-pesta-pertempuran': { estimatedBytes: 22_000, load: () => import('../components/games/KuisPestaGame') },
  'balap-ketik-cepat': { estimatedBytes: 20_000, load: () => import('../components/games/BalapKetikGame') },
  'tank-taktis-pvp': { estimatedBytes: 25_000, load: () => import('../components/games/TankTaktisPvpGame') },

  // Shared Triple Mode Genre pack (11 games)
  'rebutan-kubah-neon': { estimatedBytes: 28_000, load: loadTripleModeGenre },
  'duel-meriam-artileri': { estimatedBytes: 28_000, load: loadTripleModeGenre },
  'heksagon-penakluk': { estimatedBytes: 28_000, load: loadTripleModeGenre },
  'perang-kartu-tinggi': { estimatedBytes: 28_000, load: loadTripleModeGenre },
  'duel-geografi-nusantara': { estimatedBytes: 28_000, load: loadTripleModeGenre },
  'pancing-laguna-santai': { estimatedBytes: 28_000, load: loadTripleModeGenre },
  'kode-rahasia-master': { estimatedBytes: 28_000, load: loadTripleModeGenre },
  'rantai-kata-duel': { estimatedBytes: 28_000, load: loadTripleModeGenre },
  'duel-memori-pasangan': { estimatedBytes: 28_000, load: loadTripleModeGenre },
  'bursa-rempah-niaga': { estimatedBytes: 28_000, load: loadTripleModeGenre },
  'sidang-dewan-kerajaan': { estimatedBytes: 28_000, load: loadTripleModeGenre },

  // Shared Cultural Multilingual Wave 1 pack (11 games)
  'lentera-kilat': { estimatedBytes: 32_000, load: loadCulturalWave1 },
  'benteng-gurun-badai': { estimatedBytes: 32_000, load: loadCulturalWave1 },
  'kafilah-jalur-sutra': { estimatedBytes: 32_000, load: loadCulturalWave1 },
  'dek-hikayat-elemen': { estimatedBytes: 32_000, load: loadCulturalWave1 },
  'bintang-ilmu-falak': { estimatedBytes: 32_000, load: loadCulturalWave1 },
  'taman-mozaik-batik': { estimatedBytes: 32_000, load: loadCulturalWave1 },
  'neraca-timbangan-emas': { estimatedBytes: 32_000, load: loadCulturalWave1 },
  'jembatan-lima-bahasa': { estimatedBytes: 32_000, load: loadCulturalWave1 },
  'pola-gamelan-oud': { estimatedBytes: 32_000, load: loadCulturalWave1 },
  'bandar-rempah-kopi': { estimatedBytes: 32_000, load: loadCulturalWave1 },
  'hikayat-dua-samudra': { estimatedBytes: 32_000, load: loadCulturalWave1 },

  // Shared Cultural Multilingual Wave 2 pack (20 games)
  'layang-angin-senja': { estimatedBytes: 34_000, load: loadCulturalWave2 },
  'panah-surya-oasis': { estimatedBytes: 34_000, load: loadCulturalWave2 },
  'kapal-pinisi-badai': { estimatedBytes: 34_000, load: loadCulturalWave2 },
  'catur-benteng-keraton': { estimatedBytes: 34_000, load: loadCulturalWave2 },
  'kartu-sultan-pasar': { estimatedBytes: 34_000, load: loadCulturalWave2 },
  'domino-bintang-lima': { estimatedBytes: 34_000, load: loadCulturalWave2 },
  'jelajah-herbal-rempah': { estimatedBytes: 34_000, load: loadCulturalWave2 },
  'hitung-hisab-kilat': { estimatedBytes: 34_000, load: loadCulturalWave2 },
  'racik-teh-rempah': { estimatedBytes: 34_000, load: loadCulturalWave2 },
  'kolam-koi-teratai': { estimatedBytes: 34_000, load: loadCulturalWave2 },
  'gerbang-sandi-astrolab': { estimatedBytes: 34_000, load: loadCulturalWave2 },
  'labirin-cahaya-cermin': { estimatedBytes: 34_000, load: loadCulturalWave2 },
  'peribahasa-lima-basa': { estimatedBytes: 34_000, load: loadCulturalWave2 },
  'susun-aksara-pasar': { estimatedBytes: 34_000, load: loadCulturalWave2 },
  'pasangan-motif-tenun': { estimatedBytes: 34_000, load: loadCulturalWave2 },
  'jejak-bintang-pelaut': { estimatedBytes: 34_000, load: loadCulturalWave2 },
  'kebun-kurma-cengkeh': { estimatedBytes: 34_000, load: loadCulturalWave2 },
  'bengkel-batik-keramik': { estimatedBytes: 34_000, load: loadCulturalWave2 },
  'musafir-seribu-kota': { estimatedBytes: 34_000, load: loadCulturalWave2 },
  'sidang-penjaga-pustaka': { estimatedBytes: 34_000, load: loadCulturalWave2 },
};

export function getEstimatedBuiltinBytes(key: BuiltinGameKey): number {
  return BUILTIN_GAME_LOADERS[key]?.estimatedBytes ?? 24_000;
}

export function isInlineShellBuiltin(key: BuiltinGameKey): boolean {
  return BUILTIN_GAME_LOADERS[key]?.load === null;
}

/**
 * Triggers the real dynamic import for a built-in mini-game so Vite fetches its JS chunk
 * and the Service Worker persists it in `vz-game-chunks-v1`.
 */
export async function preloadBuiltinGameModule(key: BuiltinGameKey): Promise<number> {
  const entry = BUILTIN_GAME_LOADERS[key];
  if (!entry) return 24_000;
  if (entry.load) {
    await entry.load();
  }
  return entry.estimatedBytes;
}
