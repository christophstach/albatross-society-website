import type { Dictionary } from "./en";

export const zhHans = {
  adminAuth: {
    title: "管理员登录",
    description: "登录以管理 Albatross Society 的行程和私人旅行咨询。",
    email: "电子邮箱",
    password: "密码",
    firstLogin: "首次登录或重置密码时，请在两个输入框中都填写邮箱地址。",
    approvalTitle: "授权此浏览器",
    approvalHint:
      "请将此代码发给网站所有者以申请授权。保持此标签页打开，并在授权后 15 分钟内设置密码。",
    browserCode: "浏览器代码",
    copyCode: "复制代码",
    copied: "已复制代码",
    approved: "授权后继续",
    cancelSetup: "取消设置",
    notApproved: "此代码尚未获授权或已过期。请联系网站所有者。",
    setupHint: "请设置与邮箱地址不同的密码，长度为 20 至 128 个字符。",
    setupChangeFailed: "无法保存密码。请检查授权时间后重试。",
    changeTitle: "设置新密码",
    passwordHint: "请将临时密码更改为其他密码，长度为 20 至 128 个字符，方可进入管理后台。",
    temporaryPassword: "临时密码",
    newPassword: "新密码",
    confirmPassword: "确认新密码",
    savePassword: "保存密码",
    savingPassword: "正在保存密码…",
    mismatch: "两次输入的新密码不一致。",
    invalidPassword: "请使用其他密码，长度为 20 至 128 个字符，且不含换行符。",
    changeFailed: "无法保存新密码。请检查临时密码并重试。",
    changed: "密码已保存。请使用新密码重新登录。",
    expired: "登录已失效，请重新登录。",
    signIn: "登录",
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
    themeLight: "浅色模式",
    themeDark: "深色模式",
    themeSystem: "跟随系统",
  },
  meta: {
    siteName: "Albatross Society",
    homeTitle: "首页",
    homeDescription:
      "专为喜欢慢慢玩的旅者定制葡萄牙与西班牙私人高尔夫和生活美学之旅——把锦标赛球场、米其林美食、历史庄园酒店，以及不打球伴侣的专属安排自然融为一体。",
    journeysTitle: "伊比利亚旅程",
    journeysDescription:
      "从里斯本与阿尔加维出发，一路走到索托格兰德与瓦伦西亚，为私密小圈子量身打造的伊比利亚高尔夫与人文路线。",
    experiencesTitle: "精彩体验",
    experiencesDescription:
      "在锦标赛级球场挥杆，走进伊比利亚历史名城、米其林餐厅与精品庄园，也为不打球的同行伴侣准备同样精彩的专属体验。",
    aboutTitle: "关于我们",
    aboutDescription:
      "Albatross Society 是一家专注葡萄牙与西班牙的私人旅行顾问团队，带您以不赶路的节奏，体验地道的高尔夫与当地生活。",
    inquireTitle: "预约咨询",
    inquireDescription:
      "和我们的伊比利亚旅行顾问聊聊您的想法，为您的家人或好友量身规划一趟专属的高尔夫与生活美学之旅。",
    privacyTitle: "隐私与保密承诺",
    privacyDescription:
      "了解 Albatross Society 如何谨慎妥善地保护您的个人信息、私人咨询记录与旅行偏好。",
    notFoundTitle: "页面未找到",
  },
  nav: {
    journeys: "伊比利亚旅程",
    experiences: "精彩体验",
    about: "关于我们",
    inquire: "预约咨询",
    exploreCta: "聊聊您的行程",
  },
  hero: {
    eyebrow: "葡萄牙与西班牙 · 私人高尔夫与慢旅行",
    title: "把时间留给球场、风景，和一场不赶路的旅行。",
    subtitle:
      "从里斯本与孔波尔塔的大西洋悬崖，到索托格兰德的栓皮栎球道，再到阳光明媚的瓦伦西亚海岸——我们把好球场、好餐厅与当地生活串成一趟真正松弛的伊比利亚之旅。",
    primaryCta: "看看伊比利亚路线",
    secondaryCta: "预约一对一咨询",
    factCircleLabel: "同行人数",
    factCircleValue: "伴侣、家人与好友小团（2–12 位）",
    factRegionLabel: "途径地区",
    factRegionValue: "里斯本 · 阿尔加维 · 安达卢西亚 · 瓦伦西亚",
    factPaceLabel: "旅行节奏",
    factPaceValue: "轻松不赶路 · 伴侣专属安排",
    imageAlt: "清晨阳光洒落在伞松与大西洋悬崖环抱的伊比利亚海滨高尔夫球道上",
  },
  approach: {
    eyebrow: "我们的旅行方式",
    heading: "不只是去打几场球，而是真正住进伊比利亚的日常里。",
    lead: "这趟旅程，是写给既享受挥杆乐趣，也舍不得错过海边一顿悠长午餐的人。",
    body: "每一次出发，我们都会根据季节、阳光和当地的节奏来慢慢安排。上午在经典球场挥杆，或是在私密庄园里度过清静时光；下午逛逛老城建筑、拜访酒庄，晚上坐进值得专程飞一趟的好餐厅——不赶景点，也不凑热闹。",
  },
  differentWay: {
    eyebrow: "不一样的打球旅行",
    heading: "打球的人尽兴，不打球的伴侣同样精彩。",
    paragraph1:
      "很多高尔夫旅行里，不打球的伴侣常常只能在一旁等待。在 Albatross Society，我们从一开始就会把同行者的体验放在同等重要的位置——在里斯本跟着艺术史学者逛老城，去辛特拉看私密园林，在孔波尔塔的海边做场疗愈，或者在安达卢西亚逛逛早市、尝尝地道风味。",
    paragraph2:
      "等傍晚大家重新聚在一起，倒上一杯当地好酒，配着时令菜肴聊聊各自白天的见闻——同一趟旅程，每个人都能带回属于自己的好故事。",
    imageAlt: "阳光温暖的伊比利亚精品庄园石砌庭院，正为一场轻松的午后品鉴聚会摆好桌席",
    imageCaption: "大西洋海岸与安达卢西亚山谷之间的私密庄园露台。",
  },
  acrossIberia: {
    eyebrow: "漫游伊比利亚",
    heading: "从大西洋到地中海的四段风景。",
    intro:
      "一路穿过葡萄牙与西班牙南部，从海风吹拂的沙丘球场、阳光灿烂的南方山谷，一直走到热情又松弛的瓦伦西亚海岸。",
    golfLabel: "高尔夫",
    cultureLabel: "人文与美食",
    stayLabel: "下榻酒店",
    playRoute: "播放路线",
    pauseRoute: "暂停播放",
    inquireChapter: "咨询这一站行程",
    stops: {
      lisbon: {
        number: "01",
        region: "葡萄牙 · 大西洋海岸",
        title: "里斯本与辛特拉",
        summary:
          "从大西洋海风吹拂的彩砖老城与云雾缭绕的辛特拉山丘开始。先打几场视野开阔的海岸球场，感受老派而温暖的待客之道，慢慢切入伊比利亚的节奏。",
        golf: "沿着辛特拉与卡斯凯什海岸延展的悬崖与松林锦标赛球场。",
        culture: "阿尔法玛老城私人建筑漫步、法朵音乐之夜，还有米其林星级大西洋海鲜。",
        stay: "用心修复的历史宫殿酒店，以及俯瞰塔霍河的静谧山居府邸。",
      },
      algarve: {
        number: "02",
        region: "葡萄牙 · 孔波尔塔与南部海岸",
        title: "孔波尔塔与阿尔加维",
        summary:
          "一路向南，经过稻田、细软的白沙丘和金色石灰岩海湾。这里的球场仿佛顺着海岸地形自然长出来一样，打起来格外自在。",
        golf: "藏在孔波尔塔伞松林里的纯粹沙丘林克斯，以及东阿尔加维口碑极佳的悬崖球场。",
        culture: "在里亚福尔莫萨包船出海、去庄园品尝初榨橄榄油，再赤脚吃一顿海滩午餐。",
        stay: "设计感十足的沙丘隐世酒店，以及被松林环抱的私密海滨庄园。",
      },
      andalusia: {
        number: "03",
        region: "西班牙 · 南方风情",
        title: "索托格兰德与安达卢西亚",
        summary:
          "来到西班牙南部经典的高尔夫腹地。栓皮栎树林覆盖的山谷旁是洁白的山城，摩尔文化遗迹与雪莉酒乡的百年手艺在这里自然交汇。",
        golf: "索托格兰德与瓦尔德拉马极具大赛底蕴的栓皮栎林经典球道。",
        culture: "走进赫雷斯的私人酒庄、欣赏安达卢西亚马术，晚上在静谧的庭院里享用地道私宴。",
        stay: "藏在直布罗陀海峡上方山丘间的庄园酒店与清幽农庄宅邸。",
      },
      valencia: {
        number: "04",
        region: "西班牙 · 地中海终章",
        title: "瓦伦西亚与法雅节",
        summary:
          "旅程的最后一站落在明媚的地中海边——这里有漂亮的现代主义市集、海岸松林和柑橘果园，如果在三月造访，还能遇上热闹非凡的法雅节。",
        golf: "坐落在阿尔布费拉海岸沙丘与海松之间的经典地中海林克斯球场。",
        culture: "三月可安排探访法雅节工坊、在私人阳台观礼，再尝尝瓦伦西亚先锋主厨的创意菜。",
        stay: "格调优雅的历史城中宅邸，以及离海边只有几步之遥的地中海静谧庄园。",
      },
    },
  },
  experiences: {
    eyebrow: "四大旅行亮点",
    heading: "好球场、好风景、好味道，缺一不可。",
    lead: "我们想带给您的，是一趟在挥杆、当地文化、美食美酒与舒适住处之间刚刚好的旅程。",
    cta: "看看全部体验",
    items: {
      golf: {
        number: "01",
        title: "锦标赛级球场",
        description:
          "帮您提前订好伊比利亚最受欢迎的海岸林克斯与私人名门球会黄金开球时间，配上贴心的球童与礼宾照顾，让您专心享受每一杆。",
        imageAlt: "晨光柔和地洒在成熟栓皮栎与海岸松林环绕的宽阔绿色高尔夫球道上",
      },
      destinations: {
        number: "02",
        title: "有故事的城市与角落",
        description:
          "从里斯本的彩砖坡道、安达卢西亚的白色小镇，到瓦伦西亚的法雅节工坊，每一站都有熟门熟路的当地学者、艺术家和朋友带您深入。",
        imageAlt: "阳光温润的伊比利亚历史街巷，石灰岩拱门、锻铁阳台与彩绘瓷砖相映成趣",
      },
      gastronomy: {
        number: "03",
        title: "米其林餐桌与私藏酒庄",
        description:
          "私厨晚宴、海边米其林餐厅和世代相传的家族酒庄——新鲜的大西洋海味、熟成伊比利亚火腿和难得一见的产区年份酒，都会端上您的餐桌。",
        imageAlt: "铺设亚麻桌布的餐桌上呈现精致伊比利亚品鉴料理与产区佳酿",
      },
      stays: {
        number: "04",
        title: "住进精品庄园",
        description:
          "我们精挑细选了历史宫殿、沙丘度假村与乡间庄园——有建筑味道、足够私密，服务也恰到好处，住进去就不想退房。",
        imageAlt: "宁静的伊比利亚精品庄园套房向外延展至私密露台与柏树花园",
      },
    },
  },
  quote: {
    statement:
      "最难忘的一场球，记住的往往不只是打出的好杆，还有海面上的晨光、黄昏时和朋友的闲聊，以及那一刻完全慢下来的心情。",
    attribution: "Albatross Society · 伊比利亚手记",
  },
  inquiry: {
    eyebrow: "一对一旅行咨询",
    heading: "聊聊您理想中的伊比利亚之旅。",
    lead: "告诉我们您偏好的季节、同行的人和想体验的内容。我们的旅行顾问会在 48 小时内亲自回复，给您一份初步的想法。",
    detailGroupLabel: "适合人数",
    detailGroupValue: "2 至 12 位，全程私人独立成行",
    detailSeasonLabel: "推荐季节",
    detailSeasonValue: "春季（含三月法雅节）与秋季",
    detailConciergeLabel: "顾问回复",
    detailConciergeValue: "48 小时内一对一私密回复",
    nameLabel: "您的姓名",
    namePlaceholder: "例如：林女士 / 林先生",
    emailLabel: "电子邮箱",
    emailPlaceholder: "claire@example.com",
    journeyLabel: "感兴趣的路线",
    journeyBespokeOption: "私人定制 / 全新规划行程",
    seasonLabel: "偏好的出行季节",
    seasonSpring: "春季（3–5 月，含瓦伦西亚法雅节）",
    seasonAutumn: "秋季（9–11 月）",
    seasonCustom: "时间灵活 / 定制日期",
    partyLabel: "同行人数",
    partyCouple: "伴侣或双人同行（2 位）",
    partySmallGroup: "家人与好友小聚（4–8 位）",
    partyPrivateClub: "私人球会好友圈（8–12 位）",
    interestLabel: "行程侧重",
    interestGolfAndCulture: "高尔夫、人文与美食均衡搭配",
    interestGolfFocus: "以锦标赛级高尔夫为主",
    interestParallelProgram: "高尔夫 + 不打球伴侣专属安排",
    messageLabel: "您的想法与期待",
    messagePlaceholder: "欢迎聊聊您一直想打的球场、喜欢的美食风格、同行伴侣的兴趣，或者偏好的节奏…",
    submitCta: "发送咨询",
    submittingCta: "正在发送…",
    privacyNote: "您的信息会严格保密，仅用于为您准备这次私人旅行咨询。",
    privacyLink: "阅读我们的隐私政策",
    errorNameRequired: "请留下您的姓名，方便我们称呼您。",
    errorEmailInvalid: "请填写有效的电子邮箱地址，方便顾问联系您。",
    errorSubmitFailed: "暂时没能发出您的信息，请稍后再试一次。",
    successTitle: "谢谢您，我们已收到您的留言。",
    successBody:
      "我们的伊比利亚旅行总监会仔细看完您的想法，并在 48 小时内亲自联系您，约个时间细聊。",
    successReset: "再发一条咨询",
  },
  journeysPage: {
    eyebrow: "经典路线",
    heading: "伊比利亚旅程",
    lead: "每一趟 Albatross Society 行程都为您私人定制——以从里斯本大西洋岸到瓦伦西亚地中海畔的四段路线为灵感，再按您的喜好细细调整。",
    itineraryHeading: "四段路线一览",
    inclusionsHeading: "每一趟旅程都已为您备好",
    inclusions: {
      access: {
        title: "名门球会优先预订",
        body: "为您锁定伊比利亚顶尖海岸林克斯与锦标赛球会的理想开球时间，全程专车接送，球包也由专人打理，省心又顺畅。",
      },
      parallel: {
        title: "不打球伴侣的专属行程",
        body: "同样用心安排当地人文、美食与海边疗愈体验，让不打球的伴侣在每个上午都过得一样充实开心。",
      },
      stays: {
        title: "精选庄园酒店与好餐厅",
        body: "住进有故事的历史宫殿与海岸隐居酒店，米其林餐厅和私人酒庄的座位也都会提前替您订妥。",
      },
      transfers: {
        title: "专车接送与私人包机",
        body: "全程私享专车与风景优美的海岸路线，如果希望节省路途时间，也可以无缝衔接葡萄牙与西班牙之间的私人包机。",
      },
    },
    ctaHeading: "想聊聊您的出发时间吗？",
    ctaBody:
      "无论是十天一路走完海岸线，还是趁着法雅节安排一趟轻松的区域短途，我们都会按照您和朋友的节奏量身规划。",
    ctaButton: "预约一对一咨询",
    collectionEyebrow: "经典路线系列",
    collectionHeading: "精选高尔夫旅程",
    collectionLead:
      "每一条 Albatross Society 路线都坚持私密、不赶路的节奏——把锦标赛球场、当地美食、精品庄园和伴侣专属安排自然融在一起。欢迎先看看我们的首发伊比利亚路线，更多欧洲和世界经典目的地也正在筹备中。",
    viewJourneyCta: "查看详细行程",
    inquireJourneyCta: "咨询这条路线",
    durationLabel: "建议天数",
    seasonLabel: "推荐季节",
    groupSizeLabel: "同行人数",
    stopsLabel: "途径地区",
    backToJourneys: "返回全部旅程",
    bespokeEyebrow: "私人专属定制",
    bespokeHeading: "更多路线与完全定制",
    bespokeBody:
      "除了这条首发伊比利亚路线，我们也在陆续筹备更多欧洲与世界各地的高尔夫旅行路线。如果您和朋友心里已经有了想去的地方、时间或钟爱的庄园，随时告诉我们，我们可以从零为您规划。",
    bespokeCta: "定制专属行程",
  },
  experiencesPage: {
    eyebrow: "球场之外的生活",
    heading: "精彩体验",
    lead: "打好每一场球只是开始。真正让一趟伊比利亚之旅让人念念不忘的，是沿途的建筑、餐桌、住处，还有那些难得的私密相遇。",
    parallelEyebrow: "给不打球的同行伴侣",
    parallelHeading: "上午各得其乐，傍晚惬意相聚。",
    parallelBody:
      "当打球的朋友迎着晨光踏上球道，不打球的伴侣也会走进同样用心的当地体验——绝不是凑数的安排，而是真正贴近当地风土与手艺的好时光。",
    parallelPoints: {
      culture: {
        title: "私密人文探索",
        body: "闭馆后的历史宫殿专场参观、拜访当代陶艺家工作室，或是跟着本地学者和建筑师慢慢逛老城。",
      },
      dining: {
        title: "早市、庄园与酒窖",
        body: "跟着本地主厨逛清晨市集、走进家族经营的雪莉酒庄，或是在山谷庄园里品尝当季新鲜橄榄油。",
      },
      wellness: {
        title: "海边慢时光与疗愈",
        body: "做一场舒服的海洋水疗、乘私人帆船出海吹风，或者干脆在沙丘泳池边度过一个没人打扰的下午。",
      },
    },
    pillarHighlights: {
      golf: "每一场开球都会顺应海岸风向、清晨光线与您和朋友的自然节奏来安排——无论是在大西洋岸边的经典林克斯漫步挥杆，还是在西班牙南部的松林球道间悠然前行，球包与接送都在幕后静静打理妥当。",
      destinations:
        "我们绕开千篇一律的观光打卡，为您打开真正难得的私人之门：走进里斯本陶艺家的静谧庭院、拜访赫雷斯郊外的马术庄园，或是在三月法雅节启幕前夕，亲访瓦伦西亚资深匠人的雕塑工坊。",
      gastronomy:
        "伊比利亚一位难求的米其林星级餐桌会提前数月为您锁定，再与孔波尔塔赤脚而坐的海滩炭烤、私人酒窖里的珍稀年份雪莉品鉴，以及历史庄园中的时令私宴自然交替，层次丰润。",
      stays:
        "我们不选千篇一律的大型度假村，而是带您住进修复考究的历史宫殿、极具建筑美感的沙丘隐居酒店和家族传承的乡间庄园——每一处都留足时间，让您真正住出家的松弛感。",
    },
    timeline: {
      eyebrow: "张弛有度的一天",
      heading: "一段典型行程如何缓缓展开。",
      lead: "让热爱挥杆的球友与不打球的伴侣各自尽享当地最动人的风景，再在餐桌前自然重逢。",
      golferLabel: "球道时光",
      companionLabel: "伴侣专属",
      sharedLabel: "惬意相聚",
      slots: {
        morning: {
          time: "08:30 – 12:30",
          golferTitle: "清晨黄金开球",
          golferBody:
            "专车送抵海岸林克斯或栓皮栎锦标赛球场，球包早已妥善就位，在清爽晨光中从容热身、畅快挥杆。",
          companionTitle: "私密人文探索",
          companionBody:
            "跟随本地建筑史学者漫步老城，专场探访历史宫殿，或按个人喜好安排清晨市集与陶艺工作室拜访。",
        },
        midday: {
          time: "13:00 – 15:00",
          title: "阳光下的悠长午餐",
          body: "在面向大海的露台或悬崖餐厅重新汇合，享用当日大西洋鲜获、邻近庄园初榨橄榄油与冰镇产区白葡萄酒。",
        },
        afternoon: {
          time: "15:30 – 18:00",
          golferTitle: "舒缓放松或随兴加练",
          golferBody:
            "回到庄园享受舒缓理疗、在泳池畔静静小憩，也可按兴致轻松加打九洞或在短杆区从容练习。",
          companionTitle: "海岸疗愈与风土手作",
          companionBody:
            "体验海洋水疗、乘私人帆船沿海岸线漫游，或走进家族酒窖，与酿酒师共品当季佳酿。",
        },
        evening: {
          time: "20:00 以后",
          title: "米其林与庄园私宴",
          body: "夜色温柔降临，围坐于米其林餐厅、古宅庭院或酒庄私席，细品时令菜单与精选配酒，把夜晚完全留给彼此。",
        },
      },
    },
  },
  aboutPage: {
    eyebrow: "我们的理念",
    heading: "关于 Albatross Society",
    lead: "写给懂得旅行的人：高尔夫旅行里最难得的奢华，从来不是铺张排场，而是在迷人的地方，拥有一段真正属于自己的好时光。",
    storyHeading: "因为热爱高尔夫，更爱球场之外的风土人情。",
    storyP1:
      "Albatross Society 源于一个很简单的想法：世界上最迷人的高尔夫胜地，往往也藏着顶级的美食、建筑与手工艺，可传统的高尔夫团队行程总是太匆忙，很少留出让人细细感受的空间。",
    storyP2:
      "这些年，我们深耕葡萄牙与西班牙，和当地的球会主理人、庄园主人、主厨以及文化向导成了老朋友。所以我们为您准备的，不像一份标准化的旅行套餐，更像是熟门熟路的老朋友发出的邀请，带您去看看伊比利亚最安静、最迷人的角落。",
    valuesHeading: "我们一直坚持的三件事",
    values: {
      unhurried: {
        title: "不赶路的节奏",
        body: "尽量少换酒店，留出充裕的午后时光，两场球之间也有喘息的空档，好让您真正记住每个地方的味道。",
      },
      intimate: {
        title: "私密小圈子",
        body: "我们只服务伴侣、家人和要好的朋友小团，让整趟旅程保持安静、私密，想临时调整计划也能轻松配合。",
      },
      authentic: {
        title: "地道的当地风味",
        body: "从孔波尔塔的松林沙丘到瓦伦西亚的法雅节工坊，每一间酒店、每一张餐桌和每一座球场，都透着当地原本的模样。",
      },
    },
  },
  inquirePage: {
    eyebrow: "直连旅行顾问",
    heading: "预约咨询",
    lead: "每一趟好旅行，都是从一次轻松的聊天开始的。欢迎在下面留下您的想法，我们的伊比利亚旅行总监会亲自回复您。",
  },
  process: {
    eyebrow: "定制流程",
    heading: "从一次轻声交谈，到第一洞的清晨开球。",
    lead: "每一趟 Albatross Society 旅程皆从零私人谱写，不套用现成模板，经由三个从容步骤水到渠成。",
    steps: {
      consult: {
        number: "01",
        title: "一对一私密咨询",
        body: "我们先从一场轻松的对话开始，了解您偏好的季节、同行人数、球场心愿，以及最让您心动的美食与人文体验。",
      },
      compose: {
        number: "02",
        title: "量身谱写行程",
        body: "数日内为您呈上专属路线构想，细心平衡黄金开球时间、精品庄园、米其林餐桌与伴侣平行安排，并共同打磨至恰到好处。",
      },
      depart: {
        number: "03",
        title: "从容启程无忧",
        body: "从球包全程转运、私人专车接送到葡萄牙与西班牙两地礼宾团队的贴身照应，一切细节都在幕后安静运转。",
      },
    },
  },
  faq: {
    eyebrow: "出行须知",
    heading: "旅者常问的几个问题。",
    lead: "关于差点要求、球包接送、伴侣安排与出行季节的实用说明，让行前准备和旅途本身一样轻松。",
    items: {
      handicap: {
        q: "打伊比利亚的锦标赛球场需要什么差点水平？",
        a: "葡萄牙与西班牙大多数顶级球会欢迎持有官方差点证明的球友（通常男士 28 以内、女士 36 以内，少数经典大赛球场要求 24/32）。我们会结合同组球友的水平合理挑选球场与发球台，让每位旅者都打得尽兴。",
      },
      clubs: {
        q: "球包转运、专车接送和球童如何安排？",
        a: "从落地机场到每一座球场，您的球包都由私人专车或专人行李团队无缝转运，每场开球前都会清洁擦拭并提前备妥。前导球童、步行球童或球车均会按球会传统与您的习惯提前预订。",
      },
      companions: {
        q: "不打球的伴侣平行行程是如何运作的？",
        a: "不打球的伴侣同样拥有同等深度的专属日程——私人艺术史学者导览、美食手作、海滨疗愈与庄园拜访——并在时间上与打球日程默契衔接，午餐或傍晚小酌时自然重聚。",
      },
      seasons: {
        q: "什么时候最适合去伊比利亚体验高尔夫与慢旅行？",
        a: "春季（3 月至 5 月，涵盖 3 月中旬瓦伦西亚法雅节）与秋季（9 月至 11 月）最为理想：果岭状态极佳，大西洋与地中海气候温润宜人，也恰逢葡萄丰收与当地节庆季。",
      },
      booking: {
        q: "建议提前多久开始规划？",
        a: "通常建议提前三至六个月联系我们，尤其是春季法雅节档期、秋季黄金周，以及一位难求的米其林餐厅或精品庄园整栋包场。若出发时间较近，我们也会视档期尽力为您协调定制。",
      },
    },
  },
  concierge: {
    eyebrow: "直连礼宾",
    heading: "直接与我们的伊比利亚旅行顾问对话。",
    lead: "如果想先发一条简短留言再约通话，欢迎通过您习惯的方式随时联系我们的旅行总监。",
    email: {
      label: "电子邮箱",
      value: "concierge@albatross-society.com",
      note: "48 小时内亲自回复",
    },
    whatsapp: {
      label: "WhatsApp",
      value: "+34 910 000 000",
      note: "直连礼宾席 · 欧洲中部时间",
    },
    wechat: {
      label: "微信 WeChat",
      value: "AlbatrossSociety",
      note: "中文与英文双语礼宾",
    },
  },
  privacyPage: {
    eyebrow: "审慎与信赖",
    heading: "隐私与保密承诺",
    lead: "低调与保密，是私人定制旅行的基石。本政策清晰说明您在向 Albatross Society 咨询时我们收集的有限信息，以及我们如何妥善守护。",
    updatedLabel: "最近更新",
    updatedDate: "2026年4月1日",
    sections: {
      collection: {
        title: "一、我们收集的信息",
        body: "当您提交私人咨询或与我们的礼宾团队联系时，我们仅收集您主动提供的信息——例如您的姓名、电子邮箱、偏好季节、同行人数、感兴趣的路线，以及您为帮助我们规划行程而留下的备注。我们不使用侵扰性的第三方广告追踪工具。",
      },
      use: {
        title: "二、信息的使用方式",
        body: "您的信息仅用于回复您的咨询、为您构思专属旅行方案，并在您确认行程后与我们信赖的伊比利亚球会、精品庄园、餐厅及私人专车伙伴协调预订。我们绝不出售、出租或交易任何客户资料。",
      },
      retention: {
        title: "三、保密与留存期限",
        body: "所有客户往来记录与旅行偏好均经安全存储，仅限获授权的 Albatross Society 旅行总监查阅。我们仅在为您提供旅行规划服务或履行适用法律义务所需的期限内保留相关记录，期满后将安全删除。",
      },
      rights: {
        title: "四、您的隐私权利",
        body: "依据适用的欧洲通用数据保护条例（GDPR）及相关国际数据保护法规，您随时有权要求查阅、更正或删除您的个人信息，也可随时撤回后续联系同意。每一项请求我们都将迅速、顺畅地妥善处理。",
      },
      contact: {
        title: "五、联系我们的礼宾团队",
        body: "如您对隐私保护、个人资料查阅或保密安排有任何疑问，欢迎直接致信 concierge@albatross-society.com，我们的旅行总监将亲自回复您。",
      },
    },
  },
  notFound: {
    heading: "404",
    description: "您找的页面好像打偏出了球道。不如先回到首页，继续看看我们的伊比利亚路线。",
    backHome: "回到首页",
  },
  footer: {
    tagline: "葡萄牙与西班牙私人高尔夫与慢旅行定制。",
    exploreHeading: "探索旅程",
    societyHeading: "关于我们",
    exploreJourney: "伊比利亚旅程",
    contactUs: "预约咨询",
    privacy: "隐私与保密承诺",
    copyright: "© 2026 Albatross Society. 保留所有权利。",
  },
} as const satisfies Dictionary;
