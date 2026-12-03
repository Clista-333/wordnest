import { useState } from 'react';
import { Link } from 'react-router-dom';
import Modal from '../components/Modal';
import { getDueWords, isLearnedWord } from '../utils/review';

const dateFormatter = new Intl.DateTimeFormat('zh-CN', { year: 'numeric', month: 'short', day: 'numeric' });

export default function HomePage({ books, slowCount = 0, dailyProgress = { count: 0 }, dailyGoal = 20, onCreate, onRename, onDelete }) {
  const [bookModal, setBookModal] = useState(null);
  const dueCount = books.reduce((sum, book) => sum + getDueWords(book.words || []).length, 0);
  const totalWordCount = books.reduce((sum, book) => sum + (book.words || []).length, 0);
  const learnedCount = books.reduce((sum, book) => sum + (book.words || []).filter(isLearnedWord).length, 0);

  const handleSubmit = (name) => {
    if (bookModal.type === 'create') onCreate(name);
    else onRename(bookModal.book.id, name);
    setBookModal(null);
  };

  const removeBook = (book) => {
    if (window.confirm(`确定删除「${book.name}」吗？其中 ${book.words.length} 个单词也会一并删除，此操作不可恢复。`)) {
      onDelete(book.id);
    }
  };

  return (
    <div className="page home-page">
      <section className="hero-section">
        <div className="hero-text">
          <span className="eyebrow">YOUR VOCABULARY, YOUR PACE</span>
          <h1>今天，也认识几个新单词。</h1>
          <p>整理自己的词库，用听、读、写让记忆更扎实。</p>
          <div className="hero-progress-row">
            <div className="hero-progress" role="status" aria-label={`今日已学 ${dailyProgress.count}，目标 ${dailyGoal} 个新词`}>
              <div className="hero-progress-info">
                <span className="hero-progress-label">今日已学</span>
                <span className="hero-progress-num">
                  <strong>{dailyProgress.count}</strong>
                  <span> / 目标 {dailyGoal}</span>
                  {dailyProgress.count >= dailyGoal && <span className="hero-progress-badge">已完成</span>}
                </span>
              </div>
              <div className="hero-progress-track">
                <div className="hero-progress-fill" style={{ width: `${Math.min(100, (dailyProgress.count / dailyGoal) * 100)}%` }} />
              </div>
            </div>
            <button type="button" className="button button-primary create-book-button create-book-button--compact" onClick={() => setBookModal({ type: 'create' })}>
              <span aria-hidden="true">＋</span> 新建单词本
            </button>
          </div>
        </div>
        <button type="button" className="button button-primary create-book-button" onClick={() => setBookModal({ type: 'create' })}>
          <span aria-hidden="true">＋</span> 新建单词本
        </button>
      </section>

      {books.length > 0 && (
        <div className="home-entries">
          <Link to="/review" className={`review-entry ${dueCount > 0 ? 'has-due' : ''}`} aria-label={`今日待复习 ${dueCount} 个单词`}>
            <span className="review-entry-icon" aria-hidden="true">复</span>
            <span className="review-entry-text">
              <strong>{dueCount > 0 ? `今日待复习（${dueCount} 个）` : '今日待复习'}</strong>
              <span>{dueCount > 0 ? '这些单词已到复习时间，趁热过一遍记得更牢。' : '今天没有到期的单词，继续保持。'}</span>
            </span>
          </Link>
          <Link to="/slow" className="review-entry slow-entry" aria-label={`反应慢词清单，共 ${slowCount} 个单词`}>
            <span className="review-entry-icon slow-entry-icon" aria-hidden="true">慢</span>
            <span className="review-entry-text">
              <strong>反应慢词清单（{slowCount} 个）</strong>
              <span>{slowCount > 0 ? '这些词记得还不够牢，点进去集中复习。' : '标记「模糊」或「忘记」的单词会自动收进这里。'}</span>
            </span>
          </Link>
        </div>
      )}

      <div className="section-heading">
        <div className="section-heading-main">
          <h2>我的单词本</h2>
          <span className="section-heading-meta">{books.length} 本 · {totalWordCount} 个单词</span>
        </div>
        <Link to="/learned" className="learned-entry" aria-label={`已学单词库，共 ${learnedCount} 个单词`}>
          <LearnedIcon />
          已学单词库 ({learnedCount})
        </Link>
      </div>

      {books.length === 0 ? (
        <section className="empty-state">
          <div className="empty-illustration" aria-hidden="true"><span>A</span><span>文</span></div>
          <h2>从第一个单词本开始</h2>
          <p>可以按考试、主题或日常场景整理，例如「四级词汇」「旅行英语」。</p>
          <button type="button" className="button button-primary" onClick={() => setBookModal({ type: 'create' })}>创建单词本</button>
        </section>
      ) : (
        <div className="book-grid">
          {books.map((book, index) => (
            <article className="book-card" key={book.id} style={{ '--card-order': index % 4 }}>
              <Link to={`/book/${book.id}`} className="book-card-main" aria-label={`打开单词本 ${book.name}`}>
                <span className="book-symbol" aria-hidden="true">{book.name.trim().charAt(0).toUpperCase() || '词'}</span>
                <div className="book-card-title">
                  <h3>{book.name}</h3>
                  <p>创建于 {dateFormatter.format(new Date(book.createdAt))}</p>
                </div>
              </Link>
              <div className="book-card-side">
                <span className="book-count">{book.words.length} 词</span>
                <Link to={`/book/${book.id}`} className="book-enter">开始学习</Link>
                <div className="book-card-actions">
                  <Link to={`/book/${book.id}/all`} className="text-button view-all">查看全部</Link>
                  <button type="button" className="text-button" onClick={() => setBookModal({ type: 'rename', book })}>重命名</button>
                  <button type="button" className="text-button danger" onClick={() => removeBook(book)}>删除</button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {bookModal && (
        <BookNameModal
          title={bookModal.type === 'create' ? '新建单词本' : '重命名单词本'}
          initialName={bookModal.book?.name || ''}
          onClose={() => setBookModal(null)}
          onSubmit={handleSubmit}
        />
      )}
    </div>
  );
}

function LearnedIcon() {
  return (
    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="m8 12.4 2.6 2.6L16 9.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function BookNameModal({ title, initialName, onClose, onSubmit }) {
  const [name, setName] = useState(initialName);
  const [error, setError] = useState('');

  const submit = (event) => {
    event.preventDefault();
    if (!name.trim()) {
      setError('请输入单词本名称');
      return;
    }
    onSubmit(name);
  };

  return (
    <Modal title={title} onClose={onClose} className="modal-small">
      <form onSubmit={submit} className="stack-form">
        <label className="field">
          <span>单词本名称</span>
          <input autoFocus maxLength={40} value={name} onChange={(event) => { setName(event.target.value); setError(''); }} placeholder="例如：四级核心词汇" aria-describedby={error ? 'book-name-error' : undefined} />
        </label>
        {error && <p className="form-error" id="book-name-error" role="alert">{error}</p>}
        <div className="modal-actions">
          <button type="button" className="button button-secondary" onClick={onClose}>取消</button>
          <button type="submit" className="button button-primary">保存</button>
        </div>
      </form>
    </Modal>
  );
}
