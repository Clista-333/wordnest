import { parseOfflineEntries } from './examVocabulary.js';

export function createId() {
  return globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

const POS_TOKEN = '(?:adj|adv|vt|vi|prep|pron|conj|num|art|int|interj|aux|modal|abbr|phr|n|v|a|ad|c|u|pl)\\.';
const PART_OF_SPEECH_PATTERN = new RegExp(`^(${POS_TOKEN}(?:\\s*(?:\\/|&|、)\\s*${POS_TOKEN})*)\\s*([\\s\\S]*)$`, 'i');

/** 从释义开头提取词性；无词性时保留原文，不产生额外空格或占位符。 */
export function getMeaningParts(input = {}) {
  const meaning = String(input.meaning || '').trim();
  const match = meaning.match(PART_OF_SPEECH_PATTERN);
  return {
    partOfSpeech: String(input.partOfSpeech || match?.[1] || '').trim(),
    meaning: (match?.[2] ?? meaning).trim(),
  };
}

export function createWord(input) {
  const { partOfSpeech, meaning } = getMeaningParts(input);
  return {
    id: createId(),
    word: input.word.trim(),
    phoneticUK: input.phoneticUK?.trim() || '',
    phoneticUS: input.phoneticUS?.trim() || '',
    partOfSpeech,
    meaning,
    example: input.example?.trim() || '',
    // 艾宾浩斯复习字段：新词不进入待复习队列，需在卡片学习中评价后才激活。
    nextReviewTime: null,
    stage: 0,
    isMastered: false,
  };
}

const OFFLINE_ENTRY_PATTERN = /^([A-Za-z][A-Za-z'’.\- ]*?)\s*,\s*(\/[^/]*\/)\s*,?\s*(.*)$/;
const OFFLINE_POS_COLUMN = /^[a-z][a-z.&\s/]*\s*,/i;

/**
 * 识别「单词, /音标/, 词性, 释义」+ 下一行例句的 TXT 词表格式。
 * 旧的四/五列格式音标后紧跟第二个 /音标/，需要交给原有解析器。
 */
function isOfflineWordList(text) {
  const lines = String(text).split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const entries = lines.map((line) => line.match(OFFLINE_ENTRY_PATTERN)).filter(Boolean);
  if (!entries.length) return false;
  // 词条行音标后出现第二个 /音标/，说明是旧的 单词,英音,美音,释义 格式。
  if (entries.some((match) => match[3].trim().startsWith('/'))) return false;
  const hasExampleLines = lines.length > entries.length;
  const hasPosColumn = entries.some((match) => OFFLINE_POS_COLUMN.test(match[3].trim()));
  return hasExampleLines || hasPosColumn;
}

/**
 * 支持三种批量格式：
 * 单词,音标,中文释义（三列）、单词,英式音标,美式音标,中文释义,例句（四/五列），
 * 以及「单词, /音标/, 词性, 释义」+ 后续例句行的词表格式。
 */
export function parseBatchWords(text) {
  const source = String(text);
  if (isOfflineWordList(source)) {
    return { words: parseOfflineEntries(source).map(createWord), errors: [] };
  }

  const words = [];
  const errors = [];

  source.split(/\r?\n/).forEach((rawLine, index) => {
    const line = rawLine.trim();
    if (!line) return;
    const parts = line.split(/[,，]/).map((part) => part.trim());
    if (index === 0 && ['单词', 'word'].includes(parts[0].toLowerCase())) return;

    let input;
    if (parts.length === 3) {
      input = { word: parts[0], phoneticUK: parts[1], phoneticUS: '', meaning: parts[2], example: '' };
    } else if (parts.length >= 4) {
      input = {
        word: parts[0],
        phoneticUK: parts[1],
        phoneticUS: parts[2],
        meaning: parts[3],
        example: parts.slice(4).join('，'),
      };
    }

    if (!input?.word || !input?.meaning) {
      errors.push(`第 ${index + 1} 行：请提供单词和中文释义`);
      return;
    }
    words.push(createWord(input));
  });

  return { words, errors };
}

/** 拆分一行 CSV，支持双引号包裹与转义的双引号。 */
function splitCsvLine(line) {
  const cells = [];
  let cell = '';
  let quoted = false;

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (quoted) {
      if (char === '"') {
        if (line[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else {
          quoted = false;
        }
      } else {
        cell += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === ',') {
      cells.push(cell.trim());
      cell = '';
    } else {
      cell += char;
    }
  }
  cells.push(cell.trim());
  return cells;
}

/**
 * 解析 CSV：列顺序为 单词, 英音, 美音, 中文释义，可选的第五列作为例句。
 * 存在表头时自动跳过；兼容 BOM 与双引号包裹的字段。
 */
export function parseCsvWords(text) {
  const words = [];
  const errors = [];
  let isFirstRow = true;

  String(text).replace(/^\uFEFF/, '').split(/\r?\n/).forEach((rawLine, index) => {
    const line = rawLine.trim();
    if (!line) return;
    const parts = splitCsvLine(line);

    if (isFirstRow) {
      isFirstRow = false;
      if (['单词', 'word'].includes(parts[0].toLowerCase())) return;
    }

    let input;
    if (parts.length === 3) {
      input = { word: parts[0], phoneticUK: parts[1], phoneticUS: '', meaning: parts[2], example: '' };
    } else if (parts.length >= 4) {
      input = {
        word: parts[0],
        phoneticUK: parts[1],
        phoneticUS: parts[2],
        meaning: parts[3],
        example: parts.slice(4).join(','),
      };
    }

    if (!input?.word || !input?.meaning) {
      errors.push(`第 ${index + 1} 行：请提供单词和中文释义`);
      return;
    }
    words.push(createWord(input));
  });

  return { words, errors };
}
