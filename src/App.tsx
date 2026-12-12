import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CheckSquare,
  FolderPlus,
  Layers,
  Menu,
  PenLine,
  Plus,
  Trash2,
} from 'lucide-react';
import { AddLessonModal } from './components/AddLessonModal';
import { AddWordsModal } from './components/AddWordsModal';
import { CustomQuizView } from './components/CustomQuizView';
import { DictionaryView } from './components/DictionaryView';
import { FlashcardStage } from './components/FlashcardStage';
import { LessonMenu } from './components/LessonMenu';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { QuizStage } from './components/QuizStage';
import { Sidebar } from './components/Sidebar';
import { DEFAULT_LESSONS } from './data/lessons';
import {
  Lesson,
  LessonTab,
  ProgressMap,
  TranslationLang,
  VocabWord,
  WorkspaceSection,
} from './types/vocab';

const STORAGE_PROGRESS_KEY = 'khat_mani_progress_v1';
const STORAGE_CUSTOM_WORDS_KEY = 'khat_mani_custom_words_v1';
const STORAGE_CUSTOM_LESSONS_KEY = 'khat_mani_custom_lessons_v1';
const STORAGE_LANG_KEY = 'khat_mani_lang_v1';

interface StoredCustomLesson {
  id: number;
  title: string;
  subtitle: string;
}

export default function App() {
  const [customLessons, setCustomLessons] = useState<StoredCustomLesson[]>(
    () => {
      try {
        const raw = localStorage.getItem(STORAGE_CUSTOM_LESSONS_KEY);
        return raw ? (JSON.parse(raw) as StoredCustomLesson[]) : [];
      } catch {
        return [];
      }
    }
  );

  const [customWords, setCustomWords] = useState<VocabWord[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_CUSTOM_WORDS_KEY);
      return raw ? (JSON.parse(raw) as VocabWord[]) : [];
    } catch {
      return [];
    }
  });

  const [progress, setProgress] = useState<ProgressMap>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_PROGRESS_KEY);
      return raw ? (JSON.parse(raw) as ProgressMap) : {};
    } catch {
      return {};
    }
  });

  const [translationLang, setTranslationLang] = useState<TranslationLang>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_LANG_KEY);
      if (saved === 'tg' || saved === 'ru' || saved === 'both') return saved;
    } catch {
      // Ignore storage read errors
    }
    return 'both';
  });

  const [activeSection, setActiveSection] = useState<WorkspaceSection>({
    type: 'lesson',
    lessonId: 1,
  });
  const [lessonTab, setLessonTab] = useState<LessonTab>('hanzi-focus');
  const [vaultTab, setVaultTab] = useState<
    'dictionary' | 'hanzi-focus' | 'meaning-focus'
  >('dictionary');
  const [examLessonFilter, setExamLessonFilter] = useState<number | 'all'>(
    'all'
  );
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isAddLessonModalOpen, setIsAddLessonModalOpen] = useState(false);
  const [confirmDeleteLessonId, setConfirmDeleteLessonId] = useState<
    number | null
  >(null);

  useEffect(() => {
    setConfirmDeleteLessonId(null);
  }, [activeSection]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_CUSTOM_LESSONS_KEY,
        JSON.stringify(customLessons)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [customLessons]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PROGRESS_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage quota errors
    }
  }, [progress]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_CUSTOM_WORDS_KEY,
        JSON.stringify(customWords)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [customWords]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_LANG_KEY, translationLang);
    } catch {
      // Ignore storage quota errors
    }
  }, [translationLang]);

  const lessons: Lesson[] = useMemo(() => {
    const baseLessons: Lesson[] = [
      ...DEFAULT_LESSONS,
      ...customLessons.map((cl) => ({
        id: cl.id,
        title: cl.title,
        subtitle: cl.subtitle,
        words: [],
        isCustom: true,
      })),
    ];

    return baseLessons.map((lesson) => {
      const added = customWords.filter((w) => w.lessonId === lesson.id);
      return {
        ...lesson,
        words: [...lesson.words, ...added],
      };
    });
  }, [customLessons, customWords]);

  const nextLessonId = useMemo(
    () => Math.max(10, ...lessons.map((l) => l.id)) + 1,
    [lessons]
  );

  const allWords: VocabWord[] = useMemo(
    () => lessons.flatMap((l) => l.words),
    [lessons]
  );

  const currentLesson = useMemo(() => {
    if (activeSection.type !== 'lesson') return undefined;
    return lessons.find((l) => l.id === activeSection.lessonId);
  }, [lessons, activeSection]);

  const examWords = useMemo(() => {
    if (examLessonFilter === 'all') return allWords;
    return allWords.filter((w) => w.lessonId === examLessonFilter);
  }, [allWords, examLessonFilter]);

  const handleToggleLearned = (wordId: string) => {
    setProgress((prev) => {
      const existing = prev[wordId] || {
        learned: false,
        starred: false,
        correctCount: 0,
        mistakeCount: 0,
      };
      return {
        ...prev,
        [wordId]: { ...existing, learned: !existing.learned },
      };
    });
  };

  const handleToggleStarred = (wordId: string) => {
    setProgress((prev) => {
      const existing = prev[wordId] || {
        learned: false,
        starred: false,
        correctCount: 0,
        mistakeCount: 0,
      };
      return {
        ...prev,
        [wordId]: { ...existing, starred: !existing.starred },
      };
    });
  };

  const handleRecordQuizResult = (wordId: string, isCorrect: boolean) => {
    setProgress((prev) => {
      const existing = prev[wordId] || {
        learned: false,
        starred: false,
        correctCount: 0,
        mistakeCount: 0,
      };
      return {
        ...prev,
        [wordId]: {
          ...existing,
          correctCount: existing.correctCount + (isCorrect ? 1 : 0),
          mistakeCount: existing.mistakeCount + (isCorrect ? 0 : 1),
          learned: isCorrect ? true : existing.learned,
        },
      };
    });
  };

  const handleAddWords = (
    lessonId: number,
    newItems: Omit<VocabWord, 'id' | 'lessonId'>[]
  ) => {
    const timestamp = Date.now();
    const formatted: VocabWord[] = newItems.map((item, idx) => ({
      ...item,
      id: `custom-l${lessonId}-${timestamp}-${idx}`,
      lessonId,
    }));
    setCustomWords((prev) => [...prev, ...formatted]);
    setActiveSection({ type: 'lesson', lessonId });
  };

  const handleAddLesson = (
    title: string,
    subtitle: string,
    initialWords: Omit<VocabWord, 'id' | 'lessonId'>[]
  ) => {
    const newId = nextLessonId;
    setCustomLessons((prev) => [...prev, { id: newId, title, subtitle }]);

    if (initialWords.length > 0) {
      const timestamp = Date.now();
      const formatted: VocabWord[] = initialWords.map((item, idx) => ({
        ...item,
        id: `custom-l${newId}-${timestamp}-${idx}`,
        lessonId: newId,
      }));
      setCustomWords((prev) => [...prev, ...formatted]);
    }

    setLessonTab('hanzi-focus');
    setActiveSection({ type: 'lesson', lessonId: newId });
  };

  const handleDeleteCustomLesson = (lessonId: number) => {
    setCustomLessons((prev) => prev.filter((l) => l.id !== lessonId));
    setCustomWords((prev) => prev.filter((w) => w.lessonId !== lessonId));
    setConfirmDeleteLessonId(null);
    if (activeSection.type === 'lesson' && activeSection.lessonId === lessonId) {
      setActiveSection({ type: 'lesson', lessonId: 1 });
    }
  };

  const handleQuickTest = () => {
    if (currentLesson && currentLesson.words.length > 0) {
      setLessonTab('quiz');
    } else {
      setActiveSection({ type: 'all-write-exam' });
    }
  };

  const renderLanguageSelector = () => (
    <div
      className="flex items-center gap-1 p-1 bg-[#131B2E] rounded-lg border border-slate-800"
      role="group"
      aria-label="Забони тарҷума"
    >
      <button
        type="button"
        onClick={() => setTranslationLang('both')}
        className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
          translationLang === 'both'
            ? 'bg-slate-100 text-slate-950'
            : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
        }`}
      >
        Тоҷикӣ + Русӣ
      </button>
      <button
        type="button"
        onClick={() => setTranslationLang('tg')}
        className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
          translationLang === 'tg'
            ? 'bg-slate-100 text-slate-950'
            : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
        }`}
      >
        Тоҷикӣ
      </button>
      <button
        type="button"
        onClick={() => setTranslationLang('ru')}
        className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
          translationLang === 'ru'
            ? 'bg-slate-100 text-slate-950'
            : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
        }`}
      >
        Русский
      </button>
    </div>
  );

  const currentLessonLearned = currentLesson
    ? currentLesson.words.filter((w) => progress[w.id]?.learned).length
    : 0;
  const currentLessonStarred = currentLesson
    ? currentLesson.words.filter((w) => progress[w.id]?.starred).length
    : 0;
  const currentLessonPct =
    currentLesson && currentLesson.words.length > 0
      ? Math.round((currentLessonLearned / currentLesson.words.length) * 100)
      : 0;

  return (
    <div className="min-h-screen flex flex-col bg-[#090D16] text-slate-100">
      <header className="sticky top-0 z-20 bg-[#0E1424]/95 backdrop-blur-md border-b border-slate-800/90">
        <div className="flex items-center justify-between gap-8 px-4 sm:px-6 h-16">
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setIsMobileSidebarOpen(true)}
              className="p-2 -ml-2 text-slate-300 hover:text-white rounded-lg lg:hidden"
              aria-label="Кушодани рӯйхати дарсҳо"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setActiveSection({ type: 'lesson', lessonId: 1 })}
              className="font-display text-2xl font-bold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EF4444] rounded"
            >
              Хат ва Маънӣ
            </button>
          </div>

          <nav
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-400"
            aria-label="Навигатсияи асосӣ"
          >
            <button
              type="button"
              onClick={() =>
                setActiveSection({
                  type: 'lesson',
                  lessonId:
                    activeSection.type === 'lesson'
                      ? activeSection.lessonId
                      : 1,
                })
              }
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 ${
                activeSection.type === 'lesson'
                  ? 'border-[#EF4444] text-white font-semibold'
                  : 'border-transparent'
              }`}
            >
              Дарсҳо
            </button>
            <button
              type="button"
              onClick={() => setActiveSection({ type: 'all-vault' })}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 ${
                activeSection.type === 'all-vault'
                  ? 'border-[#EF4444] text-white font-semibold'
                  : 'border-transparent'
              }`}
            >
              Ҳамаи калимаҳо
            </button>
            <button
              type="button"
              onClick={() => setActiveSection({ type: 'custom-quiz' })}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 ${
                activeSection.type === 'custom-quiz'
                  ? 'border-[#EF4444] text-white font-semibold'
                  : 'border-transparent'
              }`}
            >
              Тесты по выбору
            </button>
            <button
              type="button"
              onClick={() => setActiveSection({ type: 'all-write-exam' })}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 ${
                activeSection.type === 'all-write-exam'
                  ? 'border-[#EF4444] text-white font-semibold'
                  : 'border-transparent'
              }`}
            >
              Имтиҳони хаттӣ
            </button>
            <button
              type="button"
              onClick={() => setIsAddModalOpen(true)}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 py-1 border-b-2 border-transparent"
            >
              Иловаи калима
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton />
            <button
              type="button"
              onClick={handleQuickTest}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#DC2626] rounded-lg hover:bg-[#B91C1C] transition-colors whitespace-nowrap shrink-0"
            >
              Санҷиши фаврӣ
            </button>
          </div>
        </div>
      </header>

      <div className="flex-1 flex min-h-0">
        <Sidebar
          lessons={lessons}
          activeSection={activeSection}
          progress={progress}
          onSelectSection={setActiveSection}
          onOpenAddLesson={() => setIsAddLessonModalOpen(true)}
          isOpenMobile={isMobileSidebarOpen}
          onCloseMobile={() => setIsMobileSidebarOpen(false)}
        />

        <main className="flex-1 min-w-0 overflow-y-auto px-4 sm:px-8 lg:px-10 py-6 sm:py-8">
          <div className="max-w-5xl mx-auto space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <LessonMenu
                lessons={lessons}
                activeSection={activeSection}
                progress={progress}
                onSelectSection={setActiveSection}
                onOpenAddLesson={() => setIsAddLessonModalOpen(true)}
              />

              <div className="flex flex-wrap items-center gap-2.5">
                {renderLanguageSelector()}
                <button
                  type="button"
                  onClick={() => setIsAddLessonModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-200 bg-[#131B2E] border border-slate-800 rounded-lg hover:bg-[#19233B] hover:text-white transition-colors whitespace-nowrap shrink-0"
                >
                  <FolderPlus className="w-3.5 h-3.5 text-[#FCA5A5]" />
                  <span>Дарси нав</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-200 bg-[#131B2E] border border-slate-800 rounded-lg hover:bg-[#19233B] hover:text-white transition-colors whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Калима</span>
                </button>
              </div>
            </div>

            {activeSection.type === 'lesson' && currentLesson && (
              <>
                <div className="pb-5 border-b border-slate-800/90 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="text-xs font-semibold text-[#FCA5A5]">
                        Дарси {String(currentLesson.id).padStart(2, '0')} ·{' '}
                        {currentLesson.subtitle}
                      </div>
                      <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
                        {currentLesson.title}
                      </h1>
                    </div>

                    {currentLesson.isCustom && (
                      <div className="flex items-center gap-2">
                        {confirmDeleteLessonId === currentLesson.id ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                handleDeleteCustomLesson(currentLesson.id)
                              }
                              className="px-3 py-1.5 text-xs font-semibold text-white bg-red-600 rounded-lg hover:bg-red-700 transition-colors"
                            >
                              Тасдиқи нест кардан
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteLessonId(null)}
                              className="px-3 py-1.5 text-xs font-semibold text-slate-300 bg-[#131B2E] border border-slate-700 rounded-lg hover:text-white transition-colors"
                            >
                              Бекор
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDeleteLessonId(currentLesson.id)
                            }
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-400 bg-[#131B2E] border border-slate-800 rounded-lg hover:text-red-300 hover:border-red-800/70 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Нест кардани дарс</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {currentLesson.words.length > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                      <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-400">
                        <span className="font-mono-tabular font-semibold text-slate-200">
                          {currentLesson.words.length} калима
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular text-emerald-400 font-medium">
                          {currentLessonLearned} омӯхта шуд ({currentLessonPct}%)
                        </span>
                        {currentLessonStarred > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono-tabular text-amber-400 font-medium">
                              {currentLessonStarred} душвор
                            </span>
                          </>
                        )}
                      </div>

                      <div className="w-full sm:w-52 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-emerald-500 transition-all duration-300"
                          style={{ width: `${currentLessonPct}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                {currentLesson.words.length === 0 ? (
                  <div className="bg-[#111827] border border-slate-800 rounded-2xl p-8 sm:p-12 text-center space-y-4 study-card-shadow">
                    <div className="w-12 h-12 mx-auto rounded-xl bg-slate-800 flex items-center justify-center text-slate-400">
                      <BookOpen className="w-6 h-6" />
                    </div>
                    <div className="space-y-1.5 max-w-md mx-auto">
                      <h2 className="text-lg font-bold text-white">
                        {currentLesson.title} ҳоло холӣ аст
                      </h2>
                      <p className="text-sm text-slate-400 leading-relaxed">
                        Шумо метавонед калимаҳои навро бо тугмаи поён ба ин
                        дарс ворид кунед.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsAddModalOpen(true)}
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-950 bg-slate-100 rounded-lg hover:bg-white transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Илова кардани калимаҳо</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-6">
                    <div
                      className="flex items-center gap-1 p-1 bg-[#131B2E] rounded-xl border border-slate-800 overflow-x-auto no-scrollbar max-w-full w-fit"
                      role="tablist"
                      aria-label="Усулҳои омӯзиши дарс"
                    >
                      <button
                        type="button"
                        role="tab"
                        aria-selected={lessonTab === 'hanzi-focus'}
                        onClick={() => setLessonTab('hanzi-focus')}
                        className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                          lessonTab === 'hanzi-focus'
                            ? 'bg-slate-100 text-slate-950'
                            : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                        }`}
                      >
                        Танҳо иероглиф
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={lessonTab === 'meaning-focus'}
                        onClick={() => setLessonTab('meaning-focus')}
                        className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                          lessonTab === 'meaning-focus'
                            ? 'bg-slate-100 text-slate-950'
                            : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                        }`}
                      >
                        Танҳо калима
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={lessonTab === 'dictionary'}
                        onClick={() => setLessonTab('dictionary')}
                        className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                          lessonTab === 'dictionary'
                            ? 'bg-slate-100 text-slate-950'
                            : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                        }`}
                      >
                        Луғат
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={lessonTab === 'quiz'}
                        onClick={() => setLessonTab('quiz')}
                        className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                          lessonTab === 'quiz'
                            ? 'bg-[#DC2626] text-white'
                            : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                        }`}
                      >
                        Тест ва Машқ
                      </button>
                    </div>

                    {lessonTab === 'hanzi-focus' && (
                      <FlashcardStage
                        words={currentLesson.words}
                        mode="hanzi-focus"
                        translationLang={translationLang}
                        progress={progress}
                        onToggleLearned={handleToggleLearned}
                        onToggleStarred={handleToggleStarred}
                      />
                    )}

                    {lessonTab === 'meaning-focus' && (
                      <FlashcardStage
                        words={currentLesson.words}
                        mode="meaning-focus"
                        translationLang={translationLang}
                        progress={progress}
                        onToggleLearned={handleToggleLearned}
                        onToggleStarred={handleToggleStarred}
                      />
                    )}

                    {lessonTab === 'dictionary' && (
                      <DictionaryView
                        words={currentLesson.words}
                        translationLang={translationLang}
                        progress={progress}
                        onToggleLearned={handleToggleLearned}
                        onToggleStarred={handleToggleStarred}
                        onOpenAddModal={() => setIsAddModalOpen(true)}
                      />
                    )}

                    {lessonTab === 'quiz' && (
                      <QuizStage
                        words={currentLesson.words}
                        allVocabulary={allWords}
                        translationLang={translationLang}
                        defaultMode="hanzi-to-tg"
                        onRecordResult={handleRecordQuizResult}
                      />
                    )}
                  </div>
                )}
              </>
            )}

            {activeSection.type === 'all-vault' && (
              <>
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-slate-800/90">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#FCA5A5]">
                      <Layers className="w-4 h-4" />
                      <span>Қисми 2 · Ҳамаи {lessons.length} дарс якҷоя</span>
                    </div>
                    <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
                      Ганҷинаи умумии калимаҳо
                    </h1>
                    <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-slate-400">
                      <span className="font-mono-tabular font-semibold text-slate-200">
                        {allWords.length} калима
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular text-emerald-400 font-medium">
                        {allWords.filter((w) => progress[w.id]?.learned).length}{' '}
                        омӯхта шуд
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {lessons.filter((l) => l.words.length > 0).length} дарси
                        фаъол
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setActiveSection({ type: 'all-write-exam' })
                    }
                    className="inline-flex items-center gap-2 self-start md:self-auto px-4 py-2 text-xs font-semibold text-white bg-[#DC2626] rounded-lg hover:bg-[#B91C1C] transition-colors whitespace-nowrap shrink-0"
                  >
                    <PenLine className="w-3.5 h-3.5" />
                    <span>Имтиҳони хаттӣ</span>
                  </button>
                </div>

                <div className="flex items-center gap-1 p-1 bg-[#131B2E] rounded-xl border border-slate-800 overflow-x-auto no-scrollbar max-w-full w-fit">
                  <button
                    type="button"
                    onClick={() => setVaultTab('dictionary')}
                    className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                      vaultTab === 'dictionary'
                        ? 'bg-slate-100 text-slate-950'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                    }`}
                  >
                    Луғати умумӣ
                  </button>
                  <button
                    type="button"
                    onClick={() => setVaultTab('hanzi-focus')}
                    className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                      vaultTab === 'hanzi-focus'
                        ? 'bg-slate-100 text-slate-950'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                    }`}
                  >
                    Танҳо иероглиф
                  </button>
                  <button
                    type="button"
                    onClick={() => setVaultTab('meaning-focus')}
                    className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                      vaultTab === 'meaning-focus'
                        ? 'bg-slate-100 text-slate-950'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                    }`}
                  >
                    Танҳо калима
                  </button>
                </div>

                {vaultTab === 'dictionary' && (
                  <DictionaryView
                    words={allWords}
                    lessons={lessons}
                    showLessonColumn
                    translationLang={translationLang}
                    progress={progress}
                    onToggleLearned={handleToggleLearned}
                    onToggleStarred={handleToggleStarred}
                    onOpenAddModal={() => setIsAddModalOpen(true)}
                  />
                )}

                {vaultTab === 'hanzi-focus' && (
                  <FlashcardStage
                    words={allWords}
                    mode="hanzi-focus"
                    translationLang={translationLang}
                    progress={progress}
                    onToggleLearned={handleToggleLearned}
                    onToggleStarred={handleToggleStarred}
                  />
                )}

                {vaultTab === 'meaning-focus' && (
                  <FlashcardStage
                    words={allWords}
                    mode="meaning-focus"
                    translationLang={translationLang}
                    progress={progress}
                    onToggleLearned={handleToggleLearned}
                    onToggleStarred={handleToggleStarred}
                  />
                )}
              </>
            )}

            {activeSection.type === 'all-write-exam' && (
              <>
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-slate-800/90">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#FCA5A5]">
                      <PenLine className="w-4 h-4" />
                      <span>Қисми 2 · Санҷиши хаттӣ</span>
                    </div>
                    <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
                      Имтиҳони навиштани иероглиф
                    </h1>
                    <p className="text-sm text-slate-400">
                      Тарҷума нишон дода мешавад — шумо иероглифашро нависед ва
                      дониши худро санҷед.
                    </p>
                  </div>

                  <select
                    value={examLessonFilter}
                    onChange={(e) =>
                      setExamLessonFilter(
                        e.target.value === 'all'
                          ? 'all'
                          : Number(e.target.value)
                      )
                    }
                    className="px-3.5 py-2 text-xs font-semibold bg-[#131B2E] border border-slate-800 rounded-lg text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#EF4444]/30 self-start md:self-auto"
                    aria-label="Интихоби дарс барои имтиҳон"
                  >
                    <option value="all">
                      Ҳамаи дарсҳо ({allWords.length} кал.)
                    </option>
                    {lessons
                      .filter((l) => l.words.length > 0)
                      .map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.title} ({l.words.length} кал.)
                        </option>
                      ))}
                  </select>
                </div>

                <QuizStage
                  words={examWords}
                  allVocabulary={allWords}
                  translationLang={translationLang}
                  defaultMode="write-hanzi"
                  lockedMode
                  onRecordResult={handleRecordQuizResult}
                />
              </>
            )}

            {activeSection.type === 'custom-quiz' && (
              <>
                <div className="pb-5 border-b border-slate-800/90 space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#FCA5A5]">
                    <CheckSquare className="w-4 h-4" />
                    <span>Қисми 2 · Санҷиши интихобӣ</span>
                  </div>
                  <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
                    Тесты по выбору
                  </h1>
                  <p className="text-sm text-slate-400">
                    Якчанд дарси дилхоҳро интихоб кунед ва аз рӯи калимаҳои онҳо
                    тест супоред.
                  </p>
                </div>

                <CustomQuizView
                  lessons={lessons}
                  allWords={allWords}
                  translationLang={translationLang}
                  onRecordResult={handleRecordQuizResult}
                />
              </>
            )}
          </div>
        </main>
      </div>

      <AddWordsModal
        isOpen={isAddModalOpen}
        lessons={lessons}
        defaultLessonId={
          activeSection.type === 'lesson' ? activeSection.lessonId : 1
        }
        onClose={() => setIsAddModalOpen(false)}
        onAddWords={handleAddWords}
      />

      <AddLessonModal
        isOpen={isAddLessonModalOpen}
        nextLessonId={nextLessonId}
        onClose={() => setIsAddLessonModalOpen(false)}
        onAddLesson={handleAddLesson}
      />

      <OfflineIndicator />
    </div>
  );
}
