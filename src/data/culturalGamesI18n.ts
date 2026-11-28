import type { BuiltinGameKey, GameLanguage } from '../types/games';
import {
  CULTURAL_WAVE2_COPY,
  CULTURAL_WAVE2_KEYS,
  type CulturalWave2GameKey,
} from './culturalGamesWave2I18n';

export type CulturalWave1GameKey =
  | 'lentera-kilat'
  | 'benteng-gurun-badai'
  | 'kafilah-jalur-sutra'
  | 'dek-hikayat-elemen'
  | 'bintang-ilmu-falak'
  | 'taman-mozaik-batik'
  | 'neraca-timbangan-emas'
  | 'jembatan-lima-bahasa'
  | 'pola-gamelan-oud'
  | 'bandar-rempah-kopi'
  | 'hikayat-dua-samudra';

export type CulturalGameKey = CulturalWave1GameKey | CulturalWave2GameKey;

export const CULTURAL_GAME_KEYS: CulturalGameKey[] = [
  'lentera-kilat',
  'benteng-gurun-badai',
  'kafilah-jalur-sutra',
  'dek-hikayat-elemen',
  'bintang-ilmu-falak',
  'taman-mozaik-batik',
  'neraca-timbangan-emas',
  'jembatan-lima-bahasa',
  'pola-gamelan-oud',
  'bandar-rempah-kopi',
  'hikayat-dua-samudra',
  ...CULTURAL_WAVE2_KEYS,
];

const CULTURAL_GAME_KEY_SET = new Set<string>(CULTURAL_GAME_KEYS);

export function isCulturalMultilingualGame(key?: BuiltinGameKey | string): key is CulturalGameKey {
  return typeof key === 'string' && CULTURAL_GAME_KEY_SET.has(key);
}

export const GAME_LANGUAGES: GameLanguage[] = ['id', 'en', 'jv', 'su', 'ar'];

export const GAME_LANGUAGE_META: Record<
  GameLanguage,
  { code: GameLanguage; shortLabel: string; nativeLabel: string; dir: 'ltr' | 'rtl' }
> = {
  id: { code: 'id', shortLabel: 'ID', nativeLabel: 'Indonesia', dir: 'ltr' },
  en: { code: 'en', shortLabel: 'EN', nativeLabel: 'English', dir: 'ltr' },
  jv: { code: 'jv', shortLabel: 'JV', nativeLabel: 'Jawa', dir: 'ltr' },
  su: { code: 'su', shortLabel: 'SU', nativeLabel: 'Sunda', dir: 'ltr' },
  ar: { code: 'ar', shortLabel: 'AR', nativeLabel: 'العربية', dir: 'rtl' },
};

export const CULTURAL_LANG_STORAGE_KEY = 'vz_cultural_game_lang_v1';

export type FiveLangText = Record<GameLanguage, string>;

export type SpeechRegister = 'casual' | 'refined';

/**
 * Shared 5-language MultiplayerRoomBar dictionary so Solo/Local/Online controls
 * seamlessly localize to ID, EN, Jawa, Sunda, and Arabic (RTL).
 */
export const MULTIPLAYER_BAR_I18N: Record<
  GameLanguage,
  {
    defaultPlayer: string;
    vsBot: string;
    local2p: string;
    localParty: string;
    online2p: string;
    onlineParty: (max: number) => string;
    statusBot: string;
    statusLocal: string;
    statusOnline: string;
    ssoRequired: string;
    connecting: string;
    createRoomSso: string;
    loginAndCreate: string;
    nicknamePlaceholder: string;
    accessCodePlaceholder: string;
    joinByCode: string;
    roomRuleHint: string;
    roomCodeLabel: string;
    youLabel: (seat: number) => string;
    shareCodeHint: string;
    liveMatchHint: string;
    rematch: string;
    leave: string;
    hostBadge: string;
    codeBadge: string;
  }
> = {
  id: {
    defaultPlayer: 'Pemain',
    vsBot: 'vs Bot AI',
    local2p: 'Lokal 2P',
    localParty: 'Lokal (Pass & Play)',
    online2p: 'Online PvP (Room)',
    onlineParty: (max) => `Online Party (2–${max}P)`,
    statusBot: 'Offline · Lawan Bot AI',
    statusLocal: 'Offline · Main Bersama di 1 Perangkat',
    statusOnline: 'Durable Objects · Host SSO · Join Kode Akses',
    ssoRequired: 'Wajib Login SSO untuk Buat Room',
    connecting: 'Menghubungkan...',
    createRoomSso: 'Buat Room Baru (Host SSO)',
    loginAndCreate: 'Login SSO & Buat Room',
    nicknamePlaceholder: 'Nama Panggilan',
    accessCodePlaceholder: 'KODE AKSES',
    joinByCode: 'Gabung Kode Akses',
    roomRuleHint:
      'Aturan Room: Pembuat room (Host) wajib login akun SSO, sedangkan teman yang bergabung cukup memasukkan Kode Akses 6 huruf (atau login SSO).',
    roomCodeLabel: 'Kode Akses Room:',
    youLabel: (s) => `Anda: P${s}`,
    shareCodeHint: '(Bagikan Kode Akses ke teman)',
    liveMatchHint: '(Siap Main!)',
    rematch: 'Main Lagi',
    leave: 'Keluar',
    hostBadge: 'Host SSO',
    codeBadge: 'Kode Akses',
  },
  en: {
    defaultPlayer: 'Player',
    vsBot: 'vs Bot AI',
    local2p: 'Local 2P',
    localParty: 'Local Pass & Play',
    online2p: 'Online PvP (Room)',
    onlineParty: (max) => `Online Party (2–${max}P)`,
    statusBot: 'Offline · Solo vs Bot',
    statusLocal: 'Offline · Pass & Play on 1 Device',
    statusOnline: 'Durable Objects · Host SSO · Access Code Join',
    ssoRequired: 'SSO Login Required to Host',
    connecting: 'Connecting...',
    createRoomSso: 'Create Room (SSO Host)',
    loginAndCreate: 'SSO Login & Create Room',
    nicknamePlaceholder: 'Nickname',
    accessCodePlaceholder: 'ACCESS CODE',
    joinByCode: 'Join via Code',
    roomRuleHint:
      'Room Rule: Creating a room requires an SSO account, while friends can join directly with the 6-character Access Code (or via SSO).',
    roomCodeLabel: 'Room Access Code:',
    youLabel: (s) => `You: P${s}`,
    shareCodeHint: '(Share Access Code with friends)',
    liveMatchHint: '(Live Match!)',
    rematch: 'Rematch',
    leave: 'Leave',
    hostBadge: 'SSO Host',
    codeBadge: 'Access Code',
  },
  jv: {
    defaultPlayer: 'Pamain',
    vsBot: 'Lawan Bot AI',
    local2p: 'Lokal 2P',
    localParty: 'Lokal Gantian',
    online2p: 'Online PvP (Room)',
    onlineParty: (max) => `Online Bareng (2–${max}P)`,
    statusBot: 'Offline · Lawan Bot AI',
    statusLocal: 'Offline · Dolanan Gantian 1 Piranti',
    statusOnline: 'Durable Objects · Host SSO · Gabung Kode Akses',
    ssoRequired: 'Kudu Mlebu SSO kanggo Gawe Room',
    connecting: 'Nyambungake...',
    createRoomSso: 'Gawe Room Anyar (Host SSO)',
    loginAndCreate: 'Mlebu SSO & Gawe Room',
    nicknamePlaceholder: 'Jeneng Celukan',
    accessCodePlaceholder: 'KODE AKSES',
    joinByCode: 'Gabung Kode Akses',
    roomRuleHint:
      'Aturan Room: Sing gawe room (Host) kudu mlebu akun SSO, dene kanca sing melu cukup nglebokake Kode Akses 6 aksara.',
    roomCodeLabel: 'Kode Akses Room:',
    youLabel: (s) => `Sampeyan: P${s}`,
    shareCodeHint: '(Bagekna Kode Akses marang kanca)',
    liveMatchHint: '(Siap Dolanan!)',
    rematch: 'Baleni Maneh',
    leave: 'Metu',
    hostBadge: 'Host SSO',
    codeBadge: 'Kode Akses',
  },
  su: {
    defaultPlayer: 'Pamaén',
    vsBot: 'Lawan Bot AI',
    local2p: 'Lokal 2P',
    localParty: 'Lokal Gantian',
    online2p: 'Online PvP (Room)',
    onlineParty: (max) => `Online Babarengan (2–${max}P)`,
    statusBot: 'Offline · Lawan Bot AI',
    statusLocal: 'Offline · Maén Gantian dina 1 Alat',
    statusOnline: 'Durable Objects · Host SSO · Gabung Kode Aksés',
    ssoRequired: 'Wajib Asup SSO pikeun Jieun Room',
    connecting: 'Nyambungkeun...',
    createRoomSso: 'Jieun Room Anyar (Host SSO)',
    loginAndCreate: 'Asup SSO & Jieun Room',
    nicknamePlaceholder: 'Nami Panggilan',
    accessCodePlaceholder: 'KODE AKSÉS',
    joinByCode: 'Gabung Kode Aksés',
    roomRuleHint:
      'Aturan Room: Anu ngadamel room (Host) kedah asup akun SSO, ari réréncangan anu gabung cekap ngalebetkeun Kode Aksés 6 hurup.',
    roomCodeLabel: 'Kode Aksés Room:',
    youLabel: (s) => `Salira: P${s}`,
    shareCodeHint: '(Bagikeun Kode Aksés ka réréncangan)',
    liveMatchHint: '(Siap Maén!)',
    rematch: 'Maén Deui',
    leave: 'Kaluar',
    hostBadge: 'Host SSO',
    codeBadge: 'Kode Aksés',
  },
  ar: {
    defaultPlayer: 'لاعب',
    vsBot: 'ضد الذكاء',
    local2p: 'محلي لاعبان',
    localParty: 'محلي بالتناوب',
    online2p: 'مباراة عبر الإنترنت',
    onlineParty: (max) => `غرفة جماعية (2–${max})`,
    statusBot: 'بدون إنترنت · ضد الروبوت',
    statusLocal: 'بدون إنترنت · جهاز واحد بالتناوب',
    statusOnline: 'غرف فورية · المضيف بحساب SSO · الانضمام برمز',
    ssoRequired: 'يتطلب تسجيل SSO لإنشاء غرفة',
    connecting: 'جارٍ الاتصال...',
    createRoomSso: 'إنشاء غرفة جديدة (مضيف SSO)',
    loginAndCreate: 'دخول SSO وإنشاء غرفة',
    nicknamePlaceholder: 'الاسم المستعار',
    accessCodePlaceholder: 'رمز الغرفة',
    joinByCode: 'انضم بالرمز',
    roomRuleHint:
      'قاعدة الغرفة: يتطلب إنشاء الغرفة حساب SSO، بينما يمكن للأصدقاء الانضمام مباشرةً عبر رمز الدخول المكون من 6 أحرف.',
    roomCodeLabel: 'رمز دخول الغرفة:',
    youLabel: (s) => `أنت: P${s}`,
    shareCodeHint: '(شارك الرمز مع أصدقائك)',
    liveMatchHint: '(المباراة جاهزة!)',
    rematch: 'إعادة اللعب',
    leave: 'مغادرة',
    hostBadge: 'مضيف SSO',
    codeBadge: 'رمز دخول',
  },
};

/**
 * Shared common labels with Dual Register for Javanese & Sundanese:
 * - casual: Ngoko (Jawa) & Loma (Sunda) for Arcade, Action, Card, Casual, Memory
 * - refined: Krama Madya (Jawa) & Lemes (Sunda) for Strategy, Education, Logic, Simulation, Narrative
 */
export interface CommonUiLabels {
  you: string;
  player: (n: number) => string;
  bot: string;
  turnOf: (name: string) => string;
  yourTurn: string;
  waitTurn: string;
  round: (cur: number, max: number) => string;
  score: string;
  pts: string;
  winnerBanner: (name: string) => string;
  drawBanner: string;
  reset: string;
  playAgain: string;
  waitingOnline: string;
  submit: string;
  confirm: string;
  streak: string;
  combo: string;
}

export function getCommonUi(lang: GameLanguage, register: SpeechRegister): CommonUiLabels {
  if (lang === 'en') {
    return {
      you: 'You (P1)',
      player: (n) => `Player ${n}`,
      bot: 'Bot AI',
      turnOf: (name) => `${name}'s turn`,
      yourTurn: 'Your turn!',
      waitTurn: 'Waiting for opponent...',
      round: (cur, max) => `Round ${cur}/${max}`,
      score: 'Score',
      pts: 'pts',
      winnerBanner: (name) => `Winner: ${name}!`,
      drawBanner: 'Match ended in a draw!',
      reset: 'Restart',
      playAgain: 'Play Again',
      waitingOnline: 'Waiting for players to join the room...',
      submit: 'Submit',
      confirm: 'Confirm',
      streak: 'Streak',
      combo: 'Combo',
    };
  }
  if (lang === 'ar') {
    return {
      you: 'أنت (P1)',
      player: (n) => `اللاعب ${n}`,
      bot: 'المنافس الآلي',
      turnOf: (name) => `دور ${name}`,
      yourTurn: 'دورك الآن!',
      waitTurn: 'بانتظار حركة المنافس...',
      round: (cur, max) => `الجولة ${cur}/${max}`,
      score: 'النقاط',
      pts: 'نقطة',
      winnerBanner: (name) => `الفائز: ${name}!`,
      drawBanner: 'انتهت المباراة بالتعادل!',
      reset: 'إعادة',
      playAgain: 'العب مجدداً',
      waitingOnline: 'بانتظار انضمام اللاعبين إلى الغرفة...',
      submit: 'إرسال',
      confirm: 'تأكيد',
      streak: 'تتابع',
      combo: 'كومبو',
    };
  }
  if (lang === 'jv') {
    if (register === 'refined') {
      return {
        you: 'Panjenengan (P1)',
        player: (n) => `Pamain ${n}`,
        bot: 'Bot Pinter',
        turnOf: (name) => `Giliran ${name}`,
        yourTurn: 'Giliran panjenengan, mangga!',
        waitTurn: 'Ngentosi langkah mungsuh...',
        round: (cur, max) => `Babak ${cur}/${max}`,
        score: 'Biji',
        pts: 'poin',
        winnerBanner: (name) => `Ingkang unggul: ${name}!`,
        drawBanner: 'Pertandhingan rampung imbang!',
        reset: 'Wiwiti Malih',
        playAgain: 'Dolanan Malih',
        waitingOnline: 'Ngentosi kanca mlebet dhateng room...',
        submit: 'Kirim',
        confirm: 'Pesthiaken',
        streak: 'Runtutan',
        combo: 'Kombo',
      };
    }
    return {
      you: 'Kowe (P1)',
      player: (n) => `Pemain ${n}`,
      bot: 'Bot Lincah',
      turnOf: (name) => `Gilirane ${name}`,
      yourTurn: 'Giliranmu, gas!',
      waitTurn: 'Ngenteni giliran mungsuh...',
      round: (cur, max) => `Ronde ${cur}/${max}`,
      score: 'Skor',
      pts: 'poin',
      winnerBanner: (name) => `Sing menang: ${name}!`,
      drawBanner: 'Skore imbang, seri!',
      reset: 'Baleni',
      playAgain: 'Main Maneh',
      waitingOnline: 'Ngenteni kanca gabung neng room...',
      submit: 'Kirim',
      confirm: 'Pilih',
      streak: 'Beruntun',
      combo: 'Kombo',
    };
  }
  if (lang === 'su') {
    if (register === 'refined') {
      return {
        you: 'Salira (P1)',
        player: (n) => `Pamaén ${n}`,
        bot: 'Bot Wijaksana',
        turnOf: (name) => `Giliran ${name}`,
        yourTurn: 'Giliran salira, mangga!',
        waitTurn: 'Ngantosan léngkah lawan...',
        round: (cur, max) => `Babak ${cur}/${max}`,
        score: 'Peunteun',
        pts: 'poin',
        winnerBanner: (name) => `Anu unggul: ${name}!`,
        drawBanner: 'Patandingan réngsé saimbang!',
        reset: 'Kawitan Deui',
        playAgain: 'Maén Deui',
        waitingOnline: 'Ngantosan réréncangan lebet ka room...',
        submit: 'Kintun',
        confirm: 'Pastikeun',
        streak: 'Ngantay',
        combo: 'Kombo',
      };
    }
    return {
      you: 'Anjeun (P1)',
      player: (n) => `Pamaén ${n}`,
      bot: 'Bot Kilat',
      turnOf: (name) => `Giliran ${name}`,
      yourTurn: 'Giliran anjeun, sok!',
      waitTurn: 'Nungguan giliran lawan...',
      round: (cur, max) => `Ronde ${cur}/${max}`,
      score: 'Skor',
      pts: 'poin',
      winnerBanner: (name) => `Anu meunang: ${name}!`,
      drawBanner: 'Hasilna imbang, seri!',
      reset: 'Ulangi',
      playAgain: 'Maén Deui',
      waitingOnline: 'Nungguan babaturan gabung ka room...',
      submit: 'Kirim',
      confirm: 'Pilih',
      streak: 'Beruntun',
      combo: 'Kombo',
    };
  }
  // Indonesian default
  return {
    you: 'Anda (P1)',
    player: (n) => `Pemain ${n}`,
    bot: 'Bot AI',
    turnOf: (name) => `Giliran ${name}`,
    yourTurn: 'Giliran Anda!',
    waitTurn: 'Menunggu langkah lawan...',
    round: (cur, max) => `Babak ${cur}/${max}`,
    score: 'Skor',
    pts: 'poin',
    winnerBanner: (name) => `Pemenang: ${name}!`,
    drawBanner: 'Pertandingan berakhir seri!',
    reset: 'Ulang',
    playAgain: 'Main Lagi',
    waitingOnline: 'Menunggu pemain lain bergabung ke room...',
    submit: 'Kirim',
    confirm: 'Konfirmasi',
    streak: 'Beruntun',
    combo: 'Kombo',
  };
}

export interface CulturalGameCopy {
  title: FiveLangText;
  ruleHint: FiveLangText;
  register: SpeechRegister;
}

export const CULTURAL_GAME_COPY: Record<CulturalGameKey, CulturalGameCopy> = {
  'lentera-kilat': {
    register: 'casual',
    title: {
      id: 'Lentera Kilat',
      en: 'Lantern Dash Reflex',
      jv: 'Lentera Kilat',
      su: 'Lantéra Kilat',
      ar: 'فوانيس البرق',
    },
    ruleHint: {
      id: 'Tangkap Bulan Sabit (+60) & Lentera Emas (+35) untuk membangun kombo; hindari Asap Pekat (-15)!',
      en: 'Catch Golden Crescents (+60) & Warm Lanterns (+35) to build combos; avoid Smoky Wisps (-15)!',
      jv: 'Cekel Wulan Sabit (+60) lan Lentera Emas (+35) ben kombo mundhak; aja nyenggol Keluk (-15)!',
      su: 'Téwak Bulan Sabit (+60) jeung Lantéra Emas (+35) sangkan kombo naék; nyingkahan Haseup (-15)!',
      ar: 'التقط الهلال الذهبي (+60) والفوانيس المضيئة (+35) لبناء الكومبو، وتجنب الدخان (-15)!',
    },
  },
  'benteng-gurun-badai': {
    register: 'casual',
    title: {
      id: 'Benteng Gurun & Badai',
      en: 'Desert Bastion Clash',
      jv: 'Bètèng Gurun & Badai',
      su: 'Bénténg Gurun & Badai',
      ar: 'صراع قلاع الصحراء',
    },
    ruleHint: {
      id: 'Perhatikan arah angin gurun! Tembakkan Panah Api, Ketapel Batu, Hujan Panah, atau angkat Perisai Pasir.',
      en: 'Watch the desert wind! Unleash Fire Arrows, Stone Catapults, Twin Volleys, or raise a Sand Shield.',
      jv: 'Delengen arah angine! Tembak Panah Geni, Katapel Watu, Panah Kembar, utawa pasang Tamèng Pasir.',
      su: 'Perhatikeun arah angin gurun! Témbak Panah Seuneu, Katapel Batu, Hujan Panah, atawa angkat Taméng Pasir.',
      ar: 'راقب اتجاه رياح الصحراء! أطلق السهام النارية أو المنجنيق أو وابل السهام أو ارفع درع الرمال.',
    },
  },
  'kafilah-jalur-sutra': {
    register: 'refined',
    title: {
      id: 'Kafilah Jalur Sutra',
      en: 'Silk Road Caravan',
      jv: 'Kafilah Jalur Sutra',
      su: 'Kafilah Jalur Sutra',
      ar: 'قوافل طريق الحرير',
    },
    ruleHint: {
      id: 'Kuasai petak Oase (×2) dan Pelabuhan Rempah (+25). Pos bersebelahan membentuk rantai dagang & merebut pos lawan.',
      en: 'Claim Oasis tiles (×2) and Spice Ports (+25). Adjacent posts build trade chains and convert flanked rivals.',
      jv: 'Kuasani Oase (×2) lan Pelabuhan Rempah (+25). Pos jejeran mbentuk rante dagang lan ngrebut pos mungsuh.',
      su: 'Kuasakeun Oase (×2) sareng Palabuhan Rempah (+25). Pos anu ngaréndéng ngawangun ranté dagang sareng ngarebut pos lawan.',
      ar: 'استولِ على الواحات (×2) وموانئ التوابل (+25). المحطات المتجاورة تشكل سلسلة تجارة وتحوّل مواقع الخصوم.',
    },
  },
  'dek-hikayat-elemen': {
    register: 'casual',
    title: {
      id: 'Dek Hikayat 5 Elemen',
      en: 'Five-Tome Trick Deck',
      jv: 'Dèk Hikayat 5 Élemèn',
      su: 'Dék Hikayat 5 Élemén',
      ar: 'أوراق العناصر الخمسة',
    },
    ruleHint: {
      id: 'Wajib ikuti elemen pembuka bila punya! Kartu Truf mengalahkan elemen lain; pemenang trik meraih poin.',
      en: 'Follow the lead element if you hold it! Active Trump beats all other suits; winning a trick scores points.',
      jv: 'Kudu melu élemèn pambuka yen nduwe! Kartu Truf ngalahake élemèn liya; sing menang trik oleh poin.',
      su: 'Wajib nuturkeun élemén bubuka mun boga! Kartu Truf ngéléhkeun élemén séjén; nu meunang trik meunang poin.',
      ar: 'يجب اتباع العنصر الافتتاحي إن وُجد لديك! عنصر الحكم (الترامب) يتفوق على باقي العناصر ويكسب الجولة.',
    },
  },
  'bintang-ilmu-falak': {
    register: 'refined',
    title: {
      id: 'Bintang Ilmu & Falak',
      en: 'Star of Knowledge & Falak',
      jv: 'Lintang Kawruh & Falak',
      su: 'Béntang Élmu & Falak',
      ar: 'نجم العلم والفلك',
    },
    ruleHint: {
      id: 'Jawab 6 pertanyaan astronomi, navigasi bahari, dan sejarah rempah seakurat mungkin untuk bonus beruntun.',
      en: 'Answer 6 questions on astronomy, maritime navigation, and spice heritage accurately for streak bonuses.',
      jv: 'Wangsulana 6 pitakèn babagan astronomi, pelayaran, lan sejarah rempah kanthi trep kanggo bonus runtutan.',
      su: 'Waler 6 patarosan ngeunaan astronomi, palayaran, sareng sajarah rempah kalawan leres pikeun bonus ngantay.',
      ar: 'أجب عن 6 أسئلة في الفلك والملاحة البحرية وتاريخ التوابل بدقة للحصول على مكافآت التتابع.',
    },
  },
  'taman-mozaik-batik': {
    register: 'casual',
    title: {
      id: 'Taman Mozaik & Batik',
      en: 'Mosaic & Batik Courtyard',
      jv: 'Taman Mozaik & Bathik',
      su: 'Taman Mozaik & Batik',
      ar: 'حديقة الفسيفساء والباتيك',
    },
    ruleHint: {
      id: 'Pilih motif Zellige, Batik Parang, atau Mekar Sabit lalu pasang di taman. Motif kembar (+30) & paduan 3 motif (+55)!',
      en: 'Pick Zellige Star, Batik Parang, or Crescent Bloom and tile the courtyard. Matching pairs (+30) & 3-motif fusion (+55)!',
      jv: 'Pilih motif Zellige, Bathik Parang, utawa Kembang Sabit banjur pasang. Kembar (+30) lan paduan 3 motif (+55)!',
      su: 'Pilih motif Zellige, Batik Parang, atawa Kembang Sabit tuluy pasang. Kembar (+30) jeung campuran 3 motif (+55)!',
      ar: 'اختر نقش الزليج أو الباتيك أو زهرة الهلال وضعه في الساحة. التماثل (+30) وتكامل 3 نقوش (+55)!',
    },
  },
  'neraca-timbangan-emas': {
    register: 'refined',
    title: {
      id: 'Neraca Timbangan Emas',
      en: 'Golden Balance Scale',
      jv: 'Neraca Timbangan Emas',
      su: 'Naraca Timbangan Emas',
      ar: 'ميزان الذهب الدقيق',
    },
    ruleHint: {
      id: '4 guci (A–D) menyimpan bobot unik 1–6 dirham. Timbang di piringan Kiri vs Kanan, lalu pecahkan bobot pastinya!',
      en: '4 jars (A–D) hold unique weights 1–6 dirhams. Compare Left vs Right pans, then declare the exact weights!',
      jv: '4 guci (A–D) ngemot bobot unik 1–6 dirham. Timbang ing piringan Kiwa lan Tengen, banjur tebak bobote!',
      su: '4 guci (A–D) nyimpen beurat unik 1–6 dirham. Timbang dina piringan Kénca sareng Katuhu, lajeng teguh beuratna!',
      ar: 'تحتوي 4 جرار (A–D) على أوزان فريدة (1–6 دراهم). قارن بين الكفتين ثم اكتشف الأوزان الدقيقة!',
    },
  },
  'jembatan-lima-bahasa': {
    register: 'refined',
    title: {
      id: 'Jembatan 5 Bahasa',
      en: 'Five-Tongue Word Bridge',
      jv: 'Kreteg 5 Basa',
      su: 'Sasak 5 Basa',
      ar: 'جسر اللغات الخمس',
    },
    ruleHint: {
      id: 'Cocokkan kata budaya dari bahasa lain ke padanan yang tepat dalam bahasa pilihan Anda saat ini!',
      en: 'Match cultural words from another tongue to their exact meaning in your currently selected language!',
      jv: 'Cocokaken tembung budaya saking basa sanès dhateng tegesipun ingkang trep ing basa pilihan panjenengan!',
      su: 'Cocogkeun kecap budaya tina basa séjén kana harti anu leres dina basa pilihan salira ayeuna!',
      ar: 'طابق الكلمة الثقافية من لغة أخرى مع معناها الصحيح في لغتك المختارة حالياً!',
    },
  },
  'pola-gamelan-oud': {
    register: 'casual',
    title: {
      id: 'Pola Gamelan & Oud',
      en: 'Gamelan & Oud Echoes',
      jv: 'Pola Gamelan & Oud',
      su: 'Pola Gamelan & Oud',
      ar: 'أصداء الغاميلان والعود',
    },
    ruleHint: {
      id: 'Dengarkan & ingat urutan nada Gamelan–Oud yang menyala, lalu ulangi urutannya dengan tepat!',
      en: 'Listen & watch the Gamelan–Oud melody sequence light up, then replay the exact notes in order!',
      jv: 'Rungokna lan eling-eling urutan swara Gamelan–Oud sing murub, banjur pencet urutane sing pas!',
      su: 'Dangukeun jeung ingetkeun runtuyan nada Gamelan–Oud nu hurung, tuluy pencét deui sing pas!',
      ar: 'استمع وراقب تسلسل أنغام الغاميلان والعود المضيء، ثم أعد عزفه بالترتيب الصحيح!',
    },
  },
  'bandar-rempah-kopi': {
    register: 'refined',
    title: {
      id: 'Bandar Rempah & Kopi',
      en: 'Harbor Bazaar Tycoon',
      jv: 'Bandar Rempah & Kopi',
      su: 'Bandar Rempah & Kopi',
      ar: 'ميناء التوابل والقهوة',
    },
    ruleHint: {
      id: 'Kelola dirham & kargo Kopi, Kurma, Cengkeh, dan Sutra selama 6 musim monsun. Beli murah, jual saat puncak!',
      en: 'Manage dirhams & cargo of Coffee, Dates, Cloves, and Silk across 6 monsoon seasons. Buy low, sell high!',
      jv: 'Kelola dirham lan kargo Kopi, Kurma, Cengkèh, lan Sutra salaminipun 6 mangsa. Tumbas mirah, sade nalika awis!',
      su: 'Atur dirham sareng kargo Kopi, Kurma, Cengkéh, sareng Sutra salami 6 usum. Mésér mirah, ical nalika awis!',
      ar: 'أدر الدراهم وبضائع القهوة والتمر والقرنفل والحرير عبر 6 مواسم تجارية. اشترِ بسعر منخفض وبِع عند الذروة!',
    },
  },
  'hikayat-dua-samudra': {
    register: 'refined',
    title: {
      id: 'Hikayat Dua Samudra',
      en: 'Chronicles of Two Seas',
      jv: 'Hikayat Kalih Samodra',
      su: 'Hikayat Dua Samudra',
      ar: 'حكاية البحرين',
    },
    ruleHint: {
      id: 'Pimpin pelayaran & diplomasi lintas samudra selama 4 babak. Seimbangkan 4 pilar negeri sambil meraih Kehormatan Utusan.',
      en: 'Guide cross-sea voyages & diplomacy across 4 chapters. Balance all 4 realm pillars while earning Envoy Honor.',
      jv: 'Pimpin pelayaran lan diplomasi kalih samodra salaminipun 4 babak. Jagi 4 pilar nagari lan raih Pakurmatan Utusan.',
      su: 'Pimpin palayaran sareng diplomasi dua samudra salami 4 babak. Jagi 4 pilar nagara bari ngahontal Kahormatan Utusan.',
      ar: 'قُد رحلة الدبلوماسية عبر البحرين في 4 فصول. وازن بين ركائز المملكة الأربع واجمع شرف المبعوث.',
    },
  },
  ...CULTURAL_WAVE2_COPY,
};

// ============================================================================
// 1. BINTANG ILMU & FALAK — 8 Curated 5-Language Questions
// ============================================================================
export interface FalakQuestion {
  id: string;
  prompt: FiveLangText;
  options: Record<GameLanguage, [string, string, string, string]>;
  answerIdx: number;
}

export const FALAK_QUIZ_BANK: FalakQuestion[] = [
  {
    id: 'astrolabe',
    prompt: {
      id: 'Instrumen astronomi klasik yang dipakai pelaut Arab & Nusantara untuk mengukur tinggi bintang adalah...',
      en: 'Which classical astronomical instrument helped Arab & maritime navigators measure star altitude?',
      jv: 'Piranti astronomi klasik ingkang dipun-ginakaken pelaut Arab lan Nusantara kangge ngukur inggilipun lintang inggih punika...',
      su: 'Alat astronomi klasik anu dianggo ku palaut Arab sareng Nusantara pikeun ngukur jangkungna béntang nyaéta...',
      ar: 'ما هي الأداة الفلكية الكلاسيكية التي استخدمها البحارة العرب لقياس ارتفاع النجوم؟',
    },
    options: {
      id: ['Astrolab', 'Barometer', 'Seismograf', 'Higrometer'],
      en: ['Astrolabe', 'Barometer', 'Seismograph', 'Hygrometer'],
      jv: ['Astrolab', 'Barometer', 'Seismograf', 'Higrometer'],
      su: ['Astrolab', 'Barométer', 'Séismograf', 'Higrométer'],
      ar: ['الأسطرلاب', 'البارومتر', 'السيزموغراف', 'الهيغرومتر'],
    },
    answerIdx: 0,
  },
  {
    id: 'algebra',
    prompt: {
      id: 'Istilah "Aljabar" berasal dari kitab matematika karya ilmuwan besar abad ke-9 bernama...',
      en: 'The word "Algebra" comes from a landmark 9th-century treatise written by which scholar?',
      jv: 'Tembung "Aljabar" asalipun saking kitab matématika seratanipun ilmuwan ageng abad kaping-9 inggih punika...',
      su: 'Kecap "Aljabar" asalna tina kitab matématika karya élmuwan ageung abad ka-9 anu namina...',
      ar: 'يعود مصطلح "الجبر" إلى كتاب الرياضيات الشهير الذي ألفه العالم الكبير في القرن التاسع...',
    },
    options: {
      id: ['Al-Khwarizmi', 'Ibnu Battuta', 'Al-Idrisi', 'Ibnu Khaldun'],
      en: ['Al-Khwarizmi', 'Ibn Battuta', 'Al-Idrisi', 'Ibn Khaldun'],
      jv: ['Al-Khwarizmi', 'Ibnu Battuta', 'Al-Idrisi', 'Ibnu Khaldun'],
      su: ['Al-Khwarizmi', 'Ibnu Battuta', 'Al-Idrisi', 'Ibnu Khaldun'],
      ar: ['الخوارزمي', 'ابن بطوطة', 'الإدريسي', 'ابن خلدون'],
    },
    answerIdx: 0,
  },
  {
    id: 'monsoon',
    prompt: {
      id: 'Kata "Monsun" (angin musim pelayaran Jalur Rempah) berasal dari bahasa Arab "Mawsim" yang artinya...',
      en: 'The word "Monsoon" (key to Spice Route sailing) comes from the Arabic "Mawsim", meaning...',
      jv: 'Tembung "Monsun" (angin mangsa pelayaran Rempah) asalipun saking basa Arab "Mawsim" ingkang tegesipun...',
      su: 'Kecap "Monsun" (angin usum palayaran Rempah) asalna tina basa Arab "Mawsim" anu hartosna...',
      ar: 'تأتي كلمة "مونسون" (الرياح الموسمية في طريق التوابل) من الكلمة العربية "موسم" وتعني...',
    },
    options: {
      id: ['Musim', 'Ombak', 'Kompas', 'Bintang'],
      en: ['Season', 'Wave', 'Compass', 'Star'],
      jv: ['Mangsa / Musim', 'Ombak', 'Kompas', 'Lintang'],
      su: ['Usum', 'Ombak', 'Kompas', 'Béntang'],
      ar: ['الفصل أو الموسم', 'الموجة', 'البوصلة', 'النجم'],
    },
    answerIdx: 0,
  },
  {
    id: 'maluku-spices',
    prompt: {
      id: 'Kepulauan manakah di Nusantara yang sejak lama dijuluki "Kepulauan Rempah" penghasil cengkeh & pala asli?',
      en: 'Which Indonesian archipelago was historically famed as the "Spice Islands" native to cloves and nutmeg?',
      jv: 'Kapuloan pundi ing Nusantara ingkang kawentar minangka "Kapuloan Rempah" pangasil cengkèh lan pala asli?',
      su: 'Kapuloan mana di Nusantara anu kawéntar salaku "Kapuloan Rempah" panghasil cengkéh sareng pala asli?',
      ar: 'أي أرخبيل في نوسانتارا اشتهر تاريخياً باسم "جزر التوابل" كموطن أصلي للقرنفل وجوزة الطيب؟',
    },
    options: {
      id: ['Maluku', 'Riau', 'Nusa Tenggara', 'Bangka'],
      en: ['Maluku', 'Riau', 'Lesser Sunda', 'Bangka'],
      jv: ['Maluku', 'Riau', 'Nusa Tenggara', 'Bangka'],
      su: ['Maluku', 'Riau', 'Nusa Tenggara', 'Bangka'],
      ar: ['جزر الملوك (مالوكو)', 'رياو', 'نوسا تينغارا', 'بانغكا'],
    },
    answerIdx: 0,
  },
  {
    id: 'hilal-phase',
    prompt: {
      id: 'Dalam ilmu falak, penampakan sabit bulan pertama yang sangat tipis setelah konjungsi disebut...',
      en: 'In lunar astronomy (Ilm al-Falak), the very first thin crescent visible after conjunction is called...',
      jv: 'Ing ilmu falak, wujud wulan sabit kapisan ingkang tipis sasampunipun konjungsi kasebat...',
      su: 'Dina élmu falak, wangun bulan sabit munggaran anu ipis sabada konjungsi disebut...',
      ar: 'في علم الفلك، يُطلق على أول ظهور رقيق جداً للقمر بعد الاقتران اسم...',
    },
    options: {
      id: ['Hilal', 'Purnama', 'Gerhana', 'Apogee'],
      en: ['Hilal (New Crescent)', 'Full Moon', 'Eclipse', 'Apogee'],
      jv: ['Hilal', 'Purnama', 'Grahana', 'Apogee'],
      su: ['Hilal', 'Purnama', 'Samagaha', 'Apogee'],
      ar: ['الهلال', 'البدر', 'الخسوف', 'الأوج'],
    },
    answerIdx: 0,
  },
  {
    id: 'pinisi',
    prompt: {
      id: 'Perahu layar tradisional dua tiang kebanggaan pelaut Sulawesi Selatan yang diakui UNESCO bernama...',
      en: 'What is the UNESCO-recognized traditional two-masted sailing vessel crafted in South Sulawesi?',
      jv: 'Prau layar tradhisional kalih tiyang saking Sulawesi Kidul ingkang dipun-akoni UNESCO kasebat...',
      su: 'Parahu layar tradisional dua tihang ti Sulawesi Kidul anu diakui ku UNESCO namina...',
      ar: 'ما اسم السفينة الشراعية التقليدية ذات الصاريين من سولاوسي الجنوبية المعترف بها في اليونسكو؟',
    },
    options: {
      id: ['Pinisi', 'Gondola', 'Trireme', 'Sampan Kecil'],
      en: ['Pinisi', 'Gondola', 'Trireme', 'Small Skiff'],
      jv: ['Pinisi', 'Gondola', 'Trireme', 'Sampan Alit'],
      su: ['Pinisi', 'Gondola', 'Trirém', 'Sampan Alit'],
      ar: ['سفينة بينيسي', 'غوندولا', 'ثلاثية المجاديف', 'قارب صغير'],
    },
    answerIdx: 0,
  },
  {
    id: 'optics',
    prompt: {
      id: 'Bapak Ilmu Optik modern penulis "Kitab al-Manazir" yang merintis eksperimen kamera obscura adalah...',
      en: 'Who authored the "Book of Optics" (Kitab al-Manazir) and pioneered camera obscura experiments?',
      jv: 'Bapak Ilmu Optik modhèrn panyerat "Kitab al-Manazir" ingkang ngrintis kaméra obscura inggih punika...',
      su: 'Bapa Élmu Optik modéren pangarang "Kitab al-Manazir" anu naratas kaméra obscura nyaéta...',
      ar: 'مؤسس علم البصريات الحديث ومؤلف "كتاب المناظر" ورائد تجارب القمرة المظلمة هو...',
    },
    options: {
      id: ['Ibnu al-Haytham', 'Al-Farabi', 'Al-Kindi', 'Jabir bin Hayyan'],
      en: ['Ibn al-Haytham', 'Al-Farabi', 'Al-Kindi', 'Jabir ibn Hayyan'],
      jv: ['Ibnu al-Haytham', 'Al-Farabi', 'Al-Kindi', 'Jabir bin Hayyan'],
      su: ['Ibnu al-Haytham', 'Al-Farabi', 'Al-Kindi', 'Jabir bin Hayyan'],
      ar: ['ابن الهيثم', 'الفارابي', 'الكندي', 'جابر بن حيان'],
    },
    answerIdx: 0,
  },
  {
    id: 'borobudur-calendar',
    prompt: {
      id: 'Rasi bintang selatan yang membantu pelaut Nusantara kuno menentukan arah selatan di malam hari adalah...',
      en: 'Which southern constellation helped ancient Nusantara sailors find due south at night?',
      jv: 'Rasi lintang kidul ingkang mbiyantu pelaut Nusantara kuna nemtokaken arah kidul ing wayah dalu inggih punika...',
      su: 'Rasi béntang kidul anu ngabantosan palaut Nusantara kuno nangtukeun arah kidul wengi-wengi nyaéta...',
      ar: 'أي كوكبة نجمية جنوبية ساعدت بحارة نوسانتارا القدماء في تحديد اتجاه الجنوب ليلاً؟',
    },
    options: {
      id: ['Crux (Gubuk Penceng)', 'Ursa Major', 'Cassiopeia', 'Draco'],
      en: ['Crux (Southern Cross)', 'Ursa Major', 'Cassiopeia', 'Draco'],
      jv: ['Gubuk Pèncèng (Crux)', 'Ursa Major', 'Cassiopeia', 'Draco'],
      su: ['Crux (Béntang Kidul)', 'Ursa Major', 'Cassiopeia', 'Draco'],
      ar: ['صليب الجنوب (كروكس)', 'الدب الأكبر', 'ذات الكرسي', 'التنين'],
    },
    answerIdx: 0,
  },
];

// ============================================================================
// 2. JEMBATAN 5 BAHASA — 16 Cross-Cultural Vocabulary Bridges
// ============================================================================
export interface FiveTongueWord {
  id: string;
  words: FiveLangText;
  category: 'nature' | 'trade' | 'culture';
}

export const FIVE_TONGUE_WORD_BANK: FiveTongueWord[] = [
  { id: 'sun', category: 'nature', words: { id: 'Matahari', en: 'Sun', jv: 'Srengéngé', su: 'Panonpoé', ar: 'الشمس' } },
  { id: 'moon', category: 'nature', words: { id: 'Bulan', en: 'Moon', jv: 'Rembulan', su: 'Bulan', ar: 'القمر' } },
  { id: 'star', category: 'nature', words: { id: 'Bintang', en: 'Star', jv: 'Lintang', su: 'Béntang', ar: 'النجم' } },
  { id: 'sea', category: 'nature', words: { id: 'Laut', en: 'Sea', jv: 'Segara', su: 'Laut', ar: 'البحر' } },
  { id: 'water', category: 'nature', words: { id: 'Air', en: 'Water', jv: 'Banyu', su: 'Cai', ar: 'الماء' } },
  { id: 'wind', category: 'nature', words: { id: 'Angin', en: 'Wind', jv: 'Bayu', su: 'Angin', ar: 'الرياح' } },
  { id: 'light', category: 'nature', words: { id: 'Cahaya', en: 'Light', jv: 'Pepadhang', su: 'Cahaya', ar: 'النور' } },
  { id: 'coffee', category: 'trade', words: { id: 'Kopi', en: 'Coffee', jv: 'Kopi', su: 'Kopi', ar: 'القهوة' } },
  { id: 'spice', category: 'trade', words: { id: 'Rempah', en: 'Spice', jv: 'Bumbu Rempah', su: 'Bungbu Rempah', ar: 'التوابل' } },
  { id: 'gold', category: 'trade', words: { id: 'Emas', en: 'Gold', jv: 'Kencana', su: 'Emas', ar: 'الذهب' } },
  { id: 'boat', category: 'trade', words: { id: 'Perahu', en: 'Boat', jv: 'Prau', su: 'Parahu', ar: 'القارب' } },
  { id: 'market', category: 'trade', words: { id: 'Pasar', en: 'Market', jv: 'Peken', su: 'Pasar', ar: 'السوق' } },
  { id: 'peace', category: 'culture', words: { id: 'Damai', en: 'Peace', jv: 'Tentrem', su: 'Tingtrim', ar: 'السلام' } },
  { id: 'knowledge', category: 'culture', words: { id: 'Ilmu', en: 'Knowledge', jv: 'Kawruh', su: 'Élmu', ar: 'العلم' } },
  { id: 'friend', category: 'culture', words: { id: 'Sahabat', en: 'Friend', jv: 'Mitra', su: 'Réréncangan', ar: 'الصديق' } },
  { id: 'heart', category: 'culture', words: { id: 'Hati', en: 'Heart', jv: 'Manah', su: 'Manah', ar: 'القلب' } },
];

// ============================================================================
// 3. HIKAYAT DUA SAMUDRA — 4 Branching Diplomatic Chapters (5 Languages)
// ============================================================================
export interface ChronicleChoice {
  label: FiveLangText;
  wisdom: number;
  prosperity: number;
  harmony: number;
  courage: number;
  honor: number;
}

export interface ChronicleChapter {
  id: string;
  title: FiveLangText;
  dilemma: FiveLangText;
  choices: [ChronicleChoice, ChronicleChoice, ChronicleChoice];
}

export const TWO_SEAS_CHRONICLES: ChronicleChapter[] = [
  {
    id: 'monsoon-envoy',
    title: {
      id: 'Babak I · Kafilah Angin Barat',
      en: 'Chapter I · Envoys of the West Wind',
      jv: 'Babak I · Utusan Angin Kilèn',
      su: 'Babak I · Utusan Angin Kulon',
      ar: 'الفصل الأول · قافلة الرياح الغربية',
    },
    dilemma: {
      id: 'Armada dagang dari Teluk tiba membawa peta bintang dan kurma, memohon hak berlabuh bebas pajak di pelabuhan rempah.',
      en: 'A merchant fleet arrives from the Gulf bearing star charts and dates, requesting duty-free anchorage at the spice harbor.',
      jv: 'Armada dagang saking Teluk rawuh mbekta peta lintang lan kurma, nyuwun idin labuh tanpa pajeg ing pelabuhan rempah.',
      su: 'Armada dagang ti Teluk sumping mawa peta béntang sareng kurma, nyuhunkeun widi balabuh tanpa pajeg di palabuhan rempah.',
      ar: 'وصل أسطول تجاري من الخليج يحمل خرائط النجوم والتمور، طالباً حق الرسو المعفى من الرسوم في ميناء التوابل.',
    },
    choices: [
      {
        label: {
          id: 'Tukar bebas pajak dengan salinan peta falak',
          en: 'Grant duty-free docking in exchange for star charts',
          jv: 'Paring idin bebas pajeg kanthi ijol salinan peta falak',
          su: 'Paparin widi bébas pajeg ku silih tukeur salinan peta falak',
          ar: 'منح الإعفاء مقابل نسخ خرائط الفلك والملاحة',
        },
        wisdom: 14,
        prosperity: 8,
        harmony: 8,
        courage: 0,
        honor: 45,
      },
      {
        label: {
          id: 'Tetapkan tarif adil & bangun pasar bersama',
          en: 'Set a fair tariff and build a shared bazaar',
          jv: 'Tetepaken pajeg adil lan bangun peken sesarengan',
          su: 'Tangtukeun tarif adil sareng ngawangun pasar babarengan',
          ar: 'فرض تعرفة عادلة وبناء سوق مشترك للجميع',
        },
        wisdom: 4,
        prosperity: 16,
        harmony: 10,
        courage: 2,
        honor: 40,
      },
      {
        label: {
          id: 'Ajak berlomba berlayar mengawal selat',
          en: 'Invite them into a joint strait patrol alliance',
          jv: 'Ajak nyawiji njagi keamanan selat sesarengan',
          su: 'Ajak ngahiji ngajaga kaamanan selat babarengan',
          ar: 'دعوتهم لتحالف مشترك لحراسة المضيق البحري',
        },
        wisdom: 2,
        prosperity: 4,
        harmony: 6,
        courage: 16,
        honor: 50,
      },
    ],
  },
  {
    id: 'library-lighthouse',
    title: {
      id: 'Babak II · Mercusuar & Balai Pustaka',
      en: 'Chapter II · The Lighthouse & Scriptorium',
      jv: 'Babak II · Mercusuar & Balai Pustaka',
      su: 'Babak II · Mercusuar & Balé Pustaka',
      ar: 'الفصل الثاني · المنارة ودار الحكمة',
    },
    dilemma: {
      id: 'Kas bandar melimpah! Para cendekiawan mengusulkan Balai Terjemahan 5 Bahasa, sementara nakhoda meminta mercusuar karang.',
      en: 'The harbor treasury overflows! Scholars propose a Five-Tongue Translation Hall, while captains urge a reef lighthouse.',
      jv: 'Kas bandar kathah! Para pujangga ngusulaken Balai Terjemahan 5 Basa, dene para nakhoda nyuwun mercusuar karang.',
      su: 'Kas bandar limpas! Para cendekia ngusulkeun Balé Tarjamah 5 Basa, ari para nakhoda nyuhunkeun mercusuar karang.',
      ar: 'امتلأت خزينة الميناء! يقترح العلماء إنشاء دار للترجمة بخمس لغات، بينما يطلب القباطنة منارة للشعاب.',
    },
    choices: [
      {
        label: {
          id: 'Dirikan Balai Terjemahan & Observatorium',
          en: 'Found the Translation Hall & Observatory',
          jv: 'Ngadegaken Balai Terjemahan lan Observatorium',
          su: 'Ngadegkeun Balé Tarjamah sareng Obsérvatorium',
          ar: 'تأسيس دار الترجمة والمرصد الفلكي',
        },
        wisdom: 18,
        prosperity: 4,
        harmony: 10,
        courage: 0,
        honor: 50,
      },
      {
        label: {
          id: 'Bangun Mercusuar Lentera Perak di tanjung',
          en: 'Build the Silver Lantern Lighthouse on the cape',
          jv: 'Bangun Mercusuar Lentera Pérak ing tanjung',
          su: 'Ngawangun Mercusuar Lantéra Pérak di tanjung',
          ar: 'بناء منارة الفانوس الفضي على رأس الخليج',
        },
        wisdom: 6,
        prosperity: 12,
        harmony: 4,
        courage: 12,
        honor: 45,
      },
      {
        label: {
          id: 'Bagikan hibah dermaga bagi nelayan & perajin',
          en: 'Distribute dock grants to fishers and artisans',
          jv: 'Paring bantuan dermaga kangge warigaluh lan perajin',
          su: 'Bagikeun bantuan darmaga pikeun pamayang sareng pangrajin',
          ar: 'توزيع منح الرصيف على الصيادين والحرفيين',
        },
        wisdom: 2,
        prosperity: 10,
        harmony: 18,
        courage: 4,
        honor: 42,
      },
    ],
  },
  {
    id: 'storm-spice-ship',
    title: {
      id: 'Babak III · Badai di Selat Rempah',
      en: 'Chapter III · Tempest in the Spice Strait',
      jv: 'Babak III · Prahara ing Selat Rempah',
      su: 'Babak III · Prahara di Selat Rempah',
      ar: 'الفصل الثالث · عاصفة مضيق التوابل',
    },
    dilemma: {
      id: 'Topan malam menghantam dua kapal kargo dekat karang tajam. Hanya ada waktu singkat sebelum fajar menyingsing.',
      en: 'A midnight squall strikes two cargo vessels near sharp reefs. Only moments remain before dawn breaks.',
      jv: 'Prahara dalu nempuh kalih kapal kargo cedhak karang. Wekdalipun cekak sanget sadèrèngipun bangun énjing.',
      su: 'Prahara wengi narajang dua kapal kargo caket karang. Waktosna singget pisan sateuacan subuh.',
      ar: 'ضربت عاصفة ليلية سفينتي شحن قرب الشعاب الحادة، ولم يتبق سوى وقت قصير قبل بزوغ الفجر.',
    },
    choices: [
      {
        label: {
          id: 'Pimpin langsung armada pinisi penyelamat',
          en: 'Personally lead the Pinisi rescue flotilla',
          jv: 'Pimpin langsung armada pinisi panulung',
          su: 'Pimpin langsung armada pinisi panulung',
          ar: 'قيادة أسطول الإنقاذ الشراعي شخصياً',
        },
        wisdom: 4,
        prosperity: 2,
        harmony: 12,
        courage: 18,
        honor: 55,
      },
      {
        label: {
          id: 'Nyalakan rantai lentera pantai & pandu navigasi',
          en: 'Light a coastal lantern chain and guide them in',
          jv: 'Urubaken rante lentera pasisir lan pandu pelayaran',
          su: 'Hurungkeun ranté lantéra basisir sareng pituduh arah',
          ar: 'إشعال سلسلة فوانيس الساحل وإرشاد السفن',
        },
        wisdom: 14,
        prosperity: 8,
        harmony: 10,
        courage: 6,
        honor: 46,
      },
      {
        label: {
          id: 'Buka gudang cadangan bagi kru & ganti rugi kargo',
          en: 'Open reserve granaries and insure lost cargo',
          jv: 'Bikak gudhang cadhangan kangge awak kapal lan kargo',
          su: 'Buka gudang cadangan pikeun awak kapal sareng kargo',
          ar: 'فتح المخازن الاحتياطية وتعويض البحارة',
        },
        wisdom: 4,
        prosperity: 14,
        harmony: 14,
        courage: 2,
        honor: 44,
      },
    ],
  },
  {
    id: 'grand-treaty',
    title: {
      id: 'Babak IV · Piagam Dua Samudra',
      en: 'Chapter IV · Charter of Two Seas',
      jv: 'Babak IV · Piagam Kalih Samodra',
      su: 'Babak IV · Piagam Dua Samudra',
      ar: 'الفصل الرابع · ميثاق البحرين',
    },
    dilemma: {
      id: 'Para duta berkumpul menandatangani Piagam Abadi. Warisan utama apa yang akan diukir di prasasti emas pelabuhan?',
      en: 'Envoys gather to seal the Eternal Charter. What enduring legacy shall be engraved upon the harbor’s golden stele?',
      jv: 'Para utusan makempal ngesahaken Piagam Langgeng. Warisan utama punapa ingkang badhé dipun-ukir ing prasasti emas?',
      su: 'Para utusan kempel ngasahkeun Piagam Abadi. Warisan utama naon anu badé diukir dina prasasti emas palabuhan?',
      ar: 'اجتمع المبعوثون لتوقيع الميثاق الدائم. ما الإرث الأسمى الذي سيُنقش على اللوح الذهبي للميناء؟',
    },
    choices: [
      {
        label: {
          id: 'Piagam Ilmu & Persaudaraan Lima Bahasa',
          en: 'Charter of Knowledge & Five-Tongue Fellowship',
          jv: 'Piagam Kawruh lan Paseduluran Gangsal Basa',
          su: 'Piagam Élmu sareng Duduluran Lima Basa',
          ar: 'ميثاق العلم وأخوة اللغات الخمس',
        },
        wisdom: 16,
        prosperity: 8,
        harmony: 16,
        courage: 6,
        honor: 58,
      },
      {
        label: {
          id: 'Piagam Jalur Rempah Makmur & Terbuka',
          en: 'Charter of Open & Prosperous Spice Lanes',
          jv: 'Piagam Jalur Rempah Makmur lan Kabikak',
          su: 'Piagam Jalur Rempah Ma’mur sareng Kabuka',
          ar: 'ميثاق طرق التوابل المزدهرة والمفتوحة',
        },
        wisdom: 8,
        prosperity: 18,
        harmony: 10,
        courage: 8,
        honor: 54,
      },
      {
        label: {
          id: 'Piagam Penjaga Samudra yang Berani',
          en: 'Charter of the Fearless Ocean Guardians',
          jv: 'Piagam Panjagi Samodra ingkang Tatag',
          su: 'Piagam Panjaga Samudra anu Wani',
          ar: 'ميثاق حراس البحار الشجعان',
        },
        wisdom: 6,
        prosperity: 8,
        harmony: 10,
        courage: 18,
        honor: 56,
      },
    ],
  },
];
