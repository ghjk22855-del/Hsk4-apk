import React, { useEffect, useRef, useState } from 'react';
import { Check, CheckSquare, ChevronDown, FolderPlus, Layers, PenLine } from 'lucide-react';
import { Lesson, ProgressMap, WorkspaceSection } from '../types/vocab';

interface LessonMenuProps {
  lessons: Lesson[];
  activeSection: WorkspaceSection;
  progress: ProgressMap;
  onSelectSection: (section: WorkspaceSection) => void;
  onOpenAddLesson: () => void;
}

export const LessonMenu: React.FC<LessonMenuProps> = ({
  lessons,
  activeSection,
  progress,
  onSelectSection,
  onOpenAddLesson,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const activeLessonObj =
    activeSection.type === 'lesson'
      ? lessons.find((l) => l.id === activeSection.lessonId)
      : undefined;

  const currentLabel =
    activeSection.type === 'lesson'
      ? activeLessonObj?.title || `Дарси ${activeSection.lessonId}`
      : activeSection.type === 'all-vault'
      ? 'Ганҷинаи умумӣ'
      : activeSection.type === 'custom-quiz'
      ? 'Тесты по выбору'
      : 'Имтиҳони хаттӣ';

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        className="inline-flex items-center gap-2.5 px-3.5 py-2 text-xs font-semibold text-slate-100 bg-[#131B2E] border border-slate-700/80 rounded-lg hover:bg-[#19233B] hover:border-slate-600 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EF4444]"
      >
        <span className="text-slate-400">Менюи дарс:</span>
        <span className="text-white">{currentLabel}</span>
        <ChevronDown
          className={`w-4 h-4 text-slate-400 transition-transform duration-150 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div
          role="menu"
          className="absolute left-0 mt-2 w-72 sm:w-80 bg-[#111827] border border-slate-700/90 rounded-xl shadow-2xl z-50 overflow-hidden"
        >
          <div className="px-3.5 py-2.5 border-b border-slate-800 flex items-center justify-between text-[11px] font-semibold text-slate-400">
            <span>Дарси лозимаро интихоб кунед (1–{lessons.length})</span>
          </div>

          <div className="max-h-72 overflow-y-auto p-1.5 space-y-0.5">
            {lessons.map((lesson) => {
              const isSelected =
                activeSection.type === 'lesson' &&
                activeSection.lessonId === lesson.id;
              const learned = lesson.words.filter(
                (w) => progress[w.id]?.learned
              ).length;

              return (
                <button
                  key={lesson.id}
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onSelectSection({ type: 'lesson', lessonId: lesson.id });
                    setIsOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-lg text-left transition-colors ${
                    isSelected
                      ? 'bg-[#EF4444]/15 text-white'
                      : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`font-mono-tabular text-[11px] font-semibold w-5 shrink-0 ${
                        isSelected ? 'text-[#FCA5A5]' : 'text-slate-500'
                      }`}
                    >
                      {String(lesson.id).padStart(2, '0')}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">
                        {lesson.title}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        {lesson.subtitle}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono-tabular text-[11px] text-slate-400">
                      {learned}/{lesson.words.length}
                    </span>
                    {isSelected && (
                      <Check className="w-3.5 h-3.5 text-[#EF4444]" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="border-t border-slate-800 p-1.5 space-y-0.5 bg-[#0D1322]">
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onSelectSection({ type: 'all-vault' });
                setIsOpen(false);
              }}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                activeSection.type === 'all-vault'
                  ? 'bg-[#EF4444]/15 text-white'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2">
                <Layers className="w-3.5 h-3.5 text-slate-400" />
                <span>Ганҷинаи умумӣ (ҳамаи дарсҳо)</span>
              </span>
              {activeSection.type === 'all-vault' && (
                <Check className="w-3.5 h-3.5 text-[#EF4444]" />
              )}
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onSelectSection({ type: 'custom-quiz' });
                setIsOpen(false);
              }}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                activeSection.type === 'custom-quiz'
                  ? 'bg-[#EF4444]/15 text-white'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2">
                <CheckSquare className="w-3.5 h-3.5 text-slate-400" />
                <span>Тесты по выбору</span>
              </span>
              {activeSection.type === 'custom-quiz' && (
                <Check className="w-3.5 h-3.5 text-[#EF4444]" />
              )}
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onSelectSection({ type: 'all-write-exam' });
                setIsOpen(false);
              }}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                activeSection.type === 'all-write-exam'
                  ? 'bg-[#EF4444]/15 text-white'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2">
                <PenLine className="w-3.5 h-3.5 text-[#EF4444]" />
                <span>Имтиҳони хаттӣ</span>
              </span>
              {activeSection.type === 'all-write-exam' && (
                <Check className="w-3.5 h-3.5 text-[#EF4444]" />
              )}
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setIsOpen(false);
                onOpenAddLesson();
              }}
              className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-[#FCA5A5] hover:bg-slate-800 hover:text-white transition-colors"
            >
              <span className="flex items-center gap-2">
                <FolderPlus className="w-3.5 h-3.5" />
                <span>Дарси нав илова кардан</span>
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
