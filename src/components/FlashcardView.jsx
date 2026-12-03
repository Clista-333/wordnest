import { useEffect, useRef, useState } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { playWordAudio, stopAllAudio } from '../utils/dictionaryAudio';
import WordMeaning from './WordMeaning';

/**
 * 闪卡模式：正面只显示英文单词与发音按钮，点击卡片 3D 翻转查看释义与例句。
 * 通过左右滑动或底部按钮切换卡片，并按单词累计本模式的查看次数。
 */
export default function FlashcardView({ words, settings, onManage, onGrade, onFinish, onComplete, finishLabel = '返回' }) {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState('');
  const [completed, setCompleted] = useState(false);
  const [counts, setCounts] = useLocalStorage('wordnest.flashcard.v1', {});
  const countedId = useRef(null);
  const touchStart = useRef(null);
  const swiped = useRef(false);

  const card = words[index] || words[0];

  // 切换到新单词时停止播放、翻回正面，并累计查看次数。
  useEffect(() => {
    if (!card) return;
    stopAllAudio();
    setFlipped(false);
    setPlaying(false);
    setError('');
    if (countedId.current !== card.id) {
      countedId.current = card.id;
      setCounts((current) => ({ ...current, [card.id]: (Number(current[card.id]) || 0) + 1 }));
    }
  }, [card?.id]);

  useEffect(() => stopAllAudio, []);

  if (!card) {
    return (
      <div className="empty-state">
        <h2>还没有单词</h2>
        <p>先录入一些单词，再开始闪卡练习。</p>
        {onManage && <button type="button" className="button button-primary" onClick={onManage}>去录入单词</button>}
      </div>
    );
  }

  const go = (delta) => {
    const next = index + delta;
    if (next < 0 || next >= words.length) return;
    setIndex(next);
  };

  // 慢词复习沿用相同的记忆曲线评价；评价后自动切到下一张闪卡。
  const grade = (value) => {
    if (!card || !onGrade) return;
    stopAllAudio();
    setPlaying(false);
    setError('');
    onGrade(card.id, value);
    if (index === words.length - 1) {
      setCompleted(true);
      onComplete?.();
      return;
    }
    setIndex(index + 1);
  };

  const restart = () => {
    stopAllAudio();
    setIndex(0);
    setFlipped(false);
    setCompleted(false);
    setError('');
  };

  const play = async (event) => {
    event.stopPropagation();
    setError('');
    setPlaying(true);
    try {
      await playWordAudio(card.word, settings.accent);
    } catch (err) {
      setError(err.message);
    } finally {
      setPlaying(false);
    }
  };

  const flip = () => setFlipped((value) => !value);

  const handleCardClick = () => {
    // 滑动切换后浏览器仍可能触发 click，这里忽略一次，避免误翻转。
    if (swiped.current) {
      swiped.current = false;
      return;
    }
    flip();
  };

  const handleKeyDown = (event) => {
    if (event.target !== event.currentTarget) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      flip();
    }
  };

  const handleTouchStart = (event) => {
    const touch = event.changedTouches[0];
    touchStart.current = { x: touch.clientX, y: touch.clientY };
    swiped.current = false;
  };

  const handleTouchEnd = (event) => {
    if (!touchStart.current) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - touchStart.current.x;
    const dy = touch.clientY - touchStart.current.y;
    touchStart.current = null;
    if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy)) return;
    swiped.current = true;
    go(dx < 0 ? 1 : -1);
  };

  const views = Number(counts[card.id]) || 1;

  if (completed) {
    return (
      <div className="flashcard-view">
        <section className="study-complete" aria-live="polite">
          <h2>这一轮闪卡复习完成啦</h2>
          <p>标记为「认识」的慢词已自动移出清单，其余单词可以再继续巩固。</p>
          <div className="study-complete-actions">
            <button type="button" className="button button-secondary" onClick={restart}>再复习一遍</button>
            {onFinish && <button type="button" className="button button-primary" onClick={onFinish}>{finishLabel}</button>}
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="flashcard-view">
      <div className="flashcard-toolbar">
        <span className="flashcard-progress">{index + 1} <i>/</i> {words.length}</span>
        <span className="flashcard-views">本词已查看 {views} 次</span>
      </div>

      <div
        className={`flashcard-scene ${flipped ? 'is-flipped' : ''}`}
        role="button"
        tabIndex={0}
        aria-pressed={flipped}
        aria-label={flipped ? `翻回正面：${card.word}` : `翻转卡片查看「${card.word}」的释义`}
        onClick={handleCardClick}
        onKeyDown={handleKeyDown}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <div className="flashcard-inner">
          <div className="flashcard-face flashcard-front">
            <span className="flashcard-tag">英文</span>
            <strong className="flashcard-word">{card.word}</strong>
            <button
              type="button"
              className={`button flashcard-audio ${playing ? 'speaking' : ''}`}
              onClick={play}
              aria-label={`播放 ${card.word} 的发音`}
            >
              {playing ? '播放中…' : '播放发音'}
            </button>
            <span className="flashcard-tip">点击卡片翻转，查看中文释义</span>
          </div>

          <div className="flashcard-face flashcard-back">
            <span className="flashcard-tag">释义</span>
            <div className="flashcard-phonetics">
              <span><b>英</b>{card.phoneticUK || '—'}</span>
              <span><b>美</b>{card.phoneticUS || '—'}</span>
            </div>
            <p className="flashcard-meaning"><WordMeaning word={card} /></p>
            {card.example && <p className="flashcard-example">{card.example}</p>}
            <span className="flashcard-tip">点击卡片翻回正面</span>
          </div>
        </div>
      </div>

      {error && <p className="speak-error" role="alert">{error}</p>}

      <div className="flashcard-navigation">
        <button type="button" className="button button-secondary" onClick={() => go(-1)} disabled={index === 0}>上一个</button>
        <span className="flashcard-position">{index + 1} / {words.length}</span>
        <button type="button" className="button button-primary" onClick={() => go(1)} disabled={index === words.length - 1}>下一个</button>
      </div>

      {onGrade && (
        <div className="grade-actions" role="group" aria-label="复习评价">
          <button type="button" className="button grade-button grade-forget" onClick={() => grade('forget')} aria-label={`忘记 ${card.word}，10 分钟后重新复习`}>忘记</button>
          <button type="button" className="button grade-button grade-vague" onClick={() => grade('vague')} aria-label={`模糊 ${card.word}，保持当前复习间隔`}>模糊</button>
          <button type="button" className="button grade-button grade-know" onClick={() => grade('know')} aria-label={`认识 ${card.word}，进入下一复习阶段`}>认识</button>
        </div>
      )}
      {onGrade ? (
        <p className="study-hint">点击卡片翻转查看释义，再选择掌握情况<span className="mobile-only"> · 支持左右滑动</span></p>
      ) : (
        <p className="study-hint mobile-only">左右滑动卡片也可切换上一个 / 下一个</p>
      )}
    </div>
  );
}
