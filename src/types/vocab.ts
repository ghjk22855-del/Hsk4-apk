export type TranslationLang = 'both' | 'tg' | 'ru';

export interface WordExample {
  hanzi: string;
  pinyin: string;
  tajik: string;
  russian: string;
}

export interface VocabWord {
  id: string;
  hanzi: string;
  pinyin: string;
  tajik: string;
  russian: string;
  pos?: string;
  note?: string;
  example?: WordExample;
  lessonId: number;
}

export interface Lesson {
  id: number;
  title: string;
  subtitle: string;
  words: VocabWord[];
  isCustom?: boolean;
}

export type WorkspaceSection =
  | { type: 'lesson'; lessonId: number }
  | { type: 'all-vault' }
  | { type: 'custom-quiz' }
  | { type: 'all-write-exam' };

export type LessonTab = 'hanzi-focus' | 'meaning-focus' | 'dictionary' | 'quiz';

export type QuizMode =
  | 'hanzi-to-tg'
  | 'tg-to-hanzi'
  | 'write-hanzi'
  | 'write-sentence';

export interface WordProgress {
  learned: boolean;
  starred: boolean;
  correctCount: number;
  mistakeCount: number;
}

export type ProgressMap = Record<string, WordProgress>;
