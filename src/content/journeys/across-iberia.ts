import type { Journey } from "./types";

const IBERIA_LANDMASS_PATH =
  "M 102 74 C 110 62 124 56 142 58 L 220 60 C 266 60 318 62 362 74 C 414 88 468 104 518 122 C 514 142 504 162 492 178 C 476 198 460 218 450 242 C 444 256 446 268 456 286 C 464 300 454 316 436 332 C 414 352 388 368 354 376 C 322 384 292 388 260 394 C 242 396 226 394 214 384 C 198 370 184 362 162 364 C 140 366 122 364 106 356 C 102 342 108 326 112 310 C 116 292 104 274 96 256 C 92 246 96 234 100 220 C 106 196 108 168 108 140 C 108 118 98 92 102 74 Z";

const PORTUGAL_BORDER_PATH =
  "M 114 124 C 134 128 154 130 170 134 C 178 156 178 182 174 206 C 170 228 162 248 166 268 C 172 288 184 304 182 326 C 180 340 176 352 174 362";

const ROUTE_CURVE_PATH = "M 104 248 Q 98 304 132 348 Q 192 384 256 380 Q 378 364 446 254";

export const ACROSS_IBERIA_JOURNEY: Journey = {
  slug: "across-iberia",
  status: "published",
  featured: true,
  region: {
    en: "Portugal & Spain",
    "zh-Hans": "葡萄牙与西班牙",
    "zh-Hant": "葡萄牙與西班牙",
  },
  duration: {
    en: "10–14 Days · Tailored Pace",
    "zh-Hans": "10–14 天 · 定制节奏",
    "zh-Hant": "10–14 天 · 訂製節奏",
  },
  season: {
    en: "Spring (incl. Las Fallas) & Autumn",
    "zh-Hans": "春季（含法雅节）与秋季",
    "zh-Hant": "春季（含法雅節）與秋季",
  },
  groupSize: {
    en: "Couples & Small Groups (2–12)",
    "zh-Hans": "挚友与私密小团（2–12 位）",
    "zh-Hant": "摯友與私謐小團（2–12 位）",
  },
  eyebrow: {
    en: "Signature Routes",
    "zh-Hans": "典藏路线",
    "zh-Hant": "典藏路線",
  },
  title: {
    en: "Across Iberia",
    "zh-Hans": "纵览伊比利亚",
    "zh-Hant": "縱覽伊比利",
  },
  subtitle: {
    en: "Four chapters from the Atlantic to the Mediterranean.",
    "zh-Hans": "从大西洋到地中海的四大篇章。",
    "zh-Hant": "從大西洋到地中海的四大篇章。",
  },
  summary: {
    en: "Every Albatross Society itinerary is privately composed—anchored by our four-chapter passage from Lisbon's Atlantic headlands to Valencia's Mediterranean shore.",
    "zh-Hans":
      "每一段 Albatross Society 行程皆为私人专属谱写——以跨越里斯本大西洋岬角至瓦伦西亚地中海畔的四大篇章为灵感蓝本。",
    "zh-Hant":
      "每一段 Albatross Society 行程皆為私人專屬譜寫——以橫跨里斯本大西洋岬角至瓦倫西亞地中海畔的四大篇章為靈感藍本。",
  },
  mapEyebrow: {
    en: "Across Iberia",
    "zh-Hans": "纵览伊比利亚",
    "zh-Hant": "縱覽伊比利",
  },
  mapHeading: {
    en: "Four chapters from the Atlantic to the Mediterranean.",
    "zh-Hans": "从大西洋到地中海的四大篇章。",
    "zh-Hant": "從大西洋到地中海的四大篇章。",
  },
  mapIntro: {
    en: "Follow a graceful arc across Portugal and southern Spain—linking windswept ocean dunes, sun-drenched southern valleys, and Valencia's timeless Mediterranean spirit.",
    "zh-Hans":
      "沿着葡萄牙与西班牙南部划出一道优雅弧线，串联海风轻拂的沙丘林克斯、阳光丰沛的南方山谷与瓦伦西亚历久弥新的地中海风情。",
    "zh-Hant":
      "沿著葡萄牙與西班牙南部劃出一道優雅弧線，串聯海風輕拂的沙丘林克斯、陽光豐沛的南方山谷與瓦倫西亞歷久彌新的地中海風情。",
  },
  metaTitle: {
    en: "Across Iberia",
    "zh-Hans": "纵览伊比利亚",
    "zh-Hant": "縱覽伊比利",
  },
  metaDescription: {
    en: "Explore our signature Iberian route from Lisbon and the Algarve to Sotogrande and Valencia, crafted for small circles who value rhythm, atmosphere, and place.",
    "zh-Hans":
      "从里斯本与阿尔加维启程，行至索托格兰德与瓦伦西亚，探索为私密小圈层量身谱写的伊比利亚高尔夫与人文路线。",
    "zh-Hant":
      "從里斯本與阿爾加維啟程，行至索托格蘭德與瓦倫西亞，探索為私謐小圈層悉心譜寫的伊比利高爾夫與人文路線。",
  },
  touristTypes: ["Golfers", "Cultural Travelers", "Luxury Travelers"],
  stops: [
    {
      id: "lisbon",
      number: {
        en: "01",
        "zh-Hans": "01",
        "zh-Hant": "01",
      },
      region: {
        en: "Portugal · Atlantic Coast",
        "zh-Hans": "葡萄牙 · 大西洋海岸",
        "zh-Hant": "葡萄牙 · 大西洋海岸",
      },
      title: {
        en: "Lisbon & Sintra",
        "zh-Hans": "里斯本与辛特拉",
        "zh-Hant": "里斯本與辛特拉",
      },
      summary: {
        en: "Begin where Atlantic breezes meet tiled facades and misty palace hills, easing into Iberian time with dramatic coastal links and old-world hospitality.",
        "zh-Hans":
          "在大西洋海风轻抚彩绘瓷砖立面与云雾缭绕的宫殿山峦之处启程，以壮阔的海岸球场与旧世界待客之道，步入从容的伊比利亚时光。",
        "zh-Hant":
          "在大西洋海風輕拂彩繪磁磚立面與雲霧繚繞的宮殿山巒之處啟程，以壯闊的海岸球場與舊世界款待之道，步入從容的伊比利時光。",
      },
      golf: {
        en: "Clifftop and pine-framed championship courses along the Sintra and Cascais coast.",
        "zh-Hans": "沿辛特拉与卡斯凯什海岸铺展的悬崖与松林锦标赛球场。",
        "zh-Hant": "沿辛特拉與卡斯凱什海岸鋪展的懸崖與松林錦標賽球場。",
      },
      culture: {
        en: "Private architectural walks through Alfama, Fado evenings, and Michelin-starred Atlantic seafood.",
        "zh-Hans": "阿尔法玛老城私人建筑漫步、法朵之夜与米其林星级大西洋海味。",
        "zh-Hant": "阿爾法瑪老城私人建築漫步、法朵之夜與米其林星級大西洋海味。",
      },
      stay: {
        en: "Restored historic palaces and serene hillside sanctuaries above the Tagus.",
        "zh-Hans": "焕新修缮的历史宫殿酒店，以及俯瞰塔霍河的静谧山居府邸。",
        "zh-Hant": "煥新修繕的歷史宮殿旅宿，以及俯瞰塔霍河的靜謐山居宅邸。",
      },
    },
    {
      id: "algarve",
      number: {
        en: "02",
        "zh-Hans": "02",
        "zh-Hant": "02",
      },
      region: {
        en: "Portugal · Comporta & South",
        "zh-Hans": "葡萄牙 · 孔波尔塔与南部海岸",
        "zh-Hant": "葡萄牙 · 孔波爾塔與南部海岸",
      },
      title: {
        en: "Comporta & the Algarve",
        "zh-Hans": "孔波尔塔与阿尔加维",
        "zh-Hant": "孔波爾塔與阿爾加維",
      },
      summary: {
        en: "Drift south through rice paddies, silver-sand dunes, and golden limestone coves where golf feels sculpted directly from wild coastal terrain.",
        "zh-Hans":
          "一路向南穿越稻田、银白沙丘与金色石灰岩海湾，在仿佛由原始海岸地貌自然雕琢而成的球道间自在挥杆。",
        "zh-Hant":
          "一路向南穿越稻田、銀白沙丘與金色石灰岩海灣，在彷彿由原始海岸地貌自然雕琢而成的球道間自在揮桿。",
      },
      golf: {
        en: "Pure sandy links among Comporta's umbrella pines and acclaimed cliffside tracks in the eastern Algarve.",
        "zh-Hans": "藏身孔波尔塔伞松林间的纯粹沙丘林克斯，以及东阿尔加维备受赞誉的悬崖球场。",
        "zh-Hant": "隱身孔波爾塔傘松林間的純粹沙丘林克斯，以及東阿爾加維備受讚譽的懸崖球場。",
      },
      culture: {
        en: "Private boat charters along the Ria Formosa, estate olive oil tastings, and barefoot beach dining.",
        "zh-Hans": "里亚福尔莫萨私人游艇巡航、庄园橄榄油品鉴与赤足海滩午宴。",
        "zh-Hant": "里亞福爾莫薩私人遊艇巡航、莊園橄欖油品嚐與赤足海灘午宴。",
      },
      stay: {
        en: "Design-forward dune retreats and secluded coastal estates framed by pine forests.",
        "zh-Hans": "兼具建筑美学的沙丘隐世居所，以及松林环绕的私密海滨庄园。",
        "zh-Hant": "兼具建築美學的沙丘隱世旅宿，以及松林環繞的私謐海濱莊園。",
      },
    },
    {
      id: "andalusia",
      number: {
        en: "03",
        "zh-Hans": "03",
        "zh-Hant": "03",
      },
      region: {
        en: "Spain · Southern Heritage",
        "zh-Hans": "西班牙 · 南方传奇",
        "zh-Hant": "西班牙 · 南方傳奇",
      },
      title: {
        en: "Sotogrande & Andalusia",
        "zh-Hans": "索托格兰德与安达卢西亚",
        "zh-Hant": "索托格蘭德與安達盧西亞",
      },
      summary: {
        en: "Cross into southern Spain's grand golf heartland, where cork-oak valleys meet whitewashed mountain towns and centuries of Moorish and sherry-country artistry.",
        "zh-Hans":
          "步入西班牙南部的高尔夫殿堂，栓皮栎林覆盖的山谷与白色山城相望，摩尔遗韵与雪莉酒乡的百年匠心在此交汇。",
        "zh-Hant":
          "步入西班牙南部的高爾夫殿堂，栓皮櫟林覆蓋的山谷與白色山城相望，摩爾遺韻與雪莉酒鄉的百年匠心在此交匯。",
      },
      golf: {
        en: "Iconic tournament-pedigree fairways in Sotogrande and Valderrama's storied cork-oak landscape.",
        "zh-Hans": "索托格兰德与瓦尔德拉马极具赛事底蕴的栓皮栎林传奇球道。",
        "zh-Hant": "索托格蘭德與瓦爾德拉馬極具賽事底蘊的栓皮櫟林傳奇球道。",
      },
      culture: {
        en: "Private bodega visits in Jerez, equestrian heritage, and intimate Andalusian courtyard dinners.",
        "zh-Hans": "赫雷斯私人酒庄探访、安达卢西亚马术文化与幽静庭院私宴。",
        "zh-Hant": "赫雷斯私人酒莊探訪、安達盧西亞馬術文化與幽靜庭院私宴。",
      },
      stay: {
        en: "Hacienda-style hideaways and tranquil fincas tucked into the hills above the Strait of Gibraltar.",
        "zh-Hans": "隐逸于直布罗陀海峡上方丘陵间的庄园式隐居酒店与静谧农庄宅邸。",
        "zh-Hant": "隱逸於直布羅陀海峽上方丘陵間的莊園式隱居旅宿與靜謐農莊宅邸。",
      },
    },
    {
      id: "valencia",
      number: {
        en: "04",
        "zh-Hans": "04",
        "zh-Hant": "04",
      },
      region: {
        en: "Spain · Mediterranean Finale",
        "zh-Hans": "西班牙 · 地中海终章",
        "zh-Hant": "西班牙 · 地中海終章",
      },
      title: {
        en: "Valencia & Las Fallas",
        "zh-Hans": "瓦伦西亚与法雅节",
        "zh-Hant": "瓦倫西亞與法雅節",
      },
      summary: {
        en: "Conclude on the luminous Mediterranean shore—a city of modernist markets, coastal pine forests, citrus groves, and the extraordinary seasonal spectacle of Las Fallas.",
        "zh-Hans":
          "于明媚的地中海畔收官——现代主义市集、海岸松林与柑橘果园在此相映，更有三月法雅节震撼人心的季节盛典。",
        "zh-Hant":
          "於明媚的地中海畔收官——現代主義市集、海岸松林與柑橘果園在此相映，更有三月法雅節令人屏息的季節盛典。",
      },
      golf: {
        en: "Classic Mediterranean links tucked between dunes and sea pines along the Albufera coast.",
        "zh-Hans": "依偎在阿尔布费拉海岸沙丘与海松之间的经典地中海林克斯球场。",
        "zh-Hant": "依偎在阿爾布費拉海岸沙丘與海松之間的經典地中海林克斯球場。",
      },
      culture: {
        en: "Private access to Las Fallas artisans and balcony views in March, paired with avant-garde Valencian gastronomy.",
        "zh-Hans": "三月私享法雅节艺术工坊探访与观礼露台席位，搭配先锋瓦伦西亚星级美馔。",
        "zh-Hant": "三月私享法雅節藝術工坊探訪與觀禮露台席次，搭配前衛瓦倫西亞星級美饌。",
      },
      stay: {
        en: "Refined historic townhouses and serene Mediterranean estates steps from the sea.",
        "zh-Hans": "格调雅致的历史城中宅邸，以及距海仅数步之遥的地中海静谧庄园。",
        "zh-Hant": "格調雅緻的歷史城中宅邸，以及距海僅數步之遙的地中海靜謐莊園。",
      },
    },
  ],
  inclusions: [
    {
      id: "access",
      title: {
        en: "Preferred Golf Access",
        "zh-Hans": "名门球会优先礼遇",
        "zh-Hant": "名門球會優先禮遇",
      },
      body: {
        en: "Guaranteed prime tee times across Iberia's finest links and parkland clubs, coordinated with private transfers and seamless club handling.",
        "zh-Hans":
          "甄选锁定伊比利亚顶级海岸林克斯与锦标赛球会黄金开球时段，全程配套专车接驳与无忧球包礼宾服务。",
        "zh-Hant":
          "甄選鎖定伊比利頂級海岸林克斯與錦標賽球會黃金開球時段，全程配套專車接駁與無憂球具禮賓服務。",
      },
    },
    {
      id: "parallel",
      title: {
        en: "Parallel Companion Experiences",
        "zh-Hans": "伴侣平行专属日程",
        "zh-Hant": "旅伴平行專屬日程",
      },
      body: {
        en: "Dedicated cultural, culinary, and wellness programs crafted with equal care so non-golfing partners enjoy every morning to the fullest.",
        "zh-Hans": "以同等匠心打造人文、美食与身心疗愈体验，令不打球的同行伴侣同样尽享每一段晨光。",
        "zh-Hant": "以同等匠心打造人文、美食與身心療癒體驗，令不打球的同行旅伴同樣盡享每一段晨光。",
      },
    },
    {
      id: "stays",
      title: {
        en: "Handpicked Estates & Tables",
        "zh-Hans": "精品庄园与星级席位",
        "zh-Hant": "精品莊園與星級席次",
      },
      body: {
        en: "Boutique palaces, coastal sanctuaries, and confirmed reservations at Michelin-starred dining rooms and private estate cellars.",
        "zh-Hans": "甄选历史宫殿与海岸隐居酒店，并提前妥善安排米其林星级餐厅与私人酒庄的专属席位。",
        "zh-Hant": "甄選歷史宮殿與海岸隱居旅宿，並提前妥善安排米其林星級餐廳與私人酒莊的專屬席次。",
      },
    },
    {
      id: "transfers",
      title: {
        en: "Effortless Chauffeur & Aviation",
        "zh-Hans": "从容专车与私人航程",
        "zh-Hant": "從容專車與私人航程",
      },
      body: {
        en: "Private chauffeured vehicles, scenic coastal drives, and optional private aviation connections between Portugal and Spain.",
        "zh-Hans":
          "全程私享专车与海岸景观驾乘体验，并可按需无缝衔接葡萄牙与西班牙之间的私人包机航段。",
        "zh-Hant":
          "全程私享專車與海岸景觀駕乘體驗，並可依需求無縫銜接葡萄牙與西班牙之間的私人包機航段。",
      },
    },
  ],
  map: {
    viewBox: "0 0 600 460",
    landmassPath: IBERIA_LANDMASS_PATH,
    islandPaths: [
      "M 520 238 C 530 232 542 236 544 246 C 542 254 530 256 520 250 Z",
      "M 494 270 C 500 266 508 270 506 278 C 502 282 494 278 494 270 Z",
    ],
    borderPaths: [PORTUGAL_BORDER_PATH],
    coordinateLabels: [
      { x: 32, y: 88, text: "42°N" },
      { x: 32, y: 272, text: "39°N" },
      { x: 32, y: 364, text: "37°N" },
      { x: 568, y: 428, text: "0°E", anchor: "end" },
    ],
    routeCurvePath: ROUTE_CURVE_PATH,
    routeLength: 100,
    stops: [
      {
        stopId: "lisbon",
        x: 104,
        y: 248,
        labelX: 124,
        labelY: 244,
        labelAnchor: "start",
        progress: 0,
      },
      {
        stopId: "algarve",
        x: 132,
        y: 348,
        labelX: 132,
        labelY: 382,
        labelAnchor: "middle",
        progress: 23,
      },
      {
        stopId: "andalusia",
        x: 256,
        y: 380,
        labelX: 274,
        labelY: 418,
        labelAnchor: "middle",
        progress: 51,
      },
      {
        stopId: "valencia",
        x: 446,
        y: 254,
        labelX: 428,
        labelY: 240,
        labelAnchor: "end",
        progress: 100,
      },
    ],
    ariaLabel: {
      en: "Iberian journey route across four regions",
      "zh-Hans": "跨越伊比利亚半岛四大区域的旅程路线",
      "zh-Hant": "橫跨伊比利半島四大區域的旅程路線",
    },
  },
};
