// N-minute teach: a script the teacher reads aloud to start a first game, written in our own words from the official
// rulebooks (same wording as tools/讲解稿.md). Every important element gets a sentence; fine rulings are left to the
// rules assistant. Terms in {text|id} open a note with a picture cropped from the rulebooks (img/teach/<icon>.webp).
// Two modes, chosen at the top and remembered: with The Lost Fleet (default) or base game only. A line, question or
// note is for both, or {b} base only / {l} expansion only. Pictures: English rulebook (Capstone 2020) and the Lost Fleet
// rulebook (Feuerland 2024), credited in the footer.
const ICON = (id, cls = '') => id ? `<img class="ico ${cls}" src="img/teach/${id}.webp" alt="" loading="lazy">` : '';

// id: name, where you see it on the table, what it means. icon: a picture in img/teach/.
const TERMS = {
  sector: { name: '星区', icon: 'sector', where: '桌子中间拼星图用的六边形大板块，每块 19 格，上面印着各种星球。', what: '拼起来就是这局的星系。星球颜色代表类型，同一种颜色的星球不会挨着。终局有一块计分板块数你在几个星区里有建筑。' },
  faction: { name: '种族版图', icon: 'faction', where: '每人面前那块长版图，两面是同一种颜色的两个种族。', what: '上面摆着你的建筑、能量区和资源轨。建筑从左往右拿走，露出来的格子就是你每轮多出来的收入。版图上还印着种族能力和星际要塞建好后的能力。' },
  research: { name: '研究板', icon: 'research', where: '星图旁边那块竖着的大板：上面 6 条研究轨，下面一排科技板块和能量 / QIC 行动格。', what: '6 条轨是地形改造、航行、人工智能、盖亚计划、经济、科学。往上推进能变便宜、走更远、拿收入；终局每条轨到 3、4、5 级各 4 分。' },
  scoreboard: { name: '计分板', icon: 'scoreboard', where: '圆形的板，一圈是计分轨，中间放 6 块回合计分和 2 块终局计分。', what: '计分轨记每人现在的分，开局都在 10 分。' },
  roundtile: { name: '回合计分板块', icon: 'roundtile', where: '计分板上 1–6 号格，每轮一块。', what: '本轮你每做一次它画的事（比如建矿、升级成贸易站、推进研究），就立刻加上面的分。轮末拿走。' },
  finaltile: { name: '终局计分板块', icon: 'finaltile', where: '计分板右边两条绿色排名轨旁，开局随机抽 2 块。', what: '终局比谁做得多：第一名 18 分、第二 12、第三 6、第四 0；平手把名次分加起来平分，一项都没做到的不得分。2 人局多一个中立玩家参与排名。' },
  booster: { name: '回合助推板', icon: 'booster', where: '星图旁那排竖条板块，开局放「人数 + 3」块，每人手上一块。', what: '每轮给你额外收入，有的还带一个特殊行动或者 pass 时加分。pass 时换一块，不能连续两轮用同一块。' },
  techstd: { name: '标准科技板块', icon: 'techstd', where: '研究板下方那 9 叠小板块。', what: '升级成实验室或学院时拿一块：立刻或每轮给好处，同时在它上方那条轨推进 1 级（最下面 3 叠可以推任意一条）。同一种只能拿一块。' },
  techadv: { name: '高级科技板块', icon: 'techadv', where: '研究板每条轨 4 级和 5 级之间那块，每局只有 6 块。', what: '比标准的强得多。要拿：那条轨到 4 级以上、翻一块绿色联邦标记、再盖住自己一块标准科技。' },
  fedtoken: { name: '联邦标记', icon: 'fedtoken', where: '星图旁按种类叠好的六边形标记，绿面朝上。', what: '组成联邦时拿一块，立刻得上面的分和资源。绿面朝上的以后还能翻成灰面，用来拿高级科技或升到研究轨第 5 级。' },
  mine: { name: '矿场', icon: 'mine', where: '最小的建筑，种族版图上 8 个。', what: '建在空星球上就算殖民了这颗星球，要 1 矿石 2 信用点，外加改造星球的费用。能量值 1。' },
  trading: { name: '贸易站', icon: 'trading', where: '种族版图上 4 个。', what: '矿场升级而来：6 信用点 2 矿石；2 格内有对手的建筑只要 3 信用点。给信用点收入，能量值 2。' },
  lab: { name: '实验室', icon: 'lab', where: '种族版图上 3 个。', what: '贸易站升级而来：5 信用点 3 矿石，立刻拿一块科技板块。给知识收入，能量值 2。' },
  academy: { name: '学院', icon: 'academy', where: '种族版图上 2 个，一个给知识收入，一个给每轮拿 QIC 的行动。', what: '实验室升级而来：6 信用点 6 矿石，立刻拿一块科技板块。能量值 3。' },
  pi: { name: '星际要塞', icon: 'pi', where: '最大的建筑，种族版图上 1 个。', what: '贸易站升级而来：6 信用点 4 矿石。建好后解锁你种族的要塞能力，多拿能量收入。能量值 3。' },
  gaiaformer: { name: '盖亚改造器', icon: 'gaiaformer', where: '每人 3 个，开局放在一边；「盖亚计划」研究轨到 1、3、4 级各拿到一个。', what: '放到紫色的次元星球上开始盖亚计划，下一轮它就变成盖亚星球，只有你能在上面建矿。' },
  satellite: { name: '卫星', icon: 'satellite', where: '你颜色的小方块，开局放在一边，每条终局排名轨的 0 格也各放一颗。', what: '组联邦时用来连接不相邻的星球，放一颗要弃掉 1 个能量。' },
  credit: { name: '信用点', icon: 'credit', where: '种族版图资源轨上的黄色圆片（两个，最多 30）。', what: '就是钱：建矿、升级都要花。' },
  ore: { name: '矿石', icon: 'ore', where: '资源轨上的白色方片（最多 15）。', what: '建筑材料，改造星球也用它。' },
  knowledge: { name: '知识', icon: 'knowledge', where: '资源轨上的蓝色八边形片（最多 15）。', what: '每 4 知识推进一级研究。' },
  qic: { name: 'QIC', icon: 'qic', where: '绿色小方块（量子智能方块），放在种族版图上。', what: '很珍贵：每个让这次航行距离 +2，殖民盖亚星球要 1 个，还能用来做研究板上的 QIC 行动。' },
  power: { name: '能量', icon: 'power', where: '紫色圆片，放在种族版图的三个能量区里。', what: '只能花第 III 区里的。花掉的回到 I 区，再靠「充能」慢慢推回 III 区，像一个循环。' },
  powercycle: { name: '能量区', icon: 'powercycle', where: '种族版图左上的 I、II、III 三个紫色区，最左边绿色的是盖亚区。', what: '充能：I 区有就先把 1 个从 I 推到 II，I 区空了才从 II 推到 III。花能量：从 III 拿回 I。' },
  charge: { name: '充能', icon: 'charge', where: '带弯箭头的紫色能量图标。', what: '数字是充几次能量，按「先 I→II，再 II→III」一个个推。' },
  brainstone: { name: '智慧石', icon: 'brainstone', where: '紫色的宝石，只有利爪族用。', what: '在能量区里跟普通能量一起移动，但在 III 区花掉时当 3 个能量用。' },
  transdim: { name: '次元星球', icon: 'transdim', where: '星图上紫色漩涡的星球。', what: '不能直接建矿。要先用盖亚改造器开始盖亚计划，下一轮它变成盖亚星球。' },
  gaiaplanet: { name: '盖亚星球', icon: 'gaiaplanet', where: '星图上绿色的星球，以及次元星球改造后放上的绿色标记。', what: '任何种族都能住：付 1 个 QIC 就能建矿（自己改造出来的不用付）。有专门的回合计分和终局计分。' },
  terraform: { name: '地形改造', icon: 'terraform', where: '种族版图右下那个彩色星球环。', what: '离你母星颜色越远的星球，要改造的步数越多（1 到 3 步）。每步付矿石：地形改造轨 0–1 级 3 个，2 级 2 个，3 级起 1 个。' },
  range: { name: '航行距离', icon: 'range', where: '研究板上「航行」那条轨。', what: '新矿场离你已有的星球最多几格：航行 0–1 级 1 格，2–3 级 2 格，4 级 3 格，5 级 4 格。每花 1 个 QIC 再远 2 格。' },
  lostplanet: { name: '失落星球', icon: 'lostplanet', where: '一块圆形黑色标记，平时放在一边。', what: '第一个把航行推到第 5 级的人把它放到星图的空格上，算殖民了一颗新的星球类型（自带一个不能升级的矿场）。' },
  spacestation: { name: '空间站', icon: 'spacestation', where: '6 个十字形标记，只有蜂人用。', what: '蜂人建好星际要塞后放在空格上：能连进联邦（能量值 1），能当航行起点，终局算卫星；但不算建筑。' },
  actiontoken: { name: '行动标记', icon: 'actiontoken', where: '八边形的灰色小片。', what: '研究板上的能量 / QIC 行动和各处的特殊行动，每格每轮只能用一次，用了就盖一个行动标记，轮末收回。' },
  firstplayer: { name: '起始玩家标记', icon: 'firstplayer', where: '黑色的竖牌。', what: '每轮第一个 pass 的人拿走它，下一轮从他开始行动。' },
  turnorder: { name: '行动顺序卡', icon: 'turnorder', where: '印着 1–4 的小卡，只在用「可变行动顺序」进阶规则时用。', what: 'pass 时把卫星挪到另一侧最上面的空格，下一轮就按 pass 的先后行动。' },
  // The Lost Fleet (pictures from the Feuerland rulebook)
  ships: { name: '失落舰队飞船', icon: 'ships', where: '4 块长条飞船板放在星图旁（2 人局 3 块）；星图上有对应的飞船小板块。', what: '派一架探索穿梭机上去（一般花 5 分），这艘船上的行动、科技板块和联邦标记以后就对你开放。' },
  shuttle: { name: '探索穿梭机', icon: 'shuttle', where: '你颜色的小人形配件，放在自己的探索版图上（2 人局 2 架，3–4 人局 3 架）。', what: '每艘飞船你只能派一架。派的时候飞船要在你的航行距离内，可以花 QIC 加距离。' },
  explboard: { name: '探索版图', icon: 'explboard', where: '每个种族一块，放在种族版图左边。', what: '放穿梭机，写着派穿梭机的费用和你这个种族的特殊调整。' },
  artifacts: { name: '神器', icon: 'artifacts', where: '暮光号（Twilight）飞船上的圆形标记，数量等于人数。', what: '派过穿梭机到暮光号的人，可以把 6 个能量移出游戏，换一个神器：立刻得分或资源，有的算一次小行星或原行星殖民。' },
  asteroid: { name: '小行星', icon: 'asteroid', where: '一团紫红色碎石的新星球，多在星图边缘。', what: '建矿不用改造，也不用付矿场的钱，但要交出一个空闲的盖亚改造器，这个改造器这局就不回来了。' },
  proto: { name: '原行星', icon: 'proto', where: '青色、还在成形的新星球，多在星图边缘。', what: '任何种族都要改造 3 步才能建矿，建好额外得 6 分（开局起始建筑在原行星上不算）。' },
  interspace: { name: '交叉空间', icon: 'interspace', where: '错位拼图留下的单格空洞里放的小六边形，有的有飞船，有的有小行星或原行星。', what: '按人数用对应的那套。交叉空间不算星区。' },
  outer: { name: '外圈星区', icon: 'outer', where: '星图外沿缺口里补的小块星区，双面。', what: '新星球类型多在这里。它们不算 01–10 号正式星区，有专门的终局计分板块数外圈星区。' },
  colonize: { name: '殖民新星球板块', icon: 'colonize', where: '盖在研究板 QIC 行动格上的长条板块。', what: '提醒原行星和小行星怎么殖民；交出去的盖亚改造器放在上面。研究板原来的 QIC 行动这局不能用。' },
  scoreext: { name: '计分板扩展', icon: 'scoreext', where: '接在计分板下面，上面放一块额外的高级科技。', what: '这块高级科技不看研究轨等级：满 25 分（或 3–4 人局探索过 3 艘不同飞船）就能拿，其他条件照常。' },
  econ: { name: '经济轨补丁', icon: 'econ', where: '盖在研究板经济轨 3、4 级上的小板块，随机一面。', what: '扩展把经济轨 3、4 级的收入改了，以补丁上印的为准。' },
  lfstd: { name: '飞船上的科技板块', icon: 'lfstd', where: '飞船板上的科技格（扩展新增的标准科技，不混进研究板）。', what: '在这艘船上有穿梭机的人，升级拿科技板块时也可以选它，并在任意一条研究轨推进 1 级。' }
};

// The script: what to read aloud.
const PARTS = [
  { title: '怎么赢', sec: 35, lines: [
    { b: '这局玩《盖亚计划》。我先讲一遍主流程，讲完再一条条过注意事项。', l: '这局玩《盖亚计划》，带《失落的舰队》扩展。我先讲一遍主流程，讲完再一条条过注意事项。' },
    '每人扮演一个外星种族，在{星区|sector}拼成的星系里殖民星球、升级建筑、搞研究，把星球连成联邦。',
    '一共 6 轮，最后分数最高的人赢。分数平时就记在{计分板|scoreboard}的计分轨上，开局每人 10 分。',
    '加分主要来自：每轮的{回合计分板块|roundtile}、组联邦、科技和助推板；终局再算两块{终局计分板块|finaltile}、研究轨和剩下的资源。'
  ], ask: ['终局怎么计分？', '回合计分板块怎么加分？'] },
  { title: '你的种族和资源', sec: 60, nsec: 70, lines: [
    '你面前的{种族版图|faction}上摆着你的建筑：{矿场|mine}、{贸易站|trading}、{实验室|lab}、{学院|academy}和{星际要塞|pi}。建筑从左往右拿到星图上，露出来的格子就是你每轮的收入。',
    '四种资源：{信用点|credit}是钱，{矿石|ore}是材料，{知识|knowledge}用来搞研究，绿色的{QIC|qic}最珍贵。',
    '还有{能量|power}：放在 I、II、III 三个{能量区|powercycle}里循环，只能花 III 区的；花掉回到 I 区，靠{充能|charge}慢慢推回去。',
    '每个种族的能力都不一样，印在种族版图上；建好星际要塞后还会多一个要塞能力。',
    { l: '扩展加了 4 个新种族，起始在新星球{小行星|asteroid}或{原行星|proto}上，只有 1 座起始建筑。' }
  ], ask: ['能量怎么充、怎么花？', '资源最多能有多少？'] },
  { title: '一轮怎么走', sec: 45, lines: [
    '每轮四个阶段。①收入：大家同时拿版图上露出的收入、助推板和研究轨给的收入。',
    '②盖亚：上一轮开始的盖亚计划完成，紫色{次元星球|transdim}变成绿色{盖亚星球|gaiaplanet}。',
    '③行动：从起始玩家起顺时针，每次只做一个行动，一直轮到所有人 pass。④清理：收回行动标记，拿走本轮的回合计分。',
    'pass 时换一块{回合助推板|booster}，不能连续两轮用同一块；第一个 pass 的人拿{起始玩家标记|firstplayer}，下一轮先手。本站「流程」页会一步步提示。'
  ], ask: ['pass 的时候要做什么？', '下一轮谁先手？'] },
  { title: '主要行动', sec: 100, nsec: 120, lines: [
    '建矿：在{航行距离|range}之内的空星球上放{矿场|mine}。不是母星颜色的要{地形改造|terraform}，离你颜色越远步数越多，每步付矿石；{盖亚星球|gaiaplanet}付 1 个 QIC 就能住。',
    '升级：矿场 → 贸易站 → 实验室 → 学院，或贸易站 → 星际要塞。旁边有对手的建筑，升级贸易站更便宜。升成实验室和学院时拿一块{科技板块|techstd}。',
    '盖亚计划：把{盖亚改造器|gaiaformer}放到次元星球上，同时把几个能量移到盖亚区，下一轮它就变成盖亚星球。',
    '推进研究：每 4 知识在{研究板|research}上升一级，越往上越强；拿科技板块也能顺便推进。',
    '研究板下方还有能量行动和 QIC 行动，便宜又好用，但每格每轮只有一个人能用。',
    { l: '扩展新增两个行动：派{探索穿梭机|shuttle}去{失落舰队飞船|ships}，解锁船上的行动、科技和联邦标记；派到暮光号后还能用 6 个能量换{神器|artifacts}。研究板上原来的 QIC 行动被{殖民新星球板块|colonize}盖住，这局不能用。' }
  ], ask: ['建矿需要什么条件？', '地形改造要几步、花多少矿石？', '升级建筑要花多少？', { l: '怎么探索失落舰队的飞船？' }] },
  { title: '吸能量和联邦', sec: 55, lines: [
    '有人建矿或升级时，2 格内有你建筑的人可以「吸能量」：吸几个能量就扣几减一分，比如吸 3 个扣 2 分；不想要可以不吸。',
    '组建联邦：把相连的几颗自己的星球围成一组，建筑能量值加起来至少 7；不相邻的用{卫星|satellite}连起来，每颗卫星弃 1 个能量。',
    '组成联邦拿一个{联邦标记|fedtoken}，立刻得分和资源；它还能翻面，用来拿{高级科技|techadv}或把研究推到第 5 级。'
  ], ask: ['吸能量要扣几分？', '组建联邦有什么条件？', '卫星怎么放？'] },
  { title: '结束和计分', sec: 45, nsec: 50, lines: [
    '第 6 轮所有人 pass 后游戏结束，接着终局计分：',
    '两块{终局计分板块|finaltile}按名次拿 18、12、6 分，2 人局有一个中立玩家参与排名；每条研究轨到 3、4、5 级各 4 分；剩下的信用点、矿石、知识合起来每 3 个 1 分。',
    { l: '扩展有 3 块新的终局板块：小行星最多、星际要塞到学院最远、殖民的外圈星区最多。' },
    '这些都在本站「计分」页填，手机自动算。主流程就这些，下面一条条过注意事项。'
  ], ask: ['终局计分板块平手怎么算？', '2 人局的中立玩家是怎么回事？'] }
];

// 注意事项: written answers for the easy-to-get-wrong points, gone through after the script. Own words, from the
// rulebooks and tools/faq.json (which cites the pages). Optional third item 'b' / 'l' keeps a note to one mode.
const NOTES = [
  ['吸能量怎么算', '有人建矿或升级时，2 格内有你建筑的人才能吸。只按你在范围内能量值最高的那一座算（矿 1，贸易站和实验室 2，学院和要塞 3），扣「能量数减 1」分。要么全吸要么不吸；只有能量区推不满、或者分数不够时，才能少吸。已经 pass 的人也能吸，建造的人要指出谁能吸。'],
  ['能量循环', '充能时 I 区有能量就先把它推到 II 区，I 区空了才把 II 区的推到 III 区，都空了就充不动。花能量只能花 III 区的，花完回到 I 区。「获得能量」是从供应区拿新的放进 I 区，和充能不是一回事。'],
  ['自由行动', '只能在自己回合、主行动之前或之后做，可以做很多次：4 能量换 1 QIC，3 能量换 1 矿石，4 能量换 1 知识，1 能量换 1 信用点，1 QIC 换 1 矿石，1 知识或 1 矿石换 1 信用点，1 矿石换 1 能量；还能弃 II 区 1 个能量，把另一个从 II 推到 III。别人回合、pass 之后都不能做。'],
  ['地形改造和航行', '离母星颜色越远，改造步数越多（1 到 3 步），每步的矿石看地形改造轨：0–1 级 3 个，2 级 2 个，3 级起 1 个。免费步数用不完就作废，不够可以再付矿石。航行距离从你任何一颗已殖民的星球数起，走最短路线，中途经过什么星球都没关系；每花 1 个 QIC 再远 2 格。'],
  ['盖亚计划的费用', '要有一个空闲的盖亚改造器，把能量从 I、II、III 区移到盖亚区：盖亚计划轨 1–2 级 6 个，3 级 4 个，4–5 级 3 个（官方勘误）。下一轮盖亚阶段才完成，最后一轮开始的永远完不成。改造好的盖亚星球只有你能建矿，而且不用付 QIC；改造器等你建了矿才回来。'],
  ['盖亚星球和次元星球', '次元星球（紫色）不能直接建矿，只能先做盖亚计划。盖亚星球（绿色）谁都能殖民，不用改造，但要付 1 个 QIC（格伦星人付 1 矿石）。放着别人盖亚改造器的星球，你不能殖民。放着改造器、还没建矿的星球不算殖民，连主人自己也不能把它当航行起点。'],
  ['升级的费用和科技板块', '贸易站 6 信用点 2 矿石，2 格内有对手建筑只要 3 信用点 2 矿石；要塞 6 信用点 4 矿石；实验室 5 信用点 3 矿石；学院 6 信用点 6 矿石。升成实验室或学院各拿一块科技板块：同一种不能拿两块；上排 6 叠只能推进上方那条轨，下排 3 叠可以推任意一条。'],
  ['高级科技怎么拿', '三个条件都要满足：你在那条轨到了 4 级或 5 级；翻一块绿面朝上的联邦标记；盖住自己一块还没被盖的标准科技。被盖住的标准科技不再生效，但仍然算你拥有，不能再拿同一种。高级科技用完不补。', 'b'],
  ['高级科技怎么拿', '三个条件都要满足：你在那条轨到了 4 级或 5 级（计分板扩展上那块改成满 25 分，或 3–4 人局探索过 3 艘不同飞船）；翻一块绿面朝上的联邦标记；盖住自己一块还没被盖的标准科技。被盖住的不再生效，但仍算你拥有。', 'l'],
  ['研究推进和第 5 级', '每 4 知识升一级，带白边星标的奖励立刻拿。从 2 级升到 3 级时充 3 个能量（官方勘误，拿科技板块顺带推进也算）。升到第 5 级还要翻一块绿色联邦标记，而且每条轨的第 5 级只能有一个人。'],
  ['组建联邦的细节', '建筑能量值合计至少 7（异空族要塞后 6）。卫星每颗弃 1 个能量，只能放在没有星球的格子上，要用最少的卫星连起来；能少一颗星球和一颗卫星还成立的，就不能这么组。新联邦的星球和卫星不能挨着你已有的联邦。每颗星球、每颗卫星只属于一个联邦。'],
  ['行动格每轮一次', '研究板上的能量行动、QIC 行动，以及种族版图、助推板、科技板块上的橙色特殊行动，每格每轮只能用一次，用完盖行动标记。特殊行动不能和别的行动合在一回合里做。'],
  ['pass 的步骤', '先从剩下的助推板里拿一块新的（背面朝上放，表示你 pass 了），再交回手上那块，不能留着同一块。交回的助推板上有 pass 加分的现在结算；科技板块上的 pass 加分每次 pass 都算。第一个 pass 的人拿起始玩家标记。最后一轮只交回，不拿新的。'],
  ['失落星球', '航行推到第 5 级的人，立刻把失落星球放在航行距离内一个没有星球、卫星和空间站的空格上。它算建了一个矿（对手可以吸能量），算一种独立的星球类型，能量值 1，不能升级。上面那颗卫星只是标记，不算卫星。'],
  ['终局计分板块', '名次分 18 / 12 / 6 / 0；平手的人把占的名次分加起来平分，比如两人并列第一各得 15。计数为 0 的人不得分（规则书作者在 BGG 的答复，规则书没写）。2 人局有中立玩家，按板块右下角的数字参与排名。排名轨上的格子不够数可以继续往上数，不封顶。'],
  ['终局其他得分', '每条研究轨到 3、4、5 级各 4 分（5 级就是 12 分）。剩下的信用点、矿石、知识加在一起，每 3 个 1 分；QIC 和能量不算。总分一样的人共享胜利。'],
  ['开局放建筑', '从起始玩家起顺时针，每人在自己颜色的星球上放 1 个矿场；再从最后一位起逆时针放第 2 个。异空族等大家都放完再放第 3 个，蜂人最后把星际要塞放在任意红色星球上。开局放置时对手不吸能量。', 'b'],
  ['开局放建筑', '分三轮放，开局对手不吸能量：① 基础种族（蜂人除外）照常放 2 个矿场，异空族 3 个；② 扩展种族从起始玩家起顺时针放自己唯一的起始建筑；③ 蜂人最后把星际要塞放在任意红色星球上。', 'l'],
  ['探索飞船', '飞船小板块要在你的航行距离内（可以花 QIC、用加距离的助推板）。一般花 5 分；炽炎族花 7 分，利爪族还要把智慧石放进盖亚区，超星人和伊塔星人还要弃 1 个能量。每艘船每人只能派一架；不是第一个到的人立刻得能量。飞船不算殖民，不能当航行起点。', 'l'],
  ['飞船上的行动', '在这艘船上有穿梭机才能用船上的行动，每格每轮一次，有的除了能量还要别的资源。船上「拿科技板块」只要 3 QIC，也可以选这艘船上的科技；「星球类型得分」基础分降成 2 分；「再结算联邦标记」连标记上的其他立即效果也再拿一次。', 'l'],
  ['小行星和原行星', '原行星：所有种族都要改造 3 步，建好多得 6 分（起始建筑除外）。小行星：交出一个空闲的盖亚改造器放到殖民新星球板块上，这个改造器这局不回来；不用付矿场的 1 矿石 2 信用点。', 'l'],
  ['神器', '派过穿梭机到暮光号的人，可以把 I、II、III 区任意 6 个能量移出游戏，换一个神器。「7 分 + 殖民」那两个算一次小行星或原行星殖民（不属于任何星区，也不拿原行星的 6 分），终局计数时当成一座矿场。', 'l'],
  ['扩展里的星区怎么数', '交叉空间不算星区。外圈星区和 01–10 号正式星区是分开的：基础的「殖民的星区最多」只数正式星区；扩展有专门数外圈星区的终局板块。组联邦时卫星不能放在飞船小板块上。', 'l'],
  ['扩展的平衡改动', '经济轨 3、4 级的收入换成补丁上的。蜂人开局 I、II 区各只放 2 个能量，疯狂机器开局 3 知识，亚特兰斯星人的收入有调整，不足 4 人时还要用调整板块盖住要塞能力。以各自探索版图上印的为准。', 'l']
];

// Icon guide, grouped the way things sit on the table.
const GROUPS = [
  ['星图', ['sector', 'transdim', 'gaiaplanet', 'lostplanet', 'terraform', 'range']],
  ['建筑', ['mine', 'trading', 'lab', 'academy', 'pi', 'gaiaformer', 'satellite', 'spacestation']],
  ['资源和能量', ['credit', 'ore', 'knowledge', 'qic', 'power', 'powercycle', 'charge', 'brainstone']],
  ['板子和板块', ['faction', 'research', 'techstd', 'techadv', 'fedtoken', 'booster', 'actiontoken']],
  ['计分', ['scoreboard', 'roundtile', 'finaltile', 'firstplayer', 'turnorder']],
  ['失落的舰队', ['ships', 'shuttle', 'explboard', 'artifacts', 'asteroid', 'proto', 'interspace', 'outer', 'colonize', 'scoreext', 'econ', 'lfstd'], 'l']
];

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const term = (text, id) => `<button type="button" class="term" data-t="${id}">${ICON(TERMS[id].icon)}${esc(text)}</button>`;
const line = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\{([^|}]+)\|(\w+)\}/g, (_, t, id) => term(t, id));
const label = s => esc(s).replace(/\{([^|}]+)\|(\w+)\}/g, (_, t, id) => `<span class="tlab">${ICON(TERMS[id].icon)}${esc(t)}</span>`);
const askBtn = (text, q) => `<button type="button" class="tq" data-q="${esc(q)}">问 <span>${label(text)}</span></button>`;

let mode = 'l';
try { if (localStorage.getItem('gaia-teach-mode') === 'b') mode = 'b'; } catch {}
const pick = x => typeof x === 'string' ? x : x[mode];
const only = list => list.map(pick).filter(Boolean);
const notes = () => NOTES.filter(n => !n[2] || n[2] === mode);
const BASE_NOTES = new Set(NOTES.filter(n => n[2] !== 'l').map(n => n[0]));
const secs = p => mode === 'l' && p.nsec ? p.nsec : p.sec;

function render() {
  const total = PARTS.reduce((t, p) => t + secs(p), 0) / 60;
  document.getElementById('teach').innerHTML = `
  <div class="tmode" role="group" aria-label="这局怎么玩"><span>这局</span>
    <button type="button" data-mode="l" aria-pressed="${mode === 'l'}">带失落的舰队</button><button type="button" data-mode="b" aria-pressed="${mode === 'b'}">只玩基础</button></div>
  <p class="tlead">讲的人照着念，约 ${Math.round(total)} 分钟就能开局。<b>带下划线的词</b>点一下看规则书原图和解释；有疑问点「问」，规则助手马上回答。</p>
  <nav class="tnav">${PARTS.map((p, i) => `<a href="#p${i + 1}"><i>${i + 1}</i>${p.title}</a>`).join('')}<a href="#later">注意事项</a><a href="#icons">图标速查</a></nav>
  ${PARTS.map((p, i) => `<section class="card tpart" id="p${i + 1}">
    <h2 class="h"><span><i>${i + 1}</i>${p.title}</span><small>约 ${secs(p)} 秒</small></h2>
    ${only(p.lines).map(s => `<p class="tline">${line(s)}</p>`).join('')}
    <div class="tasks"><em>桌上常见疑问</em>${only(p.ask).map(q => askBtn(q, q)).join('')}</div>
  </section>`).join('')}
  <section class="card tpart" id="later">
    <h2 class="h"><span><i>!</i>注意事项</span><small>${notes().length} 条</small></h2>
    <p class="tnote">流程讲完后，一条一条过一遍。这些是主流程之外容易出错、容易争的地方，点开念答案。</p>
    ${notes().map(([t, a, m], i) => `<details class="fq tnotei"><summary><i>${i + 1}</i>${esc(t)}${m === 'l' && !BASE_NOTES.has(t) ? '<em class="tnw">扩展</em>' : ''}</summary><p>${esc(a)}</p>
      <button type="button" class="tq tmore" data-q="${esc(`「${t}」这一条我还有疑问，请再讲讲。`)}">还有疑问？问规则助手</button></details>`).join('')}
    <p class="tnote">注意事项里没有的，点右下角「规则」问 AI，本站资料查不到会联网找。</p>
  </section>
  <a class="btn tgo" href="/">讲完了，去建房间</a>
  <h2 class="h" id="icons">图标速查<small>点图标看解释</small></h2>
  ${GROUPS.filter(g => !g[2] || g[2] === mode).map(([g, ids]) => `<div class="card tgrid"><h3>${g}</h3><div>${ids.map(id => `<button type="button" class="tic" data-t="${id}">${ICON(TERMS[id].icon)}<span>${TERMS[id].name}</span></button>`).join('')}</div></div>`).join('')}
  <footer>依据官方规则书 · 图片截自 Capstone Games 英文规则书（<a href="https://www.feuerland-spiele.de/en/games/gaia-project/" target="_blank" rel="noopener">Feuerland 官网</a>）和 Feuerland Spiele《失落的舰队》德文规则书（<a href="https://www.feuerland-spiele.de/fileadmin/game/Gaia_Project/Gaia_Project_Verlorene_Flotte/GP_Exp_Rule_DE_Web.pdf" target="_blank" rel="noopener">原文</a>），版权归 Feuerland Spiele 所有 · 用词以游人码头中文版为准，本站按社区常用叫法 · 非官方玩家工具</footer>`;
}
render();

const sheet = document.createElement('div');
sheet.className = 'tsheet hidden';
document.body.appendChild(sheet);
const close = () => sheet.classList.add('hidden');
function show(id) {
  const t = TERMS[id];
  sheet.innerHTML = `<div class="tsbg"></div><div class="tsbox" role="dialog" aria-label="${esc(t.name)}">
    <div class="tshd">${ICON(t.icon, 'big')}<b>${esc(t.name)}</b><button type="button" class="tsx" aria-label="关闭">×</button></div>
    <h4>在桌上哪儿看到</h4><p>${esc(t.where)}</p><h4>什么意思</h4><p>${esc(t.what)}</p>
    <button type="button" class="btn navy tsask" data-q="${esc(`「${t.name}」是什么，怎么用？`)}">还不懂？问规则助手</button></div>`;
  sheet.classList.remove('hidden');
}
const ask = q => { close(); window.askRules?.(q); };
document.addEventListener('click', e => {
  const m = e.target.closest('[data-mode]');
  if (m) {
    if (m.dataset.mode === mode) return;
    mode = m.dataset.mode;
    try { localStorage.setItem('gaia-teach-mode', mode); } catch {}
    return render();
  }
  const t = e.target.closest('[data-t]');
  if (t) return show(t.dataset.t);
  const q = e.target.closest('[data-q]');
  if (q) return ask(q.dataset.q);
  if (e.target.closest('.tsx,.tsbg')) close();
});
addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
