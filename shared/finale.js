// 终局审判、最终抉择与结局配置。
export const TRIAL_QUESTIONS = [
  {
    id: 'q_lock',
    q: '三年前冬至夜，东翼的门为何在十一时四十五分被锁上？',
    options: [
      { id: 'plague', label: '伯爵为隔离“灰眠症”，朱利安奉命封锁东翼', sub: '报告与伯爵忏悔书都如此记载' },
      { id: 'greed', label: '朱利安为独占遗产，提前锁门纵火', sub: '与时间线和账目不符' },
      { id: 'ritual', label: '玛蒂尔德下令锁门，好让卡米耶无法逃出钟楼', sub: '玛蒂尔德当时没有指挥巡逻队的权力' },
      { id: 'red', label: '赤灯会为逼迫伯爵现身而锁门', sub: '赤灯会三年前尚未介入庄园' },
    ],
    answer: 'plague',
    explain: '朱利安在 11:45 奉命封锁东翼，名义是隔离疫情。他并不知道门内后来会发生什么，但正是这道锁断绝了卡米耶的退路。',
  },
  {
    id: 'q_death',
    q: '官方记录称卡米耶于 11:47 死于“心疾猝亡”。哪一项最能证明这份记录是伪造的？',
    options: [
      { id: 'menu', label: '晚宴菜单上有一道被划去的“夜莺舌冻”', sub: '只是可疑，不能证明死亡时间' },
      { id: 'faucher_pulse', label: '福歇医生的来信承认：卡米耶被抬出东翼时仍有脉搏', sub: '经手医生的直接证词' },
      { id: 'ledger', label: '账册上有一笔付给福歇医生的“文书费”', sub: '说明有利益往来，但仍非直接反证' },
      { id: 'clock', label: '门厅的钟停在 11:47', sub: '只证明时间被刻意固定' },
    ],
    answer: 'faucher_pulse',
    explain: '福歇医生在信中承认，他摸到了卡米耶的脉搏。死亡证明上的 11:47 是伯爵口述的时间，不是死亡时间——她当时还活着。',
  },
  {
    id: 'q_fire',
    q: '是谁点燃了东翼，又为什么？',
    options: [
      { id: 'count', label: '阿德里安伯爵：为了烧掉实验记录和受试者', sub: '伯爵在忏悔书中否认纵火，且他本人也死在火中' },
      { id: 'mathilde_fire', label: '玛蒂尔德：为了毁掉夜莺钟，却把卡米耶逼进了地下', sub: '告解书与卡米耶日记相互印证' },
      { id: 'red_fire', label: '赤灯会：为了提前引发革命', sub: '赤灯会三年前尚未下达行动命令' },
      { id: 'julien_fire', label: '朱利安：为了销毁东翼封锁报告', sub: '报告现存于画廊，且他当时在门外' },
    ],
    answer: 'mathilde_fire',
    explain: '玛蒂尔德在告解中承认，她割断钟绳、点燃东翼，本意是让钟永远哑掉。火却切断了卡米耶的退路，她随后将卡米耶带入密仪厅。',
  },
  {
    id: 'q_principle',
    q: '夜莺钟“唤醒”伊莎贝尔的真正原理是什么？',
    options: [
      { id: 'soul', label: '伊莎贝尔的灵魂一直住在钟里，只等血肉容器', sub: '伯爵与玛蒂尔德都曾这样相信' },
      { id: 'mimic', label: '钟会学习容器里的声音，再把它变成听者最想听见的东西', sub: '伯爵忏悔书与以撒蓝图都指向这一点' },
      { id: 'gold', label: '黄金与银盐的共振能召回亡者', sub: '把炼金术误当成了原理' },
      { id: 'demon', label: '钟舌里封着一只魔鬼，以声音为食', sub: '教会的说法，没有证据' },
    ],
    answer: 'mimic',
    explain: '夜莺钟并不能召回死者。它只会先模仿容器里的声音，再放大听者最想听见的东西。伊莎贝尔从未回来——回来的只是伯爵与玛蒂尔德的执念。',
  },
  {
    id: 'q_camille',
    q: '若要卡米耶保持自己、不被钟声覆盖，最关键的是什么？',
    options: [
      { id: 'kill', label: '杀死玛蒂尔德，仪式就会自动中止', sub: '钟已经启动，主持者的死亡不能停钟' },
      { id: 'silence_only', label: '只要把钟砸碎，卡米耶就一定会得救', sub: '暴力毁钟能停钟，却可能让容器一起碎裂' },
      { id: 'name_and_dawn', label: '让她保有自己的名字与记忆，并让活人的晨钟压过夜莺钟', sub: '“若容器尚有自我，钟声就无法覆盖她”' },
      { id: 'fire', label: '用火把钟和庄园一起烧掉', sub: '赤灯会的方案，会牺牲容器与证据' },
    ],
    answer: 'name_and_dawn',
    explain: '卡米耶必须记得自己是谁，同时需要另一口为活人而响的钟——圣奥班的晨钟——压过夜莺钟的共振。这也需要一位愿意站出来的神父。',
  },
];

export const FINAL_CHOICES = {
  silence: {
    id: 'silence',
    label: '击碎夜莺钟',
    short: '碎钟',
    glyph: '✶',
    color: '#d7c39a',
    alignHint: '守夜人 · 无旗者',
    description:
      '拆开配重机关，让钟锤倒转，从内部击碎夜莺钟。没有奇迹，也没有回声——只有一口终于哑掉的钟。',
    detail: '若证据充分、卡米耶保有自我且有人愿意承担后果，破晓会在碎裂声中到来；否则只剩灰烬。',
  },
  dawn: {
    id: 'dawn',
    label: '敲响黎明之钟',
    short: '晨钟',
    glyph: '☩',
    color: '#e6d8af',
    alignHint: '守夜人',
    description:
      '让奥古斯特神父在圣奥班敲响晨钟，同时引导夜莺钟只报时、不招魂。两口钟同时响起，全城都会成为证人。',
    detail: '需要奥古斯特神父成为盟友，并掌握足够真相；否则晨钟无人敲响，仪式会滑向灰烬。',
  },
  burn: {
    id: 'burn',
    label: '点燃这座庄园',
    short: '焚庄',
    glyph: '♨',
    color: '#c84939',
    alignHint: '赤灯会',
    description:
      '把火油泼向钟楼与账册。让旧世界和它的秘密一起烧掉——但先确保该被带出来的人已经出来了。',
    detail: '若小皮埃尔获救、罗丝解毒且玛蒂尔德释怀，火会成为净火；否则红莲之夜将吞没无辜者。',
  },
  crown: {
    id: 'crown',
    label: '把夜莺之心交给铁钥会',
    short: '献钟',
    glyph: '⚜',
    color: '#c19a52',
    alignHint: '铁钥会',
    description:
      '把钟心封入铅匣，交给梅西耶。你们会拿到特赦状、头衔与沉默——以及一种体面而安全的余生。',
    detail: '铁钥会会带走钟与所有证据。卡米耶将作为“贵重资产”被移交。',
  },
  flee: {
    id: 'flee',
    label: '带着秘密离开',
    short: '离场',
    glyph: '☾',
    color: '#9ba3a8',
    alignHint: '无旗者',
    description:
      '趁钟声未落，带上能带走的东西，消失在雨雾里。庄园会继续呼吸，而你们至少还活着。',
    detail: '没有任何人能保证卡米耶或圣奥班的明天。你们保住了自己。',
  },
  rite: {
    id: 'rite',
    label: '完成猩红弥撒',
    short: '续仪',
    glyph: '♁',
    color: '#a32635',
    alignHint: '—',
    description:
      '最后一次拨动钟锤，把卡米耶交给夜莺钟。让伊莎贝尔·德·莫尔奈在黎明前归来——或者说，让某个东西用她的声音归来。',
    detail: '仪式会完成。走出来的东西会记得你们每个人的名字。',
  },
};

export const FINAL_CHOICE_ORDER = ['silence', 'dawn', 'burn', 'crown', 'flee', 'rite'];

export const CONTINGENCIES = {
  none: {
    id: 'none',
    label: '静观其变',
    glyph: '○',
    description: '不设底牌。你的票就是你的票。',
  },
  preempt: {
    id: 'preempt',
    label: '先发制人',
    glyph: '⚔',
    description: '若有人背叛你，背叛者的终局票作废，你获得「反杀」记录；若无人背叛，此底牌不生效。',
  },
  martyr: {
    id: 'martyr',
    label: '以己为祭',
    glyph: '✝',
    description: '你的终局票权重 +1；若结局走向破晓或灰烬，你代替卡米耶留在钟中。',
  },
};

export const ENDINGS = {
  dawn: {
    id: 'dawn',
    title: '破晓之钟',
    latin: 'THE DAWN BELLS',
    kicker: '真结局 · 守夜人的黎明',
    tone: 'bittersweet',
    color: '#e2c98e',
    art: 'assets/images/endings/dawn.jpg',
    subtitle: '钟声碎裂之处，天亮了。',
    epigraph: '“你们不能替死者原谅，但你们可以让活着的人把名字说完。”',
    summary:
      '夜莺钟在晨祷的第七声里裂成两半。圣奥班的钟声第一次不是为了召唤亡魂，而是为了叫醒活人。证据被念出，名字被记下；庄园的灰烬里，有人终于学会了放手。',
  },
  ashes: {
    id: 'ashes',
    title: '灰烬圣歌',
    latin: 'A HYMN OF ASHES',
    kicker: '苦涩结局 · 无钟的清晨',
    tone: 'bittersweet',
    color: '#c9b49c',
    art: 'assets/images/endings/ashes.jpg',
    subtitle: '钟哑了。有人留在了钟里。',
    epigraph: '“碎掉的钟不会再响。可有些名字，从此只能由活着的人替它发声。”',
    summary:
      '夜莺钟被击碎，共振戛然而止。可容器与钟早已长在一起——有人在最后一刻把自己留在了钟里，换回卡米耶的一线呼吸，或者只是让钟声彻底停下。黎明来得安静而漫长。',
  },
  red_dawn: {
    id: 'red_dawn',
    title: '红莲破晓',
    latin: 'RED LOTUS AT DAWN',
    kicker: '赤灯会 · 净火结局',
    tone: 'fiery',
    color: '#e45e3a',
    art: 'assets/images/endings/red_dawn.jpg',
    subtitle: '火烧掉了庄园，却没有烧掉该活下来的人。',
    epigraph: '“火不认得好人。是我们把它带到了该烧的地方。”',
    summary:
      '大火吞没了黑棘庄园、账册与那口钟。皮埃尔背着卡米耶从密道跑出来，罗丝在晨光里咳出了第一口黑痰，玛蒂尔德留在火里，把银链门的钥匙抛给了最后离开的人。圣奥班的穷人分到了粮食，也分到了一个没有钟声的清晨。',
  },
  red_night: {
    id: 'red_night',
    title: '红莲之夜',
    latin: 'NIGHT OF RED LOTUS',
    kicker: '赤灯会 · 失控结局',
    tone: 'dark',
    color: '#b62f32',
    art: 'assets/images/endings/red_night.jpg',
    subtitle: '火烧得很大，有些人没能出来。',
    epigraph: '“旧世界烧成了灰。可灰里还站着人，只是人们假装没看见。”',
    summary:
      '火油泼上钟楼，火舌顺着铜管一路舔进密仪厅。钟声在火里乱响了一阵，终于哑了。赤灯会说这是胜利。可皮埃尔的粉笔、罗丝的汤碗、卡米耶没有唱完的歌，也一起留在了灰里。',
  },
  iron: {
    id: 'iron',
    title: '铁笼夜莺',
    latin: 'THE IRON CAGE',
    kicker: '铁钥会 · 秩序结局',
    tone: 'cold',
    color: '#c4a56a',
    art: 'assets/images/endings/iron.jpg',
    subtitle: '钟被锁进了更结实的笼子。',
    epigraph: '“秩序不是枷锁——说这话的人，手里总拿着钥匙。”',
    summary:
      '夜莺之心被封进铅匣，连夜送往巴黎。特赦状上填了你们的名字，圣奥班的早晨看上去和昨天没有分别。只是每逢午夜，镇上的孩子仍说能听见一个女人在唱歌，唱到第四句就哭。',
  },
  crimson: {
    id: 'crimson',
    title: '猩红弥撒',
    latin: 'THE CRIMSON MASS',
    kicker: '坏结局 · 归来者',
    tone: 'horror',
    color: '#a01f2e',
    art: 'assets/images/endings/crimson.jpg',
    subtitle: '伊莎贝尔回来了。或者，某个用她声音说话的东西回来了。',
    epigraph: '“她微笑着叫出你们每一个人的名字。可她的眼睛，谁也没有看。”',
    summary:
      '第十三声钟响彻圣奥班。玻璃圣龛碎裂，一个穿白裙的女人赤脚走出，念出你们每个人的名字——包括那些从未告诉过任何人的乳名。玛蒂尔德跪下去抱住她的裙角。卡米耶的声音从钟里传出来，越来越轻，最后只剩下回声。',
  },
  longnight: {
    id: 'longnight',
    title: '漫漫长夜',
    latin: 'THE LONGEST NIGHT',
    kicker: '败北结局 · 无人抵达黎明',
    tone: 'void',
    color: '#6e1420',
    art: 'assets/images/endings/longnight.jpg',
    subtitle: '钟没有停。也没有人听见第十三声。',
    epigraph: '“地下的钟声吞没了所有脚步声。宾客名册上，四个名字被同一道墨线划去。”',
    summary:
      '守夜人在密仪厅里找到了你们。格挡、反击、呼救——都没有撑到第四音环归位。蜡烛一支支熄灭，夜莺钟重新开始计数。圣奥班第二天照常下雨，没有人发现庄园里少了四个客人。',
  },
  fog: {
    id: 'fog',
    title: '雾隐',
    latin: 'INTO THE MIST',
    kicker: '无旗者 · 离场结局',
    tone: 'grey',
    color: '#a4a9a3',
    art: 'assets/images/endings/fog.jpg',
    subtitle: '你们活了下来。钟还在响。',
    epigraph: '“不是所有故事都需要一个英雄。有些只需要几个愿意活到明天的人。”',
    summary:
      '你们在钟声最响的时候出了庄园。身后，圣奥班的灯火在雨雾里越来越小。第二天，赤灯会、铁钥会与守夜人都来打听夜莺之心去了哪里；你们把秘密拆成四份，各自带进新的名字里。活着并不比死去轻松，但至少明天还归你们所有。',
  },
};

export const ENDING_ORDER = ['dawn', 'ashes', 'red_dawn', 'red_night', 'iron', 'crimson', 'longnight', 'fog'];

export const TRIAL_BY_ROLE = Object.fromEntries(TRIAL_QUESTIONS.map((q) => [q.id, q]));
