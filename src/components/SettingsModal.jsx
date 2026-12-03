import Modal from './Modal';
import CustomSelect from './CustomSelect';

export default function SettingsModal({ settings, onChange, onClose, onResetData, voiceStatus }) {
  const update = (patch) => onChange(patch);

  return (
    <Modal title="学习设置" onClose={onClose}>
      <div className="settings-form">
        <fieldset className="field-group">
          <legend>英文发音偏好</legend>
          <p className="field-help">卡片学习、闪卡模式和听写模式都会使用此口音。</p>
          <div className="segmented-control">
            <label className={settings.accent === 'en-US' ? 'selected' : ''}>
              <input type="radio" name="accent" value="en-US" checked={settings.accent === 'en-US'} onChange={() => update({ accent: 'en-US' })} />
              美式 English (US)
            </label>
            <label className={settings.accent === 'en-GB' ? 'selected' : ''}>
              <input type="radio" name="accent" value="en-GB" checked={settings.accent === 'en-GB'} onChange={() => update({ accent: 'en-GB' })} />
              英式 English (UK)
            </label>
          </div>
        </fieldset>

        <fieldset className="field-group">
          <legend>自动播放内容</legend>
          <p className="field-help">学习页点击「自动播放」时遵循此处设置，全局生效。</p>
          <CustomSelect
            ariaLabel="自动播放内容"
            value={settings.autoPlayMode}
            onChange={(v) => update({ autoPlayMode: v })}
            options={[
              { value: 'word', label: '仅播放英文单词（默认）' },
              { value: 'meaning', label: '仅播放中文释义' },
              { value: 'both', label: '播放英文 + 中文' },
            ]}
          />
        </fieldset>

        <fieldset className="field-group">
          <legend>每日新词目标</legend>
          <p className="field-help">每天通过「认识 / 模糊 / 忘记」评价的新单词数量达到目标后，会弹出完成提示。</p>
          <CustomSelect
            ariaLabel="每日新词目标"
            value={settings.dailyGoal}
            onChange={(v) => update({ dailyGoal: Number(v) })}
            options={Array.from({ length: 10 }, (_, i) => {
              const n = (i + 1) * 10;
              return { value: n, label: n === 20 ? `${n} 个（默认）` : `${n} 个` };
            })}
          />
        </fieldset>

        <CustomSelect
          label="自动播放切词间隔"
          ariaLabel="自动播放切词间隔"
          value={settings.autoPlayInterval}
          onChange={(v) => update({ autoPlayInterval: Number(v) })}
          options={[
            { value: 1000, label: '1 秒' },
            { value: 1500, label: '1.5 秒' },
            { value: 2000, label: '2 秒（默认）' },
            { value: 3000, label: '3 秒' },
            { value: 4000, label: '4 秒' },
            { value: 5000, label: '5 秒' },
          ]}
        />

        <label className="checkbox-row">
          <input type="checkbox" checked={settings.strictEnglish} onChange={(event) => update({ strictEnglish: event.target.checked })} />
          <span><strong>听写英文严格匹配大小写</strong><small>关闭时会忽略大小写，并自动清理首尾及重复空格。</small></span>
        </label>

        <section className="voice-status" aria-label="发音来源说明">
          <h3>发音来源</h3>
          <div className="status-line"><span>美式 / 英式 英语</span><StatusBadge available /></div>
          <p className="field-help">英文单词直接使用有道词典发音接口（需联网）：美式 type=2，英式 type=1。</p>
          <div className="status-line"><span>中文释义 zh-CN</span><StatusBadge available={voiceStatus.supported && voiceStatus.hasAnyVoice} /></div>
          {voiceStatus.supported && voiceStatus.hasAnyVoice
            ? <p className="field-help">中文释义直接使用浏览器 Web Speech API（系统内置语音）。</p>
            : <p className="field-help">当前浏览器不可用，请确认已安装中文语音包并使用最新版 Chrome / Edge / Safari。</p>}
        </section>

        <section className="danger-zone" aria-label="数据管理">
          <h3>数据管理</h3>
          <p className="field-help">清空全部单词本、反应慢词清单、复习进度、闪卡查看次数和学习统计，并重新生成内置「考试进阶词汇」。发音与播放设置会保留，此操作不可恢复。</p>
          <button type="button" className="button button-danger button-full" onClick={onResetData}>清空数据并重建默认词库</button>
        </section>

        <button type="button" className="button button-primary button-full" onClick={onClose}>完成</button>
      </div>
    </Modal>
  );
}

function StatusBadge({ available }) {
  return (
    <span className={`status-badge ${available ? 'available' : 'unavailable'}`}>
      {available ? '可用' : '不可用'}
    </span>
  );
}
