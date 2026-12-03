import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getAvailableVoices, isSpeechSupported } from '../utils/speech';

/**
 * 读取 Web Speech 语音状态。Chrome/Edge/Firefox 对 voiceschanged 事件的触发时机不一致：
 * - Chrome 只在首次 getVoices() 后触发一次，错过就不再触发
 * - Firefox 会在首次 getVoices() 后触发一次，后续调也不会再触发
 *
 * 所以不能只依赖 voiceschanged，需要 setTimeout 主动重试几次，确保在 voices 异步加载完成后拿到数据。
 */
export function useSpeechVoices() {
  const supported = isSpeechSupported();
  const [voices, setVoices] = useState(() => getAvailableVoices());
  const retriesRef = useRef(0);

  const refresh = useCallback(() => setVoices(getAvailableVoices()), []);

  useEffect(() => {
    if (!supported) return undefined;

    const scheduleRetry = () => {
      if (retriesRef.current >= 6) return; // 最多轮询 6 次（累计约 1.6s）
      retriesRef.current += 1;
      window.setTimeout(() => {
        const next = getAvailableVoices();
        setVoices(next);
        if (!next.length) scheduleRetry();
      }, 120 * retriesRef.current); // 递增间隔：120/240/360/480/600/720ms
    };

    // 部分浏览器需要主动触发 getVoices() 才会异步加载列表
    window.speechSynthesis.getVoices();
    refresh();
    scheduleRetry();

    // voiceschanged 作为兜底
    const onChanged = () => { refresh(); };
    window.speechSynthesis.addEventListener('voiceschanged', onChanged);

    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', onChanged);
    };
  }, [refresh, supported]);

  return useMemo(() => {
    const normalized = voices.map((voice) => ({
      voice,
      lang: String(voice.lang || '').replace('_', '-').toLowerCase(),
    }));

    const exactZh = normalized.filter((item) => item.lang === 'zh-cn');
    const anyZhOrCmn = normalized.filter((item) => item.lang.includes('zh') || item.lang.includes('cmn'));

    return {
      supported,
      voices,
      hasChinese: anyZhOrCmn.length > 0,
      zhCnCount: exactZh.length,
      zhVoiceCount: anyZhOrCmn.length,
      hasAnyVoice: voices.length > 0,
    };
  }, [supported, voices]);
}
