import { stopSpeech } from './speech';

let currentAudio = null;
let currentResolve = null;

/** 停止当前英文音频，并让等待播放结束的 Promise 立即以取消状态完成。 */
export function stopWordAudio() {
  if (currentAudio) {
    try { currentAudio.pause(); } catch { /* 忽略停止时的媒体异常 */ }
    currentAudio = null;
  }
  if (currentResolve) {
    const resolve = currentResolve;
    currentResolve = null;
    resolve({ cancelled: true });
  }
}

/** 暂停、切词或退出时，同时停止英文音频与中文朗读。 */
export function stopAllAudio() {
  stopWordAudio();
  stopSpeech();
}

function playAudioUrl(url) {
  return new Promise((resolve, reject) => {
    // 开始新音频前先停掉旧的，避免两段声音重叠。
    stopWordAudio();
    const audio = new Audio(url);
    currentAudio = audio;
    currentResolve = resolve;

    audio.addEventListener('ended', () => {
      if (currentAudio === audio) currentAudio = null;
      if (currentResolve === resolve) currentResolve = null;
      resolve({ cancelled: false });
    });
    audio.addEventListener('error', () => {
      if (currentAudio === audio) currentAudio = null;
      // 已被 stopWordAudio 主动取消时不再抛错。
      if (currentResolve !== resolve) return;
      currentResolve = null;
      reject(new Error('有道音频加载失败，请检查网络后重试。'));
    });

    const played = audio.play();
    if (played && typeof played.catch === 'function') {
      played.catch((error) => {
        if (currentAudio === audio) currentAudio = null;
        if (currentResolve !== resolve) return;
        currentResolve = null;
        reject(new Error(error?.message || '无法播放有道音频'));
      });
    }
  });
}

/**
 * 英文发音只使用有道词典：type=1 为英式，type=2 为美式。
 * 中文释义不走 dictvoice（有道该接口不支持中文，type=0 会返回 500）。
 * 中文释义请调用 utils/speech.js 的 speak() 使用浏览器 speechSynthesis。
 */
export function playWordAudio(word, accent) {
  const text = String(word || '').trim();
  if (!text) return Promise.reject(new Error('单词为空，无法播放发音。'));
  const type = accent === 'en-GB' ? 1 : 2;
  return playAudioUrl(`https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(text)}&type=${type}`);
}
