import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, CheckCircle2, Download, ExternalLink, Globe, Heart, Languages, ListPlus, Loader2, Maximize2, Minimize2, Pause, Play, ShieldCheck, Trophy, Volume2 } from 'lucide-react';
import { GamePauseProvider, useGamePauseController } from '../../context/GamePauseContext';
import {
  ARENA_CHROME_I18N,
  getBuiltinGameTitle,
} from '../../data/allGamesI18n';
import {
  CULTURAL_LANG_STORAGE_KEY,
  GAME_LANGUAGES,
  GAME_LANGUAGE_META,
  isCulturalMultilingualGame,
} from '../../data/culturalGamesI18n';
import { VOICEOVER_LANGUAGE_PROFILES } from '../../data/voiceoverCatalog';
import { useMultiplayerRoom } from '../../hooks/useMultiplayerRoom';
import { useOfflineCache } from '../../hooks/useOfflineCache';
import type { GameLanguage, GameRecord, Language } from '../../types/games';
import type { CachedCommunityBundle } from '../../utils/offlineCachePolicy';
import { offlineCacheService } from '../../utils/offlineCacheService';
import {
  buildSandboxedGameDocument,
  resolveGameDestination,
} from '../../utils/routingEngine';
import { moodForGameCategory, soundEngine, type AudioMixerState } from '../../utils/soundEngine';
import { AudioMixerControl } from '../AudioMixerControl';
import { CariKataGame } from './CariKataGame';
import { GamePauseOverlay } from './GamePauseOverlay';
import { InGameTextLocalizer } from './InGameTextLocalizer';
import { KataNusantaraGame } from './KataNusantaraGame';
import { MobileOrientationBanner } from './MobileOrientationBanner';
import { MultiplayerRoomBar, type PlayMode } from './MultiplayerRoomBar';
import { OrbitReflexGame } from './OrbitReflexGame';
import { SandiMemoriGame } from './SandiMemoriGame';
import { SudokuKlasikGame } from './SudokuKlasikGame';
import { Taktik2048Game } from './Taktik2048Game';

const RanjauLogikaGame = lazy(() =>
  import('./RanjauLogikaGame').then((m) => ({ default: m.RanjauLogikaGame })),
);
const ReversiDuelGame = lazy(() =>
  import('./ReversiDuelGame').then((m) => ({ default: m.ReversiDuelGame })),
);
const CaturMiniGame = lazy(() =>
  import('./CaturMiniGame').then((m) => ({ default: m.CaturMiniGame })),
);
const NonogramPikselGame = lazy(() =>
  import('./NonogramPikselGame').then((m) => ({ default: m.NonogramPikselGame })),
);
const HitungCepatGame = lazy(() =>
  import('./HitungCepatGame').then((m) => ({ default: m.HitungCepatGame })),
);
const SolitaireSantaiGame = lazy(() =>
  import('./SolitaireSantaiGame').then((m) => ({ default: m.SolitaireSantaiGame })),
);
const KuisNusantaraGame = lazy(() =>
  import('./KuisNusantaraGame').then((m) => ({ default: m.KuisNusantaraGame })),
);
const TtsMiniGame = lazy(() =>
  import('./TtsMiniGame').then((m) => ({ default: m.TtsMiniGame })),
);
const UlarNeonGame = lazy(() =>
  import('./UlarNeonGame').then((m) => ({ default: m.UlarNeonGame })),
);
const PemecahBataGame = lazy(() =>
  import('./PemecahBataGame').then((m) => ({ default: m.PemecahBataGame })),
);
const DamTaktisGame = lazy(() =>
  import('./DamTaktisGame').then((m) => ({ default: m.DamTaktisGame })),
);
const JaringanEnergiGame = lazy(() =>
  import('./JaringanEnergiGame').then((m) => ({ default: m.JaringanEnergiGame })),
);
const DuelKartuGame = lazy(() =>
  import('./DuelKartuGame').then((m) => ({ default: m.DuelKartuGame })),
);
const KerajaanNusantaraGame = lazy(() =>
  import('./KerajaanNusantaraGame').then((m) => ({ default: m.KerajaanNusantaraGame })),
);
const BentengNusantaraGame = lazy(() =>
  import('./BentengNusantaraGame').then((m) => ({ default: m.BentengNusantaraGame })),
);
const CongklakNusantaraGame = lazy(() =>
  import('./CongklakNusantaraGame').then((m) => ({ default: m.CongklakNusantaraGame })),
);
const BalokJatuhGame = lazy(() =>
  import('./BalokJatuhGame').then((m) => ({ default: m.BalokJatuhGame })),
);
const MahjongSantuyGame = lazy(() =>
  import('./MahjongSantuyGame').then((m) => ({ default: m.MahjongSantuyGame })),
);
const EmpatBeruntunGame = lazy(() =>
  import('./EmpatBeruntunGame').then((m) => ({ default: m.EmpatBeruntunGame })),
);
const GudangLogikaGame = lazy(() =>
  import('./GudangLogikaGame').then((m) => ({ default: m.GudangLogikaGame })),
);
const TerbangNusantaraGame = lazy(() =>
  import('./TerbangNusantaraGame').then((m) => ({ default: m.TerbangNusantaraGame })),
);
const TangkapBintangGame = lazy(() =>
  import('./TangkapBintangGame').then((m) => ({ default: m.TangkapBintangGame })),
);
const CocokKartuSatwaGame = lazy(() =>
  import('./CocokKartuSatwaGame').then((m) => ({ default: m.CocokKartuSatwaGame })),
);
const KanvasPikselGame = lazy(() =>
  import('./KanvasPikselGame').then((m) => ({ default: m.KanvasPikselGame })),
);
const TanggaKataCeriaGame = lazy(() =>
  import('./TanggaKataCeriaGame').then((m) => ({ default: m.TanggaKataCeriaGame })),
);
const SuitNusantaraGame = lazy(() =>
  import('./SuitNusantaraGame').then((m) => ({ default: m.SuitNusantaraGame })),
);
const TebakBenderaGame = lazy(() =>
  import('./TebakBenderaGame').then((m) => ({ default: m.TebakBenderaGame })),
);
const BubblePopGame = lazy(() =>
  import('./BubblePopGame').then((m) => ({ default: m.BubblePopGame })),
);
const Blackjack21Game = lazy(() =>
  import('./Blackjack21Game').then((m) => ({ default: m.Blackjack21Game })),
);
const PenjagaGalaksiGame = lazy(() =>
  import('./PenjagaGalaksiGame').then((m) => ({ default: m.PenjagaGalaksiGame })),
);
const UnoWarnaGame = lazy(() =>
  import('./UnoWarnaGame').then((m) => ({ default: m.UnoWarnaGame })),
);
const LabKimiaGame = lazy(() =>
  import('./LabKimiaGame').then((m) => ({ default: m.LabKimiaGame })),
);
const LampuLogikaGame = lazy(() =>
  import('./LampuLogikaGame').then((m) => ({ default: m.LampuLogikaGame })),
);
const ArenaBertahanGame = lazy(() =>
  import('./ArenaBertahanGame').then((m) => ({ default: m.ArenaBertahanGame })),
);
const WarungKopiTycoonGame = lazy(() =>
  import('./WarungKopiTycoonGame').then((m) => ({ default: m.WarungKopiTycoonGame })),
);
const GomokuLimaGame = lazy(() =>
  import('./GomokuLimaGame').then((m) => ({ default: m.GomokuLimaGame })),
);
const PerangArmadaGame = lazy(() =>
  import('./PerangArmadaGame').then((m) => ({ default: m.PerangArmadaGame })),
);
const TicTacToeDuelGame = lazy(() =>
  import('./TicTacToeDuelGame').then((m) => ({ default: m.TicTacToeDuelGame })),
);
const DotsBoxesGame = lazy(() =>
  import('./DotsBoxesGame').then((m) => ({ default: m.DotsBoxesGame })),
);
const DuelPongNeonGame = lazy(() =>
  import('./DuelPongNeonGame').then((m) => ({ default: m.DuelPongNeonGame })),
);
const MathDuelArenaGame = lazy(() =>
  import('./MathDuelArenaGame').then((m) => ({ default: m.MathDuelArenaGame })),
);
const UlarTanggaGame = lazy(() =>
  import('./UlarTanggaGame').then((m) => ({ default: m.UlarTanggaGame })),
);
const LudoMiniGame = lazy(() =>
  import('./LudoMiniGame').then((m) => ({ default: m.LudoMiniGame })),
);
const BomTaktisGame = lazy(() =>
  import('./BomTaktisGame').then((m) => ({ default: m.BomTaktisGame })),
);
const UndercoverKataGame = lazy(() =>
  import('./UndercoverKataGame').then((m) => ({ default: m.UndercoverKataGame })),
);
const KuisPestaGame = lazy(() =>
  import('./KuisPestaGame').then((m) => ({ default: m.KuisPestaGame })),
);
const BalapKetikGame = lazy(() =>
  import('./BalapKetikGame').then((m) => ({ default: m.BalapKetikGame })),
);
const TankTaktisPvpGame = lazy(() =>
  import('./TankTaktisPvpGame').then((m) => ({ default: m.TankTaktisPvpGame })),
);
const RebutanKubahNeonGame = lazy(() =>
  import('./TripleModeGenreGames').then((m) => ({ default: m.RebutanKubahNeonGame })),
);
const DuelMeriamArtileriGame = lazy(() =>
  import('./TripleModeGenreGames').then((m) => ({ default: m.DuelMeriamArtileriGame })),
);
const HeksagonPenaklukGame = lazy(() =>
  import('./TripleModeGenreGames').then((m) => ({ default: m.HeksagonPenaklukGame })),
);
const PerangKartuTinggiGame = lazy(() =>
  import('./TripleModeGenreGames').then((m) => ({ default: m.PerangKartuTinggiGame })),
);
const DuelGeografiNusantaraGame = lazy(() =>
  import('./TripleModeGenreGames').then((m) => ({ default: m.DuelGeografiNusantaraGame })),
);
const PancingLagunaSantaiGame = lazy(() =>
  import('./TripleModeGenreGames').then((m) => ({ default: m.PancingLagunaSantaiGame })),
);
const KodeRahasiaMasterGame = lazy(() =>
  import('./TripleModeGenreGames').then((m) => ({ default: m.KodeRahasiaMasterGame })),
);
const RantaiKataDuelGame = lazy(() =>
  import('./TripleModeGenreGames').then((m) => ({ default: m.RantaiKataDuelGame })),
);
const DuelMemoriPasanganGame = lazy(() =>
  import('./TripleModeGenreGames').then((m) => ({ default: m.DuelMemoriPasanganGame })),
);
const BursaRempahNiagaGame = lazy(() =>
  import('./TripleModeGenreGames').then((m) => ({ default: m.BursaRempahNiagaGame })),
);
const SidangDewanKerajaanGame = lazy(() =>
  import('./TripleModeGenreGames').then((m) => ({ default: m.SidangDewanKerajaanGame })),
);
const LenteraKilatGame = lazy(() =>
  import('./CulturalMultilingualGames').then((m) => ({ default: m.LenteraKilatGame })),
);
const BentengGurunBadaiGame = lazy(() =>
  import('./CulturalMultilingualGames').then((m) => ({ default: m.BentengGurunBadaiGame })),
);
const KafilahJalurSutraGame = lazy(() =>
  import('./CulturalMultilingualGames').then((m) => ({ default: m.KafilahJalurSutraGame })),
);
const DekHikayatElemenGame = lazy(() =>
  import('./CulturalMultilingualGames').then((m) => ({ default: m.DekHikayatElemenGame })),
);
const BintangIlmuFalakGame = lazy(() =>
  import('./CulturalMultilingualGames').then((m) => ({ default: m.BintangIlmuFalakGame })),
);
const TamanMozaikBatikGame = lazy(() =>
  import('./CulturalMultilingualGames').then((m) => ({ default: m.TamanMozaikBatikGame })),
);
const NeracaTimbanganEmasGame = lazy(() =>
  import('./CulturalMultilingualGames').then((m) => ({ default: m.NeracaTimbanganEmasGame })),
);
const JembatanLimaBahasaGame = lazy(() =>
  import('./CulturalMultilingualGames').then((m) => ({ default: m.JembatanLimaBahasaGame })),
);
const PolaGamelanOudGame = lazy(() =>
  import('./CulturalMultilingualGames').then((m) => ({ default: m.PolaGamelanOudGame })),
);
const BandarRempahKopiGame = lazy(() =>
  import('./CulturalMultilingualGames').then((m) => ({ default: m.BandarRempahKopiGame })),
);
const HikayatDuaSamudraGame = lazy(() =>
  import('./CulturalMultilingualGames').then((m) => ({ default: m.HikayatDuaSamudraGame })),
);
const LayangAnginSenjaGame = lazy(() =>
  import('./CulturalWave2Games').then((m) => ({ default: m.LayangAnginSenjaGame })),
);
const PanahSuryaOasisGame = lazy(() =>
  import('./CulturalWave2Games').then((m) => ({ default: m.PanahSuryaOasisGame })),
);
const KapalPinisiBadaiGame = lazy(() =>
  import('./CulturalWave2Games').then((m) => ({ default: m.KapalPinisiBadaiGame })),
);
const CaturBentengKeratonGame = lazy(() =>
  import('./CulturalWave2Games').then((m) => ({ default: m.CaturBentengKeratonGame })),
);
const KartuSultanPasarGame = lazy(() =>
  import('./CulturalWave2Games').then((m) => ({ default: m.KartuSultanPasarGame })),
);
const DominoBintangLimaGame = lazy(() =>
  import('./CulturalWave2Games').then((m) => ({ default: m.DominoBintangLimaGame })),
);
const JelajahHerbalRempahGame = lazy(() =>
  import('./CulturalWave2Games').then((m) => ({ default: m.JelajahHerbalRempahGame })),
);
const HitungHisabKilatGame = lazy(() =>
  import('./CulturalWave2Games').then((m) => ({ default: m.HitungHisabKilatGame })),
);
const RacikTehRempahGame = lazy(() =>
  import('./CulturalWave2Games').then((m) => ({ default: m.RacikTehRempahGame })),
);
const KolamKoiTerataiGame = lazy(() =>
  import('./CulturalWave2Games').then((m) => ({ default: m.KolamKoiTerataiGame })),
);
const GerbangSandiAstrolabGame = lazy(() =>
  import('./CulturalWave2Games').then((m) => ({ default: m.GerbangSandiAstrolabGame })),
);
const LabirinCahayaCerminGame = lazy(() =>
  import('./CulturalWave2Games').then((m) => ({ default: m.LabirinCahayaCerminGame })),
);
const PeribahasaLimaBasaGame = lazy(() =>
  import('./CulturalWave2Games').then((m) => ({ default: m.PeribahasaLimaBasaGame })),
);
const SusunAksaraPasarGame = lazy(() =>
  import('./CulturalWave2Games').then((m) => ({ default: m.SusunAksaraPasarGame })),
);
const PasanganMotifTenunGame = lazy(() =>
  import('./CulturalWave2Games').then((m) => ({ default: m.PasanganMotifTenunGame })),
);
const JejakBintangPelautGame = lazy(() =>
  import('./CulturalWave2Games').then((m) => ({ default: m.JejakBintangPelautGame })),
);
const KebunKurmaCengkehGame = lazy(() =>
  import('./CulturalWave2Games').then((m) => ({ default: m.KebunKurmaCengkehGame })),
);
const BengkelBatikKeramikGame = lazy(() =>
  import('./CulturalWave2Games').then((m) => ({ default: m.BengkelBatikKeramikGame })),
);
const MusafirSeribuKotaGame = lazy(() =>
  import('./CulturalWave2Games').then((m) => ({ default: m.MusafirSeribuKotaGame })),
);
const SidangPenjagaPustakaGame = lazy(() =>
  import('./CulturalWave2Games').then((m) => ({ default: m.SidangPenjagaPustakaGame })),
);

interface GameArenaViewProps {
  game: GameRecord;
  lang: Language;
  isStandaloneHostMode: boolean;
  isCompactMode: boolean;
  isAutoLandscapeCompact: boolean;
  isManualFocus: boolean;
  onToggleFocusMode: () => void;
  onBackToPortal: () => void;
  onRecordScore: (gameSlug: string, score: number, metricLabel: string) => void;
  isFavorite?: boolean;
  onToggleFavorite?: (gameSlug: string) => void;
  onOpenAddToCollection?: (game: GameRecord) => void;
}

export function GameArenaView(props: GameArenaViewProps) {
  // Universal pause covers all mini-games hosted under /play/* (built-in + community /play/*),
  // explicitly excluding standalone *.game.vz.gay subdomain apps.
  const canPause = !props.isStandaloneHostMode && props.game.routingKind !== 'standalone';

  return (
    <GamePauseProvider canPause={canPause} resetKey={props.game.slug}>
      <GameArenaViewInner {...props} canPause={canPause} />
    </GamePauseProvider>
  );
}

function GameArenaViewInner({
  game,
  lang,
  isStandaloneHostMode,
  isCompactMode,
  isAutoLandscapeCompact,
  isManualFocus,
  onToggleFocusMode,
  onBackToPortal,
  onRecordScore,
  isFavorite = false,
  onToggleFavorite,
  onOpenAddToCollection,
  canPause,
}: GameArenaViewProps & { canPause: boolean }) {
  const pauseCtrl = useGamePauseController();
  const [lastScoreBanner, setLastScoreBanner] = useState<string | null>(null);
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);
  const [mixerState, setMixerState] = useState<AudioMixerState>(() => soundEngine.getState());
  const [inGameLang, setInGameLang] = useState<GameLanguage>(() => {
    const engineState = soundEngine.getState();
    if (engineState.voiceLang !== 'auto') {
      return engineState.voiceLang;
    }
    try {
      const saved = window.localStorage.getItem(CULTURAL_LANG_STORAGE_KEY);
      if (saved && GAME_LANGUAGES.includes(saved as GameLanguage)) {
        return saved as GameLanguage;
      }
    } catch {
      // ignore storage errors
    }
    return lang;
  });
  const [communityPlayMode, setCommunityPlayMode] = useState<PlayMode>(
    game.multiplayer === 'online' ? 'online2p' : 'local2p'
  );
  const arenaContainerRef = useRef<HTMLElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const destination = resolveGameDestination(game);
  const isBuiltinGame = Boolean(game.builtinKey);
  const isCommunityOnlineCapable = !game.builtinKey && game.multiplayer === 'online';
  const isCulturalGame = isCulturalMultilingualGame(game.builtinKey);
  const isArenaRtl = isBuiltinGame && GAME_LANGUAGE_META[inGameLang].dir === 'rtl';
  const legacyLang: Language = inGameLang === 'en' ? 'en' : 'id';
  const arenaUiLang: GameLanguage = isBuiltinGame ? inGameLang : lang;
  const arenaCopy = ARENA_CHROME_I18N[arenaUiLang] || ARENA_CHROME_I18N.id;
  const localizedGameTitle = game.builtinKey
    ? getBuiltinGameTitle(game.builtinKey, inGameLang, game.title)
    : game.title;

  const handleSelectInGameLang = useCallback((next: GameLanguage) => {
    soundEngine.unlock();
    soundEngine.playClick();
    setInGameLang(next);
    soundEngine.setContextLanguage(next);
    if (soundEngine.getState().voiceLang !== 'auto') {
      soundEngine.setVoiceLanguage(next);
    }
    soundEngine.speakCue('language_switched', {
      lang: next,
      priority: 'high',
      forceMenuNarration: true,
    });
    try {
      window.localStorage.setItem(CULTURAL_LANG_STORAGE_KEY, next);
    } catch {
      // ignore
    }
  }, []);

  // Keep soundEngine 2-way synced with Arena 5-language selector & Audio Mixer
  useEffect(() => {
    soundEngine.setContextLanguage(inGameLang);
  }, [inGameLang]);

  useEffect(() => {
    let prevVoiceLang = soundEngine.getState().voiceLang;
    return soundEngine.subscribe((next) => {
      setMixerState(next);
      if (next.voiceLang !== prevVoiceLang) {
        prevVoiceLang = next.voiceLang;
        if (next.voiceLang !== 'auto') {
          setInGameLang(next.voiceLang);
          try {
            window.localStorage.setItem(CULTURAL_LANG_STORAGE_KEY, next.voiceLang);
          } catch {
            // ignore
          }
        }
      }
    });
  }, []);

  const communityMp = useMultiplayerRoom<Record<string, unknown>>(
    'community-custom',
    useCallback((payload: Record<string, unknown>, fromSeat: 1 | 2) => {
      try {
        iframeRef.current?.contentWindow?.postMessage(
          { type: 'vz_mp_sync', fromSeat, payload },
          '*'
        );
      } catch {
        // ignore
      }
    }, [])
  );

  // Start genre-matched procedural BGM, transition whoosh, and localized 5-language game-start narration
  useEffect(() => {
    soundEngine.setInGameArena(true);
    soundEngine.playWhoosh();
    soundEngine.startBgm(moodForGameCategory(game.category));
    soundEngine.speakGameCue('game_start', {
      priority: 'normal',
    });
    return () => {
      soundEngine.setInGameArena(false);
      soundEngine.stopBgm();
      soundEngine.stopVoiceover();
    };
  }, [game.slug, game.category]);

  // Keep sandboxed community iframe synced with live Master / BGM / SFX / UI mixer controls
  useEffect(() => {
    const pushMixer = () => {
      try {
        const st = soundEngine.getState();
        iframeRef.current?.contentWindow?.postMessage(
          { type: 'vz_audio_mixer', mixer: { volumes: st.volumes, muted: st.muted } },
          '*'
        );
      } catch {
        // ignore
      }
    };
    pushMixer();
    return soundEngine.subscribe(pushMixer);
  }, [game.slug]);

  // Push online multiplayer room state snapshots into sandboxed community iframe
  useEffect(() => {
    if (!isCommunityOnlineCapable || !communityMp.roomCode) return;
    try {
      iframeRef.current?.contentWindow?.postMessage(
        {
          type: 'vz_mp_state',
          seat: communityMp.seat || 1,
          snapshot: {
            code: communityMp.roomCode,
            players: communityMp.players,
            state: communityMp.remoteState,
          },
        },
        '*'
      );
    } catch {
      // ignore
    }
  }, [
    isCommunityOnlineCapable,
    communityMp.roomCode,
    communityMp.seat,
    communityMp.players,
    communityMp.remoteState,
  ]);

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsNativeFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  // Sync universal pause state with audio engine & sandboxed HTML5 iframe
  useEffect(() => {
    soundEngine.setGamePaused(pauseCtrl.isPaused);
    try {
      iframeRef.current?.contentWindow?.postMessage(
        { type: 'vz_game_pause', paused: pauseCtrl.isPaused },
        '*'
      );
    } catch {
      // ignore
    }
    return () => {
      soundEngine.setGamePaused(false);
    };
  }, [pauseCtrl.isPaused]);

  // Global Esc / P keyboard shortcut for universal pause (ignoring text inputs)
  useEffect(() => {
    if (!canPause) return;
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isEditable =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (isEditable) return;

      if (event.key === 'Escape' || (event.key.toLowerCase() === 'p' && !event.metaKey && !event.ctrlKey && !event.altKey)) {
        event.preventDefault();
        soundEngine.playClick();
        pauseCtrl.togglePause();
        return;
      }

      // Prevent stray game key controls (arrows/space/WASD) from firing while paused
      if (pauseCtrl.isPaused) {
        event.stopPropagation();
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
          event.preventDefault();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [canPause, pauseCtrl]);

  const handleToggleFocusPlay = useCallback(async () => {
    const nextManual = !isManualFocus;
    onToggleFocusMode();

    try {
      if (nextManual && !document.fullscreenElement && arenaContainerRef.current?.requestFullscreen) {
        await arenaContainerRef.current.requestFullscreen();
      } else if (!nextManual && document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {
      // iOS Safari or sandboxed iframes cleanly fall back to CSS Viewport Focus Mode
    }
  }, [isManualFocus, onToggleFocusMode]);

  const handleScoreSubmit = useCallback(
    (score: number, metricLabel: string) => {
      soundEngine.playSuccess();
      soundEngine.speakGameCue('victory', {
        priority: 'critical',
      });
      setLastScoreBanner(arenaCopy.scoreSaved(score, metricLabel));
      onRecordScore(game.slug, score, metricLabel);
    },
    [arenaCopy, game.slug, onRecordScore]
  );

  // Listen to postMessage score & community multiplayer bridge strictly from active sandboxed iframe
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (!iframeRef.current || event.source !== iframeRef.current.contentWindow) return;
      const payload = event.data as {
        type?: string;
        score?: unknown;
        label?: unknown;
        action?: Record<string, unknown>;
        payload?: Record<string, unknown>;
      } | null;
      if (!payload || typeof payload !== 'object') return;

      if (payload.type === 'vz_game_score') {
        const numeric = Math.max(0, Math.min(10000000, Math.round(Number(payload.score) || 0)));
        const label = String(payload.label || 'Skor').slice(0, 32);
        handleScoreSubmit(numeric, label);
      } else if (payload.type === 'vz_mp_send_move' && isCommunityOnlineCapable) {
        communityMp.sendMove(payload.action || {});
      } else if (payload.type === 'vz_mp_send_sync' && isCommunityOnlineCapable) {
        communityMp.sendSync(payload.payload || {});
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [handleScoreSubmit, isCommunityOnlineCapable, communityMp]);

  const offlineSnap = useOfflineCache();
  const [cachedCommunityBundle, setCachedCommunityBundle] =
    useState<CachedCommunityBundle | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (game.builtinKey || game.sourceHtml || game.sourceJs) {
      setCachedCommunityBundle(null);
      return;
    }
    void offlineCacheService.getCachedCommunityBundle(game.slug).then((bundle) => {
      if (!cancelled) setCachedCommunityBundle(bundle);
    });
    return () => {
      cancelled = true;
    };
  }, [game.builtinKey, game.slug, game.sourceHtml, game.sourceJs]);

  const sandboxDoc = useMemo(() => {
    if (game.builtinKey) return null;
    const html = game.sourceHtml || cachedCommunityBundle?.sourceHtml || '';
    const css = game.sourceCss || cachedCommunityBundle?.sourceCss || '';
    const js = game.sourceJs || cachedCommunityBundle?.sourceJs || '';
    if (!html && !js) return null;
    const st = soundEngine.getState();
    return buildSandboxedGameDocument({
      title: game.title,
      html,
      css,
      js,
      initialMixer: { volumes: st.volumes, muted: st.muted },
    });
  }, [
    cachedCommunityBundle,
    game.builtinKey,
    game.sourceCss,
    game.sourceHtml,
    game.sourceJs,
    game.title,
  ]);

  const arenaOfflineStatus = offlineSnap.metaBySlug[game.slug]?.status ?? 'not_cached';
  const isFocusActive = isManualFocus || isNativeFullscreen;

  return (
    <section
      ref={arenaContainerRef}
      data-compact-mode={isCompactMode ? 'true' : 'false'}
      className={
        isCompactMode
          ? 'w-full max-w-full min-h-[100dvh] mx-auto px-safe pt-safe pb-safe bg-[#FAFAFA] dark:bg-[#0B0D11]'
          : 'max-w-[1200px] w-full mx-auto px-3 sm:px-6 py-4 sm:py-8 min-w-0'
      }
    >
      <div className={isCompactMode ? 'px-2 sm:px-4 py-2 min-w-0' : 'min-w-0'}>
      {/* Arena Context Strip (Automatically slimmed to 1 row in mobile landscape or Focus Play) */}
      <div
        data-testid="arena-context-strip"
        className={
          isCompactMode
            ? 'flex items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-[#232732] min-w-0'
            : 'flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 pb-4 sm:pb-5 border-b border-slate-200 dark:border-[#232732] min-w-0'
        }
      >
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
          <button
            type="button"
            onClick={() => {
              if (document.fullscreenElement && document.exitFullscreen) {
                document.exitFullscreen().catch(() => {});
              }
              onBackToPortal();
            }}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#13161C] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className={isCompactMode ? 'hidden sm:inline' : ''}>
              {arenaCopy.back}
            </span>
          </button>

          <div className="min-w-0">
            <h1
              dir={isArenaRtl ? 'rtl' : undefined}
              className={`font-display font-bold text-slate-900 dark:text-white truncate ${
                isCompactMode ? 'text-sm sm:text-base' : 'text-lg sm:text-xl'
              } ${isArenaRtl ? 'font-arabic' : ''}`}
            >
              {localizedGameTitle}
            </h1>
            {!isCompactMode && (
              <p className="font-mono text-xs text-slate-500 dark:text-slate-400 truncate">
                {destination.displayHost} · v{game.version} · {game.authorName}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {lastScoreBanner && (
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              <Trophy className="w-3.5 h-3.5" />
              <span>{lastScoreBanner}</span>
            </span>
          )}

          <AudioMixerControl lang={lang} compact={isCompactMode} />

          {onToggleFavorite && (
            <button
              type="button"
              data-testid="arena-favorite-toggle"
              onClick={() => onToggleFavorite(game.slug)}
              aria-pressed={isFavorite}
              title={
                isFavorite
                  ? lang === 'id'
                    ? 'Hapus dari Favorit'
                    : 'Remove from Favorites'
                  : lang === 'id'
                  ? 'Tambahkan ke Favorit'
                  : 'Add to Favorites'
              }
              className={`min-h-[40px] inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                isFavorite
                  ? 'border-rose-300 dark:border-rose-800/70 bg-rose-50 dark:bg-rose-950/35 text-rose-600 dark:text-rose-400'
                  : 'border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#13161C] text-slate-700 dark:text-slate-200 hover:border-rose-400'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 shrink-0 ${isFavorite ? 'fill-current' : ''}`} />
              <span className="hidden xl:inline">{arenaCopy.favorite}</span>
            </button>
          )}

          {onOpenAddToCollection && (
            <button
              type="button"
              data-testid="arena-playlist-btn"
              onClick={() => onOpenAddToCollection(game)}
              title={arenaCopy.playlist}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#13161C] text-slate-700 dark:text-slate-200 hover:border-blue-500 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ListPlus className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden xl:inline">{arenaCopy.playlist}</span>
            </button>
          )}

          {canPause && (
            <button
              type="button"
              data-testid="arena-offline-toggle"
              onClick={() => {
                if (arenaOfflineStatus === 'cached') {
                  void offlineCacheService.removeGameCache(game.slug);
                } else if (arenaOfflineStatus === 'queued') {
                  offlineCacheService.cancelQueuedGame(game.slug);
                } else if (arenaOfflineStatus !== 'downloading') {
                  offlineCacheService.queueGame(game.slug, {
                    priority: true,
                    pinnedManual: true,
                  });
                }
              }}
              disabled={arenaOfflineStatus === 'downloading'}
              title={
                arenaOfflineStatus === 'cached'
                  ? lang === 'id'
                    ? 'Tersimpan offline (klik untuk hapus)'
                    : 'Cached offline (click to remove)'
                  : lang === 'id'
                  ? 'Simpan game ini untuk mode offline'
                  : 'Save this game for offline play'
              }
              className={`min-h-[40px] inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                arenaOfflineStatus === 'cached'
                  ? 'border-emerald-300 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/35 text-emerald-700 dark:text-emerald-300'
                  : 'border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#13161C] text-slate-700 dark:text-slate-200 hover:border-blue-500'
              }`}
            >
              {arenaOfflineStatus === 'cached' ? (
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              ) : arenaOfflineStatus === 'queued' || arenaOfflineStatus === 'downloading' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
              ) : (
                <Download className="w-3.5 h-3.5 shrink-0" />
              )}
              <span className="hidden lg:inline">
                {arenaOfflineStatus === 'cached'
                  ? arenaCopy.offlineReady
                  : arenaOfflineStatus === 'queued' || arenaOfflineStatus === 'downloading'
                  ? arenaCopy.savingOffline
                  : arenaCopy.saveOffline}
              </span>
            </button>
          )}

          {canPause && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                pauseCtrl.togglePause();
              }}
              data-testid="game-pause-toggle"
              aria-pressed={pauseCtrl.isPaused}
              title={pauseCtrl.isPaused ? arenaCopy.resume : arenaCopy.pause}
              className={`min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                pauseCtrl.isPaused
                  ? 'bg-amber-500 border-amber-500 text-white'
                  : 'border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#13161C] text-slate-700 dark:text-slate-200 hover:border-blue-500'
              }`}
            >
              {pauseCtrl.isPaused ? (
                <Play className="w-3.5 h-3.5" />
              ) : (
                <Pause className="w-3.5 h-3.5" />
              )}
              <span className="hidden sm:inline">
                {pauseCtrl.isPaused ? arenaCopy.resume : arenaCopy.pause}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              void handleToggleFocusPlay();
            }}
            data-testid="focus-play-toggle"
            aria-pressed={isFocusActive}
            title={isFocusActive ? arenaCopy.exitFocus : arenaCopy.focusPlay}
            className={`min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              isFocusActive
                ? 'bg-blue-600 border-blue-600 text-white'
                : 'border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#13161C] text-slate-700 dark:text-slate-200 hover:border-blue-500'
            }`}
          >
            {isFocusActive ? (
              <Minimize2 className="w-3.5 h-3.5" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" />
            )}
            <span className="hidden sm:inline">
              {isFocusActive
                ? arenaCopy.exitFocus
                : isAutoLandscapeCompact
                ? arenaCopy.fullscreen
                : arenaCopy.focusPlay}
            </span>
          </button>

          {!isCompactMode && game.routingKind === 'standalone' && (
            <a
              href={destination.productionUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 text-white text-xs font-semibold whitespace-nowrap shrink-0"
            >
              <Globe className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{destination.displayHost}</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
      </div>

      {/* Standalone Host Banner when previewing *.game.vz.gay (hidden in compact mode to preserve space) */}
      {isStandaloneHostMode && !isCompactMode && (
        <div className="mt-4 px-4 py-3 rounded-xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800/60 flex flex-wrap items-center justify-between gap-2 text-xs text-blue-950 dark:text-blue-200">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>{arenaCopy.standaloneBanner(destination.displayHost)}</span>
          </div>
          <span className="font-mono">CSP strict · sandbox</span>
        </div>
      )}

      {/* Unified 5-Language In-Game & Voiceover Switcher (ALL 96 Built-in Games + Community Voiceover) */}
      <div
        data-testid="cultural-lang-switcher"
        className="mt-3 flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] min-w-0 max-w-full"
      >
        <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 shrink-0">
          <Languages className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
          <span>
            {isBuiltinGame ? arenaCopy.inGameLangLabel : arenaCopy.voiceOnlyLangLabel}
          </span>
        </div>
        <div
          role="group"
          aria-label="In-Game Language Selector"
          className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-100 dark:bg-[#181C26] max-w-full overflow-x-auto"
        >
          {GAME_LANGUAGES.map((code) => {
            const meta = GAME_LANGUAGE_META[code];
            const activeBtn = inGameLang === code;
            return (
              <button
                key={code}
                type="button"
                data-testid={`cultural-lang-btn-${code}`}
                aria-pressed={activeBtn}
                onClick={() => handleSelectInGameLang(code)}
                className={`min-h-[38px] sm:min-h-[32px] px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  code === 'ar' ? 'font-arabic' : ''
                } ${
                  activeBtn
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <span className="sm:hidden">{code === 'ar' ? 'عربي' : meta.shortLabel}</span>
                <span className="hidden sm:inline">{meta.nativeLabel}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Quiet 1-line unboxed live voiceover caption when narration is active */}
      {mixerState.voiceSpeaking && mixerState.activeVoiceText && (
        <div
          role="status"
          aria-live="polite"
          data-testid="arena-voiceover-caption"
          dir={mixerState.activeVoiceLang === 'ar' ? 'rtl' : 'ltr'}
          className={`mt-2 px-1 flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 min-w-0 ${
            mixerState.activeVoiceLang === 'ar' ? 'font-arabic' : ''
          }`}
        >
          <Volume2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
          <span className="font-mono text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 shrink-0">
            {mixerState.activeVoiceLang
              ? VOICEOVER_LANGUAGE_PROFILES[mixerState.activeVoiceLang].shortLabel
              : arenaCopy.voiceSpeakingLabel}
          </span>
          <span className="truncate">{mixerState.activeVoiceText}</span>
        </div>
      )}

      {/* Mobile Landscape Rotation Guidance for Wide-Board Games */}
      <MobileOrientationBanner builtinKey={game.builtinKey} lang={arenaUiLang} />

      {/* Playable Game Viewport (Automatically applies RTL & Arabic font when Arabic is selected) */}
      <div
        dir={isArenaRtl ? 'rtl' : 'ltr'}
        lang={arenaUiLang}
        data-testid="game-playable-viewport"
        data-cultural-dir={isArenaRtl ? 'rtl' : 'ltr'}
        data-game-lang={arenaUiLang}
        data-paused={pauseCtrl.isPaused ? 'true' : 'false'}
        className={`relative min-h-[340px] ${isCompactMode ? 'mt-2.5' : 'mt-5 sm:mt-6'} ${isArenaRtl ? 'font-arabic' : ''}`}
      >
        {canPause && (
          <GamePauseOverlay
            lang={arenaUiLang}
            gameTitle={localizedGameTitle}
            isOfflinePaused={pauseCtrl.isOfflinePaused}
            onlineRoom={pauseCtrl.onlineRoom}
            onResumeOffline={() => {
              soundEngine.playClick();
              pauseCtrl.setOfflinePaused(false);
            }}
            onRestartOffline={() => {
              soundEngine.playClick();
              pauseCtrl.triggerRestart();
            }}
            onBackToPortal={() => {
              if (document.fullscreenElement && document.exitFullscreen) {
                document.exitFullscreen().catch(() => {});
              }
              pauseCtrl.setOfflinePaused(false);
              onBackToPortal();
            }}
          />
        )}
        <div
          key={`${game.slug}-${pauseCtrl.restartNonce}`}
          className={pauseCtrl.isPaused ? 'pointer-events-none select-none' : undefined}
        >
        <Suspense
          fallback={
            <div className="max-w-xl mx-auto p-10 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] text-center text-sm text-slate-500 dark:text-slate-400">
              {lang === 'id' ? 'Memuat arena permainan...' : 'Loading game arena...'}
            </div>
          }
        >
          {isBuiltinGame && !isCulturalGame && (
            <InGameTextLocalizer lang={inGameLang}>
              {game.builtinKey === 'kata-nusantara' && (
                <KataNusantaraGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'cari-kata' && (
                <CariKataGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'neon-orbit' && (
                <OrbitReflexGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'taktik-2048' && (
                <Taktik2048Game lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'sudoku-klasik' && (
                <SudokuKlasikGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'sandi-memori' && (
                <SandiMemoriGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'ranjau-logika' && (
                <RanjauLogikaGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'reversi-duel' && (
                <ReversiDuelGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'catur-mini' && (
                <CaturMiniGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'nonogram-piksel' && (
                <NonogramPikselGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'hitung-cepat' && (
                <HitungCepatGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'solitaire-santai' && (
                <SolitaireSantaiGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'kuis-nusantara' && (
                <KuisNusantaraGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'tts-mini' && (
                <TtsMiniGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'ular-neon' && (
                <UlarNeonGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'pemecah-bata' && (
                <PemecahBataGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'dam-taktis' && (
                <DamTaktisGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'jaringan-energi' && (
                <JaringanEnergiGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'duel-kartu-strategi' && (
                <DuelKartuGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'kerajaan-nusantara' && (
                <KerajaanNusantaraGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'benteng-nusantara' && (
                <BentengNusantaraGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'congklak-nusantara' && (
                <CongklakNusantaraGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'balok-jatuh' && (
                <BalokJatuhGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'mahjong-santuy' && (
                <MahjongSantuyGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'empat-beruntun' && (
                <EmpatBeruntunGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'gudang-logika' && (
                <GudangLogikaGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'terbang-nusantara' && (
                <TerbangNusantaraGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'tangkap-bintang' && (
                <TangkapBintangGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'cocok-kartu-satwa' && (
                <CocokKartuSatwaGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'kanvas-piksel' && (
                <KanvasPikselGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'tangga-kata-ceria' && (
                <TanggaKataCeriaGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'batu-gunting-strategi' && (
                <SuitNusantaraGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'tebak-bendera-dunia' && (
                <TebakBenderaGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'bubble-pop-ceria' && (
                <BubblePopGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'blackjack-21' && (
                <Blackjack21Game lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'penjaga-galaksi' && (
                <PenjagaGalaksiGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'uno-warna-nusantara' && (
                <UnoWarnaGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'lab-kimia-unsur' && (
                <LabKimiaGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'lampu-logika' && (
                <LampuLogikaGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'arena-bertahan-aksi' && (
                <ArenaBertahanGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'warung-kopi-tycoon' && (
                <WarungKopiTycoonGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'gomoku-lima-baris' && (
                <GomokuLimaGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'perang-armada-laut' && (
                <PerangArmadaGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'tic-tac-toe-duel' && (
                <TicTacToeDuelGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'dots-and-boxes' && (
                <DotsBoxesGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'duel-pong-neon' && (
                <DuelPongNeonGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'math-duel-arena' && (
                <MathDuelArenaGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'ular-tangga-nusantara' && (
                <UlarTanggaGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'ludo-mini-nusantara' && (
                <LudoMiniGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'bom-taktis-arena' && (
                <BomTaktisGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'undercover-kata-rahasia' && (
                <UndercoverKataGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'kuis-pesta-pertempuran' && (
                <KuisPestaGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'balap-ketik-cepat' && (
                <BalapKetikGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'tank-taktis-pvp' && (
                <TankTaktisPvpGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'rebutan-kubah-neon' && (
                <RebutanKubahNeonGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'duel-meriam-artileri' && (
                <DuelMeriamArtileriGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'heksagon-penakluk' && (
                <HeksagonPenaklukGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'perang-kartu-tinggi' && (
                <PerangKartuTinggiGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'duel-geografi-nusantara' && (
                <DuelGeografiNusantaraGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'pancing-laguna-santai' && (
                <PancingLagunaSantaiGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'kode-rahasia-master' && (
                <KodeRahasiaMasterGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'rantai-kata-duel' && (
                <RantaiKataDuelGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'duel-memori-pasangan' && (
                <DuelMemoriPasanganGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'bursa-rempah-niaga' && (
                <BursaRempahNiagaGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
              {game.builtinKey === 'sidang-dewan-kerajaan' && (
                <SidangDewanKerajaanGame lang={legacyLang} onScoreSubmit={handleScoreSubmit} />
              )}
            </InGameTextLocalizer>
          )}
          {game.builtinKey === 'lentera-kilat' && (
            <LenteraKilatGame gameLang={inGameLang} onScoreSubmit={handleScoreSubmit} />
          )}
          {game.builtinKey === 'benteng-gurun-badai' && (
            <BentengGurunBadaiGame gameLang={inGameLang} onScoreSubmit={handleScoreSubmit} />
          )}
          {game.builtinKey === 'kafilah-jalur-sutra' && (
            <KafilahJalurSutraGame gameLang={inGameLang} onScoreSubmit={handleScoreSubmit} />
          )}
          {game.builtinKey === 'dek-hikayat-elemen' && (
            <DekHikayatElemenGame gameLang={inGameLang} onScoreSubmit={handleScoreSubmit} />
          )}
          {game.builtinKey === 'bintang-ilmu-falak' && (
            <BintangIlmuFalakGame gameLang={inGameLang} onScoreSubmit={handleScoreSubmit} />
          )}
          {game.builtinKey === 'taman-mozaik-batik' && (
            <TamanMozaikBatikGame gameLang={inGameLang} onScoreSubmit={handleScoreSubmit} />
          )}
          {game.builtinKey === 'neraca-timbangan-emas' && (
            <NeracaTimbanganEmasGame gameLang={inGameLang} onScoreSubmit={handleScoreSubmit} />
          )}
          {game.builtinKey === 'jembatan-lima-bahasa' && (
            <JembatanLimaBahasaGame gameLang={inGameLang} onScoreSubmit={handleScoreSubmit} />
          )}
          {game.builtinKey === 'pola-gamelan-oud' && (
            <PolaGamelanOudGame gameLang={inGameLang} onScoreSubmit={handleScoreSubmit} />
          )}
          {game.builtinKey === 'bandar-rempah-kopi' && (
            <BandarRempahKopiGame gameLang={inGameLang} onScoreSubmit={handleScoreSubmit} />
          )}
          {game.builtinKey === 'hikayat-dua-samudra' && (
            <HikayatDuaSamudraGame gameLang={inGameLang} onScoreSubmit={handleScoreSubmit} />
          )}
          {game.builtinKey === 'layang-angin-senja' && (
            <LayangAnginSenjaGame gameLang={inGameLang} onScoreSubmit={handleScoreSubmit} />
          )}
          {game.builtinKey === 'panah-surya-oasis' && (
            <PanahSuryaOasisGame gameLang={inGameLang} onScoreSubmit={handleScoreSubmit} />
          )}
          {game.builtinKey === 'kapal-pinisi-badai' && (
            <KapalPinisiBadaiGame gameLang={inGameLang} onScoreSubmit={handleScoreSubmit} />
          )}
          {game.builtinKey === 'catur-benteng-keraton' && (
            <CaturBentengKeratonGame gameLang={inGameLang} onScoreSubmit={handleScoreSubmit} />
          )}
          {game.builtinKey === 'kartu-sultan-pasar' && (
            <KartuSultanPasarGame gameLang={inGameLang} onScoreSubmit={handleScoreSubmit} />
          )}
          {game.builtinKey === 'domino-bintang-lima' && (
            <DominoBintangLimaGame gameLang={inGameLang} onScoreSubmit={handleScoreSubmit} />
          )}
          {game.builtinKey === 'jelajah-herbal-rempah' && (
            <JelajahHerbalRempahGame gameLang={inGameLang} onScoreSubmit={handleScoreSubmit} />
          )}
          {game.builtinKey === 'hitung-hisab-kilat' && (
            <HitungHisabKilatGame gameLang={inGameLang} onScoreSubmit={handleScoreSubmit} />
          )}
          {game.builtinKey === 'racik-teh-rempah' && (
            <RacikTehRempahGame gameLang={inGameLang} onScoreSubmit={handleScoreSubmit} />
          )}
          {game.builtinKey === 'kolam-koi-teratai' && (
            <KolamKoiTerataiGame gameLang={inGameLang} onScoreSubmit={handleScoreSubmit} />
          )}
          {game.builtinKey === 'gerbang-sandi-astrolab' && (
            <GerbangSandiAstrolabGame gameLang={inGameLang} onScoreSubmit={handleScoreSubmit} />
          )}
          {game.builtinKey === 'labirin-cahaya-cermin' && (
            <LabirinCahayaCerminGame gameLang={inGameLang} onScoreSubmit={handleScoreSubmit} />
          )}
          {game.builtinKey === 'peribahasa-lima-basa' && (
            <PeribahasaLimaBasaGame gameLang={inGameLang} onScoreSubmit={handleScoreSubmit} />
          )}
          {game.builtinKey === 'susun-aksara-pasar' && (
            <SusunAksaraPasarGame gameLang={inGameLang} onScoreSubmit={handleScoreSubmit} />
          )}
          {game.builtinKey === 'pasangan-motif-tenun' && (
            <PasanganMotifTenunGame gameLang={inGameLang} onScoreSubmit={handleScoreSubmit} />
          )}
          {game.builtinKey === 'jejak-bintang-pelaut' && (
            <JejakBintangPelautGame gameLang={inGameLang} onScoreSubmit={handleScoreSubmit} />
          )}
          {game.builtinKey === 'kebun-kurma-cengkeh' && (
            <KebunKurmaCengkehGame gameLang={inGameLang} onScoreSubmit={handleScoreSubmit} />
          )}
          {game.builtinKey === 'bengkel-batik-keramik' && (
            <BengkelBatikKeramikGame gameLang={inGameLang} onScoreSubmit={handleScoreSubmit} />
          )}
          {game.builtinKey === 'musafir-seribu-kota' && (
            <MusafirSeribuKotaGame gameLang={inGameLang} onScoreSubmit={handleScoreSubmit} />
          )}
          {game.builtinKey === 'sidang-penjaga-pustaka' && (
            <SidangPenjagaPustakaGame gameLang={inGameLang} onScoreSubmit={handleScoreSubmit} />
          )}
        </Suspense>

        {/* User-Authored Sandboxed HTML5 Runtime (Mini or Standalone + Optional Online Multiplayer Room) */}
        {!game.builtinKey && sandboxDoc && (
          <div className="space-y-4">
            {isCommunityOnlineCapable && (
              <MultiplayerRoomBar
                lang={lang}
                mode={communityPlayMode}
                onSelectMode={setCommunityPlayMode}
                roomCode={communityMp.roomCode}
                seat={communityMp.seat}
                maxPlayers={game.maxPlayers || communityMp.maxPlayers}
                players={communityMp.players}
                connecting={communityMp.connecting}
                error={communityMp.error}
                onCreateRoom={(name) => communityMp.createRoom(name, { gameSlug: game.slug })}
                onJoinRoom={(code, name) => communityMp.joinRoom(code, name)}
                onRematch={() => communityMp.requestRematch({ gameSlug: game.slug })}
                onLeaveRoom={communityMp.leaveRoom}
              />
            )}
            <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-[#232732] bg-[#0B0D11]">
              <iframe
                ref={iframeRef}
                title={`${game.title} sandbox`}
                srcDoc={sandboxDoc}
                sandbox="allow-scripts"
                referrerPolicy="no-referrer"
                onLoad={() => {
                  const st = soundEngine.getState();
                  iframeRef.current?.contentWindow?.postMessage(
                    { type: 'vz_audio_mixer', mixer: { volumes: st.volumes, muted: st.muted } },
                    '*'
                  );
                }}
                className={`w-full border-0 block ${
                  isCompactMode ? 'h-[calc(100dvh-76px)] min-h-[260px]' : 'h-[460px] sm:h-[540px]'
                }`}
              />
            </div>
          </div>
        )}

        {/* External Live Standalone Subdomain Launcher (e.g. inkframeflipbook.game.vz.gay) */}
        {!game.builtinKey && !sandboxDoc && (
          <div className="max-w-2xl mx-auto p-6 sm:p-8 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] text-center">
            <p className="font-mono text-xs text-blue-600 dark:text-blue-400">
              {destination.displayHost}
              {game.altDomain ? ` · ${game.altDomain}` : ''}
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-white">
              {game.title}
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {game.description}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <a
                href={destination.productionUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
              >
                <span>
                  {lang === 'id'
                    ? `Luncurkan di ${destination.displayHost}`
                    : `Launch on ${destination.displayHost}`}
                </span>
                <ExternalLink className="w-4 h-4" />
              </a>
              <button
                type="button"
                onClick={onBackToPortal}
                className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-[#2A3040] text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1B202C] cursor-pointer"
              >
                {lang === 'id' ? 'Lihat Game Lainnya' : 'Browse Other Games'}
              </button>
            </div>
          </div>
        )}
        </div>
      </div>
      </div>
    </section>
  );
}
