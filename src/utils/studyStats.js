import { createId } from './words';

/**
 * 学习行为记录：studyLogs 直接保存在 localStorage 的同名键中。
 * 每次完成学习 / 复习评价或听写时追加记录，统计面板据此派生每日数量、累计量、连续打卡和正确率。
 */
export const STUDY_LOGS_KEY = 'studyLogs';
export const STUDY_LOGS_EVENT = 'study-logs-changed';

const HEATMAP_DAYS = 35;

function pad(value) {
  return String(value).padStart(2, '0');
}

export function dateKey(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function readStudyLogs() {
  try {
    const saved = window.localStorage.getItem(STUDY_LOGS_KEY);
    const parsed = saved === null ? [] : JSON.parse(saved);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLogs(logs) {
  try {
    window.localStorage.setItem(STUDY_LOGS_KEY, JSON.stringify(logs));
    window.dispatchEvent(new CustomEvent(STUDY_LOGS_EVENT, { detail: { logs } }));
  } catch (error) {
    console.warn(`无法保存 ${STUDY_LOGS_KEY} 到 localStorage`, error);
  }
}

export function recordStudyLog({ type, count = 0, correct, accuracy }) {
  const safeCount = Math.max(0, Math.floor(Number(count) || 0));
  if (!['study', 'review', 'dictation'].includes(type) || safeCount <= 0) return;

  const entry = {
    id: createId(),
    type,
    date: dateKey(),
    count: safeCount,
    finishedAt: Date.now(),
  };
  if (type === 'dictation') {
    entry.correct = Math.max(0, Math.min(safeCount, Math.floor(Number(correct) || 0)));
    entry.accuracy = Math.max(0, Math.min(100, Math.round(Number(accuracy) || 0)));
  }

  const logs = [...readStudyLogs(), entry];
  writeLogs(logs);
  return logs;
}

function normalizeLogs(logs) {
  return (Array.isArray(logs) ? logs : []).filter((item) => item && item.date);
}

export function getStudyStats(logs) {
  const list = normalizeLogs(logs);
  const totalWords = list.reduce((sum, item) => sum + (Number(item.count) || 0), 0);
  const activeDates = new Set(list.map((item) => item.date));
  const dictationLogs = list
    .filter((item) => item.type === 'dictation')
    .sort((a, b) => (a.finishedAt || 0) - (b.finishedAt || 0));
  const dictationWords = dictationLogs.reduce((sum, item) => sum + (Number(item.count) || 0), 0);
  const dictationCorrect = dictationLogs.reduce((sum, item) => sum + (Number(item.correct) || 0), 0);
  const averageAccuracy = dictationWords ? Math.round((dictationCorrect / dictationWords) * 100) : 0;

  return {
    totalWords,
    activeDays: activeDates.size,
    streak: computeStreak(activeDates),
    dictationCount: dictationLogs.length,
    averageAccuracy,
    accuracyHistory: dictationLogs.map((item, index) => ({
      index: index + 1,
      date: item.date,
      accuracy: Number(item.accuracy) || 0,
    })),
  };
}

/** 当前连续打卡：若今天已打卡则从今天起算，否则从昨天起算；中断则归零。 */
export function computeStreak(activeDates) {
  const cursor = new Date();
  if (!activeDates.has(dateKey(cursor))) cursor.setDate(cursor.getDate() - 1);

  let streak = 0;
  while (activeDates.has(dateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

function heatLevel(count) {
  if (count <= 0) return 0;
  if (count < 5) return 1;
  if (count < 15) return 2;
  if (count < 30) return 3;
  return 4;
}

export function getHeatmap(logs, days = HEATMAP_DAYS) {
  const list = normalizeLogs(logs);
  const daily = new Map();
  list.forEach((item) => {
    daily.set(item.date, (daily.get(item.date) || 0) + (Number(item.count) || 0));
  });

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const start = new Date(today);
  start.setDate(start.getDate() - (days - 1));

  const cells = [];
  const cursor = new Date(start);
  while (cursor <= today) {
    const key = dateKey(cursor);
    const count = daily.get(key) || 0;
    cells.push({
      date: key,
      count,
      level: heatLevel(count),
      row: cursor.getDay(),
      // 从起始日期所在周开始按列排列，最近一个月会形成 5 周左右的 GitHub 风格方格。
      column: Math.floor((cursor - start) / 86400000 / 7),
      isToday: key === dateKey(today),
    });
    cursor.setDate(cursor.getDate() + 1);
  }
  return cells;
}
