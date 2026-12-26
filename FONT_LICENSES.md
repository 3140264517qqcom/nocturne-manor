# 字体与许可 / Font notices

自 2026-12-26 公开仓库起，本作**不再打包 Windows 系统字体**（华文楷体、仿宋、Constantia、Old English Text MT）。原文件仅留在本机 `downloads/removed-system-fonts-20261226/`，不进 Git。

游戏内 `@font-face` 使用的全部是 **SIL Open Font License 1.1** 字体：

| 用途 / CSS 家族 | 文件 | 来源 | 许可 |
|---|---|---|---|
| 标题、引文 `NocturneKai` | `LXGWWenKai-Regular.ttf` | [LXGW WenKai v1.530](https://github.com/lxgw/LxgwWenKai/releases/tag/v1.530) · © LXGW WenKai Project Authors | OFL 1.1 · `game/assets/fonts/OFL-LXGWWenKai.txt` |
| 正文 `NocturneFang` | `NotoSerifSC-VF.ttf` | Noto Serif SC variable · © 2012–2021 Adobe，Reserved Font Name “Source” | OFL 1.1 · `game/assets/fonts/OFL-NotoSerifSC.txt` |
| 拉丁标题 `NocturneRoman` | `Cinzel-Regular.woff2` / `Cinzel-Bold.woff2` | [Cinzel Project](https://github.com/NDISCOVER/Cinzel) · Fontsource 6.0.0 | OFL 1.1 · `game/assets/fonts/OFL-Cinzel.txt` |
| 身份首字母 `NocturneOld` | `UnifrakturCook-Bold.woff2` | UnifrakturCook · © 2010 j. 'mach' wust · © 2009 Peter Wiegel | OFL 1.1 · `game/assets/fonts/OFL-UnifrakturCook.txt` |

字体按 OFL 原样打包；未改字体文件。OFL 允许随作品使用、再分发和商业使用，不得单独出售字体本身。

改动的样式在 `game/css/style.css` 的 `@font-face`：字体文件换成上表文件，字形缺失时回退到系统 serif。
