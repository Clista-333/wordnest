/** 单词本导出：JSON 便于备份与程序处理，CSV 便于 Excel 查看和再导入。 */
import { getMeaningParts } from './words';

const CSV_HEADER = ['单词', '英音', '美音', '中文释义', '例句'];

function escapeCsv(value) {
  const text = String(value ?? '');
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function download(filename, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

function fileBaseName(book) {
  const name = String(book.name || '单词本').replace(/[\\/:*?"<>|]/g, '_').trim() || '单词本';
  return `${name}-${new Date().toISOString().slice(0, 10)}`;
}

function vocabulary(word) {
  return {
    word: word.word,
    phoneticUK: word.phoneticUK || '',
    phoneticUS: word.phoneticUS || '',
    ...getMeaningParts(word),
    example: word.example || '',
  };
}

export function exportBookAsJson(book) {
  const data = (book.words || []).map(vocabulary);
  download(`${fileBaseName(book)}.json`, JSON.stringify(data, null, 2), 'application/json;charset=utf-8');
}

export function exportBookAsCsv(book) {
  const rows = (book.words || []).map((word) => {
    const { partOfSpeech, meaning } = getMeaningParts(word);
    return [
      word.word,
      word.phoneticUK,
      word.phoneticUS,
      [partOfSpeech, meaning].filter(Boolean).join(' '),
      word.example,
    ].map(escapeCsv).join(',');
  });
  // 加 BOM，避免 Excel 打开中文乱码；导入时会自动去除。
  const content = `\uFEFF${[CSV_HEADER.join(','), ...rows].join('\n')}`;
  download(`${fileBaseName(book)}.csv`, content, 'text/csv;charset=utf-8');
}
