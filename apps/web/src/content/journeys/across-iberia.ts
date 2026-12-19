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
    "zh-Hans": "10–14 天 · 自由调整节奏",
    "zh-Hant": "10–14 天 · 自由調整節奏",
  },
  season: {
    en: "Spring (incl. Las Fallas) & Autumn",
    "zh-Hans": "春季（含三月法雅节）与秋季",
    "zh-Hant": "春季（含三月法雅節）與秋季",
  },
  groupSize: {
    en: "Couples & Small Groups (2–12)",
    "zh-Hans": "伴侣、家人与好友小团（2–12 位）",
    "zh-Hant": "伴侶、家人與好友小團（2–12 位）",
  },
  eyebrow: {
    en: "Signature Routes",
    "zh-Hans": "经典路线",
    "zh-Hant": "經典路線",
  },
  title: {
    en: "Across Iberia",
    "zh-Hans": "漫游伊比利亚",
    "zh-Hant": "漫遊伊比利",
  },
  subtitle: {
    en: "Four chapters from the Atlantic to the Mediterranean.",
    "zh-Hans": "从大西洋到地中海的四段风景。",
    "zh-Hant": "從大西洋到地中海的四段風景。",
  },
  summary: {
    en: "Every Albatross Society itinerary is privately composed—anchored by our four-chapter passage from Lisbon's Atlantic headlands to Valencia's Mediterranean shore.",
    "zh-Hans":
      "每一趟 Albatross Society 行程都为您私人定制——以从里斯本大西洋岸到瓦伦西亚地中海畔的四段路线为灵感，再按您的喜好细细调整。",
    "zh-Hant":
      "每一趟 Albatross Society 行程都為您私人訂製——以從里斯本大西洋岸到瓦倫西亞地中海畔的四段路線為靈感，再依您的喜好細細調整。",
  },
  mapEyebrow: {
    en: "Across Iberia",
    "zh-Hans": "漫游伊比利亚",
    "zh-Hant": "漫遊伊比利",
  },
  mapHeading: {
    en: "Four chapters from the Atlantic to the Mediterranean.",
    "zh-Hans": "从大西洋到地中海的四段风景。",
    "zh-Hant": "從大西洋到地中海的四段風景。",
  },
  mapIntro: {
    en: "Follow a graceful arc across Portugal and southern Spain—linking windswept ocean dunes, sun-drenched southern valleys, and Valencia's timeless Mediterranean spirit.",
    "zh-Hans":
      "一路穿过葡萄牙与西班牙南部，从海风吹拂的沙丘球场、阳光灿烂的南方山谷，一直走到热情又松弛的瓦伦西亚海岸。",
    "zh-Hant":
      "一路穿過葡萄牙與西班牙南部，從海風吹拂的沙丘球場、陽光充沛的南方山谷，一直走到熱情又自在的瓦倫西亞海岸。",
  },
  metaTitle: {
    en: "Across Iberia",
    "zh-Hans": "漫游伊比利亚",
    "zh-Hant": "漫遊伊比利",
  },
  metaDescription: {
    en: "Explore our signature Iberian route from Lisbon and the Algarve to Sotogrande and Valencia, crafted for small circles who value rhythm, atmosphere, and place.",
    "zh-Hans":
      "从里斯本与阿尔加维出发，一路走到索托格兰德与瓦伦西亚，为私密小圈子量身打造的伊比利亚高尔夫与人文路线。",
    "zh-Hant":
      "從里斯本與阿爾加維出發，一路走到索托格蘭德與瓦倫西亞，為私密小圈子量身打造的伊比利高爾夫與人文路線。",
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
          "从大西洋海风吹拂的彩砖老城与云雾缭绕的辛特拉山丘开始。先打几场视野开阔的海岸球场，感受老派而温暖的待客之道，慢慢切入伊比利亚的节奏。",
        "zh-Hant":
          "從大西洋海風吹拂的彩磚老城與雲霧繚繞的辛特拉山丘開始。先打幾場視野開闊的海岸球場，感受老派而溫暖的歐陸待客之道，慢慢切入伊比利的節奏。",
      },
      golf: {
        en: "Clifftop and pine-framed championship courses along the Sintra and Cascais coast.",
        "zh-Hans": "沿着辛特拉与卡斯凯什海岸延展的悬崖与松林锦标赛球场。",
        "zh-Hant": "沿著辛特拉與卡斯凱什海岸延展的懸崖與松林錦標賽球場。",
      },
      culture: {
        en: "Private architectural walks through Alfama, Fado evenings, and Michelin-starred Atlantic seafood.",
        "zh-Hans": "阿尔法玛老城私人建筑漫步、法朵音乐之夜，还有米其林星级大西洋海鲜。",
        "zh-Hant": "阿爾法瑪老城私人建築漫步、法朵音樂之夜，還有米其林星級大西洋海鮮。",
      },
      stay: {
        en: "Restored historic palaces and serene hillside sanctuaries above the Tagus.",
        "zh-Hans": "用心修复的历史宫殿酒店，以及俯瞰塔霍河的静谧山居府邸。",
        "zh-Hant": "用心修復的歷史宮殿旅宿，以及俯瞰塔霍河的靜謐山居宅邸。",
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
          "一路向南，经过稻田、细软的白沙丘和金色石灰岩海湾。这里的球场仿佛顺着海岸地形自然长出来一样，打起来格外自在。",
        "zh-Hant":
          "一路向南，經過稻田、細軟的白沙丘與金色石灰岩海灣。這裡的球場彷彿順著海岸地形自然長出來一樣，打起來格外自在。",
      },
      golf: {
        en: "Pure sandy links among Comporta's umbrella pines and acclaimed cliffside tracks in the eastern Algarve.",
        "zh-Hans": "藏在孔波尔塔伞松林里的纯粹沙丘林克斯，以及东阿尔加维口碑极佳的悬崖球场。",
        "zh-Hant": "藏在孔波爾塔傘松林裡的純粹沙丘林克斯，以及東阿爾加維口碑極佳的懸崖球場。",
      },
      culture: {
        en: "Private boat charters along the Ria Formosa, estate olive oil tastings, and barefoot beach dining.",
        "zh-Hans": "在里亚福尔莫萨包船出海、去庄园品尝初榨橄榄油，再赤脚吃一顿海滩午餐。",
        "zh-Hant": "在里亞福爾莫薩包船出海、去莊園品嚐初榨橄欖油，再赤腳吃一頓海灘午餐。",
      },
      stay: {
        en: "Design-forward dune retreats and secluded coastal estates framed by pine forests.",
        "zh-Hans": "设计感十足的沙丘隐世酒店，以及被松林环抱的私密海滨庄园。",
        "zh-Hant": "設計感十足的沙丘隱世旅宿，以及被松林環抱的私密海濱莊園。",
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
        "zh-Hans": "西班牙 · 南方风情",
        "zh-Hant": "西班牙 · 南方風情",
      },
      title: {
        en: "Sotogrande & Andalusia",
        "zh-Hans": "索托格兰德与安达卢西亚",
        "zh-Hant": "索托格蘭德與安達盧西亞",
      },
      summary: {
        en: "Cross into southern Spain's grand golf heartland, where cork-oak valleys meet whitewashed mountain towns and centuries of Moorish and sherry-country artistry.",
        "zh-Hans":
          "来到西班牙南部经典的高尔夫腹地。栓皮栎树林覆盖的山谷旁是洁白的山城，摩尔文化遗迹与雪莉酒乡的百年手艺在这里自然交汇。",
        "zh-Hant":
          "來到西班牙南部經典的高爾夫腹地。栓皮櫟樹林覆蓋的山谷旁是潔白的山城，摩爾文化遺跡與雪莉酒鄉的百年手藝在這裡自然交會。",
      },
      golf: {
        en: "Iconic tournament-pedigree fairways in Sotogrande and Valderrama's storied cork-oak landscape.",
        "zh-Hans": "索托格兰德与瓦尔德拉马极具大赛底蕴的栓皮栎林经典球道。",
        "zh-Hant": "索托格蘭德與瓦爾德拉馬極具大賽底蘊的栓皮櫟林經典球道。",
      },
      culture: {
        en: "Private bodega visits in Jerez, equestrian heritage, and intimate Andalusian courtyard dinners.",
        "zh-Hans": "走进赫雷斯的私人酒庄、欣赏安达卢西亚马术，晚上在静谧的庭院里享用地道私宴。",
        "zh-Hant": "走進赫雷斯的私人酒莊、欣賞安達盧西亞馬術，晚上在靜謐的庭院裡享用道地私宴。",
      },
      stay: {
        en: "Hacienda-style hideaways and tranquil fincas tucked into the hills above the Strait of Gibraltar.",
        "zh-Hans": "藏在直布罗陀海峡上方山丘间的庄园酒店与清幽农庄宅邸。",
        "zh-Hant": "藏在直布羅陀海峽上方山丘間的莊園旅宿與清幽農莊宅邸。",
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
          "旅程的最后一站落在明媚的地中海边——这里有漂亮的现代主义市集、海岸松林和柑橘果园，如果在三月造访，还能遇上热闹非凡的法雅节。",
        "zh-Hant":
          "旅程的最後一站落在明媚的地中海邊——這裡有迷人的現代主義市集、海岸松林與柑橘果園，如果在三月造訪，還能遇上熱鬧非凡的法雅節。",
      },
      golf: {
        en: "Classic Mediterranean links tucked between dunes and sea pines along the Albufera coast.",
        "zh-Hans": "坐落在阿尔布费拉海岸沙丘与海松之间的经典地中海林克斯球场。",
        "zh-Hant": "坐落在阿爾布費拉海岸沙丘與海松之間的經典地中海林克斯球場。",
      },
      culture: {
        en: "Private access to Las Fallas artisans and balcony views in March, paired with avant-garde Valencian gastronomy.",
        "zh-Hans": "三月可安排探访法雅节工坊、在私人阳台观礼，再尝尝瓦伦西亚先锋主厨的创意菜。",
        "zh-Hant": "三月可安排探訪法雅節工坊、在私人陽台觀禮，再品嚐瓦倫西亞前衛主廚的創意料理。",
      },
      stay: {
        en: "Refined historic townhouses and serene Mediterranean estates steps from the sea.",
        "zh-Hans": "格调优雅的历史城中宅邸，以及离海边只有几步之遥的地中海静谧庄园。",
        "zh-Hant": "格調優雅的歷史城中宅邸，以及離海邊只有幾步之遙的地中海靜謐莊園。",
      },
    },
  ],
  inclusions: [
    {
      id: "access",
      title: {
        en: "Preferred Golf Access",
        "zh-Hans": "名门球会优先预订",
        "zh-Hant": "名門球會優先預訂",
      },
      body: {
        en: "Guaranteed prime tee times across Iberia's finest links and parkland clubs, coordinated with private transfers and seamless club handling.",
        "zh-Hans":
          "为您锁定伊比利亚顶尖海岸林克斯与锦标赛球会的理想开球时间，全程专车接送，球包也由专人打理，省心又顺畅。",
        "zh-Hant":
          "為您鎖定伊比利頂尖海岸林克斯與錦標賽球會的理想開球時段，全程專車接送，球具也由專人打理，省心又順暢。",
      },
    },
    {
      id: "parallel",
      title: {
        en: "Parallel Companion Experiences",
        "zh-Hans": "不打球伴侣的专属行程",
        "zh-Hant": "不打球旅伴的專屬行程",
      },
      body: {
        en: "Dedicated cultural, culinary, and wellness programs crafted with equal care so non-golfing partners enjoy every morning to the fullest.",
        "zh-Hans":
          "同样用心安排当地人文、美食与海边疗愈体验，让不打球的伴侣在每个上午都过得一样充实开心。",
        "zh-Hant":
          "同樣用心安排在地人文、美食與海邊療癒體驗，讓不打球的旅伴在每個上午都過得一樣充實開心。",
      },
    },
    {
      id: "stays",
      title: {
        en: "Handpicked Estates & Tables",
        "zh-Hans": "精选庄园酒店与好餐厅",
        "zh-Hant": "精選莊園旅宿與好餐廳",
      },
      body: {
        en: "Boutique palaces, coastal sanctuaries, and confirmed reservations at Michelin-starred dining rooms and private estate cellars.",
        "zh-Hans":
          "住进有故事的历史宫殿与海岸隐居酒店，米其林餐厅和私人酒庄的座位也都会提前替您订妥。",
        "zh-Hant":
          "住進有故事的歷史宮殿與海岸隱居旅宿，米其林餐廳和私人酒莊的座位也都會提前替您訂妥。",
      },
    },
    {
      id: "transfers",
      title: {
        en: "Effortless Chauffeur & Aviation",
        "zh-Hans": "专车接送与私人包机",
        "zh-Hant": "專車接送與私人包機",
      },
      body: {
        en: "Private chauffeured vehicles, scenic coastal drives, and optional private aviation connections between Portugal and Spain.",
        "zh-Hans":
          "全程私享专车与风景优美的海岸路线，如果希望节省路途时间，也可以无缝衔接葡萄牙与西班牙之间的私人包机。",
        "zh-Hant":
          "全程私享專車與風景優美的海岸路線，若希望節省路途時間，也能無縫銜接葡萄牙與西班牙之間的私人包機。",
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
