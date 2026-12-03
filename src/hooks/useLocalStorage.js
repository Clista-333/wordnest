import { useEffect, useState } from 'react';

/** 将状态同步到 localStorage；隐私模式或数据损坏时自动使用默认值。 */
export function useLocalStorage(key, initialValue) {
  const [value, setValue] = useState(() => {
    try {
      const saved = window.localStorage.getItem(key);
      return saved === null ? initialValue : JSON.parse(saved);
    } catch {
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.warn(`无法保存 ${key} 到 localStorage`, error);
    }
  }, [key, value]);

  return [value, setValue];
}
