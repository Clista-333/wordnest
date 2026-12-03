import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import StudyView from '../components/StudyView';
import { getDueWords } from '../utils/review';

export default function ReviewPage({ books, settings, onSettingsChange, onGradeWord }) {
  // 进入页面时冻结待复习列表：评价后单词会被安排到未来，本轮仍按原列表顺序走完。
  const [words] = useState(() => books.flatMap((book) => getDueWords(book.words || [])));
  const navigate = useNavigate();

  if (!words.length) {
    return (
      <div className="page empty-state">
        <h1>今天没有需要复习的单词</h1>
        <p>按记忆曲线，目前没有到期的单词。可以去学习新词，或明天再来看看。</p>
        <Link to="/" className="button button-primary">返回首页</Link>
      </div>
    );
  }

  return (
    <div className="page book-page">
      <Link to="/" className="back-link">返回首页</Link>
      <div className="book-page-header">
        <div>
          <span className="eyebrow">REVIEW</span>
          <h1>今日待复习</h1>
          <p>共 {words.length} 个单词到期 · 评价后自动进入下一个</p>
        </div>
      </div>
      <StudyView
        words={words}
        settings={settings}
        onSettingsChange={onSettingsChange}
        onGrade={onGradeWord}
        onFinish={() => navigate('/')}
      />
    </div>
  );
}
