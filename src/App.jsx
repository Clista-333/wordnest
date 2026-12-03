import { useCallback, useEffect, useRef, useState } from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import Header from './components/Header';
import SettingsModal from './components/SettingsModal';
import HomePage from './pages/HomePage';
import BookPage from './pages/BookPage';
import ReviewPage from './pages/ReviewPage';
import SlowWordsPage from './pages/SlowWordsPage';
import StatsPage from './pages/StatsPage';
import WordListPage from './pages/WordListPage';
import LearnedWordsPage from './pages/LearnedWordsPage';
import { useLocalStorage } from './hooks/useLocalStorage';
import { useSpeechVoices } from './hooks/useSpeechVoices';
import { unlockSpeech } from './utils/speech';
import { createId, getMeaningParts } from './utils/words';
import { applyReviewGrade } from './utils/review';
import { DAILY_PROGRESS_KEY, getDailyProgress, incrementDailyProgress } from './utils/dailyProgress';
import { recordStudyLog, STUDY_LOGS_KEY } from './utils/studyStats';
import Modal from './components/Modal';
import { createDefaultBook, DEFAULT_BOOK_NAME, SEED_VERSION } from './data/defaultBook';

const RESET_KEYS = [
  'wordnest.books.v1',
  'wordnest.slowWords.v1',
  'wordnest.seed.v1',
  'wordnest.flashcard.v1',
  DAILY_PROGRESS_KEY,
  STUDY_LOGS_KEY,
];

const DEFAULT_SETTINGS = {
  accent: 'en-US',
  autoPlayInterval: 2000,
  autoPlayMode: 'word',
  strictEnglish: false,
  dailyGoal: 20,
};

export default function App() {
  const navigate = useNavigate();
  const [storedSettings, setStoredSettings] = useLocalStorage('wordnest.settings.v1', DEFAULT_SETTINGS);
  const [storedBooks, setBooks] = useLocalStorage('wordnest.books.v1', []);
  const [storedSlowWords, setSlowWords] = useLocalStorage('wordnest.slowWords.v1', []);
  const [seedVersion, setSeedVersion] = useLocalStorage('wordnest.seed.v1', '');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [dailyProgress, setDailyProgress] = useState(() => getDailyProgress());
  const [audioPrimed, setAudioPrimed] = useState(false);
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);
  const voiceStatus = useSpeechVoices();
  const settings = { ...DEFAULT_SETTINGS, ...storedSettings };
  const books = Array.isArray(storedBooks) ? storedBooks : [];
  const slowWords = Array.isArray(storedSlowWords) ? storedSlowWords : [];

  const notify = useCallback((message, type = 'success') => {
    window.clearTimeout(toastTimer.current);
    setToast({ message, type });
    toastTimer.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  // 首次打开生成默认词库；升级时拆分旧释义词性，并保留所有复习进度字段。
  useEffect(() => {
    if (seedVersion === SEED_VERSION) return;

    // v5 → v6 是一次"全新洗牌"：彻底清空旧的单词本、复习进度、慢词、学习日志、每日进度、闪卡计数，
    // 让 createDefaultBook() 生成干净的默认词库。设置（发音偏好、自动播放、每日目标）保留。
    if (seedVersion === 'exam-words-v5') {
      RESET_KEYS.forEach((key) => window.localStorage.removeItem(key));
      const freshDefault = createDefaultBook();
      setBooks([freshDefault]);
      setSlowWords([]);
      setDailyProgress(getDailyProgress());
      setSeedVersion(SEED_VERSION);
      return;
    }

    const freshDefault = createDefaultBook();
    const defaultParts = new Map(freshDefault.words.map((word) => [word.word.trim().toLowerCase(), word.partOfSpeech]));

    setBooks((current) => {
      const list = Array.isArray(current) ? current : [];
      const existing = list.find((book) => book.name === DEFAULT_BOOK_NAME);
      const defaultId = existing?.id || freshDefault.id;
      const next = existing ? list : [freshDefault, ...list];

      return next.map((book) => ({
        ...book,
        words: (book.words || []).map((word) => {
          // v1 把美式音标写进了 phoneticUK，升级时一并修正。
          const migrated = book.id === defaultId && seedVersion === 'exam-words-v1' && word.phoneticUK && !word.phoneticUS
            ? { ...word, phoneticUS: word.phoneticUK, phoneticUK: '' }
            : word;
          const parsed = getMeaningParts(migrated);
          const partOfSpeech = parsed.partOfSpeech
            || (book.id === defaultId ? defaultParts.get(migrated.word.trim().toLowerCase()) : '')
            || '';
          // 未学习过的单词（stage=0 且未掌握）不进入待复习队列。
          const nextReviewTime = migrated.stage === 0 && !migrated.isMastered ? null : migrated.nextReviewTime;
          return { ...migrated, partOfSpeech, meaning: parsed.meaning, nextReviewTime };
        }),
      }));
    });

    setSlowWords((current) => (Array.isArray(current) ? current : []).map((item) => {
      const parsed = getMeaningParts(item);
      return {
        ...item,
        partOfSpeech: parsed.partOfSpeech || defaultParts.get(item.word.trim().toLowerCase()) || '',
        meaning: parsed.meaning,
      };
    }));
    setSeedVersion(SEED_VERSION);
  }, [seedVersion, setBooks, setSlowWords, setSeedVersion]);

  // 独立的数据修正：确保未学习过的单词不进入待复习队列。
  // 不依赖 seedVersion，每次加载都检查，避免旧数据遗漏。
  useEffect(() => {
    setBooks((current) => {
      const list = Array.isArray(current) ? current : [];
      let changed = false;
      const next = list.map((book) => ({
        ...book,
        words: (book.words || []).map((word) => {
          if (word.stage === 0 && !word.isMastered && word.nextReviewTime != null) {
            changed = true;
            return { ...word, nextReviewTime: null };
          }
          return word;
        }),
      }));
      return changed ? next : current;
    });
  }, [setBooks]);

  useEffect(() => {
    const unlock = () => {
      unlockSpeech();
      setAudioPrimed(true);
    };
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      window.clearTimeout(toastTimer.current);
    };
  }, []);

  // 页面持续打开时也在午夜刷新进度；回到页面或其他标签页更新时同步日期与数量。
  useEffect(() => {
    let midnightTimer;
    const refresh = () => {
      const next = getDailyProgress();
      setDailyProgress((current) => (
        current.date === next.date && current.count === next.count ? current : next
      ));
    };
    const scheduleMidnightRefresh = () => {
      window.clearTimeout(midnightTimer);
      const now = new Date();
      const tomorrow = new Date(now);
      tomorrow.setHours(24, 0, 0, 50);
      midnightTimer = window.setTimeout(() => {
        setGoalModalOpen(false);
        refresh();
        scheduleMidnightRefresh();
      }, Math.max(1000, tomorrow.getTime() - now.getTime()));
    };
    const handleVisibility = () => {
      if (!document.hidden) refresh();
    };
    const handleStorage = (event) => {
      if (event.key === DAILY_PROGRESS_KEY) refresh();
    };

    refresh();
    scheduleMidnightRefresh();
    window.addEventListener('focus', refresh);
    window.addEventListener('storage', handleStorage);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.clearTimeout(midnightTimer);
      window.removeEventListener('focus', refresh);
      window.removeEventListener('storage', handleStorage);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  const updateSettings = (patch) => setStoredSettings((current) => ({ ...DEFAULT_SETTINGS, ...current, ...patch }));
  const createBook = (name) => {
    setBooks((current) => [...current, { id: createId(), name: name.trim(), createdAt: new Date().toISOString(), words: [] }]);
    notify(`已创建「${name.trim()}」`);
  };
  const renameBook = (bookId, name) => {
    setBooks((current) => current.map((book) => book.id === bookId ? { ...book, name: name.trim() } : book));
    notify('单词本已重命名');
  };
  const deleteBook = (bookId) => {
    setBooks((current) => current.filter((book) => book.id !== bookId));
    // 同步清理该单词本在反应慢词清单中的记录，避免留下脏数据。
    setSlowWords((current) => (Array.isArray(current) ? current.filter((item) => item.bookId !== bookId) : []));
    notify('单词本已删除');
  };
  const updateWords = (bookId, updater) => {
    setBooks((current) => current.map((book) => book.id === bookId ? { ...book, words: updater(book.words || []) } : book));
  };
  const addWords = (bookId, words) => {
    updateWords(bookId, (current) => [...current, ...words]);
    notify(words.length > 1 ? `已导入 ${words.length} 个单词` : '单词已保存');
  };
  const updateWord = (bookId, word) => {
    updateWords(bookId, (current) => current.map((item) => item.id === word.id ? word : item));
    notify('单词已更新');
  };
  const deleteWord = (bookId, wordId) => {
    updateWords(bookId, (current) => current.filter((word) => word.id !== wordId));
    setSlowWords((current) => (Array.isArray(current) ? current.filter((item) => item.id !== wordId) : []));
  };

  /** 复习评价：按艾宾浩斯曲线更新该词的 stage / nextReviewTime / isMastered。 */
  const gradeWord = (wordId, grade) => {
    const owner = books.find((book) => (book.words || []).some((word) => word.id === wordId));
    const target = owner?.words.find((word) => word.id === wordId);
    const wasNew = target && target.stage === 0 && !target.isMastered && target.nextReviewTime == null;

    setBooks((current) => current.map((book) => {
      const words = book.words || [];
      if (!words.some((word) => word.id === wordId)) return book;
      return { ...book, words: words.map((word) => (word.id === wordId ? applyReviewGrade(word, grade) : word)) };
    }));

    // 只有首次学习的新词才累加每日进度。
    if (wasNew) {
      const next = incrementDailyProgress(1);
      setDailyProgress(next);
      // 达到每日目标时弹出祝贺弹窗。
      if (next.count >= settings.dailyGoal && next.count - 1 < settings.dailyGoal) {
        setGoalModalOpen(true);
      }
    }

    if (!owner || !target) return;

    // 每次评价即时记录：首次学习记为新词，后续评价记为复习。
    recordStudyLog({ type: wasNew ? 'study' : 'review', count: 1 });

    if (grade === 'forget' || grade === 'vague') {
      // 模糊 / 忘记：自动收录进反应慢词清单，按单词 id 去重。
      setSlowWords((current) => {
        const list = Array.isArray(current) ? current : [];
        if (list.some((item) => item.id === wordId)) return list;
        return [{
          id: target.id,
          bookId: owner.id,
          bookName: owner.name,
          word: target.word,
          phoneticUK: target.phoneticUK || '',
          phoneticUS: target.phoneticUS || '',
          partOfSpeech: target.partOfSpeech || '',
          meaning: target.meaning,
          example: target.example || '',
          addedAt: Date.now(),
        }, ...list];
      });
    } else {
      // 认识：视为已掌握，自动移出清单。
      setSlowWords((current) => (Array.isArray(current) ? current.filter((item) => item.id !== wordId) : []));
    }
  };

  const removeSlowWord = (wordId) => {
    setSlowWords((current) => (Array.isArray(current) ? current.filter((item) => item.id !== wordId) : []));
    notify('已从反应慢词清单移除');
  };

  /**
   * 清空所有学习数据并重新生成内置词库。
   * 清除单词本、慢词清单、复习进度、闪卡次数与学习统计，保留发音和播放设置。
   */
  const resetLearningData = () => {
    const confirmed = window.confirm(
      '将清空全部单词本、反应慢词清单、复习进度、闪卡查看次数和学习统计，并重新生成内置「考试进阶词汇」。此操作不可恢复，确定继续吗？',
    );
    if (!confirmed) return;
    RESET_KEYS.forEach((key) => window.localStorage.removeItem(key));
    window.location.reload();
  };

  return (
    <div className="app-shell">
      <Header onSettings={() => setSettingsOpen(true)} />
      {!audioPrimed && <div className="audio-notice" role="status">点击页面任意位置后，即可启用音频播放</div>}
      <main className="app-main">
        <Routes>
          <Route path="/" element={<HomePage books={books} slowCount={slowWords.length} dailyProgress={dailyProgress} dailyGoal={settings.dailyGoal} onCreate={createBook} onRename={renameBook} onDelete={deleteBook} />} />
          <Route path="/review" element={<ReviewPage books={books} settings={settings} onSettingsChange={updateSettings} onGradeWord={gradeWord} />} />
          <Route path="/slow" element={<SlowWordsPage slowWords={slowWords} books={books} settings={settings} onSettingsChange={updateSettings} onGradeWord={gradeWord} onRemove={removeSlowWord} />} />
          <Route path="/stats" element={<StatsPage dailyProgress={dailyProgress} dailyGoal={settings.dailyGoal} />} />
          <Route path="/book/:bookId/all" element={<WordListPage books={books} />} />
          <Route path="/learned" element={<LearnedWordsPage books={books} />} />
          <Route path="/book/:bookId" element={<BookPage books={books} settings={settings} onSettingsChange={updateSettings} onAddWords={addWords} onUpdateWord={updateWord} onDeleteWord={deleteWord} onGradeWord={gradeWord} notify={notify} />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      {settingsOpen && <SettingsModal settings={settings} onChange={updateSettings} onClose={() => setSettingsOpen(false)} onResetData={resetLearningData} voiceStatus={voiceStatus} />}
      {goalModalOpen && (
        <Modal title="🎉 目标达成" onClose={() => setGoalModalOpen(false)} className="modal-small">
          <div className="goal-modal-content">
            <p className="goal-message">恭喜！您已完成今日的 <strong>{settings.dailyGoal}</strong> 个新词目标！</p>
            <p className="goal-detail">今日已学新词：{dailyProgress.count} / {settings.dailyGoal}</p>
            <div className="modal-actions">
              <button type="button" className="button button-secondary" onClick={() => { setGoalModalOpen(false); navigate('/'); }}>休息一下（退出学习）</button>
              <button type="button" className="button button-primary" onClick={() => setGoalModalOpen(false)}>继续学习</button>
            </div>
          </div>
        </Modal>
      )}
      <div className="toast-region" aria-live="polite" aria-atomic="true">
        {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
      </div>
    </div>
  );
}
