let speechVersion = 0;
let primed = false;

export function isSpeechSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
}

export function getAvailableVoices() {
  return isSpeechSupported() ? window.speechSynthesis.getVoices() : [];
}

/**
 * 查找匹配 lang 的语音。回退顺序：
 *   1) 精确匹配 zh-cn
 *   2) 前缀匹配 zh-cn-*（如 zh-cn-hk）
 *   3) 语言子串包含 zh 或 cmn（覆盖 zhangzhuang/cmn-Hans 等变体）
 *   4) 浏览器首个可用语音（系统默认）
 * 任何一步命中就返回，都没有返回 null，由调用方决定是否继续用系统默认发声。
 */
export function findVoice(lang) {
  const target = lang.replace('_', '-').toLowerCase();
  const voices = getAvailableVoices();
  if (!voices.length) return null;

  const normalized = voices.map((voice) => ({ voice, lang: String(voice.lang || '').replace('_', '-').toLowerCase() }));

  return (
    normalized.find((item) => item.lang === target)?.voice
    || normalized.find((item) => item.lang.startsWith(`${target}-`))?.voice
    || normalized.find((item) => item.lang.includes('zh') || item.lang.includes('cmn'))?.voice
    || voices[0]
  );
}

/** 首次真实用户交互时播放静音文本，解除部分浏览器的语音自动播放限制。 */
export function unlockSpeech() {
  if (!isSpeechSupported() || primed) return;
  primed = true;
  window.speechSynthesis.resume();
  const utterance = new SpeechSynthesisUtterance(' ');
  utterance.lang = 'zh-CN';
  utterance.volume = 0;
  window.speechSynthesis.speak(utterance);
}

/** 递增版本号使旧的自动播放任务失效，再停止当前朗读。 */
export function stopSpeech() {
  speechVersion += 1;
  if (isSpeechSupported()) window.speechSynthesis.cancel();
}

/**
 * 使用 Web Speech API 朗读文本。Promise 在朗读结束或被取消后完成，供自动播放串行等待。
 * findVoice 失败时仍然设置 utterance.lang 并调用 speak，让浏览器选择系统默认发声引擎。
 */
export function speak(text, lang, { rate = 0.88 } = {}) {
  if (!isSpeechSupported()) {
    return Promise.reject(new Error('当前浏览器不支持语音合成，请使用最新版 Chrome、Edge 或 Safari。'));
  }
  if (!String(text).trim()) return Promise.resolve({ cancelled: true });

  // 部分浏览器 voiceschanged 还没触发，尝试先预加载一次，避免首次朗读静默失败。
  if (!window.speechSynthesis.getVoices().length) {
    window.speechSynthesis.getVoices();
  }

  stopSpeech();
  const version = speechVersion;

  return new Promise((resolve, reject) => {
    const utterance = new SpeechSynthesisUtterance(String(text));
    const voice = findVoice(lang);
    if (voice) utterance.voice = voice;
    utterance.lang = voice?.lang || lang;
    utterance.rate = rate;
    utterance.pitch = 1;

    utterance.onend = () => resolve({ cancelled: version !== speechVersion });
    utterance.onerror = (event) => {
      const cancelled = version !== speechVersion || ['canceled', 'interrupted'].includes(event.error);
      if (cancelled) resolve({ cancelled: true });
      else reject(new Error(`语音播放失败（${event.error || '未知错误'}），请检查系统语音包。`));
    };

    window.speechSynthesis.speak(utterance);
  });
}
