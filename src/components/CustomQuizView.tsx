import React, { useMemo, useState } from 'react';
import { Check, CheckSquare } from 'lucide-react';
import { Lesson, TranslationLang, VocabWord } from '../types/vocab';
import { QuizStage } from './QuizStage';

interface CustomQuizViewProps {
  lessons: Lesson[];
  allWords: VocabWord[];
  translationLang: TranslationLang;
  onRecordResult: (wordId: string, isCorrect: boolean) => void;
}

export const CustomQuizView: React.FC<CustomQuizViewProps> = ({
  lessons,
  allWords,
  translationLang,
  onRecordResult,
}) => {
  const populatedLessons = useMemo(
    () => lessons.filter((l) => l.words.length > 0),
    [lessons]
  );

  const [selectedIds, setSelectedIds] = useState<number[]>(() =>
    populatedLessons.slice(0, 2).map((l) => l.id)
  );

  const toggleLesson = (lessonId: number) => {
    setSelectedIds((prev) =>
      prev.includes(lessonId)
        ? prev.filter((id) => id !== lessonId)
        : [...prev, lessonId].sort((a, b) => a - b)
    );
  };

  const selectRange = (ids: number[]) => {
    setSelectedIds(ids);
  };

  const selectedWords = useMemo(
    () =>
      lessons
        .filter((l) => selectedIds.includes(l.id))
        .flatMap((l) => l.words),
    [lessons, selectedIds]
  );

  return (
    <div className="space-y-6">
      <div className="bg-[#111827] border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4 study-card-shadow">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h2 className="text-sm font-bold text-white">
              Дарсҳоро барои тест интихоб кунед
            </h2>
            <div className="text-xs text-slate-400">
              Интихоб шуд:{' '}
              <span className="font-mono-tabular font-semibold text-slate-200">
                {selectedIds.length} дарс
              </span>{' '}
              ·{' '}
              <span className="font-mono-tabular font-semibold text-[#FCA5A5]">
                {selectedWords.length} калима
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                selectRange(
                  populatedLessons
                    .filter((l) => l.id >= 1 && l.id <= 5)
                    .map((l) => l.id)
                )
              }
              className="px-2.5 py-1.5 text-xs font-semibold text-slate-300 bg-[#131B2E] border border-slate-800 rounded-lg hover:bg-[#19233B] hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Дарсҳои 1–5
            </button>
            <button
              type="button"
              onClick={() =>
                selectRange(
                  populatedLessons
                    .filter((l) => l.id >= 6 && l.id <= 10)
                    .map((l) => l.id)
                )
              }
              className="px-2.5 py-1.5 text-xs font-semibold text-slate-300 bg-[#131B2E] border border-slate-800 rounded-lg hover:bg-[#19233B] hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Дарсҳои 6–10
            </button>
            <button
              type="button"
              onClick={() => selectRange(populatedLessons.map((l) => l.id))}
              className="px-2.5 py-1.5 text-xs font-semibold text-slate-300 bg-[#131B2E] border border-slate-800 rounded-lg hover:bg-[#19233B] hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Ҳама
            </button>
            {populatedLessons.some((l) => l.isCustom) && (
              <button
                type="button"
                onClick={() =>
                  selectRange(
                    populatedLessons.filter((l) => l.isCustom).map((l) => l.id)
                  )
                }
                className="px-2.5 py-1.5 text-xs font-semibold text-[#FCA5A5] bg-[#131B2E] border border-slate-800 rounded-lg hover:bg-[#19233B] hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                Дарсҳои нав
              </button>
            )}
            <button
              type="button"
              onClick={() => selectRange([])}
              className="px-2.5 py-1.5 text-xs font-semibold text-slate-400 bg-[#0E1424] border border-slate-800 rounded-lg hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Тоза кардан
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
          {populatedLessons.map((lesson) => {
            const isSelected = selectedIds.includes(lesson.id);

            return (
              <button
                key={lesson.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => toggleLesson(lesson.id)}
                className={`p-3 rounded-xl border text-left transition-colors flex flex-col justify-between gap-2 ${
                  isSelected
                    ? 'bg-[#EF4444]/15 border-[#EF4444] text-white'
                    : 'bg-[#0E1424] border-slate-800 text-slate-300 hover:border-slate-700 hover:text-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2 w-full">
                  <span className="font-mono-tabular text-[11px] font-semibold text-slate-400">
                    {String(lesson.id).padStart(2, '0')}
                  </span>
                  <span
                    className={`w-4 h-4 rounded flex items-center justify-center border ${
                      isSelected
                        ? 'bg-[#EF4444] border-[#EF4444] text-white'
                        : 'border-slate-700 bg-transparent'
                    }`}
                  >
                    {isSelected && <Check className="w-3 h-3" />}
                  </span>
                </div>

                <div className="min-w-0">
                  <div className="text-xs font-bold truncate">
                    {lesson.title}
                  </div>
                  <div className="font-mono-tabular text-[11px] text-slate-400 mt-0.5">
                    {lesson.words.length} калима
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {selectedWords.length === 0 ? (
        <div className="bg-[#111827] border border-slate-800 rounded-2xl p-10 text-center space-y-2 study-card-shadow">
          <CheckSquare className="w-8 h-8 text-slate-500 mx-auto" />
          <p className="text-base font-semibold text-white">
            Ягон дарс интихоб нашудааст
          </p>
          <p className="text-sm text-slate-400">
            Аз рӯйхати боло як ё якчанд дарсро интихоб кунед, то тест оғоз
            шавад.
          </p>
        </div>
      ) : (
        <QuizStage
          words={selectedWords}
          allVocabulary={allWords}
          translationLang={translationLang}
          defaultMode="hanzi-to-tg"
          onRecordResult={onRecordResult}
        />
      )}
    </div>
  );
};
