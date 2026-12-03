import { useEffect, useRef, useState } from 'react';
import Modal from './Modal';
import WordMeaning from './WordMeaning';
import { getMeaningParts } from '../utils/words';
import { checkAnswer, shuffleWords } from '../utils/dictation';
import { isLearnedWord, dateKeyOffset } from '../utils/review';
import { speak } from '../utils/speech';
import { playWordAudio, stopAllAudio } from '../utils/dictionaryAudio';

export default function DictationView({ book, settings, onClose, onComplete }) {
  const [phase, setPhase] = useState('setup');
  const [mode, setMode] = useState('en-zh');
  const [scope, setScope] = useState('all');
  const [randomCount, setRandomCount] = useState(Math.min(10, book.words.length));
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answer, setAnswer] = useState('');
  const [results, setResults] = useState([]);
  const [lastResult, setLastResult] = useState(null);
  const [speechError, setSpeechError] = useState('');
  const [notice, setNotice] = useState('');
  const nextTimer = useRef(null);
  const question = questions[currentIndex];
  const learnedWords = book.words.filter(isLearnedWord);
  // 昨日学习：learnedDate 为前一天的已学单词。
  const yesterdayWords = book.words.filter((word) => word.learnedDate === dateKeyOffset(-1));

  const exit = () => {
    window.clearTimeout(nextTimer.current);
    stopAllAudio();
    onClose();
  };

  useEffect(() => () => {
    window.clearTimeout(nextTimer.current);
    stopAllAudio();
  }, []);

  const playQuestion = async (target = question) => {
    if (!target) return;
    setSpeechError('');
    try {
      if (mode === 'en-zh') await playWordAudio(target.word, settings.accent);
      else await speak(getMeaningParts(target).meaning, 'zh-CN', { rate: 0.86 });
    } catch (error) {
      setSpeechError(error.message);
    }
  };

  // 每次进入新题目自动朗读一次；“重听”不限制次数。
  useEffect(() => {
    if (phase === 'question' && question) playQuestion(question);
    // 题目切换由 currentIndex 和 phase 驱动。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIndex, phase]);

  const start = (customQuestions = null) => {
    if (scope === 'yesterday' && !yesterdayWords.length) {
      setNotice('昨天没有学习新单词哦，今天继续加油！');
      return;
    }
    const sourceWords = scope === 'learned'
      ? learnedWords
      : scope === 'yesterday' ? yesterdayWords : book.words;
    const selected = customQuestions || (scope === 'random'
      ? shuffleWords(sourceWords).slice(0, Math.max(1, Math.min(Math.floor(Number(randomCount)) || 1, sourceWords.length)))
      : [...sourceWords]);
    if (!selected.length) return;
    window.clearTimeout(nextTimer.current);
    stopAllAudio();
    setQuestions(selected);
    setCurrentIndex(0);
    setResults([]);
    setAnswer('');
    setLastResult(null);
    setSpeechError('');
    setPhase('question');
  };

  const next = () => {
    window.clearTimeout(nextTimer.current);
    stopAllAudio();
    if (currentIndex + 1 >= questions.length) {
      const correct = results.filter((result) => result.correct).length;
      const count = questions.length;
      const accuracy = count ? Math.round((correct / count) * 100) : 0;
      onComplete?.({ count, correct, accuracy });
      setPhase('results');
      return;
    }
    setAnswer('');
    setLastResult(null);
    setCurrentIndex((index) => index + 1);
    setPhase('question');
  };

  const submit = (event) => {
    event.preventDefault();
    if (!question || phase !== 'question') return;
    stopAllAudio();
    const result = {
      question,
      answer: answer.trim(),
      correct: checkAnswer(question, answer, mode, settings.strictEnglish),
    };
    setResults((current) => [...current, result]);
    setLastResult(result);
    setPhase('feedback');
  };

  // 答案对比短暂停留后自动进入下一题，也可点击按钮立即继续。
  useEffect(() => {
    if (phase !== 'feedback') return undefined;
    nextTimer.current = window.setTimeout(next, 1800);
    return () => window.clearTimeout(nextTimer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, currentIndex]);

  const correctCount = results.filter((result) => result.correct).length;
  const wrongResults = results.filter((result) => !result.correct);
  const accuracy = results.length ? Math.round((correctCount / results.length) * 100) : 0;
  const correctAnswer = (target) => mode === 'en-zh' ? <WordMeaning word={target} /> : target.word;

  return (
    <div className="page dictation-page">
      <div className="dictation-header">
        <button type="button" className="back-link as-button" onClick={exit}>退出听写</button>
        <div>
          <span className="eyebrow">DICTATION</span>
          <h1>{book.name}</h1>
        </div>
        <span className="accent-chip">{settings.accent === 'en-US' ? '美式发音' : '英式发音'}</span>
      </div>

      {phase === 'setup' && !notice && (
        <Modal title="听写设置" onClose={exit} className="dictation-setup-modal">
          <div className="stack-form">
            <fieldset className="field-group">
              <legend>选择听写方式</legend>
              <div className="mode-options">
                <label className={mode === 'en-zh' ? 'selected' : ''}>
                  <input type="radio" name="dictation-mode" checked={mode === 'en-zh'} onChange={() => setMode('en-zh')} />
                  <strong>听英文，写中文</strong><small>播放单词读音，填写任一中文义项</small>
                </label>
                <label className={mode === 'zh-en' ? 'selected' : ''}>
                  <input type="radio" name="dictation-mode" checked={mode === 'zh-en'} onChange={() => setMode('zh-en')} />
                  <strong>听中文，写英文</strong><small>播放中文释义，拼写英文单词</small>
                </label>
              </div>
            </fieldset>
            <fieldset className="field-group">
              <legend>选择听写范围</legend>
              <label className="radio-row"><input type="radio" name="scope" checked={scope === 'all'} onChange={() => setScope('all')} />全部单词（{book.words.length} 个）</label>
              <label className="radio-row">
                <input type="radio" name="scope" checked={scope === 'yesterday'} onChange={() => setScope('yesterday')} />
                <span>昨日学习的单词 <span className="radio-count">({yesterdayWords.length} 个)</span></span>
              </label>
              <label className={`radio-row${learnedWords.length ? '' : ' is-disabled'}`}>
                <input type="radio" name="scope" checked={scope === 'learned'} onChange={() => setScope('learned')} disabled={!learnedWords.length} />
                <span>仅已学单词 <span className="radio-count">({learnedWords.length} 个)</span></span>
              </label>
              <label className="radio-row"><input type="radio" name="scope" checked={scope === 'random'} onChange={() => setScope('random')} />随机抽取</label>
              {scope === 'random' && (
                <label className="field random-count-field">
                  <span>抽取数量</span>
                  <input type="number" min="1" max={book.words.length} value={randomCount} onChange={(event) => setRandomCount(event.target.value)} />
                  <small>最多 {book.words.length} 个</small>
                </label>
              )}
            </fieldset>
            <div className="setup-summary">
              <span>英文口音：{settings.accent === 'en-US' ? '美式' : '英式'}</span>
              <span>英文判定：{settings.strictEnglish ? '区分大小写' : '忽略大小写'}</span>
            </div>
            <button type="button" className="button button-primary button-full" onClick={() => start()}>开始听写</button>
          </div>
        </Modal>
      )}

      {notice && (
        <Modal title="提示" onClose={() => setNotice('')}>
          <div className="stack-form">
            <p className="notice-text">{notice}</p>
            <button type="button" className="button button-primary button-full" onClick={() => setNotice('')}>知道了</button>
          </div>
        </Modal>
      )}

      {(phase === 'question' || phase === 'feedback') && question && (
        <section className="dictation-workspace">
          <div className="dictation-progress">
            <span>第 {currentIndex + 1} 题，共 {questions.length} 题</span>
            <span>已答对 {results.filter((result) => result.correct).length} 题</span>
          </div>
          <div className="progress-track"><span style={{ width: `${((currentIndex + (phase === 'feedback' ? 1 : 0)) / questions.length) * 100}%` }} /></div>

          <div className="dictation-card">
            <span className="dictation-mode-label">{mode === 'en-zh' ? '听英文 · 写中文' : '听中文 · 写英文'}</span>
            <button type="button" className={`dictation-audio ${phase === 'question' ? 'pulse' : ''}`} onClick={() => playQuestion()} aria-label="播放本题音频">
              <SpeakerIcon large />
              <span>播放音频</span>
            </button>
            <button type="button" className="text-button replay-button" onClick={() => playQuestion()}>没听清？重听</button>
            {speechError && <p className="speech-error" role="alert">{speechError}</p>}

            {phase === 'question' ? (
              <form onSubmit={submit} className="answer-form">
                <label className="field">
                  <span>{mode === 'en-zh' ? '输入你听到的中文释义' : '输入对应的英文单词'}</span>
                  <input
                    key={currentIndex}
                    autoFocus
                    autoComplete="off"
                    autoCapitalize={mode === 'zh-en' ? 'none' : 'sentences'}
                    spellCheck={mode !== 'zh-en'}
                    value={answer}
                    onChange={(event) => setAnswer(event.target.value)}
                    placeholder={mode === 'en-zh' ? '输入任一中文义项' : '输入英文拼写'}
                    lang={mode === 'en-zh' ? 'zh-CN' : 'en'}
                  />
                </label>
                <button type="submit" className="button button-primary button-full">提交答案</button>
                <small>直接按 Enter 也可以提交；未作答提交会记为错误。</small>
              </form>
            ) : (
              <div className={`answer-feedback ${lastResult.correct ? 'correct' : 'wrong'}`} aria-live="assertive">
                <strong>{lastResult.correct ? '回答正确' : '再记一下，下次会更好'}</strong>
                <div className="answer-comparison">
                  <p><span>正确答案</span><b>{correctAnswer(question)}</b></p>
                  <p><span>你的答案</span><b>{lastResult.answer || '（未作答）'}</b></p>
                </div>
                <button type="button" className="button button-primary button-full" onClick={next}>{currentIndex + 1 === questions.length ? '查看成绩' : '下一题'}</button>
                <small>将于 1.8 秒后自动继续</small>
              </div>
            )}
          </div>
        </section>
      )}

      {phase === 'results' && (
        <section className="results-view">
          <div className="results-hero">
            <div className="score-ring" style={{ '--score': `${accuracy * 3.6}deg` }} aria-label={`正确率 ${accuracy}%`}>
              <div><strong>{accuracy}<small>%</small></strong><span>正确率</span></div>
            </div>
            <div>
              <span className="eyebrow">PRACTICE COMPLETE</span>
              <h2>{accuracy === 100 ? '全部答对，漂亮！' : '完成比完美更重要。'}</h2>
              <p>本次完成 {results.length} 题，错题已经整理好，记得及时复习。</p>
            </div>
          </div>

          <div className="result-stats">
            <div><strong>{results.length}</strong><span>总题数</span></div>
            <div className="correct"><strong>{correctCount}</strong><span>答对</span></div>
            <div className="wrong"><strong>{wrongResults.length}</strong><span>答错</span></div>
          </div>

          {wrongResults.length > 0 ? (
            <section className="wrong-list-section">
              <div className="section-heading"><h2>本次错题</h2><span>点击“重听”巩固记忆</span></div>
              <ul className="wrong-list">
                {wrongResults.map((result, index) => (
                  <li key={result.question.id}>
                    <span className="wrong-number">{index + 1}</span>
                    <div className="wrong-word">
                      <strong>{result.question.word}</strong>
                      <span><WordMeaning word={result.question} /></span>
                      <small>你的答案：{result.answer || '（未作答）'}</small>
                    </div>
                    <button type="button" className="button button-secondary button-small" onClick={() => playQuestion(result.question)}>重听</button>
                  </li>
                ))}
              </ul>
            </section>
          ) : (
            <div className="perfect-note">没有错题，保持这个节奏！</div>
          )}

          <div className="results-actions">
            {wrongResults.length > 0 && <button type="button" className="button button-primary" onClick={() => start(wrongResults.map((result) => result.question))}>只练错题（{wrongResults.length}）</button>}
            <button type="button" className="button button-secondary" onClick={() => { stopAllAudio(); setPhase('setup'); }}>再练一次</button>
            <button type="button" className="button button-ghost" onClick={exit}>返回学习</button>
          </div>
          {speechError && <p className="speech-error" role="alert">{speechError}</p>}
        </section>
      )}
    </div>
  );
}

function SpeakerIcon({ large = false }) {
  return <svg viewBox="0 0 24 24" width={large ? 34 : 20} height={large ? 34 : 20} fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M11 5 6.5 9H3v6h3.5l4.5 4V5Z" /><path d="M15 9a4 4 0 0 1 0 6M18 6a8 8 0 0 1 0 12" /></svg>;
}
