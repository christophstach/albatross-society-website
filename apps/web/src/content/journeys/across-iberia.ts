import type { Journey } from "./types";

const IBERIA_LANDMASS_PATH =
  "M 118 58 L 146 50 L 178 55 L 222 52 L 274 56 L 326 58 L 368 62 L 392 64 L 426 78 L 464 90 L 504 102 L 548 114 L 552 126 L 534 146 L 516 164 L 494 176 L 478 190 L 468 214 L 456 236 L 446 254 L 462 278 L 454 298 L 434 322 L 408 338 L 382 360 L 344 364 L 306 364 L 274 374 L 254 388 L 236 382 L 216 366 L 194 352 L 178 344 L 154 352 L 128 352 L 109 350 L 114 334 L 116 314 L 112 292 L 118 282 L 106 270 L 94 256 L 104 248 L 96 236 L 104 214 L 114 190 L 120 156 L 113 122 L 112 100 L 99 78 Z";

const PORTUGAL_BORDER_PATH =
  "M 113 122 L 144 122 L 164 120 L 202 118 L 200 144 L 184 184 L 176 224 L 180 260 L 170 294 L 178 344";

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
    en: "10–14 Days · 3–4 Nights per Base",
    "zh-Hans": "10–14 天 · 每站三至四晚",
    "zh-Hant": "10–14 天 · 每站三至四晚",
  },
  season: {
    en: "March–May (incl. Las Fallas) & Sept–Nov",
    "zh-Hans": "3–5 月（含法雅节）与 9–11 月",
    "zh-Hant": "3–5 月（含法雅節）與 9–11 月",
  },
  groupSize: {
    en: "2–12 Guests, Private Only",
    "zh-Hans": "2–12 位，全程独立成行",
    "zh-Hant": "2–12 位，全程獨立成行",
  },
  eyebrow: {
    en: "Featured Journey",
    "zh-Hans": "精选旅程",
    "zh-Hant": "精選旅程",
  },
  title: {
    en: "Across Iberia",
    "zh-Hans": "漫游伊比利亚",
    "zh-Hant": "漫遊伊比利",
  },
  subtitle: {
    en: "Four stops from the Atlantic to the Mediterranean.",
    "zh-Hans": "从大西洋到地中海的四站路线。",
    "zh-Hant": "從大西洋到地中海的四站路線。",
  },
  summary: {
    en: "Four coastal bases across Portugal and Spain, linking Oitavos Dunes, Dunas Comporta, Valderrama, and El Saler at an unhurried pace of three to four nights per stop.",
    "zh-Hans":
      "跨越葡萄牙与西班牙的四处海岸驻地，以每站三至四晚的从容节奏，串起 Oitavos Dunes、Dunas Comporta、Valderrama 与 El Saler。",
    "zh-Hant":
      "跨越葡萄牙與西班牙的四處海岸駐地，以每站三至四晚的從容節奏，串聯 Oitavos Dunes、Dunas Comporta、Valderrama 與 El Saler。",
  },
  mapEyebrow: {
    en: "Across Iberia",
    "zh-Hans": "漫游伊比利亚",
    "zh-Hant": "漫遊伊比利",
  },
  mapHeading: {
    en: "Lisbon to Valencia in 4 Stops",
    "zh-Hans": "四站走完里斯本到瓦伦西亚。",
    "zh-Hant": "四站走完里斯本到瓦倫西亞。",
  },
  mapIntro: {
    en: "Select a stop to see the courses, stays, and local tables along our 10-to-14-day Iberian route.",
    "zh-Hans": "点选任意一站，查看这条 10 至 14 天伊比利亚路线沿途的球场、住处与餐桌。",
    "zh-Hant": "點選任意一站，查看這條 10 至 14 天伊比利路線沿途的球場、旅宿與餐桌。",
  },
  metaTitle: {
    en: "Across Iberia",
    "zh-Hans": "漫游伊比利亚",
    "zh-Hant": "漫遊伊比利",
  },
  metaDescription: {
    en: "Private 10–14 day golf route from Lisbon and Comporta to Sotogrande and Valencia, pairing Oitavos Dunes, Dunas Comporta, Valderrama, and El Saler.",
    "zh-Hans":
      "从里斯本与孔波尔塔一路走到索托格兰德与瓦伦西亚的 10–14 天私人高尔夫路线，串起 Oitavos Dunes、Dunas Comporta、Valderrama 与 El Saler。",
    "zh-Hant":
      "從里斯本與孔波爾塔一路走到索托格蘭德與瓦倫西亞的 10–14 天私人高爾夫路線，串聯 Oitavos Dunes、Dunas Comporta、Valderrama 與 El Saler。",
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
        en: "Start where the Tagus meets the Atlantic. Spend 3 nights split between coastal links at Cascais and Lisbon’s tiled hills, shaking off jet lag without rushing south.",
        "zh-Hans":
          "从塔霍河注入大西洋的地方出发。在卡斯凯什海滨球场与里斯本彩砖山城之间住上三晚，慢慢倒完时差，不急着南下。",
        "zh-Hant":
          "從塔霍河注入大西洋的地方出發。在卡斯凱什海濱球場與里斯本彩磚山城之間住上三晚，慢慢調完時差，不急著南下。",
      },
      golf: {
        en: "Oitavos Dunes along the Atlantic cliffs and Penha Longa in the Sintra foothills.",
        "zh-Hans": "直面大西洋悬崖的 Oitavos Dunes，以及辛特拉山麓的 Penha Longa。",
        "zh-Hant": "直面大西洋懸崖的 Oitavos Dunes，以及辛特拉山麓的 Penha Longa。",
      },
      culture: {
        en: "Private architectural walks in Alfama, small Fado rooms, and grilled turbot in Cascais.",
        "zh-Hans": "阿尔法玛私人建筑步行导览、小体量法朵现场与卡斯凯什炭烤多宝鱼。",
        "zh-Hant": "阿爾法瑪私人建築步行導覽、小體量法朵現場與卡斯凱什炭烤多寶魚。",
      },
      stay: {
        en: "Restored Lisbon townhouses and quiet hillside properties in Sintra.",
        "zh-Hans": "修复考究的里斯本历史宅邸与辛特拉山间小酒店。",
        "zh-Hant": "修復考究的里斯本歷史宅邸與辛特拉山間小旅宿。",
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
        "zh-Hans": "葡萄牙 · 孔波尔塔与南部",
        "zh-Hant": "葡萄牙 · 孔波爾塔與南部",
      },
      title: {
        en: "Comporta & the Algarve",
        "zh-Hans": "孔波尔塔与阿尔加维",
        "zh-Hant": "孔波爾塔與阿爾加維",
      },
      summary: {
        en: "Head south past rice paddies and umbrella pines to Comporta’s sandy links, then continue to the eastern Algarve where the coastline turns to limestone coves and barrier islands.",
        "zh-Hans":
          "一路向南穿过稻田与伞松林，先打孔波尔塔的纯粹沙丘林克斯，再前往东阿尔加维的石灰岩海湾与沙洲泻湖。",
        "zh-Hant":
          "一路向南穿過稻田與傘松林，先打孔波爾塔的純粹沙丘林克斯，再前往東阿爾加維的石灰岩海灣與沙洲瀉湖。",
      },
      golf: {
        en: "Dunas Comporta’s natural sand links and Monte Rei in the eastern Algarve hills.",
        "zh-Hans": "伞松沙丘间的 Dunas Comporta，以及东阿尔加维山谷中的 Monte Rei。",
        "zh-Hant": "傘松沙丘間的 Dunas Comporta，以及東阿爾加維山谷中的 Monte Rei。",
      },
      culture: {
        en: "Boat crossings through the Ria Formosa, Alentejo olive mill tastings, and barefoot beach lunches.",
        "zh-Hans": "乘船游览里亚福尔莫萨泻湖、探访阿连特茹橄榄油磨坊与海滩赤脚午餐。",
        "zh-Hant": "乘船遊覽里亞福爾莫薩瀉湖、探訪阿連特茹橄欖油磨坊與海灘赤腳午餐。",
      },
      stay: {
        en: "Low-slung pine-forest villas in Comporta and small coastal quintas.",
        "zh-Hans": "孔波尔塔松林沙丘别墅与东阿尔加维小型庄园。",
        "zh-Hant": "孔波爾塔松林沙丘別墅與東阿爾加維小型莊園。",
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
        en: "Spain · Andalusia",
        "zh-Hans": "西班牙 · 安达卢西亚",
        "zh-Hant": "西班牙 · 安達盧西亞",
      },
      title: {
        en: "Sotogrande & Andalusia",
        "zh-Hans": "索托格兰德与安达卢西亚",
        "zh-Hant": "索托格蘭德與安達盧西亞",
      },
      summary: {
        en: "Cross the border into Spain’s premier championship golf pocket. Play early under mature cork oaks, then drive inland to whitewashed hill towns and family sherry cellars.",
        "zh-Hans":
          "跨过边境进入西班牙大赛底蕴最深厚的高尔夫腹地。清晨在百年栓皮栎树下开球，午后驱车进山，拜访白色山城与家族雪莉酒庄。",
        "zh-Hant":
          "跨過邊境進入西班牙大賽底蘊最深厚的高爾夫腹地。清晨在百年栓皮櫟樹下開球，午後驅車進山，拜訪白色山城與家族雪莉酒莊。",
      },
      golf: {
        en: "Real Club Valderrama, Real Club de Golf Sotogrande, and Finca Cortesin.",
        "zh-Hans": "Real Club Valderrama、Real Club de Golf Sotogrande 与 Finca Cortesin。",
        "zh-Hant": "Real Club Valderrama、Real Club de Golf Sotogrande 與 Finca Cortesin。",
      },
      culture: {
        en: "Private cask tastings in Jerez bodegas, hill-town walks in Casares, and late courtyard dinners.",
        "zh-Hans": "赫雷斯家族酒窖桶边品鉴、卡萨雷斯白色山城漫步与庭院晚宴。",
        "zh-Hant": "赫雷斯家族酒窖桶邊品飲、卡薩雷斯白色山城漫步與庭院晚宴。",
      },
      stay: {
        en: "Andalusian cortijos and small hillside fincas overlooking the Strait of Gibraltar.",
        "zh-Hans": "俯瞰直布罗陀海峡的安达卢西亚农庄与山间小酒店。",
        "zh-Hant": "俯瞰直布羅陀海峽的安達盧西亞農莊與山間小旅宿。",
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
        en: "Spain · Mediterranean Coast",
        "zh-Hans": "西班牙 · 地中海海岸",
        "zh-Hant": "西班牙 · 地中海海岸",
      },
      title: {
        en: "Valencia & Las Fallas",
        "zh-Hans": "瓦伦西亚与法雅节",
        "zh-Hant": "瓦倫西亞與法雅節",
      },
      summary: {
        en: "Finish on the Mediterranean coast at El Saler’s dune links. Visit in mid-March and your final days coincide with Las Fallas: street sculptures, gunpowder mascletàs, and open workshops.",
        "zh-Hans":
          "在地中海边的 El Saler 沙丘林克斯收尾。若选在三月中旬出发，最后几天正逢瓦伦西亚法雅节——巨型街头雕塑、正午鞭炮庆典与开放的匠人工坊。",
        "zh-Hant":
          "在地中海邊的 El Saler 沙丘林克斯收尾。若選在三月中旬出發，最後幾天正逢瓦倫西亞法雅節——巨型街頭雕塑、正午鞭炮慶典與開放的匠人工坊。",
      },
      golf: {
        en: "Parador de El Saler, Javier Arana’s classic links between sea pines and the Albufera lagoon.",
        "zh-Hans": "坐落于海松与阿尔布费拉泻湖沙丘之间的 Parador de El Saler。",
        "zh-Hant": "坐落於海松與阿爾布費拉瀉湖沙丘之間的 Parador de El Saler。",
      },
      culture: {
        en: "March Las Fallas artisan studios and private plaza balconies, Central Market visits, and wood-fired paella.",
        "zh-Hans": "三月探访法雅节雕塑工坊、私人阳台观礼，逛中央市场并品尝柴火瓦伦西亚海鲜饭。",
        "zh-Hant": "三月探訪法雅節雕塑工坊、私人陽台觀禮，逛中央市場並品嚐柴火瓦倫西亞海鮮飯。",
      },
      stay: {
        en: "Old-quarter townhouses in Valencia or quiet retreats beside the Albufera pines.",
        "zh-Hans": "瓦伦西亚老城精品宅邸或阿尔布费拉松林畔的静谧住处。",
        "zh-Hant": "瓦倫西亞老城精品宅邸或阿爾布費拉松林畔的靜謐旅宿。",
      },
    },
  ],
  inclusions: [
    {
      id: "access",
      title: {
        en: "Tee Times & Club Logistics",
        "zh-Hans": "开球时段与球包物流",
        "zh-Hant": "開球時段與球具物流",
      },
      body: {
        en: "Confirmed morning tee times at premier links and parkland clubs, with private transfers, caddie reservations, and club bags handled door to door.",
        "zh-Hans":
          "锁定名门林克斯与锦标赛球会的上午开球时间，专车接送、球童预订与球包门到门转运一次安排妥当。",
        "zh-Hant":
          "鎖定名門林克斯與錦標賽球會的上午開球時段，專車接送、桿弟預訂與球具門到門轉運一次安排妥當。",
      },
    },
    {
      id: "parallel",
      title: {
        en: "Parallel Companion Days",
        "zh-Hans": "不打球伴侣的平行上午",
        "zh-Hant": "不打球旅伴的平行上午",
      },
      body: {
        en: "Dedicated architectural walks, cellar visits, markets, and coastal time planned for non-golfers so mornings feel just as full.",
        "zh-Hans": "为不打球的伴侣单独规划建筑步行、酒窖拜访、早市与海岸时光，让每个上午同样充实。",
        "zh-Hant": "為不打球的旅伴單獨規劃建築步行、酒窖拜訪、早市與海岸時光，讓每個上午同樣充實。",
      },
    },
    {
      id: "stays",
      title: {
        en: "Small Hotels & Dining Tables",
        "zh-Hans": "小体量酒店与餐厅订座",
        "zh-Hant": "小體量旅宿與餐廳訂位",
      },
      body: {
        en: "Handpicked townhouses, dune villas, and country fincas, plus confirmed tables at both Michelin rooms and local coastal kitchens.",
        "zh-Hans": "精选历史宅邸、松林别墅与乡间庄园，并提前订妥米其林餐桌与地道海滨餐厅。",
        "zh-Hant": "精選歷史宅邸、松林別墅與鄉間莊園，並提前訂妥米其林餐桌與道地海濱餐廳。",
      },
    },
    {
      id: "transfers",
      title: {
        en: "Private Drivers & Connections",
        "zh-Hans": "专车司机与城际衔接",
        "zh-Hant": "專車司機與城際銜接",
      },
      body: {
        en: "Chauffeured Mercedes vans with full golf-bag capacity, scenic coastal routing, and optional private flights between Portugal and Spain.",
        "zh-Hans": "配足球包空间的奔驰专车与熟悉海岸线的司机，亦可在葡西之间衔接私人包机。",
        "zh-Hant": "配足球具空間的賓士專車與熟悉海岸線的司機，亦可在葡西之間銜接私人包機。",
      },
    },
  ],
  map: {
    viewBox: "0 0 600 460",
    landmassPath: IBERIA_LANDMASS_PATH,
    islandPaths: [
      "M 516 238 L 534 226 L 548 232 L 542 250 L 522 254 Z",
      "M 556 220 L 568 218 L 570 227 L 558 228 Z",
      "M 488 266 L 500 262 L 502 271 L 490 274 Z",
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
