import { useState } from 'react';
import Modal from './Modal';
import { getMeaningParts } from '../utils/words';

const emptyForm = { word: '', phoneticUK: '', phoneticUS: '', partOfSpeech: '', meaning: '', example: '' };

export default function WordForm({ initialWord, onClose, onSave }) {
  const [form, setForm] = useState(() => initialWord ? {
    word: initialWord.word,
    phoneticUK: initialWord.phoneticUK || '',
    phoneticUS: initialWord.phoneticUS || '',
    partOfSpeech: initialWord.partOfSpeech || '',
    meaning: initialWord.meaning,
    example: initialWord.example || '',
  } : emptyForm);
  const [error, setError] = useState('');

  const update = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setError('');
  };

  const submit = (event) => {
    event.preventDefault();
    const values = Object.fromEntries(Object.entries(form).map(([key, value]) => [key, value.trim()]));
    const { partOfSpeech, meaning } = getMeaningParts(values);
    if (!values.word || !meaning) {
      setError('英文单词和中文释义为必填项');
      return;
    }
    onSave({ ...(initialWord || {}), ...values, partOfSpeech, meaning });
  };

  return (
    <Modal title={initialWord ? '编辑单词' : '录入新单词'} onClose={onClose} className="word-form-modal">
      <form onSubmit={submit} className="stack-form">
        <label className="field">
          <span>英文单词 <b className="required">必填</b></span>
          <input autoFocus autoCapitalize="none" autoComplete="off" spellCheck="false" value={form.word} onChange={(event) => update('word', event.target.value)} placeholder="例如：water" />
        </label>

        <div className="form-row">
          <label className="field">
            <span>英式音标</span>
            <input value={form.phoneticUK} onChange={(event) => update('phoneticUK', event.target.value)} placeholder="/ˈwɔːtə/" />
          </label>
          <label className="field">
            <span>美式音标</span>
            <input value={form.phoneticUS} onChange={(event) => update('phoneticUS', event.target.value)} placeholder="/ˈwɔːtər/" />
          </label>
        </div>
        <label className="field">
          <span>词性（可选）</span>
          <input value={form.partOfSpeech} onChange={(event) => update('partOfSpeech', event.target.value)} placeholder="例如：n.、v.、adj." />
        </label>
        <label className="field">
          <span>中文翻译 / 释义 <b className="required">必填</b></span>
          <textarea rows={3} value={form.meaning} onChange={(event) => update('meaning', event.target.value)} placeholder="水；水域（多个义项请用分号分隔）" />
        </label>
        <label className="field">
          <span>例句（可选）</span>
          <textarea rows={2} value={form.example} onChange={(event) => update('example', event.target.value)} placeholder="I drink water every day." />
        </label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="modal-actions">
          <button type="button" className="button button-secondary" onClick={onClose}>取消</button>
          <button type="submit" className="button button-primary">保存单词</button>
        </div>
      </form>
    </Modal>
  );
}
