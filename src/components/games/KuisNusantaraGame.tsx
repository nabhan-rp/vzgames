import { useEffect, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, Globe2, RotateCcw, Trophy, XCircle } from 'lucide-react';
import type { Language } from '../../types/games';
import { soundEngine } from '../../utils/soundEngine';

interface KuisNusantaraGameProps {
  lang: Language;
  onScoreSubmit: (score: number, metricLabel: string) => void;
}

interface TriviaQuestion {
  id: string;
  topicId: string;
  topicEn: string;
  qId: string;
  qEn: string;
  optionsId: string[];
  optionsEn: string[];
  correctIdx: number;
  factId: string;
  factEn: string;
}

const QUESTION_BANK: TriviaQuestion[] = [
  {
    id: 'q1',
    topicId: 'Geografi Nusantara',
    topicEn: 'Indonesian Geography',
    qId: 'Pulau terbesar yang seluruh wilayahnya berada di dalam negara Indonesia adalah...',
    qEn: 'Which is the largest island located entirely within Indonesia?',
    optionsId: ['Sumatra', 'Kalimantan', 'Sulawesi', 'Jawa'],
    optionsEn: ['Sumatra', 'Borneo (Kalimantan)', 'Sulawesi', 'Java'],
    correctIdx: 0,
    factId: 'Sumatra seluruhnya wilayah Indonesia, sedangkan Kalimantan berbagi dengan Malaysia & Brunei.',
    factEn: 'Sumatra lies entirely in Indonesia, while Borneo is shared with Malaysia and Brunei.',
  },
  {
    id: 'q2',
    topicId: 'Budaya & Warisan',
    topicEn: 'Culture & Heritage',
    qId: 'Alat musik tradisional berbahan bambu dari Jawa Barat yang diakui UNESCO adalah...',
    qEn: 'Which traditional bamboo musical instrument from West Java is UNESCO-recognized?',
    optionsId: ['Sasando', 'Angklung', 'Tifa', 'Kolintang'],
    optionsEn: ['Sasando', 'Angklung', 'Tifa', 'Kolintang'],
    correctIdx: 1,
    factId: 'Angklung ditetapkan UNESCO sebagai Warisan Budaya Takbenda pada November 2010.',
    factEn: 'Angklung was inscribed by UNESCO as Intangible Cultural Heritage in November 2010.',
  },
  {
    id: 'q3',
    topicId: 'Sains Alam',
    topicEn: 'Natural Science',
    qId: 'Planet di tata surya yang memiliki cincin paling luas dan terang adalah...',
    qEn: 'Which planet in our solar system has the most prominent ring system?',
    optionsId: ['Mars', 'Jupiter', 'Saturnus', 'Neptunus'],
    optionsEn: ['Mars', 'Jupiter', 'Saturn', 'Neptune'],
    correctIdx: 2,
    factId: 'Cincin Saturnus tersusun terutama dari miliaran partikel es air dan batuan.',
    factEn: 'Saturn’s rings are primarily composed of billions of water-ice and rock particles.',
  },
  {
    id: 'q4',
    topicId: 'Geografi Nusantara',
    topicEn: 'Indonesian Geography',
    qId: 'Danau vulkanik terbesar di Indonesia dan Asia Tenggara adalah...',
    qEn: 'What is the largest volcanic lake in Indonesia and Southeast Asia?',
    optionsId: ['Danau Singkarak', 'Danau Toba', 'Danau Poso', 'Danau Sentani'],
    optionsEn: ['Lake Singkarak', 'Lake Toba', 'Lake Poso', 'Lake Sentani'],
    correctIdx: 1,
    factId: 'Danau Toba di Sumatra Utara terbentuk dari letusan kaldera supervulkanik sekitar 74.000 tahun lalu.',
    factEn: 'Lake Toba in North Sumatra formed from a massive caldera eruption roughly 74,000 years ago.',
  },
  {
    id: 'q5',
    topicId: 'Sejarah',
    topicEn: 'History',
    qId: 'Sumpah Pemuda yang mempersatukan bahasa dan tanah air diikrarkan pada tanggal...',
    qEn: 'On what date was Indonesia’s Youth Pledge (Sumpah Pemuda) proclaimed?',
    optionsId: ['17 Agustus 1945', '20 Mei 1908', '28 Oktober 1928', '10 November 1945'],
    optionsEn: ['August 17, 1945', 'May 20, 1908', 'October 28, 1928', 'November 10, 1945'],
    correctIdx: 2,
    factId: 'Kongres Pemuda II di Jakarta menetapkan 28 Oktober 1928 sebagai hari Sumpah Pemuda.',
    factEn: 'The Second Youth Congress in Jakarta declared the Youth Pledge on October 28, 1928.',
  },
  {
    id: 'q6',
    topicId: 'Fauna Endemik',
    topicEn: 'Endemic Wildlife',
    qId: 'Habitat asli kadal raksasa Komodo berada di provinsi...',
    qEn: 'In which Indonesian province is the native habitat of the Komodo dragon?',
    optionsId: ['Nusa Tenggara Timur', 'Nusa Tenggara Barat', 'Maluku Utara', 'Bali'],
    optionsEn: ['East Nusa Tenggara', 'West Nusa Tenggara', 'North Maluku', 'Bali'],
    correctIdx: 0,
    factId: 'Taman Nasional Komodo mencakup Pulau Komodo, Rinca, dan Padar di Nusa Tenggara Timur.',
    factEn: 'Komodo National Park spans Komodo, Rinca, and Padar islands in East Nusa Tenggara.',
  },
  {
    id: 'q7',
    topicId: 'Sains & Teknologi',
    topicEn: 'Science & Tech',
    qId: 'Gas apa yang menyusun porsi terbesar (~78%) atmosfer Bumi?',
    qEn: 'Which gas makes up the largest share (~78%) of Earth’s atmosphere?',
    optionsId: ['Oksigen', 'Karbon Dioksida', 'Nitrogen', 'Argon'],
    optionsEn: ['Oxygen', 'Carbon Dioxide', 'Nitrogen', 'Argon'],
    correctIdx: 2,
    factId: 'Atmosfer Bumi terdiri dari sekitar 78% nitrogen, 21% oksigen, dan 1% gas lainnya.',
    factEn: 'Earth’s atmosphere is roughly 78% nitrogen, 21% oxygen, and 1% trace gases.',
  },
  {
    id: 'q8',
    topicId: 'Budaya & Kuliner',
    topicEn: 'Culture & Cuisine',
    qId: 'Rendang, hidangan rempah yang mendunia, berasal dari tradisi kuliner...',
    qEn: 'Rendang, the world-famous spiced dish, originates from which culinary tradition?',
    optionsId: ['Minangkabau', 'Bugis', 'Banjar', 'Betawi'],
    optionsEn: ['Minangkabau', 'Bugis', 'Banjar', 'Betawi'],
    correctIdx: 0,
    factId: 'Rendang merupakan masakan adat masyarakat Minangkabau di Sumatra Barat yang dimasak perlahan dengan santan dan rempah.',
    factEn: 'Rendang comes from the Minangkabau people of West Sumatra, slow-cooked in coconut milk and spices.',
  },
  {
    id: 'q9',
    topicId: 'Wawasan Umum',
    topicEn: 'General Knowledge',
    qId: 'Candi Buddha terbesar di dunia yang berada di Magelang, Jawa Tengah adalah...',
    qEn: 'Which is the world’s largest Buddhist temple, located in Magelang, Central Java?',
    optionsId: ['Prambanan', 'Borobudur', 'Mendut', 'Muaro Jambi'],
    optionsEn: ['Prambanan', 'Borobudur', 'Mendut', 'Muaro Jambi'],
    correctIdx: 1,
    factId: 'Candi Borobudur dibangun pada abad ke-8 hingga ke-9 pada masa Dinasti Syailendra.',
    factEn: 'Borobudur was constructed in the 8th–9th century during the Sailendra Dynasty.',
  },
  {
    id: 'q10',
    topicId: 'Logika & Bilangan',
    topicEn: 'Logic & Numbers',
    qId: 'Bilangan prima terkecil yang juga merupakan bilangan genap adalah...',
    qEn: 'What is the smallest prime number that is also an even number?',
    optionsId: ['0', '1', '2', '4'],
    optionsEn: ['0', '1', '2', '4'],
    correctIdx: 2,
    factId: 'Angka 2 adalah satu-satunya bilangan prima genap karena hanya habis dibagi 1 dan dirinya sendiri.',
    factEn: '2 is the only even prime number because it is only divisible by 1 and itself.',
  },
  {
    id: 'q11',
    topicId: 'Geografi Nusantara',
    topicEn: 'Indonesian Geography',
    qId: 'Kota manakah di Indonesia yang dilalui tepat oleh garis Khatulistiwa?',
    qEn: 'Which Indonesian city sits directly on the Equator?',
    optionsId: ['Pontianak', 'Makassar', 'Surabaya', 'Palembang'],
    optionsEn: ['Pontianak', 'Makassar', 'Surabaya', 'Palembang'],
    correctIdx: 0,
    factId: 'Pontianak di Kalimantan Barat terkenal dengan Tugu Khatulistiwa yang menandai 0° lintang.',
    factEn: 'Pontianak in West Kalimantan is home to the Equator Monument marking 0° latitude.',
  },
  {
    id: 'q12',
    topicId: 'Sains Biologi',
    topicEn: 'Biology',
    qId: 'Proses tumbuhan mengubah cahaya matahari menjadi energi makanan disebut...',
    qEn: 'What is the process by which plants convert sunlight into chemical energy?',
    optionsId: ['Respirasi', 'Fotosintesis', 'Fermentasi', 'Evaporasi'],
    optionsEn: ['Respiration', 'Photosynthesis', 'Fermentation', 'Evaporation'],
    correctIdx: 1,
    factId: 'Klorofil pada daun menangkap energi cahaya untuk mengubah air dan CO₂ menjadi glukosa dan oksigen.',
    factEn: 'Chlorophyll in leaves captures sunlight to turn water and CO₂ into glucose and oxygen.',
  },
  {
    id: 'q13',
    topicId: 'Budaya & Bahasa',
    topicEn: 'Culture & Language',
    qId: 'Semboyan "Bhinneka Tunggal Ika" dikutip dari kitab kakawin kuno berjudul...',
    qEn: 'The motto "Bhinneka Tunggal Ika" comes from which ancient Javanese poem?',
    optionsId: ['Negarakertagama', 'Sutasoma', 'Pararaton', 'Arjunawiwaha'],
    optionsEn: ['Negarakertagama', 'Sutasoma', 'Pararaton', 'Arjunawiwaha'],
    correctIdx: 1,
    factId: 'Kakawin Sutasoma ditulis oleh Mpu Tantular pada masa Kerajaan Majapahit abad ke-14.',
    factEn: 'Kakawin Sutasoma was written by Mpu Tantular during the 14th-century Majapahit era.',
  },
  {
    id: 'q14',
    topicId: 'Geografi Dunia',
    topicEn: 'World Geography',
    qId: 'Samudra terbesar dan terdalam di permukaan Bumi adalah...',
    qEn: 'Which is the largest and deepest ocean on Earth?',
    optionsId: ['Samudra Atlantik', 'Samudra Hindia', 'Samudra Pasifik', 'Samudra Arktik'],
    optionsEn: ['Atlantic Ocean', 'Indian Ocean', 'Pacific Ocean', 'Arctic Ocean'],
    correctIdx: 2,
    factId: 'Samudra Pasifik mencakup hampir sepertiga permukaan Bumi dan memuat Palung Mariana.',
    factEn: 'The Pacific Ocean covers nearly a third of Earth’s surface and contains the Mariana Trench.',
  },
];

function pickSessionQuestions(count = 10): TriviaQuestion[] {
  return [...QUESTION_BANK].sort(() => Math.random() - 0.5).slice(0, count);
}

export function KuisNusantaraGame({ lang, onScoreSubmit }: KuisNusantaraGameProps) {
  const [questions, setQuestions] = useState<TriviaQuestion[]>(() => pickSessionQuestions(10));
  const [index, setIndex] = useState(0);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [finished, setFinished] = useState(false);
  const submittedRef = useRef(false);

  const current = questions[index];

  useEffect(() => {
    document.body.dataset.state = finished ? 'gameover' : 'playing';
    return () => {
      delete document.body.dataset.state;
    };
  }, [finished]);

  const handleChoice = (optIdx: number) => {
    if (selectedIdx !== null || finished) return;
    setSelectedIdx(optIdx);
    if (optIdx === current.correctIdx) {
      const nextStreak = streak + 1;
      const points = 100 + (nextStreak >= 3 ? 25 : 0);
      soundEngine.playPickup();
      setScore((s) => s + points);
      setCorrectCount((c) => c + 1);
      setStreak(nextStreak);
    } else {
      soundEngine.playHit();
      setStreak(0);
    }
  };

  const handleNext = () => {
    if (index + 1 >= questions.length) {
      setFinished(true);
      soundEngine.playSuccess();
      if (!submittedRef.current) {
        submittedRef.current = true;
        onScoreSubmit(score, `${correctCount}/${questions.length} ${lang === 'id' ? 'Benar' : 'Correct'}`);
      }
      return;
    }
    soundEngine.playClick();
    setIndex((i) => i + 1);
    setSelectedIdx(null);
  };

  const resetQuiz = () => {
    setQuestions(pickSessionQuestions(10));
    setIndex(0);
    setSelectedIdx(null);
    setScore(0);
    setCorrectCount(0);
    setStreak(0);
    setFinished(false);
    submittedRef.current = false;
    soundEngine.playClick();
  };

  if (finished) {
    const pct = Math.round((correctCount / questions.length) * 100);
    return (
      <div className="max-w-xl mx-auto p-6 sm:p-8 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] text-center">
        <Trophy className="w-10 h-10 text-amber-500 mx-auto" />
        <h3 className="mt-3 font-display text-2xl font-bold text-slate-900 dark:text-white">
          {lang === 'id' ? 'Kuis Selesai!' : 'Quiz Complete!'}
        </h3>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          {lang === 'id'
            ? `Akurasi ${pct}% (${correctCount} dari ${questions.length} benar) · Skor ${score}`
            : `Accuracy ${pct}% (${correctCount} of ${questions.length} correct) · Score ${score}`}
        </p>
        <button
          type="button"
          onClick={resetQuiz}
          className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          <span>{lang === 'id' ? 'Mulai Kuis Baru' : 'Start New Quiz'}</span>
        </button>
      </div>
    );
  }

  const options = lang === 'id' ? current.optionsId : current.optionsEn;

  return (
    <div className="max-w-2xl mx-auto p-5 sm:p-6 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732]">
      {/* Progress & Score */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4 pb-3 border-b border-slate-200 dark:border-[#232732]">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400">
          <Globe2 className="w-4 h-4" />
          <span>{lang === 'id' ? current.topicId : current.topicEn}</span>
        </span>
        <div className="flex items-center gap-4 text-xs font-mono font-semibold text-slate-600 dark:text-slate-300 tabular-nums">
          <span>
            {lang === 'id' ? 'Soal' : 'Q'} {index + 1}/{questions.length}
          </span>
          <span>
            {lang === 'id' ? 'Skor' : 'Score'}: {score}
          </span>
        </div>
      </div>

      {/* Question */}
      <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white leading-snug mb-5">
        {lang === 'id' ? current.qId : current.qEn}
      </h2>

      {/* Answer Options */}
      <div className="grid gap-2.5">
        {options.map((opt, idx) => {
          const isPicked = selectedIdx === idx;
          const isCorrect = idx === current.correctIdx;
          let style =
            'border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#171B24] hover:border-blue-500 text-slate-800 dark:text-slate-100';

          if (selectedIdx !== null) {
            if (isCorrect) {
              style =
                'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-100';
            } else if (isPicked && !isCorrect) {
              style =
                'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-100';
            } else {
              style =
                'border-slate-200 dark:border-[#232732] bg-slate-50 dark:bg-[#0F1218] text-slate-400 dark:text-slate-500';
            }
          }

          return (
            <button
              key={opt}
              type="button"
              disabled={selectedIdx !== null}
              onClick={() => handleChoice(idx)}
              className={`min-h-[50px] px-4 py-3 rounded-xl border-2 text-left text-sm sm:text-base font-medium flex items-center justify-between gap-3 transition-colors ${
                selectedIdx === null ? 'cursor-pointer' : 'cursor-default'
              } ${style}`}
            >
              <span>
                <span className="font-mono font-bold mr-2.5 opacity-70">
                  {String.fromCharCode(65 + idx)}.
                </span>
                {opt}
              </span>
              {selectedIdx !== null && isCorrect && (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              )}
              {selectedIdx !== null && isPicked && !isCorrect && (
                <XCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
              )}
            </button>
          );
        })}
      </div>

      {/* Fact Explanation + Next */}
      {selectedIdx !== null && (
        <div className="mt-5 p-4 rounded-xl bg-slate-50 dark:bg-[#0D1016] border border-slate-200 dark:border-[#232732] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
            {lang === 'id' ? current.factId : current.factEn}
          </p>
          <button
            type="button"
            onClick={handleNext}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>
              {index + 1 >= questions.length
                ? lang === 'id'
                  ? 'Lihat Hasil'
                  : 'See Results'
                : lang === 'id'
                  ? 'Soal Berikutnya'
                  : 'Next Question'}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
