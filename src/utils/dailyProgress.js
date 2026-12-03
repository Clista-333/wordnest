/**
 * 每日学习进度管理。
 * 按日期存储当天已学习的新词数量，跨天自动重置。
 */

export const DAILY_PROGRESS_KEY = 'wordnest.dailyProgress.v1';
const STORAGE_KEY = DAILY_PROGRESS_KEY;

function todayKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

/** 读取今日已学新词数量；如果存储的日期不是今天，返回 0。 */
export function getDailyProgress() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { date: todayKey(), count: 0 };
    const data = JSON.parse(raw);
    if (data.date !== todayKey()) return { date: todayKey(), count: 0 };
    return { date: data.date, count: Math.max(0, Math.floor(Number(data.count) || 0)) };
  } catch {
    return { date: todayKey(), count: 0 };
  }
}

/** 增加今日已学新词数量，返回更新后的进度。 */
export function incrementDailyProgress(amount = 1) {
  const current = getDailyProgress();
  const next = { date: todayKey(), count: current.count + amount };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // localStorage 不可用时静默失败，不影响学习流程。
  }
  return next;
}

/** 重置今日进度（用于测试或手动清零）。 */
export function resetDailyProgress() {
  const next = { date: todayKey(), count: 0 };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}
