/**
 * 解析内置四六级词表格式：
 *   单词, /音标/, 词性, 中文释义
 *   英文例句 中文翻译
 * 同一单词后续的例句行会附到上一条；重复单词只保留第一次出现。
 */

const ENTRY_PATTERN = /^([A-Za-z][A-Za-z'’.\- ]*?)\s*,\s*(\/[^/]*\/)\s*,?\s*(.*)$/;
const POS_PATTERN = /^[a-z][a-z.&\s/]*$/i;

function pickMeaningParts(rest) {
  const segments = rest.split(',').map((segment) => segment.trim()).filter(Boolean);
  const partOfSpeech = [];
  // 源文本的词性位于独立列，保留到 partOfSpeech，不再混入中文释义。
  while (segments.length > 1 && POS_PATTERN.test(segments[0])) partOfSpeech.push(segments.shift());
  return {
    partOfSpeech: partOfSpeech.join(' '),
    meaning: segments.join('，').replace(/[；;，,]+$/, '').trim(),
  };
}

/** 解析「单词, /音标/, 词性, 释义 + 后续例句行」格式，按首次出现的单词去重。 */
export function parseOfflineEntries(text) {
  const entries = [];
  const seen = new Set();
  let current = null;

  String(text).split(/\r?\n/).forEach((rawLine) => {
    const line = rawLine.trim();
    if (!line) {
      current = null;
      return;
    }

    const match = line.match(ENTRY_PATTERN);
    if (match) {
      const [, word, phonetic, rest] = match;
      const key = word.trim().toLowerCase();
      const { partOfSpeech, meaning } = pickMeaningParts(rest);
      if (!meaning || seen.has(key)) {
        current = null;
        return;
      }
      seen.add(key);
      current = {
        word: word.trim(),
        // 源文本提供的是美式音标，英式音标留空，由界面显示占位符。
        phoneticUK: '',
        phoneticUS: phonetic.replace(/\s+/g, ' ').trim(),
        partOfSpeech,
        meaning,
        example: '',
      };
      entries.push(current);
      return;
    }

    // 非词条行视为例句，只保留每条词的第一句。
    if (current && !current.example) current.example = line;
  });

  return entries;
}

// 内置默认词库沿用旧命名，避免调用方改动。
export const parseExamVocabulary = parseOfflineEntries;
