/**
 * Unified 5-Language In-Game Localization Dictionary for ALL 96 Built-in VZ Games
 * Languages: Indonesian (id), English (en), Javanese (jv), Sundanese (su), Arabic (ar)
 *
 * Note: The main portal website outside /play/* remains bilingual (id | en).
 * Inside any built-in game arena, all 96 built-in games support all 5 languages + RTL for Arabic.
 */
import type { BuiltinGameKey, GameLanguage } from '../types/games';
import { CULTURAL_GAME_COPY, type CulturalGameKey } from './culturalGamesI18n';

export type FiveLangMap = Record<GameLanguage, string>;

export interface BuiltinGameI18nEntry {
  title: FiveLangMap;
  hint: FiveLangMap;
}

const NON_CULTURAL_GAME_I18N: Record<Exclude<BuiltinGameKey, CulturalGameKey>, BuiltinGameI18nEntry> = {
  'kata-nusantara': {
    title: {
      id: 'Kata Nusantara',
      en: 'Archipelago Wordle',
      jv: 'Tembung Nusantara',
      su: 'Kecap Nusantara',
      ar: 'كلمات الأرخبيل',
    },
    hint: {
      id: 'Tebak kata rahasia 5 huruf dalam 6 percobaan.',
      en: 'Guess the secret 5-letter word in 6 attempts.',
      jv: 'Bedheken tembung rahasia 5 aksara sajeroning 6 coba.',
      su: 'Tebak kecap rusiah 5 hurup dina 6 kali nyoba.',
      ar: 'خمّن الكلمة السرية من 5 أحرف خلال 6 محاولات.',
    },
  },
  'cari-kata': {
    title: {
      id: 'Cari Kata Santai',
      en: 'Relaxed Word Search',
      jv: 'Golek Tembung Santai',
      su: 'Milarian Kecap Santai',
      ar: 'البحث الهادئ عن الكلمات',
    },
    hint: {
      id: 'Temukan kata tersembunyi di papan huruf besar yang ramah mata.',
      en: 'Find hidden words on a large, eye-friendly letter grid.',
      jv: 'Temokake tembung sing ndhelik ing papan aksara gedhe.',
      su: 'Panggihan kecap anu nyumput dina papan hurup badag.',
      ar: 'اعثر على الكلمات المخفية في شبكة أحرف كبيرة مريحة للعين.',
    },
  },
  'taktik-2048': {
    title: {
      id: 'Taktik 2048',
      en: 'Tactics 2048',
      jv: 'Taktik 2048',
      su: 'Taktik 2048',
      ar: 'تكتيك 2048',
    },
    hint: {
      id: 'Geser dan gabungkan ubin angka kembar hingga mencapai 2048.',
      en: 'Slide and merge matching number tiles to reach 2048.',
      jv: 'Geser lan gabungke ubin angka kembar nganti tekan 2048.',
      su: 'Gésér sarta gabungkeun ubin angka sarua nepi ka 2048.',
      ar: 'حرّك وادمج البلاطات المتطابقة للوصول إلى 2048.',
    },
  },
  'neon-orbit': {
    title: {
      id: 'Orbit Refleks',
      en: 'Orbit Reflex',
      jv: 'Orbit Refleks',
      su: 'Orbit Réfléks',
      ar: 'مدار سرعة البديهة',
    },
    hint: {
      id: 'Tangkap orb energi biru dan hindari meteor merah di orbit.',
      en: 'Catch blue energy orbs and dodge red meteors in orbit.',
      jv: 'Tangkep orb energi biru lan endhani meteor abang.',
      su: 'Téwak orb énérgi biru sarta singkahan météor beureum.',
      ar: 'التقط كرات الطاقة الزرقاء وتفادَ النيازك الحمراء.',
    },
  },
  'sudoku-klasik': {
    title: {
      id: 'Sudoku Klasik',
      en: 'Classic Sudoku',
      jv: 'Sudoku Klasik',
      su: 'Sudoku Klasik',
      ar: 'سودوكو كلاسيكي',
    },
    hint: {
      id: 'Isi angka 1–9 tanpa berulang di tiap baris, kolom, dan kotak 3×3.',
      en: 'Fill digits 1–9 without repeats in every row, column, and 3×3 box.',
      jv: 'Isi angka 1–9 tanpa mbaleni ing saben larik, kolom, lan kothak 3×3.',
      su: 'Eusian angka 1–9 tanpa diulang dina unggal baris, kolom, jeung kotak 3×3.',
      ar: 'املأ الأرقام من 1 إلى 9 دون تكرار في كل صف وعمود ومربع 3×3.',
    },
  },
  'sandi-memori': {
    title: {
      id: 'Sandi Memori',
      en: 'Memory Sequence',
      jv: 'Sandi Memori',
      su: 'Sandi Mémori',
      ar: 'شفرة الذاكرة',
    },
    hint: {
      id: 'Hafalkan urutan warna menyala lalu ulangi polanya dengan tepat.',
      en: 'Memorize the glowing color sequence and repeat the pattern accurately.',
      jv: 'Apalke urutan werna sing murub banjur baleni polane kanthi pas.',
      su: 'Apalkeun runtuyan warna nu hurung tuluy ulangan polana kalawan pas.',
      ar: 'احفظ تسلسل الألوان المضيئة وكرّر النمط بدقة.',
    },
  },
  'ranjau-logika': {
    title: {
      id: 'Ranjau Logika',
      en: 'Logic Minesweeper',
      jv: 'Ranjau Logika',
      su: 'Ranjau Logika',
      ar: 'كاسحة الألغام المنطقية',
    },
    hint: {
      id: 'Buka kotak aman menggunakan petunjuk angka dan tandai ranjau.',
      en: 'Reveal safe tiles using number clues and flag hidden mines.',
      jv: 'Bukak kothak aman nganggo pituduh angka lan tandhani ranjau.',
      su: 'Buka kotak aman maké pituduh angka sarta tandaan ranjau.',
      ar: 'اكشف المربعات الآمنة بالأرقام وحدد الألغام بالأعلام.',
    },
  },
  'reversi-duel': {
    title: {
      id: 'Reversi Duel',
      en: 'Reversi Duel',
      jv: 'Duel Reversi',
      su: 'Duél Révérsi',
      ar: 'مبارزة ريفيرسي',
    },
    hint: {
      id: 'Apit keping lawan untuk membaliknya menjadi warna Anda.',
      en: 'Flank opponent discs to flip them into your color.',
      jv: 'Jepit keping lawan supaya malik dadi wernamu.',
      su: 'Jepit keping lawan sangkan malik jadi warna anjeun.',
      ar: 'حاصر أقراص الخصم لقلبها إلى لونك.',
    },
  },
  'catur-mini': {
    title: {
      id: 'Catur Mini 6×6',
      en: 'Mini Chess 6×6',
      jv: 'Catur Mini 6×6',
      su: 'Catur Mini 6×6',
      ar: 'شطرنج مصغّر 6×6',
    },
    hint: {
      id: 'Duel catur taktis cepat 6×6 melawan bot atau teman.',
      en: 'Fast 6×6 tactical chess match against AI bot or a friend.',
      jv: 'Duel catur taktis cepet 6×6 nglawan bot utawa kanca.',
      su: 'Duél catur taktis gancang 6×6 ngalawan bot atawa babaturan.',
      ar: 'مباراة شطرنج تكتيكية سريعة 6×6 ضد البوت أو صديق.',
    },
  },
  'nonogram-piksel': {
    title: {
      id: 'Nonogram Piksel',
      en: 'Pixel Nonogram',
      jv: 'Nonogram Piksel',
      su: 'Nonogram Piksel',
      ar: 'نونوغرام البكسل',
    },
    hint: {
      id: 'Warnai kotak sesuai petunjuk angka baris dan kolom untuk membentuk gambar.',
      en: 'Fill grid cells using row and column clues to reveal pixel art.',
      jv: 'Wernani kothak miturut angka larik lan kolom nganti dadi gambar.',
      su: 'Warnaan kotak nurutkeun angka baris jeung kolom nepi ka jadi gambar.',
      ar: 'لوّن المربعات وفق أرقام الصفوف والأعمدة لكشف الرسم.',
    },
  },
  'hitung-cepat': {
    title: {
      id: 'Hitung Cepat',
      en: 'Quick Math Sprint',
      jv: 'Itung Cepet',
      su: 'Itung Gancang',
      ar: 'الحساب السريع',
    },
    hint: {
      id: 'Jawab soal aritmetika cepat untuk membangun kombo skor.',
      en: 'Solve quick arithmetic problems to build a score streak.',
      jv: 'Wangsulana soal itungan cepet kanggo mbangun kombo skor.',
      su: 'Jawab soal itungan gancang pikeun ngawangun kombo skor.',
      ar: 'أجب عن المسائل الحسابية السريعة لبناء سلسلة نقاط.',
    },
  },
  'solitaire-santai': {
    title: {
      id: 'Solitaire Santai',
      en: 'Relaxed Solitaire',
      jv: 'Solitaire Santai',
      su: 'Solitaire Santai',
      ar: 'سوليتير هادئ',
    },
    hint: {
      id: 'Susun kartu dari As ke Raja per jenis pada tumpukan fondasi.',
      en: 'Stack cards from Ace to King by suit onto the foundations.',
      jv: 'Tata kertu saka As nganti Raja miturut jinis ing tumpukan dhasar.',
      su: 'Susun kartu ti As nepi ka Raja nurutkeun jenisna dina pondasi.',
      ar: 'رتّب البطاقات من الآس إلى الملك حسب النوع.',
    },
  },
  'kuis-nusantara': {
    title: {
      id: 'Kuis Nusantara',
      en: 'Nusantara Trivia Quiz',
      jv: 'Kuis Nusantara',
      su: 'Kuis Nusantara',
      ar: 'اختبار ثقافة نوسانتارا',
    },
    hint: {
      id: 'Uji wawasan budaya, geografi, dan sejarah Indonesia.',
      en: 'Test your knowledge of Indonesian culture, geography, and history.',
      jv: 'Uji kawruh budaya, geografi, lan sejarah Indonesia.',
      su: 'Uji pangaweruh budaya, géografi, jeung sajarah Indonésia.',
      ar: 'اختبر معلوماتك في ثقافة وجغرافيا وتاريخ إندونيسيا.',
    },
  },
  'tts-mini': {
    title: {
      id: 'TTS Mini Harian',
      en: 'Daily Mini Crossword',
      jv: 'TTS Mini Saben Dina',
      su: 'TTS Mini Poéan',
      ar: 'الكلمات المتقاطعة المصغّرة',
    },
    hint: {
      id: 'Isi kata mendatar dan menurun berdasarkan petunjuk ringkas.',
      en: 'Fill across and down words from concise clues.',
      jv: 'Isi tembung mendatar lan mudhun miturut pituduh cekak.',
      su: 'Eusian kecap ngadatang jeung nurun dumasar pituduh ringkes.',
      ar: 'املأ الكلمات الأفقية والعمودية حسب التلميحات.',
    },
  },
  'ular-neon': {
    title: {
      id: 'Ular Neon',
      en: 'Neon Snake',
      jv: 'Ula Neon',
      su: 'Oray Néon',
      ar: 'الأفعى المضيئة',
    },
    hint: {
      id: 'Arahkan ular memakan energi tanpa menabrak dinding atau ekor sendiri.',
      en: 'Steer the snake to collect energy without hitting walls or yourself.',
      jv: 'Arahke ula mangan energi tanpa nabrak tembok utawa buntut dhewe.',
      su: 'Arahkeun oray ngadahar énérgi tanpa nabrak témbok atawa buntut sorangan.',
      ar: 'وجّه الأفعى لجمع الطاقة دون الاصطدام بالجدران أو بذيلها.',
    },
  },
  'pemecah-bata': {
    title: {
      id: 'Pemecah Bata',
      en: 'Brick Breaker',
      jv: 'Pecah Bata',
      su: 'Pecah Bata',
      ar: 'محطّم الطوب',
    },
    hint: {
      id: 'Pantulkan bola dengan pemukul untuk menghancurkan seluruh bata.',
      en: 'Bounce the ball with your paddle to break every brick.',
      jv: 'Pantulke bal nganggo pemukul kanggo mecah kabeh bata.',
      su: 'Pantulkeun bal ku pamukul pikeun ngancurkeun sakabéh bata.',
      ar: 'ارتدّ بالكرة بالمضرب لتحطيم جميع قوالب الطوب.',
    },
  },
  'dam-taktis': {
    title: {
      id: 'Dam Taktis',
      en: 'Tactical Checkers',
      jv: 'Dam Taktis',
      su: 'Dam Taktis',
      ar: 'الداما التكتيكية',
    },
    hint: {
      id: 'Lompati bidak lawan secara diagonal dan promosikan raja Anda.',
      en: 'Jump opponent pieces diagonally and crown your kings.',
      jv: 'Lumpati bidak lawan miring lan promosiake raja panjenengan.',
      su: 'Luncatan bidak lawan sacara diagonal tuluy jadikeun raja.',
      ar: 'اقفز فوق قطع الخصم قطرياً وتوّج ملوكك.',
    },
  },
  'jaringan-energi': {
    title: {
      id: 'Jaringan Energi',
      en: 'Energy Circuit',
      jv: 'Jaringan Energi',
      su: 'Jaringan Énérgi',
      ar: 'شبكة الطاقة',
    },
    hint: {
      id: 'Putar jalur kabel agar seluruh terminal tersambung aliran daya.',
      en: 'Rotate cable tiles to power every terminal node.',
      jv: 'Puter jalur kabel supaya kabeh terminal oleh aliran daya.',
      su: 'Puter jalur kabel sangkan sakabéh términal kaeusian daya.',
      ar: 'أدر وصلات الكابلات لتشغيل جميع المحطات بالطاقة.',
    },
  },
  'duel-kartu-strategi': {
    title: {
      id: 'Duel Kartu Taktis',
      en: 'Tactical Card Duel',
      jv: 'Duel Kertu Taktis',
      su: 'Duél Kartu Taktis',
      ar: 'مبارزة البطاقات التكتيكية',
    },
    hint: {
      id: 'Atur energi, perisai, dan serangan kartu untuk mengalahkan bos.',
      en: 'Manage energy, shield, and attack cards to defeat each boss.',
      jv: 'Atur energi, tameng, lan serangan kertu kanggo ngalahake bos.',
      su: 'Atur énérgi, taméng, jeung serangan kartu pikeun ngelehkeun bos.',
      ar: 'أدر الطاقة والدرع والهجمات لهزيمة الزعماء.',
    },
  },
  'kerajaan-nusantara': {
    title: {
      id: 'Kerajaan Nusantara',
      en: 'Kingdom of Nusantara',
      jv: 'Keraton Nusantara',
      su: 'Karajaan Nusantara',
      ar: 'مملكة نوسانتارا',
    },
    hint: {
      id: 'Seimbangkan kas, pangan, pertahanan, dan harmoni rakyat lewat keputusan bijak.',
      en: 'Balance treasury, food, military, and harmony through wise decrees.',
      jv: 'Imbangake kas, pangan, prajurit, lan rukun rakyat lewat putusan wicaksana.',
      su: 'Saimbangkeun kas, pangan, pertahanan, jeung harmoni rahayat ku kaputusan wijaksana.',
      ar: 'وازن الخزينة والغذاء والجيش والوئام بقرارات حكيمة.',
    },
  },
  'benteng-nusantara': {
    title: {
      id: 'Benteng Nusantara TD',
      en: 'Nusantara Tower Defense',
      jv: 'Beteng Nusantara TD',
      su: 'Bénténg Nusantara TD',
      ar: 'دفاع قلعة نوسانتارا',
    },
    hint: {
      id: 'Bangun dan tingkatkan menara pertahanan untuk menahan gelombang musuh.',
      en: 'Build and upgrade defense towers to stop incoming waves.',
      jv: 'Bangun lan tingkatake menara pertahanan kanggo nahan mungsuh.',
      su: 'Wangun jeung tingkatkeun munara pertahanan pikeun nahan musuh.',
      ar: 'ابنِ وطوّر أبراج الدفاع لصد موجات الأعداء.',
    },
  },
  'congklak-nusantara': {
    title: {
      id: 'Congklak Nusantara',
      en: 'Traditional Congklak',
      jv: 'Dakon Nusantara',
      su: 'Congklak Nusantara',
      ar: 'لعبة كونغكلاك التقليدية',
    },
    hint: {
      id: 'Sebar biji congklak untuk mengisi lumbung Anda sebanyak mungkin.',
      en: 'Sow seeds around the board to fill your home store.',
      jv: 'Sebar wiji dakon kanggo ngisi lumbung panjenengan sakakeh-akehe.',
      su: 'Sebarkeun siki congklak pikeun ngeusian lumbung anjeun saloba-lobana.',
      ar: 'انثر البذور في الحفر لجمع أكبر عدد في مخزنك.',
    },
  },
  'balok-jatuh': {
    title: {
      id: 'Balok Jatuh',
      en: 'Falling Blocks',
      jv: 'Balok Tiba',
      su: 'Balok Murag',
      ar: 'المكعبات المتساقطة',
    },
    hint: {
      id: 'Putar dan susun balok jatuh untuk melenyapkan baris penuh.',
      en: 'Rotate and place falling blocks to clear full rows.',
      jv: 'Puter lan tata balok tiba kanggo ngresiki larik kebak.',
      su: 'Puter sarta susun balok murag pikeun ngabersihan baris pinuh.',
      ar: 'أدر المكعبات المتساقطة ورتّبها لإزالة الصفوف المكتملة.',
    },
  },
  'mahjong-santuy': {
    title: {
      id: 'Mahjong Santai',
      en: 'Relaxed Mahjong',
      jv: 'Mahjong Santai',
      su: 'Mahjong Santai',
      ar: 'ماجونغ هادئ',
    },
    hint: {
      id: 'Cocokkan pasangan ubin bebas yang tidak terhimpit kiri dan kanan.',
      en: 'Match pairs of free tiles open on the left or right edge.',
      jv: 'Cocokake pasangan ubin bebas sing ora kajepit kiwa tengen.',
      su: 'Cocogkeun pasangan ubin bébas nu teu kahimpit kénca katuhu.',
      ar: 'طابق أزواج البلاطات الحرة غير المحاصرة من الجانبين.',
    },
  },
  'empat-beruntun': {
    title: {
      id: 'Empat Beruntun',
      en: 'Connect Four',
      jv: 'Papat Urut',
      su: 'Opat Ngajajar',
      ar: 'أربعة على التوالي',
    },
    hint: {
      id: 'Jatuhkan keping untuk menyusun 4 warna sejajar terlebih dahulu.',
      en: 'Drop discs to align 4 of your color in a row first.',
      jv: 'Tibaake keping kanggo nata 4 werna urut luwih dhisik.',
      su: 'Muragkeun keping pikeun ngajajar 4 warna leuwih ti heula.',
      ar: 'أسقط الأقراص لتشكيل 4 متتالية من لونك أولاً.',
    },
  },
  'gudang-logika': {
    title: {
      id: 'Gudang Logika (Sokoban)',
      en: 'Logic Warehouse (Sokoban)',
      jv: 'Gudhang Logika',
      su: 'Gudang Logika',
      ar: 'مستودع المنطق (سوكوبان)',
    },
    hint: {
      id: 'Dorong semua peti kayu tepat ke titik target tanpa terjebak.',
      en: 'Push every crate onto a target spot without getting stuck.',
      jv: 'Surung kabeh peti kayu menyang titik target tanpa kejepit.',
      su: 'Surungkeun sakabéh peti kai kana titik targét tanpa kajepit.',
      ar: 'ادفع جميع الصناديق إلى النقاط المحددة دون أن تعلق.',
    },
  },
  'terbang-nusantara': {
    title: {
      id: 'Terbang Nusantara',
      en: 'Sky Glider Nusantara',
      jv: 'Mabur Nusantara',
      su: 'Ngapung Nusantara',
      ar: 'التحليق فوق الأرخبيل',
    },
    hint: {
      id: 'Ketuk layar untuk terbang melewati celah pilar setinggi mungkin.',
      en: 'Tap to glide cleanly through pillar gaps as far as you can.',
      jv: 'Tutul layar kanggo mabur ngliwati celah pilar sakadoh-adohe.',
      su: 'Ketok layar pikeun ngapung ngaliwatan sela tihang sajauh-jauhna.',
      ar: 'انقر للطيران عبر الفجوات بين الأعمدة لأبعد مسافة.',
    },
  },
  'tangkap-bintang': {
    title: {
      id: 'Tangkap Bintang',
      en: 'Star Catcher',
      jv: 'Tangkep Lintang',
      su: 'Téwak Béntang',
      ar: 'صائد النجوم',
    },
    hint: {
      id: 'Gerakkan keranjang untuk menangkap bintang emas dan hindari rintangan.',
      en: 'Move your basket to catch golden stars and dodge hazards.',
      jv: 'Gerakake kranjang kanggo nangkep lintang emas lan endhani alangan.',
      su: 'Gerakkeun karanjang pikeun néwak béntang emas jeung nyingkahan bahaya.',
      ar: 'حرّك السلة لالتقاط النجوم الذهبية وتفادي العوائق.',
    },
  },
  'cocok-kartu-satwa': {
    title: {
      id: 'Cocok Kartu Satwa',
      en: 'Wildlife Memory Match',
      jv: 'Cocok Kertu Satwa',
      su: 'Cocog Kartu Sasatoan',
      ar: 'مطابقة بطاقات الحيوانات',
    },
    hint: {
      id: 'Buka dan pasangkan kartu satwa kembar dengan langkah sesedikit mungkin.',
      en: 'Flip and match twin animal cards in as few moves as possible.',
      jv: 'Bukak lan pasangake kertu satwa kembar kanthi langkah sithik.',
      su: 'Buka sarta pasangkeun kartu sasatoan kembar ku léngkah saeutik.',
      ar: 'اقلب بطاقات الحيوانات وطابق الأزواج بأقل عدد من الحركات.',
    },
  },
  'kanvas-piksel': {
    title: {
      id: 'Kanvas Piksel Ceria',
      en: 'Cheerful Pixel Canvas',
      jv: 'Kanvas Piksel',
      su: 'Kanvas Piksel',
      ar: 'لوحة فن البكسل',
    },
    hint: {
      id: 'Tiru pola warna contoh piksel demi piksel hingga akurasi 100%.',
      en: 'Recreate the sample pattern pixel by pixel for 100% accuracy.',
      jv: 'Tiru pola werna conto piksel mbaka piksel nganti 100%.',
      su: 'Tiru pola warna conto piksel demi piksel nepi ka akurasi 100%.',
      ar: 'أعد رسم النمط بكسل تلو الآخر للوصول إلى دقة 100%.',
    },
  },
  'tangga-kata-ceria': {
    title: {
      id: 'Tangga Kata Ceria',
      en: 'Word Scramble Ladder',
      jv: 'Undhak Tembung',
      su: 'Tangga Kecap',
      ar: 'سلّم الكلمات المبعثرة',
    },
    hint: {
      id: 'Susun huruf acak menjadi kata yang tepat untuk naik tingkat.',
      en: 'Unscramble letters into the right word to climb stages.',
      jv: 'Tata aksara acak dadi tembung sing bener kanggo munggah level.',
      su: 'Susun hurup acak jadi kecap anu bener pikeun naék tingkat.',
      ar: 'رتّب الأحرف المبعثرة لتكوين الكلمة الصحيحة والصعود.',
    },
  },
  'batu-gunting-strategi': {
    title: {
      id: 'Suit Strategi',
      en: 'Strategy Rock-Paper-Scissors',
      jv: 'Suit Strategi',
      su: 'Suit Stratégi',
      ar: 'حجر ورقة مقص التكتيكية',
    },
    hint: {
      id: 'Baca pola lawan dan pilih jurus batu, gunting, kertas, atau perisai.',
      en: 'Read your opponent pattern and pick rock, paper, scissors, or shield.',
      jv: 'Waca pola lawan lan pilih watu, gunting, kertas, utawa tameng.',
      su: 'Baca pola lawan tuluy pilih batu, gunting, kertas, atawa taméng.',
      ar: 'اقرأ نمط خصمك واختر الحجر أو الورقة أو المقص أو الدرع.',
    },
  },
  'tebak-bendera-dunia': {
    title: {
      id: 'Tebak Bendera Dunia',
      en: 'World Flags Quiz',
      jv: 'Bedhek Gendera Donya',
      su: 'Tebak Bandéra Dunya',
      ar: 'اختبار أعلام العالم',
    },
    hint: {
      id: 'Kenali bendera berbagai negara di dunia dengan cepat dan tepat.',
      en: 'Identify flags from around the world quickly and accurately.',
      jv: 'Kenali gendera maneka negara ing donya kanthi cepet lan pas.',
      su: 'Kenali bandéra rupa-rupa nagara di dunya kalawan gancang tur pas.',
      ar: 'تعرّف على أعلام دول العالم بسرعة ودقة.',
    },
  },
  'bubble-pop-ceria': {
    title: {
      id: 'Bubble Pop Ceria',
      en: 'Cheerful Bubble Pop',
      jv: 'Bubble Pop Ceria',
      su: 'Bubble Pop Ceria',
      ar: 'فرقعة الفقاعات المرحة',
    },
    hint: {
      id: 'Pecahkan kelompok gelembung warna sama untuk meraih kombo besar.',
      en: 'Pop clusters of matching bubbles to score big combos.',
      jv: 'Pecah klompok gelembung werna padha kanggo entuk kombo gedhe.',
      su: 'Pecahkeun gugus gelembung warna sarua pikeun meunang kombo badag.',
      ar: 'فرقع مجموعات الفقاعات المتشابهة لكسب نقاط مضاعفة.',
    },
  },
  'blackjack-21': {
    title: {
      id: 'Blackjack 21',
      en: 'Blackjack 21',
      jv: 'Blackjack 21',
      su: 'Blackjack 21',
      ar: 'بلاك جاك 21',
    },
    hint: {
      id: 'Dekati total nilai kartu 21 tanpa melebihi batas untuk mengalahkan bandar.',
      en: 'Get as close to 21 as possible without busting to beat the dealer.',
      jv: 'Cedhaki gunggung kertu 21 tanpa ngliwati kanggo ngalahake bandar.',
      su: 'Deukeutan jumlah kartu 21 tanpa ngaleuwihan pikeun ngelehkeun bandar.',
      ar: 'اقترب من مجموع 21 دون تجاوزه لهزيمة الموزّع.',
    },
  },
  'penjaga-galaksi': {
    title: {
      id: 'Penjaga Galaksi',
      en: 'Galaxy Defender',
      jv: 'Panjaga Galaksi',
      su: 'Panjaga Galaksi',
      ar: 'حارس المجرة',
    },
    hint: {
      id: 'Kendalikan pesawat tempur dan tembak armada musuh antariksa.',
      en: 'Pilot your starfighter and blast incoming alien waves.',
      jv: 'Kendhalikake pesawat lan tembak armada mungsuh antariksa.',
      su: 'Kendalikeun pesawat sarta témbak armada musuh antariksa.',
      ar: 'قُد مركبتك الفضائية ودمّر موجات الأعداء.',
    },
  },
  'uno-warna-nusantara': {
    title: {
      id: 'Kartu Warna Nusantara',
      en: 'Color Card Clash',
      jv: 'Kertu Werna Nusantara',
      su: 'Kartu Warna Nusantara',
      ar: 'بطاقات الألوان',
    },
    hint: {
      id: 'Cocokkan warna atau angka kartu hingga kartu di tangan habis duluan.',
      en: 'Match card color or number to empty your hand first.',
      jv: 'Cocokake werna utawa angka kertu nganti kertu ing tangan entek dhisik.',
      su: 'Cocogkeun warna atawa angka kartu nepi ka kartu di leungeun béak ti heula.',
      ar: 'طابق اللون أو الرقم لتفرغ يدك من البطاقات أولاً.',
    },
  },
  'lab-kimia-unsur': {
    title: {
      id: 'Lab Kimia & Sains',
      en: 'Chemistry & Science Lab',
      jv: 'Lab Kimia & Sains',
      su: 'Lab Kimia & Sains',
      ar: 'مختبر الكيمياء والعلوم',
    },
    hint: {
      id: 'Jawab tantangan unsur kimia, rumus, dan eksperimen sains.',
      en: 'Answer chemistry element, formula, and science challenges.',
      jv: 'Wangsulana tantangan unsur kimia, rumus, lan eksperimen sains.',
      su: 'Jawab tangtangan unsur kimia, rumus, jeung ékspérimén sains.',
      ar: 'أجب عن تحديات العناصر الكيميائية والتجارب العلمية.',
    },
  },
  'lampu-logika': {
    title: {
      id: 'Lampu Logika 5×5',
      en: 'Lights Out 5×5',
      jv: 'Lampu Logika 5×5',
      su: 'Lampu Logika 5×5',
      ar: 'إطفاء الأضواء 5×5',
    },
    hint: {
      id: 'Padamkan semua lampu dengan menekan pola silang secara strategis.',
      en: 'Turn off every light by toggling cross patterns strategically.',
      jv: 'Pateni kabeh lampu kanthi mencet pola silang sacara strategis.',
      su: 'Pareuman sakabéh lampu ku mencét pola silang sacara stratégis.',
      ar: 'أطفئ جميع الأضواء بتبديل الأنماط المتقاطعة بذكاء.',
    },
  },
  'arena-bertahan-aksi': {
    title: {
      id: 'Arena Bertahan Aksi',
      en: 'Action Survival Arena',
      jv: 'Arena Bertahan Aksi',
      su: 'Aréna Bertahan Aksi',
      ar: 'ساحة البقاء الحركية',
    },
    hint: {
      id: 'Hindari serangan dan kumpulkan penguat daya untuk bertahan selama mungkin.',
      en: 'Dodge incoming threats and gather boosts to survive longer.',
      jv: 'Endhani serangan lan klumpukake daya kanggo tahan luwih suwe.',
      su: 'Singkahan serangan jeung kumpulkeun daya pikeun tahan leuwih lila.',
      ar: 'تفادَ الهجمات واجمع التعزيزات للبقاء لأطول فترة.',
    },
  },
  'warung-kopi-tycoon': {
    title: {
      id: 'Warung Kopi Tycoon',
      en: 'Coffee Shop Tycoon',
      jv: 'Warung Kopi Tycoon',
      su: 'Warung Kopi Tycoon',
      ar: 'إدارة مقهى القهوة',
    },
    hint: {
      id: 'Kelola stok biji kopi, harga, dan peningkatan kedai setiap hari.',
      en: 'Manage coffee stock, pricing, and shop upgrades each day.',
      jv: 'Atur stok kopi, rega, lan tambahan fasilitas warung saben dina.',
      su: 'Atur stok kopi, harga, jeung paningkatan warung unggal poé.',
      ar: 'أدر مخزون القهوة والأسعار وترقيات المقهى يومياً.',
    },
  },
  'gomoku-lima-baris': {
    title: {
      id: 'Gomoku Lima Baris',
      en: 'Gomoku Five-in-a-Row',
      jv: 'Gomoku Lima Larik',
      su: 'Gomoku Lima Baris',
      ar: 'غوموكو خمسة على التوالي',
    },
    hint: {
      id: 'Susun 5 batu sejajar secara mendatar, tegak, atau diagonal.',
      en: 'Place 5 stones in a horizontal, vertical, or diagonal line.',
      jv: 'Tata 5 watu urut mendatar, ngadeg, utawa miring.',
      su: 'Susun 5 batu ngajajar mendatar, nangtung, atawa miring.',
      ar: 'رتّب 5 أحجار في خط أفقي أو عمودي أو قطري.',
    },
  },
  'perang-armada-laut': {
    title: {
      id: 'Perang Armada Laut',
      en: 'Naval Fleet Battle',
      jv: 'Perang Armada Segara',
      su: 'Perang Armada Laut',
      ar: 'معركة الأسطول البحري',
    },
    hint: {
      id: 'Temukan koordinat kapal musuh dan tenggelamkan seluruh armadanya.',
      en: 'Locate enemy ship coordinates and sink their entire fleet.',
      jv: 'Temokake koordinat kapal mungsuh lan kelemake kabeh armadane.',
      su: 'Panggihan koordinat kapal musuh tuluy tilemkeun sakabéh armadana.',
      ar: 'اكتشف إحداثيات سفن الخصم وأغرق أسطوله بالكامل.',
    },
  },
  'tic-tac-toe-duel': {
    title: {
      id: 'Tic-Tac-Toe Duel',
      en: 'Tic-Tac-Toe Duel',
      jv: 'Duel Tic-Tac-Toe',
      su: 'Duél Tic-Tac-Toe',
      ar: 'مبارزة إكس أو',
    },
    hint: {
      id: 'Susun simbol X atau O sejajar melawan bot, lokal 2P, atau online.',
      en: 'Align X or O symbols against AI bot, local 2P, or online.',
      jv: 'Tata tandha X utawa O urut nglawan bot, lokal 2P, utawa online.',
      su: 'Susun simbol X atawa O ngajajar ngalawan bot, lokal 2P, atawa online.',
      ar: 'اصفف رموز X أو O ضد البوت أو محلياً أو عبر الإنترنت.',
    },
  },
  'dots-and-boxes': {
    title: {
      id: 'Titik & Kotak',
      en: 'Dots & Boxes',
      jv: 'Titik & Kothak',
      su: 'Titik & Kotak',
      ar: 'النقاط والمربعات',
    },
    hint: {
      id: 'Hubungkan garis untuk menutup kotak dan rebut giliran bonus.',
      en: 'Connect lines to close boxes and claim bonus turns.',
      jv: 'Sambungake garis kanggo nutup kothak lan oleh giliran bonus.',
      su: 'Sambungkeun garis pikeun nutup kotak sarta meunang giliran bonus.',
      ar: 'صل الخطوط لإغلاق المربعات وكسب أدوار إضافية.',
    },
  },
  'duel-pong-neon': {
    title: {
      id: 'Duel Pong Neon',
      en: 'Neon Pong Duel',
      jv: 'Duel Pong Neon',
      su: 'Duél Pong Néon',
      ar: 'مبارزة بونغ المضيئة',
    },
    hint: {
      id: 'Pantulkan bola cepat untuk mencetak gol ke sisi lawan.',
      en: 'Deflect the fast ball to score past your opponent paddle.',
      jv: 'Pantulke bal cepet kanggo nyetak gol menyang sisih lawan.',
      su: 'Pantulkeun bal gancang pikeun nyitak gol ka sisi lawan.',
      ar: 'صد الكرة السريعة لتسجيل الأهداف في مرمى الخصم.',
    },
  },
  'math-duel-arena': {
    title: {
      id: 'Duel Hitung Arena',
      en: 'Math Duel Arena',
      jv: 'Arena Duel Itung',
      su: 'Aréna Duél Itung',
      ar: 'ساحة مبارزة الرياضيات',
    },
    hint: {
      id: 'Adu cepat menjawab soal hitung melawan bot atau pemain online.',
      en: 'Race to solve math questions against AI or online rivals.',
      jv: 'Balapan mangsuli soal itungan nglawan bot utawa pemain online.',
      su: 'Balapan ngajawab soal itungan ngalawan bot atawa pamaén online.',
      ar: 'تسابق في حل المسائل الحسابية ضد البوت أو لاعبين أونلاين.',
    },
  },
  'ular-tangga-nusantara': {
    title: {
      id: 'Ular Tangga Nusantara',
      en: 'Snakes & Ladders Nusantara',
      jv: 'Ula Tangga Nusantara',
      su: 'Oray Tangga Nusantara',
      ar: 'السلم والثعبان',
    },
    hint: {
      id: 'Lempar dadu, naiki tangga, hindari ular, dan capai petak 100 duluan.',
      en: 'Roll the dice, climb ladders, dodge snakes, and reach tile 100 first.',
      jv: 'Unjal dadu, munggah tangga, endhani ula, lan tekan kothak 100 dhisik.',
      su: 'Alungkeun dadu, naék tangga, singkahan oray, nepi ka kotak 100 ti heula.',
      ar: 'ارمِ النرد، اصعد السلالم، وتجنّب الأفاعي للوصول إلى 100 أولاً.',
    },
  },
  'ludo-mini-nusantara': {
    title: {
      id: 'Ludo Mini Nusantara',
      en: 'Mini Ludo Nusantara',
      jv: 'Ludo Mini Nusantara',
      su: 'Ludo Mini Nusantara',
      ar: 'لودو مصغّرة',
    },
    hint: {
      id: 'Keluarkan pion saat dadu 6 dan bawa pulang seluruh pion ke tujuan.',
      en: 'Deploy tokens on a 6 and race all tokens safely home.',
      jv: 'Metokake pion nalika dadu 6 lan gawa mulih kabeh pion.',
      su: 'Kaluarkeun pion waktu dadu 6 sarta bawa mulang kabéh pion.',
      ar: 'أخرج القطع عند الرقم 6 وأوصلها كلها إلى خط النهاية.',
    },
  },
  'bom-taktis-arena': {
    title: {
      id: 'Bom Taktis Arena',
      en: 'Tactical Bomber Arena',
      jv: 'Arena Bom Taktis',
      su: 'Aréna Bom Taktis',
      ar: 'ساحة القنابل التكتيكية',
    },
    hint: {
      id: 'Pasang bom untuk membuka jalur dan kalahkan lawan tanpa terkena ledakan.',
      en: 'Place bombs to clear blocks and outsmart rivals safely.',
      jv: 'Pasang bom kanggo mbukak dalan lan ngalahake lawan kanthi aman.',
      su: 'Pasang bom pikeun muka jalan sarta ngelehkeun lawan sacara aman.',
      ar: 'ازرع القنابل لفتح المسارات وهزيمة الخصوم بأمان.',
    },
  },
  'undercover-kata-rahasia': {
    title: {
      id: 'Undercover Kata Rahasia',
      en: 'Undercover Secret Word',
      jv: 'Undercover Tembung Rahasia',
      su: 'Undercover Kecap Rusiah',
      ar: 'العميل السري والكلمة الخفية',
    },
    hint: {
      id: 'Berikan petunjuk kata dan temukan siapa agen penyamar dalam grup.',
      en: 'Give word clues and uncover the hidden undercover agent.',
      jv: 'Wenehna pituduh tembung lan temokake sapa agen penyamar.',
      su: 'Pasihan pituduh kecap tuluy panggihan saha agén panyamar.',
      ar: 'قدّم تلميحات ذكية واكشف العميل المتخفي بين اللاعبين.',
    },
  },
  'kuis-pesta-pertempuran': {
    title: {
      id: 'Arena Kuis Pesta',
      en: 'Party Quiz Royale',
      jv: 'Arena Kuis Pesta',
      su: 'Aréna Kuis Pésta',
      ar: 'معركة مسابقات الحفلة',
    },
    hint: {
      id: 'Jawab kuis multi-pemain secepat mungkin untuk merebut puncak klasemen.',
      en: 'Answer multiplayer trivia fast to top the party leaderboard.',
      jv: 'Wangsulana kuis bebarengan kanthi cepet kanggo dadi juara.',
      su: 'Jawab kuis babarengan sagancangna pikeun jadi juara.',
      ar: 'أجب عن الأسئلة الجماعية بسرعة لتصدّر الترتيب.',
    },
  },
  'balap-ketik-cepat': {
    title: {
      id: 'Balap Ketik Kilat',
      en: 'Lightning Typing Race',
      jv: 'Balap Ngetik Kilat',
      su: 'Balap Ngetik Kilat',
      ar: 'سباق الطباعة السريع',
    },
    hint: {
      id: 'Ketik kalimat akurat dengan kecepatan WPM tertinggi hingga garis finis.',
      en: 'Type sentences accurately at top WPM speed to reach the finish line.',
      jv: 'Ketik ukara kanthi pas lan cepet nganti garis finis.',
      su: 'Ketik kalimah kalawan bener tur gancang nepi ka garis finis.',
      ar: 'اطبع الجمل بدقة وبأعلى سرعة للوصول إلى خط النهاية.',
    },
  },
  'tank-taktis-pvp': {
    title: {
      id: 'Duel Tank Taktis PvP',
      en: 'Tactical Tank Duel PvP',
      jv: 'Duel Tank Taktis PvP',
      su: 'Duél Tank Taktis PvP',
      ar: 'مبارزة الدبابات التكتيكية',
    },
    hint: {
      id: 'Atur bidikan, perisai, dan tembakan untuk melumpuhkan tank lawan.',
      en: 'Manage aim, shields, and shots to disable rival tanks.',
      jv: 'Atur bidikan, tameng, lan tembakan kanggo ngalahake tank lawan.',
      su: 'Atur bidikan, taméng, jeung témbakan pikeun ngelehkeun tank lawan.',
      ar: 'أدر التصويب والدرع والطلقات لتعطيل دبابات الخصوم.',
    },
  },
  'rebutan-kubah-neon': {
    title: {
      id: 'Rebutan Kubah Neon',
      en: 'Neon Dome Claim',
      jv: 'Rebutan Kubah Neon',
      su: 'Rebutan Kubah Néon',
      ar: 'السيطرة على القبة المضيئة',
    },
    hint: {
      id: 'Kuasai petak energi bernilai tinggi sebelum lawan mengambilnya.',
      en: 'Claim high-value energy domes before opponents take them.',
      jv: 'Rebut kothak energi sing nilaine dhuwur sadurunge lawan.',
      su: 'Rebut kotak énérgi nu nilaina luhur saméméh lawan.',
      ar: 'استحوذ على خلايا الطاقة عالية القيمة قبل خصومك.',
    },
  },
  'duel-meriam-artileri': {
    title: {
      id: 'Duel Meriam Artileri',
      en: 'Artillery Cannon Duel',
      jv: 'Duel Mriem Artileri',
      su: 'Duél Mariem Artileri',
      ar: 'مبارزة المدفعية',
    },
    hint: {
      id: 'Pilih serangan presisi atau perbaiki benteng untuk menang duel.',
      en: 'Choose precision strikes or fort repairs to win the duel.',
      jv: 'Pilih serangan presisi utawa ndandani beteng kanggo menang.',
      su: 'Pilih serangan présisi atawa ngoméan bénténg pikeun meunang.',
      ar: 'اختر الضربات الدقيقة أو إصلاح الحصن للفوز بالمبارزة.',
    },
  },
  'heksagon-penakluk': {
    title: {
      id: 'Penakluk Teritori 6×6',
      en: 'Territory Conquest 6×6',
      jv: 'Panakluk Wilayah 6×6',
      su: 'Panakluk Wewengkon 6×6',
      ar: 'غزو الأراضي 6×6',
    },
    hint: {
      id: 'Perluas wilayah kekuasaan Anda di papan strategi 6×6.',
      en: 'Expand your territory across the 6×6 strategy board.',
      jv: 'Jembarake wilayah kekuasaan ing papan strategi 6×6.',
      su: 'Legaan wewengkon kakawasaan dina papan stratégis 6×6.',
      ar: 'وسّع أراضيك على لوحة الاستراتيجية 6×6.',
    },
  },
  'perang-kartu-tinggi': {
    title: {
      id: 'Perang Dek Elemen',
      en: 'Elemental Card War',
      jv: 'Perang Dek Elemen',
      su: 'Perang Dék Élemén',
      ar: 'حرب بطاقات العناصر',
    },
    hint: {
      id: 'Adu elemen Api, Air, dan Alam dalam duel kartu bergantian.',
      en: 'Clash Fire, Water, and Nature cards in turn-based duels.',
      jv: 'Adu elemen Geni, Banyu, lan Alam ing duel kertu gantian.',
      su: 'Adu élemén Seuneu, Cai, jeung Alam dina duél kartu gantian.',
      ar: 'تبارز ببطاقات النار والماء والطبيعة في جولات متعاقبة.',
    },
  },
  'duel-geografi-nusantara': {
    title: {
      id: 'Ekspedisi Peta Nusantara',
      en: 'Nusantara Map Expedition',
      jv: 'Ekspedisi Peta Nusantara',
      su: 'Ékspédisi Peta Nusantara',
      ar: 'رحلة خريطة نوسانتارا',
    },
    hint: {
      id: 'Tebak provinsi, ibu kota, dan ikon nusantara dalam mode solo hingga online.',
      en: 'Guess provinces, capitals, and landmarks from solo to online play.',
      jv: 'Bedhek provinsi, kutha krajan, lan ikon nusantara saka solo nganti online.',
      su: 'Tebak propinsi, ibukota, jeung ikon nusantara ti solo nepi ka online.',
      ar: 'خمّن المقاطعات والعواصم والمعالم في اللعب الفردي أو الجماعي.',
    },
  },
  'pancing-laguna-santai': {
    title: {
      id: 'Pancing Laguna Tropis',
      en: 'Tropical Lagoon Fishing',
      jv: 'Mancing Laguna Tropis',
      su: 'Nguseup Laguna Tropis',
      ar: 'صيد البحيرة الاستوائية',
    },
    hint: {
      id: 'Pilih umpan dan kedalaman air untuk memancing tangkapan langka.',
      en: 'Pick bait and depth to reel in rare lagoon catches.',
      jv: 'Pilih pakan lan jero banyu kanggo mancing iwak langka.',
      su: 'Pilih eupan jeung jerona cai pikeun nguseup lauk langka.',
      ar: 'اختر الطعم والعمق لصيد الأسماك النادرة.',
    },
  },
  'kode-rahasia-master': {
    title: {
      id: 'Pemecah Sandi Logika',
      en: 'Mastermind Codebreaker',
      jv: 'Pamecah Sandi Logika',
      su: 'Pamecah Sandi Logika',
      ar: 'فك الشفرة المنطقية',
    },
    hint: {
      id: 'Pecahkan kombinasi 4 warna rahasia memakai petunjuk tepat & posisi.',
      en: 'Crack the secret 4-color code using exact and color clues.',
      jv: 'Pecah kombinasi 4 werna rahasia nganggo pituduh pas lan posisi.',
      su: 'Pecahkeun kombinasi 4 warna rusiah maké pituduh pas jeung posisi.',
      ar: 'افكك شفرة الألوان الأربعة السرية عبر تلميحات الموقع واللون.',
    },
  },
  'rantai-kata-duel': {
    title: {
      id: 'Sambung Kata Kilat',
      en: 'Quick Word Chain',
      jv: 'Sambung Tembung Kilat',
      su: 'Sambung Kecap Kilat',
      ar: 'سلسلة الكلمات السريعة',
    },
    hint: {
      id: 'Lanjutkan kata baru dimulai dari huruf terakhir kata sebelumnya.',
      en: 'Chain a new word starting with the last letter of the previous word.',
      jv: 'Terusake tembung anyar wiwit aksara pungkasan tembung sadurunge.',
      su: 'Teruskeun kecap anyar dimimitian tina hurup panungtung kecap saméméhna.',
      ar: 'أضف كلمة جديدة تبدأ بآخر حرف من الكلمة السابقة.',
    },
  },
  'duel-memori-pasangan': {
    title: {
      id: 'Duel Memori Pasangan',
      en: 'Memory Pair Duel',
      jv: 'Duel Memori Pasangan',
      su: 'Duél Mémori Pasangan',
      ar: 'مبارزة أزواج الذاكرة',
    },
    hint: {
      id: 'Temukan pasangan kartu terbanyak melawan bot atau teman.',
      en: 'Uncover the most matching card pairs against bot or friends.',
      jv: 'Temokake pasangan kertu paling akeh nglawan bot utawa kanca.',
      su: 'Panggihan pasangan kartu panglobana ngalawan bot atawa babaturan.',
      ar: 'اعثر على أكبر عدد من أزواج البطاقات ضد البوت أو الأصدقاء.',
    },
  },
  'bursa-rempah-niaga': {
    title: {
      id: 'Bursa Niaga Rempah',
      en: 'Spice Trade Exchange',
      jv: 'Bursa Niaga Rempah',
      su: 'Bursa Niaga Bungbu',
      ar: 'بورصة تجارة التوابل',
    },
    hint: {
      id: 'Beli rendah, jual tinggi, dan kumpulkan emas terbanyak di pasar rempah.',
      en: 'Buy low, sell high, and amass the richest gold treasury.',
      jv: 'Tuku murah, adol larang, lan klumpukake emas paling akeh.',
      su: 'Meuli murah, jual mahal, sarta kumpulkeun emas panglobana.',
      ar: 'اشترِ بسعر منخفض وبِع بسعر مرتفع لجمع أكبر ثروة ذهبية.',
    },
  },
  'sidang-dewan-kerajaan': {
    title: {
      id: 'Sidang Dewan Kerajaan',
      en: 'Royal Council Assembly',
      jv: 'Sidhang Dewan Keraton',
      su: 'Sidang Déwan Karajaan',
      ar: 'مجلس الديوان الملكي',
    },
    hint: {
      id: 'Pilih keputusan dewan terbaik untuk meraih wibawa tertinggi.',
      en: 'Vote on royal decrees to earn the highest council prestige.',
      jv: 'Pilih putusan dewan paling apik kanggo nggayuh wibawa dhuwur.',
      su: 'Pilih kaputusan déwan panghadéna pikeun ngahontal wibawa luhur.',
      ar: 'صوّت على المراسيم الملكية لنيل أعلى مكانة في المجلس.',
    },
  },
};

export const ALL_GAMES_I18N: Record<BuiltinGameKey, BuiltinGameI18nEntry> = (() => {
  const combined = { ...NON_CULTURAL_GAME_I18N } as Record<BuiltinGameKey, BuiltinGameI18nEntry>;
  for (const [key, entry] of Object.entries(CULTURAL_GAME_COPY)) {
    combined[key as BuiltinGameKey] = {
      title: entry.title,
      hint: entry.ruleHint,
    };
  }
  return combined;
})();

export function getBuiltinGameTitle(
  builtinKey: BuiltinGameKey | undefined,
  gameLang: GameLanguage,
  fallbackTitle: string
): string {
  if (!builtinKey) return fallbackTitle;
  return ALL_GAMES_I18N[builtinKey]?.title[gameLang] || fallbackTitle;
}

export function getBuiltinGameHint(
  builtinKey: BuiltinGameKey | undefined,
  gameLang: GameLanguage,
  fallbackHint: string
): string {
  if (!builtinKey) return fallbackHint;
  return ALL_GAMES_I18N[builtinKey]?.hint[gameLang] || fallbackHint;
}

export interface ArenaChromeCopy {
  back: string;
  pause: string;
  resume: string;
  focusPlay: string;
  exitFocus: string;
  fullscreen: string;
  saveOffline: string;
  savingOffline: string;
  offlineReady: string;
  favorite: string;
  playlist: string;
  inGameLangLabel: string;
  voiceOnlyLangLabel: string;
  voiceSpeakingLabel: string;
  listenChapter: string;
  scoreSaved: (score: number, label: string) => string;
  standaloneBanner: (host: string) => string;
}

export const ARENA_CHROME_I18N: Record<GameLanguage, ArenaChromeCopy> = {
  id: {
    back: 'Kembali',
    pause: 'Jeda',
    resume: 'Lanjut',
    focusPlay: 'Mode Fokus',
    exitFocus: 'Keluar Fokus',
    fullscreen: 'Layar Penuh',
    saveOffline: 'Simpan Offline',
    savingOffline: 'Menyimpan...',
    offlineReady: 'Offline',
    favorite: 'Favorit',
    playlist: 'Playlist',
    inGameLangLabel: 'Bahasa & Suara In-Game (5 Bahasa)',
    voiceOnlyLangLabel: 'Suara Voiceover (5 Bahasa)',
    voiceSpeakingLabel: 'Narasi',
    listenChapter: 'Dengarkan Babak',
    scoreSaved: (s, m) => `Skor tersimpan: ${s} (${m})`,
    standaloneBanner: (h) => `Mode Subdomain Mandiri Aktif: ${h} — terisolasi penuh dari dashboard games.vz.gay.`,
  },
  en: {
    back: 'Back',
    pause: 'Pause',
    resume: 'Resume',
    focusPlay: 'Focus Play',
    exitFocus: 'Exit Focus',
    fullscreen: 'Fullscreen',
    saveOffline: 'Save Offline',
    savingOffline: 'Saving...',
    offlineReady: 'Offline',
    favorite: 'Favorite',
    playlist: 'Playlist',
    inGameLangLabel: 'In-Game Language & Voice (5 Langs)',
    voiceOnlyLangLabel: 'Voiceover Language (5 Langs)',
    voiceSpeakingLabel: 'Voice',
    listenChapter: 'Listen to Chapter',
    scoreSaved: (s, m) => `Score saved: ${s} (${m})`,
    standaloneBanner: (h) => `Standalone Subdomain Active: ${h} — isolated from the games.vz.gay dashboard.`,
  },
  jv: {
    back: 'Bali',
    pause: 'Leren',
    resume: 'Terusake',
    focusPlay: 'Mode Fokus',
    exitFocus: 'Metu Fokus',
    fullscreen: 'Layar Kebak',
    saveOffline: 'Simpen Offline',
    savingOffline: 'Nyimpen...',
    offlineReady: 'Offline',
    favorite: 'Favorit',
    playlist: 'Playlist',
    inGameLangLabel: 'Basa & Swara In-Game (5 Basa)',
    voiceOnlyLangLabel: 'Swara Narasi (5 Basa)',
    voiceSpeakingLabel: 'Narasi',
    listenChapter: 'Rungokake Babak',
    scoreSaved: (s, m) => `Skor kasimpen: ${s} (${m})`,
    standaloneBanner: (h) => `Mode Subdomain Mandiri Aktif: ${h} — kapisah saka dashboard games.vz.gay.`,
  },
  su: {
    back: 'Balik',
    pause: 'Reureuh',
    resume: 'Teruskeun',
    focusPlay: 'Mode Fokus',
    exitFocus: 'Kaluar Fokus',
    fullscreen: 'Layar Pinuh',
    saveOffline: 'Simpen Offline',
    savingOffline: 'Nyimpen...',
    offlineReady: 'Offline',
    favorite: 'Karesep',
    playlist: 'Playlist',
    inGameLangLabel: 'Basa & Sora In-Game (5 Basa)',
    voiceOnlyLangLabel: 'Sora Narasi (5 Basa)',
    voiceSpeakingLabel: 'Narasi',
    listenChapter: 'Dangukeun Babak',
    scoreSaved: (s, m) => `Skor disimpen: ${s} (${m})`,
    standaloneBanner: (h) => `Mode Subdomain Mandiri Aktif: ${h} — kapisah tina dashboard games.vz.gay.`,
  },
  ar: {
    back: 'رجوع',
    pause: 'إيقاف',
    resume: 'استئناف',
    focusPlay: 'وضع التركيز',
    exitFocus: 'إنهاء التركيز',
    fullscreen: 'ملء الشاشة',
    saveOffline: 'حفظ دون اتصال',
    savingOffline: 'جارٍ الحفظ...',
    offlineReady: 'دون اتصال',
    favorite: 'المفضلة',
    playlist: 'قائمة اللعب',
    inGameLangLabel: 'لغة اللعبة والصوت (5 لغات)',
    voiceOnlyLangLabel: 'لغة التعليق الصوتي (5 لغات)',
    voiceSpeakingLabel: 'الراوي',
    listenChapter: 'استمع للفصل',
    scoreSaved: (s, m) => `تم حفظ النتيجة: ${s} (${m})`,
    standaloneBanner: (h) => `وضع النطاق المستقل نشط: ${h} — معزول عن لوحة games.vz.gay.`,
  },
};

export interface PauseOverlayCopy {
  pausedKicker: string;
  offlineHeadline: string;
  offlineHint: string;
  resumeMatch: string;
  restartMatch: string;
  backToCatalog: string;
  escTip: string;
  onlinePausedKicker: string;
  minimizeWaiting: string;
  expandStatus: string;
  youPaused: string;
  otherPaused: (name: string) => string;
  playerLeft: (name: string) => string;
  playerDisconnected: (name: string) => string;
  roomLabel: string;
  playersOnline: (n: number, total: number) => string;
  resumeAll: string;
  waitingHostResume: string;
  leaveRoom: string;
  eventJoined: (name: string) => string;
  eventPaused: (name: string) => string;
  eventResumed: (name: string) => string;
  eventDisconnected: (name: string) => string;
  eventLeft: (name: string) => string;
  eventRejoined: (name: string) => string;
}

export const PAUSE_OVERLAY_I18N: Record<GameLanguage, PauseOverlayCopy> = {
  id: {
    pausedKicker: 'Permainan Dijeda',
    offlineHeadline: 'Waktu & aksi permainan dihentikan sementara',
    offlineHint: 'Lanjutkan kapan saja tanpa kehilangan skor dan progres ronde Anda.',
    resumeMatch: 'Lanjutkan Permainan',
    restartMatch: 'Ulangi dari Awal',
    backToCatalog: 'Kembali ke Katalog',
    escTip: 'Tekan Esc atau P kapan saja untuk jeda/lanjut.',
    onlinePausedKicker: 'Ruang Multiplayer Dijeda',
    minimizeWaiting: 'Sembunyikan ke Bilah Atas',
    expandStatus: 'Tampilkan Status',
    youPaused: 'Anda sedang menjeda permainan',
    otherPaused: (n) => `${n} sedang menjeda permainan`,
    playerLeft: (n) => `${n} telah keluar dari ruangan`,
    playerDisconnected: (n) => `${n} terputus dari koneksi`,
    roomLabel: 'Kode Room',
    playersOnline: (c, t) => `${c}/${t} terhubung`,
    resumeAll: 'Lanjutkan untuk Semua Pemain',
    waitingHostResume: 'Menunggu Host atau pemain terkait untuk melanjutkan...',
    leaveRoom: 'Keluar dari Room',
    eventJoined: (n) => `${n} bergabung ke ruangan`,
    eventPaused: (n) => `${n} menjeda permainan`,
    eventResumed: (n) => `${n} melanjutkan permainan`,
    eventDisconnected: (n) => `${n} terputus dari koneksi`,
    eventLeft: (n) => `${n} keluar dari ruangan`,
    eventRejoined: (n) => `${n} terhubung kembali`,
  },
  en: {
    pausedKicker: 'Game Paused',
    offlineHeadline: 'Timer and gameplay actions are paused',
    offlineHint: 'Resume anytime without losing your score or current round progress.',
    resumeMatch: 'Resume Game',
    restartMatch: 'Restart Match',
    backToCatalog: 'Back to Catalog',
    escTip: 'Press Esc or P anytime to pause/resume.',
    onlinePausedKicker: 'Online Room Paused',
    minimizeWaiting: 'Minimize to Top Bar',
    expandStatus: 'Show Details',
    youPaused: 'You paused the match',
    otherPaused: (n) => `${n} is pausing the game`,
    playerLeft: (n) => `${n} left the room`,
    playerDisconnected: (n) => `${n} disconnected`,
    roomLabel: 'Room Code',
    playersOnline: (c, t) => `${c}/${t} connected`,
    resumeAll: 'Resume for All Players',
    waitingHostResume: 'Waiting for the Host or pausing player to resume...',
    leaveRoom: 'Leave Room',
    eventJoined: (n) => `${n} joined the room`,
    eventPaused: (n) => `${n} paused the game`,
    eventResumed: (n) => `${n} resumed the game`,
    eventDisconnected: (n) => `${n} lost connection`,
    eventLeft: (n) => `${n} left the room`,
    eventRejoined: (n) => `${n} reconnected`,
  },
  jv: {
    pausedKicker: 'Dolanan Mandheg Sedhela',
    offlineHeadline: 'Wektu lan aksi dolanan dipungkasi sementara',
    offlineHint: 'Terusake kapan wae tanpa kelangan skor utawa progres ronde.',
    resumeMatch: 'Terusake Dolanan',
    restartMatch: 'Baleni Saka Wiwitan',
    backToCatalog: 'Bali menyang Katalog',
    escTip: 'Pencet Esc utawa P kapan wae kanggo leren/nerusake.',
    onlinePausedKicker: 'Ruang Multiplayer Leren',
    minimizeWaiting: 'Ringkes ing Ndhuwur',
    expandStatus: 'Tampilake Status',
    youPaused: 'Panjenengan lagi leren dolanan',
    otherPaused: (n) => `${n} lagi ngaso dolanan`,
    playerLeft: (n) => `${n} wis metu saka ruangan`,
    playerDisconnected: (n) => `${n} pedhot sambungane`,
    roomLabel: 'Kode Room',
    playersOnline: (c, t) => `${c}/${t} kasambung`,
    resumeAll: 'Terusake kanggo Kabeh Pemain',
    waitingHostResume: 'Ngenteni Host utawa pemain sing ngaso kanggo nerusake...',
    leaveRoom: 'Metu saka Room',
    eventJoined: (n) => `${n} melu mlebu ruangan`,
    eventPaused: (n) => `${n} ngaso dolanan`,
    eventResumed: (n) => `${n} nerusake dolanan`,
    eventDisconnected: (n) => `${n} pedhot sambungane`,
    eventLeft: (n) => `${n} metu saka ruangan`,
    eventRejoined: (n) => `${n} nyambung maneh`,
  },
  su: {
    pausedKicker: 'Kaulinan Direureuhkeun',
    offlineHeadline: 'Waktu jeung aksi kaulinan eureun samentara',
    offlineHint: 'Teruskeun iraha waé tanpa kaleungitan skor atawa kamajuan ronde.',
    resumeMatch: 'Teruskeun Kaulinan',
    restartMatch: 'Ulangan ti Mimiti',
    backToCatalog: 'Balik ka Katalog',
    escTip: 'Pencét Esc atawa P iraha waé pikeun reureuh/neruskeun.',
    onlinePausedKicker: 'Ruang Multiplayer Reureuh',
    minimizeWaiting: 'Ringkeskeun ka Luhur',
    expandStatus: 'Témbongkeun Status',
    youPaused: 'Anjeun nuju ngareureuhkeun kaulinan',
    otherPaused: (n) => `${n} nuju ngareureuhkeun kaulinan`,
    playerLeft: (n) => `${n} parantos kaluar tina ruangan`,
    playerDisconnected: (n) => `${n} pegat sambunganana`,
    roomLabel: 'Kode Room',
    playersOnline: (c, t) => `${c}/${t} nyambung`,
    resumeAll: 'Teruskeun pikeun Sadaya Pamaén',
    waitingHostResume: 'Ngantosan Host atawa pamaén patali pikeun neruskeun...',
    leaveRoom: 'Kaluar tina Room',
    eventJoined: (n) => `${n} gabung kana ruangan`,
    eventPaused: (n) => `${n} ngareureuhkeun kaulinan`,
    eventResumed: (n) => `${n} neruskeun kaulinan`,
    eventDisconnected: (n) => `${n} pegat sambunganana`,
    eventLeft: (n) => `${n} kaluar tina ruangan`,
    eventRejoined: (n) => `${n} nyambung deui`,
  },
  ar: {
    pausedKicker: 'اللعبة متوقفة مؤقتاً',
    offlineHeadline: 'تم إيقاف المؤقت وحركة اللعب مؤقتاً',
    offlineHint: 'يمكنك الاستئناف في أي وقت دون فقدان النقاط أو التقدم.',
    resumeMatch: 'استئناف اللعبة',
    restartMatch: 'إعادة من البداية',
    backToCatalog: 'العودة إلى الدليل',
    escTip: 'اضغط Esc أو P في أي وقت للإيقاف أو الاستئناف.',
    onlinePausedKicker: 'غرفة اللعب الجماعي متوقفة',
    minimizeWaiting: 'تصغير للشريط العلوي',
    expandStatus: 'عرض التفاصيل',
    youPaused: 'أنت أوقفت المباراة مؤقتاً',
    otherPaused: (n) => `${n} أوقف اللعبة مؤقتاً`,
    playerLeft: (n) => `${n} غادر الغرفة`,
    playerDisconnected: (n) => `انقطع اتصال ${n}`,
    roomLabel: 'رمز الغرفة',
    playersOnline: (c, t) => `${c}/${t} متصل`,
    resumeAll: 'استئناف للجميع',
    waitingHostResume: 'بانتظار المضيف أو اللاعب المعني للاستئناف...',
    leaveRoom: 'مغادرة الغرفة',
    eventJoined: (n) => `انضم ${n} إلى الغرفة`,
    eventPaused: (n) => `أوقف ${n} اللعبة`,
    eventResumed: (n) => `استأنف ${n} اللعبة`,
    eventDisconnected: (n) => `فقد ${n} الاتصال`,
    eventLeft: (n) => `غادر ${n} الغرفة`,
    eventRejoined: (n) => `أعاد ${n} الاتصال`,
  },
};

export const ORIENTATION_BANNER_I18N: Record<GameLanguage, { text: string; dismiss: string }> = {
  id: {
    text: 'Putar ponsel ke mode lanskap (mendatar) untuk bidang permainan lebih lega.',
    dismiss: 'Tutup saran orientasi',
  },
  en: {
    text: 'Rotate your phone to landscape mode for a wider playfield.',
    dismiss: 'Dismiss orientation tip',
  },
  jv: {
    text: 'Puter ponsel menyang mode mendatar (lanskap) supaya layar dolanan luwih jembar.',
    dismiss: 'Tutup saran orientasi',
  },
  su: {
    text: 'Puter ponsél kana mode mendatar (lanskap) sangkan aréna kaulinan leuwih lega.',
    dismiss: 'Tutup saran oriéntasi',
  },
  ar: {
    text: 'أدر هاتفك إلى الوضع الأفقي للحصول على مساحة لعب أوسع.',
    dismiss: 'إغلاق تلميح الاتجاه',
  },
};

/**
 * Curated 5-language HUD / button / status phrase dictionary for the 65 legacy built-in games.
 * Keys are normalized lowercase Indonesian/English labels.
 */
export const IN_GAME_PHRASE_BOOK: Record<string, FiveLangMap> = {
  skor: { id: 'Skor', en: 'Score', jv: 'Skor', su: 'Skor', ar: 'النتيجة' },
  score: { id: 'Skor', en: 'Score', jv: 'Skor', su: 'Skor', ar: 'النتيجة' },
  terbaik: { id: 'Terbaik', en: 'Best', jv: 'Paling Apik', su: 'Pangalusna', ar: 'الأفضل' },
  best: { id: 'Terbaik', en: 'Best', jv: 'Paling Apik', su: 'Pangalusna', ar: 'الأفضل' },
  'skor tertinggi': { id: 'Skor Tertinggi', en: 'High Score', jv: 'Skor Dhuwur', su: 'Skor Pangluhurna', ar: 'أعلى نتيجة' },
  langkah: { id: 'Langkah', en: 'Moves', jv: 'Jangkah', su: 'Léngkah', ar: 'الحركات' },
  moves: { id: 'Langkah', en: 'Moves', jv: 'Jangkah', su: 'Léngkah', ar: 'الحركات' },
  waktu: { id: 'Waktu', en: 'Time', jv: 'Wektu', su: 'Waktu', ar: 'الوقت' },
  time: { id: 'Waktu', en: 'Time', jv: 'Wektu', su: 'Waktu', ar: 'الوقت' },
  nyawa: { id: 'Nyawa', en: 'Lives', jv: 'Nyawa', su: 'Nyawa', ar: 'الأرواح' },
  lives: { id: 'Nyawa', en: 'Lives', jv: 'Nyawa', su: 'Nyawa', ar: 'الأرواح' },
  ronde: { id: 'Ronde', en: 'Round', jv: 'Ronde', su: 'Ronde', ar: 'الجولة' },
  round: { id: 'Ronde', en: 'Round', jv: 'Ronde', su: 'Ronde', ar: 'الجولة' },
  level: { id: 'Level', en: 'Level', jv: 'Tataran', su: 'Tingkat', ar: 'المستوى' },
  kombo: { id: 'Kombo', en: 'Combo', jv: 'Kombo', su: 'Kombo', ar: 'التتابع' },
  combo: { id: 'Kombo', en: 'Combo', jv: 'Kombo', su: 'Kombo', ar: 'التتابع' },
  target: { id: 'Target', en: 'Target', jv: 'Target', su: 'Targét', ar: 'الهدف' },
  giliran: { id: 'Giliran', en: 'Turn', jv: 'Giliran', su: 'Giliran', ar: 'الدور' },
  turn: { id: 'Giliran', en: 'Turn', jv: 'Giliran', su: 'Giliran', ar: 'الدور' },
  'giliran anda': { id: 'Giliran Anda', en: 'Your Turn', jv: 'Giliran Panjenengan', su: 'Giliran Anjeun', ar: 'دورك الآن' },
  'your turn': { id: 'Giliran Anda', en: 'Your Turn', jv: 'Giliran Panjenengan', su: 'Giliran Anjeun', ar: 'دورك الآن' },
  'giliran bot': { id: 'Giliran Bot', en: 'Bot Turn', jv: 'Giliran Bot', su: 'Giliran Bot', ar: 'دور البوت' },
  'bot turn': { id: 'Giliran Bot', en: 'Bot Turn', jv: 'Giliran Bot', su: 'Giliran Bot', ar: 'دور البوت' },
  mulai: { id: 'Mulai', en: 'Start', jv: 'Wiwiti', su: 'Mimitian', ar: 'ابدأ' },
  start: { id: 'Mulai', en: 'Start', jv: 'Wiwiti', su: 'Mimitian', ar: 'ابدأ' },
  'mulai permainan': { id: 'Mulai Permainan', en: 'Start Game', jv: 'Wiwiti Dolanan', su: 'Mimitian Kaulinan', ar: 'ابدأ اللعبة' },
  'start game': { id: 'Mulai Permainan', en: 'Start Game', jv: 'Wiwiti Dolanan', su: 'Mimitian Kaulinan', ar: 'ابدأ اللعبة' },
  'main lagi': { id: 'Main Lagi', en: 'Play Again', jv: 'Main Maneh', su: 'Ulin Deui', ar: 'العب مجدداً' },
  'play again': { id: 'Main Lagi', en: 'Play Again', jv: 'Main Maneh', su: 'Ulin Deui', ar: 'العب مجدداً' },
  ulangi: { id: 'Ulangi', en: 'Restart', jv: 'Baleni', su: 'Ulangan', ar: 'إعادة' },
  restart: { id: 'Ulangi', en: 'Restart', jv: 'Baleni', su: 'Ulangan', ar: 'إعادة' },
  reset: { id: 'Ulangi', en: 'Reset', jv: 'Baleni', su: 'Ulangan', ar: 'إعادة تعيين' },
  urungkan: { id: 'Urungkan', en: 'Undo', jv: 'Batalake', su: 'Bolaykeun', ar: 'تراجع' },
  undo: { id: 'Urungkan', en: 'Undo', jv: 'Batalake', su: 'Bolaykeun', ar: 'تراجع' },
  petunjuk: { id: 'Petunjuk', en: 'Hint', jv: 'Pituduh', su: 'Pituduh', ar: 'تلميح' },
  hint: { id: 'Petunjuk', en: 'Hint', jv: 'Pituduh', su: 'Pituduh', ar: 'تلميح' },
  cek: { id: 'Cek', en: 'Check', jv: 'Priksa', su: 'Pariksa', ar: 'تحقق' },
  check: { id: 'Cek', en: 'Check', jv: 'Priksa', su: 'Pariksa', ar: 'تحقق' },
  kirim: { id: 'Kirim', en: 'Submit', jv: 'Kirim', su: 'Kirim', ar: 'إرسال' },
  submit: { id: 'Kirim', en: 'Submit', jv: 'Kirim', su: 'Kirim', ar: 'إرسال' },
  hapus: { id: 'Hapus', en: 'Clear', jv: 'Busak', su: 'Hapus', ar: 'مسح' },
  clear: { id: 'Hapus', en: 'Clear', jv: 'Busak', su: 'Hapus', ar: 'مسح' },
  lanjut: { id: 'Lanjut', en: 'Continue', jv: 'Terusake', su: 'Teruskeun', ar: 'متابعة' },
  berikutnya: { id: 'Berikutnya', en: 'Next', jv: 'Sabanjure', su: 'Salajengna', ar: 'التالي' },
  next: { id: 'Berikutnya', en: 'Next', jv: 'Sabanjure', su: 'Salajengna', ar: 'التالي' },
  mudah: { id: 'Mudah', en: 'Easy', jv: 'Gampang', su: 'Gampang', ar: 'سهل' },
  easy: { id: 'Mudah', en: 'Easy', jv: 'Gampang', su: 'Gampang', ar: 'سهل' },
  sedang: { id: 'Sedang', en: 'Medium', jv: 'Sedheng', su: 'Sedeng', ar: 'متوسط' },
  medium: { id: 'Sedang', en: 'Medium', jv: 'Sedheng', su: 'Sedeng', ar: 'متوسط' },
  sulit: { id: 'Sulit', en: 'Hard', jv: 'Angel', su: 'Hésé', ar: 'صعب' },
  hard: { id: 'Sulit', en: 'Hard', jv: 'Angel', su: 'Hésé', ar: 'صعب' },
  'anda menang': { id: 'Anda Menang!', en: 'You Win!', jv: 'Panjenengan Menang!', su: 'Anjeun Meunang!', ar: 'لقد فزت!' },
  'anda menang!': { id: 'Anda Menang!', en: 'You Win!', jv: 'Panjenengan Menang!', su: 'Anjeun Meunang!', ar: 'لقد فزت!' },
  'you win!': { id: 'Anda Menang!', en: 'You Win!', jv: 'Panjenengan Menang!', su: 'Anjeun Meunang!', ar: 'لقد فزت!' },
  menang: { id: 'Menang', en: 'Victory', jv: 'Menang', su: 'Meunang', ar: 'فوز' },
  kalah: { id: 'Kalah', en: 'Defeat', jv: 'Kalah', su: 'Éléh', ar: 'خسارة' },
  'permainan selesai': { id: 'Permainan Selesai', en: 'Game Over', jv: 'Dolanan Rampung', su: 'Kaulinan Réngsé', ar: 'انتهت اللعبة' },
  'game over': { id: 'Permainan Selesai', en: 'Game Over', jv: 'Dolanan Rampung', su: 'Kaulinan Réngsé', ar: 'انتهت اللعبة' },
  seri: { id: 'Seri', en: 'Draw', jv: 'Imbang', su: 'Seri', ar: 'تعادل' },
  draw: { id: 'Seri', en: 'Draw', jv: 'Imbang', su: 'Seri', ar: 'تعادل' },
  'simpan skor': { id: 'Simpan Skor', en: 'Save Score', jv: 'Simpen Skor', su: 'Simpen Skor', ar: 'حفظ النتيجة' },
  'save score': { id: 'Simpan Skor', en: 'Save Score', jv: 'Simpen Skor', su: 'Simpen Skor', ar: 'حفظ النتيجة' },
  'lempar dadu': { id: 'Lempar Dadu', en: 'Roll Dice', jv: 'Unjal Dadu', su: 'Alungkeun Dadu', ar: 'ارمِ النرد' },
  'roll dice': { id: 'Lempar Dadu', en: 'Roll Dice', jv: 'Unjal Dadu', su: 'Alungkeun Dadu', ar: 'ارمِ النرد' },
  'tarik kartu': { id: 'Tarik Kartu', en: 'Draw Card', jv: 'Jupuk Kertu', su: 'Tarik Kartu', ar: 'اسحب بطاقة' },
  'draw card': { id: 'Tarik Kartu', en: 'Draw Card', jv: 'Jupuk Kertu', su: 'Tarik Kartu', ar: 'اسحب بطاقة' },
  'akhiri giliran': { id: 'Akhiri Giliran', en: 'End Turn', jv: 'Pungkasi Giliran', su: 'Réngsékeun Giliran', ar: 'إنهاء الدور' },
  'end turn': { id: 'Akhiri Giliran', en: 'End Turn', jv: 'Pungkasi Giliran', su: 'Réngsékeun Giliran', ar: 'إنهاء الدور' },
  'pemain 1': { id: 'Pemain 1', en: 'Player 1', jv: 'Pemain 1', su: 'Pamaén 1', ar: 'اللاعب 1' },
  'pemain 2': { id: 'Pemain 2', en: 'Player 2', jv: 'Pemain 2', su: 'Pamaén 2', ar: 'اللاعب 2' },
  'player 1': { id: 'Pemain 1', en: 'Player 1', jv: 'Pemain 1', su: 'Pamaén 1', ar: 'اللاعب 1' },
  'player 2': { id: 'Pemain 2', en: 'Player 2', jv: 'Pemain 2', su: 'Pamaén 2', ar: 'اللاعب 2' },
  emas: { id: 'Emas', en: 'Gold', jv: 'Emas', su: 'Emas', ar: 'الذهب' },
  energi: { id: 'Energi', en: 'Energy', jv: 'Energi', su: 'Énérgi', ar: 'الطاقة' },
  perisai: { id: 'Perisai', en: 'Shield', jv: 'Tameng', su: 'Taméng', ar: 'الدرع' },
  gelombang: { id: 'Gelombang', en: 'Wave', jv: 'Gelombang', su: 'Gelombang', ar: 'الموجة' },
  akurasi: { id: 'Akurasi', en: 'Accuracy', jv: 'Akurasi', su: 'Akurasi', ar: 'الدقة' },
  bendera: { id: 'Mode Bendera', en: 'Flag Mode', jv: 'Mode Gendera', su: 'Mode Bandéra', ar: 'وضع العلم' },
  'buka kotak': { id: 'Buka Kotak', en: 'Reveal Tile', jv: 'Bukak Kothak', su: 'Buka Kotak', ar: 'كشف المربع' },
  'sisa ranjau': { id: 'Sisa Ranjau', en: 'Mines Left', jv: 'Sisa Ranjau', su: 'Sésa Ranjau', ar: 'الألغام المتبقية' },
  'tebak kata': { id: 'Tebak Kata', en: 'Guess Word', jv: 'Bedhek Tembung', su: 'Tebak Kecap', ar: 'خمّن الكلمة' },
  mendatar: { id: 'Mendatar', en: 'Across', jv: 'Mendatar', su: 'Ngadatang', ar: 'أفقي' },
  menurun: { id: 'Menurun', en: 'Down', jv: 'Mudhun', su: 'Nurun', ar: 'عمودي' },
  benar: { id: 'Benar', en: 'Correct', jv: 'Bener', su: 'Bener', ar: 'صحيح' },
  salah: { id: 'Salah', en: 'Wrong', jv: 'Salah', su: 'Salah', ar: 'خطأ' },
  pasangan: { id: 'Pasangan', en: 'Pairs', jv: 'Pasangan', su: 'Pasangan', ar: 'الأزواج' },
  atas: { id: 'Atas', en: 'Up', jv: 'Ndhuwur', su: 'Luhur', ar: 'أعلى' },
  bawah: { id: 'Bawah', en: 'Down', jv: 'Ngisor', su: 'Handap', ar: 'أسفل' },
  kiri: { id: 'Kiri', en: 'Left', jv: 'Kiwa', su: 'Kénca', ar: 'يسار' },
  kanan: { id: 'Kanan', en: 'Right', jv: 'Tengen', su: 'Katuhu', ar: 'يمين' },
  putar: { id: 'Putar', en: 'Rotate', jv: 'Puter', su: 'Puter', ar: 'تدوير' },
  jatuhkan: { id: 'Jatuhkan', en: 'Drop', jv: 'Tibaake', su: 'Muragkeun', ar: 'إسقاط' },
  tertinggi: { id: 'Tertinggi', en: 'Best', jv: 'Paling Dhuwur', su: 'Pangluhurna', ar: 'الأعلى' },
  'ubin maks': { id: 'Ubin Maks', en: 'Top Tile', jv: 'Ubin Maks', su: 'Ubin Maks', ar: 'أعلى بلاطة' },
  'top tile': { id: 'Ubin Maks', en: 'Top Tile', jv: 'Ubin Maks', su: 'Ubin Maks', ar: 'أعلى بلاطة' },
  rekor: { id: 'Rekor', en: 'Record', jv: 'Rekor', su: 'Rékor', ar: 'الرقم القياسي' },
  record: { id: 'Rekor', en: 'Record', jv: 'Rekor', su: 'Rékor', ar: 'الرقم القياسي' },
  poin: { id: 'Poin', en: 'Points', jv: 'Poin', su: 'Poin', ar: 'النقاط' },
  points: { id: 'Poin', en: 'Points', jv: 'Poin', su: 'Poin', ar: 'النقاط' },
  koin: { id: 'Koin', en: 'Coins', jv: 'Koin', su: 'Koin', ar: 'العملات' },
  coins: { id: 'Koin', en: 'Coins', jv: 'Koin', su: 'Koin', ar: 'العملات' },
  bintang: { id: 'Bintang', en: 'Stars', jv: 'Lintang', su: 'Béntang', ar: 'النجوم' },
  stars: { id: 'Bintang', en: 'Stars', jv: 'Lintang', su: 'Béntang', ar: 'النجوم' },
  percobaan: { id: 'Percobaan', en: 'Attempts', jv: 'Coba', su: 'Percobaan', ar: 'المحاولات' },
  attempts: { id: 'Percobaan', en: 'Attempts', jv: 'Coba', su: 'Percobaan', ar: 'المحاولات' },
  sisa: { id: 'Sisa', en: 'Left', jv: 'Sisa', su: 'Sésa', ar: 'المتبقي' },
  total: { id: 'Total', en: 'Total', jv: 'Gunggung', su: 'Jumlah', ar: 'المجموع' },
  'tidak ada langkah tersisa': {
    id: 'Tidak Ada Langkah Tersisa',
    en: 'No Moves Remaining',
    jv: 'Ora Ana Jangkah Maneh',
    su: 'Taya Léngkah deui',
    ar: 'لا توجد حركات متبقية',
  },
  'no moves remaining': {
    id: 'Tidak Ada Langkah Tersisa',
    en: 'No Moves Remaining',
    jv: 'Ora Ana Jangkah Maneh',
    su: 'Taya Léngkah deui',
    ar: 'لا توجد حركات متبقية',
  },
  'geser (swipe) di papan, gunakan tombol panah / wasd, atau tombol arah di atas.': {
    id: 'Geser (swipe) di papan, gunakan tombol panah / WASD, atau tombol arah di atas.',
    en: 'Swipe directly on the board, use Arrow keys / WASD, or tap the directional buttons.',
    jv: 'Geser ing papan, gunakake tombol panah / WASD, utawa tombol arah ing ndhuwur.',
    su: 'Gésér dina papan, anggo tombol panah / WASD, atanapi tombol arah di luhur.',
    ar: 'اسحب على اللوحة، أو استخدم مفاتيح الأسهم / WASD، أو أزرار الاتجاه أعلاه.',
  },
  tembak: { id: 'Tembak', en: 'Fire', jv: 'Tembak', su: 'Témbak', ar: 'إطلاق' },
  serang: { id: 'Serang', en: 'Attack', jv: 'Serang', su: 'Serang', ar: 'هجوم' },
  bertahan: { id: 'Bertahan', en: 'Defend', jv: 'Bertahan', su: 'Bertahan', ar: 'دفاع' },
  'lintasan baru': { id: 'Lintasan Baru', en: 'New Track', jv: 'Lintasan Anyar', su: 'Lintasan Anyar', ar: 'مسار جديد' },
  'new track': { id: 'Lintasan Baru', en: 'New Track', jv: 'Lintasan Anyar', su: 'Lintasan Anyar', ar: 'مسار جديد' },
  'mode buka petak': { id: 'Mode Buka Petak', en: 'Open Cell Mode', jv: 'Mode Bukak Kothak', su: 'Mode Buka Kotak', ar: 'وضع فتح الخانة' },
  'open cell mode': { id: 'Mode Buka Petak', en: 'Open Cell Mode', jv: 'Mode Bukak Kothak', su: 'Mode Buka Kotak', ar: 'وضع فتح الخانة' },
  'mode bendera': { id: 'Mode Bendera', en: 'Flag Mode', jv: 'Mode Gendera', su: 'Mode Bandéra', ar: 'وضع العلم' },
  'flag mode': { id: 'Mode Bendera', en: 'Flag Mode', jv: 'Mode Gendera', su: 'Mode Bandéra', ar: 'وضع العلم' },
  'papan baru': { id: 'Papan Baru', en: 'New Board', jv: 'Papan Anyar', su: 'Papan Anyar', ar: 'لوحة جديدة' },
  'new board': { id: 'Papan Baru', en: 'New Board', jv: 'Papan Anyar', su: 'Papan Anyar', ar: 'لوحة جديدة' },
  'anda (hitam)': { id: 'Anda (Hitam)', en: 'You (Dark)', jv: 'Panjenengan (Ireng)', su: 'Anjeun (Hideung)', ar: 'أنت (الأسود)' },
  'you (dark)': { id: 'Anda (Hitam)', en: 'You (Dark)', jv: 'Panjenengan (Ireng)', su: 'Anjeun (Hideung)', ar: 'أنت (الأسود)' },
  'bot (putih)': { id: 'Bot (Putih)', en: 'Bot (Light)', jv: 'Bot (Putih)', su: 'Bot (Bodas)', ar: 'البوت (الأبيض)' },
  'bot (light)': { id: 'Bot (Putih)', en: 'Bot (Light)', jv: 'Bot (Putih)', su: 'Bot (Bodas)', ar: 'البوت (الأبيض)' },
  santai: { id: 'Santai', en: 'Easy', jv: 'Santai', su: 'Santai', ar: 'سهل' },
  taktis: { id: 'Taktis', en: 'Medium', jv: 'Taktis', su: 'Taktis', ar: 'تكتيكي' },
  ahli: { id: 'Ahli', en: 'Expert', jv: 'Ahli', su: 'Ahli', ar: 'خبير' },
  expert: { id: 'Ahli', en: 'Expert', jv: 'Ahli', su: 'Ahli', ar: 'خبير' },
  normal: { id: 'Normal', en: 'Normal', jv: 'Normal', su: 'Normal', ar: 'عادي' },
  ulang: { id: 'Ulang', en: 'Reset', jv: 'Baleni', su: 'Ulangan', ar: 'إعادة' },
  'mulai ulang': { id: 'Mulai Ulang', en: 'Restart', jv: 'Wiwiti Maneh', su: 'Mimitian Deui', ar: 'إعادة البدء' },
  'permainan baru': { id: 'Permainan Baru', en: 'New Game', jv: 'Dolanan Anyar', su: 'Kaulinan Anyar', ar: 'لعبة جديدة' },
  'new game': { id: 'Permainan Baru', en: 'New Game', jv: 'Dolanan Anyar', su: 'Kaulinan Anyar', ar: 'لعبة جديدة' },
  'mulai game': { id: 'Mulai Game', en: 'Start Game', jv: 'Wiwiti Dolanan', su: 'Mimitian Kaulinan', ar: 'ابدأ اللعبة' },
  'skor akhir': { id: 'Skor Akhir', en: 'Final Score', jv: 'Skor Pungkasan', su: 'Skor Tungtung', ar: 'النتيجة النهائية' },
  'final score': { id: 'Skor Akhir', en: 'Final Score', jv: 'Skor Pungkasan', su: 'Skor Tungtung', ar: 'النتيجة النهائية' },
  'skor anda': { id: 'Skor Anda', en: 'Your Score', jv: 'Skor Panjenengan', su: 'Skor Anjeun', ar: 'نتيجتك' },
  'your score': { id: 'Skor Anda', en: 'Your Score', jv: 'Skor Panjenengan', su: 'Skor Anjeun', ar: 'نتيجتك' },
  'skor bot': { id: 'Skor Bot', en: 'Bot Score', jv: 'Skor Bot', su: 'Skor Bot', ar: 'نتيجة البوت' },
  'waktu tersisa': { id: 'Waktu Tersisa', en: 'Time Left', jv: 'Wektu Sisa', su: 'Waktu Sésa', ar: 'الوقت المتبقي' },
  'time left': { id: 'Waktu Tersisa', en: 'Time Left', jv: 'Wektu Sisa', su: 'Waktu Sésa', ar: 'الوقت المتبقي' },
  'langkah tersisa': { id: 'Langkah Tersisa', en: 'Moves Left', jv: 'Jangkah Sisa', su: 'Léngkah Sésa', ar: 'الحركات المتبقية' },
  'moves left': { id: 'Langkah Tersisa', en: 'Moves Left', jv: 'Jangkah Sisa', su: 'Léngkah Sésa', ar: 'الحركات المتبقية' },
  'nyawa tersisa': { id: 'Nyawa Tersisa', en: 'Lives Left', jv: 'Nyawa Sisa', su: 'Nyawa Sésa', ar: 'الأرواح المتبقية' },
  'coba lagi': { id: 'Coba Lagi', en: 'Try Again', jv: 'Coba Maneh', su: 'Coba Deui', ar: 'حاول مجدداً' },
  'try again': { id: 'Coba Lagi', en: 'Try Again', jv: 'Coba Maneh', su: 'Coba Deui', ar: 'حاول مجدداً' },
  lewati: { id: 'Lewati', en: 'Skip', jv: 'Liwati', su: 'Liwatkeun', ar: 'تخطي' },
  skip: { id: 'Lewati', en: 'Skip', jv: 'Liwati', su: 'Liwatkeun', ar: 'تخطي' },
  jawab: { id: 'Jawab', en: 'Answer', jv: 'Wangsuli', su: 'Jawab', ar: 'إجابة' },
  answer: { id: 'Jawab', en: 'Answer', jv: 'Wangsuli', su: 'Jawab', ar: 'إجابة' },
  'kirim jawaban': { id: 'Kirim Jawaban', en: 'Submit Answer', jv: 'Kirim Wangsulan', su: 'Kirim Jawaban', ar: 'إرسال الإجابة' },
  'submit answer': { id: 'Kirim Jawaban', en: 'Submit Answer', jv: 'Kirim Wangsulan', su: 'Kirim Jawaban', ar: 'إرسال الإجابة' },
  acak: { id: 'Acak', en: 'Shuffle', jv: 'Acak', su: 'Acak', ar: 'خلط' },
  shuffle: { id: 'Acak', en: 'Shuffle', jv: 'Acak', su: 'Acak', ar: 'خلط' },
  tahan: { id: 'Tahan', en: 'Hold', jv: 'Tahan', su: 'Tahan', ar: 'تثبيت' },
  hold: { id: 'Tahan', en: 'Hold', jv: 'Tahan', su: 'Tahan', ar: 'تثبيت' },
  lompat: { id: 'Lompat', en: 'Jump', jv: 'Mlumpat', su: 'Luncat', ar: 'قفز' },
  jump: { id: 'Lompat', en: 'Jump', jv: 'Mlumpat', su: 'Luncat', ar: 'قفز' },
  kecepatan: { id: 'Kecepatan', en: 'Speed', jv: 'Kacepetan', su: 'Kagancangan', ar: 'السرعة' },
  speed: { id: 'Kecepatan', en: 'Speed', jv: 'Kacepetan', su: 'Kagancangan', ar: 'السرعة' },
  jarak: { id: 'Jarak', en: 'Distance', jv: 'Jarak', su: 'Jarak', ar: 'المسافة' },
  distance: { id: 'Jarak', en: 'Distance', jv: 'Jarak', su: 'Jarak', ar: 'المسافة' },
  kesehatan: { id: 'Kesehatan', en: 'Health', jv: 'Kasarasan', su: 'Kaséhatan', ar: 'الصحة' },
  health: { id: 'Kesehatan', en: 'Health', jv: 'Kasarasan', su: 'Kaséhatan', ar: 'الصحة' },
  musuh: { id: 'Musuh', en: 'Enemies', jv: 'Mungsuh', su: 'Musuh', ar: 'الأعداء' },
  enemies: { id: 'Musuh', en: 'Enemies', jv: 'Mungsuh', su: 'Musuh', ar: 'الأعداء' },
  upgrade: { id: 'Tingkatkan', en: 'Upgrade', jv: 'Undhakake', su: 'Tingkatkeun', ar: 'ترقية' },
  tingkatkan: { id: 'Tingkatkan', en: 'Upgrade', jv: 'Undhakake', su: 'Tingkatkeun', ar: 'ترقية' },
  beli: { id: 'Beli', en: 'Buy', jv: 'Tuku', su: 'Meuli', ar: 'شراء' },
  buy: { id: 'Beli', en: 'Buy', jv: 'Tuku', su: 'Meuli', ar: 'شراء' },
  jual: { id: 'Jual', en: 'Sell', jv: 'Adol', su: 'Ngajual', ar: 'بيع' },
  sell: { id: 'Jual', en: 'Sell', jv: 'Adol', su: 'Ngajual', ar: 'بيع' },
  bangun: { id: 'Bangun', en: 'Build', jv: 'Bangun', su: 'Wangun', ar: 'بناء' },
  build: { id: 'Bangun', en: 'Build', jv: 'Bangun', su: 'Wangun', ar: 'بناء' },
  hit: { id: 'Tambah Kartu', en: 'Hit', jv: 'Tambah Kertu', su: 'Tambah Kartu', ar: 'اسحب بطاقة' },
  stand: { id: 'Tahan', en: 'Stand', jv: 'Cukup', su: 'Cekap', ar: 'توقف' },
  deal: { id: 'Bagikan', en: 'Deal', jv: 'Bagi Kertu', su: 'Bagikeun', ar: 'توزيع' },
  'bagikan kartu': { id: 'Bagikan Kartu', en: 'Deal Cards', jv: 'Bagi Kertu', su: 'Bagikeun Kartu', ar: 'توزيع البطاقات' },
  'deal cards': { id: 'Bagikan Kartu', en: 'Deal Cards', jv: 'Bagi Kertu', su: 'Bagikeun Kartu', ar: 'توزيع البطاقات' },
  pemenang: { id: 'Pemenang', en: 'Winner', jv: 'Pemenang', su: 'Nu Meunang', ar: 'الفائز' },
  winner: { id: 'Pemenang', en: 'Winner', jv: 'Pemenang', su: 'Nu Meunang', ar: 'الفائز' },
  babak: { id: 'Babak', en: 'Stage', jv: 'Babak', su: 'Babak', ar: 'المرحلة' },
  stage: { id: 'Babak', en: 'Stage', jv: 'Babak', su: 'Babak', ar: 'المرحلة' },
  soal: { id: 'Soal', en: 'Question', jv: 'Pitakon', su: 'Patarosan', ar: 'السؤال' },
  question: { id: 'Soal', en: 'Question', jv: 'Pitakon', su: 'Patarosan', ar: 'السؤال' },
  pertanyaan: { id: 'Pertanyaan', en: 'Question', jv: 'Pitakon', su: 'Patarosan', ar: 'السؤال' },
  siap: { id: 'Siap', en: 'Ready', jv: 'Siap', su: 'Siap', ar: 'جاهز' },
  ready: { id: 'Siap', en: 'Ready', jv: 'Siap', su: 'Siap', ar: 'جاهز' },
  selesai: { id: 'Selesai', en: 'Done', jv: 'Rampung', su: 'Réngsé', ar: 'تم' },
  done: { id: 'Selesai', en: 'Done', jv: 'Rampung', su: 'Réngsé', ar: 'تم' },
  pilih: { id: 'Pilih', en: 'Select', jv: 'Pilih', su: 'Pilih', ar: 'اختر' },
  select: { id: 'Pilih', en: 'Select', jv: 'Pilih', su: 'Pilih', ar: 'اختر' },
  batal: { id: 'Batal', en: 'Cancel', jv: 'Batal', su: 'Bolay', ar: 'إلغاء' },
  cancel: { id: 'Batal', en: 'Cancel', jv: 'Batal', su: 'Bolay', ar: 'إلغاء' },
  simpan: { id: 'Simpan', en: 'Save', jv: 'Simpen', su: 'Simpen', ar: 'حفظ' },
  save: { id: 'Simpan', en: 'Save', jv: 'Simpen', su: 'Simpen', ar: 'حفظ' },
  tutup: { id: 'Tutup', en: 'Close', jv: 'Tutup', su: 'Tutup', ar: 'إغلاق' },
  close: { id: 'Tutup', en: 'Close', jv: 'Tutup', su: 'Tutup', ar: 'إغلاق' },
  'cara main': { id: 'Cara Main', en: 'How to Play', jv: 'Cara Dolanan', su: 'Cara Ulin', ar: 'طريقة اللعب' },
  'how to play': { id: 'Cara Main', en: 'How to Play', jv: 'Cara Dolanan', su: 'Cara Ulin', ar: 'طريقة اللعب' },
  aturan: { id: 'Aturan', en: 'Rules', jv: 'Aturan', su: 'Aturan', ar: 'القواعد' },
  rules: { id: 'Aturan', en: 'Rules', jv: 'Aturan', su: 'Aturan', ar: 'القواعد' },
  'target skor': { id: 'Target Skor', en: 'Target Score', jv: 'Target Skor', su: 'Targét Skor', ar: 'النتيجة المستهدفة' },
  'lanjut ronde': { id: 'Lanjut Ronde', en: 'Next Round', jv: 'Ronde Sabanjure', su: 'Ronde Salajengna', ar: 'الجولة التالية' },
  'next round': { id: 'Lanjut Ronde', en: 'Next Round', jv: 'Ronde Sabanjure', su: 'Ronde Salajengna', ar: 'الجولة التالية' },
  'benar!': { id: 'Benar!', en: 'Correct!', jv: 'Bener!', su: 'Bener!', ar: 'صحيح!' },
  'salah!': { id: 'Salah!', en: 'Wrong!', jv: 'Salah!', su: 'Salah!', ar: 'خطأ!' },
  'menang!': { id: 'Menang!', en: 'Victory!', jv: 'Menang!', su: 'Meunang!', ar: 'فوز!' },
  'kalah!': { id: 'Kalah!', en: 'Defeat!', jv: 'Kalah!', su: 'Éléh!', ar: 'خسارة!' },
};

const DYNAMIC_PREFIX_PATTERNS: { regex: RegExp; key: string }[] = [
  { regex: /^(skor akhir|final score)(\s*[:·]?\s*[\d.,/+\-%]*)$/i, key: 'skor akhir' },
  { regex: /^(skor tertinggi|high score)(\s*[:·]?\s*[\d.,/+\-%]*)$/i, key: 'skor tertinggi' },
  { regex: /^(skor anda|your score)(\s*[:·]?\s*[\d.,/+\-%]*)$/i, key: 'skor anda' },
  { regex: /^(skor bot|bot score)(\s*[:·]?\s*[\d.,/+\-%]*)$/i, key: 'skor bot' },
  { regex: /^(skor|score)(\s*[:·]?\s*[\d.,/+\-%a-zA-Z]*)$/i, key: 'skor' },
  { regex: /^(tertinggi|terbaik|best)(\s*[:·]?\s*[\d.,/+\-%]*)$/i, key: 'tertinggi' },
  { regex: /^(rekor|record)(\s*[:·]?\s*[\d.,/+\-%]*)$/i, key: 'rekor' },
  { regex: /^(langkah tersisa|moves left)(\s*[:·]?\s*[\d.,/+\-%]*)$/i, key: 'langkah tersisa' },
  { regex: /^(langkah|moves?)(\s*[:·]?\s*[\d.,/+\-%]*)$/i, key: 'langkah' },
  { regex: /^(waktu tersisa|time left)(\s*[:·]?\s*[\d.:/msd]+)$/i, key: 'waktu tersisa' },
  { regex: /^(waktu|time)(\s*[:·]?\s*[\d.:/msd]+)$/i, key: 'waktu' },
  { regex: /^(nyawa tersisa|lives left)(\s*[:·]?\s*[\d.,/+\-%♥❤]*)$/i, key: 'nyawa tersisa' },
  { regex: /^(nyawa|lives?)(\s*[:·]?\s*[\d.,/+\-%♥❤]*)$/i, key: 'nyawa' },
  { regex: /^(ronde|round)(\s*[:·]?\s*[\d.,/]+)$/i, key: 'ronde' },
  { regex: /^(babak|stage)(\s*[:·]?\s*[\d.,/]+)$/i, key: 'babak' },
  { regex: /^(soal|pertanyaan|question)(\s*[:·#]?\s*[\d.,/]+)$/i, key: 'soal' },
  { regex: /^(level)(\s*[:·]?\s*[\d.,/]+)$/i, key: 'level' },
  { regex: /^(kombo|combo)(\s*[:·]?\s*x?[\d.,/+]+)$/i, key: 'kombo' },
  { regex: /^(target)(\s*[:·]?\s*[\d.,/]+)$/i, key: 'target' },
  { regex: /^(gelombang|wave)(\s*[:·]?\s*[\d.,/]+)$/i, key: 'gelombang' },
  { regex: /^(poin|points?)(\s*[:·]?\s*[\d.,/+]+)$/i, key: 'poin' },
  { regex: /^(koin|coins?)(\s*[:·]?\s*[\d.,/+]+)$/i, key: 'koin' },
  { regex: /^(bintang|stars?)(\s*[:·]?\s*[\d.,/+]+)$/i, key: 'bintang' },
  { regex: /^(emas|gold)(\s*[:·]?\s*[\d.,/+]+)$/i, key: 'emas' },
  { regex: /^(energi|energy)(\s*[:·]?\s*[\d.,/]+)$/i, key: 'energi' },
  { regex: /^(perisai|shield)(\s*[:·]?\s*[\d.,/]+)$/i, key: 'perisai' },
  { regex: /^(kesehatan|health)(\s*[:·]?\s*[\d.,/%]+)$/i, key: 'kesehatan' },
  { regex: /^(kecepatan|speed)(\s*[:·]?\s*[\d.,/a-zA-Z]+)$/i, key: 'kecepatan' },
  { regex: /^(jarak|distance)(\s*[:·]?\s*[\d.,/a-zA-Z]+)$/i, key: 'jarak' },
  { regex: /^(akurasi|accuracy)(\s*[:·]?\s*[\d.,/%]+)$/i, key: 'akurasi' },
  { regex: /^(percobaan|attempts?)(\s*[:·]?\s*[\d.,/]+)$/i, key: 'percobaan' },
  { regex: /^(pasangan|pairs?)(\s*[:·]?\s*[\d.,/]+)$/i, key: 'pasangan' },
  { regex: /^(sisa ranjau|mines left)(\s*[:·]?\s*[\d.,/]+)$/i, key: 'sisa ranjau' },
  { regex: /^(total)(\s*[:·]?\s*[\d.,/+]+)$/i, key: 'total' },
];

/**
 * Translates common in-game HUD labels, buttons, and dynamic counters into all 5 languages.
 * Strictly preserves single-letter puzzle tiles, pure numbers, URLs, and unrecognized game-specific data.
 */
export function translateInGameText(rawText: string, targetLang: GameLanguage): string {
  const trimmed = rawText.trim();
  if (!trimmed || trimmed.length <= 1) return rawText;
  if (/^[\d\s.,:%+\-×÷=()/!?#]+$/.test(trimmed)) return rawText;
  if (/^https?:\/\/|^[a-z0-9-]+\.vz\.gay/i.test(trimmed)) return rawText;

  const leadingWs = rawText.slice(0, rawText.indexOf(trimmed));
  const trailingWs = rawText.slice(rawText.indexOf(trimmed) + trimmed.length);
  const normalized = trimmed.toLowerCase().replace(/\s+/g, ' ');

  const exact = IN_GAME_PHRASE_BOOK[normalized];
  if (exact) {
    return `${leadingWs}${exact[targetLang]}${trailingWs}`;
  }

  for (const pat of DYNAMIC_PREFIX_PATTERNS) {
    const match = pat.regex.exec(trimmed);
    if (match) {
      const entry = IN_GAME_PHRASE_BOOK[pat.key];
      if (entry) {
        return `${leadingWs}${entry[targetLang]}${match[2]}${trailingWs}`;
      }
    }
  }

  // Handle "Label: Value" patterns when label is in phrase book
  const colonIdx = trimmed.indexOf(':');
  if (colonIdx > 1 && colonIdx < 24) {
    const labelPart = trimmed.slice(0, colonIdx).trim().toLowerCase();
    const restPart = trimmed.slice(colonIdx);
    const labelEntry = IN_GAME_PHRASE_BOOK[labelPart];
    if (labelEntry) {
      return `${leadingWs}${labelEntry[targetLang]}${restPart}${trailingWs}`;
    }
  }

  return rawText;
}

/**
 * Returns true if the text is already predominantly in the target script (e.g. Arabic letters).
 */
export function isAlreadyInTargetScript(text: string, targetLang: GameLanguage): boolean {
  if (targetLang === 'ar') {
    const hasArabic = /[\u0600-\u06FF]/.test(text);
    const hasLatinWords = /[A-Za-z]{3,}/.test(text);
    return hasArabic && !hasLatinWords;
  }
  return false;
}

/**
 * Determines whether a visible DOM text node inside one of the 65 classic games
 * should be sent to the server-cached Gemini batch translator when not covered by the static phrase book.
 */
export function shouldRequestServerTranslation(rawText: string, targetLang: GameLanguage): boolean {
  if (targetLang === 'id' || targetLang === 'en') return false;
  const trimmed = rawText.trim();
  if (!trimmed || trimmed.length < 2 || trimmed.length > 260) return false;
  // Skip pure numbers, punctuation, symbols, single puzzle tiles, or emoji-only nodes
  if (/^[\d\s.,:%+\-×÷=()/!?#♥❤★☆♦♠♣•·|<>[\]{}~`^_$@&*]+$/.test(trimmed)) return false;
  // Skip short ALL-CAPS puzzle tokens or codes (e.g. "WASD", "P1", "2P", "OK", "HP", "AI", "MP")
  if (/^[A-Z0-9]{1,4}$/.test(trimmed)) return false;
  // Skip URLs, domains, version strings (v1.0.5), and keyboard shortcuts
  if (/^(https?:\/\/|v\d+\.\d+|[a-z0-9-]+\.vz\.gay)/i.test(trimmed)) return false;
  // Skip if already in target script
  if (isAlreadyInTargetScript(trimmed, targetLang)) return false;
  // Skip if static phrase book already translated it
  const staticOut = translateInGameText(trimmed, targetLang);
  if (staticOut !== trimmed) return false;
  // Must contain at least one alphabetic word of length >= 2
  return /[A-Za-zÀ-ÿ]{2,}/.test(trimmed);
}

