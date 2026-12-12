import React, { useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { Lesson, VocabWord } from '../types/vocab';

interface AddWordsModalProps {
  isOpen: boolean;
  lessons: Lesson[];
  defaultLessonId: number;
  onClose: () => void;
  onAddWords: (
    lessonId: number,
    newWords: Omit<VocabWord, 'id' | 'lessonId'>[]
  ) => void;
}

export const AddWordsModal: React.FC<AddWordsModalProps> = ({
  isOpen,
  lessons,
  defaultLessonId,
  onClose,
  onAddWords,
}) => {
  const [selectedLessonId, setSelectedLessonId] = useState(defaultLessonId);
  const [mode, setMode] = useState<'single' | 'bulk'>('single');
  const [hanzi, setHanzi] = useState('');
  const [pinyin, setPinyin] = useState('');
  const [tajik, setTajik] = useState('');
  const [russian, setRussian] = useState('');
  const [pos, setPos] = useState('');
  const [exampleHanzi, setExampleHanzi] = useState('');
  const [examplePinyin, setExamplePinyin] = useState('');
  const [exampleTranslation, setExampleTranslation] = useState('');
  const [bulkText, setBulkText] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setSelectedLessonId(defaultLessonId);
      setError('');
    }
  }, [isOpen, defaultLessonId]);

  if (!isOpen) return null;

  const handleSingleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hanzi.trim() || (!tajik.trim() && !russian.trim())) {
      setError('Иероглиф ва ҳадди ақал як тарҷума (тоҷикӣ ё русӣ) ворид кунед.');
      return;
    }
    onAddWords(selectedLessonId, [
      {
        hanzi: hanzi.trim(),
        pinyin: pinyin.trim() || '—',
        tajik: tajik.trim() || russian.trim(),
        russian: russian.trim() || tajik.trim(),
        pos: pos.trim() || undefined,
        example: exampleHanzi.trim()
          ? {
              hanzi: exampleHanzi.trim(),
              pinyin: examplePinyin.trim(),
              tajik: exampleTranslation.trim(),
              russian: exampleTranslation.trim(),
            }
          : undefined,
      },
    ]);
    setHanzi('');
    setPinyin('');
    setTajik('');
    setRussian('');
    setPos('');
    setExampleHanzi('');
    setExamplePinyin('');
    setExampleTranslation('');
    setError('');
    onClose();
  };

  const handleBulkSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const lines = bulkText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length === 0) {
      setError('Ҳадди ақал як сатр ворид кунед.');
      return;
    }

    const parsed: Omit<VocabWord, 'id' | 'lessonId'>[] = [];
    for (const line of lines) {
      const parts = line.includes('|')
        ? line.split('|').map((p) => p.trim())
        : line.includes('\t')
        ? line.split('\t').map((p) => p.trim())
        : line.split(/\s+-\s+/).map((p) => p.trim());

      if (parts.length >= 4) {
        parsed.push({
          hanzi: parts[0],
          pinyin: parts[1] || '—',
          tajik: parts[2],
          russian: parts.slice(3).join(' '),
        });
      } else if (parts.length === 3) {
        parsed.push({
          hanzi: parts[0],
          pinyin: parts[1] || '—',
          tajik: parts[2],
          russian: '',
        });
      } else if (parts.length === 2) {
        parsed.push({
          hanzi: parts[0],
          pinyin: '—',
          tajik: parts[1],
          russian: '',
        });
      } else {
        parsed.push({
          hanzi: parts[0],
          pinyin: '—',
          tajik: 'Тарҷума илова нашудааст',
          russian: 'Перевод не добавлен',
        });
      }
    }

    onAddWords(selectedLessonId, parsed);
    setBulkText('');
    setError('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-words-title"
    >
      <div className="bg-[#111827] border border-slate-700 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <h2 id="add-words-title" className="text-base font-bold text-white">
            Илова кардани калимаҳо
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg"
            aria-label="Пӯшидан"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-[#0B1120] rounded-lg border border-slate-800">
              <button
                type="button"
                onClick={() => setMode('single')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                  mode === 'single'
                    ? 'bg-slate-100 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Як калима
              </button>
              <button
                type="button"
                onClick={() => setMode('bulk')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                  mode === 'bulk'
                    ? 'bg-slate-100 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Рӯйхат (якбора)
              </button>
            </div>

            <select
              value={selectedLessonId}
              onChange={(e) => setSelectedLessonId(Number(e.target.value))}
              className="px-3 py-2 text-xs font-semibold bg-[#131B2E] border border-slate-700 rounded-lg text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#EF4444]/30"
              aria-label="Интихоби дарс"
            >
              {lessons.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.title} ({l.words.length} кал.)
                </option>
              ))}
            </select>
          </div>

          {error && (
            <div className="px-3.5 py-2.5 text-xs font-semibold text-red-200 bg-red-950/60 border border-red-700/70 rounded-lg">
              {error}
            </div>
          )}

          {mode === 'single' ? (
            <form onSubmit={handleSingleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">
                    Иероглиф *
                  </label>
                  <input
                    type="text"
                    value={hanzi}
                    onChange={(e) => setHanzi(e.target.value)}
                    placeholder="Масалан: 图书馆"
                    className="w-full px-3 py-2 font-hanzi text-lg bg-[#0B1120] border border-slate-700 rounded-lg text-white placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-[#EF4444]/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">
                    Пинин
                  </label>
                  <input
                    type="text"
                    value={pinyin}
                    onChange={(e) => setPinyin(e.target.value)}
                    placeholder="túshūguǎn"
                    className="w-full px-3 py-2 text-sm font-mono-tabular bg-[#0B1120] border border-slate-700 rounded-lg text-white placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-[#EF4444]/30"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">
                    Тарҷумаи тоҷикӣ *
                  </label>
                  <input
                    type="text"
                    value={tajik}
                    onChange={(e) => setTajik(e.target.value)}
                    placeholder="Китобхона"
                    className="w-full px-3 py-2 text-sm bg-[#0B1120] border border-slate-700 rounded-lg text-white placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-[#EF4444]/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1">
                    Русский перевод
                  </label>
                  <input
                    type="text"
                    value={russian}
                    onChange={(e) => setRussian(e.target.value)}
                    placeholder="Библиотека"
                    className="w-full px-3 py-2 text-sm bg-[#0B1120] border border-slate-700 rounded-lg text-white placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-[#EF4444]/30"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">
                  Ҳиссаи нутқ (ихтиёрӣ)
                </label>
                <input
                  type="text"
                  value={pos}
                  onChange={(e) => setPos(e.target.value)}
                  placeholder="исм / феъл / сифат"
                  className="w-full px-3 py-2 text-sm bg-[#0B1120] border border-slate-700 rounded-lg text-white placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-[#EF4444]/30"
                />
              </div>

              <div className="pt-2 border-t border-slate-800 space-y-3">
                <div className="text-xs font-semibold text-slate-400">
                  Мисоли ҷумла (ихтиёрӣ)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={exampleHanzi}
                    onChange={(e) => setExampleHanzi(e.target.value)}
                    placeholder="Ҷумла: 我去图书馆看书。"
                    className="w-full px-3 py-2 font-hanzi text-sm bg-[#0B1120] border border-slate-700 rounded-lg text-white placeholder:font-sans placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-[#EF4444]/30"
                  />
                  <input
                    type="text"
                    value={examplePinyin}
                    onChange={(e) => setExamplePinyin(e.target.value)}
                    placeholder="Пинин: Wǒ qù túshūguǎn kànshū."
                    className="w-full px-3 py-2 text-sm font-mono-tabular bg-[#0B1120] border border-slate-700 rounded-lg text-white placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-[#EF4444]/30"
                  />
                </div>
                <input
                  type="text"
                  value={exampleTranslation}
                  onChange={(e) => setExampleTranslation(e.target.value)}
                  placeholder="Тарҷумаи мисол (тоҷикӣ ё русӣ)"
                  className="w-full px-3 py-2 text-sm bg-[#0B1120] border border-slate-700 rounded-lg text-white placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-[#EF4444]/30"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-xs font-semibold text-slate-300 bg-[#131B2E] border border-slate-700 rounded-lg hover:bg-slate-800"
                >
                  Бекор кардан
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-950 bg-slate-100 rounded-lg hover:bg-white"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Илова кардан</span>
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleBulkSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">
                  Ҳар як калимаро дар сатри нав нависед (Иероглиф | Пинин | Тоҷикӣ | Русӣ):
                </label>
                <textarea
                  rows={6}
                  value={bulkText}
                  onChange={(e) => setBulkText(e.target.value)}
                  placeholder={`图书馆 | túshūguǎn | Китобхона | Библиотека\n练习 | liànxí | Машқ кардан | Упражняться`}
                  className="w-full px-3 py-2 text-sm bg-[#0B1120] border border-slate-700 rounded-lg text-white placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-[#EF4444]/30"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-xs font-semibold text-slate-300 bg-[#131B2E] border border-slate-700 rounded-lg hover:bg-slate-800"
                >
                  Бекор кардан
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-950 bg-slate-100 rounded-lg hover:bg-white"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Ворид кардан</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
