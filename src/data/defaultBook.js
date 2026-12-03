import rawText from '../assets/exam-words.txt?raw';
import { createId, createWord } from '../utils/words';
import { parseExamVocabulary } from '../utils/examVocabulary';

export const DEFAULT_BOOK_NAME = '考试进阶词汇';
export const SEED_VERSION = 'exam-words-v6';

/** 由内置词表生成默认单词本，每次调用都会生成新的 id。 */
export function createDefaultBook() {
  return {
    id: createId(),
    name: DEFAULT_BOOK_NAME,
    createdAt: new Date().toISOString(),
    words: parseExamVocabulary(rawText).map(createWord),
  };
}
