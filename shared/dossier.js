// 终局卷宗：每个角色（包括未至者）的专属结局、行动记录与第一人称自我陈述。
import { ROLE_ORDER, ROLES, FACTIONS, ENDINGS, FINAL_CHOICES, CONTINGENCIES, TRIAL_QUESTIONS, NPCS } from './content.js';
const NPC_ALLIES = ['auguste', 'faucher', 'rose', 'pierre', 'mathilde'];

const TYPE_LABEL = {
  join: '入场',
  system: '旁白',
  chapter: '章节',
  doc: '阅读档案',
  item: '取得物品',
  evidence: '证物入册',
  unlock: '开启门扉',
  dialogue: '情感互动',
  faction: '阵营更易',
  pact: '密约',
  puzzle: '解谜',
  hunt: '追猎',
  guard: '格挡',
  counter: '反杀',
  hit: '受创',
  down: '倒下',
  revive: '施救',
  final: '终局抉择',
  ending: '终局',
};

const OUTCOME_TITLES = {
  dawn: { eleonore: '晨光里的处方', julien: '被卸下的剑', seraphine: '唱完的摇篮曲', isaac: '不再回声的钟' },
  ashes: { eleonore: '无人签收的证明', julien: '迟开的门', seraphine: '唱到第四句', isaac: '最后一格齿轮' },
  red_dawn: { eleonore: '灰烬里的药箱', julien: '烧掉田契的人', seraphine: '把灯挂在门口', isaac: '融钟的人' },
  red_night: { eleonore: '没能带出的药', julien: '火光里的军礼', seraphine: '她点的火', isaac: '最后一件私货' },
  iron: { eleonore: '执照与沉默', julien: '铁钥上的名字', seraphine: '笼中的夜莺', isaac: '守钟人的工坊' },
  crimson: { eleonore: '她叫出了你的乳名', julien: '跪下的家族', seraphine: '被偷走的摇篮曲', isaac: '会自己走的钟' },
  longnight: { eleonore: '停在门闩上的手', julien: '最后一剑', seraphine: '没唱完的最后一句', isaac: '只差一格' },
  fog: { eleonore: '远方的诊所', julien: '被当掉的家徽', seraphine: '不再唱歌的夜莺', isaac: '不修会响的钟' },
};

const EPILOGUE = {
  dawn: {
    eleonore: [
      '1793 年芽月，圣奥班第一次给艾莉诺·维斯佩尔发了一张行医执照。她把诊室设在磨坊街尽头，门口挂着两盏灯：一盏给活人，一盏给那些没能等到医生的名字。',
      '卡米耶在春天能下床了。她说话仍会偶尔卡在某个音节上，但已经能完整地哼完那支摇篮曲。艾莉诺不再把“救人”当作赎罪——她只是每天按时开门，按时关门，然后回家。',
    ],
    julien: [
      '朱利安在晨祷上逐页念完了《东翼封锁报告》，然后解下佩剑，放在教堂祭坛上。军事法庭褫夺了他的军职与姓氏，他没有上诉。',
      '如今他在圣奥班的济贫院做文书，薪水微薄，手指总被墨水染黑。卡米耶有时会托人给他带一罐果酱。他收下，回一张字条，落款只写“朱利安”，不再有“德·莫尔奈”。',
    ],
    seraphine: [
      '赛拉菲娜把卡米耶从玻璃圣龛里抱出来时，两个人都没有说话。直到晨钟敲第七下，她才终于哭出来，哭得完全不像一个女高音。',
      '她离开了歌剧院，用伯爵府罚没的款项在圣奥班办了一所免费的音乐学校。每年冬至，孩子们会唱那支摇篮曲。她负责弹琴，卡米耶负责在唱到第四句时，替跑调的孩子们把调子拉回来。',
    ],
    isaac: [
      '以撒把夜莺钟的碎片熔了，铸成一口只有膝盖高的小钟，挂在圣奥班小学的走廊里。它只报时，声音很钝，像一只旧汤锅。',
      '他在听证会上承认伪造了四封邀请函，被罚没工坊三年。债还清的那天，他去安妮特墓前坐了一下午，把那只停在七点零七分的怀表放在了墓碑上。第二天，他又去把它拿了回来——他还想再听几年它走动的声音。',
    ],
  },
  ashes: {
    eleonore: [
      '钟碎了。艾莉诺在碎片之间跪了很久，把卡米耶那条蓝丝带缠在腕上。她没有哭，只是像当年在门外一样，一遍又一遍地检查还有没有呼吸。',
      '她留在圣奥班，把诊所开在教堂后面。每年冬至，她会为卡米耶和所有没能醒来的人点一支白烛。有人问她为什么从不去午夜弥撒，她说：“我去过一次，门太厚了。”',
    ],
    julien: [
      '钟楼塌了半面，朱利安用肩膀顶住倾倒的门梁，让最后一个人跑出来。他后来常做同一个梦：自己站在门外，门内有人拍门，而他终于把门推开了。',
      '他没有再穿军装。圣奥班的人推举他做了治安队长，队里只有四个人、两条不配剑的旧枪。他的第一道命令是：夜间任何人不得以钟声为由锁门。',
    ],
    seraphine: [
      '她把卡米耶冰凉的手贴在脸颊上，唱完了那支摇篮曲。第四句刚起，钟就碎了；最后一句，她是对着废墟唱的。',
      '后来她仍登台，却再也不唱《夜莺挽歌》。她在幕间为孤儿院募款，捐出的数目总比票房多。有人问她为什么不唱那首最出名的摇篮曲，她说：“它已经唱完了。现在轮到别的歌了。”',
    ],
    isaac: [
      '他在最后一刻拆掉了钟锤的棘轮。飞溅的青铜碎片划破了他的掌心，断了三根筋。从此他再也握不稳最细的镊子。',
      '以撒把小钟表铺交给了学徒，自己搬去运河边，只修大型座钟的齿轮箱。他不再造钟，也不再收夜里送来的活。偶尔有人看见他对着那只停在七点零七分的怀表说话——声音很轻，像怕吵醒谁。',
    ],
  },
  red_dawn: {
    eleonore: [
      '火从东翼烧起来的时候，艾莉诺已经在密道口支起了临时病床。她给罗丝喂下最后一口解毒剂，又用烧酒洗净卡米耶身上的药管。庄园在身后塌下去，她没有回头。',
      '新政权不承认她的巴黎文凭，但圣奥班的穷人联名给她签了一份“行医许可”。她把那张纸和伊莎贝尔的绝笔一起裱在诊室里。前者让她给人看病，后者让她记得：爱不是把人从坟墓里拽出来的理由。',
    ],
    julien: [
      '朱利安亲手把莫尔奈家的田契、借据和那枚家徽一起扔进了火里。火舌卷过羊皮纸，他站得笔直，像在参加一场迟到了三年的葬礼。',
      '圣奥班的人后来选他做了民团教练，教年轻人怎样守夜、怎样把门打开。他不再提“荣誉”这个词，却把每一道门锁都仔细检查过。卡米耶说，他笑起来终于不像在签判决书了。',
    ],
    seraphine: [
      '赛拉菲娜背着卡米耶跑出密道时，卡米耶在她耳边说：“披风还是你穿比较好看。”她差点在火场里笑出声来。',
      '她退出了赤灯会，却没退还那盏红灯笼。它被挂在她和艾莉诺合开的音乐学校门口，当作晚归孩子的门灯。维奥莱特骂她软弱，她回信只写了一句：“火烧完之后，总得有人把灯留下。”',
    ],
    isaac: [
      '以撒把夜莺钟的钟舌沉进了运河。青铜沉底时，他听见“咕咚”一声，像一块石头终于落进了它该落的地方。',
      '伯爵府的金币被熔成小锭，分给了圣奥班的鳏寡孤独。以撒一分没留，只带走一枚钟上的齿轮，镶在安妮特墓前的铁十字上。那块铁十字从此总在风里轻轻响，像有人在很远的地方敲一只很小的钟。',
    ],
  },
  red_night: {
    eleonore: [
      '火起得太快了。艾莉诺在密道口等了一刻钟，只等来满身烟灰的赛拉菲娜，和半截烧焦的蓝丝带。',
      '她活了下来，却再没原谅那晚所有主张点火的人。她仍做医生，药箱里总多备一瓶解毒剂——她告诉自己那是给下一个罗丝，可她知道，那瓶药再也等不到原来的主人了。',
    ],
    julien: [
      '朱利安把自己的马让给了一个抱孩子的女人，转头又冲进火场去找卡米耶。人们最后一次看见他，是他用肩膀撞向密仪厅的银链门，火光把他的影子拉得很长，像一把终于出鞘的剑。',
      '大火熄灭后，人们在灰里找到半枚熔成金疙瘩的家徽。圣奥班后来在教堂后院立了一块没有刻名字的石碑，只刻着一句话：“他回去开门了。”',
    ],
    seraphine: [
      '火是她点的。她原本以为自己会在那一刻感到自由，可当钟楼烧成一弯扭曲的铁架时，她只觉得耳朵里很静，静得能听见皮埃尔在很远的地方喊姐姐。',
      '她活着走出了庄园，却再也唱不出从前的高音。每年冬至，她都会独自回到圣奥班，在运河边点一盏红灯笼，等一个再也不会从火里走出来的人。',
    ],
    isaac: [
      '以撒趁乱带走了半袋熔金和那只停摆的怀表。出庄园时他回头看了一眼——火把夜莺钟的轮廓照得清清楚楚，像一只张开嘴的巨鸟。',
      '他在里昂换了名字，开了间不卖钟的小五金铺。那袋金子他一块也没花，全化成了钉子，钉在一口没有名字的小棺材上，埋进了公墓最便宜的角落。',
    ],
  },
  iron: {
    eleonore: [
      '铁钥会兑现了承诺：一间朝南的诊所、一张盖了官印的行医执照、一份足以让艾莉诺衣食无忧的年金。她成了圣奥班最好的医生——也是唯一一个从不在夜里出诊的医生。',
      '卡米耶被送走的那天，她站在诊所窗前，看着铅封的马车驶过广场。她救过很多人，却没能救那一个。后来她把卡米耶的信锁进药柜最底层，再没打开过。',
    ],
    julien: [
      '朱利安·德·莫尔奈上尉重新穿上了军装。铁钥会归还了他的田产，还替他在巴黎谋了一个体面的军需职位。他重新拥有了姓氏、头衔和一座修葺一新的宅子。',
      '只是每逢午夜，他仍会从梦里惊醒，听见一扇门在身后合上。他从不向人提起钟楼里的事——铁钥会的聘书上写得很清楚：“历史由胜利者书写。”他如今就是那个胜利者。',
    ],
    seraphine: [
      '铁钥会给了赛拉菲娜一座巴黎的宅子、一份年金，以及一份“永不公开演出”的合同。她不需要再为赤灯会传递消息，也不需要再为任何人唱她不喜欢的歌。',
      '可每当她在沙龙里被要求“随便唱两句”时，她只会唱一支没有名字的摇篮曲。唱到第四句，她会停下来，说嗓子不舒服了。没人追问。铁钥会买下的不只是她的嗓子。',
    ],
    isaac: [
      '他们给了以撒一份护照、一间带天窗的工坊，以及一笔足够他把“夜莺之喉”再造十次的经费。条件只有一个：每三个月检查一次钟舌，确保它还能响。',
      '以撒检查得很仔细。他知道那口钟被放进了某个更结实的笼子，也知道笼子的钥匙不在自己手里。有时深夜调校完钟舌，他会对着空荡荡的工坊说一句“安妮特，哥哥听见了”，然后继续给发条上油。',
    ],
  },
  crimson: {
    eleonore: [
      '玻璃碎裂时，艾莉诺冲了上去。那个穿着白裙的女人赤脚踩过药液，低头看着她，叫出了她七岁那年只有母亲叫过的乳名。',
      '“艾莉诺，你长大了。”她笑着说。艾莉诺的手停在半空，像三年前停在门闩上一样。她留在了庄园里，替“伊莎贝尔”调药、诊脉，也日复一日地在那双熟悉又陌生的眼睛里寻找卡米耶。她再也没有找到。',
    ],
    julien: [
      '“小朱利安，把剑收起来。家里不需要这个。”那个声音说。朱利安单膝跪了下去，像小时候在婶母面前那样。莫尔奈家族重新兴旺起来，庄园的灯一盏盏亮了。',
      '他成了新女主人最忠诚的守门人。只是每次经过钟楼，他都会下意识去摸腰间的钥匙——那里已经空了。他总觉得那口钟还在响，只有他一个人听得见。',
    ],
    seraphine: [
      '仪式完成的那一刻，赛拉菲娜张开嘴，想用歌声把卡米耶喊回来。可那东西比她更快。它用卡米耶的嗓子唱起了摇篮曲，一个字都没有错，连换气的位置都一模一样。',
      '赛拉菲娜的嗓子在那一夜哑了。医生说声带没有损伤，可她再也发不出一个高音。她离开了歌剧院，也离开了圣奥班。那支摇篮曲从此只存在于她的梦里——每次唱到第四句，她都会听见玻璃碎裂的声音。',
    ],
    isaac: [
      '以撒拿到了赏金，也拿到了那口钟的“维护权”。那个自称伊莎贝尔的东西对他很客气，甚至记得安妮特的名字。可正因如此，他再也没敢靠近钟楼。',
      '他离开圣奥班，在每一座城市都开一间钟表铺，又在每一个深夜把它关掉。他修过的每一只钟里，都隐约有人用同一个女人的声音报时。最后他砸了工坊里所有的钟，只留下安妮特那只停在七点零七分的怀表。',
    ],
  },
  longnight: {
    eleonore: [
      '蜡烛一支支熄灭。艾莉诺跪在玻璃圣龛前，手指在冰冷的药液里摸索，想替卡米耶拔掉最后一根管子。',
      '她的动作停在那里，像三年前停在东翼的门闩上。这一次，门里门外都很安静。',
    ],
    julien: [
      '“往钟楼跑！”朱利安拔出了剑。守夜人没有脸，也没有血，他砍了很多剑，却像在砍一团裹着烛泪的雾。',
      '他最后听见的声音，是那口钟终于落到第十三下。这一次，没有人再数下去。',
    ],
    seraphine: [
      '赛拉菲娜在黑暗里唱起了摇篮曲。她的声音一开始在抖，后来慢慢稳了，像很多年前隔着门板唱给七号听的那个夜晚。',
      '她唱到“四声叹”时，钟声盖住了最后一句。地下的烛火全灭了。',
    ],
    isaac: [
      '以撒的指尖碰到了第四枚银环。只差一格。他听见自己的心跳和齿轮的咔哒声叠在一起，像一只走错了节拍的怀表。',
      '守夜人的手从背后覆上来时，他还在试图转动那枚银环。钟停了。他的怀表也停了。',
    ],
  },
  fog: {
    eleonore: [
      '艾莉诺在里昂改了姓氏，租下一间很小的铺面行医。她不再打听圣奥班的事，也不让任何人在她面前提起黑棘庄园。',
      '只是每当有病人说起夜里钟声扰人清梦，她都会停下手里的笔，过一会儿才说：“那就别数。数到十二就停下。”',
    ],
    julien: [
      '朱利安把家徽当了路费，在南方的海港做了海关文书。没人知道他的姓氏，也没人知道他为什么从不参加午夜弥撒。',
      '他偶尔会梦见一扇门。梦里的他总是在门外，手放在门闩上，却始终没有推开。醒来时，海港的钟正好敲过十二下。',
    ],
    seraphine: [
      '赛拉菲娜在布鲁日的一间修道院教孩子们发声。她唱得还是很好，只是从不唱那支摇篮曲。',
      '有孩子问她以前是不是很有名的歌剧院夜莺，她想了想，说：“我以前认识一个很会唱歌的女孩。后来我把她的披风穿走了。”',
    ],
    isaac: [
      '以撒把钟表铺盘给了一个外乡学徒，带着一只旧皮箱搬去了波尔多。他给自己定下一条规矩：不修会响的钟。',
      '起初生意很差，后来人们发现他修过的钟走得比谁都准，只是从不报时。他总在黄昏关门，给自己泡一杯苦艾酒，对着一只停在七点零七分的怀表坐到天黑。',
    ],
  },
};

const STATUS = {
  dawn: '生还 · 破晓',
  ashes: '生还 · 守灰',
  red_dawn: '生还 · 净火',
  red_night: '生还 · 负疚',
  iron: '被秩序收编',
  crimson: '被钟声覆写',
  longnight: '陨落于地下',
  fog: '隐于雾中',
};

const ABSENT = {
  eleonore: '我没有去。那封请柬在烛火上蜷成一团灰。我告诉自己，医生不该去救一个已经死了三年的人。可每到深夜，我还是会听见门那边的声音。',
  julien: '我没有去。我把自己锁在磨坊街的旧宅里，把剑擦了三遍。一个姓氏不会因为一次缺席就干净，但至少我不用亲眼看见它再脏一次。',
  seraphine: '我没有去。我把火油倒进了运河，看着红色在水面上散开。如果她真的还活着，我希望她不要等一个不敢露面的七号。',
  isaac: '我没有去。我在钟表铺里坐到天亮，把一只座钟拆了又装。我造的钟还在走。而我选择不听。',
};

const SELF_OPEN = {
  dawn: {
    eleonore: '钟声停下的那一刻，我先把手指按在卡米耶的腕上。有脉搏。这一次，我终于在门内。',
    julien: '我原以为赎回姓氏需要一座庄园、一枚家徽，或者一纸特赦。后来才知道，只需要在所有人为我鼓掌之前，先把那份报告念完。',
    seraphine: '我在钟楼里唱完了那支歌。最后一个音落下时，我没有逃，也没有再看身后有没有人追来。',
    isaac: '我造了一口会吃人的钟，又亲手把它拆了。这笔账到死也算不平，但至少从今天起，它不能再替我报时。',
  },
  ashes: {
    eleonore: '我又一次没能把门里的人完整地带出来。碎掉的不只是钟，还有一些我以为只要查清真相就能复原的东西。',
    julien: '门终于开了。可惜开得太迟，钟楼的灰已经落满了我的肩。',
    seraphine: '我把那首歌唱到了最后。她听见了，我知道她听见了，只是没能跟着唱完。',
    isaac: '我总说锁只是还没被说服的门。可有些东西一旦被造出来，拆掉它也得付利息。',
  },
  red_dawn: {
    eleonore: '我背着药箱跑过火场的时候，第一次没有去想自己有没有执照。后来想想，也许那张纸从来就没那么重要。',
    julien: '我把莫尔奈家的田契扔进火里，火苗蹿起来那一刻，比我见过的任何一场阅兵都好看。',
    seraphine: '我把火油泼在钟楼上，又把红灯笼留在了学校门口。维奥莱特大概会骂我，但火总得有人点，灯也总得有人留。',
    isaac: '钟舌沉进运河的时候，我听见安妮特的名字在水底响了一下。不是钟声。是我自己终于肯承认。',
  },
  red_night: {
    eleonore: '我救出了几个人，却没救出最想救的那一个。那晚的火很大，大到足以把“无辜”和“有罪”烧成同一种灰。',
    julien: '我这一生都在服从命令、守住体面。最后那次，我没有听任何人的命令，冲回了火里。',
    seraphine: '火是我点的。我告诉自己这是为了七号、为了所有没走出这栋宅子的女孩，可当我听见孩子的喊声，我连一步都迈不动。',
    isaac: '我趁乱拿走了半袋熔金。我没想害谁，我只是……习惯了一出事就先算自己那份账。',
  },
  iron: {
    eleonore: '我拿到了执照、诊所和体面的生活。代价是每当我路过广场，都会让车夫绕开教堂的方向。',
    julien: '他们说我终于拿回了属于莫尔奈家的一切。我点头致谢，没有告诉他们，我夜夜梦见那扇门。',
    seraphine: '他们买下了我的嗓子，也买下了我的沉默。合同写得很体面，每年还有年金。',
    isaac: '我仍然在造钟、修钟、听钟。只是从此以后，每一口钟里都住着一个我不愿想起的名字。',
  },
  crimson: {
    eleonore: '她叫出了我的乳名。那一刻我几乎相信奇迹真的发生了——如果我没有看见她眼里没有卡米耶的话。',
    julien: '我跪下去的时候，听见自己膝盖骨响了一声。原来有些债，跪着也是还不清的。',
    seraphine: '她用卡米耶的嗓子唱完了摇篮曲。我张开嘴，却一个音也发不出来。',
    isaac: '仪式完成的那晚，我拿到了钱。那是我这辈子赚得最多的一次，也是我第一次觉得银币这么烫手。',
  },
  longnight: {
    eleonore: '我听见钟响到第十三下。然后蜡烛灭了。我最后想的是：要是那晚我把门推开，会不会不一样。',
    julien: '我拔了剑。我知道砍不中，可人总得在最后关头，摆出一个自己愿意认的姿势。',
    seraphine: '我唱到第四句，钟声盖住了我的声音。原来到最后，我能留给这世界的，还是一支没唱完的歌。',
    isaac: '只差一格。我脑子里全是齿轮，全是四音环，全是安妮特小时候数数的声音。然后，就没有然后了。',
  },
  fog: {
    eleonore: '我离开了。这个决定没有多高尚，也没有多卑鄙。我只是还想活着，而那座宅子里的东西，我一样也不想再碰。',
    julien: '我把姓氏和家徽一起当了。奇怪的是，口袋变轻之后，觉反而睡得沉了些。',
    seraphine: '我最后一次回头，看见黑棘庄园的窗户在雨里亮着。然后我转身走进雾里，再也没有唱过那支摇篮曲。',
    isaac: '我带了点东西走，不多，够开一间不问来路的铺子。至于钟楼里剩下的事，就留给还愿意听钟声的人吧。',
  },
};

const SELF_CLOSE = {
  dawn: '天亮了。这一次，钟声不是催人去死，而是催人起床、开门、过日子。',
  ashes: '钟哑了。天亮以后，我得学着替那些没能开口的人，把日子过下去。',
  red_dawn: '火会灭，灰会冷。可只要还有人记得把门打开，天就还会亮。',
  red_night: '火灭了。我们这些从灰里走出来的人，从此都欠着同一笔还不清的账。',
  iron: '钟还在响，只是换了一个更体面的主人。我也一样。',
  crimson: '钟响了。她回来了。只是我们谁也不敢问，回来的是谁。',
  longnight: '没有黎明。至少，不是我们的黎明。',
  fog: '雾散了以后，圣奥班还在那里。钟也还在。只是那已经与我们无关了。',
};

const SELF_CHOICE = {
  silence: '我投给了「击碎夜莺钟」。我不相信砸碎一件东西就能让一切复原，但有些东西不该再被下一个人拿来许愿。',
  dawn: '我投给了「敲响黎明之钟」。我想让圣奥班所有人都听见——不是奇迹，是活人的证词。',
  burn: '我投给了「点燃这座庄园」。旧世界欠下的账，用火来催收最快，也最不体面。',
  crown: '我投给了「把夜莺之心交给铁钥会」。我告诉自己这是为了让更多人平安，至于这个“更多人”里包不包括卡米耶，我没敢细想。',
  flee: '我投给了「带着秘密离开」。我不是英雄，我只是想在钟声落下之前，还拥有自己的明天。',
  rite: '我投给了「完成猩红弥撒」。我想看看，人到底能不能把死去的人叫回来——哪怕只叫回一个声音。',
};

const SACRIFICE = {
  eleonore: '钟声碎裂前的最后一刻，艾莉诺把卡米耶从圣龛里拖了出来，自己按上了四音环。她的手很稳——这一次，她没有停在门外。圣奥班的人说，破晓的钟声里有一个女人的声音，很轻，像在说：“门开了。”',
  julien: '朱利安把最后一道闸门从外面顶住，让晨钟得以响完。他的军装与姓氏一起留在了钟楼的灰里。莫尔奈家第一次不是因为丑闻被人记住，而是因为一个不肯再逃的人。',
  seraphine: '赛拉菲娜在钟声里唱完了那支摇篮曲。最后一个 Sol 落下时，她把卡米耶推向亮处，自己留在了回声里。后来圣奥班的孩子们都会唱这首歌，只是没人知道第四句之后，她去了哪里。',
  isaac: '以撒把钟锤的最后一颗齿轮拆了下来，抱在怀里，像抱着妹妹的怀表。钟碎了，工坊里从此再没有会响的钟。他把安妮特的墓志铭改成：“哥哥听见了。”',
};

const ROLE_NAMES = Object.fromEntries(ROLE_ORDER.map((r) => [r, ROLES[r].name]));
const NPC_NAMES = Object.fromEntries(Object.keys(NPCS).map((n) => [n, NPCS[n].name]));
const FACTION_NAMES = Object.fromEntries(Object.keys(FACTIONS).map((f) => [f, FACTIONS[f].name]));

function choiceLabel(id) {
  return FINAL_CHOICES[id]?.label || '未作选择';
}

function emptyStats() {
  return {
    docs: 0, puzzles: 0, firstSolves: 0, dialogues: 0, factionChanges: 0, downs: 0, revives: 0, counters: 0, hits: 0,
    alliesMade: 0, betrayalsMade: 0, betrayalsReceived: 0, counteredBetrayal: false, truthCorrect: null,
  };
}

function buildRoleRecord(state, roleId, endingId, metrics) {
  const role = ROLES[roleId];
  const p = state.players[roleId];
  const ending = ENDINGS[endingId];
  if (!p) {
    return {
      roleId,
      name: role.name,
      latin: role.latin,
      epithet: role.epithet,
      portrait: role.portrait,
      color: role.color,
      present: false,
      connected: false,
      faction: role.baseFaction,
      factionName: FACTION_NAMES[role.baseFaction],
      baseFaction: role.baseFaction,
      status: '未至',
      endingTitle: '空着的席位',
      epilogue: [
        `黑棘庄园的宾客名册上，属于「${role.epithet}」的那一页始终空着。没有手印，没有烛泪，也没有人听见这个人推开铁门的声音。`,
        `在这个被改写的夜晚，${role.name}成了缺席者。可在另一个没有被讲述的版本里，这个人是否也曾站在某扇门前，迟疑着没有推开？`,
      ],
      statement: [
        ABSENT[roleId],
        `当黑棘庄园的钟声最终落定为「${ending?.title || endingId}」，我是在很久以后才听说的。`,
        SELF_CLOSE[endingId] || '',
      ].filter(Boolean),
      actions: [{ t: '—', type: '缺席', text: '未回应请柬，未留下任何行动记录。' }],
      stats: emptyStats(),
      vote: null,
      bonds: { allies: [], betrayalsMade: [], betrayalsReceived: [], pacts: [] },
      tags: ['未至者'],
      truthCorrect: null,
    };
  }

  const logs = state.log.filter((l) => l.actor === roleId);
  const dialogues = logs.filter((l) => l.type === 'dialogue');
  const npcTalked = [...new Set(dialogues.map((l) => l.meta?.npcId).filter(Boolean))];
  const factionHistory = state.factionHistory.filter((h) => h.role === roleId);
  const pacts = state.secretPacts.filter((x) => x.from === roleId || x.to === roleId);
  const pactsMade = state.secretPacts.filter((x) => x.from === roleId);
  const pactsReceived = state.secretPacts.filter((x) => x.to === roleId);
  const pactsWithCounter = (metrics.pacts || []).filter((x) => x.from === roleId || x.to === roleId);
  const vote = metrics.voteBreakdown?.[roleId] || null;
  const submission = state.finalSubmissions[roleId] || null;
  const truthCorrect = metrics.perRole?.[roleId]?.correct ?? null;
  const docs = logs.filter((l) => l.type === 'doc').length;
  const puzzles = logs.filter((l) => l.type === 'puzzle').length;
  const firstSolves = Object.values(state.solved).filter((s) => s.by === roleId).length;
  const stats = {
    docs,
    puzzles,
    firstSolves,
    dialogues: dialogues.length,
    factionChanges: factionHistory.length,
    downs: logs.filter((l) => l.type === 'down').length,
    revives: logs.filter((l) => l.type === 'revive').length,
    counters: logs.filter((l) => l.type === 'counter').length,
    hits: logs.filter((l) => l.type === 'hit').length,
    alliesMade: pactsMade.filter((x) => x.kind === 'ally').length,
    betrayalsMade: pactsMade.filter((x) => x.kind === 'betray').length,
    betrayalsReceived: pactsReceived.filter((x) => x.kind === 'betray').length,
    counteredBetrayal: pactsReceived.some((x) => x.kind === 'betray' && submission?.contingency === 'preempt'),
    truthCorrect,
  };

  const sacrificed = !!submission && submission.contingency === 'martyr' && ['dawn', 'ashes', 'red_dawn'].includes(endingId);
  const status = sacrificed ? '以己为祭' : STATUS[endingId] || '见证者';
  const endingTitle = sacrificed ? `以己为祭 · ${OUTCOME_TITLES[endingId][roleId]}` : OUTCOME_TITLES[endingId][roleId];

  // 专属结局正文
  let epilogue = EPILOGUE[endingId][roleId].slice();
  if (sacrificed) epilogue = [SACRIFICE[roleId], ...epilogue];

  const epilogueAdds = [];
  const statementAdds = [];
  const tags = [];

  if (sacrificed) tags.push('以己为祭');
  if (state.huntFailed) tags.push('追猎失败');
  if (state.endingId === endingId && metrics?.forced) tags.push('钟声提前落下');
  if (stats.counters > 0) tags.push('反杀者');
  if (stats.revives > 0) tags.push('施救者');

  // 反杀 / 被反杀
  for (const pt of pactsWithCounter) {
    if (pt.from === roleId && pt.kind === 'betray') {
      const targetName = ROLE_NAMES[pt.to];
      if (pt.countered) {
        tags.push('背叛未遂');
        epilogueAdds.push(`你曾把背叛押在${targetName}身上，却被对方先发制人。你的终局一票作废，名字被钉在「反杀」的注脚里。`);
        statementAdds.push(`我确实背叛了${targetName}——只是没想到，对方比我更早把刀放在桌下。我的票没算数，这大概是我这辈子最不体面的一次失手。`);
      } else {
        tags.push('背叛者');
        epilogueAdds.push(sacrificed ? '' : `你曾与${targetName}结伴走进钟楼，却在最后关头把对方当成筹码。多出来的那一票让你得偿所愿，也让你从此无法直视对方的眼睛。`);
        statementAdds.push(`我背叛了${targetName}。多出来的那一票让我的选择更容易赢，也让我从此不敢在夜里回想对方叫我的名字时的语气。`);
      }
    }
    if (pt.to === roleId && pt.from !== roleId && pt.kind === 'betray') {
      const fromName = ROLE_NAMES[pt.from];
      if (pt.countered) {
        tags.push('反杀成功');
        epilogueAdds.push(`你早已察觉到${fromName}的算计，先发制人，让对方的终局票彻底作废。`);
        statementAdds.push(`我猜到${fromName}会在最后背叛我。所以我把底牌押在“先发制人”上——对方落刀的那一刻，我的刀已经收回鞘里了。`);
      } else {
        tags.push('被背叛者');
        epilogueAdds.push(`你在钟楼里被${fromName}背叛了。那一票改变了钟声的走向，也改变了你看待同行者的方式。`);
        statementAdds.push(`我没有防住${fromName}的背叛。钟声落下之后我才明白，有些“同行”只是为了在最后关头多换一张票。`);
      }
    }
  }

  // 同盟
  for (const pt of pactsMade.filter((x) => x.kind === 'ally')) {
    const otherSub = state.finalSubmissions[pt.to];
    const otherName = ROLE_NAMES[pt.to];
    if (!submission) continue;
    if (otherSub && otherSub.choice === submission.choice) {
      tags.push('盟友');
      statementAdds.push(`我和${otherName}的同盟不是一句空话：在钟楼终坛上，我们投给了同一边。无论对错，至少我没有在那时松开手。`);
    } else if (otherSub) {
      statementAdds.push(`我和${otherName}立过同盟，却在终局走上了不同的路。密约没有失效，只是我们都没能说服对方。`);
    }
  }
  for (const pt of pactsReceived.filter((x) => x.kind === 'ally')) {
    if (pt.from !== roleId) {
      const fromName = ROLE_NAMES[pt.from];
      const otherSub = state.finalSubmissions[pt.from];
      if (submission && otherSub && otherSub.choice === submission.choice) {
        if (!statementAdds.some((s) => s.includes(fromName) && s.includes('同盟'))) statementAdds.push(`直到最后我才知道，${fromName}也把同盟票押在了我这一边。`);
      }
    }
  }

  // 阵营轨迹
  if (factionHistory.length) {
    const chain = [role.baseFaction, ...factionHistory.map((h) => h.to)].map((id) => FACTION_NAMES[id]).join(' → ');
    statementAdds.push(`我的立场换过 ${factionHistory.length} 次：${chain}。每一次改换名字，我都能给自己找到一个足够像样的理由。至于最后那面旗为什么留下，只有我自己知道。`);
    const finalFaction = p.faction;
    const endingFactionLine = {
      dawn: { crown: '没有人追究你曾经把名字写在铁钥会的名册上；但从那以后，你递出的每一份文书都会被多看两眼。', red: '圣奥班的人记得你曾在赤灯会的灯笼下发过誓，也记得你最后把火留在了钟楼，没有烧向人群。', unbound: '你没有在任何旗帜下站过队。这让你在黎明后的清算里显得格外干净，也格外孤独。' },
      ashes: { crown: '铁钥会的徽章被你收进了抽屉最深处，和那截断裂的钟绳放在一起。', red: '你最终用赤灯会的方式结束了那一夜，只是火没有烧尽你心里的东西。', vigil: '守夜人的白烛在你手里燃到了最后；答案并不体面，但你没有把烛火交给别人。' },
      red_dawn: { crown: '没有人想到，最后一个把火油泼上钟楼的，会是一个曾把名字写在铁钥会名册上的人。你把这称作“改换门庭”，圣奥班的人把它称作“报应”。', vigil: '你没有按守夜人的规矩把证据递上法庭。你选择让火来宣读判决，并在灰烬里尽量多抢出几个活人。', unbound: '你哪一边都不属于，却在最关键的时候站到了最弱的人身边。' },
      red_night: { crown: '铁钥会没有料到火会烧得这样大。你曾想借他们的秩序收场，最后却只拿到一片没有秩序的灰。', vigil: '你曾相信证据和晨钟。可那一夜的火比任何证词都快，你只能眼睁睁看着它把该说的话一起烧掉。', unbound: '你本来只想全身而退。后来你才发现，有些火一旦点起来，旁观者也一样会被算进账里。' },
      iron: { vigil: '你曾把白烛握在手里。后来那支蜡烛被铁钥会换成了盖官印的封蜡——它不会熄，只是再也照不见自己的影子。', red: '你曾以为铁钥会的秩序可以被利用。最后被装进铁笼的，不只是夜莺钟，还有你当初想烧掉的那些东西。', unbound: '你没有旗帜，所以最先被铁钥会挑中：没有旗帜的人，最适合被写上别人的名字。' },
      crimson: { crown: '铁钥会以为“可控的奇迹”握在自己手里。直到那东西叫出他们每一个人的乳名，他们才想起：钟从来不属于任何一把钥匙。', red: '你曾想把旧世界烧成白地。最后你亲手把更古老的东西迎了回来——它甚至不需要你的火。', vigil: '你曾想让死者开口。现在她开口了，叫出了所有人的名字；只有你知道，那不是她。', unbound: '你本可以只做一笔买卖。可当那东西叫出你的名字时，你发现有些账，从一开始就不是用银币记的。' },
      longnight: { crown: '铁钥会的名册上，你的名字被一条黑线划去。没有人来收尸，也没有人知道你最后站在哪一边。', red: '赤灯会的灯还亮在码头上。可它照不亮地底，也照不回一个把命留在钟楼下的人。', vigil: '守夜人的白烛烧到了尽头。那一点点光，没能撑到你们解开第四音环。', unbound: '你向来不谈忠诚。最后陪着你留在地下的，偏偏是你从未宣誓效忠过的那些人。' },
      fog: { vigil: '你曾把白烛握在手里，后来却带着它走进雾里。烛火没有熄，只是你不再让任何人看见它照亮了什么。', red: '你曾把红灯笼挂在船头。后来你把它留在了码头，只带走了能换钱的东西和一条命。', crown: '铁钥会的名册上没有你的结局，只有一枚小小的“在逃”记号。你把这个记号当成了一种自由。' },
    }[endingId]?.[finalFaction] || '';
    if (endingFactionLine) epilogueAdds.push(endingFactionLine);
  } else {
    statementAdds.push(`我没有改换过阵营，到死都顶着「${FACTION_NAMES[p.faction]}」的名字。这算忠诚，还是只是懒得再选一次，我自己也说不清。`);
  }

  // 自我陈述中的终局票
  if (submission) {
    let line = SELF_CHOICE[submission.choice];
    if (vote) {
      if (vote.nulled) line += ' 可我的票被判定无效——有人比我更早看穿了这一步。';
      else {
        const bonus = [];
        if (vote.betrayal) bonus.push('背叛');
        if (vote.alliance) bonus.push('同盟');
        if (vote.faction) bonus.push('阵营');
        if (vote.martyr) bonus.push('以身入局');
        line += `我选了底牌「${CONTINGENCIES[submission.contingency].label}」，它在最后时刻为我换来了 ${vote.total} 票的重量${bonus.length ? `（其中包含：${bonus.join('、')}）` : ''}。`;
      }
    }
    if (submission.contingency === 'martyr') {
      if (sacrificed) line += ' 我早知道自己会留在钟里。真正走到那一步时，并没有我想象的那么可怕。';
      else line += ' 我原本做好了留在钟里的准备，但命运没有收下这份抵押。';
    } else if (submission.contingency === 'preempt') {
      line += stats.counteredBetrayal ? ' “先发制人”的底牌用上了，而且很好用。' : ' 我握紧了“先发制人”的底牌，直到最后也没等到该出手的那一刻。';
    }
    statementAdds.unshift(line);
  } else {
    statementAdds.unshift('钟声落下之前，我没能把自己的终局票放进匣子里。无论是因为倒下、来迟，还是被命运抢了先，这一页注定只能由别人替我写完。');
  }

  // 行动、NPC 与关系
  const actionLine =
    `我这一夜读过 ${stats.docs} 份档案，解开 ${stats.puzzles} 道机关（其中 ${stats.firstSolves} 道由我亲手破开）` +
    `${stats.dialogues ? `，与活人或亡者交谈 ${stats.dialogues} 次` : ''}` +
    `${stats.revives ? `，把 ${stats.revives} 个同伴从地上拉起来` : ''}` +
    `${stats.counters ? `，并亲手反杀守夜人 ${stats.counters} 次` : ''}。` +
    (truthCorrect !== null ? ` 夜莺审判的五问里，我答对了 ${truthCorrect} 问。` : ' 我没能活着走进那场审判。');
  statementAdds.push(actionLine);

  const allies = metrics.allies || [];
  const allyNames = allies.map((id) => NPC_NAMES[id]);
  const enemyNames = ['auguste', 'faucher', 'rose', 'pierre', 'mathilde'].filter((id) => ['broken', 'hostile', 'lost'].includes(state.npcs[id].stance)).map((id) => NPC_NAMES[id]);
  let npcLine = '';
  if (npcTalked.length) {
    const talkedNames = npcTalked.map((id) => NPC_NAMES[id]).filter(Boolean);
    npcLine = `我和${talkedNames.join('、')}说过话。有人因为那些话站到了我们这边，也有人在最后一刻转身离开。`;
  }
  if (allyNames.length) npcLine += ` 天亮时，${allyNames.join('、')}的选择站在了终局里。`;
  if (enemyNames.length) npcLine += ` 而${enemyNames.join('、')}终究没能被我们留住。`;
  if (!npcLine) npcLine = '我没有真正走进任何人的心里。庄园里的活人和亡者，对那时的我而言只是线索。';
  statementAdds.push(npcLine);

  const epilogueTail = [];
  if (endingId === 'dawn' && p.faction && p.faction !== role.baseFaction) epilogueTail.push('你的名字最终被写进了黎明后的证词，而不是任何一份通缉令。');
  if (state.npcs.mathilde?.stance === 'redeemed' && ['eleonore', 'seraphine'].includes(roleId)) epilogueTail.push('玛蒂尔德后来把那串银链门钥匙留给了学校和诊所，自己去了里昂的修女院。');
  if (state.npcs.auguste?.stance === 'ally') epilogueTail.push('奥古斯特神父在晨祷上念完了你们所有人的名字，一个也没有漏。');
  if (state.npcs.faucher?.stance === 'ally') epilogueTail.push('福歇医生在听证会上交出了那枚旧印章，并当众重写了一遍自己的验尸记录。');
  if (state.flags.pierre_saved) epilogueTail.push('小皮埃尔活到了天亮，后来成了圣奥班钟楼的敲钟人——他只敲报时的钟。');
  if (state.flags.rose_cured) epilogueTail.push('罗丝的解毒剂空瓶被艾莉诺留在了药柜上，旁边贴着一张纸条：“给下一个需要醒来的人。”');

  epilogue = [...epilogue, ...epilogueAdds.filter(Boolean), ...epilogueTail];
  const statement = [SELF_OPEN[endingId][roleId], ...statementAdds.filter(Boolean), SELF_CLOSE[endingId]];

  const actions = logs.map((l) => ({
    t: l.t,
    type: TYPE_LABEL[l.type] || l.type,
    text: l.hidden ? `【密约】${l.text}` : l.text,
    chapter: l.chapter,
  }));
  if (!actions.length) actions.push({ t: '—', type: '静默', text: '这一夜，这个人没有留下任何可被记载的行动。' });

  return {
    roleId,
    name: p.name || role.name,
    canonicalName: role.name,
    latin: role.latin,
    epithet: role.epithet,
    portrait: role.portrait,
    color: role.color,
    present: true,
    connected: p.connected !== false,
    faction: p.faction,
    factionName: FACTION_NAMES[p.faction],
    baseFaction: role.baseFaction,
    baseFactionName: FACTION_NAMES[role.baseFaction],
    factionHistory,
    status,
    endingTitle,
    epilogue,
    statement,
    actions,
    stats,
    vote,
    submission: submission ? { choice: submission.choice, choiceLabel: choiceLabel(submission.choice), contingency: submission.contingency, contingencyLabel: CONTINGENCIES[submission.contingency].label, answers: submission.answers } : null,
    bonds: {
      allies: pactsMade.filter((x) => x.kind === 'ally').map((x) => ({ to: x.to, name: ROLE_NAMES[x.to], sameChoice: !!(submission && state.finalSubmissions[x.to] && state.finalSubmissions[x.to].choice === submission.choice) })),
      betrayalsMade: pactsMade.filter((x) => x.kind === 'betray').map((x) => ({ to: x.to, name: ROLE_NAMES[x.to], countered: !!pactsWithCounter.find((y) => y.at === x.at && y.from === x.from)?.countered })),
      betrayalsReceived: pactsReceived.filter((x) => x.kind === 'betray').map((x) => ({ from: x.from, name: ROLE_NAMES[x.from], countered: submission?.contingency === 'preempt' })),
      pacts: pactsWithCounter.map((x) => ({ from: roleId === x.from ? roleId : x.from, fromName: ROLE_NAMES[x.from], to: x.to, toName: ROLE_NAMES[x.to], kind: x.kind, countered: x.countered, mine: x.from === roleId })),
    },
    tags: [...new Set(tags)],
    truthCorrect,
    sacrificed,
  };
}

export function buildDossier(state, endingId, metrics) {
  const ending = ENDINGS[endingId] || ENDINGS.fog;
  const records = ROLE_ORDER.map((roleId) => buildRoleRecord(state, roleId, endingId, metrics));
  const activeSubs = Object.values(state.finalSubmissions || {});
  const timeline = state.log.map((l) => ({
    t: l.t,
    chapter: l.chapter,
    actor: l.actor,
    actorName: l.actor ? ROLE_NAMES[l.actor] || l.actor : '旁白',
    type: TYPE_LABEL[l.type] || l.type,
    text: l.hidden ? `【密约解封】${l.text}` : l.text,
    hidden: !!l.hidden,
  }));
  const truthTable = TRIAL_QUESTIONS.map((q, i) => {
    const correctBy = [];
    for (const sub of activeSubs) {
      if (sub.answers?.[i] === q.answer) correctBy.push(ROLE_NAMES[sub.role]);
    }
    return { id: q.id, q: q.q, correctAnswer: q.options.find((o) => o.id === q.answer)?.label, explain: q.explain, correctBy };
  });
  const pactsRevealed = (metrics.pacts || []).map((x) => ({
    from: x.from,
    fromName: ROLE_NAMES[x.from],
    to: x.to,
    toName: ROLE_NAMES[x.to],
    kind: x.kind,
    kindLabel: x.kind === 'ally' ? '同盟' : '背叛',
    countered: !!x.countered,
  }));
  return {
    version: 1,
    generatedAt: Date.now(),
    roomCode: state.roomCode,
    ending: {
      id: ending.id,
      title: ending.title,
      latin: ending.latin,
      kicker: ending.kicker,
      subtitle: ending.subtitle,
      summary: ending.summary,
      epigraph: ending.epigraph,
      art: ending.art,
      color: ending.color,
      tone: ending.tone,
    },
    metrics: {
      truth: metrics.truth,
      rawTruth: metrics.rawTruth,
      correctTotal: metrics.correctTotal,
      answerCount: metrics.answerCount,
      loyalty: metrics.loyalty,
      allyCount: metrics.allyCount,
      allies: metrics.allies,
      allyNames: metrics.allies.map((id) => NPC_NAMES[id]),
      votes: metrics.votes,
      rawCounts: metrics.rawCounts,
      winningChoice: metrics.winningChoice,
      winningChoiceLabel: metrics.winningChoice ? choiceLabel(metrics.winningChoice) : null,
      tieBreak: metrics.tieBreak,
      allowedForced: metrics.forced || false,
      forcedReason: metrics.forcedReason || null,
      huntFailed: metrics.huntFailed,
      activeRoles: metrics.activeRoles,
      npcStances: metrics.npcStances,
      npcStanceNames: Object.fromEntries(Object.entries(metrics.npcStances || {}).map(([k, v]) => [NPC_NAMES[k] || k, v])),
    },
    records,
    truthTable,
    pactsRevealed,
    timeline,
  };
}
