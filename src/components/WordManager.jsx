import { useState } from 'react';
import WordForm from './WordForm';
import BatchImport from './BatchImport';
import WordMeaning from './WordMeaning';
import { createWord } from '../utils/words';
import { exportBookAsCsv, exportBookAsJson } from '../utils/exportWords';

export default function WordManager({ book, onAddWords, onUpdateWord, onDeleteWord, notify }) {
  const [editor, setEditor] = useState(null);
  const [batchOpen, setBatchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const words = book.words || [];
  const filteredWords = words.filter((word) => `${word.word} ${word.meaning}`.toLowerCase().includes(query.trim().toLowerCase()));

  const saveWord = (input) => {
    if (editor.word) onUpdateWord(book.id, { ...editor.word, ...input });
    else onAddWords(book.id, [createWord(input)]);
    setEditor(null);
  };

  const removeWord = (word) => {
    if (window.confirm(`确定从单词本中删除「${word.word}」吗？`)) {
      onDeleteWord(book.id, word.id);
      notify('单词已删除');
    }
  };

  return (
    <section className="word-manager" aria-label="单词管理">
      <div className="manager-toolbar">
        <div>
          <h2>单词管理</h2>
          <p>共 {words.length} 个单词</p>
        </div>
        <div className="toolbar-actions">
          <button type="button" className="button button-secondary" onClick={() => setBatchOpen(true)}>批量导入</button>
          <button type="button" className="button button-secondary" disabled={!words.length} onClick={() => exportBookAsJson(book)}>导出 JSON</button>
          <button type="button" className="button button-secondary" disabled={!words.length} onClick={() => exportBookAsCsv(book)}>导出 CSV</button>
          <button type="button" className="button button-primary" onClick={() => setEditor({ word: null })}>＋ 添加单词</button>
        </div>
      </div>

      {words.length > 0 && (
        <label className="search-field">
          <span className="sr-only">搜索单词或释义</span>
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索单词或中文释义…" />
        </label>
      )}

      {words.length === 0 ? (
        <div className="empty-state compact">
          <h3>这个单词本还是空的</h3>
          <p>先录入几个单词，就可以开始学习和听写了。</p>
          <button type="button" className="button button-primary" onClick={() => setEditor({ word: null })}>录入第一个单词</button>
        </div>
      ) : filteredWords.length === 0 ? (
        <div className="empty-state compact"><h3>没有匹配的单词</h3><p>试试其他关键词。</p></div>
      ) : (
        <ul className="word-list">
          {filteredWords.map((word) => (
            <li key={word.id} className="word-list-item">
              <div className="word-list-content">
                <div className="word-list-title">
                  <strong>{word.word}</strong>
                  <span>英 {word.phoneticUK || '—'} · 美 {word.phoneticUS || '—'}</span>
                </div>
                <p><WordMeaning word={word} /></p>
                {word.example && <small>{word.example}</small>}
              </div>
              <div className="word-item-actions">
                <button type="button" className="button button-ghost button-small" onClick={() => setEditor({ word })}>编辑</button>
                <button type="button" className="button button-ghost button-small danger" onClick={() => removeWord(word)}>删除</button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {editor && <WordForm initialWord={editor.word} onClose={() => setEditor(null)} onSave={saveWord} />}
      {batchOpen && <BatchImport onClose={() => setBatchOpen(false)} onImport={(newWords) => { onAddWords(book.id, newWords); setBatchOpen(false); }} />}
    </section>
  );
}
