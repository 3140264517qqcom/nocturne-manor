# 美术、音频与素材来源

本项目的代码、规则、文本、3D 模型、原创音频均由本项目制作；仅以下列出第三方素材与工具。所有第三方素材均可离线使用，游戏运行时不依赖外部网络。

## 1. Poly Haven PBR 贴图（CC0）

- 来源：**[Poly Haven](https://polyhaven.com/)** — 公共领域（CC0 1.0 Universal）材质库。下载通过其公开 API `https://api.polyhaven.com/files/<asset>` 获取 1K JPG 贴图（diffuse / normal / roughness / AO），脚本：`tools/fetch_textures.py`。
- 许可：Poly Haven 的贴图按 CC0 发布，可自由用于个人与商业项目，无署名要求；此处列出来源作为礼节与可追溯记录。

| 本地目录 (`game/assets/textures/`) | Poly Haven 资产 ID | 主要用途 |
|---|---|---|
| `parquet` | `herringbone_parquet` | 人字拼花地板（门厅、会客室、一层公共区域） |
| `marble` | `marble_01` | 雕像/壁炉/台面等点缀 |
| `oldwood` | `old_wood_floor` | 旧木地板（卡米耶闺房、钟表铺、驳船等） |
| `darkwood` | `dark_wood` | 护墙板、门框、镶板、家具基材 |
| `wallpaper` | `decrepit_wallpaper` | 破旧墙纸（庄园各厅室） |
| `stone` | `old_stone_wall` | 钟楼、教堂、地窖、密仪厅的墙 |
| `brick` | `medieval_red_brick` | 砖墙 |
| `cobble` | `cobblestone_04` | 庄园前庭、广场、磨坊街地面 |
| `slate` | `roof_slates_02` | 屋顶瓦片（模型材质映射中备用） |
| `velvet` | `velour_velvet` | 天鹅绒/织物（窗帘、软包等） |
| `plaster` | `grey_plaster_02` | 灰泥墙（厨房、蒸馏室、钟表铺） |
| `stonefloor` | `slate_floor_02` | 石板地面（教堂、酒窖、密仪厅、钟楼等） |
| `mossstone` | `mossy_stone_wall` | 长苔石墙（地窖、密道、密仪厅、外墙基座） |
| `brownbrick` | `red_brick_03` | 红砖（备用/烟囱等） |

> `tablewood`（`wood_table_worn`）在脚本列表中但未实际下载/使用；本地 14 套可用贴图每套包含 `_diff`、`_nor`、`_rough`、`_ao` 四张 JPG（共 56 个文件）。原始贴图被重采样并裁切成游戏内重复纹理；详细尺寸与下载记录以 `game/assets/textures/` 实际文件为准。

另使用 Three.js 自带的 `RoomEnvironment` 产生环境光照，属于 Three.js（MIT）的一部分，不是额外素材。

## 2. AI 生成美术（35 张）

- 生成方式：通过 [Pollinations](https://pollinations.ai/) 文本到图像服务（`image.pollinations.ai`）经 [wsrv.nl](https://wsrv.nl/) 图片代理下载；提示词、尺寸与后处理见 `tools/generate_art.py` 与 `tools/generate_art_retry.py`。生成日期：2026-12-25（会话内）。
- 后处理：用 Python/Pillow 读取原图，裁掉底部约 6% 的生成水印/边框后裁切、缩放、轻度对比/饱和度调整并重新保存为 JPG；部分低分辨率源图按要求放大，效果以文件实际为准。
- 数量：35 张，全部在 `game/assets/images/`（与 README 一致）。
  - 标题：`art/title.jpg`（1920×1080 主体）、`art/title_wide.jpg`（1600×1000 备用）、`art/paper_bg.jpg`（阅读器纸底）。
  - 肖像（12）：`portraits/{eleonore,julien,seraphine,isaac,mathilde,auguste,faucher,rose,pierre,camille,mercier,violette}.jpg`。
  - 画廊油画（5）：`art/gallery_{celeste,isabelle,henri,annette,adrien}.jpg`，在家族画廊作为“五位逝者”肖像陈列。
  - 章节氛围（2）：`art/chapter_cellar.jpg`、`art/chapter_crypt.jpg`。
  - 结局（8）：`endings/{dawn,ashes,red_dawn,red_night,iron,crimson,longnight,fog}.jpg`。
  - 突脸/惊吓（5）：`scares/{nurse,mirror,ghost_girl,warden,camille}.jpg`（另有 `camille` 肖像用于闺房）。
- 许可与注意：AI 输出的版权/使用许可取决于提供服务的条款与你所在司法辖区；本项目将其作为可玩原型/个人作品的素材使用，不主张对生成图像拥有排他性版权。**商业发行前建议替换为委托画师的原创作品**，或向服务方确认许可。所有提示词都已保存于代码中，可审计、可复现（服务为非确定性，重跑不会逐像素一致）。
- `tools/generate_art_retry.py` 的失败重试记录了 18 张曾被 404 拒绝的图（wsrv 缓存了上游失败响应）；最终通过缩短提示词与每次请求加缓存破坏参数全部生成，日志见 `downloads/art_retry2.log`。

## 2b. Poly Haven 模型（CC0，本轮性能/建模升级新增）

为了继续完善建模与写实度，本轮联网从 **[Poly Haven Models](https://polyhaven.com/models)**（CC0）下载并筛选了 18 个古典家具候选（1K 贴图 glTF）。最终采用 6 个关键家具替换原来的低模 GLB；所有下载与转换脚本、规格都在仓库内，可复现、可回滚：

- 下载脚本：`tools/fetch_polyhaven_models.py`（调用 `api.polyhaven.com/files/<id>`，保存 glTF + .bin + 1K 贴图到 `downloads/polyhaven_models/<id>/`）。
- 转换脚本：`tools/blender_scripts/convert_polyhaven.py`；规格：`tools/polyhaven_upgrade_spec.json`。在 Blender 4.5 中导入 glTF → 合并、烘焙变换 → 按目标包围盒规范化（floor / top 枢轴）→ 导出 GLB（1K PBR 贴图内嵌）。
- 原低模备份：`game/assets/models/_lowpoly_backup/`（chandelier、grandfather_clock、side_table、desk、bookcase、canopy_bed）。

| 游戏内文件 | Poly Haven 资产 ID | 说明 |
|---|---|---|
| `chandelier.glb` | `Chandelier_03` | 黄铜/玻璃吊灯；顶部为枢轴，高 2.2m；用于门厅、会客室、餐厅、画廊、主卧等 |
| `grandfather_clock.glb` | `vintage_grandfather_clock_01` | 复古落地钟，高 3.0m；用于门厅 |
| `side_table.glb` | `ClassicConsole_01` | 大理石台面/雕花腿的古典边桌；用于各类边桌与烛台桌 |
| `desk.glb` | `ClassicConsole_01` | 同上，另一个规范化尺寸，用于书房/柜台/写桌 |
| `bookcase.glb` | `GothicCabinet_01` | 哥特雕花大柜（充当书柜/储物柜）；用于书房与钟表铺 |
| `canopy_bed.glb` | `GothicBed_01` | 哥特木床；用于主卧、卡米耶闺房、西客房 |

候选还包括未采用的 `GothicCommode_01`、`ClassicNightstand_01`、`Chandelier_01/02`、`vintage_oil_lamp`、`wooden_candlestick`、`mantel_clock_01`、`ornate_mirror_01`、`gothic_statue`、`marble_bust_01`、`wooden_bookshelf_worn`（空书架无书，观感不如 GothicCabinet）、`brass_candleholders` 等；原始下载位于 `downloads/polyhaven_models/`。这些资产同属 Poly Haven CC0，可继续用于后续版本。若再分发，请保留本文件中的来源说明。

> Poly Haven 页面与 API 是公开可访问的；无需账号或 API key。下载为开发期一次性操作，最终游戏运行不需要联网。新增模型的尺寸、用途、面数与性能影响见 [性能优化记录](性能优化记录.md)。

## 3. 3D 模型（52 个 GLB，程序化原创 + CC0 家具替换）

除第 2b 节列出的 6 个 CC0 家具替换外，**其余模型**均由本项目在 **Blender 4.5.9**（portable，`tools/blender-4.5.9-windows-x64/`）中用 Python 脚本程序化建模并导出；角色、建筑、仪式器物与大多其他家具没有使用外部模型或扫描资产。

- 脚本：`tools/blender_scripts/blib.py`（共享基础工具/材质）、`build_world_assets.py`、`build_props_furniture.py`、`build_props_ritual.py`、`build_characters.py`。
- 场景/建筑（17）：`manor_exterior`、`church`、`clock_shop`、`house_a/b/c/d`、`carriage`、`fountain`、`dead_tree`、`street_lamp`、`gate_arch`、`well`、`glasshouse`、`barge`。
- 家具（15）：`grandfather_clock`、`dining_table`、`chair`、`sofa`、`fireplace`、`bookcase`、`desk`、`candelabra`、`chandelier`、`canopy_bed`、`piano`、`side_table`、`mirror_stand`（以及生成脚本中的其他小件）。
- 仪式/功能道具（10）：`bell`、`clockwork`、`wine_rack`、`barrel`、`morgue_slab`、`coffin`、`altar`、`pew`、`confessional`、`cage`、`alchemy_set`。
- 角色（13）：`char_eleonore`、`char_julien`、`char_seraphine`、`char_isaac`、`char_mathilde`、`char_priest`（奥古斯特）、`char_doctor`（福歇）、`char_rose`、`char_pierre`、`char_camille`、`char_mercier`、`char_violette`、`char_warden`。
- 模型材质中调用 Poly Haven 贴图；角色与道具的顶点/材质颜色由脚本定义。使用 UV、材质、灯光烘焙不在生成管线内；游戏内光照由 Three.js 动态完成。
- 许可：这些 GLB 是本项目原创代码的输出，可随本项目一并使用/修改；如再分发，请保留本说明文件。

## 4. 音频（30 个 WAV，原创合成）

- 全部由 `tools/generate_audio.py` 用 Python + numpy 合成写入 PCM WAV，没有采样任何第三方乐曲、音效或人声。
- 6 首 BGM：`theme.wav`（96 秒主题）、`explore.wav`、`hunt.wav`、`finale.wav`、`street.wav`、`musicbox.wav`；24 个 SFX：`jumpscare_1/2/3`、`thunder`、`bell`、`bell_dark`、`door_creak`、`unlock`、`pickup`、`paper`、`puzzle_success`、`puzzle_fail`、`heartbeat`、`warden_roar`、`warden_windup`、`warden_attack`、`guard`、`counter`、`revive`、`whisper`、`footstep`、`fire`、`chapter` 等（实际清单见 `game/assets/audio/`，共 30 个）。
- 许可：原创合成，可随本项目使用/剪辑；若用于商业发行请按所在法域确认原创合成内容的权属。

## 5. 字体

- 2026-12-26 公开仓库版本已移除原 Windows 系统字体（华文楷体、仿宋、Constantia、Old English Text MT），并换成以下 SIL OFL 1.1 字体：
  - `LXGWWenKai-Regular.ttf` — LXGW WenKai v1.530（`NocturneKai`，标题/引文）
  - `NotoSerifSC-VF.ttf` — Noto Serif SC 可变字重（`NocturneFang`，正文）
  - `Cinzel-Regular.woff2` / `Cinzel-Bold.woff2` — Cinzel（`NocturneRoman`，拉丁标题/眉题）
  - `UnifrakturCook-Bold.woff2` — UnifrakturCook（`NocturneOld`，角色首字母）
- 许可全文在 `game/assets/fonts/OFL-*.txt`；说明见根目录 `FONT_LICENSES.md`。字体来源：LXGW WenKai GitHub release v1.530；Noto Serif SC（与《烬城》同一份 OFL 字体文件）；Cinzel 与 UnifrakturCook 的 Fontsource 包（OFL-1.1）。原系统字体仅留在本机 `downloads/removed-system-fonts-20261226/`，不入库。
- 没打包任何付费字库；字形缺失时 CSS 回退到系统 serif。

## 6. 软件与库

| 组件 | 版本/来源 | 许可 |
|---|---|---|
| [Three.js](https://threejs.org/) | 0.180.x，vendor 内 r180 module 与 jsm；`game/vendor/` | MIT |
| [ws](https://github.com/websockets/ws) | ^8.18 | MIT |
| [Node.js](https://nodejs.org/) | v24.20 | MIT |
| [playwright-core](https://playwright.dev/)（仅测试） | ^1.50 | Apache-2.0 |
| [Blender](https://www.blender.org/) | 4.5.9 portable（仅开发生成模型） | GPL（工具，不把 Blender 本身随游戏运行） |
| Python / Pillow / numpy / scipy | 仅资产生成/测试 | PSF / HPND / BSD 等开源许可 |

Three.js 的 MIT 许可文本保留在其发行文件头部（vendor 中的 `three.core.js`、`three.module.js` 等）；若重启分发 vendor 目录，请保留原许可声明。`ws` 的许可随 `node_modules/ws/LICENSE`。 

## 7. 字体/素材合规检查清单（发布前）

- [x] 已用开源的 OFL 字体替换 `game/assets/fonts/` 下全部系统字体（2026-12-26，见 `FONT_LICENSES.md`）。
- [ ] 复核 Pollinations / wsrv 服务条款对生成图商业用途的要求；必要时替换为原创委托美术。
- [ ] 保留 `docs/ART_CREDITS.md` 与 Three.js MIT 声明。
- [ ] 检查 `downloads/` 中可能包含的第三方临时原图/缓存是否需要清理后再分发（公开仓库已忽略 `downloads/`；内含原系统字体备份，仅本机留存）。
- [ ] 不将本说明视为法律意见；商业发布请自行进行合规审查。

---

*相关：[README](../README.md) · [技术架构](技术架构.md) · [世界观与剧本](世界观与剧本.md) · [通关攻略](通关攻略.md)*
