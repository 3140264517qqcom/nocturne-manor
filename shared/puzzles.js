// 谜题定义与纯函数验证。客户端据 type 渲染交互界面，服务器调用 validatePuzzle。
export const PUZZLES = {
  p_clock: {
    id: 'p_clock',
    title: '停摆的落地钟',
    zone: 'hall',
    pos: [-6, -9.3],
    type: 'clock',
    chapter: 1,
    kicker: '门厅 · 机械谜题',
    prompt: '钟摆还在走，指针却死死停住。把时间拨回那场大火开始的那一刻。',
    intro: '钟座上的铭牌刻着“时间止于它该止的地方”。一张发黄的纸条说：火灾当夜，这钟停在十一时四十七分。',
    hint: '把时针拨到 11，分针拨到 47。',
    roleHints: {
      isaac: '以撒的手指在齿轮上敲了敲：“擒纵轮没坏。是有人故意让它停在 11:47，等着谁把它拨回去。”',
      eleonore: '艾莉诺记得很清楚：火警钟第一次响起时，她刚听见东翼的钟敲过十一点四十七分。',
    },
    data: { hour: 11, minute: 47 },
    reward: { flags: ['clock_solved'], items: ['half_key_top'] },
    solvedText: '钟锤“嗒”地一声落回原位。钟腹底部的暗格弹开，里面躺着半截铜钥，齿口刻着“时间”。',
  },
  p_books: {
    id: 'p_books',
    title: '四本异色书',
    zone: 'study',
    pos: [0, -7.3],
    type: 'books',
    chapter: 1,
    kicker: '书房 · 次序谜题',
    prompt: '书架上的四本异色书微微凸出。按书脊暗号给出的次序抽出它们。',
    intro: '桌上的《书脊暗号》写着：第一本是夜里不肯沉默的鸟，第二本是那夜最先燃起的红，第三本是黎明前敲响的铜，第四本是锁住所有秘密的铁。',
    hint: '依次点击：夜莺集 → 玫瑰与荆棘 → 青铜钟考 → 铁钥论。',
    roleHints: {
      isaac: '以撒嗤了一声：“鸟、玫瑰、钟、钥匙。这套把戏我十岁就会做了——顺序别错。”',
      eleonore: '艾莉诺轻声念出暗号：不肯沉默的鸟，最先燃起的红，黎明前的铜，锁住秘密的铁。',
    },
    data: {
      answer: ['nightingale', 'rose', 'bell', 'key'],
      books: [
        { id: 'garden', label: '药草图谱', color: '#425b42', sub: '压干的颠茄叶夹在扉页' },
        { id: 'bell', label: '青铜钟考', color: '#8a6b37', sub: '钟体铸造、配重与音律' },
        { id: 'water', label: '运河志', color: '#315260', sub: '圣奥班的水闸与船税' },
        { id: 'nightingale', label: '夜莺集', color: '#573348', sub: '一部关于鸟与囚笼的诗集' },
        { id: 'key', label: '铁钥论', color: '#55504a', sub: '论锁、门与保管秘密的技艺' },
        { id: 'saints', label: '圣徒传', color: '#4d4235', sub: '页边写满奥古斯特神父的批注' },
        { id: 'rose', label: '玫瑰与荆棘', color: '#713138', sub: '莫尔奈家族的纹章植物志' },
        { id: 'ledger', label: '田产簿', color: '#3d4c3e', sub: '1786 年的地租与磨坊收入' },
      ],
    },
    reward: { flags: ['books_solved'], items: ['half_key_teeth'] },
    solvedText: '四本书依次退进墙里，书架底部滑出一只丝绒小盒。盒中另半截铜钥泛着冷光，齿口刻着“书中”。',
  },
  p_dining: {
    id: 'p_dining',
    title: '冬至晚宴的座次',
    zone: 'dining',
    pos: [0, 3.6],
    type: 'seating',
    chapter: 1,
    kicker: '晚宴厅 · 逻辑谜题',
    prompt: '桌上的银质席位牌散落着。按照《冬至晚宴席位图》把六位客人排回圆桌。',
    intro: '自 1 号主位起顺时针编号 2 至 6。伯爵居 1 号；卡米耶在父亲正对面；管家在伯爵的顺时针下一席；伊莎贝尔夫人在卡米耶的顺时针下一席；神父坐在管家与卡米耶之间。',
    hint: '顺时针：1 伯爵 → 2 管家 → 3 神父 → 4 卡米耶 → 5 伊莎贝尔 → 6 福歇医生。',
    roleHints: {
      seraphine: '赛拉菲娜哼了一声：“伊莎贝尔的位置在卡米耶下手边？真是她的风格——活着时要体面，死了还要所有人陪她演。”',
      julien: '朱利安按着桌沿：“叔父坐主位，玛蒂尔德在他右手边。其余的人……照规矩排。”',
    },
    data: {
      answer: { 1: 'adrien', 2: 'mathilde', 3: 'auguste', 4: 'camille', 5: 'isabelle', 6: 'faucher' },
      guests: [
        { id: 'adrien', name: '阿德里安伯爵', sub: '主人 · 主位' },
        { id: 'isabelle', name: '伊莎贝尔夫人', sub: '主母' },
        { id: 'camille', name: '卡米耶小姐', sub: '伯爵之女' },
        { id: 'mathilde', name: '玛蒂尔德管家', sub: '女管家' },
        { id: 'faucher', name: '福歇医生', sub: '镇上的医师' },
        { id: 'auguste', name: '奥古斯特神父', sub: '圣奥班本堂' },
      ],
      rules: [
        '伯爵阿德里安居 1 号主位。',
        '卡米耶坐在父亲正对面。',
        '玛蒂尔德管家坐在伯爵的顺时针下一席。',
        '伊莎贝尔夫人的座位在卡米耶的顺时针下一席。',
        '奥古斯特神父坐在管家与卡米耶之间。',
        '余下一席属于福歇医生。',
      ],
    },
    reward: { flags: ['dining_solved'], items: ['bedroom_key'] },
    solvedText: '最后一张席位牌落定，主位前的银盘轻轻一响，盘底暗格弹开：一把黄铜钥匙，柄上刻着一枚床幔。伯爵主卧的门可以打开了。',
  },
  p_alchemy: {
    id: 'p_alchemy',
    title: '醒神解毒剂',
    zone: 'stillroom',
    pos: [0, -3.4],
    type: 'sequence',
    chapter: 1,
    kicker: '蒸馏室 · 药理谜题',
    prompt: '把三味药按正确顺序加入蒸馏瓶，配出能解“安神汤”之毒的药。',
    intro: '《褪色药方》写着：先取柳树皮煎汁，去其寒；再入罂粟乳一滴，以毒引毒；终以银盐收束，令其沉淀。顺序不可颠倒。',
    hint: '依次加入：柳树皮 → 罂粟乳 → 银盐。',
    roleHints: {
      eleonore: '艾莉诺闻了闻药柜：“柳树皮先煎，罂粟乳后下，银盐收尾。顺序错一步，整瓶都是废液。”',
      isaac: '以撒翻着药方：“先柳树皮，再罂粟乳，最后银盐。字写得难看，步骤倒写得清楚。”',
    },
    data: {
      answer: ['willow', 'poppy', 'silver'],
      ingredients: [
        { id: 'willow', name: '柳树皮', sub: '退热镇痛，久服心悸', color: '#8f866b', glyph: '木' },
        { id: 'poppy', name: '罂粟乳', sub: '安眠，与柳皮同用可致死', color: '#b8a291', glyph: '罂' },
        { id: 'silver', name: '银盐', sub: '收束沉淀，顺序不可先入', color: '#aebcc3', glyph: '银' },
        { id: 'nightshade', name: '颠茄', sub: '散瞳。不可与银盐同器', color: '#51475e', glyph: '茄' },
        { id: 'wormwood', name: '苦艾', sub: '驱虫，也驱不走的记忆', color: '#65745c', glyph: '艾' },
        { id: 'mercury', name: '水银', sub: '密封在另一只柜里', color: '#8b9692', glyph: '汞' },
      ],
    },
    reward: { flags: ['alchemy_solved'], items: ['antidote'] },
    solvedText: '蒸馏瓶里的液体由浑转清，最后凝成一滴琥珀色的药。你得到了「醒神解毒剂」。',
  },
  p_gallery: {
    id: 'p_gallery',
    title: '五位逝者',
    zone: 'gallery',
    pos: [0, 1.2],
    type: 'order',
    chapter: 1,
    kicker: '画廊 · 年代谜题',
    prompt: '触碰肖像下方的铜牌，让五位逝者按离世的先后依次“起身”。',
    intro: '抄本记录了五人的生卒年。先走的人先被记住；同一年里，也没有人能并肩离去。',
    hint: '按卒年排序：塞莱斯特（1768）→ 伊莎贝尔（1776）→ 亨利（1782）→ 安妮特（1787）→ 阿德里安（1789）。',
    roleHints: {
      isaac: '以撒盯着第四幅画看了很久：“安妮特……1787。她比伯爵早走了两年。她是我妹妹。”',
      seraphine: '赛拉菲娜的目光停在“安妮特·科尔贝”的铜牌上：“是她给我换的床单。她说我睡着的时候，一直在叫卡米耶的名字。”',
    },
    data: {
      answer: ['celeste', 'isabelle', 'henri', 'annette', 'adrien'],
      items: [
        { id: 'adrien', name: '阿德里安·德·莫尔奈', sub: '1745—1789 · 失踪于冬至火', color: '#5f2d30' },
        { id: 'henri', name: '亨利·德·莫尔奈', sub: '1718—1782 · 老伯爵，钟楼坠亡', color: '#494b58' },
        { id: 'annette', name: '安妮特·科尔贝', sub: '1767—1787 · 夜莺护士，殁于灰眠症', color: '#4e5c55' },
        { id: 'celeste', name: '塞莱斯特·德·莫尔奈', sub: '1721—1768 · 歌剧名伶，首位“夜莺”', color: '#644d5f' },
        { id: 'isabelle', name: '伊莎贝尔·德·莫尔奈', sub: '1749—1776 · 长眠于冬', color: '#5e563f' },
      ],
    },
    reward: { flags: ['gallery_solved'], items: ['east_wing_key'] },
    echo: 'echo_ash',
    solvedText: '五幅肖像的眼珠同时转向钟楼的方向。墙角的铸铁兽首吐出一把黑色钥匙——东翼的门开了。第一枚「夜莺回声 · 灰」在你掌心轻轻震动。',
  },
  p_musicbox: {
    id: 'p_musicbox',
    title: '卡米耶的八音盒',
    zone: 'camille_room',
    pos: [2, -4.8],
    type: 'melody',
    chapter: 1,
    kicker: '卡米耶闺房 · 旋律谜题',
    prompt: '八音盒的七个音键蒙着灰。弹奏那支摇篮曲，让七个音键按乐谱唱完六个音。',
    intro: '《卡米耶的摇篮曲》的乐谱留在会客室钢琴上：sol — mi — la — fa — re — sol。',
    hint: '对应数字：Sol(5) → Mi(3) → La(6) → Fa(4) → Re(2) → Sol(5)。',
    roleHints: {
      seraphine: '赛拉菲娜的指尖悬在音键上：“Sol、Mi、La、Fa、Re、Sol。她每晚都唱这六个音……”',
      eleonore: '艾莉诺记得卡米耶教过她这首歌：sol、mi、la、fa、re、sol。最后又回到 sol。',
    },
    data: {
      answer: [5, 3, 6, 4, 2, 5],
      keys: [
        { n: 1, label: 'do', cn: '宫' },
        { n: 2, label: 're', cn: '商' },
        { n: 3, label: 'mi', cn: '角' },
        { n: 4, label: 'fa', cn: '清角' },
        { n: 5, label: 'sol', cn: '徵' },
        { n: 6, label: 'la', cn: '羽' },
        { n: 7, label: 'si', cn: '变宫' },
      ],
    },
    reward: { flags: ['musicbox_solved'], items: ['camille_locket'], docs: ['lullaby_sheet'] },
    solvedText: '最后一个音落下，八音盒没有停。它继续转着，奏出一段不属于乐谱的旋律。梳妆镜里，一个穿白衣的女孩慢慢抬起了头……',
    scare: 'musicbox',
  },
  p_mirror: {
    id: 'p_mirror',
    title: '镜中的年份',
    zone: 'count_bedroom',
    pos: [5, -6.4],
    type: 'code',
    chapter: 1,
    kicker: '伯爵主卧 · 镜文密码',
    prompt: '梳妆镜的暗屉上有四枚数字拨轮。输入镜框刻字所说的那个年份。',
    intro: '镜框背面刻着：“不要把镜中的字读反。年份，是她沉睡的那一年。”镜面上用手指写着四个反过来的数字：6771。',
    hint: '6771 在镜中倒读为 1776——伊莎贝尔陷入长眠的年份。',
    roleHints: {
      eleonore: '艾莉诺看着镜子里的倒影：“6771 反过来……1776。伊莎贝尔夫人长眠的那一年。”',
      julien: '朱利安低声说：“婶母是 1776 年睡的。全家都记得那个冬天。”',
    },
    data: { length: 4, answer: '1776', glyphs: '镜中倒影 · 四位数' },
    reward: { flags: ['mirror_solved'], items: ['isabelle_letter'], docs: ['isabelle_letter', 'count_diary'], evidence: ['e_ritual'] },
    solvedText: '四枚拨轮同时归位。镜面后的暗屉无声滑开，一封火漆封缄的信与一本皮面日志落在尘埃里。',
  },
  p_church: {
    id: 'p_church',
    title: '凯撒密盘',
    zone: 'church',
    pos: [0, -8.6],
    type: 'cipher',
    chapter: 1,
    kicker: '教堂 · 移位密码',
    prompt: '祭坛上的铜盘刻着一串密文。转动字母盘，把它译成一个拉丁词。',
    intro: '密文是 ODSLV。讲道稿页边写着：“转轴要向前推三格。主说，石头（LAPIS）会自己开口。”',
    hint: '把每个字母向前移动 3 位：O→L、D→A、S→P、L→I、V→S，得到 LAPIS（石头）。',
    roleHints: {
      isaac: '以撒拨了拨铜盘：“O、D、S、L、V，各往前退三格——LAPIS。石头。老把戏。”',
      seraphine: '赛拉菲娜轻声数着字母：“向前三格。O 变 L，D 变 A……LAPIS。石头。”',
    },
    data: { cipherText: 'ODSLV', answerShift: 3, plainAnswer: 'LAPIS', meaning: '石头 / 钥匙' },
    reward: { flags: ['church_cipher_solved'], items: ['confession_key'] },
    solvedText: '字母盘停在“LAPIS”上。祭坛侧面的一扇铜板向内退开，露出通往告解室后的暗格；密道东门也随之松动。',
  },
  p_pipes: {
    id: 'p_pipes',
    title: '三乘三铜管阀阵',
    zone: 'cellar',
    pos: [-3, 2],
    type: 'pipes',
    chapter: 2,
    kicker: '酒窖 · 管路谜题',
    prompt: '旋转九组铜管，把左侧入口的蓝色药管一路接到右下角的出口。',
    intro: '《酒窖铜管图》说：左中入口，右下出口。让蓝色药管首尾相通；别接通红色支管。',
    hint: '一条可行的管路：左中 → 左上 → 上中 → 正中 → 中下 → 右下。不断点击铜管可旋转接头。',
    roleHints: {
      isaac: '以撒蹲下来看了看管口：“入口在左中，出口在右下。先接左中到左上，绕一个弯，别走直路。”',
      eleonore: '艾莉诺盯着阀门：“这管子是往停尸间送药的……把它们接通，门才会松。”',
    },
    data: {
      // shapes at rotation 0: straight = N,S ; elbow = N,E ; tee = N,E,S ; cross = all
      base: [
        ['elbow', 'elbow', 'tee'],
        ['elbow', 'straight', 'elbow'],
        ['straight', 'elbow', 'straight'],
      ],
      initial: [
        [3, 1, 0],
        [1, 1, 0],
        [0, 3, 0],
      ],
      // 一组解（供测试）：[1,2,?,3,0,?,?,0,1]
      entry: [1, 0],
      exit: [2, 2],
    },
    reward: { flags: ['pipes_solved'], items: ['morgue_key'] },
    solvedText: '最后一节铜管“咔”地咬合，蓝色的药液沿着管壁流向停尸间。沉重的铁闩自行弹开，东侧门开了。',
  },
  p_autopsy: {
    id: 'p_autopsy',
    title: '白布下的真相',
    zone: 'morgue',
    pos: [0, 0.6],
    type: 'deduce',
    chapter: 2,
    kicker: '停尸间 · 验尸推理',
    prompt: '根据停尸间的记录与尸体征象，完成这份迟到了三年的验尸结论。',
    intro: '白布下的女尸保存得异常完好。指尖发青，牙龈有一线银光，咽喉干净得不像经历过火灾。',
    hint: '死因选“柳树皮与罂粟致心脏骤停”，体征选“指甲蓝紫斑与牙龈银线”，反证选“验尸记录残页”，身份选“玛尔特”。',
    roleHints: {
      eleonore: '艾莉诺戴上手套，翻看死者的眼睑与指甲：“没有烟灰。指甲蓝紫，牙龈银线——是柳树皮和罂粟。她不是烧死的。”',
      faucher: '福歇医生别过脸：“别看我。记录上写得很清楚……我当时没敢写进死亡证明。”',
    },
    data: {
      answer: ['poison', 'blue_nails', 'autopsy_report', 'marthe'],
      questions: [
        {
          id: 'cause',
          q: '直接死因是什么？',
          options: [
            { id: 'fire', label: '火灾中吸入浓烟窒息', sub: '官方死亡证明的说法' },
            { id: 'poison', label: '长期服用柳树皮与罂粟，心脏骤停', sub: '“安神汤”的真实剂量' },
            { id: 'strangle', label: '被人勒颈窒息', sub: '颈部没有对应勒痕' },
            { id: 'bell', label: '被夜莺钟的钟锤击中', sub: '颅骨完整' },
          ],
        },
        {
          id: 'sign',
          q: '哪组体征支持你的判断？',
          options: [
            { id: 'throat_soot', label: '咽喉内有黑色烟灰', sub: '与尸体征象不符' },
            { id: 'blue_nails', label: '指甲蓝紫斑，牙龈泛银线', sub: '长期服用柳树皮与银盐的痕迹' },
            { id: 'broken_neck', label: '颈椎骨折', sub: '颈部活动正常' },
            { id: 'burn_hand', label: '右手烧伤', sub: '双手完好' },
          ],
        },
        {
          id: 'proof',
          q: '哪份记录直接推翻了“死于火灾”？',
          options: [
            { id: 'guest_book', label: '《宾客名册》', sub: '记录晚宴列席者' },
            { id: 'autopsy_report', label: '《验尸记录（残页）》', sub: '“咽喉内无烟灰、无灼伤”' },
            { id: 'dining_menu', label: '《冬至晚宴菜单》', sub: '记有柳树皮蜜酒' },
            { id: 'ledger_bell', label: '《夜莺钟造价单》', sub: '记录砝码与机关' },
          ],
        },
        {
          id: 'who',
          q: '这名死者是谁？',
          options: [
            { id: 'camille', label: '卡米耶·德·莫尔奈', sub: '她的棺木是空的' },
            { id: 'annette', label: '安妮特·科尔贝', sub: '以撒的妹妹，1787 年病故' },
            { id: 'marthe', label: '玛尔特，编号六', sub: '停尸牌与配给簿上的名字' },
            { id: 'rose', label: '罗丝', sub: '她还在厨房里活着' },
          ],
        },
      ],
    },
    reward: { flags: ['autopsy_solved'], evidence: ['e_autopsy'] },
    solvedText: '你合上记录。白布下的不是卡米耶，而是另一个被所有人忘记的女孩——玛尔特。凶手的手法与三年前一模一样。你得到了「夜莺回声·血」。',
    echo: 'echo_blood',
  },
  p_crypt_lock: {
    id: 'p_crypt_lock',
    title: '夜莺四音锁',
    zone: 'crypt',
    pos: [3, 1.6],
    type: 'rings',
    chapter: 3,
    kicker: '密仪厅 · 逃杀机关',
    prompt: '四环相扣的银锁挡住了钟锤落下的路。把每一环拨到摇篮曲真正的音序上。',
    intro: '“三声低，一声高；四声叹，两声别。”四枚银环分别刻着 1 至 4。手稿说，真正的音序藏在每一句的第一个字里。',
    hint: '从上到下：3 → 1 → 4 → 2。',
    roleHints: {
      seraphine: '赛拉菲娜一边喘息一边唱：“三声低，一声高；四声叹，两声别……三、一、四、二！”',
      isaac: '以撒瞥了一眼四音环：“三、一、四、二。那支摇篮曲——快拨！”',
    },
    data: { answer: [3, 1, 4, 2], max: 4, labels: ['徵 · 第一环', '羽 · 第二环', '宫 · 第三环', '商 · 第四环'] },
    reward: { flags: ['crypt_lock_solved'], items: ['nightingale_core'] },
    solvedText: '四环归位。银锁裂成四瓣，钟锤沿着绞盘缓缓升起。守夜人的嘶吼被一声真正的钟鸣切断——通往钟楼的升降梯亮了。',
    endsHunt: true,
  },
  p_bell: {
    id: 'p_bell',
    title: '钟锤的平衡',
    zone: 'bell_tower',
    pos: [4, 0.8],
    type: 'weights',
    chapter: 4,
    kicker: '钟楼 · 配重谜题',
    prompt: '把银、铁、铜、铅四枚砝码全部放上天平，使左右两盘等重，钟锤才会落下。',
    intro: '《钟锤操作手册》写着：四枚砝码必须全部上盘，左右各五磅。银三磅、铁二磅、铜四磅、铅一磅。',
    hint: '银 3＋铁 2＝5；铜 4＋铅 1＝5。左右互换亦可。',
    roleHints: {
      isaac: '以撒掂了掂砝码：“银三、铁二，一边；铜四、铅一，另一边。都是五磅。别问我为什么，这四样本来是给安妮特配药用的。”',
      julien: '朱利安皱眉：“三加二，四加一。两边各五磅。只差把它们放上去。”',
    },
    data: {
      target: 5,
      weights: [
        { id: 'silver', name: '银', value: 3, color: '#c6cdd0' },
        { id: 'iron', name: '铁', value: 2, color: '#7f8388' },
        { id: 'copper', name: '铜', value: 4, color: '#b27a47' },
        { id: 'lead', name: '铅', value: 1, color: '#5c6168' },
      ],
    },
    reward: { flags: ['bell_solved'] },
    solvedText: '天平“叮”地静了下来。钟锤脱开棘轮，夜莺钟发出低沉而悠长的预备鸣响。最后的审判可以开始了。',
  },
  p_safe: {
    id: 'p_safe',
    title: '以撒的保险箱',
    zone: 'clock_shop',
    pos: [6, -6.1],
    type: 'code',
    chapter: 1,
    kicker: '钟表铺 · 四位数密码',
    prompt: '保险箱上有四枚数字拨轮。墙上的三只停钟和以撒的笔记藏着号码。',
    intro: '笔记写着：取最左边那只的钟点，中间那只的分针，最右边那只的钟点，依次排成四位。墙上三只停钟分别停在 7:15、2:40、9:05。',
    hint: '左钟钟点 7，中钟分针 40，右钟钟点 9 —— 密码 7409。',
    roleHints: {
      isaac: '以撒叹了口气：“我自己的保险箱还要我提醒？左边 7，中间 40，右边 9。7409。”',
    },
    data: { length: 4, answer: '7409', glyphs: '钟点 · 分针 · 钟点' },
    reward: { flags: ['safe_solved'], items: ['silver_needles'], docs: ['debt_note'] },
    solvedText: '锁芯轻响，保险箱门弹开。里面有一卷朱利安的欠条，和一皮套淬过镇静药汁的银针。',
  },
  p_crate: {
    id: 'p_crate',
    title: '四象货箱锁',
    zone: 'barge',
    pos: [4.5, -1.8],
    type: 'symbols',
    chapter: 1,
    kicker: '夜渡驳船 · 四象密码',
    prompt: '加锁的私货箱上有四只符号盘。按货单背面的口诀，把四象排成一行。',
    intro: '货单背面：“月照钟楼，钟声唤钥，钥启赤焰。”四象为月、钟、钥匙、火焰。',
    hint: '月 → 钟 → 钥匙 → 火焰。',
    roleHints: {
      seraphine: '赛拉菲娜敲了敲货箱：“月、钟、钥匙、火焰。寡妇总爱把暗号编得像童谣。”',
      isaac: '以撒翻开货单：“月照钟楼，钟声唤钥，钥启赤焰——四位，背下来了。”',
    },
    data: {
      answer: ['moon', 'bell', 'key', 'flame'],
      options: [
        { id: 'moon', glyph: '☾', name: '月' },
        { id: 'bell', glyph: '♢', name: '钟' },
        { id: 'key', glyph: '⚿', name: '钥匙' },
        { id: 'flame', glyph: '♨', name: '火焰' },
        { id: 'rose', glyph: '❧', name: '玫瑰' },
        { id: 'skull', glyph: '☠', name: '骷髅' },
      ],
    },
    reward: { flags: ['crate_solved'], items: ['cage_key', 'silver_needles'] },
    solvedText: '四只符号盘依次卡入凹槽。箱盖弹开，里面并没有金子——只有一串牢房钥匙、一束银针，和一张写着“别让她死在火里”的纸条。',
  },
  p_well: {
    id: 'p_well',
    title: '古井四象石盘',
    zone: 'garden',
    pos: [-8, 1],
    type: 'symbols',
    chapter: 1,
    kicker: '荒园 · 古谣密码',
    prompt: '古井石盘上嵌着四枚可以转动的石钮。按石栏上的古谣排列四象。',
    intro: '“先有玫瑰，后有钟；钟声歇处月升起；月落时，钥匙转动。”井沿四面的石雕依次是玫瑰、钟、月、钥匙。',
    hint: '玫瑰 → 钟 → 月 → 钥匙。',
    roleHints: {
      eleonore: '艾莉诺念着古谣：“先有玫瑰，后有钟；钟声歇处月升起；月落时，钥匙转动。玫瑰、钟、月、钥匙。”',
      seraphine: '赛拉菲娜把手贴在石钮上：“玫瑰——钟——月——钥匙。小时候我在这口井边唱过这首歌。”',
    },
    data: {
      answer: ['rose', 'bell', 'moon', 'key'],
      options: [
        { id: 'rose', glyph: '❧', name: '玫瑰' },
        { id: 'bell', glyph: '♢', name: '钟' },
        { id: 'moon', glyph: '☾', name: '月' },
        { id: 'key', glyph: '⚿', name: '钥匙' },
        { id: 'flame', glyph: '♨', name: '火焰' },
        { id: 'skull', glyph: '☠', name: '骷髅' },
      ],
    },
    reward: { flags: ['well_solved'], items: ['silver_needle'] },
    solvedText: '石盘沉沉一转，井壁里传出铁链滑动的声音。一架湿漉漉的木梯通向井下的密道；石缝里还卡着一枚银针。',
  },
};

export const PUZZLE_BY_ID = PUZZLES;

const DIRS = {
  N: [-1, 0],
  E: [0, 1],
  S: [1, 0],
  W: [0, -1],
};
const OPP = { N: 'S', E: 'W', S: 'N', W: 'E' };
const ORDER = ['N', 'E', 'S', 'W'];
const BASE = {
  straight: ['N', 'S'],
  elbow: ['N', 'E'],
  tee: ['N', 'E', 'S'],
  cross: ['N', 'E', 'S', 'W'],
};

export function pipeConnectors(shape, rot) {
  return BASE[shape].map((d) => ORDER[(ORDER.indexOf(d) + ((rot % 4) + 4)) % 4]);
}

export function validatePipes(rotations, data) {
  if (!Array.isArray(rotations) || rotations.length !== 9) return false;
  const conn = data.base.map((row, r) =>
    row.map((shape, c) => new Set(pipeConnectors(shape, Number(rotations[r * 3 + c]) || 0)))
  );
  const [er, ec] = data.entry;
  const [xr, xc] = data.exit;
  if (!conn[er][ec].has('W') || !conn[xr][xc].has('E')) return false;
  const seen = new Set([er * 3 + ec]);
  const queue = [[er, ec]];
  while (queue.length) {
    const [r, c] = queue.shift();
    if (r === xr && c === xc) return true;
    for (const d of conn[r][c]) {
      const [dr, dc] = DIRS[d];
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr > 2 || nc < 0 || nc > 2) continue;
      if (!conn[nr][nc].has(OPP[d])) continue;
      const k = nr * 3 + nc;
      if (!seen.has(k)) {
        seen.add(k);
        queue.push([nr, nc]);
      }
    }
  }
  return false;
}

export function sameSet(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
  return [...a].sort().join('|') === [...b].sort().join('|');
}

export function validatePuzzle(puzzleId, answer, state, roleId, deps = {}) {
  const p = PUZZLES[puzzleId];
  if (!p) return false;
  switch (p.type) {
    case 'clock': {
      const hour = Number(answer?.hour);
      const minute = Number(answer?.minute);
      return ((hour % 12) + 12) % 12 === 11 && ((minute % 60) + 60) % 60 === 47;
    }
    case 'books':
    case 'order':
      return Array.isArray(answer) && answer.length === p.data.answer.length && answer.every((v, i) => v === p.data.answer[i]);
    case 'seating':
      return Object.keys(p.data.answer).every((k) => answer?.[k] === p.data.answer[k]);
    case 'sequence':
      return Array.isArray(answer) && answer.length === p.data.answer.length && answer.every((v, i) => v === p.data.answer[i]);
    case 'melody':
      return Array.isArray(answer) && answer.length === p.data.answer.length && answer.every((v, i) => Number(v) === p.data.answer[i]);
    case 'code': {
      const v = Array.isArray(answer) ? answer.join('') : String(answer ?? '');
      return v === p.data.answer;
    }
    case 'cipher':
      return Number(answer?.shift ?? answer) === p.data.answerShift;
    case 'pipes':
      return validatePipes(answer?.rotations ?? answer, p.data);
    case 'deduce':
      return Array.isArray(answer) && answer.length === p.data.answer.length && answer.every((v, i) => v === p.data.answer[i]);
    case 'rings':
      return Array.isArray(answer) && answer.length === p.data.answer.length && answer.every((v, i) => Number(v) === p.data.answer[i]);
    case 'weights': {
      const weights = p.data.weights;
      const left = answer?.left || [];
      const right = answer?.right || [];
      const all = [...left, ...right];
      if (all.length !== weights.length || new Set(all).size !== weights.length) return false;
      if (!weights.every((w) => all.includes(w.id))) return false;
      const sum = (ids) => ids.reduce((n, id) => n + (weights.find((w) => w.id === id)?.value || 0), 0);
      return left.length > 0 && right.length > 0 && sum(left) === p.data.target && sum(right) === p.data.target;
    }
    case 'symbols':
      return Array.isArray(answer) && answer.length === p.data.answer.length && answer.every((v, i) => v === p.data.answer[i]);
    default:
      return false;
  }
}
