import { getMeaningParts } from './words';

const normalizeEnglish = (value, strict) => {
  const normalized = String(value).trim().replace(/\s+/g, ' ');
  return strict ? normalized : normalized.toLowerCase();
};

const normalizeChinese = (value) => String(value)
  .trim()
  .replace(/[\s，。；、,.!?！？:：'"“”‘’]/g, '')
  .toLowerCase();

/** 中文释义按分号拆分义项，输入任一义项即正确。 */
export function getMeaningOptions(meaning) {
  return String(meaning).split(/[;；]/).map((item) => item.trim()).filter(Boolean);
}

/**
 * 英文支持严格/忽略大小写两种判定；中文先精确匹配，再做有限包含判断，
 * 以兼容“水”与“水；水域”等常见释义写法。
 */
export function checkAnswer(question, answer, mode, strictEnglish = false) {
  if (mode === 'zh-en') {
    return normalizeEnglish(answer, strictEnglish) === normalizeEnglish(question.word, strictEnglish);
  }

  const actual = normalizeChinese(answer);
  if (!actual) return false;
  return getMeaningOptions(getMeaningParts(question).meaning).some((option) => {
    const expected = normalizeChinese(option);
    return actual === expected || (actual.length >= 2 && (expected.includes(actual) || actual.includes(expected)));
  });
}

export function shuffleWords(words) {
  const result = [...words];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const target = Math.floor(Math.random() * (index + 1));
    [result[index], result[target]] = [result[target], result[index]];
  }
  return result;
}
