import type { Dictionary } from "./en";

export const zhHant = {
  adminAuth: {
    title: "管理員登入",
    description: "登入以管理 Albatross Society 的行程和私人旅行諮詢。",
    email: "電子郵件地址",
    password: "密碼",
    firstLogin: "首次登入或重設密碼時，請在兩個欄位都填入電子郵件地址。",
    approvalTitle: "授權此瀏覽器",
    approvalHint:
      "請將此代碼傳給網站擁有者以申請授權。保持此分頁開啟，並在授權後 15 分鐘內設定密碼。",
    browserCode: "瀏覽器代碼",
    copyCode: "複製代碼",
    copied: "已複製代碼",
    approved: "授權後繼續",
    cancelSetup: "取消設定",
    notApproved: "此代碼尚未獲授權或已過期。請聯絡網站擁有者。",
    setupHint: "請設定與電子郵件地址不同的密碼，長度為 20 至 128 個字元。",
    setupChangeFailed: "無法儲存密碼。請檢查授權時間後再試。",
    changeTitle: "設定新密碼",
    passwordHint: "請將臨時密碼變更為其他密碼，長度為 20 至 128 個字元，才能進入管理後台。",
    temporaryPassword: "臨時密碼",
    newPassword: "新密碼",
    confirmPassword: "確認新密碼",
    savePassword: "儲存密碼",
    savingPassword: "正在儲存密碼…",
    mismatch: "兩次輸入的新密碼不一致。",
    invalidPassword: "請使用其他密碼，長度為 20 至 128 個字元，且不含換行符號。",
    changeFailed: "無法儲存新密碼。請檢查臨時密碼並重試。",
    changed: "密碼已儲存。請使用新密碼重新登入。",
    expired: "登入已失效，請重新登入。",
    signIn: "登入",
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
    themeLight: "淺色模式",
    themeDark: "深色模式",
    themeSystem: "跟隨系統",
  },
  meta: {
    siteName: "Albatross Society",
    homeTitle: "首頁",
    homeDescription:
      "專為喜歡慢慢玩的旅人量身規劃葡萄牙與西班牙私人高爾夫與生活美學之旅——將錦標賽球場、米其林美食、歷史莊園旅宿，以及不打球旅伴的專屬安排自然融為一體。",
    journeysTitle: "伊比利旅程",
    journeysDescription:
      "從里斯本與阿爾加維出發，一路走到索托格蘭德與瓦倫西亞，為私密小圈子量身打造的伊比利高爾夫與人文路線。",
    experiencesTitle: "精彩體驗",
    experiencesDescription:
      "在錦標賽級球場揮桿，走進伊比利歷史名城、米其林餐廳與精品莊園，也為不打球的同行旅伴準備同樣精彩的專屬體驗。",
    aboutTitle: "關於我們",
    aboutDescription:
      "Albatross Society 是一家專注於葡萄牙與西班牙的私人旅行顧問團隊，帶您以不趕路的節奏，體驗道地的高爾夫與在地生活。",
    inquireTitle: "預約諮詢",
    inquireDescription:
      "和我們的伊比利旅行顧問聊聊您的想法，為您的家人或好友量身規劃一趟專屬的高爾夫與生活美學之旅。",
    privacyTitle: "隱私與保密承諾",
    privacyDescription:
      "了解 Albatross Society 如何審慎妥善地保護您的個人資料、私人諮詢紀錄與旅行偏好。",
    notFoundTitle: "找不到頁面",
  },
  nav: {
    journeys: "伊比利旅程",
    experiences: "精彩體驗",
    about: "關於我們",
    inquire: "預約諮詢",
    exploreCta: "聊聊您的行程",
  },
  hero: {
    eyebrow: "葡萄牙與西班牙 · 私人高爾夫與慢旅",
    title: "把時間留給球場、風景，和一場不趕路的旅行。",
    subtitle:
      "從里斯本與孔波爾塔的大西洋懸崖，到索托格蘭德的栓皮櫟球道，再到陽光燦爛的瓦倫西亞海岸——我們把好球場、好餐廳與在地生活串成一趟真正放鬆的伊比利之旅。",
    primaryCta: "看看伊比利路線",
    secondaryCta: "預約一對一諮詢",
    factCircleLabel: "同行人數",
    factCircleValue: "伴侶、家人與好友小團（2–12 位）",
    factRegionLabel: "行經地區",
    factRegionValue: "里斯本 · 阿爾加維 · 安達盧西亞 · 瓦倫西亞",
    factPaceLabel: "旅行節奏",
    factPaceValue: "輕鬆不趕路 · 旅伴專屬安排",
    imageAlt: "晨光灑落在傘松與大西洋懸崖環抱的伊比利海濱高爾夫球道上",
  },
  approach: {
    eyebrow: "我們的旅行方式",
    heading: "不只是去打幾場球，而是真正住進伊比利的日常裡。",
    lead: "這趟旅程，是為既享受揮桿樂趣，也捨不得錯過海邊一頓悠長午餐的人準備的。",
    body: "每一次出發，我們都會依照季節、陽光與當地的節奏慢慢安排。上午在經典球場揮桿，或在靜謐莊園裡度過清閒時光；下午逛逛老城建築、拜訪酒莊，晚上坐進值得專程飛一趟的好餐廳——不趕景點，也不湊熱鬧。",
  },
  differentWay: {
    eyebrow: "不一樣的打球旅行",
    heading: "打球的人盡興，不打球的旅伴同樣精彩。",
    paragraph1:
      "很多高爾夫旅行裡，不打球的旅伴常常只能在一旁等待。在 Albatross Society，我們從一開始就把同行者的體驗放在同等重要的位置——在里斯本跟著藝術史學者逛老城、去辛特拉看私密園林、在孔波爾塔海邊享受療癒時光，或在安達盧西亞逛逛早市、品嚐在地風味。",
    paragraph2:
      "等傍晚大家重新聚在一起，倒上一杯當地好酒，配著時令料理聊聊各自白天的見聞——同一趟旅程，每個人都能帶回屬於自己的好故事。",
    imageAlt: "陽光溫潤的伊比利精品莊園石砌庭院，正為一場輕鬆的午後品飲聚會擺好桌席",
    imageCaption: "大西洋海岸與安達盧西亞山谷之間的私密莊園露台。",
  },
  acrossIberia: {
    eyebrow: "漫遊伊比利",
    heading: "從大西洋到地中海的四段風景。",
    intro:
      "一路穿過葡萄牙與西班牙南部，從海風吹拂的沙丘球場、陽光充沛的南方山谷，一直走到熱情又自在的瓦倫西亞海岸。",
    golfLabel: "高爾夫",
    cultureLabel: "人文與美食",
    stayLabel: "精選旅宿",
    playRoute: "播放路線",
    pauseRoute: "暫停播放",
    inquireChapter: "諮詢這一站行程",
    stops: {
      lisbon: {
        number: "01",
        region: "葡萄牙 · 大西洋海岸",
        title: "里斯本與辛特拉",
        summary:
          "從大西洋海風吹拂的彩磚老城與雲霧繚繞的辛特拉山丘開始。先打幾場視野開闊的海岸球場，感受老派而溫暖的歐陸待客之道，慢慢切入伊比利的節奏。",
        golf: "沿著辛特拉與卡斯凱什海岸延展的懸崖與松林錦標賽球場。",
        culture: "阿爾法瑪老城私人建築漫步、法朵音樂之夜，還有米其林星級大西洋海鮮。",
        stay: "用心修復的歷史宮殿旅宿，以及俯瞰塔霍河的靜謐山居宅邸。",
      },
      algarve: {
        number: "02",
        region: "葡萄牙 · 孔波爾塔與南部海岸",
        title: "孔波爾塔與阿爾加維",
        summary:
          "一路向南，經過稻田、細軟的白沙丘與金色石灰岩海灣。這裡的球場彷彿順著海岸地形自然長出來一樣，打起來格外自在。",
        golf: "藏在孔波爾塔傘松林裡的純粹沙丘林克斯，以及東阿爾加維口碑極佳的懸崖球場。",
        culture: "在里亞福爾莫薩包船出海、去莊園品嚐初榨橄欖油，再赤腳吃一頓海灘午餐。",
        stay: "設計感十足的沙丘隱世旅宿，以及被松林環抱的私密海濱莊園。",
      },
      andalusia: {
        number: "03",
        region: "西班牙 · 南方風情",
        title: "索托格蘭德與安達盧西亞",
        summary:
          "來到西班牙南部經典的高爾夫腹地。栓皮櫟樹林覆蓋的山谷旁是潔白的山城，摩爾文化遺跡與雪莉酒鄉的百年手藝在這裡自然交會。",
        golf: "索托格蘭德與瓦爾德拉馬極具大賽底蘊的栓皮櫟林經典球道。",
        culture: "走進赫雷斯的私人酒莊、欣賞安達盧西亞馬術，晚上在靜謐的庭院裡享用道地私宴。",
        stay: "藏在直布羅陀海峽上方山丘間的莊園旅宿與清幽農莊宅邸。",
      },
      valencia: {
        number: "04",
        region: "西班牙 · 地中海終章",
        title: "瓦倫西亞與法雅節",
        summary:
          "旅程的最後一站落在明媚的地中海邊——這裡有迷人的現代主義市集、海岸松林與柑橘果園，如果在三月造訪，還能遇上熱鬧非凡的法雅節。",
        golf: "坐落在阿爾布費拉海岸沙丘與海松之間的經典地中海林克斯球場。",
        culture: "三月可安排探訪法雅節工坊、在私人陽台觀禮，再品嚐瓦倫西亞前衛主廚的創意料理。",
        stay: "格調優雅的歷史城中宅邸，以及離海邊只有幾步之遙的地中海靜謐莊園。",
      },
    },
  },
  experiences: {
    eyebrow: "四大旅行亮點",
    heading: "好球場、好風景、好味道，缺一不可。",
    lead: "我們想帶給您的，是一趟在揮桿、在地文化、美食美酒與舒適旅宿之間剛剛好的旅程。",
    cta: "看看全部體驗",
    items: {
      golf: {
        number: "01",
        title: "錦標賽級球場",
        description:
          "幫您提前訂好伊比利最受歡迎的海岸林克斯與私人名門球會黃金開球時段，配上貼心的桿弟與禮賓照顧，讓您專心享受每一桿。",
        imageAlt: "晨光柔和地灑在成熟栓皮櫟與海岸松林環繞的寬闊綠色高爾夫球道上",
      },
      destinations: {
        number: "02",
        title: "有故事的城市與角落",
        description:
          "從里斯本的彩磚坡道、安達盧西亞的白色小鎮，到瓦倫西亞的法雅節工坊，每一站都有熟門熟路的在地學者、藝術家和朋友帶您深入。",
        imageAlt: "陽光溫潤的伊比利歷史街巷，石灰岩拱門、鍛鐵陽台與彩繪磁磚相映成趣",
      },
      gastronomy: {
        number: "03",
        title: "米其林餐桌與私藏酒莊",
        description:
          "私廚晚宴、海邊米其林餐廳與世代相傳的家族酒莊——新鮮的大西洋海味、熟成伊比利火腿與難得一見的產區年份酒，都會端上您的餐桌。",
        imageAlt: "鋪設亞麻桌巾的餐桌上呈現精緻伊比利品嚐料理與產區佳釀",
      },
      stays: {
        number: "04",
        title: "住進精品莊園",
        description:
          "我們精挑細選了歷史宮殿、沙丘度假村與鄉間莊園——有建築味道、足夠私密，服務也恰到好處，住進去就不想退房。",
        imageAlt: "寧靜的伊比利精品莊園套房向外延展至私密露台與柏樹花園",
      },
    },
  },
  quote: {
    statement:
      "最難忘的一場球，記住的往往不只是打出的好桿，還有海面上的晨光、黃昏時和朋友的閒聊，以及那一刻完全慢下來的心情。",
    attribution: "Albatross Society · 伊比利手記",
  },
  inquiry: {
    eyebrow: "一對一旅行諮詢",
    heading: "聊聊您理想中的伊比利之旅。",
    lead: "告訴我們您偏好的季節、同行的人和想體驗的內容。我們的旅行顧問會在 48 小時內親自回覆，給您一份初步的想法。",
    detailGroupLabel: "適合人數",
    detailGroupValue: "2 至 12 位，全程私人獨立成行",
    detailSeasonLabel: "推薦季節",
    detailSeasonValue: "春季（含三月法雅節）與秋季",
    detailConciergeLabel: "顧問回覆",
    detailConciergeValue: "48 小時內一對一私密回覆",
    nameLabel: "您的姓名",
    namePlaceholder: "例如：林小姐 / 林先生",
    emailLabel: "電子郵件",
    emailPlaceholder: "claire@example.com",
    journeyLabel: "感興趣的路線",
    journeyBespokeOption: "私人訂製 / 全新規劃行程",
    seasonLabel: "偏好的出行季節",
    seasonSpring: "春季（3–5 月，含瓦倫西亞法雅節）",
    seasonAutumn: "秋季（9–11 月）",
    seasonCustom: "時間彈性 / 訂製日期",
    partyLabel: "同行人數",
    partyCouple: "伴侶或雙人同行（2 位）",
    partySmallGroup: "家人與好友小聚（4–8 位）",
    partyPrivateClub: "私人球會好友圈（8–12 位）",
    interestLabel: "行程側重",
    interestGolfAndCulture: "高爾夫、人文與美食均衡搭配",
    interestGolfFocus: "以錦標賽級高爾夫為主",
    interestParallelProgram: "高爾夫 + 不打球旅伴專屬安排",
    messageLabel: "您的想法與期待",
    messagePlaceholder: "歡迎聊聊您一直想打的球場、喜歡的美食風格、同行旅伴的興趣，或偏好的節奏…",
    submitCta: "送出諮詢",
    submittingCta: "正在送出…",
    privacyNote: "您的資料會嚴格保密，僅用於為您準備這次私人旅行諮詢。",
    privacyLink: "閱讀我們的隱私政策",
    errorNameRequired: "請留下您的姓名，方便我們稱呼您。",
    errorEmailInvalid: "請填寫有效的電子郵件地址，方便顧問與您聯繫。",
    errorSubmitFailed: "暫時無法送出您的訊息，請稍後再試一次。",
    successTitle: "謝謝您，我們已收到您的留言。",
    successBody:
      "我們的伊比利旅行總監會仔細看完您的想法，並在 48 小時內親自與您聯繫，約個時間細聊。",
    successReset: "再送出一則諮詢",
  },
  journeysPage: {
    eyebrow: "經典路線",
    heading: "伊比利旅程",
    lead: "每一趟 Albatross Society 行程都為您私人訂製——以從里斯本大西洋岸到瓦倫西亞地中海畔的四段路線為靈感，再依您的喜好細細調整。",
    itineraryHeading: "四段路線一覽",
    inclusionsHeading: "每一趟旅程都已為您備好",
    inclusions: {
      access: {
        title: "名門球會優先預訂",
        body: "為您鎖定伊比利頂尖海岸林克斯與錦標賽球會的理想開球時段，全程專車接送，球具也由專人打理，省心又順暢。",
      },
      parallel: {
        title: "不打球旅伴的專屬行程",
        body: "同樣用心安排在地人文、美食與海邊療癒體驗，讓不打球的旅伴在每個上午都過得一樣充實開心。",
      },
      stays: {
        title: "精選莊園旅宿與好餐廳",
        body: "住進有故事的歷史宮殿與海岸隱居旅宿，米其林餐廳和私人酒莊的座位也都會提前替您訂妥。",
      },
      transfers: {
        title: "專車接送與私人包機",
        body: "全程私享專車與風景優美的海岸路線，若希望節省路途時間，也能無縫銜接葡萄牙與西班牙之間的私人包機。",
      },
    },
    ctaHeading: "想聊聊您的出發時間嗎？",
    ctaBody:
      "無論是十天一路走完海岸線，還是趁著法雅節安排一趟輕鬆的區域小旅行，我們都會按照您和朋友的節奏量身規劃。",
    ctaButton: "預約一對一諮詢",
    collectionEyebrow: "經典路線系列",
    collectionHeading: "精選高爾夫旅程",
    collectionLead:
      "每一條 Albatross Society 路線都堅持私密、不趕路的節奏——把錦標賽球場、在地美食、精品莊園和旅伴專屬安排自然融在一起。歡迎先看看我們的首發伊比利路線，更多歐洲和世界經典目的地也正在籌備中。",
    viewJourneyCta: "查看詳細行程",
    inquireJourneyCta: "諮詢這條路線",
    durationLabel: "建議天數",
    seasonLabel: "推薦季節",
    groupSizeLabel: "同行人數",
    stopsLabel: "行經地區",
    backToJourneys: "返回全部旅程",
    bespokeEyebrow: "私人專屬訂製",
    bespokeHeading: "更多路線與完全訂製",
    bespokeBody:
      "除了這條首發伊比利路線，我們也在陸續籌備更多歐洲與世界各地的高爾夫旅行路線。如果您和朋友心裡已經有了想去的地方、時間或鍾愛的莊園，隨時告訴我們，我們可以從零為您規劃。",
    bespokeCta: "訂製專屬行程",
  },
  experiencesPage: {
    eyebrow: "球場之外的生活",
    heading: "精彩體驗",
    lead: "打好每一場球只是開始。真正讓一趟伊比利之旅讓人念念不忘的，是沿途的建築、餐桌、旅宿，還有那些難得的私密相遇。",
    parallelEyebrow: "給不打球的同行旅伴",
    parallelHeading: "上午各得其樂，傍晚愜意相聚。",
    parallelBody:
      "當打球的朋友迎著晨光踏上球道，不打球的旅伴也會走進同樣用心的在地體驗——絕不是湊數的安排，而是真正貼近當地風土與手藝的好時光。",
    parallelPoints: {
      culture: {
        title: "私密人文探索",
        body: "閉館後的歷史宮殿專場參觀、拜訪當代陶藝家工作室，或是跟著在地學者與建築師慢慢逛老城。",
      },
      dining: {
        title: "早市、莊園與酒窖",
        body: "跟著在地主廚逛清晨市集、走進家族經營的雪莉酒莊，或是在山谷莊園裡品嚐當季新鮮橄欖油。",
      },
      wellness: {
        title: "海邊慢時光與療癒",
        body: "做一場舒服的海洋水療、乘私人帆船出海吹風，或乾脆在沙丘泳池邊度過一個沒人打擾的下午。",
      },
    },
    pillarHighlights: {
      golf: "每一場開球都會順應海岸風向、清晨光線與您和好友的自然節奏來安排——無論是在大西洋岸邊的經典林克斯漫步揮桿，還是在西班牙南部的松林球道間悠然前行，球具與接送都在幕後靜靜打理妥當。",
      destinations:
        "我們繞開千篇一律的觀光打卡，為您打開真正難得的私人之門：走進里斯本陶藝家的靜謐庭院、拜訪赫雷斯郊外的馬術莊園，或在三月法雅節揭幕前夕，親訪瓦倫西亞資深匠人的雕塑工坊。",
      gastronomy:
        "伊比利一位難求的米其林星級餐桌會提前數月為您鎖定，再與孔波爾塔赤腳而坐的海灘炭烤、私人酒窖裡的珍稀年份雪莉品飲，以及歷史莊園中的時令私宴自然交替，層次豐潤。",
      stays:
        "我們不選千篇一律的大型度假村，而是帶您住進修復考究的歷史宮殿、極具建築美感的沙丘隱居旅宿和家族傳承的鄉間莊園——每一處都留足時間，讓您真正住出像家一樣的自在感。",
    },
    timeline: {
      eyebrow: "張弛有度的一天",
      heading: "一段典型行程如何緩緩展開。",
      lead: "讓熱愛揮桿的球友與不打球的旅伴各自盡享在地最動人的風景，再在餐桌前自然重逢。",
      golferLabel: "球道時光",
      companionLabel: "旅伴專屬",
      sharedLabel: "愜意相聚",
      slots: {
        morning: {
          time: "08:30 – 12:30",
          golferTitle: "清晨黃金開球",
          golferBody:
            "專車送抵海岸林克斯或栓皮櫟錦標賽球場，球具早已妥善就位，在清爽晨光中從容熱身、暢快揮桿。",
          companionTitle: "私密人文探索",
          companionBody:
            "跟隨在地建築史學者漫步老城，專場探訪歷史宮殿，或依個人喜好安排清晨市集與陶藝工作室拜訪。",
        },
        midday: {
          time: "13:00 – 15:00",
          title: "陽光下的悠長午餐",
          body: "在面向大海的露台或懸崖餐廳重新會合，享用當日大西洋鮮獲、鄰近莊園初榨橄欖油與冰鎮產區白酒。",
        },
        afternoon: {
          time: "15:30 – 18:00",
          golferTitle: "舒緩放鬆或隨興加練",
          golferBody:
            "回到莊園享受舒緩療程、在泳池畔靜靜小憩，也可依興致輕鬆加打九洞或在短桿區從容練習。",
          companionTitle: "海岸療癒與風土手作",
          companionBody:
            "體驗海洋水療、乘私人帆船沿海岸線漫遊，或走進家族酒窖，與釀酒師共品當季佳釀。",
        },
        evening: {
          time: "20:00 以後",
          title: "米其林與莊園私宴",
          body: "夜色溫柔降臨，圍坐於米其林餐廳、古宅庭院或酒莊私席，細品時令菜單與精選配酒，把夜晚完全留給彼此。",
        },
      },
    },
  },
  aboutPage: {
    eyebrow: "我們的理念",
    heading: "關於 Albatross Society",
    lead: "寫給懂得旅行的人：高爾夫旅行裡最難得的奢華，從來不是鋪張排場，而是在迷人的地方，擁有一段真正屬於自己的好時光。",
    storyHeading: "因為熱愛高爾夫，更愛球場之外的風土人情。",
    storyP1:
      "Albatross Society 源於一個很簡單的想法：世界上最迷人的高爾夫勝地，往往也藏著頂級的美食、建築與手工藝，可傳統的高爾夫團體行程總是太匆忙，很少留出讓人細細感受的空間。",
    storyP2:
      "這些年，我們深耕葡萄牙與西班牙，和當地的球會主理人、莊園主人、主廚以及文化嚮導成了老朋友。所以我們為您準備的，不像一份制式化的套裝行程，更像是熟門熟路的老朋友發出的邀請，帶您去看看伊比利最安靜、最迷人的角落。",
    valuesHeading: "我們一直堅持的三件事",
    values: {
      unhurried: {
        title: "不趕路的節奏",
        body: "盡量少換飯店，留出充裕的午後時光，兩場球之間也有喘息的空檔，好讓您真正記住每個地方的味道。",
      },
      intimate: {
        title: "私密小圈子",
        body: "我們只服務伴侶、家人和要好的朋友小團，讓整趟旅程保持安靜、私密，想臨時調整計畫也能輕鬆配合。",
      },
      authentic: {
        title: "道地的在地風味",
        body: "從孔波爾塔的松林沙丘到瓦倫西亞的法雅節工坊，每一間旅宿、每一張餐桌和每一座球場，都透著當地原本的模樣。",
      },
    },
  },
  inquirePage: {
    eyebrow: "直連旅行顧問",
    heading: "預約諮詢",
    lead: "每一趟好旅行，都是從一次輕鬆的聊天開始的。歡迎在下面留下您的想法，我們的伊比利旅行總監會親自回覆您。",
  },
  process: {
    eyebrow: "訂製流程",
    heading: "從一次輕聲交談，到第一洞的清晨開球。",
    lead: "每一趟 Albatross Society 旅程皆從零私人譜寫，不套用現成模板，經由三個從容步驟水到渠成。",
    steps: {
      consult: {
        number: "01",
        title: "一對一私密諮詢",
        body: "我們先從一場輕鬆的對話開始，了解您偏好的季節、同行人數、球場心願，以及最讓您心動的美食與人文體驗。",
      },
      compose: {
        number: "02",
        title: "量身譜寫行程",
        body: "數日內為您呈上專屬路線構想，細心平衡黃金開球時段、精品莊園、米其林餐桌與旅伴平行安排，並共同打磨至恰到好處。",
      },
      depart: {
        number: "03",
        title: "從容啟程無憂",
        body: "從球具全程轉運、私人專車接送到葡萄牙與西班牙兩地禮賓團隊的貼身照應，一切細節都在幕後安靜運轉。",
      },
    },
  },
  faq: {
    eyebrow: "出行須知",
    heading: "旅人常問的幾個問題。",
    lead: "關於差點要求、球具接送、旅伴安排與出行季節的實用說明，讓行前準備和旅途本身一樣輕鬆。",
    items: {
      handicap: {
        q: "打伊比利的錦標賽球場需要什麼差點水準？",
        a: "葡萄牙與西班牙大多數頂級球會歡迎持有官方差點證明的球友（通常男士 28 以內、女士 36 以內，少數經典大賽球場要求 24/32）。我們會結合同組球友的水準合理挑選球場與發球台，讓每位旅人都打得盡興。",
      },
      clubs: {
        q: "球具轉運、專車接送和桿弟如何安排？",
        a: "從落地機場到每一座球場，您的球具都由私人專車或專人行李團隊無縫轉運，每場開球前都會清潔擦拭並提前備妥。前導桿弟、步行桿弟或球車均會依球會傳統與您的習慣提前預訂。",
      },
      companions: {
        q: "不打球的旅伴平行行程是如何運作的？",
        a: "不打球的旅伴同樣擁有同等深度的專屬日程——私人藝術史學者導覽、美食手作、海濱療癒與莊園拜訪——並在時間上與打球日程默契銜接，午餐或傍晚小酌時自然重聚。",
      },
      seasons: {
        q: "什麼時候最適合去伊比利體驗高爾夫與慢旅？",
        a: "春季（3 月至 5 月，涵蓋 3 月中旬瓦倫西亞法雅節）與秋季（9 月至 11 月）最為理想：果嶺狀態極佳，大西洋與地中海氣候溫潤宜人，也恰逢葡萄豐收與在地節慶季。",
      },
      booking: {
        q: "建議提前多久開始規劃？",
        a: "通常建議提前三至六個月聯繫我們，尤其是春季法雅節檔期、秋季黃金週，以及一位難求的米其林餐廳或精品莊園整棟包場。若出發時間較近，我們也會視檔期盡力為您協調訂製。",
      },
    },
  },
  concierge: {
    eyebrow: "直連禮賓",
    heading: "直接與我們的伊比利旅行顧問對話。",
    lead: "如果想先發一則簡短留言再約通話，歡迎透過您習慣的方式隨時聯繫我們的旅行總監。",
    email: {
      label: "電子郵件",
      value: "concierge@albatross-society.com",
      note: "48 小時內親自回覆",
    },
    whatsapp: {
      label: "WhatsApp",
      value: "+34 910 000 000",
      note: "直連禮賓席 · 歐洲中部時間",
    },
    wechat: {
      label: "微信 WeChat",
      value: "AlbatrossSociety",
      note: "中文與英文雙語禮賓",
    },
  },
  privacyPage: {
    eyebrow: "審慎與信賴",
    heading: "隱私與保密承諾",
    lead: "低調與保密，是私人訂製旅行的基石。本政策清楚說明您在向 Albatross Society 諮詢時我們收集的有限資料，以及我們如何妥善守護。",
    updatedLabel: "最近更新",
    updatedDate: "2026年4月1日",
    sections: {
      collection: {
        title: "一、我們收集的資料",
        body: "當您送出私人諮詢或與我們的禮賓團隊聯繫時，我們僅收集您主動提供的資料——例如您的姓名、電子郵件、偏好季節、同行人數、感興趣的路線，以及您為幫助我們規劃行程而留下的備註。我們不使用侵擾性的第三方廣告追蹤工具。",
      },
      use: {
        title: "二、資料的使用方式",
        body: "您的資料僅用於回覆您的諮詢、為您構思專屬旅行方案，並在您確認行程後與我們信賴的伊比利球會、精品莊園、餐廳及私人專車夥伴協調預訂。我們絕不出售、出租或交易任何客戶資料。",
      },
      retention: {
        title: "三、保密與保存期限",
        body: "所有客戶往來紀錄與旅行偏好均經安全儲存，僅限獲授權的 Albatross Society 旅行總監查閱。我們僅在為您提供旅行規劃服務或履行適用法律義務所需的期限內保留相關紀錄，期滿後將安全刪除。",
      },
      rights: {
        title: "四、您的隱私權利",
        body: "依據適用的歐洲一般資料保護規範（GDPR）及相關國際資料保護法規，您隨時有權要求查閱、更正或刪除您的個人資料，也可隨時撤回後續聯繫同意。每一項請求我們都將迅速、順暢地妥善處理。",
      },
      contact: {
        title: "五、聯繫我們的禮賓團隊",
        body: "如您對隱私保護、個人資料查閱或保密安排有任何疑問，歡迎直接致信 concierge@albatross-society.com，我們的旅行總監將親自回覆您。",
      },
    },
  },
  notFound: {
    heading: "404",
    description: "您找的頁面好像打偏出了球道。不如先回到首頁，繼續看看我們的伊比利路線。",
    backHome: "回到首頁",
  },
  footer: {
    tagline: "葡萄牙與西班牙私人高爾夫與慢旅訂製。",
    exploreHeading: "探索旅程",
    societyHeading: "關於我們",
    exploreJourney: "伊比利旅程",
    contactUs: "預約諮詢",
    privacy: "隱私與保密承諾",
    copyright: "© 2026 Albatross Society. 保留所有權利。",
  },
} as const satisfies Dictionary;
