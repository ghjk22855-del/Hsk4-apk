import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Eye,
  RotateCcw,
  Timer,
  Volume2,
  XCircle,
} from 'lucide-react';
import { QuizMode, TranslationLang, VocabWord } from '../types/vocab';
import { speakChinese } from '../utils/speech';
import {
  getInlineTranslation,
  getPrimaryTranslation,
  getSecondaryTranslation,
  splitSentenceByTarget,
} from '../utils/translation';
import { HanziCanvas } from './HanziCanvas';

interface QuizStageProps {
  words: VocabWord[];
  allVocabulary: VocabWord[];
  translationLang: TranslationLang;
  defaultMode?: QuizMode;
  lockedMode?: boolean;
  onRecordResult: (wordId: string, isCorrect: boolean) => void;
}

interface QuizQuestion {
  target: VocabWord;
  options: VocabWord[];
}

type QuizDifficulty = 'easy' | 'medium' | 'hard' | 'expert' | 'none';

interface DifficultyOption {
  id: QuizDifficulty;
  seconds: number | null;
  labelRu: string;
  labelTg: string;
  shortTimeRu: string;
  shortTimeTg: string;
}

const DIFFICULTY_OPTIONS: DifficultyOption[] = [
  {
    id: 'easy',
    seconds: 180,
    labelRu: 'Лёгкий',
    labelTg: 'Осон',
    shortTimeRu: '3 мин',
    shortTimeTg: '3 дақ',
  },
  {
    id: 'medium',
    seconds: 120,
    labelRu: 'Средний',
    labelTg: 'Миёна',
    shortTimeRu: '2 мин',
    shortTimeTg: '2 дақ',
  },
  {
    id: 'hard',
    seconds: 60,
    labelRu: 'Сложный',
    labelTg: 'Душвор',
    shortTimeRu: '1 мин',
    shortTimeTg: '1 дақ',
  },
  {
    id: 'expert',
    seconds: 30,
    labelRu: 'Эксперт',
    labelTg: 'Эксперт',
    shortTimeRu: '30 сек',
    shortTimeTg: '30 сон',
  },
  {
    id: 'none',
    seconds: null,
    labelRu: 'Без времени',
    labelTg: 'Бе вақт',
    shortTimeRu: '',
    shortTimeTg: '',
  },
];

function formatTime(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function normalizeChineseSentence(text: string): string {
  return text
    .trim()
    .replace(/[\s，。！？、；：“”‘’（）《》【】,.!?;:'"()[\]\-—…·]+/g, '');
}

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const QuizStage: React.FC<QuizStageProps> = ({
  words,
  allVocabulary,
  translationLang,
  defaultMode = 'hanzi-to-tg',
  lockedMode = false,
  onRecordResult,
}) => {
  const [quizMode, setQuizMode] = useState<QuizMode>(defaultMode);
  const [questionLimit, setQuestionLimit] = useState<number>(10);
  const [difficulty, setDifficulty] = useState<QuizDifficulty>('easy');
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [typedHanzi, setTypedHanzi] = useState('');
  const [checkedWrite, setCheckedWrite] = useState<{
    submitted: string;
    isCorrect: boolean;
    reason?: string;
  } | null>(null);
  const [showPinyinHint, setShowPinyinHint] = useState(false);
  const [showKeywordHint, setShowKeywordHint] = useState(false);
  const [results, setResults] = useState<
    { word: VocabWord; isCorrect: boolean; userAnswer: string }[]
  >([]);
  const [isFinished, setIsFinished] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(180);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [timedOut, setTimedOut] = useState(false);

  const inputRef = useRef<HTMLInputElement | null>(null);

  const currentDifficulty = useMemo(
    () =>
      DIFFICULTY_OPTIONS.find((d) => d.id === difficulty) ||
      DIFFICULTY_OPTIONS[0],
    [difficulty]
  );

  useEffect(() => {
    setQuizMode(defaultMode);
  }, [defaultMode]);

  const buildSession = (
    sourceWords: VocabWord[],
    limit: number,
    targetDifficulty: QuizDifficulty = difficulty,
    _targetMode: QuizMode = quizMode
  ) => {
    const eligibleWords = sourceWords;

    const diffPreset =
      DIFFICULTY_OPTIONS.find((d) => d.id === targetDifficulty) ||
      DIFFICULTY_OPTIONS[0];

    if (eligibleWords.length === 0) {
      setQuestions([]);
      setCurrentIdx(0);
      setSelectedOptionId(null);
      setTypedHanzi('');
      setCheckedWrite(null);
      setShowPinyinHint(false);
      setShowKeywordHint(false);
      setResults([]);
      setIsFinished(false);
      setTimedOut(false);
      setElapsedSeconds(0);
      setSecondsLeft(diffPreset.seconds);
      return;
    }

    const pool = shuffleArray(eligibleWords);
    const count = limit === 0 ? pool.length : Math.min(limit, pool.length);
    const chosen = pool.slice(0, count);
    const distractorSource =
      allVocabulary.length >= 4 ? allVocabulary : eligibleWords;

    const generated: QuizQuestion[] = chosen.map((target) => {
      const distractors = shuffleArray(
        distractorSource.filter(
          (w) => w.id !== target.id && w.hanzi !== target.hanzi
        )
      ).slice(0, 3);
      return {
        target,
        options: shuffleArray([target, ...distractors]),
      };
    });

    setQuestions(generated);
    setCurrentIdx(0);
    setSelectedOptionId(null);
    setTypedHanzi('');
    setCheckedWrite(null);
    setShowPinyinHint(false);
    setShowKeywordHint(false);
    setResults([]);
    setIsFinished(false);
    setTimedOut(false);
    setElapsedSeconds(0);
    setSecondsLeft(diffPreset.seconds);
  };

  useEffect(() => {
    buildSession(words, questionLimit, difficulty, quizMode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [words, quizMode, questionLimit, difficulty]);

  useEffect(() => {
    if (isFinished || questions.length === 0) return;

    const timerId = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
      if (difficulty !== 'none') {
        setSecondsLeft((prev) => (prev !== null && prev > 0 ? prev - 1 : prev));
      }
    }, 1000);

    return () => window.clearInterval(timerId);
  }, [isFinished, questions.length, difficulty]);

  useEffect(() => {
    if (
      difficulty !== 'none' &&
      secondsLeft === 0 &&
      !isFinished &&
      questions.length > 0
    ) {
      setTimedOut(true);
      setIsFinished(true);
    }
  }, [difficulty, secondsLeft, isFinished, questions.length]);

  useEffect(() => {
    if (
      (quizMode === 'write-hanzi' || quizMode === 'write-sentence') &&
      !checkedWrite &&
      !isFinished
    ) {
      inputRef.current?.focus();
    }
  }, [currentIdx, quizMode, checkedWrite, isFinished]);

  const currentQuestion = questions[currentIdx];

  const handleOptionSelect = (option: VocabWord) => {
    if (selectedOptionId || !currentQuestion) return;
    const isCorrect = option.id === currentQuestion.target.id;
    setSelectedOptionId(option.id);
    onRecordResult(currentQuestion.target.id, isCorrect);
    setResults((prev) => [
      ...prev,
      {
        word: currentQuestion.target,
        isCorrect,
        userAnswer:
          quizMode === 'hanzi-to-tg'
            ? getInlineTranslation(option, translationLang)
            : option.hanzi,
      },
    ]);
  };

  const handleNextQuestion = () => {
    if (currentIdx + 1 >= questions.length) {
      setIsFinished(true);
      return;
    }
    setCurrentIdx((prev) => prev + 1);
    setSelectedOptionId(null);
    setTypedHanzi('');
    setCheckedWrite(null);
    setShowPinyinHint(false);
    setShowKeywordHint(false);
  };

  useEffect(() => {
    if (
      isFinished ||
      !currentQuestion ||
      quizMode === 'write-hanzi' ||
      quizMode === 'write-sentence'
    ) {
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (!selectedOptionId) {
        const idx = ['1', '2', '3', '4'].indexOf(e.key);
        if (idx !== -1 && currentQuestion.options[idx]) {
          e.preventDefault();
          handleOptionSelect(currentQuestion.options[idx]);
        }
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleNextQuestion();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isFinished, currentQuestion, quizMode, selectedOptionId, currentIdx]);

  const handleCheckWrite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentQuestion || checkedWrite) return;

    if (quizMode === 'write-sentence') {
      const targetWord = currentQuestion.target.hanzi;
      const rawInput = typedHanzi.trim();
      if (!rawInput) return;

      const stripped = normalizeChineseSentence(rawInput);
      const containsWord = stripped.includes(targetWord);
      const hasEnoughContext = stripped.length >= targetWord.length + 2;

      let isCorrect = false;
      let reason = '';

      if (!containsWord) {
        reason =
          translationLang === 'tg'
            ? `Дар ҷумла калимаи «${targetWord}» истифода нашудааст.`
            : `В предложении не использовано слово «${targetWord}».`;
      } else if (!hasEnoughContext) {
        reason =
          translationLang === 'tg'
            ? 'Ҷумлаи пурра нависед, на танҳо худи калимаро.'
            : 'Напишите целое предложение с этим словом, а не только само слово.';
      } else {
        isCorrect = true;
        reason =
          translationLang === 'tg'
            ? `Офарин! Калимаи «${targetWord}» дар ҷумла истифода шуд.`
            : `Отлично! Слово «${targetWord}» использовано в предложении.`;
      }

      setCheckedWrite({ submitted: rawInput, isCorrect, reason });
      onRecordResult(currentQuestion.target.id, isCorrect);
      setResults((prev) => [
        ...prev,
        {
          word: currentQuestion.target,
          isCorrect,
          userAnswer: rawInput,
        },
      ]);
      return;
    }

    const cleanInput = typedHanzi.trim().replace(/\s+/g, '');
    if (!cleanInput) return;

    const isCorrect = cleanInput === currentQuestion.target.hanzi;
    setCheckedWrite({ submitted: cleanInput, isCorrect });
    onRecordResult(currentQuestion.target.id, isCorrect);
    setResults((prev) => [
      ...prev,
      {
        word: currentQuestion.target,
        isCorrect,
        userAnswer: cleanInput,
      },
    ]);
  };

  const handleSkipWrite = () => {
    if (!currentQuestion || checkedWrite) return;
    setCheckedWrite({ submitted: '—', isCorrect: false });
    onRecordResult(currentQuestion.target.id, false);
    setResults((prev) => [
      ...prev,
      {
        word: currentQuestion.target,
        isCorrect: false,
        userAnswer: 'Гузаронида шуд',
      },
    ]);
  };

  const correctCount = useMemo(
    () => results.filter((r) => r.isCorrect).length,
    [results]
  );

  const mistakes = useMemo(
    () => results.filter((r) => !r.isCorrect),
    [results]
  );

  if (words.length === 0) {
    return null;
  }

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {!lockedMode ? (
            <div className="flex flex-wrap items-center gap-1 p-1 bg-[#131B2E] rounded-lg border border-slate-800">
              <button
                type="button"
                onClick={() => setQuizMode('hanzi-to-tg')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  quizMode === 'hanzi-to-tg'
                    ? 'bg-slate-100 text-slate-950'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                Иероглиф → Тарҷума
              </button>
              <button
                type="button"
                onClick={() => setQuizMode('tg-to-hanzi')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  quizMode === 'tg-to-hanzi'
                    ? 'bg-slate-100 text-slate-950'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                Тарҷума → Иероглиф
              </button>
              <button
                type="button"
                onClick={() => setQuizMode('write-hanzi')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  quizMode === 'write-hanzi'
                    ? 'bg-slate-100 text-slate-950'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                Навиштани иероглиф
              </button>
              <button
                type="button"
                onClick={() => setQuizMode('write-sentence')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  quizMode === 'write-sentence'
                    ? 'bg-slate-100 text-slate-950'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                {translationLang === 'tg'
                  ? 'Навиштани ҷумла'
                  : 'Написать предложение'}
              </button>
            </div>
          ) : (
            <div className="text-sm font-semibold text-slate-300">
              Тарҷума дода мешавад — шумо иероглифашро нависед
            </div>
          )}

          <div className="flex items-center gap-2">
            <select
              value={questionLimit}
              onChange={(e) => setQuestionLimit(Number(e.target.value))}
              className="px-3 py-1.5 text-xs font-semibold bg-[#131B2E] border border-slate-800 rounded-lg text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#EF4444]/30"
              aria-label="Шумораи саволҳо"
            >
              <option value={10}>10 савол</option>
              <option value={20}>20 савол</option>
              <option value={30}>30 савол</option>
              <option value={50}>50 савол</option>
              <option value={0}>Ҳама ({words.length})</option>
            </select>

            <button
              type="button"
              onClick={() =>
                buildSession(words, questionLimit, difficulty, quizMode)
              }
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-200 bg-[#131B2E] border border-slate-800 rounded-lg hover:bg-[#19233B] transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Аз нав</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5 bg-[#0E1424] border border-slate-800/90 rounded-xl px-3 py-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-400">
            <Timer className="w-3.5 h-3.5 text-[#FCA5A5]" />
            <span>
              {translationLang === 'tg'
                ? 'Сатҳи душворӣ (вақт):'
                : 'Сложность (время):'}
            </span>
          </div>

          <div
            className="flex flex-wrap items-center gap-1"
            role="group"
            aria-label={
              translationLang === 'tg'
                ? 'Интихоби сатҳи вақт'
                : 'Выбор уровня сложности по времени'
            }
          >
            {DIFFICULTY_OPTIONS.map((opt) => {
              const isSelected = difficulty === opt.id;
              const label =
                translationLang === 'tg' ? opt.labelTg : opt.labelRu;
              const timeText =
                translationLang === 'tg' ? opt.shortTimeTg : opt.shortTimeRu;

              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setDifficulty(opt.id)}
                  className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    isSelected
                      ? 'bg-[#EF4444] text-white'
                      : 'bg-[#131B2E] text-slate-300 border border-slate-800 hover:bg-[#19233B] hover:text-white'
                  }`}
                >
                  {timeText ? `${label} · ${timeText}` : label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {isFinished ? (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-2xl mx-auto bg-[#111827] border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6 study-card-shadow"
        >
          <div className="text-center space-y-2">
            {timedOut && (
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-red-950/60 border border-red-500/40 text-xs font-semibold text-red-300 mb-1">
                <Clock className="w-3.5 h-3.5" />
                <span>
                  {translationLang === 'tg'
                    ? 'Вақти тест ба охир расид!'
                    : 'Время вышло!'}
                </span>
              </div>
            )}
            <div className="text-xs font-semibold text-slate-400">
              Натиҷаи санҷиш
            </div>
            <div className="font-mono-tabular text-4xl font-bold text-white">
              {correctCount} / {questions.length}
            </div>
            <p className="text-sm text-slate-400">
              {Math.round((correctCount / Math.max(1, questions.length)) * 100)}
              % ҷавобҳои дуруст
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1 text-xs text-slate-400">
              <span>
                {translationLang === 'tg'
                  ? currentDifficulty.labelTg
                  : currentDifficulty.labelRu}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular text-slate-300">
                {translationLang === 'tg' ? 'Вақт:' : 'Время:'}{' '}
                {formatTime(elapsedSeconds)}
              </span>
              {results.length < questions.length && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular">
                    {translationLang === 'tg' ? 'Ҷавоб:' : 'Отвечено:'}{' '}
                    {results.length}/{questions.length}
                  </span>
                </>
              )}
            </div>
          </div>

          {mistakes.length > 0 && (
            <div className="pt-5 border-t border-slate-800 space-y-3">
              <h3 className="text-sm font-semibold text-white">
                Калимаҳо барои такрор ({mistakes.length})
              </h3>
              <div className="divide-y divide-slate-800 border border-slate-800 rounded-xl overflow-hidden">
                {mistakes.map((m, idx) => (
                  <div
                    key={`${m.word.id}-${idx}`}
                    className="flex items-center justify-between gap-4 px-4 py-3 bg-[#0E1424] text-sm"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-hanzi text-xl font-bold text-white shrink-0">
                        {m.word.hanzi}
                      </span>
                      <span className="font-mono-tabular text-xs text-[#FCA5A5] shrink-0">
                        {m.word.pinyin}
                      </span>
                      <span className="text-slate-300 truncate">
                        {getInlineTranslation(m.word, translationLang)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => speakChinese(m.word.hanzi)}
                      className="p-1.5 text-slate-400 hover:text-[#FCA5A5] rounded-lg"
                      aria-label="Шунидан"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {mistakes.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  buildSession(
                    mistakes.map((m) => m.word),
                    0,
                    difficulty
                  )
                }
                className="px-4 py-2.5 text-sm font-semibold text-white bg-[#DC2626] rounded-lg hover:bg-[#B91C1C] transition-colors"
              >
                Танҳо хатоҳоро такрор кардан ({mistakes.length})
              </button>
            )}
            <button
              type="button"
              onClick={() => buildSession(words, questionLimit, difficulty)}
              className="px-4 py-2.5 text-sm font-semibold text-slate-200 bg-[#1A243C] border border-slate-700 rounded-lg hover:bg-slate-800 transition-colors"
            >
              Тести нав оғоз кардан
            </button>
          </div>
        </motion.div>
      ) : questions.length === 0 ? (
        <div className="max-w-2xl mx-auto bg-[#111827] border border-slate-800 rounded-2xl p-8 text-center space-y-2 study-card-shadow">
          <p className="text-base font-semibold text-white">
            {translationLang === 'tg'
              ? 'Барои ин калимаҳо ҳоло мисоли ҷумла нест'
              : 'Для выбранных слов пока нет примеров предложений'}
          </p>
          <p className="text-sm text-slate-400">
            {translationLang === 'tg'
              ? 'Усули дигари санҷишро интихоб кунед ё ба калимаҳо мисол илова кунед.'
              : 'Выберите другой режим теста или добавьте примеры предложений к словам.'}
          </p>
        </div>
      ) : (
        currentQuestion && (
          <div className="max-w-3xl mx-auto space-y-5">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-3 text-xs text-slate-400">
                <span className="font-mono-tabular font-semibold text-slate-200">
                  Саволи {currentIdx + 1} аз {questions.length}
                </span>

                <div className="flex items-center gap-3">
                  <span className="font-mono-tabular">
                    Дуруст: {correctCount}
                  </span>

                  {difficulty !== 'none' && secondsLeft !== null ? (
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-mono-tabular font-bold transition-colors ${
                        secondsLeft <= 10
                          ? 'bg-red-950/70 border-red-500/70 text-red-300'
                          : secondsLeft <= 30
                          ? 'bg-amber-950/60 border-amber-500/60 text-amber-300'
                          : 'bg-[#131B2E] border-slate-800 text-slate-100'
                      }`}
                      aria-live="polite"
                      aria-label={
                        translationLang === 'tg'
                          ? 'Вақти боқимонда'
                          : 'Оставшееся время'
                      }
                    >
                      <Clock className="w-3.5 h-3.5" />
                      <span>{formatTime(secondsLeft)}</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border bg-[#131B2E] border-slate-800 font-mono-tabular text-slate-400">
                      <Clock className="w-3.5 h-3.5" />
                      <span>{formatTime(elapsedSeconds)}</span>
                    </span>
                  )}
                </div>
              </div>
              <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#EF4444] transition-all duration-200"
                  style={{
                    width: `${((currentIdx + 1) / questions.length) * 100}%`,
                  }}
                />
              </div>
            </div>

            {quizMode === 'hanzi-to-tg' || quizMode === 'tg-to-hanzi' ? (
              <motion.div
                key={currentQuestion.target.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                className="bg-[#111827] border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6 study-card-shadow"
              >
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>
                    {quizMode === 'hanzi-to-tg'
                      ? 'Тарҷумаи дурусти ин иероглифро интихоб кунед'
                      : 'Иероглифи мувофиқ ба ин калимаро интихоб кунед'}
                  </span>
                  <div className="flex items-center gap-2">
                    {quizMode === 'hanzi-to-tg' && (
                      <button
                        type="button"
                        onClick={() => setShowPinyinHint((prev) => !prev)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded text-slate-300 hover:bg-slate-800"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Пинин</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => speakChinese(currentQuestion.target.hanzi)}
                      className="p-1.5 text-slate-400 hover:text-[#FCA5A5] hover:bg-slate-800 rounded-lg"
                      title="Шунидани талаффуз"
                      aria-label="Шунидан"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="py-4 text-center space-y-2">
                  {quizMode === 'hanzi-to-tg' ? (
                    <>
                      <div className="font-hanzi text-6xl font-bold text-white">
                        {currentQuestion.target.hanzi}
                      </div>
                      {(showPinyinHint || selectedOptionId) && (
                        <div className="font-mono-tabular text-base font-medium text-[#FCA5A5]">
                          {currentQuestion.target.pinyin}
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      <div className="text-2xl sm:text-3xl font-bold text-white">
                        {getPrimaryTranslation(
                          currentQuestion.target,
                          translationLang
                        )}
                      </div>
                      {getSecondaryTranslation(
                        currentQuestion.target,
                        translationLang
                      ) && (
                        <div className="text-lg font-medium text-slate-300">
                          {getSecondaryTranslation(
                            currentQuestion.target,
                            translationLang
                          )}
                        </div>
                      )}
                      {selectedOptionId && (
                        <div className="font-mono-tabular text-base font-medium text-[#FCA5A5]">
                          {currentQuestion.target.pinyin}
                        </div>
                      )}
                    </>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {currentQuestion.options.map((opt, idx) => {
                    const isSelected = selectedOptionId === opt.id;
                    const isCorrectTarget =
                      opt.id === currentQuestion.target.id;
                    const showOutcome = selectedOptionId !== null;

                    let cardStyle =
                      'bg-[#131B2E] border-slate-800 text-slate-100 hover:border-slate-600 hover:bg-[#19233B]';
                    if (showOutcome) {
                      if (isCorrectTarget) {
                        cardStyle =
                          'bg-emerald-950/60 border-emerald-500 text-emerald-100';
                      } else if (isSelected && !isCorrectTarget) {
                        cardStyle =
                          'bg-red-950/60 border-red-500 text-red-100';
                      } else {
                        cardStyle =
                          'bg-[#0E1424] border-slate-800/70 text-slate-500';
                      }
                    }

                    const optSecondary = getSecondaryTranslation(
                      opt,
                      translationLang
                    );

                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={showOutcome}
                        onClick={() => handleOptionSelect(opt)}
                        className={`p-4 rounded-xl border text-left transition-colors flex items-center justify-between gap-3 ${cardStyle}`}
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <span className="font-mono-tabular text-[11px] font-semibold text-slate-500 mt-1 shrink-0">
                            {idx + 1}
                          </span>
                          <div className="min-w-0">
                            {quizMode === 'hanzi-to-tg' ? (
                              <div className="space-y-0.5">
                                <span className="text-sm sm:text-base font-semibold leading-snug block">
                                  {getPrimaryTranslation(opt, translationLang)}
                                </span>
                                {optSecondary && (
                                  <span
                                    className={`text-xs leading-snug block ${
                                      showOutcome &&
                                      !isCorrectTarget &&
                                      !isSelected
                                        ? 'text-slate-600'
                                        : 'text-slate-400'
                                    }`}
                                  >
                                    {optSecondary}
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="font-hanzi text-3xl font-bold block">
                                {opt.hanzi}
                              </span>
                            )}
                          </div>
                        </div>

                        {showOutcome && isCorrectTarget && (
                          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                        )}
                        {showOutcome && isSelected && !isCorrectTarget && (
                          <XCircle className="w-5 h-5 text-red-400 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {selectedOptionId && (
                  <div className="pt-4 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
                    <div className="text-sm font-semibold">
                      {selectedOptionId === currentQuestion.target.id ? (
                        <span className="text-emerald-400">
                          Офарин! Ҷавоби дуруст.
                        </span>
                      ) : (
                        <span className="text-red-400">
                          Нодуруст · Ҷавоби дуруст:{' '}
                          <span className="font-hanzi font-bold text-white">
                            {currentQuestion.target.hanzi}
                          </span>{' '}
                          (
                          {getInlineTranslation(
                            currentQuestion.target,
                            translationLang
                          )}
                          )
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={handleNextQuestion}
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-950 bg-slate-100 rounded-lg hover:bg-white transition-colors"
                    >
                      <span>
                        {currentIdx + 1 >= questions.length
                          ? 'Дидани натиҷа'
                          : 'Саволи навбатӣ'}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </motion.div>
            ) : quizMode === 'write-hanzi' ? (
              <motion.div
                key={currentQuestion.target.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                className="bg-[#111827] border border-slate-800 rounded-2xl p-6 sm:p-8 study-card-shadow"
              >
                <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-8 items-start">
                  <div className="space-y-6">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                        <span>
                          Дарси {currentQuestion.target.lessonId} ·{' '}
                          {currentQuestion.target.hanzi.length} иероглиф
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setShowPinyinHint((prev) => !prev)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded text-slate-300 hover:bg-slate-800"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Ёрии пинин</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              speakChinese(currentQuestion.target.hanzi)
                            }
                            className="inline-flex items-center gap-1 px-2 py-1 rounded text-slate-300 hover:text-[#FCA5A5] hover:bg-slate-800"
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                            <span>Садо</span>
                          </button>
                        </div>
                      </div>

                      <div className="text-2xl sm:text-3xl font-bold text-white pt-1">
                        {getPrimaryTranslation(
                          currentQuestion.target,
                          translationLang
                        )}
                      </div>

                      {getSecondaryTranslation(
                        currentQuestion.target,
                        translationLang
                      ) && (
                        <div className="text-lg font-medium text-slate-300">
                          {getSecondaryTranslation(
                            currentQuestion.target,
                            translationLang
                          )}
                        </div>
                      )}

                      {currentQuestion.target.pos && (
                        <div className="text-xs text-slate-500">
                          {currentQuestion.target.pos}
                        </div>
                      )}

                      {(showPinyinHint || checkedWrite) && (
                        <div className="font-mono-tabular text-base font-medium text-[#FCA5A5] pt-1">
                          {currentQuestion.target.pinyin}
                        </div>
                      )}
                    </div>

                    <form onSubmit={handleCheckWrite} className="space-y-4">
                      <div>
                        <label
                          htmlFor="hanzi-write-input"
                          className="block text-xs font-semibold text-slate-400 mb-1.5"
                        >
                          Иероглифро бо забони чинӣ нависед:
                        </label>
                        <input
                          ref={inputRef}
                          id="hanzi-write-input"
                          type="text"
                          value={typedHanzi}
                          disabled={!!checkedWrite}
                          onChange={(e) => setTypedHanzi(e.target.value)}
                          placeholder="Масалан: 签证"
                          className="w-full px-4 py-3 font-hanzi text-2xl font-bold bg-[#0B1120] border border-slate-700 rounded-xl text-white placeholder:font-sans placeholder:text-sm placeholder:font-normal placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#EF4444]/30 focus:border-[#EF4444] disabled:opacity-60"
                          autoComplete="off"
                        />
                      </div>

                      {!checkedWrite ? (
                        <div className="flex flex-wrap items-center gap-2.5">
                          <button
                            type="submit"
                            disabled={!typedHanzi.trim()}
                            className="px-5 py-2.5 text-sm font-semibold text-slate-950 bg-slate-100 rounded-lg hover:bg-white disabled:opacity-40 transition-colors"
                          >
                            Санҷидан
                          </button>
                          <button
                            type="button"
                            onClick={handleSkipWrite}
                            className="px-4 py-2.5 text-sm font-semibold text-slate-300 bg-[#131B2E] border border-slate-800 rounded-lg hover:bg-[#19233B] transition-colors"
                          >
                            Намедонам · Нишон додан
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          <div
                            className={`p-4 rounded-xl border flex items-start gap-3 ${
                              checkedWrite.isCorrect
                                ? 'bg-emerald-950/50 border-emerald-600/60 text-emerald-100'
                                : 'bg-red-950/50 border-red-600/60 text-red-100'
                            }`}
                          >
                            {checkedWrite.isCorrect ? (
                              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                            ) : (
                              <XCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                            )}
                            <div className="space-y-1">
                              <div className="text-sm font-bold">
                                {checkedWrite.isCorrect
                                  ? 'Дуруст навиштед!'
                                  : 'Нодуруст. Иероглифи дуруст:'}
                              </div>
                              <div className="flex items-center gap-3">
                                <span className="font-hanzi text-3xl font-bold text-white">
                                  {currentQuestion.target.hanzi}
                                </span>
                                <span className="font-mono-tabular text-sm font-medium text-[#FCA5A5]">
                                  {currentQuestion.target.pinyin}
                                </span>
                              </div>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={handleNextQuestion}
                            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-950 bg-slate-100 rounded-lg hover:bg-white transition-colors"
                          >
                            <span>
                              {currentIdx + 1 >= questions.length
                                ? 'Дидани натиҷа'
                                : 'Калимаи навбатӣ'}
                            </span>
                            <ArrowRight className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </form>
                  </div>

                  <div className="pt-4 md:pt-0 md:pl-6 md:border-l border-slate-800 flex justify-center">
                    <HanziCanvas targetHanzi={currentQuestion.target.hanzi} />
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key={`${currentQuestion.target.id}-sentence`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                className="bg-[#111827] border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6 study-card-shadow"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                    <span>
                      Дарси {currentQuestion.target.lessonId} ·{' '}
                      {translationLang === 'tg'
                        ? 'Бо ин калима ҷумла нависед'
                        : 'Составьте предложение с этим словом'}
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {currentQuestion.target.example && (
                        <button
                          type="button"
                          onClick={() => setShowKeywordHint((prev) => !prev)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded text-slate-300 hover:bg-slate-800"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>
                            {translationLang === 'tg'
                              ? 'Намуна'
                              : 'Пример-подсказка'}
                          </span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          speakChinese(currentQuestion.target.hanzi)
                        }
                        className="inline-flex items-center gap-1 px-2 py-1 rounded text-slate-300 hover:text-[#FCA5A5] hover:bg-slate-800"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>
                          {translationLang === 'tg' ? 'Садо' : 'Озвучить'}
                        </span>
                      </button>
                    </div>
                  </div>

                  <div className="py-2 space-y-1.5">
                    <div className="flex flex-wrap items-baseline gap-3">
                      <span className="font-hanzi text-4xl sm:text-5xl font-bold text-white">
                        {currentQuestion.target.hanzi}
                      </span>
                      <span className="font-mono-tabular text-base sm:text-lg font-medium text-[#FCA5A5]">
                        {currentQuestion.target.pinyin}
                      </span>
                    </div>

                    <div className="text-lg sm:text-xl font-semibold text-slate-100">
                      {getPrimaryTranslation(
                        currentQuestion.target,
                        translationLang
                      )}
                    </div>
                    {getSecondaryTranslation(
                      currentQuestion.target,
                      translationLang
                    ) && (
                      <div className="text-sm sm:text-base text-slate-400">
                        {getSecondaryTranslation(
                          currentQuestion.target,
                          translationLang
                        )}
                      </div>
                    )}
                  </div>

                  {showKeywordHint &&
                    !checkedWrite &&
                    currentQuestion.target.example && (
                      <div className="p-3 rounded-xl bg-[#0B1120] border border-slate-800 space-y-1 text-xs">
                        <div className="text-slate-400 font-semibold">
                          {translationLang === 'tg'
                            ? 'Намунаи истифода:'
                            : 'Пример использования:'}
                        </div>
                        <div className="font-hanzi text-base text-white">
                          {currentQuestion.target.example.hanzi}
                        </div>
                        <div className="font-mono-tabular text-[#FCA5A5]">
                          {currentQuestion.target.example.pinyin}
                        </div>
                        <div className="text-slate-300">
                          {getInlineTranslation(
                            currentQuestion.target.example,
                            translationLang
                          )}
                        </div>
                      </div>
                    )}
                </div>

                <form onSubmit={handleCheckWrite} className="space-y-4">
                  <div>
                    <label
                      htmlFor="hanzi-sentence-input"
                      className="block text-xs font-semibold text-slate-400 mb-1.5"
                    >
                      {translationLang === 'tg'
                        ? `Бо калимаи «${currentQuestion.target.hanzi}» ҷумлаи худро нависед:`
                        : `Напишите своё предложение со словом «${currentQuestion.target.hanzi}»:`}
                    </label>
                    <input
                      ref={inputRef}
                      id="hanzi-sentence-input"
                      type="text"
                      value={typedHanzi}
                      disabled={!!checkedWrite}
                      onChange={(e) => setTypedHanzi(e.target.value)}
                      placeholder={
                        translationLang === 'tg'
                          ? `Ҷумла бо «${currentQuestion.target.hanzi}»...`
                          : `Предложение со словом «${currentQuestion.target.hanzi}»...`
                      }
                      className="w-full px-4 py-3 font-hanzi text-xl sm:text-2xl font-bold bg-[#0B1120] border border-slate-700 rounded-xl text-white placeholder:font-sans placeholder:text-sm placeholder:font-normal placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#EF4444]/30 focus:border-[#EF4444] disabled:opacity-60"
                      autoComplete="off"
                    />
                  </div>

                  {!checkedWrite ? (
                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="submit"
                        disabled={!typedHanzi.trim()}
                        className="px-5 py-2.5 text-sm font-semibold text-slate-950 bg-slate-100 rounded-lg hover:bg-white disabled:opacity-40 transition-colors"
                      >
                        Санҷидан
                      </button>
                      <button
                        type="button"
                        onClick={handleSkipWrite}
                        className="px-4 py-2.5 text-sm font-semibold text-slate-300 bg-[#131B2E] border border-slate-800 rounded-lg hover:bg-[#19233B] transition-colors"
                      >
                        Намедонам · Нишон додан
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div
                        className={`p-4 rounded-xl border flex items-start gap-3 ${
                          checkedWrite.isCorrect
                            ? 'bg-emerald-950/50 border-emerald-600/60 text-emerald-100'
                            : 'bg-red-950/50 border-red-600/60 text-red-100'
                        }`}
                      >
                        {checkedWrite.isCorrect ? (
                          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                        ) : (
                          <XCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                        )}
                        <div className="space-y-2 min-w-0 flex-1">
                          <div className="text-sm font-bold">
                            {checkedWrite.reason ||
                              (checkedWrite.isCorrect
                                ? translationLang === 'tg'
                                  ? 'Офарин! Қабул шуд.'
                                  : 'Отлично! Засчитано.'
                                : translationLang === 'tg'
                                ? 'Гузаронида шуд.'
                                : 'Пропущено.')}
                          </div>

                          {checkedWrite.submitted !== '—' && (
                            <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0B1120]/60 rounded-lg px-3 py-2">
                              <div className="font-hanzi text-lg sm:text-xl font-semibold text-white">
                                {splitSentenceByTarget(
                                  checkedWrite.submitted,
                                  currentQuestion.target.hanzi
                                ).map((seg, i) => (
                                  <span
                                    key={i}
                                    className={
                                      seg.highlight
                                        ? 'text-[#FCA5A5] font-bold'
                                        : undefined
                                    }
                                  >
                                    {seg.part}
                                  </span>
                                ))}
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  speakChinese(checkedWrite.submitted)
                                }
                                className="p-1.5 text-slate-300 hover:text-[#FCA5A5] hover:bg-slate-800/80 rounded-lg"
                                aria-label="Шунидани ҷумлаи шумо"
                              >
                                <Volume2 className="w-4 h-4" />
                              </button>
                            </div>
                          )}

                          {currentQuestion.target.example && (
                            <div className="pt-2 border-t border-white/10 space-y-1">
                              <div className="text-xs font-semibold text-slate-300">
                                {translationLang === 'tg'
                                  ? 'Намуна аз луғат:'
                                  : 'Пример из словаря:'}
                              </div>
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="font-hanzi text-lg font-bold text-white">
                                  {splitSentenceByTarget(
                                    currentQuestion.target.example.hanzi,
                                    currentQuestion.target.hanzi
                                  ).map((seg, i) => (
                                    <span
                                      key={i}
                                      className={
                                        seg.highlight
                                          ? 'text-[#FCA5A5]'
                                          : undefined
                                      }
                                    >
                                      {seg.part}
                                    </span>
                                  ))}
                                </div>
                                <button
                                  type="button"
                                  onClick={() =>
                                    currentQuestion.target.example &&
                                    speakChinese(
                                      currentQuestion.target.example.hanzi
                                    )
                                  }
                                  className="p-1.5 text-slate-300 hover:text-[#FCA5A5] hover:bg-slate-800/80 rounded-lg"
                                  aria-label="Шунидани намуна"
                                >
                                  <Volume2 className="w-4 h-4" />
                                </button>
                              </div>
                              <div className="font-mono-tabular text-xs text-[#FCA5A5]">
                                {currentQuestion.target.example.pinyin}
                              </div>
                              <div className="text-xs text-slate-300">
                                {getInlineTranslation(
                                  currentQuestion.target.example,
                                  translationLang
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={handleNextQuestion}
                        className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-950 bg-slate-100 rounded-lg hover:bg-white transition-colors"
                      >
                        <span>
                          {currentIdx + 1 >= questions.length
                            ? 'Дидани натиҷа'
                            : translationLang === 'tg'
                            ? 'Калимаи навбатӣ'
                            : 'Следующее слово'}
                        </span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </form>
              </motion.div>
            )}
          </div>
        )
      )}
    </div>
  );
};
