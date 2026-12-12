import React, { useEffect, useState } from 'react';
import { FolderPlus, X } from 'lucide-react';
import { VocabWord } from '../types/vocab';

interface AddLessonModalProps {
  isOpen: boolean;
  nextLessonId: number;
  onClose: () => void;
  onAddLesson: (
    title: string,
    subtitle: string,
    initialWords: Omit<VocabWord, 'id' | 'lessonId'>[]
  ) => void;
}

export const AddLessonModal: React.FC<AddLessonModalProps> = ({
  isOpen,
  nextLessonId,
  onClose,
  onAddLesson,
}) => {
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [bulkWords, setBulkWords] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setTitle(`Дарси ${nextLessonId}`);
      setSubtitle('');
      setBulkWords('');
      setError('');
    }
  }, [isOpen, nextLessonId]);

  if (!isOpen) return null;

  const parseBulkWords = (
    raw: string
  ): Omit<VocabWord, 'id' | 'lessonId'>[] => {
    const lines = raw
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    return lines.map((line) => {
      const parts = line.includes('|')
        ? line.split('|').map((p) => p.trim())
        : line.includes('\t')
        ? line.split('\t').map((p) => p.trim())
        : line.split(/\s+-\s+/).map((p) => p.trim());

      if (parts.length >= 4) {
        return {
          hanzi: parts[0],
          pinyin: parts[1] || '—',
          tajik: parts[2],
          russian: parts.slice(3).join(' '),
        };
      }
      if (parts.length === 3) {
        return {
          hanzi: parts[0],
          pinyin: parts[1] || '—',
          tajik: parts[2],
          russian: '',
        };
      }
      if (parts.length === 2) {
        return {
          hanzi: parts[0],
          pinyin: '—',
          tajik: parts[1],
          russian: '',
        };
      }
      return {
        hanzi: parts[0],
        pinyin: '—',
        tajik: 'Тарҷума илова нашудааст',
        russian: 'Перевод не добавлен',
      };
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError('Номи дарсро ворид кунед.');
      return;
    }

    const trimmedSubtitle = subtitle.trim() || 'Дарси иловагӣ';
    const parsedWords = bulkWords.trim() ? parseBulkWords(bulkWords) : [];

    onAddLesson(trimmedTitle, trimmedSubtitle, parsedWords);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-lesson-title"
      onClick={onClose}
    >
      <div
        className="bg-[#111827] border border-slate-700 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#DC2626]/15 border border-[#DC2626]/30 flex items-center justify-center text-[#FCA5A5]">
              <FolderPlus className="w-4 h-4" />
            </div>
            <h2
              id="add-lesson-title"
              className="text-base font-bold text-white"
            >
              Сохтани дарси нав
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg"
            aria-label="Пӯшидан"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="px-3.5 py-2.5 text-xs font-semibold text-red-200 bg-red-950/60 border border-red-700/70 rounded-lg">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">
                Номи дарс *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={`Дарси ${nextLessonId}`}
                className="w-full px-3 py-2 text-sm bg-[#0B1120] border border-slate-700 rounded-lg text-white placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-[#EF4444]/30"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">
                Мавзӯъ / Тавсиф
              </label>
              <input
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="Масалан: Сафар ва нақлиёт"
                className="w-full px-3 py-2 text-sm bg-[#0B1120] border border-slate-700 rounded-lg text-white placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-[#EF4444]/30"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1">
              Калимаҳои аввал (ихтиёрӣ — Иероглиф | Пинин | Тоҷикӣ | Русӣ)
            </label>
            <textarea
              rows={5}
              value={bulkWords}
              onChange={(e) => setBulkWords(e.target.value)}
              placeholder={`机场 | jīchǎng | Фурудгоҳ | Аэропорт\n火车 | huǒchē | Қатора | Поезд\nМетавонед холӣ гузоред ва баъдтар калима илова кунед.`}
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
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#DC2626] rounded-lg hover:bg-[#B91C1C] transition-colors"
            >
              <FolderPlus className="w-3.5 h-3.5" />
              <span>Сохтани дарс</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
