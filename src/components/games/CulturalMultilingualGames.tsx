import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Compass,
  Crown,
  Flame,
  Landmark,
  Music2,
  RotateCcw,
  Scale,
  Shield,
  Ship,
  Sparkles,
  Swords,
  Trophy,
  Volume2,
  Wind,
} from 'lucide-react';
import { ARENA_CHROME_I18N } from '../../data/allGamesI18n';
import {
  CULTURAL_GAME_COPY,
  FALAK_QUIZ_BANK,
  FIVE_TONGUE_WORD_BANK,
  GAME_LANGUAGE_META,
  TWO_SEAS_CHRONICLES,
  getCommonUi,
  type CulturalGameKey,
  type FiveLangText,
} from '../../data/culturalGamesI18n';
import { useMultiplayerRoom } from '../../hooks/useMultiplayerRoom';
import type { GameLanguage } from '../../types/games';
import {
  GAMELAN_OUD_PADS,
  applyBastionAction,
  applyFalakAnswer,
  applyFiveTomePlay,
  applyFiveTongueAnswer,
  applyGamelanEchoSubmit,
  applyGoldenScaleAction,
  applyHarborBazaarAction,
  applyLanternClaim,
  applyMosaicPlacement,
  applySilkCaravanMove,
  applyTwoSeasVote,
  chooseBastionBotAction,
  chooseFiveTomeBotCard,
  chooseGamelanBotEcho,
  chooseGoldenScaleBotAction,
  chooseHarborBazaarBotAction,
  chooseLanternBotCell,
  chooseMosaicBotMove,
  chooseSilkCaravanBotCell,
  chooseTwoSeasBotVote,
  computeBazaarNetWorth,
  createDesertBastionState,
  createFalakQuizState,
  createFiveTomeDeckState,
  createFiveTongueBridgeState,
  createGamelanOudState,
  createGoldenScaleState,
  createHarborBazaarState,
  createLanternDashState,
  createMosaicBatikState,
  createSilkCaravanState,
  createTwoSeasChronicleState,
  getPlayableTomeCardIndices,
  type BastionCommand,
  type BazaarActionCmd,
  type BazaarGoodId,
  type CourtyardMotif,
  type CulturalEventMeta,
  type DesertBastionState,
  type FalakQuizState,
  type FiveTomeDeckState,
  type FiveTongueBridgeState,
  type GamelanOudState,
  type GoldenScaleState,
  type HarborBazaarState,
  type LanternDashState,
  type MosaicBatikState,
  type SilkCaravanState,
  type TomeSuit,
  type TwoSeasChronicleState,
} from '../../utils/culturalTripleEngines';
import { soundEngine } from '../../utils/soundEngine';
import { MultiplayerRoomBar, type PlayMode } from './MultiplayerRoomBar';

export interface CulturalGameProps {
  gameLang: GameLanguage;
  onScoreSubmit: (score: number, metricLabel: string) => void;
}

const SEAT_CARD_ACTIVE: Record<number, string> = {
  1: 'border-amber-500 bg-amber-50/75 dark:bg-amber-950/35 text-amber-950 dark:text-amber-200',
  2: 'border-teal-500 bg-teal-50/75 dark:bg-teal-950/35 text-teal-950 dark:text-teal-200',
  3: 'border-rose-500 bg-rose-50/75 dark:bg-rose-950/35 text-rose-950 dark:text-rose-200',
  4: 'border-blue-500 bg-blue-50/75 dark:bg-blue-950/35 text-blue-950 dark:text-blue-200',
};

function CulturalHeaderBar({
  gameKey,
  gameLang,
  roundText,
  statusText,
  canReset,
  onReset,
}: {
  gameKey: CulturalGameKey;
  gameLang: GameLanguage;
  roundText?: string;
  statusText: string;
  canReset: boolean;
  onReset: () => void;
}) {
  const meta = CULTURAL_GAME_COPY[gameKey];
  const ui = getCommonUi(gameLang, meta.register);
  return (
    <div className="space-y-2 pb-3 border-b border-slate-200 dark:border-[#232732]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold text-amber-700 dark:text-amber-400">
              {meta.title[gameLang]}
            </span>
            {roundText && (
              <>
                <span aria-hidden="true">·</span>
                <span className={`${gameLang === 'ar' ? 'font-arabic' : 'font-mono'} tabular-nums`}>
                  {roundText}
                </span>
              </>
            )}
          </div>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {meta.ruleHint[gameLang]}
          </p>
        </div>

        {canReset && (
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onReset();
            }}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#181C26] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-amber-500 cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" />
            <span>{ui.reset}</span>
          </button>
        )}
      </div>

      <p
        data-testid="cultural-status-line"
        className="text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-[#181C26] border border-slate-200/80 dark:border-[#232732] rounded-lg px-3 py-2"
      >
        {statusText}
      </p>
    </div>
  );
}

function WinnerCallout({
  winnerName,
  gameLang,
  register,
  onRestart,
  showRestart,
}: {
  winnerName: string;
  gameLang: GameLanguage;
  register: 'casual' | 'refined';
  onRestart: () => void;
  showRestart: boolean;
}) {
  const ui = getCommonUi(gameLang, register);
  return (
    <div
      data-testid="cultural-winner-banner"
      className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/35 border border-amber-300 dark:border-amber-700/70 flex flex-wrap items-center justify-between gap-2.5"
    >
      <div className="flex items-center gap-2 text-sm font-bold text-amber-950 dark:text-amber-200">
        <Trophy className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
        <span>{ui.winnerBanner(winnerName)}</span>
      </div>
      {showRestart && (
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            onRestart();
          }}
          className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5 shrink-0" />
          <span>{ui.playAgain}</span>
        </button>
      )}
    </div>
  );
}

function formatEventMessage(
  ev: CulturalEventMeta,
  names: Record<number, string>,
  lang: GameLanguage,
  turnName: string,
  register: 'casual' | 'refined'
): string {
  const ui = getCommonUi(lang, register);
  const actor = ev.actorSeat ? names[ev.actorSeat] || `P${ev.actorSeat}` : '';
  if (ev.code === 'start') return ui.turnOf(turnName);

  const val = ev.value ?? 0;
  const templates: Record<string, FiveLangText> = {
    lantern_crescent: {
      id: `${actor} menangkap Bulan Sabit Emas (+${val})!`,
      en: `${actor} caught a Golden Crescent (+${val})!`,
      jv: `${actor} nyekel Wulan Sabit Emas (+${val})!`,
      su: `${actor} néwak Bulan Sabit Emas (+${val})!`,
      ar: `التقط ${actor} الهلال الذهبي (+${val})!`,
    },
    lantern_lantern: {
      id: `${actor} menyalakan Lentera Bazar (+${val}).`,
      en: `${actor} lit a Bazaar Lantern (+${val}).`,
      jv: `${actor} ngurubake Lentera (+${val}).`,
      su: `${actor} ngahurungkeun Lantéra (+${val}).`,
      ar: `أضاء ${actor} فانوس السوق (+${val}).`,
    },
    lantern_lamp: {
      id: `${actor} meraih Pelita Rempah (+${val}).`,
      en: `${actor} claimed a Spice Lamp (+${val}).`,
      jv: `${actor} njupuk Pelita Rempah (+${val}).`,
      su: `${actor} nyandak Palita Rempah (+${val}).`,
      ar: `حصد ${actor} مصباح التوابل (+${val}).`,
    },
    lantern_smoke: {
      id: `${actor} terkena Asap Pekat (${val}) — kombo reset!`,
      en: `${actor} hit a Smoky Wisp (${val}) — combo reset!`,
      jv: `${actor} kena Keluk (${val}) — kombo balik nol!`,
      su: `${actor} kakeunaan Haseup (${val}) — kombo balik nol!`,
      ar: `تعرّض ${actor} للدخان (${val}) — أُعيد ضبط الكومبو!`,
    },
    bastion_fire_arrow: {
      id: `${actor} melepaskan Panah Api (-${val} HP lawan)!`,
      en: `${actor} loosed a Fire Arrow (-${val} enemy HP)!`,
      jv: `${actor} nembak Panah Geni (-${val} HP mungsuh)!`,
      su: `${actor} némbak Panah Seuneu (-${val} HP lawan)!`,
      ar: `أطلق ${actor} سهماً نارياً (-${val} من طاقة الخصم)!`,
    },
    bastion_catapult_arc: {
      id: `${actor} menghantam dengan Ketapel Batu (-${val} HP)!`,
      en: `${actor} struck with Stone Catapult (-${val} HP)!`,
      jv: `${actor} nyerang nganggo Katapel Watu (-${val} HP)!`,
      su: `${actor} narajang ku Katapel Batu (-${val} HP)!`,
      ar: `قصف ${actor} بالمنجنيق الحجري (-${val} طاقة)!`,
    },
    bastion_twin_volley: {
      id: `${actor} menghujani semua lawan dengan Panah Kembar (-${val} total HP)!`,
      en: `${actor} unleashed Twin Volley across rivals (-${val} total HP)!`,
      jv: `${actor} nembak Panah Kembar (-${val} total HP)!`,
      su: `${actor} némbak Hujan Panah Kembar (-${val} total HP)!`,
      ar: `أطلق ${actor} وابل السهام المزدوج (-${val} إجمالي الطاقة)!`,
    },
    bastion_sand_shield: {
      id: `${actor} mengangkat Perisai Pasir (+${val} Perisai, +10 HP).`,
      en: `${actor} raised a Sand Shield (+${val} Shield, +10 HP).`,
      jv: `${actor} masang Tamèng Pasir (+${val} Tamèng, +10 HP).`,
      su: `${actor} ngangkat Taméng Pasir (+${val} Taméng, +10 HP).`,
      ar: `رفع ${actor} درع الرمال (+${val} درع، +10 طاقة).`,
    },
    silk_capture: {
      id: `${actor} merebut ${val} pos dagang lawan di Jalur Sutra!`,
      en: `${actor} converted ${val} rival outpost(s) on the Silk Road!`,
      jv: `${actor} ngrebut ${val} pos dagang mungsuh ing Jalur Sutra!`,
      su: `${actor} ngarebut ${val} pos dagang lawan di Jalur Sutra!`,
      ar: `استولى ${actor} على ${val} محطة تجارية للخصم على طريق الحرير!`,
    },
    silk_oasis: {
      id: `${actor} menguasai Oase Strategis!`,
      en: `${actor} claimed a Strategic Oasis!`,
      jv: `${actor} nguasani Oase ingkang wigati!`,
      su: `${actor} ngawasa Oase strategis!`,
      ar: `سيطر ${actor} على واحة استراتيجية!`,
    },
    silk_port: {
      id: `${actor} menduduki Pelabuhan Rempah Utama!`,
      en: `${actor} secured a Major Spice Port!`,
      jv: `${actor} nguasani Pelabuhan Rempah Utama!`,
      su: `${actor} ngawasa Palabuhan Rempah Utama!`,
      ar: `أحكم ${actor} سيطرته على ميناء التوابل الرئيسي!`,
    },
    silk_claim: {
      id: `${actor} memperluas jalur kafilahnya.`,
      en: `${actor} expanded their caravan route.`,
      jv: `${actor} njembaraken jalur kafilahipun.`,
      su: `${actor} ngalegaan jalur kafilahna.`,
      ar: `وسّع ${actor} مسار قافلته التجارية.`,
    },
    card_played: {
      id: `${actor} menurunkan kartu kekuatan ${val}.`,
      en: `${actor} played a rank ${val} card.`,
      jv: `${actor} ngedhunake kartu nilai ${val}.`,
      su: `${actor} nurunkeun kartu kakuatan ${val}.`,
      ar: `لعب ${actor} بطاقة بقوة ${val}.`,
    },
    trick_won: {
      id: `${actor} memenangkan trik dan meraih +${val} poin!`,
      en: `${actor} won the trick for +${val} pts!`,
      jv: `${actor} menang trik lan oleh +${val} poin!`,
      su: `${actor} meunang trik sarta meunang +${val} poin!`,
      ar: `فاز ${actor} بالجولة وحصد +${val} نقطة!`,
    },
    quiz_correct: {
      id: `${actor} menjawab tepat (+${val} poin)!`,
      en: `${actor} answered correctly (+${val} pts)!`,
      jv: `${actor} mangsuli kanthi trep (+${val} poin)!`,
      su: `${actor} ngawaler kalawan leres (+${val} poin)!`,
      ar: `أجاب ${actor} إجابة صحيحة (+${val} نقطة)!`,
    },
    quiz_wrong: {
      id: `${actor} kurang tepat — lanjut ke pertanyaan berikutnya!`,
      en: `${actor} missed that one — onward to the next question!`,
      jv: `${actor} dèrèng trep — mangga lajeng pitakèn salajengipun!`,
      su: `${actor} teu acan leres — mangga teras ka patarosan salajengna!`,
      ar: `إجابة غير موفقة من ${actor} — انتقل للسؤال التالي!`,
    },
    mosaic_triad: {
      id: `${actor} menyempurnakan Paduan 3 Motif (+${val} poin)!`,
      en: `${actor} completed a 3-Motif Cultural Fusion (+${val} pts)!`,
      jv: `${actor} ngrampungake Paduan 3 Motif (+${val} poin)!`,
      su: `${actor} nyampurnakeun Paduan 3 Motif (+${val} poin)!`,
      ar: `أكمل ${actor} تناغم النقوش الثلاثة (+${val} نقطة)!`,
    },
    mosaic_harmony: {
      id: `${actor} merangkai Harmoni Kembar (+${val} poin).`,
      en: `${actor} formed a Harmony Match (+${val} pts).`,
      jv: `${actor} nyambung Harmoni Kembar (+${val} poin).`,
      su: `${actor} nyambung Harmoni Kembar (+${val} poin).`,
      ar: `شكّل ${actor} تماثلاً هندسياً (+${val} نقطة).`,
    },
    mosaic_place: {
      id: `${actor} menata ubin taman (+${val} poin).`,
      en: `${actor} placed a courtyard tile (+${val} pts).`,
      jv: `${actor} masang ubin taman (+${val} poin).`,
      su: `${actor} masang ubin taman (+${val} poin).`,
      ar: `وضع ${actor} بلاطة جديدة في الساحة (+${val} نقطة).`,
    },
    scale_weigh_left: {
      id: `${actor} menimbang: Piringan Kiri lebih berat (selisih ${val} dirham).`,
      en: `${actor} weighed: Left pan is heavier (diff ${val} dirhams).`,
      jv: `${actor} nimbang: Piringan Kiwa langkung abot (bènten ${val} dirham).`,
      su: `${actor} nimbang: Piringan Kénca langkung beurat (bédana ${val} dirham).`,
      ar: `وزن ${actor}: الكفة اليسرى أثقل (بفارق ${val} درهم).`,
    },
    scale_weigh_right: {
      id: `${actor} menimbang: Piringan Kanan lebih berat (selisih ${val} dirham).`,
      en: `${actor} weighed: Right pan is heavier (diff ${val} dirhams).`,
      jv: `${actor} nimbang: Piringan Tengen langkung abot (bènten ${val} dirham).`,
      su: `${actor} nimbang: Piringan Katuhu langkung beurat (bédana ${val} dirham).`,
      ar: `وزن ${actor}: الكفة اليمنى أثقل (بفارق ${val} درهم).`,
    },
    scale_weigh_equal: {
      id: `${actor} menimbang: Kedua piringan SEIMBANG!`,
      en: `${actor} weighed: Both pans are BALANCED!`,
      jv: `${actor} nimbang: Kalih piringan SEIMBANG!`,
      su: `${actor} nimbang: Kadua piringan SAIMBANG!`,
      ar: `وزن ${actor}: الكفتان متوازنتان تماماً!`,
    },
    scale_solved: {
      id: `${actor} memecahkan seluruh 4 bobot guci dengan tepat (+${val} poin)!`,
      en: `${actor} deduced all 4 exact jar weights (+${val} pts)!`,
      jv: `${actor} kasil nebak 4 bobot guci kanthi trep (+${val} poin)!`,
      su: `${actor} hasil neguh 4 beurat guci kalawan leres (+${val} poin)!`,
      ar: `كشف ${actor} الأوزان الأربعة بدقة تامة (+${val} نقطة)!`,
    },
    scale_partial: {
      id: `${actor} menebak ${val}/4 guci tepat.`,
      en: `${actor} matched ${val}/4 exact jars.`,
      jv: `${actor} nebak ${val}/4 guci kanthi leres.`,
      su: `${actor} neguh ${val}/4 guci kalawan leres.`,
      ar: `طابق ${actor} عدد ${val}/4 من الجرار بدقة.`,
    },
    bridge_correct: {
      id: `${actor} menjembatani kata dengan tepat (+${val} poin)!`,
      en: `${actor} bridged the word accurately (+${val} pts)!`,
      jv: `${actor} nyambung tembung kanthi leres (+${val} poin)!`,
      su: `${actor} nyambung kecap kalawan leres (+${val} poin)!`,
      ar: `طابق ${actor} الكلمة بدقة (+${val} نقطة)!`,
    },
    bridge_wrong: {
      id: `${actor} meleset — coba kata berikutnya!`,
      en: `${actor} missed — try the next word!`,
      jv: `${actor} dèrèng trep — cobi tembung salajengipun!`,
      su: `${actor} teu acan pas — cobian kecap salajengna!`,
      ar: `اختيار غير صحيح من ${actor} — جرب الكلمة التالية!`,
    },
    echo_perfect: {
      id: `${actor} memainkan gema melodi sempurna (+${val} poin)!`,
      en: `${actor} echoed the full melody perfectly (+${val} pts)!`,
      jv: `${actor} mbales melodi kanthi sampurna (+${val} poin)!`,
      su: `${actor} ngulang mélodi kalawan sampurna (+${val} poin)!`,
      ar: `أعاد ${actor} عزف اللحن بإتقان تام (+${val} نقطة)!`,
    },
    echo_partial: {
      id: `${actor} menyelesaikan gema sebagian (+${val} poin).`,
      en: `${actor} matched part of the melody (+${val} pts).`,
      jv: `${actor} nyocogake saperangan melodi (+${val} poin).`,
      su: `${actor} nyocogkeun sabagian mélodi (+${val} poin).`,
      ar: `أصاب ${actor} جزءاً من اللحن (+${val} نقطة).`,
    },
    chronicle_vote: {
      id: `${actor} menyampaikan suara utusan untuk Maklumat #${val}.`,
      en: `${actor} cast an envoy vote for Decree #${val}.`,
      jv: `${actor} maringaken swara kangge Maklumat #${val}.`,
      su: `${actor} masihan sora pikeun Maklumat #${val}.`,
      ar: `صوّت ${actor} لصالح المرسوم رقم #${val}.`,
    },
    chronicle_decree: {
      id: `Sidang menyepakati Maklumat #${val} — babak berikutnya dimulai!`,
      en: `The council enacted Decree #${val} — advancing to the next chapter!`,
      jv: `Sidhang netepaken Maklumat #${val} — babak salajengipun kawiwitan!`,
      su: `Sidang nangtukeun Maklumat #${val} — babak salajengna dimimitian!`,
      ar: `أقرّ المجلس المرسوم رقم #${val} — ننتقل للفصل التالي!`,
    },
    chronicle_complete: {
      id: `Piagam Dua Samudra telah disahkan dengan gemilang!`,
      en: `The Charter of Two Seas has been sealed in glory!`,
      jv: `Piagam Kalih Samodra sampun kasahaken kanthi mulya!`,
      su: `Piagam Dua Samudra parantos disahkeun kalawan mulya!`,
      ar: `تم توقيع ميثاق البحرين بنجاح ومجد!`,
    },
  };

  if (ev.code.startsWith('bazaar_')) {
    return {
      id: `${actor} menyelesaikan transaksi bandar (Nilai Aset: ${val} Dirham).`,
      en: `${actor} completed a harbor trade (Net Worth: ${val} Dirhams).`,
      jv: `${actor} ngrampungaken transaksi bandar (Aset: ${val} Dirham).`,
      su: `${actor} ngaréngsékeun transaksi bandar (Asét: ${val} Dirham).`,
      ar: `أتمّ ${actor} صفقة الميناء (صافي الثروة: ${val} درهم).`,
    }[lang];
  }

  return templates[ev.code]?.[lang] || ui.turnOf(turnName);
}

// ============================================================================
// 1. LENTERA KILAT (Arcade & Reflex · 5 Languages · Triple Mode 2–4P)
// ============================================================================
const LANTERN_LABELS: Record<string, FiveLangText> = {
  crescent: { id: 'Sabit Emas', en: 'Golden Crescent', jv: 'Wulan Sabit', su: 'Bulan Sabit', ar: 'هلال ذهبي' },
  lantern: { id: 'Lentera', en: 'Lantern', jv: 'Lentera', su: 'Lantéra', ar: 'فانوس' },
  lamp: { id: 'Pelita', en: 'Spice Lamp', jv: 'Pelita', su: 'Palita', ar: 'مصباح' },
  smoke: { id: 'Asap', en: 'Smoky Wisp', jv: 'Keluk', su: 'Haseup', ar: 'دخان' },
};

export function LenteraKilatGame({ gameLang, onScoreSubmit }: CulturalGameProps) {
  const ui = getCommonUi(gameLang, 'casual');
  const [mode, setMode] = useState<PlayMode>('bot');
  const [localState, setLocalState] = useState<LanternDashState>(() =>
    createLanternDashState(
      [
        { seat: 1, name: ui.you },
        { seat: 2, name: ui.bot },
      ],
      Date.now()
    )
  );
  const reportedRef = useRef(false);
  const mp = useMultiplayerRoom<LanternDashState>('lentera-kilat');
  const isOnline = mode === 'online2p';
  const active = isOnline && mp.remoteState ? mp.remoteState : localState;
  const mySeat = isOnline ? mp.seat || 1 : 1;

  const resetLocal = (targetMode: PlayMode = mode) => {
    reportedRef.current = false;
    const roster =
      targetMode === 'bot'
        ? [
            { seat: 1, name: ui.you },
            { seat: 2, name: ui.bot },
          ]
        : [
            { seat: 1, name: ui.player(1) },
            { seat: 2, name: ui.player(2) },
          ];
    setLocalState(createLanternDashState(roster, Date.now()));
  };

  useEffect(() => {
    if (mode !== 'bot' || active.winnerSeat !== null || active.turnSeat === 1) return;
    const timer = setTimeout(() => {
      setLocalState((prev) => {
        if (prev.winnerSeat !== null || prev.turnSeat === 1) return prev;
        const idx = chooseLanternBotCell(prev);
        return applyLanternClaim(prev, prev.turnSeat, idx) || prev;
      });
    }, 450);
    return () => clearTimeout(timer);
  }, [mode, active.winnerSeat, active.turnSeat]);

  useEffect(() => {
    if (active.winnerSeat !== null && !reportedRef.current) {
      reportedRef.current = true;
      soundEngine.playVictory();
      const myPts = active.scores[mySeat] || 0;
      if (myPts > 0) onScoreSubmit(myPts, CULTURAL_GAME_COPY['lentera-kilat'].title[gameLang]);
    }
  }, [active.winnerSeat, active.scores, mySeat, onScoreSubmit, gameLang]);

  const handleCell = (idx: number) => {
    if (active.winnerSeat !== null) return;
    const cell = active.cells[idx];
    if (!cell || cell.claimedBy !== null) return;
    if (isOnline) {
      if (!mp.remoteState || mp.players.length < 2 || active.turnSeat !== mySeat) return;
      soundEngine.playPickup();
      mp.sendMove({ cellIdx: idx });
      return;
    }
    if (mode === 'bot' && active.turnSeat !== 1) return;
    const next = applyLanternClaim(localState, localState.turnSeat, idx);
    if (next) {
      if (cell.kind === 'smoke') soundEngine.playHit();
      else soundEngine.playPickup();
      setLocalState(next);
    }
  };

  const turnName = active.names[active.turnSeat] || `P${active.turnSeat}`;
  const statusText = formatEventMessage(active.lastEvent, active.names, gameLang, turnName, 'casual');

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <MultiplayerRoomBar
        lang={gameLang}
        mode={mode}
        onSelectMode={(m) => {
          setMode(m);
          resetLocal(m);
        }}
        roomCode={mp.roomCode}
        seat={mp.seat}
        maxPlayers={mp.maxPlayers}
        players={mp.players}
        connecting={mp.connecting}
        error={mp.error}
        onCreateRoom={(name) => mp.createRoom(name)}
        onJoinRoom={(code, name) => mp.joinRoom(code, name)}
        onRematch={() => {
          reportedRef.current = false;
          mp.requestRematch();
        }}
        onLeaveRoom={mp.leaveRoom}
      />

      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-4">
        <CulturalHeaderBar
          gameKey="lentera-kilat"
          gameLang={gameLang}
          roundText={ui.round(Math.min(active.turnsTaken + 1, active.maxTurns), active.maxTurns)}
          statusText={statusText}
          canReset={!isOnline}
          onReset={() => resetLocal(mode)}
        />

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {active.turnOrder.map((s) => (
            <div
              key={s}
              className={`p-2.5 rounded-xl border text-xs ${
                active.turnSeat === s && active.winnerSeat === null
                  ? SEAT_CARD_ACTIVE[s] || SEAT_CARD_ACTIVE[1]
                  : 'border-slate-200 dark:border-[#232732]'
              }`}
            >
              <div className="font-bold truncate">
                P{s} · {active.names[s]}
              </div>
              <div className="mt-1 flex items-center justify-between font-mono tabular-nums">
                <span className="text-sm font-bold">{active.scores[s] || 0}</span>
                <span className="text-[11px] text-amber-700 dark:text-amber-400">
                  {ui.combo} ×{active.combos[s] || 0}
                </span>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-4 gap-2 sm:gap-2.5">
          {active.cells.map((cell) => {
            const claimed = cell.claimedBy !== null;
            const style = claimed
              ? 'bg-slate-100 dark:bg-[#181C26] border-slate-200 dark:border-[#232732] opacity-60'
              : cell.kind === 'crescent'
              ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-400 dark:border-amber-600 text-amber-950 dark:text-amber-200 hover:scale-[1.02]'
              : cell.kind === 'lantern'
              ? 'bg-teal-50 dark:bg-teal-950/35 border-teal-400 dark:border-teal-700 text-teal-950 dark:text-teal-200 hover:scale-[1.02]'
              : cell.kind === 'smoke'
              ? 'bg-rose-50 dark:bg-rose-950/30 border-rose-300 dark:border-rose-800 text-rose-900 dark:text-rose-200 hover:scale-[1.02]'
              : 'bg-slate-50 dark:bg-[#181C26] border-slate-300 dark:border-[#2A3040] text-slate-900 dark:text-slate-100 hover:border-amber-500';

            return (
              <button
                key={cell.idx}
                type="button"
                disabled={claimed || active.winnerSeat !== null}
                onClick={() => handleCell(cell.idx)}
                className={`min-h-[68px] sm:min-h-[76px] p-2 rounded-xl border text-center transition-transform cursor-pointer disabled:cursor-default flex flex-col items-center justify-center gap-0.5 ${style}`}
              >
                <span className="text-[11px] font-semibold leading-tight">
                  {LANTERN_LABELS[cell.kind][gameLang]}
                </span>
                <span className="font-mono text-xs font-bold tabular-nums">
                  {claimed ? `P${cell.claimedBy}` : cell.points > 0 ? `+${cell.points}` : cell.points}
                </span>
              </button>
            );
          })}
        </div>

        {active.winnerSeat !== null && (
          <WinnerCallout
            winnerName={active.names[active.winnerSeat] || `P${active.winnerSeat}`}
            gameLang={gameLang}
            register="casual"
            onRestart={() => resetLocal(mode)}
            showRestart={!isOnline}
          />
        )}
      </div>
    </div>
  );
}

// ============================================================================
// 2. BENTENG GURUN & BADAI (Action & Shooter · 5 Languages · Triple Mode 2–4P)
// ============================================================================
const BASTION_ACTIONS: { id: BastionCommand; label: FiveLangText; hint: FiveLangText }[] = [
  {
    id: 'fire_arrow',
    label: { id: 'Panah Api', en: 'Fire Arrow', jv: 'Panah Geni', su: 'Panah Seuneu', ar: 'سهم ناري' },
    hint: { id: 'Kuat saat angin tenang', en: 'Strong in calm wind', jv: 'Kuwat yen angin alon', su: 'Kuat mun angin tenang', ar: 'قوي في الرياح الهادئة' },
  },
  {
    id: 'catapult_arc',
    label: { id: 'Ketapel Batu', en: 'Stone Catapult', jv: 'Katapel Watu', su: 'Katapel Batu', ar: 'منجنيق حجري' },
    hint: { id: 'Tembus 55% perisai', en: 'Pierces 55% shield', jv: 'Nembus 55% tamèng', su: 'Nembus 55% taméng', ar: 'يخترق 55% من الدرع' },
  },
  {
    id: 'twin_volley',
    label: { id: 'Panah Kembar', en: 'Twin Volley', jv: 'Panah Kembar', su: 'Hujan Panah', ar: 'وابل السهام' },
    hint: { id: 'Serang semua lawan', en: 'Hits all rivals', jv: 'Nyerang kabèh mungsuh', su: 'Narajang sakabéh lawan', ar: 'يصيب جميع الخصوم' },
  },
  {
    id: 'sand_shield',
    label: { id: 'Perisai Pasir', en: 'Sand Shield', jv: 'Tamèng Pasir', su: 'Taméng Pasir', ar: 'درع الرمال' },
    hint: { id: '+22 Perisai · +10 HP', en: '+22 Shield · +10 HP', jv: '+22 Tamèng · +10 HP', su: '+22 Taméng · +10 HP', ar: '+22 درع · +10 طاقة' },
  },
];

export function BentengGurunBadaiGame({ gameLang, onScoreSubmit }: CulturalGameProps) {
  const ui = getCommonUi(gameLang, 'casual');
  const [mode, setMode] = useState<PlayMode>('bot');
  const [localState, setLocalState] = useState<DesertBastionState>(() =>
    createDesertBastionState(
      [
        { seat: 1, name: ui.you },
        { seat: 2, name: ui.bot },
      ],
      Date.now()
    )
  );
  const reportedRef = useRef(false);
  const mp = useMultiplayerRoom<DesertBastionState>('benteng-gurun-badai');
  const isOnline = mode === 'online2p';
  const active = isOnline && mp.remoteState ? mp.remoteState : localState;
  const mySeat = isOnline ? mp.seat || 1 : 1;

  const resetLocal = (targetMode: PlayMode = mode) => {
    reportedRef.current = false;
    const roster =
      targetMode === 'bot'
        ? [
            { seat: 1, name: ui.you },
            { seat: 2, name: ui.bot },
          ]
        : [
            { seat: 1, name: ui.player(1) },
            { seat: 2, name: ui.player(2) },
          ];
    setLocalState(createDesertBastionState(roster, Date.now()));
  };

  useEffect(() => {
    if (mode !== 'bot' || active.winnerSeat !== null || active.turnSeat === 1) return;
    const timer = setTimeout(() => {
      setLocalState((prev) => {
        if (prev.winnerSeat !== null || prev.turnSeat === 1) return prev;
        const cmd = chooseBastionBotAction(prev);
        return applyBastionAction(prev, prev.turnSeat, cmd, 1) || prev;
      });
    }, 550);
    return () => clearTimeout(timer);
  }, [mode, active.winnerSeat, active.turnSeat]);

  useEffect(() => {
    if (active.winnerSeat !== null && !reportedRef.current) {
      reportedRef.current = true;
      soundEngine.playVictory();
      const pts = active.scores[mySeat] || 0;
      if (pts > 0) onScoreSubmit(pts, CULTURAL_GAME_COPY['benteng-gurun-badai'].title[gameLang]);
    }
  }, [active.winnerSeat, active.scores, mySeat, onScoreSubmit, gameLang]);

  const handleAction = (cmd: BastionCommand) => {
    if (active.winnerSeat !== null) return;
    if (isOnline) {
      if (!mp.remoteState || mp.players.length < 2 || active.turnSeat !== mySeat) return;
      if (cmd === 'sand_shield') soundEngine.playPickup();
      else soundEngine.playHit();
      mp.sendMove({ command: cmd });
      return;
    }
    if (mode === 'bot' && active.turnSeat !== 1) return;
    const next = applyBastionAction(localState, localState.turnSeat, cmd);
    if (next) {
      if (cmd === 'sand_shield') soundEngine.playPickup();
      else soundEngine.playHit();
      setLocalState(next);
    }
  };

  const namesMap: Record<number, string> = {};
  for (const s of active.turnOrder) namesMap[s] = active.units[s]?.name || `P${s}`;
  const turnName = namesMap[active.turnSeat] || `P${active.turnSeat}`;
  const statusText = formatEventMessage(active.lastEvent, namesMap, gameLang, turnName, 'casual');

  const windLabel: FiveLangText = {
    id: `Angin Gurun: ${active.wind > 0 ? `+${active.wind} Timur` : active.wind < 0 ? `${active.wind} Barat` : 'Tenang (0)'}`,
    en: `Desert Wind: ${active.wind > 0 ? `+${active.wind} East` : active.wind < 0 ? `${active.wind} West` : 'Calm (0)'}`,
    jv: `Angin Gurun: ${active.wind > 0 ? `+${active.wind} Wétan` : active.wind < 0 ? `${active.wind} Kulon` : 'Alon (0)'}`,
    su: `Angin Gurun: ${active.wind > 0 ? `+${active.wind} Wétan` : active.wind < 0 ? `${active.wind} Kulon` : 'Tenang (0)'}`,
    ar: `رياح الصحراء: ${active.wind > 0 ? `+${active.wind} شرقاً` : active.wind < 0 ? `${active.wind} غرباً` : 'هادئة (0)'}`,
  };

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <MultiplayerRoomBar
        lang={gameLang}
        mode={mode}
        onSelectMode={(m) => {
          setMode(m);
          resetLocal(m);
        }}
        roomCode={mp.roomCode}
        seat={mp.seat}
        maxPlayers={mp.maxPlayers}
        players={mp.players}
        connecting={mp.connecting}
        error={mp.error}
        onCreateRoom={(name) => mp.createRoom(name)}
        onJoinRoom={(code, name) => mp.joinRoom(code, name)}
        onRematch={() => {
          reportedRef.current = false;
          mp.requestRematch();
        }}
        onLeaveRoom={mp.leaveRoom}
      />

      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-4">
        <CulturalHeaderBar
          gameKey="benteng-gurun-badai"
          gameLang={gameLang}
          roundText={`${ui.round(active.round, active.maxRounds)} · ${windLabel[gameLang]}`}
          statusText={statusText}
          canReset={!isOnline}
          onReset={() => resetLocal(mode)}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {active.turnOrder.map((s) => {
            const u = active.units[s];
            return (
              <div
                key={s}
                className={`p-3.5 rounded-xl border space-y-2 ${
                  active.turnSeat === s && active.winnerSeat === null
                    ? SEAT_CARD_ACTIVE[s] || SEAT_CARD_ACTIVE[1]
                    : 'border-slate-200 dark:border-[#232732]'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="truncate">
                    P{s} · {u.name}
                  </span>
                  <span className="font-mono tabular-nums">
                    HP {u.hp}/100 · {u.shield} SHD
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-slate-200 dark:bg-[#232732] overflow-hidden">
                  <div
                    className="h-full bg-rose-600 dark:bg-rose-500 transition-all"
                    style={{ width: `${u.hp}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  <span>
                    {ui.score}: {active.scores[s] || 0}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Shield className="w-3 h-3" /> {u.shield}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {BASTION_ACTIONS.map((act) => (
            <button
              key={act.id}
              type="button"
              disabled={
                active.winnerSeat !== null ||
                (mode === 'bot' && active.turnSeat !== 1) ||
                (isOnline && active.turnSeat !== mySeat)
              }
              onClick={() => handleAction(act.id)}
              className="min-h-[68px] p-3 rounded-xl border border-slate-200 dark:border-[#2A3040] bg-slate-50 dark:bg-[#181C26] hover:border-amber-500 text-start transition-colors cursor-pointer disabled:opacity-45"
            >
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
                {act.id === 'sand_shield' ? (
                  <Shield className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                ) : act.id === 'fire_arrow' ? (
                  <Flame className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                ) : (
                  <Swords className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                )}
                <span className="truncate">{act.label[gameLang]}</span>
              </div>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                {act.hint[gameLang]}
              </p>
            </button>
          ))}
        </div>

        {active.winnerSeat !== null && (
          <WinnerCallout
            winnerName={namesMap[active.winnerSeat] || `P${active.winnerSeat}`}
            gameLang={gameLang}
            register="casual"
            onRestart={() => resetLocal(mode)}
            showRestart={!isOnline}
          />
        )}
      </div>
    </div>
  );
}

// ============================================================================
// 3. KAFILAH JALUR SUTRA (Strategy & Board 6x6 · 5 Languages · Triple Mode 2–4P)
// ============================================================================
const SILK_TILE_NAMES: Record<'oasis' | 'port', FiveLangText> = {
  oasis: { id: 'Oase', en: 'Oasis', jv: 'Oase', su: 'Oase', ar: 'واحة' },
  port: { id: 'Bandar', en: 'Port', jv: 'Bandar', su: 'Bandar', ar: 'ميناء' },
};

export function KafilahJalurSutraGame({ gameLang, onScoreSubmit }: CulturalGameProps) {
  const ui = getCommonUi(gameLang, 'refined');
  const [mode, setMode] = useState<PlayMode>('bot');
  const [localState, setLocalState] = useState<SilkCaravanState>(() =>
    createSilkCaravanState([
      { seat: 1, name: ui.you },
      { seat: 2, name: ui.bot },
    ])
  );
  const reportedRef = useRef(false);
  const mp = useMultiplayerRoom<SilkCaravanState>('kafilah-jalur-sutra');
  const isOnline = mode === 'online2p';
  const active = isOnline && mp.remoteState ? mp.remoteState : localState;
  const mySeat = isOnline ? mp.seat || 1 : 1;

  const resetLocal = (targetMode: PlayMode = mode) => {
    reportedRef.current = false;
    const roster =
      targetMode === 'bot'
        ? [
            { seat: 1, name: ui.you },
            { seat: 2, name: ui.bot },
          ]
        : [
            { seat: 1, name: ui.player(1) },
            { seat: 2, name: ui.player(2) },
          ];
    setLocalState(createSilkCaravanState(roster));
  };

  useEffect(() => {
    if (mode !== 'bot' || active.winnerSeat !== null || active.turnSeat === 1) return;
    const timer = setTimeout(() => {
      setLocalState((prev) => {
        if (prev.winnerSeat !== null || prev.turnSeat === 1) return prev;
        const idx = chooseSilkCaravanBotCell(prev);
        return applySilkCaravanMove(prev, prev.turnSeat, idx) || prev;
      });
    }, 520);
    return () => clearTimeout(timer);
  }, [mode, active.winnerSeat, active.turnSeat]);

  useEffect(() => {
    if (active.winnerSeat !== null && !reportedRef.current) {
      reportedRef.current = true;
      soundEngine.playVictory();
      const pts = active.scores[mySeat] || 0;
      if (pts > 0) onScoreSubmit(pts, CULTURAL_GAME_COPY['kafilah-jalur-sutra'].title[gameLang]);
    }
  }, [active.winnerSeat, active.scores, mySeat, onScoreSubmit, gameLang]);

  const handleCell = (idx: number) => {
    if (active.winnerSeat !== null || active.owners[idx] !== null) return;
    if (isOnline) {
      if (!mp.remoteState || mp.players.length < 2 || active.turnSeat !== mySeat) return;
      soundEngine.playClick();
      mp.sendMove({ cellIdx: idx });
      return;
    }
    if (mode === 'bot' && active.turnSeat !== 1) return;
    const next = applySilkCaravanMove(localState, localState.turnSeat, idx);
    if (next) {
      soundEngine.playPickup();
      setLocalState(next);
    }
  };

  const turnName = active.names[active.turnSeat] || `P${active.turnSeat}`;
  const statusText = formatEventMessage(active.lastEvent, active.names, gameLang, turnName, 'refined');
  const seatFill: Record<number, string> = {
    1: 'bg-amber-600 text-white border-amber-700',
    2: 'bg-teal-600 text-white border-teal-700',
    3: 'bg-rose-600 text-white border-rose-700',
    4: 'bg-blue-600 text-white border-blue-700',
  };

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <MultiplayerRoomBar
        lang={gameLang}
        mode={mode}
        onSelectMode={(m) => {
          setMode(m);
          resetLocal(m);
        }}
        roomCode={mp.roomCode}
        seat={mp.seat}
        maxPlayers={mp.maxPlayers}
        players={mp.players}
        connecting={mp.connecting}
        error={mp.error}
        onCreateRoom={(name) => mp.createRoom(name)}
        onJoinRoom={(code, name) => mp.joinRoom(code, name)}
        onRematch={() => {
          reportedRef.current = false;
          mp.requestRematch();
        }}
        onLeaveRoom={mp.leaveRoom}
      />

      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-4">
        <CulturalHeaderBar
          gameKey="kafilah-jalur-sutra"
          gameLang={gameLang}
          roundText={ui.round(Math.min(active.movesPlayed + 1, active.maxMoves), active.maxMoves)}
          statusText={statusText}
          canReset={!isOnline}
          onReset={() => resetLocal(mode)}
        />

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {active.turnOrder.map((s) => (
            <div
              key={s}
              className={`p-2.5 rounded-xl border text-xs ${
                active.turnSeat === s && active.winnerSeat === null
                  ? SEAT_CARD_ACTIVE[s] || SEAT_CARD_ACTIVE[1]
                  : 'border-slate-200 dark:border-[#232732]'
              }`}
            >
              <div className="font-bold truncate">
                P{s} · {active.names[s]}
              </div>
              <div className="mt-1 font-mono text-sm font-bold tabular-nums">
                {active.scores[s] || 0} {ui.pts}
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-6 gap-1.5 sm:gap-2 max-w-md mx-auto">
          {active.owners.map((owner, idx) => {
            const bonus = active.bonuses[idx];
            return (
              <button
                key={idx}
                type="button"
                disabled={owner !== null || active.winnerSeat !== null}
                onClick={() => handleCell(idx)}
                className={`aspect-square min-h-[44px] rounded-lg border text-[11px] font-semibold flex flex-col items-center justify-center transition-transform cursor-pointer disabled:cursor-default ${
                  owner !== null
                    ? seatFill[owner] || seatFill[1]
                    : bonus === 'port'
                    ? 'bg-amber-50 dark:bg-amber-950/35 border-amber-400 dark:border-amber-700 text-amber-900 dark:text-amber-200 hover:scale-[1.03]'
                    : bonus === 'oasis'
                    ? 'bg-teal-50 dark:bg-teal-950/35 border-teal-400 dark:border-teal-700 text-teal-900 dark:text-teal-200 hover:scale-[1.03]'
                    : 'bg-slate-50 dark:bg-[#181C26] border-slate-200 dark:border-[#2A3040] text-slate-500 dark:text-slate-400 hover:border-amber-500'
                }`}
              >
                {owner !== null ? (
                  <span className="font-mono font-bold">P{owner}</span>
                ) : bonus === 'port' ? (
                  <span className="leading-none text-[10px]">{SILK_TILE_NAMES.port[gameLang]}</span>
                ) : bonus === 'oasis' ? (
                  <span className="leading-none text-[10px]">{SILK_TILE_NAMES.oasis[gameLang]}</span>
                ) : (
                  <span className="opacity-35">·</span>
                )}
              </button>
            );
          })}
        </div>

        {active.winnerSeat !== null && (
          <WinnerCallout
            winnerName={active.names[active.winnerSeat] || `P${active.winnerSeat}`}
            gameLang={gameLang}
            register="refined"
            onRestart={() => resetLocal(mode)}
            showRestart={!isOnline}
          />
        )}
      </div>
    </div>
  );
}

// ============================================================================
// 4. DEK HIKAYAT 5 ELEMEN (Card & Deck Trick-Taking · 5 Languages · 2–4P)
// ============================================================================
const SUIT_META: Record<TomeSuit, { label: FiveLangText; symbol: string; tone: string }> = {
  wind: {
    label: { id: 'Angin', en: 'Wind', jv: 'Bayu', su: 'Angin', ar: 'رياح' },
    symbol: '✦',
    tone: 'border-teal-400 bg-teal-50 dark:bg-teal-950/35 text-teal-900 dark:text-teal-200',
  },
  fire: {
    label: { id: 'Api', en: 'Fire', jv: 'Geni', su: 'Seuneu', ar: 'نار' },
    symbol: '▲',
    tone: 'border-rose-400 bg-rose-50 dark:bg-rose-950/35 text-rose-900 dark:text-rose-200',
  },
  water: {
    label: { id: 'Air', en: 'Water', jv: 'Banyu', su: 'Cai', ar: 'ماء' },
    symbol: '◆',
    tone: 'border-blue-400 bg-blue-50 dark:bg-blue-950/35 text-blue-900 dark:text-blue-200',
  },
  sand: {
    label: { id: 'Pasir', en: 'Sand', jv: 'Pasir', su: 'Keusik', ar: 'رمال' },
    symbol: '●',
    tone: 'border-amber-400 bg-amber-50 dark:bg-amber-950/35 text-amber-950 dark:text-amber-200',
  },
  star: {
    label: { id: 'Bintang', en: 'Star', jv: 'Lintang', su: 'Béntang', ar: 'نجم' },
    symbol: '★',
    tone: 'border-slate-400 bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100',
  },
};

export function DekHikayatElemenGame({ gameLang, onScoreSubmit }: CulturalGameProps) {
  const ui = getCommonUi(gameLang, 'casual');
  const [mode, setMode] = useState<PlayMode>('bot');
  const [localState, setLocalState] = useState<FiveTomeDeckState>(() =>
    createFiveTomeDeckState(
      [
        { seat: 1, name: ui.you },
        { seat: 2, name: ui.bot },
      ],
      Date.now()
    )
  );
  const reportedRef = useRef(false);
  const mp = useMultiplayerRoom<FiveTomeDeckState>('dek-hikayat-elemen');
  const isOnline = mode === 'online2p';
  const active = isOnline && mp.remoteState ? mp.remoteState : localState;
  const mySeat = isOnline ? mp.seat || 1 : mode === 'local2p' ? active.turnSeat : 1;

  const resetLocal = (targetMode: PlayMode = mode) => {
    reportedRef.current = false;
    const roster =
      targetMode === 'bot'
        ? [
            { seat: 1, name: ui.you },
            { seat: 2, name: ui.bot },
          ]
        : [
            { seat: 1, name: ui.player(1) },
            { seat: 2, name: ui.player(2) },
          ];
    setLocalState(createFiveTomeDeckState(roster, Date.now()));
  };

  useEffect(() => {
    if (mode !== 'bot' || active.winnerSeat !== null || active.turnSeat === 1) return;
    const timer = setTimeout(() => {
      setLocalState((prev) => {
        if (prev.winnerSeat !== null || prev.turnSeat === 1) return prev;
        const cardIdx = chooseFiveTomeBotCard(prev);
        return applyFiveTomePlay(prev, prev.turnSeat, cardIdx) || prev;
      });
    }, 550);
    return () => clearTimeout(timer);
  }, [mode, active.winnerSeat, active.turnSeat]);

  useEffect(() => {
    if (active.winnerSeat !== null && !reportedRef.current) {
      reportedRef.current = true;
      soundEngine.playVictory();
      const seatForScore = isOnline ? mp.seat || 1 : 1;
      const pts = active.scores[seatForScore] || 0;
      if (pts > 0) onScoreSubmit(pts, CULTURAL_GAME_COPY['dek-hikayat-elemen'].title[gameLang]);
    }
  }, [active.winnerSeat, active.scores, isOnline, mp.seat, onScoreSubmit, gameLang]);

  const playable = getPlayableTomeCardIndices(active, mySeat);
  const hand = active.hands[mySeat] || [];
  const trumpLabel: FiveLangText = {
    id: `Truf Aktif: ${SUIT_META[active.trump].label.id}`,
    en: `Active Trump: ${SUIT_META[active.trump].label.en}`,
    jv: `Truf Aktif: ${SUIT_META[active.trump].label.jv}`,
    su: `Truf Aktif: ${SUIT_META[active.trump].label.su}`,
    ar: `عنصر الحكم: ${SUIT_META[active.trump].label.ar}`,
  };
  const tableLabel: FiveLangText = {
    id: 'Meja Trik Aktif',
    en: 'Active Trick Table',
    jv: 'Meja Trik Aktif',
    su: 'Méja Trik Aktif',
    ar: 'طاولة الجولة الحالية',
  };

  const handlePlayCard = (idx: number) => {
    if (active.winnerSeat !== null || !playable.includes(idx)) return;
    if (isOnline) {
      if (!mp.remoteState || mp.players.length < 2 || active.turnSeat !== mySeat) return;
      soundEngine.playPickup();
      mp.sendMove({ cardIdx: idx });
      return;
    }
    if (mode === 'bot' && active.turnSeat !== 1) return;
    const next = applyFiveTomePlay(localState, localState.turnSeat, idx);
    if (next) {
      soundEngine.playPickup();
      setLocalState(next);
    }
  };

  const turnName = active.names[active.turnSeat] || `P${active.turnSeat}`;
  const statusText = formatEventMessage(active.lastEvent, active.names, gameLang, turnName, 'casual');

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <MultiplayerRoomBar
        lang={gameLang}
        mode={mode}
        onSelectMode={(m) => {
          setMode(m);
          resetLocal(m);
        }}
        roomCode={mp.roomCode}
        seat={mp.seat}
        maxPlayers={mp.maxPlayers}
        players={mp.players}
        connecting={mp.connecting}
        error={mp.error}
        onCreateRoom={(name) => mp.createRoom(name)}
        onJoinRoom={(code, name) => mp.joinRoom(code, name)}
        onRematch={() => {
          reportedRef.current = false;
          mp.requestRematch();
        }}
        onLeaveRoom={mp.leaveRoom}
      />

      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-4">
        <CulturalHeaderBar
          gameKey="dek-hikayat-elemen"
          gameLang={gameLang}
          roundText={`${ui.round(active.trick, active.maxTricks)} · ${trumpLabel[gameLang]}`}
          statusText={statusText}
          canReset={!isOnline}
          onReset={() => resetLocal(mode)}
        />

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {active.turnOrder.map((s) => (
            <div
              key={s}
              className={`p-2.5 rounded-xl border text-xs ${
                active.turnSeat === s && active.winnerSeat === null
                  ? SEAT_CARD_ACTIVE[s] || SEAT_CARD_ACTIVE[1]
                  : 'border-slate-200 dark:border-[#232732]'
              }`}
            >
              <div className="font-bold truncate">
                P{s} · {active.names[s]}
              </div>
              <div className="mt-1 font-mono text-sm font-bold tabular-nums">
                {active.scores[s] || 0} {ui.pts}
              </div>
            </div>
          ))}
        </div>

        {/* Active Battle Table */}
        <div className="p-3.5 rounded-xl bg-emerald-950/90 dark:bg-[#0D1E19] border border-emerald-800/70 text-emerald-50 space-y-2">
          <div className="flex items-center justify-between text-xs text-emerald-200">
            <span className="font-semibold">{tableLabel[gameLang]}</span>
            <span className="font-mono">
              {SUIT_META[active.trump].symbol} {trumpLabel[gameLang]}
            </span>
          </div>
          {active.tableCards.length === 0 ? (
            <p className="py-4 text-center text-xs text-emerald-200/80">{ui.turnOf(turnName)}</p>
          ) : (
            <div className="flex flex-wrap items-center justify-center gap-3 py-2">
              {active.tableCards.map((entry) => (
                <div
                  key={`${entry.seat}-${entry.card.id}`}
                  className={`w-24 p-2.5 rounded-xl border text-center ${SUIT_META[entry.card.suit].tone}`}
                >
                  <div className="text-[10px] font-semibold truncate">
                    P{entry.seat} · {active.names[entry.seat]}
                  </div>
                  <div className="mt-1 text-lg font-mono font-bold tabular-nums">
                    {SUIT_META[entry.card.suit].symbol} {entry.card.rank}
                  </div>
                  <div className="text-[11px] font-medium">
                    {SUIT_META[entry.card.suit].label[gameLang]}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Player Hand */}
        <div className="space-y-2">
          <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            P{mySeat} · {active.names[mySeat]}
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
            {hand.map((card, idx) => {
              const allowed =
                active.winnerSeat === null &&
                active.turnSeat === mySeat &&
                playable.includes(idx);
              return (
                <button
                  key={card.id}
                  type="button"
                  disabled={!allowed}
                  onClick={() => handlePlayCard(idx)}
                  className={`min-h-[82px] p-2.5 rounded-xl border text-center transition-transform cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                    SUIT_META[card.suit].tone
                  } ${allowed ? 'hover:-translate-y-0.5 ring-1 ring-amber-400/40' : ''}`}
                >
                  <div className="text-xl font-mono font-bold tabular-nums">
                    {SUIT_META[card.suit].symbol} {card.rank}
                  </div>
                  <div className="mt-1 text-xs font-semibold">
                    {SUIT_META[card.suit].label[gameLang]}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {active.winnerSeat !== null && (
          <WinnerCallout
            winnerName={active.names[active.winnerSeat] || `P${active.winnerSeat}`}
            gameLang={gameLang}
            register="casual"
            onRestart={() => resetLocal(mode)}
            showRestart={!isOnline}
          />
        )}
      </div>
    </div>
  );
}

// ============================================================================
// 5. BINTANG ILMU & FALAK (Education & Science · 5 Languages · 2–6P)
// ============================================================================
export function BintangIlmuFalakGame({ gameLang, onScoreSubmit }: CulturalGameProps) {
  const ui = getCommonUi(gameLang, 'refined');
  const [mode, setMode] = useState<PlayMode>('bot');
  const [localTurn, setLocalTurn] = useState<1 | 2>(1);
  const [localState, setLocalState] = useState<FalakQuizState>(() =>
    createFalakQuizState(
      [
        { seat: 1, name: ui.you },
        { seat: 2, name: ui.bot },
      ],
      Date.now()
    )
  );
  const reportedRef = useRef(false);
  const mp = useMultiplayerRoom<FalakQuizState>('bintang-ilmu-falak');
  const isOnline = mode === 'online2p';
  const active = isOnline && mp.remoteState ? mp.remoteState : localState;
  const activeSeat = isOnline ? mp.seat || 1 : mode === 'local2p' ? localTurn : 1;

  const resetLocal = (targetMode: PlayMode = mode) => {
    reportedRef.current = false;
    setLocalTurn(1);
    const roster =
      targetMode === 'bot'
        ? [
            { seat: 1, name: ui.you },
            { seat: 2, name: ui.bot },
          ]
        : [
            { seat: 1, name: ui.player(1) },
            { seat: 2, name: ui.player(2) },
          ];
    setLocalState(createFalakQuizState(roster, Date.now()));
  };

  // Bot answers along in Solo mode
  useEffect(() => {
    if (mode !== 'bot' || active.winnerSeat !== null) return;
    const p1 = active.scholars[1];
    const bot = active.scholars[2];
    if (!p1 || !bot || bot.finished || bot.qIdx >= p1.qIdx) return;
    const timer = setTimeout(() => {
      setLocalState((prev) => {
        const b = prev.scholars[2];
        if (!b || b.finished) return prev;
        const q = FALAK_QUIZ_BANK[prev.questionIndices[b.qIdx]];
        const pick = b.qIdx % 3 === 2 ? (q.answerIdx + 1) % 4 : q.answerIdx;
        return applyFalakAnswer(prev, 2, pick) || prev;
      });
    }, 600);
    return () => clearTimeout(timer);
  }, [mode, active.winnerSeat, active.scholars]);

  useEffect(() => {
    if (active.winnerSeat !== null && !reportedRef.current) {
      reportedRef.current = true;
      soundEngine.playVictory();
      const myPts = active.scholars[isOnline ? mp.seat || 1 : 1]?.score || 0;
      if (myPts > 0) onScoreSubmit(myPts, CULTURAL_GAME_COPY['bintang-ilmu-falak'].title[gameLang]);
    }
  }, [active.winnerSeat, active.scholars, isOnline, mp.seat, onScoreSubmit, gameLang]);

  const scholar = active.scholars[activeSeat];
  const currentQ =
    scholar && !scholar.finished ? FALAK_QUIZ_BANK[active.questionIndices[scholar.qIdx]] : null;

  const handleAnswer = (choiceIdx: number) => {
    if (!scholar || scholar.finished || !currentQ) return;
    if (choiceIdx === currentQ.answerIdx) soundEngine.playSuccess();
    else soundEngine.playHit();

    if (isOnline) {
      mp.sendMove({ choiceIdx });
      return;
    }
    const next = applyFalakAnswer(localState, activeSeat, choiceIdx);
    if (next) {
      setLocalState(next);
      if (mode === 'local2p') {
        const other: 1 | 2 = activeSeat === 1 ? 2 : 1;
        if (!next.scholars[other]?.finished) setLocalTurn(other);
      }
    }
  };

  const namesMap: Record<number, string> = {};
  Object.values(active.scholars).forEach((s) => {
    namesMap[s.seat] = s.name;
  });
  const statusText = formatEventMessage(
    active.lastEvent,
    namesMap,
    gameLang,
    scholar?.name || ui.you,
    'refined'
  );

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <MultiplayerRoomBar
        lang={gameLang}
        mode={mode}
        onSelectMode={(m) => {
          setMode(m);
          resetLocal(m);
        }}
        roomCode={mp.roomCode}
        seat={mp.seat}
        maxPlayers={mp.maxPlayers}
        players={mp.players}
        connecting={mp.connecting}
        error={mp.error}
        onCreateRoom={(name) => mp.createRoom(name)}
        onJoinRoom={(code, name) => mp.joinRoom(code, name)}
        onRematch={() => {
          reportedRef.current = false;
          mp.requestRematch();
        }}
        onLeaveRoom={mp.leaveRoom}
      />

      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-4">
        <CulturalHeaderBar
          gameKey="bintang-ilmu-falak"
          gameLang={gameLang}
          roundText={ui.round(
            Math.min((scholar?.qIdx ?? 0) + 1, active.questionIndices.length),
            active.questionIndices.length
          )}
          statusText={statusText}
          canReset={!isOnline}
          onReset={() => resetLocal(mode)}
        />

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {Object.values(active.scholars).map((s) => (
            <div
              key={s.seat}
              className={`p-2.5 rounded-xl border text-xs ${
                s.seat === activeSeat && !s.finished
                  ? SEAT_CARD_ACTIVE[s.seat] || SEAT_CARD_ACTIVE[1]
                  : 'border-slate-200 dark:border-[#232732]'
              }`}
            >
              <div className="font-bold truncate">
                P{s.seat} · {s.name}
              </div>
              <div className="mt-1 flex items-center justify-between font-mono tabular-nums">
                <span className="font-bold">{s.score}</span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  {s.qIdx}/{active.questionIndices.length} · 🔥{s.streak}
                </span>
              </div>
            </div>
          ))}
        </div>

        {currentQ && (
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#181C26] border border-slate-200 dark:border-[#232732] space-y-3">
            <p className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white leading-relaxed">
              {currentQ.prompt[gameLang]}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {currentQ.options[gameLang].map((opt, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleAnswer(idx)}
                  className="min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#13161C] hover:border-amber-500 text-start text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 transition-colors cursor-pointer"
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        )}

        {active.winnerSeat !== null && (
          <WinnerCallout
            winnerName={namesMap[active.winnerSeat] || `P${active.winnerSeat}`}
            gameLang={gameLang}
            register="refined"
            onRestart={() => resetLocal(mode)}
            showRestart={!isOnline}
          />
        )}
      </div>
    </div>
  );
}

// ============================================================================
// 6. TAMAN MOZAIK & BATIK (Casual & Relax · 5 Languages · Triple Mode 2–4P)
// ============================================================================
const MOTIF_META: Record<CourtyardMotif, { label: FiveLangText; symbol: string; tone: string }> = {
  zellige_star: {
    label: { id: 'Bintang Zellige', en: 'Zellige Star', jv: 'Lintang Zellige', su: 'Béntang Zellige', ar: 'نجمة الزليج' },
    symbol: '✺',
    tone: 'bg-teal-50 dark:bg-teal-950/40 border-teal-400 dark:border-teal-700 text-teal-900 dark:text-teal-200',
  },
  batik_parang: {
    label: { id: 'Batik Parang', en: 'Batik Parang', jv: 'Bathik Parang', su: 'Batik Parang', ar: 'باتيك بارانغ' },
    symbol: '〰',
    tone: 'bg-amber-50 dark:bg-amber-950/40 border-amber-400 dark:border-amber-700 text-amber-950 dark:text-amber-200',
  },
  crescent_bloom: {
    label: { id: 'Mekar Sabit', en: 'Crescent Bloom', jv: 'Kembang Sabit', su: 'Kembang Sabit', ar: 'زهرة الهلال' },
    symbol: '❀',
    tone: 'bg-rose-50 dark:bg-rose-950/35 border-rose-400 dark:border-rose-700 text-rose-900 dark:text-rose-200',
  },
};

export function TamanMozaikBatikGame({ gameLang, onScoreSubmit }: CulturalGameProps) {
  const ui = getCommonUi(gameLang, 'casual');
  const [mode, setMode] = useState<PlayMode>('bot');
  const [selectedMotif, setSelectedMotif] = useState<CourtyardMotif>('zellige_star');
  const [localState, setLocalState] = useState<MosaicBatikState>(() =>
    createMosaicBatikState([
      { seat: 1, name: ui.you },
      { seat: 2, name: ui.bot },
    ])
  );
  const reportedRef = useRef(false);
  const mp = useMultiplayerRoom<MosaicBatikState>('taman-mozaik-batik');
  const isOnline = mode === 'online2p';
  const active = isOnline && mp.remoteState ? mp.remoteState : localState;
  const mySeat = isOnline ? mp.seat || 1 : 1;

  const resetLocal = (targetMode: PlayMode = mode) => {
    reportedRef.current = false;
    const roster =
      targetMode === 'bot'
        ? [
            { seat: 1, name: ui.you },
            { seat: 2, name: ui.bot },
          ]
        : [
            { seat: 1, name: ui.player(1) },
            { seat: 2, name: ui.player(2) },
          ];
    setLocalState(createMosaicBatikState(roster));
  };

  useEffect(() => {
    if (mode !== 'bot' || active.winnerSeat !== null || active.turnSeat === 1) return;
    const timer = setTimeout(() => {
      setLocalState((prev) => {
        if (prev.winnerSeat !== null || prev.turnSeat === 1) return prev;
        const move = chooseMosaicBotMove(prev);
        return applyMosaicPlacement(prev, prev.turnSeat, move.cellIdx, move.motif) || prev;
      });
    }, 520);
    return () => clearTimeout(timer);
  }, [mode, active.winnerSeat, active.turnSeat]);

  useEffect(() => {
    if (active.winnerSeat !== null && !reportedRef.current) {
      reportedRef.current = true;
      soundEngine.playVictory();
      const pts = active.scores[mySeat] || 0;
      if (pts > 0) onScoreSubmit(pts, CULTURAL_GAME_COPY['taman-mozaik-batik'].title[gameLang]);
    }
  }, [active.winnerSeat, active.scores, mySeat, onScoreSubmit, gameLang]);

  const handlePlace = (idx: number) => {
    if (active.winnerSeat !== null || active.grid[idx] !== null) return;
    if (isOnline) {
      if (!mp.remoteState || mp.players.length < 2 || active.turnSeat !== mySeat) return;
      soundEngine.playPickup();
      mp.sendMove({ cellIdx: idx, motif: selectedMotif });
      return;
    }
    if (mode === 'bot' && active.turnSeat !== 1) return;
    const next = applyMosaicPlacement(localState, localState.turnSeat, idx, selectedMotif);
    if (next) {
      soundEngine.playPickup();
      setLocalState(next);
    }
  };

  const turnName = active.names[active.turnSeat] || `P${active.turnSeat}`;
  const statusText = formatEventMessage(active.lastEvent, active.names, gameLang, turnName, 'casual');

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <MultiplayerRoomBar
        lang={gameLang}
        mode={mode}
        onSelectMode={(m) => {
          setMode(m);
          resetLocal(m);
        }}
        roomCode={mp.roomCode}
        seat={mp.seat}
        maxPlayers={mp.maxPlayers}
        players={mp.players}
        connecting={mp.connecting}
        error={mp.error}
        onCreateRoom={(name) => mp.createRoom(name)}
        onJoinRoom={(code, name) => mp.joinRoom(code, name)}
        onRematch={() => {
          reportedRef.current = false;
          mp.requestRematch();
        }}
        onLeaveRoom={mp.leaveRoom}
      />

      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-4">
        <CulturalHeaderBar
          gameKey="taman-mozaik-batik"
          gameLang={gameLang}
          roundText={ui.round(Math.min(active.placedCount + 1, 16), 16)}
          statusText={statusText}
          canReset={!isOnline}
          onReset={() => resetLocal(mode)}
        />

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {active.turnOrder.map((s) => (
            <div
              key={s}
              className={`p-2.5 rounded-xl border text-xs ${
                active.turnSeat === s && active.winnerSeat === null
                  ? SEAT_CARD_ACTIVE[s] || SEAT_CARD_ACTIVE[1]
                  : 'border-slate-200 dark:border-[#232732]'
              }`}
            >
              <div className="font-bold truncate">
                P{s} · {active.names[s]}
              </div>
              <div className="mt-1 font-mono text-sm font-bold tabular-nums">
                {active.scores[s] || 0} {ui.pts}
              </div>
            </div>
          ))}
        </div>

        {/* Motif Selector */}
        <div className="grid grid-cols-3 gap-2">
          {(['zellige_star', 'batik_parang', 'crescent_bloom'] as CourtyardMotif[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setSelectedMotif(m);
              }}
              className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                MOTIF_META[m].tone
              } ${selectedMotif === m ? 'ring-2 ring-amber-500 scale-[1.01]' : 'opacity-75'}`}
            >
              <span className="text-base">{MOTIF_META[m].symbol}</span>
              <span className="truncate">{MOTIF_META[m].label[gameLang]}</span>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-4 gap-2 max-w-sm mx-auto">
          {active.grid.map((tile, idx) => (
            <button
              key={idx}
              type="button"
              disabled={tile !== null || active.winnerSeat !== null}
              onClick={() => handlePlace(idx)}
              className={`aspect-square min-h-[60px] rounded-xl border flex flex-col items-center justify-center transition-transform cursor-pointer disabled:cursor-default ${
                tile
                  ? MOTIF_META[tile.motif].tone
                  : 'bg-slate-50 dark:bg-[#181C26] border-slate-200 dark:border-[#2A3040] hover:border-amber-500'
              }`}
            >
              {tile ? (
                <>
                  <span className="text-xl leading-none">{MOTIF_META[tile.motif].symbol}</span>
                  <span className="mt-1 font-mono text-[10px] font-bold">P{tile.owner}</span>
                </>
              ) : (
                <span className="text-slate-300 dark:text-slate-600">+</span>
              )}
            </button>
          ))}
        </div>

        {active.winnerSeat !== null && (
          <WinnerCallout
            winnerName={active.names[active.winnerSeat] || `P${active.winnerSeat}`}
            gameLang={gameLang}
            register="casual"
            onRestart={() => resetLocal(mode)}
            showRestart={!isOnline}
          />
        )}
      </div>
    </div>
  );
}

// ============================================================================
// 7. NERACA TIMBANGAN EMAS (Logic & Puzzle · 5 Languages · Triple Mode 2–4P)
// ============================================================================
const JAR_LETTERS = ['A', 'B', 'C', 'D'];

export function NeracaTimbanganEmasGame({ gameLang, onScoreSubmit }: CulturalGameProps) {
  const ui = getCommonUi(gameLang, 'refined');
  const [mode, setMode] = useState<PlayMode>('bot');
  const [leftPan, setLeftPan] = useState<number[]>([0]);
  const [rightPan, setRightPan] = useState<number[]>([1]);
  const [guess, setGuess] = useState<[number, number, number, number]>([1, 2, 3, 4]);
  const [localState, setLocalState] = useState<GoldenScaleState>(() =>
    createGoldenScaleState(
      [
        { seat: 1, name: ui.you },
        { seat: 2, name: ui.bot },
      ],
      Date.now()
    )
  );
  const reportedRef = useRef(false);
  const mp = useMultiplayerRoom<GoldenScaleState>('neraca-timbangan-emas');
  const isOnline = mode === 'online2p';
  const active = isOnline && mp.remoteState ? mp.remoteState : localState;
  const mySeat = isOnline ? mp.seat || 1 : 1;

  const resetLocal = (targetMode: PlayMode = mode) => {
    reportedRef.current = false;
    const roster =
      targetMode === 'bot'
        ? [
            { seat: 1, name: ui.you },
            { seat: 2, name: ui.bot },
          ]
        : [
            { seat: 1, name: ui.player(1) },
            { seat: 2, name: ui.player(2) },
          ];
    setLocalState(createGoldenScaleState(roster, Date.now()));
  };

  useEffect(() => {
    if (mode !== 'bot' || active.winnerSeat !== null || active.turnSeat === 1) return;
    const timer = setTimeout(() => {
      setLocalState((prev) => {
        if (prev.winnerSeat !== null || prev.turnSeat === 1) return prev;
        const botAct = chooseGoldenScaleBotAction(prev);
        return applyGoldenScaleAction(prev, prev.turnSeat, botAct) || prev;
      });
    }, 620);
    return () => clearTimeout(timer);
  }, [mode, active.winnerSeat, active.turnSeat]);

  useEffect(() => {
    if (active.winnerSeat !== null && !reportedRef.current) {
      reportedRef.current = true;
      soundEngine.playVictory();
      const pts = active.scores[mySeat] || 0;
      if (pts > 0) onScoreSubmit(pts, CULTURAL_GAME_COPY['neraca-timbangan-emas'].title[gameLang]);
    }
  }, [active.winnerSeat, active.scores, mySeat, onScoreSubmit, gameLang]);

  const toggleJarPan = (pan: 'left' | 'right', jarIdx: number) => {
    soundEngine.playClick();
    if (pan === 'left') {
      setRightPan((r) => r.filter((x) => x !== jarIdx));
      setLeftPan((l) => (l.includes(jarIdx) ? l.filter((x) => x !== jarIdx) : [...l, jarIdx]));
    } else {
      setLeftPan((l) => l.filter((x) => x !== jarIdx));
      setRightPan((r) => (r.includes(jarIdx) ? r.filter((x) => x !== jarIdx) : [...r, jarIdx]));
    }
  };

  const canAct =
    active.winnerSeat === null &&
    !(mode === 'bot' && active.turnSeat !== 1) &&
    !(isOnline && (!mp.remoteState || mp.players.length < 2 || active.turnSeat !== mySeat));

  const submitWeigh = () => {
    if (!canAct || leftPan.length === 0 || rightPan.length === 0) return;
    soundEngine.playPickup();
    if (isOnline) {
      mp.sendMove({ kind: 'weigh', leftJars: leftPan, rightJars: rightPan });
      return;
    }
    const next = applyGoldenScaleAction(localState, localState.turnSeat, {
      kind: 'weigh',
      leftJars: leftPan,
      rightJars: rightPan,
    });
    if (next) setLocalState(next);
  };

  const submitDeclare = () => {
    if (!canAct) return;
    soundEngine.playSuccess();
    if (isOnline) {
      mp.sendMove({ kind: 'declare', guess });
      return;
    }
    const next = applyGoldenScaleAction(localState, localState.turnSeat, {
      kind: 'declare',
      guess,
    });
    if (next) setLocalState(next);
  };

  const labels = {
    leftPan: { id: 'Piringan Kiri', en: 'Left Pan', jv: 'Piringan Kiwa', su: 'Piringan Kénca', ar: 'الكفة اليسرى' }[gameLang],
    rightPan: { id: 'Piringan Kanan', en: 'Right Pan', jv: 'Piringan Tengen', su: 'Piringan Katuhu', ar: 'الكفة اليمنى' }[gameLang],
    weighBtn: { id: 'Timbang Neraca', en: 'Weigh Scale', jv: 'Timbang Neraca', su: 'Timbang Naraca', ar: 'وزن الكفتين' }[gameLang],
    declareBtn: { id: 'Tebak 4 Bobot Guci', en: 'Declare 4 Jar Weights', jv: 'Tebak 4 Bobot Guci', su: 'Teguh 4 Beurat Guci', ar: 'إعلان الأوزان الأربعة' }[gameLang],
    historyTitle: { id: 'Catatan Timbangan', en: 'Scale Readings', jv: 'Cathetan Timbangan', su: 'Catetan Timbangan', ar: 'سجل القياسات' }[gameLang],
  };

  const turnName = active.names[active.turnSeat] || `P${active.turnSeat}`;
  const statusText = formatEventMessage(active.lastEvent, active.names, gameLang, turnName, 'refined');

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <MultiplayerRoomBar
        lang={gameLang}
        mode={mode}
        onSelectMode={(m) => {
          setMode(m);
          resetLocal(m);
        }}
        roomCode={mp.roomCode}
        seat={mp.seat}
        maxPlayers={mp.maxPlayers}
        players={mp.players}
        connecting={mp.connecting}
        error={mp.error}
        onCreateRoom={(name) => mp.createRoom(name)}
        onJoinRoom={(code, name) => mp.joinRoom(code, name)}
        onRematch={() => {
          reportedRef.current = false;
          mp.requestRematch();
        }}
        onLeaveRoom={mp.leaveRoom}
      />

      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-4">
        <CulturalHeaderBar
          gameKey="neraca-timbangan-emas"
          gameLang={gameLang}
          roundText={ui.round(Math.min(active.turnCount + 1, active.maxTurns), active.maxTurns)}
          statusText={statusText}
          canReset={!isOnline}
          onReset={() => resetLocal(mode)}
        />

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {active.turnOrder.map((s) => (
            <div
              key={s}
              className={`p-2.5 rounded-xl border text-xs ${
                active.turnSeat === s && active.winnerSeat === null
                  ? SEAT_CARD_ACTIVE[s] || SEAT_CARD_ACTIVE[1]
                  : 'border-slate-200 dark:border-[#232732]'
              }`}
            >
              <div className="font-bold truncate">
                P{s} · {active.names[s]}
              </div>
              <div className="mt-1 font-mono text-sm font-bold tabular-nums">
                {active.scores[s] || 0} {ui.pts}
              </div>
            </div>
          ))}
        </div>

        {/* Balance Scale Controls */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="p-3.5 rounded-xl border border-slate-200 dark:border-[#232732] bg-slate-50 dark:bg-[#181C26] space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <div className="text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                  {labels.leftPan}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {JAR_LETTERS.map((ltr, idx) => (
                    <button
                      key={`L-${ltr}`}
                      type="button"
                      onClick={() => toggleJarPan('left', idx)}
                      className={`min-w-[40px] min-h-[40px] rounded-lg border font-mono text-xs font-bold cursor-pointer ${
                        leftPan.includes(idx)
                          ? 'bg-amber-600 border-amber-600 text-white'
                          : 'bg-white dark:bg-[#13161C] border-slate-200 dark:border-[#2A3040] text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {ltr}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1.5">
                  {labels.rightPan}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {JAR_LETTERS.map((ltr, idx) => (
                    <button
                      key={`R-${ltr}`}
                      type="button"
                      onClick={() => toggleJarPan('right', idx)}
                      className={`min-w-[40px] min-h-[40px] rounded-lg border font-mono text-xs font-bold cursor-pointer ${
                        rightPan.includes(idx)
                          ? 'bg-teal-600 border-teal-600 text-white'
                          : 'bg-white dark:bg-[#13161C] border-slate-200 dark:border-[#2A3040] text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {ltr}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              type="button"
              disabled={!canAct || leftPan.length === 0 || rightPan.length === 0}
              onClick={submitWeigh}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-amber-600 hover:bg-slate-800 dark:hover:bg-amber-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-45"
            >
              <Scale className="w-4 h-4 shrink-0" />
              <span>{labels.weighBtn}</span>
            </button>
          </div>

          <div className="p-3.5 rounded-xl border border-slate-200 dark:border-[#232732] bg-slate-50 dark:bg-[#181C26] space-y-3">
            <div className="grid grid-cols-4 gap-2">
              {JAR_LETTERS.map((ltr, idx) => (
                <label key={ltr} className="block text-center">
                  <span className="block text-xs font-mono font-bold text-slate-600 dark:text-slate-300 mb-1">
                    {ltr}
                  </span>
                  <select
                    value={guess[idx]}
                    onChange={(e) => {
                      const next = [...guess] as [number, number, number, number];
                      next[idx] = Number(e.target.value);
                      setGuess(next);
                    }}
                    className="w-full min-h-[40px] rounded-lg border border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#13161C] text-center font-mono text-sm font-bold text-slate-900 dark:text-white"
                  >
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
            <button
              type="button"
              disabled={!canAct}
              onClick={submitDeclare}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-45"
            >
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>{labels.declareBtn}</span>
            </button>
          </div>
        </div>

        {active.weighLogs.length > 0 && (
          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              {labels.historyTitle}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {active.weighLogs.map((log, i) => (
                <div
                  key={i}
                  dir="ltr"
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#232732] font-mono text-xs flex items-center justify-between text-slate-700 dark:text-slate-200 tabular-nums"
                >
                  <span>
                    {log.leftJars.map((j) => JAR_LETTERS[j]).join('+')}
                    {log.result === 'left' ? ' > ' : log.result === 'right' ? ' < ' : ' = '}
                    {log.rightJars.map((j) => JAR_LETTERS[j]).join('+')}
                  </span>
                  <span className="text-amber-700 dark:text-amber-400">
                    Δ {Math.abs(log.leftWeight - log.rightWeight)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {active.winnerSeat !== null && (
          <WinnerCallout
            winnerName={active.names[active.winnerSeat] || `P${active.winnerSeat}`}
            gameLang={gameLang}
            register="refined"
            onRestart={() => resetLocal(mode)}
            showRestart={!isOnline}
          />
        )}
      </div>
    </div>
  );
}

// ============================================================================
// 8. JEMBATAN 5 BAHASA (Word & Language · 5 Languages · Triple Mode 2–6P)
// ============================================================================
export function JembatanLimaBahasaGame({ gameLang, onScoreSubmit }: CulturalGameProps) {
  const ui = getCommonUi(gameLang, 'refined');
  const [mode, setMode] = useState<PlayMode>('bot');
  const [localTurn, setLocalTurn] = useState<1 | 2>(1);
  const [localState, setLocalState] = useState<FiveTongueBridgeState>(() =>
    createFiveTongueBridgeState(
      [
        { seat: 1, name: ui.you },
        { seat: 2, name: ui.bot },
      ],
      Date.now()
    )
  );
  const reportedRef = useRef(false);
  const mp = useMultiplayerRoom<FiveTongueBridgeState>('jembatan-lima-bahasa');
  const isOnline = mode === 'online2p';
  const active = isOnline && mp.remoteState ? mp.remoteState : localState;
  const activeSeat = isOnline ? mp.seat || 1 : mode === 'local2p' ? localTurn : 1;

  const resetLocal = (targetMode: PlayMode = mode) => {
    reportedRef.current = false;
    setLocalTurn(1);
    const roster =
      targetMode === 'bot'
        ? [
            { seat: 1, name: ui.you },
            { seat: 2, name: ui.bot },
          ]
        : [
            { seat: 1, name: ui.player(1) },
            { seat: 2, name: ui.player(2) },
          ];
    setLocalState(createFiveTongueBridgeState(roster, Date.now()));
  };

  useEffect(() => {
    if (mode !== 'bot' || active.winnerSeat !== null) return;
    const p1 = active.players[1];
    const bot = active.players[2];
    if (!p1 || !bot || bot.finished || bot.rIdx >= p1.rIdx) return;
    const timer = setTimeout(() => {
      setLocalState((prev) => {
        const b = prev.players[2];
        if (!b || b.finished) return prev;
        const round = prev.rounds[b.rIdx];
        const pick = b.rIdx % 3 === 1 ? round.optionIndices[0] : round.targetIdx;
        return applyFiveTongueAnswer(prev, 2, pick) || prev;
      });
    }, 550);
    return () => clearTimeout(timer);
  }, [mode, active.winnerSeat, active.players]);

  useEffect(() => {
    if (active.winnerSeat !== null && !reportedRef.current) {
      reportedRef.current = true;
      soundEngine.playVictory();
      const myPts = active.players[isOnline ? mp.seat || 1 : 1]?.score || 0;
      if (myPts > 0) onScoreSubmit(myPts, CULTURAL_GAME_COPY['jembatan-lima-bahasa'].title[gameLang]);
    }
  }, [active.winnerSeat, active.players, isOnline, mp.seat, onScoreSubmit, gameLang]);

  const player = active.players[activeSeat];
  const currentRound =
    player && !player.finished ? active.rounds[player.rIdx] : null;
  // Ensure source language differs from player's active language so it's always a real translation bridge!
  const effectiveSourceLang: GameLanguage = currentRound
    ? currentRound.sourceLang === gameLang
      ? gameLang === 'ar'
        ? 'jv'
        : 'ar'
      : currentRound.sourceLang
    : 'ar';
  const targetEntry = currentRound ? FIVE_TONGUE_WORD_BANK[currentRound.targetIdx] : null;

  const handlePick = (wordIdx: number) => {
    if (!player || player.finished || !currentRound) return;
    if (wordIdx === currentRound.targetIdx) soundEngine.playSuccess();
    else soundEngine.playHit();

    if (isOnline) {
      mp.sendMove({ pickedWordIdx: wordIdx });
      return;
    }
    const next = applyFiveTongueAnswer(localState, activeSeat, wordIdx);
    if (next) {
      setLocalState(next);
      if (mode === 'local2p') {
        const other: 1 | 2 = activeSeat === 1 ? 2 : 1;
        if (!next.players[other]?.finished) setLocalTurn(other);
      }
    }
  };

  const namesMap: Record<number, string> = {};
  Object.values(active.players).forEach((p) => {
    namesMap[p.seat] = p.name;
  });
  const statusText = formatEventMessage(
    active.lastEvent,
    namesMap,
    gameLang,
    player?.name || ui.you,
    'refined'
  );

  const promptPrefix: FiveLangText = {
    id: `Apa arti kata ${GAME_LANGUAGE_META[effectiveSourceLang].nativeLabel} ini dalam Bahasa Indonesia?`,
    en: `What does this ${GAME_LANGUAGE_META[effectiveSourceLang].nativeLabel} word mean in English?`,
    jv: `Punapa tegesipun tembung ${GAME_LANGUAGE_META[effectiveSourceLang].nativeLabel} punika ing Basa Jawa?`,
    su: `Naon hartosna kecap ${GAME_LANGUAGE_META[effectiveSourceLang].nativeLabel} ieu dina Basa Sunda?`,
    ar: `ما معنى هذه الكلمة (${GAME_LANGUAGE_META[effectiveSourceLang].nativeLabel}) باللغة العربية؟`,
  };

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <MultiplayerRoomBar
        lang={gameLang}
        mode={mode}
        onSelectMode={(m) => {
          setMode(m);
          resetLocal(m);
        }}
        roomCode={mp.roomCode}
        seat={mp.seat}
        maxPlayers={mp.maxPlayers}
        players={mp.players}
        connecting={mp.connecting}
        error={mp.error}
        onCreateRoom={(name) => mp.createRoom(name)}
        onJoinRoom={(code, name) => mp.joinRoom(code, name)}
        onRematch={() => {
          reportedRef.current = false;
          mp.requestRematch();
        }}
        onLeaveRoom={mp.leaveRoom}
      />

      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-4">
        <CulturalHeaderBar
          gameKey="jembatan-lima-bahasa"
          gameLang={gameLang}
          roundText={ui.round(
            Math.min((player?.rIdx ?? 0) + 1, active.rounds.length),
            active.rounds.length
          )}
          statusText={statusText}
          canReset={!isOnline}
          onReset={() => resetLocal(mode)}
        />

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {Object.values(active.players).map((p) => (
            <div
              key={p.seat}
              className={`p-2.5 rounded-xl border text-xs ${
                p.seat === activeSeat && !p.finished
                  ? SEAT_CARD_ACTIVE[p.seat] || SEAT_CARD_ACTIVE[1]
                  : 'border-slate-200 dark:border-[#232732]'
              }`}
            >
              <div className="font-bold truncate">
                P{p.seat} · {p.name}
              </div>
              <div className="mt-1 flex items-center justify-between font-mono tabular-nums">
                <span className="font-bold">{p.score}</span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  {p.rIdx}/{active.rounds.length}
                </span>
              </div>
            </div>
          ))}
        </div>

        {currentRound && targetEntry && (
          <div className="p-4 sm:p-5 rounded-xl bg-slate-50 dark:bg-[#181C26] border border-slate-200 dark:border-[#232732] text-center space-y-3">
            <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
              {promptPrefix[gameLang]}
            </p>
            <div
              dir={GAME_LANGUAGE_META[effectiveSourceLang].dir}
              className={`text-2xl sm:text-3xl font-display font-bold text-amber-700 dark:text-amber-400 py-2 ${
                effectiveSourceLang === 'ar' ? 'font-arabic' : ''
              }`}
            >
              {targetEntry.words[effectiveSourceLang]}
            </div>
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              {currentRound.optionIndices.map((wordIdx) => (
                <button
                  key={wordIdx}
                  type="button"
                  onClick={() => handlePick(wordIdx)}
                  className="min-h-[48px] px-3 py-2.5 rounded-xl border border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#13161C] hover:border-amber-500 text-sm font-semibold text-slate-900 dark:text-white cursor-pointer transition-colors"
                >
                  {FIVE_TONGUE_WORD_BANK[wordIdx].words[gameLang]}
                </button>
              ))}
            </div>
          </div>
        )}

        {active.winnerSeat !== null && (
          <WinnerCallout
            winnerName={namesMap[active.winnerSeat] || `P${active.winnerSeat}`}
            gameLang={gameLang}
            register="refined"
            onRestart={() => resetLocal(mode)}
            showRestart={!isOnline}
          />
        )}
      </div>
    </div>
  );
}

// ============================================================================
// 9. POLA GAMELAN & OUD (Memory & Focus · 5 Languages · Triple Mode 2–4P)
// ============================================================================
const PAD_NAMES: Record<string, FiveLangText> = {
  bonang: { id: 'Bonang', en: 'Bonang', jv: 'Bonang', su: 'Bonang', ar: 'بونانغ' },
  saron: { id: 'Saron', en: 'Saron', jv: 'Saron', su: 'Saron', ar: 'سارون' },
  gong: { id: 'Gong', en: 'Gong', jv: 'Gong', su: 'Goong', ar: 'غونغ' },
  oud: { id: 'Oud', en: 'Oud', jv: 'Oud', su: 'Oud', ar: 'العود' },
  qanun: { id: 'Qanun', en: 'Qanun', jv: 'Qanun', su: 'Qanun', ar: 'القانون' },
  darbuka: { id: 'Darbuka', en: 'Darbuka', jv: 'Darbuka', su: 'Darbuka', ar: 'الدربكة' },
};

export function PolaGamelanOudGame({ gameLang, onScoreSubmit }: CulturalGameProps) {
  const ui = getCommonUi(gameLang, 'casual');
  const [mode, setMode] = useState<PlayMode>('bot');
  const [litPad, setLitPad] = useState<number | null>(null);
  const [isPlayingDemo, setIsPlayingDemo] = useState(false);
  const [typedNotes, setTypedNotes] = useState<number[]>([]);
  const [localState, setLocalState] = useState<GamelanOudState>(() =>
    createGamelanOudState(
      [
        { seat: 1, name: ui.you },
        { seat: 2, name: ui.bot },
      ],
      Date.now()
    )
  );
  const reportedRef = useRef(false);
  const mp = useMultiplayerRoom<GamelanOudState>('pola-gamelan-oud');
  const isOnline = mode === 'online2p';
  const active = isOnline && mp.remoteState ? mp.remoteState : localState;
  const mySeat = isOnline ? mp.seat || 1 : 1;
  const targetSeq = active.sequences[active.round - 1] || [];

  const playPadAudio = useCallback((padId: number) => {
    const pad = GAMELAN_OUD_PADS[padId] || GAMELAN_OUD_PADS[0];
    const wave: OscillatorType = padId <= 2 ? 'sine' : 'triangle';
    soundEngine.playTone(pad.freq, 0.28, wave, 0.11, 'sfx');
  }, []);

  const playMelodyDemo = useCallback(() => {
    if (isPlayingDemo || targetSeq.length === 0) return;
    setIsPlayingDemo(true);
    setTypedNotes([]);
    targetSeq.forEach((padId, i) => {
      setTimeout(() => {
        setLitPad(padId);
        playPadAudio(padId);
        setTimeout(() => setLitPad((cur) => (cur === padId ? null : cur)), 280);
      }, i * 440);
    });
    setTimeout(() => setIsPlayingDemo(false), targetSeq.length * 440 + 180);
  }, [isPlayingDemo, targetSeq, playPadAudio]);

  const resetLocal = (targetMode: PlayMode = mode) => {
    reportedRef.current = false;
    setTypedNotes([]);
    const roster =
      targetMode === 'bot'
        ? [
            { seat: 1, name: ui.you },
            { seat: 2, name: ui.bot },
          ]
        : [
            { seat: 1, name: ui.player(1) },
            { seat: 2, name: ui.player(2) },
          ];
    setLocalState(createGamelanOudState(roster, Date.now()));
  };

  useEffect(() => {
    if (mode !== 'bot' || active.winnerSeat !== null || active.turnSeat === 1) return;
    const timer = setTimeout(() => {
      setLocalState((prev) => {
        if (prev.winnerSeat !== null || prev.turnSeat === 1) return prev;
        const notes = chooseGamelanBotEcho(prev);
        return applyGamelanEchoSubmit(prev, prev.turnSeat, notes) || prev;
      });
    }, 600);
    return () => clearTimeout(timer);
  }, [mode, active.winnerSeat, active.turnSeat]);

  useEffect(() => {
    if (active.winnerSeat !== null && !reportedRef.current) {
      reportedRef.current = true;
      soundEngine.playVictory();
      const pts = active.scores[mySeat] || 0;
      if (pts > 0) onScoreSubmit(pts, CULTURAL_GAME_COPY['pola-gamelan-oud'].title[gameLang]);
    }
  }, [active.winnerSeat, active.scores, mySeat, onScoreSubmit, gameLang]);

  const handlePadPress = (padId: number) => {
    if (isPlayingDemo || active.winnerSeat !== null) return;
    if (mode === 'bot' && active.turnSeat !== 1) return;
    if (isOnline && (!mp.remoteState || mp.players.length < 2 || active.turnSeat !== mySeat)) return;

    playPadAudio(padId);
    setLitPad(padId);
    setTimeout(() => setLitPad((cur) => (cur === padId ? null : cur)), 200);

    const nextNotes = [...typedNotes, padId];
    if (nextNotes.length < targetSeq.length) {
      setTypedNotes(nextNotes);
      return;
    }

    setTypedNotes([]);
    if (isOnline) {
      mp.sendMove({ notes: nextNotes });
      return;
    }
    const next = applyGamelanEchoSubmit(localState, localState.turnSeat, nextNotes);
    if (next) setLocalState(next);
  };

  const listenBtn: FiveLangText = {
    id: `Putar Pola Nada (${targetSeq.length} nada)`,
    en: `Play Melody (${targetSeq.length} notes)`,
    jv: `Rungokna Pola (${targetSeq.length} swara)`,
    su: `Putar Pola Nada (${targetSeq.length} nada)`,
    ar: `تشغيل النغمة (${targetSeq.length} نغمات)`,
  };

  const turnName = active.names[active.turnSeat] || `P${active.turnSeat}`;
  const statusText = formatEventMessage(active.lastEvent, active.names, gameLang, turnName, 'casual');

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <MultiplayerRoomBar
        lang={gameLang}
        mode={mode}
        onSelectMode={(m) => {
          setMode(m);
          resetLocal(m);
        }}
        roomCode={mp.roomCode}
        seat={mp.seat}
        maxPlayers={mp.maxPlayers}
        players={mp.players}
        connecting={mp.connecting}
        error={mp.error}
        onCreateRoom={(name) => mp.createRoom(name)}
        onJoinRoom={(code, name) => mp.joinRoom(code, name)}
        onRematch={() => {
          reportedRef.current = false;
          mp.requestRematch();
        }}
        onLeaveRoom={mp.leaveRoom}
      />

      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-4">
        <CulturalHeaderBar
          gameKey="pola-gamelan-oud"
          gameLang={gameLang}
          roundText={ui.round(active.round, active.maxRounds)}
          statusText={statusText}
          canReset={!isOnline}
          onReset={() => resetLocal(mode)}
        />

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {active.turnOrder.map((s) => (
            <div
              key={s}
              className={`p-2.5 rounded-xl border text-xs ${
                active.turnSeat === s && active.winnerSeat === null
                  ? SEAT_CARD_ACTIVE[s] || SEAT_CARD_ACTIVE[1]
                  : 'border-slate-200 dark:border-[#232732]'
              }`}
            >
              <div className="font-bold truncate">
                P{s} · {active.names[s]}
              </div>
              <div className="mt-1 font-mono text-sm font-bold tabular-nums">
                {active.scores[s] || 0} {ui.pts}
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            disabled={isPlayingDemo || active.winnerSeat !== null}
            onClick={playMelodyDemo}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
          >
            <Volume2 className="w-4 h-4 shrink-0" />
            <span>{listenBtn[gameLang]}</span>
          </button>

          <span className="font-mono text-xs text-slate-600 dark:text-slate-300 tabular-nums">
            {typedNotes.length}/{targetSeq.length}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {GAMELAN_OUD_PADS.map((pad) => {
            const isLit = litPad === pad.id;
            const isGamelan = pad.id <= 2;
            return (
              <button
                key={pad.id}
                type="button"
                disabled={isPlayingDemo || active.winnerSeat !== null}
                onClick={() => handlePadPress(pad.id)}
                className={`min-h-[68px] p-3 rounded-xl border text-center transition-all cursor-pointer disabled:opacity-50 flex flex-col items-center justify-center gap-1 ${
                  isLit
                    ? 'bg-amber-500 border-amber-600 text-white scale-[1.03]'
                    : isGamelan
                    ? 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800 text-amber-950 dark:text-amber-200 hover:border-amber-500'
                    : 'bg-teal-50/70 dark:bg-teal-950/30 border-teal-300 dark:border-teal-800 text-teal-950 dark:text-teal-200 hover:border-teal-500'
                }`}
              >
                <Music2 className="w-4 h-4" />
                <span className="text-xs font-bold">{PAD_NAMES[pad.key][gameLang]}</span>
              </button>
            );
          })}
        </div>

        {active.winnerSeat !== null && (
          <WinnerCallout
            winnerName={active.names[active.winnerSeat] || `P${active.winnerSeat}`}
            gameLang={gameLang}
            register="casual"
            onRestart={() => resetLocal(mode)}
            showRestart={!isOnline}
          />
        )}
      </div>
    </div>
  );
}

// ============================================================================
// 10. BANDAR REMPAH & KOPI (Simulation & Tycoon · 5 Languages · Triple Mode 2–6P)
// ============================================================================
const GOOD_LABELS: Record<BazaarGoodId, FiveLangText> = {
  kopi: { id: 'Kopi', en: 'Coffee', jv: 'Kopi', su: 'Kopi', ar: 'القهوة' },
  kurma: { id: 'Kurma', en: 'Dates', jv: 'Kurma', su: 'Kurma', ar: 'التمر' },
  cengkeh: { id: 'Cengkeh', en: 'Cloves', jv: 'Cengkèh', su: 'Cengkéh', ar: 'القرنفل' },
  sutra: { id: 'Sutra', en: 'Silk', jv: 'Sutra', su: 'Sutra', ar: 'الحرير' },
};

const SEASON_NEWS: Record<string, FiveLangText> = {
  west_monsoon: {
    id: 'Angin Barat: Kopi & Kurma melimpah di dermaga.',
    en: 'West Monsoon: Coffee & Dates arrive abundantly at dock.',
    jv: 'Angin Kilèn: Kopi lan Kurma kathah ing dermaga.',
    su: 'Angin Kulon: Kopi sareng Kurma seueur di darmaga.',
    ar: 'الرياح الغربية: وفرة القهوة والتمور في الميناء.',
  },
  caravan_fair: {
    id: 'Pekan Kafilah: Permintaan Cengkeh melonjak!',
    en: 'Caravan Fair: Demand for Cloves surges!',
    jv: 'Peken Kafilah: Regi Cengkèh mundhak inggil!',
    su: 'Pasar Kafilah: Pamenta Cengkéh naék luhur!',
    ar: 'موسم القوافل: ارتفاع كبير في الطلب على القرنفل!',
  },
  harvest_peak: {
    id: 'Panen Raya: Kopi murah, Sutra & Kurma mahal!',
    en: 'Harvest Peak: Coffee cheap, Silk & Dates soar!',
    jv: 'Panèn Agung: Kopi mirah, Sutra lan Kurma awis!',
    su: 'Panén Raya: Kopi mirah, Sutra sareng Kurma awis!',
    ar: 'ذروة الحصاد: القهوة رخيصة بينما يرتفع الحرير والتمر!',
  },
  royal_banquet: {
    id: 'Jamuan Istana: Semua komoditas laris manis!',
    en: 'Royal Banquet: All harbor goods fetch top prices!',
    jv: 'Bujana Keraton: Sedaya dagangan laris sanget!',
    su: 'Jamuan Karaton: Sadaya barang dagangan pajeng pisan!',
    ar: 'مأدبة القصر: انتعاش أسعار جميع بضائع الميناء!',
  },
  silk_gale: {
    id: 'Badai Sutra: Sutra turun, Cengkeh mencapai puncak!',
    en: 'Silk Gale: Silk dips while Cloves peak!',
    jv: 'Prahara Sutra: Sutra mandhap, Cengkèh paling awis!',
    su: 'Prahara Sutra: Sutra turun, Cengkéh pangawisna!',
    ar: 'عاصفة الحرير: هبوط الحرير وبلوغ القرنفل ذروته!',
  },
  grand_port: {
    id: 'Bandar Agung Akhir Musim: Harga puncak penutupan!',
    en: 'Grand Port Finale: Peak closing season prices!',
    jv: 'Bandar Agung Pungkasan: Regi paling inggil!',
    su: 'Bandar Agung Panutup: Harga pangluhurna ahir usum!',
    ar: 'ختام الموسم الكبير: ذروة الأسعار في الميناء!',
  },
};

export function BandarRempahKopiGame({ gameLang, onScoreSubmit }: CulturalGameProps) {
  const ui = getCommonUi(gameLang, 'refined');
  const [mode, setMode] = useState<PlayMode>('bot');
  const [localState, setLocalState] = useState<HarborBazaarState>(() =>
    createHarborBazaarState([
      { seat: 1, name: ui.you },
      { seat: 2, name: ui.bot },
    ])
  );
  const reportedRef = useRef(false);
  const mp = useMultiplayerRoom<HarborBazaarState>('bandar-rempah-kopi');
  const isOnline = mode === 'online2p';
  const active = isOnline && mp.remoteState ? mp.remoteState : localState;
  const mySeat = isOnline ? mp.seat || 1 : mode === 'local2p' ? active.turnSeat : 1;

  const resetLocal = (targetMode: PlayMode = mode) => {
    reportedRef.current = false;
    const roster =
      targetMode === 'bot'
        ? [
            { seat: 1, name: ui.you },
            { seat: 2, name: ui.bot },
          ]
        : [
            { seat: 1, name: ui.player(1) },
            { seat: 2, name: ui.player(2) },
          ];
    setLocalState(createHarborBazaarState(roster));
  };

  useEffect(() => {
    if (mode !== 'bot' || active.winnerSeat !== null || active.turnSeat === 1) return;
    const timer = setTimeout(() => {
      setLocalState((prev) => {
        if (prev.winnerSeat !== null || prev.turnSeat === 1) return prev;
        const cmd = chooseHarborBazaarBotAction(prev);
        return applyHarborBazaarAction(prev, prev.turnSeat, cmd) || prev;
      });
    }, 550);
    return () => clearTimeout(timer);
  }, [mode, active.winnerSeat, active.turnSeat]);

  useEffect(() => {
    if (active.winnerSeat !== null && !reportedRef.current) {
      reportedRef.current = true;
      soundEngine.playVictory();
      const seatForScore = isOnline ? mp.seat || 1 : 1;
      const m = active.merchants[seatForScore];
      const nw = m ? computeBazaarNetWorth(m, active.prices) : 0;
      if (nw > 0) onScoreSubmit(nw, CULTURAL_GAME_COPY['bandar-rempah-kopi'].title[gameLang]);
    }
  }, [active.winnerSeat, active.merchants, active.prices, isOnline, mp.seat, onScoreSubmit, gameLang]);

  const merchant = active.merchants[mySeat];
  const canAct =
    active.winnerSeat === null &&
    active.turnSeat === mySeat &&
    !(isOnline && (!mp.remoteState || mp.players.length < 2));

  const runCmd = (cmd: BazaarActionCmd) => {
    if (!canAct) return;
    soundEngine.playPickup();
    if (isOnline) {
      mp.sendMove({ cmd });
      return;
    }
    const next = applyHarborBazaarAction(localState, localState.turnSeat, cmd);
    if (next) setLocalState(next);
  };

  const namesMap: Record<number, string> = {};
  active.turnOrder.forEach((s) => {
    namesMap[s] = active.merchants[s]?.name || `P${s}`;
  });
  const statusText = formatEventMessage(
    active.lastEvent,
    namesMap,
    gameLang,
    namesMap[active.turnSeat] || `P${active.turnSeat}`,
    'refined'
  );

  const buyLabel = { id: 'Beli', en: 'Buy', jv: 'Tumbas', su: 'Mésér', ar: 'شراء' }[gameLang];
  const sellLabel = { id: 'Jual', en: 'Sell', jv: 'Sade', su: 'Ical', ar: 'بيع' }[gameLang];
  const tollLabel = {
    id: 'Pungut Bea Pelabuhan (+40 Dirham)',
    en: 'Collect Harbor Toll (+40 Dirhams)',
    jv: 'Tampi Bea Pelabuhan (+40 Dirham)',
    su: 'Tampi Béa Palabuhan (+40 Dirham)',
    ar: 'تحصيل رسوم الميناء (+40 درهماً)',
  }[gameLang];

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <MultiplayerRoomBar
        lang={gameLang}
        mode={mode}
        onSelectMode={(m) => {
          setMode(m);
          resetLocal(m);
        }}
        roomCode={mp.roomCode}
        seat={mp.seat}
        maxPlayers={mp.maxPlayers}
        players={mp.players}
        connecting={mp.connecting}
        error={mp.error}
        onCreateRoom={(name) => mp.createRoom(name)}
        onJoinRoom={(code, name) => mp.joinRoom(code, name)}
        onRematch={() => {
          reportedRef.current = false;
          mp.requestRematch();
        }}
        onLeaveRoom={mp.leaveRoom}
      />

      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-4">
        <CulturalHeaderBar
          gameKey="bandar-rempah-kopi"
          gameLang={gameLang}
          roundText={ui.round(active.season, active.maxSeasons)}
          statusText={`${SEASON_NEWS[active.seasonEventKey]?.[gameLang] || ''} · ${statusText}`}
          canReset={!isOnline}
          onReset={() => resetLocal(mode)}
        />

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {active.turnOrder.map((s) => {
            const m = active.merchants[s];
            const net = computeBazaarNetWorth(m, active.prices);
            return (
              <div
                key={s}
                className={`p-2.5 rounded-xl border text-xs ${
                  active.turnSeat === s && active.winnerSeat === null
                    ? SEAT_CARD_ACTIVE[s] || SEAT_CARD_ACTIVE[1]
                    : 'border-slate-200 dark:border-[#232732]'
                }`}
              >
                <div className="font-bold truncate">
                  P{s} · {m.name}
                </div>
                <div className="mt-1 font-mono tabular-nums text-[11px] flex items-center justify-between">
                  <span>{m.dirham} DH</span>
                  <span className="font-bold text-amber-700 dark:text-amber-400">Net {net}</span>
                </div>
              </div>
            );
          })}
        </div>

        {merchant && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {(['kopi', 'kurma', 'cengkeh', 'sutra'] as BazaarGoodId[]).map((g) => {
              const price = active.prices[g];
              const stock = merchant.cargo[g];
              return (
                <div
                  key={g}
                  className="p-3 rounded-xl border border-slate-200 dark:border-[#232732] bg-slate-50 dark:bg-[#181C26] flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 dark:text-white">
                      {GOOD_LABELS[g][gameLang]}
                    </div>
                    <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                      {price} DH · ×{stock}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={!canAct || merchant.dirham < price}
                      onClick={() => runCmd(`buy_${g}` as BazaarActionCmd)}
                      className="min-h-[38px] px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-40"
                    >
                      {buyLabel}
                    </button>
                    <button
                      type="button"
                      disabled={!canAct || stock <= 0}
                      onClick={() => runCmd(`sell_${g}` as BazaarActionCmd)}
                      className="min-h-[38px] px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-40"
                    >
                      {sellLabel}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <button
          type="button"
          disabled={!canAct}
          onClick={() => runCmd('harbor_toll')}
          className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-slate-300 dark:border-[#2A3040] bg-white dark:bg-[#181C26] hover:border-amber-500 text-xs font-semibold text-slate-800 dark:text-slate-100 cursor-pointer disabled:opacity-45"
        >
          <Ship className="w-4 h-4 text-amber-600 shrink-0" />
          <span>{tollLabel}</span>
        </button>

        {active.winnerSeat !== null && (
          <WinnerCallout
            winnerName={namesMap[active.winnerSeat] || `P${active.winnerSeat}`}
            gameLang={gameLang}
            register="refined"
            onRestart={() => resetLocal(mode)}
            showRestart={!isOnline}
          />
        )}
      </div>
    </div>
  );
}

// ============================================================================
// 11. HIKAYAT DUA SAMUDRA (Narrative & Interactive · 5 Languages · 2–8P)
// ============================================================================
const PILLAR_LABELS: Record<'wisdom' | 'prosperity' | 'harmony' | 'courage', FiveLangText> = {
  wisdom: { id: 'Kebijaksanaan', en: 'Wisdom', jv: 'Kawicaksanan', su: 'Kawijaksanaan', ar: 'الحكمة' },
  prosperity: { id: 'Kemakmuran', en: 'Prosperity', jv: 'Kamakmuran', su: 'Kama’muran', ar: 'الازدهار' },
  harmony: { id: 'Harmoni', en: 'Harmony', jv: 'Karukunan', su: 'Kaharmonisan', ar: 'الوئام' },
  courage: { id: 'Keberanian', en: 'Courage', jv: 'Kawanèn', su: 'Kawani', ar: 'الشجاعة' },
};

export function HikayatDuaSamudraGame({ gameLang, onScoreSubmit }: CulturalGameProps) {
  const ui = getCommonUi(gameLang, 'refined');
  const [mode, setMode] = useState<PlayMode>('bot');
  const [localState, setLocalState] = useState<TwoSeasChronicleState>(() =>
    createTwoSeasChronicleState([
      { seat: 1, name: ui.you },
      { seat: 2, name: ui.bot },
    ])
  );
  const reportedRef = useRef(false);
  const mp = useMultiplayerRoom<TwoSeasChronicleState>('hikayat-dua-samudra');
  const isOnline = mode === 'online2p';
  const active = isOnline && mp.remoteState ? mp.remoteState : localState;
  const mySeat = isOnline ? mp.seat || 1 : mode === 'local2p' ? active.turnSeat : 1;

  const resetLocal = (targetMode: PlayMode = mode) => {
    reportedRef.current = false;
    const roster =
      targetMode === 'bot'
        ? [
            { seat: 1, name: ui.you },
            { seat: 2, name: ui.bot },
          ]
        : [
            { seat: 1, name: ui.player(1) },
            { seat: 2, name: ui.player(2) },
          ];
    setLocalState(createTwoSeasChronicleState(roster));
  };

  useEffect(() => {
    if (mode !== 'bot' || active.winnerSeat !== null || active.turnSeat === 1) return;
    const timer = setTimeout(() => {
      setLocalState((prev) => {
        if (prev.winnerSeat !== null || prev.turnSeat === 1) return prev;
        const choiceIdx = chooseTwoSeasBotVote(prev);
        return applyTwoSeasVote(prev, prev.turnSeat, choiceIdx) || prev;
      });
    }, 550);
    return () => clearTimeout(timer);
  }, [mode, active.winnerSeat, active.turnSeat]);

  useEffect(() => {
    if (active.winnerSeat !== null && !reportedRef.current) {
      reportedRef.current = true;
      soundEngine.playVictory();
      const seatForScore = isOnline ? mp.seat || 1 : 1;
      const pts = active.honor[seatForScore] || 0;
      if (pts > 0) onScoreSubmit(pts, CULTURAL_GAME_COPY['hikayat-dua-samudra'].title[gameLang]);
    }
  }, [active.winnerSeat, active.honor, isOnline, mp.seat, onScoreSubmit, gameLang]);

  const chapter = TWO_SEAS_CHRONICLES[active.chapterIdx] || TWO_SEAS_CHRONICLES[0];
  const arenaCopy = ARENA_CHROME_I18N[gameLang] || ARENA_CHROME_I18N.id;

  const speakCurrentChapter = useCallback(() => {
    const text = `${chapter.title[gameLang]}. ${chapter.dilemma[gameLang]}`;
    soundEngine.speakStoryChapter(text, { lang: gameLang, priority: 'high', cooldownMs: 400 });
  }, [chapter, gameLang]);

  useEffect(() => {
    if (active.winnerSeat !== null) return;
    const timer = setTimeout(() => {
      speakCurrentChapter();
    }, 320);
    return () => clearTimeout(timer);
  }, [active.chapterIdx, active.winnerSeat, gameLang, speakCurrentChapter]);

  const canVote =
    active.winnerSeat === null &&
    active.turnSeat === mySeat &&
    !(isOnline && (!mp.remoteState || mp.players.length < 2));

  const handleVote = (choiceIdx: number) => {
    if (!canVote) return;
    soundEngine.playSuccess();
    if (isOnline) {
      mp.sendMove({ choiceIdx });
      return;
    }
    const next = applyTwoSeasVote(localState, localState.turnSeat, choiceIdx);
    if (next) setLocalState(next);
  };

  const turnName = active.names[active.turnSeat] || `P${active.turnSeat}`;
  const statusText = formatEventMessage(active.lastEvent, active.names, gameLang, turnName, 'refined');

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <MultiplayerRoomBar
        lang={gameLang}
        mode={mode}
        onSelectMode={(m) => {
          setMode(m);
          resetLocal(m);
        }}
        roomCode={mp.roomCode}
        seat={mp.seat}
        maxPlayers={mp.maxPlayers}
        players={mp.players}
        connecting={mp.connecting}
        error={mp.error}
        onCreateRoom={(name) => mp.createRoom(name)}
        onJoinRoom={(code, name) => mp.joinRoom(code, name)}
        onRematch={() => {
          reportedRef.current = false;
          mp.requestRematch();
        }}
        onLeaveRoom={mp.leaveRoom}
      />

      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-4">
        <CulturalHeaderBar
          gameKey="hikayat-dua-samudra"
          gameLang={gameLang}
          roundText={ui.round(active.chapterIdx + 1, TWO_SEAS_CHRONICLES.length)}
          statusText={statusText}
          canReset={!isOnline}
          onReset={() => resetLocal(mode)}
        />

        {/* 4 Realm Pillars */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {(['wisdom', 'prosperity', 'harmony', 'courage'] as const).map((p) => (
            <div
              key={p}
              className="p-2.5 rounded-xl bg-slate-50 dark:bg-[#181C26] border border-slate-200 dark:border-[#232732] space-y-1.5"
            >
              <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                <span className="truncate">{PILLAR_LABELS[p][gameLang]}</span>
                <span className="font-mono tabular-nums text-slate-900 dark:text-white">
                  {active.pillars[p]}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-slate-200 dark:bg-[#232732] overflow-hidden">
                <div
                  className="h-full bg-amber-600 dark:bg-amber-500 transition-all"
                  style={{ width: `${active.pillars[p]}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        {/* Envoys Honor */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {active.turnOrder.map((s) => (
            <div
              key={s}
              className={`p-2.5 rounded-xl border text-xs ${
                active.turnSeat === s && active.winnerSeat === null
                  ? SEAT_CARD_ACTIVE[s] || SEAT_CARD_ACTIVE[1]
                  : 'border-slate-200 dark:border-[#232732]'
              }`}
            >
              <div className="font-bold truncate">
                P{s} · {active.names[s]}
              </div>
              <div className="mt-1 font-mono text-sm font-bold tabular-nums flex items-center gap-1">
                <Crown className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span>{active.honor[s] || 0}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Narrative Chapter Card */}
        <div className="p-4 rounded-xl bg-amber-50/50 dark:bg-[#181C26] border border-amber-200/80 dark:border-[#2A3040] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-800 dark:text-amber-300">
              <Landmark className="w-4 h-4 shrink-0" />
              <span>{chapter.title[gameLang]}</span>
            </div>
            <button
              type="button"
              data-testid="listen-story-chapter-btn"
              onClick={() => {
                soundEngine.unlock();
                speakCurrentChapter();
              }}
              className="min-h-[34px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-amber-300 dark:border-amber-700/70 bg-white dark:bg-[#13161C] text-amber-800 dark:text-amber-300 hover:border-amber-500 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
            >
              <Volume2 className="w-3.5 h-3.5 shrink-0" />
              <span>{arenaCopy.listenChapter}</span>
            </button>
          </div>
          <p className="text-sm text-slate-800 dark:text-slate-100 leading-relaxed">
            {chapter.dilemma[gameLang]}
          </p>

          <div className="space-y-2 pt-1">
            {chapter.choices.map((choice, idx) => (
              <button
                key={idx}
                type="button"
                disabled={!canVote}
                onClick={() => handleVote(idx)}
                className="w-full min-h-[50px] p-3 rounded-xl border border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#13161C] hover:border-amber-500 text-start transition-colors cursor-pointer disabled:opacity-45 flex flex-wrap items-center justify-between gap-2"
              >
                <span className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white">
                  {choice.label[gameLang]}
                </span>
                <span className="font-mono text-[11px] text-amber-700 dark:text-amber-400 tabular-nums shrink-0">
                  +{choice.honor}
                </span>
              </button>
            ))}
          </div>
        </div>

        {active.winnerSeat !== null && (
          <WinnerCallout
            winnerName={active.names[active.winnerSeat] || `P${active.winnerSeat}`}
            gameLang={gameLang}
            register="refined"
            onRestart={() => resetLocal(mode)}
            showRestart={!isOnline}
          />
        )}
      </div>
    </div>
  );
}

// Keep unused icon imports clean if tree-shaken
export const _CULTURAL_ICON_REFS = { Compass, Wind };
