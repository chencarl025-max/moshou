import type { EnemyType, TowerBranchId } from './types';

export interface CompendiumBeastEntry {
  id: EnemyType;
  name: string;
  subtitle: string;
  category: 'beast' | 'boss';
  imagePath: string;
  sealChar: string;
  accentHex: string;
  lore: string;
  mechanic: string;
}

export interface CompendiumDeityEntry {
  id: TowerBranchId;
  name: string;
  title: string;
  baseTowerName: string;
  sealChar: string;
  accentHex: string;
  lore: string;
  mechanic: string;
}

export const COMPENDIUM_BEAST_ENTRIES: CompendiumBeastEntry[] = [
  {
    id: 'taotie',
    name: '饕餮',
    subtitle: '重甲贪食 · 凶兽',
    category: 'beast',
    imagePath: 'assets/sprites/beast_taotie.png',
    sealChar: '饕',
    accentHex: '#4A4742',
    lore: '《山海经·北山经》载：“钩吾之山其上多玉，其下多铜。有兽焉，其状如羊身人面，其目在腋下，虎齿人爪，其音如婴儿，名曰狍鸮，是食人。”',
    mechanic: '天生60%高额物理护甲减免，且击杀拦路召唤物时会吞噬回血并增大体型。弱端砚法伤、朱砂破甲与丹炉真火。',
  },
  {
    id: 'jiuwei',
    name: '九尾墨狐',
    subtitle: '幻术隐身 · 灵兽',
    category: 'beast',
    imagePath: 'assets/sprites/beast_jiuwei.png',
    sealChar: '狐',
    accentHex: '#6B5B95',
    lore: '《山海经·南山经》载：“青丘之山，有兽焉，其状如狐而九尾，其音如婴儿，能食人，食者不蛊。”化墨后善借烟岚隐匿身形。',
    mechanic: '每4秒化作淡墨烟雾隐身2.5秒，常规单体攻击无法锁定。需借端砚湿墨、朱砂震击或二郎神天眼破隐显形。',
  },
  {
    id: 'bifang',
    name: '毕方火鸟',
    subtitle: '御火凌空 · 飞禽',
    category: 'beast',
    imagePath: 'assets/sprites/beast_bifang.png',
    sealChar: '毕',
    accentHex: '#D96B27',
    lore: '《山海经·西山经》载：“章莪之山，有鸟焉，其状如鹤，一足，赤文青质而白喙，名曰毕方，其鸣自叫也，见则其邑有讹火。”',
    mechanic: '空中飞行单位，完全无视地面剑客与道兵拦阻，并可直穿不周山空中近道。弱狼毫笔、水墨扇、古琴台与后羿射日箭。',
  },
  {
    id: 'dijiang',
    name: '帝江',
    subtitle: '浑敦分裂 · 神鸟',
    category: 'beast',
    imagePath: 'assets/sprites/beast_dijiang.png',
    sealChar: '浑',
    accentHex: '#C83C2B',
    lore: '《山海经·西山经》载：“天山有神焉，其状如黄囊，赤如丹火，六足四翼，浑敦无面目，是识歌舞，实为帝江也。”',
    mechanic: '厚实浑敦之躯被击破后，会瞬间分裂出3只高速疾行的小墨灵冲向文心亭。宜配合水墨扇击退与范围清场塔拦截。',
  },
  {
    id: 'fuzhu',
    name: '夫诸',
    subtitle: '四角水鹿 · 辅兽',
    category: 'beast',
    imagePath: 'assets/sprites/beast_fuzhu.png',
    sealChar: '鹿',
    accentHex: '#4E8C78',
    lore: '《山海经·中山经》载：“敖岸之山，有兽焉，其状如白鹿而四角，名曰夫诸，见则其邑大水。”',
    mechanic: '每5秒荡开水墨波纹，为周边群兽恢复生命并召唤2只小墨滴助阵。务必用狼毫笔或吕洞宾优先远程点杀。',
  },
  {
    id: 'qiongqi',
    name: '穷奇',
    subtitle: '凶煞封塔 · 精英',
    category: 'beast',
    imagePath: 'assets/sprites/beast_qiongqi.png',
    sealChar: '穷',
    accentHex: '#2F2C29',
    lore: '《山海经·西山经》载：“邽山，其上有兽焉，其状如牛，猬毛，名曰穷奇，音如嗥狗，是食人。”乃上古四凶之一。',
    mechanic: '高血量精英凶兽，周期喷吐黑煞墨雾封印最近防御塔3秒使其无法攻击。宜多塔交叉火力或泼墨天降速斩。',
  },
  {
    id: 'boss_xiangliu',
    name: '相柳',
    subtitle: '九首蛇妖 · 关底首领',
    category: 'boss',
    imagePath: 'assets/sprites/boss_xiangliu.png',
    sealChar: '柳',
    accentHex: '#3B6E68',
    lore: '《山海经·海外北经》载：“共工之臣曰相柳氏，九首，以食于九山。相柳之所抵，厥为泽溪。”所过之处毒水横流。',
    mechanic: '免疫秒杀。游走沿途持续遗留毒墨路径，令踏入其中的后续异兽移速暴涨。需重火力集火与端砚强减速压制。',
  },
  {
    id: 'boss_xingtian',
    name: '刑天',
    subtitle: '无首战神 · 关底首领',
    category: 'boss',
    imagePath: 'assets/sprites/boss_xingtian.png',
    sealChar: '刑',
    accentHex: '#C83C2B',
    lore: '《山海经·海外西经》载：“刑天与帝至此争神，帝断其首，葬之常羊之山，乃以乳为目，以脐为口，操干戚以舞。”',
    mechanic: '天生50%高护甲且免疫秒杀。生命跌破50%时触发战神狂暴，移速提升且完全免疫击退。弱真伤、法伤与破甲流派。',
  },
  {
    id: 'boss_zhulong',
    name: '烛龙',
    subtitle: '瞑目司夜 · 终极神龙',
    category: 'boss',
    imagePath: 'assets/sprites/boss_zhulong.png',
    sealChar: '烛',
    accentHex: '#B68B4C',
    lore: '《山海经·大荒北经》载：“西北海之外，赤水之北，有章尾山。有神，人面蛇身而赤，直目正乘，其瞑乃晦，其视乃明。”',
    mechanic: '免疫秒杀与击退。每12秒瞑目入夜，令全图坠入暮色、随机封印防御塔并加速群兽；睁眼金光乍现时召唤灵兽助战。',
  },
  {
    id: 'boss_jiuwei_king',
    name: '九尾天狐',
    subtitle: '青丘幻主 · 关底首领',
    category: 'boss',
    imagePath: 'assets/sprites/boss_jiuwei_king.png',
    sealChar: '妖',
    accentHex: '#8E4A85',
    lore: '青丘九尾一脉千年修成之天狐妖主，九尾摇曳间幻境迭生，惑乱人神目力，令群塔难辨真身。',
    mechanic: '免疫秒杀，疾行迅捷。每10秒分化2具「幻影分身」沿路疾驰分摊防御塔火力，需借范围伤害与高攻速塔迅速清幻斩真。',
  },
  {
    id: 'boss_gonggong',
    name: '共工怒涛',
    subtitle: '撞山古神 · 关底首领',
    category: 'boss',
    imagePath: 'assets/sprites/boss_gonggong.png',
    sealChar: '涛',
    accentHex: '#32788E',
    lore: '《淮南子》与《山海经》俱载共工与颛顼争帝，怒触不周之山，天柱折、地维绝，天倾西北，洪水滔天。',
    mechanic: '免疫秒杀与强抗击退。周期掀起水墨怒涛，重创甚至击溃沿路剑客道兵，并令周围异兽乘浪疾行。',
  },
  {
    id: 'boss_yinglong',
    name: '玄渊应龙',
    subtitle: '太古雷龙 · 终卷主宰',
    category: 'boss',
    imagePath: 'assets/sprites/boss_yinglong.png',
    sealChar: '龙',
    accentHex: '#1E1D1B',
    lore: '《山海经·大荒东经》载：“大荒东北隅中，有山名曰凶犁土丘。应龙处南极，杀蚩尤与夸父，不得复上，故下数旱。”',
    mechanic: '终极太古神龙，极高血量且免疫秒杀与击退。周期降下雷墨风暴封印多座防御塔并召唤山海精锐，考验满配神祇阵势。',
  },
];

export const COMPENDIUM_DEITY_ENTRIES: CompendiumDeityEntry[] = [
  {
    id: 'brush_zhongkui',
    name: '钟馗',
    title: '镇鬼判官',
    baseTowerName: '狼毫笔 · 化灵',
    sealChar: '馗',
    accentHex: '#C83C2B',
    lore: '终南进士钟馗，铁面虬髯、正气凛然，执朱砂判官笔专司捉鬼驱邪，百魅见之俱散。',
    mechanic: '超高频朱笔飞剑，可习得【朱笔驱邪】周期齐射5道穿透破隐剑气，以及【镇鬼点睛】触发无视护甲判官暴击。',
  },
  {
    id: 'brush_ludongbin',
    name: '吕洞宾',
    title: '纯阳剑仙',
    baseTowerName: '狼毫笔 · 化灵',
    sealChar: '吕',
    accentHex: '#B68B4C',
    lore: '八仙之首纯阳祖师，背负纯阳宝剑云游四海，剑气纵横千里，一剑破万法。',
    mechanic: '超远射程重剑狙杀，可习得【纯阳破甲】削碎目标护甲并附加易伤，以及【御剑斩妖】直接秒杀低血非Boss异兽。',
  },
  {
    id: 'inkstone_mengpo',
    name: '孟婆',
    title: '忘川司汤',
    baseTowerName: '端砚池 · 化灵',
    sealChar: '孟',
    accentHex: '#3B4D52',
    lore: '幽冥奈何桥畔司掌忘川汤之古神，一勺清汤洗尽前尘旧忆，幽冥阴气化墨成阵。',
    mechanic: '强力群体减速与破隐，可习得【忘川蚀毒】持续造成无视护甲毒伤，以及【奈何招魂】将阵亡敌人化为墨傀拦路。',
  },
  {
    id: 'inkstone_aoguang',
    name: '东海龙王敖广',
    title: '沧溟龙王',
    baseTowerName: '端砚池 · 化灵',
    sealChar: '龙',
    accentHex: '#367588',
    lore: '四海龙王之首，司掌东海云雨波涛，龙吟起处墨浪翻涌，万顷沧溟尽归号令。',
    mechanic: '大范围湿墨迟滞与破隐，可习得【东海墨浪】转为高额真实伤害，以及【墨龙吞噬】周期秒杀精英或重创首领。',
  },
  {
    id: 'seal_lijing',
    name: '托塔天王李靖',
    title: '降魔天王',
    baseTowerName: '朱砂印 · 化灵',
    sealChar: '塔',
    accentHex: '#C83C2B',
    lore: '天庭降魔大元帅，手托七宝玲珑黄金塔，镇压群魔妖邪，威震三界。',
    mechanic: '超大范围重砸与长眩晕，可习得【宝塔真火】留下持续灼烧火阵，以及【天王镇压】大幅扩大眩晕范围与时长。',
  },
  {
    id: 'seal_yangjian',
    name: '二郎神杨戬',
    title: '显圣真君',
    baseTowerName: '朱砂印 · 化灵',
    sealChar: '戬',
    accentHex: '#B68B4C',
    lore: '灌江口清源妙道真君，额生慧目天眼能破世间一切虚妄，携哮天犬与草头神巡狩八方。',
    mechanic: '重击眩晕兼顾召唤与经济，可习得【哮天巡阵】常驻召唤哮天犬与天兵拦路，【天眼赏金】常驻破隐并大幅增加击杀墨韵。',
  },
  {
    id: 'fan_tieshan',
    name: '铁扇公主',
    title: '芭蕉罗刹',
    baseTowerName: '水墨扇 · 化灵',
    sealChar: '扇',
    accentHex: '#448A6F',
    lore: '翠云山芭蕉洞主，手持昆仑山后灵根所结芭蕉扇，一扇息火，二扇生风，三扇吹飞八万四千里。',
    mechanic: '强力扇形群体击退，可习得【芭蕉飓风】周期卷退整群敌军，以及【扇断飞翼】对毕方等飞行与疾速异兽造成毁灭重创。',
  },
  {
    id: 'fan_feilian',
    name: '风伯飞廉',
    title: '八风神君',
    baseTowerName: '水墨扇 · 化灵',
    sealChar: '风',
    accentHex: '#5E9E96',
    lore: '上古司风之神，《楚辞》赞其“前望舒使先驱兮，后飞廉使奔属”，御八方清风、缩地千里。',
    mechanic: '控场与攻速辅助兼备，可习得【缩地传风】概率将敌人传回后方路径，以及【风伯神佑】为射程内友塔提供巨额攻速光环。',
  },
  {
    id: 'guqin_nuwa',
    name: '女娲',
    title: '补天圣母',
    baseTowerName: '古琴台 · 化灵',
    sealChar: '娲',
    accentHex: '#B5648A',
    lore: '上古人文始祖，炼五色灵石以补苍天，抟黄土而造生灵，奏清音护佑苍生文脉不绝。',
    mechanic: '直线穿透音波与友塔攻击光环，可习得【五色补天音】附加真伤与破隐，以及【灵石护亭】周期为文心亭凝聚抵伤护盾。',
  },
  {
    id: 'guqin_fuxi',
    name: '伏羲',
    title: '八卦人皇',
    baseTowerName: '古琴台 · 化灵',
    sealChar: '羲',
    accentHex: '#B68B4C',
    lore: '太昊伏羲氏仰观象于天、俯察法于地，画先天八卦、制桐木瑶琴，开华夏易道礼乐之源。',
    mechanic: '顶级阵地核心，可习得【先天八卦阵】削减范围内敌人护甲并附加易伤，以及【乾坤琴韵】大幅强化友塔攻击与暴击率。',
  },
  {
    id: 'furnace_laojun',
    name: '太上老君',
    title: '太清道祖',
    baseTowerName: '八卦丹炉 · 化灵',
    sealChar: '道',
    accentHex: '#D96B27',
    lore: '兜率宫太清道德天尊，置八卦神炉以六丁神火炼九转金丹，三昧真火焚尽世间浊垢。',
    mechanic: '单体Boss终结者，持续聚焦射线越烧越痛，可习得【三昧真火】飙升至6倍无视护甲真伤，以及【兜率丹焰】溅射灼烧周围。',
  },
  {
    id: 'furnace_nezha',
    name: '哪吒',
    title: '三坛海会大神',
    baseTowerName: '八卦丹炉 · 化灵',
    sealChar: '吒',
    accentHex: '#D93B2B',
    lore: '陈塘关莲花化身少年战神，脚踏风火轮、手执乾坤圈与混天绫，嫉恶如仇、勇冠三军。',
    mechanic: '转为高速群伤控制塔，可习得【乾坤圈弹射】在至多8名敌军间弹射破甲，以及【混天绫缚】周期范围定身灼烧。',
  },
  {
    id: 'altar_wukong',
    name: '孙悟空',
    title: '齐天大圣',
    baseTowerName: '聚灵神坛 · 化灵',
    sealChar: '圣',
    accentHex: '#D89028',
    lore: '花果山美猴王齐天大圣，通晓七十二般地煞变化，拔毫毛吹仙气即化猴兵万千，挥如意金箍棒荡平妖氛。',
    mechanic: '常驻3名高血高攻金箍棒猴兵巡逻拦敌，可习得【身外化身】强化猴兵属性与棍风溅射，以及【大闹天宫】触发范围重击眩晕。',
  },
  {
    id: 'altar_houyi',
    name: '后羿',
    title: '射日神将',
    baseTowerName: '聚灵神坛 · 化灵',
    sealChar: '羿',
    accentHex: '#C84C28',
    lore: '尧时十日并出、焦禾稼杀草木，大羿弯彤弓射落九日，又诛凿齿、九婴、封豨等山海大妖，功垂千古。',
    mechanic: '全图级超远神箭手，专克飞行与首领，可习得【穿云射日】对飞行与Boss造成3.2倍无视护甲神伤，以及【九日连珠】全图齐射。',
  },
];

export const COMPENDIUM_BEAST_SET = new Set<EnemyType>(COMPENDIUM_BEAST_ENTRIES.map((e) => e.id));
export const COMPENDIUM_DEITY_SET = new Set<TowerBranchId>(COMPENDIUM_DEITY_ENTRIES.map((e) => e.id));
export const COMPENDIUM_TOTAL_COUNT =
  COMPENDIUM_BEAST_ENTRIES.length + COMPENDIUM_DEITY_ENTRIES.length;
export const COMPENDIUM_MILESTONE_STEP = 5;

export function getCompendiumBeastEntry(id: EnemyType): CompendiumBeastEntry | undefined {
  return COMPENDIUM_BEAST_ENTRIES.find((e) => e.id === id);
}

export function getCompendiumDeityEntry(id: TowerBranchId): CompendiumDeityEntry | undefined {
  return COMPENDIUM_DEITY_ENTRIES.find((e) => e.id === id);
}
