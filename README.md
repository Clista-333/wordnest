# WordNest 单词学习

一个无需后端、可部署到任意静态托管平台的响应式单词学习网站。界面为中文，使用 React + Vite 构建，通过 `localStorage` 保存数据。英文单词发音统一使用有道词典接口（英式 / 美式），中文释义通过浏览器 Web Speech API（zh-CN）朗读。

## 功能

- 单词本：新建、重命名、删除（二次确认）、单词数量与创建时间。
- 默认词库：首次打开自动生成「考试进阶词汇」，内置 1096 个四六级单词（源文本音标按美式存储，英式显示占位符「—」）。
- 单词管理：录入、编辑、删除、搜索；支持英式/美式音标、可选词性、多个中文义项和例句。
- 单词总览：单词本卡片的「查看全部」进入纯文本列表，按录入顺序浏览单词、英美音标与释义。
- 音标录入：支持手动填写英式与美式音标。
- 英文发音：统一使用有道词典发音接口，无需申请任何 Key，不使用英文系统语音。
- 批量导入/导出：上传 CSV/TXT 或粘贴文本，预览确认后导入；支持导出 JSON/CSV。
- 卡片学习：英美发音切换、英文/中文独立朗读、进度显示、前后切词。
- 闪卡模式：正面只显示英文与发音按钮，点击 3D 翻转查看音标、释义和例句；支持上一个/下一个、左右滑动切换并统计查看次数。
- 复习调度：按艾宾浩斯记忆曲线安排下次复习，「忘记 / 模糊 / 认识」三档评价，首页「今日待复习」入口直达。
- 自动播放：点击按钮选择「单词 + 释义 / 仅英文单词 / 仅中文释义」三种模式；组合模式在英文音频结束后立即朗读中文，再按自定义间隔切词；支持暂停与续播，模式保存在本地。
- 听写：听英文写中文 / 听中文写英文、全部或随机抽题、重听、即时判分、自动下一题。
- 成绩：正确数、错误数、正确率、错题重听、只练错题。
- 全局设置：口音、自动播放间隔、播放模式、英文大小写严格匹配；刷新后保持。
- 适配：移动优先的触摸布局、44px 最小按钮、滑动切词、键盘操作和空状态。

## 本地运行

要求 Node.js 20 或更高版本（推荐 Node.js 22 LTS）。

```bash
npm install
npm run dev
```

打开终端输出的地址，通常为 `http://localhost:5173`。开发服务器已设置 `host: 0.0.0.0`，同一局域网内的手机可访问终端显示的 Network 地址。

生产构建与本地预览：

```bash
npm run build
npm run preview
```

构建产物位于 `dist/`。

## 静态部署

### Vercel

1. 将项目导入 Vercel。
2. Framework Preset 选择 **Vite**。
3. Build Command 填 `npm run build`，Output Directory 填 `dist`。
4. 点击 Deploy。无需环境变量或后端服务。

### Netlify

1. 将项目导入 Netlify，或把本地 `dist/` 拖到 Netlify Drop。
2. 从源码构建时使用 Build command `npm run build`，Publish directory `dist`。
3. 发布即可，无需额外重定向规则。

### GitHub Pages

1. 依次执行 `npm install` 和 `npm run build`。
2. 将 `dist/` 中的内容发布到 `gh-pages` 分支，或通过 GitHub Actions 的静态 Pages 工作流发布该目录。
3. 在仓库 Settings → Pages 中选择对应分支/工作流。

项目使用 `HashRouter`，路由形如 `/#/book/单词本ID`；Vite 的 `base` 为 `./`，因此部署到用户名或仓库子路径时不需要配置 SPA rewrite。

## 发音来源

英文单词发音不需要任何 Key，卡片学习、闪卡模式和听写模式都直接请求有道词典接口：

- 美式：`https://dict.youdao.com/dictvoice?audio={word}&type=2`
- 英式：`https://dict.youdao.com/dictvoice?audio={word}&type=1`

英文不经过其他词典接口，也不使用浏览器系统语音。中文释义继续使用 Web Speech API 的 `zh-CN` 语音。

## 浏览器与语音兼容性

| 浏览器 | 布局与存储 | 发音说明 |
| --- | --- | --- |
| Chrome / Edge 最新版 | 支持 | 英文在线音频与中文 TTS 均可正常使用 |
| Safari macOS / iOS 最新版 | 支持 | 首次播放需要用户点击；中文语音由设备提供 |
| Android Chrome | 支持 | 英文在线音频可用；中文 TTS 取决于设备语音包 |
| Firefox | 支持 | 英文在线音频可用；中文 Web Speech API 支持程度因系统而异 |

注意事项：

- 英文单词通过 `new Audio()` 直接播放有道词典音频（`dict.youdao.com/dictvoice`），**需要联网**；没有英文 TTS 降级步骤。
- 中文释义朗读使用浏览器 Web Speech API 的 `zh-CN` 语音；未检测到时尝试系统默认语音。
- 浏览器禁止页面加载后自动播放媒体。首次点击页面会完成中文朗读解锁；听写开始、播放按钮等用户交互均可触发播放。
- 某些移动浏览器会在锁屏、切后台或开启省电模式后中断播放，这是浏览器限制。
- 单词、设置和听写成绩保存在本地；英文发音需要网络。
- 浏览器隐私模式可能禁用 `localStorage`，清理网站数据也会删除单词本，请留意浏览器提示。

## 数据与隐私

数据只保存在当前浏览器，不会上传到服务器：

- `wordnest.settings.v1`：发音偏好、播放间隔、播放模式、严格判定设置。
- `wordnest.books.v1`：全部单词本与单词。
- `wordnest.flashcard.v1`：闪卡模式下每个单词的查看次数。
- `wordnest.seed.v1`：内置默认单词本是否已生成，避免重复插入。

首次打开应用时会自动生成内置单词本「考试进阶词汇」（即使已有其他单词本）：词表来自 `src/assets/exam-words.txt`，解析出 1096 个四六级单词，含美式音标、释义、例句与例句翻译（英式音标未提供，界面显示「—」）。该单词本只生成一次，删除后不会再次出现；如需恢复，清除 `wordnest.seed.v1` 或网站数据即可。v1 版本生成的数据会在启动时自动把 `phoneticUK` 迁移到 `phoneticUS`。

如需整体重来，可在「设置 → 数据管理」点击「清空数据并重建默认词库」：会清除单词本、反应慢词清单、复习进度、闪卡次数和学习统计，然后按当前内置词表重新生成默认单词本；发音与播放设置保留。

核心数据结构：

```json
{
  "id": "uuid",
  "name": "四级词汇",
  "createdAt": "2026-01-01T00:00:00.000Z",
  "words": [
    {
      "id": "uuid",
      "word": "water",
      "phoneticUK": "/ˈwɔːtə/",
      "phoneticUS": "/ˈwɔːtər/",
      "partOfSpeech": "n.",
      "meaning": "水；水域",
      "example": "I drink water.",
      "nextReviewTime": 1767225600000,
      "stage": 1,
      "isMastered": false
    }
  ]
}
```

## 批量导入与导出

在单词本的「单词管理」标签中操作。

### 导入

「批量导入」支持上传 `.csv` / `.txt` 文件，也可以直接粘贴文本：

- **CSV**：列顺序为 `单词, 英音, 美音, 中文释义`，可带表头；支持双引号包裹含逗号的字段；第五列会作为例句。
- **TXT**：每行一条，中英文逗号均可作为分隔符。三列为 `单词, 英式音标, 中文释义`，四/五列为 `单词, 英式音标, 美式音标, 中文释义, 可选例句`；也支持内置词表使用的 `单词, /音标/, 词性, 释义` 格式，后续非词条行会作为该词的例句（英文与中文翻译写在同一行）。
- 两种格式的释义若以 `n.`、`v.`、`adj.` 等词性开头，会自动拆分到 `partOfSpeech`，剩余正文存入 `meaning`；中文朗读不会读出词性。

```text
water,/ˈwɔːtə/,/ˈwɔːtər/,n. 水；水域,I drink water.
book,/bʊk/,/bʊk/,n. 书,Read a book.
```

解析后先弹出预览列表，展示单词、音标与释义，确认无误后再写入当前单词本；存在无法解析的行时会列出行号并阻止导入。为避免列错位，TXT 中的释义和例句请不要使用逗号，多个义项用分号。

### 导出

- **导出 JSON**：下载词汇数组，字段为 `word` / `phoneticUK` / `phoneticUS` / `partOfSpeech` / `meaning` / `example`，不含复习进度。
- **导出 CSV**：带表头与 BOM（Excel 打开中文不乱码），可直接用「批量导入」再次导入。

导出文件名为「单词本名-日期」，单词本名中的文件名非法字符会替换为下划线。

## 关键逻辑说明

### 发音播放

英文单词发音由 `src/utils/dictionaryAudio.js` 处理：

1. 按当前口音直接生成有道词典 URL（`type=1` 英音 / `type=2` 美音）。
2. 用 `new Audio(url).play()` 播放；`ended` 事件触发后 Promise 完成，自动播放随即衔接中文释义，不插入额外等待。
3. `stopAllAudio()` 同时停止英文在线音频与中文 TTS，暂停/切词/退出时统一清理。

中文释义朗读仍由 `src/utils/speech.js` 封装的 Web Speech API（`zh-CN`）完成。

### 艾宾浩斯复习

`src/utils/review.js` 负责复习调度，每个单词在原有字段外增加：

- `stage`：当前复习阶段（0-5）；
- `nextReviewTime`：下次复习时间戳；
- `isMastered`：是否已掌握（进入阶段 5 后置为 `true`，不再出现在待复习队列）。

阶段间隔依次为：0 → 10 分钟、1 → 1 天、2 → 2 天、3 → 4 天、4 → 7 天、5 → 15 天。卡片下方的三档评价：

- **忘记**：回到阶段 0，10 分钟后再次出现；
- **模糊**：停留当前阶段，间隔不变；
- **认识**：进入下一阶段，到达阶段 5 标记为已掌握。

评价后立即自动切到下一个单词，最后一个单词评价完显示本轮完成。首页的「今日待复习（N 个）」统计所有 `nextReviewTime <= 当前时间` 且未掌握的单词，进入后按进入时的列表顺序复习；缺少复习字段的旧数据会被视为立即到期。

### 闪卡模式

单词本页面的「闪卡模式」标签由 `src/components/FlashcardView.jsx` 实现：

- 正面只显示英文单词与「播放发音」按钮，音标、中文释义、例句都在背面。
- 点击卡片（或聚焦后按 Enter / 空格）触发 3D 翻转；CSS 使用 `perspective`、`rotateY(180deg)` 和 `backface-visibility: hidden`。
- 底部「上一个 / 下一个」切换；移动端左右滑动（水平位移超过 50px 且大于垂直位移）也可切换，滑动后会忽略一次点击，避免误翻转。
- 每次切换到某个单词，其查看次数加一，计数保存在 `wordnest.flashcard.v1`；切换单词会停止发音并翻回正面。

### 自动播放状态机

`src/components/StudyView.jsx` 的顺序由播放模式决定：

```text
模式 A（默认）：英文朗读 → 等待 1 秒 → 中文朗读 → 等待设置间隔 → 下一单词
模式 B：仅英文朗读 → 等待设置间隔 → 下一单词
模式 C：仅中文朗读 → 等待设置间隔 → 下一单词
```

播放模式在点击「自动播放」后弹出的菜单中选择，保存在 `wordnest.settings.v1` 的 `autoPlayMode` 字段（`both` / `word` / `meaning`）。

每次播放持有独立 `runId`。暂停、手动切词或离开页面会递增 `runId` 并取消语音；旧任务在每次 `await` 后检查编号并退出，避免暂停后仍跳词。播放到最后一个单词后自动停止，暂停后再次开始会从当前单词重新朗读。

### 听写判分

`src/utils/dictation.js`：

- **听中文写英文**：清理首尾空格、合并重复空格；默认忽略大小写，可在设置中开启严格大小写匹配。
- **听英文写中文**：将正确释义按中英文分号拆成多个义项，匹配任一义项即正确；忽略常见标点、空白和大小写，并支持有限的包含判断。
- 空答案会判错。每次提交保存题目、用户答案和判定结果，成绩页据此生成统计及错题队列。

## 项目结构

```text
.
├── index.html
├── package.json
├── vite.config.js
├── README.md
└── src
    ├── App.jsx                 # 全局状态、路由、本地数据操作
    ├── main.jsx
    ├── styles.css              # 响应式布局与组件样式
    ├── components
    │   ├── BatchImport.jsx
    │   ├── DictationView.jsx   # 听写完整流程
    │   ├── FlashcardView.jsx   # 闪卡翻转与滑动切换
    │   ├── Header.jsx
    │   ├── Modal.jsx           # 焦点管理与 Escape 关闭
    │   ├── SettingsModal.jsx
    │   ├── StudyView.jsx       # 单词卡与自动播放状态机
    │   ├── WordForm.jsx
    │   └── WordManager.jsx
    ├── assets
    │   └── exam-words.txt      # 内置四六级词表（120 KB）
    ├── data
    │   └── defaultBook.js      # 生成默认单词本「考试进阶词汇」
    ├── hooks
    │   ├── useLocalStorage.js
    │   └── useSpeechVoices.js
    ├── pages
    │   ├── BookPage.jsx
    │   ├── HomePage.jsx
    │   ├── ReviewPage.jsx      # 今日待复习
    │   └── WordListPage.jsx    # 单词本纯文本总览
    └── utils
        ├── dictation.js        # 判分与随机抽题
        ├── dictionaryAudio.js  # 有道英文发音与播放状态管理
        ├── examVocabulary.js   # 解析内置四六级词表
        ├── exportWords.js      # 单词本导出 JSON/CSV
        ├── review.js           # 艾宾浩斯复习调度
        ├── speech.js           # Web Speech API 中文释义朗读
        └── words.js            # 数据创建与批量解析
```

听写成绩仅在当前会话中展示，不写入本地存储；刷新后单词本和设置保留，未完成的听写会退出。
