/**
 * 艾宾浩斯记忆曲线复习调度。
 * stage 0 表示刚遗忘或新词，阶段越高间隔越长；到达最高阶段视为已掌握。
 */
const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;

// 索引即阶段：0 阶段 10 分钟，之后依次 1 / 2 / 4 / 7 / 15 天。
export const REVIEW_INTERVALS = [
  10 * MINUTE,
  1 * DAY,
  2 * DAY,
  4 * DAY,
  7 * DAY,
  15 * DAY,
];

export const MAX_STAGE = REVIEW_INTERVALS.length - 1;

export function getStage(word) {
  const stage = Number(word?.stage);
  if (!Number.isFinite(stage)) return 0;
  return Math.min(Math.max(Math.floor(stage), 0), MAX_STAGE);
}

/** nextReviewTime 缺失的老数据按“立即到期”处理。 */
/** 只有被评价过（nextReviewTime 有值）且已到期的单词才算待复习。 */
export function isDue(word, now = Date.now()) {
  if (word?.isMastered) return false;
  if (word?.nextReviewTime == null) return false;
  return Number(word.nextReviewTime) <= now;
}

export function getDueWords(words = [], now = Date.now()) {
  return words.filter((word) => isDue(word, now));
}

/** 已学单词：被评价过（有下次复习时间）或已经掌握。 */
export function isLearnedWord(word) {
  return Boolean(word) && (word.isMastered === true || word.nextReviewTime != null);
}

/** 本地日期键：YYYY-MM-DD，用于按天记录与筛选学习数据。 */
export function dateKey(timestamp = Date.now()) {
  const date = new Date(timestamp);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

/** 相对今天偏移若干天的日期键，offsetDays 为 -1 时即昨天。 */
export function dateKeyOffset(offsetDays = 0, base = Date.now()) {
  const date = new Date(base);
  date.setDate(date.getDate() + offsetDays);
  return dateKey(date.getTime());
}

/**
 * 根据复习反馈计算下一次复习时间：
 * 学会了（新词首次学习）：从阶段 0 起步，10 分钟后首次复习；
 * 忘记：回到阶段 0，10 分钟后再次出现；
 * 模糊：停留在当前阶段，间隔不变；
 * 认识：进入下一阶段，达到最高阶段后标记为已掌握。
 */
export function applyReviewGrade(word, grade, now = Date.now()) {
  const stage = getStage(word);
  let nextStage;
  let isMastered = false;

  if (grade === 'forget' || grade === 'learn') {
    nextStage = 0;
  } else if (grade === 'vague') {
    nextStage = stage;
  } else {
    nextStage = Math.min(stage + 1, MAX_STAGE);
    isMastered = nextStage >= MAX_STAGE;
  }

  return {
    ...word,
    stage: nextStage,
    isMastered,
    nextReviewTime: now + REVIEW_INTERVALS[nextStage],
    // 学会新词或点击「认识」时记录学习日期，供「昨日学习」等场景筛选。
    ...(grade === 'learn' || grade === 'know' ? { learnedDate: dateKey(now) } : {}),
  };
}
