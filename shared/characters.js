// 《夜莺挽歌：黑棘庄园》—— 角色、阵营与章节
export const GAME_META = {
  title: '夜莺挽歌',
  subtitle: '黑棘庄园',
  latin: 'NIGHTINGALE REQUIEM',
  latinSub: 'CHÂTEAU D’ÉPINE-NOIRE',
  version: '1.0.0',
  date: '1792 年霜月十七日 · 圣奥班',
  tagline: '钟声响起之前，没有人是无辜的。',
  maxPlayers: 4,
};

export const ROLE_ORDER = ['eleonore', 'julien', 'seraphine', 'isaac'];

export const ROLES = {
  eleonore: {
    id: 'eleonore',
    name: '艾莉诺·维斯佩尔',
    latin: 'ÉLÉONORE VESPER',
    epithet: '无照女医',
    age: 29,
    pronoun: '她',
    baseFaction: 'vigil',
    color: '#d9c39a',
    accent: '#6fa6a0',
    portrait: 'assets/images/portraits/eleonore.jpg',
    portraitSquare: 'assets/images/portraits/eleonore_sq.jpg',
    model: 'char_eleonore',
    public:
      '圣奥班接生婆的女儿，跟着父亲学会了缝合、辨毒与守夜。因为没有行医执照，她只替穷人看病，也替无人认领的死者合上眼睛。三年前，她与伯爵之女卡米耶秘密相恋；冬至夜的大火之后，她再也没能走进这座庄园。',
    secret:
      '那晚她并没有迟到。她站在东翼门外，听见卡米耶在里面喊她的名字——而她的手停在门闩上，没有推下去。',
    motive: '查明卡米耶真正的死因，也弄清自己那一夜的沉默究竟算什么。',
    strength: '医者的眼睛',
    strengthText: '尸检推理获得额外线索；为倒下者施救更快；熟悉药理与毒物。',
    startingItems: ['invitation_eleonore', 'greenhouse_key', 'camille_letter', 'smelling_salts'],
    startDocs: ['invite_eleonore'],
    relationship:
      '与卡米耶相爱；与朱利安有旧怨——三年前正是他的巡逻队把她拖离东翼；对赛拉菲娜怀着复杂的怜惜；需要以撒的技艺，却厌恶他拿死人讨价还价。',
    voice: '克制、准确，像在描述伤口。越接近真心，句子越短。',
  },
  julien: {
    id: 'julien',
    name: '朱利安·德·莫尔奈',
    latin: 'JULIEN DE MORNE',
    epithet: '失势的龙骑兵上尉',
    age: 34,
    pronoun: '他',
    baseFaction: 'crown',
    color: '#b8a27a',
    accent: '#8b3943',
    portrait: 'assets/images/portraits/julien.jpg',
    portraitSquare: 'assets/images/portraits/julien_sq.jpg',
    model: 'char_julien',
    public:
      '伯爵的侄子与教子，曾统领圣奥班的龙骑兵。三年前他奉命封锁东翼，此后莫尔奈家声名扫地，他的军职与田产也逐一抵押给了债主。如今他只剩两样东西：一座摇摇欲坠的姓氏，和一把从未离身的骑兵剑。',
    secret:
      '那晚他亲手把东翼的门锁上，也下令把试图闯入的艾莉诺拖走。他告诉自己那只是隔离。但当他看见钟楼门上的小手印时，他仍然在报告上签了字，并且收下了伯爵的封口金。',
    motive: '要么用真相赎回莫尔奈这个姓氏，要么把整个庄园变成自己最后的本钱。',
    strength: '军人的本能',
    strengthText: '守夜人的攻击对你伤害更低；成功格挡后的反击震慑更久；懂得如何指挥与号令。',
    startingItems: ['invitation_julien', 'family_seal', 'dragoon_saber', 'east_wing_ledger'],
    startDocs: ['invite_julien'],
    relationship:
      '对堂妹卡米耶怀有迟来的愧疚；艾莉诺是他最不愿面对的人证；欠以撒一条命，也握着以撒的把柄；在铁钥会与家族荣誉之间摇摆。',
    voice: '简短、带命令式，像在给下属布置任务；谈到自己时会有短暂的迟疑。',
  },
  seraphine: {
    id: 'seraphine',
    name: '赛拉菲娜·诺瓦',
    latin: 'SÉRAPHINE NOVA',
    epithet: '歌剧院夜莺 · 赤灯会密探',
    age: 27,
    pronoun: '她',
    baseFaction: 'red',
    color: '#c7b0a1',
    accent: '#a62432',
    portrait: 'assets/images/portraits/seraphine.jpg',
    portraitSquare: 'assets/images/portraits/seraphine_sq.jpg',
    model: 'char_seraphine',
    public:
      '从黑棘庄园的“疗养院”里逃出去的孤女。她被歌剧名伶收养，如今是巴黎最负盛名的女高音之一，也是赤灯会安插在沙龙与剧院之间的耳朵。她回到圣奥班，只带了一只小皮箱：里面是火油、匕首和一张旧乐谱。',
    secret:
      '她是当年“第七号病人”。火灾那夜，卡米耶把逃生的披风裹在她身上，自己转身回了钟楼。赛拉菲娜一直靠“卡米耶已经死了”来让自己活下去。现在她既想烧掉这座吃人的宅子，又害怕在灰烬里真的找到那个她辜负的人。',
    motive: '烧掉黑棘庄园，或者把卡米耶真正活着带出来。她还没决定哪一种更像赎罪。',
    strength: '夜莺的歌喉',
    strengthText: '能从旋律与嗓音中听出别人错过的线索；面对卡米耶与游魂时拥有额外的对话选项。',
    startingItems: ['invitation_seraphine', 'red_lantern', 'oil_flask', 'camille_cloak'],
    startDocs: ['invite_seraphine'],
    relationship:
      '视卡米耶为姐姐与救命恩人，也因此对艾莉诺怀有隐秘的竞争与愧疚；被以撒的妹妹安妮特照顾过；对朱利安代表的贵族阶层充满敌意；赤灯会的“寡妇”既是她的上线，也是半师半敌。',
    voice: '擅长用舞台上的抑扬顿挫，越私密的话越像咏叹调；真正动情时会失去修饰。',
  },
  isaac: {
    id: 'isaac',
    name: '以撒·科尔贝',
    latin: 'ISAAC CORBET',
    epithet: '钟表匠 · 无旗者',
    age: 38,
    pronoun: '他',
    baseFaction: 'unbound',
    color: '#b9b4a6',
    accent: '#b68643',
    portrait: 'assets/images/portraits/isaac.jpg',
    portraitSquare: 'assets/images/portraits/isaac_sq.jpg',
    model: 'char_isaac',
    public:
      '圣奥班手艺最好的钟表匠，替伯爵造过一座“会自动奏乐的钟”。他袖口永远沾着机油，开口只谈价钱。镇上的人说，只要银币够重，以撒能把任何一扇门打开，也能把任何一封信伪造得像是死人写的。',
    secret:
      '他的妹妹安妮特曾是庄园的护士，也是夜莺机关最早的试验品之一。伯爵许诺救她，以撒便造了那座能放大“灵魂共振”的钟。三年前，卡米耶秘密委托他伪造四封邀请函——落款“夜莺”。他既想毁掉钟，又想趁乱把钟里的黄金带走；他还欠朱利安一条命。',
    motive: '毁掉自己造出来的怪物，或者把它卖给出价最高的人，然后离开这个该死的镇子。',
    strength: '匠人的手',
    strengthText: '所有机械谜题都附有额外旁注；能凭撬锁工具打开某些锁；对机关与陷阱有直觉。',
    startingItems: ['invitation_isaac', 'lockpicks', 'corbet_ledger', 'pocket_watch'],
    startDocs: ['invite_isaac'],
    relationship:
      '对妹妹安妮特的死无法释怀；把朱利安当作债主与救命恩人；对赛拉菲娜有照顾旧情；羡慕又恼火艾莉诺那种不计代价的真诚。',
    voice: '干巴巴的、带点市井刻薄；喜欢拿钟表打比方，遇到妹妹的事会突然沉默。',
  },
};

export const FACTIONS = {
  unbound: {
    id: 'unbound',
    name: '无旗者',
    latin: 'LES SANS-ENSEIGNE',
    symbol: '○',
    color: '#9ba3a8',
    motto: '钟声与我无关，除非价码合适。',
    description:
      '没有旗帜，没有誓言。无旗者只对自己的良心与账本负责，可以在最后带着秘密离开，也可以把票投给任何一方。',
    creed: '活下去。把能带走的带走。',
    finalHint: '「带着秘密离开」或任何你认为值得的选项。',
  },
  vigil: {
    id: 'vigil',
    name: '守夜人',
    latin: 'LA VEILLE',
    symbol: '†',
    color: '#e0d2ad',
    motto: '让死者开口，让生者作证。',
    description:
      '由教士、医师与寒门读书人组成的秘密网络。他们相信真相本身就是解药：把黑棘庄园的罪证交给圣奥班的晨祷钟声，让所有名字都被念出来。',
    creed: '不宽恕，不遗忘，不私刑。',
    finalHint: '「敲响黎明之钟」或「击碎夜莺之钟」。',
  },
  red: {
    id: 'red',
    name: '赤灯会',
    latin: 'LES LANTERNES ROUGES',
    symbol: '▲',
    color: '#bb2e39',
    motto: '旧世界欠下的血，只能用火来还。',
    description:
      '激进的复仇者与革命密探。他们要把黑棘庄园连同夜莺钟一起烧成白地，再把伯爵的金子分给圣奥班的穷人。他们不在乎证据是否体面，只在乎旧秩序是否痛。',
    creed: '烧掉它，别让钟再落到任何一个主人手里。',
    finalHint: '「点燃这座庄园」。',
  },
  crown: {
    id: 'crown',
    name: '铁钥会',
    latin: 'ORDRE DE LA CLEF DE FER',
    symbol: '⚜',
    color: '#c19a52',
    motto: '秩序不是枷锁，而是让所有人各归其位的钟表。',
    description:
      '由失势贵族、治安官与军需商组成的秘密结社。他们要把夜莺钟献给巴黎的新主人，用“可控的奇迹”换取赦免、头衔与秩序。真相会被归档，证人会被噤声。',
    creed: '钟要握在配得上它的人手里。',
    finalHint: '「把夜莺之心交给铁钥会」。',
  },
};

export const CHAPTERS = [
  {
    n: 0,
    id: 'prologue',
    kicker: '序幕',
    title: '霜夜来客',
    en: 'THE GUESTS',
    subtitle: '圣奥班 · 1792 年霜月十七日 · 子时',
    summary:
      '一辆黑驿车把你放在黑棘庄园的铁门前。邀请函上的墨迹还带着夜莺形状的香气。门在你身后合拢。',
  },
  {
    n: 1,
    id: 'guests',
    kicker: '第一章',
    title: '被遗忘的宾客',
    en: 'THE FORGOTTEN GUESTS',
    subtitle: '门厅的钟停在十一时四十七分',
    summary:
      '有人替你们留了座位，也有人不希望你们找到地窖。解开宅邸与小镇的机关，拼合开启地下的两半铜钥。',
  },
  {
    n: 2,
    id: 'ashes',
    kicker: '第二章',
    title: '火灾之夜',
    en: 'THE NIGHT OF ASHES',
    subtitle: '那一夜，没有人是无辜的',
    summary:
      '地窖的气息扑面而来。三枚“夜莺回声”散落在画廊、停尸间与教堂。与此同时，三方的密使开始向你们索要忠诚。',
  },
  {
    n: 3,
    id: 'hunt',
    kicker: '第三章',
    title: '地下追猎',
    en: 'THE RED HUNT',
    subtitle: '把钟声留在身后',
    summary:
      '三枚回声齐鸣，密仪厅在脚下打开。守夜人已嗅到活人的气味——在丧钟吞没你们之前，解开夜莺四音锁，或者互相抛下。',
  },
  {
    n: 4,
    id: 'toll',
    kicker: '第四章',
    title: '第十三声钟',
    en: 'THE THIRTEENTH TOLL',
    subtitle: '黎明之前，人人都是审判者',
    summary:
      '钟楼顶端，夜莺钟等待最后的重量。回答夜莺审判的五个问题，投下你的选择，也投下你的底牌。',
  },
  {
    n: 5,
    id: 'ended',
    kicker: '终章',
    title: '终局卷宗',
    en: 'THE DOSSIER',
    subtitle: '每个人的行动记录与自我陈述',
    summary: '钟声落下。名字留下。',
  },
];

export const ROLE_IDS = ROLE_ORDER;
