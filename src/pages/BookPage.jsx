import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import StudyView from '../components/StudyView';
import FlashcardView from '../components/FlashcardView';
import WordManager from '../components/WordManager';
import DictationView from '../components/DictationView';
import { recordStudyLog } from '../utils/studyStats';

export default function BookPage(props) {
  const { bookId } = useParams();
  const book = props.books.find((item) => item.id === bookId);
  const [tab, setTab] = useState('study');
  const [dictating, setDictating] = useState(false);

  useEffect(() => {
    setTab('study');
    setDictating(false);
  }, [bookId]);

  if (!book) {
    return (
      <div className="page empty-state">
        <h1>没有找到这个单词本</h1>
        <p>它可能已被删除，或者链接已经失效。</p>
        <Link to="/" className="button button-primary">返回首页</Link>
      </div>
    );
  }

  if (dictating) {
    return (
      <DictationView
        book={book}
        settings={props.settings}
        onClose={() => setDictating(false)}
        notify={props.notify}
        onComplete={(result) => recordStudyLog({ type: 'dictation', count: result.count, correct: result.correct, accuracy: result.accuracy })}
      />
    );
  }

  return (
    <div className="page book-page">
      <Link to="/" className={`back-link ${tab === 'study' || tab === 'flash' ? 'back-link--inline' : ''}`}>返回全部单词本</Link>
      <div className="book-page-header">
        <div>
          <span className="eyebrow">WORD BOOK</span>
          <h1>{book.name}</h1>
          <p>{book.words.length} 个单词 · 创建于 {new Date(book.createdAt).toLocaleDateString('zh-CN')}</p>
        </div>
        <button type="button" className="button button-dark" disabled={!book.words.length} onClick={() => setDictating(true)}>听写练习</button>
      </div>

      <div className="study-tabs" role="tablist" aria-label="单词本功能">
        <button type="button" role="tab" aria-selected={tab === 'study'} className={tab === 'study' ? 'active' : ''} onClick={() => setTab('study')}>卡片学习</button>
        <button type="button" role="tab" aria-selected={tab === 'flash'} className={tab === 'flash' ? 'active' : ''} onClick={() => setTab('flash')}>闪卡模式</button>
        <button type="button" role="tab" aria-selected={tab === 'manage'} className={tab === 'manage' ? 'active' : ''} onClick={() => setTab('manage')}>单词管理</button>
      </div>

      {tab === 'study' ? (
        <StudyView key={book.id} words={book.words} settings={props.settings} onSettingsChange={props.onSettingsChange} onManage={() => setTab('manage')} onGrade={props.onGradeWord} />
      ) : tab === 'flash' ? (
        <FlashcardView key={book.id} words={book.words} settings={props.settings} onManage={() => setTab('manage')} />
      ) : (
        <WordManager book={book} onAddWords={props.onAddWords} onUpdateWord={props.onUpdateWord} onDeleteWord={props.onDeleteWord} notify={props.notify} />
      )}
    </div>
  );
}
