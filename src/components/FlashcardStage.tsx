import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Grid2X2,
  RotateCcw,
  Shuffle,
  Square,
  Star,
  Volume2,
} from 'lucide-react';
import { ProgressMap, TranslationLang, VocabWord } from '../types/vocab';
import { speakChinese } from '../utils/speech';
import {
  getPrimaryTranslation,
  getSecondaryTranslation,
  splitSentenceByTarget,
} from '../utils/translation';

interface FlashcardStageProps {
  words: VocabWord[];
  mode: 'hanzi-focus' | 'meaning-focus';
  translationLang: TranslationLang;
  progress: ProgressMap;
  onToggleLearned: (wordId: string) => void;
  onToggleStarred: (wordId: string) => void;
}

export const FlashcardStage: React.FC<FlashcardStageProps> = ({
  words,
  mode,
  translationLang,
  progress,
  onToggleLearned,
  onToggleStarred,
}) => {
  const [viewLayout, setViewLayout] = useState<'card' | 'grid'>('card');
  const [orderedWords, setOrderedWords] = useState<VocabWord[]>(words);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isRevealed, setIsRevealed] = useState(false);
  const [revealedGridIds, setRevealedGridIds] = useState<
    Record<string, boolean>
  >({});
  const [filterMode, setFilterMode] = useState<'all' | 'unlearned' | 'starred'>(
    'all'
  );

  useEffect(() => {
    const filtered = words.filter((w) => {
      if (filterMode === 'unlearned') return !progress[w.id]?.learned;
      if (filterMode === 'starred') return !!progress[w.id]?.starred;
      return true;
    });
    setOrderedWords(filtered);
    setCurrentIndex(0);
    setIsRevealed(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [words, filterMode]);

  useEffect(() => {
    setIsRevealed(false);
    setRevealedGridIds({});
  }, [mode]);

  const activeWords = useMemo(() => orderedWords, [orderedWords]);
  const currentWord = activeWords[currentIndex];

  useEffect(() => {
    if (viewLayout !== 'card' || activeWords.length === 0) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        setIsRevealed((prev) => !prev);
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        setIsRevealed(false);
        setCurrentIndex((prev) => (prev + 1) % activeWords.length);
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        setIsRevealed(false);
        setCurrentIndex(
          (prev) => (prev - 1 + activeWords.length) % activeWords.length
        );
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [viewLayout, activeWords.length]);

  const handleShuffle = () => {
    const copy = [...activeWords];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    setOrderedWords(copy);
    setCurrentIndex(0);
    setIsRevealed(false);
  };

  const handleNext = () => {
    if (activeWords.length === 0) return;
    setIsRevealed(false);
    setCurrentIndex((prev) => (prev + 1) % activeWords.length);
  };

  const handlePrev = () => {
    if (activeWords.length === 0) return;
    setIsRevealed(false);
    setCurrentIndex(
      (prev) => (prev - 1 + activeWords.length) % activeWords.length
    );
  };

  const toggleGridItem = (id: string) => {
    setRevealedGridIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const revealAllGrid = () => {
    const next: Record<string, boolean> = {};
    activeWords.forEach((w) => {
      next[w.id] = true;
    });
    setRevealedGridIds(next);
  };

  const hideAllGrid = () => {
    setRevealedGridIds({});
  };

  if (words.length === 0) {
    return null;
  }

  const primaryText = currentWord
    ? getPrimaryTranslation(currentWord, translationLang)
    : '';
  const secondaryText = currentWord
    ? getSecondaryTranslation(currentWord, translationLang)
    : null;

  const renderExampleBlock = () => {
    if (!currentWord?.example) return null;
    const ex = currentWord.example;
    const exPrimary = getPrimaryTranslation(ex, translationLang);
    const exSecondary = getSecondaryTranslation(ex, translationLang);

    return (
      <div
        onClick={(e) => e.stopPropagation()}
        className="mt-5 pt-4 border-t border-slate-800/80 text-left bg-[#0B1120]/80 rounded-xl p-3.5 border border-slate-800/70 space-y-1.5"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold text-slate-400">
            {translationLang === 'tg' ? 'Мисол дар ҷумла' : 'Пример в контексте'}
          </span>
          <button
            type="button"
            onClick={() => speakChinese(ex.hanzi)}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium text-slate-300 hover:text-[#FCA5A5] hover:bg-slate-800/80 transition-colors"
            aria-label="Шунидани мисол"
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>{translationLang === 'tg' ? 'Шунидан' : 'Озвучить'}</span>
          </button>
        </div>

        <div className="font-hanzi text-base sm:text-lg font-medium text-white leading-relaxed">
          {splitSentenceByTarget(ex.hanzi, currentWord.hanzi).map((seg, i) => (
            <span
              key={i}
              className={seg.highlight ? 'text-[#FCA5A5] font-bold' : undefined}
            >
              {seg.part}
            </span>
          ))}
        </div>

        {ex.pinyin && (
          <div className="font-mono-tabular text-xs text-[#FCA5A5]/90">
            {ex.pinyin}
          </div>
        )}

        <div className="text-xs sm:text-sm text-slate-200 leading-snug">
          {exPrimary}
        </div>
        {exSecondary && (
          <div className="text-xs text-slate-400 leading-snug">
            {exSecondary}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-[#131B2E] rounded-lg border border-slate-800">
          <button
            type="button"
            onClick={() => setFilterMode('all')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              filterMode === 'all'
                ? 'bg-slate-100 text-slate-950'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            Ҳама ({words.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterMode('unlearned')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              filterMode === 'unlearned'
                ? 'bg-slate-100 text-slate-950'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            Ноомӯхта
          </button>
          <button
            type="button"
            onClick={() => setFilterMode('starred')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              filterMode === 'starred'
                ? 'bg-slate-100 text-slate-950'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            Душворҳо
          </button>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-[#131B2E] rounded-lg border border-slate-800">
            <button
              type="button"
              onClick={() => setViewLayout('card')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                viewLayout === 'card'
                  ? 'bg-slate-100 text-slate-950'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <Square className="w-3.5 h-3.5" />
              <span>Корт</span>
            </button>
            <button
              type="button"
              onClick={() => setViewLayout('grid')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                viewLayout === 'grid'
                  ? 'bg-slate-100 text-slate-950'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <Grid2X2 className="w-3.5 h-3.5" />
              <span>Ҷадвал</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleShuffle}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-200 bg-[#131B2E] border border-slate-800 rounded-lg hover:bg-[#19233B] hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            <Shuffle className="w-3.5 h-3.5" />
            <span>Омехта</span>
          </button>
        </div>
      </div>

      {activeWords.length === 0 ? (
        <div className="bg-[#111827] border border-slate-800 rounded-2xl p-10 text-center space-y-3 study-card-shadow">
          <p className="text-base font-semibold text-white">
            Дар ин гурӯҳ калимае нест
          </p>
          <p className="text-sm text-slate-400">
            Шумо ҳамаи калимаҳои ин бахшро аллакай омӯхтед ё филтри дигарро
            интихоб кунед.
          </p>
          <button
            type="button"
            onClick={() => setFilterMode('all')}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-950 bg-slate-100 rounded-lg hover:bg-white transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Намоиши ҳамаи калимаҳо</span>
          </button>
        </div>
      ) : viewLayout === 'card' && currentWord ? (
        <div className="max-w-2xl mx-auto space-y-5">
          <div className="flex items-center justify-between text-xs text-slate-400 px-1">
            <span className="font-mono-tabular font-semibold text-slate-200">
              {currentIndex + 1} / {activeWords.length}
            </span>
            <span>
              {mode === 'hanzi-focus'
                ? 'Барои дидани пинин ва тарҷума кортчаро зер кунед'
                : 'Барои дидани иероглиф кортчаро зер кунед'}
            </span>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={`${currentWord.id}-${mode}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              role="button"
              tabIndex={0}
              onClick={() => setIsRevealed((prev) => !prev)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  setIsRevealed((prev) => !prev);
                }
              }}
              className="relative bg-[#111827] border border-slate-800 rounded-2xl p-6 sm:p-10 min-h-[360px] flex flex-col justify-between cursor-pointer select-none hover:border-slate-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EF4444] tianzige-bg study-card-shadow overflow-hidden"
            >
              <span
                className="pointer-events-none absolute top-3 left-3 w-3 h-3 border-t border-l border-slate-700/80"
                aria-hidden="true"
              />
              <span
                className="pointer-events-none absolute top-3 right-3 w-3 h-3 border-t border-r border-slate-700/80"
                aria-hidden="true"
              />
              <span
                className="pointer-events-none absolute bottom-3 left-3 w-3 h-3 border-b border-l border-slate-700/80"
                aria-hidden="true"
              />
              <span
                className="pointer-events-none absolute bottom-3 right-3 w-3 h-3 border-b border-r border-slate-700/80"
                aria-hidden="true"
              />

              <div className="flex items-center justify-between gap-4 z-10">
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <span className="font-medium">
                    {mode === 'hanzi-focus'
                      ? 'Иероглиф'
                      : translationLang === 'ru'
                      ? 'Русский перевод'
                      : translationLang === 'tg'
                      ? 'Тарҷумаи тоҷикӣ'
                      : 'Тоҷикӣ · Русский'}
                  </span>
                  {currentWord.pos && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{currentWord.pos}</span>
                    </>
                  )}
                </div>

                <div
                  className="flex items-center gap-1"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => speakChinese(currentWord.hanzi)}
                    className="p-2 rounded-lg text-slate-400 hover:text-[#FCA5A5] hover:bg-slate-800/80 transition-colors"
                    title="Талаффузи чинӣ"
                    aria-label="Шунидани талаффуз"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleStarred(currentWord.id)}
                    className={`p-2 rounded-lg transition-colors ${
                      progress[currentWord.id]?.starred
                        ? 'text-amber-400 bg-amber-500/15'
                        : 'text-slate-500 hover:text-amber-400 hover:bg-slate-800/80'
                    }`}
                    title="Нишонагузорӣ барои такрор"
                    aria-label="Нишонагузорӣ"
                  >
                    <Star
                      className="w-4 h-4"
                      fill={
                        progress[currentWord.id]?.starred
                          ? 'currentColor'
                          : 'none'
                      }
                    />
                  </button>
                </div>
              </div>

              <div className="my-auto py-8 flex flex-col items-center text-center z-10">
                {mode === 'hanzi-focus' ? (
                  <>
                    <div className="font-hanzi text-6xl sm:text-7xl font-bold text-white tracking-wide leading-tight">
                      {currentWord.hanzi}
                    </div>

                    {isRevealed ? (
                      <motion.div
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
                        className="mt-7 pt-6 border-t border-slate-800 w-full max-w-lg space-y-2"
                      >
                        <div className="font-mono-tabular text-lg font-medium text-[#FCA5A5]">
                          {currentWord.pinyin}
                        </div>
                        <div className="text-xl sm:text-2xl font-semibold text-white">
                          {primaryText}
                        </div>
                        {secondaryText && (
                          <div className="text-base sm:text-lg font-medium text-slate-300">
                            {secondaryText}
                          </div>
                        )}
                        {renderExampleBlock()}
                      </motion.div>
                    ) : (
                      <div className="mt-8 text-xs font-medium text-slate-500">
                        Зер кунед ё тугмаи Space-ро пахш кунед
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <div className="space-y-2 max-w-lg">
                      <div className="text-2xl sm:text-3xl font-bold text-white leading-snug">
                        {primaryText}
                      </div>
                      {secondaryText && (
                        <div className="text-lg sm:text-xl font-medium text-slate-300 leading-snug">
                          {secondaryText}
                        </div>
                      )}
                    </div>

                    {isRevealed ? (
                      <motion.div
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
                        className="mt-7 pt-6 border-t border-slate-800 w-full max-w-lg space-y-2"
                      >
                        <div className="font-hanzi text-5xl sm:text-6xl font-bold text-white tracking-wide">
                          {currentWord.hanzi}
                        </div>
                        <div className="font-mono-tabular text-lg font-medium text-[#FCA5A5]">
                          {currentWord.pinyin}
                        </div>
                        {renderExampleBlock()}
                      </motion.div>
                    ) : (
                      <div className="mt-8 text-xs font-medium text-slate-500">
                        Зер кунед то иероглифро бубинед
                      </div>
                    )}
                  </>
                )}
              </div>

              <div className="flex items-center justify-between text-xs text-slate-500 z-10">
                <span>
                  {progress[currentWord.id]?.learned
                    ? 'Омӯхта шудааст'
                    : 'Дар ҳоли омӯзиш'}
                </span>
                <span className="inline-flex items-center gap-1 font-medium text-slate-400">
                  {isRevealed ? (
                    <>
                      <EyeOff className="w-3.5 h-3.5" /> Пинҳон кардан
                    </>
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5" /> Нишон додан
                    </>
                  )}
                </span>
              </div>
            </motion.div>
          </AnimatePresence>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={handlePrev}
              className="flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-slate-200 bg-[#131B2E] border border-slate-800 rounded-lg hover:bg-[#19233B] hover:text-white transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Қаблӣ</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onToggleLearned(currentWord.id);
                if (!progress[currentWord.id]?.learned) {
                  handleNext();
                }
              }}
              className={`flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg transition-colors ${
                progress[currentWord.id]?.learned
                  ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                  : 'bg-slate-100 text-slate-950 hover:bg-white'
              }`}
            >
              <Check className="w-4 h-4" />
              <span>
                {progress[currentWord.id]?.learned
                  ? 'Омӯхта шуд'
                  : 'Медонам · Баъдӣ'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleNext}
              className="flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-slate-200 bg-[#131B2E] border border-slate-800 rounded-lg hover:bg-[#19233B] hover:text-white transition-colors"
            >
              <span>Баъдӣ</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="text-center text-[11px] text-slate-500">
            Идоракунӣ бо клавиатура: Space — кушодан · ← / → — гузариш
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
            <span>
              Ҳар як катакчаро зер кунед то{' '}
              {mode === 'hanzi-focus' ? 'тарҷумаашро' : 'иероглифро'} бубинед
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={revealAllGrid}
                className="px-3 py-1.5 font-semibold text-slate-200 bg-[#131B2E] border border-slate-800 rounded-lg hover:bg-[#19233B]"
              >
                Кушодани ҳама
              </button>
              <button
                type="button"
                onClick={hideAllGrid}
                className="px-3 py-1.5 font-semibold text-slate-200 bg-[#131B2E] border border-slate-800 rounded-lg hover:bg-[#19233B]"
              >
                Пинҳони ҳама
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3">
            {activeWords.map((word) => {
              const revealed = !!revealedGridIds[word.id];
              const learned = !!progress[word.id]?.learned;
              const tilePrimary = getPrimaryTranslation(word, translationLang);
              const tileSecondary = getSecondaryTranslation(
                word,
                translationLang
              );

              return (
                <div
                  key={word.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => toggleGridItem(word.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      toggleGridItem(word.id);
                    }
                  }}
                  className={`group relative rounded-xl border p-4 min-h-[148px] flex flex-col justify-between cursor-pointer select-none transition-all duration-150 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EF4444] ${
                    revealed
                      ? 'bg-[#1D2842] text-white border-slate-600 shadow-md'
                      : 'bg-[#111827] text-slate-100 border-slate-800 hover:border-slate-700 tianzige-bg'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] font-medium text-emerald-400">
                      {learned ? 'Омӯхта' : ''}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        speakChinese(word.hanzi);
                      }}
                      className="p-1 rounded text-slate-400 hover:text-[#FCA5A5] transition-colors"
                      aria-label="Шунидан"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="my-auto py-2 text-center">
                    {mode === 'hanzi-focus' ? (
                      !revealed ? (
                        <div className="font-hanzi text-3xl font-bold text-white">
                          {word.hanzi}
                        </div>
                      ) : (
                        <div className="space-y-1">
                          <div className="font-hanzi text-xl font-bold text-white">
                            {word.hanzi}
                          </div>
                          <div className="font-mono-tabular text-xs text-[#FCA5A5]">
                            {word.pinyin}
                          </div>
                          <div className="text-xs font-medium text-slate-100 leading-snug">
                            {tilePrimary}
                          </div>
                          {tileSecondary && (
                            <div className="text-[11px] text-slate-300 leading-snug">
                              {tileSecondary}
                            </div>
                          )}
                        </div>
                      )
                    ) : !revealed ? (
                      <div className="space-y-1">
                        <div className="text-sm font-semibold text-white leading-snug">
                          {tilePrimary}
                        </div>
                        {tileSecondary && (
                          <div className="text-xs text-slate-400 leading-snug">
                            {tileSecondary}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-1">
                        <div className="font-hanzi text-2xl font-bold text-white">
                          {word.hanzi}
                        </div>
                        <div className="font-mono-tabular text-xs text-[#FCA5A5]">
                          {word.pinyin}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="text-[11px] text-center text-slate-500">
                    {revealed ? 'Бозгашт' : 'Кушодан'}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
