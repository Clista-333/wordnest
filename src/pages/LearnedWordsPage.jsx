import { Link } from 'react-router-dom';
import WordMeaning from '../components/WordMeaning';
import { isLearnedWord } from '../utils/review';

/** 全局已学单词库：汇总所有单词本中学习过的单词。 */
export default function LearnedWordsPage({ books }) {
  const words = books.flatMap((book) => (book.words || []).filter(isLearnedWord));

  return (
    <div className="page word-book-page">
      <Link to="/" className="back-link">返回首页</Link>
      <div className="book-page-header">
        <div>
          <span className="eyebrow">LEARNED WORDS</span>
          <h1>已学单词库</h1>
          <p>共 {words.length} 个单词 · 已按记忆曲线安排复习</p>
        </div>
      </div>

      {words.length === 0 ? (
        <div className="empty-state compact">
          <h3>还没有已学单词</h3>
          <p>在卡片学习中点击「学会了，下一个」后，单词会收录到这里。</p>
          <Link to="/" className="button button-primary">返回首页</Link>
        </div>
      ) : (
        <ol className="word-plain-list">
          {words.map((word, index) => (
            <li key={word.id} className="word-plain-item">
              <span className="word-plain-index" aria-hidden="true">{index + 1}</span>
              <div className="word-plain-body">
                <div className="word-plain-head">
                  <strong lang="en">{word.word}</strong>
                  <span className="word-plain-phonetics">英 {word.phoneticUK || '—'} · 美 {word.phoneticUS || '—'}</span>
                </div>
                <p><WordMeaning word={word} /></p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
