import { useState } from 'react';
import { Link } from 'react-router-dom';
import FlashcardView from '../components/FlashcardView';
import WordMeaning from '../components/WordMeaning';

/**
 * 反应慢词清单：收录在卡片学习中标记「模糊 / 忘记」的单词。
 * 点击单词进入闪卡复习；标记「认识」后自动移出，也可手动移除。
 */
export default function SlowWordsPage({ slowWords, books, settings, onGradeWord, onRemove }) {
  const [reviewWords, setReviewWords] = useState(null);
  const list = Array.isArray(slowWords) ? slowWords : [];

  const bookNameOf = (item) => books.find((book) => book.id === item.bookId)?.name || item.bookName || '未知单词本';

  // 从点击的单词开始，按清单顺序轮转复习；本次会话使用快照，评价过程中列表变化不影响进度。
  const startReview = (index) => {
    const ordered = [...list.slice(index), ...list.slice(0, index)].map((item) => ({
      id: item.id,
      word: item.word,
      phoneticUK: item.phoneticUK,
      phoneticUS: item.phoneticUS,
      partOfSpeech: item.partOfSpeech || '',
      meaning: item.meaning,
      example: item.example,
    }));
    if (ordered.length) setReviewWords(ordered);
  };

  const handleRemove = (item) => {
    if (window.confirm(`确定把「${item.word}」移出反应慢词清单吗？`)) onRemove(item.id);
  };

  if (reviewWords) {
    return (
      <div className="page book-page">
        <button type="button" className="back-link as-button" onClick={() => setReviewWords(null)}>返回清单</button>
        <div className="book-page-header">
          <div>
            <span className="eyebrow">SLOW WORDS</span>
            <h1>慢词闪卡复习</h1>
            <p>共 {reviewWords.length} 个单词 · 点击卡片翻转，标记「认识」后自动移出清单</p>
          </div>
        </div>
        <FlashcardView
          words={reviewWords}
          settings={settings}
          onGrade={onGradeWord}
          onFinish={() => setReviewWords(null)}
          finishLabel="返回清单"
        />
      </div>
    );
  }

  return (
    <div className="page slow-words-page">
      <Link to="/" className="back-link">返回首页</Link>
      <div className="book-page-header">
        <div>
          <span className="eyebrow">SLOW WORDS</span>
          <h1>反应慢词清单</h1>
          <p>共 {list.length} 个单词 · 点击单词进入闪卡复习</p>
        </div>
      </div>

      {list.length === 0 ? (
        <div className="empty-state compact">
          <h3>清单还是空的</h3>
          <p>在卡片学习中标记「模糊」或「忘记」的单词，会自动收进这里，方便集中攻克。</p>
          <Link to="/" className="button button-primary">返回首页</Link>
        </div>
      ) : (
        <ul className="slow-word-list">
          {list.map((item, index) => (
            <li key={item.id} className="slow-word-item">
              <button
                type="button"
                className="slow-word-main"
                onClick={() => startReview(index)}
                aria-label={`复习 ${item.word}`}
              >
                <span className="slow-word-head">
                  <strong lang="en">{item.word}</strong>
                  <span className="slow-word-phonetics">英 {item.phoneticUK || '—'} · 美 {item.phoneticUS || '—'}</span>
                </span>
                <span className="slow-word-meaning"><WordMeaning word={item} /></span>
                <span className="slow-word-book">来自「{bookNameOf(item)}」</span>
              </button>
              <button
                type="button"
                className="text-button danger slow-word-remove"
                onClick={() => handleRemove(item)}
                aria-label={`从清单移除 ${item.word}`}
              >
                移除
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
