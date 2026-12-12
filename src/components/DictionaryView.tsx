import React, { useMemo, useState } from 'react';
import {
  Check,
  MessageSquareText,
  Plus,
  Search,
  Star,
  Volume2,
} from 'lucide-react';
import {
  Lesson,
  ProgressMap,
  TranslationLang,
  VocabWord,
} from '../types/vocab';
import { speakChinese } from '../utils/speech';
import {
  getPrimaryTranslation,
  getSecondaryTranslation,
  splitSentenceByTarget,
} from '../utils/translation';

interface DictionaryViewProps {
  words: VocabWord[];
  lessons?: Lesson[];
  showLessonColumn?: boolean;
  translationLang: TranslationLang;
  progress: ProgressMap;
  onToggleLearned: (wordId: string) => void;
  onToggleStarred: (wordId: string) => void;
  onOpenAddModal?: () => void;
}

export const DictionaryView: React.FC<DictionaryViewProps> = ({
  words,
  lessons,
  showLessonColumn = false,
  translationLang,
  progress,
  onToggleLearned,
  onToggleStarred,
  onOpenAddModal,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'unlearned' | 'learned' | 'starred'
  >('all');
  const [lessonFilter, setLessonFilter] = useState<number | 'all'>('all');
  const [showExamples, setShowExamples] = useState(true);

  const filteredWords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return words.filter((w) => {
      if (lessonFilter !== 'all' && w.lessonId !== lessonFilter) return false;
      const p = progress[w.id];
      if (statusFilter === 'learned' && !p?.learned) return false;
      if (statusFilter === 'unlearned' && p?.learned) return false;
      if (statusFilter === 'starred' && !p?.starred) return false;

      if (!q) return true;
      const plainPinyin = w.pinyin
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();
      return (
        w.hanzi.includes(q) ||
        w.pinyin.toLowerCase().includes(q) ||
        plainPinyin.includes(q) ||
        w.tajik.toLowerCase().includes(q) ||
        (w.russian && w.russian.toLowerCase().includes(q)) ||
        (w.example &&
          (w.example.hanzi.includes(q) ||
            w.example.pinyin.toLowerCase().includes(q) ||
            w.example.tajik.toLowerCase().includes(q) ||
            w.example.russian.toLowerCase().includes(q)))
      );
    });
  }, [words, search, statusFilter, lessonFilter, progress]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Ҷустуҷӯ бо иероглиф, пинин, тоҷикӣ ё русӣ..."
            className="w-full pl-10 pr-4 py-2 text-sm bg-[#111827] border border-slate-800 rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#EF4444]/30 focus:border-[#EF4444]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {showLessonColumn && lessons && (
            <select
              value={lessonFilter}
              onChange={(e) =>
                setLessonFilter(
                  e.target.value === 'all' ? 'all' : Number(e.target.value)
                )
              }
              className="px-3 py-2 text-xs font-semibold bg-[#131B2E] border border-slate-800 rounded-lg text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#EF4444]/30"
              aria-label="Интихоби дарс"
            >
              <option value="all">Ҳамаи дарсҳо</option>
              {lessons
                .filter((l) => l.words.length > 0)
                .map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.title} ({l.words.length})
                  </option>
                ))}
            </select>
          )}

          <div className="flex items-center gap-1 p-1 bg-[#131B2E] rounded-lg border border-slate-800">
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                statusFilter === 'all'
                  ? 'bg-slate-100 text-slate-950'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              Ҳама
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('unlearned')}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                statusFilter === 'unlearned'
                  ? 'bg-slate-100 text-slate-950'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              Нав
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('learned')}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                statusFilter === 'learned'
                  ? 'bg-slate-100 text-slate-950'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              Омӯхта
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter('starred')}
              className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                statusFilter === 'starred'
                  ? 'bg-slate-100 text-slate-950'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              Душвор
            </button>
          </div>

          <button
            type="button"
            aria-pressed={showExamples}
            onClick={() => setShowExamples((prev) => !prev)}
            className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
              showExamples
                ? 'bg-[#EF4444]/15 border-[#EF4444] text-white'
                : 'bg-[#131B2E] border-slate-800 text-slate-300 hover:bg-[#19233B] hover:text-white'
            }`}
          >
            <MessageSquareText className="w-3.5 h-3.5" />
            <span>
              {translationLang === 'tg' ? 'Мисолҳо' : 'Примеры'}
            </span>
          </button>

          {onOpenAddModal && (
            <button
              type="button"
              onClick={onOpenAddModal}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-950 bg-slate-100 rounded-lg hover:bg-white transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Илова</span>
            </button>
          )}
        </div>
      </div>

      <div className="bg-[#111827] border border-slate-800 rounded-2xl overflow-hidden study-card-shadow">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 bg-[#0D1322] text-xs font-semibold text-slate-400">
                <th className="py-3.5 pl-5 pr-2 w-12">№</th>
                <th className="py-3.5 px-3">Иероглиф</th>
                <th className="py-3.5 px-3">Пинин</th>
                {translationLang !== 'ru' && (
                  <th className="py-3.5 px-3">Тарҷумаи тоҷикӣ</th>
                )}
                {translationLang !== 'tg' && (
                  <th className="py-3.5 px-3">Русский перевод</th>
                )}
                {showLessonColumn && <th className="py-3.5 px-3">Дарс</th>}
                <th className="py-3.5 pl-3 pr-5 text-right">Амалҳо</th>
              </tr>
            </thead>
            <tbody className="text-sm">
              {filteredWords.length === 0 ? (
                <tr>
                  <td
                    colSpan={
                      (translationLang === 'both' ? 5 : 4) +
                      (showLessonColumn ? 2 : 1)
                    }
                    className="py-12 text-center text-slate-500"
                  >
                    Ягон калима ёфт нашуд.
                  </td>
                </tr>
              ) : (
                filteredWords.map((word, index) => {
                  const p = progress[word.id];
                  const isLearned = !!p?.learned;
                  const isStarred = !!p?.starred;
                  const hasExample = showExamples && !!word.example;
                  const totalCols =
                    (translationLang === 'both' ? 5 : 4) +
                    (showLessonColumn ? 2 : 1);

                  return (
                    <React.Fragment key={word.id}>
                      <tr
                        className={`hover:bg-slate-800/45 transition-colors ${
                          isLearned ? 'bg-emerald-950/20' : ''
                        } ${
                          hasExample ? '' : 'border-b border-slate-800/70'
                        }`}
                      >
                        <td className="py-3.5 pl-5 pr-2 font-mono-tabular text-xs text-slate-500">
                          {index + 1}
                        </td>
                        <td className="py-3.5 px-3">
                          <button
                            type="button"
                            onClick={() => speakChinese(word.hanzi)}
                            className="font-hanzi text-2xl font-bold text-white hover:text-[#FCA5A5] transition-colors text-left"
                            title="Барои шунидани талаффуз зер кунед"
                          >
                            {word.hanzi}
                          </button>
                        </td>
                        <td className="py-3.5 px-3 font-mono-tabular text-sm font-medium text-[#FCA5A5] whitespace-nowrap">
                          {word.pinyin}
                        </td>

                        {translationLang !== 'ru' && (
                          <td className="py-3.5 px-3">
                            <div className="font-medium text-slate-100">
                              {word.tajik}
                            </div>
                            {word.pos && translationLang === 'tg' && (
                              <div className="text-xs text-slate-500 mt-0.5">
                                {word.pos}
                              </div>
                            )}
                          </td>
                        )}

                        {translationLang !== 'tg' && (
                          <td className="py-3.5 px-3">
                            <div className="font-medium text-slate-300">
                              {word.russian || '—'}
                            </div>
                          </td>
                        )}

                        {showLessonColumn && (
                          <td className="py-3.5 px-3 text-xs font-medium text-slate-400 whitespace-nowrap">
                            Дарси {word.lessonId}
                          </td>
                        )}
                        <td className="py-3.5 pl-3 pr-5">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => speakChinese(word.hanzi)}
                              className="p-2 rounded-lg text-slate-400 hover:text-[#FCA5A5] hover:bg-slate-800 transition-colors"
                              aria-label="Шунидан"
                              title="Талаффуз"
                            >
                              <Volume2 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onToggleStarred(word.id)}
                              className={`p-2 rounded-lg transition-colors ${
                                isStarred
                                  ? 'text-amber-400 bg-amber-500/15'
                                  : 'text-slate-500 hover:text-amber-400 hover:bg-slate-800'
                              }`}
                              aria-label="Калимаи душвор"
                              title="Нишонагузорӣ"
                            >
                              <Star
                                className="w-4 h-4"
                                fill={isStarred ? 'currentColor' : 'none'}
                              />
                            </button>
                            <button
                              type="button"
                              onClick={() => onToggleLearned(word.id)}
                              className={`p-2 rounded-lg transition-colors ${
                                isLearned
                                  ? 'text-emerald-400 bg-emerald-500/15'
                                  : 'text-slate-500 hover:text-emerald-400 hover:bg-slate-800'
                              }`}
                              aria-label="Омӯхта шуд"
                              title={
                                isLearned
                                  ? 'Омӯхта шудааст'
                                  : 'Ҳамчун омӯхта қайд кардан'
                              }
                            >
                              <Check className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>

                      {hasExample && word.example && (
                        <tr className="bg-[#0B1120]/70 border-b border-slate-800/80">
                          <td colSpan={totalCols} className="pb-3.5 pt-1 pl-5 pr-5">
                            <div className="sm:pl-10 flex items-start justify-between gap-3">
                              <div className="space-y-0.5 min-w-0">
                                <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                                  <span className="font-hanzi text-base text-slate-100">
                                    {splitSentenceByTarget(
                                      word.example.hanzi,
                                      word.hanzi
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
                                  </span>
                                  {word.example.pinyin && (
                                    <span className="font-mono-tabular text-xs text-[#FCA5A5]/80">
                                      {word.example.pinyin}
                                    </span>
                                  )}
                                </div>
                                <div className="flex flex-wrap items-baseline gap-x-2 text-xs text-slate-300">
                                  <span>
                                    {getPrimaryTranslation(
                                      word.example,
                                      translationLang
                                    )}
                                  </span>
                                  {getSecondaryTranslation(
                                    word.example,
                                    translationLang
                                  ) && (
                                    <span className="text-slate-400">
                                      ·{' '}
                                      {getSecondaryTranslation(
                                        word.example,
                                        translationLang
                                      )}
                                    </span>
                                  )}
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() =>
                                  word.example &&
                                  speakChinese(word.example.hanzi)
                                }
                                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-400 hover:text-[#FCA5A5] hover:bg-slate-800/80 rounded-lg transition-colors shrink-0"
                                aria-label="Шунидани мисол"
                                title="Талаффузи ҷумла"
                              >
                                <Volume2 className="w-3.5 h-3.5" />
                                <span className="hidden sm:inline">
                                  {translationLang === 'tg'
                                    ? 'Мисол'
                                    : 'Пример'}
                                </span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex items-center justify-between text-xs text-slate-500 px-1">
        <span>Намоиш: {filteredWords.length} калима</span>
        <span>Барои шунидани талаффуз ба иероглиф зер кунед</span>
      </div>
    </div>
  );
};
