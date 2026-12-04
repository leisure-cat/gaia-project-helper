<div align="center">

# 盖亚计划小助手

**开局不漏步 · 终局一键算分**

《盖亚计划》（Gaia Project，含扩展《失落的舰队》）线下对局的多人同步工具：开局摆放清单、轮次流程、终局计分、结算长图和打印海报。

一桌人用手机扫码进同一个房间，所有操作实时同步，无需下载、无需注册。

**[立即使用 → gaia.leisurecat.cloud](https://gaia.leisurecat.cloud)**

<img src="docs/screenshots/landing.jpg" width="260" alt="首页">

</div>

---

## 功能一览

### 第一次玩：6 分钟讲规则

首页「第一次玩？6 分钟讲规则」（`/teach`）是给讲规则的人照着念的讲稿：6 段约 1300 字（只玩基础约 1100 字），每段标了大约几秒。每个重要要素都用一句话点到：种族版图、四种资源和能量循环、四个阶段、建矿（航行距离、地形改造）、升级和科技板块、盖亚计划、研究、能量 / QIC 行动、吸能量、联邦和卫星、终局计分。每段下面有「问」按钮，一点就问规则助手。

讲稿之后是「注意事项」：带扩展 22 条（只玩基础 16 条），每条是标题加一段写好的答案，默认收起：吸能量怎么算、能量循环、自由行动、地形改造和航行、盖亚计划的费用（按官方勘误）、升级费用、高级科技、研究第 5 级、联邦细节、行动格每轮一次、pass 的步骤、失落星球、终局计分板块（平手、计数为 0、中立玩家）等；扩展的探索飞船、飞船行动、小行星和原行星、神器、扩展里的星区怎么数、平衡改动标「扩展」。

带下划线的词点开，从底部弹出规则书原图、「在桌上哪儿看到」「什么意思」和「还不懂？问规则助手」。页面最后是按桌上位置分组的图标速查。顶部选「带失落的舰队」（默认）或「只玩基础」，这台手机会记住。

图片截自 Capstone 英文规则书和 Feuerland《失落的舰队》德文规则书，页脚署名并链接原文（用户同意的例外）。

<p>
<img src="docs/screenshots/teach.jpg" width="260" alt="讲规则">
<img src="docs/screenshots/teach_note.jpg" width="260" alt="术语注释">
</p>

### 开局：房间设置 → 开局指南

2–4 人局。选是否带《失落的舰队》、是否用可变行动顺序（规则书第 19 页的进阶规则）。每人填名字、选颜色（就是种族版图的颜色，带扩展 9 种），再选这块版图的哪个种族（可以先不选），按顺时针排好座位；起始玩家可以手动指定，或跳到总入口用手指轮盘、抽签定。点选桌上抽到的两块终局计分板块（开局后也能在计分页改）。

建房后的准备页分两步：「① 房间设置」和「② 开局指南」。每个座位有「种族介绍」，弹出这块版图两个种族的能力、打法建议和强度。

「② 开局指南」按这桌的人数和是否带扩展列出每一步：拼星图（扩展三种错位拼法、交叉空间和外圈星区的限制，附规则书原图）、研究板、联邦标记、计分板、助推板张数、失落舰队飞船、探索版图和各种族开局调整、初始建筑的放置顺序、2 人局中立玩家。每条标规则书页码，可以逐条打勾（只记在这台手机上），标签上显示做了几步。最后一组「本桌种族的特别准备」按这桌选的种族列出要多准备的东西（利爪族的智慧石、蜂人的空间站、异空族的第 3 个矿场、莫维兹星人的穿梭机等）。

<p>
<img src="docs/screenshots/setup.jpg" width="260" alt="开局设置">
<img src="docs/screenshots/steps.jpg" width="260" alt="摆放清单">
</p>

### 种族图鉴：能力、打法建议、强度

首页「种族图鉴」（`/factions`）列出 18 个种族（只玩基础时 14 个），可按颜色或按强度排序，`/factions#ivits` 这样的链接直接打开某一个。每个种族写了：

- **种族能力和星际要塞**：依据官方规则书，用自己的话写；带扩展时加上扩展里的变化（比如利爪族派穿梭机还要交智慧石）和开局要多准备的东西。
- **打法建议**：基础 14 族整理自麦象桌游网 2018 年的全种族攻略；带扩展的心得整理自日本玩家「失落舰队 80 局记录」、鉄魚的莫维兹星人解说和两个 BGG 讨论。每条都注明来源，标「扩展」的是带扩展时的经验。
- **强度指数**：`tools/faction_stats.py` 从 [boardgamers.space](https://boardgamers.space) 的公开对局接口拉已完成对局统计。只算打满 6 轮、没人掉线或退出、用标准种族、没有竞拍的 2–4 人局，基础版 5835 局（2023-04 至 2026-12）。指数 = 胜率 ÷ 平均胜率 × 100，100 是平均；按 125 / 105 / 95 / 80 分成强、偏强、中等、偏弱、弱，同时列各人数的胜率和平均分。带扩展的对局只有 166 局（该站 2026-09 才上线扩展），每个种族都不到 40 局，所以带扩展时先显示基础版的指数并标「基础」，4 个扩展种族标「样本不足」，另附日本玩家 80 局的上 / 中 / 下三档作参考。页面也写明：在线对局老手更常选强种族，强弱差距会被拉大。

更新数据：

```bash
python3 tools/faction_stats.py fetch /tmp/bgs_games.jsonl          # 约 1 万局，接口翻到 1 万局左右就停
python3 tools/faction_stats.py stats /tmp/bgs_games.jsonl public/faction-stats.json
```

<p>
<img src="docs/screenshots/factions.jpg" width="260" alt="种族图鉴">
<img src="docs/screenshots/facsheet.jpg" width="260" alt="种族介绍">
</p>

### 对局：6 轮 × 4 阶段

「流程」页显示第几轮、哪个阶段，以及这一阶段要做什么：收入、盖亚、行动、清理。行动阶段按先后点 pass 的人：第一个 pass 的人拿起始玩家标记，下一轮从他起顺时针（开了可变行动顺序就按 pass 顺序）。第 6 轮提示 pass 时不拿新助推板，行动阶段结束直接进入计分。点错可以撤销，断线重连自动追上进度。

<img src="docs/screenshots/flow.jpg" width="260" alt="流程">

### 计分：每人在自己手机上填

「我的计分」：计分轨上现在的分；两块终局计分板块各自的计数（旁边写清怎么数，比如蜂人空间站算卫星、失落星球的矿算建筑、神器怎么算）；六条研究轨的等级（点 0–5）；剩下的信用点、矿石、知识。手机立刻算出：

- 终局板块名次分 18 / 12 / 6 / 0，平手把名次分加起来平分，计数为 0 不得分；2 人局按板块上的数字放中立玩家参与排名。
- 研究轨每条 3、4、5 级各 4 分；资源合计每 3 个 1 分。

防错：资源超上限、终局计数超过可能的最大值、两个人都在同一条研究轨第 5 级，都会标出来。「全桌总览」是一张整表，没手机的玩家可以由别人代填。

<p>
<img src="docs/screenshots/myscore.jpg" width="260" alt="我的计分">
<img src="docs/screenshots/table.jpg" width="260" alt="全桌总览">
</p>

### 结算：排名、得分构成、长图、打印海报、评价

自动排名（总分平手共享胜利），每人的得分构成（计分轨 / 终局板块 / 研究 / 资源），两块终局板块的名次明细（含中立玩家），6 种成就。一键保存结算长图；「打印」生成 3 寸相纸（1200×1800）海报，按名次列出每人的星球头像、名字、总分和得分构成，底图是 Codex 生成的原创图。结算页最下面可以给游戏打分，计入[桌游小助手首页](https://boardgame.leisurecat.cloud)的统一评价（game key `gaia-project`）。

<p>
<img src="docs/screenshots/results.jpg" width="260" alt="结算">
<img src="docs/screenshots/poster.jpg" width="200" alt="打印海报">
</p>

### 往期对局

每局结束自动存档，可按玩家名、种族、颜色或房间码搜索。上方「成绩参照」按人数 × 是否带扩展列出平均分、冠军平均分和最高分；搜索玩家名时列出这个人的最高分和平均分。

### 规则助手

每个页面右下角「规则」，用中文问规则。只依据本站讲解稿（`tools/讲解稿.md`，含 18 个种族能力的概要）和常见问题（`tools/faq.json`，40 条）作答。模型顺序和超时切换与系列其他站一致：DeepSeek V4.1 Flash → Workers AI 上的 Qwen3.8 27B → DeepSeek V4 Pro；每小时的 DeepSeek 检查读匹兹堡站写的 KV。资料里没有的，模型只回「【需联网】+英文搜索词」，服务器调 DeepSeek 搜索接口（先搜 BGG），回答标「本站资料没有这一条，以下来自网上讨论，本站未核对」并列来源。

---

## 技术实现

纯前端页面 + Cloudflare Workers，没有构建步骤，没有框架。结构与姊妹项目一致。

| 部分 | 说明 |
|---|---|
| `public/logic.js` | 规则与状态逻辑（座位、种族、6 轮 × 4 阶段、pass 顺序、终局计分、中立玩家、成就），页面和服务端共用，服务端权威校验 |
| `public/phases.js` | 每个阶段的提示文字 |
| `public/setup.js` | 开局指南（人数 × 是否带扩展 + 本桌种族） |
| `public/factions.js`、`factions-view.js`、`factions-page.js` | 种族图鉴：能力、打法建议（带来源）、强度卡片 |
| `public/faction-stats.json` | 种族强度统计，由 `tools/faction_stats.py` 生成 |
| `public/app.js` | 房间页面（DOM `morph()` 增量渲染） |
| `public/teach.js` | 讲规则页的讲稿、注意事项、术语和图标速查 |
| `public/img/teach/` | 规则书截图（webp），`public/img/planet/` 是星球头像（截自扩展规则书第 5、16 页） |
| `public/img/bg.jpg`、`poster.jpg` | Codex 生成的原创背景和海报底图 |
| `src/worker.js` | 建房接口；`Room`（每个房间一个 Durable Object，WebSocket 同步）、`Lobby`（首页房间列表）、`Archive`（往期对局）；`/api/chat` 规则助手 |
| `tools/` | 讲解稿和常见问题 |
| `docs/` | 调研清单、规则核验与出处、README 截图 |

## 本地开发与部署

```bash
wrangler dev --port 8971     # 本地运行，打开 http://localhost:8971
wrangler deploy              # 部署
```

- Rate limit `namespace_id` 1181；`CHAT_STATE` 只读绑定匹兹堡站的 KV（DeepSeek 状态），本站不设 cron。
- 规则助手的密钥由站长自己设置：`wrangler secret put DEEPSEEK_API_KEY --name gaia-project-helper`。没设时助手提示「还没有配置好」。
- 图片缓存 7 天，替换同名图片后用户最多要等 7 天。

## 测试

需要本机 Chrome 和 `npm i playwright-core`。

```bash
node tests/test_logic.mjs                                                   # 规则逻辑：名次分、平手、计数 0、中立玩家、pass 顺序、撤销
node tests/test_room.mjs    http://localhost:8971/ ./shots                  # 两台手机：设置、种族介绍、开局指南、6 轮流程、计分、结算、长图、评价、存档
node tests/test_teach.mjs   http://localhost:8971/ ./shots                  # 讲规则页：两种模式、每个术语的原图注释、「问」按钮、注意事项、375px（可对线上跑）
node tests/test_factions.mjs http://localhost:8971/ ./shots                 # 种族图鉴：18 族资料齐全、来源有效、强度标签、排序、两种模式、#种族链接（可对线上跑）
node tests/test_history.mjs http://localhost:8971/ ./shots                  # 往期对局：存档、搜索、成绩参照、撤销终局删记录
node tests/test_history.mjs https://gaia.leisurecat.cloud/ ./shots --live  # 线上冒烟：打完一局再撤销，不留记录
node tests/test_review.mjs  http://localhost:8971/ ./shots                  # 评价卡（总入口接口用 page.route 拦截）
node tests/test_poster.mjs  http://localhost:8971/ ./shots                  # 打印海报：2 人和 4 人局，1200×1800、名次、字号、留边
node tests/test_chat.mjs    http://localhost:8971/ ./shots --no-key         # 规则助手界面（未配置密钥）
node tests/test_chat.mjs    http://localhost:8972/ ./shots --mock-upstream  # 备用模型切换（wrangler dev --port 8972 --var DEEPSEEK_API_KEY:fake --var DEEPSEEK_BASE:http://127.0.0.1:8842 --var CHAT_CF_MODEL:@cf/none/missing）
node tests/test_chat.mjs    http://localhost:8972/ ./shots --mock-web       # 联网查找（同上；和上一条隔 1 分钟跑，避开每分钟 8 问的限流）
node tests/test_chat.mjs    http://localhost:8972/ ./shots --fake-key       # 请求校验、上游出错、限流
```

打完整局的测试会在往期对局里留下记录，请对本地 `wrangler dev` 运行；线上只跑 `test_teach` 和 `test_history --live`。

## 声明

- 本项目是非官方的玩家工具，不提供游戏本体，也不能在线玩这个游戏。线下对局仍需实体《盖亚计划》。
- 规则依据 Capstone 英文规则书、官方勘误 FAQ 1.0 和 Feuerland《失落的舰队》德文规则书，出处逐条见 [docs/规则核验.md](docs/规则核验.md)。少数条目来自规则书作者在 BGG 的答复或社区共识，页面上已注明。
- 中文用词按社区常用说法，以游人码头中文版为准。
- 游戏名称、规则、封面和规则书图片的权利归 Feuerland Spiele / Capstone Games 所有。首页封面是 Feuerland 2024 年新版官方盒封面；规则书截图页脚署名并链接原文。背景图和海报底图是用 Codex 生成的原创图。
- 代码以 [MIT](LICENSE) 许可开源。
