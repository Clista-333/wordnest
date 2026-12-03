import { useEffect, useMemo } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import StatsAccuracyChart from '../components/StatsAccuracyChart';
import { dateKey, getHeatmap, getStudyStats, readStudyLogs, STUDY_LOGS_EVENT, STUDY_LOGS_KEY } from '../utils/studyStats';

const WEEKDAY_LABELS = ['日', '一', '二', '三', '四', '五', '六'];
const TYPE_LABELS = {
  study: '学习',
  review: '复习',
  dictation: '听写',
};

export default function StatsPage({ dailyProgress = { count: 0 }, dailyGoal = 20 }) {
  const [logs, setLogs] = useLocalStorage(STUDY_LOGS_KEY, []);

  // 其他页面写入学习记录后，当前统计页立即刷新。
  useEffect(() => {
    const refresh = () => setLogs(readStudyLogs());
    window.addEventListener(STUDY_LOGS_EVENT, refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener(STUDY_LOGS_EVENT, refresh);
      window.removeEventListener('storage', refresh);
    };
  }, [setLogs]);

  const stats = useMemo(() => getStudyStats(logs), [logs, dailyProgress.date]);
  const heatmap = useMemo(() => getHeatmap(logs), [logs, dailyProgress.date]);
  const typeCounts = useMemo(() => {
    const counts = { study: 0, review: 0, dictation: 0 };
    logs.forEach((item) => {
      if (counts[item.type] !== undefined) counts[item.type] += Number(item.count) || 0;
    });
    return counts;
  }, [logs]);
  const todayReviewCount = useMemo(() => {
    const today = dateKey();
    return logs.reduce((sum, item) => (
      item.type === 'review' && item.date === today ? sum + (Number(item.count) || 0) : sum
    ), 0);
  }, [logs, dailyProgress.date]);
  const weeks = Math.max(...heatmap.map((cell) => cell.column), 0) + 1;

  return (
    <div className="page stats-page">
      <div className="book-page-header">
        <div>
          <span className="eyebrow">STATS</span>
          <h1>学习数据</h1>
          <p>每次学习与复习评价实时记录，听写完成后同步正确率。</p>
        </div>
      </div>

      <section className="stats-cards" aria-label="学习汇总">
        <article className="stat-card">
          <span className="stat-label">今日新词</span>
          <strong className="stat-value">{dailyProgress.count}<small> / {dailyGoal}</small></strong>
          <small>{dailyProgress.count >= dailyGoal ? '今日目标已完成' : `今日目标 ${dailyGoal} 个新词`}</small>
        </article>
        <article className="stat-card">
          <span className="stat-label">今日复习</span>
          <strong className="stat-value">{todayReviewCount}</strong>
          <small>按今天完成的复习评价累计</small>
        </article>
        <article className="stat-card">
          <span className="stat-label">累计学习单词数</span>
          <strong className="stat-value">{stats.totalWords}</strong>
          <small>学习 + 复习 + 听写累计完成量</small>
        </article>
        <article className="stat-card">
          <span className="stat-label">连续打卡</span>
          <strong className="stat-value">{stats.streak}<small> 天</small></strong>
          <small>今天已完成时计入当天</small>
        </article>
        <article className="stat-card">
          <span className="stat-label">累计打卡</span>
          <strong className="stat-value">{stats.activeDays}<small> 天</small></strong>
          <small>只要当天完成任意学习行为即打卡</small>
        </article>
        <article className="stat-card">
          <span className="stat-label">听写平均正确率</span>
          <strong className="stat-value">{stats.averageAccuracy}<small>%</small></strong>
          <small>{stats.dictationCount} 次听写历史</small>
        </article>
      </section>

      <section className="stats-panel">
        <div className="section-heading">
          <div>
            <h2>最近一个月打卡</h2>
            <p>颜色越深，当天完成的单词量越多。</p>
          </div>
          <div className="heatmap-legend" aria-hidden="true">
            <span>少</span>
            <i className="level-0" />
            <i className="level-1" />
            <i className="level-2" />
            <i className="level-3" />
            <i className="level-4" />
            <span>多</span>
          </div>
        </div>

        <div className="heatmap-wrap">
          <ol className="heatmap-weekdays" aria-hidden="true">
            {WEEKDAY_LABELS.map((label, index) => (
              <li key={label} className={[1, 3, 5].includes(index) ? '' : 'empty'}>{label}</li>
            ))}
          </ol>
          <div className="heatmap-grid" style={{ '--weeks': weeks }} role="img" aria-label="最近 35 天学习打卡热力图">
            {heatmap.map((cell) => (
              <span
                key={cell.date}
                className={`heatmap-cell level-${cell.level}${cell.isToday ? ' is-today' : ''}`}
                style={{ gridRow: cell.row + 1, gridColumn: cell.column + 1 }}
                title={`${cell.date}：${cell.count} 个单词`}
                aria-label={`${cell.date} 学习 ${cell.count} 个单词`}
              />
            ))}
          </div>
        </div>
      </section>

      <div className="stats-panels">
        <section className="stats-panel">
          <div className="section-heading">
            <h2>行为分布</h2>
            <span>按单词量统计</span>
          </div>
          <ul className="behavior-list">
            {Object.entries(typeCounts).map(([type, count]) => (
              <li key={type}>
                <span>{TYPE_LABELS[type]}</span>
                <strong>{count}</strong>
              </li>
            ))}
          </ul>
        </section>

        <section className="stats-panel">
          <div className="section-heading">
            <div>
              <h2>听写历史正确率</h2>
              <p>最近 {stats.accuracyHistory.length} 次听写的正确率变化。</p>
            </div>
          </div>
          <StatsAccuracyChart history={stats.accuracyHistory} averageAccuracy={stats.averageAccuracy} />
        </section>
      </div>
    </div>
  );
}
