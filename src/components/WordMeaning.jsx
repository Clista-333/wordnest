import { getMeaningParts } from '../utils/words';

/** 统一展示“词性 + 中文释义”，并兼容尚未迁移的旧数据。 */
export default function WordMeaning({ word }) {
  const { partOfSpeech, meaning } = getMeaningParts(word);
  return (
    <span className="word-meaning">
      {partOfSpeech && <><span className="part-of-speech" lang="en">{partOfSpeech}</span>{' '}</>}
      <span lang="zh-CN">{meaning}</span>
    </span>
  );
}
