import { useEffect, useRef } from 'react';
import * as echarts from 'echarts/core';
import { LineChart } from 'echarts/charts';
import { GridComponent, TooltipComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';

echarts.use([LineChart, GridComponent, TooltipComponent, CanvasRenderer]);

/** 听写历史正确率折线图；无历史记录时显示空状态。 */
export default function StatsAccuracyChart({ history = [], averageAccuracy = 0 }) {
  const chartRef = useRef(null);
  const instanceRef = useRef(null);

  useEffect(() => {
    if (!history.length || !chartRef.current) return undefined;

    const chart = echarts.init(chartRef.current);
    instanceRef.current = chart;

    const resize = () => chart.resize();
    const observer = new ResizeObserver(resize);
    observer.observe(chartRef.current);
    window.addEventListener('resize', resize);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', resize);
      chart.dispose();
      instanceRef.current = null;
    };
  }, [history.length]);

  useEffect(() => {
    if (!instanceRef.current || !history.length) return;
    instanceRef.current.setOption({
      color: ['#27745b'],
      grid: { left: 36, right: 18, top: 24, bottom: 40 },
      tooltip: {
        trigger: 'axis',
        formatter: (params) => {
          const point = params?.[0];
          if (!point) return '';
          return `第 ${point.dataIndex + 1} 次听写<br/>正确率：${point.data}%`;
        },
      },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: history.map((item) => item.index),
        axisLabel: { color: '#718079' },
        axisLine: { lineStyle: { color: '#dde6e0' } },
        name: '听写次数',
        nameTextStyle: { color: '#718079' },
      },
      yAxis: {
        type: 'value',
        min: 0,
        max: 100,
        axisLabel: { color: '#718079', formatter: '{value}%' },
        splitLine: { lineStyle: { color: '#eef3f0' } },
      },
      series: [{
        name: '正确率',
        type: 'line',
        smooth: true,
        symbolSize: 8,
        data: history.map((item) => item.accuracy),
        lineStyle: { width: 3 },
        areaStyle: { color: 'rgba(39, 116, 91, 0.12)' },
      }],
    }, true);
  }, [history]);

  if (!history.length) {
    return (
      <div className="stats-chart-empty">
        <strong>暂无听写记录</strong>
        <span>完成至少一次听写后，这里会展示历史正确率变化。</span>
      </div>
    );
  }

  return (
    <div className="stats-chart-wrap">
      <div ref={chartRef} className="stats-chart" role="img" aria-label={`听写历史正确率折线图，平均正确率 ${averageAccuracy}%`} />
    </div>
  );
}
