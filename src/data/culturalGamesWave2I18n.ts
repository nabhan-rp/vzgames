import type { GameLanguage } from '../types/games';

export type FiveLangText = Record<GameLanguage, string>;
export type SpeechRegister = 'casual' | 'refined';

export type CulturalWave2GameKey =
  | 'layang-angin-senja'
  | 'panah-surya-oasis'
  | 'kapal-pinisi-badai'
  | 'catur-benteng-keraton'
  | 'kartu-sultan-pasar'
  | 'domino-bintang-lima'
  | 'jelajah-herbal-rempah'
  | 'hitung-hisab-kilat'
  | 'racik-teh-rempah'
  | 'kolam-koi-teratai'
  | 'gerbang-sandi-astrolab'
  | 'labirin-cahaya-cermin'
  | 'peribahasa-lima-basa'
  | 'susun-aksara-pasar'
  | 'pasangan-motif-tenun'
  | 'jejak-bintang-pelaut'
  | 'kebun-kurma-cengkeh'
  | 'bengkel-batik-keramik'
  | 'musafir-seribu-kota'
  | 'sidang-penjaga-pustaka';

export const CULTURAL_WAVE2_KEYS: CulturalWave2GameKey[] = [
  'layang-angin-senja',
  'panah-surya-oasis',
  'kapal-pinisi-badai',
  'catur-benteng-keraton',
  'kartu-sultan-pasar',
  'domino-bintang-lima',
  'jelajah-herbal-rempah',
  'hitung-hisab-kilat',
  'racik-teh-rempah',
  'kolam-koi-teratai',
  'gerbang-sandi-astrolab',
  'labirin-cahaya-cermin',
  'peribahasa-lima-basa',
  'susun-aksara-pasar',
  'pasangan-motif-tenun',
  'jejak-bintang-pelaut',
  'kebun-kurma-cengkeh',
  'bengkel-batik-keramik',
  'musafir-seribu-kota',
  'sidang-penjaga-pustaka',
];

export const CULTURAL_WAVE2_COPY: Record<
  CulturalWave2GameKey,
  {
    register: SpeechRegister;
    title: FiveLangText;
    ruleHint: FiveLangText;
  }
> = {
  'layang-angin-senja': {
    register: 'casual',
    title: {
      id: 'Layang Angin Senja',
      en: 'Dusk Wind Kite Dash',
      jv: 'Layangan Angin Sore',
      su: 'Langlayangan Angin Burit',
      ar: 'سباق طائرات الشفق',
    },
    ruleHint: {
      id: 'Tangkap pita angin termal (+35/+60) di 4 jalur langit dan hindari badai petir (-20)!',
      en: 'Catch rising thermal ribbons (+35/+60) across 4 sky lanes while dodging lightning squalls (-20)!',
      jv: 'Tangkep pita angin anget (+35/+60) ing 4 jalur langit lan singkiri bledheg (-20)!',
      su: 'Téwak pita angin haneut (+35/+60) di 4 jalur langit bari nyingkahan guludug (-20)!',
      ar: 'التقط أشرطة الرياح الدافئة (+35/+60) عبر 4 مسارات سماوية وتجنّب العواصف (-20)!',
    },
  },
  'panah-surya-oasis': {
    register: 'casual',
    title: {
      id: 'Panah Surya Oasis',
      en: 'Sunbow Oasis Duel',
      jv: 'Panah Srengéngé Oasis',
      su: 'Panah Panonpoé Oasis',
      ar: 'مبارزة قوس الشمس بالواحة',
    },
    ruleHint: {
      id: 'Sesuaikan tarikan busur (Rendah/Sedang/Tinggi) dengan arah angin gurun untuk tepat mengenai sasaran!',
      en: 'Match your bow draw (Low/Mid/High) against desert wind drift to hit the golden target ring!',
      jv: 'Cocokna tarikan gendhéwa (Cendhèk/Sedheng/Dhuwur) karo angin ara-ara supaya pas sasaran!',
      su: 'Saluyukeun tarikan gondewa (Handap/Sedeng/Luhur) kana angin gurun sangkan keuna sasaran!',
      ar: 'اضبط شدّ القوس (خفيف/متوسط/قوي) مقابل رياح الصحراء لإصابة الدائرة الذهبية بدقة!',
    },
  },
  'kapal-pinisi-badai': {
    register: 'casual',
    title: {
      id: 'Pinisi Pelintas Badai',
      en: 'Pinisi Storm Armada',
      jv: 'Pinisi Nrajang Ombak',
      su: 'Pinisi Naratas Ombak',
      ar: 'سفينة البينيسي في العاصفة',
    },
    ruleHint: {
      id: 'Manuver kapal Pinisi, tembak meriam lambung, atau bentangkan layar badai untuk menang duel laut!',
      en: 'Maneuver your Pinisi schooner, fire broadsides, or raise storm sails to dominate the sea duel!',
      jv: 'Olah kapal Pinisi, tembak mriyem, utawa bukak layar badai kanggo menang duel segara!',
      su: 'Gerakkeun kapal Pinisi, témbak meriam, atawa bébérkeun layar badai pikeun meunang duel laut!',
      ar: 'قُد سفينة البينيسي وأطلق المدافع أو ارفع أشرعة العاصفة للانتصار في المعركة البحرية!',
    },
  },
  'catur-benteng-keraton': {
    register: 'refined',
    title: {
      id: 'Pion Keraton & Qasr',
      en: 'Palace Keep Conquest',
      jv: 'Pion Kraton lan Qasr',
      su: 'Pion Karaton jeung Qasr',
      ar: 'فتح القلعة والقصر',
    },
    ruleHint: {
      id: 'Tempatkan Pengawal, Kesatria (rebut petak lawan), atau Menara Istana (bonus tetangga) di papan 5×5.',
      en: 'Deploy Sentries, Knights (capture adjacent foes), or Citadels (neighbor bonus) on the 5×5 palace grid.',
      jv: 'Mangga pasang Prajurit, Kesatria (ngrebut petak lawan), utawi Menara Kraton ing papan 5×5.',
      su: 'Mangga tempatkeun Pangawal, Kasatria (ngarebut kotak lawan), atanapi Menara Karaton di papan 5×5.',
      ar: 'انشر الحراس أو الفرسان (لأسر مربعات الخصم) أو الأبراج الملكية على رقعة القصر 5×5.',
    },
  },
  'kartu-sultan-pasar': {
    register: 'casual',
    title: {
      id: 'Lelang Kartu Sultan',
      en: "Sultan's Bazaar Auction",
      jv: 'Lelang Kartu Sultan',
      su: 'Lélang Kartu Sultan',
      ar: 'مزاد بطاقات السلطان',
    },
    ruleHint: {
      id: 'Pilih kartu Dinar (1–9, sekali pakai) untuk menawar pusaka pasar di tiap babak. Penawar tertinggi menang!',
      en: 'Bid a single-use Dinar card (1–9) for each round’s bazaar relic. Highest bid claims the treasure!',
      jv: 'Pilih kartu Dinar (1–9, sepisan nganggo) kanggo nawar pusaka pasar saben babak. Sing paling dhuwur menang!',
      su: 'Pilih kartu Dinar (1–9, sakali maké) pikeun nawar pusaka pasar unggal babak. Panawar pangluhurna meunang!',
      ar: 'زايد ببطاقة دينار (1–9 تُستخدم مرة واحدة) على تحفة السوق في كل جولة. أعلى عرض يفوز!',
    },
  },
  'domino-bintang-lima': {
    register: 'casual',
    title: {
      id: 'Domino Bintang Timur',
      en: 'Eastern Star Dominoes',
      jv: 'Domino Lintang Wétan',
      su: 'Domino Béntang Wétan',
      ar: 'دومينو نجمة الشرق',
    },
    ruleHint: {
      id: 'Sambungkan ubin domino yang cocok dengan ujung kiri atau kanan rantai. Habiskan tanganmu paling cepat!',
      en: 'Match a domino tile to either open end of the chain. Empty your hand first or hold the fewest pips!',
      jv: 'Sambungna ubin domino sing padha karo pucuk kiwa utawa tengen. Entèkna kartumu dhisik!',
      su: 'Sambungkeun ubin domino nu sarua jeung tungtung kénca atawa katuhu. Béakkeun kartu anjeun pangheulana!',
      ar: 'صِل قطعة الدومينو المطابقة لأحد طرفي السلسلة. أنهِ أوراقك أولاً أو احتفظ بأقل النقاط!',
    },
  },
  'jelajah-herbal-rempah': {
    register: 'refined',
    title: {
      id: 'Ensiklopedia Rempah & Herbal',
      en: 'Spice & Herb Scholar',
      jv: 'Kawruh Bumbon lan Jampi',
      su: 'Élmu Bungbu jeung Jamu',
      ar: 'موسوعة التوابل والأعشاب',
    },
    ruleHint: {
      id: 'Jawab 6 pertanyaan khasiat dan asal rempah Nusantara serta Timur Tengah untuk meraih gelar Cendekia.',
      en: 'Answer 6 questions on Nusantara & Middle Eastern spices and botanical heritage to earn Scholar points.',
      jv: 'Mangga wangsuli 6 pitakenan babagan khasiat lan asal rempah Nusantara saha Wétan Tengah.',
      su: 'Mangga waler 6 patarosan ngeunaan mangpaat sareng asal rempah Nusantara ogé Wétan Tengah.',
      ar: 'أجب عن 6 أسئلة حول فوائد وأصول التوابل والأعشاب في نوسانتارا والشرق الأوسط.',
    },
  },
  'hitung-hisab-kilat': {
    register: 'refined',
    title: {
      id: 'Hisab & Aritmetika Cepat',
      en: 'Swift Al-Jabr Sprint',
      jv: 'Etungan Hisab Rikat',
      su: 'Itungan Hisab Gancang',
      ar: 'سباق الحساب والجبر',
    },
    ruleHint: {
      id: 'Pecahkan 6 soal aljabar dan aritmetika cepat secara akurat untuk mengumpulkan poin beruntun.',
      en: 'Solve 6 swift algebra and arithmetic challenges accurately to chain streak bonus points.',
      jv: 'Mangga rampungaken 6 soal aljabar lan etungan rikat kanthi trep supados pikantuk bonus poin.',
      su: 'Mangga réngsékeun 6 soal aljabar sareng itungan gancang kalawan leres pikeun kéngingkeun bonus poin.',
      ar: 'حل 6 مسائل سريعة في الحساب والجبر بدقة لتحقيق مكافآت السلسلة المتتالية.',
    },
  },
  'racik-teh-rempah': {
    register: 'casual',
    title: {
      id: 'Kedai Teh & Qahwa',
      en: 'Spiced Tea & Qahwa House',
      jv: 'Warung Tèh lan Qahwa',
      su: 'Kedai Entéh jeung Qahwa',
      ar: 'مقهى الشاي والقهوة العربية',
    },
    ruleHint: {
      id: 'Racik pesanan tamu dengan memilih 3 bahan yang tepat sesuai resep Nusantara & Timur Tengah!',
      en: 'Brew each guest order by selecting the exact 3 ingredients of Nusantara & Middle Eastern drinks!',
      jv: 'Racik pesenan tamu kanthi milih 3 bahan sing pas karo resep wedang Nusantara lan Arab!',
      su: 'Racik pesenan sémah ku milih 3 bahan anu luyu jeung resép inuman Nusantara jeung Arab!',
      ar: 'حضّر طلبات الضيوف باختيار المكونات الثلاثة الصحيحة لكل مشروب تراثي!',
    },
  },
  'kolam-koi-teratai': {
    register: 'casual',
    title: {
      id: 'Kolam Koi & Teratai',
      en: 'Lotus & Koi Sanctuary',
      jv: 'Blumbang Koi lan Traté',
      su: 'Balong Koi jeung Taraté',
      ar: 'بركة الكوي واللوتس',
    },
    ruleHint: {
      id: 'Susun Teratai, Ikan Koi (+25 di sebelah Teratai), dan Lentera Batu (+35 di sudut) pada kolam 4×4!',
      en: 'Arrange Lotus blooms, Koi fish (+25 next to Lotus), and Stone Lanterns (+35 in corners) on the 4×4 pond!',
      jv: 'Tata Traté, Iwak Koi (+25 cedhak Traté), lan Lentera Watu (+35 ing pojok) ing blumbang 4×4!',
      su: 'Susun Taraté, Lauk Koi (+25 gigireun Taraté), jeung Lentera Batu (+35 di juru) dina balong 4×4!',
      ar: 'نسّق أزهار اللوتس وأسماك الكوي (+25 بجانب اللوتس) وفوانيس الحجر (+35 في الزوايا) في البركة!',
    },
  },
  'gerbang-sandi-astrolab': {
    register: 'refined',
    title: {
      id: 'Sandi Astrolab Kuno',
      en: 'Ancient Astrolabe Lock',
      jv: 'Sandi Astrolab Kuna',
      su: 'Sandi Astrolab Kuna',
      ar: 'قفل الأسطرلاب القديم',
    },
    ruleHint: {
      id: 'Putar 3 cincin Astrolab (Surya, Bulan, Bintang) hingga ketiganya selaras dengan sudut langit rahasia!',
      en: 'Rotate the 3 brass Astrolabe rings (Sun, Moon, Star) until all 3 match the secret celestial lock!',
      jv: 'Mangga puter 3 ali-ali Astrolab (Surya, Candra, Lintang) ngantos sedaya trep kaliyan sandi langit!',
      su: 'Mangga puter 3 cingcin Astrolab (Surya, Bulan, Béntang) dugi ka sadayana saluyu sareng sandi langit!',
      ar: 'أدِر حلقات الأسطرلاب الثلاث (الشمس، القمر، النجم) حتى تتطابق جميعها مع الشفرة السماوية!',
    },
  },
  'labirin-cahaya-cermin': {
    register: 'refined',
    title: {
      id: 'Cermin Cahaya Menara',
      en: 'Lighthouse Mirror Grid',
      jv: 'Pangilon Cahya Menara',
      su: 'Eunteung Cahya Menara',
      ar: 'متاهة مرايا المنارة',
    },
    ruleHint: {
      id: 'Pasang atau putar cermin (/ atau \\) di petak 4×4 agar sinar emas memantul mencapai Permata Target!',
      en: 'Place or rotate mirrors (/ or \\) on the 4×4 grid to bounce the golden beam into the Target Gem!',
      jv: 'Mangga pasang utawi puter pangilon (/ utawi \\) ing papan 4×4 supados sorot emas dumugi Permata!',
      su: 'Mangga pasang atanapi puter eunteung (/ atanapi \\) di papan 4×4 supados sinar emas nepi ka Permata!',
      ar: 'ضع المرايا أو أدرها (/ أو \\) على الشبكة 4×4 لتوجيه الشعاع الذهبي نحو الجوهرة المستهدفة!',
    },
  },
  'peribahasa-lima-basa': {
    register: 'refined',
    title: {
      id: 'Peribahasa 5 Bangsa',
      en: 'Proverbs of Five Tongues',
      jv: 'Paribasan 5 Basa',
      su: 'Paribasa 5 Basa',
      ar: 'أمثال وحِكَم اللغات الخمس',
    },
    ruleHint: {
      id: 'Pilih makna bijak atau pelengkap yang tepat untuk 6 peribahasa lintas budaya Indonesia, Inggris, Jawa, Sunda, & Arab.',
      en: 'Choose the true wisdom meaning for 6 classic proverbs across Indonesian, English, Javanese, Sundanese, & Arabic.',
      jv: 'Mangga pilih tegesipun 6 paribasan adiluhung saking budaya Indonesia, Inggris, Jawa, Sunda, lan Arab.',
      su: 'Mangga pilih hartos anu leres tina 6 paribasa luhung budaya Indonesia, Inggris, Jawa, Sunda, sareng Arab.',
      ar: 'اختر المعنى الحكيم الصحيح لـ 6 أمثال تراثية من اللغات الخمس.',
    },
  },
  'susun-aksara-pasar': {
    register: 'casual',
    title: {
      id: 'Susun Kata Rempah',
      en: 'Bazaar Word Anagram',
      jv: 'Rakit Tembung Pasar',
      su: 'Susun Kecap Pasar',
      ar: 'ترتيب حروف السوق',
    },
    ruleHint: {
      id: 'Ketuk huruf acak secara berurutan untuk menyusun kata budaya yang tepat dalam bahasa pilihanmu!',
      en: 'Tap scrambled letter tiles in order to spell each cultural word in your active language!',
      jv: 'Tutul aksara acak kanthi urut supaya dadi tembung budaya sing bener ing basamu!',
      su: 'Ketok aksara acak sacara ngaruntuy pikeun nyusun kecap budaya anu bener dina basa pilihan anjeun!',
      ar: 'انقر على الحروف المبعثرة بالترتيب الصحيح لتكوين الكلمة التراثية المطلوبة!',
    },
  },
  'pasangan-motif-tenun': {
    register: 'casual',
    title: {
      id: 'Pasangan Motif Tenun',
      en: 'Woven Motif Pairs',
      jv: 'Pasangan Motif Tenun',
      su: 'Pasangan Motif Tenun',
      ar: 'أزواج نقوش النسيج',
    },
    ruleHint: {
      id: 'Buka 2 kartu kain warisan (Batik, Songket, Zellige, Tenun) dan temukan semua 8 pasangan yang cocok!',
      en: 'Flip 2 heritage textile cards (Batik, Songket, Zellige, Ikat) and match all 8 pairs!',
      jv: 'Bukak 2 kartu motif kain (Batik, Songket, Zellige, Tenun) banjur gathukna 8 pasangan sing padha!',
      su: 'Buka 2 kartu motif lawon (Batik, Songket, Zellige, Tenun) tuluy cocokkeun 8 pasanganana!',
      ar: 'اقلب بطاقتين من نقوش التراث (الباتيك، السونغكيت، الزليج) وطابق الأزواج الثمانية!',
    },
  },
  'jejak-bintang-pelaut': {
    register: 'casual',
    title: {
      id: 'Peta Bintang Pelaut',
      en: "Navigator's Star Memory",
      jv: 'Peta Lintang Pelaut',
      su: 'Peta Béntang Palaut',
      ar: 'خريطة نجوم الملاح',
    },
    ruleHint: {
      id: 'Hafalkan posisi rasi bintang yang menyala di langit 4×4, lalu ketuk ulang seluruh bintangnya dengan tepat!',
      en: 'Memorize the flashing star constellation on the 4×4 sky chart, then tap every star accurately!',
      jv: 'Apalna panggonan lintang sing murub ing langit 4×4, banjur tutul manèh kabèh lintangé kanthi pas!',
      su: 'Apalkeun posisi béntang anu hurung di langit 4×4, tuluy ketok deui sakabéh béntangna kalawan pas!',
      ar: 'احفظ مواقع الكوكبة المضيئة في خريطة السماء 4×4 ثم أعد النقر على نجومها بدقة!',
    },
  },
  'kebun-kurma-cengkeh': {
    register: 'refined',
    title: {
      id: 'Kebun Kurma & Cengkeh',
      en: 'Date & Clove Orchard',
      jv: 'Kebon Kurma lan Cengkèh',
      su: 'Kebon Kurma jeung Cengkéh',
      ar: 'بستان النخيل والقرنفل',
    },
    ruleHint: {
      id: 'Kelola air dan bibit selama 6 musim: Siram Kebun, Tanam Kurma, Tanam Cengkeh, atau Panen Raya!',
      en: 'Manage water & groves across 6 seasons: Irrigate, Plant Dates, Plant Cloves, or Harvest for peak yield!',
      jv: 'Mangga atur toya lan bibit 6 mangsa: Nyiram, Nandur Kurma, Nandur Cengkèh, utawi Panèn Raya!',
      su: 'Mangga atur cai sareng bibit 6 usum: Nyiram, Melak Kurma, Melak Cengkéh, atanapi Panén Raya!',
      ar: 'أدِر المياه والشتلات عبر 6 مواسم: الري، زراعة النخيل، زراعة القرنفل، أو الحصاد الوفير!',
    },
  },
  'bengkel-batik-keramik': {
    register: 'refined',
    title: {
      id: 'Sanggar Batik & Keramik',
      en: 'Artisan Craft Atelier',
      jv: 'Sanggar Bathik lan Keramik',
      su: 'Sanggar Batik jeung Keramik',
      ar: 'مرسم الباتيك والخزف',
    },
    ruleHint: {
      id: 'Atur bahan malam & tanah liat selama 6 babak untuk membuat Batik Sutra, Keramik Zellige, & Pameran Istana!',
      en: 'Manage wax & clay stock over 6 rounds to craft Silk Batik, Zellige Ceramics, and Royal Exhibitions!',
      jv: 'Mangga atur bahan malam lan lempung 6 babak kangge ndamel Bathik Sutra, Keramik Zellige, lan Pameran!',
      su: 'Mangga atur bahan malam sareng taneuh liat 6 babak pikeun ngadamel Batik Sutra, Keramik Zellige, sareng Paméran!',
      ar: 'أدِر مواد الشمع والطين عبر 6 جولات لصناعة حرير الباتيك وخزف الزليج وإقامة المعرض الملكي!',
    },
  },
  'musafir-seribu-kota': {
    register: 'refined',
    title: {
      id: 'Musafir Seribu Kota',
      en: 'Traveler of a Thousand Cities',
      jv: 'Musafir Sèwu Kutha',
      su: 'Musafir Sarébu Kota',
      ar: 'رحالة الألف مدينة',
    },
    ruleHint: {
      id: 'Tentukan arah perjalanan kafilah di 4 kota bersejarah untuk menjaga Bekal, Reputasi, Ilmu, dan Kepercayaan.',
      en: 'Choose caravan paths across 4 storied cities to balance Provisions, Renown, Lore, and Trust.',
      jv: 'Mangga pilih lampah kafilah ing 4 kutha sejarah kangge njagi Sangu, Asma, Kawruh, lan Kapitadosan.',
      su: 'Mangga pilih jalur kafilah di 4 kota sajarah pikeun ngajaga Bekel, Ngaran, Élmu, sareng Kapercayaan.',
      ar: 'اختر مسار القافلة عبر 4 مدن تاريخية لموازنة الزاد والسمعة والمعرفة والثقة.',
    },
  },
  'sidang-penjaga-pustaka': {
    register: 'refined',
    title: {
      id: 'Penjaga Pustaka Agung',
      en: 'Keepers of the Grand Library',
      jv: 'Juru Pustaka Agung',
      su: 'Panjaga Pustaka Agung',
      ar: 'حراس المكتبة الكبرى',
    },
    ruleHint: {
      id: 'Putuskan kebijakan pelestarian naskah kuno (Lontar & Bayt al-Hikmah) di 4 babak demi peradaban ilmu.',
      en: 'Vote on manuscript preservation decrees (Lontar & Bayt al-Hikmah) across 4 chapters of scholarship.',
      jv: 'Mangga temtokaken kaputusan pangreksan naskah kuna ing 4 babak kangge kamajengan kawruh.',
      su: 'Mangga tangtukeun kawijakan ngajaga naskah kuna di 4 babak demi kamajuan élmu pangaweruh.',
      ar: 'صوّت على قرارات حفظ المخطوطات القديمة في 4 فصول لصون إرث العلم والمعرفة.',
    },
  },
};

export interface Wave2QuizItem {
  id: string;
  question: FiveLangText;
  options: [FiveLangText, FiveLangText, FiveLangText, FiveLangText];
  correctIdx: number;
}

export const HERB_SPICE_QUIZ_BANK: Wave2QuizItem[] = [
  {
    id: 'clove-origin',
    question: {
      id: 'Cengkeh (Syzygium aromaticum) yang menjadi primadona Jalur Rempah berasal asli dari kepulauan mana?',
      en: 'Clove (Syzygium aromaticum), jewel of the Spice Route, is native to which archipelago?',
      jv: 'Cengkèh ingkang dados unggulan Jalur Rempah punika asal aslinipun saking kapuloan pundi?',
      su: 'Cengkéh anu jadi unggulan Jalur Rempah téh asal aslina ti kapuloan mana?',
      ar: 'القرنفل، جوهرة طريق التوابل، يعود أصله الطبيعي إلى أي أرخبيل؟',
    },
    options: [
      { id: 'Kepulauan Maluku', en: 'Maluku Islands', jv: 'Kapuloan Maluku', su: 'Kapuloan Maluku', ar: 'جزر الملوك (مالوكو)' },
      { id: 'Pegunungan Alpen', en: 'The Alps', jv: 'Redi Alpen', su: 'Pagunungan Alpén', ar: 'جبال الألب' },
      { id: 'Gurun Sahara', en: 'Sahara Desert', jv: 'Ara-ara Sahara', su: 'Gurun Sahara', ar: 'الصحراء الكبرى' },
      { id: 'Pulau Islandia', en: 'Iceland', jv: 'Pulo Islandia', su: 'Pulo Islandia', ar: 'آيسلندا' },
    ],
    correctIdx: 0,
  },
  {
    id: 'saffron-part',
    question: {
      id: 'Rempah Safron (Za’faran) yang harum dan bernilai tinggi dipanen dari bagian tumbuhan apa?',
      en: 'Fragrant, prized Saffron (Za’faran) spice is harvested from which part of the crocus flower?',
      jv: 'Rempah Safron (Za’faran) ingkang arum sanget dipunpanèn saking pérangan sekar punapa?',
      su: 'Rempah Safron (Za’faran) anu seungit pisan dipanén tina bagian kembang naon?',
      ar: 'من أي جزء من زهرة الزعفران يُحصد توابل الزعفران العطري الثمين؟',
    },
    options: [
      { id: 'Akar umbi', en: 'Root bulb', jv: 'Oyot umbi', su: 'Akar beuti', ar: 'البصلة الجذرية' },
      { id: 'Kepala putik (stigma)', en: 'Flower stigma threads', jv: 'Putik sekar (stigma)', su: 'Putik kembang (stigma)', ar: 'مياسم الزهرة (الخيوط الحمراء)' },
      { id: 'Kulit batang kayu', en: 'Tree bark', jv: 'Klikan wit', su: 'Kulit tangkal', ar: 'لحاء الشجرة' },
      { id: 'Biji polong keras', en: 'Hard seed pod', jv: 'Wiji polong', su: 'Siki polong', ar: 'قرن البذور الصلب' },
    ],
    correctIdx: 1,
  },
  {
    id: 'cardamom-qahwa',
    question: {
      id: 'Rempah apa yang wajib dicampurkan ke dalam Qahwa (kopi Arab tradisional) agar aromanya khas dan segar?',
      en: 'Which aromatic spice is essential in traditional Arabic Qahwa coffee for its signature freshness?',
      jv: 'Rempah punapa ingkang wajib dipuncampuraken ing Qahwa (kopi Arab) supados ambunipun khas?',
      su: 'Rempah naon anu wajib dicampurkeun kana Qahwa (kopi Arab) sangkan seungitna has?',
      ar: 'ما التابل الأساسي الذي يُضاف إلى القهوة العربية التقليدية ليمنحها نكهتها المميزة؟',
    },
    options: [
      { id: 'Kapulaga (Hel)', en: 'Cardamom (Hel)', jv: 'Kapulaga (Hel)', su: 'Kapolaga (Hel)', ar: 'الهيل (الحبهان)' },
      { id: 'Asam jawa', en: 'Tamarind', jv: 'Asem jawa', su: 'Asem jawa', ar: 'التمر الهندي' },
      { id: 'Daun salam', en: 'Bay leaf', jv: 'Godhong salam', su: 'Daun salam', ar: 'ورق الغار' },
      { id: 'Bawang putih', en: 'Garlic', jv: 'Bawang pethak', su: 'Bawang bodas', ar: 'الثوم' },
    ],
    correctIdx: 0,
  },
  {
    id: 'turmeric-compound',
    question: {
      id: 'Senyawa alami pemberi warna kuning emas sekaligus antioksidan utama pada kunyit disebut?',
      en: 'What is the golden-yellow natural antioxidant compound found in turmeric?',
      jv: 'Zat alami ingkang maringi warni jene emas lan khasiat utama ing kunir punika dipunsebat?',
      su: 'Sanyawa alami anu méré warna konéng emas sakaligus antioksidan utama dina konéng nyaéta?',
      ar: 'ما اسم المركّب الطبيعي الذي يمنح الكركم لونه الذهبي وفوائده المضادة للأكسدة؟',
    },
    options: [
      { id: 'Kafein', en: 'Caffeine', jv: 'Kafein', su: 'Kaféin', ar: 'الكافيين' },
      { id: 'Mentol', en: 'Menthol', jv: 'Mentol', su: 'Méntol', ar: 'المنثول' },
      { id: 'Kurkumin', en: 'Curcumin', jv: 'Kurkumin', su: 'Kurkumin', ar: 'الكركمين' },
      { id: 'Klorofil', en: 'Chlorophyll', jv: 'Klorofil', su: 'Klorofil', ar: 'الكلوروفيل' },
    ],
    correctIdx: 2,
  },
  {
    id: 'black-seed',
    question: {
      id: 'Habbatussauda yang termasyhur dalam pengobatan herbal klasik dikenal juga di Nusantara sebagai?',
      en: 'Habbatussauda (Nigella sativa), renowned in classic herbal lore, is also known as?',
      jv: 'Habbatussauda ingkang misuwur ing jampi klasik ugi kawentar ing Nusantara kanthi nama?',
      su: 'Habbatussauda anu kawéntar dina ubar herbal klasik ogé dipikawanoh di Nusantara minangka?',
      ar: 'تُعرف حبة البركة (الحبة السوداء) الشهيرة في الطب التراثي أيضاً باسم؟',
    },
    options: [
      { id: 'Jintan Hitam', en: 'Black Cumin Seed', jv: 'Jinten Cemeng', su: 'Jinten Hideung', ar: 'الكمون الأسود (الشونيز)' },
      { id: 'Lada Putih', en: 'White Pepper', jv: 'Mrica Pethak', su: 'Pedes Bodas', ar: 'الفلفل الأبيض' },
      { id: 'Biji Wijen', en: 'Sesame Seed', jv: 'Wiji Wijen', su: 'Siki Wijén', ar: 'بذور السمسم' },
      { id: 'Ketumbar', en: 'Coriander', jv: 'Katumbar', su: 'Katuncar', ar: 'الكزبرة' },
    ],
    correctIdx: 0,
  },
  {
    id: 'nutmeg-banda',
    question: {
      id: 'Kepulauan Banda di Indonesia terkenal sepanjang sejarah dunia sebagai penghasil utama rempah apa?',
      en: 'Indonesia’s Banda Islands are historically renowned worldwide as the original source of which spice?',
      jv: 'Kapuloan Banda ing Indonesia misuwur ing sejarah donya minangka panghasil utama rempah punapa?',
      su: 'Kapuloan Banda di Indonesia kawéntar dina sajarah dunya minangka panghasil utama rempah naon?',
      ar: 'اشتهرت جزر باندا في إندونيسيا تاريخياً بكونها المصدر الأصلي لأي تابل؟',
    },
    options: [
      { id: 'Vanili', en: 'Vanilla', jv: 'Vanili', su: 'Panili', ar: 'الفانيليا' },
      { id: 'Pala & Fuli', en: 'Nutmeg & Mace', jv: 'Pala lan Fuli', su: 'Pala jeung Fuli', ar: 'جوزة الطيب والبسْباسة' },
      { id: 'Oregano', en: 'Oregano', jv: 'Oregano', su: 'Orégano', ar: 'الأوريغانو' },
      { id: 'Wasabi', en: 'Wasabi', jv: 'Wasabi', su: 'Wasabi', ar: 'الوسابي' },
    ],
    correctIdx: 1,
  },
];

export const PROVERB_QUIZ_BANK: Wave2QuizItem[] = [
  {
    id: 'pr-1',
    question: {
      id: 'Apa makna peribahasa Jawa "Rukun agawe santosa, crah agawe bubrah"?',
      en: 'What is the wisdom of the Javanese proverb "Rukun agawe santosa, crah agawe bubrah"?',
      jv: 'Punapa tegesipun paribasan Jawa "Rukun agawe santosa, crah agawe bubrah"?',
      su: 'Naon hartos paribasa Jawa "Rukun agawe santosa, crah agawe bubrah"?',
      ar: 'ما معنى المثل الجاوي الشهير «روكون أغاوي سانتوسا، تشراه أغاوي بوبراه»؟',
    },
    options: [
      { id: 'Kerukunan membawa kekuatan, pertikaian membawa kehancuran', en: 'Harmony builds strength; discord brings ruin', jv: 'Guyub rukun ndadosaken kiyat, pasulayan ndadosaken risak', su: 'Kakurunan ngajantenkeun kiat, paséa ngajantenkeun ruksak', ar: 'الوئام يبني القوة، والشقاق يجلب الدمار' },
      { id: 'Bekerja sendiri lebih cepat selesai', en: 'Working alone always finishes faster', jv: 'Nyambut damel piyambakan langkung rikat', su: 'Digawé sorangan leuwih gancang réngsé', ar: 'العمل الفردي أسرع دائماً' },
      { id: 'Hujan deras menyuburkan ladang', en: 'Heavy rain enriches the harvest', jv: 'Jawah deres nyuburaken sabin', su: 'Hujan badag nyuburkeun sawah', ar: 'المطر الغزير يخصب الحقول' },
      { id: 'Berlayar jauh membawa emas', en: 'Sailing far brings gold', jv: 'Lelayaran tebih mbekta emas', su: 'Balayar jauh mawa emas', ar: 'الإبحار البعيد يجلب الذهب' },
    ],
    correctIdx: 0,
  },
  {
    id: 'pr-2',
    question: {
      id: 'Apa makna falsafah Sunda "Silih asah, silih asih, silih asuh"?',
      en: 'What does the Sundanese philosophy "Silih asah, silih asih, silih asuh" teach?',
      jv: 'Punapa makna falsafah Sunda "Silih asah, silih asih, silih asuh"?',
      su: 'Naon hartos falsafah Sunda "Silih asah, silih asih, silih asuh"?',
      ar: 'ماذا تعلّم الحكمة السوندانية «سيليه آساه، سيليه آسيه، سيليه آسوه»؟',
    },
    options: [
      { id: 'Berlomba mengumpulkan harta', en: 'Competing to gather wealth', jv: 'Lomba ngempalaken bandha', su: 'Silih rebut ngumpulkeun harta', ar: 'التنافس على جمع الثروة' },
      { id: 'Saling mencerdaskan, saling mengasihi, dan saling membimbing', en: 'Mutually educating, loving, and caring for one another', jv: 'Sami-sami mulang kawruh, tresna asih, lan njagi', su: 'Silih pinterkeun, silih pikanyaah, sareng silih jaga', ar: 'نتبادل العلم والمحبة والرعاية معاً' },
      { id: 'Menyimpan rahasia di dalam hutan', en: 'Keeping secrets inside the forest', jv: 'Nyimpen wadi ing wana', su: 'Nyimpen rusiah di jero leuweung', ar: 'كتمان الأسرار في الغابة' },
      { id: 'Menunggu angin sebelum panen', en: 'Waiting for the wind before harvest', jv: 'Ngentosi angin saderengipun panèn', su: 'Ngantosan angin saméméh panén', ar: 'انتظار الرياح قبل الحصاد' },
    ],
    correctIdx: 1,
  },
  {
    id: 'pr-3',
    question: {
      id: 'Apa arti ungkapan Arab masyhur "Man jadda wajada" (مَن جَدَّ وَجَدَ)?',
      en: 'What does the classic Arabic proverb "Man jadda wajada" (مَن جَدَّ وَجَدَ) mean?',
      jv: 'Punapa tegesipun paribasan Arab "Man jadda wajada" (مَن جَدَّ وَجَدَ)?',
      su: 'Naon hartos paribasa Arab "Man jadda wajada" (مَن جَدَّ وَجَدَ)?',
      ar: 'ما المعنى الدقيق للمثل العربي المشهور «مَن جَدَّ وَجَدَ»؟',
    },
    options: [
      { id: 'Siapa yang bersungguh-sungguh pasti akan berhasil', en: 'Whoever strives diligently shall succeed', jv: 'Sinten ingkang tumemen mesthi badhé kasil', su: 'Sing saha nu enya-enya tangtu bakal hasil', ar: 'من اجتهد وثابر بصدق نال مبتغاه ونجح' },
      { id: 'Waktu berlalu bagaikan awan', en: 'Time passes like drifting clouds', jv: 'Wekdal lumampah kados méga', su: 'Waktu ngaliwat siga méga', ar: 'الوقت يمضي كالسحاب' },
      { id: 'Ilmu tanpa catatan mudah lupa', en: 'Knowledge unwritten fades swiftly', jv: 'Kawruh tanpa serat gampil kesupèn', su: 'Élmu tanpa catetan gampang poho', ar: 'العلم بلا تدوين يُنسى' },
      { id: 'Tamu membawa rezeki', en: 'A guest brings blessings', jv: 'Tamu mbekta berkah', su: 'Sémah mawa barokah', ar: 'الضيف يجلب البركة' },
    ],
    correctIdx: 0,
  },
  {
    id: 'pr-4',
    question: {
      id: 'Peribahasa Indonesia "Seperti ilmu padi, makin berisi makin merunduk" mengajarkan sifat apa?',
      en: 'The Indonesian proverb "Like a rice stalk, the fuller it grows the lower it bows" teaches?',
      jv: 'Paribasan "Kados ngèlmu pantun, saya isi saya tumungkul" punika mucalaken watak punapa?',
      su: 'Paribasa "Siga élmu paré, beuki eusi beuki tungkul" ngajarkeun sipat naon?',
      ar: 'المثل الإندونيسي «كحكمة سنبلة الأرز، كلما امتلأت ازدادت انحناءً» يعلّمنا أي فضيلة؟',
    },
    options: [
      { id: 'Kecepatan berdagang', en: 'Speed in trading', jv: 'Rikatipun niaga', su: 'Gancangna dagang', ar: 'سرعة التجارة' },
      { id: 'Keberanian berperang', en: 'Boldness in battle', jv: 'Kewantunan ing yuda', su: 'Kawani dina perang', ar: 'الشجاعة في المعركة' },
      { id: 'Kerendahan hati meski berilmu tinggi', en: 'Humility even with deep wisdom', jv: 'Andhap asor sanadyan kagungan kawruh inggil', su: 'Handap asor sanaos luhung ku élmu', ar: 'التواضع كلما ازداد الإنسان علماً وحكمة' },
      { id: 'Kegemaran bertani', en: 'Love for farming', jv: 'Tresna tetanèn', su: 'Resep tatanén', ar: 'حب الزراعة' },
    ],
    correctIdx: 2,
  },
  {
    id: 'pr-5',
    question: {
      id: 'Peribahasa Inggris "Still waters run deep" paling dekat maknanya dengan ungkapan mana?',
      en: 'Which cultural wisdom best matches the English proverb "Still waters run deep"?',
      jv: 'Paribasan Inggris "Still waters run deep" paling caket tegesipun kaliyan pundi?',
      su: 'Paribasa Inggris "Still waters run deep" pangdeukeutna hartosna sareng mana?',
      ar: 'أي حكمة تطابق المثل الإنجليزي «المياه الساكنة عميقة الغور»؟',
    },
    options: [
      { id: 'Air tenang menghanyutkan — orang pendiam sering berilmu dalam', en: 'Calm, quiet people often possess deep wisdom and strength', jv: 'Toya anteng jero — tiyang meneng asring jero kawruhipun', su: 'Cai tenang jero — jalma cicingeun sering jero élmuna', ar: 'الهدوء والسكينة غالباً ما يخفيان علماً عميقاً وقوة راسخة' },
      { id: 'Sungai kering di musim kemarau', en: 'Rivers dry up in summer', jv: 'Lèpèn asat ing ketiga', su: 'Walungan saat di halodo', ar: 'تجف الأنهار في الصيف' },
      { id: 'Batu besar tidak bisa dipindahkan', en: 'A heavy stone cannot move', jv: 'Sela ageng boten saged geser', su: 'Batu gedé teu bisa digésér', ar: 'الحجر الكبير لا يتحرك' },
      { id: 'Langkah pertama selalu sulit', en: 'The first step is always hard', jv: 'Jangkah kapisan tansah awrat', su: 'Léngkah kahiji salawasna beurat', ar: 'الخطوة الأولى صعبة دائماً' },
    ],
    correctIdx: 0,
  },
  {
    id: 'pr-6',
    question: {
      id: 'Apa makna ungkapan Arab "Al-waqtu kas-saif" (الوَقْتُ كَالسَّيْفِ)?',
      en: 'What is the message of the Arabic saying "Al-waqtu kas-saif" (Time is like a sword)?',
      jv: 'Punapa piwulangipun unen-unen Arab "Al-waqtu kas-saif" (Wekdal kados pedhang)?',
      su: 'Naon piwuruk tina ungkara Arab "Al-waqtu kas-saif" (Waktu ibarat pedang)?',
      ar: 'ما العبرة من الحكمة العربية «الوَقْتُ كَالسَّيْفِ إِنْ لَمْ تَقْطَعْهُ قَطَعَكَ»؟',
    },
    options: [
      { id: 'Gunakan waktu dengan bijak sebelum terlewat sia-sia', en: 'Use time wisely before it slips away and cuts your chance', jv: 'Gunakaken wekdal kanthi wicaksana saderengipun muspra', su: 'Anggo waktu kalawan wijaksana saméméh leungit percuma', ar: 'استثمر وقتك بحكمة قبل أن يضيع سدى' },
      { id: 'Pedang harus diasah setiap pagi', en: 'A sword must be sharpened daily', jv: 'Pedhang kedah diasah saben enjang', su: 'Pedang kudu diasah unggal isuk', ar: 'يجب شحذ السيف كل صباح' },
      { id: 'Malam lebih panjang dari siang', en: 'Night is longer than day', jv: 'Dalu langkung dangu tinimbang siyang', su: 'Peuting leuwih panjang batan beurang', ar: 'الليل أطول من النهار' },
      { id: 'Jangan bepergian saat gerhana', en: 'Avoid travel during eclipses', jv: 'Sampun tindak nalika grahana', su: 'Ulah indit waktu samagaha', ar: 'تجنب السفر وقت الكسوف' },
    ],
    correctIdx: 0,
  },
];

export interface TeaRecipe {
  id: string;
  name: FiveLangText;
  ingredients: [string, string, string];
  points: number;
}

export const TEA_INGREDIENTS: Array<{ id: string; label: FiveLangText; emoji: string }> = [
  { id: 'tea', label: { id: 'Daun Teh', en: 'Tea Leaf', jv: 'Godhong Tèh', su: 'Daun Entéh', ar: 'أوراق الشاي' }, emoji: '🍃' },
  { id: 'coffee', label: { id: 'Biji Kopi', en: 'Coffee Bean', jv: 'Wiji Kopi', su: 'Siki Kopi', ar: 'حبوب البن' }, emoji: '☕' },
  { id: 'ginger', label: { id: 'Jahe Merah', en: 'Red Ginger', jv: 'Jaé Abang', su: 'Jahé Beureum', ar: 'الزنجبيل' }, emoji: '🫚' },
  { id: 'cardamom', label: { id: 'Kapulaga', en: 'Cardamom', jv: 'Kapulaga', su: 'Kapolaga', ar: 'الهيل' }, emoji: '🌿' },
  { id: 'palm', label: { id: 'Gula Aren', en: 'Palm Sugar', jv: 'Gula Jawa', su: 'Gula Kawung', ar: 'سكر النخيل' }, emoji: '🍯' },
  { id: 'mint', label: { id: 'Daun Mint', en: 'Fresh Mint', jv: 'Godhong Mint', su: 'Daun Mint', ar: 'النعناع' }, emoji: '🌱' },
  { id: 'saffron', label: { id: 'Safron', en: 'Saffron', jv: 'Safron', su: 'Safron', ar: 'الزعفران' }, emoji: '✨' },
  { id: 'cinnamon', label: { id: 'Kayu Manis', en: 'Cinnamon', jv: 'Kayu Legi', su: 'Kayu Amis', ar: 'القرفة' }, emoji: '🪵' },
];

export const TEA_RECIPES: TeaRecipe[] = [
  {
    id: 'qahwa-sultan',
    name: { id: 'Qahwa Arab Safron', en: 'Saffron Arabic Qahwa', jv: 'Qahwa Arab Safron', su: 'Qahwa Arab Safron', ar: 'قهوة عربية بالزعفران' },
    ingredients: ['coffee', 'cardamom', 'saffron'],
    points: 45,
  },
  {
    id: 'bandrek-sunda',
    name: { id: 'Bandrek Hangat Sunda', en: 'Warm Sunda Bandrek', jv: 'Bandrek Anget Sunda', su: 'Bandrék Haneut Sunda', ar: 'باندريك سوندا الدافئ' },
    ingredients: ['ginger', 'palm', 'cinnamon'],
    points: 45,
  },
  {
    id: 'teh-mint-maghrib',
    name: { id: 'Teh Mint Maghrib', en: 'Maghrib Mint Tea', jv: 'Tèh Mint Maghrib', su: 'Entéh Mint Maghrib', ar: 'شاي النعناع المغربي' },
    ingredients: ['tea', 'mint', 'palm'],
    points: 40,
  },
  {
    id: 'wedang-jahe-keraton',
    name: { id: 'Wedang Teh Jahe', en: 'Palace Ginger Tea', jv: 'Wédang Tèh Jaé', su: 'Wédang Entéh Jahé', ar: 'شاي الزنجبيل الملكي' },
    ingredients: ['tea', 'ginger', 'cardamom'],
    points: 45,
  },
  {
    id: 'kopi-rempah-bandar',
    name: { id: 'Kopi Rempah Bandar', en: 'Harbor Spiced Coffee', jv: 'Kopi Rempah Bandar', su: 'Kopi Rempah Bandar', ar: 'قهوة الميناء بالتوابل' },
    ingredients: ['coffee', 'cinnamon', 'palm'],
    points: 40,
  },
  {
    id: 'teh-safron-mint',
    name: { id: 'Teh Emas Oasis', en: 'Golden Oasis Tea', jv: 'Tèh Emas Oasis', su: 'Entéh Emas Oasis', ar: 'شاي الواحة الذهبي' },
    ingredients: ['tea', 'saffron', 'mint'],
    points: 50,
  },
];

export interface AnagramWordEntry {
  id: string;
  hint: FiveLangText;
  word: FiveLangText;
}

export const ANAGRAM_WORD_BANK: AnagramWordEntry[] = [
  {
    id: 'an-rempah',
    hint: { id: 'Hasil bumi harum khas Maluku', en: 'Aromatic spice of Maluku', jv: 'Bumbu arum khas Maluku', su: 'Bungbu seungit has Maluku', ar: 'تابل عطري شهير' },
    word: { id: 'REMPAH', en: 'SPICE', jv: 'BUMBU', su: 'BUNGBU', ar: 'توابل' },
  },
  {
    id: 'an-lentera',
    hint: { id: 'Pelita bercahaya hangat di malam hari', en: 'Warm glowing night lamp', jv: 'Lampu cilik ing wayah wengi', su: 'Lampu haneut waktu peuting', ar: 'مصباح مضيء ليلاً' },
    word: { id: 'LENTERA', en: 'LANTERN', jv: 'SENTHIR', su: 'LENTERA', ar: 'فانوس' },
  },
  {
    id: 'an-pelaut',
    hint: { id: 'Pengarung samudra dengan kapal layar', en: 'Voyager across the ocean', jv: 'Wong sing lelayaran segara', su: 'Jalma nu balayar di laut', ar: 'مبحر عبر المحيط' },
    word: { id: 'PELAUT', en: 'SAILOR', jv: 'PELAUT', su: 'PALAUT', ar: 'بحار' },
  },
  {
    id: 'an-bintang',
    hint: { id: 'Cahaya penunjuk arah di langit malam', en: 'Guiding light in the night sky', jv: 'Cahya penunjuk dalan ing langit', su: 'Cahya panunjuk arah di langit', ar: 'نور يهدي في سماء الليل' },
    word: { id: 'BINTANG', en: 'STAR', jv: 'LINTANG', su: 'BENTANG', ar: 'نجمة' },
  },
  {
    id: 'an-kurma',
    hint: { id: 'Buah manis khas oasis Timur Tengah', en: 'Sweet fruit of desert oases', jv: 'Woh legi khas oasis Arab', su: 'Buah amis has oasis Arab', ar: 'فاكهة الواحات الحلوة' },
    word: { id: 'KURMA', en: 'DATES', jv: 'KURMA', su: 'KURMA', ar: 'تمر' },
  },
  {
    id: 'an-batik',
    hint: { id: 'Kain bermotif indah dengan malam panas', en: 'Wax-resist heritage cloth', jv: 'Kain endah nganggo malam', su: 'Lawon éndah maké malam', ar: 'نسيج إندونيسي منقوش' },
    word: { id: 'BATIK', en: 'BATIK', jv: 'BATHIK', su: 'BATIK', ar: 'باتيك' },
  },
  {
    id: 'an-damai',
    hint: { id: 'Suasana tenang tanpa perselisihan', en: 'Calm harmony without conflict', jv: 'Kahanan ayem tanpa padudon', su: 'Kaayaan tingtrim tanpa paséa', ar: 'سكينة ووئام بلا خصام' },
    word: { id: 'DAMAI', en: 'PEACE', jv: 'TENTREM', su: 'TINGTRIM', ar: 'سلام' },
  },
  {
    id: 'an-mutiara',
    hint: { id: 'Permata putih berkilau dari dasar laut', en: 'Lustrous gem from the sea', jv: 'Permata putih saka segara', su: 'Permata bodas ti dasar laut', ar: 'جوهرة بيضاء من البحر' },
    word: { id: 'MUTIARA', en: 'PEARL', jv: 'MUTIARA', su: 'MUTIARA', ar: 'لؤلؤ' },
  },
];

export const WEAVING_MOTIFS: Array<{ id: string; symbol: string; name: FiveLangText; accent: string }> = [
  { id: 'parang', symbol: '❖', name: { id: 'Batik Parang', en: 'Parang Batik', jv: 'Bathik Parang', su: 'Batik Parang', ar: 'باتيك بارانغ' }, accent: 'amber' },
  { id: 'zellige', symbol: '✦', name: { id: 'Bintang Zellige', en: 'Zellige Star', jv: 'Lintang Zellige', su: 'Béntang Zellige', ar: 'نجمة الزليج' }, accent: 'teal' },
  { id: 'songket', symbol: '◈', name: { id: 'Songket Emas', en: 'Gold Songket', jv: 'Songkèt Emas', su: 'Songkét Emas', ar: 'سونغكيت ذهبي' }, accent: 'rose' },
  { id: 'kawung', symbol: '❀', name: { id: 'Motif Kawung', en: 'Kawung Lotus', jv: 'Motif Kawung', su: 'Motif Kawung', ar: 'زهرة كاوونغ' }, accent: 'emerald' },
  { id: 'megamendung', symbol: '☁', name: { id: 'Mega Mendung', en: 'Cloud Batik', jv: 'Méga Mendhung', su: 'Méga Mendung', ar: 'سحاب ميغا' }, accent: 'blue' },
  { id: 'arabesque', symbol: '❂', name: { id: 'Sulur Arabesque', en: 'Arabesque Vine', jv: 'Sulur Arabès', su: 'Sulur Arabés', ar: 'زخرفة الأرابيسك' }, accent: 'indigo' },
  { id: 'ikat', symbol: '⬡', name: { id: 'Tenun Ikat', en: 'Ikat Weave', jv: 'Tenun Ikat', su: 'Tenun Ikat', ar: 'نسيج إيكات' }, accent: 'orange' },
  { id: 'hilal', symbol: '☽', name: { id: 'Bulan Hilal', en: 'Crescent Hilal', jv: 'Wulan Hilal', su: 'Bulan Hilal', ar: 'هلال الذهب' }, accent: 'yellow' },
];

export interface Wave2NarrativeChapter {
  id: string;
  title: FiveLangText;
  story: FiveLangText;
  choices: [
    { label: FiveLangText; deltas: [number, number, number, number]; honor: number },
    { label: FiveLangText; deltas: [number, number, number, number]; honor: number },
    { label: FiveLangText; deltas: [number, number, number, number]; honor: number },
  ];
}

export const TRAVELER_CHAPTERS: Wave2NarrativeChapter[] = [
  {
    id: 'tr-1',
    title: { id: 'Babak 1 · Gerbang Malaka', en: 'Chapter 1 · Gate of Malacca', jv: 'Babak 1 · Gapura Malaka', su: 'Babak 1 · Gerbang Malaka', ar: 'الفصل الأول · بوابة ملقا' },
    story: {
      id: 'Kafilah kapal tiba di bandar ramai Malaka. Nakhoda lokal menawarkan peta selat rahasia sementara pedagang menawarkan rempah murah.',
      en: 'Your caravan reaches bustling Malacca. A local captain offers a secret strait chart while merchants offer discounted cloves.',
      jv: 'Kafilah dumugi bandar Malaka ingkang ramé. Nakhoda nawakaken peta selat wadi, déné sudagar nawakaken cengkèh mirah.',
      su: 'Kafilah dugi ka bandar Malaka anu ramé. Nahkoda nawarkeun peta selat rusiah, sedengkeun padagang nawarkeun cengkéh murah.',
      ar: 'وصلت القافلة إلى ميناء ملقا النابض بالحياة. يعرض ربان محلي خريطة سرية للمضيق بينما يعرض التجار قرنفلاً بسعر مخفّض.',
    },
    choices: [
      { label: { id: 'Beli peta selat rahasia demi rute tercepat', en: 'Buy the secret strait chart for the fastest route', jv: 'Tumbas peta selat wadi supados rikat lampahipun', su: 'Mésér peta selat rusiah pikeun jalur panggancangna', ar: 'شراء خريطة المضيق السرية لأسرع مسار' }, deltas: [-5, 10, 15, 5], honor: 45 },
      { label: { id: 'Borong rempah cengkeh untuk bekal dagang', en: 'Stock up on cloves for long-distance trade', jv: 'Tumbas cengkèh kathah kangge sangu niaga', su: 'Borong cengkéh pikeun bekel dagang jauh', ar: 'التزوّد بالقرنفل لتجارة الرحلة الطويلة' }, deltas: [15, 5, 0, 5], honor: 40 },
      { label: { id: 'Ajak musafir setempat bergabung sebagai pemandu', en: 'Invite local travelers to join as trusted guides', jv: 'Ngajak musafir lokal dados panuntun kafilah', su: 'Ngajak musafir lokal gabung jadi pamingpin jalan', ar: 'دعوة رحالة محليين للانضمام كأدلاء موثوقين' }, deltas: [5, 8, 8, 14], honor: 50 },
    ],
  },
  {
    id: 'tr-2',
    title: { id: 'Babak 2 · Oasis Samarkand', en: 'Chapter 2 · Oasis of Samarkand', jv: 'Babak 2 · Oasis Samarkand', su: 'Babak 2 · Oasis Samarkand', ar: 'الفصل الثاني · واحة سمرقند' },
    story: {
      id: 'Di kubah biru Samarkand, para cendekia mengundang rombongan berdiskusi tentang astrolab dan aksara Nusantara.',
      en: 'Beneath Samarkand’s turquoise domes, scholars invite your caravan to exchange astrolabe notes and Nusantara scripts.',
      jv: 'Ing sangandhaping kubah biru Samarkand, para winasis ngaturi kafilah pirembagan astrolab lan aksara.',
      su: 'Di handapeun kubah biru Samarkand, para cendekia ngulem rombongan sawala ngeunaan astrolab sareng aksara.',
      ar: 'تحت قباب سمرقند الفيروزية، يدعو العلماء قافلتك لتبادل علوم الأسطرلاب ومخطوطات نوسانتارا.',
    },
    choices: [
      { label: { id: 'Salin kitab astronomi dan bagikan peta Nusantara', en: 'Copy astronomy treatises and share Nusantara maps', jv: 'Nyalin kitab falak lan maringaken peta Nusantara', su: 'Nyalin kitab falak sareng ngabagikeun peta Nusantara', ar: 'نسخ مخطوطات الفلك ومشاركة خرائط نوسانتارا' }, deltas: [0, 10, 18, 8], honor: 55 },
      { label: { id: 'Buka lapak tukar kain tenun dan sutra', en: 'Host a woven cloth and silk exchange', jv: 'Mbukak lapak tukar tenun lan sutra', su: 'Muka lapak tukeur tenun sareng sutra', ar: 'إقامة سوق لتبادل المنسوجات والحرير' }, deltas: [14, 12, 0, 4], honor: 45 },
      { label: { id: 'Bagikan air dan kurma bagi kafilah yang kelelahan', en: 'Share water and dates with weary caravans', jv: 'Maringaken toya lan kurma dhateng kafilah sayah', su: 'Ngabagikeun cai sareng kurma ka kafilah nu capé', ar: 'تقاسم الماء والتمر مع القوافل المرهقة' }, deltas: [-6, 12, 5, 18], honor: 50 },
    ],
  },
  {
    id: 'tr-3',
    title: { id: 'Babak 3 · Keraton Pesisir Cirebon', en: 'Chapter 3 · Coastal Court of Cirebon', jv: 'Babak 3 · Kraton Pesisir Cirebon', su: 'Babak 3 · Karaton Pasisir Cirebon', ar: 'الفصل الثالث · بلاط تشيربون الساحلي' },
    story: {
      id: 'Perajin batik Mega Mendung dan pelukis kaligrafi meminta dukungan kafilah untuk pameran persahabatan dua samudra.',
      en: 'Mega Mendung batik artisans and calligraphers ask your caravan to sponsor a cross-cultural friendship showcase.',
      jv: 'Para pangrajin bathik Méga Mendhung lan kaligrafi nyuwun panyengkuyung pameran paseduluran.',
      su: 'Para pangrajin batik Méga Mendung sareng kaligrafi nyuhunkeun dukungan paméran sosobatan dua samudra.',
      ar: 'يطلب حرفيو الباتيك وخطاطو المنطقة دعم قافلتك لإقامة معرض صداقة بين الثقافتين.',
    },
    choices: [
      { label: { id: 'Danai pameran seni batik & kaligrafi bersama', en: 'Sponsor the joint batik & calligraphy exhibition', jv: 'Ngragadi pameran seni bathik lan kaligrafi sesarengan', su: 'Ngabiayaan paméran seni batik sareng kaligrafi babarengan', ar: 'رعاية المعرض المشترك للباتيك والخط العربي' }, deltas: [-5, 16, 10, 12], honor: 55 },
      { label: { id: 'Rekam kisah para perajin dalam buku perjalanan', en: 'Chronicle the artisans’ stories in your travelogue', jv: 'Nyathet cariyos pangrajin ing serat lelungan', su: 'Nyatet carita pangrajin dina buku lalampahan', ar: 'تدوين قصص الحرفيين في كتاب الرحلة' }, deltas: [4, 8, 16, 6], honor: 45 },
      { label: { id: 'Tukar logistik kapal dengan karya tenun edisi khusus', en: 'Trade ship supplies for limited-edition textiles', jv: 'Lintu sangu kapal kaliyan kain tenun mirunggan', su: 'Tukeur bekel kapal ku karya tenun istiméwa', ar: 'مقايضة مؤن السفينة بمنسوجات فاخرة' }, deltas: [14, 10, 4, 4], honor: 45 },
    ],
  },
  {
    id: 'tr-4',
    title: { id: 'Babak 4 · Pelabuhan Cahaya Muscat', en: 'Chapter 4 · Harbor of Light, Muscat', jv: 'Babak 4 · Bandar Cahya Muscat', su: 'Babak 4 · Palabuan Cahya Muscat', ar: 'الفصل الرابع · ميناء مسقط المضيء' },
    story: {
      id: 'Pelayaran panjang hampir tuntas! Sultan Bandar meminta warisan terbaik apa yang akan kafilah abadikan untuk generasi mendatang.',
      en: 'The grand voyage nears its finale! The Harbor Sultan asks what lasting legacy your caravan will leave for future travelers.',
      jv: 'Lelayaran ageng sampun badhé rampung! Sultan Bandar mundhut pirsa warisan punapa ingkang badhé dipunlestantunaken.',
      su: 'Lalampahan panjang geus ampir réngsé! Sultan Bandar naroskeun warisan naon anu badé diabadikeun pikeun generasi hareup.',
      ar: 'توشك الرحلة الكبرى على الختام! يسأل سلطان الميناء عن الإرث الدائم الذي ستتركه قافلتك للأجيال القادمة.',
    },
    choices: [
      { label: { id: 'Bangun mercusuar dan rumah singgah bebas biaya', en: 'Build a lighthouse and free wayfarer caravanserai', jv: 'Yasa mercusuar lan pesanggrahan gratis kangge musafir', su: 'Ngawangun mercusuar sareng imah singgah haratis', ar: 'بناء منارة وخان مجاني لعابري السبيل' }, deltas: [6, 15, 6, 18], honor: 60 },
      { label: { id: 'Terbitkan atlas 5 bahasa untuk seluruh pelaut', en: 'Publish a 5-language atlas for all navigators', jv: 'Nerbitaken atlas 5 basa kangge sedaya pelaut', su: 'Nerbitkeun atlas 5 basa pikeun sakumna palaut', ar: 'نشر أطلس باللغات الخمس لجميع الملاحين' }, deltas: [4, 12, 20, 10], honor: 65 },
      { label: { id: 'Resmikan serikat dagang adil lintas samudra', en: 'Charter a fair-trade guild across both seas', jv: 'Ngresmèkaken paguyuban niaga adil lintas samodra', su: 'Ngaresmikeun serikat dagang adil lintas samudra', ar: 'تأسيس نقابة تجارة عادلة عبر البحرين' }, deltas: [18, 14, 6, 10], honor: 55 },
    ],
  },
];

export const LIBRARY_CHAPTERS: Wave2NarrativeChapter[] = [
  {
    id: 'lb-1',
    title: { id: 'Babak 1 · Gulungan Lontar Tua', en: 'Chapter 1 · Ancient Lontar Scrolls', jv: 'Babak 1 · Lontar Kuna', su: 'Babak 1 · Gulungan Lontar Kuna', ar: 'الفصل الأول · مخطوطات اللونتار القديمة' },
    story: {
      id: 'Sebuah peti berisi 300 lembar naskah lontar botani dan pengobatan tiba dalam kondisi lembap akibat hujan monsun.',
      en: 'A chest of 300 botanical and medical palm-leaf manuscripts arrives damp after the monsoon rains.',
      jv: 'Pethi isi 300 lembar lontar kawruh tetuwuhan dumugi kanthi kawontenan teles amargi jawah.',
      su: 'Hiji peti eusi 300 lambar naskah lontar tutuwuhan dugi dina kaayaan baseuh ku hujan monsun.',
      ar: 'وصل صندوق يضم 300 مخطوطة قديمة في علم النبات والطب وقد تأثرت برطوبة الأمطار الموسمية.',
    },
    choices: [
      { label: { id: 'Keringkan perlahan dengan asap kemenyan & salin ke kertas', en: 'Gently cure with herbal smoke and transcribe to paper', jv: 'Garingaken alon-alon lajeng dipunsalin dhateng kertas', su: 'Garingkeun lalaunan tuluy disalin kana kertas', ar: 'تجفيفها برفق ونسخها على ورق حافظ' }, deltas: [10, 18, 6, 4], honor: 50 },
      { label: { id: 'Undang penerjemah 5 bahasa untuk langsung mengkaji isinya', en: 'Invite 5-language translators to study them immediately', jv: 'Ngaturi juru basa 5 nagari kangge langsung naliti', su: 'Ngulem panarjamah 5 basa pikeun langsung nalungtik', ar: 'دعوة مترجمي اللغات الخمس لدراستها فوراً' }, deltas: [16, 4, 12, 10], honor: 50 },
      { label: { id: 'Buka lokakarya warga agar semua belajar merawat naskah', en: 'Open a public workshop teaching manuscript care', jv: 'Mbukak pasinaon warga supados sami saged ngreksa', su: 'Muka palatihan warga sangkan sadaya tiasa ngajaga', ar: 'فتح ورشة عامة لتعليم الناس صون المخطوطات' }, deltas: [8, 12, 16, 6], honor: 55 },
    ],
  },
  {
    id: 'lb-2',
    title: { id: 'Babak 2 · Katalog Bintang & Falak', en: 'Chapter 2 · Celestial Catalog', jv: 'Babak 2 · Serat Lintang lan Falak', su: 'Babak 2 · Katalog Béntang & Falak', ar: 'الفصل الثاني · فهرس النجوم والفلك' },
    story: {
      id: 'Para astronom menemukan perbedaan penanggalan antara catatan kuno dan pengamatan observatorium terbaru.',
      en: 'Astronomers discover a calendar discrepancy between ancient records and fresh observatory measurements.',
      jv: 'Para ahli falak manggihaken bèntenipun etungan tanggal antawisipun serat kuna lan panalitèn énggal.',
      su: 'Para ahli falak mendakan bédana pananggalan antara catetan kuna sareng panalungtikan anyar.',
      ar: 'اكتشف الفلكيون فرقاً في التقويم بين السجلات القديمة والقياسات الفلكية الجديدة.',
    },
    choices: [
      { label: { id: 'Simpan kedua catatan berdampingan dengan anotasi ilmiah', en: 'Preserve both records side-by-side with scholarly notes', jv: 'Nyimpen kalih cathetan sesandhingan kanthi katrangan ilmiah', su: 'Simpen dua catetan ngaréndéng kalawan catetan ilmiah', ar: 'حفظ السجلين جنباً إلى جنب مع شروح علمية' }, deltas: [14, 14, 8, 8], honor: 55 },
      { label: { id: 'Bangun menara pengamat baru untuk uji ulang sepanjang tahun', en: 'Build a new observatory tower for a year-long check', jv: 'Yasa menara pangamat énggal kangge uji setaun', su: 'Ngawangun menara pangamat anyar pikeun uji sataun', ar: 'بناء برج رصد جديد للتحقق طوال العام' }, deltas: [12, 4, 4, 20], honor: 55 },
      { label: { id: 'Adakan debat terbuka yang ramah bagi pelajar muda', en: 'Host an open, welcoming symposium for young scholars', jv: 'Ngawontenaken pirembagan tinarbuka kangge siswa', su: 'Ngayakeun sawala kabuka pikeun para murid ngora', ar: 'إقامة ندوة مفتوحة وودودة للباحثين الشباب' }, deltas: [12, 6, 16, 10], honor: 50 },
    ],
  },
  {
    id: 'lb-3',
    title: { id: 'Babak 3 · Jembatan Terjemahan', en: 'Chapter 3 · Bridge of Translation', jv: 'Babak 3 · Kreteg Terjemahan', su: 'Babak 3 · Sasak Tarjamahan', ar: 'الفصل الثالث · جسر الترجمة' },
    story: {
      id: 'Utusan dari berbagai pulau dan negeri seberang meminta akses salinan kamus ilmu pengetahuan dalam bahasa ibu mereka.',
      en: 'Envoys from distant islands and overseas kingdoms request copies of the encyclopedia in their native tongues.',
      jv: 'Utusan saking manéka pulo lan nagari sabrang nyuwun salinan kamus kawruh mawi basa ibunipun.',
      su: 'Utusan ti rupa-rupa pulo sareng nagara sabrang nyuhunkeun salinan kamus élmu dina basa indungna.',
      ar: 'يطلب مبعوثون من جزر وممالك بعيدة نسخاً من موسوعة المعارف بلغتهم الأم.',
    },
    choices: [
      { label: { id: 'Dirikan Balai Terjemahan 5 Bahasa secara permanen', en: 'Establish a permanent 5-Language Translation Hall', jv: 'Madegaken Balai Terjemahan 5 Basa permanèn', su: 'Ngadegkeun Balé Tarjamahan 5 Basa permanén', ar: 'تأسيس دار ترجمة دائمة للغات الخمس' }, deltas: [18, 8, 16, 8], honor: 60 },
      { label: { id: 'Buat sistem indeks katalog warna agar mudah dicari', en: 'Invent a color-coded catalog index for swift lookup', jv: 'Ndamel sistem indèks katalog warni supados gampil', su: 'Ngadamel sistem indéks katalog warna sangkan gampang', ar: 'ابتكار نظام فهرسة بالألوان لسهولة البحث' }, deltas: [10, 16, 6, 14], honor: 50 },
      { label: { id: 'Kirim perpustakaan keliling dengan kapal Pinisi', en: 'Launch a floating library aboard Pinisi schooners', jv: 'Ngintun perpustakaan keliling mawi kapal Pinisi', su: 'Ngirim perpustakaan keliling maké kapal Pinisi', ar: 'إطلاق مكتبة عائمة على متن سفن البينيسي' }, deltas: [10, 8, 18, 12], honor: 55 },
    ],
  },
  {
    id: 'lb-4',
    title: { id: 'Babak 4 · Piagam Pustaka Abadi', en: 'Chapter 4 · Charter of the Eternal Library', jv: 'Babak 4 · Piagam Pustaka Langgeng', su: 'Babak 4 · Piagam Pustaka Abadi', ar: 'الفصل الرابع · ميثاق المكتبة الخالدة' },
    story: {
      id: 'Pustaka Agung kini termasyhur di seluruh penjuru dunia. Piagam akhir apa yang akan para Penjaga sahkan?',
      en: 'The Grand Library is now renowned across the seas. What final charter will the Keepers seal?',
      jv: 'Pustaka Agung sampun misuwur ing saindhenging donya. Piagam pungkasan punapa ingkang dipunsahaken?',
      su: 'Pustaka Agung kiwari kawéntar ka sakuliah dunya. Piagam pamungkas naon anu badé disahkeun?',
      ar: 'أصبحت المكتبة الكبرى منارةً للعالم أجمع. ما الميثاق الختامي الذي سيصادق عليه الحراس؟',
    },
    choices: [
      { label: { id: 'Ilmu terbuka gratis bagi semua usia dan bangsa', en: 'Open free knowledge for every age and nation', jv: 'Kawruh tinarbuka gratis kangge sedaya yuswa lan bangsa', su: 'Élmu kabuka haratis pikeun sakumna umur sareng bangsa', ar: 'المعرفة مفتوحة ومجانية لجميع الأعمار والأمم' }, deltas: [14, 10, 22, 8], honor: 65 },
      { label: { id: 'Arsip cadangan ganda di dua benua agar tak lekang zaman', en: 'Twin backup vaults across two continents for eternity', jv: 'Arsip cadhangan rangkep ing kalih bawana', su: 'Arsip cadangan ganda di dua buana sangkan langgeng', ar: 'إنشاء خزائن حفظ مزدوجة في قارتين لصون الإرث للأبد' }, deltas: [10, 24, 8, 10], honor: 60 },
      { label: { id: 'Beasiswa penemuan baru bagi ilmuwan dan perajin muda', en: 'Discovery grants for young scientists and artisans', jv: 'Béasiswa panemon énggal kangge para mudha', su: 'Béasiswa pamanggihan anyar pikeun élmuwan ngora', ar: 'منح استكشاف وابتكار للعلماء والحرفيين الشباب' }, deltas: [16, 6, 10, 22], honor: 60 },
    ],
  },
];
