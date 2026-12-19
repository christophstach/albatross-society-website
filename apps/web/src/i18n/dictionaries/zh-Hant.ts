import type { Dictionary } from "./en";

export const zhHant = {
  adminAuth: {
    title: "管理員登入",
    description: "登入以管理 Albatross Society 的行程和私人旅行諮詢。",
    signIn: "使用 Google 登入",
    unauthorized: "此 Google 帳戶沒有管理員權限。請使用已獲授權的帳戶。",
    cancelled: "已取消 Google 登入。您可以再試一次。",
    connecting: "正在登入…",
    back: "返回 Albatross Society",
    unavailable: "管理員登入暫時無法使用，請稍後再試。",
    failed: "登入失敗，請重試。",
    loading: "正在載入管理後台…",
    redirecting: "正在重新導向至管理員登入頁面…",
    sessionError: "無法驗證管理員登入狀態。",
    retry: "重試",
    signOut: "登出",
    signingOut: "正在登出…",
    signOutError: "無法確認是否已登出，請再次登出。",
  },
  a11y: {
    skipToContent: "跳至主要內容",
    loading: "載入中…",
    openMenu: "開啟導覽選單",
    closeMenu: "關閉導覽選單",
    primaryNav: "主導覽列",
    footerNav: "頁尾導覽",
    languageSwitcher: "語言切換",
    routeMapLabel: "橫跨伊比利半島四大區域的旅程路線",
    themeToggle: "介面主題",
    themeLight: "淺色",
    themeDark: "深色",
    themeSystem: "自動",
  },
  meta: {
    siteName: "Albatross Society",
    homeLabel: "首頁",
    homeTitle: "葡萄牙與西班牙私人高爾夫之旅",
    homeDescription:
      "量身規劃葡萄牙與西班牙私人高爾夫之旅，串聯 Oitavos Dunes、Dunas Comporta、Valderrama 與 El Saler 等名門球場、在地餐桌、小體量莊園，以及不打球旅伴的平行行程。",
    homeAlt: "伊比利半島的濱海高爾夫球場",
    journeysTitle: "葡萄牙與西班牙高爾夫旅遊路線",
    journeysDescription:
      "認識葡萄牙與西班牙的私人高爾夫路線，從里斯本與孔波爾塔一路延伸至索托格蘭德與瓦倫西亞，專為 2 至 12 人獨立成行規劃。",
    journeysAlt: "孔波爾塔沙丘上的松樹",
    experiencesTitle: "伊比利高爾夫、美食與文化體驗",
    experiencesDescription:
      "將伊比利錦標賽球場的清晨揮桿，與赫雷斯酒莊探訪、海岸海鮮午餐和小體量莊園住宿結合起來，兼顧球友與同行旅伴。",
    experiencesAlt: "暮色中俯瞰葡萄園的晚餐",
    aboutTitle: "關於我們的高爾夫旅遊顧問團隊",
    aboutDescription:
      "了解 Albatross Society 如何規劃葡萄牙與西班牙私人高爾夫與人文旅行、最佳出發季節，以及我們反覆造訪的球場與旅宿。",
    aboutAlt: "歷史莊園庭院中的泳池",
    inquireTitle: "預約私人高爾夫旅遊諮詢",
    inquireDescription:
      "告訴我們大致日期、同行人數與想打的球場，一起規劃您的葡萄牙與西班牙私人高爾夫行程。",
    inquireAlt: "索托格蘭德庭院中的餐桌",
    privacyTitle: "隱私與保密承諾",
    privacyDescription: "了解 Albatross Society 如何妥善處理您的聯絡資料、旅遊偏好與私人諮詢紀錄。",
    privacyAlt: "深墨色背景上的 Albatross Society 字標",
    iberiaTitle: "漫遊伊比利高爾夫之旅：從里斯本到瓦倫西亞",
    iberiaDescription:
      "從里斯本經孔波爾塔、阿爾加維與索托格蘭德抵達瓦倫西亞，為 2 至 12 位旅人私人規劃的 10–14 天伊比利高爾夫路線。",
    iberiaAlt: "里斯本與辛特拉附近的海崖球道",
    notFoundTitle: "找不到頁面",
  },
  nav: {
    journeys: "旅程路線",
    experiences: "旅行體驗",
    about: "關於我們",
    inquire: "諮詢行程",
    exploreCta: "諮詢行程",
  },
  hero: {
    eyebrow: "葡萄牙與西班牙 · 私人高爾夫旅行",
    title: "用真正舒服的步調，打穿葡萄牙與西班牙。",
    subtitle:
      "從卡斯凱什與孔波爾塔的大西洋林克斯，到索托格蘭德的栓皮櫟球道與瓦倫西亞南岸松林——專為 2 至 12 人私人成行，也為不打球的旅伴安排同等完整的白日行程。",
    primaryCta: "查看伊比利路線",
    secondaryCta: "開始溝通行程",
    factCircleLabel: "同行規模",
    factCircleValue: "2–12 位，全程獨立成行",
    factRegionLabel: "涵蓋區域",
    factRegionValue: "里斯本 · 孔波爾塔 · 索托格蘭德 · 瓦倫西亞",
    factPaceLabel: "推薦季節",
    factPaceValue: "3–5 月與 9–11 月",
    imageAlt: "晨光灑落在傘松與大西洋懸崖環抱的伊比利海濱高爾夫球道上",
  },
  approach: {
    eyebrow: "我們的做法",
    heading: "少換飯店，早些開球，把下午留給餐桌與城市。",
    lead: "多數高爾夫行程七天硬塞六場球，最後記住的只有機場高速和車窗外的風景。",
    body: "我們照著自己真正喜歡的旅行方式來排行程：每個落腳處住三到四晚，順著海風挑上午開球，下午留白——去卡斯凱什吃一頓長長的海鮮午餐，去赫雷斯老酒窖嚐桶邊雪莉，或在阿爾法瑪老城慢慢走。每一趟都只為您這一組人服務，沒有併團，也沒有固定團期。",
  },
  differentWay: {
    eyebrow: "同行旅伴",
    heading: "從第一稿起，就同時為球友與不打球的旅伴規劃。",
    paragraph1:
      "傳統高爾夫團裡，不打球的旅伴常只能待在飯店泳池邊，或拿著一張購物清單打發時間。我們把上午拆成兩條同樣紮實的線：球友在 Oitavos Dunes 或 Valderrama 揮桿的四小時裡，旅伴可以跟著建築學者逛里斯本、拜訪辛特拉陶藝工作室，或和在地主廚逛安達盧西亞早市。",
    paragraph2:
      "下午一點半在海邊或城裡會合，點一瓶冰鎮阿爾巴利諾白酒或曼薩尼亞雪莉，邊吃午飯邊聊各自上午的見聞，剩下的半天一起慢慢度過。",
    imageAlt: "陽光溫潤的伊比利精品莊園石砌庭院，正為午後餐桌做好準備",
    imageCaption: "大西洋海岸與安達盧西亞山谷之間的莊園庭院午後。",
  },
  acrossIberia: {
    eyebrow: "漫遊伊比利",
    heading: "從大西洋到地中海的四站路線。",
    intro:
      "一條 10 至 14 天的私人路線，串聯葡萄牙大西洋岸、西班牙南部經典球場腹地與瓦倫西亞地中海沿岸。",
    golfLabel: "球場",
    cultureLabel: "餐桌與人文",
    stayLabel: "旅宿",
    inquireChapter: "諮詢這一段行程",
    stops: {
      lisbon: {
        number: "01",
        region: "葡萄牙 · 大西洋海岸",
        title: "里斯本與辛特拉",
        summary:
          "從塔霍河注入大西洋的地方出發。在卡斯凱什海濱球場與里斯本彩磚山城之間住上三晚，慢慢調完時差，不急著南下。",
        golf: "直面大西洋懸崖的 Oitavos Dunes，以及辛特拉山麓的 Penha Longa。",
        culture: "阿爾法瑪私人建築步行導覽、小體量法朵現場與卡斯凱什炭烤多寶魚。",
        stay: "修復考究的里斯本歷史宅邸與辛特拉山間小旅宿。",
      },
      algarve: {
        number: "02",
        region: "葡萄牙 · 孔波爾塔與南部",
        title: "孔波爾塔與阿爾加維",
        summary:
          "一路向南穿過稻田與傘松林，先打孔波爾塔的純粹沙丘林克斯，再前往東阿爾加維的石灰岩海灣與沙洲瀉湖。",
        golf: "傘松沙丘間的 Dunas Comporta，以及東阿爾加維山谷中的 Monte Rei。",
        culture: "乘船遊覽里亞福爾莫薩瀉湖、探訪阿連特茹橄欖油磨坊與海灘赤腳午餐。",
        stay: "孔波爾塔松林沙丘別墅與東阿爾加維小型莊園。",
      },
      andalusia: {
        number: "03",
        region: "西班牙 · 安達盧西亞",
        title: "索托格蘭德與安達盧西亞",
        summary:
          "跨過邊境進入西班牙大賽底蘊最深厚的高爾夫腹地。清晨在百年栓皮櫟樹下開球，午後驅車進山，拜訪白色山城與家族雪莉酒莊。",
        golf: "Real Club Valderrama、Real Club de Golf Sotogrande 與 Finca Cortesin。",
        culture: "赫雷斯家族酒窖桶邊品飲、卡薩雷斯白色山城漫步與庭院晚宴。",
        stay: "俯瞰直布羅陀海峽的安達盧西亞農莊與山間小旅宿。",
      },
      valencia: {
        number: "04",
        region: "西班牙 · 地中海海岸",
        title: "瓦倫西亞與法雅節",
        summary:
          "在地中海邊的 El Saler 沙丘林克斯收尾。若選在三月中旬出發，最後幾天正逢瓦倫西亞法雅節——巨型街頭雕塑、正午鞭炮慶典與開放的匠人工坊。",
        golf: "坐落於海松與阿爾布費拉瀉湖沙丘之間的 Parador de El Saler。",
        culture: "三月探訪法雅節雕塑工坊、私人陽台觀禮，逛中央市場並品嚐柴火瓦倫西亞海鮮飯。",
        stay: "瓦倫西亞老城精品宅邸或阿爾布費拉松林畔的靜謐旅宿。",
      },
    },
  },
  experiences: {
    eyebrow: "我們看重的四件事",
    heading: "決定一趟球旅質感的細節。",
    lead: "好的路線離不開順應風向的開球時段、真正好吃的餐廳、有個性小旅宿，以及可靠的在地引薦。",
    cta: "看看典型的一天",
    items: {
      golf: {
        number: "01",
        title: "標竿級球場",
        description:
          "提前鎖定 Oitavos Dunes、Dunas Comporta、Monte Rei、Valderrama 與 El Saler 的上午黃金開球時段，球具轉運與桿弟預約在抵達前全部落妥。",
        imageAlt: "晨光灑在成熟栓皮櫟與海岸松林環繞的寬闊綠色高爾夫球道上",
      },
      destinations: {
        number: "02",
        title: "真實的在地引薦",
        description:
          "和在地建築師一起走阿爾法瑪，在赫雷斯酒窖聽釀酒師開桶，或在三月初走進瓦倫西亞法雅匠人的工坊——小規模、面對面，而不是遊覽車打卡。",
        imageAlt: "暮色中的伊比利歷史廣場，石灰岩立面、鍛鐵路燈與棕櫚樹相映",
      },
      gastronomy: {
        number: "03",
        title: "餐廳與酒窖",
        description:
          "把一位難求的米其林餐廳和接地氣的海邊小館穿插安排：卡斯凱什的鵝頸藤壺、孔波爾塔的海鮮飯、赫雷斯陳年雪莉，以及瓦倫西亞郊外的柴火大鍋飯。",
        imageAlt: "俯瞰伊比利梯田葡萄園的戶外晚餐長桌",
      },
      stays: {
        number: "04",
        title: "小體量宅邸與莊園",
        description:
          "挑的是二十間房上下的歷史老宅、松林別墅與家族農莊——採光好、私密，離球場車程短，而且每站住滿三四晚，不必隔天打包。",
        imageAlt: "陽光清朗的伊比利莊園庭院泳池，四周環繞石灰岩拱廊與橄欖樹",
      },
    },
  },
  fieldNote: {
    eyebrow: "實地筆記 · 安達盧西亞，十月",
    heading: "08:40 在 Valderrama 開球，17:30 抵達赫雷斯。",
    body: "在西班牙南部，一整天的步調取決於萊萬特風向與當地偏晚的晚餐時間。早上 8 點 40 在 Real Club Valderrama 開球，果嶺緊實、栓皮櫟球道風勢平穩，剛好避開午後海峽吹來的大風。下午 1 點半在碼頭邊的陰涼露台吃一尾炭烤海鱸魚；5 點半專車駛入赫雷斯一座家族雪莉酒窖，直接從橡木桶裡取酒品飲，晚上 9 點再從容入座晚餐。",
    meta: "索托格蘭德至赫雷斯 · 穿行洛斯阿爾科諾卡萊斯自然公園約 75 分鐘",
  },
  directory: {
    eyebrow: "伊比利名錄",
    heading: "我們反覆回去的球場、旅宿與餐桌。",
    lead: "一份涵蓋葡萄牙與西班牙四大區域的實用參考。每次行程都會依開球檔期、季節與您的停留天數重新組合。",
    colRegion: "區域",
    colCourses: "代表球場",
    colAwayFromGolf: "球場之外",
    colStays: "常見旅宿",
    rows: {
      lisbon: {
        region: "里斯本與卡斯凱什",
        courses: "Oitavos Dunes · Penha Longa · West Cliffs",
        away: "阿爾法瑪建築漫步 · 辛特拉宮殿 · 卡斯凱什海鮮午餐",
        stays: "里斯本歷史老宅與辛特拉山間莊園",
      },
      comporta: {
        region: "孔波爾塔與阿爾加維",
        courses: "Dunas Comporta · Monte Rei · Quinta do Lago South",
        away: "里亞福爾莫薩出海 · 阿連特茹橄欖油磨坊 · 孔波爾塔海灘燒烤",
        stays: "松林沙丘別墅與東阿爾加維莊園",
      },
      andalusia: {
        region: "索托格蘭德與安達盧西亞",
        courses: "Real Club Valderrama · RCG Sotogrande · Finca Cortesin",
        away: "赫雷斯雪莉酒窖 · 卡薩雷斯與貝赫爾山城 · 安達盧西亞馬術莊園",
        stays: "白色農莊宅邸與直布羅陀海峽上方山居",
      },
      valencia: {
        region: "瓦倫西亞與阿爾布費拉",
        courses: "Parador de El Saler · Club de Golf Escorpión",
        away: "三月法雅節工坊 · 中央市場 · 阿爾布費拉傳統米飯廚房",
        stays: "老城區精品宅邸與海岸松林靜居",
      },
    },
  },
  calendar: {
    eyebrow: "出行季節",
    heading: "伊比利最適合打球的時段。",
    lead: "我們主推春秋兩季：草坪緊實、午間氣溫在 18°C 至 25°C 之間，海邊城鎮也沒有盛夏的擁擠。",
    windows: {
      march: {
        period: "三月中旬",
        title: "瓦倫西亞與法雅節",
        body: "上午在 El Saler 打林克斯，中午在私人陽台觀看廣場鞭炮慶典，並在焚燒夜前探訪法雅匠人工坊。",
      },
      spring: {
        period: "四月 – 五月",
        title: "大西洋岸與安達盧西亞",
        body: "日照拉長、阿連特茹山坡滿眼綠意，趁盛夏到來前在 Oitavos Dunes、Dunas Comporta 與 Valderrama 享受清爽晨球。",
      },
      autumn: {
        period: "九月 – 十一月",
        title: "豐收季與半島全景",
        body: "海水仍暖，赫雷斯與杜羅河谷正值採收季，西班牙南部與阿爾加維的果嶺處於全年最佳狀態。",
      },
    },
  },
  inquiry: {
    eyebrow: "私人諮詢",
    heading: "說說您的初步想法。",
    lead: "告訴我們大致的出發時間、同行人數，以及心裡想打的球場或城市。旅遊顧問會在兩個工作天內親自回覆您。",
    detailGroupLabel: "同行規模",
    detailGroupValue: "2 至 12 位，全程私人獨立成行",
    detailSeasonLabel: "推薦檔期",
    detailSeasonValue: "3–5 月（含三月法雅節）與 9–11 月",
    detailConciergeLabel: "回覆時效",
    detailConciergeValue: "48 小時內顧問一對一回覆",
    nameLabel: "您的姓名",
    namePlaceholder: "例如：林小姐 / 林先生",
    emailLabel: "電子郵件",
    emailPlaceholder: "claire@example.com",
    journeyLabel: "感興趣的路線",
    journeyBespokeOption: "私人訂製 / 全新規劃行程",
    seasonLabel: "偏好的出行季節",
    seasonSpring: "春季（3–5 月，含瓦倫西亞法雅節）",
    seasonAutumn: "秋季（9–11 月）",
    seasonCustom: "時間彈性 / 自訂日期",
    partyLabel: "同行人數",
    partyCouple: "伴侶或雙人同行（2 位）",
    partySmallGroup: "家人與好友小聚（4–8 位）",
    partyPrivateClub: "私人球會好友圈（8–12 位）",
    interestLabel: "行程側重",
    interestGolfAndCulture: "高爾夫、美食與人文均衡搭配",
    interestGolfFocus: "以錦標賽級高爾夫為主",
    interestParallelProgram: "高爾夫 + 不打球旅伴專屬安排",
    messageLabel: "備註與心儀球場",
    messagePlaceholder: "歡迎寫下想打的球場、大致差點、是否有不打球的旅伴、喜歡的酒莊或預計日期…",
    submitCta: "送出諮詢",
    submittingCta: "正在送出…",
    privacyNote: "您的資料嚴格保密，僅用於為您準備行程方案。",
    privacyLink: "隱私政策",
    errorNameRequired: "請留下您的姓名，方便我們稱呼您。",
    errorEmailInvalid: "請填寫有效的電子郵件地址，方便顧問與您聯繫。",
    errorSubmitFailed: "暫時無法送出您的訊息，請稍後再試一次。",
    successTitle: "已收到您的留言。",
    successBody: "我們的伊比利旅遊顧問會仔細查看您的備註，並在 48 小時內親自回覆，約時間細聊。",
    successReset: "再送出一則留言",
  },
  journeysPage: {
    eyebrow: "路線",
    heading: "伊比利旅程",
    lead: "每一趟行程都依您的團隊獨立訂製。我們的核心四站路線從里斯本大西洋岸一路延伸至瓦倫西亞地中海畔。",
    itineraryHeading: "四段路線",
    inclusionsHeading: "我們為您打理的部分",
    inclusions: {
      access: {
        title: "開球時段與球具物流",
        body: "鎖定名門林克斯與錦標賽球會的上午開球時段，專車接送、桿弟預訂與球具門到門轉運一次安排妥當。",
      },
      parallel: {
        title: "不打球旅伴的平行上午",
        body: "為不打球的旅伴單獨規劃建築步行、酒窖拜訪、早市與海岸時光，讓每個上午同樣充實。",
      },
      stays: {
        title: "小體量旅宿與餐廳訂位",
        body: "精選歷史宅邸、松林別墅與鄉間莊園，並提前訂妥米其林餐桌與道地海濱餐廳。",
      },
      transfers: {
        title: "專車司機與城際銜接",
        body: "配足球具空間的賓士專車與熟悉海岸線的司機，亦可在葡西之間銜接私人包機。",
      },
    },
    ctaHeading: "心裡已有大致日期？",
    ctaBody:
      "無論是走完 12 天從里斯本到瓦倫西亞的完整路線，或是圍繞 Valderrama 與法雅節安排 6 晚區域小旅行，每一段都能依您調整。",
    ctaButton: "開始溝通行程",
    collectionEyebrow: "路線",
    collectionHeading: "私人高爾夫旅程",
    collectionLead:
      "我們不鋪攤子做幾十個國家，而是把全部心力放在葡萄牙與西班牙。您可以先看下面的核心四站路線，也能依天數單獨訂製區域小旅行。",
    viewJourneyCta: "查看完整行程",
    inquireJourneyCta: "諮詢這條路線",
    durationLabel: "建議天數",
    seasonLabel: "推薦季節",
    groupSizeLabel: "同行人數",
    stopsLabel: "行經區域",
    backToJourneys: "全部旅程",
    bespokeEyebrow: "單獨規劃",
    bespokeHeading: "區域小旅行與完全訂製",
    bespokeBody:
      "如果只想用六晚專心走里斯本和孔波爾塔，或者單玩索托格蘭德與赫雷斯一週，告訴我們您想打幾場球、待幾天，我們從零排起。",
    bespokeCta: "訂製專屬路線",
  },
  experiencesPage: {
    eyebrow: "球場內外",
    heading: "旅行體驗",
    lead: "一趟難忘的伊比利球旅，走出第十八洞果嶺後的那四個小時，往往和球場上一樣重要。",
    parallelEyebrow: "給不打球的旅伴",
    parallelHeading: "上午各玩各的，中午同桌吃飯。",
    parallelBody:
      "球友清早下場打十八洞的時候，不打球的旅伴和在地建築師、廚師、釀酒師或船長一起度過上午，不必坐在會所裡空等。",
    parallelPoints: {
      culture: {
        title: "建築與工坊",
        body: "辛特拉歷史宮殿早場參觀、里斯本彩磚與陶藝工作室，以及瓦倫西亞法雅節雕塑工坊。",
      },
      dining: {
        title: "早市與雪莉酒窖",
        body: "跟隨在地廚師逛清晨市集、在赫雷斯酒窖嚐陳年橡木桶原酒，以及阿連特茹橄欖油莊園探訪。",
      },
      wellness: {
        title: "海岸與水上時光",
        body: "包船穿行里亞福爾莫薩瀉湖、在孔波爾塔沙丘岸邊散步，或在莊園泳池邊安靜歇一整個下午。",
      },
    },
    pillarHighlights: {
      golf: "開球時段會結合海岸風向與光線來定——像 Oitavos Dunes 這類海風林克斯或 Valderrama 這類錦標賽球場盡量安排早場，換飯店日球具由專人提前轉運。",
      destinations:
        "我們繞開人擠人的制式觀光團，改做直接引薦：在阿爾法瑪約一位建築史學者，去赫雷斯拜訪家族酒莊主人，或在法雅節前幾週走進瓦倫西亞雕塑師的工作室。",
      gastronomy:
        "熱門米其林餐桌會提前數月訂妥，同時穿插孔波爾塔海灘木屋燒烤、卡斯凱什老牌海鮮館和莊園私廚晚宴，吃得講究也不拘束。",
      stays:
        "避開千篇一律的大型度假村，只選小體量歷史宅邸、松林別墅與家族農莊——每個地方留滿三到四晚，真正把行李打開住下來。",
    },
    timeline: {
      eyebrow: "典型日程",
      heading: "一天通常是這樣展開的。",
      lead: "球友與不打球的旅伴上午各自精彩，午飯時在餐桌前自然會合。",
      golferLabel: "球場線",
      companionLabel: "旅伴線",
      sharedLabel: "同行時光",
      slots: {
        morning: {
          time: "08:30 – 12:30",
          golferTitle: "清晨開球",
          golferBody:
            "專車送抵球會，球具已提前就位；從容熱身，趁午後風起之前在清朗晨光裡打完十八洞。",
          companionTitle: "城市漫步或工坊拜訪",
          companionBody:
            "依個人興趣安排里斯本建築漫步、辛特拉私密莊園參觀，或早市與陶藝工作室體驗。",
        },
        midday: {
          time: "13:00 – 15:00",
          title: "海濱悠長午餐",
          body: "在面海露台重新會合，享用當日炭烤鮮魚、鄰近莊園初榨橄欖油與冰鎮葡萄牙白酒或雪莉酒。",
        },
        afternoon: {
          time: "15:30 – 18:30",
          golferTitle: "休整、游泳或短桿練習",
          golferBody: "回到莊園游個泳、做場療程，或者興致來了再輕鬆練一會兒短桿。",
          companionTitle: "出海、品酒或放空",
          companionBody:
            "在里亞福爾莫薩乘船兜風，去赫雷斯老酒窖品飲，或在庭院裡不受打擾地看兩小時書。",
        },
        evening: {
          time: "20:30 以後",
          title: "按伊比利時間吃晚飯",
          body: "慢慢享用時令主廚菜單、莊園庭院晚餐或在地海鮮館，不用為了隔天的早班巴士匆忙離席。",
        },
      },
    },
  },
  aboutPage: {
    eyebrow: "關於我們",
    heading: "Albatross Society",
    lead: "一家只專注葡萄牙與西班牙的私人高爾夫與人文旅遊顧問機構。",
    storyHeading: "為什麼我們只深耕伊比利半島。",
    storyP1:
      "多數高爾夫旅行社同時做幾十個國家，用著相似的飯店名單，排著六天六場球的緊湊行程。我們選擇只做深一個半島：葡萄牙與西班牙把歐洲最穩定、最耐打的海岸林克斯和錦標賽球場，與極佳的餐飲、葡萄酒和建築濃縮在舒適的車程之內。",
    storyP2:
      "我們在里斯本、孔波爾塔、安達盧西亞與瓦倫西亞直接對接球會秘書處、小體量莊園主理人、在地司機與文化嚮導，不經層層轉包，也不套用制式產品，只為您這一組人做好每一處銜接。",
    valuesHeading: "我們的規劃原則",
    values: {
      unhurried: {
        title: "每站住滿三到四晚",
        body: "減少折騰行李的次數，兩場球之間有充分恢復，也真有時間熟悉一座城或一片海岸。",
      },
      intimate: {
        title: "只做私人獨立成行",
        body: "每趟僅服務您自己的 2 至 12 人小圈子，開球時間、餐食步調與行程細節隨時可調。",
      },
      authentic: {
        title: "只推親自跑過的地方",
        body: "從孔波爾塔的沙丘球道到瓦倫西亞的法雅節工坊，每一家球會、旅宿和餐廳都來自實地往來。",
      },
    },
  },
  inquirePage: {
    eyebrow: "聯絡我們",
    heading: "私人諮詢",
    lead: "每一趟行程都從一封簡短的電子郵件或一次通話開始。歡迎留下大致日期與想法，我們會親自回覆。",
  },
  process: {
    eyebrow: "合作方式",
    heading: "從第一封留言到第一洞開球。",
    lead: "所有路線都圍繞您的時間、差點與興趣量身排期，而非套用現成團期。",
    steps: {
      consult: {
        number: "I",
        title: "初次溝通",
        body: "告訴我們目標季節、同行人數、大致差點與必打球場。我們在 48 小時內回覆並約一次簡短通話。",
      },
      compose: {
        number: "II",
        title: "初稿路線與打磨",
        body: "數日內發出一份清晰的逐日方案，涵蓋球場、旅宿、旅伴上午日程與參考預算，一起微調到完全合意。",
      },
      depart: {
        number: "III",
        title: "落實預訂與全程照應",
        body: "鎖定開球時段、桿弟、專車與餐廳訂位，在您身處葡萄牙與西班牙期間全程保持直連支援。",
      },
    },
  },
  faq: {
    eyebrow: "常見問題",
    heading: "出發前大家最常問的幾件事。",
    lead: "關於差點證明、球具轉運、不打球旅伴與提前預訂時間的直接解答。",
    items: {
      handicap: {
        q: "打伊比利的錦標賽球場需要什麼差點水準？",
        a: "葡萄牙與西班牙大多數頂級球會要求持有官方差點證明——通常男士 28 以內、女士 36 以內，Real Club Valderrama 等少數大賽球場要求 24/32。我們會依同組球友水準搭配球場與發球台。",
      },
      clubs: {
        q: "球具轉運、專車和桿弟怎麼安排？",
        a: "球具隨私人專車或獨立行李車在飯店間無縫轉運，每場開球前提前備妥。前導桿弟、步行桿弟或球車會在預訂開球時段時一併落實。",
      },
      companions: {
        q: "不打球的旅伴平行日程怎麼運作？",
        a: "不打球的旅伴擁有獨立的上午私人安排——在地建築學者、工坊、早市或海岸時光——時間上卡在下午 1 點左右收尾，方便大家會合吃午飯。",
      },
      seasons: {
        q: "一年中什麼時候去最好？",
        a: "春季（3 月至 5 月，含三月中旬瓦倫西亞法雅節）與秋季（9 月至 11 月）草坪狀態最好，氣溫舒適，也是當地飲食與葡萄採收最熱鬧的季節。",
      },
      booking: {
        q: "建議提前多久開始籌備？",
        a: "提前三到六個月最為穩妥——尤其是三月法雅節檔期、十月索托格蘭德黃金開球時段，以及只有十幾間房的小體量莊園。若時間較緊，也可視球場餘位盡量協調。",
      },
    },
  },
  concierge: {
    eyebrow: "直接聯繫",
    heading: "用您習慣的方式聯繫我們。",
    lead: "如果想先發一段簡短訊息再填表單，歡迎直接用中文或英文聯繫我們的伊比利顧問席。",
    email: {
      label: "電子郵件",
      value: "concierge@albatross-society.com",
      note: "48 小時內親自回覆",
    },
    call: {
      label: "私人通話",
      value: "預約制",
      note: "電郵約定時段 · 兼顧歐洲與亞洲時區",
    },
    wechat: {
      label: "微信 WeChat",
      value: "AlbatrossSociety",
      note: "中文與英文雙語顧問",
    },
  },
  privacyPage: {
    eyebrow: "隱私",
    heading: "隱私與保密承諾",
    lead: "說明我們在為您規劃私人旅行時如何妥善處理您提供的資料。",
    updatedLabel: "最近更新",
    updatedDate: "2026年4月1日",
    sections: {
      collection: {
        title: "一、我們收集的資料",
        body: "當您送出諮詢或寄送電子郵件時，我們僅收集您主動提供的資料——姓名、電子郵件、偏好日期、同行人數、感興趣的路線與行程備註。我們不使用第三方廣告追蹤工具。",
      },
      use: {
        title: "二、資料的使用方式",
        body: "您的資料僅用於回覆諮詢、準備旅遊方案，並在確認後與葡萄牙和西班牙的球會、旅宿、餐廳及專車夥伴落實預訂。我們絕不出售或出租客戶資料。",
      },
      retention: {
        title: "三、保密與保存期限",
        body: "客戶往來與旅遊偏好均安全保存，僅限獲授權的 Albatross Society 顧問查閱。紀錄僅在為您服務或履行法律義務所需期間留存，期滿後予以刪除。",
      },
      rights: {
        title: "四、您的隱私權利",
        body: "依據 GDPR 及適用的國際資料保護法規，您隨時有權要求查閱、更正或刪除個人資料，或撤回後續聯繫同意。",
      },
      contact: {
        title: "五、聯絡方式",
        body: "如有任何隱私疑問或資料請求，請直接寄信至 concierge@albatross-society.com。",
      },
    },
  },
  notFound: {
    heading: "404",
    description: "這個頁面已經出界了。先回首頁看看我們的葡萄牙與西班牙高爾夫路線吧。",
    backHome: "返回首頁",
  },
  footer: {
    tagline: "專注葡萄牙與西班牙的私人高爾夫與人文旅行。",
    exploreHeading: "探索",
    societyHeading: "關於",
    exploreJourney: "漫遊伊比利",
    contactUs: "私人諮詢",
    privacy: "隱私與保密承諾",
    copyright: "© 2026 Albatross Society. 保留所有權利。",
  },
} as const satisfies Dictionary;
