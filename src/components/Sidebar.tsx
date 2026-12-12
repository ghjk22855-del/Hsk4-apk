import React from 'react';
import { BookOpen, CheckSquare, FolderPlus, Layers, PenLine, X } from 'lucide-react';
import { Lesson, ProgressMap, WorkspaceSection } from '../types/vocab';

interface SidebarProps {
  lessons: Lesson[];
  activeSection: WorkspaceSection;
  progress: ProgressMap;
  onSelectSection: (section: WorkspaceSection) => void;
  onOpenAddLesson: () => void;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  lessons,
  activeSection,
  progress,
  onSelectSection,
  onOpenAddLesson,
  isOpenMobile,
  onCloseMobile,
}) => {
  const totalWordsAll = lessons.reduce((sum, l) => sum + l.words.length, 0);
  const totalLearnedAll = lessons.reduce(
    (sum, l) => sum + l.words.filter((w) => progress[w.id]?.learned).length,
    0
  );

  const handleSelect = (section: WorkspaceSection) => {
    onSelectSection(section);
    onCloseMobile();
  };

  return (
    <>
      {isOpenMobile && (
        <div
          className="fixed inset-0 z-30 bg-black/65 backdrop-blur-[2px] lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-[280px] shrink-0 bg-[#0E1424] border-r border-slate-800/90 flex flex-col transition-transform duration-200 ease-out lg:static lg:translate-x-0 ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-label="Навигатсияи дарсҳо"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800 lg:hidden">
          <span className="font-display text-xl font-bold tracking-tight text-white">
            Дарсҳо ва Бахшҳо
          </span>
          <button
            type="button"
            onClick={onCloseMobile}
            className="p-2 -mr-2 text-slate-400 hover:text-white rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EF4444]"
            aria-label="Пӯшидани меню"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-3.5 py-5 space-y-6">
          <div>
            <div className="px-2.5 pb-2.5 flex items-center justify-between text-xs font-semibold text-slate-400">
              <span>Қисми 1 · {lessons.length} Дарс</span>
              <span className="font-mono-tabular text-slate-500">
                {totalLearnedAll}/{totalWordsAll}
              </span>
            </div>

            <nav className="space-y-1" aria-label="Рӯйхати дарсҳо">
              {lessons.map((lesson) => {
                const isActive =
                  activeSection.type === 'lesson' &&
                  activeSection.lessonId === lesson.id;
                const count = lesson.words.length;
                const learned = lesson.words.filter(
                  (w) => progress[w.id]?.learned
                ).length;
                const pct = count > 0 ? Math.round((learned / count) * 100) : 0;

                return (
                  <button
                    key={lesson.id}
                    type="button"
                    onClick={() =>
                      handleSelect({ type: 'lesson', lessonId: lesson.id })
                    }
                    className={`w-full text-left px-3 py-2.5 rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EF4444] ${
                      isActive
                        ? 'bg-[#1A243C] text-white border border-slate-700/80 shadow-sm'
                        : 'text-slate-300 border border-transparent hover:bg-slate-800/55 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-baseline gap-2.5 min-w-0">
                        <span
                          className={`font-mono-tabular text-[11px] font-semibold w-4 shrink-0 ${
                            isActive ? 'text-[#FCA5A5]' : 'text-slate-500'
                          }`}
                        >
                          {String(lesson.id).padStart(2, '0')}
                        </span>
                        <div className="min-w-0">
                          <div className="text-sm font-semibold truncate leading-tight">
                            {lesson.title}
                          </div>
                          <div
                            className={`text-[11px] truncate mt-0.5 ${
                              isActive ? 'text-slate-300' : 'text-slate-500'
                            }`}
                          >
                            {lesson.subtitle}
                          </div>
                        </div>
                      </div>

                      <span
                        className={`font-mono-tabular text-[11px] font-medium shrink-0 ${
                          isActive
                            ? 'text-slate-300'
                            : count > 0
                            ? 'text-slate-400'
                            : 'text-slate-600'
                        }`}
                      >
                        {count > 0 ? count : '—'}
                      </span>
                    </div>

                    {count > 0 && (
                      <div className="mt-2 h-[2px] w-full rounded-full overflow-hidden bg-slate-800">
                        <div
                          className={`h-full transition-all duration-300 ${
                            isActive ? 'bg-[#EF4444]' : 'bg-emerald-500'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    )}
                  </button>
                );
              })}
            </nav>

            <button
              type="button"
              onClick={() => {
                onCloseMobile();
                onOpenAddLesson();
              }}
              className="mt-2.5 w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-slate-200 bg-[#131B2E] border border-dashed border-slate-700 rounded-xl hover:bg-[#19233B] hover:border-slate-600 hover:text-white transition-colors"
            >
              <FolderPlus className="w-3.5 h-3.5 text-[#FCA5A5]" />
              <span>Дарси нав сохтан</span>
            </button>
          </div>

          <div className="pt-4 border-t border-slate-800/90">
            <div className="px-2.5 pb-2.5 text-xs font-semibold text-slate-400">
              Қисми 2 · Ҳамаи дарсҳо
            </div>

            <nav className="space-y-1.5" aria-label="Бахши умумӣ">
              <button
                type="button"
                onClick={() => handleSelect({ type: 'all-vault' })}
                className={`w-full text-left px-3 py-2.5 rounded-xl flex items-center justify-between gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EF4444] ${
                  activeSection.type === 'all-vault'
                    ? 'bg-[#1A243C] text-white border border-slate-700/80 shadow-sm'
                    : 'text-slate-300 border border-transparent hover:bg-slate-800/55 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Layers
                    className={`w-4 h-4 shrink-0 ${
                      activeSection.type === 'all-vault'
                        ? 'text-[#FCA5A5]'
                        : 'text-slate-400'
                    }`}
                  />
                  <span className="text-sm font-semibold truncate">
                    Ганҷинаи умумӣ
                  </span>
                </div>
                <span className="font-mono-tabular text-xs shrink-0 text-slate-400">
                  {totalWordsAll}
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleSelect({ type: 'custom-quiz' })}
                className={`w-full text-left px-3 py-2.5 rounded-xl flex items-center justify-between gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EF4444] ${
                  activeSection.type === 'custom-quiz'
                    ? 'bg-[#1A243C] text-white border border-slate-700/80 shadow-sm'
                    : 'text-slate-300 border border-transparent hover:bg-slate-800/55 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <CheckSquare
                    className={`w-4 h-4 shrink-0 ${
                      activeSection.type === 'custom-quiz'
                        ? 'text-[#FCA5A5]'
                        : 'text-slate-400'
                    }`}
                  />
                  <span className="text-sm font-semibold truncate">
                    Тесты по выбору
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleSelect({ type: 'all-write-exam' })}
                className={`w-full text-left px-3 py-2.5 rounded-xl flex items-center justify-between gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EF4444] ${
                  activeSection.type === 'all-write-exam'
                    ? 'bg-[#DC2626] text-white shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800/55 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <PenLine
                    className={`w-4 h-4 shrink-0 ${
                      activeSection.type === 'all-write-exam'
                        ? 'text-white'
                        : 'text-[#EF4444]'
                    }`}
                  />
                  <span className="text-sm font-semibold truncate">
                    Имтиҳони хаттӣ
                  </span>
                </div>
                <BookOpen
                  className={`w-3.5 h-3.5 shrink-0 ${
                    activeSection.type === 'all-write-exam'
                      ? 'text-white/80'
                      : 'text-slate-500'
                  }`}
                />
              </button>
            </nav>
          </div>
        </div>
      </aside>
    </>
  );
};
