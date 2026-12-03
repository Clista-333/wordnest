import { useRef, useState } from 'react';
import Modal from './Modal';
import WordMeaning from './WordMeaning';
import { parseBatchWords, parseCsvWords } from '../utils/words';

export default function BatchImport({ onClose, onImport }) {
  const [text, setText] = useState('');
  const [fileName, setFileName] = useState('');
  const [format, setFormat] = useState('txt');
  const [preview, setPreview] = useState(null);
  const [fileError, setFileError] = useState('');
  const fileInput = useRef(null);

  const handleFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const content = await file.text();
      setText(content);
      setFileName(file.name);
      setFormat(/\.csv$/i.test(file.name) ? 'csv' : 'txt');
      setPreview(null);
      setFileError('');
    } catch {
      setFileError('文件读取失败，请重试或直接粘贴文本。');
    }
  };

  const parse = (event) => {
    event.preventDefault();
    const result = format === 'csv' ? parseCsvWords(text) : parseBatchWords(text);
    const errors = [...result.errors];
    if (!result.words.length && !errors.length) errors.push('请至少输入一行有效单词');
    setPreview({ words: result.words, errors });
  };

  const confirm = () => {
    if (!preview || preview.errors.length || !preview.words.length) return;
    onImport(preview.words);
  };

  return (
    <Modal title="批量导入单词" onClose={onClose} className="batch-modal">
      {preview ? (
        <div className="stack-form">
          <div className="preview-summary">
            <strong>已解析 {preview.words.length} 个单词</strong>
            <span>{fileName ? `来源：${fileName}` : '来源：手动输入'}</span>
          </div>

          {preview.errors.length > 0 && (
            <div className="form-error" role="alert">
              {preview.errors.map((error) => <p key={error}>{error}</p>)}
              <p>请返回修改后重新解析，确认无误后再导入。</p>
            </div>
          )}

          {preview.words.length > 0 && (
            <ul className="preview-list" aria-label="导入预览列表">
              {preview.words.map((word, index) => (
                <li key={word.id} className="preview-item">
                  <div className="preview-head">
                    <strong>{index + 1}. {word.word}</strong>
                    <span>{[word.phoneticUK, word.phoneticUS].filter(Boolean).join(' / ') || '无音标'}</span>
                  </div>
                  <p><WordMeaning word={word} /></p>
                </li>
              ))}
            </ul>
          )}

          <div className="modal-actions">
            <button type="button" className="button button-secondary" onClick={() => setPreview(null)}>返回修改</button>
            <button type="button" className="button button-primary" onClick={confirm} disabled={!preview.words.length || preview.errors.length > 0}>
              确认导入 {preview.words.length} 个单词
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={parse} className="stack-form">
          <div className="format-help">
            <p>支持上传 CSV / TXT 文件，也可以直接粘贴文本。</p>
            <code>CSV：单词, 英音, 美音, 中文释义</code>
            <code>TXT：water,/ˈwɔːtə/,,n. 水；水域</code>
            <code>TXT 词表：preliminary, /音标/, adj., 初步的（下一行写例句，自动合并翻译）</code>
            <small>释义以 n. / v. / adj. 等开头时会自动提取词性；CSV 可带表头，第五列作为例句。</small>
          </div>

          <div className="file-row">
            <input
              ref={fileInput}
              type="file"
              accept=".csv,.txt,text/csv,text/plain"
              className="sr-only"
              onChange={handleFile}
            />
            <button type="button" className="button button-secondary" onClick={() => fileInput.current?.click()}>选择 CSV / TXT 文件</button>
            <span className="file-name">{fileName || '未选择文件，也可以直接粘贴'}</span>
          </div>

          {fileError && <div className="form-error" role="alert">{fileError}</div>}

          <label className="field">
            <span>单词列表</span>
            <textarea
              className="batch-textarea"
              autoFocus
              rows={10}
              value={text}
              onChange={(event) => { setText(event.target.value); setPreview(null); setFileError(''); }}
              placeholder={'apple,/ˈæpl/,/ˈæpəl/,n. 苹果\nbook,/bʊk/,/bʊk/,n. 书,Read a book.'}
            />
          </label>

          <div className="modal-actions">
            <button type="button" className="button button-secondary" onClick={onClose}>取消</button>
            <button type="submit" className="button button-primary">解析并预览</button>
          </div>
        </form>
      )}
    </Modal>
  );
}
