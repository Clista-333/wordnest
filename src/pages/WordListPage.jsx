import { Link, useParams } from 'react-router-dom';
import WordMeaning from '../components/WordMeaning';

/** 纯文本列表视图：快速浏览单词本内的全部单词、音标与释义。 */
export default function WordListPage({ books }) {
  const { bookId } = useParams();
  const book = books.find((item) => item.id === bookId);
  const words = book?.words || [];

  if (!book) {
    return (
      <div className="page empty-state">
        <h1>单词本不存在</h1>
        <p>它可能已被删除，返回首页看看其他单词本。</p>
        <Link to="/" className="button button-primary">返回首页</Link>
      </div>
    );
  }

  return (
    <div className="page word-book-page">
      <Link to={`/book/${book.id}`} className="back-link">返回单词本</Link>
      <div className="book-page-header">
        <div>
          <span className="eyebrow">WORD LIST</span>
          <h1>{book.name}</h1>
          <p>共 {words.length} 个单词 · 按录入顺序排列</p>
        </div>
        <Link to={`/book/${book.id}`} className="button button-secondary">去学习</Link>
      </div>

      {words.length === 0 ? (
        <div className="empty-state compact">
          <h3>这个单词本还是空的</h3>
          <p>先在单词管理中录入或导入单词。</p>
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
