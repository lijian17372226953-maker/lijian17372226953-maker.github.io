# 李坚个人学术主页 · 维护说明

## 快速预览

直接双击 `index.html` 即可在浏览器中打开，不需要服务器、不需要联网。
如需本地服务器预览，可在站点根目录运行：

```powershell
python -m http.server 8000
```

然后访问 `http://localhost:8000/`。两种方式效果一致。

## 内容只改一个文件

**所有成果内容都在 `js/data.js`。** 新增或修改论文、轮播、更多工作、代码仓库、
研究方向、期刊分区与影响因子，都只改这个文件，不要直接改 `index.html` 里的列表。

`index.html` 里保留了同一份内容的“无脚本兜底快照”，用于禁用 JavaScript 时浏览。
改完 `data.js` 后，在站点根目录运行一次：

```powershell
node tools/sync-fallback.js
```

脚本会重新生成 `index.html` 中的静态列表，并自动更新论文数、一作数、期刊数、
仓库数等统计。开启 JavaScript 的浏览器会直接读取 `data.js`，即使不跑脚本也能看到最新内容；
跑脚本只是让“无脚本兜底”也保持同步。

## 新增一篇论文

1. 打开 `js/data.js`，找到 `"publications": [`。
2. 把数组最前面的注释示例复制出来，去掉注释，放在数组第一位（最新的在前）。
3. 按下面字段填写：

| 字段 | 说明 |
| --- | --- |
| `year` | 年份数字，如 `2026` |
| `role` | `first` 第一作者；`co` 合作作者；`corr` 通讯作者 |
| `lang` | `en` 英文期刊；`zh` 中文期刊 |
| `authors` | 作者顺序；本人姓名用 `<b></b>` 包住；通讯作者写 `<b>李坚*</b>` |
| `title` | 论文标题 |
| `venue` | 期刊全名，必须与 `journalMetrics` 的键完全一致 |
| `detail` | 卷期页，如 `2026, 64: 5210616`；网络首发可写 `2026, 网络首发` |
| `doi` | DOI，没有就留空 `""` |
| `code` | 代码仓库完整 URL，没有就留空 `""` |

4. 如果是新期刊，在 `journalMetrics` 中增加同名条目：

```js
"期刊全名": { "cas": "1区 Top", "impact": "8.6", "source": "2025 JCR" }
```

不确定的字段留空 `""`，页面会自动隐藏；`source` 建议写数据年份与来源。

5. 如果这篇论文要出现在首页轮播，在 `featured` 中增加一条，并准备配图。
6. 如果要出现在“更多工作”，在 `more` 中增加一条。
7. 运行 `node tools/sync-fallback.js`，刷新浏览器检查。

## 替换配图

- 图片放在 `assets/figures/`，例如 `assets/figures/my-paper.jpg`。
- 在 `data.js` 中写相对路径：`"image": "assets/figures/my-paper.jpg"`。
- 轮播图建议 4:3 或 16:10，宽度 1200–2000px，单张 500KB 左右；避免大段文字截图。
- 同时补全 `alt`（图片内容简述）和 `cap`（图注）。`featured` 与 `more` 都有配图字段。
- 替换同名文件时不需要改 `data.js`，刷新即可。

## 新增代码仓库

在 `"repos": [` 中追加：

```js
{
  "name": "仓库名",
  "url": "https://github.com/用户名/仓库名",
  "paper": "对应论文简称",
  "desc": "一句话说明这个仓库做什么"
}
```

## 文件结构

```text
lijian-site/
├─ index.html                页面结构 + 无脚本兜底快照
├─ README.md                 本说明
├─ css/
│  ├─ style.css              基础样式
│  └─ phase.css              视觉升级与响应式覆盖
├─ js/
│  ├─ data.js                唯一内容源（只改这里）
│  ├─ main.js                渲染、轮播、筛选、灯箱
│  ├─ phase-bg.js            实时 InSAR 相位背景
│  ├─ visuals.js             首屏实验图
│  └─ omc.js                 相位实验台
├─ tools/
│  └─ sync-fallback.js       同步无脚本兜底
├─ assets/
│  ├─ figures/               论文与成果配图
│  └─ fonts/                 本地字体（无需联网）
└─ ...
```

## 注意事项

- 不要手动编辑 `index.html` 中 `#directions`、`#pubList`、`#repoGrid`、`#moreGrid`、
  `#heroStats` 等静态列表；它们会被 `sync-fallback.js` 覆盖。
- 页面不依赖 CDN，字体、图片、脚本都在本地。
- 修改后建议同时检查一次手机宽度（约 390px）和桌面宽度（约 1440px）。
