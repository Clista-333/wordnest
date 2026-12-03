import { useCallback, useEffect, useRef, useState } from 'react';
import { speak } from '../utils/speech';
import { playWordAudio, stopAllAudio } from '../utils/dictionaryAudio';
import { getMeaningParts } from '../utils/words';
import { getStage } from '../utils/review';
import WordMeaning from './WordMeaning';

const wait = (milliseconds) => new Promise((resolve) => window.setTimeout(resolve, milliseconds));

/** 把「英文例句 中文翻译」拆成上下两行；没有中文时只返回英文。 */
function splitExample(text) {
  const value = String(text || '').trim();
  if (!value) return { en: '', zh: '' };
  const index = value.search(/[\u4e00-\u9fa5]/);
  if (index < 0) return { en: value, zh: '' };
  if (index === 0) return { en: '', zh: value };
  return { en: value.slice(0, index).trim(), zh: value.slice(index).trim() };
}

export default function StudyView({ words, settings, onSettingsChange, onManage, onGrade, onFinish, onComplete, finishLabel = '返回首页' }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [stage, setStage] = useState('idle');
  const [error, setError] = useState('');
  const [completed, setCompleted] = useState(false);
  const runId = useRef(0);
  const currentIndexRef = useRef(0);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const cardRef = useRef(null);
  const touchStart = useRef(null);
  const currentWord = words[currentIndex];

  const cancelPlayback = useCallback(() => {
    runId.current += 1;
    stopAllAudio();
    setPlaying(false);
    setStage('idle');
  }, []);

  useEffect(() => () => {
    runId.current += 1;
    stopAllAudio();
  }, []);

  useEffect(() => {
    currentIndexRef.current = currentIndex;
    if (playing) cardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [currentIndex, playing]);

  /**
   * 自动播放状态机：按设置的模式朗读单词和/或释义，再按间隔切到下一词。
   * 每次运行持有唯一 runId；暂停或切词后，旧任务在所有 await 之后都会退出。
   */
  const startPlayback = async (startAt = currentIndexRef.current) => {
    if (!words.length) return;
    const thisRun = ++runId.current;
    const mode = settingsRef.current.autoPlayMode || 'word';
    stopAllAudio();
    setError('');
    setPlaying(true);
    let index = startAt;

    try {
      while (runId.current === thisRun) {
        currentIndexRef.current = index;
        setCurrentIndex(index);

        if (mode !== 'meaning') {
          setStage('word');
          const englishResult = await playWordAudio(words[index].word, settingsRef.current.accent);
          if (runId.current !== thisRun || englishResult.cancelled) return;
        }

        if (mode !== 'word') {
          setStage('meaning');
          const chineseResult = await speak(getMeaningParts(words[index]).meaning, 'zh-CN', { rate: 0.92 });
          if (runId.current !== thisRun || chineseResult.cancelled) return;
        }

        setStage('waiting');
        await wait(Number(settingsRef.current.autoPlayInterval));
        if (runId.current !== thisRun) return;
        if (index === words.length - 1) {
          setPlaying(false);
          setStage('idle');
          return;
        }
        index += 1;
      }
    } catch (speechError) {
      if (runId.current === thisRun) {
        setError(speechError.message);
        setPlaying(false);
        setStage('idle');
      }
    }
  };

  const playOnce = async (kind) => {
    if (!currentWord) return;
    cancelPlayback();
    const thisRun = runId.current;
    setError('');
    setStage(kind);
    try {
      if (kind === 'word') await playWordAudio(currentWord.word, settings.accent);
      else await speak(getMeaningParts(currentWord).meaning, 'zh-CN', { rate: 0.92 });
    } catch (speechError) {
      if (runId.current === thisRun) setError(speechError.message);
    } finally {
      if (runId.current === thisRun) setStage('idle');
    }
  };

  const goTo = (target) => {
    if (target < 0 || target >= words.length) return;
    const shouldContinue = playing;
    runId.current += 1;
    stopAllAudio();
    setPlaying(false);
    setStage('idle');
    setError('');
    setCompleted(false);
    currentIndexRef.current = target;
    setCurrentIndex(target);
    if (shouldContinue) startPlayback(target);
  };

  /** 复习评价：先停止当前播放，写入下一次复习时间，再自动滑到下一个单词。 */
  const handleGrade = (grade) => {
    if (!currentWord) return;
    runId.current += 1;
    stopAllAudio();
    setPlaying(false);
    setStage('idle');
    setError('');
    onGrade?.(currentWord.id, grade);

    const nextIndex = currentIndexRef.current + 1;
    if (nextIndex >= words.length) {
      setCompleted(true);
      onComplete?.();
      return;
    }
    currentIndexRef.current = nextIndex;
    setCurrentIndex(nextIndex);
  };

  useEffect(() => {
    const handleKey = (event) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
      if (event.key === 'ArrowLeft') goTo(currentIndexRef.current - 1);
      if (event.key === 'ArrowRight') goTo(currentIndexRef.current + 1);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  });

  // 播放模式菜单：移除 —— 点击自动播放直接按全局偏好启动。

  if (!words.length) {
    return (
      <div className="empty-state study-empty">
        <div className="empty-illustration" aria-hidden="true"><span>A</span><span>文</span></div>
        <h2>先加入一些单词吧</h2>
        <p>录入后即可在这里切换英美发音、自动播放和听写。</p>
        {onManage && <button type="button" className="button button-primary" onClick={onManage}>去录入单词</button>}
      </div>
    );
  }

  const seconds = Number(settings.autoPlayInterval) / 1000;
  const playMode = settings.autoPlayMode || 'word';
  const playHint = playMode === 'word'
    ? `自动播放：仅英文，${seconds} 秒后切词`
    : playMode === 'meaning'
      ? `自动播放：仅中文，${seconds} 秒后切词`
      : `自动播放：英文结束后立即读中文，${seconds} 秒后切词`;
  const example = currentWord.example ? splitExample(currentWord.example) : null;
  // 未学习过的新词：从未评价过（没有下次复习时间），仍停留在阶段 0。
  const isNewWord = !currentWord.isMastered
    && currentWord.nextReviewTime == null
    && getStage(currentWord) === 0;

  const handleTouchEnd = (event) => {
    if (!touchStart.current) return;
    const touch = event.changedTouches[0];
    const deltaX = touch.clientX - touchStart.current.x;
    const deltaY = touch.clientY - touchStart.current.y;
    if (Math.abs(deltaX) > 55 && Math.abs(deltaX) > Math.abs(deltaY) * 1.3) {
      goTo(currentIndexRef.current + (deltaX < 0 ? 1 : -1));
    }
    touchStart.current = null;
  };

  return (
    <section className="study-view" aria-label="卡片学习">
      <div className="study-toolbar">
        <div className="accent-picker" role="group" aria-label="英文发音口音">
          <span>发音</span>
          <button type="button" className={settings.accent === 'en-US' ? 'active' : ''} aria-pressed={settings.accent === 'en-US'} onClick={() => onSettingsChange({ accent: 'en-US' })}>美式</button>
          <button type="button" className={settings.accent === 'en-GB' ? 'active' : ''} aria-pressed={settings.accent === 'en-GB'} onClick={() => onSettingsChange({ accent: 'en-GB' })}>英式</button>
        </div>
        <span className="study-progress-text">{currentIndex + 1} <i>/</i> {words.length}</span>
      </div>

      <div className="progress-track" aria-hidden="true"><span style={{ width: `${((currentIndex + 1) / words.length) * 100}%` }} /></div>

      {completed ? (
        <section className="study-complete" aria-live="polite">
          <h2>这一轮已经过完啦</h2>
          <p>已按记忆曲线安排下一次复习，到期的单词会重新出现在「今日待复习」里。</p>
          <div className="study-complete-actions">
            <button type="button" className="button button-secondary" onClick={() => goTo(0)}>再过一遍</button>
            {onFinish && <button type="button" className="button button-primary" onClick={onFinish}>{finishLabel}</button>}
          </div>
        </section>
      ) : (
      <article
        ref={cardRef}
        className={`study-card ${playing ? 'is-playing' : ''} stage-${stage}`}
        aria-live="polite"
        onTouchStart={(event) => { touchStart.current = { x: event.touches[0].clientX, y: event.touches[0].clientY }; }}
        onTouchEnd={handleTouchEnd}
      >
        <div className="study-card-status">
          <span>{playing ? ({ word: '正在朗读单词', meaning: '正在朗读释义', waiting: '即将切换下一个' }[stage] || '自动播放') : '点击播放，听清每一个细节'}</span>
          {playing && <span className="playing-indicator" aria-label="正在自动播放"><i /><i /><i /></span>}
        </div>
        <div className="word-display">
          <h2 lang="en">{currentWord.word}</h2>
          <div className="phonetic-row">
            <span><b>英</b>{currentWord.phoneticUK || '—'}</span>
            <span><b>美</b>{currentWord.phoneticUS || '—'}</span>
          </div>
        </div>
        <div className="meaning-display">
          <span>中文释义</span>
          <p><WordMeaning word={currentWord} /></p>
        </div>
        <div className="example-block">
          {example?.en && <p className="example-en" lang="en">{example.en}</p>}
          {example?.zh && <p className="example-zh" lang="zh-CN">{example.zh}</p>}
        </div>
        <div className="speak-actions">
          <button type="button" className={`button speak-button ${stage === 'word' ? 'speaking' : ''}`} onClick={() => playOnce('word')} aria-label={`朗读英文单词 ${currentWord.word}`}>
            <SpeakerIcon /> 播放单词
          </button>
          <button type="button" className={`button speak-button secondary ${stage === 'meaning' ? 'speaking' : ''}`} onClick={() => playOnce('meaning')} aria-label={`朗读中文释义 ${getMeaningParts(currentWord).meaning}`}>
            <SpeakerIcon /> 播放释义
          </button>
        </div>
        {onGrade && (isNewWord ? (
          <div className="learn-actions">
            <button
              type="button"
              className="button button-primary learn-button"
              onClick={() => handleGrade('learn')}
              aria-label={`学会了 ${currentWord.word}，进入下一个新词`}
            >
              学会了，下一个
            </button>
          </div>
        ) : (
          <div className="grade-actions" role="group" aria-label="复习评价">
            <button type="button" className="button grade-button grade-forget" onClick={() => handleGrade('forget')} aria-label={`忘记 ${currentWord.word}，10 分钟后重新复习`}>忘记</button>
            <button type="button" className="button grade-button grade-vague" onClick={() => handleGrade('vague')} aria-label={`模糊 ${currentWord.word}，保持当前复习间隔`}>模糊</button>
            <button type="button" className="button grade-button grade-know" onClick={() => handleGrade('know')} aria-label={`认识 ${currentWord.word}，进入下一复习阶段`}>认识</button>
          </div>
        ))}
      </article>
      )}

      {error && <p className="speech-error" role="alert">{error}</p>}

      <div className="study-navigation">
        <button type="button" className="button button-secondary" disabled={currentIndex === 0} onClick={() => goTo(currentIndex - 1)} aria-label="上一个单词">上一个</button>
        <button
          type="button"
          className={`button auto-play-button ${playing ? 'is-active' : ''}`}
          onClick={() => { if (playing) cancelPlayback(); else startPlayback(); }}
          aria-label={playing ? '暂停自动播放' : '开始自动播放'}
        >
          {playing ? <><PauseIcon /> 暂停</> : <><PlayIcon /> 自动播放</>}
        </button>
        <button type="button" className="button button-secondary" disabled={currentIndex === words.length - 1} onClick={() => goTo(currentIndex + 1)} aria-label="下一个单词">下一个</button>
      </div>
      {!completed && (
        <p className="study-hint">
          {playHint}
          <span className="mobile-only"> · 左右滑动卡片可切词</span>
          {onGrade && (isNewWord ? ' · 点击「学会了，下一个」标记为已学' : ' · 用「忘记 / 模糊 / 认识」安排下次复习')}
        </p>
      )}
    </section>
  );
}

function SpeakerIcon() {
  return <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M11 5 6.5 9H3v6h3.5l4.5 4V5Z" /><path d="M15 9a4 4 0 0 1 0 6M18 6a8 8 0 0 1 0 12" /></svg>;
}
function PlayIcon() {
  return <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="m8 5 11 7-11 7V5Z" /></svg>;
}
function PauseIcon() {
  return <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M7 5h4v14H7zM14 5h4v14h-4z" /></svg>;
}
