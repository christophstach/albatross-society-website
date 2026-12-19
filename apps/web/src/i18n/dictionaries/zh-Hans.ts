import type { Dictionary } from "./en";

export const zhHans = {
  adminAuth: {
    title: "管理员登录",
    description: "登录以管理 Albatross Society 的行程和私人旅行咨询。",
    signIn: "使用 Google 登录",
    unauthorized: "此 Google 账号没有管理员权限。请使用已获授权的账号。",
    cancelled: "已取消 Google 登录。您可以重试。",
    connecting: "正在登录…",
    back: "返回 Albatross Society",
    unavailable: "管理员登录暂时无法使用，请稍后再试。",
    failed: "登录失败，请重试。",
    loading: "正在加载管理后台…",
    redirecting: "正在跳转至管理员登录页面…",
    sessionError: "无法验证管理员登录状态。",
    retry: "重试",
    signOut: "退出登录",
    signingOut: "正在退出登录…",
    signOutError: "无法确认是否已退出登录，请重新退出登录。",
  },
  a11y: {
    skipToContent: "跳至主要内容",
    loading: "加载中…",
    openMenu: "打开导航菜单",
    closeMenu: "关闭导航菜单",
    primaryNav: "主导航",
    footerNav: "页脚导航",
    languageSwitcher: "语言选择",
    routeMapLabel: "跨越伊比利亚半岛四大区域的旅程路线",
    themeToggle: "界面主题",
    themeLight: "浅色",
    themeDark: "深色",
    themeSystem: "自动",
  },
  meta: {
    siteName: "Albatross Society",
    homeLabel: "首页",
    homeTitle: "葡萄牙与西班牙私人高尔夫之旅",
    homeDescription:
      "定制葡萄牙与西班牙私人高尔夫之旅，串起 Oitavos Dunes、Dunas Comporta、Valderrama 与 El Saler 等名门球场、当地餐桌、小体量庄园，以及不打球伴侣的平行日程。",
    homeAlt: "伊比利亚半岛的海滨高尔夫球场",
    journeysTitle: "葡萄牙与西班牙高尔夫旅行路线",
    journeysDescription:
      "了解葡萄牙与西班牙的私人高尔夫路线，从里斯本与孔波尔塔一路走到索托格兰德和瓦伦西亚，专为 2 至 12 人独立成行设计。",
    journeysAlt: "孔波尔塔沙丘上的松树",
    experiencesTitle: "伊比利亚高尔夫、美食与文化体验",
    experiencesDescription:
      "把伊比利亚锦标赛球场的清晨挥杆，与赫雷斯酒庄探访、海岸海鲜午餐和小体量庄园住宿结合起来，兼顾球友与同行伴侣。",
    experiencesAlt: "暮色中俯瞰葡萄园的晚餐",
    aboutTitle: "关于我们的高尔夫旅行顾问团队",
    aboutDescription:
      "了解 Albatross Society 如何规划葡萄牙与西班牙私人高尔夫与人文旅行、我们的最佳出行季节，以及常去的球场与住处。",
    aboutAlt: "历史庄园庭院中的泳池",
    inquireTitle: "预约私人高尔夫旅行咨询",
    inquireDescription:
      "告诉我们大致日期、同行人数与想打的球场，一起规划您的葡萄牙与西班牙私人高尔夫行程。",
    inquireAlt: "索托格兰德庭院中的餐桌",
    privacyTitle: "隐私与保密承诺",
    privacyDescription: "了解 Albatross Society 如何妥善处理您的联系方式、旅行偏好与私人咨询记录。",
    privacyAlt: "深墨色背景上的 Albatross Society 字标",
    iberiaTitle: "漫游伊比利亚高尔夫之旅：从里斯本到瓦伦西亚",
    iberiaDescription:
      "从里斯本经孔波尔塔、阿尔加维与索托格兰德抵达瓦伦西亚，为 2 至 12 位旅者私人定制的 10–14 天伊比利亚高尔夫路线。",
    iberiaAlt: "里斯本与辛特拉附近的海崖球道",
    notFoundTitle: "页面未找到",
  },
  nav: {
    journeys: "旅程路线",
    experiences: "旅行体验",
    about: "关于我们",
    inquire: "咨询行程",
    exploreCta: "咨询行程",
  },
  hero: {
    eyebrow: "葡萄牙与西班牙 · 私人高尔夫旅行",
    title: "用真正舒服的节奏，打穿葡萄牙与西班牙。",
    subtitle:
      "从卡斯凯什与孔波尔塔的大西洋林克斯，到索托格兰德的栓皮栎球道与瓦伦西亚南岸松林——专为 2 至 12 人私人成行，也为不打球的伴侣安排同等完整的白日行程。",
    primaryCta: "查看伊比利亚路线",
    secondaryCta: "开始沟通行程",
    factCircleLabel: "同行规模",
    factCircleValue: "2–12 位，全程独立成行",
    factRegionLabel: "涵盖区域",
    factRegionValue: "里斯本 · 孔波尔塔 · 索托格兰德 · 瓦伦西亚",
    factPaceLabel: "推荐季节",
    factPaceValue: "3–5 月与 9–11 月",
    imageAlt: "清晨阳光洒落在伞松与大西洋悬崖环抱的伊比利亚海滨高尔夫球道上",
  },
  approach: {
    eyebrow: "我们的做法",
    heading: "少换酒店，早些开球，把下午留给餐桌和城市。",
    lead: "很多高尔夫行程七天硬塞六场球，最后记住的只有机场高速和车窗外的风景。",
    body: "我们按自己真正喜欢的旅行方式来排行程：每个落脚点住三到四晚，顺着海风挑上午开球，下午留白——去卡斯凯什吃一顿长长的海鲜午餐，去赫雷斯老酒窖尝桶边雪莉，或者在阿尔法玛老城慢慢走。每一趟都只为您这一组人服务，没有拼团，也没有固定团期。",
  },
  differentWay: {
    eyebrow: "同行伴侣",
    heading: "从第一稿起，就同时为球友与不打球的伴侣规划。",
    paragraph1:
      "传统高尔夫团里，不打球的伴侣常常只能待在酒店泳池边，或拿着一张购物清单打发时间。我们把上午拆成两条同样扎实的线：球友在 Oitavos Dunes 或 Valderrama 挥杆的四小时里，伴侣可以跟着建筑学者逛里斯本、拜访辛特拉陶艺工作室，或和本地主厨逛安达卢西亚早市。",
    paragraph2:
      "下午一点半在海边或城里汇合，点一瓶冰镇阿尔巴利诺白葡萄酒或曼萨尼亚雪莉，边吃午饭边聊各自上午的见闻，剩下的半天一起慢慢度过。",
    imageAlt: "阳光温和的伊比利亚精品庄园石砌庭院，正为午后餐桌做好准备",
    imageCaption: "大西洋海岸与安达卢西亚山谷之间的庄园庭院午后。",
  },
  acrossIberia: {
    eyebrow: "漫游伊比利亚",
    heading: "从大西洋到地中海的四站路线。",
    intro:
      "一条 10 至 14 天的私人路线，串联葡萄牙大西洋岸、西班牙南部经典球场腹地与瓦伦西亚地中海沿岸。",
    golfLabel: "球场",
    cultureLabel: "餐桌与人文",
    stayLabel: "下榻",
    inquireChapter: "咨询这一段行程",
    stops: {
      lisbon: {
        number: "01",
        region: "葡萄牙 · 大西洋海岸",
        title: "里斯本与辛特拉",
        summary:
          "从塔霍河注入大西洋的地方出发。在卡斯凯什海滨球场与里斯本彩砖山城之间住上三晚，慢慢倒完时差，不急着南下。",
        golf: "直面大西洋悬崖的 Oitavos Dunes，以及辛特拉山麓的 Penha Longa。",
        culture: "阿尔法玛私人建筑步行导览、小体量法朵现场与卡斯凯什炭烤多宝鱼。",
        stay: "修复考究的里斯本历史宅邸与辛特拉山间小酒店。",
      },
      algarve: {
        number: "02",
        region: "葡萄牙 · 孔波尔塔与南部",
        title: "孔波尔塔与阿尔加维",
        summary:
          "一路向南穿过稻田与伞松林，先打孔波尔塔的纯粹沙丘林克斯，再前往东阿尔加维的石灰岩海湾与沙洲泻湖。",
        golf: "伞松沙丘间的 Dunas Comporta，以及东阿尔加维山谷中的 Monte Rei。",
        culture: "乘船游览里亚福尔莫萨泻湖、探访阿连特茹橄榄油磨坊与海滩赤脚午餐。",
        stay: "孔波尔塔松林沙丘别墅与东阿尔加维小型庄园。",
      },
      andalusia: {
        number: "03",
        region: "西班牙 · 安达卢西亚",
        title: "索托格兰德与安达卢西亚",
        summary:
          "跨过边境进入西班牙大赛底蕴最深厚的高尔夫腹地。清晨在百年栓皮栎树下开球，午后驱车进山，拜访白色山城与家族雪莉酒庄。",
        golf: "Real Club Valderrama、Real Club de Golf Sotogrande 与 Finca Cortesin。",
        culture: "赫雷斯家族酒窖桶边品鉴、卡萨雷斯白色山城漫步与庭院晚宴。",
        stay: "俯瞰直布罗陀海峡的安达卢西亚农庄与山间小酒店。",
      },
      valencia: {
        number: "04",
        region: "西班牙 · 地中海海岸",
        title: "瓦伦西亚与法雅节",
        summary:
          "在地中海边的 El Saler 沙丘林克斯收尾。若选在三月中旬出发，最后几天正逢瓦伦西亚法雅节——巨型街头雕塑、正午鞭炮庆典与开放的匠人工坊。",
        golf: "坐落于海松与阿尔布费拉泻湖沙丘之间的 Parador de El Saler。",
        culture: "三月探访法雅节雕塑工坊、私人阳台观礼，逛中央市场并品尝柴火瓦伦西亚海鲜饭。",
        stay: "瓦伦西亚老城精品宅邸或阿尔布费拉松林畔的静谧住处。",
      },
    },
  },
  experiences: {
    eyebrow: "我们看重的四件事",
    heading: "决定一趟球旅质感的细节。",
    lead: "好的路线离不开顺应风向的开球时间、真正好吃的餐厅、有脾气的小酒店，以及靠谱的本地引荐。",
    cta: "看看典型的一天",
    items: {
      golf: {
        number: "01",
        title: "标杆级球场",
        description:
          "提前锁定 Oitavos Dunes、Dunas Comporta、Monte Rei、Valderrama 与 El Saler 的上午黄金开球时段，球包转运与球童预约在抵达前全部落妥。",
        imageAlt: "晨光洒在成熟栓皮栎与海岸松林环绕的宽阔绿色高尔夫球道上",
      },
      destinations: {
        number: "02",
        title: "真实的本地引荐",
        description:
          "和本地建筑师一起走阿尔法玛，在赫雷斯酒窖听酿酒师开桶，或在三月初走进瓦伦西亚法雅匠人的工坊——小规模、面对面，而不是大巴打卡。",
        imageAlt: "暮色中的伊比利亚历史广场，石灰岩立面、锻铁路灯与棕榈树相映",
      },
      gastronomy: {
        number: "03",
        title: "餐厅与酒窖",
        description:
          "把一位难求的米其林餐厅和接地气的海边小馆穿插安排：卡斯凯什的鹅颈藤壶、孔波尔塔的海鲜饭、赫雷斯陈年雪莉，以及瓦伦西亚郊外的柴火大锅饭。",
        imageAlt: "俯瞰伊比利亚梯田葡萄园的户外晚餐长桌",
      },
      stays: {
        number: "04",
        title: "小体量宅邸与庄园",
        description:
          "挑的是二十间房上下的历史老宅、松林别墅与家族农庄——采光好、私密，离球场车程短，而且每站住够三四晚，不必隔天打包。",
        imageAlt: "阳光明亮的伊比利亚庄园庭院泳池，四周环绕石灰岩拱廊与橄榄树",
      },
    },
  },
  fieldNote: {
    eyebrow: "实地笔记 · 安达卢西亚，十月",
    heading: "08:40 在 Valderrama 开球，17:30 抵达赫雷斯。",
    body: "在西班牙南部，一整天的节奏取决于莱万特风向和当地偏晚的晚餐时间。早上 8 点 40 在 Real Club Valderrama 开球，果岭紧实、栓皮栎球道风势平稳，刚好避开午后海峡吹来的大风。下午 1 点半在码头边的阴凉露台吃一尾炭烤海鲈鱼；5 点半专车驶入赫雷斯一座家族雪莉酒窖，直接从橡木桶里取酒品鉴，晚上 9 点再从容入座晚餐。",
    meta: "索托格兰德至赫雷斯 · 穿行洛斯阿尔科诺卡莱斯自然公园约 75 分钟",
  },
  directory: {
    eyebrow: "伊比利亚名录",
    heading: "我们反复回去的球场、住处与餐桌。",
    lead: "一份覆盖葡萄牙与西班牙四大区域的实用参考。每次行程都会按开球档期、季节与您的停留天数重新组合。",
    colRegion: "区域",
    colCourses: "代表球场",
    colAwayFromGolf: "球场之外",
    colStays: "常见住处",
    rows: {
      lisbon: {
        region: "里斯本与卡斯凯什",
        courses: "Oitavos Dunes · Penha Longa · West Cliffs",
        away: "阿尔法玛建筑漫步 · 辛特拉宫殿 · 卡斯凯什海鲜午餐",
        stays: "里斯本历史老宅与辛特拉山间庄园",
      },
      comporta: {
        region: "孔波尔塔与阿尔加维",
        courses: "Dunas Comporta · Monte Rei · Quinta do Lago South",
        away: "里亚福尔莫萨出海 · 阿连特茹橄榄油磨坊 · 孔波尔塔海滩烧烤",
        stays: "松林沙丘别墅与东阿尔加维庄园",
      },
      andalusia: {
        region: "索托格兰德与安达卢西亚",
        courses: "Real Club Valderrama · RCG Sotogrande · Finca Cortesin",
        away: "赫雷斯雪莉酒窖 · 卡萨雷斯与贝赫尔山城 · 安达卢西亚马术庄园",
        stays: "白色农庄宅邸与直布罗陀海峡上方山居",
      },
      valencia: {
        region: "瓦伦西亚与阿尔布费拉",
        courses: "Parador de El Saler · Club de Golf Escorpión",
        away: "三月法雅节工坊 · 中央市场 · 阿尔布费拉传统米饭厨房",
        stays: "老城区精品宅邸与海岸松林静居",
      },
    },
  },
  calendar: {
    eyebrow: "出行季节",
    heading: "伊比利亚最适合打球的时段。",
    lead: "我们主推春秋两季：草坪紧实、午间气温在 18°C 至 25°C 之间，海边城镇也没有盛夏的拥挤。",
    windows: {
      march: {
        period: "三月中旬",
        title: "瓦伦西亚与法雅节",
        body: "上午在 El Saler 打林克斯，中午在私人阳台观看广场鞭炮庆典，并在焚烧夜前探访法雅匠人工坊。",
      },
      spring: {
        period: "四月 – 五月",
        title: "大西洋岸与安达卢西亚",
        body: "日照拉长、阿连特茹山坡满眼绿意，趁盛夏到来前在 Oitavos Dunes、Dunas Comporta 与 Valderrama 享受清爽晨球。",
      },
      autumn: {
        period: "九月 – 十一月",
        title: "丰收季与半岛全景",
        body: "海水仍暖，赫雷斯与杜罗河谷正值采收季，西班牙南部与阿尔加维的果岭处于全年最佳状态。",
      },
    },
  },
  inquiry: {
    eyebrow: "私人咨询",
    heading: "说说您的初步想法。",
    lead: "告诉我们大致的出行时间、同行人数，以及心里想打的球场或城市。旅行顾问会在两个工作日内亲自回复您。",
    detailGroupLabel: "同行规模",
    detailGroupValue: "2 至 12 位，全程私人独立成行",
    detailSeasonLabel: "推荐档期",
    detailSeasonValue: "3–5 月（含三月法雅节）与 9–11 月",
    detailConciergeLabel: "回复时效",
    detailConciergeValue: "48 小时内顾问一对一回复",
    nameLabel: "您的姓名",
    namePlaceholder: "例如：林女士 / 林先生",
    emailLabel: "电子邮箱",
    emailPlaceholder: "claire@example.com",
    journeyLabel: "感兴趣的路线",
    journeyBespokeOption: "私人定制 / 全新规划行程",
    seasonLabel: "偏好的出行季节",
    seasonSpring: "春季（3–5 月，含瓦伦西亚法雅节）",
    seasonAutumn: "秋季（9–11 月）",
    seasonCustom: "时间灵活 / 自定义日期",
    partyLabel: "同行人数",
    partyCouple: "伴侣或双人同行（2 位）",
    partySmallGroup: "家人与好友小聚（4–8 位）",
    partyPrivateClub: "私人球会好友圈（8–12 位）",
    interestLabel: "行程侧重",
    interestGolfAndCulture: "高尔夫、美食与人文均衡搭配",
    interestGolfFocus: "以锦标赛级高尔夫为主",
    interestParallelProgram: "高尔夫 + 不打球伴侣专属安排",
    messageLabel: "备注与心仪球场",
    messagePlaceholder: "欢迎写下想打的球场、大致差点、是否有不打球的伴侣、喜欢的酒庄或预计日期…",
    submitCta: "发送咨询",
    submittingCta: "正在发送…",
    privacyNote: "您的信息严格保密，仅用于为您准备行程方案。",
    privacyLink: "隐私政策",
    errorNameRequired: "请留下您的姓名，方便我们称呼您。",
    errorEmailInvalid: "请填写有效的电子邮箱地址，方便顾问联系您。",
    errorSubmitFailed: "暂时没能发出您的信息，请稍后再试一次。",
    successTitle: "已收到您的留言。",
    successBody: "我们的伊比利亚旅行顾问会仔细查看您的备注，并在 48 小时内亲自回复，约时间细聊。",
    successReset: "再发一条留言",
  },
  journeysPage: {
    eyebrow: "路线",
    heading: "伊比利亚旅程",
    lead: "每一趟行程都按您的团队独立定制。我们的核心四站路线从里斯本大西洋岸一路延伸至瓦伦西亚地中海畔。",
    itineraryHeading: "四段路线",
    inclusionsHeading: "我们为您打理的部分",
    inclusions: {
      access: {
        title: "开球时段与球包物流",
        body: "锁定名门林克斯与锦标赛球会的上午开球时间，专车接送、球童预订与球包门到门转运一次安排妥当。",
      },
      parallel: {
        title: "不打球伴侣的平行上午",
        body: "为不打球的伴侣单独规划建筑步行、酒窖拜访、早市与海岸时光，让每个上午同样充实。",
      },
      stays: {
        title: "小体量酒店与餐厅订座",
        body: "精选历史宅邸、松林别墅与乡间庄园，并提前订妥米其林餐桌与地道海滨餐厅。",
      },
      transfers: {
        title: "专车司机与城际衔接",
        body: "配足球包空间的奔驰专车与熟悉海岸线的司机，亦可在葡西之间衔接私人包机。",
      },
    },
    ctaHeading: "心里已有大致日期？",
    ctaBody:
      "无论是走完 12 天从里斯本到瓦伦西亚的完整路线，还是围绕 Valderrama 或法雅节安排 6 晚区域短途，每一段都可按您调整。",
    ctaButton: "开始沟通行程",
    collectionEyebrow: "路线",
    collectionHeading: "私人高尔夫旅程",
    collectionLead:
      "我们不铺摊子做几十个国家，而是把全部精力放在葡萄牙与西班牙。您可以先看下面的核心四站路线，也可以按天数单独定制区域短途。",
    viewJourneyCta: "查看完整行程",
    inquireJourneyCta: "咨询这条路线",
    durationLabel: "建议天数",
    seasonLabel: "推荐季节",
    groupSizeLabel: "同行人数",
    stopsLabel: "途经区域",
    backToJourneys: "全部旅程",
    bespokeEyebrow: "单独规划",
    bespokeHeading: "区域短途与完全定制",
    bespokeBody:
      "如果只想用六晚专心走里斯本和孔波尔塔，或者单玩索托格兰德与赫雷斯一周，告诉我们您想打几场球、待几天，我们从零排起。",
    bespokeCta: "定制专属路线",
  },
  experiencesPage: {
    eyebrow: "球场内外",
    heading: "旅行体验",
    lead: "一趟难忘的伊比利亚球旅，走出第十八洞果岭后的那四个小时，往往和球场上一样重要。",
    parallelEyebrow: "给不打球的伴侣",
    parallelHeading: "上午各玩各的，中午同桌吃饭。",
    parallelBody:
      "球友清早下场打十八洞的时候，不打球的伴侣和本地建筑师、厨师、酿酒师或船长一起度过上午，不必坐在会所里空等。",
    parallelPoints: {
      culture: {
        title: "建筑与工坊",
        body: "辛特拉历史宫殿早场参观、里斯本彩砖与陶艺工作室，以及瓦伦西亚法雅节雕塑工坊。",
      },
      dining: {
        title: "早市与雪莉酒窖",
        body: "跟随本地厨师逛清晨市集、在赫雷斯酒窖尝陈年橡木桶原酒，以及阿连特茹橄榄油庄园探访。",
      },
      wellness: {
        title: "海岸与水上时光",
        body: "包船穿行里亚福尔莫萨泻湖、在孔波尔塔沙丘岸边散步，或在庄园泳池边安静歇一整个下午。",
      },
    },
    pillarHighlights: {
      golf: "开球时间会结合海岸风向与光线来定——像 Oitavos Dunes 这类海风林克斯或 Valderrama 这类锦标赛球场尽量安排早场，换酒店日球包由专人提前转运。",
      destinations:
        "我们绕开人挤人的标准观光团，改做直接引荐：在阿尔法玛约一位建筑史学者，去赫雷斯拜访家族酒庄主人，或在法雅节前几周走进瓦伦西亚雕塑师的工作室。",
      gastronomy:
        "热门米其林餐桌会提前数月订妥，同时穿插孔波尔塔海滩木屋烧烤、卡斯凯什老牌海鲜馆和庄园私厨晚宴，吃得讲究也不拘束。",
      stays:
        "避开千篇一律的大型度假村，只选小体量历史宅邸、松林别墅与家族农庄——每个地方留足三到四晚，真正把行李打开住下来。",
    },
    timeline: {
      eyebrow: "典型日程",
      heading: "一天通常是这样展开的。",
      lead: "球友与不打球的伴侣上午各自精彩，午饭时在餐桌前自然汇合。",
      golferLabel: "球场线",
      companionLabel: "伴侣线",
      sharedLabel: "同行时光",
      slots: {
        morning: {
          time: "08:30 – 12:30",
          golferTitle: "清晨开球",
          golferBody:
            "专车送抵球会，球包已提前就位；从容热身，趁午后风起之前在清朗晨光里打完十八洞。",
          companionTitle: "城市漫步或工坊拜访",
          companionBody:
            "按个人兴趣安排里斯本建筑漫步、辛特拉私密庄园参观，或早市与陶艺工作室体验。",
        },
        midday: {
          time: "13:00 – 15:00",
          title: "海滨悠长午餐",
          body: "在面海露台重新汇合，享用当日炭烤鲜鱼、邻近庄园初榨橄榄油与冰镇葡萄牙白酒或雪莉酒。",
        },
        afternoon: {
          time: "15:30 – 18:30",
          golferTitle: "休整、游泳或短杆练习",
          golferBody: "回到庄园游个泳、做场理疗，或者兴致来了再轻松练一会儿短杆。",
          companionTitle: "出海、品酒或放空",
          companionBody:
            "在里亚福尔莫萨乘船兜风，去赫雷斯老酒窖品鉴，或在庭院里不受打扰地看两小时书。",
        },
        evening: {
          time: "20:30 以后",
          title: "按伊比利亚时间吃晚饭",
          body: "慢慢享用时令主厨菜单、庄园庭院晚餐或本地海鲜馆，不用为了第二天的早班大巴匆忙离席。",
        },
      },
    },
  },
  aboutPage: {
    eyebrow: "关于我们",
    heading: "Albatross Society",
    lead: "一家只专注葡萄牙与西班牙的私人高尔夫与人文旅行顾问机构。",
    storyHeading: "为什么我们只深耕伊比利亚半岛。",
    storyP1:
      "大多数高尔夫旅行社同时做几十个国家，用着相似的酒店名单，排着六天六场球的紧张日程。我们选择只做深一个半岛：葡萄牙与西班牙把欧洲最稳定、最耐打的海岸林克斯和锦标赛球场，与极佳的餐饮、葡萄酒和建筑浓缩在舒适的车程之内。",
    storyP2:
      "我们在里斯本、孔波尔塔、安达卢西亚与瓦伦西亚直接对接球会秘书处、小体量庄园主理人、当地司机和文化向导，不经层层转包，也不套用标准化产品，只为您这一组人做好每一处衔接。",
    valuesHeading: "我们的规划原则",
    values: {
      unhurried: {
        title: "每站住足三到四晚",
        body: "减少折腾行李的次数，两场球之间有充分恢复，也真有时间熟悉一座城或一片海岸。",
      },
      intimate: {
        title: "只做私人独立成行",
        body: "每趟仅服务您自己的 2 至 12 人小圈子，开球时间、餐食节奏与行程细节随时可调。",
      },
      authentic: {
        title: "只推亲自跑过的地方",
        body: "从孔波尔塔的沙丘球道到瓦伦西亚的法雅节工坊，每一家球会、酒店和餐厅都来自实地往来。",
      },
    },
  },
  inquirePage: {
    eyebrow: "联系我们",
    heading: "私人咨询",
    lead: "每一趟行程都从一封简短的邮件或一次通话开始。欢迎留下大致日期与想法，我们会亲自回复。",
  },
  process: {
    eyebrow: "合作方式",
    heading: "从第一封留言到第一洞开球。",
    lead: "所有路线都围绕您的时间、差点与兴趣量身排期，而非套用现成团期。",
    steps: {
      consult: {
        number: "I",
        title: "初次沟通",
        body: "告诉我们目标季节、同行人数、大致差点与必打球场。我们在 48 小时内回复并约一次简短通话。",
      },
      compose: {
        number: "II",
        title: "初稿路线与打磨",
        body: "数日内发出一份清晰的逐日方案，涵盖球场、住处、伴侣上午日程与参考预算，一起微调到完全合意。",
      },
      depart: {
        number: "III",
        title: "落实预订与全程照应",
        body: "锁定开球时间、球童、专车与餐厅订座，在您身处葡萄牙与西班牙期间全程保持直连支持。",
      },
    },
  },
  faq: {
    eyebrow: "常见问题",
    heading: "出行前大家最常问的几件事。",
    lead: "关于差点证明、球包转运、不打球伴侣与提前预订时间的直接解答。",
    items: {
      handicap: {
        q: "打伊比利亚的锦标赛球场需要什么差点水平？",
        a: "葡萄牙与西班牙大多数顶级球会要求持有官方差点证明——通常男士 28 以内、女士 36 以内，Real Club Valderrama 等少数大赛球场要求 24/32。我们会按同组球友水平搭配球场与发球台。",
      },
      clubs: {
        q: "球包转运、专车和球童怎么安排？",
        a: "球包随私人专车或独立行李车在酒店间无缝转运，每场开球前提前备妥。前导球童、步行球童或球车会在预订开球时间时一并落实。",
      },
      companions: {
        q: "不打球的伴侣平行日程怎么运作？",
        a: "不打球的伴侣有独立的上午私人安排——本地建筑学者、工坊、早市或海岸时光——时间上卡在下午 1 点左右收尾，方便大家汇合吃午饭。",
      },
      seasons: {
        q: "一年中什么时候去最好？",
        a: "春季（3 月至 5 月，含三月中旬瓦伦西亚法雅节）与秋季（9 月至 11 月）草坪状态最好，气温舒适，也是当地饮食与葡萄采收最热闹的季节。",
      },
      booking: {
        q: "建议提前多久开始筹备？",
        a: "提前三到六个月最为稳妥——尤其是三月法雅节档期、十月索托格兰德黄金开球时间，以及只有十几间房的小体量庄园。若时间较紧，也可视球场余位尽量协调。",
      },
    },
  },
  concierge: {
    eyebrow: "直接联系",
    heading: "用您习惯的方式联系我们。",
    lead: "如果想先发一段简短消息再填表单，欢迎直接用中文或英文联系我们的伊比利亚顾问席。",
    email: {
      label: "电子邮箱",
      value: "concierge@albatross-society.com",
      note: "48 小时内亲自回复",
    },
    call: {
      label: "私人通话",
      value: "预约制",
      note: "邮件约定时段 · 兼顾欧洲与亚洲时区",
    },
    wechat: {
      label: "微信 WeChat",
      value: "AlbatrossSociety",
      note: "中文与英文双语顾问",
    },
  },
  privacyPage: {
    eyebrow: "隐私",
    heading: "隐私与保密承诺",
    lead: "说明我们在为您规划私人旅行时如何妥善处理您提供的信息。",
    updatedLabel: "最近更新",
    updatedDate: "2026年4月1日",
    sections: {
      collection: {
        title: "一、我们收集的信息",
        body: "当您提交咨询或发送邮件时，我们仅收集您主动提供的信息——姓名、电子邮箱、偏好日期、同行人数、感兴趣的路线与行程备注。我们不使用第三方广告追踪工具。",
      },
      use: {
        title: "二、信息的使用方式",
        body: "您的信息仅用于回复咨询、准备旅行方案，并在确认后与葡萄牙和西班牙的球会、酒店、餐厅及专车伙伴落实预订。我们绝不出售或出租客户资料。",
      },
      retention: {
        title: "三、保密与留存期限",
        body: "客户往来与旅行偏好均安全保存，仅限获授权的 Albatross Society 顾问查阅。记录仅在为您服务或履行法律义务所需期间留存，期满后予以删除。",
      },
      rights: {
        title: "四、您的隐私权利",
        body: "依据 GDPR 及适用的国际数据保护法规，您随时有权要求查阅、更正或删除个人资料，或撤回后续联系同意。",
      },
      contact: {
        title: "五、联系方式",
        body: "如有任何隐私疑问或数据请求，请直接发邮件至 concierge@albatross-society.com。",
      },
    },
  },
  notFound: {
    heading: "404",
    description: "这个页面已经出界了。先回首页看看我们的葡萄牙与西班牙高尔夫路线吧。",
    backHome: "返回首页",
  },
  footer: {
    tagline: "专注葡萄牙与西班牙的私人高尔夫与人文旅行。",
    exploreHeading: "探索",
    societyHeading: "关于",
    exploreJourney: "漫游伊比利亚",
    contactUs: "私人咨询",
    privacy: "隐私与保密承诺",
    copyright: "© 2026 Albatross Society. 保留所有权利。",
  },
} as const satisfies Dictionary;
