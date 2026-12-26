/**
 * マチリク (Machiriku) - 33画面レンダラー & 画面コントローラー
 * 企画書、画面設計書(33画面)、テーブル設計書に完全準拠
 */
window.MachirikuScreens = (function() {
  const store = window.MachirikuStore;
  const data = window.MACHIRIKU_DATA;

  const PAGE_COPY = {
    S01: ["空き店舗を探す", ""],
    S03: ["欲しいお店に投票", "第1希望は必須です。第2・第3希望も選べます。"],
    S04: ["フォローしている物件", "気になる空き店舗の要望や、開店の動きをまとめて確認できます。"], S05: ["開店のようす", "投票した物件の、その後を確認できます。"],
    S06: ["お知らせ", "投票した物件の動きや、獲得したクーポンの案内をまとめて確認できます。"], S07: ["地域の需要", "物件ごとの投票と、希望業種を確認できます。"],
    S08: ["出店を申し込む", "出店したいお店の内容をオーナーに伝えます。"],
    S09: ["出店の申し込み", ""], S10: ["申し込みの詳細", ""],
    S11: ["管理している物件", ""], S12: [null, "賃料や設備、入居できる業種を入力してください。"],
    S13: ["事業主に声をかける", ""], S14: ["契約・引き渡し", ""],
    S15: ["開店予定を知らせる", "店名や開店予定日を、地域の人に公開します。"],
    S16: ["ログイン", ""], S17: ["会員登録", ""], S18: [null, null], S19: ["通知の設定", ""],
    S20: ["画面一覧・仕様対応表", "画面設計を確認するための一覧です。"],
    S21: ["開店の相談", "宇都宮市中心市街地での出店に向けて、内装・設備・補助金の専門サポートを利用できます。"],
    S22: ["来店アンケート", ""], S23: ["アンケートをつくる", ""],
    S24: ["公開前の確認", "回答画面の内容を確認してください。"],
    S25: ["店内に掲示するQRコード", "印刷して、テーブルやレジ横に置いてください。"],
    S26: ["来店アンケート", "今日のご感想をお聞かせください。"],
    S27: ["アンケートの結果", ""], S28: ["クーポンの管理", ""], S29: ["クーポンをつくる", ""],
    S30: ["受け取ったクーポン", "お会計のときに、スタッフに提示してください。"],
    S31: ["クーポンを使う", "利用を確定する前に、スタッフに確認してもらってください。"],
    S32: ["事業主のプロフィール", "経験や資格、これまでのお店を紹介します。"],
    S33: ["物件の広告掲載", "検索結果にPR枠で掲載します。"]
  };

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  }

  function renderEmptyState(screen, title, description, hash = '#s01', label = '物件を探す') {
    return `<section class="screen-view empty-state" data-screen="${escapeHtml(screen)}">
      <h1 class="page-title">${escapeHtml(title)}</h1><p>${escapeHtml(description)}</p>
      <a class="btn-primary" href="${escapeHtml(resolveScreenHref(hash))}">${escapeHtml(label)}</a></section>`;
  }

  const IMAGE_PLACEHOLDER = 'assets/property-placeholder.svg';
  const failedImages = new Set();

  function getAppContextPath() {
    if (typeof window !== 'undefined' && window.__MACHIRIKU_CONTEXT_PATH__ !== undefined) {
      return String(window.__MACHIRIKU_CONTEXT_PATH__ || '').replace(/\/+$/, '');
    }
    return '';
  }

  function isFixedDetailPage() {
    return typeof window !== 'undefined' && String(window.__MACHIRIKU_FIXED_SCREEN__ || '').toLowerCase() === 's02';
  }

  function resolveAssetUrl(url) {
    if (!url) return '';
    const s = String(url);
    if (/^(?:https?:|data:|blob:|\/|\.\.\/)/i.test(s)) return s;
    const ctx = getAppContextPath();
    if (ctx) {
      return `${ctx}/${s.replace(/^\/+/, '')}`;
    }
    if (typeof window !== 'undefined' && window.location && /\/property\/[^/]+\.jsp$/i.test(window.location.pathname)) {
      return `../${s.replace(/^\/+/, '')}`;
    }
    return s;
  }

  function isJspMode() {
    return typeof window !== 'undefined' && window.__MACHIRIKU_CONTEXT_PATH__ !== undefined;
  }

  function resolveDetailHref(propId) {
    if (isJspMode()) {
      return `${getAppContextPath()}/property/detail.jsp?id=${encodeURIComponent(propId)}`;
    }
    return `#s02?id=${encodeURIComponent(propId)}`;
  }

  const SCREEN_TO_JSP_MAP = {
    '#s02': '/property/detail.jsp',
    '#s03': '/property/vote.jsp',
    '#r01': '/property/vote.jsp',
    '#s04': '/jp/machiriku/servlet/follow/FollowList.action',
    '#s05': '/matching/progress.jsp',
    '#s06': '/jp/machiriku/servlet/notification/NotificationList.action',
    '#s08': '/property/apply.jsp',
    '#b01': '/property/apply.jsp',
    '#b02': '/matching/applications.jsp',
    '#s11': '/property/manage.jsp',
    '#o01': '/property/manage.jsp',
    '#s07': '/property/analytics.jsp',
    '#o02': '/property/analytics.jsp',
    '#o03': '/property/apply-list.jsp',
    '#o04': '/property/add.jsp',
    '#o05': '/property/add-confirm.jsp',
    '#o06': '/property/edit.jsp',
    '#o07': '/property/edit-confirm.jsp',
    '#o08': '/property/delete-confirm.jsp',
    '#o09': '/property/delete-complete.jsp',
    '#o10': '/property/apply-detail.jsp',
    '#s13': '/matching/offer.jsp',
    '#s14': '/matching/contract.jsp',
    '#s15': '/matching/opening-plan.jsp',
    '#s19': '/jp/machiriku/servlet/notification/NotificationSettings.action',
    '#s21': '/jp/machiriku/servlet/support/SupportService.action',
    '#s22': '/jp/machiriku/servlet/survey/SurveyManage.action',
    '#b04': '/jp/machiriku/servlet/survey/SurveyManage.action',
    '#s23': '/jp/machiriku/servlet/survey/SurveyAdd.action',
    '#b05': '/jp/machiriku/servlet/survey/SurveyAdd.action',
    '#s24': '/jp/machiriku/servlet/survey/SurveyPreview.action',
    '#s25': '/jp/machiriku/servlet/survey/SurveyQr.action',
    '#b06': '/jp/machiriku/servlet/survey/SurveyQr.action',
    '#s26': '/jp/machiriku/servlet/survey/SurveyAnswer.action',
    '#r03': '/jp/machiriku/servlet/survey/SurveyAnswer.action',
    '#s27': '/jp/machiriku/servlet/survey/SurveyResult.action',
    '#b07': '/jp/machiriku/servlet/survey/SurveyResult.action',
    '#s28': '/jp/machiriku/servlet/coupon/CouponManage.action',
    '#s29': '/jp/machiriku/servlet/coupon/CouponAdd.action',
    '#s30': '/jp/machiriku/servlet/coupon/CouponList.action',
    '#r04': '/jp/machiriku/servlet/coupon/CouponList.action',
    '#s31': '/jp/machiriku/servlet/coupon/CouponUse.action',
    '#r05': '/jp/machiriku/servlet/coupon/CouponUse.action'
  };

  function resolveScreenHref(rawHash) {
    const h = String(rawHash || '#s01');
    if (isJspMode() && h.startsWith('#')) {
      const qIdx = h.indexOf('?');
      const baseHash = (qIdx >= 0 ? h.slice(0, qIdx) : h).toLowerCase();
      const qs = qIdx >= 0 ? h.slice(qIdx) : '';
      if (baseHash === '#s09') {
        const curRole = store?.getState?.()?.currentRole || '';
        const target = curRole === 'business' ? '/matching/applications.jsp' : '/property/apply-list.jsp';
        return `${getAppContextPath()}${target}${qs}`;
      }
      if (baseHash === '#s12') {
        const hasId = /(?:^\?|&)id=/.test(qs);
        return `${getAppContextPath()}${hasId ? '/property/edit.jsp' + qs : '/property/add.jsp'}`;
      }
      if (SCREEN_TO_JSP_MAP[baseHash]) {
        return `${getAppContextPath()}${SCREEN_TO_JSP_MAP[baseHash]}${qs}`;
      }
      if (typeof window !== 'undefined' && window.__MACHIRIKU_FIXED_SCREEN__) {
        return `${getAppContextPath()}/index.jsp${h}`;
      }
    }
    return h;
  }

  const KIND_LABELS = {
    floorplan: '間取り',
    exterior: '外観',
    interior: '室内',
    facility: '共用・設備',
    surrounding: '周辺環境'
  };

  function getKindLabel(kind) {
    return KIND_LABELS[kind] || '写真';
  }

  let currentGallery = {
    propId: null,
    index: 0,
    items: []
  };

  function renderPropertyImage(prop, attributes = '') {
    const rawSource = prop.coverImage || (prop.gallery && prop.gallery[0] && (prop.gallery[0].url || prop.gallery[0].localPath)) || IMAGE_PLACEHOLDER;
    const resolvedSource = resolveAssetUrl(rawSource);
    const placeholderUrl = resolveAssetUrl(IMAGE_PLACEHOLDER);
    const unavailable = rawSource === IMAGE_PLACEHOLDER || failedImages.has(rawSource) || failedImages.has(resolvedSource);
    return `<img src="${escapeHtml(unavailable ? placeholderUrl : resolvedSource)}" alt="${unavailable ? '写真未登録' : escapeHtml(prop.title) + 'の外観'}" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="MachirikuScreens.handlePropertyImageError(this)" ${attributes}>`;
  }

  function handlePropertyImageError(image) {
    const source = image.getAttribute('src') || '';
    image.onerror = null;
    image.removeAttribute('onerror');
    const placeholderUrl = resolveAssetUrl(IMAGE_PLACEHOLDER);
    if (source === IMAGE_PLACEHOLDER || source === placeholderUrl || source.endsWith('/' + IMAGE_PLACEHOLDER)) return;

    // もし assets/prop-xxx.jpg で失敗した場合は assets/properties/prop-xxx/01_exterior.jpg を自動試行
    if (source.includes('assets/prop-') && source.endsWith('.jpg')) {
      const fallback = source.replace('assets/prop-', 'assets/properties/prop-').replace('.jpg', '/01_exterior.jpg');
      if (!failedImages.has(fallback)) {
        image.src = fallback;
        return;
      }
    }
    // もし assets/properties/prop-xxx/01_exterior.jpg で失敗した場合は assets/prop-xxx.jpg を自動試行
    if (source.includes('/01_exterior.jpg')) {
      const fallback = source.replace('/01_exterior.jpg', '.jpg').replace('assets/properties/prop-', 'assets/prop-');
      if (!failedImages.has(fallback)) {
        image.src = fallback;
        return;
      }
    }

    failedImages.add(source);
    image.alt = '写真未登録';
    image.src = placeholderUrl;
  }

  function businessReviews(user) {
    const surveys = store.getState().surveys.filter(s => (s.surveyKind || 'POST_VISIT') === 'POST_VISIT' && user?.activeSurveys?.includes(s.id));
    const count = surveys.reduce((total, s) => total + (Number(s.responseCount) || 0), 0);
    const sum = surveys.reduce((total, s) => total + (Number(s.ratingAvg) || 0) * (Number(s.responseCount) || 0), 0);
    return { count, average: count ? (sum / count).toFixed(1) : '—' };
  }

  // ユーティリティ: 金額表記
  function formatMoney(num) {
    return Number(num).toLocaleString("ja-JP");
  }

  function formatRent(num) {
    return (Number(num) / 10000).toLocaleString('ja-JP', { maximumFractionDigits: 4 });
  }

  function renderSourceInformation(prop) {
    if (!prop.source) return '';
    return `<div class="listing-source">
      <p>掲載元: ${escapeHtml(prop.source.site)} / 情報更新日: ${escapeHtml(prop.source.listingUpdatedAt)} / 取得日: ${escapeHtml(prop.source.retrievedAt.slice(0, 10))}</p>
      <p>掲載条件は取得時点の情報です。現在の募集状況・利用可能な業種は掲載元でご確認ください。</p>
      ${prop.sourceNotes?.length ? `<details><summary>掲載情報の補足</summary><ul>${prop.sourceNotes.map(note => `<li>${escapeHtml(note)}</li>`).join('')}</ul></details>` : ''}
    </div>`;
  }

  // ユーティリティ: 共通ページヘッダー生成
  function renderHeaderBanner(screenNum, title, tag, desc, breadcrumbs = []) {
    const copy = PAGE_COPY[screenNum];
    title = copy?.[0] || title;
    desc = copy ? copy[1] : desc;
    const bcHtml = breadcrumbs.map((b, i) => {
      if (b.hash) {
        return `<a href="${escapeHtml(resolveScreenHref(b.hash))}">${b.label}</a> <span class="sep">/</span>`;
      }
      return `<span>${b.label}</span>`;
    }).join(" ");

    return `
      <div class="page-header-banner" data-screen="${screenNum}">
        ${breadcrumbs.length ? `<nav class="breadcrumb-trail" aria-label="現在の位置"><a href="${escapeHtml(resolveScreenHref('#s01'))}">ホーム</a><span aria-hidden="true">/</span>${bcHtml}</nav>` : ''}
        <div class="page-title-row">
          <h1 class="page-title">
            ${escapeHtml(title)}
          </h1>
          ${screenNum === 'S02' && tag ? `<span class="badge-status status-voting">${escapeHtml(tag)}</span>` : ''}
        </div>
        ${desc ? `<p class="page-description">${escapeHtml(desc)}</p>` : ''}
      </div>
    `;
  }

  // =========================================================================
  // S01: ホーム (物件検索・地図・需要)
  // =========================================================================
  // =========================================================================
  // S01: ホーム (物件検索・地図・需要)
  // =========================================================================
  // 賃料分布ヒストグラム用：賃料以外の現在の検索条件に一致する物件（母集団）を取得
  function getRentHistogramBaseProperties() {
    return store.getFilteredProperties({
      rentMin: 0,
      rentMax: 50000000,
      includeMgmtFee: Boolean(rentPopoverState.includeMgmtFee),
      noDeposit: Boolean(rentPopoverState.noDeposit)
    });
  }

  // 実データから賃料ヒストグラムのビン（25分割：2万円刻み、0〜50万円以上）を集計
  function computeRentHistogram(baseProps, includeMgmtFee) {
    const BIN_COUNT = 25;
    const BIN_STEP = 2; // 2万円刻み
    const bins = [];
    for (let i = 0; i < BIN_COUNT; i++) {
      const bMin = i * BIN_STEP;
      const bMax = (i + 1) * BIN_STEP;
      bins.push({
        index: i,
        binMin: bMin,
        binMax: bMax,
        label: i === BIN_COUNT - 1 ? `${bMin}万円以上` : `${bMin}〜${bMax}万円`,
        count: 0
      });
    }

    (baseProps || []).forEach(p => {
      const effRent = includeMgmtFee ? (p.rent + (Number(p.managementFee) || 0)) : p.rent;
      const rentMan = effRent / 10000;
      let binIdx = Math.floor(rentMan / BIN_STEP);
      if (binIdx < 0) binIdx = 0;
      if (binIdx >= BIN_COUNT) binIdx = BIN_COUNT - 1;
      bins[binIdx].count++;
    });

    const maxCount = Math.max(0, ...bins.map(b => b.count));
    return {
      bins,
      maxCount,
      totalProperties: baseProps ? baseProps.length : 0
    };
  }

  // 賃料ヒストグラムのHTMLレンダリング（実データ比例・0件は高さ0・架空の山型グラフ完全撤廃）
  function renderRentHistogramHtml(bins, maxCount, rentMinMan, rentMaxMan) {
    if (maxCount === 0) {
      return `<div class="hist-empty-state" aria-live="polite">条件に一致する物件がありません（0件）</div>`;
    }

    return bins.map(b => {
      const inRange = b.binMax > rentMinMan && b.binMin < rentMaxMan;
      const heightPct = b.count > 0 ? Math.max(12, Math.round((b.count / maxCount) * 100)) : 0;
      const hasData = b.count > 0;
      return `
        <div class="hist-bar ${inRange ? 'in-range' : ''} ${hasData ? 'has-data' : 'is-empty'}"
             data-bin="${b.index}"
             data-min="${b.binMin}"
             data-max="${b.binMax}"
             data-count="${b.count}"
             style="height:${heightPct}%;"
             title="${b.label}: ${b.count}件"
             aria-label="${b.label}: ${b.count}件"
             onmouseenter="MachirikuScreens.handleHistBarHover(this, '${b.label}', ${b.count})"
             onmouseleave="MachirikuScreens.handleHistBarLeave()"
             onclick="MachirikuScreens.handleHistBarClick(${b.binMin}, ${b.binMax})">
        </div>
      `;
    }).join('');
  }

  // 全国8地方・47都道府県マスター (添付画像1完全準拠)
  const PREFECTURES_BY_REGION = [
    { region: "北海道・東北", prefs: ["北海道", "青森", "岩手", "宮城", "秋田", "山形", "福島"] },
    { region: "関東", prefs: ["東京", "神奈川", "埼玉", "千葉", "茨城", "栃木", "群馬"] },
    { region: "北陸・甲信越", prefs: ["新潟", "富山", "石川", "福井", "山梨", "長野"] },
    { region: "東海", prefs: ["愛知", "岐阜", "静岡", "三重"] },
    { region: "近畿", prefs: ["大阪", "兵庫", "京都", "滋賀", "奈良", "和歌山"] },
    { region: "中国・四国", prefs: ["鳥取", "島根", "岡山", "広島", "山口", "徳島", "香川", "愛媛", "高知"] },
    { region: "九州・沖縄", prefs: ["福岡", "佐賀", "長崎", "熊本", "大分", "宮崎", "鹿児島", "沖縄"] }
  ];

  // 全国47都道府県 市一覧マスター (市のみ・町は除外)
  const PREFECTURE_MUNICIPALITIES = {
    // 北海道・東北
    "北海道": { "市部": ["札幌市", "函館市", "小樽市", "旭川市", "室蘭市", "釧路市", "帯広市", "北見市", "夕張市", "岩見沢市", "網走市", "留萌市", "苫小牧市", "稚内市", "美唄市", "芦別市", "江別市", "赤平市", "紋別市", "士別市", "名寄市", "三笠市", "根室市", "千歳市", "滝川市", "砂川市", "歌志内市", "深川市", "富良野市", "登別市", "恵庭市", "伊達市", "北広島市", "石狩市", "北斗市"] },
    "青森": { "市部": ["青森市", "弘前市", "八戸市", "黒石市", "五所川原市", "十和田市", "三沢市", "むつ市", "つがる市", "平川市"] },
    "岩手": { "市部": ["盛岡市", "宮古市", "大船渡市", "花巻市", "北上市", "久慈市", "遠野市", "一関市", "陸前高田市", "釜石市", "二戸市", "八幡平市", "奥州市", "滝沢市"] },
    "宮城": { "市部": ["仙台市", "石巻市", "塩竈市", "気仙沼市", "白石市", "名取市", "角田市", "多賀城市", "岩沼市", "登米市", "栗原市", "東松島市", "大崎市", "富谷市"] },
    "秋田": { "市部": ["秋田市", "能代市", "横手市", "大館市", "男鹿市", "湯沢市", "鹿角市", "由利本荘市", "潟上市", "大仙市", "北秋田市", "にかほ市", "仙北市"] },
    "山形": { "市部": ["山形市", "米沢市", "鶴岡市", "酒田市", "新庄市", "寒河江市", "上山市", "村山市", "長井市", "天童市", "東根市", "尾花沢市", "南陽市"] },
    "福島": { "市部": ["福島市", "会津若松市", "郡山市", "いわき市", "白河市", "須賀川市", "喜多方市", "相馬市", "二本松市", "田村市", "南相馬市", "伊達市", "本宮市"] },

    // 関東
    "茨城": { "市部": ["水戸市", "日立市", "土浦市", "古河市", "石岡市", "結城市", "龍ケ崎市", "下妻市", "常総市", "常陸太田市", "高萩市", "北茨城市", "笠間市", "取手市", "牛久市", "つくば市", "ひたちなか市", "鹿嶋市", "潮来市", "守谷市", "常陸大宮市", "那珂市", "筑西市", "坂東市", "稲敷市", "かすみがうら市", "桜川市", "神栖市", "行方市", "鉾田市", "つくばみらい市", "小美玉市"] },
    "栃木": { "市部": ["宇都宮市", "足利市", "栃木市", "佐野市", "鹿沼市", "日光市", "小山市", "真岡市", "大田原市", "矢板市", "那須塩原市", "さくら市", "那須烏山市", "下野市"] },
    "群馬": { "市部": ["前橋市", "高崎市", "桐生市", "伊勢崎市", "太田市", "沼田市", "館林市", "渋川市", "藤岡市", "富岡市", "安中市", "みどり市"] },
    "埼玉": { "市部": ["さいたま市", "川越市", "熊谷市", "川口市", "行田市", "秩父市", "所沢市", "飯能市", "加須市", "本庄市", "東松山市", "春日部市", "狭山市", "羽生市", "鴻巣市", "深谷市", "上尾市", "草加市", "越谷市", "蕨市", "戸田市", "入間市", "朝霞市", "志木市", "和光市", "新座市", "桶川市", "久喜市", "北本市", "八潮市", "富士見市", "三郷市", "蓮田市", "坂戸市", "幸手市", "鶴ヶ島市", "日高市", "吉川市", "ふじみ野市", "白岡市"] },
    "千葉": { "市部": ["千葉市", "銚子市", "市川市", "船橋市", "館山市", "木更津市", "松戸市", "野田市", "茂原市", "成田市", "佐倉市", "東金市", "旭市", "習志野市", "柏市", "勝浦市", "市原市", "流山市", "八千代市", "我孫子市", "鴨川市", "鎌ケ谷市", "君津市", "富津市", "浦安市", "四街道市", "袖ケ浦市", "八街市", "印西市", "白井市", "富里市", "南房総市", "匝瑳市", "香取市", "山武市", "いすみ市", "大網白里市"] },
    "東京": {
      "特別区(23区)": ["千代田区", "中央区", "港区", "新宿区", "文京区", "台東区", "墨田区", "江東区", "品川区", "目黒区", "大田区", "世田谷区", "渋谷区", "中野区", "杉並区", "豊島区", "北区", "荒川区", "板橋区", "練馬区", "足立区", "葛飾区", "江戸川区"],
      "市部": ["八王子市", "立川市", "武蔵野市", "三鷹市", "青梅市", "府中市", "昭島市", "調布市", "町田市", "小金井市", "小平市", "日野市", "東村山市", "国分寺市", "国立市", "福生市", "狛江市", "東大和市", "清瀬市", "東久留米市", "武蔵村山市", "多摩市", "稲城市", "羽村市", "あきる野市", "西東京市"]
    },
    "神奈川": { "市部": ["横浜市", "川崎市", "相模原市", "横須賀市", "平塚市", "鎌倉市", "藤沢市", "小田原市", "茅ヶ崎市", "逗子市", "三浦市", "秦野市", "厚木市", "大和市", "伊勢原市", "海老名市", "座間市", "南足柄市", "綾瀬市"] },

    // 北陸・甲信越
    "新潟": { "市部": ["新潟市", "長岡市", "三条市", "柏崎市", "新発田市", "小千谷市", "加茂市", "十日町市", "見附市", "村上市", "燕市", "糸魚川市", "妙高市", "五泉市", "上越市", "阿賀野市", "佐渡市", "魚沼市", "南魚沼市", "胎内市"] },
    "富山": { "市部": ["富山市", "高岡市", "魚津市", "氷見市", "滑川市", "黒部市", "砺波市", "小矢部市", "南砺市", "射水市"] },
    "石川": { "市部": ["金沢市", "七尾市", "小松市", "輪島市", "珠洲市", "加賀市", "羽咋市", "かほく市", "白山市", "能美市", "野々市市"] },
    "福井": { "市部": ["福井市", "敦賀市", "小浜市", "大野市", "勝山市", "鯖江市", "あわら市", "越前市", "坂井市"] },
    "山梨": { "市部": ["甲府市", "富士吉田市", "都留市", "山梨市", "大月市", "韮崎市", "南アルプス市", "北杜市", "甲斐市", "笛吹市", "上野原市", "甲州市", "中央市"] },
    "長野": { "市部": ["長野市", "松本市", "上田市", "岡谷市", "飯田市", "諏訪市", "須坂市", "小諸市", "伊那市", "駒ヶ根市", "中野市", "大町市", "飯山市", "茅野市", "塩尻市", "佐久市", "千曲市", "東御市", "安曇野市"] },

    // 東海
    "岐阜": { "市部": ["岐阜市", "大垣市", "高山市", "多治見市", "関市", "中津川市", "美濃市", "瑞浪市", "羽島市", "恵那市", "美濃加茂市", "土岐市", "各務原市", "可児市", "山県市", "瑞穂市", "飛騨市", "本巣市", "郡上市", "下呂市", "海津市"] },
    "静岡": { "市部": ["静岡市", "浜松市", "沼津市", "熱海市", "三島市", "富士宮市", "伊東市", "島田市", "富士市", "磐田市", "焼津市", "掛川市", "藤枝市", "御殿場市", "袋井市", "下田市", "裾野市", "湖西市", "伊豆市", "御前崎市", "菊川市", "伊豆の国市", "牧之原市"] },
    "愛知": { "市部": ["名古屋市", "豊橋市", "岡崎市", "一宮市", "瀬戸市", "半田市", "春日井市", "豊川市", "津島市", "碧南市", "刈谷市", "豊田市", "安城市", "西尾市", "蒲郡市", "犬山市", "常滑市", "江南市", "小牧市", "稲沢市", "新城市", "東海市", "大府市", "知多市", "知立市", "尾張旭市", "高浜市", "岩倉市", "豊明市", "日進市", "田原市", "愛西市", "清須市", "北名古屋市", "弥富市", "みよし市", "あま市", "長久手市"] },
    "三重": { "市部": ["津市", "四日市市", "伊勢市", "松阪市", "桑名市", "鈴鹿市", "名張市", "尾鷲市", "亀山市", "鳥羽市", "熊野市", "いなべ市", "志摩市", "伊賀市"] },

    // 近畿
    "滋賀": { "市部": ["大津市", "彦根市", "長浜市", "近江八幡市", "草津市", "守山市", "栗東市", "甲賀市", "野洲市", "湖南市", "高島市", "東近江市", "米原市"] },
    "京都": { "市部": ["京都市", "福知山市", "舞鶴市", "綾部市", "宇治市", "宮津市", "亀岡市", "城陽市", "向日市", "長岡京市", "八幡市", "京田辺市", "京丹後市", "南丹市", "木津川市"] },
    "大阪": { "市部": ["大阪市", "堺市", "岸和田市", "豊中市", "池田市", "吹田市", "泉大津市", "高槻市", "貝塚市", "守口市", "枚方市", "茨木市", "八尾市", "泉佐野市", "富田林市", "寝屋川市", "河内長野市", "松原市", "大東市", "和泉市", "箕面市", "柏原市", "羽曳野市", "門真市", "摂津市", "高石市", "藤井寺市", "東大阪市", "泉南市", "四條畷市", "交野市", "大阪狭山市", "阪南市"] },
    "兵庫": { "市部": ["神戸市", "姫路市", "尼崎市", "明石市", "西宮市", "洲本市", "芦屋市", "伊丹市", "相生市", "豊岡市", "加古川市", "赤穂市", "西脇市", "宝塚市", "三木市", "高砂市", "川西市", "小野市", "三田市", "加西市", "篠山市", "養父市", "丹波市", "南あわじ市", "朝来市", "淡路市", "宍粟市", "たつの市"] },
    "奈良": { "市部": ["奈良市", "大和高田市", "大和郡山市", "天理市", "橿原市", "桜井市", "五條市", "御所市", "生駒市", "香芝市", "葛城市", "宇陀市"] },
    "和歌山": { "市部": ["和歌山市", "海南市", "橋本市", "有田市", "御坊市", "田辺市", "新宮市", "紀の川市", "岩出市"] },

    // 中国・四国
    "鳥取": { "市部": ["鳥取市", "米子市", "倉吉市", "境港市"] },
    "島根": { "市部": ["松江市", "浜田市", "出雲市", "益田市", "大田市", "安来市", "江津市", "雲南市"] },
    "岡山": { "市部": ["岡山市", "倉敷市", "津山市", "玉野市", "笠岡市", "井原市", "総社市", "高梁市", "新見市", "備前市", "瀬戸内市", "赤磐市", "真庭市", "美作市", "浅口市"] },
    "広島": { "市部": ["広島市", "呉市", "竹原市", "三原市", "尾道市", "福山市", "府中市", "三次市", "庄原市", "大竹市", "東広島市", "廿日市市", "安芸高田市", "江田島市"] },
    "山口": { "市部": ["下関市", "宇部市", "山口市", "萩市", "防府市", "下松市", "岩国市", "光市", "長門市", "柳井市", "美祢市", "周南市", "山陽小野田市"] },
    "徳島": { "市部": ["徳島市", "鳴門市", "小松島市", "阿南市", "吉野川市", "阿波市", "美馬市", "三好市"] },
    "香川": { "市部": ["高松市", "丸亀市", "坂出市", "善通寺市", "観音寺市", "さぬき市", "東かがわ市", "三豊市"] },
    "愛媛": { "市部": ["松山市", "今治市", "宇和島市", "八幡浜市", "新居浜市", "西条市", "大洲市", "伊予市", "四国中央市", "西予市", "東温市"] },
    "高知": { "市部": ["高知市", "室戸市", "安芸市", "南国市", "土佐市", "須崎市", "宿毛市", "土佐清水市", "四万十市", "香南市", "香美市"] },

    // 九州・沖縄
    "福岡": { "市部": ["北九州市", "福岡市", "大牟田市", "久留米市", "直方市", "飯塚市", "田川市", "柳川市", "八女市", "筑後市", "大川市", "行橋市", "豊前市", "中間市", "小郡市", "筑紫野市", "春日市", "大野城市", "宗像市", "太宰府市", "古賀市", "福津市", "うきは市", "宮若市", "嘉麻市", "朝倉市", "みやま市", "糸島市", "那珂川市"] },
    "佐賀": { "市部": ["佐賀市", "唐津市", "鳥栖市", "多久市", "伊万里市", "武雄市", "鹿島市", "小城市", "嬉野市", "神埼市"] },
    "長崎": { "市部": ["長崎市", "佐世保市", "島原市", "諫早市", "大村市", "平戸市", "松浦市", "対馬市", "壱岐市", "五島市", "西海市", "雲仙市", "南島原市"] },
    "熊本": { "市部": ["熊本市", "八代市", "人吉市", "荒尾市", "水俣市", "玉名市", "山鹿市", "菊池市", "宇土市", "上天草市", "宇城市", "阿蘇市", "天草市", "合志市"] },
    "大分": { "市部": ["大分市", "別府市", "中津市", "日田市", "佐伯市", "臼杵市", "津久見市", "竹田市", "豊後高田市", "杵築市", "宇佐市", "豊後大野市", "由布市", "国東市"] },
    "宮崎": { "市部": ["宮崎市", "都城市", "延岡市", "日南市", "小林市", "日向市", "串間市", "西都市", "えびの市"] },
    "鹿児島": { "市部": ["鹿児島市", "鹿屋市", "枕崎市", "阿久根市", "出水市", "指宿市", "西之表市", "垂水市", "薩摩川内市", "日置市", "曽於市", "霧島市", "いちき串木野市", "南さつま市", "志布志市", "奄美市", "南九州市", "伊佐市", "姶良市"] },
    "沖縄": { "市部": ["那覇市", "宜野湾市", "石垣市", "浦添市", "名護市", "糸満市", "沖縄市", "豊見城市", "うるま市", "宮古島市", "南城市"] }
  };

  function getMunicipalitiesForPref(prefName) {
    if (PREFECTURE_MUNICIPALITIES[prefName]) {
      return PREFECTURE_MUNICIPALITIES[prefName];
    }
    return {
      "市部": [prefName + "市"]
    };
  }

  function getMunicipalityPropertyCount(cityName, prospectiveFilters) {
    const currentProps = store.getFilteredProperties(prospectiveFilters);
    return currentProps.filter(p => p.address && p.address.includes(cityName)).length;
  }

  // 住民需要スコア集計
  function getCategoryDemandScores() {
    const scores = {};
    data.CATEGORIES.forEach(c => { scores[c.id] = 0; });
    store.getProperties().forEach(p => {
      p.topDemands?.forEach(d => {
        const sub = data.SUBCATS[d.subcatId];
        if (sub && sub.categoryId && scores[sub.categoryId] !== undefined) {
          scores[sub.categoryId] += Math.round(Number(d.score) || 0);
        }
      });
    });
    return scores;
  }

  // UI状態管理
  let areaModalState = {
    isOpen: false,
    step: 'city', // 'pref' or 'city'
    selectedPref: '栃木',
    pendingCities: []
  };

  let rentPopoverOpen = false;
  let rentPopoverState = {
    pendingMin: 0,
    pendingMax: 500000,
    includeMgmtFee: false,
    noDeposit: false
  };

  let catPopoverOpen = false;
  let catPopoverState = {
    pendingCategories: []
  };

  // エリアモーダル レンダラー (画面中央展開・添付画像1&2完全準拠)
  function renderAreaModalHtml(state) {
    const pref = areaModalState.selectedPref || '栃木';
    const pending = areaModalState.pendingCities || [];
    const prospectiveCount = store.getFilteredProperties({ pref: pref, cities: pending }).length;

    let bodyContent = '';

    if (areaModalState.step === 'pref') {
      // Step 1: 都道府県選択 (添付画像1)
      const regionsHtml = PREFECTURES_BY_REGION.map(group => {
        const linksHtml = group.prefs.map(pName => `
          <a class="pref-link ${pref === pName ? 'is-selected' : ''}" href="javascript:void(0)" onclick="MachirikuScreens.setAreaModalStep('city', '${pName}')">${pName}</a>
        `).join('');

        return `
          <div class="area-row" style="margin-bottom: var(--space-4);">
            <div class="area-region-name" style="width: 120px; font-weight: 700; color: var(--text-main); font-size: 0.9375rem;">${group.region}</div>
            <div class="pref-line" style="display: flex; flex-wrap: wrap; gap: 0.9rem; align-items: center;">
              ${linksHtml}
            </div>
          </div>
        `;
      }).join('');

      bodyContent = `
        <div class="area-modal-body" style="padding-top: var(--space-3);">
          <p style="font-weight: 700; color: var(--text-main); font-size: 0.9375rem; margin-bottom: var(--space-3);">都道府県を選択してください</p>
          <div style="display: flex; flex-direction: column; gap: var(--space-2);">
            ${regionsHtml}
          </div>
        </div>
      `;
    } else {
      // Step 2: 市区町村選択 (添付画像2)
      const muniData = getMunicipalitiesForPref(pref);
      const groupsHtml = Object.entries(muniData).map(([groupTitle, cityList]) => {
        const itemsHtml = cityList.map(cityName => {
          const isChecked = pending.includes(cityName);
          const count = getMunicipalityPropertyCount(cityName);

          return `
            <div class="municipality-item">
              <input type="checkbox" id="muni-chk-${escapeHtml(cityName)}" value="${escapeHtml(cityName)}" ${isChecked ? 'checked' : ''} onchange="MachirikuScreens.handleAreaCityCheck('${escapeHtml(cityName)}', this.checked)">
              <button type="button" class="municipality-link" onclick="MachirikuScreens.handleAreaCitySoloSelect('${escapeHtml(cityName)}')">${escapeHtml(cityName)}</button>
              <span class="municipality-count">(${count})</span>
            </div>
          `;
        }).join('');

        return `
          <div class="municipality-group-header">${escapeHtml(groupTitle)}</div>
          <div class="municipality-grid">
            ${itemsHtml}
          </div>
        `;
      }).join('');

      const subbarHtml = pending.length > 0
        ? `
          <div style="display: flex; justify-content: flex-end; align-items: center; padding: 0.4rem var(--space-5); border-bottom: 1px solid var(--border-color); background-color: var(--bg-card);">
            <button type="button" class="btn-back-to-prefs" onclick="MachirikuScreens.setAreaModalStep('pref')">← 都道府県を選び直す (${escapeHtml(pref)})</button>
          </div>
        `
        : `
          <div class="area-modal-subbar">
            <h3 class="modal-instruction-title">${pref === '東京' ? '市区' : '市'}を選択してください。<small>（複数選択できます）</small></h3>
            <button type="button" class="btn-back-to-prefs" onclick="MachirikuScreens.setAreaModalStep('pref')">← 都道府県を選び直す (${escapeHtml(pref)})</button>
          </div>
        `;

      bodyContent = `
        ${subbarHtml}
        <div class="area-modal-body">
          ${groupsHtml}
        </div>
      `;
    }

    return `
      <div class="area-modal-backdrop" id="area-modal-backdrop" onclick="if(event.target === this) MachirikuScreens.closeAreaModal()">
        <div class="area-modal-dialog" role="dialog" aria-modal="true" aria-labelledby="area-modal-heading">
          <div class="area-modal-header">
            <div class="area-modal-title-wrap">
              <span class="area-accent-bar" aria-hidden="true"></span>
              <h2 class="area-modal-title" id="area-modal-heading">エリアを選択</h2>
            </div>
            <button type="button" class="btn-location-action" onclick="MachirikuScreens.handleCurrentLocationSearch()">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 2a8 8 0 0 0-8 8c0 5.25 8 12 8 12s8-6.75 8-12a8 8 0 0 0-8-8z"/><circle cx="12" cy="10" r="3"/></svg>
              現在地から探す
            </button>
          </div>

          ${bodyContent}

          ${areaModalState.step === 'city' ? `
            <div class="area-modal-footer">
              <button type="button" class="btn-text-action" onclick="MachirikuScreens.clearAreaSelection()">条件をクリア</button>
              <button type="button" class="btn-primary" style="min-height: 44px; padding: 0.45rem 1.4rem; font-size: 0.9375rem;" onclick="MachirikuScreens.applyAreaSelection()">このエリアで決定する (${prospectiveCount}件)</button>
            </div>
          ` : ''}

          <div class="area-modal-bottom-close-bar">
            <button type="button" class="btn-modal-pill-close" onclick="MachirikuScreens.closeAreaModal()">✕ 閉じる</button>
          </div>
        </div>
      </div>
    `;
  }

  // 賃料ポップオーバー レンダラー (ボタン直下コンパクト吹き出し)
  function renderRentPopoverHtml(state) {
    const minVal = rentPopoverState.pendingMin || 0;
    const maxVal = rentPopoverState.pendingMax != null ? rentPopoverState.pendingMax : 500000;
    const rentMinMan = Math.round(minVal / 10000);
    const rentMaxMan = maxVal < 50000000 ? Math.round(maxVal / 10000) : 50;
    const sliderLeftPct = Math.min(100, Math.max(0, (rentMinMan / 50) * 100));
    const sliderWidthPct = Math.min(100 - sliderLeftPct, Math.max(0, ((rentMaxMan - rentMinMan) / 50) * 100));

    // 実データから賃料ヒストグラムを計算（母集団：エリア・業種等の非賃料フィルター適用済）
    const baseProps = getRentHistogramBaseProperties();
    const { bins, maxCount, totalProperties } = computeRentHistogram(baseProps, rentPopoverState.includeMgmtFee);

    // 現在の条件に該当する物件数（ライブプレビュー用）
    const prospectiveCount = store.getFilteredProperties({
      rentMin: minVal,
      rentMax: maxVal,
      includeMgmtFee: rentPopoverState.includeMgmtFee,
      noDeposit: rentPopoverState.noDeposit
    }).length;

    const minOptions = [
      [0, '下限なし'],
      [50000, '5万円'],
      [100000, '10万円'],
      [120000, '12万円'],
      [140000, '14万円'],
      [150000, '15万円'],
      [160000, '16万円'],
      [180000, '18万円'],
      [200000, '20万円'],
      [250000, '25万円'],
      [300000, '30万円'],
      [400000, '40万円'],
      [500000, '50万円']
    ];

    const maxOptions = [
      [50000000, '上限なし'],
      [100000, '10万円'],
      [120000, '12万円'],
      [140000, '14万円'],
      [150000, '15万円'],
      [160000, '16万円'],
      [180000, '18万円'],
      [200000, '20万円'],
      [250000, '25万円'],
      [300000, '30万円'],
      [400000, '40万円'],
      [500000, '50万円']
    ];

    let minHasSelected = false;
    let minOptionsHtml = minOptions.map(([val, label]) => {
      const isSel = minVal === val;
      if (isSel) minHasSelected = true;
      return `<option value="${val}" ${isSel ? 'selected' : ''}>${label}</option>`;
    }).join('');
    if (!minHasSelected && minVal > 0) {
      minOptionsHtml = `<option value="${minVal}" selected>${rentMinMan}万円</option>` + minOptionsHtml;
    }

    let maxHasSelected = false;
    let maxOptionsHtml = maxOptions.map(([val, label]) => {
      const isSel = maxVal === val;
      if (isSel) maxHasSelected = true;
      return `<option value="${val}" ${isSel ? 'selected' : ''}>${label}</option>`;
    }).join('');
    if (!maxHasSelected && maxVal > 0 && maxVal < 50000000) {
      maxOptionsHtml = `<option value="${maxVal}" selected>${rentMaxMan}万円</option>` + maxOptionsHtml;
    }

    return `
      <div class="popover-modal-backdrop" onclick="if(event.target === this) MachirikuScreens.closeRentPopover()">
        <div class="filter-popover-card rent-popover-card" onclick="event.stopPropagation()">
          <div class="popover-header">
            <h3 class="popover-title">賃料</h3>
            <button type="button" class="popover-close-btn" onclick="MachirikuScreens.closeRentPopover()" aria-label="閉じる">✕</button>
          </div>
          <div class="rent-popover-content">
          <div class="rent-selects-row">
            <div class="rent-select-wrap">
              <label for="rent-sel-min">下限</label>
              <select id="rent-sel-min" onchange="MachirikuScreens.handleRentSelectChange('min', this.value)">
                ${minOptionsHtml}
              </select>
            </div>
            <span class="rent-tilde">〜</span>
            <div class="rent-select-wrap">
              <label for="rent-sel-max">上限</label>
              <select id="rent-sel-max" onchange="MachirikuScreens.handleRentSelectChange('max', this.value)">
                ${maxOptionsHtml}
              </select>
            </div>
          </div>

          <div class="rent-slider-container">
            <div class="rent-hist-indicator-bar">
              <span class="rent-hist-summary-text" id="rent-hist-summary-text">
                賃料分布 (母集団 <strong>${totalProperties}件</strong>)
              </span>
              <span class="rent-hist-hover-tip" id="rent-hist-hover-tip" style="display: none;"></span>
            </div>
            <div class="rent-histogram-bars" id="rent-histogram-bars" role="region" aria-label="賃料分布ヒストグラム">
              ${renderRentHistogramHtml(bins, maxCount, rentMinMan, rentMaxMan)}
            </div>
            <div class="dual-range-track-wrap">
              <div class="range-slider-rail"></div>
              <div class="range-slider-highlight" id="range-slider-highlight" style="left: ${sliderLeftPct}%; width: ${sliderWidthPct}%;"></div>
              <input type="range" id="rent-slider-min" min="0" max="50" step="1" value="${rentMinMan}" oninput="MachirikuScreens.handleRentSliderInput('min', this.value)" aria-label="賃料下限スライダー">
              <input type="range" id="rent-slider-max" min="0" max="50" step="1" value="${rentMaxMan}" oninput="MachirikuScreens.handleRentSliderInput('max', this.value)" aria-label="賃料上限スライダー">
            </div>
            <div class="rent-slider-ticks">
              <span>0</span>
              <span>10万</span>
              <span>20万</span>
              <span>30万</span>
              <span>40万</span>
              <span>50万+</span>
            </div>
          </div>

          <div class="rent-live-preview ${prospectiveCount === 0 ? 'is-zero' : ''}" id="rent-live-preview" aria-live="polite">
            ${prospectiveCount > 0 
              ? `この条件に該当する物件: <strong class="preview-count">${prospectiveCount}件</strong>`
              : `<span class="preview-zero-text">該当する物件: <strong>0件</strong> <small class="zero-hint">（賃料の範囲を広げてください）</small></span>`}
          </div>

          <div class="rent-options-stack">
            <label class="rent-option-check">
              <input type="checkbox" id="check-include-mgmt" ${rentPopoverState.includeMgmtFee ? 'checked' : ''} onchange="MachirikuScreens.handleRentOptionChange('mgmt', this.checked)">
              <span>管理費・共益費を含む</span>
            </label>
            <label class="rent-option-check">
              <input type="checkbox" id="check-no-deposit" ${rentPopoverState.noDeposit ? 'checked' : ''} onchange="MachirikuScreens.handleRentOptionChange('deposit', this.checked)">
              <span>敷金・礼金なし</span>
            </label>
          </div>
        </div>
        <div class="popover-footer">
          <button type="button" class="btn-text-action" onclick="MachirikuScreens.resetRentFilters()">リセット</button>
          <button type="button" class="btn-primary btn-apply-rent" id="btn-rent-apply" onclick="MachirikuScreens.applyRentFilters()">適用する (${prospectiveCount}件)</button>
        </div>
      </div>
    </div>
    `;
  }

  // 業種ポップオーバー レンダラー (ボタン直下2列ポップオーバー)
  function renderCatPopoverHtml(state) {
    const pending = catPopoverState.pendingCategories || [];
    const prospectiveCount = store.getFilteredProperties({ categories: pending }).length;
    const demandScores = getCategoryDemandScores();

    const itemsHtml = data.CATEGORIES.map(c => {
      const isChecked = pending.includes(c.id);
      const score = demandScores[c.id] || 0;

      return `
        <label class="cat-popover-item">
          <span class="cat-item-left">
            <input type="checkbox" value="${c.id}" ${isChecked ? 'checked' : ''} onchange="MachirikuScreens.handleCatCheckboxChange('${c.id}', this.checked)">
            <span class="cat-item-name">${escapeHtml(c.name)}</span>
          </span>
          <span class="cat-demand-score">需要 ${score}pt</span>
        </label>
      `;
    }).join('');

    return `
      <div class="popover-modal-backdrop" onclick="if(event.target === this) MachirikuScreens.closeCatPopover()">
        <div class="filter-popover-card cat-popover-card" onclick="event.stopPropagation()">
          <div class="popover-header">
            <h3 class="popover-title">希望業種（カテゴリ）</h3>
            <button type="button" class="popover-close-btn" onclick="MachirikuScreens.closeCatPopover()" aria-label="閉じる">✕</button>
          </div>
        <div class="cat-popover-grid">
          ${itemsHtml}
        </div>
        <div class="popover-footer">
          <button type="button" class="btn-text-action" onclick="MachirikuScreens.toggleAllCategories()">全選択 / 解除</button>
          <button type="button" class="btn-primary" style="min-height: 38px; padding: 0.35rem 1.15rem; font-size: 0.875rem;" onclick="MachirikuScreens.applyCatFilters()">業種を絞り込む (${prospectiveCount}件)</button>
        </div>
      </div>
    </div>
    `;
  }

  function renderS01() {
    const state = store.getState();
    const props = store.getFilteredProperties();
    const { keyword, area, pref = 'all', cities = [], category = 'all', categories = [], rentMin = 0, rentMax = 500000, includeMgmtFee = false, noDeposit = false, sort } = state.filters;

    const activeCities = (cities && cities.length > 0) ? cities : (pref === '栃木' ? ['宇都宮市'] : []);

    // 非アクティブ時はPending状態をストア同期
    if (!areaModalState.isOpen) {
      areaModalState.selectedPref = (pref !== 'all' ? pref : '栃木');
      areaModalState.pendingCities = [...activeCities];
    }
    if (!rentPopoverOpen) {
      rentPopoverState.pendingMin = rentMin;
      rentPopoverState.pendingMax = rentMax;
      rentPopoverState.includeMgmtFee = Boolean(includeMgmtFee);
      rentPopoverState.noDeposit = Boolean(noDeposit);
    }
    if (!catPopoverOpen) {
      catPopoverState.pendingCategories = (categories && categories.length) ? [...categories] : (category !== 'all' ? [category] : []);
    }

    // 各トリガーボタンのアクティブバッジ表示判定（画像表示箇所のバッジには市名を表示）
    const isAreaActive = (activeCities.length > 0) || (pref !== 'all');
    let areaBadgeText = '';
    if (activeCities.length > 0) {
      areaBadgeText = activeCities.length === 1 ? activeCities[0] : `${activeCities[0]} 他${activeCities.length - 1}`;
    }
    const areaBadgeHtml = areaBadgeText ? `<span class="filter-active-pill">${escapeHtml(areaBadgeText)}</span>` : '';

    const isRentActive = (rentMin > 0) || (rentMax < 500000) || includeMgmtFee || noDeposit;
    let rentBadgeText = '';
    if (rentMin > 0 && rentMax < 500000) {
      rentBadgeText = `${formatRent(rentMin)}〜${formatRent(rentMax)}万`;
    } else if (rentMin > 0) {
      rentBadgeText = `${formatRent(rentMin)}万〜`;
    } else if (rentMax < 500000) {
      rentBadgeText = `〜${formatRent(rentMax)}万`;
    } else if (isRentActive) {
      rentBadgeText = '条件あり';
    }
    const rentBadgeHtml = rentBadgeText ? `<span class="filter-active-pill">${escapeHtml(rentBadgeText)}</span>` : '';

    const activeCatCount = (categories && categories.length) || (category !== 'all' ? 1 : 0);
    const isCatActive = activeCatCount > 0;
    const catBadgeHtml = isCatActive ? `<span class="filter-active-pill">${activeCatCount}業種</span>` : '';

    let areaDisplay = '宇都宮市';
    if (activeCities.length > 0) areaDisplay = activeCities.join('・');
    else if (pref !== 'all') areaDisplay = pref;

    const cardsHtml = props.map(p => {
      const d1 = p.topDemands?.[0] || { label: 'カフェ・喫茶店', votes: 148 };
      const d2 = p.topDemands?.[1] || { label: 'パン・ベーカリー', votes: 96 };
      const d3 = p.topDemands?.[2] || null;

      const totalVotes = p.votesCount || (d1.votes + (d2 ? d2.votes : 0) + (d3 ? d3.votes : 0)) || 100;
      const pct1 = Math.min(100, Math.max(10, Math.round((d1.votes / totalVotes) * 100)));
      const pct2 = d2 ? Math.min(100 - pct1, Math.max(8, Math.round((d2.votes / totalVotes) * 100))) : 0;
      const pct3 = d3 ? Math.min(100 - pct1 - pct2, Math.max(5, Math.round((d3.votes / totalVotes) * 100))) : 0;

      const rentMan = formatRent(p.rent);
      const mgmt = p.managementFee == null ? '管理費等：記載なし' : `管理費等 ${formatMoney(p.managementFee)}円`;
      const isPrClass = p.isPr ? 'is-pr' : '';

      return `
        <article class="property-card ${isPrClass}" data-id="${p.id}" onmouseenter="window.MachirikuMap && MachirikuMap.highlightProperty('${p.id}')" onmouseleave="window.MachirikuMap && MachirikuMap.clearHighlight()" onfocusin="window.MachirikuMap && MachirikuMap.highlightProperty('${p.id}')" onfocusout="window.MachirikuMap && MachirikuMap.clearHighlight()">
          <div class="card-top-badges">
            ${p.isPr ? '<span class="badge-pr">PR注目</span>' : ''}
            <span class="badge-status status-${p.status}">${p.statusLabel}</span>
          </div>
          <div class="card-body-layout">
            <div class="card-thumb-wrap">
              ${renderPropertyImage(p, 'class="card-thumb-svg"')}
            </div>
            <div class="card-info-pane">
              <div>
                <h2 class="card-prop-title"><a class="property-title-link" href="${escapeHtml(resolveDetailHref(p.id))}">${escapeHtml(p.title)}</a></h2>
                <div class="card-prop-address">${escapeHtml(p.address)}（${escapeHtml(p.access)}）</div>
                <div class="card-rent-row">
                  <div class="rent-main">${rentMan}万円<small>/月</small></div>
                  <div class="rent-sub">${mgmt}</div>
                </div>
                <div class="card-specs-row">
                  <span><strong>${p.areaTsubo}</strong> 坪 (${p.areaSqm}㎡)</span>
                  <span><strong>${escapeHtml(p.floor)}</strong></span>
                  <span>${escapeHtml(p.condition)}</span>
                </div>
              </div>

              <!-- 住民需要スコア & 需要バー (1位表示 + 2・3位トグル展開) -->
              <div class="demand-preview-box">
                <div class="demand-box-header">
                  <div class="demand-box-score">
                    住民需要スコア <span class="demand-votes-count">(総計 ${p.votesCount}票)</span>
                  </div>
                </div>
                <div class="demand-stacked-bar" role="progressbar" aria-label="需要ランキング内訳">
                  <span class="demand-seg seg-1" style="width: ${pct1}%;" title="1位: ${escapeHtml(d1.label)} (${d1.votes}票 / ${pct1}%)"></span>
                  ${d2 ? `<span class="demand-seg seg-2" style="width: ${pct2}%;" title="2位: ${escapeHtml(d2.label)} (${d2.votes}票 / ${pct2}%)"></span>` : ''}
                  ${d3 ? `<span class="demand-seg seg-3" style="width: ${pct3}%;" title="3位: ${escapeHtml(d3.label)} (${d3.votes}票 / ${pct3}%)"></span>` : ''}
                </div>
                <div class="demand-box-body">
                  <div class="demand-rank-primary-row">
                    <span class="demand-chip"><span class="chip-color c-1"></span><strong>1位:</strong> ${escapeHtml(d1.label)} (${d1.votes}票)</span>
                    ${d2 ? `
                    <button type="button" class="btn-demand-toggle" onclick="event.preventDefault(); event.stopPropagation(); MachirikuScreens.toggleDemandAccordion('${p.id}', this);" aria-expanded="false" title="2位・3位の需要を表示">
                      <svg class="chevron-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>
                    </button>` : ''}
                  </div>
                  ${d2 ? `
                  <div id="demand-subranks-${p.id}" class="demand-subranks" style="display: none;">
                    <span class="demand-chip"><span class="chip-color c-2"></span><strong>2位:</strong> ${escapeHtml(d2.label)} (${d2.votes}票)</span>
                    ${d3 ? `<span class="demand-chip"><span class="chip-color c-3"></span><strong>3位:</strong> ${escapeHtml(d3.label)} (${d3.votes}票)</span>` : ''}
                  </div>` : ''}
                  <div class="demand-vote-action-row">
                    <a href="${escapeHtml(resolveScreenHref(`#s03?id=${p.id}`))}" class="demand-vote-btn" title="この物件に欲しいお店を投票">+ この物件に欲しいお店を投票</a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </article>
      `;
    }).join("");

    return `
      <section class="screen-view s01-view" data-screen="S01">
        <!-- 検索バー (アットホーム風 絞り込み条件) -->
        ${renderHeaderBanner("S01", "空き店舗を探す", "", "")}
        <div class="portal-search-bar">
          <form id="s01-search-form" onsubmit="event.preventDefault(); MachirikuScreens.handleS01Search(this);">
            <div class="search-filter-grid">
              <div class="form-group" style="margin-bottom: 0;">
                <label for="search-keyword">物件名・通り名</label>
                <div class="search-input-wrap">
                  <input id="search-keyword" type="search" name="keyword" class="form-control search-keyword-input" placeholder="建物名・部屋番号・備考等" value="${escapeHtml(keyword)}">
                  <button type="submit" class="btn-search-inside" aria-label="検索する">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                    <span>検索</span>
                  </button>
                </div>
              </div>
            </div>
            
            <!-- 3連ドロップダウントリガー (エリア ▾ / 賃料 ▾ / 業種 ▾) ＋ 右側に条件クリアボタン -->
            <div class="search-filter-triggers-row" role="toolbar" aria-label="絞り込みメニュー">
              <!-- エリア ▾ (モーダル展開) -->
              <button type="button" class="btn-filter-trigger ${isAreaActive ? 'is-active' : ''}" onclick="MachirikuScreens.openAreaModal()">
                <span>エリア</span>
                ${areaBadgeHtml}
                <span class="trigger-caret">▾</span>
              </button>

              <!-- 賃料 ▾ (ボタン直下コンパクトポップオーバー) -->
              <div class="filter-popover-anchor" id="rent-popover-anchor">
                <button type="button" class="btn-filter-trigger ${rentPopoverOpen ? 'is-open' : ''} ${isRentActive ? 'is-active' : ''}" onclick="event.stopPropagation(); MachirikuScreens.toggleRentPopover()">
                  <span>賃料</span>
                  ${rentBadgeHtml}
                  <span class="trigger-caret">▾</span>
                </button>
                ${rentPopoverOpen ? renderRentPopoverHtml(state) : ''}
              </div>

              <!-- 業種 ▾ (ボタン直下2列ポップオーバー) -->
              <div class="filter-popover-anchor" id="cat-popover-anchor">
                <button type="button" class="btn-filter-trigger ${catPopoverOpen ? 'is-open' : ''} ${isCatActive ? 'is-active' : ''}" onclick="event.stopPropagation(); MachirikuScreens.toggleCatPopover()">
                  <span>業種</span>
                  ${catBadgeHtml}
                  <span class="trigger-caret">▾</span>
                </button>
                ${catPopoverOpen ? renderCatPopoverHtml(state) : ''}
              </div>

              <!-- 画像の部分の右側に配置する条件クリアボタン -->
              <button type="button" class="btn-filter-clear" onclick="MachirikuScreens.resetSearch()" title="すべての絞り込み条件をクリア">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                <span>条件をクリア</span>
              </button>
            </div>
          </form>
        </div>

        <!-- 2カラム分割: 物件リスト × Mapbox風ベクター地図 -->
        <div class="portal-split-layout">
          <!-- 左カラム: 物件リスト -->
          <div class="property-cards-column">
            <div class="results-meta-bar">
              <div class="results-count">${escapeHtml(areaDisplay)}の店舗・事務所: <strong>${props.length}</strong> 件表示中</div>
              <div class="results-sort-wrap">
                <label class="results-sort-label" for="field-1">並び順:</label>
                <select id="field-1" class="form-select results-sort-select" onchange="MachirikuScreens.handleSortChange(this.value)">
                  <option value="score_desc" ${sort === 'score_desc' ? 'selected' : ''}>住民需要スコア順</option>
                  <option value="votes_desc" ${sort === 'votes_desc' ? 'selected' : ''}>投票総数順</option>
                  <option value="rent_asc" ${sort === 'rent_asc' ? 'selected' : ''}>賃料が安い順</option>
                  <option value="rent_desc" ${sort === 'rent_desc' ? 'selected' : ''}>賃料が高い順</option>
                  <option value="area_desc" ${sort === 'area_desc' ? 'selected' : ''}>面積が広い順</option>
                </select>
              </div>
            </div>

            <div class="property-cards-feed" id="property-cards-feed">
              ${cardsHtml || `<div class="empty-state"><h2>条件に合う物件が見つかりません</h2><p>キーワードや賃料の条件を変えて、もう一度お試しください。</p><button type="button" class="btn-secondary" onclick="MachirikuScreens.resetSearch()">検索条件を解除する</button></div>`}
            </div>
          </div>

          <!-- 右カラム: Google Maps API カスタムマップ -->
          <div class="portal-map-pane" id="portal-map-pane">
            <div id="google-map-canvas" class="google-map-canvas" style="width:100%; height:100%;"></div>
          </div>
        </div>

        <!-- エリア選択 モーダルウィンドウ (中央展開) -->
        ${areaModalState.isOpen ? renderAreaModalHtml(state) : ''}
      </section>
    `;
  }

  // =========================================================================
  // S02: 物件詳細 (JSP本体描画 + ビューモデル共通ヘルパー)
  // =========================================================================
  function buildS02ViewModel(params) {
    const propId = params?.id || store.getProperties()[0]?.id;
    const prop = store.getPropertyById(propId);
    if (!prop) return null;

    const state = store.getState();
    const isFollowed = state.currentUser.followedProps?.includes(prop.id);
    const hasVoted = Boolean(state.currentUser.votedProps?.[prop.id]);
    const rentMan = formatRent(prop.rent);
    const mgmt = prop.managementFee == null ? '掲載なし（要確認）' : `${formatMoney(prop.managementFee)}円`;

    const activeDemands = (prop.topDemands || [])
      .filter(d => (d.votes || 0) > 0)
      .slice()
      .sort((a, b) => (b.score - a.score) || ((b.rank1Votes || 0) - (a.rank1Votes || 0)));

    const maxDemandScore = Math.max(...activeDemands.map(d => d.score || 0), 1);

    const top3DemandsHtml = activeDemands.slice(0, 3).map((d, idx) => {
      const sub = data.SUBCATS[d.subcatId] || { name: d.label, color: "var(--primary-600)", icon: "" };
      const percent = Math.min(Math.round((d.votes / (prop.votesCount || 1)) * 100), 100);
      return `
        <div class="demand-bar-item">
          <div class="demand-bar-header" style="font-size:0.85rem;">
            <span>第${idx + 1}位: ${escapeHtml(sub.name)}</span>
            <span style="color:var(--primary-700); font-weight:700;">${d.votes}票 (${percent}%)</span>
          </div>
          <div class="demand-progress-track" style="height:8px; background:rgba(0,0,0,0.06);">
            <div class="demand-progress-fill" style="width: ${percent}%; background-color: ${sub.color};"></div>
          </div>
        </div>
      `;
    }).join("");

    const renderStackedDemandItem = (d, idx) => {
      const sub = data.SUBCATS[d.subcatId] || { name: d.label, categoryName: "", color: "var(--primary-600)" };
      const hasBreakdown = typeof d.rank1Votes === "number" || typeof d.rank2Votes === "number" || typeof d.rank3Votes === "number";
      const r1 = hasBreakdown ? (d.rank1Votes || 0) : (d.votes || 0);
      const r2 = hasBreakdown ? (d.rank2Votes || 0) : 0;
      const r3 = hasBreakdown ? (d.rank3Votes || 0) : 0;
      const totalVotes = (r1 + r2 + r3) || d.votes || 0;
      const w1 = r1;
      const w2 = Math.round(r2 * 6) / 10;
      const w3 = Math.round(r3 * 3) / 10;
      const barWidthPct = Math.max(4, Math.round(((d.score || 0) / maxDemandScore) * 1000) / 10);
      return `
        <div class="demand-bar-item">
          <div class="demand-bar-header demand-stacked-header">
            <span class="demand-stacked-title">
              <span>第${idx + 1}位: ${escapeHtml(sub.name)}</span>
              ${sub.categoryName ? `<span class="demand-cat-badge">${escapeHtml(sub.categoryName)}</span>` : ''}
            </span>
            <span class="demand-stacked-metrics">
              <strong>${d.score} pt</strong>
              <span class="demand-votes-breakdown">/ 計${totalVotes}票</span>
            </span>
          </div>
          <div class="demand-stacked-track" aria-hidden="true">
            <div class="demand-stacked-fill" style="width: ${barWidthPct}%;">
              ${w1 > 0 ? `<span class="demand-stacked-seg rank-1" style="flex: ${w1} 0 0%;" title="第1希望: ${r1}票 (×1.0)"></span>` : ''}
              ${w2 > 0 ? `<span class="demand-stacked-seg rank-2" style="flex: ${w2} 0 0%;" title="第2希望: ${r2}票 (×0.6)"></span>` : ''}
              ${w3 > 0 ? `<span class="demand-stacked-seg rank-3" style="flex: ${w3} 0 0%;" title="第3希望: ${r3}票 (×0.3)"></span>` : ''}
            </div>
          </div>
        </div>
      `;
    };

    const top5DemandsHtml = activeDemands.slice(0, 5).map((d, idx) => renderStackedDemandItem(d, idx)).join("");
    const restDemands = activeDemands.slice(5);
    const restDemandsHtml = restDemands.map((d, idx) => renderStackedDemandItem(d, idx + 5)).join("");

    const floorPart = (prop.floorNumber && prop.totalFloors)
      ? `${prop.floorNumber} / ${prop.totalFloors}`
      : (prop.floor || '掲載なし');
    const floorStructure = prop.structure ? `${floorPart} ・ ${prop.structure}` : floorPart;

    const infraItems = data.INFRASTRUCTURE_FACILITIES || [
      { key: 'hasInuki', label: '居抜き' },
      { key: 'hasParking', label: '駐車場あり' },
      { key: 'hasBarrierFree', label: 'バリアフリー' },
      { key: 'hasPrivateToilet', label: '専用トイレ' },
      { key: 'hasIndividualAc', label: '個別空調' },
      { key: 'hasPower', label: '動力あり' },
      { key: 'hasCityGas', label: '都市ガス' },
      { key: 'hasWaterDrainage', label: '給排水' },
      { key: 'hasGreaseTrap', label: 'グリストラップ' },
      { key: 'hasExhaustDuct', label: '排気ダクト' }
    ];

    const resolveInfraAvailable = (p, key) => {
      if (p.infrastructure && typeof p.infrastructure[key] === 'boolean') {
        return p.infrastructure[key];
      }
      const joined = `${(p.facilities || []).join(' ')} ${p.listingStatusRaw || ''} ${p.condition || ''}`;
      switch (key) {
        case 'hasInuki': return joined.includes('居抜き');
        case 'hasParking': return joined.includes('駐車場');
        case 'hasBarrierFree': return joined.includes('バリアフリー');
        case 'hasPrivateToilet': return joined.includes('専用トイレ') || joined.includes('専用水洗トイレ');
        case 'hasIndividualAc': return joined.includes('個別空調') || joined.includes('個別エアコン');
        case 'hasPower': return joined.includes('動力');
        case 'hasCityGas': return joined.includes('都市ガス');
        case 'hasWaterDrainage': return joined.includes('給排水');
        case 'hasGreaseTrap': return joined.includes('グリストラップ');
        case 'hasExhaustDuct': return joined.includes('排気ダクト') || joined.includes('換気ダクト');
        default: return false;
      }
    };

    const infraBadgesHtml = infraItems.map(item => {
      const available = resolveInfraAvailable(prop, item.key);
      return `
        <li class="infra-facility-chip ${available ? 'is-available' : 'is-unavailable'}" aria-label="${escapeHtml(item.label)}: ${available ? 'あり' : 'なし'}">
          <span class="infra-chip-mark" aria-hidden="true">${available ? '✓' : 'ー'}</span>
          <span>${escapeHtml(item.label)}</span>
        </li>
      `;
    }).join('');

    const featureTags = Array.isArray(prop.featureTags)
      ? prop.featureTags
      : (prop.facilities || []).filter(f => !['都市ガス', '給排水設備', '給排水', 'グリストラップ', '換気ダクト', '動力電力', '駐車場あり', '専用トイレ'].includes(f));

    const isDetailsDefaultOpen = state.currentRole === 'business' || state.currentRole === 'owner';

    const defaultExterior = {
      index: 0,
      kind: 'exterior',
      label: prop.imageCaption || `${prop.title}の外観`,
      url: resolveAssetUrl(prop.coverImage || IMAGE_PLACEHOLDER),
      sourceUrl: prop.coverImage
    };

    const galleryItems = (prop.gallery && prop.gallery.length)
      ? prop.gallery.map((it, idx) => {
          const resolvedUrl = resolveAssetUrl(it.url);
          const unavailable = !it.url || it.url === IMAGE_PLACEHOLDER || failedImages.has(it.url) || failedImages.has(resolvedUrl);
          return {
            ...it,
            index: idx,
            url: unavailable ? resolveAssetUrl(IMAGE_PLACEHOLDER) : resolvedUrl,
            isUnavailable: unavailable
          };
        })
      : [defaultExterior];

    let initialIdx = 0;
    if (currentGallery.propId === prop.id && galleryItems[currentGallery.index]) {
      initialIdx = currentGallery.index;
    } else {
      const extIdx = galleryItems.findIndex(it => it.kind === 'exterior');
      initialIdx = extIdx >= 0 ? extIdx : 0;
    }

    currentGallery = {
      propId: prop.id,
      index: initialIdx,
      items: galleryItems
    };

    const gallerySlidesHtml = galleryItems.map((item, idx) => `
      <div class="gallery-slide-item" data-index="${idx}" role="group" aria-roledescription="slide" aria-label="${idx + 1} / ${galleryItems.length}">
        <img src="${escapeHtml(item.url)}" alt="${escapeHtml(prop.title)} - ${escapeHtml(item.label || '')}" loading="${idx === initialIdx ? 'eager' : 'lazy'}" fetchpriority="${idx === initialIdx ? 'high' : 'low'}" decoding="async" referrerpolicy="no-referrer" onerror="MachirikuScreens.handlePropertyImageError(this)">
      </div>
    `).join('');

    const galleryThumbsHtml = galleryItems.map((img, i) => `
      <button type="button" class="gallery-thumb-btn ${i === initialIdx ? 'is-selected' : ''}" data-index="${i}" aria-label="${escapeHtml(img.label || `写真 ${i + 1}`)}" aria-current="${i === initialIdx ? 'true' : 'false'}" onclick="MachirikuScreens.selectGalleryImage(${i})" title="${escapeHtml(img.label)}">
        <img src="${escapeHtml(img.url)}" alt="" loading="lazy" fetchpriority="low" decoding="async" referrerpolicy="no-referrer" onerror="MachirikuScreens.handlePropertyImageError(this)">
      </button>
    `).join('');

    let primaryCtaClass = 'btn-cta-apply';
    let primaryCtaHash = `#s07?id=${prop.id}`;
    let primaryCtaLabel = 'この物件の需要を確認する';
    if (state.currentRole === 'resident') {
      primaryCtaClass = 'btn-cta-vote';
      primaryCtaHash = `#s03?id=${prop.id}`;
      primaryCtaLabel = hasVoted ? '投票内容を変更する' : '欲しいお店に投票する';
    } else if (state.currentRole === 'business') {
      primaryCtaClass = 'btn-cta-apply';
      primaryCtaHash = `#s08?id=${prop.id}`;
      primaryCtaLabel = 'この物件に出店を申し込む';
    } else if (state.currentRole === 'owner' && prop.ownerId === state.currentUser.id) {
      primaryCtaClass = 'btn-cta-apply';
      primaryCtaHash = `#s12?id=${prop.id}`;
      primaryCtaLabel = '物件の掲載内容を編集する';
    }

    return {
      prop,
      state,
      isFollowed,
      rentMan,
      mgmt,
      activeDemands,
      top3DemandsHtml,
      top5DemandsHtml,
      restDemands,
      restDemandsHtml,
      floorStructure,
      infraBadgesHtml,
      featureTags,
      isDetailsDefaultOpen,
      galleryItems,
      initialIdx,
      gallerySlidesHtml,
      galleryThumbsHtml,
      primaryCtaClass,
      primaryCtaHref: resolveScreenHref(primaryCtaHash),
      primaryCtaLabel
    };
  }

  /**
   * property/detail.jsp に静的に記述されたS02のHTML構造へ物件データ・状態を流し込む。
   */
  function hydrateS02(params) {
    if (typeof document === 'undefined') return;
    const emptyEl = document.getElementById('s02-empty-state');
    const detailEl = document.getElementById('s02-detail-section');
    if (!detailEl) return;

    const vm = buildS02ViewModel(params);
    if (!vm) {
      detailEl.hidden = true;
      if (emptyEl) emptyEl.hidden = false;
      return;
    }

    if (emptyEl) emptyEl.hidden = true;
    detailEl.hidden = false;

    const { prop, state } = vm;
    const setText = (id, value) => {
      const el = document.getElementById(id);
      if (el) el.textContent = value;
    };

    // ヘッダーバナー
    setText('s02-prop-title', prop.title || '');
    const statusBadgeEl = document.getElementById('s02-status-badge');
    if (statusBadgeEl) {
      statusBadgeEl.textContent = prop.statusLabel || '';
      statusBadgeEl.hidden = !prop.statusLabel;
    }
    const subtitleEl = document.getElementById('s02-prop-subtitle');
    if (subtitleEl) {
      subtitleEl.textContent = prop.subtitle || '';
      subtitleEl.hidden = !prop.subtitle;
    }

    // ギャラリー
    const galleryBoxEl = document.getElementById('s02-gallery-box');
    if (galleryBoxEl) galleryBoxEl.setAttribute('data-prop', prop.id);
    const hasMultiPhotos = vm.galleryItems.length > 1;
    const prevBtn = document.getElementById('s02-gallery-prev-btn');
    const nextBtn = document.getElementById('s02-gallery-next-btn');
    if (prevBtn) prevBtn.hidden = !hasMultiPhotos;
    if (nextBtn) nextBtn.hidden = !hasMultiPhotos;

    const sliderTrack = document.getElementById('gallery-slider-track');
    if (sliderTrack) {
      sliderTrack.style.transform = `translateX(-${vm.initialIdx * 100}%)`;
      sliderTrack.innerHTML = vm.gallerySlidesHtml;
    }
    const allPhotosBtn = document.getElementById('s02-gallery-all-btn');
    if (allPhotosBtn) allPhotosBtn.onclick = () => openAllPhotosModal(prop.id);
    setText('s02-gallery-all-count', String(vm.galleryItems.length));
    setText('gallery-current-index', String(vm.initialIdx + 1));
    setText('gallery-total-count', String(vm.galleryItems.length));

    const thumbsWrapper = document.getElementById('s02-thumbs-wrapper');
    const thumbsTrack = document.getElementById('gallery-thumbs-track');
    if (thumbsWrapper) thumbsWrapper.hidden = !hasMultiPhotos;
    if (thumbsTrack) thumbsTrack.innerHTML = hasMultiPhotos ? vm.galleryThumbsHtml : '';

    // 物件募集概要
    const descEl = document.getElementById('s02-overview-description');
    if (descEl) {
      if (prop.description) {
        descEl.innerHTML = escapeHtml(prop.description).replace(/\n/g, '<br>');
        descEl.hidden = false;
      } else {
        descEl.innerHTML = '';
        descEl.hidden = true;
      }
    }

    const specRentEl = document.getElementById('s02-spec-rent');
    if (specRentEl) {
      specRentEl.innerHTML = `<strong style="font-size:1.3rem; color:var(--accent-price);">${vm.rentMan}万円</strong> /月 （管理費等: ${escapeHtml(vm.mgmt)}）${prop.source && prop.rentTaxStatus === 'unknown' ? '<br><small>税区分は掲載元に確認</small>' : ''}`;
    }
    setText('s02-spec-condition', prop.condition || prop.listingStatusRaw || '掲載なし（要確認）');
    setText('s02-spec-address', prop.address || '');
    setText('s02-spec-access', prop.access || '');
    const specAreaEl = document.getElementById('s02-spec-area');
    if (specAreaEl) {
      specAreaEl.innerHTML = `<strong>${prop.areaTsubo}坪</strong> （${prop.areaSqm}㎡）`;
    }

    // 展開式の詳細条件
    const specsExtraEl = document.getElementById('s02-specs-extra');
    const specsToggleBtn = document.getElementById('s02-specs-toggle-btn');
    if (specsExtraEl) {
      specsExtraEl.hidden = !vm.isDetailsDefaultOpen;
      specsExtraEl.classList.toggle('is-expanded', vm.isDetailsDefaultOpen);
    }
    if (specsToggleBtn) {
      specsToggleBtn.setAttribute('aria-expanded', String(vm.isDetailsDefaultOpen));
    }
    setText(
      's02-spec-deposits',
      `敷金: ${prop.deposit ?? '掲載なし（要確認）'} / 礼金: ${prop.keyMoney ?? '掲載なし（要確認）'} / 保証金: ${prop.securityDeposit ?? '掲載なし（要確認）'}`
    );
    const otherFeesEl = document.getElementById('s02-spec-other-fees');
    if (otherFeesEl) {
      otherFeesEl.innerHTML = prop.otherFees?.length
        ? `<ul class="listing-fees">${prop.otherFees.map(f => `<li>${escapeHtml(f.name)}: ${escapeHtml(f.amountRaw)}</li>`).join('')}</ul>`
        : '掲載なし';
    }
    setText('s02-spec-floor-structure', vm.floorStructure);
    setText('s02-spec-built-year', prop.builtYear || '掲載なし（要確認）');
    setText('s02-spec-handover', `${prop.listingStatusRaw || '掲載なし'} / ${prop.handover || '相談'}`);

    const infraGridEl = document.getElementById('s02-infra-grid');
    if (infraGridEl) infraGridEl.innerHTML = vm.infraBadgesHtml;

    const featureRowEl = document.getElementById('s02-feature-tags-row');
    const featureTagsEl = document.getElementById('s02-feature-tags');
    if (featureRowEl && featureTagsEl) {
      if (vm.featureTags.length) {
        featureTagsEl.innerHTML = vm.featureTags.map(tag => `<span class="badge-feature">${escapeHtml(tag)}</span>`).join('');
        featureRowEl.hidden = false;
      } else {
        featureTagsEl.innerHTML = '';
        featureRowEl.hidden = true;
      }
    }

    setText('s02-permit-status', `✓ ${prop.permitStatus || '取得相談可'}`);
    const sourceNotesRowEl = document.getElementById('s02-source-notes-row');
    const sourceNotesListEl = document.getElementById('s02-source-notes-list');
    if (sourceNotesRowEl && sourceNotesListEl) {
      if (prop.sourceNotes?.length) {
        sourceNotesListEl.innerHTML = prop.sourceNotes.map(n => `<li>${escapeHtml(n)}</li>`).join('');
        sourceNotesRowEl.hidden = false;
      } else {
        sourceNotesListEl.innerHTML = '';
        sourceNotesRowEl.hidden = true;
      }
    }

    const sourceInfoEl = document.getElementById('s02-source-info');
    const agentFallbackEl = document.getElementById('s02-agent-fallback');
    if (prop.source) {
      if (sourceInfoEl) sourceInfoEl.innerHTML = renderSourceInformation(prop);
      if (agentFallbackEl) agentFallbackEl.hidden = true;
    } else {
      if (sourceInfoEl) sourceInfoEl.innerHTML = '';
      if (agentFallbackEl) {
        agentFallbackEl.hidden = false;
        setText('s02-agent-name', prop.agent ? prop.agent.name : (prop.broker ? prop.broker.name : '株式会社宇都宮不動産 本店'));
        setText('s02-agent-license', `${prop.agent ? prop.agent.license : '栃木県知事 (4) 第12345号'} / 免許番号・取引態様: 専任媒介`);
        setText('s02-prop-code-id', prop.id);
      }
    }

    // 需要分析
    setText('s02-kpi-score', String(prop.demandScore));
    setText('s02-kpi-votes', String(prop.votesCount));
    setText('s02-kpi-top-label', vm.activeDemands[0]?.label || '未集計');
    setText('s02-kpi-top-sub', vm.activeDemands[0] ? `${vm.activeDemands[0].score} pt / 計${vm.activeDemands[0].votes}票` : '集計中');

    const demandTopEl = document.getElementById('s02-demand-top-list');
    if (demandTopEl) {
      demandTopEl.classList.toggle('demand-ranking-list-top', vm.restDemands.length > 0);
      demandTopEl.innerHTML = vm.top5DemandsHtml || '<p class="sample-note">まだ投票がありません。</p>';
    }

    const demandExtraWrapEl = document.getElementById('s02-demand-extra-wrap');
    const demandExtraEl = document.getElementById('s02-demand-extra');
    const demandExtraListEl = document.getElementById('s02-demand-extra-list');
    const demandToggleBtn = document.getElementById('s02-demand-toggle-btn');
    if (demandExtraWrapEl && demandExtraListEl) {
      if (vm.restDemands.length > 0) {
        demandExtraListEl.innerHTML = vm.restDemandsHtml;
        setText('s02-demand-toggle-closed', `6位以下の希望業種を見る（${vm.restDemands.length}業種）`);
        setText('s02-demand-toggle-open', `6位以下の希望業種を閉じる（${vm.restDemands.length}業種）`);
        if (demandExtraEl) {
          demandExtraEl.classList.remove('is-expanded');
          demandExtraEl.setAttribute('hidden', 'until-found');
        }
        if (demandToggleBtn) demandToggleBtn.setAttribute('aria-expanded', 'false');
        demandExtraWrapEl.hidden = false;
      } else {
        demandExtraListEl.innerHTML = '';
        demandExtraWrapEl.hidden = true;
      }
    }

    // サイドバー CTA
    const showPriceBanner = state.currentRole === 'business' || state.currentRole === 'owner';
    const priceBannerEl = document.getElementById('s02-cta-price-banner');
    const demandBannerEl = document.getElementById('s02-cta-demand-banner');
    if (priceBannerEl) priceBannerEl.hidden = !showPriceBanner;
    if (demandBannerEl) demandBannerEl.hidden = showPriceBanner;

    if (showPriceBanner) {
      const taxSuffix = prop.rentTaxStatus === 'inclusive' ? '（税込）' : prop.rentTaxStatus === 'exclusive' ? '（税別）' : '';
      setText('s02-cta-rent-label', `月額賃料${taxSuffix}`);
      setText('s02-cta-rent-val', `${vm.rentMan}万円`);
      setText('s02-cta-mgmt', `管理費等: ${vm.mgmt}`);
    } else {
      const top3El = document.getElementById('s02-top3-demand-list');
      if (top3El) top3El.innerHTML = vm.top3DemandsHtml || '<p class="sample-note">まだ投票がありません。</p>';
    }

    const primaryCtaEl = document.getElementById('s02-primary-cta');
    if (primaryCtaEl) {
      primaryCtaEl.className = vm.primaryCtaClass;
      primaryCtaEl.setAttribute('href', vm.primaryCtaHref);
      primaryCtaEl.textContent = vm.primaryCtaLabel;
    }

    const followBtnEl = document.getElementById('s02-follow-btn');
    if (followBtnEl) {
      followBtnEl.setAttribute('data-follow-id', prop.id);
      followBtnEl.setAttribute('aria-pressed', String(Boolean(vm.isFollowed)));
      followBtnEl.textContent = vm.isFollowed ? 'フォロー中・解除する' : '開店のようすをフォローする';
      followBtnEl.onclick = () => handleToggleFollow(prop.id);
    }

    const showSecondaryNav = state.currentRole !== 'resident';
    const sideHrEl = document.getElementById('s02-side-hr');
    const secondaryNavEl = document.getElementById('s02-side-secondary-nav');
    if (sideHrEl) sideHrEl.hidden = !showSecondaryNav;
    if (secondaryNavEl) secondaryNavEl.hidden = !showSecondaryNav;

    const navDemandEl = document.getElementById('s02-nav-demand');
    const navOpeningEl = document.getElementById('s02-nav-opening');
    const navPrEl = document.getElementById('s02-nav-pr');
    if (navDemandEl) navDemandEl.setAttribute('href', resolveScreenHref(`#s07?id=${prop.id}`));
    if (navOpeningEl) navOpeningEl.setAttribute('href', resolveScreenHref(`#s05?id=${prop.id}`));
    if (navPrEl) {
      navPrEl.setAttribute('href', resolveScreenHref(`#s33?id=${prop.id}`));
      navPrEl.hidden = state.currentRole !== 'owner';
    }

    // 所在地 & Google Map
    setText('s02-side-address', prop.address || '');
    const mapEl = document.getElementById('s02-location-map');
    if (mapEl) {
      mapEl.setAttribute('data-prop-id', prop.id);
      mapEl.setAttribute('data-lat', String(prop.location?.lat || 36.559312));
      mapEl.setAttribute('data-lng', String(prop.location?.lng || 139.882105));
      mapEl.setAttribute('data-title', prop.title || '対象物件');
    }
  }

  function renderS02(params) {
    const vm = buildS02ViewModel(params);
    if (!vm) return renderEmptyState('S02', "物件が見つかりません", "掲載が終了したか、まだ物件が登録されていません。", "#s01", "物件一覧へ");

    const { prop, state, isFollowed, rentMan, mgmt, activeDemands, top3DemandsHtml, top5DemandsHtml, restDemands, restDemandsHtml, floorStructure, infraBadgesHtml, featureTags, isDetailsDefaultOpen, galleryItems, initialIdx, gallerySlidesHtml, galleryThumbsHtml } = vm;

    setTimeout(() => {
      initGallerySlider();
    }, 0);

    return `
      <section class="screen-view s02-view" data-screen="S02">
        ${renderHeaderBanner("S02", prop.title, prop.statusLabel, prop.subtitle, [{ label: "物件検索", hash: "#s01" }])}

        <div class="detail-layout-grid">
          <!-- 左メインコンテンツ -->
          <div class="detail-main-pane">
            <!-- 写真ギャラリー (アットホーム × HOME'S仕様 カルーセル) -->
            <div class="detail-gallery-box" id="s02-gallery-box" data-prop="${prop.id}" role="region" aria-roledescription="carousel" aria-label="物件写真ギャラリー">
              <!-- メイン写真プレビュー -->
              <div class="gallery-main-container">
                ${galleryItems.length > 1 ? `
                  <button type="button" class="gallery-nav-btn prev" onclick="MachirikuScreens.navGallery(-1)" aria-label="前の写真">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>
                  </button>
                ` : ''}
                <div class="gallery-main-view" id="gallery-main-view">
                  <div class="gallery-slider-track" id="gallery-slider-track" style="transform: translateX(-${initialIdx * 100}%);">
                    ${gallerySlidesHtml}
                  </div>
                </div>
                ${galleryItems.length > 1 ? `
                  <button type="button" class="gallery-nav-btn next" onclick="MachirikuScreens.navGallery(1)" aria-label="次の写真">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg>
                  </button>
                ` : ''}
                <!-- 右上: すべての写真ボタン -->
                <button type="button" class="btn-gallery-all-overlay" onclick="MachirikuScreens.openAllPhotosModal('${prop.id}')" title="すべての写真を一覧表示">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-1px; margin-right:4px;"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>すべての写真 (${galleryItems.length}枚)
                </button>
                <!-- 右下: 枚数カウンター -->
                <div class="gallery-counter-badge">
                  <span id="gallery-current-index">${initialIdx + 1}</span> / <span id="gallery-total-count">${galleryItems.length}</span>
                </div>
              </div>
              <p id="s02-gallery-status" class="visually-hidden" role="status" aria-live="polite"></p>

              <!-- サムネイルカルーセル（添付画像完全準拠） -->
              ${galleryItems.length > 1 ? `
                <div class="gallery-carousel-wrapper">
                  <button type="button" class="carousel-arrow-btn prev" onclick="MachirikuScreens.scrollThumbs(-1)" aria-label="前のサムネイル">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>
                  </button>
                  <div class="gallery-thumbs-track" id="gallery-thumbs-track">
                    ${galleryThumbsHtml}
                  </div>
                  <button type="button" class="carousel-arrow-btn next" onclick="MachirikuScreens.scrollThumbs(1)" aria-label="次のサムネイル">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg>
                  </button>
                </div>
              ` : ''}
            </div>

            <!-- 物件概要カード (アットホーム仕様) -->
            <div class="detail-card">
              <h2 class="detail-card-title">物件募集概要</h2>
              ${prop.description ? `
                <div class="property-overview-description">
                  ${escapeHtml(prop.description).replace(/\n/g, '<br>')}
                </div>
              ` : ''}

              <!-- 常時表示の基本5項目 + 展開式の詳細項目（列幅固定でシームレス連結＋アニメーション対応） -->
              <table class="specs-table specs-table-core" aria-label="物件の基本情報">
                <tbody>
                  <tr>
                    <th scope="row">賃料 / 管理費等</th>
                    <td><strong style="font-size:1.3rem; color:var(--accent-price);">${rentMan}万円</strong> /月 （管理費等: ${mgmt}）${prop.source && prop.rentTaxStatus === 'unknown' ? '<br><small>税区分は掲載元に確認</small>' : ''}</td>
                  </tr>
                  <tr>
                    <th scope="row">居抜き・設備状態</th>
                    <td>${escapeHtml(prop.condition || prop.listingStatusRaw || '掲載なし（要確認）')}</td>
                  </tr>
                  <tr>
                    <th scope="row">所在地</th>
                    <td>${escapeHtml(prop.address)}</td>
                  </tr>
                  <tr>
                    <th scope="row">交通・最寄駅</th>
                    <td>${escapeHtml(prop.access)}</td>
                  </tr>
                  <tr>
                    <th scope="row">使用部分面積</th>
                    <td><strong>${prop.areaTsubo}坪</strong> （${prop.areaSqm}㎡）</td>
                  </tr>
                </tbody>
              </table>

              <div id="s02-specs-extra" class="s02-collapse-panel${isDetailsDefaultOpen ? ' is-expanded' : ''}" ${isDetailsDefaultOpen ? '' : 'hidden'}>
                <table class="specs-table specs-table-extra" aria-label="詳細な契約・設備条件">
                  <tbody>
                    <tr>
                      <th scope="row">敷金 / 礼金 / 保証金</th>
                      <td>敷金: ${escapeHtml(prop.deposit ?? '掲載なし（要確認）')} / 礼金: ${escapeHtml(prop.keyMoney ?? '掲載なし（要確認）')} / 保証金: ${escapeHtml(prop.securityDeposit ?? '掲載なし（要確認）')}</td>
                    </tr>
                    <tr>
                      <th scope="row">その他の掲載費用</th>
                      <td>
                        ${prop.otherFees?.length
                          ? `<ul class="listing-fees">${prop.otherFees.map(f => `<li>${escapeHtml(f.name)}: ${escapeHtml(f.amountRaw)}</li>`).join('')}</ul>`
                          : '掲載なし'}
                      </td>
                    </tr>
                    <tr>
                      <th scope="row">階数・構造</th>
                      <td>${escapeHtml(floorStructure)}</td>
                    </tr>
                    <tr>
                      <th scope="row">築年月</th>
                      <td>${escapeHtml(prop.builtYear || '掲載なし（要確認）')}</td>
                    </tr>
                    <tr>
                      <th scope="row">現況・引渡し</th>
                      <td>${escapeHtml(prop.listingStatusRaw || '掲載なし')} / ${escapeHtml(prop.handover || '相談')}</td>
                    </tr>
                    <tr>
                      <th scope="row">基本インフラ設備</th>
                      <td>
                        <ul class="infra-facility-grid" role="list" aria-label="基本インフラ設備">
                          ${infraBadgesHtml}
                        </ul>
                      </td>
                    </tr>
                    ${featureTags.length ? `
                      <tr>
                        <th scope="row">立地・空間の特徴</th>
                        <td>
                          <div class="feature-tag-list">
                            ${featureTags.map(tag => `<span class="badge-feature">${escapeHtml(tag)}</span>`).join('')}
                          </div>
                        </td>
                      </tr>
                    ` : ''}
                    <tr>
                      <th scope="row">飲食店営業許可</th>
                      <td><span class="badge-check-ok">✓ ${escapeHtml(prop.permitStatus || "取得相談可")}</span></td>
                    </tr>
                    ${prop.sourceNotes?.length ? `<tr><th scope="row">掲載情報の備考</th><td><ul class="listing-fees">${prop.sourceNotes.map(n => `<li>${escapeHtml(n)}</li>`).join('')}</ul></td></tr>` : ''}
                  </tbody>
                </table>
              </div>

              <div class="disclosure-footer-action">
                <button type="button" class="detail-specs-toggle" aria-expanded="${isDetailsDefaultOpen}" aria-controls="s02-specs-extra" onclick="MachirikuScreens.toggleS02Section('s02-specs-extra', this)">
                  <span class="toggle-label-closed">詳細な契約・設備条件を表示する</span>
                  <span class="toggle-label-open">詳細な契約・設備条件を閉じる</span>
                </button>
              </div>

              ${prop.source ? renderSourceInformation(prop) : `
                <div style="margin-top:1.25rem; padding-top:1rem; border-top:1px dashed var(--border-color); display:flex; justify-content:space-between; align-items:center; font-size:0.875rem; color:var(--text-sub);">
                  <div>
                    <strong>取扱不動産会社:</strong> ${escapeHtml(prop.agent ? prop.agent.name : (prop.broker ? prop.broker.name : "株式会社宇都宮不動産 本店"))}<br>
                    <span style="font-size:0.8rem; color:var(--text-muted);">${escapeHtml(prop.agent ? prop.agent.license : "栃木県知事 (4) 第12345号")} / 免許番号・取引態様: 専任媒介</span>
                  </div>
                  <div style="text-align:right;">
                    <span style="font-size:0.75rem; color:var(--text-muted);">物件番号: ${encodeURIComponent(prop.id)}</span>
                  </div>
                </div>
              `}
            </div>

            <!-- Decidim風 住民需要分析セクション -->
            <div class="demand-civic-box">
              <h2 class="detail-card-title" style="color:var(--primary-700); border-bottom-color:var(--border-color);">
                住民の需要データ・リクエスト状況
              </h2>
              
              <div class="civic-kpi-bar">
                <div class="civic-kpi-item">
                  <div class="civic-kpi-label">需要総合スコア</div>
                  <div class="civic-kpi-val">${prop.demandScore} <span style="font-size:1rem;">pt</span></div>
                  <div class="civic-kpi-sub">順位重み × 近隣距離係数の合算</div>
                </div>
                <div class="civic-kpi-item">
                  <div class="civic-kpi-label">住民投票総数</div>
                  <div class="civic-kpi-val">${prop.votesCount} <span style="font-size:1rem;">人</span></div>
                  <div class="civic-kpi-sub">投票した実人数（1人最大3業種）</div>
                </div>
                <div class="civic-kpi-item">
                  <div class="civic-kpi-label">最多リクエスト</div>
                  <div class="civic-kpi-val" style="font-size:1.15rem; margin-top:0.6rem;">
                    ${escapeHtml(activeDemands[0]?.label || '未集計')}
                  </div>
                  <div class="civic-kpi-sub">${activeDemands[0] ? `${activeDemands[0].score} pt / 計${activeDemands[0].votes}票` : '集計中'}</div>
                </div>
              </div>

              <div class="demand-ranking-header-row">
                <h3 style="font-size:0.95rem; font-weight:800; color:var(--primary-700); margin:0;">希望業種ランキング</h3>
                <ul class="demand-legend-list" role="list" aria-label="グラフ凡例">
                  <li><span class="demand-legend-swatch rank-1" aria-hidden="true"></span>第1希望</li>
                  <li><span class="demand-legend-swatch rank-2" aria-hidden="true"></span>第2希望</li>
                  <li><span class="demand-legend-swatch rank-3" aria-hidden="true"></span>第3希望</li>
                </ul>
              </div>
              <div class="demand-bar-list ${restDemands.length > 0 ? 'demand-ranking-list-top' : ''}">
                ${top5DemandsHtml || '<p class="sample-note">まだ投票がありません。</p>'}
              </div>

              ${restDemands.length > 0 ? `
                <div id="s02-demand-extra" class="s02-collapse-panel" data-until-found="true" hidden="until-found">
                  <div class="demand-bar-list demand-extra-inner">
                    ${restDemandsHtml}
                  </div>
                </div>
                <div class="disclosure-footer-action">
                  <button type="button" class="detail-specs-toggle" aria-expanded="false" aria-controls="s02-demand-extra" onclick="MachirikuScreens.toggleS02Section('s02-demand-extra', this)">
                    <span class="toggle-label-closed">6位以下の希望業種を見る（${restDemands.length}業種）</span>
                    <span class="toggle-label-open">6位以下の希望業種を閉じる（${restDemands.length}業種）</span>
                  </button>
                </div>
              ` : ''}

              <p class="demand-scoring-note">
                マチリクでは、近隣住民が『この空き店舗に欲しい業種』を第1〜第3希望（各 1.0 / 0.6 / 0.3 × 店舗からの近隣距離係数）で集計し、熱量と商圏の近さをスコア化しています。
              </p>

            </div>
          </div>

          <!-- 右サイドバー: アクションCTA -->
          <div class="detail-side-pane">
            <div class="cta-box-card">
              ${(state.currentRole === 'business' || state.currentRole === 'owner') ? `
                <div class="cta-price-banner">
                  <div style="font-size:0.875rem; color:var(--text-muted);">月額賃料${prop.rentTaxStatus === 'inclusive' ? '（税込）' : prop.rentTaxStatus === 'exclusive' ? '（税別）' : ''}</div>
                  <div style="font-size:1.8rem; font-weight:900; color:var(--accent-price);">${rentMan}万円</div>
                  <div style="font-size:0.875rem; color:var(--text-sub);">管理費等: ${mgmt}</div>
                </div>
              ` : `
                <div class="cta-demand-summary-banner">
                  <div style="font-size:0.95rem; font-weight:800; color:var(--primary-800); margin-bottom:0.75rem;">
                    人気ランキング Top 3
                  </div>
                  <div class="demand-bar-list" style="margin-bottom:0; gap:0.65rem;">
                    ${top3DemandsHtml || '<p class="sample-note">まだ投票がありません。</p>'}
                  </div>
                </div>
              `}

              <div class="cta-buttons-stack">
                <a class="${vm.primaryCtaClass}" href="${escapeHtml(vm.primaryCtaHref)}">${escapeHtml(vm.primaryCtaLabel)}</a>
                <button type="button" class="btn-secondary" data-follow-id="${prop.id}" aria-pressed="${Boolean(isFollowed)}" style="width:100%; justify-content:center;" onclick="MachirikuScreens.handleToggleFollow('${prop.id}')">
                  ${isFollowed ? 'フォロー中・解除する' : '開店のようすをフォローする'}
                </button>
              </div>

              <hr style="border:none; border-top:1px solid var(--border-color); margin:1.25rem 0;">

              ${state.currentRole !== 'resident' ? `<nav aria-label="物件に関する情報">
                <a class="secondary-action" href="${escapeHtml(resolveScreenHref(`#s07?id=${prop.id}`))}">住民の需要を見る</a>
                <a class="secondary-action" href="${escapeHtml(resolveScreenHref(`#s05?id=${prop.id}`))}">開店の予定を見る</a>
                ${state.currentRole === 'owner' ? `<a class="secondary-action" href="${escapeHtml(resolveScreenHref(`#s33?id=${prop.id}`))}">PR掲載について</a>` : ''}
              </nav>` : ''}
            </div>

            <!-- 物件所在地GoogleMapカード（上位CTAカードと横幅を一致） -->
            <div class="detail-card side-location-card">
              <h3 class="side-location-title">所在地・周辺情報</h3>
              <div class="side-location-address">
                ${escapeHtml(prop.address)}
              </div>
              <div id="s02-location-map" class="side-location-map" data-prop-id="${prop.id}" data-lat="${prop.location?.lat || 36.559312}" data-lng="${prop.location?.lng || 139.882105}" data-title="${escapeHtml(prop.title)}"></div>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  // =========================================================================
  // S03: 順位投票・任意アンケート (Decidim Japan × formrun 仕様)
  // =========================================================================
  function renderS03(params) {
    const propId = params?.id || store.getProperties()[0]?.id;
    const prop = store.getPropertyById(propId);
    if (!prop) return renderEmptyState('S03', "物件が見つかりません", "掲載が終了したか、まだ物件が登録されていません。", "#s01", "物件一覧へ");
    const state = store.getState();
    const curVote = state.currentUser.votedProps?.[prop.id];

    return `
      <section class="screen-view s03-view" data-screen="S03">
        ${renderHeaderBanner("S03", "欲しい出店ジャンルの順位投票・アンケート", "住民参加", "空き店舗に誘致したい業種を第1〜第3希望まで順位投票します。生活拠点からの距離に応じた重み付けで正確な需要を算出します。", [{ label: "物件詳細", hash: `#s02?id=${prop.id}` }])}

        <div class="form-stepper-box">
          <div class="stepper-header">
            <h2 style="font-size:1.3rem; font-weight:800; color:var(--text-main); margin-bottom:0.35rem;">
              【対象物件】${escapeHtml(prop.title)}
            </h2>
            <div style="font-size:0.875rem; color:var(--text-muted);">
              ${escapeHtml(prop.address)}（現在 ${prop.votesCount}人の住民が投票中）
            </div>
          </div>

          <!-- 距離係数の説明表示カード (テーブル設計書・企画書準拠) -->
          <details class="distance-weight-notice"><summary>投票の集計方法</summary><p>第1希望を最も重く集計します。登録した生活拠点からの距離に応じて、近隣の方の声を重く反映します。</p></details>
          <form id="s03-vote-form" onsubmit="event.preventDefault(); MachirikuScreens.handleVoteSubmit('${prop.id}', this);">
            <!-- 第1希望 (必須 1.0pt) -->
            <div class="rank-picker-card">
              <span class="rank-badge-pill rank-badge-1">第1希望（必須）</span>
              <div class="form-group">
                <label for="field-2">最も出店してほしい業種を選択してください</label>
                <select id="field-2" name="rank1" class="form-select" required onchange="MachirikuScreens.validateRanks(this.form)">
                  <option value="">選択してください</option>
                  ${data.CATEGORIES.map(c => `
                    <optgroup label="${c.name}">
                      ${c.subcategories.map(s => `
                        <option value="${s.id}" ${curVote?.ranks?.[0] === s.id ? 'selected' : ''}>${s.icon} ${s.name}</option>
                      `).join("")}
                    </optgroup>
                  `).join("")}
                </select>
              </div>
            </div>

            <!-- 第2希望 (任意 0.6pt) -->
            <div class="rank-picker-card">
              <span class="rank-badge-pill rank-badge-2">第2希望（任意）</span>
              <div class="form-group">
                <label for="field-3">2番目に出店してほしい業種（任意）</label>
                <select id="field-3" name="rank2" class="form-select" onchange="MachirikuScreens.validateRanks(this.form)">
                  <option value="">希望なし</option>
                  ${data.CATEGORIES.map(c => `
                    <optgroup label="${c.name}">
                      ${c.subcategories.map(s => `
                        <option value="${s.id}" ${curVote?.ranks?.[1] === s.id ? 'selected' : ''}>${s.icon} ${s.name}</option>
                      `).join("")}
                    </optgroup>
                  `).join("")}
                </select>
              </div>
            </div>

            <!-- 第3希望 (任意 0.3pt) -->
            <div class="rank-picker-card">
              <span class="rank-badge-pill rank-badge-3">第3希望（任意）</span>
              <div class="form-group">
                <label for="field-4">3番目に出店してほしい業種（任意）</label>
                <select id="field-4" name="rank3" class="form-select" onchange="MachirikuScreens.validateRanks(this.form)">
                  <option value="">希望なし</option>
                  ${data.CATEGORIES.map(c => `
                    <optgroup label="${c.name}">
                      ${c.subcategories.map(s => `
                        <option value="${s.id}" ${curVote?.ranks?.[2] === s.id ? 'selected' : ''}>${s.icon} ${s.name}</option>
                      `).join("")}
                    </optgroup>
                  `).join("")}
                </select>
              </div>
            </div>

            <!-- 任意需要アンケート -->
            <div style="background-color:var(--bg-card);   padding:1.25rem; margin-top:1.5rem;">
              <h3 style="font-size:1rem; font-weight:800; margin-bottom:1rem; color:var(--text-main);">
                店舗利用についての任意アンケート
              </h3>
              <div class="form-group" style="margin-bottom:1rem;">
                <label for="field-5">出店された場合の利用頻度想定</label>
                <select id="field-5" name="frequency" class="form-select">
                  <option value="週2〜3回">週2〜3回以上</option>
                  <option value="週1回程度" selected>週1回程度</option>
                  <option value="月2〜3回">月2〜3回</option>
                  <option value="月1回以下">月1回以下</option>
                </select>
              </div>
              <div class="form-group" style="margin-bottom:1rem;">
                <label for="field-6">主に利用したい時間帯</label>
                <select id="field-6" name="timing" class="form-select">
                  <option value="ランチタイム（11:30〜14:00）">昼・ランチタイム</option>
                  <option value="カフェタイム（14:00〜17:00）" selected>午後・カフェタイム</option>
                  <option value="ディナー・夜（18:00〜22:00）">夜・ディナー・バータイム</option>
                  <option value="朝・通勤前（7:00〜9:00）">朝・モーニング</option>
                </select>
              </div>
              <div class="form-group">
                <label for="field-7">出店する事業主・店舗への要望や応援メッセージ（自由記述）</label>
                <textarea id="field-7" name="comment" class="form-control" rows="3" placeholder="例: オリオン通りでゆっくり本が読める静かなカフェがあると嬉しいです。テイクアウトもできると助かります。">${escapeHtml(curVote?.comment || '')}</textarea>
              </div>
            </div>

            <div style="margin-top:2rem; display:flex; gap:1rem; justify-content:flex-end;">
              <button type="button" class="btn-secondary" onclick="MachirikuApp.navigate('s02', { id: '${prop.id}' })">戻る</button>
              <button type="submit" class="btn-primary" style="padding:0.75rem 2rem; font-size:1rem;">投票を確定して送信する</button>
            </div>
          </form>
        </div>
      </section>
    `;
  }

  // =========================================================================
  // S04: フォロー物件一覧 (地域住民)
  // =========================================================================
  const S04_RECENT_WINDOW_MS = 14 * 24 * 60 * 60 * 1000;
  let s04ActiveFilter = 'all';
  let s04ActiveSort = 'updated';
  let s04SelectedPropId = null;
  let s04LastRemoved = null;
  let s04SnackbarTimer = 0;
  let s04SnackbarPaused = false;
  let s04LastTriggerEl = null;
  let s04HintFallbackBound = false;

  const S04_PLACEHOLDER_SVG = `
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="2" ry="2"></rect>
      <circle cx="8.5" cy="10.5" r="1.5"></circle>
      <polyline points="21 15 16 10 5 19"></polyline>
    </svg>
  `;

  function s04FormatArea(prop) {
    if (prop.areaTsubo != null && prop.areaTsubo !== '') {
      return `${prop.areaTsubo}坪`;
    }
    if (prop.areaSqm != null && prop.areaSqm !== '') {
      return `${prop.areaSqm}㎡`;
    }
    return '—';
  }

  function s04FormatRentTile(prop, isProgress) {
    if (isProgress && (prop.status === 'preparing' || prop.status === 'opened')) {
      return '成約済み';
    }
    if (prop.rent == null || Number.isNaN(Number(prop.rent))) {
      return '要確認';
    }
    return `${formatRent(prop.rent)}万円`;
  }

  function s04IsProgressProp(prop, state) {
    if (!prop) return false;
    if (['agreed', 'preparing', 'opened'].includes(prop.status)) return true;
    if (prop.storePlan) return true;
    return (state.openingPlans || []).some(pl => pl && pl.propId === prop.id && pl.publicationStatus === 'PUBLISHED');
  }

  function s04ResolveStoreName(prop, state) {
    const publishedPlan = (state.openingPlans || []).find(
      pl => pl && pl.propId === prop.id && pl.publicationStatus === 'PUBLISHED' && String(pl.storeName || '').trim()
    );
    const anyName = String(
      prop.storePlan?.storeName ||
      publishedPlan?.storeName ||
      prop.contractedStoreName ||
      ''
    ).trim();
    return anyName && anyName !== prop.title ? anyName : '';
  }

  function s04GetDateMs(value) {
    if (!value) return 0;
    const ms = Date.parse(String(value));
    return Number.isFinite(ms) ? ms : 0;
  }

  function s04BuildRelativeNote(prop, state, isProgress, storeName, latestMeta = {}) {
    const plans = (state.openingPlans || []).filter(pl => pl && pl.propId === prop.id && pl.publicationStatus === 'PUBLISHED');
    const latestPlan = plans.slice().sort((a, b) => s04GetDateMs(b.publishedAt || b.updatedAt || b.createdAt) - s04GetDateMs(a.publishedAt || a.updatedAt || a.createdAt))[0];
    const propCoupons = (state.coupons || []).filter(c => c && c.propId === prop.id && c.status === 'active');

    if (isProgress) {
      const openDate = prop.storePlan?.openDate || latestPlan?.openDate || '';
      if (prop.status === 'opened') {
        return propCoupons.length > 0
          ? '営業中・利用できるクーポン配信あり'
          : (openDate ? `${openDate.replace(/-/g, '/')} 開店済み` : '営業中・開店のようすを公開中');
      }
      if (openDate) {
        return propCoupons.length > 0
          ? `${openDate.replace(/-/g, '/')} オープン予定・限定クーポン配信あり`
          : `${openDate.replace(/-/g, '/')} オープン予定・準備状況を確認できます`;
      }
      if (latestPlan?.title) {
        return `最新レポート：${latestPlan.title}`;
      }
      return storeName ? `${storeName} の開店準備が進んでいます` : '開店準備の続報を確認できます';
    }

    const { latestNotifMs = 0, latestVoiceMs = 0, latestAppMs = 0 } = latestMeta;
    const relatedNotifs = (state.notifications || []).filter(
      n => n && n.type !== 'vote' && (n.propId === prop.id || n.linkParams?.id === prop.id || n.linkParams?.propId === prop.id)
    );
    if (relatedNotifs.length > 0 && latestNotifMs >= Math.max(latestVoiceMs, latestAppMs)) {
      const latestNotif = relatedNotifs[0];
      if (latestNotif.title) return latestNotif.title;
    }

    const relatedApps = (state.applications || []).filter(a => a && a.propId === prop.id && a.status !== 'rejected' && a.status !== 'withdrawn');
    if (relatedApps.length > 0) {
      return `出店応募・相談 ${relatedApps.length}件`;
    }

    const voices = Array.isArray(prop.residentVoices) ? prop.residentVoices : [];
    if (voices.length > 0) {
      return `住民の声 ${voices.length}件`;
    }

    const votesCount = Number(prop.votesCount || 0);
    if (votesCount > 0) {
      return `住民からの要望 ${votesCount.toLocaleString('ja-JP')}票を集計中`;
    }
    return '現在、要望投票を受付中';
  }

  function s04FormatShortDate(ms) {
    if (!ms) return '';
    const d = new Date(ms);
    if (Number.isNaN(d.getTime())) return '';
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}/${m}/${day}更新`;
  }

  function s04ResolveUserVote(prop, state) {
    const entry = state.currentUser?.votedProps?.[prop.id];
    if (!entry) return null;
    const rawRanks = Array.isArray(entry.ranks) ? entry.ranks.filter(Boolean) : [];
    const labels = rawRanks.map(subcatId => {
      if (data.SUBCATS?.[subcatId]?.name) return data.SUBCATS[subcatId].name;
      const hit = (prop.topDemands || []).find(d => d && d.subcatId === subcatId);
      return hit?.label || '';
    }).filter(Boolean);
    return {
      labels,
      primaryLabel: labels[0] || '',
      hasMultiple: labels.length > 1,
      date: entry.date || '',
      cardText: labels[0]
        ? `自分の投票：${labels[0]}${labels.length > 1 ? ' ほか' : ''}`
        : 'この物件に投票済み',
      detailText: labels.length
        ? `自分の投票：${labels.map((l, idx) => `第${idx + 1}希望 ${l}`).join(' ／ ')}`
        : 'この物件に投票済みです'
    };
  }

  function s04ShortStatusLabel(prop, isProgress) {
    if (!prop) return isProgress ? '開店準備中' : '要望受付中';
    if (prop.status === 'opened') return '開店済';
    if (prop.status === 'preparing') return '開店準備中';
    if (prop.status === 'agreed') return '契約手続き中';
    if (prop.status === 'reviewing') return '出店審査中';
    if (prop.status === 'listed' || prop.status === 'voting') return '要望受付中';
    const raw = String(prop.statusLabel || '').trim();
    if (!raw || raw === '募集中') return isProgress ? '開店準備中' : '要望受付中';
    const stripped = raw.replace(/[（(][^）)]*[）)]\s*$/, '').trim();
    return stripped === '募集中' ? '要望受付中' : (stripped || raw);
  }

  function s04BuildItem(prop, state, followIndex) {
    const isProgress = s04IsProgressProp(prop, state);
    const storeName = s04ResolveStoreName(prop, state);
    const demands = (prop.topDemands || [])
      .filter(d => (Number(d.votes) || 0) > 0)
      .slice()
      .sort((a, b) => (Number(b.score) || 0) - (Number(a.score) || 0) || (Number(b.votes) || 0) - (Number(a.votes) || 0));

    const topDemand = demands[0] || null;
    const rawVotesCount = Number(prop.votesCount);
    const totalVotes = Number.isFinite(rawVotesCount) && rawVotesCount >= 0
      ? rawVotesCount
      : demands.reduce((acc, d) => acc + (Number(d.votes) || 0), 0);
    const topVotes = topDemand ? (Number(topDemand.votes) || 0) : 0;
    const topRatio = topVotes > 0 ? Math.min(100, Math.round((topVotes / Math.max(1, totalVotes)) * 100)) : 0;

    const rawCover = prop.coverImage || (prop.gallery && prop.gallery[0] && (prop.gallery[0].url || prop.gallery[0].localPath)) || '';
    const resolvedCover = rawCover ? resolveAssetUrl(rawCover) : '';
    const hasImage = Boolean(rawCover) && rawCover !== IMAGE_PLACEHOLDER && !failedImages.has(rawCover) && !failedImages.has(resolvedCover);

    const statusLabel = prop.statusLabel || (isProgress ? (prop.status === 'opened' ? '開店済' : '開店準備中') : '要望受付中');
    const shortStatusLabel = s04ShortStatusLabel(prop, isProgress);
    const showStoreDecided = isProgress && Boolean(storeName);

    const userVote = s04ResolveUserVote(prop, state);
    const latestPlanMs = (state.openingPlans || [])
      .filter(pl => pl && pl.propId === prop.id && pl.publicationStatus === 'PUBLISHED')
      .reduce((max, pl) => Math.max(max, s04GetDateMs(pl.publishedAt || pl.updatedAt || pl.createdAt)), 0);
    const storePlanMs = s04GetDateMs(prop.storePlan?.publishedAt || prop.storePlan?.updatedAt);
    const latestNotifMs = (state.notifications || [])
      .filter(n => n && n.type !== 'vote' && (n.propId === prop.id || n.linkParams?.id === prop.id || n.linkParams?.propId === prop.id))
      .reduce((max, n) => Math.max(max, s04GetDateMs(n.createdAt || n.date)), 0);
    const latestVoiceMs = (prop.residentVoices || []).reduce((max, v) => Math.max(max, s04GetDateMs(v?.date)), 0);
    const latestAppMs = (state.applications || [])
      .filter(a => a && a.propId === prop.id)
      .reduce((max, a) => Math.max(max, s04GetDateMs(a.updatedAt || a.submittedAt || a.createdAt)), 0);
    const propUpdatedMs = s04GetDateMs(prop.updatedAt);
    const propertyUpdatedMs = Math.max(latestPlanMs, storePlanMs, latestNotifMs, latestVoiceMs, latestAppMs, propUpdatedMs);
    const sourceUpdatedMs = s04GetDateMs(prop.source?.listingUpdatedAt || prop.source?.retrievedAt);
    const updatedAtMs = propertyUpdatedMs || sourceUpdatedMs;
    const nowMs = Date.now();
    const isRecentUpdate = propertyUpdatedMs > 0 && (nowMs - propertyUpdatedMs) <= S04_RECENT_WINDOW_MS && (propertyUpdatedMs - nowMs) <= 86400000;

    const meta = typeof store.getFollowedMeta === 'function' ? store.getFollowedMeta(prop.id) : null;
    const followedAtMs = s04GetDateMs(meta?.followedAt);

    const ranking = demands.slice(0, 3).map((d, idx) => ({
      label: `${idx + 1}位 ${d.label || data.SUBCATS[d.subcatId]?.name || '希望業種'}`,
      votes: `${Number(d.votes || 0).toLocaleString('ja-JP')}票`
    }));

    return {
      id: prop.id,
      prop,
      title: prop.title || '物件名未設定',
      address: prop.address || '住所未設定',
      statusGroup: isProgress ? 'progress' : 'recruiting',
      statusLabel,
      shortStatusLabel,
      showStoreDecided,
      score: Number(prop.demandScore || 0),
      demandBoxLabel: showStoreDecided ? '出店決定・予定店舗' : 'いま1位の要望',
      topDemandLabel: showStoreDecided
        ? storeName
        : (topDemand ? (topDemand.label || data.SUBCATS[topDemand.subcatId]?.name || '希望業種') : 'まだ投票がありません'),
      topVotes: showStoreDecided ? 0 : topVotes,
      totalVotes,
      ratio: showStoreDecided ? 100 : topRatio,
      userVote,
      userVoted: Boolean(userVote),
      updateNote: s04BuildRelativeNote(prop, state, isProgress, storeName, { latestNotifMs, latestVoiceMs, latestAppMs }),
      updatedDateText: s04FormatShortDate(updatedAtMs),
      isRecentUpdate,
      areaText: s04FormatArea(prop),
      rentText: s04FormatRentTile(prop, isProgress),
      imageUrl: hasImage ? resolvedCover : '',
      hasImage,
      ranking,
      updatedAtMs,
      followedAtMs,
      followIndex,
      hasProgressPage: isProgress
    };
  }

  function s04GetItems() {
    const state = store.getState();
    const followedIds = Array.isArray(state.currentUser?.followedProps) ? state.currentUser.followedProps : [];
    const items = [];
    followedIds.forEach((id, idx) => {
      const prop = state.properties.find(p => p && p.id === id);
      if (prop) {
        items.push(s04BuildItem(prop, state, idx));
      }
    });
    return items;
  }

  function s04SupportsPopover() {
    return typeof HTMLElement !== 'undefined' && Object.hasOwn(HTMLElement.prototype, 'popover');
  }

  function s04Announce(message) {
    if (typeof document === 'undefined') return;
    if (typeof document.ariaNotify === 'function') {
      document.ariaNotify(message);
      return;
    }
    const announcer = document.getElementById('s04-live-announcer');
    if (announcer) {
      announcer.textContent = '';
      setTimeout(() => {
        announcer.textContent = message;
      }, 30);
    }
  }

  function s04ClearSnackbarTimer() {
    if (s04SnackbarTimer) {
      clearTimeout(s04SnackbarTimer);
      s04SnackbarTimer = 0;
    }
  }

  function s04ScheduleSnackbarHide() {
    s04ClearSnackbarTimer();
    if (s04SnackbarPaused) return;
    s04SnackbarTimer = setTimeout(() => {
      const snackbar = document.getElementById('s04-snackbar');
      if (snackbar && snackbar.contains(document.activeElement)) return;
      s04HideSnackbar(false);
    }, 6000);
  }

  function s04HideSnackbar(restoreFocus = false) {
    s04ClearSnackbarTimer();
    const snackbar = document.getElementById('s04-snackbar');
    if (!snackbar) return;
    const hadFocus = snackbar.contains(document.activeElement);
    if (s04SupportsPopover() && typeof snackbar.hidePopover === 'function') {
      try {
        if (snackbar.matches(':popover-open')) {
          snackbar.hidePopover();
        }
      } catch (_) {}
    }
    snackbar.classList.remove('is-visible');
    if (restoreFocus && hadFocus && s04LastTriggerEl && s04LastTriggerEl.isConnected) {
      s04LastTriggerEl.focus();
    }
  }

  function s04ShowSnackbar(message, canUndo = false) {
    const snackbar = document.getElementById('s04-snackbar');
    const textEl = document.getElementById('s04-snackbar-text');
    const undoBtn = document.getElementById('s04-btn-undo');
    if (!snackbar || !textEl) return;

    const dialog = document.getElementById('s04-detail-dialog');
    if (dialog && dialog.open) return;

    textEl.textContent = message;
    if (undoBtn) {
      undoBtn.hidden = !canUndo;
    }
    if (s04SupportsPopover() && typeof snackbar.showPopover === 'function') {
      try {
        if (!snackbar.matches(':popover-open')) {
          snackbar.showPopover();
        }
      } catch (_) {}
    }
    snackbar.classList.add('is-visible');
    s04Announce(canUndo ? `${message}。元に戻す操作が利用できます。` : message);
    s04SnackbarPaused = false;
    s04ScheduleSnackbarHide();
  }

  function s04BindDialogLightDismiss(dialog) {
    if (!dialog || dialog.dataset?.lightDismissBound === 'true') return;
    if (typeof HTMLDialogElement !== 'undefined' && 'closedBy' in HTMLDialogElement.prototype) return;
    if (dialog.dataset) dialog.dataset.lightDismissBound = 'true';
    const isOutside = (ev) => {
      const r = dialog.getBoundingClientRect();
      return ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom;
    };
    let pressedOutside = false;
    dialog.addEventListener('pointerdown', (ev) => {
      pressedOutside = isOutside(ev);
    });
    dialog.addEventListener('pointerup', (ev) => {
      if (pressedOutside && isOutside(ev)) dialog.close('dismiss');
    });
  }

  function s04OpenDetailModal(propId) {
    const dialog = document.getElementById('s04-detail-dialog');
    if (!dialog) return;
    const item = s04GetItems().find(it => it.id === propId);
    if (!item) return;

    s04SelectedPropId = propId;
    s04HideSnackbar(false);

    const imgEl = document.getElementById('s04-detail-img');
    const placeholderEl = document.getElementById('s04-detail-img-placeholder');
    if (imgEl && placeholderEl) {
      if (item.hasImage && item.imageUrl) {
        imgEl.onload = null;
        imgEl.onerror = () => {
          imgEl.hidden = true;
          placeholderEl.hidden = false;
        };
        imgEl.src = item.imageUrl;
        imgEl.alt = `${item.title}の外観`;
        imgEl.hidden = false;
        placeholderEl.hidden = true;
      } else {
        imgEl.removeAttribute('src');
        imgEl.alt = '';
        imgEl.hidden = true;
        placeholderEl.hidden = false;
      }
    }

    const titleEl = document.getElementById('s04-detail-title');
    if (titleEl) titleEl.textContent = item.title;
    const addressEl = document.getElementById('s04-detail-address');
    if (addressEl) addressEl.textContent = item.address;

    const myVoteEl = document.getElementById('s04-detail-my-vote');
    if (myVoteEl) {
      if (item.userVote) {
        myVoteEl.textContent = item.userVote.detailText;
        myVoteEl.hidden = false;
      } else {
        myVoteEl.textContent = '';
        myVoteEl.hidden = true;
      }
    }

    const specsEl = document.getElementById('s04-detail-specs');
    if (specsEl) {
      const votesTileText = item.totalVotes > 0 ? `${item.totalVotes.toLocaleString('ja-JP')}票` : '受付中';
      specsEl.innerHTML = `
        <div class="s04-spec-tile"><span>ステータス</span><strong>${escapeHtml(item.shortStatusLabel)}</strong></div>
        <div class="s04-spec-tile"><span>総投票数</span><strong>${escapeHtml(votesTileText)}</strong></div>
        <div class="s04-spec-tile"><span>広さ / 賃料</span><strong>${escapeHtml(item.areaText)} / ${escapeHtml(item.rentText)}</strong></div>
      `;
    }

    const scoreAuxVal = document.getElementById('s04-detail-score-val');
    if (scoreAuxVal) {
      scoreAuxVal.textContent = `${item.score.toFixed(1)}pt`;
    }

    const rankingEl = document.getElementById('s04-detail-ranking');
    if (rankingEl) {
      rankingEl.innerHTML = item.ranking.length
        ? item.ranking.map(r => `<div class="s04-ranking-row"><span>${escapeHtml(r.label)}</span><strong>${escapeHtml(r.votes)}</strong></div>`).join('')
        : '<p class="s04-ranking-empty">まだ投票がありません。物件詳細ページから希望業種を投票できます。</p>';
    }

    const progressLink = document.getElementById('s04-detail-progress-link');
    if (progressLink) {
      progressLink.hidden = !item.hasProgressPage;
      progressLink.href = resolveScreenHref(`#s05?id=${encodeURIComponent(item.id)}`);
    }

    const detailLink = document.getElementById('s04-btn-modal-detail');
    if (detailLink) {
      detailLink.href = resolveDetailHref(item.id);
    }

    if (typeof dialog.showModal === 'function') {
      dialog.returnValue = '';
      dialog.showModal();
    }
  }

  function s04RemoveFollow(propId, triggerEl = null) {
    const state = store.getState();
    const followedIds = Array.isArray(state.currentUser?.followedProps) ? state.currentUser.followedProps : [];
    const index = followedIds.indexOf(propId);
    if (index === -1) return;
    const prop = state.properties.find(p => p && p.id === propId);
    const meta = typeof store.getFollowedMeta === 'function' ? store.getFollowedMeta(propId) : null;
    s04LastRemoved = {
      propId,
      index,
      meta,
      title: prop?.title || '選択した物件'
    };
    s04LastTriggerEl = triggerEl || document.activeElement || null;

    const dialog = document.getElementById('s04-detail-dialog');
    if (dialog && dialog.open) {
      dialog.close('unfollow');
    }

    store.toggleFollowProperty(propId);
    s04ShowSnackbar(`「${s04LastRemoved.title}」のフォローを解除しました`, true);
  }

  function s04UpdateRoleNotice() {
    const noticeEl = document.getElementById('s04-role-notice');
    if (!noticeEl) return;
    const state = store.getState();
    const curRole = String(state.currentRole || state.currentUser?.role || 'resident').toLowerCase();
    const isResident = curRole === 'resident';
    noticeEl.hidden = isResident;
    if (isResident) return;

    const isAuth = Boolean(window.MachirikuApp?.isUserAuthenticated?.());
    const roleLabel = state.currentUser?.roleName || curRole;
    const textEl = noticeEl.querySelector('[data-role-notice-text]');
    if (textEl) {
      textEl.textContent = isAuth
        ? `現在【${roleLabel}】アカウントでログイン中です。この画面の主な対象ロールは【地域住民】です。`
        : `現在【${roleLabel}】視点で表示中です。この画面の主な対象ロールは【地域住民】です。`;
    }
    const switchBtn = document.getElementById('s04-role-switch-btn');
    if (switchBtn) {
      switchBtn.hidden = isAuth;
      if (switchBtn.dataset.bound !== 'true') {
        switchBtn.dataset.bound = 'true';
        switchBtn.addEventListener('click', () => {
          if (window.MachirikuApp?.isUserAuthenticated?.()) return;
          store.setRole('resident');
        });
      }
    }
  }

  function syncS04() {
    if (typeof document === 'undefined') return;
    const section = document.getElementById('s04-section');
    if (!section) return;

    s04UpdateRoleNotice();

    const items = s04GetItems();
    const total = items.length;
    const recCount = items.filter(it => it.statusGroup === 'recruiting').length;
    const progCount = items.filter(it => it.statusGroup === 'progress').length;

    const badgeEl = document.getElementById('s04-total-count-badge');
    const cAll = document.getElementById('s04-count-all');
    const cRec = document.getElementById('s04-count-recruiting');
    const cProg = document.getElementById('s04-count-progress');
    if (badgeEl) badgeEl.textContent = `${total}件`;
    if (cAll) cAll.textContent = String(total);
    if (cRec) cRec.textContent = String(recCount);
    if (cProg) cProg.textContent = String(progCount);

    section.querySelectorAll('[data-s04-filter]').forEach(btn => {
      const isActive = btn.getAttribute('data-s04-filter') === s04ActiveFilter;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-pressed', String(isActive));
    });

    const sortSelect = document.getElementById('s04-sort-select');
    if (sortSelect && sortSelect.value !== s04ActiveSort) {
      sortSelect.value = s04ActiveSort;
    }

    const exploreStrip = document.getElementById('s04-explore-strip');
    if (exploreStrip) {
      exploreStrip.hidden = total === 0;
    }

    const grid = document.getElementById('s04-property-grid');
    if (!grid) return;

    const filtered = items
      .filter(it => s04ActiveFilter === 'all' || it.statusGroup === s04ActiveFilter)
      .slice()
      .sort((a, b) => {
        if (s04ActiveSort === 'votes') return b.totalVotes - a.totalVotes || b.updatedAtMs - a.updatedAtMs || a.followIndex - b.followIndex;
        if (s04ActiveSort === 'updated') return b.updatedAtMs - a.updatedAtMs || b.totalVotes - a.totalVotes || a.followIndex - b.followIndex;
        if (a.followedAtMs && b.followedAtMs && a.followedAtMs !== b.followedAtMs) {
          return a.followedAtMs - b.followedAtMs;
        }
        return a.followIndex - b.followIndex;
      });

    if (filtered.length === 0) {
      const homeHref = resolveScreenHref('#s01');
      grid.innerHTML = total === 0
        ? `
          <div class="s04-empty-state">
            <h2>フォローしている物件はまだありません</h2>
            <p>物件詳細画面の「開店のようすをフォローする」ボタンを押すと、要望の集まりや開店の動きをここで追えます。</p>
            <a class="s04-btn-primary" href="${escapeHtml(homeHref)}">空き店舗を探しに行く</a>
          </div>
        `
        : `
          <div class="s04-empty-state">
            <h2>該当するステータスの物件はありません</h2>
            <p>他の絞り込みに切り替えるか、別の物件を探してみてください。</p>
            <button type="button" class="s04-btn-primary" data-s04-show-all="true">すべてのフォロー物件を見る</button>
          </div>
        `;
      return;
    }

    grid.innerHTML = filtered.map(item => `
      <article class="s04-prop-card" data-prop-id="${escapeHtml(item.id)}">
        <div class="s04-prop-media${item.hasImage ? '' : ' is-empty'}">
          ${item.hasImage
            ? `<img src="${escapeHtml(item.imageUrl)}" alt="${escapeHtml(item.title)}の外観" loading="lazy" decoding="async" referrerpolicy="no-referrer">`
            : `<div class="s04-media-placeholder" aria-hidden="true">${S04_PLACEHOLDER_SVG}<span>写真未登録</span></div>`}
          <div class="s04-media-overlay-top">
            <span class="s04-status-pill${item.statusGroup === 'progress' ? ' is-prep' : ''}" title="${escapeHtml(item.statusLabel)}">
              <span class="s04-status-dot" aria-hidden="true"></span>
              <span class="s04-status-text">${escapeHtml(item.shortStatusLabel)}</span>
            </span>
            <span class="s04-follow-action-wrap">
              <button type="button" class="s04-follow-icon-btn" data-s04-unfollow-id="${escapeHtml(item.id)}" aria-pressed="true" aria-label="${escapeHtml(item.title)}：フォロー中（クリックで解除）">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>
                </svg>
              </button>
              <span class="s04-icon-tooltip" aria-hidden="true">フォロー中（クリックで解除）</span>
            </span>
          </div>
        </div>
        <div class="s04-prop-body">
          <div class="s04-prop-title-block">
            <h2 class="s04-prop-name">
              <button type="button" class="s04-card-trigger" data-s04-open-id="${escapeHtml(item.id)}">${escapeHtml(item.title)}</button>
            </h2>
            <div class="s04-prop-address">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                <circle cx="12" cy="10" r="3"></circle>
              </svg>
              <span>${escapeHtml(item.address)}</span>
            </div>
            ${item.userVote ? `
              <div class="s04-my-vote-badge is-voted" title="${escapeHtml(item.userVote.detailText)}">
                <svg viewBox="0 0 24 24" aria-hidden="true"><polyline points="20 6 9 17 4 12"></polyline></svg>
                <span>${escapeHtml(item.userVote.cardText)}</span>
              </div>
            ` : `
              <div class="s04-my-vote-badge is-unvoted">
                <span>未投票</span>
              </div>
            `}
          </div>
          <div class="s04-demand-box">
            <div class="s04-demand-row">
              <span class="s04-demand-label">${escapeHtml(item.demandBoxLabel)}</span>
            </div>
            <div class="s04-demand-top-line">
              <span class="s04-demand-category">${escapeHtml(item.topDemandLabel)}</span>
              ${item.topVotes > 0 ? `<span class="s04-demand-votes">${item.topVotes.toLocaleString('ja-JP')}票<small class="s04-demand-share">（全体の${item.ratio}%）</small></span>` : ''}
            </div>
            <div class="s04-demand-bar-track" aria-hidden="true">
              <div class="s04-demand-bar-fill" style="width:${item.ratio}%;"></div>
            </div>
            <div class="s04-update-note${item.isRecentUpdate ? ' is-recent' : ''}">
              ${item.isRecentUpdate ? '<span class="s04-update-dot" aria-hidden="true"></span><span class="s04-new-badge">新着</span>' : ''}
              <span class="s04-update-text">${escapeHtml(item.updateNote)}</span>
            </div>
          </div>
          <div class="s04-prop-footer">
            <div class="s04-footer-meta">
              <span class="s04-footer-votes">${item.totalVotes > 0 ? `総投票 <strong>${item.totalVotes.toLocaleString('ja-JP')}票</strong>` : '投票受付中'}</span>
              ${item.updatedDateText ? `<span class="s04-footer-sep" aria-hidden="true">・</span><span class="s04-footer-date">${escapeHtml(item.updatedDateText)}</span>` : ''}
            </div>
            <span class="s04-detail-link" aria-hidden="true">
              物件を見る
              <svg viewBox="0 0 24 24">
                <polyline points="9 18 15 12 9 6"></polyline>
              </svg>
            </span>
          </div>
        </div>
      </article>
    `).join('');

    grid.querySelectorAll('.s04-prop-media img').forEach(img => {
      img.addEventListener('error', () => {
        const media = img.closest('.s04-prop-media');
        if (!media) return;
        failedImages.add(img.getAttribute('src') || '');
        img.remove();
        media.classList.add('is-empty');
        const placeholder = document.createElement('div');
        placeholder.className = 's04-media-placeholder';
        placeholder.setAttribute('aria-hidden', 'true');
        placeholder.innerHTML = `${S04_PLACEHOLDER_SVG}<span>写真未登録</span>`;
        media.insertBefore(placeholder, media.firstChild);
      }, { once: true });
    });
  }

  function renderS04() {
    const homeHref = resolveScreenHref('#s01');
    return `
      <section class="screen-view s04-view" id="s04-section" data-screen="S04">
        <div class="s04-shell">
          <nav class="s04-breadcrumb" aria-label="パンくずリスト">
            <a class="s04-breadcrumb-link" href="${escapeHtml(homeHref)}">ホーム</a>
            <span class="s04-breadcrumb-sep" aria-hidden="true">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
            </span>
            <span class="s04-breadcrumb-current" aria-current="page">フォローしている物件</span>
          </nav>

          <div class="s04-page-head">
            <div>
              <div class="s04-page-title-row">
                <h1 class="s04-page-title">フォローしている物件</h1>
                <span class="s04-page-count-badge" id="s04-total-count-badge">0件</span>
              </div>
              <p class="s04-page-sub">気になる空き店舗の要望や、開店の動きをまとめて確認できます。</p>
            </div>
          </div>

          <div id="s04-role-notice" class="role-switch-notice" hidden>
            <span data-role-notice-text></span>
            <button type="button" id="s04-role-switch-btn" class="btn-primary btn-sm">地域住民に切り替える</button>
          </div>

          <div class="s04-controls-bar">
            <div class="s04-seg-tabs" role="group" aria-label="物件ステータスで絞り込み">
              <button type="button" class="s04-seg-tab${s04ActiveFilter === 'all' ? ' is-active' : ''}" data-s04-filter="all" aria-pressed="${s04ActiveFilter === 'all'}">
                すべて <span class="s04-seg-count" id="s04-count-all">0</span>
              </button>
              <button type="button" class="s04-seg-tab${s04ActiveFilter === 'recruiting' ? ' is-active' : ''}" data-s04-filter="recruiting" aria-pressed="${s04ActiveFilter === 'recruiting'}">
                要望受付中 <span class="s04-seg-count" id="s04-count-recruiting">0</span>
              </button>
              <button type="button" class="s04-seg-tab${s04ActiveFilter === 'progress' ? ' is-active' : ''}" data-s04-filter="progress" aria-pressed="${s04ActiveFilter === 'progress'}">
                開店準備・開店済 <span class="s04-seg-count" id="s04-count-progress">0</span>
              </button>
            </div>

            <label class="s04-sort-wrap" for="s04-sort-select">
              <span>並び替え</span>
              <select class="s04-sort-select" id="s04-sort-select">
                <option value="updated"${s04ActiveSort === 'updated' ? ' selected' : ''}>更新が新しい順</option>
                <option value="votes"${s04ActiveSort === 'votes' ? ' selected' : ''}>総投票が多い順</option>
                <option value="followed"${s04ActiveSort === 'followed' ? ' selected' : ''}>フォローした順</option>
              </select>
            </label>
          </div>

          <div class="s04-property-grid" id="s04-property-grid" aria-live="polite"></div>

          <aside class="s04-explore-strip" id="s04-explore-strip" hidden>
            <div class="s04-explore-text">
              <strong>宇都宮の空き店舗をもっと探す</strong>
              <span>気になる物件をフォローすると、要望の集まりや開店決定のお知らせをまとめて確認できます。</span>
            </div>
            <a class="s04-btn-explore" href="${escapeHtml(homeHref)}">空き店舗を探す</a>
          </aside>
        </div>

        <dialog class="s04-detail-dialog" id="s04-detail-dialog" closedby="any" aria-labelledby="s04-detail-title">
          <div class="s04-detail-modal">
            <div class="s04-detail-modal-media">
              <img id="s04-detail-img" alt="" hidden>
              <div class="s04-media-placeholder" id="s04-detail-img-placeholder" aria-hidden="true">
                ${S04_PLACEHOLDER_SVG}
                <span>写真未登録</span>
              </div>
              <button type="button" class="s04-modal-close-btn" id="s04-btn-close-detail" aria-label="閉じる" autofocus>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>
            <div class="s04-detail-modal-body">
              <div class="s04-detail-modal-head">
                <h1 class="s04-detail-modal-title" id="s04-detail-title"></h1>
                <p class="s04-detail-modal-address" id="s04-detail-address"></p>
                <p class="s04-detail-my-vote" id="s04-detail-my-vote" hidden></p>
              </div>
              <div class="s04-detail-specs" id="s04-detail-specs"></div>
              <div class="s04-detail-score-aux">
                <span class="s04-detail-score-label">参考指標：需要スコア <strong id="s04-detail-score-val">—</strong></span>
                <button type="button" class="s04-info-btn" id="s04-score-help-btn" interestfor="s04-score-help-tip" popovertarget="s04-score-help-tip" popovertargetaction="show" aria-expanded="false" aria-label="需要スコアの算出方法">?</button>
                <div id="s04-score-help-tip" class="s04-score-toggletip" popover="hint" role="tooltip">
                  近隣住民の順位投票（第1〜第3希望）と物件からの距離をもとに算出した、要望の強さの目安です。
                </div>
              </div>
              <div class="s04-ranking-list">
                <p class="s04-ranking-title">住民から集まっている要望（上位）</p>
                <div id="s04-detail-ranking"></div>
              </div>
              <a class="s04-detail-progress-link" id="s04-detail-progress-link" href="${escapeHtml(resolveScreenHref('#s05'))}" hidden>開店のようすを見る</a>
              <div class="s04-detail-modal-actions">
                <button type="button" class="s04-btn-unfollow-modal" id="s04-btn-modal-unfollow">フォローを解除</button>
                <a class="s04-btn-modal-primary" id="s04-btn-modal-detail" href="${escapeHtml(homeHref)}">物件詳細ページへ</a>
              </div>
            </div>
          </div>
        </dialog>

        <div class="s04-snackbar" id="s04-snackbar" popover="manual" role="region" aria-label="フォロー操作の通知">
          <span class="s04-snackbar-text" id="s04-snackbar-text">フォローを解除しました</span>
          <button type="button" class="s04-snackbar-undo" id="s04-btn-undo">元に戻す</button>
          <button type="button" class="s04-snackbar-close" id="s04-btn-snackbar-close" aria-label="通知を閉じる">×</button>
        </div>
        <div class="visually-hidden" id="s04-live-announcer" aria-live="polite" aria-atomic="true"></div>
      </section>
    `;
  }

  function initS04() {
    if (typeof document === 'undefined') return;
    const section = document.getElementById('s04-section');
    if (!section) return;

    if (section.dataset.s04Bound !== 'true') {
      section.dataset.s04Bound = 'true';

      const grid = document.getElementById('s04-property-grid');
      if (grid) {
        grid.addEventListener('click', (e) => {
          const unfollowBtn = e.target.closest('[data-s04-unfollow-id]');
          if (unfollowBtn) {
            e.preventDefault();
            e.stopPropagation();
            s04RemoveFollow(unfollowBtn.getAttribute('data-s04-unfollow-id'), unfollowBtn);
            return;
          }
          const showAllBtn = e.target.closest('[data-s04-show-all]');
          if (showAllBtn) {
            s04ActiveFilter = 'all';
            syncS04();
            return;
          }
          const openBtn = e.target.closest('[data-s04-open-id]');
          if (openBtn) {
            s04OpenDetailModal(openBtn.getAttribute('data-s04-open-id'));
          }
        });
        grid.addEventListener('keydown', (e) => {
          if (e.key === 'Escape') {
            const btn = e.target.closest('.s04-follow-icon-btn');
            if (btn) btn.classList.add('is-tip-dismissed');
          }
        });
        grid.addEventListener('pointerleave', (e) => {
          const wrap = e.target.closest?.('.s04-follow-action-wrap');
          const btn = wrap?.querySelector('.s04-follow-icon-btn');
          if (btn) btn.classList.remove('is-tip-dismissed');
        }, true);
        grid.addEventListener('focusout', (e) => {
          const btn = e.target.closest('.s04-follow-icon-btn');
          if (btn) btn.classList.remove('is-tip-dismissed');
        });
      }

      if (!s04HintFallbackBound && typeof document !== 'undefined') {
        s04HintFallbackBound = true;
        const probe = document.createElement('div');
        if ('popover' in probe) {
          probe.popover = 'hint';
          if (probe.popover !== 'hint') {
            document.addEventListener('beforetoggle', ({ target, newState }) => {
              const isS04Toggletip = target?.id === 's04-score-help-tip' && target.getAttribute('popover') === 'hint';
              if (newState === 'open' && isS04Toggletip) {
                target.popover = 'auto';
              }
            }, true);
          }
        }
        document.addEventListener('toggle', (ev) => {
          if (ev.target?.id !== 's04-score-help-tip') return;
          const helpBtn = document.getElementById('s04-score-help-btn');
          if (helpBtn) {
            helpBtn.setAttribute('aria-expanded', String(ev.newState === 'open'));
          }
        }, true);
      }

      section.querySelectorAll('[data-s04-filter]').forEach(btn => {
        btn.addEventListener('click', () => {
          s04ActiveFilter = btn.getAttribute('data-s04-filter') || 'all';
          syncS04();
        });
      });

      const sortSelect = document.getElementById('s04-sort-select');
      if (sortSelect) {
        sortSelect.addEventListener('change', () => {
          s04ActiveSort = sortSelect.value || 'updated';
          syncS04();
        });
      }

      const dialog = document.getElementById('s04-detail-dialog');
      if (dialog) {
        s04BindDialogLightDismiss(dialog);
        dialog.addEventListener('close', () => {
          dialog.returnValue = '';
          s04SelectedPropId = null;
        });
      }

      const closeDetailBtn = document.getElementById('s04-btn-close-detail');
      if (closeDetailBtn && dialog) {
        closeDetailBtn.addEventListener('click', () => {
          dialog.close('close');
        });
      }

      const modalUnfollowBtn = document.getElementById('s04-btn-modal-unfollow');
      if (modalUnfollowBtn) {
        modalUnfollowBtn.addEventListener('click', () => {
          if (s04SelectedPropId) {
            s04RemoveFollow(s04SelectedPropId, modalUnfollowBtn);
          }
        });
      }

      const snackbar = document.getElementById('s04-snackbar');
      if (snackbar) {
        snackbar.addEventListener('mouseenter', () => {
          s04SnackbarPaused = true;
          s04ClearSnackbarTimer();
        });
        snackbar.addEventListener('mouseleave', () => {
          s04SnackbarPaused = false;
          if (!snackbar.contains(document.activeElement)) {
            s04ScheduleSnackbarHide();
          }
        });
        snackbar.addEventListener('focusin', () => {
          s04SnackbarPaused = true;
          s04ClearSnackbarTimer();
        });
        snackbar.addEventListener('focusout', (ev) => {
          if (!snackbar.contains(ev.relatedTarget)) {
            s04SnackbarPaused = false;
            s04ScheduleSnackbarHide();
          }
        });
      }

      const undoBtn = document.getElementById('s04-btn-undo');
      if (undoBtn) {
        undoBtn.addEventListener('click', () => {
          if (!s04LastRemoved) return;
          const restored = s04LastRemoved;
          s04LastRemoved = null;
          s04HideSnackbar(true);
          store.restoreFollowProperty(restored.propId, restored.index, restored.meta);
          s04Announce(`「${restored.title}」のフォローを元に戻しました。`);
        });
      }

      const snackbarCloseBtn = document.getElementById('s04-btn-snackbar-close');
      if (snackbarCloseBtn) {
        snackbarCloseBtn.addEventListener('click', () => {
          s04HideSnackbar(true);
        });
      }
    }

    syncS04();
  }

  function destroyS04() {
    s04HideSnackbar(false);
    s04SelectedPropId = null;
    s04LastTriggerEl = null;
    const dialog = typeof document !== 'undefined' ? document.getElementById('s04-detail-dialog') : null;
    if (dialog && dialog.open) {
      try { dialog.close('navigate'); } catch (_) {}
    }
  }

  // =========================================================================
  // S05: 出店計画・進捗閲覧 (Decidim Japan × まちのコイン 仕様)
  // =========================================================================
  function renderS05(params = {}) {
    const state = store.getState();
    const preparingProp = params.id ? store.getPropertyById(params.id) : state.properties.find(p => p.storePlan || p.status === 'preparing' || p.status === 'opened');
    if (!preparingProp) return renderEmptyState('S05', '開店のお知らせはまだありません', '気になる物件をフォローして、開店までの動きを確認しましょう。');
    const application = state.applications.find(a => a.propId === preparingProp.id && a.status !== 'rejected');
    if (preparingProp.source && !preparingProp.storePlan && !application) return renderEmptyState('S05', '開店計画はまだありません', `${escapeHtml(preparingProp.title)}の出店・開店情報はまだ登録されていません。`, `#s02?id=${encodeURIComponent(preparingProp.id)}`, '物件の詳細を見る');
    const plan = preparingProp.storePlan || {};
    const stages = ['希望を集める', '出店者を選ぶ', '契約・引き渡し', '開店の準備', '開店'];
    const stage = Math.max(0, ['voting','reviewing','agreed','preparing','opened'].indexOf(preparingProp.status));
    const followed = state.currentUser.followedProps?.includes(preparingProp.id);
    const coupons = state.coupons.filter(c => c.propId === preparingProp.id);
    return `
      <section class="screen-view s05-view" data-screen="S05">
        ${renderHeaderBanner('S05', '', '', '')}
        <div class="detail-layout-grid">
          <div class="detail-main-pane">
            <div class="detail-gallery-box">${renderPropertyImage(preparingProp, 'class="progress-image"')}</div>
            <div class="detail-card">
              <h2 class="detail-card-title">${escapeHtml(preparingProp.title)}</h2>
              <ol class="opening-steps" aria-label="開店までの進み具合">
                ${stages.map((label, index) => `<li class="${index < stage ? 'is-complete' : index === stage ? 'is-current' : ''}" ${index === stage ? 'aria-current="step"' : ''}><span class="step-number">${index + 1}</span><span>${label}${index === stage ? '<small>現在</small>' : ''}</span></li>`).join('')}
              </ol>
            </div>
            <div class="story-card-box">
              <h2 class="detail-card-title">${escapeHtml(plan.storeName || application?.storeName || '出店計画の公開をお待ちください')}</h2>
              <p class="sample-note">開店予定: ${escapeHtml(plan.openDate || application?.targetOpenDate || '未定')}</p>
              <p class="story-content-body">${escapeHtml(plan.message || application?.concept || '店名や開店日が決まると、ここにお知らせが届きます。')}</p>
            </div>
            <div class="detail-card">
              <h2 class="detail-card-title">地域の声</h2>
              ${(preparingProp.residentVoices || []).map(v => `<div class="quote-bubble"><p>${escapeHtml(v.text)}</p><p class="quote-meta">${escapeHtml(v.author)}</p></div>`).join('') || '<p>まだ声が寄せられていません。</p>'}
            </div>
          </div>
          <div class="detail-side-pane">
            <div class="cta-box-card">
              <h2 class="detail-card-title">開店のお知らせ</h2>
              <p class="sample-note">この物件の動きを、お知らせで確認できます。</p>
              <button type="button" class="btn-primary" data-follow-id="${preparingProp.id}" aria-pressed="${Boolean(followed)}" onclick="MachirikuScreens.handleToggleFollow('${preparingProp.id}')">${followed ? 'フォロー中・解除する' : 'この物件をフォローする'}</button>
              ${coupons.length ? `<a class="secondary-action" href="${escapeHtml(resolveScreenHref('#s30'))}">受け取ったクーポンを見る</a>` : ''}
              <a class="secondary-action" href="#s02?id=${preparingProp.id}">物件の詳細を見る</a>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  // =========================================================================
  // S06: 通知一覧 (全員)
  // =========================================================================
  let s06ActiveFilter = 'all';
  let s06UndoSnapshot = null;
  let s06SnackbarTimer = 0;
  let s06SnackbarPaused = false;
  let s06SnackbarDuration = 4200;
  let s06SkipNextSync = false;

  function s06SupportsPopover() {
    if (typeof HTMLElement === 'undefined') return false;
    return 'popover' in HTMLElement.prototype;
  }

  function s06FormatTimestamp(rawIso, fallbackText) {
    if (rawIso) {
      const d = new Date(rawIso);
      if (!Number.isNaN(d.getTime())) {
        const pad = (num) => String(num).padStart(2, '0');
        return {
          label: `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`,
          iso: d.toISOString()
        };
      }
    }
    return {
      label: String(fallbackText || ''),
      iso: ''
    };
  }

  function s06GetIconSvg(iconType) {
    if (iconType === 'coupon') {
      return `
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v3a2 2 0 0 0 0 4v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-3a2 2 0 0 0 0-4V7z"></path>
          <line x1="9" y1="5" x2="9" y2="19" stroke-dasharray="2 2"></line>
        </svg>
      `;
    }
    if (iconType === 'vote') {
      return `
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
          <polyline points="22 4 12 14.01 9 11.01"></polyline>
        </svg>
      `;
    }
    return `
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
        <polyline points="9 22 9 12 15 12 15 22"></polyline>
      </svg>
    `;
  }

  function s06ResolveDestination(n) {
    const rawScreen = String(n?.linkScreen || '').trim().toLowerCase();
    if (!rawScreen || !/^[a-z0-9]+$/.test(rawScreen)) {
      return { screenId: '', params: {}, href: '' };
    }
    const cleanParams = {};
    if (n?.linkParams && typeof n.linkParams === 'object' && !Array.isArray(n.linkParams)) {
      Object.keys(n.linkParams).forEach((k) => {
        const v = n.linkParams[k];
        if (v !== undefined && v !== null && String(v) !== '') {
          cleanParams[k] = String(v);
        }
      });
    }
    if (!cleanParams.id && n?.targetId && ['o10', 's10', 's02', 's05', 's30', 's26', 's14'].includes(rawScreen)) {
      cleanParams.id = String(n.targetId);
    }
    if (!cleanParams.propId && n?.propId && ['o10', 's13', 's14', 's15'].includes(rawScreen)) {
      cleanParams.propId = String(n.propId);
    }
    let screenId = rawScreen;
    if ((rawScreen === 'o03' || rawScreen === 's10') && cleanParams.id) {
      screenId = 'o10';
    }
    let href = '';
    if (typeof window !== 'undefined' && typeof window.MachirikuApp?.buildScreenUrl === 'function') {
      href = window.MachirikuApp.buildScreenUrl(screenId, cleanParams);
    } else {
      const qs = Object.keys(cleanParams)
        .map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(cleanParams[k])}`)
        .join('&');
      href = resolveScreenHref(`#${screenId}${qs ? `?${qs}` : ''}`);
    }
    return { screenId, params: cleanParams, href };
  }

  function s06IsAuthenticated() {
    if (typeof window !== 'undefined' && typeof window.MachirikuApp?.isUserAuthenticated === 'function') {
      return Boolean(window.MachirikuApp.isUserAuthenticated());
    }
    if (typeof document !== 'undefined' && document.body) {
      return document.body.getAttribute('data-authenticated') === 'true';
    }
    return false;
  }

  function s06FormatDateLabel(rawDate) {
    const m = String(rawDate || '').trim().match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
    if (!m) return String(rawDate || '').trim();
    return `${m[1]}/${m[2].padStart(2, '0')}/${m[3].padStart(2, '0')}`;
  }

  function s06NormalizeLegacyCopy(type, rawTitle, rawBody, n) {
    const legacyPrefixRe = /^【(?:投票完了|新規出店応募|応募ステータス更新|出店オファー|オファー承諾|オファー辞退|契約記録保存|引渡し完了|受領確認済|引渡し確認済|開店のお知らせ|開店のようす更新|開店のようす公開|PR掲載開始)】\s*/;
    let title = String(rawTitle || '').replace(legacyPrefixRe, '');
    let body = String(rawBody || '');

    if (type === 'coupon' && title === 'アンケートへのご回答ありがとうございました') {
      const couponObj = (n?.targetId && typeof store.getCouponById === 'function')
        ? store.getCouponById(n.targetId)
        : null;
      if (couponObj) {
        title = `『${couponObj.storeName}』${couponObj.discountValue}クーポンを獲得`;
        const expireLabel = s06FormatDateLabel(couponObj.expireDate);
        body = `アンケートへのご回答ありがとうございます。特典「${couponObj.title || couponObj.discountValue}」を進呈しました${expireLabel ? `（有効期限：${expireLabel}まで）` : ''}。`;
      } else {
        const m = body.match(/『([^』]+)』.*?「([^」]+)」/);
        if (m) {
          title = `『${m[1]}』${m[2]}クーポンを獲得`;
          body = `アンケートへのご回答ありがとうございます。${body}`;
        }
      }
    }
    return { title, body };
  }

  function s06NormalizeNotification(n) {
    const type = String(n?.type || 'system').toLowerCase();
    const dest = s06ResolveDestination(n);
    const ts = s06FormatTimestamp(n?.createdAt, n?.date);
    const copy = s06NormalizeLegacyCopy(type, n?.title, n?.body, n);

    let category = 'property';
    let iconType = 'progress';
    let categoryLabel = '物件・お知らせ';
    let actionLabel = '詳細を見る';

    if (type === 'coupon') {
      category = 'coupon';
      iconType = 'coupon';
      categoryLabel = 'クーポン獲得';
      actionLabel = 'クーポンを確認する';
    } else if (type === 'vote') {
      category = 'property';
      iconType = 'vote';
      categoryLabel = '投票完了';
      actionLabel = '物件の詳細を見る';
    } else if (type === 'progress') {
      category = 'property';
      iconType = 'progress';
      categoryLabel = '開店の動き';
      actionLabel = dest.screenId === 's15' ? '出店計画を作成する' : '開店のようすを見る';
    } else if (type === 'application') {
      category = 'property';
      iconType = 'progress';
      categoryLabel = '出店応募';
      actionLabel = '申込の詳細を確認する';
    } else if (type === 'offer') {
      category = 'property';
      iconType = 'progress';
      categoryLabel = '出店オファー';
      actionLabel = dest.screenId === 's13' ? 'オファー履歴を確認する' : 'オファーを確認する';
    } else if (type === 'contract') {
      category = 'property';
      iconType = 'progress';
      categoryLabel = '契約・引渡し';
      actionLabel = '契約・引渡しを確認する';
    } else if (type === 'survey') {
      category = 'property';
      iconType = 'vote';
      categoryLabel = 'アンケート';
      actionLabel = 'アンケートを確認する';
    }

    return {
      id: String(n?.id || ''),
      type,
      category,
      iconType,
      categoryLabel,
      title: copy.title,
      body: copy.body,
      timeLabel: ts.label,
      timeIso: ts.iso,
      actionLabel,
      href: dest.href,
      hasLink: Boolean(dest.href),
      isRead: Boolean(n?.isRead)
    };
  }

  function s06GetNormalizedNotifications() {
    const state = store.getState();
    return (Array.isArray(state.notifications) ? state.notifications : []).map(s06NormalizeNotification);
  }

  function s06BuildListHtml(items, totalCount) {
    if (items.length === 0) {
      if (totalCount === 0) {
        const homeHref = resolveScreenHref('#s01');
        return `
          <li class="s06-empty-state">
            <div class="s06-empty-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
                <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
              </svg>
            </div>
            <h2>お知らせはまだありません</h2>
            <p>物件のフォローや投票、アンケート回答をすると、ここでお知らせを確認できます。</p>
            <a class="s06-btn-secondary" href="${escapeHtml(homeHref)}">空き店舗を探しに行く</a>
          </li>
        `;
      }
      const isUnreadEmpty = s06ActiveFilter === 'unread';
      return `
        <li class="s06-empty-state">
          <div class="s06-empty-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
              <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
            </svg>
          </div>
          <h2>${isUnreadEmpty ? '未読のお知らせはありません' : '該当するお知らせはありません'}</h2>
          <p>${isUnreadEmpty ? '新しいお知らせが届くと、こちらに一覧で表示されます。' : '他のタブからすべてのお知らせを確認できます。'}</p>
          <button type="button" class="s06-btn-secondary" data-s06-show-all="true">すべてのお知らせを見る</button>
        </li>
      `;
    }

    return items.map((item) => `
      <li class="s06-notif-item${item.isRead ? '' : ' is-unread'}" data-notif-id="${escapeHtml(item.id)}">
        <div class="s06-notif-icon type-${escapeHtml(item.iconType)}" aria-hidden="true">
          ${s06GetIconSvg(item.iconType)}
        </div>
        <div class="s06-notif-body">
          <div class="s06-notif-meta-row">
            <div class="s06-notif-badges">
              <span class="s06-cat-chip type-${escapeHtml(item.iconType)}">${escapeHtml(item.categoryLabel)}</span>
              ${item.isRead ? '' : '<span class="s06-unread-chip">未読</span>'}
            </div>
            <time class="s06-notif-time"${item.timeIso ? ` datetime="${escapeHtml(item.timeIso)}"` : ''}>${escapeHtml(item.timeLabel)}</time>
          </div>
          <h2 class="s06-notif-title">${escapeHtml(item.title)}</h2>
          <p class="s06-notif-desc">${escapeHtml(item.body)}</p>
          <div class="s06-notif-actions">
            ${item.hasLink ? `
              <a class="s06-action-link-btn" href="${escapeHtml(item.href)}" data-s06-open-id="${escapeHtml(item.id)}">
                <span>${escapeHtml(item.actionLabel)}</span>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <polyline points="9 18 15 12 9 6"></polyline>
                </svg>
              </a>
            ` : '<span></span>'}
            <button type="button" class="s06-read-toggle-btn" data-s06-toggle-read-id="${escapeHtml(item.id)}">${item.isRead ? '未読に戻す' : '既読にする'}</button>
          </div>
        </div>
      </li>
    `).join('');
  }

  function s06FilterNotifications(items) {
    return items.filter((n) => {
      if (s06ActiveFilter === 'unread') return !n.isRead;
      if (s06ActiveFilter === 'coupon') return n.category === 'coupon';
      if (s06ActiveFilter === 'property') return n.category === 'property';
      return true;
    });
  }

  function s06Announce(message) {
    if (typeof document === 'undefined') return;
    const announcer = document.getElementById('s06-live-announcer');
    if (announcer) {
      announcer.textContent = '';
      setTimeout(() => {
        announcer.textContent = message;
      }, 30);
    }
  }

  function s06ClearSnackbarTimer() {
    if (s06SnackbarTimer) {
      clearTimeout(s06SnackbarTimer);
      s06SnackbarTimer = 0;
    }
  }

  function s06HideSnackbar(clearUndo = false) {
    s06ClearSnackbarTimer();
    if (clearUndo) s06UndoSnapshot = null;
    if (typeof document === 'undefined') return;
    const snackbar = document.getElementById('s06-snackbar');
    if (!snackbar) return;
    if (s06SupportsPopover() && typeof snackbar.hidePopover === 'function') {
      try {
        if (snackbar.matches(':popover-open')) {
          snackbar.hidePopover();
        }
      } catch (_) {}
    }
    snackbar.classList.remove('is-visible');
  }

  function s06ScheduleSnackbarHide() {
    s06ClearSnackbarTimer();
    if (s06SnackbarPaused) return;
    s06SnackbarTimer = setTimeout(() => {
      const snackbar = typeof document !== 'undefined' ? document.getElementById('s06-snackbar') : null;
      if (snackbar && snackbar.contains(document.activeElement)) return;
      s06HideSnackbar(false);
    }, s06SnackbarDuration);
  }

  function s06ShowSnackbar(message, { canUndo = false, duration = 4200 } = {}) {
    if (typeof document === 'undefined') return;
    const snackbar = document.getElementById('s06-snackbar');
    const textEl = document.getElementById('s06-snackbar-text');
    const undoBtn = document.getElementById('s06-btn-undo');
    if (!snackbar || !textEl) return;

    s06SnackbarDuration = duration;
    textEl.textContent = message;
    if (undoBtn) {
      undoBtn.hidden = !canUndo;
    }
    if (s06SupportsPopover() && typeof snackbar.showPopover === 'function') {
      try {
        if (!snackbar.matches(':popover-open')) {
          snackbar.showPopover();
        }
      } catch (_) {}
    }
    snackbar.classList.add('is-visible');
    s06Announce(canUndo ? `${message}。元に戻す操作が利用できます。` : message);
    s06SnackbarPaused = false;
    s06ScheduleSnackbarHide();
  }

  function renderS06() {
    const items = s06GetNormalizedNotifications();
    const total = items.length;
    const unreadCount = items.filter((n) => !n.isRead).length;
    const couponCount = items.filter((n) => n.category === 'coupon').length;
    const propertyCount = items.filter((n) => n.category === 'property').length;
    const filtered = s06FilterNotifications(items);

    const badgeText = total === 0 ? '0件' : (unreadCount > 0 ? `未読 ${unreadCount}件` : 'すべて既読');
    const badgeAllRead = unreadCount === 0;
    const isAuthed = s06IsAuthenticated();
    const homeHref = resolveScreenHref('#s01');
    const selfHref = resolveScreenHref('#s06');
    const settingsHref = resolveScreenHref('#s19');
    const loginHref = (typeof window !== 'undefined' && typeof window.MachirikuApp?.buildScreenUrl === 'function')
      ? window.MachirikuApp.buildScreenUrl('s16')
      : resolveScreenHref('#s16');

    return `
      <section class="screen-view s06-view" id="s06-section" data-screen="S06">
        <div class="s06-shell">
          <nav class="s06-breadcrumb" aria-label="パンくずリスト">
            <ol>
              <li><a href="${escapeHtml(homeHref)}">ホーム</a></li>
              <li><a href="${escapeHtml(selfHref)}" aria-current="page">お知らせ</a></li>
            </ol>
          </nav>

          <header class="s06-page-head">
            <div class="s06-page-head-main">
              <div class="s06-page-title-row">
                <h1 class="s06-page-title">お知らせ</h1>
                <span class="s06-unread-summary-badge${badgeAllRead ? ' is-all-read' : ''}" id="s06-unread-badge">${escapeHtml(badgeText)}</span>
              </div>
              <p class="s06-page-sub">投票した物件の動きや、獲得したクーポンの案内をまとめて確認できます。</p>
            </div>
            <a class="s06-settings-link" href="${escapeHtml(settingsHref)}">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="3"></circle>
                <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
              </svg>
              <span>通知設定</span>
            </a>
          </header>

          <div class="s06-guest-notice" id="s06-guest-notice" role="note"${isAuthed ? ' hidden' : ''}>
            <svg class="s06-guest-notice-icon" viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="12" y1="16" x2="12" y2="12"></line>
              <line x1="12" y1="8" x2="12.01" y2="8"></line>
            </svg>
            <p class="s06-guest-notice-text">
              <span class="s06-guest-sentence">現在ログインしていないため、お知らせやクーポンはこのブラウザに保存されます。</span><span class="s06-guest-sentence">ログインすると別端末でも確認できます。</span>
            </p>
            <a class="s06-guest-login-link" href="${escapeHtml(isJspMode() ? `${getAppContextPath()}/jp/machiriku/servlet/auth/Login.action` : loginHref)}">ログイン</a>
          </div>

          <div class="s06-controls-bar">
            <div class="s06-seg-tabs" role="group" aria-label="お知らせの絞り込み">
              <button type="button" class="s06-seg-tab${s06ActiveFilter === 'all' ? ' is-active' : ''}" data-s06-filter="all" aria-pressed="${s06ActiveFilter === 'all'}">
                すべて <span class="s06-seg-count" id="s06-count-all">${total}</span>
              </button>
              <button type="button" class="s06-seg-tab${s06ActiveFilter === 'unread' ? ' is-active' : ''}" data-s06-filter="unread" aria-pressed="${s06ActiveFilter === 'unread'}">
                未読 <span class="s06-seg-count" id="s06-count-unread">${unreadCount}</span>
              </button>
              <button type="button" class="s06-seg-tab${s06ActiveFilter === 'coupon' ? ' is-active' : ''}" data-s06-filter="coupon" aria-pressed="${s06ActiveFilter === 'coupon'}">
                クーポン <span class="s06-seg-count" id="s06-count-coupon">${couponCount}</span>
              </button>
              <button type="button" class="s06-seg-tab${s06ActiveFilter === 'property' ? ' is-active' : ''}" data-s06-filter="property" aria-pressed="${s06ActiveFilter === 'property'}">
                物件・投票 <span class="s06-seg-count" id="s06-count-property">${propertyCount}</span>
              </button>
            </div>

            <button type="button" class="s06-btn-mark-all" id="s06-btn-mark-all"${unreadCount === 0 ? ' disabled' : ''}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <polyline points="20 6 9 17 4 12"></polyline>
              </svg>
              <span id="s06-mark-all-label">${unreadCount > 0 ? 'すべて既読にする' : 'すべて既読済み'}</span>
            </button>
          </div>

          <section class="s06-notif-panel" aria-label="お知らせ一覧">
            <ul class="s06-notif-list" id="s06-notif-list">
              ${s06BuildListHtml(filtered, total)}
            </ul>
          </section>

          <div class="s06-snackbar" id="s06-snackbar" popover="manual" role="status" aria-live="polite" aria-atomic="true">
            <span class="s06-snackbar-text" id="s06-snackbar-text"></span>
            <button type="button" class="s06-snackbar-undo" id="s06-btn-undo" hidden>元に戻す</button>
            <button type="button" class="s06-snackbar-close" id="s06-btn-snackbar-close" aria-label="通知を閉じる">×</button>
          </div>
          <div class="visually-hidden" id="s06-live-announcer" aria-live="polite" aria-atomic="true"></div>
        </div>
      </section>
    `;
  }

  function syncS06() {
    if (s06SkipNextSync || typeof document === 'undefined') return;
    const section = document.getElementById('s06-section');
    if (!section) return;

    const items = s06GetNormalizedNotifications();
    const total = items.length;
    const unreadCount = items.filter((n) => !n.isRead).length;
    const couponCount = items.filter((n) => n.category === 'coupon').length;
    const propertyCount = items.filter((n) => n.category === 'property').length;

    const cAll = document.getElementById('s06-count-all');
    const cUnread = document.getElementById('s06-count-unread');
    const cCoupon = document.getElementById('s06-count-coupon');
    const cProperty = document.getElementById('s06-count-property');
    if (cAll) cAll.textContent = String(total);
    if (cUnread) cUnread.textContent = String(unreadCount);
    if (cCoupon) cCoupon.textContent = String(couponCount);
    if (cProperty) cProperty.textContent = String(propertyCount);

    const badgeEl = document.getElementById('s06-unread-badge');
    const btnMarkAll = document.getElementById('s06-btn-mark-all');
    const markAllLabel = document.getElementById('s06-mark-all-label');
    const guestNotice = document.getElementById('s06-guest-notice');
    if (guestNotice) {
      guestNotice.hidden = s06IsAuthenticated();
    }

    if (badgeEl) {
      if (total === 0) {
        badgeEl.textContent = '0件';
        badgeEl.classList.add('is-all-read');
      } else if (unreadCount > 0) {
        badgeEl.textContent = `未読 ${unreadCount}件`;
        badgeEl.classList.remove('is-all-read');
      } else {
        badgeEl.textContent = 'すべて既読';
        badgeEl.classList.add('is-all-read');
      }
    }

    if (btnMarkAll) btnMarkAll.disabled = unreadCount === 0;
    if (markAllLabel) markAllLabel.textContent = unreadCount > 0 ? 'すべて既読にする' : 'すべて既読済み';

    section.querySelectorAll('[data-s06-filter]').forEach((btn) => {
      const isActive = btn.getAttribute('data-s06-filter') === s06ActiveFilter;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-pressed', String(isActive));
    });

    const listEl = document.getElementById('s06-notif-list');
    if (listEl) {
      const filtered = s06FilterNotifications(items);
      listEl.innerHTML = s06BuildListHtml(filtered, total);
    }
  }

  function initS06() {
    if (typeof document === 'undefined') return;
    const section = document.getElementById('s06-section');
    if (!section) return;

    if (section.dataset.s06Bound !== 'true') {
      section.dataset.s06Bound = 'true';

      section.querySelectorAll('[data-s06-filter]').forEach((btn) => {
        btn.addEventListener('click', () => {
          s06ActiveFilter = btn.getAttribute('data-s06-filter') || 'all';
          syncS06();
        });
      });

      const btnMarkAll = document.getElementById('s06-btn-mark-all');
      if (btnMarkAll) {
        btnMarkAll.addEventListener('click', () => {
          const unreadIds = store.markAllNotificationsRead();
          if (!unreadIds || unreadIds.length === 0) return;
          s06UndoSnapshot = unreadIds;
          s06ShowSnackbar(`${unreadIds.length}件のお知らせをすべて既読にしました`, { canUndo: true, duration: 6000 });
        });
      }

      const listEl = document.getElementById('s06-notif-list');
      if (listEl) {
        listEl.addEventListener('click', (e) => {
          const showAllBtn = e.target.closest('[data-s06-show-all]');
          if (showAllBtn) {
            s06ActiveFilter = 'all';
            syncS06();
            return;
          }

          const toggleBtn = e.target.closest('[data-s06-toggle-read-id]');
          if (toggleBtn) {
            const id = toggleBtn.getAttribute('data-s06-toggle-read-id');
            const res = store.toggleNotificationRead(id);
            if (res && res.changed) {
              s06UndoSnapshot = null;
              s06ShowSnackbar(res.isRead ? 'お知らせを既読にしました' : 'お知らせを未読に戻しました', { canUndo: false, duration: 4200 });
            }
            return;
          }

          const openLink = e.target.closest('[data-s06-open-id]');
          if (openLink) {
            const id = openLink.getAttribute('data-s06-open-id');
            if (id && typeof store.markNotificationRead === 'function') {
              // Keep the clicked <a> connected during native navigation and defer DOM refresh.
              s06SkipNextSync = true;
              try {
                store.markNotificationRead(id);
              } finally {
                s06SkipNextSync = false;
              }
              setTimeout(() => {
                syncS06();
              }, 0);
            }
          }
        });
      }

      const snackbar = document.getElementById('s06-snackbar');
      if (snackbar) {
        snackbar.addEventListener('mouseenter', () => {
          s06SnackbarPaused = true;
          s06ClearSnackbarTimer();
        });
        snackbar.addEventListener('mouseleave', () => {
          s06SnackbarPaused = false;
          if (!snackbar.contains(document.activeElement)) {
            s06ScheduleSnackbarHide();
          }
        });
        snackbar.addEventListener('focusin', () => {
          s06SnackbarPaused = true;
          s06ClearSnackbarTimer();
        });
        snackbar.addEventListener('focusout', (ev) => {
          if (!snackbar.contains(ev.relatedTarget)) {
            s06SnackbarPaused = false;
            s06ScheduleSnackbarHide();
          }
        });
      }

      const undoBtn = document.getElementById('s06-btn-undo');
      if (undoBtn) {
        undoBtn.addEventListener('click', () => {
          if (!s06UndoSnapshot || s06UndoSnapshot.length === 0) return;
          const ids = s06UndoSnapshot;
          s06UndoSnapshot = null;
          s06HideSnackbar(false);
          store.restoreNotificationsUnread(ids);
          s06Announce(`${ids.length}件のお知らせを未読に戻しました。`);
        });
      }

      const snackbarCloseBtn = document.getElementById('s06-btn-snackbar-close');
      if (snackbarCloseBtn) {
        snackbarCloseBtn.addEventListener('click', () => {
          s06HideSnackbar(true);
        });
      }
    }

    syncS06();
  }

  function destroyS06() {
    s06HideSnackbar(true);
    s06SkipNextSync = false;
  }

  // =========================================================================
  // S07: 物件・地域の需要分析 (shadcn/ui Blocks 仕様)
  // =========================================================================
  function renderS07(params) {
    const state = store.getState();
    const props = state.properties;
    const selectedPropId = params?.id || "all";
    const selectedProp = selectedPropId !== "all" ? store.getPropertyById(selectedPropId) : null;

    let targetTitle, votesCount, demandScore, topGenreLabel, entryCount, topDemandsList, voicesList;

    if (selectedProp) {
      targetTitle = selectedProp.title;
      votesCount = selectedProp.votesCount;
      demandScore = selectedProp.demandScore;
      topGenreLabel = selectedProp.topDemands[0]?.label || "需要集計中";
      entryCount = state.applications.filter(a => a.propId === selectedProp.id).length;
      topDemandsList = selectedProp.topDemands || [];
      voicesList = selectedProp.residentVoices || [];
    } else {
      targetTitle = "宇都宮中心街 全物件総合需要";
      votesCount = props.reduce((acc, p) => acc + p.votesCount, 0);
      demandScore = Math.round(props.reduce((acc, p) => acc + p.demandScore, 0) * 10) / 10;
      const byGenre = new Map();
      props.forEach(p => (p.topDemands || []).forEach(d => {
        const total = byGenre.get(d.subcatId) || { ...d, votes: 0, score: 0 };
        total.votes += d.votes;
        total.score = Math.round((total.score + d.score) * 10) / 10;
        byGenre.set(d.subcatId, total);
      }));
      topDemandsList = [...byGenre.values()].sort((a,b) => b.score - a.score);
      topGenreLabel = topDemandsList[0]?.label || '未集計';
      entryCount = state.applications.length;
      voicesList = props.flatMap(p => p.residentVoices || []);
    }

    // 7大分類別比率の算出
    const catScores = data.CATEGORIES.map(c => {
      let score = 0;
      if (selectedProp && selectedProp.topDemands) {
        selectedProp.topDemands.forEach(d => {
          const sub = data.SUBCATS[d.subcatId];
          if (sub && sub.categoryId === c.id) score += d.score;
        });
      } else {
        score = topDemandsList.filter(d => data.SUBCATS[d.subcatId]?.categoryId === c.id).reduce((total,d) => total + d.score, 0);
      }
      return { ...c, score: Math.round(score * 10) / 10 };
    });
    const maxScore = Math.max(...catScores.map(c => c.score), 1);

    return `
      <section class="screen-view s07-view" data-screen="S07">
        ${renderHeaderBanner("S07", "物件・地域の需要詳細分析", "オーナー・事業主", "shadcn/ui Blocks風のメトリクスカードと業種分類別クロス集計で、街の需要を多角的に把握します。", [{ label: "物件検索", hash: "#s01" }])}

        <!-- 物件切替セレクターバー -->
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:1rem; margin-bottom:1.5rem; background:var(--bg-card); padding:1.1rem 1.25rem;   ">
          <div style="display:flex; align-items:center; gap:0.75rem; flex-wrap:wrap;">
            <label style="font-weight:700; font-size:0.9rem;" for="field-8">分析対象の空き店舗・エリア:</label>
            <select id="field-8" class="form-select" style="min-width:320px;" onchange="MachirikuApp.navigate('s07', { id: this.value })">
              <option value="all" ${selectedPropId === 'all' ? 'selected' : ''}>宇都宮市中心街 全5物件総合需要</option>
              ${props.map(p => `
                <option value="${encodeURIComponent(p.id)}" ${selectedPropId === p.id ? 'selected' : ''}>
                  ${escapeHtml(p.title)} （${p.votesCount}票 / ${p.demandScore}pt）
                </option>
              `).join("")}
            </select>
          </div>
          ${selectedProp ? `
            <div style="display:flex; gap:0.5rem;">
              <button type="button" class="btn-primary" style="font-size:0.875rem; padding:0.4rem 0.85rem;" onclick="MachirikuApp.navigate('s08', { id: '${selectedProp.id}' })">この物件に出店応募</button>
              <button type="button" class="btn-secondary" style="font-size:0.875rem; padding:0.4rem 0.85rem;" onclick="MachirikuApp.navigate('s03', { id: '${selectedProp.id}' })">住民投票</button>
              <button type="button" class="btn-secondary" style="font-size:0.875rem; padding:0.4rem 0.85rem;" onclick="MachirikuApp.navigate('s02', { id: '${selectedProp.id}' })">物件詳細</button>
            </div>
          ` : ''}
        </div>

        <div class="shadcn-dashboard">
          <!-- 4カラム KPIカード (shadcn/ui Blocks) -->
          <div class="metrics-kpi-grid">
            <div class="metric-card">
              <div class="metric-card-top">
                <span>総需要投票数</span>
                <span></span>
              </div>
              <div class="metric-card-val">${votesCount} <span style="font-size:1rem; font-weight:600;">票</span></div>
              <div class="metric-card-footer">
                <span class="trend-badge trend-up">↑ 住民参加継続中</span>
                <span>中心市街地</span>
              </div>
            </div>

            <div class="metric-card">
              <div class="metric-card-top">
                <span>需要総合スコア</span>
                <span></span>
              </div>
              <div class="metric-card-val">${demandScore} <span style="font-size:1rem; font-weight:600;">pt</span></div>
              <div class="metric-card-footer">
                <span style="color:var(--primary-700); font-weight:700;"> 距離減衰重み付け済</span>
              </div>
            </div>

            <div class="metric-card">
              <div class="metric-card-top">
                <span>最多希望ジャンル</span>
                <span></span>
              </div>
              <div class="metric-card-val" style="font-size:1.25rem; margin-top:0.75rem;">${topGenreLabel}</div>
              <div class="metric-card-footer">
                <span>リクエスト第1位</span>
              </div>
            </div>

            <div class="metric-card">
              <div class="metric-card-top">
                <span>出店エントリー数</span>
                <span></span>
              </div>
              <div class="metric-card-val">${entryCount} <span style="font-size:1rem; font-weight:600;">件</span></div>
              <div class="metric-card-footer">
                <span style="color:var(--info-text); font-weight:700;">審査中・面談進行中</span>
              </div>
            </div>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:1.5rem; margin-top:1.5rem;">
            <!-- 7大分類別 需要比率チャート (SVG Bar Chart) -->
            <div class="detail-card">
              <h3 class="detail-card-title">7大分類別 需要スコア分布（${targetTitle}）</h3>
              <div style="display:flex; flex-direction:column; gap:0.85rem; margin-top:1rem;">
                ${catScores.map(c => {
                  const percent = Math.min(100, Math.round((c.score / maxScore) * 100));
                  return `
                    <div>
                      <div style="display:flex; justify-content:space-between; font-size:0.875rem; font-weight:700; margin-bottom:0.25rem;">
                        <span>${c.name}</span>
                        <span>${c.score} pt (${percent}%)</span>
                      </div>
                      <div class="demand-progress-track">
                        <div class="demand-progress-fill" style="width:${percent}%; background-color:${c.color};"></div>
                      </div>
                    </div>
                  `;
                }).join("")}
              </div>
            </div>

            <!-- 希望業種Topランキング & 住民の生の声 -->
            <div class="detail-card">
              <h3 class="detail-card-title">住民の生の声・リクエスト要望</h3>
              <div style="display:flex; flex-direction:column; gap:0.75rem; max-height:360px; overflow-y:auto; padding-right:0.5rem;">
                ${voicesList.length === 0 ? `
                  <div style="color:var(--text-muted); font-size:0.875rem; padding:1rem 0;">まだ住民の声が寄せられていません。物件の詳細から投票・コメントを投稿できます。</div>
                ` : voicesList.map(v => `
                  <div class="quote-bubble" style="margin-bottom:0.25rem;">
                    <p class="quote-text">“${escapeHtml(v.text)}”</p>
                    <div class="quote-meta">
                      <span>${escapeHtml(v.author)}</span>
                      <span>${escapeHtml(v.date)}</span>
                    </div>
                  </div>
                `).join("")}
              </div>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  // =========================================================================
  // S08: 出店申込・資格確認 (さかさま不動産 × formrun 仕様)
  // =========================================================================
  function renderS08(params) {
    const propId = params?.id || store.getProperties()[0]?.id;
    const prop = store.getPropertyById(propId);
    if (!prop) return renderEmptyState('S08', "物件が見つかりません", "掲載が終了したか、まだ物件が登録されていません。", "#s01", "物件一覧へ");
    const state = store.getState();

    return `
      <section class="screen-view s08-view" data-screen="S08">
        ${renderHeaderBanner("S08", "出店申込・エントリーフォーム", "出店事業主", "さかさま不動産のように、あなたの想いやコンセプト、経験、保有資格をオーナーに直接伝える出店エントリー画面です。", [{ label: "物件詳細", hash: `#s02?id=${prop.id}` }])}

        <div class="form-stepper-box">
          <div class="stepper-header">
            <h2 style="font-size:1.25rem; font-weight:800;">【申込対象】${escapeHtml(prop.title)}</h2>
            <div style="font-size:0.875rem; color:var(--text-muted);">賃料: ${formatRent(prop.rent)}万円 / 面積: ${prop.areaTsubo}坪</div>
          </div>

          <form id="s08-apply-form" onsubmit="event.preventDefault(); MachirikuScreens.handleApplySubmit('${prop.id}', this);">
            <!-- Step 1: 屋号・業種 -->
            <div style="margin-bottom:1.5rem;">
              <h3 style="font-size:1rem; font-weight:800; border-bottom:2px solid var(--primary-100); padding-bottom:0.5rem; margin-bottom:1rem;">
                1. 出店計画・基本情報
              </h3>
              <div class="form-group" style="margin-bottom:1rem;">
                <label for="field-9">店舗屋号・ブランド名 *必須</label>
                <input id="field-9" type="text" name="storeName" class="form-control" required placeholder="例: 日光焙煎珈琲スタンド オリオン通り店" value="${escapeHtml(state.currentUser.brand || '')}">
              </div>
              <div class="form-group" style="margin-bottom:1rem;">
                <label for="field-10">出店予定業種（27小分類） *必須</label>
                <select id="field-10" name="genreId" class="form-select" required>
                  ${data.CATEGORIES.map(c => `
                    <optgroup label="${c.name}">
                      ${c.subcategories.map(s => `<option value="${s.id}">${s.icon} ${s.name}</option>`).join("")}
                    </optgroup>
                  `).join("")}
                </select>
              </div>
              <div style="display:grid; grid-template-columns:1fr 1fr; gap:1rem; margin-bottom:1rem;">
                <div class="form-group">
                  <label for="field-11">希望賃料帯 (月額/円)</label>
                  <input id="field-11" type="number" name="targetRent" class="form-control" value="${prop.rent}">
                </div>
                <div class="form-group">
                  <label for="field-12">希望オープン時期</label>
                  <input id="field-12" type="text" name="targetOpenDate" class="form-control" value="2026年12月上旬">
                </div>
              </div>
              <!-- 契約種別 (DB: contract_kind) -->
              <div class="form-group" style="margin-bottom:1rem;">
                <label style="font-weight:700; display:block; margin-bottom:0.4rem;">希望契約形態 *必須</label>
                <div style="display:flex; gap:1.25rem;">
                  <label style="display:inline-flex; align-items:center; gap:0.4rem; cursor:pointer;">
                    <input type="radio" name="contractKind" value="MONTHLY" checked style="accent-color:var(--primary-700);">
                    <span>通常賃貸契約（月額契約）</span>
                  </label>
                  <label style="display:inline-flex; align-items:center; gap:0.4rem; cursor:pointer;">
                    <input type="radio" name="contractKind" value="POPUP" style="accent-color:var(--primary-700);">
                    <span>ポップアップ短期出店</span>
                  </label>
                </div>
              </div>
              <!-- 希望利用期間 (DB: requested_start_on / requested_end_on) -->
              <div style="display:grid; grid-template-columns:1fr 1fr; gap:1rem; margin-bottom:1rem;">
                <div class="form-group">
                  <label for="field-start-on">利用開始希望日 *必須</label>
                  <input id="field-start-on" type="date" name="requestedStartOn" class="form-control" required value="${new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0]}">
                </div>
                <div class="form-group">
                  <label for="field-end-on">利用終了希望日 *必須</label>
                  <input id="field-end-on" type="date" name="requestedEndOn" class="form-control" required value="${new Date(Date.now() + 395 * 86400000).toISOString().split('T')[0]}">
                </div>
              </div>
              <!-- 内覧希望日時 (DB: viewing_requested_at) -->
              <div class="form-group">
                <label for="field-viewing">現地内覧の希望日時 (任意)</label>
                <input id="field-viewing" type="datetime-local" name="viewingRequestedAt" class="form-control">
              </div>
            </div>

            <!-- Step 2: 想い・ストーリー (DB: message) -->
            <div style="margin-bottom:1.5rem;">
              <h3 style="font-size:1rem; font-weight:800; border-bottom:2px solid var(--primary-100); padding-bottom:0.5rem; margin-bottom:1rem;">
                2. 出店への想い・ストーリー（オーナーへのメッセージ）
              </h3>
              <div class="form-group">
                <label for="field-13">なぜこの場所で出店したいのか、どんなお店にしたいのかをお書きください *必須</label>
                <textarea id="field-13" name="message" class="form-control" rows="4" required placeholder="例: 地元日光の厳選コーヒー豆と宇都宮の食材を使ったカフェを開きたいです。若者とシニアが交差する居心地の良い空間をつくります。">${state.currentUser.story || ''}</textarea>
              </div>
            </div>

            <!-- Step 3: 保有資格・経験年数確認 -->
            <div style="margin-bottom:1.5rem;">
              <h3 style="font-size:1rem; font-weight:800; border-bottom:2px solid var(--primary-100); padding-bottom:0.5rem; margin-bottom:1rem;">
                3. 保有資格・営業経験確認
              </h3>
              <div style="background-color:var(--bg-subtle); padding:1rem;  font-size:0.875rem; margin-bottom:1rem;">
                <div style="font-weight:700; margin-bottom:0.5rem;">現在のプロフィール登録資格状況:</div>
                ${(state.currentUser.qualifications || []).map(q => `
                  <div style="color:var(--primary-700); margin-bottom:0.25rem;"> ${q.name}（${q.number}）- 認証済</div>
                `).join("")}
              </div>
              <div class="form-group">
                <label for="field-14">実務経験年数</label>
                <input id="field-14" type="text" class="form-control" value="${state.currentUser.experienceYears || '飲食業12年'}" readonly>
              </div>
            </div>

            <div style="display:flex; justify-content:flex-end; gap:1rem;">
              <button type="button" class="btn-secondary" onclick="MachirikuApp.navigate('s02', { id: '${prop.id}' })">戻る</button>
              <button type="submit" class="btn-primary" style="padding:0.75rem 2rem;">この内容で出店申込を送信する</button>
            </div>
          </form>
        </div>
      </section>
    `;
  }

  // =========================================================================
  // S09: 出店申込一覧 (オーナー・事業主 / shadcn/ui Data Table)
  // =========================================================================
  function renderS09() {
    const state = store.getState();
    const apps = state.applications || [];
    if (!apps.length) return renderEmptyState('S09', '申し込みはまだありません', '出店したい物件を探して、詳細から申し込めます。');

    return `
      <section class="screen-view s09-view" data-screen="S09">
        ${renderHeaderBanner("S09", "出店申込一覧・管理", "オーナー・事業主", "物件に届いた出店エントリーの一覧です。応募者の想い・資格を確認し、面談や承認を進めます。")}

        <div class="data-table-wrapper">
          <div class="table-toolbar">
            <span style="font-weight:700;">出店エントリー件数: <strong>${apps.length}</strong> 件</span>
            <input type="text" class="form-control table-search-input" placeholder="屋号・物件名で絞り込み...">
          </div>

          <table class="shadcn-table">
            <thead>
              <tr>
                <th>申込日時</th>
                <th>対象物件</th>
                <th>店舗屋号 / 応募者</th>
                <th>希望業種</th>
                <th>ステータス</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              ${apps.map(a => `
                <tr>
                  <td style="color:var(--text-muted); font-size:0.875rem;">${a.submittedAt}</td>
                  <td><strong>${a.propTitle}</strong></td>
                  <td>
                    <div style="font-weight:800;">${a.storeName}</div>
                    <div style="font-size:0.875rem; color:var(--text-muted);">${a.applicantName}</div>
                  </td>
                  <td><span class="qual-badge">${a.genreName}</span></td>
                  <td><span class="badge-status status-reviewing">${a.statusLabel}</span></td>
                  <td>
                    <button type="button" class="btn-header-action" onclick="MachirikuApp.navigate('s10', { id: '${a.id}' })">
                      詳細・可否判断 
                    </button>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </section>
    `;
  }

  // =========================================================================
  // S10: 申込詳細・可否判断 (さかさま不動産 × shadcn/ui 仕様)
  // =========================================================================
  function renderS10(params) {
    const hasExplicitId = Boolean(params && params.id);
    const appId = hasExplicitId ? params.id : "app-01";
    const state = store.getState();
    const app = hasExplicitId
      ? state.applications.find(a => a.id === appId)
      : (state.applications.find(a => a.id === appId) || state.applications[0]);
    if (!app) return renderEmptyState('S10', "申し込みが見つかりません", "申し込み一覧から確認してください。", "#s09", "申し込み一覧へ");
    const prop = store.getPropertyById(app.propId) || store.getProperties()[0];
    if (!prop) return renderEmptyState('S10', "物件が見つかりません", "掲載が終了したか、まだ物件が登録されていません。", "#s01", "物件一覧へ");
    const applicant = Object.values(state.users).find(u => u.id === app.applicantId);
    const reviews = businessReviews(applicant);

    return `
      <section class="screen-view s10-view" data-screen="S10">
        ${renderHeaderBanner("S10", "出店申込詳細・可否判断", "オーナー・事業主", "応募事業主の想い・ストーリー・資格を確認し、面談の調整や承認・契約締結へ進めます。", [{ label: "申込一覧", hash: "#s09" }])}

        <div style="display:grid; grid-template-columns:2fr 1fr; gap:1.75rem;">
          <div>
            <!-- 想い・ストーリーカード (さかさま不動産風) -->
            <div class="story-card-box">
              <div class="story-header">
                
                <div>
                  <h2 style="font-size:1.3rem; font-weight:800; color:var(--text-main);">${escapeHtml(app.storeName)}</h2>
                  <div style="font-size:0.875rem; color:var(--text-muted); margin-bottom:0.75rem;">応募者: ${escapeHtml(app.applicantName)} / 業種: ${escapeHtml(app.genreName)}</div>
                </div>
              </div>

              <!-- 申込条件概要 (DB: applications準拠) -->
              <table class="specs-table" style="margin-bottom:1.25rem;">
                <tbody>
                  <tr>
                    <th style="width:140px;">希望契約形態</th>
                    <td><strong>${app.contractKind === 'POPUP' ? 'ポップアップ短期出店' : '通常賃貸契約（月額）'}</strong></td>
                  </tr>
                  ${app.requestedStartOn ? `
                    <tr>
                      <th>利用希望期間</th>
                      <td>${escapeHtml(app.requestedStartOn)} 〜 ${escapeHtml(app.requestedEndOn || '相談')}</td>
                    </tr>
                  ` : ''}
                  ${app.viewingRequestedAt ? `
                    <tr>
                      <th>現地内覧希望日時</th>
                      <td>${escapeHtml(app.viewingRequestedAt.replace('T', ' '))}</td>
                    </tr>
                  ` : ''}
                </tbody>
              </table>
              
              <div style="font-weight:700; margin-bottom:0.5rem; color:var(--text-main);">■ 出店への想い・メッセージ</div>
              <div class="story-content-body" style="margin-bottom:1.25rem;">
                ${escapeHtml(app.message || app.concept || '')}
              </div>

              <div style="font-weight:700; margin-bottom:0.5rem; color:var(--text-main);">■ 資格・許認可情報</div>
              <div class="qualifications-grid">
                <span class="qual-badge"> 調理師免許取得（第12458号）</span>
                <span class="qual-badge"> 食品衛生責任者</span>
                <span class="qual-badge"> 宇都宮市商工会議所 推薦</span>
              </div>
            </div>

            <!-- 事業主の実績・顧客評価へのリンク -->
            <div class="detail-card" style="display:flex; justify-content:space-between; align-items:center;">
              <div>
                <h4 style="font-size:0.95rem; font-weight:800;">この事業主の過去実績・顧客満足度</h4>
                <div style="font-size:0.875rem; color:var(--text-sub);">来店アンケート: <strong>${reviews.average} / 5（${reviews.count}件）</strong></div>
              </div>
              <button type="button" class="btn-secondary" onclick="MachirikuApp.navigate('s32')">実績・評価を見る </button>
            </div>
          </div>

          <!-- 右サイド: オーナーアクションパネル -->
          <div class="detail-side-pane">
            <div class="cta-box-card">
              <h3 style="font-size:1.05rem; font-weight:800; margin-bottom:0.75rem;">オーナーの判断・操作</h3>
              <div style="font-size:0.875rem; color:var(--text-muted); margin-bottom:1.25rem;">現在のステータス: <strong>${app.statusLabel}</strong></div>

              <div class="cta-buttons-stack">
                <button type="button" class="btn-primary" style="background-color:var(--primary-700);" onclick="MachirikuScreens.handleAppAction('${app.id}', 'interviewing')">
                  面談を希望する（メッセージ送信）
                </button>
                <button type="button" class="btn-cta-apply" onclick="MachirikuScreens.handleAppAction('${app.id}', 'approved')">
                  出店を承認する（外部契約調整へ）
                </button>
                <button type="button" class="btn-secondary" onclick="MachirikuApp.navigate('s14', { id: '${app.id}' })">
                  契約成立・引渡し記録へ進む 
                </button>
                <button type="button" class="btn-secondary" style="color:var(--accent-price);" onclick="MachirikuScreens.handleAppAction('${app.id}', 'rejected')">
                  × 今回は見送る
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  // =========================================================================
  // S11: 登録物件管理 (物件オーナー)
  // =========================================================================
  function renderS11() {
    const state = store.getState();
    const isOwner = state.currentRole === "owner";
    const myProps = state.properties.filter(p => state.currentUser.ownedPropIds?.includes(p.id)) || [];
    const totalVotes = myProps.reduce((sum, p) => sum + p.votesCount, 0);
    const totalScore = Math.round(myProps.reduce((sum, p) => sum + p.demandScore, 0) * 10) / 10;
    const appsForMyProps = state.applications.filter(a => myProps.some(p => p.id === a.propId));
    const prCount = myProps.filter(p => p.isPr).length;

    return `
      <section class="screen-view s11-view" data-screen="S11">
        ${renderHeaderBanner("S11", "登録物件管理ダッシュボード", "物件オーナー", "所有する登録空き店舗の一覧です。需要スコアの確認、出店エントリーの対応、PR広告掲載を管理します。")}

        ${!isOwner ? `
          <div style="background-color:var(--info-bg); border:1px solid var(--info-border);  padding:1rem 1.25rem; margin-bottom:1.5rem; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.75rem;">
            <div style="font-size:0.88rem; color:var(--info-text);">
              ℹ️ 現在 <strong>【${state.currentUser.roleName}】</strong> の視点で閲覧中です。物件オーナー（佐藤 武雄）の所有物件をフル操作するにはオーナー視点に切り替えます。
            </div>
            <button type="button" class="btn-primary" style="font-size:0.875rem; padding:0.4rem 0.9rem; background-color:var(--warning-text);" onclick="MachirikuStore.setRole('owner')">
              物件オーナーに切り替える
            </button>
          </div>
        ` : ''}

        <!-- shadcn/ui KPI メトリクスカード -->
        <div class="metrics-kpi-grid" style="margin-bottom:1.5rem;">
          <div class="metric-card">
            <div class="metric-card-top"><span>所有物件数</span><span></span></div>
            <div class="metric-card-val">${myProps.length} <span style="font-size:1rem; font-weight:600;">件</span></div>
            <div class="metric-card-footer"><span>中心街管理区画</span></div>
          </div>
          <div class="metric-card">
            <div class="metric-card-top"><span>獲得需要投票</span><span></span></div>
            <div class="metric-card-val">${totalVotes} <span style="font-size:1rem; font-weight:600;">票</span></div>
            <div class="metric-card-footer"><span style="color:var(--primary-700); font-weight:700;">計 ${totalScore} pt</span></div>
          </div>
          <div class="metric-card">
            <div class="metric-card-top"><span>受信出店エントリー</span><span></span></div>
            <div class="metric-card-val">${appsForMyProps.length} <span style="font-size:1rem; font-weight:600;">件</span></div>
            <div class="metric-card-footer"><span style="color:var(--info-text); font-weight:700;">審査・面談対象</span></div>
          </div>
          <div class="metric-card">
            <div class="metric-card-top"><span>PR注目枠掲載</span><span></span></div>
            <div class="metric-card-val">${prCount} <span style="font-size:1rem; font-weight:600;">件</span></div>
            <div class="metric-card-footer"><span>検索最上位ピン留め</span></div>
          </div>
        </div>

        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1.5rem;">
          <div style="font-size:0.95rem; font-weight:700;">所有物件一覧: <strong>${myProps.length}</strong> 件</div>
          <button type="button" class="btn-primary" onclick="MachirikuApp.navigate('s12')">＋ 新規空き店舗を登録する</button>
        </div>

        <div style="display:flex; flex-direction:column; gap:1.25rem;">
          ${myProps.length === 0 ? `
            <div class="detail-card" style="text-align:center; padding:3rem 1.5rem;">
              <p style="font-size:0.9rem; color:var(--text-muted); margin-bottom:1rem;">所有物件が登録されていません。新規登録から空き店舗を掲載してください。</p>
              <button type="button" class="btn-primary" onclick="MachirikuApp.navigate('s12')">＋ 空き店舗を新規登録する</button>
            </div>
          ` : myProps.map(p => `
            <div class="detail-card" style="display:grid; grid-template-columns:180px 1fr auto; gap:1.25rem; align-items:center;">
              ${renderPropertyImage(p, 'style="width:100%; height:110px; object-fit:cover; border-radius:var(--radius-md);"')}
              <div>
                <div style="display:flex; gap:0.5rem; margin-bottom:0.25rem; align-items:center;">
                  <span class="badge-status status-${p.status}">${p.statusLabel}</span>
                  ${p.isPr ? '<span class="badge-pr">PR注目枠掲載中</span>' : ''}
                  <span style="font-size:0.875rem; color:var(--text-muted);">管理コード: ${escapeHtml(p.code)}</span>
                </div>
                <h3 style="font-size:1.1rem; font-weight:800; cursor:pointer;" onclick="MachirikuApp.navigate('s02', { id: '${encodeURIComponent(p.id)}' })">${escapeHtml(p.title)}</h3>
                <div style="font-size:0.875rem; color:var(--text-muted); margin-bottom:0.4rem;">${escapeHtml(p.address)} / 賃料 ${formatRent(p.rent)}万円 / ${p.areaTsubo}坪</div>
                <div style="font-size:0.875rem; color:var(--primary-700); font-weight:700;">
                  投票総数: ${p.votesCount}票 / 需要スコア: ${p.demandScore}pt （1位: ${escapeHtml(p.topDemands[0]?.label || '集計中')}）
                </div>
              </div>
              <div style="display:flex; flex-direction:column; gap:0.45rem;">
                <button type="button" class="btn-primary" style="font-size:0.875rem; padding:0.35rem 0.75rem;" onclick="MachirikuApp.navigate('s09', { propId: '${p.id}' })">申込確認</button>
                <button type="button" class="btn-secondary" style="font-size:0.875rem; padding:0.35rem 0.75rem;" onclick="MachirikuApp.navigate('s07', { id: '${p.id}' })">需要分析</button>
                <button type="button" class="btn-secondary" style="font-size:0.875rem; padding:0.35rem 0.75rem;" onclick="MachirikuApp.navigate('s12', { id: '${p.id}' })">物件編集</button>
                <button type="button" class="btn-secondary" style="font-size:0.875rem; padding:0.35rem 0.75rem;" onclick="MachirikuApp.navigate('s33', { id: '${p.id}' })">PR広告</button>
                <button type="button" class="btn-secondary" style="font-size:0.875rem; padding:0.35rem 0.75rem; color:var(--accent-price);" onclick="MachirikuScreens.handleDeleteProp('${p.id}')">削除</button>
              </div>
            </div>
          `).join("")}
        </div>
      </section>
    `;
  }

  // =========================================================================
  // S12: 物件登録・編集 (物件オーナー)
  // =========================================================================
  function renderS12(params) {
    const editId = params?.id;
    const editProp = editId ? store.getPropertyById(editId) : null;
    const isEdit = Boolean(editProp);
    const title = isEdit ? "物件情報の編集" : "新規物件の登録・掲載申請";
    const facs = editProp ? (editProp.facilities || []) : ["都市ガス", "給排水設備"];

    return `
      <section class="screen-view s12-view" data-screen="S12">
        ${renderHeaderBanner("S12", title, "物件オーナー", isEdit ? "登録済み物件の条件・賃料・設備情報を更新します。" : "所有する空き店舗の情報を入力して掲載申請を行います。審査承認後に住民投票がスタートします。", [{ label: "物件管理", hash: "#s11" }])}

        <div class="form-stepper-box">
          <form id="s12-prop-form" onsubmit="event.preventDefault(); MachirikuScreens.handlePropRegisterSubmit(this, '${isEdit ? editProp.id : ""}');">
            <div class="form-group" style="margin-bottom:1rem;">
              <label for="field-15">物件名称 *必須</label>
              <input id="field-15" type="text" name="title" class="form-control" required placeholder="例: オリオン通り中央角地空きビル 1F" value="${editProp ? editProp.title : ""}">
            </div>
            <div class="form-group" style="margin-bottom:1rem;">
              <label for="field-16">所在地（住所） *必須</label>
              <input id="field-16" type="text" name="address" class="form-control" required placeholder="例: 栃木県宇都宮市江野町5-12" value="${editProp ? editProp.address : ""}">
            </div>
            <div class="form-group" style="margin-bottom:1rem;">
              <label for="field-17">交通・最寄駅アクセス *必須</label>
              <input id="field-17" type="text" name="access" class="form-control" required placeholder="例: 東武宇都宮駅 徒歩3分" value="${editProp ? editProp.access : ""}">
            </div>

            <div style="display:grid; grid-template-columns:1fr 1fr; gap:1rem; margin-bottom:1rem;">
              <div class="form-group">
                <label for="field-18">月額賃料 (円・税込) *必須</label>
                <input id="field-18" type="number" name="rent" class="form-control" required placeholder="180000" value="${editProp ? editProp.rent : "180000"}">
              </div>
              <div class="form-group">
                <label for="field-19">月額共益費 (円)</label>
                <input id="field-19" type="number" name="managementFee" class="form-control" placeholder="10000" value="${editProp ? (editProp.managementFee || 0) : "10000"}">
              </div>
            </div>

            <div style="display:grid; grid-template-columns:1fr 1fr; gap:1rem; margin-bottom:1rem;">
              <div class="form-group">
                <label for="field-20">敷金・礼金条件</label>
                <input id="field-20" type="text" name="deposit" class="form-control" value="${editProp ? (editProp.deposit || "敷金2ヶ月 / 礼金1ヶ月") : "敷金2ヶ月 / 礼金1ヶ月"}">
              </div>
              <div class="form-group">
                <label for="field-21">保証金</label>
                <input id="field-21" type="text" name="securityDeposit" class="form-control" value="${editProp ? (editProp.securityDeposit || "30万円") : "30万円"}">
              </div>
            </div>

            <div style="display:grid; grid-template-columns:1fr 1fr; gap:1rem; margin-bottom:1rem;">
              <div class="form-group">
                <label for="field-22">使用部分面積 (坪) *必須</label>
                <input id="field-22" type="number" step="0.1" name="areaTsubo" class="form-control" required placeholder="20.5" value="${editProp ? editProp.areaTsubo : "20.5"}">
              </div>
              <div class="form-group">
                <label for="field-23">所在階数</label>
                <input id="field-23" type="text" name="floor" class="form-control" placeholder="1階路面店舗" value="${editProp ? editProp.floor : "地上1階部分"}">
              </div>
            </div>

            <div style="display:grid; grid-template-columns:1fr 1fr; gap:1rem; margin-bottom:1rem;">
              <div class="form-group">
                <label for="field-24">建物構造</label>
                <input id="field-24" type="text" name="structure" class="form-control" value="${editProp ? (editProp.structure || "鉄骨造") : "鉄骨鉄筋コンクリート造"}">
              </div>
              <div class="form-group">
                <label for="field-25">築年月</label>
                <input id="field-25" type="text" name="builtYear" class="form-control" value="${editProp ? (editProp.builtYear || "1995年築") : "1992年築"}">
              </div>
            </div>

            <div class="form-group" style="margin-bottom:1rem;">
              <label>主要設備（該当するものにチェック）</label>
              <div style="display:grid; grid-template-columns:repeat(4, 1fr); gap:0.5rem; margin-top:0.4rem; font-size:0.875rem;">
                <label><input type="checkbox" name="facGas" ${facs.includes("都市ガス") ? "checked" : ""}> 都市ガス</label>
                <label><input type="checkbox" name="facWater" ${facs.includes("給排水設備") || facs.includes("給排水") ? "checked" : ""}> 給排水設備</label>
                <label><input type="checkbox" name="facGrease" ${facs.includes("グリストラップ") ? "checked" : ""}> グリストラップ</label>
                <label><input type="checkbox" name="facDuct" ${facs.includes("換気ダクト") ? "checked" : ""}> 換気ダクト</label>
                <label><input type="checkbox" name="facPower" ${facs.includes("動力電力") ? "checked" : ""}> 動力電力</label>
                <label><input type="checkbox" name="facSign" ${facs.includes("看板スペース") ? "checked" : ""}> 看板スペース</label>
                <label><input type="checkbox" name="facPark" ${facs.includes("駐車場") ? "checked" : ""}> 駐車場あり</label>
                <label><input type="checkbox" name="facToilet" checked> 専用トイレ</label>
              </div>
            </div>

            <div class="form-group" style="margin-bottom:1rem;">
              <label for="field-26">業種条件・希望</label>
              <input id="field-26" type="text" name="condition" class="form-control" placeholder="飲食相談可（重飲食応相談）・カフェ・物販歓迎" value="${editProp ? editProp.condition : "カフェ・物販・飲食相談可"}">
            </div>

            <div class="form-group" style="margin-bottom:1.5rem;">
              <label for="field-27">物件の特徴・アピール説明</label>
              <textarea id="field-27" name="description" class="form-control" rows="4" placeholder="アーケード街に面し、人通りが絶えない好立地です。">${editProp ? editProp.description : "宇都宮中心街の好立地。住民の需要投票結果を踏まえた出店者を募集します。"}</textarea>
            </div>

            <div style="display:flex; justify-content:flex-end; gap:1rem;">
              <button type="button" class="btn-secondary" onclick="MachirikuApp.navigate('s11')">キャンセル</button>
              <button type="submit" class="btn-primary" style="padding:0.75rem 2rem;">
                ${isEdit ? "更新内容を保存する" : "確認して掲載申請する"}
              </button>
            </div>
          </form>
        </div>
      </section>
    `;
  }

  // =========================================================================
  // S13: 事業主へのオファー (物件オーナー)
  // =========================================================================
  function renderS13() {
    const state = store.getState();
    const myProps = state.properties.filter(p => state.currentUser.ownedPropIds?.includes(p.id)) || state.properties;
    const bizUsers = [
      { id: "usr-biz-01", name: "鈴木 健太（合同会社日光珈琲舎）", genre: "カフェ・喫茶店 (4.4)" },
      { id: "usr-biz-02", name: "小林 誠（麺処 こばやし）", genre: "ラーメン・麺類 (新進気鋭)" },
      { id: "usr-biz-03", name: "渡辺 美咲（宇都宮ベーカリーラボ）", genre: "パン屋・ベーカリー" }
    ];

    return `
      <section class="screen-view s13-view" data-screen="S13">
        ${renderHeaderBanner("S13", "事業主への個別オファー送信", "物件オーナー", "需要ランキングに合致する実績のある事業主に対し、オーナー側から出店を打診できる機能です。", [{ label: "物件管理", hash: "#s11" }])}

        <div class="form-stepper-box">
          <form onsubmit="event.preventDefault(); MachirikuScreens.handleSendOffer();">
            <div class="form-group" style="margin-bottom:1rem;">
              <label for="field-28">オファー提案物件</label>
              <select id="field-28" name="propSelect" class="form-select">
                ${myProps.map(p => `
                  <option value="${encodeURIComponent(p.id)}">${escapeHtml(p.title)} （賃料 ${formatRent(p.rent)}万円 / ${p.areaTsubo}坪）</option>
                `).join("")}
              </select>
            </div>

            <div class="form-group" style="margin-bottom:1rem;">
              <label for="field-29">オファー対象事業主</label>
              <select id="field-29" name="bizSelect" class="form-select">
                ${bizUsers.map(b => `
                  <option value="${encodeURIComponent(b.id)}">${escapeHtml(b.name)} - ${escapeHtml(b.genre)}</option>
                `).join("")}
              </select>
            </div>

            <div class="form-group" style="margin-bottom:1rem;">
              <label>オーナーからの優遇・支援提案条件</label>
              <div style="display:flex; flex-wrap:wrap; gap:0.8rem; margin-top:0.4rem; font-size:0.875rem;">
                <label><input type="checkbox" checked> フリーレント1ヶ月付与</label>
                <label><input type="checkbox" checked> 内装改修工事の補助相談可</label>
                <label><input type="checkbox"> 敷金・保証金の分納相談可</label>
                <label><input type="checkbox"> 厨房機器リース支援連携</label>
              </div>
            </div>

            <div class="form-group" style="margin-bottom:1.5rem;">
              <label for="field-30">オファーメッセージ本文</label>
              <textarea id="field-30" class="form-control" rows="4">当物件の住民需要投票で貴殿の業態が上位となっており、コンセプトに大変共感いたしました。商店街の活性化に向け、賃料や初期条件も含めて前向きに協力させていただきます。ぜひ一度、内覧またはオンライン面談をご相談させてください。</textarea>
            </div>

            <div style="display:flex; justify-content:flex-end; gap:1rem;">
              <button type="button" class="btn-secondary" onclick="MachirikuApp.navigate('s11')">戻る</button>
              <button type="submit" class="btn-primary" style="padding:0.75rem 2rem;">オファーメッセージを送信する</button>
            </div>
          </form>
        </div>
      </section>
    `;
  }

  // =========================================================================
  // S14: 契約成立・物件引渡し (オーナー・事業主)
  // =========================================================================
  function renderS14(params) {
    const appId = params?.id || "app-01";
    const state = store.getState();
    const app = state.applications.find(a => a.id === appId) || state.applications[0];
    if (!app) return renderEmptyState('S14', "申し込みが見つかりません", "申し込み一覧から確認してください。", "#s09", "申し込み一覧へ");
    const prop = store.getPropertyById(app.propId) || store.getProperties()[0];
    if (!prop) return renderEmptyState('S14', "物件が見つかりません", "掲載が終了したか、まだ物件が登録されていません。", "#s01", "物件一覧へ");

    return `
      <section class="screen-view s14-view" data-screen="S14">
        ${renderHeaderBanner("S14", "契約成立・物件引渡し記録", "オーナー・事業主", "外部での賃貸借契約締結と物件引渡しの完了をシステムに記録し、開店準備フェーズへ進めます。", [{ label: "申込詳細", hash: `#s10?id=${app.id}` }])}

        <div class="form-stepper-box">
          <div style="background-color:var(--bg-subtle); padding:1rem 1.25rem;  margin-bottom:1.5rem;">
            <div style="font-size:0.875rem; color:var(--text-muted); margin-bottom:0.25rem;">対象物件・出店者</div>
            <h3 style="font-size:1.15rem; font-weight:800; color:var(--text-main); margin-bottom:0.35rem;">${escapeHtml(prop.title)}</h3>
            <div style="font-size:0.88rem; color:var(--primary-800); font-weight:700;">
              出店屋号: ${escapeHtml(app.storeName)} （応募者: ${escapeHtml(app.applicantName)}）
            </div>
          </div>

          <form onsubmit="event.preventDefault(); MachirikuScreens.handleContractComplete('${app.id}');">
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:1rem; margin-bottom:1rem;">
              <div class="form-group">
                <label for="field-31">賃貸借契約締結日 *必須</label>
                <input id="field-31" type="date" name="contractDate" class="form-control" required value="2026-10-20">
              </div>
              <div class="form-group">
                <label for="field-32">鍵・物件引渡し完了日 *必須</label>
                <input id="field-32" type="date" name="handoverDate" class="form-control" required value="2026-10-22">
              </div>
            </div>

            <div style="display:grid; grid-template-columns:1fr 1fr; gap:1rem; margin-bottom:1rem;">
              <div class="form-group">
                <label for="field-33">合意賃料 (月額/円) *必須</label>
                <input id="field-33" type="number" name="agreedRent" class="form-control" required value="${app.targetRent || prop.rent}">
              </div>
              <div class="form-group">
                <label for="field-34">契約種別・期間</label>
                <input id="field-34" type="text" name="contractTerm" class="form-control" value="普通借家契約 2年間（更新可）">
              </div>
            </div>

            <div class="form-group" style="margin-bottom:1.5rem;">
              <label for="field-35">合意特記事項・引渡し条件</label>
              <textarea id="field-35" class="form-control" rows="3">フリーレント1ヶ月適用。内装工事期間は2026年11月10日まで。店舗看板の設置承諾済。</textarea>
            </div>

            <div style="display:flex; justify-content:flex-end; gap:1rem;">
              <button type="button" class="btn-secondary" onclick="MachirikuApp.navigate('s10', { id: '${app.id}' })">戻る</button>
              <button type="submit" class="btn-primary" style="padding:0.75rem 2rem;">
                契約成立を確定し、出店計画公開へ進む 
              </button>
            </div>
          </form>
        </div>
      </section>
    `;
  }

  // =========================================================================
  // S15: 出店計画の作成・公開 (出店事業主)
  // =========================================================================
  function renderS15(params) {
    const state = store.getState();
    const targetPropId = params?.propId || (params?.appId ? store.getApplicationById(params.appId)?.propId : null) || store.getProperties()[0]?.id;
    const prop = store.getPropertyById(targetPropId);
    if (!prop) return renderEmptyState('S15', "物件が見つかりません", "掲載が終了したか、まだ物件が登録されていません。", "#s01", "物件一覧へ");
    const candidateProps = state.properties.filter(p => p.status === "preparing" || p.status === "contracted" || p.status === "opened");
    const activePropsList = candidateProps.length > 0 ? candidateProps : state.properties;

    return `
      <section class="screen-view s15-view" data-screen="S15">
        ${renderHeaderBanner("S15", "出店計画の作成・公開", "出店事業主", "オープン予定日、店名、内装イメージを住民に向けて発信します。公開すると住民のS05進捗画面に反映されます。", [{ label: "出店進捗タイムライン", hash: "#s05" }])}

        <div class="form-stepper-box">
          <form onsubmit="event.preventDefault(); MachirikuScreens.handlePublishPlanSubmit(this, '${prop.id}');">
            <div class="form-group" style="margin-bottom:1rem;">
              <label for="field-36">出店対象物件</label>
              <select id="field-36" name="propId" class="form-select" onchange="MachirikuApp.navigate('s15', { propId: this.value })">
                ${activePropsList.map(p => `
                  <option value="${encodeURIComponent(p.id)}" ${p.id === prop.id ? 'selected' : ''}>${escapeHtml(p.title)} （${escapeHtml(p.address)}）</option>
                `).join("")}
              </select>
            </div>
            <div class="form-group" style="margin-bottom:1rem;">
              <label for="field-37">店舗正式名称 *必須</label>
              <input id="field-37" type="text" name="storeName" class="form-control" required value="${escapeHtml(prop.storePlan?.storeName || '')}">
            </div>
            <div class="form-group" style="margin-bottom:1rem;">
              <label for="field-progress-status">現在の進捗状況（DB: progress_status） *必須</label>
              <select id="field-progress-status" name="progressStatus" class="form-select" required>
                <option value="PREPARING" ${(!prop.storePlan?.progressStatus || prop.storePlan?.progressStatus === 'PREPARING') ? 'selected' : ''}>開店準備中</option>
                <option value="CONSTRUCTION" ${prop.storePlan?.progressStatus === 'CONSTRUCTION' ? 'selected' : ''}>内装・設備工事中</option>
                <option value="DATE_FIXED" ${prop.storePlan?.progressStatus === 'DATE_FIXED' ? 'selected' : ''}>オープン日決定</option>
                <option value="OPENED" ${prop.storePlan?.progressStatus === 'OPENED' ? 'selected' : ''}>開店・オープン</option>
              </select>
            </div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:1rem; margin-bottom:1rem;">
              <div class="form-group">
                <label for="field-38">グランドオープン予定日 *必須</label>
                <input id="field-38" type="text" name="openDate" class="form-control" required value="${prop.storePlan?.openDate || ''}">
              </div>
              <div class="form-group">
                <label for="field-39">出店予定業態</label>
                <input id="field-39" type="text" class="form-control" value="${prop.topDemands[0]?.label || '未集計'}" readonly>
              </div>
            </div>
            <div class="form-group" style="margin-bottom:1.5rem;">
              <label for="field-40">街の住民へのメッセージ・開店コンセプト *必須</label>
              <textarea id="field-40" name="message" class="form-control" rows="4" required placeholder="街の皆様への想いや、お店のこだわりをお書きください。">${prop.storePlan?.message || ''}</textarea>
            </div>
            <div style="display:flex; justify-content:flex-end; gap:1rem;">
              <button type="button" class="btn-secondary" onclick="MachirikuApp.navigate('s05')">キャンセル</button>
              <button type="submit" class="btn-primary" style="padding:0.75rem 2rem;">開店予定を公開する</button>
            </div>
          </form>
        </div>
      </section>
    `;
  }

  // =========================================================================
  // S16: ログイン (全員)
  // =========================================================================
  function renderS16(params = {}) {
    const errorHtml = params && params.errorMessage ? `
      <div style="background:#fee2e2; border:1px solid #f87171; color:#991b1b; padding:0.75rem 1rem; border-radius:var(--radius-md); font-size:0.875rem; margin-bottom:1.25rem;">
        ${escapeHtml(params.errorMessage)}
      </div>
    ` : '';
    const ctx = (typeof window !== 'undefined' && window.__MACHIRIKU_CONTEXT_PATH__ !== undefined)
      ? window.__MACHIRIKU_CONTEXT_PATH__
      : (typeof window !== 'undefined' && window.location && window.location.pathname.startsWith('/machiriku') ? '/machiriku' : '');
    const loginActionUrl = (ctx || '') + '/jp/machiriku/servlet/auth/Login.action';

    return `
      <section class="screen-view s16-view" data-screen="S16">
        <div class="form-stepper-box" style="max-width:540px;">
          <h1 style="font-size:1.35rem; font-weight:800; color:var(--text-main); margin:0 0 1.25rem 0; text-align:center;">ログイン</h1>
          ${errorHtml}
          <div style="margin-top:0.5rem; margin-bottom:1.5rem;">
            <a href="${loginActionUrl}" class="btn-line-login" style="text-decoration:none; display:flex; align-items:center; justify-content:center; gap:0.75rem;">
              <img src="assets/line_icon.svg" alt="LINE" class="line-icon-svg" style="width:24px; height:24px; flex-shrink:0;">
              <span>LINEでログイン</span>
            </a>
            <p style="font-size:0.8125rem; color:var(--text-sub); text-align:center; margin-top:0.75rem; line-height:1.5;">
              LINEの表示名・ユーザーIDと、取得できる場合はメールアドレスを取得し、会員情報の確認に利用します。
            </p>
          </div>

          <div style="text-align:center; margin-top:1.25rem; font-size:0.875rem;">
            アカウントをお持ちでない方は <a href="#s17" style="color:var(--primary-700); font-weight:700;">新規会員登録</a>
          </div>
        </div>
      </section>
    `;
  }

  // =========================================================================
  // S17: 会員登録 (LINEログイン仕様)
  // =========================================================================
  function renderS17() {
    const ctx = (typeof window !== 'undefined' && window.__MACHIRIKU_CONTEXT_PATH__ !== undefined)
      ? window.__MACHIRIKU_CONTEXT_PATH__
      : (typeof window !== 'undefined' && window.location && window.location.pathname.startsWith('/machiriku') ? '/machiriku' : '');
    const registerActionUrl = (ctx || '') + '/jp/machiriku/servlet/auth/Register.action';

    return `
      <section class="screen-view s17-view" data-screen="S17">
        <div class="form-stepper-box" style="max-width:540px;">
          <h1 style="font-size:1.35rem; font-weight:800; color:var(--text-main); margin:0 0 1.25rem 0; text-align:center;">種別別 会員登録</h1>
          <div class="form-group" style="margin-bottom:1.5rem;">
            <label style="font-size:0.9rem; font-weight:800;">利用区分を選択してください *必須</label>
            <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:0.75rem; margin-top:0.5rem;">
              <label class="role-select-card is-selected">
                <input type="radio" name="regRole" value="resident" checked onchange="this.closest('.form-group').querySelectorAll('.role-select-card').forEach(function(c){c.classList.toggle('is-selected', c.querySelector('input').checked)})">
                <div class="role-card-title" style="font-weight:700; margin-top:0.3rem;">地域住民</div>
              </label>
              <label class="role-select-card">
                <input type="radio" name="regRole" value="business" onchange="this.closest('.form-group').querySelectorAll('.role-select-card').forEach(function(c){c.classList.toggle('is-selected', c.querySelector('input').checked)})">
                <div class="role-card-title" style="font-weight:700; margin-top:0.3rem;">出店事業主</div>
              </label>
              <label class="role-select-card">
                <input type="radio" name="regRole" value="owner" onchange="this.closest('.form-group').querySelectorAll('.role-select-card').forEach(function(c){c.classList.toggle('is-selected', c.querySelector('input').checked)})">
                <div class="role-card-title" style="font-weight:700; margin-top:0.3rem;">物件オーナー</div>
              </label>
            </div>
          </div>

          <div style="margin-top:1.5rem;">
            <a href="${registerActionUrl}" class="btn-line-login" style="text-decoration:none; display:flex; align-items:center; justify-content:center; gap:0.75rem;">
              <img src="assets/line_icon.svg" alt="LINE" class="line-icon-svg" style="width:24px; height:24px; flex-shrink:0;">
              <span>LINEで登録・ログイン</span>
            </a>
            <p style="font-size:0.8125rem; color:var(--text-sub); text-align:center; margin-top:0.75rem; line-height:1.5;">
              LINEアカウントを使って簡単・安全に登録・ログインできます。<br>
              <span style="font-size:0.75rem; color:var(--text-muted);">※利用規約・プライバシーポリシーに同意の上、ログインへお進みください。</span>
            </p>
          </div>
        </div>
      </section>
    `;
  }

  // =========================================================================
  // S18: プロフィール・基本情報設定 (全員)
  // =========================================================================
  let s18GoogleMap = null;
  let s18Marker = null;
  let s18WorkGoogleMap = null;
  let s18WorkMarker = null;

  function renderS18LogoutSection(isOnboarding) {
    if (isOnboarding) {
      return `
        <div style="margin-top:1.5rem; text-align:center;">
          <button type="button" onclick="MachirikuScreens.handleLogout(true)" style="background:none; border:none; color:var(--text-sub); font-size:0.875rem; text-decoration:underline; cursor:pointer; padding:0.4rem 0.8rem;">
            登録を中断してログアウト
          </button>
        </div>
      `;
    }
    return `
      <div style="margin-top:2.5rem; padding-top:1.5rem; border-top:1px solid var(--border-color); text-align:center;">
        <button type="button" class="btn-outline" onclick="MachirikuScreens.handleLogout(false)" style="color:var(--danger-text, #c92a2a); border-color:var(--danger-border, #ffc9c9); background:var(--danger-bg-subtle, #fff5f5); width:100%; max-width:280px; min-height:44px; font-weight:700; font-size:0.95rem; border-radius:var(--radius-md); cursor:pointer; display:inline-flex; align-items:center; justify-content:center; gap:0.5rem; margin:0 auto; box-sizing:border-box;">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
            <polyline points="16 17 21 12 16 7"></polyline>
            <line x1="21" y1="12" x2="9" y2="12"></line>
          </svg>
          <span>ログアウト</span>
        </button>
      </div>
    `;
  }

  function renderS18Business(params, user, sessionData, displayName, email, activeRoleLabel, isOnboarding, emailNotify) {
    const bizCategories = [
      'カフェ・喫茶', '居酒屋・バー', 'ラーメン・麺類', 'レストラン・軽食',
      'テイクアウト・総菜', '小売・物販', '雑貨・書店', '美容室・理容',
      'ネイル・サロン', 'フィットネス', 'コワーキング', 'その他'
    ];
    const defaultPreferred = user.preferredIndustries || ['カフェ・喫茶'];
    const currentArea = user.preferredArea || '';

    const empCount = (user.employeeCount !== undefined && user.employeeCount !== null) ? user.employeeCount : 1;
    const mgmtExp = user.managementExperience || 'なし';
    const indExp = user.industryExperience || '1〜3年未満';
    const qualifications = user.qualifications || [];
    const qList = ['食品衛生責任者', '防火管理者', '調理師免許', '美容師・理容師免許', '宅地建物取引士', 'その他資格・許認可'];

    return `
      <section class="screen-view s18-view s18-business-view" data-screen="S18">
        ${renderHeaderBanner(
          "S18",
          isOnboarding ? "アカウントの初期設定" : "プロフィール・基本情報設定",
          isOnboarding ? activeRoleLabel : "共通",
          isOnboarding
            ? "LINEアカウントから情報を取得しました。事業者名や出店希望条件を入力してマチリクを始めましょう。"
            : "事業者情報、出店希望業種、希望エリア、保有資格などの基本情報を編集できます。"
        )}

        <div class="form-stepper-box" style="max-width: 680px;">
          ${isOnboarding ? `
            <div class="onboarding-welcome-card" style="background: var(--bg-subtle); border: 1.5px solid var(--border-color); border-radius: var(--radius-lg); padding: var(--space-3) var(--space-4); margin-bottom: var(--space-4);">
              <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.4rem;">
                <div style="display:flex; align-items:center; gap:0.6rem;">
                  <span style="display:inline-flex; align-items:center; justify-content:center; width:28px; height:28px; background:var(--line-green); color:var(--text-inverse); border-radius:var(--radius-full); flex-shrink:0;">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                  </span>
                  <strong style="font-size:1.02rem; color:var(--text-main);">LINEログインが完了しました</strong>
                </div>
                <span style="display:inline-flex; align-items:center; gap:0.35rem; padding:0.25rem 0.65rem; background:var(--line-green); color:var(--text-inverse); font-size:0.8125rem; font-weight:800; border-radius:var(--radius-full); letter-spacing:0.02em;">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                  <span>アカウント区分: ${escapeHtml(activeRoleLabel)}</span>
                </span>
              </div>
            </div>
          ` : ''}

          <form id="s18-biz-form" onsubmit="MachirikuScreens.handleS18BusinessProfileSubmit(event, this); return false;">
            <!-- 事業者名 / 屋号 -->
            <div class="form-group" style="margin-bottom:1.25rem;">
              <label for="s18-biz-name" style="font-weight:700; font-size:0.9rem; color:var(--text-main); display:block; margin-bottom:0.35rem;">
                事業者名 / 屋号 <span style="color:var(--danger-text); font-size:0.8rem;">*必須</span>
              </label>
              <input id="s18-biz-name" name="businessName" type="text" class="form-control" value="${escapeHtml(user.businessName || user.brand || user.company || sessionData?.businessName || '')}" required placeholder="例: 宇都宮カフェ Lab">
              <span style="font-size:0.75rem; color:var(--text-sub); display:block; margin-top:0.25rem;">※店舗名、屋号、法人名などをご入力ください。</span>
            </div>

            <!-- 代表者名 -->
            <div class="form-group" style="margin-bottom:1.25rem;">
              <label for="s18-rep-name" style="font-weight:700; font-size:0.9rem; color:var(--text-main); display:block; margin-bottom:0.35rem;">
                代表者名 <span style="color:var(--danger-text); font-size:0.8rem;">*必須</span>
              </label>
              <input id="s18-rep-name" name="representativeName" type="text" class="form-control" value="${escapeHtml(displayName)}" required placeholder="例: 佐藤 健一" oninput="const h = document.getElementById('header-user-name'); if(h && this.value.trim()) { h.textContent = this.value.trim(); if(window.MachirikuHeaderTicker) window.MachirikuHeaderTicker.update(); }">
              <span style="font-size:0.75rem; color:var(--text-sub); display:block; margin-top:0.25rem;">※LINEの表示名が初期設定されています。自由に編集できます。</span>
            </div>

            <!-- メールアドレス -->
            <div class="form-group" style="margin-bottom:1.25rem;">
              <label for="s18-biz-email" style="font-weight:700; font-size:0.9rem; color:var(--text-main); display:block; margin-bottom:0.35rem;">
                メールアドレス <span style="font-size:0.78rem; color:var(--text-sub);">(変更可能)</span>
              </label>
              <input id="s18-biz-email" name="email" type="email" class="form-control" value="${escapeHtml(email)}" placeholder="example@domain.com">
              <span style="font-size:0.75rem; color:var(--text-sub); display:block; margin-top:0.25rem;">※LINE認証で取得したメールアドレスが反映されています。</span>
            </div>

            <!-- 連絡先電話番号 -->
            <div class="form-group" style="margin-bottom:1.25rem;">
              <label for="s18-biz-phone" style="font-weight:700; font-size:0.9rem; color:var(--text-main); display:block; margin-bottom:0.35rem;">
                連絡先電話番号 <span style="color:var(--danger-text); font-size:0.8rem;">*必須</span>
              </label>
              <input id="s18-biz-phone" name="phone" type="tel" class="form-control" value="${escapeHtml(user.phone || sessionData?.phone || '')}" required placeholder="例: 09012345678 (ハイフンなし)">
              <span style="font-size:0.75rem; color:var(--text-sub); display:block; margin-top:0.25rem;">※出店応募や物件オーナーとの連絡・確認用に使用されます。</span>
            </div>

            <!-- 出店希望業種・ジャンル (複数選択可) -->
            <div class="form-group" style="margin-bottom:1.25rem;">
              <label style="font-weight:700; font-size:0.9rem; color:var(--text-main); display:block; margin-bottom:0.4rem;">
                出店希望業種・ジャンル <span style="color:var(--danger-text); font-size:0.8rem;">*必須 (複数選択可)</span>
              </label>
              <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(130px, 1fr)); gap:0.4rem;">
                ${bizCategories.map((cat) => `
                  <label style="display:flex; align-items:center; gap:0.4rem; padding:0.5rem 0.65rem; border:1px solid var(--border-color); border-radius:var(--radius-md); background:var(--bg-card); cursor:pointer; font-size:0.84rem;">
                    <input type="checkbox" name="preferredIndustry" value="${cat}" ${defaultPreferred.includes(cat) ? 'checked' : ''} style="cursor:pointer; margin:0;">
                    <span>${cat}</span>
                  </label>
                `).join('')}
              </div>
            </div>

            <!-- 出店希望地域 (エリア - 地図なぞり範囲指定 / 選択) -->
            <div class="form-group" style="margin-bottom:1.5rem; background:var(--bg-subtle); padding:var(--space-4); border-radius:var(--radius-lg); border:1px solid var(--border-color);">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.65rem; flex-wrap:wrap; gap:0.5rem;">
                <label for="s18-biz-area" style="font-weight:800; font-size:0.95rem; color:var(--text-main);">
                  出店希望エリア <span style="color:var(--danger-text); font-size:0.8rem;">*必須 (マップ上でなぞって指定可)</span>
                </label>
                <div style="display:flex; align-items:center; gap:0.35rem;">
                  <button type="button" id="s18-draw-btn-draw" class="btn-outline btn-sm is-active" onclick="MachirikuScreens.setBizMapMode('draw')" style="font-size:0.8rem; padding:0.3rem 0.65rem; border-radius:var(--radius-full); display:inline-flex; align-items:center; gap:0.3rem; background:var(--primary-700); color:var(--bg-card); font-weight:700; cursor:pointer;">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/><path d="M2 2l7.586 7.586"/></svg>
                    <span>なぞる</span>
                  </button>
                  <button type="button" id="s18-draw-btn-pan" class="btn-outline btn-sm" onclick="MachirikuScreens.setBizMapMode('pan')" style="font-size:0.8rem; padding:0.3rem 0.65rem; border-radius:var(--radius-full); display:inline-flex; align-items:center; gap:0.3rem; background:var(--bg-card); color:var(--text-main); cursor:pointer;">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 14 14"/></svg>
                    <span>地図移動</span>
                  </button>
                  <button type="button" class="btn-outline btn-sm" onclick="MachirikuScreens.clearBizDraw()" style="font-size:0.8rem; padding:0.3rem 0.65rem; border-radius:var(--radius-full); display:inline-flex; align-items:center; gap:0.25rem; background:var(--bg-card); cursor:pointer;">
                    <span>やり直す</span>
                  </button>
                </div>
              </div>

              <!-- 地図コンテナ -->
              <div id="s18-biz-map-wrap" style="position:relative; width:100%; height:270px; border-radius:var(--radius-md); border:1.5px solid var(--border-color); background-color:var(--bg-subtle); overflow:hidden; touch-action:none;">
                <div id="s18-biz-map-picker" class="s18-map-picker" style="width:100%; height:100%;"></div>
                <div id="s18-biz-draw-surface" style="position:absolute; top:0; left:0; width:100%; height:100%; z-index:5; cursor:crosshair; touch-action:none;"></div>
                <canvas id="s18-biz-draw-canvas" style="position:absolute; top:0; left:0; width:100%; height:100%; pointer-events:none; z-index:6;"></canvas>
                <div id="s18-biz-draw-hint" style="position:absolute; top:8px; left:8px; background:rgba(0,0,0,0.65); color:var(--text-inverse); font-size:0.75rem; font-weight:700; padding:0.25rem 0.6rem; border-radius:var(--radius-md); pointer-events:none; z-index:10;">
                  なぞるモード: 指やマウスで囲んで指定
                </div>
              </div>

              <div style="margin-top:0.75rem;">
                <label for="s18-biz-area" style="font-size:0.8rem; font-weight:700; color:var(--text-sub); display:block; margin-bottom:0.25rem;">
                  出店希望エリア名 (地図をなぞると自動入力・手動修正可):
                </label>
                <input id="s18-biz-area" name="preferredArea" type="text" class="form-control" value="${escapeHtml(currentArea)}" required placeholder="地図上を指やマウスで囲むと自動入力されます（手入力も可能）" style="width:100%;">
                <input id="s18-biz-area-points" name="preferredAreaPoints" type="hidden" value="">
                <div id="s18-biz-map-status" style="font-size:0.75rem; color:var(--primary-700); margin-top:0.35rem; font-weight:600;">
                  ${currentArea ? `✓ 選択中: ${escapeHtml(currentArea)}` : '※地図上をなぞるか、直接エリア名を入力してください'}
                </div>
              </div>
            </div>

            <!-- 従業員数 -->
            <div class="form-group" style="margin-bottom:1.25rem;">
              <label for="s18-biz-employees" style="font-weight:700; font-size:0.9rem; color:var(--text-main); display:block; margin-bottom:0.35rem;">
                従業員数 (予定含む) <span style="color:var(--danger-text); font-size:0.8rem;">*必須</span>
              </label>
              <input id="s18-biz-employees" name="employeeCount" type="number" min="0" class="form-control" value="${empCount}" required placeholder="例: 1">
              <span style="font-size:0.75rem; color:var(--text-sub); display:block; margin-top:0.25rem;">※ご自身のみ・初出店の場合は「1」または「0」と入力してください。</span>
            </div>

            <!-- 店舗経営の経験 -->
            <div class="form-group" style="margin-bottom:1.25rem;">
              <label style="font-weight:700; font-size:0.9rem; color:var(--text-main); display:block; margin-bottom:0.4rem;">
                店舗経営の経験 <span style="color:var(--text-muted); font-size:0.8rem;">(任意)</span>
              </label>
              <div style="display:flex; flex-wrap:wrap; gap:0.5rem;">
                <label style="display:inline-flex; align-items:center; gap:0.4rem; padding:0.45rem 0.85rem; border:1px solid var(--border-color); border-radius:var(--radius-md); background:var(--bg-card); cursor:pointer; font-size:0.875rem;">
                  <input type="radio" name="mgmtExperience" value="あり" ${mgmtExp === 'あり' ? 'checked' : ''} style="cursor:pointer;">
                  <span>あり (現在経営中 / 過去に経営経験あり)</span>
                </label>
                <label style="display:inline-flex; align-items:center; gap:0.4rem; padding:0.45rem 0.85rem; border:1px solid var(--border-color); border-radius:var(--radius-md); background:var(--bg-card); cursor:pointer; font-size:0.875rem;">
                  <input type="radio" name="mgmtExperience" value="なし" ${mgmtExp === 'なし' ? 'checked' : ''} style="cursor:pointer;">
                  <span>なし (新規開業・初出店)</span>
                </label>
              </div>
            </div>

            <!-- 業界での勤務経験 -->
            <div class="form-group" style="margin-bottom:1.25rem;">
              <label style="font-weight:700; font-size:0.9rem; color:var(--text-main); display:block; margin-bottom:0.4rem;">
                業界での勤務経験 <span style="color:var(--text-muted); font-size:0.8rem;">(任意)</span>
              </label>
              <div style="display:flex; flex-wrap:wrap; gap:0.5rem;">
                ${['未経験', '1〜3年未満', '3〜5年未満', '5年以上'].map((exp) => `
                  <label style="display:inline-flex; align-items:center; gap:0.4rem; padding:0.45rem 0.85rem; border:1px solid var(--border-color); border-radius:var(--radius-md); background:var(--bg-card); cursor:pointer; font-size:0.875rem;">
                    <input type="radio" name="industryExperience" value="${exp}" ${indExp === exp ? 'checked' : ''} style="cursor:pointer;">
                    <span>${exp}</span>
                  </label>
                `).join('')}
              </div>
            </div>

            <!-- 保有資格・許認可 -->
            <div class="form-group" style="margin-bottom:1.5rem;">
              <label style="font-weight:700; font-size:0.9rem; color:var(--text-main); display:block; margin-bottom:0.4rem;">
                保有資格・許認可 <span style="color:var(--text-muted); font-size:0.8rem;">(任意・複数選択可)</span>
              </label>
              <div style="display:flex; flex-wrap:wrap; gap:0.5rem;">
                ${qList.map((q) => `
                  <label style="display:inline-flex; align-items:center; gap:0.4rem; padding:0.45rem 0.75rem; border:1px solid var(--border-color); border-radius:var(--radius-md); background:var(--bg-card); cursor:pointer; font-size:0.84rem;">
                    <input type="checkbox" name="qualification" value="${q}" ${qualifications.includes(q) ? 'checked' : ''} style="cursor:pointer; margin:0;">
                    <span>${q}</span>
                  </label>
                `).join('')}
              </div>
              <span style="font-size:0.75rem; color:var(--text-sub); display:block; margin-top:0.35rem;">※出店応募時に必要な資格情報を事前に登録しておくことで、スムーズに応募手続きを行えます。</span>
            </div>

            <!-- 新着店舗・オファー情報のメール受信設定 -->
            <label style="display:flex; align-items:center; gap:0.65rem; cursor:pointer; font-size:0.875rem; color:var(--text-main); font-weight:600; line-height:1.45; margin-top:1.5rem; padding:0.75rem 1rem; background:var(--bg-subtle); border-radius:var(--radius-md); border:1px solid var(--border-color); box-sizing:border-box; min-height:48px;">
              <input type="checkbox" id="s18-biz-email-notify" name="emailNotify" ${emailNotify ? 'checked' : ''} style="cursor:pointer; width:18px; height:18px; margin:0; flex-shrink:0;">
              <span>希望条件に合う新着空き店舗や物件オーナーからのオファー通知をメールで受け取る</span>
            </label>

            <!-- 送信ボタン -->
            <div style="margin-top:1.5rem;">
              <button type="submit" class="btn-primary" style="width:100%; min-height:48px; font-size:1.05rem; font-weight:800; display:flex; align-items:center; justify-content:center; gap:0.5rem; box-shadow:var(--shadow-floating); cursor:pointer;">
                <span>${isOnboarding ? '登録を完了してマチリクを始める' : 'プロフィールを更新する'}</span>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 18 15 12 9 6"/></svg>
              </button>
            </div>
          </form>
          ${renderS18LogoutSection(isOnboarding)}
        </div>
      </section>
    `;
  }

  function renderS18Owner(params, user, sessionData, displayName, email, activeRoleLabel, isOnboarding, emailNotify) {
    const ownerCategories = [
      '飲食', '小売', '美容・健康', '教育・仕事', '趣味・娯楽', '生活サービス', '医療・福祉'
    ];
    const defaultPreferred = isOnboarding ? [] : (user.preferredIndustries || []);
    const company = isOnboarding ? '' : (user.company || '');

    return `
      <section class="screen-view s18-view s18-owner-view" data-screen="S18">
        ${renderHeaderBanner(
          "S18",
          isOnboarding ? "アカウントの初期設定" : "プロフィール・基本情報設定",
          isOnboarding ? activeRoleLabel : "共通",
          isOnboarding
            ? "LINEアカウントから情報を取得しました。オーナー情報や誘致したい希望業種を入力してマチリクを始めましょう。"
            : "オーナー情報、屋号・管理名、誘致希望業種などの基本情報を編集できます。"
        )}

        <div class="form-stepper-box" style="max-width: 680px;">
          ${isOnboarding ? `
            <div class="onboarding-welcome-card" style="background: var(--bg-subtle); border: 1.5px solid var(--border-color); border-radius: var(--radius-lg); padding: var(--space-3) var(--space-4); margin-bottom: var(--space-4);">
              <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.4rem;">
                <div style="display:flex; align-items:center; gap:0.6rem;">
                  <span style="display:inline-flex; align-items:center; justify-content:center; width:28px; height:28px; background:var(--line-green); color:var(--text-inverse); border-radius:var(--radius-full); flex-shrink:0;">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                  </span>
                  <strong style="font-size:1.02rem; color:var(--text-main);">LINEログインが完了しました</strong>
                </div>
                <span style="display:inline-flex; align-items:center; gap:0.35rem; padding:0.25rem 0.65rem; background:var(--line-green); color:var(--text-inverse); font-size:0.8125rem; font-weight:800; border-radius:var(--radius-full); letter-spacing:0.02em;">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                  <span>アカウント区分: ${escapeHtml(activeRoleLabel)}</span>
                </span>
              </div>
            </div>
          ` : ''}

          <form id="s18-owner-form" onsubmit="MachirikuScreens.handleS18OwnerProfileSubmit(event, this); return false;">
            <!-- オーナー氏名 / 代表者名 -->
            <div class="form-group" style="margin-bottom:1.25rem;">
              <label for="s18-owner-name" style="font-weight:700; font-size:0.9rem; color:var(--text-main); display:block; margin-bottom:0.35rem;">
                オーナー氏名 / 代表者名 <span style="color:var(--danger-text); font-size:0.8rem;">*必須</span>
              </label>
              <input id="s18-owner-name" name="representativeName" type="text" class="form-control" value="${escapeHtml(displayName)}" required placeholder="例: 佐藤 武雄" oninput="const h = document.getElementById('header-user-name'); if(h && this.value.trim()) { h.textContent = this.value.trim(); if(window.MachirikuHeaderTicker) window.MachirikuHeaderTicker.update(); }">
              <span style="font-size:0.75rem; color:var(--text-sub); display:block; margin-top:0.25rem;">※LINEの表示名が初期設定されています。本名や代表者名にご変更いただけます。</span>
            </div>

            <!-- 屋号・法人名 / 管理名 -->
            <div class="form-group" style="margin-bottom:1.25rem;">
              <label for="s18-owner-company" style="font-weight:700; font-size:0.9rem; color:var(--text-main); display:block; margin-bottom:0.35rem;">
                屋号・法人名 / 管理名 <span style="font-size:0.78rem; color:var(--text-sub);">(任意)</span>
              </label>
              <input id="s18-owner-company" name="company" type="text" class="form-control" value="${escapeHtml(user.company || company || '')}" placeholder="例: 佐藤不動産管理、宇都宮商事(株) など">
              <span style="font-size:0.75rem; color:var(--text-sub); display:block; margin-top:0.25rem;">※屋号や法人名、物件の管理名義などをお持ちの場合はご入力ください（空欄でも可）。</span>
            </div>

            <!-- 連絡先電話番号 -->
            <div class="form-group" style="margin-bottom:1.25rem;">
              <label for="s18-owner-phone" style="font-weight:700; font-size:0.9rem; color:var(--text-main); display:block; margin-bottom:0.35rem;">
                連絡先電話番号 <span style="color:var(--danger-text); font-size:0.8rem;">*必須</span>
              </label>
              <input id="s18-owner-phone" name="phone" type="tel" class="form-control" value="${escapeHtml(user.phone || sessionData?.phone || '')}" required placeholder="例: 09012345678 (ハイフンなし)">
              <span style="font-size:0.75rem; color:var(--text-sub); display:block; margin-top:0.25rem;">※出店希望者との連絡、物件問い合わせや運営確認用に使用されます。</span>
            </div>

            <!-- メールアドレス -->
            <div class="form-group" style="margin-bottom:1.25rem;">
              <label for="s18-owner-email" style="font-weight:700; font-size:0.9rem; color:var(--text-main); display:block; margin-bottom:0.35rem;">
                メールアドレス <span style="font-size:0.78rem; color:var(--text-sub);">(変更可能)</span>
              </label>
              <input id="s18-owner-email" name="email" type="email" class="form-control" value="${escapeHtml(email)}" placeholder="example@domain.com">
              <span style="font-size:0.75rem; color:var(--text-sub); display:block; margin-top:0.25rem;">※LINE認証で取得したメールアドレスが反映されています。</span>
            </div>

            <!-- 貸したい業種・誘致希望ジャンル (複数選択可) -->
            <div class="form-group" style="margin-bottom:1.25rem;">
              <label style="font-weight:700; font-size:0.9rem; color:var(--text-main); display:block; margin-bottom:0.4rem;">
                貸したい業種・誘致希望ジャンル <span style="color:var(--danger-text); font-size:0.8rem;">*必須 (複数選択可)</span>
              </label>
              <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(130px, 1fr)); gap:0.4rem;">
                ${ownerCategories.map((cat) => `
                  <label style="display:flex; align-items:center; gap:0.4rem; padding:0.5rem 0.65rem; border:1px solid var(--border-color); border-radius:var(--radius-md); background:var(--bg-card); cursor:pointer; font-size:0.84rem;">
                    <input type="checkbox" name="preferredIndustry" value="${cat}" ${defaultPreferred.includes(cat) ? 'checked' : ''} style="cursor:pointer; margin:0;">
                    <span>${cat}</span>
                  </label>
                `).join('')}
              </div>
              <span style="font-size:0.75rem; color:var(--text-sub); display:block; margin-top:0.35rem;">※所有物件や空き区画に誘致したい希望ジャンルを選択してください（需要マッチングやオファー時に活用されます）。</span>
            </div>

            <!-- 出店応募通知のメール受信設定 -->
            <label style="display:flex; align-items:center; gap:0.65rem; cursor:pointer; font-size:0.875rem; color:var(--text-main); font-weight:600; line-height:1.45; margin-top:1.5rem; padding:0.75rem 1rem; background:var(--bg-subtle); border-radius:var(--radius-md); border:1px solid var(--border-color); box-sizing:border-box; min-height:48px;">
              <input type="checkbox" id="s18-owner-email-notify" name="emailNotify" ${emailNotify ? 'checked' : ''} style="cursor:pointer; width:18px; height:18px; margin:0; flex-shrink:0;">
              <span>所有物件への出店応募や事業主からの問い合わせ通知をメールで受け取る</span>
            </label>

            <!-- 送信ボタン -->
            <div style="margin-top:1.5rem;">
              <button type="submit" class="btn-primary" style="width:100%; min-height:48px; font-size:1.05rem; font-weight:800; display:flex; align-items:center; justify-content:center; gap:0.5rem; box-shadow:var(--shadow-floating); cursor:pointer;">
                <span>${isOnboarding ? '登録を完了してマチリクを始める' : 'プロフィールを更新する'}</span>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 18 15 12 9 6"/></svg>
              </button>
            </div>
          </form>
          ${renderS18LogoutSection(isOnboarding)}
        </div>
      </section>
    `;
  }

  // ==========================================
  // S18: 地域住民向け「欲しい店舗・施設ジャンル」タブ＆ピル選択状態・ヘルパー
  // ==========================================
  const RESIDENT_TAXONOMY_FALLBACK = [
    {
      id: "C01", name: "飲食",
      subcategories: [
        { id: "I0101", name: "カフェ・喫茶店" },
        { id: "I0102", name: "レストラン" },
        { id: "I0103", name: "ラーメン・麺類" },
        { id: "I0104", name: "定食・食堂" },
        { id: "I0105", name: "居酒屋・バー" },
        { id: "I0106", name: "弁当・テイクアウト" },
        { id: "I0107", name: "パン屋・ベーカリー" }
      ]
    },
    {
      id: "C02", name: "小売",
      subcategories: [
        { id: "I0201", name: "コンビニ・小型スーパー" },
        { id: "I0202", name: "食料品・生鮮店" },
        { id: "I0203", name: "雑貨・生活用品店" },
        { id: "I0204", name: "衣料品・セレクトショップ" },
        { id: "I0205", name: "書店・文具店" },
        { id: "I0206", name: "花屋・フラワーショップ" }
      ]
    },
    {
      id: "C03", name: "美容・健康",
      subcategories: [
        { id: "I0301", name: "美容室・ヘアサロン" },
        { id: "I0302", name: "理容室・バーバー" },
        { id: "I0303", name: "ネイル・エステサロン" },
        { id: "I0304", name: "ジム・フィットネススタジオ" }
      ]
    },
    {
      id: "C04", name: "教育・仕事",
      subcategories: [
        { id: "I0401", name: "学習塾・スクール" },
        { id: "I0402", name: "コワーキングスペース" }
      ]
    },
    {
      id: "C05", name: "趣味・娯楽",
      subcategories: [
        { id: "I0501", name: "ゲーム・ホビーショップ" },
        { id: "I0502", name: "娯楽施設" },
        { id: "I0503", name: "文化・体験教室" }
      ]
    },
    {
      id: "C06", name: "生活サービス",
      subcategories: [
        { id: "I0601", name: "クリーニング店" },
        { id: "I0602", name: "修理サービス" },
        { id: "I0603", name: "ペット関連店舗" }
      ]
    },
    {
      id: "C07", name: "医療・福祉",
      subcategories: [
        { id: "I0701", name: "クリニック" },
        { id: "I0702", name: "福祉・介護サービス" }
      ]
    }
  ];

  let residentActiveCatId = 'C01';
  let residentSelectedIndustries = new Set();

  function getResidentTaxonomy() {
    if (typeof window !== 'undefined' && window.MACHIRIKU_DATA && Array.isArray(window.MACHIRIKU_DATA.CATEGORIES)) {
      return window.MACHIRIKU_DATA.CATEGORIES.map(cat => ({
        id: cat.id,
        name: cat.name,
        subcategories: (cat.subcategories || []).map(s => ({
          id: s.id,
          name: s.name
        }))
      }));
    }
    return RESIDENT_TAXONOMY_FALLBACK;
  }

  function renderResidentCatTabsHtml() {
    const taxonomy = getResidentTaxonomy();
    return taxonomy.map(cat => {
      const isActive = (cat.id === residentActiveCatId);
      const count = cat.subcategories.filter(s => residentSelectedIndustries.has(s.id) || residentSelectedIndustries.has(s.name)).length;
      return `
        <button type="button" class="resident-cat-tab-btn ${isActive ? 'is-active' : ''}" onclick="MachirikuScreens.switchResidentCatTab('${cat.id}')">
          <span>${cat.name}</span>
          ${count > 0 ? `<span class="resident-cat-tab-badge">${count}</span>` : ''}
        </button>
      `;
    }).join('');
  }

  function renderResidentSubcatPillsHtml(catId) {
    const taxonomy = getResidentTaxonomy();
    const cat = taxonomy.find(c => c.id === catId) || taxonomy[0];
    const allSelected = cat.subcategories.length > 0 && cat.subcategories.every(s => residentSelectedIndustries.has(s.id) || residentSelectedIndustries.has(s.name));

    // 2枚目画像の一番最初: 「すべて選択」ボタン
    const selectAllBtnHtml = `
      <button type="button" class="resident-ind-pill resident-ind-pill-all ${allSelected ? 'is-selected' : ''}" onclick="MachirikuScreens.toggleAllResidentCatIndustries('${cat.id}')">
        <span class="resident-ind-pill-icon">${allSelected ? '✓' : '+'}</span>
        <span>${allSelected ? 'すべて選択中' : 'すべて選択'}</span>
      </button>
    `;

    const pillsHtml = cat.subcategories.map(sub => {
      const isSelected = residentSelectedIndustries.has(sub.id) || residentSelectedIndustries.has(sub.name);
      return `
        <button type="button" class="resident-ind-pill ${isSelected ? 'is-selected' : ''}" onclick="MachirikuScreens.toggleResidentIndustry('${sub.id}')">
          <span class="resident-ind-pill-icon">${isSelected ? '✓' : '+'}</span>
          <span>${sub.name}</span>
        </button>
      `;
    }).join('');

    return selectAllBtnHtml + pillsHtml;
  }

  function toggleAllResidentCatIndustries(catId) {
    const taxonomy = getResidentTaxonomy();
    const cat = taxonomy.find(c => c.id === catId) || taxonomy[0];
    const allSubs = cat.subcategories;
    const allSelected = allSubs.length > 0 && allSubs.every(s => residentSelectedIndustries.has(s.id) || residentSelectedIndustries.has(s.name));

    if (allSelected) {
      allSubs.forEach(s => {
        residentSelectedIndustries.delete(s.id);
        residentSelectedIndustries.delete(s.name);
      });
    } else {
      allSubs.forEach(s => {
        residentSelectedIndustries.add(s.id);
      });
    }
    syncResidentIndustryUI();
  }

  function renderResidentSelectedTagsHtml() {
    const taxonomy = getResidentTaxonomy();
    const allSubs = [];
    taxonomy.forEach(c => {
      c.subcategories.forEach(s => {
        if (residentSelectedIndustries.has(s.id) || residentSelectedIndustries.has(s.name)) {
          allSubs.push({ ...s, catName: c.name });
        }
      });
    });

    if (allSubs.length === 0) {
      return `<span style="font-size:0.75rem; color:var(--text-muted); padding:0.05rem 0.2rem;">※下のタブからジャンルを選んでください（複数選択可）</span>`;
    }

    const tagsHtml = allSubs.map(s => `
      <span class="resident-selected-tag">
        <span>${s.name}</span>
        <button type="button" class="resident-selected-tag-del" onclick="MachirikuScreens.removeResidentIndustry('${s.id}')" title="${s.name}を解除">×</button>
      </span>
    `).join('');

    return `
      <div style="display:flex; flex-wrap:wrap; gap:0.3rem 0.4rem; align-items:center; width:100%;">
        ${tagsHtml}
        <button type="button" class="resident-clear-all-btn" onclick="MachirikuScreens.clearAllResidentIndustries()">
          すべて解除
        </button>
      </div>
    `;
  }

  function syncResidentIndustryUI() {
    if (typeof document === 'undefined') return;
    const countEl = document.getElementById('s18-resident-ind-count');
    if (countEl) countEl.textContent = `選択中: ${residentSelectedIndustries.size}件`;

    const tagsEl = document.getElementById('s18-resident-selected-tags');
    if (tagsEl) tagsEl.innerHTML = renderResidentSelectedTagsHtml();

    const tabsEl = document.getElementById('s18-resident-cat-tabs');
    if (tabsEl) tabsEl.innerHTML = renderResidentCatTabsHtml();

    const panelEl = document.getElementById('s18-resident-subcat-panel');
    if (panelEl) panelEl.innerHTML = renderResidentSubcatPillsHtml(residentActiveCatId);

    const hiddenInput = document.getElementById('s18-preferred-industries');
    if (hiddenInput) {
      hiddenInput.value = JSON.stringify(Array.from(residentSelectedIndustries));
    }
  }

  function switchResidentCatTab(catId) {
    residentActiveCatId = catId;
    if (typeof document !== 'undefined') {
      const tabsEl = document.getElementById('s18-resident-cat-tabs');
      if (tabsEl) tabsEl.innerHTML = renderResidentCatTabsHtml();
      const panelEl = document.getElementById('s18-resident-subcat-panel');
      if (panelEl) panelEl.innerHTML = renderResidentSubcatPillsHtml(catId);
    }
  }

  function toggleResidentIndustry(subId) {
    if (residentSelectedIndustries.has(subId)) {
      residentSelectedIndustries.delete(subId);
    } else {
      residentSelectedIndustries.add(subId);
    }
    syncResidentIndustryUI();
  }

  function removeResidentIndustry(subId) {
    residentSelectedIndustries.delete(subId);
    const taxonomy = getResidentTaxonomy();
    for (const cat of taxonomy) {
      const match = cat.subcategories.find(s => s.id === subId);
      if (match) {
        residentSelectedIndustries.delete(match.name);
      }
    }
    syncResidentIndustryUI();
  }

  function clearAllResidentIndustries() {
    residentSelectedIndustries.clear();
    syncResidentIndustryUI();
  }

  function renderS18(params = {}) {
    s18GoogleMap = null;
    s18Marker = null;
    s18WorkGoogleMap = null;
    s18WorkMarker = null;
    const state = store.getState();
    const user = state.currentUser || {};

    let sessionData = null;
    try {
      if (typeof window !== 'undefined' && window.sessionStorage) {
        const raw = window.sessionStorage.getItem('machiriku_onboarding');
        if (raw) sessionData = JSON.parse(raw);
      }
    } catch (_) {}

    const isOnboarding = Boolean(
      (params && (params.onboarding === '1' || params.onboarding === true || params.onboarding === 'true')) ||
      (sessionData && sessionData.role)
    );

    const realUserDisplayName = (user.name && user.name !== '田中 一郎' && user.name !== 'LINEユーザー') ? user.name : (user.displayName || '');
    const displayName = params?.displayName || sessionData?.name || realUserDisplayName || user.name || 'LINEユーザー';
    const email = user.email || (params?.email !== undefined ? params.email : (sessionData?.email || ''));
    const ageGroup = user.ageGroup || sessionData?.ageGroup || '';
    const gender = user.gender || sessionData?.gender || '';
    const industry = user.industry || sessionData?.industry || '';
    const savedPref = user.preferredIndustries || sessionData?.preferredIndustries || [];
    residentSelectedIndustries = new Set(Array.isArray(savedPref) ? savedPref : []);
    if (!residentActiveCatId) {
      residentActiveCatId = 'C01';
    }
    const livingArea = user.livingArea || sessionData?.livingArea || '栃木県宇都宮市本町1-1';
    const livingLat = (user.livingCoords && user.livingCoords.lat) || (sessionData && sessionData.livingLat) || 36.5610;
    const livingLng = (user.livingCoords && user.livingCoords.lng) || (sessionData && sessionData.livingLng) || 139.8830;
    const workAddress = user.workAddress || sessionData?.workAddress || '';
    const workLat = (user.workCoords && user.workCoords.lat) || 36.5590;
    const workLng = (user.workCoords && user.workCoords.lng) || 139.8980;
    const emailNotify = (user.emailNotify !== false && sessionData?.emailNotify !== false);

    const ageOptions = ['未設定', '10代', '20代', '30代', '40代', '50代', '60代以上'];
    const genderOptions = ['回答しない', '男性', '女性', 'その他'];
    const industryOptions = [
      '飲食・カフェ',
      '小売・物販',
      '美容・サロン',
      '医療・介護・福祉',
      'IT・通信・オフィス',
      '建設・不動産',
      '教育・スクール',
      'サービス・エンタメ',
      '学生',
      '主婦・主夫',
      'その他'
    ];

    const activeRoleKey = String(user?.role || user?.userRole || state.currentRole || params?.role || sessionData?.role || 'resident').toLowerCase();
    const roleLabelMap = {
      resident: '地域住民',
      business: '出店事業主',
      owner: '物件オーナー',
      admin: '運営管理者'
    };
    const activeRoleLabel = roleLabelMap[activeRoleKey] || '地域住民';

    // 出店事業主向けの初期設定・プロフィール画面
    if (activeRoleKey === 'business') {
      return renderS18Business(params, user, sessionData, displayName, email, activeRoleLabel, isOnboarding, emailNotify);
    }

    // 物件オーナー向けの初期設定・プロフィール画面
    if (activeRoleKey === 'owner') {
      return renderS18Owner(params, user, sessionData, displayName, email, activeRoleLabel, isOnboarding, emailNotify);
    }

    return `
      <section class="screen-view s18-view" data-screen="S18">
        ${renderHeaderBanner(
          "S18",
          isOnboarding ? "アカウントの初期設定" : "プロフィール・基本情報設定",
          isOnboarding ? activeRoleLabel : "共通",
          isOnboarding
            ? "LINEアカウントから情報を取得しました。お住まいの地域など基本情報を入力してマチリクを始めましょう。"
            : "アカウント情報、居住地、お仕事・活動エリアなどの基本情報を編集できます。"
        )}

        <div class="form-stepper-box" style="max-width: 680px;">
          ${isOnboarding ? `
            <div class="onboarding-welcome-card" style="background: var(--bg-subtle); border: 1.5px solid var(--border-color); border-radius: var(--radius-lg); padding: var(--space-3) var(--space-4); margin-bottom: var(--space-4);">
              <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.4rem;">
                <div style="display:flex; align-items:center; gap:0.6rem;">
                  <span style="display:inline-flex; align-items:center; justify-content:center; width:28px; height:28px; background:var(--line-green); color:var(--text-inverse); border-radius:var(--radius-full); flex-shrink:0;">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                  </span>
                  <strong style="font-size:1.02rem; color:var(--text-main);">LINEログインが完了しました</strong>
                </div>
                <span style="display:inline-flex; align-items:center; gap:0.35rem; padding:0.25rem 0.65rem; background:var(--line-green); color:var(--text-inverse); font-size:0.8125rem; font-weight:800; border-radius:var(--radius-full); letter-spacing:0.02em;">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                  <span>アカウント区分: ${escapeHtml(activeRoleLabel)}</span>
                </span>
              </div>
            </div>
          ` : ''}

          <form id="s18-profile-form" onsubmit="MachirikuScreens.handleS18ProfileSubmit(event, this); return false;">
            <!-- ニックネーム (表示名) -->
            <div class="form-group" style="margin-bottom:1.25rem;">
              <label for="s18-name" style="font-weight:700; font-size:0.9rem; color:var(--text-main); display:block; margin-bottom:0.35rem;">
                ニックネーム (表示名) <span style="color:var(--danger-text); font-size:0.8rem;">*必須</span>
              </label>
              <input id="s18-name" name="name" type="text" class="form-control" value="${escapeHtml(displayName)}" required placeholder="例: 山田 太郎" oninput="const h = document.getElementById('header-user-name'); if(h && this.value.trim()) { h.textContent = this.value.trim(); if(window.MachirikuHeaderTicker) window.MachirikuHeaderTicker.update(); }">
              <span style="font-size:0.75rem; color:var(--text-sub); display:block; margin-top:0.25rem;">※LINEの表示名が初期設定されています。自由に編集できます。</span>
            </div>

            <!-- メールアドレス -->
            <div class="form-group" style="margin-bottom:1.25rem;">
              <label for="s18-email" style="font-weight:700; font-size:0.9rem; color:var(--text-main); display:block; margin-bottom:0.35rem;">
                メールアドレス <span style="font-size:0.78rem; color:var(--text-sub);">(変更可能)</span>
              </label>
              <input id="s18-email" name="email" type="email" class="form-control" value="${escapeHtml(email)}" placeholder="example@domain.com">
              <span style="font-size:0.75rem; color:var(--text-sub); display:block; margin-top:0.25rem;">※LINE認証で取得したメールアドレスが反映されています。</span>
            </div>

            <!-- 年齢 (任意・ラジオボタン) -->
            <div class="form-group" style="margin-bottom:1.25rem;">
              <label style="font-weight:700; font-size:0.9rem; color:var(--text-main); display:block; margin-bottom:0.4rem;">
                年齢 <span style="color:var(--text-muted); font-size:0.8rem;">(任意)</span>
              </label>
              <div class="setup-age-grid" style="display:grid; grid-template-columns:repeat(7, minmax(0, 1fr)); gap:0.35rem; width:100%; box-sizing:border-box;">
                ${ageOptions.map(opt => `
                  <label style="display:flex; align-items:center; justify-content:center; gap:0.25rem; padding:0.45rem 0.15rem; border:1px solid var(--border-color); border-radius:var(--radius-md); background:var(--bg-card); cursor:pointer; font-size:0.8125rem; white-space:nowrap; text-align:center; box-sizing:border-box;">
                    <input type="radio" name="ageGroup" value="${opt}" ${(ageGroup === opt || (!ageGroup && opt === '未設定')) ? 'checked' : ''} style="cursor:pointer; margin:0; flex-shrink:0;">
                    <span>${opt}</span>
                  </label>
                `).join('')}
              </div>
            </div>

            <!-- 性別 (任意・ラジオボタン) -->
            <div class="form-group" style="margin-bottom:1.25rem;">
              <label style="font-weight:700; font-size:0.9rem; color:var(--text-main); display:block; margin-bottom:0.4rem;">
                性別 <span style="color:var(--text-muted); font-size:0.8rem;">(任意)</span>
              </label>
              <div style="display:flex; flex-wrap:wrap; gap:0.5rem;">
                ${genderOptions.map(opt => `
                  <label style="display:inline-flex; align-items:center; gap:0.4rem; padding:0.45rem 0.85rem; border:1px solid var(--border-color); border-radius:var(--radius-md); background:var(--bg-card); cursor:pointer; font-size:0.875rem;">
                    <input type="radio" name="gender" value="${opt}" ${(gender === opt || (!gender && opt === '回答しない')) ? 'checked' : ''} style="cursor:pointer;">
                    <span>${opt}</span>
                  </label>
                `).join('')}
              </div>
            </div>

            <!-- 近くに欲しい店舗・施設ジャンル (任意・複数選択) -->
            <div class="form-group resident-industry-picker">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.45rem; flex-wrap:wrap; gap:0.4rem;">
                <label style="font-weight:800; font-size:0.92rem; color:var(--text-main); display:flex; align-items:center; gap:0.35rem;">
                  <span>近くに欲しい店舗・施設ジャンル</span>
                  <span style="color:var(--text-muted); font-size:0.78rem; font-weight:normal;">(任意・複数選択可)</span>
                </label>
                <span id="s18-resident-ind-count" style="font-size:0.75rem; font-weight:700; color:var(--primary-700); background:var(--primary-50); border:1px solid var(--primary-100); padding:0.15rem 0.55rem; border-radius:var(--radius-full);">
                  選択中: ${residentSelectedIndustries.size}件
                </span>
              </div>

              <!-- 選択中のピル一覧（タグエリア） -->
              <div id="s18-resident-selected-tags" class="resident-selected-tags-box">
                ${renderResidentSelectedTagsHtml()}
              </div>

              <!-- 大分類タブバー -->
              <div style="margin-bottom:0.45rem;">
                <div class="resident-cat-tabs-bar" id="s18-resident-cat-tabs">
                  ${renderResidentCatTabsHtml()}
                </div>
              </div>

              <!-- 小分類ピル（チップ）選択エリア -->
              <div id="s18-resident-subcat-panel" class="resident-subcat-grid">
                ${renderResidentSubcatPillsHtml(residentActiveCatId)}
              </div>

              <!-- フォーム送信用の隠しフィールド -->
              <input type="hidden" id="s18-preferred-industries" name="preferredIndustries" value="${escapeHtml(JSON.stringify(Array.from(residentSelectedIndustries)))}">
            </div>

            <!-- 居住地の住所 (マップ上で選択・必須) -->
            <div class="form-group" style="margin-bottom:1.5rem; background:var(--bg-subtle); padding:var(--space-4); border-radius:var(--radius-lg); border:1px solid var(--border-color);">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.35rem; flex-wrap:wrap; gap:0.5rem;">
                <label for="s18-living-address" style="font-weight:800; font-size:0.95rem; color:var(--text-main);">
                  居住地の住所 <span style="color:var(--danger-text); font-size:0.8rem;">*必須 (マップ上で選択)</span>
                </label>
                <button type="button" class="btn-outline btn-sm" onclick="MachirikuScreens.handleS18CurrentLocation()" style="font-size:0.8rem; padding:0.3rem 0.75rem; border-radius:var(--radius-full); display:inline-flex; align-items:center; gap:0.35rem; background:var(--bg-card); cursor:pointer;">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="3"/><line x1="12" y1="2" x2="12" y2="6"/><line x1="12" y1="18" x2="12" y2="22"/><line x1="2" y1="12" x2="6" y2="12"/><line x1="18" y1="12" x2="22" y2="12"/></svg>
                  <span>現在地から自動設定</span>
                </button>
              </div>
              <p style="font-size:0.8rem; color:var(--text-sub); margin-bottom:0.6rem; line-height:1.4;">
                地図上をクリックするかピンをドラッグして、お住まいの居住地を設定してください。
              </p>

              <!-- 地図コンテナ -->
              <div id="s18-map-picker" class="s18-map-picker" style="width:100%; height:260px; border-radius:var(--radius-md); border:1.5px solid var(--border-color); background-color:var(--bg-subtle); position:relative; overflow:hidden;"></div>

              <div style="margin-top:0.75rem;">
                <label for="s18-living-address" style="font-size:0.8rem; font-weight:700; color:var(--text-sub); display:block; margin-bottom:0.25rem;">
                  選択中の居住地住所:
                </label>
                <input id="s18-living-address" name="livingAddress" type="text" class="form-control" value="${escapeHtml(livingArea)}" required placeholder="地図をクリックすると自動で住所が設定されます">
                <input id="s18-living-lat" name="livingLat" type="hidden" value="${livingLat}">
                <input id="s18-living-lng" name="livingLng" type="hidden" value="${livingLng}">
                <div id="s18-map-status" style="font-size:0.75rem; color:var(--primary-700); margin-top:0.35rem; font-weight:600;">
                  ✓ 選択中: (${Number(livingLat).toFixed(4)}, ${Number(livingLng).toFixed(4)})
                </div>
              </div>
            </div>

            <!-- 職場や学校などの住所 (任意) -->
            <div class="form-group" style="margin-bottom:1.75rem;">
              <!-- 登録前・折りたたみ時のブロックスイッチ (画像①) -->
              <button type="button" id="s18-work-trigger-card" class="work-register-card-trigger" onclick="MachirikuScreens.toggleS18WorkMap(true)" style="${workAddress ? 'display:none;' : 'display:flex;'} width:100%; justify-content:space-between; align-items:center; padding:1.1rem 1.25rem; background:var(--bg-card); border:1.5px solid var(--border-color); border-radius:var(--radius-md); cursor:pointer; text-align:left; box-sizing:border-box;">
                <span id="s18-work-trigger-label" style="font-size:0.95rem; font-weight:700; color:var(--text-main);">${workAddress ? `職場・学校: ${escapeHtml(workAddress)}` : '職場や学校を登録する'}</span>
                <span id="s18-work-trigger-icon" style="font-size:1.25rem; color:var(--text-sub); line-height:1; font-weight:700;">${workAddress ? '変更' : '＋'}</span>
              </button>

              <!-- クリック時に展開されるブロック (画像②) -->
              <div id="s18-work-map-area" style="${workAddress ? 'display:block;' : 'display:none;'} background:var(--bg-subtle); padding:var(--space-4); border-radius:var(--radius-lg); border:1px solid var(--border-color);">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.4rem; flex-wrap:wrap; gap:0.5rem;">
                  <label for="s18-work-address" style="font-weight:800; font-size:0.95rem; color:var(--text-main); margin:0;">
                    職場や学校の住所 <span style="color:var(--text-muted); font-size:0.8rem;">(任意・マップ上で選択)</span>
                  </label>
                  <div style="display:flex; align-items:center; gap:0.5rem;">
                    <button type="button" class="btn-outline btn-sm" onclick="MachirikuScreens.handleS18WorkCurrentLocation()" style="font-size:0.8rem; padding:0.3rem 0.75rem; border-radius:var(--radius-full); display:inline-flex; align-items:center; gap:0.35rem; background:var(--bg-card); cursor:pointer;">
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="3"/><line x1="12" y1="2" x2="12" y2="6"/><line x1="12" y1="18" x2="12" y2="22"/><line x1="2" y1="12" x2="6" y2="12"/><line x1="18" y1="12" x2="22" y2="12"/></svg>
                      <span>現在地から自動設定</span>
                    </button>
                    <button type="button" class="btn-outline btn-sm" onclick="MachirikuScreens.toggleS18WorkMap(false)" style="font-size:0.8rem; padding:0.3rem 0.65rem; border-radius:var(--radius-full); display:inline-flex; align-items:center; gap:0.25rem; background:var(--bg-card); cursor:pointer;">
                      <span>✕ 閉じる</span>
                    </button>
                  </div>
                </div>
                <p style="font-size:0.8rem; color:var(--text-sub); margin-bottom:0.6rem; line-height:1.4;">
                  地図上をクリックするかピンをドラッグして、勤務先や学校を設定してください。
                </p>

                <!-- 地図コンテナ -->
                <div id="s18-work-map-picker" class="s18-map-picker" style="width:100%; height:260px; border-radius:var(--radius-md); border:1.5px solid var(--border-color); background-color:var(--bg-subtle); position:relative; overflow:hidden;"></div>

                <div style="margin-top:0.75rem;">
                  <label for="s18-work-address" style="font-size:0.8rem; font-weight:700; color:var(--text-sub); display:block; margin-bottom:0.25rem;">
                    選択中の職場・学校住所:
                  </label>
                  <input id="s18-work-address" name="workAddress" type="text" class="form-control" value="${escapeHtml(workAddress)}" placeholder="地図をクリックすると自動で住所が設定されます">
                  <input id="s18-work-lat" name="workLat" type="hidden" value="${workLat}">
                  <input id="s18-work-lng" name="workLng" type="hidden" value="${workLng}">
                  <div id="s18-work-map-status" style="font-size:0.75rem; color:var(--primary-700); margin-top:0.35rem; font-weight:600;">
                    ${workAddress ? `✓ 選択中: (${Number(workLat).toFixed(4)}, ${Number(workLng).toFixed(4)})` : '※地図をクリックしてピンを配置してください'}
                  </div>
                </div>
              </div>
            </div>

            <!-- 新着店舗・新着クーポン情報のメール受信設定 -->
            <label style="display:flex; align-items:center; gap:0.65rem; cursor:pointer; font-size:0.875rem; color:var(--text-main); font-weight:600; line-height:1.45; margin-top:1.5rem; padding:0.75rem 1rem; background:var(--bg-subtle); border-radius:var(--radius-md); border:1px solid var(--border-color); box-sizing:border-box; min-height:48px;">
              <input type="checkbox" id="s18-email-notify" name="emailNotify" ${emailNotify ? 'checked' : ''} style="cursor:pointer; width:18px; height:18px; margin:0; flex-shrink:0;">
              <span>新着店舗や新着クーポン情報をメールで受け取る</span>
            </label>

            <!-- 送信ボタン -->
            <div style="margin-top:1.5rem;">
              <button type="submit" class="btn-primary" style="width:100%; min-height:48px; font-size:1.05rem; font-weight:800; display:flex; align-items:center; justify-content:center; gap:0.5rem; box-shadow:var(--shadow-floating); cursor:pointer;" onclick="MachirikuApp.showToast('プロフィールを更新しました')">
                <span>${isOnboarding ? '登録を完了してマチリクを始める' : 'プロフィールを更新する'}</span>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 18 15 12 9 6"/></svg>
              </button>
            </div>
          </form>
          ${renderS18LogoutSection(isOnboarding)}
        </div>
      </section>
    `;
  }

  function initS18MapPicker() {
    if (typeof document === 'undefined') return;
    const workArea = document.getElementById('s18-work-map-area');
    if (workArea && workArea.style.display !== 'none') {
      initS18WorkMapPicker();
    }
    const container = document.getElementById('s18-map-picker');
    if (!container) return;

    const latInput = document.getElementById('s18-living-lat');
    const lngInput = document.getElementById('s18-living-lng');
    const addrInput = document.getElementById('s18-living-address');
    const statusEl = document.getElementById('s18-map-status');

    let currentLat = latInput ? parseFloat(latInput.value) : 36.5610;
    let currentLng = lngInput ? parseFloat(lngInput.value) : 139.8830;
    if (isNaN(currentLat) || isNaN(currentLng)) {
      currentLat = 36.5610;
      currentLng = 139.8830;
    }

    function onLocationSelected(lat, lng) {
      if (latInput) latInput.value = lat;
      if (lngInput) lngInput.value = lng;
      if (statusEl) {
        statusEl.textContent = `✓ 選択中: (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
      }
      reverseGeocodeWithGoogle(lat, lng, (res) => {
        const resolved = res.formattedAddress || res.name || (res.city ? `栃木県${res.city}` : '栃木県宇都宮市');
        if (addrInput) {
          addrInput.value = resolved;
          addrInput.classList.add('is-flash-updated');
          setTimeout(() => addrInput.classList.remove('is-flash-updated'), 1000);
        }
        if (statusEl) {
          statusEl.textContent = `✓ 選択中: (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
        }
      });
    }

    // Google Maps API 利用可能な場合
    if (typeof google !== 'undefined' && google.maps && google.maps.Map) {
      const initialPos = { lat: currentLat, lng: currentLng };
      s18GoogleMap = new google.maps.Map(container, {
        center: initialPos,
        zoom: 14,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: false,
        zoomControl: false,
        gestureHandling: 'greedy',
        scrollwheel: true
      });

      s18Marker = new google.maps.Marker({
        position: initialPos,
        map: s18GoogleMap,
        draggable: true,
        title: "居住地ピン"
      });

      google.maps.event.addListener(s18GoogleMap, 'click', (e) => {
        const lat = e.latLng.lat();
        const lng = e.latLng.lng();
        s18Marker.setPosition(e.latLng);
        onLocationSelected(lat, lng);
      });

      google.maps.event.addListener(s18Marker, 'dragend', (e) => {
        const lat = e.latLng.lat();
        const lng = e.latLng.lng();
        onLocationSelected(lat, lng);
      });
      return;
    }

    // Google Maps API 未読み込み・テスト実行時のフォールバックUI
    container.innerHTML = `
      <div style="width:100%; height:100%; display:flex; flex-direction:column; align-items:center; justify-content:center; background:var(--bg-subtle); padding:1rem; text-align:center;">
        <div style="margin-bottom:0.25rem;"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="10" r="3"/><path d="M12 2a8 8 0 0 0-8 8c0 5.25 8 12 8 12s8-6.75 8-12a8 8 0 0 0-8-8z"/></svg></div>
        <div style="font-weight:700; font-size:0.875rem; color:var(--primary-900); margin-bottom:0.25rem;">宇都宮居住地マップ（テスト選択）</div>
        <p style="font-size:0.75rem; color:var(--text-sub); margin-bottom:0.5rem;">クリックして居住地を選択してください</p>
        <div style="display:flex; gap:0.4rem; flex-wrap:wrap; justify-content:center;">
          <button type="button" class="btn-outline btn-sm" style="font-size:0.75rem; background:var(--bg-card);" onclick="MachirikuScreens.setS18Coords(36.5610, 139.8830, '栃木県宇都宮市本町1-1')">本町周辺</button>
          <button type="button" class="btn-outline btn-sm" style="font-size:0.75rem; background:var(--bg-card);" onclick="MachirikuScreens.setS18Coords(36.5590, 139.8980, '栃木県宇都宮市駅前通り3丁目')">宇都宮駅前</button>
          <button type="button" class="btn-outline btn-sm" style="font-size:0.75rem; background:var(--bg-card);" onclick="MachirikuScreens.setS18Coords(36.5660, 139.8700, '栃木県宇都宮市松原2丁目')">松原周辺</button>
        </div>
      </div>
    `;
  }

  function handleS18CurrentLocation() {
    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      if (typeof MachirikuApp !== 'undefined') {
        MachirikuApp.showToast('現在地を取得しています...');
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          setS18Coords(lat, lng);
        },
        (err) => {
          setS18Coords(36.5590, 139.8980, '栃木県宇都宮市駅前通り3丁目');
          if (typeof MachirikuApp !== 'undefined') {
            MachirikuApp.showToast('位置情報取得不可のため、宇都宮駅前を設定しました');
          }
        },
        { timeout: 7000 }
      );
    } else {
      setS18Coords(36.5610, 139.8830, '栃木県宇都宮市本町1-1');
    }
  }

  function setS18Coords(lat, lng, manualAddr = null) {
    if (typeof document === 'undefined') return;
    const latInput = document.getElementById('s18-living-lat');
    const lngInput = document.getElementById('s18-living-lng');
    const addrInput = document.getElementById('s18-living-address');
    const statusEl = document.getElementById('s18-map-status');

    if (latInput) latInput.value = lat;
    if (lngInput) lngInput.value = lng;

    if (s18GoogleMap && typeof google !== 'undefined' && google.maps) {
      const newPos = new google.maps.LatLng(lat, lng);
      s18GoogleMap.panTo(newPos);
      if (s18Marker) s18Marker.setPosition(newPos);
    }

    if (manualAddr && addrInput) {
      addrInput.value = manualAddr;
      if (statusEl) statusEl.textContent = `✓ 選択中: (${Number(lat).toFixed(4)}, ${Number(lng).toFixed(4)})`;
      return;
    }

    if (statusEl) statusEl.textContent = `✓ 選択中: (${Number(lat).toFixed(4)}, ${Number(lng).toFixed(4)})`;
    reverseGeocodeWithGoogle(lat, lng, (res) => {
      const resolved = res.formattedAddress || res.name || (res.city ? `栃木県${res.city}` : '栃木県宇都宮市');
      if (addrInput) addrInput.value = resolved;
      if (statusEl) statusEl.textContent = `✓ 選択中: (${Number(lat).toFixed(4)}, ${Number(lng).toFixed(4)})`;
    });
  }

  function toggleS18WorkMap(forceOpen) {
    if (typeof document === 'undefined') return;
    const triggerCard = document.getElementById('s18-work-trigger-card');
    const area = document.getElementById('s18-work-map-area');
    if (!area) return;

    const isHidden = (area.style.display === 'none' || area.style.display === '');
    const shouldOpen = (forceOpen !== undefined) ? !!forceOpen : isHidden;

    if (shouldOpen) {
      if (triggerCard) triggerCard.style.display = 'none';
      area.style.display = 'block';
      initS18WorkMapPicker();
      if (s18WorkGoogleMap && typeof google !== 'undefined' && google.maps && google.maps.event) {
        setTimeout(() => {
          google.maps.event.trigger(s18WorkGoogleMap, 'resize');
          const latInput = document.getElementById('s18-work-lat');
          const lngInput = document.getElementById('s18-work-lng');
          const lat = latInput ? parseFloat(latInput.value) : 36.5590;
          const lng = lngInput ? parseFloat(lngInput.value) : 139.8980;
          s18WorkGoogleMap.setCenter({ lat: isNaN(lat) ? 36.5590 : lat, lng: isNaN(lng) ? 139.8980 : lng });
        }, 100);
      }
    } else {
      area.style.display = 'none';
      if (triggerCard) {
        triggerCard.style.display = 'flex';
        const workAddrInput = document.getElementById('s18-work-address');
        const triggerLabel = document.getElementById('s18-work-trigger-label');
        const triggerIcon = document.getElementById('s18-work-trigger-icon');
        const val = workAddrInput ? workAddrInput.value.trim() : '';
        if (triggerLabel) {
          triggerLabel.textContent = val ? `職場・学校: ${val}` : '職場や学校を登録する';
        }
        if (triggerIcon) {
          triggerIcon.textContent = val ? '変更' : '＋';
        }
      }
    }
  }

  function initS18WorkMapPicker() {
    if (typeof document === 'undefined') return;
    const container = document.getElementById('s18-work-map-picker');
    if (!container) return;

    const latInput = document.getElementById('s18-work-lat');
    const lngInput = document.getElementById('s18-work-lng');
    const addrInput = document.getElementById('s18-work-address');
    const statusEl = document.getElementById('s18-work-map-status');

    let currentLat = latInput ? parseFloat(latInput.value) : 36.5590;
    let currentLng = lngInput ? parseFloat(lngInput.value) : 139.8980;
    if (isNaN(currentLat) || isNaN(currentLng)) {
      currentLat = 36.5590;
      currentLng = 139.8980;
    }

    function onWorkLocationSelected(lat, lng) {
      if (latInput) latInput.value = lat;
      if (lngInput) lngInput.value = lng;
      if (statusEl) {
        statusEl.textContent = `✓ 選択中: (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
      }
      reverseGeocodeWithGoogle(lat, lng, (res) => {
        const resolved = res.formattedAddress || res.name || (res.city ? `栃木県${res.city}` : '栃木県宇都宮市');
        if (addrInput) {
          addrInput.value = resolved;
          addrInput.classList.add('is-flash-updated');
          setTimeout(() => addrInput.classList.remove('is-flash-updated'), 1000);
        }
        if (statusEl) {
          statusEl.textContent = `✓ 選択中: (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
        }
      });
    }

    if (typeof google !== 'undefined' && google.maps && google.maps.Map) {
      const initialPos = { lat: currentLat, lng: currentLng };
      if (s18WorkGoogleMap && s18WorkMarker) {
        google.maps.event.trigger(s18WorkGoogleMap, 'resize');
        s18WorkGoogleMap.setCenter(initialPos);
        s18WorkMarker.setPosition(initialPos);
        return;
      }
      s18WorkGoogleMap = new google.maps.Map(container, {
        center: initialPos,
        zoom: 14,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: false,
        zoomControl: false,
        gestureHandling: 'greedy',
        scrollwheel: true
      });

      s18WorkMarker = new google.maps.Marker({
        position: initialPos,
        map: s18WorkGoogleMap,
        draggable: true,
        title: "職場・学校ピン"
      });

      google.maps.event.addListener(s18WorkGoogleMap, 'click', (e) => {
        const lat = e.latLng.lat();
        const lng = e.latLng.lng();
        s18WorkMarker.setPosition(e.latLng);
        onWorkLocationSelected(lat, lng);
      });

      google.maps.event.addListener(s18WorkMarker, 'dragend', (e) => {
        const lat = e.latLng.lat();
        const lng = e.latLng.lng();
        onWorkLocationSelected(lat, lng);
      });

      setTimeout(() => {
        if (s18WorkGoogleMap && typeof google !== 'undefined' && google.maps && google.maps.event) {
          google.maps.event.trigger(s18WorkGoogleMap, 'resize');
          s18WorkGoogleMap.setCenter(initialPos);
        }
      }, 100);
      return;
    }

    // Google Maps 未初期化時のフォールバックUI
    container.innerHTML = `
      <div style="width:100%; height:100%; display:flex; flex-direction:column; align-items:center; justify-content:center; background:var(--bg-subtle); padding:1rem; text-align:center;">
        <div style="margin-bottom:0.25rem;"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="2" width="16" height="20" rx="2" ry="2"/><line x1="9" y1="22" x2="9" y2="18"/><line x1="15" y1="22" x2="15" y2="18"/></svg></div>
        <div style="font-weight:700; font-size:0.875rem; color:var(--primary-900); margin-bottom:0.25rem;">職場・学校エリア（テスト選択）</div>
        <p style="font-size:0.75rem; color:var(--text-sub); margin-bottom:0.5rem;">クリックして勤務・通学地を選択してください</p>
        <div style="display:flex; gap:0.4rem; flex-wrap:wrap; justify-content:center;">
          <button type="button" class="btn-outline btn-sm" style="font-size:0.75rem; background:var(--bg-card);" onclick="MachirikuScreens.setS18WorkCoords(36.5590, 139.8980, '栃木県宇都宮市駅前通り3丁目')">宇都宮駅前</button>
          <button type="button" class="btn-outline btn-sm" style="font-size:0.75rem; background:var(--bg-card);" onclick="MachirikuScreens.setS18WorkCoords(36.5650, 139.9800, '栃木県宇都宮市ゆいの杜4丁目')">清原・ゆいの杜</button>
          <button type="button" class="btn-outline btn-sm" style="font-size:0.75rem; background:var(--bg-card);" onclick="MachirikuScreens.setS18WorkCoords(36.5530, 139.8800, '栃木県宇都宮市西原1丁目')">西原・南部</button>
        </div>
      </div>
    `;
  }

  function handleS18WorkCurrentLocation() {
    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      if (typeof MachirikuApp !== 'undefined') {
        MachirikuApp.showToast('現在地を取得しています...');
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setS18WorkCoords(pos.coords.latitude, pos.coords.longitude);
        },
        () => {
          setS18WorkCoords(36.5590, 139.8980, '栃木県宇都宮市駅前通り3丁目');
          if (typeof MachirikuApp !== 'undefined') {
            MachirikuApp.showToast('位置情報取得不可のため、宇都宮駅前を設定しました');
          }
        },
        { timeout: 7000 }
      );
    } else {
      setS18WorkCoords(36.5590, 139.8980, '栃木県宇都宮市駅前通り3丁目');
    }
  }

  function setS18WorkCoords(lat, lng, manualAddr = null) {
    if (typeof document === 'undefined') return;
    const latInput = document.getElementById('s18-work-lat');
    const lngInput = document.getElementById('s18-work-lng');
    const addrInput = document.getElementById('s18-work-address');
    const statusEl = document.getElementById('s18-work-map-status');

    if (latInput) latInput.value = lat;
    if (lngInput) lngInput.value = lng;

    if (s18WorkGoogleMap && typeof google !== 'undefined' && google.maps) {
      const newPos = new google.maps.LatLng(lat, lng);
      s18WorkGoogleMap.panTo(newPos);
      if (s18WorkMarker) s18WorkMarker.setPosition(newPos);
    }

    if (manualAddr && addrInput) {
      addrInput.value = manualAddr;
      if (statusEl) statusEl.textContent = `✓ 選択中: (${Number(lat).toFixed(4)}, ${Number(lng).toFixed(4)})`;
      return;
    }

    if (statusEl) statusEl.textContent = `✓ 選択中: (${Number(lat).toFixed(4)}, ${Number(lng).toFixed(4)})`;
    reverseGeocodeWithGoogle(lat, lng, (res) => {
      const resolved = res.formattedAddress || res.name || (res.city ? `栃木県${res.city}` : '栃木県宇都宮市');
      if (addrInput) addrInput.value = resolved;
      if (statusEl) statusEl.textContent = `✓ 選択中: (${Number(lat).toFixed(4)}, ${Number(lng).toFixed(4)})`;
    });
  }

  let s18BizMap = null;
  let s18BizOverlay = null;
  let s18BizPolygon = null;
  let s18BizPoints = [];
  let s18BizMode = 'draw';
  let s18BizIsDrawing = false;

  function showBizMapFallback(container) {
    if (!container) return;
    container.innerHTML = `
      <div style="width:100%; height:100%; display:flex; flex-direction:column; align-items:center; justify-content:center; background:var(--bg-subtle); padding:1rem; text-align:center;">
        <div style="margin-bottom:0.25rem;"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="10" r="3"/><path d="M12 2a8 8 0 0 0-8 8c0 5.25 8 12 8 12s8-6.75 8-12a8 8 0 0 0-8-8z"/></svg></div>
        <div style="font-weight:700; font-size:0.875rem; color:var(--primary-900); margin-bottom:0.25rem;">出店希望エリアマップ</div>
        <p style="font-size:0.75rem; color:var(--text-sub); margin-bottom:0.5rem;">※テスト環境：下の入力欄に希望の出店エリアを直接入力してください</p>
      </div>
    `;
  }

  function initS18BizAreaMap() {
    if (typeof document === 'undefined') return;
    const container = document.getElementById('s18-biz-map-picker');
    const wrap = document.getElementById('s18-biz-map-wrap');
    if (!container || !wrap) return;

    function mountMap() {
      if (!document.body.contains(container)) return;
      s18BizPoints = [];
      s18BizIsDrawing = false;
      s18BizMode = 'draw';

      container.innerHTML = '';

      const centerPos = { lat: 36.5610, lng: 139.8830 };
      s18BizMap = new google.maps.Map(container, {
        center: centerPos,
        zoom: 14,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: false,
        zoomControl: false,
        gestureHandling: 'none',
        draggable: false,
        scrollwheel: false,
        disableDoubleClickZoom: true
      });

      s18BizOverlay = new google.maps.OverlayView();
      s18BizOverlay.draw = function() {};
      s18BizOverlay.setMap(s18BizMap);

      const pointsInput = document.getElementById('s18-biz-area-points');
      if (pointsInput && pointsInput.value) {
        try {
          const parsed = JSON.parse(pointsInput.value);
          if (Array.isArray(parsed) && parsed.length >= 3) {
            s18BizPoints = parsed.map(pt => new google.maps.LatLng(pt.lat, pt.lng));
            s18BizPolygon = new google.maps.Polygon({
              paths: s18BizPoints,
              strokeColor: 'rgb(45, 106, 79)',
              strokeOpacity: 0.9,
              strokeWeight: 3,
              fillColor: 'rgb(216, 243, 220)',
              fillOpacity: 0.35,
              map: s18BizMap
            });
          }
        } catch (_) {}
      }

      setupBizDrawingListeners(wrap);

      setTimeout(() => {
        if (s18BizMap && typeof google !== 'undefined' && google.maps && google.maps.event) {
          google.maps.event.trigger(s18BizMap, 'resize');
        }
      }, 200);
    }

    if (typeof google !== 'undefined' && google.maps && google.maps.Map) {
      mountMap();
      return;
    }

    if (typeof window !== 'undefined' && typeof setInterval === 'function') {
      let retries = 0;
      const timer = setInterval(() => {
        retries++;
        if (typeof google !== 'undefined' && google.maps && google.maps.Map) {
          clearInterval(timer);
          mountMap();
        }
        if (retries > 60) {
          clearInterval(timer);
          showBizMapFallback(container);
        }
      }, 100);
      return;
    }

    showBizMapFallback(container);
  }

  function setupBizDrawingListeners(wrap) {
    let surface = document.getElementById('s18-biz-draw-surface');
    if (!surface) {
      surface = document.createElement('div');
      surface.id = 's18-biz-draw-surface';
      surface.style.position = 'absolute';
      surface.style.top = '0';
      surface.style.left = '0';
      surface.style.width = '100%';
      surface.style.height = '100%';
      surface.style.zIndex = '5';
      surface.style.cursor = 'crosshair';
      surface.style.touchAction = 'none';
      wrap.appendChild(surface);
    }

    let canvas = document.getElementById('s18-biz-draw-canvas');
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.id = 's18-biz-draw-canvas';
      canvas.style.position = 'absolute';
      canvas.style.top = '0';
      canvas.style.left = '0';
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      canvas.style.pointerEvents = 'none';
      canvas.style.zIndex = '6';
      wrap.appendChild(canvas);
    }
    const rect = wrap.getBoundingClientRect();
    canvas.width = rect.width || wrap.clientWidth || 320;
    canvas.height = rect.height || wrap.clientHeight || 270;
    const ctx = canvas.getContext ? canvas.getContext('2d') : null;

    let pixelPoints = [];

    surface.onpointerdown = (e) => {
      if (s18BizMode !== 'draw') return;
      if (surface.setPointerCapture) {
        try { surface.setPointerCapture(e.pointerId); } catch (_) {}
      }
      s18BizIsDrawing = true;
      pixelPoints = [];
      const bRect = wrap.getBoundingClientRect();
      const x = e.clientX - bRect.left;
      const y = e.clientY - bRect.top;
      pixelPoints.push({ x, y });

      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.strokeStyle = 'rgb(45, 106, 79)';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
      }
    };

    surface.onpointermove = (e) => {
      if (!s18BizIsDrawing || s18BizMode !== 'draw') return;
      const bRect = wrap.getBoundingClientRect();
      const x = e.clientX - bRect.left;
      const y = e.clientY - bRect.top;
      pixelPoints.push({ x, y });

      if (ctx) {
        ctx.lineTo(x, y);
        ctx.stroke();
      }
    };

    const finishDraw = (e) => {
      if (!s18BizIsDrawing || s18BizMode !== 'draw') return;
      s18BizIsDrawing = false;
      if (surface.releasePointerCapture) {
        try { surface.releasePointerCapture(e.pointerId); } catch (_) {}
      }

      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }

      if (pixelPoints.length < 3) return;

      if (!s18BizOverlay || !s18BizOverlay.getProjection) return;
      const proj = s18BizOverlay.getProjection();
      if (!proj) return;

      const sampled = [];
      const step = Math.max(1, Math.floor(pixelPoints.length / 60));
      for (let i = 0; i < pixelPoints.length; i += step) {
        sampled.push(pixelPoints[i]);
      }
      if (sampled[sampled.length - 1] !== pixelPoints[pixelPoints.length - 1]) {
        sampled.push(pixelPoints[pixelPoints.length - 1]);
      }

      const latLngs = [];
      let sumLat = 0;
      let sumLng = 0;
      for (let i = 0; i < sampled.length; i++) {
        const pt = proj.fromContainerPixelToLatLng(new google.maps.Point(sampled[i].x, sampled[i].y));
        if (pt) {
          latLngs.push(pt);
          sumLat += pt.lat();
          sumLng += pt.lng();
        }
      }

      if (latLngs.length < 3) return;

      if (s18BizPolygon) {
        s18BizPolygon.setMap(null);
      }

      s18BizPolygon = new google.maps.Polygon({
        paths: latLngs,
        strokeColor: 'rgb(45, 106, 79)',
        strokeOpacity: 0.9,
        strokeWeight: 3,
        fillColor: 'rgb(216, 243, 220)',
        fillOpacity: 0.35,
        map: s18BizMap
      });

      const centerLat = sumLat / latLngs.length;
      const centerLng = sumLng / latLngs.length;

      const rawPoints = latLngs.map(ll => ({ lat: Number(ll.lat().toFixed(6)), lng: Number(ll.lng().toFixed(6)) }));
      const pointsInput = document.getElementById('s18-biz-area-points');
      if (pointsInput) pointsInput.value = JSON.stringify(rawPoints);

      const areaInput = document.getElementById('s18-biz-area');
      const statusEl = document.getElementById('s18-biz-map-status');

      reverseGeocodeWithGoogle(centerLat, centerLng, (res) => {
        const areaName = res.formattedAddress || res.name || (res.city ? `栃木県${res.city}` : '栃木県宇都宮市');
        const cleanName = `${areaName} 周辺 (なぞり範囲指定)`;
        if (areaInput) {
          areaInput.value = cleanName;
          areaInput.classList.add('is-flash-updated');
          setTimeout(() => areaInput.classList.remove('is-flash-updated'), 1000);
        }
        if (statusEl) {
          statusEl.textContent = `✓ なぞり範囲指定完了 (${rawPoints.length}点) : ${cleanName}`;
        }
        if (typeof MachirikuApp !== 'undefined') {
          MachirikuApp.showToast('出店希望エリアの範囲を指定しました');
        }
      });
    };

    surface.onpointerup = finishDraw;
    surface.onpointercancel = finishDraw;
  }

  function setBizMapMode(mode) {
    s18BizMode = mode;
    const btnDraw = document.getElementById('s18-draw-btn-draw');
    const btnPan = document.getElementById('s18-draw-btn-pan');
    const surface = document.getElementById('s18-biz-draw-surface');
    const hint = document.getElementById('s18-biz-draw-hint');

    if (mode === 'draw') {
      if (btnDraw) {
        btnDraw.classList.add('is-active');
        btnDraw.style.background = 'var(--primary-700)';
        btnDraw.style.color = 'var(--bg-card)';
        btnDraw.style.fontWeight = '700';
      }
      if (btnPan) {
        btnPan.classList.remove('is-active');
        btnPan.style.background = 'var(--bg-card)';
        btnPan.style.color = 'var(--text-main)';
        btnPan.style.fontWeight = 'normal';
      }
      if (surface) {
        surface.style.pointerEvents = 'auto';
        surface.style.display = 'block';
      }
      if (hint) {
        hint.textContent = 'なぞるモード: 指やマウスで囲んで指定';
      }
      if (s18BizMap) {
        s18BizMap.setOptions({
          draggable: false,
          gestureHandling: 'none',
          scrollwheel: false
        });
      }
    } else {
      if (btnPan) {
        btnPan.classList.add('is-active');
        btnPan.style.background = 'var(--primary-700)';
        btnPan.style.color = 'var(--bg-card)';
        btnPan.style.fontWeight = '700';
      }
      if (btnDraw) {
        btnDraw.classList.remove('is-active');
        btnDraw.style.background = 'var(--bg-card)';
        btnDraw.style.color = 'var(--text-main)';
        btnDraw.style.fontWeight = 'normal';
      }
      if (surface) {
        surface.style.pointerEvents = 'none';
        surface.style.display = 'none';
      }
      if (hint) {
        hint.textContent = '地図移動モード: ドラッグして移動・拡大';
      }
      if (s18BizMap) {
        s18BizMap.setOptions({
          draggable: true,
          gestureHandling: 'greedy',
          scrollwheel: true
        });
      }
    }
  }

  function clearBizDraw() {
    if (s18BizPolygon) {
      s18BizPolygon.setMap(null);
      s18BizPolygon = null;
    }
    s18BizPoints = [];
    const pointsInput = document.getElementById('s18-biz-area-points');
    if (pointsInput) pointsInput.value = '';
    const areaInput = document.getElementById('s18-biz-area') || document.getElementById('s18-biz-area-name');
    if (areaInput) areaInput.value = '';
    const statusEl = document.getElementById('s18-biz-map-status');
    if (statusEl) statusEl.textContent = '範囲指定がリセットされました。地図をなぞるか主要エリアから選択してください。';
    const canvas = document.getElementById('s18-biz-draw-canvas');
    if (canvas && canvas.getContext) {
      const ctx = canvas.getContext('2d');
      if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    if (typeof MachirikuApp !== 'undefined') {
      MachirikuApp.showToast('指定範囲をクリアしました');
    }
  }

  function setBizAreaFromSelect(areaName) {
    if (!areaName) return;
    const areaInput = document.getElementById('s18-biz-area');
    if (areaInput) areaInput.value = areaName;
    const statusEl = document.getElementById('s18-biz-map-status');
    if (statusEl) statusEl.textContent = `✓ 選択中: ${areaName}`;

    const areaCoords = {
      '東武宇都宮駅・オリオン通り周辺': { lat: 36.5590, lng: 139.8820, delta: 0.0035 },
      'JR宇都宮駅西口・大通り周辺': { lat: 36.5600, lng: 139.8930, delta: 0.0035 },
      '宇都宮駅東口・LRT沿線エリア': { lat: 36.5580, lng: 139.9040, delta: 0.0040 },
      '競輪場通り・八幡台周辺': { lat: 36.5750, lng: 139.8880, delta: 0.0040 },
      '鶴田・西川田エリア': { lat: 36.5450, lng: 139.8550, delta: 0.0050 },
      '雀宮・インターパーク周辺': { lat: 36.5050, lng: 139.9100, delta: 0.0060 }
    };

    const target = areaCoords[areaName] || { lat: 36.5610, lng: 139.8830, delta: 0.0035 };

    if (s18BizMap && typeof google !== 'undefined' && google.maps) {
      s18BizMap.panTo({ lat: target.lat, lng: target.lng });
      s18BizMap.setZoom(15);

      if (s18BizPolygon) {
        s18BizPolygon.setMap(null);
      }
      const polyPts = [];
      const numPts = 8;
      const d = target.delta;
      for (let i = 0; i < numPts; i++) {
        const angle = (i * 2 * Math.PI) / numPts;
        const pLat = target.lat + Math.sin(angle) * d * 0.7;
        const pLng = target.lng + Math.cos(angle) * d;
        polyPts.push(new google.maps.LatLng(pLat, pLng));
      }
      s18BizPolygon = new google.maps.Polygon({
        paths: polyPts,
        strokeColor: 'rgb(45, 106, 79)',
        strokeOpacity: 0.9,
        strokeWeight: 3,
        fillColor: 'rgb(216, 243, 220)',
        fillOpacity: 0.35,
        map: s18BizMap
      });
      const pointsInput = document.getElementById('s18-biz-area-points');
      if (pointsInput) {
        pointsInput.value = JSON.stringify(polyPts.map(p => ({ lat: Number(p.lat().toFixed(6)), lng: Number(p.lng().toFixed(6)) })));
      }
    }
  }

  function handleS18ProfileSubmit(event, form) {
    if (event && event.preventDefault) event.preventDefault();

    const nameInput = (typeof document !== 'undefined' ? document.getElementById('s18-name') : null) || form?.name;
    const emailInput = (typeof document !== 'undefined' ? document.getElementById('s18-email') : null) || form?.email;
    const ageChecked = (typeof document !== 'undefined' ? document.querySelector('input[name="ageGroup"]:checked') : null);
    const genderChecked = (typeof document !== 'undefined' ? document.querySelector('input[name="gender"]:checked') : null);
    const ageVal = ageChecked ? (ageChecked.value === '未設定' ? '' : ageChecked.value) : (form?.ageGroup?.value || '');
    const genderVal = genderChecked ? (genderChecked.value === '回答しない' ? '' : genderChecked.value) : (form?.gender?.value || '');
    
    // 近くに欲しい店舗・施設ジャンル（複数選択）の取得
    const prefIndInput = (typeof document !== 'undefined' ? document.getElementById('s18-preferred-industries') : null) || form?.preferredIndustries;
    let preferredIndustries = [];
    if (prefIndInput && prefIndInput.value) {
      try {
        preferredIndustries = JSON.parse(prefIndInput.value);
      } catch (_) {
        preferredIndustries = String(prefIndInput.value).split(',').map(s => s.trim()).filter(Boolean);
      }
    } else if (residentSelectedIndustries && residentSelectedIndustries.size > 0) {
      preferredIndustries = Array.from(residentSelectedIndustries);
    }

    const taxonomy = getResidentTaxonomy();
    const prefNames = preferredIndustries.map(idOrName => {
      for (const cat of taxonomy) {
        const found = cat.subcategories.find(s => s.id === idOrName);
        if (found) return found.name;
      }
      return idOrName;
    });

    const industryInput = (typeof document !== 'undefined' ? document.getElementById('s18-industry') : null) || form?.industry;
    const legacyIndustry = industryInput ? industryInput.value : '';
    const addrInput = (typeof document !== 'undefined' ? document.getElementById('s18-living-address') : null) || form?.livingAddress;
    const latInput = (typeof document !== 'undefined' ? document.getElementById('s18-living-lat') : null) || form?.livingLat;
    const lngInput = (typeof document !== 'undefined' ? document.getElementById('s18-living-lng') : null) || form?.livingLng;
    const workInput = (typeof document !== 'undefined' ? document.getElementById('s18-work-address') : null) || form?.workAddress;
    const workLatInput = (typeof document !== 'undefined' ? document.getElementById('s18-work-lat') : null) || form?.workLat;
    const workLngInput = (typeof document !== 'undefined' ? document.getElementById('s18-work-lng') : null) || form?.workLng;
    const emailNotifyInput = (typeof document !== 'undefined' ? document.getElementById('s18-email-notify') : null);
    const emailNotify = emailNotifyInput ? emailNotifyInput.checked : true;

    const name = (nameInput ? nameInput.value : '').trim();
    const livingAddress = (addrInput ? addrInput.value : '').trim();

    if (!name) {
      if (typeof MachirikuApp !== 'undefined') {
        MachirikuApp.showToast('ニックネームを入力してください');
      }
      if (nameInput && nameInput.focus) nameInput.focus();
      return;
    }

    if (!livingAddress) {
      if (typeof MachirikuApp !== 'undefined') {
        MachirikuApp.showToast('居住地を地図上でクリックして指定してください（必須）');
      }
      if (addrInput && addrInput.focus) addrInput.focus();
      return;
    }

    const lat = latInput ? parseFloat(latInput.value) : 36.5610;
    const lng = lngInput ? parseFloat(lngInput.value) : 139.8830;

    const profileData = {
      name: name,
      email: emailInput ? emailInput.value.trim() : '',
      emailNotify: emailNotify,
      ageGroup: ageVal,
      gender: genderVal,
      preferredIndustries: preferredIndustries,
      preferredIndustryNames: prefNames,
      industry: prefNames.length > 0 ? prefNames.join(', ') : legacyIndustry,
      livingArea: livingAddress,
      livingCoords: { lat: isNaN(lat) ? 36.5610 : lat, lng: isNaN(lng) ? 139.8830 : lng },
      workAddress: workInput ? workInput.value.trim() : '',
      workCoords: (workLatInput && workLngInput && !isNaN(parseFloat(workLatInput.value)) && !isNaN(parseFloat(workLngInput.value))) ? { lat: parseFloat(workLatInput.value), lng: parseFloat(workLngInput.value) } : null,
      isOnboarded: true
    };

    if (store && store.updateUserProfile) {
      store.updateUserProfile(profileData);
    }

    try {
      if (typeof window !== 'undefined' && window.sessionStorage) {
        window.sessionStorage.removeItem('machiriku_onboarding');
        if (name) {
          window.sessionStorage.setItem('machiriku_user_display_name', name);
        }
      }
    } catch (_) {}

    const headerNameEl = document.getElementById('header-user-name');
    if (headerNameEl && name) {
      headerNameEl.textContent = name;
    }

    if (typeof MachirikuApp !== 'undefined') {
      MachirikuApp.showToast('基本情報を登録しました！マチリクへようこそ');
      MachirikuApp.navigate('s01');
    }
  }

  function handleS18BusinessProfileSubmit(event, form) {
    if (event && event.preventDefault) event.preventDefault();

    const bizNameInput = (typeof document !== 'undefined' ? document.getElementById('s18-biz-name') : null) || form?.businessName;
    const repNameInput = (typeof document !== 'undefined' ? document.getElementById('s18-rep-name') : null) || form?.representativeName;
    const emailInput = (typeof document !== 'undefined' ? document.getElementById('s18-biz-email') : null) || form?.email;
    const phoneInput = (typeof document !== 'undefined' ? document.getElementById('s18-biz-phone') : null) || form?.phone;
    const areaInput = (typeof document !== 'undefined' ? document.getElementById('s18-biz-area') : null) || form?.preferredArea;
    const empInput = (typeof document !== 'undefined' ? document.getElementById('s18-biz-employees') : null) || form?.employeeCount;
    const mgmtChecked = (typeof document !== 'undefined' ? document.querySelector('input[name="mgmtExperience"]:checked') : null);
    const indChecked = (typeof document !== 'undefined' ? document.querySelector('input[name="industryExperience"]:checked') : null);
    const emailNotifyInput = (typeof document !== 'undefined' ? document.getElementById('s18-biz-email-notify') : null);

    const businessName = (bizNameInput ? bizNameInput.value : '').trim();
    const repName = (repNameInput ? repNameInput.value : '').trim();
    const phone = (phoneInput ? phoneInput.value : '').trim();

    if (!businessName) {
      if (typeof MachirikuApp !== 'undefined') {
        MachirikuApp.showToast('事業者名・屋号を入力してください');
      }
      if (bizNameInput && bizNameInput.focus) bizNameInput.focus();
      return;
    }

    if (!repName) {
      if (typeof MachirikuApp !== 'undefined') {
        MachirikuApp.showToast('代表者名を入力してください');
      }
      if (repNameInput && repNameInput.focus) repNameInput.focus();
      return;
    }

    if (!phone) {
      if (typeof MachirikuApp !== 'undefined') {
        MachirikuApp.showToast('連絡先電話番号を入力してください');
      }
      if (phoneInput && phoneInput.focus) phoneInput.focus();
      return;
    }
    const bizDigitsOnly = phone.replace(/[\s()（）ー−‐-]/g, '');
    if (!/^\d+$/.test(bizDigitsOnly)) {
      if (typeof MachirikuApp !== 'undefined') {
        MachirikuApp.showToast('電話番号は半角数字で入力してください（英字や記号は使用できません）');
      }
      if (phoneInput && phoneInput.focus) phoneInput.focus();
      return;
    }
    if (bizDigitsOnly.length < 9 || bizDigitsOnly.length > 11) {
      if (typeof MachirikuApp !== 'undefined') {
        MachirikuApp.showToast('電話番号の桁数を確認してください（例: 09012345678）');
      }
      if (phoneInput && phoneInput.focus) phoneInput.focus();
      return;
    }

    const industries = [];
    if (typeof document !== 'undefined') {
      document.querySelectorAll('input[name="preferredIndustry"]:checked').forEach(el => {
        industries.push(el.value);
      });
    }

    const qualifications = [];
    if (typeof document !== 'undefined') {
      document.querySelectorAll('input[name="qualification"]:checked').forEach(el => {
        qualifications.push(el.value);
      });
    }

    const profileData = {
      role: 'business',
      name: repName,
      businessName: businessName,
      representativeName: repName,
      email: emailInput ? emailInput.value.trim() : '',
      phone: phone,
      preferredArea: areaInput ? areaInput.value : '',
      preferredAreaPoints: (typeof document !== 'undefined' ? document.getElementById('s18-biz-area-points')?.value : '') || '',
      employeeCount: empInput ? parseInt(empInput.value, 10) || 1 : 1,
      preferredIndustries: industries,
      managementExperience: mgmtChecked ? mgmtChecked.value : 'なし',
      industryExperience: indChecked ? indChecked.value : '未経験',
      qualifications: qualifications,
      emailNotify: emailNotifyInput ? emailNotifyInput.checked : true,
      isOnboarded: true
    };

    if (store && store.updateUserProfile) {
      store.updateUserProfile(profileData);
    }

    try {
      if (typeof window !== 'undefined' && window.sessionStorage) {
        window.sessionStorage.removeItem('machiriku_onboarding');
      }
    } catch (_) {}

    if (typeof MachirikuApp !== 'undefined') {
      MachirikuApp.showToast('出店事業主の初期設定が完了しました！マチリクへようこそ');
      MachirikuApp.navigate('s01');
    }
  }

  function handleS18OwnerProfileSubmit(event, form) {
    if (event && event.preventDefault) event.preventDefault();

    const repNameInput = (typeof document !== 'undefined' ? document.getElementById('s18-owner-name') : null) || form?.representativeName;
    const companyInput = (typeof document !== 'undefined' ? document.getElementById('s18-owner-company') : null) || form?.company;
    const phoneInput = (typeof document !== 'undefined' ? document.getElementById('s18-owner-phone') : null) || form?.phone;
    const emailInput = (typeof document !== 'undefined' ? document.getElementById('s18-owner-email') : null) || form?.email;
    const emailNotifyInput = (typeof document !== 'undefined' ? document.getElementById('s18-owner-email-notify') : null);

    const repName = (repNameInput ? repNameInput.value : '').trim();
    const phone = (phoneInput ? phoneInput.value : '').trim();
    const companyVal = (companyInput ? companyInput.value : '').trim();

    if (!repName) {
      if (typeof MachirikuApp !== 'undefined') {
        MachirikuApp.showToast('オーナー氏名・代表者名を入力してください');
      }
      if (repNameInput && repNameInput.focus) repNameInput.focus();
      return;
    }

    if (!phone) {
      if (typeof MachirikuApp !== 'undefined') {
        MachirikuApp.showToast('連絡先電話番号を入力してください');
      }
      if (phoneInput && phoneInput.focus) phoneInput.focus();
      return;
    }
    const bizDigitsOnly = phone.replace(/[\s()（）ー−‐-]/g, '');
    if (!/^\d+$/.test(bizDigitsOnly)) {
      if (typeof MachirikuApp !== 'undefined') {
        MachirikuApp.showToast('電話番号は半角数字で入力してください（英字や記号は使用できません）');
      }
      if (phoneInput && phoneInput.focus) phoneInput.focus();
      return;
    }
    if (bizDigitsOnly.length < 9 || bizDigitsOnly.length > 11) {
      if (typeof MachirikuApp !== 'undefined') {
        MachirikuApp.showToast('電話番号の桁数を確認してください（例: 09012345678）');
      }
      if (phoneInput && phoneInput.focus) phoneInput.focus();
      return;
    }

    const industries = [];
    if (typeof document !== 'undefined') {
      document.querySelectorAll('#s18-owner-form input[name="preferredIndustry"]:checked').forEach(el => {
        industries.push(el.value);
      });
    }

    if (industries.length === 0) {
      if (typeof MachirikuApp !== 'undefined') {
        MachirikuApp.showToast('誘致希望業種を少なくとも1つ選択してください');
      }
      return;
    }

    const profileData = {
      role: 'owner',
      name: repName,
      representativeName: repName,
      company: companyVal,
      phone: phone,
      email: emailInput ? emailInput.value.trim() : '',
      preferredIndustries: industries,
      emailNotify: emailNotifyInput ? emailNotifyInput.checked : true,
      isOnboarded: true
    };

    if (store && store.updateUserProfile) {
      store.updateUserProfile(profileData);
    }
    if (store && store.setRole) {
      store.setRole('owner');
    }

    try {
      if (typeof window !== 'undefined' && window.sessionStorage) {
        window.sessionStorage.removeItem('machiriku_onboarding');
      }
    } catch (_) {}

    if (typeof MachirikuApp !== 'undefined') {
      MachirikuApp.showToast('物件オーナーの初期設定が完了しました！マチリクへようこそ');
      MachirikuApp.navigate('s11');
    }
  }

  // =========================================================================
  // S19: 通知・オファー条件設定 (全員)
  // =========================================================================
  const S19_AREA_OPTIONS = [
    { value: 'central-all', label: '宇都宮市中心市街地 全域' },
    { value: 'orion', label: 'オリオン通り・江野町エリア' },
    { value: 'odori', label: '宇都宮駅西口・大通りエリア' },
    { value: 'tobu', label: '東武宇都宮駅・池上町エリア' },
    { value: 'kamagawa', label: '釜川・二荒山神社周辺エリア' }
  ];
  let s19SavedSnapshot = null;
  let s19SnackbarTimer = 0;
  let s19SnackbarPaused = false;

  function s19SupportsPopover() {
    if (typeof HTMLElement === 'undefined') return false;
    return 'popover' in HTMLElement.prototype;
  }

  function s19GetSavedSettings() {
    if (typeof store.getNotificationSettings === 'function') {
      return store.getNotificationSettings();
    }
    return { email: true, line: true, sms: false, area: 'central-all', updatedAt: null };
  }

  function s19Announce(message) {
    if (typeof document === 'undefined') return;
    const announcer = document.getElementById('s19-live-announcer');
    if (announcer) {
      announcer.textContent = '';
      setTimeout(() => {
        announcer.textContent = message;
      }, 30);
    }
  }

  function s19ClearSnackbarTimer() {
    if (s19SnackbarTimer) {
      clearTimeout(s19SnackbarTimer);
      s19SnackbarTimer = 0;
    }
  }

  function s19HideSnackbar() {
    s19ClearSnackbarTimer();
    if (typeof document === 'undefined') return;
    const snackbar = document.getElementById('s19-snackbar');
    if (!snackbar) return;
    if (s19SupportsPopover() && typeof snackbar.hidePopover === 'function') {
      try {
        if (snackbar.matches(':popover-open')) {
          snackbar.hidePopover();
        }
      } catch (_) {}
    }
    snackbar.classList.remove('is-visible');
  }

  function s19ScheduleSnackbarHide() {
    s19ClearSnackbarTimer();
    if (s19SnackbarPaused) return;
    s19SnackbarTimer = setTimeout(() => {
      const snackbar = typeof document !== 'undefined' ? document.getElementById('s19-snackbar') : null;
      if (snackbar && snackbar.contains(document.activeElement)) return;
      s19HideSnackbar();
    }, 3200);
  }

  function s19ShowSnackbar(message) {
    if (typeof document === 'undefined') return;
    const snackbar = document.getElementById('s19-snackbar');
    if (!snackbar) return;
    snackbar.textContent = message;
    if (s19SupportsPopover() && typeof snackbar.showPopover === 'function') {
      try {
        if (!snackbar.matches(':popover-open')) {
          snackbar.showPopover();
        }
      } catch (_) {}
    }
    snackbar.classList.add('is-visible');
    s19Announce(message);
    s19SnackbarPaused = false;
    s19ScheduleSnackbarHide();
  }

  function s19ReadFormValues() {
    const chEmail = document.getElementById('s19-ch-email');
    const chLine = document.getElementById('s19-ch-line');
    const chSms = document.getElementById('s19-ch-sms');
    const areaSelect = document.getElementById('s19-area-select');
    return {
      email: Boolean(chEmail?.checked),
      line: Boolean(chLine?.checked),
      sms: Boolean(chSms?.checked),
      area: areaSelect?.value || 'central-all'
    };
  }

  function renderS19() {
    const saved = s19GetSavedSettings();
    const homeHref = resolveScreenHref('#s01');
    const notifHref = resolveScreenHref('#s06');
    const selfHref = resolveScreenHref('#s19');

    return `
      <section class="screen-view s19-view" id="s19-section" data-screen="S19">
        <div class="s19-shell">
          <nav class="s19-breadcrumb" aria-label="パンくずリスト">
            <ol>
              <li><a href="${escapeHtml(homeHref)}">ホーム</a></li>
              <li><a href="${escapeHtml(notifHref)}">お知らせ</a></li>
              <li><a href="${escapeHtml(selfHref)}" aria-current="page">通知の設定</a></li>
            </ol>
          </nav>

          <header class="s19-page-head">
            <h1 class="s19-page-title">通知の設定</h1>
            <a href="${escapeHtml(notifHref)}" class="s19-back-link">‹ お知らせへ戻る</a>
          </header>

          <form id="s19-settings-form" class="s19-settings-card" novalidate>
            <section class="s19-settings-section" aria-labelledby="s19-sec-channel">
              <h2 class="s19-section-title has-lead" id="s19-sec-channel">通知の受け取り方法</h2>
              <p class="s19-section-lead">ONにした方法で、開店の動き・クーポン・新着物件のお知らせをお届けします。</p>
              <ul class="s19-toggle-list">
                <li>
                  <label class="s19-toggle-row" for="s19-ch-email">
                    <span class="s19-toggle-copy">
                      <span class="s19-toggle-label">メール通知</span>
                      <span class="s19-toggle-sub">登録メールアドレスへ受け取る</span>
                    </span>
                    <span class="s19-switch-wrap">
                      <input type="checkbox" role="switch" class="s19-switch-input" id="s19-ch-email" name="email"${saved.email ? ' checked' : ''}>
                      <span class="s19-switch-track" aria-hidden="true"><span class="s19-switch-thumb"></span></span>
                    </span>
                  </label>
                </li>
                <li>
                  <label class="s19-toggle-row" for="s19-ch-line">
                    <span class="s19-toggle-copy">
                      <span class="s19-toggle-label">LINE連携・プッシュ通知</span>
                      <span class="s19-toggle-sub">スマートフォンへリアルタイムに受け取る</span>
                    </span>
                    <span class="s19-switch-wrap">
                      <input type="checkbox" role="switch" class="s19-switch-input" id="s19-ch-line" name="line"${saved.line ? ' checked' : ''}>
                      <span class="s19-switch-track" aria-hidden="true"><span class="s19-switch-thumb"></span></span>
                    </span>
                  </label>
                </li>
                <li>
                  <label class="s19-toggle-row" for="s19-ch-sms">
                    <span class="s19-toggle-copy">
                      <span class="s19-toggle-label">SMS通知</span>
                      <span class="s19-toggle-sub">緊急の変更など重要なお知らせのみ受け取る</span>
                    </span>
                    <span class="s19-switch-wrap">
                      <input type="checkbox" role="switch" class="s19-switch-input" id="s19-ch-sms" name="sms"${saved.sms ? ' checked' : ''}>
                      <span class="s19-switch-track" aria-hidden="true"><span class="s19-switch-thumb"></span></span>
                    </span>
                  </label>
                </li>
              </ul>
              <p class="s19-section-note">※サイト内「お知らせ」画面への通知は常に表示されます。</p>
            </section>

            <section class="s19-settings-section" aria-labelledby="s19-sec-area">
              <h2 class="s19-section-title" id="s19-sec-area">気になるエリアの新着通知</h2>
              <label class="s19-field-label" for="s19-area-select">対象エリア</label>
              <select id="s19-area-select" name="area" class="s19-select-box">
                ${S19_AREA_OPTIONS.map(opt => `<option value="${escapeHtml(opt.value)}"${saved.area === opt.value ? ' selected' : ''}>${escapeHtml(opt.label)}</option>`).join('')}
              </select>
              <p class="s19-section-note">選んだエリアに新しい空き店舗や要望募集が追加されると、ONにした受け取り方法とお知らせ画面へ届きます。</p>
            </section>

            <div class="s19-card-footer">
              <span class="s19-save-status" id="s19-save-status" role="status" aria-live="polite">保存済み</span>
              <button type="submit" class="s19-btn-save" id="s19-btn-save" disabled>設定を保存する</button>
            </div>
          </form>

          <div class="s19-snackbar" id="s19-snackbar" popover="manual" role="status" aria-live="polite" aria-atomic="true"></div>
          <div class="visually-hidden" id="s19-live-announcer" aria-live="polite" aria-atomic="true"></div>
        </div>
      </section>
    `;
  }

  function syncS19(resetFromStore = true) {
    if (typeof document === 'undefined') return;
    const section = document.getElementById('s19-section');
    if (!section) return;

    const chEmail = document.getElementById('s19-ch-email');
    const chLine = document.getElementById('s19-ch-line');
    const chSms = document.getElementById('s19-ch-sms');
    const areaSelect = document.getElementById('s19-area-select');

    if (resetFromStore || !s19SavedSnapshot) {
      const saved = s19GetSavedSettings();
      s19SavedSnapshot = {
        email: Boolean(saved.email),
        line: Boolean(saved.line),
        sms: Boolean(saved.sms),
        area: saved.area || 'central-all'
      };
      if (chEmail) chEmail.checked = s19SavedSnapshot.email;
      if (chLine) chLine.checked = s19SavedSnapshot.line;
      if (chSms) chSms.checked = s19SavedSnapshot.sms;
      if (areaSelect) areaSelect.value = s19SavedSnapshot.area;
    }

    const current = s19ReadFormValues();
    const dirty = (
      current.email !== s19SavedSnapshot.email ||
      current.line !== s19SavedSnapshot.line ||
      current.sms !== s19SavedSnapshot.sms ||
      current.area !== s19SavedSnapshot.area
    );

    const btnSave = document.getElementById('s19-btn-save');
    const saveStatus = document.getElementById('s19-save-status');
    if (btnSave) btnSave.disabled = !dirty;
    if (saveStatus) {
      saveStatus.textContent = dirty ? '未保存の変更があります' : '保存済み';
      saveStatus.classList.toggle('is-dirty', dirty);
    }
  }

  function initS19() {
    if (typeof document === 'undefined') return;
    const section = document.getElementById('s19-section');
    if (!section) return;

    if (section.dataset.s19Bound !== 'true') {
      section.dataset.s19Bound = 'true';

      ['s19-ch-email', 's19-ch-line', 's19-ch-sms', 's19-area-select'].forEach((id) => {
        const el = document.getElementById(id);
        if (el) {
          el.addEventListener('change', () => syncS19(false));
        }
      });

      const form = document.getElementById('s19-settings-form');
      if (form) {
        form.addEventListener('submit', (e) => {
          e.preventDefault();
          const current = s19ReadFormValues();
          if (
            s19SavedSnapshot &&
            current.email === s19SavedSnapshot.email &&
            current.line === s19SavedSnapshot.line &&
            current.sms === s19SavedSnapshot.sms &&
            current.area === s19SavedSnapshot.area
          ) {
            return;
          }
          if (typeof store.saveNotificationSettings === 'function') {
            const res = store.saveNotificationSettings(current);
            if (res && res.success) {
              s19SavedSnapshot = {
                email: res.settings.email,
                line: res.settings.line,
                sms: res.settings.sms,
                area: res.settings.area
              };
            }
          } else {
            s19SavedSnapshot = { ...current };
          }
          syncS19(false);
          s19ShowSnackbar('通知設定を保存しました');
        });
      }

      const snackbar = document.getElementById('s19-snackbar');
      if (snackbar) {
        snackbar.addEventListener('mouseenter', () => {
          s19SnackbarPaused = true;
          s19ClearSnackbarTimer();
        });
        snackbar.addEventListener('mouseleave', () => {
          s19SnackbarPaused = false;
          if (!snackbar.contains(document.activeElement)) {
            s19ScheduleSnackbarHide();
          }
        });
        snackbar.addEventListener('focusin', () => {
          s19SnackbarPaused = true;
          s19ClearSnackbarTimer();
        });
        snackbar.addEventListener('focusout', (ev) => {
          if (!snackbar.contains(ev.relatedTarget)) {
            s19SnackbarPaused = false;
            s19ScheduleSnackbarHide();
          }
        });
      }
    }

    syncS19(true);
  }

  function destroyS19() {
    s19HideSnackbar();
    s19SavedSnapshot = null;
  }

  // =========================================================================
  // S20: 全33画面一覧・仕様対応表 (設計レビュー専用)
  // =========================================================================
  function renderS20() {
    const screens = data.SCREENS_SPEC;
    const state = store.getState();

    return `
      <section class="screen-view s20-view" data-screen="S20">
        ${renderHeaderBanner("S20", "全33画面一覧・仕様対応マトリクス", "設計レビュー", "企画書・画面設計書・テーブル設計書と完全一致する全33画面の対応一覧です。各ボタンから任意の画面へ直接ジャンプして動作確認できます。")}

        <div class="data-table-wrapper">
          <table class="shadcn-table screen-spec-table">
            <thead>
              <tr>
                <th style="width: 70px;">画面ID</th>
                <th style="width: 200px;">画面名称</th>
                <th style="width: 130px;">対象ロール</th>
                <th>主要仕様・参照設計書</th>
                <th style="width: 140px; text-align: center;">画面へ移動</th>
              </tr>
            </thead>
            <tbody>
              ${screens.map(s => {
                const isCurrent = (typeof window.MachirikuApp !== 'undefined' && window.MachirikuApp.getCurrentScreen) ? window.MachirikuApp.getCurrentScreen() === s.id : false;
                return `
                  <tr class="screen-spec-row ${isCurrent ? 'is-current' : ''}">
                    <td><strong>${s.num}</strong></td>
                    <td><strong>${s.name}</strong></td>
                    <td><span class="badge-status status-voting">${s.roleLabel}</span></td>
                    <td style="font-size:0.875rem; color:var(--text-sub);">
                      ${s.desc}<br>
                      <small style="color:var(--text-muted);">（設計書参照: ${s.refExcel}）</small>
                    </td>
                    <td style="text-align: center;">
                      <button type="button" class="btn-primary" style="font-size:0.875rem; padding:0.3rem 0.65rem;" onclick="MachirikuApp.navigate('${s.id}')">
                        開く 
                      </button>
                    </td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      </section>
    `;
  }

  // =========================================================================
  // S21: 開店支援サービス・開店の相談 (出店事業主)
  // =========================================================================
  const S21_CONSULT_TOPICS = [
    "店舗内装設計・リノベーション",
    "厨房機器・什器リース",
    "宇都宮市中心市街地創業補助金",
    "内装・設備・補助金のまとめて相談"
  ];
  let s21SnackbarTimer = null;
  let s21SnackbarPaused = false;
  let s21ReturnFocusEl = null;
  let s21SwitchingDialogs = false;

  function s21ClearSnackbarTimer() {
    if (s21SnackbarTimer) {
      clearTimeout(s21SnackbarTimer);
      s21SnackbarTimer = null;
    }
  }

  function s21HideSnackbar() {
    s21ClearSnackbarTimer();
    const snackbar = document.getElementById('s21-snackbar');
    if (!snackbar) return;
    snackbar.classList.remove('is-visible');
    if (typeof snackbar.hidePopover === 'function') {
      try {
        if (snackbar.matches(':popover-open')) snackbar.hidePopover();
      } catch (_) {}
    }
  }

  function s21ScheduleSnackbarHide() {
    s21ClearSnackbarTimer();
    if (s21SnackbarPaused) return;
    s21SnackbarTimer = setTimeout(() => {
      s21HideSnackbar();
    }, 3400);
  }

  function s21ShowSnackbar(message) {
    const snackbar = document.getElementById('s21-snackbar');
    const announcer = document.getElementById('s21-live-announcer');
    if (announcer) {
      announcer.textContent = '';
      setTimeout(() => {
        const el = document.getElementById('s21-live-announcer');
        if (el) el.textContent = String(message || '');
      }, 20);
    }
    if (!snackbar) return;
    snackbar.textContent = String(message || '');
    snackbar.classList.add('is-visible');
    if (typeof snackbar.showPopover === 'function') {
      try {
        if (!snackbar.matches(':popover-open')) snackbar.showPopover();
      } catch (_) {}
    }
    s21SnackbarPaused = false;
    s21ScheduleSnackbarHide();
  }

  function s21OpenDialog(dialog) {
    if (!dialog) return;
    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
  }

  function s21CloseDialog(dialog, reason = 'cancel') {
    if (!dialog) return;
    if (typeof dialog.close === 'function') {
      if (dialog.open) dialog.close(reason);
    } else if (dialog.hasAttribute('open')) {
      dialog.removeAttribute('open');
      if (!s21SwitchingDialogs && s21ReturnFocusEl && s21ReturnFocusEl.isConnected) {
        try { s21ReturnFocusEl.focus(); } catch (_) {}
        s21ReturnFocusEl = null;
      }
    }
  }

  function s21OpenConsult(topic, openerEl) {
    const consultDialog = document.getElementById('s21-consult-dialog');
    const catalogDialog = document.getElementById('s21-catalog-dialog');
    const topicSelect = document.getElementById('s21-consult-topic');
    if (!consultDialog) return;
    if (topicSelect && topic && S21_CONSULT_TOPICS.includes(topic)) {
      topicSelect.value = topic;
    }
    s21SwitchingDialogs = true;
    if (catalogDialog && catalogDialog.open) {
      s21CloseDialog(catalogDialog, 'switch');
    }
    s21SwitchingDialogs = false;
    if (openerEl && typeof openerEl.focus === 'function') {
      s21ReturnFocusEl = openerEl;
    }
    s21OpenDialog(consultDialog);
  }

  function s21OpenCatalog(openerEl) {
    const catalogDialog = document.getElementById('s21-catalog-dialog');
    if (!catalogDialog) return;
    if (openerEl && typeof openerEl.focus === 'function') {
      s21ReturnFocusEl = openerEl;
    }
    s21OpenDialog(catalogDialog);
  }

  function s21BindDialogBehavior(dialog) {
    if (!dialog || dialog.dataset?.s21DialogBound === 'true') return;
    if (dialog.dataset) dialog.dataset.s21DialogBound = 'true';
    s04BindDialogLightDismiss(dialog);
    dialog.addEventListener('close', () => {
      if (s21SwitchingDialogs) return;
      const target = s21ReturnFocusEl;
      s21ReturnFocusEl = null;
      if (target && target.isConnected && typeof target.focus === 'function') {
        try { target.focus(); } catch (_) {}
      }
    });
  }

  function renderS21() {
    const homeHref = resolveScreenHref('#s01');
    const selfHref = resolveScreenHref('#s21');
    const propertyTitles = [];
    const seenTitles = new Set();
    (store.getProperties ? store.getProperties() : []).forEach((p) => {
      const title = String(p?.title || '').trim();
      if (title && !seenTitles.has(title)) {
        seenTitles.add(title);
        propertyTitles.push(title);
      }
    });

    const closeIconSvg = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>`;
    const checkIconSvg = `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><polyline points="20 6 9 17 4 12"></polyline></svg>`;

    return `
      <section class="screen-view s21-view" id="s21-section" data-screen="S21">
        <div class="s21-shell">
          <nav class="s21-breadcrumb" aria-label="パンくずリスト">
            <ol>
              <li><a href="${escapeHtml(homeHref)}">ホーム</a></li>
              <li class="s21-breadcrumb-sep" aria-hidden="true">›</li>
              <li><a href="${escapeHtml(selfHref)}" aria-current="page">開店支援</a></li>
            </ol>
          </nav>

          <header class="s21-page-head">
            <h1 class="s21-page-title">開店の相談</h1>
            <p class="s21-page-sub">宇都宮市中心市街地での出店に向けて、内装・設備・補助金の専門サポートを利用できます。</p>
          </header>

          <section class="s21-support-grid" aria-label="開店支援メニュー">
            <article class="s21-support-card">
              <div class="s21-card-top-row">
                <div class="s21-card-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" focusable="false">
                    <path d="M3 21h18"></path>
                    <path d="M5 21V7l8-4v18"></path>
                    <path d="M19 21V11l-6-4"></path>
                    <path d="M9 9v.01"></path>
                    <path d="M9 12v.01"></path>
                    <path d="M9 15v.01"></path>
                  </svg>
                </div>
                <span class="s21-cat-tag">内装・施工</span>
              </div>
              <h2 class="s21-card-title">店舗内装設計・リノベーション</h2>
              <span class="s21-card-highlight">概算見積もり無料</span>
              <p class="s21-card-desc">宇都宮市内の商業店舗実績が豊富な設計・工務店ネットワークをご紹介。物件の条件に合わせた改装プランをご提案します。</p>
              <ul class="s21-card-points">
                <li>${checkIconSvg}<span>現地確認・概算見積もりに対応</span></li>
                <li>${checkIconSvg}<span>飲食・物販・サロン等の施工実績</span></li>
              </ul>
              <div class="s21-card-cta-wrap">
                <button type="button" class="s21-btn-card s21-btn-card-outline" data-s21-consult="店舗内装設計・リノベーション">相談を申し込む</button>
              </div>
            </article>

            <article class="s21-support-card">
              <div class="s21-card-top-row">
                <div class="s21-card-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" focusable="false">
                    <rect x="4" y="3" width="16" height="18" rx="2"></rect>
                    <line x1="4" y1="10" x2="20" y2="10"></line>
                    <line x1="8" y1="6.5" x2="8.01" y2="6.5"></line>
                    <line x1="8" y1="14" x2="8" y2="17"></line>
                  </svg>
                </div>
                <span class="s21-cat-tag">設備・リース</span>
              </div>
              <h2 class="s21-card-title">厨房機器・什器リース</h2>
              <span class="s21-card-highlight">初期投資を抑えて導入</span>
              <p class="s21-card-desc">製氷機・冷凍冷蔵庫・フライヤーなどの厨房機器を月額サブスクリプションで導入でき、開業時の資金負担を軽減します。</p>
              <ul class="s21-card-points">
                <li>${checkIconSvg}<span>製氷機・冷凍冷蔵庫・フライヤー完備</span></li>
                <li>${checkIconSvg}<span>保守・交換サポート付きプランあり</span></li>
              </ul>
              <div class="s21-card-cta-wrap">
                <button type="button" class="s21-btn-card s21-btn-card-outline" id="s21-btn-open-catalog">カタログを見る</button>
              </div>
            </article>

            <article class="s21-support-card is-featured">
              <div class="s21-card-top-row">
                <div class="s21-card-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" focusable="false">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                    <polyline points="14 2 14 8 20 8"></polyline>
                    <line x1="9" y1="15" x2="15" y2="15"></line>
                    <line x1="9" y1="11" x2="13" y2="11"></line>
                  </svg>
                </div>
                <span class="s21-cat-tag">資金・補助金</span>
              </div>
              <h2 class="s21-card-title">宇都宮市中心市街地創業補助金</h2>
              <span class="s21-card-highlight">最大150万円の改装費補助</span>
              <p class="s21-card-desc">空き店舗活用を対象とした補助金の要件確認から申請書類の作成まで、専門の税理士が伴走してサポートします。</p>
              <ul class="s21-card-points">
                <li>${checkIconSvg}<span>補助対象要件の事前チェック</span></li>
                <li>${checkIconSvg}<span>専門税理士による申請書類サポート</span></li>
              </ul>
              <div class="s21-card-cta-wrap">
                <button type="button" class="s21-btn-card s21-btn-card-primary" data-s21-consult="宇都宮市中心市街地創業補助金">補助金について相談する</button>
              </div>
            </article>
          </section>

          <section class="s21-bundle-banner" aria-label="まとめて相談">
            <div class="s21-bundle-copy">
              <h2>どれから進めればよいか迷っている方へ</h2>
              <p>内装・設備・補助金の組み合わせや進め方を、検討段階に合わせてまとめて相談できます（無料）。</p>
            </div>
            <button type="button" class="s21-btn-bundle" data-s21-consult="内装・設備・補助金のまとめて相談">まとめて相談する</button>
          </section>
        </div>

        <dialog class="s21-dialog" id="s21-consult-dialog" closedby="any" aria-labelledby="s21-consult-modal-title">
          <div class="s21-modal-panel">
            <div class="s21-modal-header">
              <h3 id="s21-consult-modal-title">相談を申し込む</h3>
              <button type="button" class="s21-modal-close-btn" data-s21-close-dialog="s21-consult-dialog" aria-label="閉じる">
                ${closeIconSvg}
              </button>
            </div>
            <div class="s21-modal-body">
              <form id="s21-consult-form">
                <div class="s21-form-group">
                  <label class="s21-form-label" for="s21-consult-topic">相談メニュー</label>
                  <select id="s21-consult-topic" name="topic" class="s21-form-control s21-select">
                    ${S21_CONSULT_TOPICS.map(topic => `<option value="${escapeHtml(topic)}">${escapeHtml(topic)}</option>`).join('')}
                  </select>
                </div>
                <div class="s21-form-group">
                  <label class="s21-form-label" for="s21-consult-property">検討中の物件（任意）</label>
                  <input type="text" id="s21-consult-property" name="propertyTitle" class="s21-form-control" list="s21-property-datalist" placeholder="例：オリオン通りサウスビル 1階/101" maxlength="120" />
                  <datalist id="s21-property-datalist">
                    ${propertyTitles.map(t => `<option value="${escapeHtml(t)}"></option>`).join('')}
                  </datalist>
                </div>
                <div class="s21-form-group">
                  <label class="s21-form-label" for="s21-consult-note">相談内容・ご質問</label>
                  <textarea id="s21-consult-note" name="note" class="s21-form-control" placeholder="業種や開業予定時期、気になっている点をご記入ください。" maxlength="1000"></textarea>
                </div>
                <div class="s21-modal-actions">
                  <button type="button" class="s21-btn-modal-cancel" data-s21-close-dialog="s21-consult-dialog">キャンセル</button>
                  <button type="submit" class="s21-btn-modal-submit">この内容で申し込む</button>
                </div>
              </form>
            </div>
          </div>
        </dialog>

        <dialog class="s21-dialog" id="s21-catalog-dialog" closedby="any" aria-labelledby="s21-catalog-modal-title">
          <div class="s21-modal-panel">
            <div class="s21-modal-header">
              <h3 id="s21-catalog-modal-title">厨房機器・什器リース カタログ（抜粋）</h3>
              <button type="button" class="s21-modal-close-btn" data-s21-close-dialog="s21-catalog-dialog" aria-label="閉じる" autofocus>
                ${closeIconSvg}
              </button>
            </div>
            <div class="s21-modal-body">
              <ul class="s21-catalog-list">
                <li class="s21-catalog-item">
                  <div class="s21-catalog-info">
                    <strong>アンダーカウンター製氷機（25kg）</strong>
                    <span>保守点検付き・カフェ／バー向け</span>
                  </div>
                  <span class="s21-catalog-price">月額 ¥6,800〜</span>
                </li>
                <li class="s21-catalog-item">
                  <div class="s21-catalog-info">
                    <strong>業務用 縦型冷凍冷蔵庫（4ドア）</strong>
                    <span>省エネインバーター・搬入設置対応</span>
                  </div>
                  <span class="s21-catalog-price">月額 ¥11,500〜</span>
                </li>
                <li class="s21-catalog-item">
                  <div class="s21-catalog-info">
                    <strong>卓上・自立ガスフライヤー（18L）</strong>
                    <span>飲食店・惣菜デリ向け</span>
                  </div>
                  <span class="s21-catalog-price">月額 ¥5,900〜</span>
                </li>
                <li class="s21-catalog-item">
                  <div class="s21-catalog-info">
                    <strong>対面冷蔵ショーケース（900mm）</strong>
                    <span>ベーカリー・スイーツ・デリ向け</span>
                  </div>
                  <span class="s21-catalog-price">月額 ¥9,200〜</span>
                </li>
              </ul>
              <div class="s21-modal-actions">
                <button type="button" class="s21-btn-modal-cancel" data-s21-close-dialog="s21-catalog-dialog">閉じる</button>
                <button type="button" class="s21-btn-modal-submit" id="s21-btn-catalog-to-consult">リースを相談する</button>
              </div>
            </div>
          </div>
        </dialog>

        <div class="s21-snackbar" id="s21-snackbar" popover="manual"></div>
        <div class="sr-only" id="s21-live-announcer" role="status" aria-live="polite" aria-atomic="true"></div>
      </section>
    `;
  }

  function syncS21() {
    // 現在のS21表示は静的支持メニューのため追加同期は不要
  }

  function initS21() {
    if (typeof document === 'undefined') return;
    const section = document.getElementById('s21-section');
    if (!section) return;

    if (section.dataset.s21Bound !== 'true') {
      section.dataset.s21Bound = 'true';

      const consultDialog = document.getElementById('s21-consult-dialog');
      const catalogDialog = document.getElementById('s21-catalog-dialog');
      s21BindDialogBehavior(consultDialog);
      s21BindDialogBehavior(catalogDialog);

      section.querySelectorAll('[data-s21-consult]').forEach((btn) => {
        btn.addEventListener('click', () => {
          s21OpenConsult(btn.getAttribute('data-s21-consult') || S21_CONSULT_TOPICS[0], btn);
        });
      });

      const openCatalogBtn = document.getElementById('s21-btn-open-catalog');
      if (openCatalogBtn) {
        openCatalogBtn.addEventListener('click', () => s21OpenCatalog(openCatalogBtn));
      }

      const catalogToConsultBtn = document.getElementById('s21-btn-catalog-to-consult');
      if (catalogToConsultBtn) {
        catalogToConsultBtn.addEventListener('click', () => {
          s21OpenConsult('厨房機器・什器リース', openCatalogBtn || catalogToConsultBtn);
        });
      }

      section.querySelectorAll('[data-s21-close-dialog]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-s21-close-dialog');
          const dlg = id ? document.getElementById(id) : null;
          s21CloseDialog(dlg, 'cancel');
        });
      });

      const consultForm = document.getElementById('s21-consult-form');
      if (consultForm) {
        consultForm.addEventListener('submit', (e) => {
          e.preventDefault();
          const topicEl = document.getElementById('s21-consult-topic');
          const propEl = document.getElementById('s21-consult-property');
          const noteEl = document.getElementById('s21-consult-note');
          const rawTopic = topicEl ? topicEl.value : S21_CONSULT_TOPICS[0];
          const topic = S21_CONSULT_TOPICS.includes(rawTopic) ? rawTopic : S21_CONSULT_TOPICS[0];
          const propertyTitle = propEl ? propEl.value : '';
          const note = noteEl ? noteEl.value : '';

          if (typeof store.submitSupportConsultation === 'function') {
            store.submitSupportConsultation({ topic, propertyTitle, note });
          }

          s21CloseDialog(consultDialog, 'submit');
          consultForm.reset();
          s21ShowSnackbar(`「${topic}」の相談申し込みを受け付けました`);
        });
      }

      const snackbar = document.getElementById('s21-snackbar');
      if (snackbar) {
        snackbar.addEventListener('mouseenter', () => {
          s21SnackbarPaused = true;
          s21ClearSnackbarTimer();
        });
        snackbar.addEventListener('mouseleave', () => {
          s21SnackbarPaused = false;
          if (!snackbar.contains(document.activeElement)) {
            s21ScheduleSnackbarHide();
          }
        });
        snackbar.addEventListener('focusin', () => {
          s21SnackbarPaused = true;
          s21ClearSnackbarTimer();
        });
        snackbar.addEventListener('focusout', (ev) => {
          if (!snackbar.contains(ev.relatedTarget)) {
            s21SnackbarPaused = false;
            s21ScheduleSnackbarHide();
          }
        });
      }
    }

    syncS21();
  }

  function destroyS21() {
    s21HideSnackbar();
    s21ReturnFocusEl = null;
    s21SwitchingDialogs = false;
    ['s21-consult-dialog', 's21-catalog-dialog'].forEach((id) => {
      const dlg = typeof document !== 'undefined' ? document.getElementById(id) : null;
      if (dlg) s21CloseDialog(dlg, 'navigate');
    });
  }

  // =========================================================================
  // S22: 来店アンケート管理 (出店事業主)
  // =========================================================================
  function renderS22() {
    const state = store.getState();
    const surveys = state.surveys || [];
    if (!surveys.length) return renderEmptyState('S22', 'アンケートはまだありません', '店舗・物件を選んで、確認用のアンケートを作成できます。', '#s23', 'アンケートをつくる');

    return `
      <section class="screen-view s22-view" data-screen="S22">
        ${renderHeaderBanner("S22", "来店アンケート管理", "出店事業主", "店舗で回答してもらうアンケートの作成、公開、回答数、集計を管理します。")}

        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1.5rem;">
          <div style="font-weight:700;">管理アンケート数: <strong>${surveys.length}</strong> 件</div>
          <button type="button" class="btn-primary" onclick="MachirikuApp.navigate('s23')">＋ 新しいアンケートを作成</button>
        </div>

        <div style="display:flex; flex-direction:column; gap:1.25rem;">
          ${surveys.map(s => `
            <div class="detail-card" style="display:flex; justify-content:space-between; align-items:center;">
              <div>
                <div style="display:flex; gap:0.5rem; margin-bottom:0.25rem;">
                  <span class="badge-status status-opened">${s.statusLabel}</span>
                  <span style="font-size:0.875rem; color:var(--text-muted);">作成日: ${s.createdAt}</span>
                </div>
                <h3 style="font-size:1.1rem; font-weight:800;">${s.title}</h3>
                <div style="font-size:0.875rem; color:var(--text-sub); margin-top:0.25rem;">
                  対象店舗: <strong>${s.storeName}</strong> / 設問数: ${s.questions.length}問
                </div>
                <div style="font-size:0.88rem; color:var(--primary-700); font-weight:700; margin-top:0.35rem;">
                  平均満足度: ${s.ratingAvg} / 5.0 （回答累計: ${s.responseCount}件）
                </div>
              </div>
              <div style="display:flex; gap:0.6rem;">
                <button type="button" class="btn-secondary" onclick="MachirikuApp.navigate('s25', { id: '${s.id}' })">QRコード表示</button>
                <button type="button" class="btn-primary" onclick="MachirikuApp.navigate('s27', { id: '${s.id}' })">集計結果を見る</button>
              </div>
            </div>
          `).join("")}
        </div>
      </section>
    `;
  }

  // =========================================================================
  // S23: 来店アンケート作成 (formrun 仕様)
  // =========================================================================
  function renderS23() {
    const state = store.getState();
    const candidateProps = state.properties.filter(p => p.status === "opened" || p.status === "preparing");
    const activeStores = candidateProps.length > 0 ? candidateProps : state.properties;

    return `
      <section class="screen-view s23-view" data-screen="S23">
        ${renderHeaderBanner("S23", "来店アンケート作成", "出店事業主", "お客様の声を集めるアンケートを作成します。総合満足度(固定必須)に加え、独自の質問を追加できます。", [{ label: "アンケート管理", hash: "#s22" }])}

        <div class="form-stepper-box">
          <form onsubmit="event.preventDefault(); MachirikuScreens.handleCreateSurveySubmit(this);">
            <div class="form-group" style="margin-bottom:1rem;">
              <label for="field-53">対象店舗・物件</label>
              <select id="field-53" name="storeSelect" class="form-select">
                ${activeStores.map(p => `<option value="${p.id}">${escapeHtml(p.title)}</option>`).join("")}
              </select>
            </div>
            <div class="form-group" style="margin-bottom:1rem;">
              <label for="field-54">アンケートタイトル *必須</label>
              <input id="field-54" type="text" name="title" class="form-control" required value="【新作】ご来店アンケート">
            </div>
            <div class="form-group" style="margin-bottom:1.25rem;">
              <label for="field-55">説明文・お礼クーポンの案内</label>
              <textarea id="field-55" name="description" class="form-control" rows="2">今後のお店づくりの参考に、ご感想をお聞かせください。</textarea>
            </div>

            <!-- Q1: 固定必須 5段階満足度 -->
            <div style="background-color:var(--bg-subtle);   padding:1rem; margin-bottom:1rem;">
              <span class="badge-status status-voting">Q1 (固定・必須)</span>
              <div style="font-weight:700; margin-top:0.4rem;">本日の店舗の総合満足度をお聞かせください（1〜5）</div>
            </div>

            <!-- Q2: 独自質問 -->
            <div style="background-color:var(--bg-card);   padding:1rem; margin-bottom:1.5rem;">
              <span class="badge-status status-reviewing">Q2 (選択式)</span>
              <div class="form-group" style="margin-top:0.4rem;">
                <label for="field-56">質問文</label>
                <input id="field-56" type="text" name="q2Text" class="form-control" value="本日ご注文いただいたメインメニューは何ですか？">
              </div>
            </div>

            <div style="display:flex; justify-content:flex-end; gap:1rem;">
              <button type="button" class="btn-secondary" onclick="MachirikuApp.navigate('s22')">戻る</button>
              <button type="submit" class="btn-primary" style="padding:0.75rem 2rem;">確認画面へ進む </button>
            </div>
          </form>
        </div>
      </section>
    `;
  }

  // =========================================================================
  // S24: アンケート公開前確認 (出店事業主)
  // =========================================================================
  function renderS24(params) {
    const surveyId = params?.id || store.getState().surveys[0]?.id || "srv-001";
    const survey = store.getSurveyById(surveyId) || store.getState().surveys[0];
    if (!survey) return renderEmptyState('S24', "アンケートが見つかりません", "アンケート一覧から、対象のお店を選び直してください。", "#s22", "アンケート一覧へ");

    return `
      <section class="screen-view s24-view" data-screen="S24">
        ${renderHeaderBanner("S24", "アンケート公開前確認・プレビュー", "出店事業主", "お客様が実際にスマホで回答する画面のプレビューを確認し、公開を確定します。", [{ label: "アンケート作成", hash: "#s23" }])}

        <div class="form-stepper-box">
          <div style="border:2px solid var(--primary-600);  padding:1.5rem; margin-bottom:1.5rem; background-color:var(--bg-card);">
            <div style="text-align:center; font-weight:800; font-size:1.15rem; margin-bottom:0.5rem; color:var(--primary-800);">
              スマホ回答プレビュー画面: 『${escapeHtml(survey.title)}』
            </div>
            <div style="font-size:0.875rem; color:var(--text-sub); text-align:center; margin-bottom:1rem;">
              店舗: <strong>${escapeHtml(survey.storeName)}</strong> / ${escapeHtml(survey.description)}
            </div>
            <div style="background-color:var(--bg-subtle); padding:1rem;  font-size:0.88rem; margin-bottom:0.75rem; ">
              <strong>Q1.</strong> 本日の店舗の総合満足度をお聞かせください 
            </div>
            ${survey.questions.filter(q => q.id !== 'q1').map((q, idx) => `
              <div style="background-color:var(--bg-subtle); padding:1rem;  font-size:0.88rem; margin-bottom:0.5rem; ">
                <strong>Q${idx + 2}.</strong> ${escapeHtml(q.text)} (${q.type === 'choice' ? '選択式' : '自由記述'})
              </div>
            `).join("")}
          </div>

          <div style="display:flex; justify-content:flex-end; gap:1rem;">
            <button type="button" class="btn-secondary" onclick="MachirikuApp.navigate('s23')">修正する</button>
            <button type="button" class="btn-primary" style="padding:0.75rem 2rem;" onclick="MachirikuScreens.handlePublishSurveyConfirm('${survey.id}')">
              公開してQRコードを発行する 
            </button>
          </div>
        </div>
      </section>
    `;
  }

  // =========================================================================
  // S25: 店内掲示用QRコード (卓上POP A4/スタンド印刷用レイアウト)
  // =========================================================================
  function renderS25(params) {
    const surveyId = params?.id || store.getState().surveys[0]?.id || "srv-001";
    const state = store.getState();
    const survey = state.surveys.find(s => s.id === surveyId) || state.surveys[0];
    if (!survey) return renderEmptyState('S25', "アンケートが見つかりません", "アンケート一覧から、対象のお店を選び直してください。", "#s22", "アンケート一覧へ");

    return `
      <section class="screen-view s25-view" data-screen="S25">
        ${renderHeaderBanner("S25", "店内掲示用 QRコード卓上POP", "出店事業主", "店内のテーブルやレジ横に設置できる印刷用POPです。スマホで読み取るとアンケート画面が開きます。", [{ label: "アンケート管理", hash: "#s22" }])}

        <div style="text-align:center; margin-bottom:1.5rem;" class="btn-print-hide">
          <button type="button" class="btn-primary" onclick="window.print()">この卓上POPを印刷する (Ctrl+P)</button>
          <button type="button" class="btn-secondary" style="margin-left:0.5rem;" onclick="MachirikuApp.navigate('s26', { id: '${survey.id}' })">
            住民として回答画面を開く 
          </button>
        </div>

        <!-- 卓上POP A4 / スタンド印刷用レイアウト (印刷CSS対応) -->
        <div class="tabletop-pop-preview" id="tabletop-pop-preview">
          <div class="pop-store-title">${escapeHtml(survey.storeName)}</div>
          <div class="pop-catchcopy">ご来店の感想をお聞かせください</div>
          
          <div class="pop-qr-wrapper">
            <div id="survey-qr-container"></div>
          </div>

          <div style="font-size:0.875rem; color:var(--text-sub); margin-bottom:1rem;">
            スマホの標準カメラで上記QRコードを読み取ってください
          </div>

          <div class="pop-incentive-box">
            ${state.coupons.find(c => c.id === survey.rewardCouponId)?.discountValue ? `回答のお礼: ${escapeHtml(state.coupons.find(c => c.id === survey.rewardCouponId).discountValue)}` : 'ご協力ありがとうございます。'}
          </div>

          <div class="pop-fold-line"></div>
          <div style="font-size:0.875rem; color:var(--text-muted);">
            マチリク店舗支援システム / 宇都宮中心市街地活性化
          </div>
        </div>
      </section>
    `;
  }

  // =========================================================================
  // S26: 来店後アンケート回答 (地域住民)
  // =========================================================================
  function renderS26(params) {
    const surveyId = params?.id || "srv-001";
    const state = store.getState();
    const survey = state.surveys.find(s => s.id === surveyId) || state.surveys[0];
    if (!survey) return renderEmptyState('S26', "アンケートが見つかりません", "アンケート一覧から、対象のお店を選び直してください。", "#s22", "アンケート一覧へ");
    const isAnswered = state.currentUser.answeredSurveys?.includes(survey.id);

    return `
      <section class="screen-view s26-view" data-screen="S26">
        ${renderHeaderBanner("S26", "来店アンケート回答", "地域住民", "ご来店いただきありがとうございます。率直なご感想をお聞かせください。回答完了でクーポンを獲得できます。")}

        <div class="form-stepper-box" style="max-width:600px;">
          <div style="text-align:center; margin-bottom:1.5rem;">
            <h2 style="font-size:1.25rem; font-weight:800; color:var(--primary-800);">${escapeHtml(survey.storeName)}</h2>
            <p style="font-size:0.875rem; color:var(--text-sub); margin-top:0.35rem;">${escapeHtml(survey.description)}</p>
          </div>

          ${isAnswered ? `
            <div style="background-color:var(--primary-50);  padding:1.5rem;  text-align:center; margin-bottom:1.5rem;">
              
              <h3 style="font-size:1.1rem; font-weight:800; color:var(--primary-700); margin-bottom:0.4rem;">ご回答ありがとうございました。</h3>
              <p style="font-size:0.875rem; color:var(--primary-700); margin-bottom:1rem;">
                ${survey.rewardCouponId && state.coupons.some(c => c.id === survey.rewardCouponId) ? 'お礼のクーポンを、受け取ったクーポンから確認できます。' : 'ご感想はお店の運営に役立てます。'}
              </p>
              ${state.coupons.some(c => c.id === survey.rewardCouponId) ? `<a class="btn-primary" href="${escapeHtml(resolveScreenHref('#s30'))}">クーポンを確認する</a>` : '<a class="btn-primary" href="#s01">物件一覧へ</a>'}
            </div>
          ` : `
            <form onsubmit="event.preventDefault(); MachirikuScreens.handleSurveyResponseSubmit('${survey.id}', this);">
              <!-- Q1: 総合満足度 (スターレーティング) -->
              <div style="background-color:var(--bg-card);   padding:1.25rem; margin-bottom:1.25rem;">
                <label style="font-size:0.95rem; font-weight:800; color:var(--text-main); display:block; margin-bottom:0.5rem;">
                  Q1. 本日の総合満足度をお聞かせください *必須
                </label>
                <div style="display:flex; justify-content:center; gap:0.5rem; font-size:2rem; cursor:pointer;" id="star-rating-box">
                  <span onclick="MachirikuScreens.setRating(1)"></span>
                  <span onclick="MachirikuScreens.setRating(2)"></span>
                  <span onclick="MachirikuScreens.setRating(3)"></span>
                  <span onclick="MachirikuScreens.setRating(4)"></span>
                  <span onclick="MachirikuScreens.setRating(5)" style="color:var(--warning-text);"></span>
                </div>
                <input type="hidden" name="rating" id="survey-rating-val" value="5">
              </div>

              <!-- Q2: メニュー選択 -->
              <div style="background-color:var(--bg-card);   padding:1.25rem; margin-bottom:1.25rem;">
                <label style="font-size:0.95rem; font-weight:800; color:var(--text-main); display:block; margin-bottom:0.5rem;" for="field-57">
                  Q2. 本日ご注文いただいたメニュー
                </label>
                <select id="field-57" name="q2" class="form-select">
                  <option value="宇都宮ネギとマルゲリータピッツァ">宇都宮ネギとマルゲリータピッツァ</option>
                  <option value="4種チーズと栃乙女蜂蜜のクアトロ">4種チーズと栃乙女蜂蜜のクアトロ</option>
                  <option value="日光クラフト生ビール">日光クラフト生ビール</option>
                  <option value="ランチセット">ランチセット</option>
                </select>
              </div>

              <!-- Q3: 自由コメント -->
              <div style="background-color:var(--bg-card);   padding:1.25rem; margin-bottom:1.5rem;">
                <label style="font-size:0.95rem; font-weight:800; color:var(--text-main); display:block; margin-bottom:0.5rem;" for="field-58">
                  Q3. ご感想・スタッフへのメッセージ（任意）
                </label>
                <textarea id="field-58" name="comment" class="form-control" rows="3" placeholder="ピッツァの生地がもちもちでとても美味しかったです。"></textarea>
              </div>

              <button type="submit" class="btn-primary" style="width:100%; padding:0.85rem; font-size:1.05rem;">
                回答を送信する
              </button>
            </form>
          `}
        </div>
      </section>
    `;
  }

  // =========================================================================
  // S27: 来店アンケート集計 (shadcn/ui Blocks 仕様)
  // =========================================================================
  function renderS27(params) {
    const surveyId = params?.id || "srv-001";
    const state = store.getState();
    const survey = state.surveys.find(s => s.id === surveyId) || state.surveys[0];
    if (!survey) return renderEmptyState('S27', "アンケートが見つかりません", "アンケート一覧から、対象のお店を選び直してください。", "#s22", "アンケート一覧へ");
    const responses = survey.responses || [];
    const coupon = state.coupons.find(c => c.id === survey.rewardCouponId);
    const issued = coupon?.issuedCount || 0;
    const used = coupon?.usedCount || 0;
    const usageRate = issued > 0 ? `${Math.round(used / issued * 1000) / 10}%` : '—';

    return `
      <section class="screen-view s27-view" data-screen="S27">
        ${renderHeaderBanner("S27", "来店アンケート集計ダッシュボード", "出店事業主", "お客様からの回答結果・満足度評価・生の声のクロス集計ダッシュボードです。", [{ label: "アンケート管理", hash: "#s22" }])}

        <div class="shadcn-dashboard">
          <div class="metrics-kpi-grid metrics-three">
            <div class="metric-card">
              <div class="metric-card-top"><span>回答総数</span><span></span></div>
              <div class="metric-card-val">${survey.responseCount} <span style="font-size:1rem;">件</span></div>
              <div class="metric-card-footer">${escapeHtml(survey.storeName)}</div>
            </div>
            <div class="metric-card">
              <div class="metric-card-top"><span>平均満足度</span><span></span></div>
              <div class="metric-card-val">${survey.responseCount > 0 ? survey.ratingAvg : '—'} <small style="font-size:1rem; color:var(--text-muted);">/ 5.0</small></div>
              <div class="metric-card-footer">${survey.responseCount > 0 ? '回答者による5段階評価' : '回答が集まると表示されます'}</div>
            </div>
            <div class="metric-card">
              <div class="metric-card-top"><span>クーポン利用率</span><span></span></div>
              <div class="metric-card-val">${usageRate}</div>
              <div class="metric-card-footer">${used}件利用 / ${issued}件配布</div>
            </div>
          </div>

          <!-- 回答者からの生の声・フィードバック一覧 -->
          <div class="detail-card">
            <h3 class="detail-card-title">最新の来店者フィードバック一覧</h3>
            <div style="display:flex; flex-direction:column; gap:0.75rem;">
              ${responses.length ? responses.map(r => `
                <div class="quote-bubble">
                  <div style="display:flex; justify-content:space-between; margin-bottom:0.35rem;">
                    <span class="response-score">満足度 ${r.rating} / 5</span>
                    <span style="font-size:0.875rem; color:var(--text-muted);">${r.age} ${r.gender} - ${r.date}</span>
                  </div>
                  <div style="font-size:0.88rem; color:var(--text-main); font-weight:600; margin-bottom:0.25rem;">
                    注文: ${r.q2}
                  </div>
                  ${r.comment ? `<p style="font-size:0.875rem; color:var(--text-sub);">“${r.comment}”</p>` : ''}
                </div>
              `).join("") : '<p class="sample-note">まだ回答がありません。店内にQRコードを掲示して、感想を集めましょう。</p>'}
            </div>
          </div>
        </div>
      </section>
    `;
  }

  // =========================================================================
  // S28: クーポン作成・配布管理 (STORES 仕様)
  // =========================================================================
  // =========================================================================
  // S28: クーポン管理 (KPI / 状態・店舗・キーワード絞り込み / 詳細・停止再開モーダル)
  // =========================================================================
  const s28FilterState = {
    status: 'ALL',
    keyword: '',
    store: 'ALL'
  };

  function getS28TodayIso() {
    return formatLocalIsoDate(new Date());
  }

  function isS28Unlimited(c) {
    return Boolean(c && (c.unlimited === true || c.maxLimit == null || Number(c.maxLimit) <= 0));
  }

  function computeS28Status(c, todayIso = getS28TodayIso()) {
    if (c.expireDate && c.expireDate < todayIso) {
      return { key: 'ENDED', label: '期限終了', cls: 'is-ended' };
    }
    const unlimited = isS28Unlimited(c);
    const maxLimit = Number(c.maxLimit);
    if (!unlimited && Number.isFinite(maxLimit) && maxLimit > 0 && (Number(c.usedCount) || 0) >= maxLimit) {
      return { key: 'ENDED', label: '上限終了', cls: 'is-ended' };
    }
    if (c.status === 'stopped' || c.manualPaused === true) {
      return { key: 'PAUSED', label: '停止中', cls: 'is-paused' };
    }
    return { key: 'ACTIVE', label: '配布中', cls: 'is-active' };
  }

  function getS28TargetMeta(c, appState) {
    if (c.targetType === 'survey_respondent') {
      const linkedCount = (appState?.surveys || []).filter(s => s && s.rewardCouponId === c.id).length;
      return {
        label: '来店後アンケートの回答者',
        sub: linkedCount > 0 ? `来店アンケートのお礼に設定中（${linkedCount}件）` : '来店アンケート画面で設定可能'
      };
    }
    if (c.targetType === 'all_voters') {
      const prop = c.propId ? store.getPropertyById(c.propId) : null;
      const voters = Math.max(0, Number(prop?.votesCount) || 0);
      return {
        label: c.targetLabel || 'この空き店舗に投票した住民',
        sub: voters > 0 ? `${voters.toLocaleString('ja-JP')}人へ一斉配布済み` : '投票住民へ配布済み'
      };
    }
    return {
      label: c.targetLabel || 'マチリク登録住民全員',
      sub: '約1,200人へ配布済み'
    };
  }

  function renderS28() {
    const homeHref = resolveScreenHref('#s01');
    const createHref = resolveScreenHref('#s29');

    return `
      <section class="screen-view s28-view" data-screen="S28">
        <div class="s28-shell">
          <nav class="s28-breadcrumb" aria-label="パンくずリスト">
            <a class="s28-breadcrumb-link" href="${escapeHtml(homeHref)}">ホーム</a>
            <span class="s28-breadcrumb-sep" aria-hidden="true">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
            </span>
            <span class="s28-breadcrumb-current" aria-current="page">クーポン管理</span>
          </nav>

          <div class="s28-page-head">
            <h1 class="s28-page-title">クーポンの管理</h1>
            <a class="s28-btn-primary" href="${escapeHtml(createHref)}" id="s28-create-coupon-btn">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              新しいクーポンをつくる
            </a>
          </div>

          <section class="s28-kpi-grid" aria-label="クーポンの全体指標">
            <div class="s28-kpi-card">
              <div class="s28-kpi-label">
                <span>配布中クーポン</span>
                <span class="s28-kpi-live-pill" id="s28-kpi-live-pill" hidden><span class="s28-kpi-live-dot" aria-hidden="true"></span>稼働中</span>
              </div>
              <div class="s28-kpi-value-row">
                <span class="s28-kpi-num" id="s28-kpi-active">0</span>
                <span class="s28-kpi-unit">件</span>
              </div>
            </div>

            <div class="s28-kpi-card">
              <div class="s28-kpi-label"><span>管理クーポン総数</span></div>
              <div class="s28-kpi-value-row">
                <span class="s28-kpi-num" id="s28-kpi-total">0</span>
                <span class="s28-kpi-unit">件</span>
              </div>
            </div>

            <div class="s28-kpi-card">
              <div class="s28-kpi-label"><span>累計利用数</span></div>
              <div class="s28-kpi-value-row">
                <span class="s28-kpi-num" id="s28-kpi-used">0</span>
                <span class="s28-kpi-unit">回</span>
              </div>
            </div>

            <div class="s28-kpi-card">
              <div class="s28-kpi-label"><span>アンケートお礼連携</span></div>
              <div class="s28-kpi-value-row">
                <span class="s28-kpi-num" id="s28-kpi-survey">0</span>
                <span class="s28-kpi-unit">件</span>
              </div>
            </div>
          </section>

          <section class="s28-toolbar-panel" id="s28-toolbar-panel" aria-label="クーポンの絞り込み">
            <div class="s28-toolbar-top">
              <div class="s28-status-tabs" role="group" aria-label="状態で絞り込み">
                <button type="button" class="s28-tab-btn${s28FilterState.status === 'ALL' ? ' is-active' : ''}" aria-pressed="${s28FilterState.status === 'ALL'}" data-s28-status="ALL">
                  すべて <span class="s28-tab-count" id="s28-count-all">0</span>
                </button>
                <button type="button" class="s28-tab-btn${s28FilterState.status === 'ACTIVE' ? ' is-active' : ''}" aria-pressed="${s28FilterState.status === 'ACTIVE'}" data-s28-status="ACTIVE">
                  配布中 <span class="s28-tab-count" id="s28-count-active">0</span>
                </button>
                <button type="button" class="s28-tab-btn${s28FilterState.status === 'PAUSED' ? ' is-active' : ''}" aria-pressed="${s28FilterState.status === 'PAUSED'}" data-s28-status="PAUSED">
                  停止中 <span class="s28-tab-count" id="s28-count-paused">0</span>
                </button>
                <button type="button" class="s28-tab-btn${s28FilterState.status === 'ENDED' ? ' is-active' : ''}" aria-pressed="${s28FilterState.status === 'ENDED'}" data-s28-status="ENDED">
                  終了 <span class="s28-tab-count" id="s28-count-ended">0</span>
                </button>
              </div>
              <div class="s28-result-meta">表示中 <strong id="s28-visible-count">0</strong> 件</div>
            </div>

            <div class="s28-filter-row">
              <div class="s28-search-field">
                <span class="s28-search-icon" aria-hidden="true">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                </span>
                <input type="search" id="s28-keyword-input" class="s28-search-input" value="${escapeHtml(s28FilterState.keyword)}" placeholder="クーポン名・店舗名・コードで検索" aria-label="クーポン名・店舗名・コードで検索">
                <button type="button" id="s28-keyword-clear" class="s28-search-clear" aria-label="検索をクリア"${s28FilterState.keyword ? '' : ' hidden'}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                </button>
              </div>

              <div class="s28-select-wrap">
                <select id="s28-store-filter" class="s28-select-control" aria-label="店舗で絞り込み">
                  <option value="ALL">すべての店舗</option>
                </select>
                <span class="s28-select-chevron" aria-hidden="true">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
                </span>
              </div>
            </div>
          </section>

          <div class="s28-table-card" id="s28-table-card" tabindex="0" role="region" aria-label="クーポン一覧">
            <table class="s28-coupon-table">
              <thead>
                <tr>
                  <th scope="col">クーポン名・店舗</th>
                  <th scope="col">特典内容</th>
                  <th scope="col">配布対象</th>
                  <th scope="col">利用状況（利用先着）</th>
                  <th scope="col">有効期限</th>
                  <th scope="col">状態</th>
                  <th scope="col" class="s28-th-actions">操作</th>
                </tr>
              </thead>
              <tbody id="s28-coupon-tbody"></tbody>
            </table>
          </div>

          <div class="s28-mobile-list" id="s28-mobile-list"></div>

          <div class="s28-empty-state" id="s28-empty-filter" hidden>
            <p class="s28-empty-title">条件に一致するクーポンがありません</p>
            <p class="s28-empty-desc">絞り込み条件を解除するか、新しいクーポンを作成してください。</p>
            <button type="button" class="s28-btn-secondary" id="s28-clear-filters-btn">絞り込みをリセット</button>
          </div>

          <div class="s28-empty-state" id="s28-empty-all" hidden>
            <p class="s28-empty-title">クーポンはまだありません</p>
            <p class="s28-empty-desc">対象店舗と特典の内容を選んで、最初のクーポンを作成しましょう。</p>
            <a class="s28-btn-primary" href="${escapeHtml(createHref)}">新しいクーポンをつくる</a>
          </div>
        </div>

        <dialog class="s28-dialog" id="s28-detail-modal" closedby="any" aria-labelledby="s28-detail-modal-title">
          <div class="s28-modal-panel">
            <div class="s28-modal-head">
              <h2 class="s28-modal-title" id="s28-detail-modal-title">クーポン詳細・住民側プレビュー</h2>
              <button type="button" class="s28-modal-close" id="s28-detail-close-btn" aria-label="閉じる" autofocus>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>

            <div class="s28-ticket">
              <div class="s28-ticket-top">
                <div class="s28-ticket-store" id="s28-dt-store"></div>
                <div class="s28-ticket-benefit" id="s28-dt-benefit"></div>
              </div>
              <div class="s28-ticket-divider" aria-hidden="true"><div class="s28-ticket-dash"></div></div>
              <div class="s28-ticket-body">
                <p class="s28-ticket-title" id="s28-dt-title"></p>
                <div class="s28-ticket-meta">
                  <div class="s28-ticket-meta-row">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                    <span id="s28-dt-expire"></span>
                  </div>
                  <div class="s28-ticket-limit-note" id="s28-dt-limit-row">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                    <span id="s28-dt-limit"></span>
                  </div>
                  <div class="s28-ticket-cond-list" id="s28-dt-cond-tags"></div>
                  <div class="s28-ticket-cond-note" id="s28-dt-cond-note" hidden></div>
                </div>
              </div>
            </div>

            <dl class="s28-detail-list" id="s28-dt-info-list"></dl>

            <div class="s28-modal-footer" id="s28-dt-modal-footer"></div>
          </div>
        </dialog>

        <dialog class="s28-dialog s28-dialog-sm" id="s28-confirm-modal" closedby="any" aria-labelledby="s28-confirm-modal-title">
          <div class="s28-modal-panel">
            <div class="s28-modal-head">
              <h2 class="s28-modal-title" id="s28-confirm-modal-title">このクーポンの配布を停止しますか？</h2>
              <button type="button" class="s28-modal-close" id="s28-confirm-close-btn" aria-label="閉じる">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
            <p class="s28-confirm-desc" id="s28-confirm-desc"></p>
            <form method="dialog" class="s28-modal-footer">
              <button type="submit" value="cancel" class="s28-btn-secondary" id="s28-confirm-cancel-btn" autofocus>キャンセル</button>
              <button type="submit" value="confirm" class="s28-btn-primary" id="s28-confirm-ok-btn">配布を停止する</button>
            </form>
          </div>
        </dialog>
      </section>
    `;
  }

  function initS28() {
    if (typeof document === 'undefined') return;
    const section = document.querySelector('.s28-view');
    if (!section) return;

    const el = {
      kpiActive: document.getElementById('s28-kpi-active'),
      kpiLivePill: document.getElementById('s28-kpi-live-pill'),
      kpiTotal: document.getElementById('s28-kpi-total'),
      kpiUsed: document.getElementById('s28-kpi-used'),
      kpiSurvey: document.getElementById('s28-kpi-survey'),
      toolbarPanel: document.getElementById('s28-toolbar-panel'),
      countAll: document.getElementById('s28-count-all'),
      countActive: document.getElementById('s28-count-active'),
      countPaused: document.getElementById('s28-count-paused'),
      countEnded: document.getElementById('s28-count-ended'),
      visibleCount: document.getElementById('s28-visible-count'),
      tabBtns: Array.from(section.querySelectorAll('[data-s28-status]')),
      keywordInput: document.getElementById('s28-keyword-input'),
      keywordClear: document.getElementById('s28-keyword-clear'),
      storeFilter: document.getElementById('s28-store-filter'),
      tableCard: document.getElementById('s28-table-card'),
      tbody: document.getElementById('s28-coupon-tbody'),
      mobileList: document.getElementById('s28-mobile-list'),
      emptyFilter: document.getElementById('s28-empty-filter'),
      emptyAll: document.getElementById('s28-empty-all'),
      clearFiltersBtn: document.getElementById('s28-clear-filters-btn'),
      detailModal: document.getElementById('s28-detail-modal'),
      detailCloseBtn: document.getElementById('s28-detail-close-btn'),
      dtStore: document.getElementById('s28-dt-store'),
      dtBenefit: document.getElementById('s28-dt-benefit'),
      dtTitle: document.getElementById('s28-dt-title'),
      dtExpire: document.getElementById('s28-dt-expire'),
      dtLimitRow: document.getElementById('s28-dt-limit-row'),
      dtLimit: document.getElementById('s28-dt-limit'),
      dtCondTags: document.getElementById('s28-dt-cond-tags'),
      dtCondNote: document.getElementById('s28-dt-cond-note'),
      dtInfoList: document.getElementById('s28-dt-info-list'),
      dtModalFooter: document.getElementById('s28-dt-modal-footer'),
      confirmModal: document.getElementById('s28-confirm-modal'),
      confirmTitle: document.getElementById('s28-confirm-modal-title'),
      confirmDesc: document.getElementById('s28-confirm-desc'),
      confirmCloseBtn: document.getElementById('s28-confirm-close-btn'),
      confirmOkBtn: document.getElementById('s28-confirm-ok-btn')
    };

    const bindDialogLightDismiss = (dialog) => {
      if (!dialog || ('closedBy' in HTMLDialogElement.prototype)) return;
      const isOutside = (ev) => {
        const r = dialog.getBoundingClientRect();
        return ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom;
      };
      let pressedOutside = false;
      dialog.addEventListener('pointerdown', (ev) => {
        pressedOutside = isOutside(ev);
      });
      dialog.addEventListener('pointerup', (ev) => {
        if (pressedOutside && isOutside(ev)) dialog.close('cancel');
      });
    };

    const populateStoreFilter = () => {
      if (!el.storeFilter) return;
      const coupons = store.getState().coupons || [];
      const stores = Array.from(new Set(coupons.map(c => c.storeName).filter(Boolean)));
      if (s28FilterState.store !== 'ALL' && !stores.includes(s28FilterState.store)) {
        s28FilterState.store = 'ALL';
      }
      el.storeFilter.replaceChildren();
      const allOpt = document.createElement('option');
      allOpt.value = 'ALL';
      allOpt.textContent = 'すべての店舗';
      el.storeFilter.appendChild(allOpt);
      stores.forEach(s => {
        const opt = document.createElement('option');
        opt.value = s;
        opt.textContent = s;
        el.storeFilter.appendChild(opt);
      });
      el.storeFilter.value = s28FilterState.store;
    };

    const buildUsageBlock = (c) => {
      const unit = getCouponLimitUnit(c.usageMode);
      const unlimited = isS28Unlimited(c);
      const used = Math.max(0, Number(c.usedCount) || 0);
      const maxLimit = unlimited ? null : Math.floor(Number(c.maxLimit));

      const wrap = document.createElement('div');
      wrap.className = 's28-usage-cell';

      const nums = document.createElement('div');
      nums.className = 's28-usage-nums';
      const strong = document.createElement('strong');
      strong.textContent = `${used.toLocaleString('ja-JP')}${unit}`;
      const cap = document.createElement('span');
      cap.className = 's28-usage-cap';
      cap.textContent = unlimited ? '/ 上限なし' : `/ ${maxLimit.toLocaleString('ja-JP')}${unit}`;
      nums.appendChild(strong);
      nums.appendChild(cap);
      wrap.appendChild(nums);

      if (!unlimited && maxLimit > 0) {
        const pct = Math.min(100, Math.round((used / maxLimit) * 100));
        const track = document.createElement('div');
        track.className = 's28-progress-track';
        const fill = document.createElement('div');
        fill.className = 's28-progress-fill' + (pct >= 100 ? ' is-full' : (pct >= 80 ? ' is-high' : ''));
        fill.style.width = `${pct}%`;
        track.appendChild(fill);
        wrap.appendChild(track);

        const caption = document.createElement('div');
        caption.className = 's28-usage-caption';
        caption.textContent = pct >= 100
          ? '上限到達'
          : `残り ${Math.max(0, maxLimit - used).toLocaleString('ja-JP')}${unit}（${pct}%消化）`;
        wrap.appendChild(caption);
      } else {
        const caption = document.createElement('div');
        caption.className = 's28-usage-caption';
        caption.textContent = '利用上限なし';
        wrap.appendChild(caption);
      }

      return wrap;
    };

    const fallbackCopy = (text) => {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch (_) {}
      document.body.removeChild(ta);
    };

    const copyText = (text, triggerBtn) => {
      const onCopied = () => {
        MachirikuApp.showToast(`クーポン番号「${text}」をコピーしました`);
        if (triggerBtn) {
          clearTimeout(triggerBtn._copyTimer);
          triggerBtn.textContent = 'コピー済み';
          triggerBtn.classList.add('is-copied');
          triggerBtn._copyTimer = setTimeout(() => {
            triggerBtn.textContent = 'コピー';
            triggerBtn.classList.remove('is-copied');
          }, 1600);
        }
      };
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(text)
          .then(onCopied)
          .catch(() => { fallbackCopy(text); onCopied(); });
      } else {
        fallbackCopy(text);
        onCopied();
      }
    };

    const openToggleConfirm = (couponId) => {
      const c = (store.getState().coupons || []).find(item => item.id === couponId);
      if (!c || !el.confirmModal) return;
      const st = computeS28Status(c);
      if (st.key === 'ENDED') return;
      const pausing = st.key === 'ACTIVE';
      el.confirmModal.dataset.pendingId = couponId;

      if (el.confirmTitle) {
        el.confirmTitle.textContent = pausing
          ? 'このクーポンの配布を停止しますか？'
          : 'このクーポンの配布を再開しますか？';
      }
      if (el.confirmDesc) {
        el.confirmDesc.textContent = pausing
          ? `「${c.title}」を停止すると、住民は店頭でこのクーポンを利用できなくなります（アンケートのお礼付与も一時停止されます）。後からいつでも再開できます。`
          : `「${c.title}」を再開すると、有効期限内・上限内の範囲で再び利用可能になります。`;
      }
      if (el.confirmOkBtn) {
        el.confirmOkBtn.textContent = pausing ? '配布を停止する' : '配布を再開する';
        el.confirmOkBtn.classList.toggle('is-danger', pausing);
      }
      if (typeof el.confirmModal.showModal === 'function') {
        el.confirmModal.returnValue = '';
        el.confirmModal.showModal();
      }
    };

    const openDetailModal = (couponId) => {
      const appState = store.getState();
      const c = (appState.coupons || []).find(item => item.id === couponId);
      if (!c || !el.detailModal) return;
      const st = computeS28Status(c);
      const unit = getCouponLimitUnit(c.usageMode);
      const unlimited = isS28Unlimited(c);
      const targetMeta = getS28TargetMeta(c, appState);
      const rules = Array.isArray(c.rules) ? c.rules.filter(Boolean) : [];
      const minSpendNum = Number(c.minSpend);
      const hasMinSpend = c.minSpend !== null && c.minSpend !== undefined && String(c.minSpend).trim() !== '' && Number.isFinite(minSpendNum) && minSpendNum > 0;
      const conditionNote = c.conditionNote ? String(c.conditionNote).trim() : '';

      if (el.dtStore) el.dtStore.textContent = c.storeName || '';
      if (el.dtBenefit) el.dtBenefit.textContent = c.discountValue || '';
      if (el.dtTitle) el.dtTitle.textContent = c.title || '';
      if (el.dtExpire) el.dtExpire.textContent = formatCouponJpDate(c.expireDate);

      if (el.dtLimitRow && el.dtLimit) {
        if (!unlimited && Number(c.maxLimit) > 0) {
          el.dtLimit.textContent = `利用先着${Math.floor(Number(c.maxLimit)).toLocaleString('ja-JP')}${unit}（利用順・上限到達で終了）`;
          el.dtLimitRow.hidden = false;
        } else {
          el.dtLimitRow.hidden = true;
        }
      }

      if (el.dtCondTags) {
        el.dtCondTags.replaceChildren();
        const modePill = document.createElement('span');
        modePill.className = 's28-ticket-cond-pill is-sys';
        modePill.textContent = c.usageMode === 'multi' ? '期間中何度でも可' : '1人1回まで';
        el.dtCondTags.appendChild(modePill);

        if (hasMinSpend) {
          const sp = document.createElement('span');
          sp.className = 's28-ticket-cond-pill';
          sp.textContent = `お会計${Math.floor(minSpendNum).toLocaleString('ja-JP')}円以上`;
          el.dtCondTags.appendChild(sp);
        }
        rules.forEach(r => {
          const p = document.createElement('span');
          p.className = 's28-ticket-cond-pill';
          p.textContent = r;
          el.dtCondTags.appendChild(p);
        });
      }

      if (el.dtCondNote) {
        if (conditionNote) {
          el.dtCondNote.textContent = `※ ${conditionNote}`;
          el.dtCondNote.hidden = false;
        } else {
          el.dtCondNote.textContent = '';
          el.dtCondNote.hidden = true;
        }
      }

      if (el.dtInfoList) {
        el.dtInfoList.replaceChildren();
        const staffRuleText = rules.length
          ? rules.join(' / ')
          : (!hasMinSpend && !conditionNote && c.condition ? c.condition : '指定なし');
        const rows = [
          ['状態', st.label],
          ['配布対象', `${targetMeta.label}（${targetMeta.sub}）`],
          ['利用状況', unlimited
            ? `${Math.max(0, Number(c.usedCount) || 0).toLocaleString('ja-JP')}${unit} / 上限なし`
            : `${Math.max(0, Number(c.usedCount) || 0).toLocaleString('ja-JP')} / ${Math.floor(Number(c.maxLimit)).toLocaleString('ja-JP')}${unit}（利用先着）`],
          ['最低利用金額', hasMinSpend ? `お会計${Math.floor(minSpendNum).toLocaleString('ja-JP')}円以上` : '指定なし'],
          ['店頭確認ルール', staffRuleText]
        ];
        if (conditionNote) rows.push(['その他の補足', conditionNote]);

        rows.forEach(([k, v]) => {
          const row = document.createElement('div');
          row.className = 's28-detail-row';
          const ke = document.createElement('dt');
          ke.className = 's28-detail-key';
          ke.textContent = k;
          const ve = document.createElement('dd');
          ve.className = 's28-detail-val';
          ve.textContent = v;
          row.appendChild(ke);
          row.appendChild(ve);
          el.dtInfoList.appendChild(row);
        });

        const codeRow = document.createElement('div');
        codeRow.className = 's28-detail-row';
        const ck = document.createElement('dt');
        ck.className = 's28-detail-key';
        ck.textContent = 'クーポン番号';
        const cv = document.createElement('dd');
        cv.className = 's28-code-copy-wrap';
        const mono = document.createElement('span');
        mono.className = 's28-code-mono';
        mono.textContent = c.code || '-';
        const copyBtn = document.createElement('button');
        copyBtn.type = 'button';
        copyBtn.className = 's28-copy-mini-btn';
        copyBtn.textContent = 'コピー';
        copyBtn.addEventListener('click', () => copyText(c.code || '', copyBtn));
        cv.appendChild(mono);
        cv.appendChild(copyBtn);
        codeRow.appendChild(ck);
        codeRow.appendChild(cv);
        el.dtInfoList.appendChild(codeRow);
      }

      if (el.dtModalFooter) {
        el.dtModalFooter.replaceChildren();
        if (st.key === 'ACTIVE' || st.key === 'PAUSED') {
          const togBtn = document.createElement('button');
          togBtn.type = 'button';
          togBtn.className = st.key === 'ACTIVE' ? 's28-btn-danger-ghost' : 's28-btn-resume';
          togBtn.textContent = st.key === 'ACTIVE' ? '配布を停止する' : '配布を再開する';
          togBtn.addEventListener('click', () => {
            el.detailModal.close('toggle');
            openToggleConfirm(c.id);
          });
          el.dtModalFooter.appendChild(togBtn);
        }

        const closeForm = document.createElement('form');
        closeForm.method = 'dialog';
        const closeBtn = document.createElement('button');
        closeBtn.type = 'submit';
        closeBtn.value = 'close';
        closeBtn.className = 's28-btn-secondary';
        closeBtn.textContent = '閉じる';
        closeForm.appendChild(closeBtn);
        el.dtModalFooter.appendChild(closeForm);
      }

      if (typeof el.detailModal.showModal === 'function') {
        el.detailModal.returnValue = '';
        el.detailModal.showModal();
      }
    };

    const renderList = () => {
      const appState = store.getState();
      const coupons = appState.coupons || [];
      const todayIso = getS28TodayIso();

      let active = 0;
      let paused = 0;
      let ended = 0;
      let totalUsed = 0;
      let surveyLinked = 0;

      coupons.forEach(c => {
        const st = computeS28Status(c, todayIso);
        if (st.key === 'ACTIVE') active++;
        else if (st.key === 'PAUSED') paused++;
        else ended++;
        totalUsed += Math.max(0, Number(c.usedCount) || 0);
        if (c.targetType === 'survey_respondent' && st.key === 'ACTIVE') surveyLinked++;
      });

      if (el.kpiActive) el.kpiActive.textContent = String(active);
      if (el.kpiLivePill) el.kpiLivePill.hidden = active === 0;
      if (el.kpiTotal) el.kpiTotal.textContent = String(coupons.length);
      if (el.kpiUsed) el.kpiUsed.textContent = totalUsed.toLocaleString('ja-JP');
      if (el.kpiSurvey) el.kpiSurvey.textContent = String(surveyLinked);

      if (el.countAll) el.countAll.textContent = String(coupons.length);
      if (el.countActive) el.countActive.textContent = String(active);
      if (el.countPaused) el.countPaused.textContent = String(paused);
      if (el.countEnded) el.countEnded.textContent = String(ended);

      el.tabBtns.forEach(btn => {
        const isAct = btn.dataset.s28Status === s28FilterState.status;
        btn.classList.toggle('is-active', isAct);
        btn.setAttribute('aria-pressed', String(isAct));
      });

      if (el.keywordClear) el.keywordClear.hidden = !s28FilterState.keyword;

      if (!coupons.length) {
        if (el.toolbarPanel) el.toolbarPanel.hidden = true;
        if (el.tableCard) el.tableCard.hidden = true;
        if (el.mobileList) el.mobileList.hidden = true;
        if (el.emptyFilter) el.emptyFilter.hidden = true;
        if (el.emptyAll) el.emptyAll.hidden = false;
        return;
      }

      if (el.toolbarPanel) el.toolbarPanel.hidden = false;
      if (el.emptyAll) el.emptyAll.hidden = true;

      const kw = s28FilterState.keyword.trim().toLowerCase();
      const filtered = coupons.filter(c => {
        const st = computeS28Status(c, todayIso);
        if (s28FilterState.status !== 'ALL' && st.key !== s28FilterState.status) return false;
        if (s28FilterState.store !== 'ALL' && c.storeName !== s28FilterState.store) return false;
        if (kw) {
          const hay = `${c.title || ''} ${c.storeName || ''} ${c.code || ''} ${c.discountValue || ''}`.toLowerCase();
          if (!hay.includes(kw)) return false;
        }
        return true;
      });

      if (el.visibleCount) el.visibleCount.textContent = String(filtered.length);
      if (el.tbody) el.tbody.replaceChildren();
      if (el.mobileList) el.mobileList.replaceChildren();

      if (!filtered.length) {
        if (el.tableCard) el.tableCard.hidden = true;
        if (el.mobileList) el.mobileList.hidden = true;
        if (el.emptyFilter) el.emptyFilter.hidden = false;
        return;
      }

      if (el.tableCard) el.tableCard.hidden = false;
      if (el.mobileList) el.mobileList.hidden = false;
      if (el.emptyFilter) el.emptyFilter.hidden = true;

      filtered.forEach(c => {
        const st = computeS28Status(c, todayIso);
        const targetMeta = getS28TargetMeta(c, appState);
        const isExpired = Boolean(c.expireDate && c.expireDate < todayIso);
        const isMulti = c.usageMode === 'multi';

        // Desktop table row
        if (el.tbody) {
          const tr = document.createElement('tr');

          const td1 = document.createElement('td');
          const titleBtn = document.createElement('button');
          titleBtn.type = 'button';
          titleBtn.className = 's28-cpn-title-btn';
          titleBtn.textContent = c.title || '';
          titleBtn.addEventListener('click', () => openDetailModal(c.id));
          td1.appendChild(titleBtn);

          const subRow = document.createElement('div');
          subRow.className = 's28-cpn-sub-row';
          const storeSpan = document.createElement('span');
          storeSpan.textContent = c.storeName || '';
          const modeTag = document.createElement('span');
          modeTag.className = 's28-mini-tag';
          modeTag.textContent = isMulti ? '何度でも' : '1人1回';
          subRow.appendChild(storeSpan);
          subRow.appendChild(modeTag);
          td1.appendChild(subRow);
          tr.appendChild(td1);

          const td2 = document.createElement('td');
          const pill = document.createElement('span');
          pill.className = 's28-benefit-pill';
          pill.textContent = c.discountValue || '';
          td2.appendChild(pill);
          tr.appendChild(td2);

          const td3 = document.createElement('td');
          const tMain = document.createElement('div');
          tMain.className = 's28-target-main';
          tMain.textContent = targetMeta.label;
          const tSub = document.createElement('div');
          tSub.className = 's28-target-sub';
          tSub.textContent = targetMeta.sub;
          td3.appendChild(tMain);
          td3.appendChild(tSub);
          tr.appendChild(td3);

          const td4 = document.createElement('td');
          td4.appendChild(buildUsageBlock(c));
          tr.appendChild(td4);

          const td5 = document.createElement('td');
          const expSpan = document.createElement('span');
          expSpan.className = 's28-expire-date' + (isExpired ? ' is-expired' : '');
          expSpan.textContent = c.expireDate ? `${formatCouponSlashDate(c.expireDate)} まで` : '未設定';
          td5.appendChild(expSpan);
          tr.appendChild(td5);

          const td6 = document.createElement('td');
          const stBadge = document.createElement('span');
          stBadge.className = `s28-status-badge ${st.cls}`;
          stBadge.textContent = st.label;
          td6.appendChild(stBadge);
          tr.appendChild(td6);

          const td7 = document.createElement('td');
          const actions = document.createElement('div');
          actions.className = 's28-row-actions';

          const detailBtn = document.createElement('button');
          detailBtn.type = 'button';
          detailBtn.className = 's28-btn-secondary';
          detailBtn.textContent = '詳細';
          detailBtn.addEventListener('click', () => openDetailModal(c.id));
          actions.appendChild(detailBtn);

          if (st.key === 'ACTIVE') {
            const stopBtn = document.createElement('button');
            stopBtn.type = 'button';
            stopBtn.className = 's28-btn-danger-ghost';
            stopBtn.textContent = '停止';
            stopBtn.addEventListener('click', () => openToggleConfirm(c.id));
            actions.appendChild(stopBtn);
          } else if (st.key === 'PAUSED') {
            const resumeBtn = document.createElement('button');
            resumeBtn.type = 'button';
            resumeBtn.className = 's28-btn-resume';
            resumeBtn.textContent = '再開';
            resumeBtn.addEventListener('click', () => openToggleConfirm(c.id));
            actions.appendChild(resumeBtn);
          }

          td7.appendChild(actions);
          tr.appendChild(td7);
          el.tbody.appendChild(tr);
        }

        // Mobile card
        if (el.mobileList) {
          const card = document.createElement('article');
          card.className = 's28-mobile-card';

          const mHead = document.createElement('div');
          mHead.className = 's28-mobile-card-head';
          const mLeft = document.createElement('div');
          mLeft.className = 's28-mobile-card-title-wrap';
          const mTitle = document.createElement('button');
          mTitle.type = 'button';
          mTitle.className = 's28-cpn-title-btn';
          mTitle.textContent = c.title || '';
          mTitle.addEventListener('click', () => openDetailModal(c.id));
          const mStore = document.createElement('div');
          mStore.className = 's28-cpn-sub-row';
          mStore.textContent = c.storeName || '';
          mLeft.appendChild(mTitle);
          mLeft.appendChild(mStore);

          const mStatus = document.createElement('span');
          mStatus.className = `s28-status-badge ${st.cls}`;
          mStatus.textContent = st.label;
          mHead.appendChild(mLeft);
          mHead.appendChild(mStatus);
          card.appendChild(mHead);

          const mBenefitRow = document.createElement('div');
          mBenefitRow.className = 's28-mobile-benefit-row';
          const mPill = document.createElement('span');
          mPill.className = 's28-benefit-pill';
          mPill.textContent = c.discountValue || '';
          const mMode = document.createElement('span');
          mMode.className = 's28-mini-tag';
          mMode.textContent = isMulti ? '期間中何度でも' : '1人1回まで';
          mBenefitRow.appendChild(mPill);
          mBenefitRow.appendChild(mMode);
          card.appendChild(mBenefitRow);

          const mGrid = document.createElement('div');
          mGrid.className = 's28-mobile-meta-grid';

          const g1 = document.createElement('div');
          const g1l = document.createElement('div');
          g1l.className = 's28-mobile-meta-label';
          g1l.textContent = '配布対象';
          const g1v = document.createElement('div');
          g1v.className = 's28-mobile-meta-val';
          g1v.textContent = targetMeta.label;
          g1.appendChild(g1l);
          g1.appendChild(g1v);

          const g2 = document.createElement('div');
          const g2l = document.createElement('div');
          g2l.className = 's28-mobile-meta-label';
          g2l.textContent = '有効期限';
          const g2v = document.createElement('div');
          g2v.className = 's28-mobile-meta-val' + (isExpired ? ' is-expired' : '');
          g2v.textContent = c.expireDate ? `${formatCouponSlashDate(c.expireDate)} まで` : '未設定';
          g2.appendChild(g2l);
          g2.appendChild(g2v);

          mGrid.appendChild(g1);
          mGrid.appendChild(g2);
          card.appendChild(mGrid);

          card.appendChild(buildUsageBlock(c));

          const mActions = document.createElement('div');
          mActions.className = 's28-mobile-card-actions';
          const mDetail = document.createElement('button');
          mDetail.type = 'button';
          mDetail.className = 's28-btn-secondary';
          mDetail.textContent = '詳細・プレビュー';
          mDetail.addEventListener('click', () => openDetailModal(c.id));
          mActions.appendChild(mDetail);

          if (st.key === 'ACTIVE' || st.key === 'PAUSED') {
            const mTog = document.createElement('button');
            mTog.type = 'button';
            mTog.className = st.key === 'ACTIVE' ? 's28-btn-danger-ghost' : 's28-btn-resume';
            mTog.textContent = st.key === 'ACTIVE' ? '配布を停止' : '配布を再開';
            mTog.addEventListener('click', () => openToggleConfirm(c.id));
            mActions.appendChild(mTog);
          } else {
            mActions.classList.add('is-single');
          }
          card.appendChild(mActions);
          el.mobileList.appendChild(card);
        }
      });
    };

    // Always refresh dropdown options and rendered rows on re-entry
    populateStoreFilter();
    renderList();

    if (section.dataset.s28Bound === 'true') return;
    section.dataset.s28Bound = 'true';

    el.tabBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        s28FilterState.status = btn.dataset.s28Status || 'ALL';
        renderList();
      });
    });

    if (el.keywordInput) {
      el.keywordInput.addEventListener('input', () => {
        s28FilterState.keyword = el.keywordInput.value;
        renderList();
      });
    }

    if (el.keywordClear) {
      el.keywordClear.addEventListener('click', () => {
        s28FilterState.keyword = '';
        if (el.keywordInput) {
          el.keywordInput.value = '';
          el.keywordInput.focus();
        }
        renderList();
      });
    }

    if (el.storeFilter) {
      el.storeFilter.addEventListener('change', () => {
        s28FilterState.store = el.storeFilter.value || 'ALL';
        renderList();
      });
    }

    if (el.clearFiltersBtn) {
      el.clearFiltersBtn.addEventListener('click', () => {
        s28FilterState.status = 'ALL';
        s28FilterState.keyword = '';
        s28FilterState.store = 'ALL';
        if (el.keywordInput) el.keywordInput.value = '';
        if (el.storeFilter) el.storeFilter.value = 'ALL';
        renderList();
      });
    }

    bindDialogLightDismiss(el.detailModal);
    bindDialogLightDismiss(el.confirmModal);

    if (el.detailCloseBtn && el.detailModal) {
      el.detailCloseBtn.addEventListener('click', () => el.detailModal.close('close'));
    }
    if (el.detailModal) {
      el.detailModal.addEventListener('close', () => {
        el.detailModal.returnValue = '';
      });
    }

    if (el.confirmCloseBtn && el.confirmModal) {
      el.confirmCloseBtn.addEventListener('click', () => el.confirmModal.close('cancel'));
    }
    if (el.confirmModal) {
      el.confirmModal.addEventListener('close', () => {
        const action = el.confirmModal.returnValue;
        const couponId = el.confirmModal.dataset.pendingId || '';
        el.confirmModal.returnValue = '';
        delete el.confirmModal.dataset.pendingId;
        if (action === 'confirm' && couponId) {
          const res = store.toggleCouponStatus(couponId);
          if (res.success && res.coupon) {
            MachirikuApp.showToast(
              res.coupon.status === 'stopped'
                ? `「${res.coupon.title}」の配布を停止しました`
                : `「${res.coupon.title}」の配布を再開しました`
            );
            renderList();
          } else if (res.message) {
            MachirikuApp.showToast(res.message);
          }
        }
      });
    }
  }

  // =========================================================================
  // S29: クーポンをつくる (2カラム作成フォーム + リアルタイムプレビュー)
  // =========================================================================
  const S29_BENEFIT_PRESETS = {
    percent: [
      { label: '5% OFF', value: '5' },
      { label: '10% OFF', value: '10' },
      { label: '15% OFF', value: '15' },
      { label: '20% OFF', value: '20' }
    ],
    amount: [
      { label: '100円引き', value: '100' },
      { label: '300円引き', value: '300' },
      { label: '500円引き', value: '500' },
      { label: '1,000円引き', value: '1000' }
    ],
    service: [
      { label: 'ドリンク1杯無料', value: 'ドリンク1杯無料' },
      { label: 'ミニデザート進呈', value: 'ミニデザート進呈' },
      { label: 'トッピング1品無料', value: 'トッピング1品無料' }
    ]
  };

  const S29_RULE_OPTIONS = [
    { value: '他クーポン併用不可', defaultChecked: true },
    { value: '店内飲食限定', defaultChecked: false },
    { value: '平日限定', defaultChecked: false },
    { value: 'ランチ限定', defaultChecked: false },
    { value: '1グループ1枚まで', defaultChecked: false }
  ];

  function formatLocalIsoDate(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function addMonthsLocalIso(baseDate, months) {
    const totalMonths = baseDate.getMonth() + months;
    const year = baseDate.getFullYear() + Math.floor(totalMonths / 12);
    const month = ((totalMonths % 12) + 12) % 12;
    const maxDay = new Date(year, month + 1, 0).getDate();
    const day = Math.min(baseDate.getDate(), maxDay);
    return formatLocalIsoDate(new Date(year, month, day));
  }

  function formatCouponJpDate(iso) {
    if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return '期限未設定';
    const [y, m, d] = iso.split('-').map(Number);
    return `${y}年${m}月${d}日まで有効`;
  }

  function formatCouponSlashDate(iso) {
    return iso ? iso.replace(/-/g, '/') : '未設定';
  }

  function getCouponLimitUnit(usageMode) {
    return usageMode === 'multi' ? '回' : '枚';
  }

  function resolveCouponStoreName(prop, appState) {
    if (!prop) return '';
    const openingPlan = (appState?.openingPlans || []).find(pl => pl && pl.propId === prop.id && String(pl.storeName || '').trim());
    const relatedSurvey = (appState?.surveys || []).find(s => s && s.propId === prop.id && String(s.storeName || '').trim());
    const relatedCoupon = (appState?.coupons || []).find(c => c && c.propId === prop.id && String(c.storeName || '').trim());
    const name = String(
      prop.storePlan?.storeName ||
      openingPlan?.storeName ||
      prop.contractedStoreName ||
      relatedSurvey?.storeName ||
      relatedCoupon?.storeName ||
      ''
    ).trim();
    if (!name || name === prop.title) return '';
    return name;
  }

  function getCouponPropertyMeta(prop, appState) {
    if (!prop) return { id: '', title: '対象店舗未設定', storeName: '店舗名未設定', voters: 0, optionLabel: '対象店舗未設定' };
    const storeName = resolveCouponStoreName(prop, appState);
    const voters = Math.max(0, Number(prop.votesCount) || 0);
    const displayStoreName = storeName || prop.title || '店舗名未設定';
    const optionLabel = storeName ? `${storeName}（${prop.title}）` : prop.title;
    return {
      id: prop.id,
      title: prop.title,
      storeName: displayStoreName,
      hasStoreName: Boolean(storeName),
      voters,
      optionLabel
    };
  }

  function getCouponStoreMetas(appState) {
    const properties = store.getProperties() || [];
    const seen = new Set();
    const list = [];
    properties.forEach(p => {
      if (!p || !p.id || seen.has(p.id)) return;
      const storeName = resolveCouponStoreName(p, appState);
      if (!storeName) return;
      seen.add(p.id);
      list.push({
        id: p.id,
        title: p.title,
        storeName,
        hasStoreName: true,
        voters: Math.max(0, Number(p.votesCount) || 0),
        optionLabel: `${storeName}（${p.title}）`
      });
    });
    return list;
  }

  function formatS29Benefit(type, rawValue) {
    const raw = String(rawValue ?? '').trim();
    if (!raw) return '';
    if (type === 'percent') return `${raw}% OFF`;
    if (type === 'amount') {
      const num = Number(raw);
      return Number.isFinite(num) && num > 0 ? `${num.toLocaleString('ja-JP')}円引き` : `${raw}円引き`;
    }
    return raw;
  }

  function renderS29() {
    const appState = store.getState();
    const propMetas = getCouponStoreMetas(appState);
    const firstProp = propMetas[0] || { id: '', storeName: '出店店舗が未登録です', voters: 0 };
    const today = new Date();
    const todayIso = formatLocalIsoDate(today);
    const defaultExpireIso = addMonthsLocalIso(today, 1);

    const homeHref = resolveScreenHref('#s01');
    const manageHref = resolveScreenHref('#s28');

    return `
      <section class="screen-view s29-view" data-screen="S29">
        <div class="s29-shell">
          <nav class="s29-breadcrumb" aria-label="パンくずリスト">
            <a class="s29-breadcrumb-link" href="${escapeHtml(homeHref)}">ホーム</a>
            <span class="s29-breadcrumb-sep" aria-hidden="true">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
            </span>
            <a class="s29-breadcrumb-link" href="${escapeHtml(manageHref)}">クーポン管理</a>
            <span class="s29-breadcrumb-sep" aria-hidden="true">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
            </span>
            <span class="s29-breadcrumb-current" aria-current="page">クーポンをつくる</span>
          </nav>

          <div class="s29-page-head">
            <h1 class="s29-page-title" id="s29-page-title">クーポンをつくる</h1>
          </div>

          <div class="s29-issued-banner" id="s29-issued-banner" role="status" hidden>
            <div class="s29-issued-banner-text">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
              <span id="s29-issued-banner-msg">クーポンを発行しました</span>
            </div>
            <div class="s29-issued-banner-actions">
              <a class="s29-issued-link-btn" href="${escapeHtml(manageHref)}">クーポン管理を見る</a>
              <button type="button" class="s29-issued-reset-btn" id="s29-reset-form-btn">続けてもう1件つくる</button>
            </div>
          </div>

          <div id="s29-error-announcer" class="sr-only" aria-live="polite"></div>

          <form id="s29-coupon-form" novalidate aria-labelledby="s29-page-title">
            <div class="s29-workspace-grid">
              <div class="s29-form-column">
                <!-- Section 1 -->
                <section class="s29-section-card" aria-labelledby="s29-sec-1-title">
                  <div class="s29-section-head">
                    <span class="s29-section-num" aria-hidden="true">1</span>
                    <h2 class="s29-section-title" id="s29-sec-1-title">対象店舗と特典内容</h2>
                  </div>

                  <div class="s29-field-stack">
                    <div class="s29-field">
                      <label class="s29-field-label" for="s29-prop-select">対象店舗 <span class="s29-badge-req">必須</span></label>
                      <div class="s29-select-wrap">
                        <select id="s29-prop-select" name="propId" class="s29-select-control" required aria-invalid="false" data-error="s29-prop-error"${propMetas.length === 0 ? ' disabled' : ''}>
                          ${propMetas.length
                            ? propMetas.map(pm => `<option value="${escapeHtml(pm.id)}">${escapeHtml(pm.optionLabel)}</option>`).join('')
                            : '<option value="">出店済みの店舗がありません</option>'}
                        </select>
                        <span class="s29-select-chevron" aria-hidden="true">
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
                        </span>
                      </div>
                      <div class="s29-error-msg" id="s29-prop-error" hidden>対象店舗を選択してください。</div>
                    </div>

                    <fieldset class="s29-field s29-fieldset">
                      <legend class="s29-field-label">クーポン種別 <span class="s29-badge-req">必須</span></legend>
                      <div class="s29-segmented">
                        <input class="sr-only s29-seg-input" type="radio" id="s29-type-percent" name="type" value="percent" checked>
                        <label class="s29-seg-btn" for="s29-type-percent">
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="19" y1="5" x2="5" y2="19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/></svg>
                          割引率
                        </label>

                        <input class="sr-only s29-seg-input" type="radio" id="s29-type-amount" name="type" value="amount">
                        <label class="s29-seg-btn" for="s29-type-amount">
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3l6 9 6-9"/><path d="M6 12h12"/><path d="M6 16h12"/><path d="M12 12v9"/></svg>
                          割引額
                        </label>

                        <input class="sr-only s29-seg-input" type="radio" id="s29-type-service" name="type" value="service">
                        <label class="s29-seg-btn" for="s29-type-service">
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 12 20 22 4 22 4 12"/><rect x="2" y="7" width="20" height="5"/><line x1="12" y1="22" x2="12" y2="7"/><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"/><path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"/></svg>
                          無料サービス
                        </label>
                      </div>
                    </fieldset>

                    <div class="s29-field">
                      <label class="s29-field-label" for="s29-benefit-input" id="s29-benefit-label">割引率 <span class="s29-badge-req">必須</span></label>
                      <div class="s29-input-with-unit" id="s29-benefit-input-wrap">
                        <input id="s29-benefit-input" name="benefitValue" type="number" inputmode="numeric" min="1" max="99" step="1" class="s29-control" value="10" placeholder="10" required aria-invalid="false" data-error="s29-benefit-error">
                        <span class="s29-input-unit" id="s29-benefit-unit" aria-hidden="true">% OFF</span>
                      </div>
                      <div class="s29-chip-row" id="s29-benefit-presets" role="group" aria-label="よく使われる特典の候補"></div>
                      <div class="s29-error-msg" id="s29-benefit-error" hidden>割引・サービス内容を入力してください。</div>
                    </div>

                    <div class="s29-field">
                      <div class="s29-field-label-row">
                        <label class="s29-field-label" for="s29-title-input">クーポンタイトル <span class="s29-badge-req">必須</span></label>
                        <span class="s29-char-counter" id="s29-title-counter">0 / 40</span>
                      </div>
                      <input id="s29-title-input" name="title" type="text" maxlength="40" class="s29-control" placeholder="例: 【オープン感謝】全品10% OFFクーポン" required aria-invalid="false" data-error="s29-title-error">
                      <div class="s29-error-msg" id="s29-title-error" hidden>クーポンタイトルを入力してください。</div>
                    </div>
                  </div>
                </section>

                <!-- Section 2 -->
                <section class="s29-section-card" aria-labelledby="s29-sec-2-title">
                  <div class="s29-section-head">
                    <span class="s29-section-num" aria-hidden="true">2</span>
                    <h2 class="s29-section-title" id="s29-sec-2-title">配布対象と有効期間</h2>
                  </div>

                  <div class="s29-field-stack">
                    <fieldset class="s29-field s29-fieldset">
                      <legend class="s29-field-label">配布対象 <span class="s29-badge-req">必須</span></legend>
                      <div class="s29-target-grid">
                        <input class="sr-only s29-target-input" type="radio" id="s29-target-voters" name="targetType" value="all_voters" checked>
                        <label class="s29-target-card" for="s29-target-voters">
                          <span class="s29-target-left">
                            <span class="s29-radio-dot" aria-hidden="true"></span>
                            <span class="s29-target-copy">
                              <span class="s29-target-title">この空き店舗に投票した住民</span>
                              <span class="s29-target-sub">出店を待っていた地域住民へ一斉配布</span>
                            </span>
                          </span>
                          <span class="s29-target-reach" id="s29-reach-voters">対象 ${escapeHtml(firstProp.voters.toLocaleString('ja-JP'))}人</span>
                        </label>

                        <input class="sr-only s29-target-input" type="radio" id="s29-target-survey" name="targetType" value="survey_respondent">
                        <label class="s29-target-card" for="s29-target-survey">
                          <span class="s29-target-left">
                            <span class="s29-radio-dot" aria-hidden="true"></span>
                            <span class="s29-target-copy">
                              <span class="s29-target-title">来店後アンケートの回答者</span>
                              <span class="s29-target-sub">来店アンケート画面のお礼クーポンに設定可能</span>
                            </span>
                          </span>
                          <span class="s29-target-reach is-auto">回答時に自動付与</span>
                        </label>

                        <input class="sr-only s29-target-input" type="radio" id="s29-target-citizens" name="targetType" value="all_citizens">
                        <label class="s29-target-card" for="s29-target-citizens">
                          <span class="s29-target-left">
                            <span class="s29-radio-dot" aria-hidden="true"></span>
                            <span class="s29-target-copy">
                              <span class="s29-target-title">マチリク登録住民全員</span>
                              <span class="s29-target-sub">宇都宮市内の登録住民へ広くお知らせ</span>
                            </span>
                          </span>
                          <span class="s29-target-reach">対象 約1,200人</span>
                        </label>
                      </div>
                    </fieldset>

                    <div class="s29-field-row-2">
                      <div class="s29-field">
                        <label class="s29-field-label" for="s29-limit-input">発行上限枚数 <span class="s29-badge-sys">利用先着</span></label>
                        <div class="s29-input-with-unit">
                          <input id="s29-limit-input" name="maxLimit" type="number" inputmode="numeric" min="1" max="10000" step="1" class="s29-control" value="100" aria-invalid="false" data-error="s29-limit-error">
                          <span class="s29-input-unit" id="s29-limit-unit" aria-hidden="true">枚</span>
                        </div>
                        <div class="s29-chip-row s29-limit-options">
                          <label class="s29-inline-check" for="s29-unlimited-check">
                            <input type="checkbox" id="s29-unlimited-check" name="unlimited">
                            <span>上限なし</span>
                          </label>
                        </div>
                        <div class="s29-error-msg" id="s29-limit-error" hidden>1〜10,000の整数を入力してください。</div>
                      </div>

                      <div class="s29-field">
                        <label class="s29-field-label" for="s29-expire-input">有効期限 <span class="s29-badge-req">必須</span></label>
                        <input id="s29-expire-input" name="expireDate" type="date" class="s29-control" min="${escapeHtml(todayIso)}" value="${escapeHtml(defaultExpireIso)}" required aria-invalid="false" data-error="s29-expire-error">
                        <div class="s29-chip-row" role="group" aria-label="有効期限のクイック設定">
                          <button type="button" class="s29-preset-chip is-active" data-s29-months="1" aria-pressed="true">1ヶ月後</button>
                          <button type="button" class="s29-preset-chip" data-s29-months="3" aria-pressed="false">3ヶ月後</button>
                          <button type="button" class="s29-preset-chip" data-s29-months="6" aria-pressed="false">半年後</button>
                        </div>
                        <div class="s29-error-msg" id="s29-expire-error" hidden>本日以降の日付を選択してください。</div>
                      </div>
                    </div>
                  </div>
                </section>

                <!-- Section 3 -->
                <section class="s29-section-card" aria-labelledby="s29-sec-3-title">
                  <div class="s29-section-head">
                    <span class="s29-section-num" aria-hidden="true">3</span>
                    <h2 class="s29-section-title" id="s29-sec-3-title">利用条件</h2>
                  </div>

                  <div class="s29-field-stack">
                    <div class="s29-field-row-2">
                      <fieldset class="s29-field s29-fieldset">
                        <legend class="s29-field-label">利用回数 <span class="s29-badge-sys">自動制限</span></legend>
                        <div class="s29-segmented s29-segmented-2">
                          <input class="sr-only s29-seg-input" type="radio" id="s29-usage-once" name="usageMode" value="once" checked>
                          <label class="s29-seg-btn" for="s29-usage-once">1人1回まで</label>

                          <input class="sr-only s29-seg-input" type="radio" id="s29-usage-multi" name="usageMode" value="multi">
                          <label class="s29-seg-btn" for="s29-usage-multi">期間中何度でも</label>
                        </div>
                      </fieldset>

                      <div class="s29-field">
                        <label class="s29-field-label" for="s29-min-spend-input">最低利用金額 <span class="s29-badge-staff">店頭確認</span></label>
                        <div class="s29-input-with-unit">
                          <input id="s29-min-spend-input" name="minSpend" type="number" inputmode="numeric" min="0" max="100000" step="100" class="s29-control" placeholder="指定なし" aria-invalid="false" data-error="s29-min-spend-error">
                          <span class="s29-input-unit" aria-hidden="true">円以上</span>
                        </div>
                        <div class="s29-chip-row" role="group" aria-label="最低利用金額の候補">
                          <button type="button" class="s29-preset-chip is-active" data-s29-min-spend="" aria-pressed="true">指定なし</button>
                          <button type="button" class="s29-preset-chip" data-s29-min-spend="500" aria-pressed="false">500円</button>
                          <button type="button" class="s29-preset-chip" data-s29-min-spend="1000" aria-pressed="false">1,000円</button>
                          <button type="button" class="s29-preset-chip" data-s29-min-spend="1500" aria-pressed="false">1,500円</button>
                          <button type="button" class="s29-preset-chip" data-s29-min-spend="2000" aria-pressed="false">2,000円</button>
                        </div>
                        <div class="s29-error-msg" id="s29-min-spend-error" hidden>0以上の金額を入力してください。</div>
                      </div>
                    </div>

                    <fieldset class="s29-field s29-fieldset">
                      <legend class="s29-field-label">店頭での適用ルール <span class="s29-badge-staff">複数選択可</span></legend>
                      <div class="s29-rule-toggle-grid">
                        ${S29_RULE_OPTIONS.map((opt, idx) => `
                          <input class="sr-only s29-rule-input" type="checkbox" id="s29-rule-${idx}" name="rules" value="${escapeHtml(opt.value)}"${opt.defaultChecked ? ' checked' : ''}>
                          <label class="s29-rule-toggle" for="s29-rule-${idx}">
                            <span class="s29-rule-check-icon" aria-hidden="true"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg></span>
                            <span>${escapeHtml(opt.value)}</span>
                          </label>
                        `).join('')}
                      </div>
                    </fieldset>

                    <div class="s29-field">
                      <div class="s29-field-label-row">
                        <label class="s29-field-label" for="s29-condition-note-input">その他の補足 <span class="s29-badge-opt">任意</span></label>
                        <span class="s29-char-counter" id="s29-note-counter">0 / 60</span>
                      </div>
                      <input id="s29-condition-note-input" name="conditionNote" type="text" maxlength="60" class="s29-control" placeholder="例: セットメニュー・物販は対象外">
                    </div>
                  </div>
                </section>
              </div>

              <!-- Right: Sticky Live Preview & Action -->
              <aside class="s29-preview-column" aria-label="住民側の表示プレビューと発行">
                <div class="s29-preview-box">
                  <div class="s29-preview-label">
                    <span>住民側の表示プレビュー</span>
                    <span class="s29-preview-device-tag">スマホ表示</span>
                  </div>

                  <div class="s29-ticket">
                    <div class="s29-ticket-top">
                      <div class="s29-ticket-store" id="s29-pv-store">${escapeHtml(firstProp.storeName)}</div>
                      <div class="s29-ticket-benefit" id="s29-pv-benefit">10% OFF</div>
                    </div>

                    <div class="s29-ticket-divider" aria-hidden="true">
                      <div class="s29-ticket-dash"></div>
                    </div>

                    <div class="s29-ticket-body">
                      <p class="s29-ticket-title is-placeholder" id="s29-pv-title">クーポンタイトルがここに表示されます</p>

                      <div class="s29-ticket-meta">
                        <div class="s29-ticket-meta-row">
                          <svg class="s29-ticket-meta-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                          <span id="s29-pv-expire">${escapeHtml(formatCouponJpDate(defaultExpireIso))}</span>
                        </div>
                        <div class="s29-ticket-limit-note" id="s29-pv-limit-row">
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                          <span id="s29-pv-limit">利用先着100枚（利用順・上限到達で終了）</span>
                        </div>
                        <div class="s29-ticket-cond-list" id="s29-pv-cond-tags"></div>
                        <div class="s29-ticket-cond-note" id="s29-pv-cond-note" hidden></div>
                      </div>

                      <div class="s29-ticket-cta-mock">店舗で提示して使う</div>
                    </div>
                  </div>

                  <dl class="s29-summary-list">
                    <div class="s29-summary-row">
                      <dt class="s29-summary-key">配布対象</dt>
                      <dd class="s29-summary-val" id="s29-sum-target">投票した住民（${escapeHtml(firstProp.voters.toLocaleString('ja-JP'))}人）</dd>
                    </div>
                    <div class="s29-summary-row">
                      <dt class="s29-summary-key">発行上限</dt>
                      <dd class="s29-summary-val" id="s29-sum-limit">利用先着 100枚</dd>
                    </div>
                    <div class="s29-summary-row">
                      <dt class="s29-summary-key">有効期限</dt>
                      <dd class="s29-summary-val" id="s29-sum-expire">${escapeHtml(formatCouponSlashDate(defaultExpireIso))}</dd>
                    </div>
                    <div class="s29-summary-row">
                      <dt class="s29-summary-key">利用回数</dt>
                      <dd class="s29-summary-val" id="s29-sum-usage">1人1回まで（自動制限）</dd>
                    </div>
                    <div class="s29-summary-row">
                      <dt class="s29-summary-key">最低利用金額</dt>
                      <dd class="s29-summary-val" id="s29-sum-min-spend">指定なし</dd>
                    </div>
                    <div class="s29-summary-row">
                      <dt class="s29-summary-key">店頭確認ルール</dt>
                      <dd class="s29-summary-val" id="s29-sum-rules">他クーポン併用不可</dd>
                    </div>
                  </dl>

                  <div class="s29-action-stack">
                    <button type="submit" class="s29-btn-primary" id="s29-submit-btn">
                      入力内容を確認する
                    </button>
                    <a class="s29-btn-secondary s29-btn-link" href="${escapeHtml(manageHref)}">クーポン管理へ戻る</a>
                  </div>
                </div>
              </aside>
            </div>
          </form>

          <dialog class="s29-confirm-dialog" id="s29-confirm-modal" closedby="any" aria-labelledby="s29-modal-title">
            <div class="s29-modal-panel">
              <h2 class="s29-modal-title" id="s29-modal-title">この内容で発行・配布を開始しますか？</h2>
              <p class="s29-modal-desc" id="s29-modal-desc">発行すると、選択した配布対象へすぐにクーポンが公開されます。</p>
              <dl class="s29-modal-summary" id="s29-modal-summary"></dl>
              <form method="dialog" class="s29-modal-actions">
                <button type="submit" value="cancel" class="s29-btn-secondary" id="s29-modal-cancel" autofocus>修正に戻る</button>
                <button type="submit" value="confirm" class="s29-btn-primary" id="s29-modal-confirm">発行・配布開始</button>
              </form>
            </div>
          </dialog>
        </div>
      </section>
    `;
  }

  function initS29() {
    if (typeof document === 'undefined') return;
    const section = document.querySelector('.s29-view');
    if (!section || section.dataset.s29Bound === 'true') return;
    section.dataset.s29Bound = 'true';

    const form = document.getElementById('s29-coupon-form');
    if (!form) return;

    const el = {
      propSelect: document.getElementById('s29-prop-select'),
      typeInputs: Array.from(form.querySelectorAll('input[name="type"]')),
      benefitLabel: document.getElementById('s29-benefit-label'),
      benefitInput: document.getElementById('s29-benefit-input'),
      benefitUnit: document.getElementById('s29-benefit-unit'),
      benefitPresets: document.getElementById('s29-benefit-presets'),
      benefitError: document.getElementById('s29-benefit-error'),
      titleInput: document.getElementById('s29-title-input'),
      titleCounter: document.getElementById('s29-title-counter'),
      titleError: document.getElementById('s29-title-error'),
      targetInputs: Array.from(form.querySelectorAll('input[name="targetType"]')),
      reachVoters: document.getElementById('s29-reach-voters'),
      unlimitedCheck: document.getElementById('s29-unlimited-check'),
      limitInput: document.getElementById('s29-limit-input'),
      limitUnit: document.getElementById('s29-limit-unit'),
      limitError: document.getElementById('s29-limit-error'),
      expireInput: document.getElementById('s29-expire-input'),
      expireError: document.getElementById('s29-expire-error'),
      monthChips: Array.from(form.querySelectorAll('[data-s29-months]')),
      usageInputs: Array.from(form.querySelectorAll('input[name="usageMode"]')),
      minSpendInput: document.getElementById('s29-min-spend-input'),
      minSpendChips: Array.from(form.querySelectorAll('[data-s29-min-spend]')),
      minSpendError: document.getElementById('s29-min-spend-error'),
      ruleInputs: Array.from(form.querySelectorAll('input[name="rules"]')),
      conditionNoteInput: document.getElementById('s29-condition-note-input'),
      noteCounter: document.getElementById('s29-note-counter'),
      pvStore: document.getElementById('s29-pv-store'),
      pvBenefit: document.getElementById('s29-pv-benefit'),
      pvTitle: document.getElementById('s29-pv-title'),
      pvExpire: document.getElementById('s29-pv-expire'),
      pvLimitRow: document.getElementById('s29-pv-limit-row'),
      pvLimit: document.getElementById('s29-pv-limit'),
      pvCondTags: document.getElementById('s29-pv-cond-tags'),
      pvCondNote: document.getElementById('s29-pv-cond-note'),
      sumTarget: document.getElementById('s29-sum-target'),
      sumLimit: document.getElementById('s29-sum-limit'),
      sumExpire: document.getElementById('s29-sum-expire'),
      sumUsage: document.getElementById('s29-sum-usage'),
      sumMinSpend: document.getElementById('s29-sum-min-spend'),
      sumRules: document.getElementById('s29-sum-rules'),
      modal: document.getElementById('s29-confirm-modal'),
      modalTitle: document.getElementById('s29-modal-title'),
      modalDesc: document.getElementById('s29-modal-desc'),
      modalSummary: document.getElementById('s29-modal-summary'),
      modalConfirm: document.getElementById('s29-modal-confirm'),
      issuedBanner: document.getElementById('s29-issued-banner'),
      issuedBannerMsg: document.getElementById('s29-issued-banner-msg'),
      resetFormBtn: document.getElementById('s29-reset-form-btn'),
      announcer: document.getElementById('s29-error-announcer')
    };

    const today = new Date();
    const todayIso = formatLocalIsoDate(today);
    let lastType = getSelectedValue(el.typeInputs, 'percent');
    const dirtyFields = new WeakSet();
    const activeErrors = new WeakMap();
    let announceTimer = null;
    let announcedField = null;

    function getSelectedValue(inputs, fallback) {
      const checked = inputs.find(input => input.checked);
      return checked ? checked.value : fallback;
    }

    function getCurrentPropertyMeta() {
      const appState = store.getState();
      const candidates = getCouponStoreMetas(appState);
      const propId = el.propSelect?.value || '';
      const matchedMeta = candidates.find(m => m.id === propId) || null;
      const prop = matchedMeta ? store.getPropertyById(matchedMeta.id) : null;
      if (prop && matchedMeta) return { prop, meta: matchedMeta };
      return {
        prop: null,
        meta: { id: '', title: '出店店舗未設定', storeName: '出店店舗が未登録です', hasStoreName: false, voters: 0, optionLabel: '出店済みの店舗がありません' }
      };
    }

    function getState() {
      const type = getSelectedValue(el.typeInputs, 'percent');
      const targetType = getSelectedValue(el.targetInputs, 'all_voters');
      const usageMode = getSelectedValue(el.usageInputs, 'once');
      const rules = el.ruleInputs.filter(input => input.checked).map(input => input.value);
      return {
        type,
        benefitValue: el.benefitInput ? el.benefitInput.value : '',
        title: el.titleInput ? el.titleInput.value : '',
        targetType,
        unlimited: Boolean(el.unlimitedCheck?.checked),
        maxLimit: el.limitInput ? el.limitInput.value : '',
        expireDate: el.expireInput ? el.expireInput.value : '',
        usageMode,
        minSpend: el.minSpendInput ? el.minSpendInput.value.trim() : '',
        rules,
        conditionNote: el.conditionNoteInput ? el.conditionNoteInput.value : ''
      };
    }

    function getTargetLabel(targetType) {
      if (targetType === 'all_voters') return 'この空き店舗に投票した住民';
      if (targetType === 'survey_respondent') return '来店後アンケートの回答者';
      return 'マチリク登録住民全員';
    }

    function getTargetSummary(targetType, voters) {
      if (targetType === 'all_voters') return `投票した住民（${voters.toLocaleString('ja-JP')}人）`;
      if (targetType === 'survey_respondent') return 'アンケート回答者（お礼用）';
      return '登録住民全員（約1,200人）';
    }

    function linkError(inputEl, shown) {
      if (!inputEl) return;
      const errorId = inputEl.dataset?.error;
      if (!errorId) return;
      const ids = (inputEl.getAttribute('aria-describedby') || '').split(/\s+/).filter(id => id && id !== errorId);
      if (shown) ids.push(errorId);
      if (ids.length) inputEl.setAttribute('aria-describedby', ids.join(' '));
      else inputEl.removeAttribute('aria-describedby');
    }

    function spokenLabel(inputEl) {
      const lbl = inputEl?.labels?.[0];
      if (!lbl) return '';
      const clone = lbl.cloneNode(true);
      clone.querySelectorAll('.s29-badge-req, .s29-badge-opt, .s29-badge-sys, .s29-badge-staff, [aria-hidden="true"]').forEach(n => n.remove());
      return clone.textContent.replace(/\s+/g, ' ').trim();
    }

    function announceError(inputEl, message) {
      if (!el.announcer) return;
      const label = spokenLabel(inputEl);
      clearTimeout(announceTimer);
      el.announcer.textContent = '';
      announcedField = inputEl;
      announceTimer = setTimeout(() => {
        el.announcer.textContent = label ? `${label}: ${message}` : message;
      }, 500);
    }

    function clearFieldError(inputEl, errorEl) {
      if (!inputEl || !errorEl) return;
      inputEl.classList.remove('is-invalid');
      inputEl.setAttribute('aria-invalid', 'false');
      linkError(inputEl, false);
      errorEl.hidden = true;
      activeErrors.delete(inputEl);
      if (announcedField === inputEl) {
        clearTimeout(announceTimer);
        if (el.announcer) el.announcer.textContent = '';
        announcedField = null;
      }
    }

    function setFieldError(inputEl, errorEl, msg, shouldAnnounce = false) {
      if (!inputEl || !errorEl) return;
      const prevMsg = activeErrors.get(inputEl);
      errorEl.textContent = msg;
      errorEl.hidden = false;
      inputEl.classList.add('is-invalid');
      inputEl.setAttribute('aria-invalid', 'true');
      linkError(inputEl, true);
      activeErrors.set(inputEl, msg);
      if (shouldAnnounce && prevMsg !== msg) {
        announceError(inputEl, msg);
      }
    }

    function validateField(inputEl, shouldAnnounce = false) {
      const s = getState();
      if (inputEl === el.propSelect) {
        const { prop } = getCurrentPropertyMeta();
        if (!prop) {
          setFieldError(el.propSelect, document.getElementById('s29-prop-error'), '対象店舗を選択してください。', shouldAnnounce);
          return false;
        }
        clearFieldError(el.propSelect, document.getElementById('s29-prop-error'));
        return true;
      }
      if (inputEl === el.benefitInput) {
        const rawBenefit = s.benefitValue.trim();
        if (s.type === 'service') {
          if (!rawBenefit) {
            setFieldError(el.benefitInput, el.benefitError, '無料サービス内容を入力してください。', shouldAnnounce);
            return false;
          }
        } else {
          const num = Number(rawBenefit);
          if (!rawBenefit || !Number.isFinite(num) || num <= 0) {
            setFieldError(el.benefitInput, el.benefitError, '1以上の数値を入力してください。', shouldAnnounce);
            return false;
          }
          if (s.type === 'percent' && (num > 99 || !Number.isInteger(num))) {
            setFieldError(el.benefitInput, el.benefitError, '割引率は1〜99の整数で入力してください。', shouldAnnounce);
            return false;
          }
          if (s.type === 'amount' && (num > 50000 || !Number.isInteger(num))) {
            setFieldError(el.benefitInput, el.benefitError, '割引額は1〜50,000の整数で入力してください。', shouldAnnounce);
            return false;
          }
        }
        clearFieldError(el.benefitInput, el.benefitError);
        return true;
      }
      if (inputEl === el.titleInput) {
        if (!s.title.trim()) {
          setFieldError(el.titleInput, el.titleError, 'クーポンタイトルを入力してください。', shouldAnnounce);
          return false;
        }
        clearFieldError(el.titleInput, el.titleError);
        return true;
      }
      if (inputEl === el.limitInput) {
        if (s.unlimited) {
          clearFieldError(el.limitInput, el.limitError);
          return true;
        }
        const lim = Number(s.maxLimit);
        if (!s.maxLimit || !Number.isInteger(lim) || lim < 1 || lim > 10000) {
          setFieldError(el.limitInput, el.limitError, '1〜10,000の整数を入力してください。', shouldAnnounce);
          return false;
        }
        clearFieldError(el.limitInput, el.limitError);
        return true;
      }
      if (inputEl === el.expireInput) {
        if (!s.expireDate || s.expireDate < todayIso) {
          setFieldError(el.expireInput, el.expireError, `本日（${formatCouponSlashDate(todayIso)}）以降の日付を選択してください。`, shouldAnnounce);
          return false;
        }
        clearFieldError(el.expireInput, el.expireError);
        return true;
      }
      if (inputEl === el.minSpendInput) {
        if (s.minSpend !== '') {
          const spend = Number(s.minSpend);
          if (!Number.isFinite(spend) || spend < 0 || spend > 100000) {
            setFieldError(el.minSpendInput, el.minSpendError, '0〜100,000の金額を入力してください。', shouldAnnounce);
            return false;
          }
        }
        clearFieldError(el.minSpendInput, el.minSpendError);
        return true;
      }
      return true;
    }

    function validateAll() {
      const fields = [el.propSelect, el.benefitInput, el.titleInput, el.limitInput, el.expireInput, el.minSpendInput].filter(Boolean);
      let firstInvalid = null;
      fields.forEach(field => {
        dirtyFields.add(field);
        const ok = validateField(field, false);
        if (!ok && !firstInvalid) firstInvalid = field;
      });
      if (firstInvalid) firstInvalid.focus();
      return !firstInvalid;
    }

    function renderBenefitPresets() {
      if (!el.benefitPresets) return;
      const s = getState();
      const presets = S29_BENEFIT_PRESETS[s.type] || [];
      const currentVal = s.benefitValue.trim();
      el.benefitPresets.replaceChildren();
      presets.forEach(item => {
        const isActive = currentVal === item.value;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 's29-preset-chip' + (isActive ? ' is-active' : '');
        btn.setAttribute('aria-pressed', String(isActive));
        btn.textContent = item.label;
        btn.addEventListener('click', () => {
          el.benefitInput.value = item.value;
          dirtyFields.add(el.benefitInput);
          clearFieldError(el.benefitInput, el.benefitError);
          renderBenefitPresets();
          renderPreview();
        });
        el.benefitPresets.appendChild(btn);
      });
    }

    function setBenefitLabel(text) {
      if (!el.benefitLabel) return;
      el.benefitLabel.replaceChildren(document.createTextNode(`${text} `));
      const badge = document.createElement('span');
      badge.className = 's29-badge-req';
      badge.textContent = '必須';
      el.benefitLabel.appendChild(badge);
    }

    function applyTypeConfig(newType) {
      const changed = newType !== lastType;
      lastType = newType;

      if (newType === 'percent') {
        setBenefitLabel('割引率');
        el.benefitInput.type = 'number';
        el.benefitInput.inputMode = 'numeric';
        el.benefitInput.min = '1';
        el.benefitInput.max = '99';
        el.benefitInput.step = '1';
        el.benefitInput.removeAttribute('maxlength');
        el.benefitInput.placeholder = '10';
        el.benefitUnit.textContent = '% OFF';
        el.benefitUnit.hidden = false;
        el.benefitInput.classList.remove('is-no-unit');
        if (el.titleInput) el.titleInput.placeholder = '例: 【オープン感謝】全品10% OFFクーポン';
        if (changed) el.benefitInput.value = '10';
      } else if (newType === 'amount') {
        setBenefitLabel('割引額');
        el.benefitInput.type = 'number';
        el.benefitInput.inputMode = 'numeric';
        el.benefitInput.min = '1';
        el.benefitInput.max = '50000';
        el.benefitInput.step = '1';
        el.benefitInput.removeAttribute('maxlength');
        el.benefitInput.placeholder = '300';
        el.benefitUnit.textContent = '円引き';
        el.benefitUnit.hidden = false;
        el.benefitInput.classList.remove('is-no-unit');
        if (el.titleInput) el.titleInput.placeholder = '例: 【オープン感謝】300円引きクーポン';
        if (changed) el.benefitInput.value = '300';
      } else {
        setBenefitLabel('無料サービス内容');
        el.benefitInput.type = 'text';
        el.benefitInput.inputMode = 'text';
        el.benefitInput.removeAttribute('min');
        el.benefitInput.removeAttribute('max');
        el.benefitInput.removeAttribute('step');
        el.benefitInput.maxLength = 40;
        el.benefitInput.placeholder = '例: ドリンク1杯無料';
        el.benefitUnit.textContent = '';
        el.benefitUnit.hidden = true;
        el.benefitInput.classList.add('is-no-unit');
        if (el.titleInput) el.titleInput.placeholder = '例: 【ご来店特典】ドリンク1杯無料クーポン';
        if (changed) el.benefitInput.value = 'ドリンク1杯無料';
      }

      clearFieldError(el.benefitInput, el.benefitError);
      renderBenefitPresets();
      renderPreview();
    }

    function formatMinSpendText(s) {
      const spendNum = Number(s.minSpend);
      if (s.minSpend !== '' && Number.isFinite(spendNum) && spendNum > 0) {
        return `お会計${Math.floor(spendNum).toLocaleString('ja-JP')}円以上`;
      }
      return '指定なし';
    }

    function formatStaffRulesText(s) {
      const parts = [];
      s.rules.forEach(r => parts.push(r));
      if (s.conditionNote.trim()) parts.push(s.conditionNote.trim());
      return parts.length ? parts.join(' / ') : '指定なし';
    }

    function formatLimitSummary(s) {
      if (s.unlimited) return '上限なし';
      const limNum = Number(s.maxLimit);
      const unit = getCouponLimitUnit(s.usageMode);
      return (s.maxLimit && Number.isFinite(limNum) && limNum > 0)
        ? `利用先着 ${Math.floor(limNum).toLocaleString('ja-JP')}${unit}`
        : '未設定';
    }

    function formatFullCondition(s) {
      const parts = [s.usageMode === 'once' ? '1人1回まで' : '期間中何度でも可'];
      const spendNum = Number(s.minSpend);
      if (s.minSpend !== '' && Number.isFinite(spendNum) && spendNum > 0) {
        parts.push(`お会計${spendNum.toLocaleString('ja-JP')}円以上`);
      }
      s.rules.forEach(r => parts.push(r));
      if (s.conditionNote.trim()) parts.push(s.conditionNote.trim());
      return parts.join(' / ');
    }

    function renderPreview() {
      const { meta } = getCurrentPropertyMeta();
      const s = getState();

      if (el.pvStore) el.pvStore.textContent = meta.storeName;
      if (el.reachVoters) el.reachVoters.textContent = `対象 ${meta.voters.toLocaleString('ja-JP')}人`;

      const benefitText = formatS29Benefit(s.type, s.benefitValue);
      if (el.pvBenefit) {
        if (benefitText) {
          el.pvBenefit.textContent = benefitText;
          el.pvBenefit.classList.remove('is-placeholder');
        } else {
          el.pvBenefit.textContent = '特典内容を入力';
          el.pvBenefit.classList.add('is-placeholder');
        }
      }

      const titleText = s.title.trim();
      if (el.pvTitle) {
        if (titleText) {
          el.pvTitle.textContent = titleText;
          el.pvTitle.classList.remove('is-placeholder');
        } else {
          el.pvTitle.textContent = 'クーポンタイトルがここに表示されます';
          el.pvTitle.classList.add('is-placeholder');
        }
      }

      if (el.titleCounter) {
        const len = s.title.length;
        el.titleCounter.textContent = `${len} / 40`;
        el.titleCounter.classList.toggle('is-near', len >= 36);
      }

      if (el.pvExpire) el.pvExpire.textContent = formatCouponJpDate(s.expireDate);

      if (el.pvCondTags) {
        el.pvCondTags.replaceChildren();
        const usagePill = document.createElement('span');
        usagePill.className = 's29-ticket-cond-pill is-sys';
        usagePill.textContent = s.usageMode === 'once' ? '1人1回まで' : '期間中何度でも可';
        el.pvCondTags.appendChild(usagePill);

        const spendNum = Number(s.minSpend);
        if (s.minSpend !== '' && Number.isFinite(spendNum) && spendNum > 0) {
          const spendPill = document.createElement('span');
          spendPill.className = 's29-ticket-cond-pill';
          spendPill.textContent = `お会計${spendNum.toLocaleString('ja-JP')}円以上`;
          el.pvCondTags.appendChild(spendPill);
        }

        s.rules.forEach(rule => {
          const pill = document.createElement('span');
          pill.className = 's29-ticket-cond-pill';
          pill.textContent = rule;
          el.pvCondTags.appendChild(pill);
        });
      }

      const noteText = s.conditionNote.trim();
      if (el.noteCounter) el.noteCounter.textContent = `${s.conditionNote.length} / 60`;
      if (el.pvCondNote) {
        if (noteText) {
          el.pvCondNote.textContent = `※ ${noteText}`;
          el.pvCondNote.hidden = false;
        } else {
          el.pvCondNote.textContent = '';
          el.pvCondNote.hidden = true;
        }
      }

      const limitUnit = getCouponLimitUnit(s.usageMode);
      if (el.limitUnit) {
        el.limitUnit.textContent = limitUnit;
      }

      if (el.pvLimitRow && el.pvLimit) {
        const limNum = Number(s.maxLimit);
        if (!s.unlimited && s.maxLimit && Number.isFinite(limNum) && limNum > 0) {
          el.pvLimit.textContent = `利用先着${Math.floor(limNum).toLocaleString('ja-JP')}${limitUnit}（利用順・上限到達で終了）`;
          el.pvLimitRow.hidden = false;
        } else {
          el.pvLimitRow.hidden = true;
        }
      }

      if (el.sumTarget) el.sumTarget.textContent = getTargetSummary(s.targetType, meta.voters);
      if (el.sumLimit) el.sumLimit.textContent = formatLimitSummary(s);
      if (el.sumExpire) el.sumExpire.textContent = formatCouponSlashDate(s.expireDate);
      if (el.sumUsage) el.sumUsage.textContent = s.usageMode === 'once' ? '1人1回まで（自動制限）' : '期間中何度でも';
      if (el.sumMinSpend) el.sumMinSpend.textContent = formatMinSpendText(s);
      if (el.sumRules) el.sumRules.textContent = formatStaffRulesText(s);

      el.minSpendChips.forEach(chip => {
        const active = chip.dataset.s29MinSpend === s.minSpend;
        chip.classList.toggle('is-active', active);
        chip.setAttribute('aria-pressed', String(active));
      });
    }

    function openConfirmModal() {
      const { meta } = getCurrentPropertyMeta();
      const s = getState();
      const isSurveyReward = s.targetType === 'survey_respondent';
      if (el.modalTitle) {
        el.modalTitle.textContent = isSurveyReward
          ? 'この内容でアンケート用クーポンを登録しますか？'
          : 'この内容で発行・配布を開始しますか？';
      }
      if (el.modalDesc) {
        el.modalDesc.textContent = isSurveyReward
          ? '登録すると、来店アンケート画面でお礼クーポンとして設定できるようになります。'
          : '発行すると、選択した配布対象へすぐにクーポンが公開されます。';
      }
      if (el.modalConfirm) {
        el.modalConfirm.textContent = isSurveyReward ? 'クーポンを登録する' : '発行・配布開始';
      }

      const rows = [
        ['対象店舗', meta.storeName],
        ['タイトル', s.title.trim()],
        ['特典内容', formatS29Benefit(s.type, s.benefitValue)],
        ['配布対象', getTargetSummary(s.targetType, meta.voters)],
        ['発行上限', formatLimitSummary(s)],
        ['有効期限', formatCouponSlashDate(s.expireDate)],
        ['利用回数', s.usageMode === 'once' ? '1人1回まで（自動制限）' : '期間中何度でも'],
        ['最低利用金額', formatMinSpendText(s)],
        ['店頭確認ルール', formatStaffRulesText(s)]
      ];

      if (el.modalSummary) {
        el.modalSummary.replaceChildren();
        rows.forEach(([k, v]) => {
          const row = document.createElement('div');
          row.className = 's29-summary-row';
          const keyEl = document.createElement('dt');
          keyEl.className = 's29-summary-key';
          keyEl.textContent = k;
          const valEl = document.createElement('dd');
          valEl.className = 's29-summary-val';
          valEl.textContent = v;
          row.appendChild(keyEl);
          row.appendChild(valEl);
          el.modalSummary.appendChild(row);
        });
      }

      if (el.modal && typeof el.modal.showModal === 'function') {
        el.modal.returnValue = '';
        el.modal.showModal();
      } else {
        issueCoupon();
      }
    }

    function issueCoupon() {
      const { prop, meta } = getCurrentPropertyMeta();
      if (!prop) {
        MachirikuApp.showToast('対象店舗を選んでください。');
        return;
      }
      const s = getState();
      const isSurveyReward = s.targetType === 'survey_respondent';
      store.createCoupon({
        propId: prop.id,
        storeName: meta.storeName,
        title: s.title.trim(),
        type: s.type,
        discountValue: formatS29Benefit(s.type, s.benefitValue),
        targetType: s.targetType,
        targetLabel: getTargetLabel(s.targetType),
        unlimited: s.unlimited,
        maxLimit: s.unlimited ? null : Math.floor(Number(s.maxLimit)),
        expireDate: s.expireDate,
        usageMode: s.usageMode,
        minSpend: s.minSpend === '' ? null : Number(s.minSpend),
        rules: [...s.rules],
        conditionNote: s.conditionNote.trim(),
        condition: formatFullCondition(s)
      });

      if (el.issuedBannerMsg) {
        el.issuedBannerMsg.textContent = isSurveyReward
          ? `「${s.title.trim()}」をアンケート用クーポンとして登録しました`
          : `「${s.title.trim()}」を発行・配布開始しました（${getTargetSummary(s.targetType, meta.voters)}）`;
      }
      if (el.issuedBanner) {
        el.issuedBanner.hidden = false;
      }
      MachirikuApp.showToast(isSurveyReward ? 'アンケート用クーポンを登録しました' : '新しいクーポンを発行・配布開始しました');
      const reduceMotion = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (typeof window !== 'undefined' && window.scrollTo) {
        window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
      }
    }

    // Event wiring
    if (el.propSelect) {
      el.propSelect.addEventListener('change', () => {
        dirtyFields.add(el.propSelect);
        validateField(el.propSelect, true);
        renderPreview();
      });
    }

    el.typeInputs.forEach(input => {
      input.addEventListener('change', () => {
        if (input.checked) applyTypeConfig(input.value);
      });
    });

    if (el.benefitInput) {
      el.benefitInput.addEventListener('input', () => {
        dirtyFields.add(el.benefitInput);
        if (el.benefitInput.getAttribute('aria-invalid') === 'true') {
          validateField(el.benefitInput, false);
        }
        renderBenefitPresets();
        renderPreview();
      });
      el.benefitInput.addEventListener('blur', () => {
        if (dirtyFields.has(el.benefitInput)) validateField(el.benefitInput, true);
      });
    }

    if (el.titleInput) {
      el.titleInput.addEventListener('input', () => {
        dirtyFields.add(el.titleInput);
        if (el.titleInput.getAttribute('aria-invalid') === 'true') {
          validateField(el.titleInput, false);
        }
        renderPreview();
      });
      el.titleInput.addEventListener('blur', () => {
        if (dirtyFields.has(el.titleInput)) validateField(el.titleInput, true);
      });
    }

    el.targetInputs.forEach(input => {
      input.addEventListener('change', renderPreview);
    });

    if (el.unlimitedCheck) {
      el.unlimitedCheck.addEventListener('change', () => {
        const unlimited = el.unlimitedCheck.checked;
        el.limitInput.disabled = unlimited;
        el.limitUnit.classList.toggle('is-disabled', unlimited);
        clearFieldError(el.limitInput, el.limitError);
        renderPreview();
      });
    }

    if (el.limitInput) {
      el.limitInput.addEventListener('input', () => {
        dirtyFields.add(el.limitInput);
        if (el.limitInput.getAttribute('aria-invalid') === 'true') {
          validateField(el.limitInput, false);
        }
        renderPreview();
      });
      el.limitInput.addEventListener('blur', () => {
        if (dirtyFields.has(el.limitInput)) validateField(el.limitInput, true);
      });
    }

    if (el.expireInput) {
      el.expireInput.addEventListener('input', () => {
        dirtyFields.add(el.expireInput);
        el.monthChips.forEach(c => {
          c.classList.remove('is-active');
          c.setAttribute('aria-pressed', 'false');
        });
        if (el.expireInput.getAttribute('aria-invalid') === 'true') {
          validateField(el.expireInput, false);
        }
        renderPreview();
      });
      el.expireInput.addEventListener('blur', () => {
        if (dirtyFields.has(el.expireInput)) validateField(el.expireInput, true);
      });
    }

    el.monthChips.forEach(chip => {
      chip.addEventListener('click', () => {
        const months = Number(chip.dataset.s29Months);
        el.expireInput.value = addMonthsLocalIso(today, months);
        dirtyFields.add(el.expireInput);
        el.monthChips.forEach(c => {
          const active = c === chip;
          c.classList.toggle('is-active', active);
          c.setAttribute('aria-pressed', String(active));
        });
        clearFieldError(el.expireInput, el.expireError);
        renderPreview();
      });
    });

    el.usageInputs.forEach(input => {
      input.addEventListener('change', renderPreview);
    });

    if (el.minSpendInput) {
      el.minSpendInput.addEventListener('input', () => {
        dirtyFields.add(el.minSpendInput);
        if (el.minSpendInput.getAttribute('aria-invalid') === 'true') {
          validateField(el.minSpendInput, false);
        }
        renderPreview();
      });
      el.minSpendInput.addEventListener('blur', () => {
        if (dirtyFields.has(el.minSpendInput)) validateField(el.minSpendInput, true);
      });
    }

    el.minSpendChips.forEach(chip => {
      chip.addEventListener('click', () => {
        el.minSpendInput.value = chip.dataset.s29MinSpend || '';
        dirtyFields.add(el.minSpendInput);
        clearFieldError(el.minSpendInput, el.minSpendError);
        renderPreview();
      });
    });

    el.ruleInputs.forEach(input => {
      input.addEventListener('change', renderPreview);
    });

    if (el.conditionNoteInput) {
      el.conditionNoteInput.addEventListener('input', renderPreview);
    }

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!validateAll()) return;
      openConfirmModal();
    });

    if (el.modal) {
      // Fallback for browsers without <dialog closedby="any"> support
      if (!('closedBy' in HTMLDialogElement.prototype)) {
        const isOutside = (ev) => {
          const r = el.modal.getBoundingClientRect();
          return ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom;
        };
        let pressedOutside = false;
        el.modal.addEventListener('pointerdown', (ev) => {
          pressedOutside = isOutside(ev);
        });
        el.modal.addEventListener('pointerup', (ev) => {
          if (pressedOutside && isOutside(ev)) el.modal.close('cancel');
        });
      }

      el.modal.addEventListener('close', () => {
        const action = el.modal.returnValue;
        el.modal.returnValue = '';
        if (action === 'confirm') {
          issueCoupon();
        }
      });
    }

    if (el.resetFormBtn) {
      el.resetFormBtn.addEventListener('click', () => {
        el.titleInput.value = '';
        el.minSpendInput.value = '';
        el.conditionNoteInput.value = '';
        clearFieldError(el.titleInput, el.titleError);
        clearFieldError(el.minSpendInput, el.minSpendError);
        if (el.issuedBanner) el.issuedBanner.hidden = true;
        renderPreview();
        el.titleInput.focus();
      });
    }

    // Initial sync
    renderBenefitPresets();
    renderPreview();
  }

  // =========================================================================
  // S30: 受け取ったクーポン (チケットカード + タブ切替 + 店頭消込モーダル)
  // =========================================================================
  let s30ActiveTab = 'USABLE';
  let s30StorageBound = false;
  let s30RefreshHandler = null;
  let s30TearSession = null;
  let s31TearSession = null;
  let s31StorageBound = false;
  let s31RefreshHandler = null;

  const TEAR_SOUND_ON_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>';
  const TEAR_SOUND_OFF_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>';
  const TEAR_CAUTION_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>';
  const TEAR_CHECK_SVG = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>';

  function renderTearSoundButtonMarkup(prefix) {
    return `<button type="button" class="mt-tear-sound-icon-btn is-muted" id="${prefix}-sound-btn" aria-pressed="false" aria-label="効果音をオンにする" title="効果音をオンにする">${TEAR_SOUND_OFF_SVG}</button>`;
  }

  function renderTearConfirmDialogMarkup(prefix) {
    return `
      <dialog class="mt-tear-confirm-dialog" id="${prefix}-confirm-dialog" closedby="any" aria-labelledby="${prefix}-confirm-title">
        <div class="mt-tear-confirm-panel">
          <h2 class="mt-tear-confirm-title" id="${prefix}-confirm-title">スワイプせずに利用を確定しますか？</h2>
          <p class="mt-tear-confirm-body">お会計時にスタッフの前で操作してください。<br>一度確定すると元に戻せません。</p>
          <form method="dialog" class="mt-tear-confirm-actions">
            <button type="submit" value="cancel" class="mt-tear-confirm-cancel" autofocus>キャンセル</button>
            <button type="submit" value="confirm" class="mt-tear-confirm-submit">利用を確定する</button>
          </form>
        </div>
      </dialog>
    `;
  }

  function renderTearControlsMarkup(prefix) {
    return `
      <div class="mt-tear-stage" id="${prefix}-tear-mount"></div>
      <div class="mt-tear-footer">
        <p class="mt-tear-multi-info" id="${prefix}-multi-info" hidden></p>
        <div class="mt-tear-status-box" id="${prefix}-status-box" hidden></div>
        <div class="mt-tear-caution" id="${prefix}-caution" hidden>
          <span class="mt-tear-caution-icon" aria-hidden="true">${TEAR_CAUTION_SVG}</span>
          <span class="mt-tear-caution-text">
            <span>お会計時にスタッフの前でスワイプしてください。</span>
            <strong>一度確定すると元に戻せません。</strong>
          </span>
        </div>
        <div class="mt-tear-primary-actions">
          <button type="button" class="mt-tear-reset-btn" id="${prefix}-reset-btn" hidden>次の会計用にリセット</button>
          <button type="button" class="mt-tear-done-close-btn" id="${prefix}-done-close-btn" hidden>閉じる</button>
          <button type="button" class="mt-tear-fallback-link" id="${prefix}-fallback-btn" hidden>スワイプできない場合はこちら</button>
        </div>
        <p class="mt-tear-code-caption" id="${prefix}-code-caption">店舗確認用コード：<span class="mt-tear-code-val" id="${prefix}-code">-</span></p>
      </div>
    `;
  }

  function createCouponTearSession(config) {
    const {
      couponId,
      tearMount,
      headingEl,
      multiInfoEl,
      statusBoxEl,
      cautionEl,
      fallbackBtn,
      resetBtn,
      doneCloseBtn,
      soundBtn,
      codeEl,
      closeBtn,
      confirmDialog,
      onDoneClose,
      onAfterChange
    } = config;

    let destroyed = false;
    let tearCtrl = null;
    let confirmLightDismissBound = false;

    const findCoupon = () => {
      const state = store.getState();
      return (state.coupons || []).find(item => item.id === couponId) || null;
    };

    const syncSoundButton = () => {
      if (!soundBtn) return;
      const muted = tearCtrl
        ? tearCtrl.isMuted()
        : Boolean(window.MachirikuTicketTear?.isMuted?.());
      const label = muted ? '効果音をオンにする' : '効果音をオフにする';
      soundBtn.setAttribute('aria-pressed', String(!muted));
      soundBtn.setAttribute('aria-label', label);
      soundBtn.setAttribute('title', label);
      soundBtn.classList.toggle('is-muted', muted);
      soundBtn.innerHTML = muted ? TEAR_SOUND_OFF_SVG : TEAR_SOUND_ON_SVG;
    };

    const setCautionWarning = () => {
      if (!cautionEl) return;
      cautionEl.className = 'mt-tear-caution';
      cautionEl.innerHTML = `<span class="mt-tear-caution-icon" aria-hidden="true">${TEAR_CAUTION_SVG}</span><span class="mt-tear-caution-text"><span>お会計時にスタッフの前でスワイプしてください。</span><strong>一度確定すると元に戻せません。</strong></span>`;
      cautionEl.hidden = false;
    };

    const setCautionCompleted = (redeemedAt) => {
      if (!cautionEl) return;
      cautionEl.className = 'mt-tear-caution is-completed';
      cautionEl.replaceChildren();
      const icon = document.createElement('span');
      icon.className = 'mt-tear-caution-icon';
      icon.setAttribute('aria-hidden', 'true');
      icon.innerHTML = TEAR_CHECK_SVG;
      const textWrap = document.createElement('span');
      textWrap.className = 'mt-tear-caution-text';
      const msg = document.createElement('strong');
      msg.textContent = `利用を確定しました（利用日時：${redeemedAt || '利用完了'}）`;
      textWrap.appendChild(msg);
      cautionEl.appendChild(icon);
      cautionEl.appendChild(textWrap);
      cautionEl.hidden = false;
    };

    const syncFooterState = (couponObj, st, mode) => {
      if (headingEl) headingEl.textContent = st.usable || mode === 'completed' || mode === 'settled_multi' ? 'クーポンを使う' : 'クーポン詳細';
      if (codeEl) codeEl.textContent = couponObj?.code || '-';

      if (mode === 'tearing') {
        if (cautionEl) cautionEl.hidden = true;
        if (fallbackBtn) fallbackBtn.hidden = true;
        if (resetBtn) resetBtn.hidden = true;
        if (doneCloseBtn) doneCloseBtn.hidden = true;
        if (statusBoxEl) statusBoxEl.hidden = true;
        if (soundBtn) soundBtn.hidden = false;
        return;
      }

      const isMulti = couponObj?.usageMode === 'multi';
      const usedTimes = Math.max(0, Number(couponObj?.myUsedCount) || 0);

      if (mode === 'settled_multi') {
        if (multiInfoEl) {
          multiInfoEl.textContent = `これまでの利用回数: ${usedTimes.toLocaleString('ja-JP')}回（最終: ${couponObj?.redeemedAt || '利用済み'}）`;
          multiInfoEl.hidden = false;
        }
        if (statusBoxEl) statusBoxEl.hidden = true;
        setCautionCompleted(couponObj?.redeemedAt);
        if (fallbackBtn) fallbackBtn.hidden = true;
        if (resetBtn) resetBtn.hidden = false;
        if (doneCloseBtn) doneCloseBtn.hidden = false;
        if (soundBtn) soundBtn.hidden = false;
        return;
      }

      if (mode === 'completed') {
        if (multiInfoEl) multiInfoEl.hidden = true;
        if (statusBoxEl) statusBoxEl.hidden = true;
        setCautionCompleted(couponObj?.redeemedAt);
        if (fallbackBtn) fallbackBtn.hidden = true;
        if (resetBtn) resetBtn.hidden = true;
        if (doneCloseBtn) doneCloseBtn.hidden = false;
        if (soundBtn) soundBtn.hidden = true;
        return;
      }

      if (st.usable) {
        if (multiInfoEl) {
          if (isMulti && usedTimes > 0) {
            multiInfoEl.textContent = `これまでの利用回数: ${usedTimes.toLocaleString('ja-JP')}回（最終: ${couponObj?.redeemedAt || '利用済み'}）`;
            multiInfoEl.hidden = false;
          } else {
            multiInfoEl.hidden = true;
          }
        }
        if (statusBoxEl) statusBoxEl.hidden = true;
        setCautionWarning();
        if (fallbackBtn) fallbackBtn.hidden = false;
        if (resetBtn) resetBtn.hidden = true;
        if (doneCloseBtn) doneCloseBtn.hidden = true;
        if (soundBtn) soundBtn.hidden = false;
      } else {
        if (multiInfoEl) multiInfoEl.hidden = true;
        if (cautionEl) cautionEl.hidden = true;
        if (fallbackBtn) fallbackBtn.hidden = true;
        if (resetBtn) resetBtn.hidden = true;
        if (doneCloseBtn) doneCloseBtn.hidden = true;
        if (soundBtn) soundBtn.hidden = true;
        if (statusBoxEl) {
          statusBoxEl.textContent = st.reason || 'このクーポンは利用できません';
          statusBoxEl.className = 'mt-tear-status-box' + (st.statusKey === 'STOPPED' ? ' is-stopped' : '');
          statusBoxEl.hidden = false;
        }
      }
    };

    const initialCoupon = findCoupon();
    if (!initialCoupon) return null;
    const initialState = getS30CouponState(initialCoupon);
    syncFooterState(initialCoupon, initialState, 'idle');

    if (tearMount && window.MachirikuTicketTear && typeof window.MachirikuTicketTear.mount === 'function') {
      tearCtrl = window.MachirikuTicketTear.mount(tearMount, {
        coupon: initialCoupon,
        usable: initialState.usable,
        statusKey: initialState.statusKey,
        onCommit: () => {
          if (destroyed) return { ok: false };
          const res = store.redeemCoupon(couponId);
          if (!res.success) {
            const fresh = findCoupon() || initialCoupon;
            const freshSt = getS30CouponState(fresh);
            syncFooterState(fresh, freshSt, 'idle');
            if (typeof onAfterChange === 'function') onAfterChange();
            MachirikuApp.showToast(res.message || 'このクーポンは利用できません');
            return { ok: false, coupon: fresh, statusKey: freshSt.statusKey };
          }
          const updated = res.coupon || findCoupon() || initialCoupon;
          const nextSt = getS30CouponState(updated);
          syncFooterState(updated, nextSt, 'tearing');
          if (typeof onAfterChange === 'function') onAfterChange();
          MachirikuApp.showToast(
            updated.usageMode === 'multi'
              ? 'クーポンを利用しました（期間中は再度ご利用いただけます）'
              : 'クーポンを利用済みにしました'
          );
          return { ok: true, coupon: updated };
        },
        onSettled: (settledCoupon) => {
          if (destroyed) return;
          const latest = findCoupon() || settledCoupon || initialCoupon;
          const latestSt = getS30CouponState(latest);
          const canResetMulti = latest.usageMode === 'multi' && latestSt.usable;
          syncFooterState(latest, latestSt, canResetMulti ? 'settled_multi' : 'completed');
          const active = document.activeElement;
          if (doneCloseBtn && (!active || active === document.body || active === fallbackBtn)) {
            doneCloseBtn.focus();
          } else if (closeBtn && (!active || active === document.body || active === fallbackBtn)) {
            closeBtn.focus();
          }
        }
      });
    }

    syncSoundButton();

    const onConfirmClose = () => {
      if (!confirmDialog) return;
      const result = confirmDialog.returnValue;
      confirmDialog.returnValue = '';
      if (destroyed) return;
      if (result === 'confirm' && tearCtrl) {
        tearCtrl.triggerTear();
      } else if (fallbackBtn && !fallbackBtn.hidden) {
        fallbackBtn.focus();
      }
    };

    if (confirmDialog && confirmDialog.dataset.lightDismissBound !== 'true') {
      confirmDialog.dataset.lightDismissBound = 'true';
      confirmLightDismissBound = true;
      if (typeof HTMLDialogElement !== 'undefined' && !('closedBy' in HTMLDialogElement.prototype)) {
        const isOutside = (ev) => {
          const r = confirmDialog.getBoundingClientRect();
          return ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom;
        };
        let pressedOutside = false;
        confirmDialog.addEventListener('pointerdown', (ev) => {
          pressedOutside = isOutside(ev);
        });
        confirmDialog.addEventListener('pointerup', (ev) => {
          if (pressedOutside && isOutside(ev)) confirmDialog.close('cancel');
        });
      }
    }

    const onFallbackClick = () => {
      if (destroyed || !tearCtrl) return;
      if (confirmDialog && typeof confirmDialog.showModal === 'function') {
        confirmDialog.returnValue = '';
        confirmDialog.showModal();
      }
    };

    const onResetClick = () => {
      if (destroyed) return;
      const latest = findCoupon();
      if (!latest) return;
      const latestSt = getS30CouponState(latest);
      syncFooterState(latest, latestSt, 'idle');
      if (tearCtrl) tearCtrl.reset(latest, latestSt.usable, latestSt.statusKey);
      if (latestSt.usable && fallbackBtn) fallbackBtn.focus();
    };

    const onDoneCloseClick = () => {
      if (destroyed) return;
      if (typeof onDoneClose === 'function') onDoneClose();
    };

    const onSoundClick = () => {
      if (destroyed) return;
      const currentMuted = tearCtrl
        ? tearCtrl.isMuted()
        : Boolean(window.MachirikuTicketTear?.isMuted?.());
      const nextMuted = !currentMuted;
      if (tearCtrl) tearCtrl.setMuted(nextMuted);
      else window.MachirikuTicketTear?.setGlobalMuted?.(nextMuted);
      syncSoundButton();
    };

    if (fallbackBtn) fallbackBtn.addEventListener('click', onFallbackClick);
    if (resetBtn) resetBtn.addEventListener('click', onResetClick);
    if (doneCloseBtn) doneCloseBtn.addEventListener('click', onDoneCloseClick);
    if (soundBtn) soundBtn.addEventListener('click', onSoundClick);
    if (confirmDialog) confirmDialog.addEventListener('close', onConfirmClose);

    return {
      refreshFromStore() {
        if (destroyed) return;
        const latest = findCoupon();
        if (!latest) return;
        const latestSt = getS30CouponState(latest);
        if (!latestSt.usable) {
          syncFooterState(latest, latestSt, 'idle');
          if (tearCtrl) tearCtrl.reset(latest, false, latestSt.statusKey);
        }
      },
      destroy() {
        if (destroyed) return;
        destroyed = true;
        if (confirmDialog) {
          if (confirmDialog.open && typeof confirmDialog.close === 'function') {
            confirmDialog.returnValue = '';
            confirmDialog.close();
          }
          confirmDialog.removeEventListener('close', onConfirmClose);
        }
        if (fallbackBtn) fallbackBtn.removeEventListener('click', onFallbackClick);
        if (resetBtn) resetBtn.removeEventListener('click', onResetClick);
        if (doneCloseBtn) doneCloseBtn.removeEventListener('click', onDoneCloseClick);
        if (soundBtn) soundBtn.removeEventListener('click', onSoundClick);
        if (tearCtrl) {
          tearCtrl.destroy();
          tearCtrl = null;
        }
        void confirmLightDismissBound;
      }
    };
  }

  function getS30SourceTag(c) {
    if (c.targetType === 'survey_respondent') return 'アンケートお礼';
    if (c.targetType === 'all_voters') return '投票特典';
    return '限定配信';
  }

  function getS30CouponState(c, todayIso = getS28TodayIso()) {
    const isMulti = c.usageMode === 'multi';
    if (!isMulti && c.isUsedByCurrentUser) {
      return {
        usable: false,
        statusKey: 'USED',
        label: '利用済み',
        isLow: false,
        isWarn: false,
        reason: `利用済み（${c.redeemedAt || '利用完了'}）`
      };
    }
    if (c.status === 'stopped' || c.manualPaused === true) {
      return {
        usable: false,
        statusKey: 'STOPPED',
        label: '利用停止中',
        isLow: false,
        isWarn: true,
        reason: '現在利用停止中のためご利用いただけません'
      };
    }
    if (c.expireDate && c.expireDate < todayIso) {
      return {
        usable: false,
        statusKey: 'EXPIRED',
        label: '期限終了',
        isLow: false,
        isWarn: false,
        reason: '有効期限が終了しました'
      };
    }
    const unlimited = isS28Unlimited(c);
    const maxLimit = Number(c.maxLimit);
    const usedCount = Math.max(0, Number(c.usedCount) || 0);
    if (!unlimited && Number.isFinite(maxLimit) && maxLimit > 0 && usedCount >= maxLimit) {
      return {
        usable: false,
        statusKey: 'LIMIT_REACHED',
        label: '上限終了',
        isLow: false,
        isWarn: false,
        reason: '利用上限に達したため終了しました'
      };
    }
    const unit = getCouponLimitUnit(c.usageMode);
    const remaining = (!unlimited && Number.isFinite(maxLimit) && maxLimit > 0) ? Math.max(0, maxLimit - usedCount) : null;
    const isLow = remaining !== null && (remaining <= 15 || (remaining / maxLimit) <= 0.2);
    return {
      usable: true,
      statusKey: 'USABLE',
      label: isLow ? `残り${remaining.toLocaleString('ja-JP')}${unit}` : getS30SourceTag(c),
      isLow,
      isWarn: isLow,
      remaining
    };
  }

  function renderS30() {
    const homeHref = resolveScreenHref('#s01');
    return `
      <section class="screen-view s30-view" data-screen="S30">
        <div class="s30-shell">
          <nav class="s30-breadcrumb" aria-label="パンくずリスト">
            <a class="s30-breadcrumb-link" href="${escapeHtml(homeHref)}">ホーム</a>
            <span class="s30-breadcrumb-sep" aria-hidden="true">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
            </span>
            <span class="s30-breadcrumb-current" aria-current="page">受け取ったクーポン</span>
          </nav>

          <div class="s30-page-head">
            <div>
              <h1 class="s30-page-title">受け取ったクーポン</h1>
              <p class="s30-page-sub">お会計時に提示画面を開いて、スタッフにお見せください。</p>
            </div>

            <div class="s30-wallet-tabs" role="group" aria-label="クーポンの表示切替">
              <button type="button" class="s30-tab-btn${s30ActiveTab === 'USABLE' ? ' is-active' : ''}" aria-pressed="${s30ActiveTab === 'USABLE'}" data-s30-tab="USABLE">
                使えるクーポン <span class="s30-tab-count" id="s30-count-usable">0</span>
              </button>
              <button type="button" class="s30-tab-btn${s30ActiveTab === 'PAST' ? ' is-active' : ''}" aria-pressed="${s30ActiveTab === 'PAST'}" data-s30-tab="PAST">
                利用済み・終了 <span class="s30-tab-count" id="s30-count-past">0</span>
              </button>
            </div>
          </div>

          <div class="s30-ticket-grid" id="s30-ticket-grid"></div>

          <div class="s30-empty-card" id="s30-empty-card" hidden>
            <p class="s30-empty-title" id="s30-empty-title">使えるクーポンはありません</p>
            <p class="s30-empty-desc" id="s30-empty-desc">気になる空き店舗に投票するか、来店アンケートに答えると限定クーポンが届きます。</p>
            <a class="s30-btn-inline-primary" id="s30-empty-action-btn" href="${escapeHtml(homeHref)}">空き店舗を探しに行く</a>
          </div>
        </div>

        <dialog class="s30-redeem-dialog" id="s30-redeem-modal" closedby="any" aria-labelledby="s30-rd-title">
          <div class="s30-redeem-panel mt-tear-panel">
            <div class="mt-tear-header">
              <h2 class="mt-tear-heading" id="s30-rd-title">クーポンを使う</h2>
              <div class="mt-tear-header-actions">
                ${renderTearSoundButtonMarkup('s30-rd')}
                <button type="button" class="s30-redeem-close mt-tear-close" id="s30-rd-close" aria-label="閉じる" autofocus>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                </button>
              </div>
            </div>
            ${renderTearControlsMarkup('s30-rd')}
          </div>
        </dialog>

        ${renderTearConfirmDialogMarkup('s30-rd')}

        <dialog class="s30-store-dialog" id="s30-store-modal" closedby="any" aria-labelledby="s30-st-modal-title">
          <div class="s30-store-modal-panel">
            <div class="s30-store-modal-head">
              <h2 class="s30-store-modal-title" id="s30-st-modal-title">店舗情報</h2>
              <button type="button" class="s30-store-modal-close" id="s30-st-modal-close" aria-label="閉じる" autofocus>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
            <dl class="s30-store-info-list" id="s30-st-info-list"></dl>
            <a class="s30-btn-use s30-store-open-link" id="s30-st-open-page-btn" href="${escapeHtml(resolveScreenHref('#s05'))}">開店のようす・店舗詳細を見る</a>
          </div>
        </dialog>
      </section>
    `;
  }

  function initS30() {
    if (typeof document === 'undefined') return;
    const section = document.querySelector('.s30-view');
    if (!section) return;

    const el = {
      grid: document.getElementById('s30-ticket-grid'),
      emptyCard: document.getElementById('s30-empty-card'),
      emptyTitle: document.getElementById('s30-empty-title'),
      emptyDesc: document.getElementById('s30-empty-desc'),
      emptyActionBtn: document.getElementById('s30-empty-action-btn'),
      tabBtns: Array.from(section.querySelectorAll('[data-s30-tab]')),
      countUsable: document.getElementById('s30-count-usable'),
      countPast: document.getElementById('s30-count-past'),
      modal: document.getElementById('s30-redeem-modal'),
      rdClose: document.getElementById('s30-rd-close'),
      rdTitle: document.getElementById('s30-rd-title'),
      rdTearMount: document.getElementById('s30-rd-tear-mount'),
      rdMultiInfo: document.getElementById('s30-rd-multi-info'),
      rdStatusBox: document.getElementById('s30-rd-status-box'),
      rdCaution: document.getElementById('s30-rd-caution'),
      rdFallbackBtn: document.getElementById('s30-rd-fallback-btn'),
      rdResetBtn: document.getElementById('s30-rd-reset-btn'),
      rdDoneCloseBtn: document.getElementById('s30-rd-done-close-btn'),
      rdSoundBtn: document.getElementById('s30-rd-sound-btn'),
      rdCode: document.getElementById('s30-rd-code'),
      rdConfirmDialog: document.getElementById('s30-rd-confirm-dialog'),
      storeModal: document.getElementById('s30-store-modal'),
      stModalTitle: document.getElementById('s30-st-modal-title'),
      stModalClose: document.getElementById('s30-st-modal-close'),
      stInfoList: document.getElementById('s30-st-info-list'),
      stOpenPageBtn: document.getElementById('s30-st-open-page-btn')
    };

    const getMyCoupons = () => {
      const state = store.getState();
      const receivedIds = state.currentUser?.receivedCoupons;
      if (!Array.isArray(receivedIds) || !receivedIds.length) return [];
      const all = state.coupons || [];
      return all.filter(c => receivedIds.includes(c.id));
    };

    const getConditionNoteText = (c) => {
      const rules = Array.isArray(c.rules) ? c.rules.filter(Boolean) : [];
      const minSpendNum = Number(c.minSpend);
      const hasMinSpend = c.minSpend !== null && c.minSpend !== undefined && String(c.minSpend).trim() !== '' && Number.isFinite(minSpendNum) && minSpendNum > 0;
      const note = c.conditionNote ? String(c.conditionNote).trim() : '';
      if (note) return note;
      if (!rules.length && !hasMinSpend && c.condition) return String(c.condition).trim();
      return '';
    };

    const appendConditionPills = (container, c) => {
      if (!container) return;
      container.replaceChildren();
      const modePill = document.createElement('span');
      modePill.className = 's30-cond-pill is-sys';
      modePill.textContent = c.usageMode === 'multi' ? '期間中何度でも' : '1人1回まで';
      container.appendChild(modePill);

      const minSpendNum = Number(c.minSpend);
      if (c.minSpend !== null && c.minSpend !== undefined && String(c.minSpend).trim() !== '' && Number.isFinite(minSpendNum) && minSpendNum > 0) {
        const sp = document.createElement('span');
        sp.className = 's30-cond-pill';
        sp.textContent = `お会計${Math.floor(minSpendNum).toLocaleString('ja-JP')}円以上`;
        container.appendChild(sp);
      }

      const rules = Array.isArray(c.rules) ? c.rules.filter(Boolean) : [];
      rules.forEach(rule => {
        const p = document.createElement('span');
        p.className = 's30-cond-pill';
        p.textContent = rule;
        container.appendChild(p);
      });
    };

    const getStoreInfo = (c) => {
      const prop = c?.propId ? store.getPropertyById(c.propId) : null;
      const addressParts = [];
      if (prop?.address) addressParts.push(String(prop.address).trim());
      if (prop?.title && (!prop.address || !String(prop.address).includes(prop.buildingName || prop.title))) {
        addressParts.push(String(prop.title).trim());
      }
      const targetHref = c?.propId
        ? resolveScreenHref(`#s05?id=${encodeURIComponent(c.propId)}`)
        : resolveScreenHref('#s05');
      return {
        storeName: c?.storeName || prop?.storePlan?.storeName || prop?.title || '店舗情報',
        address: addressParts.length ? addressParts.join(' ') : '宇都宮市内',
        access: prop?.access || '宇都宮エリア',
        hours: prop?.storePlan?.businessHours || prop?.storeProfile?.businessHours || c?.businessHours || '店舗ページでご確認ください',
        holiday: prop?.storePlan?.holiday || prop?.storeProfile?.holiday || c?.holiday || '不定休（店舗ページでご確認ください）',
        href: targetHref
      };
    };

    const formatFirstComeText = (maxLimit, usedCount, unit) => {
      const rem = Math.max(0, Math.floor(maxLimit) - Math.max(0, Number(usedCount) || 0));
      return `利用先着${Math.floor(maxLimit).toLocaleString('ja-JP')}${unit}（残り${rem.toLocaleString('ja-JP')}${unit}・上限到達で終了）`;
    };

    const openStoreModal = (c) => {
      if (!el.storeModal || !c) return;
      const info = getStoreInfo(c);
      if (el.stModalTitle) el.stModalTitle.textContent = info.storeName;
      if (el.stInfoList) {
        el.stInfoList.replaceChildren();
        [
          ['所在地', info.address],
          ['アクセス', info.access],
          ['営業時間', info.hours],
          ['定休日', info.holiday]
        ].forEach(([k, v]) => {
          const row = document.createElement('div');
          row.className = 's30-store-info-row';
          const ke = document.createElement('dt');
          ke.className = 's30-store-info-key';
          ke.textContent = k;
          const ve = document.createElement('dd');
          ve.className = 's30-store-info-val';
          ve.textContent = v;
          row.appendChild(ke);
          row.appendChild(ve);
          el.stInfoList.appendChild(row);
        });
      }
      if (el.stOpenPageBtn) el.stOpenPageBtn.setAttribute('href', info.href);
      if (typeof el.storeModal.showModal === 'function') {
        el.storeModal.returnValue = '';
        el.storeModal.showModal();
      }
    };

    const openRedeemModal = (couponId) => {
      if (!el.modal) return;
      const c = getMyCoupons().find(item => item.id === couponId);
      if (!c) return;
      if (s30TearSession) {
        s30TearSession.destroy();
        s30TearSession = null;
      }
      if (typeof el.modal.showModal === 'function') {
        el.modal.returnValue = '';
        el.modal.showModal();
      }
      s30TearSession = createCouponTearSession({
        couponId,
        tearMount: el.rdTearMount,
        headingEl: el.rdTitle,
        multiInfoEl: el.rdMultiInfo,
        statusBoxEl: el.rdStatusBox,
        cautionEl: el.rdCaution,
        fallbackBtn: el.rdFallbackBtn,
        resetBtn: el.rdResetBtn,
        doneCloseBtn: el.rdDoneCloseBtn,
        soundBtn: el.rdSoundBtn,
        codeEl: el.rdCode,
        closeBtn: el.rdClose,
        confirmDialog: el.rdConfirmDialog,
        onDoneClose: () => el.modal?.close('close'),
        onAfterChange: renderWallet
      });
    };

    const renderWallet = () => {
      const todayIso = getS28TodayIso();
      const myCoupons = getMyCoupons();
      const usableList = myCoupons.filter(c => getS30CouponState(c, todayIso).usable);
      const pastList = myCoupons.filter(c => !getS30CouponState(c, todayIso).usable);

      if (el.countUsable) el.countUsable.textContent = String(usableList.length);
      if (el.countPast) el.countPast.textContent = String(pastList.length);

      el.tabBtns.forEach(btn => {
        const active = btn.dataset.s30Tab === s30ActiveTab;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', String(active));
      });

      const list = s30ActiveTab === 'USABLE' ? usableList : pastList;
      if (el.grid) el.grid.replaceChildren();

      if (!list.length) {
        if (el.grid) el.grid.hidden = true;
        if (el.emptyCard) el.emptyCard.hidden = false;
        if (s30ActiveTab === 'USABLE') {
          if (el.emptyTitle) el.emptyTitle.textContent = '使えるクーポンはありません';
          if (el.emptyDesc) el.emptyDesc.textContent = '気になる空き店舗に投票するか、来店アンケートに答えると限定クーポンが届きます。';
          if (el.emptyActionBtn) el.emptyActionBtn.hidden = false;
        } else {
          if (el.emptyTitle) el.emptyTitle.textContent = '利用済み・終了したクーポンはありません';
          if (el.emptyDesc) el.emptyDesc.textContent = '店頭で利用したクーポンや停止・期限切れのクーポンがここに表示されます。';
          if (el.emptyActionBtn) el.emptyActionBtn.hidden = true;
        }
        return;
      }

      if (el.grid) el.grid.hidden = false;
      if (el.emptyCard) el.emptyCard.hidden = true;

      list.forEach(c => {
        const st = getS30CouponState(c, todayIso);
        const unlimited = isS28Unlimited(c);
        const maxLimit = Number(c.maxLimit);
        const unit = getCouponLimitUnit(c.usageMode);
        const noteText = getConditionNoteText(c);

        const card = document.createElement('article');
        card.className = 's30-ticket-card' + (st.usable ? '' : ' is-inactive');

        const top = document.createElement('div');
        top.className = 's30-ticket-top';

        const topRow = document.createElement('div');
        topRow.className = 's30-ticket-top-row';
        const storeEl = document.createElement('button');
        storeEl.type = 'button';
        storeEl.className = 's30-ticket-store-link';
        storeEl.setAttribute('aria-label', `${c.storeName || '店舗'}の店舗情報を見る`);
        const storeNameSpan = document.createElement('span');
        storeNameSpan.textContent = c.storeName || '';
        storeEl.appendChild(storeNameSpan);
        storeEl.insertAdjacentHTML('beforeend', '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>');
        storeEl.addEventListener('click', () => openStoreModal(c));
        const badgeEl = document.createElement('span');
        badgeEl.className = 's30-ticket-badge-top' + (st.isWarn ? ' is-warn' : '');
        badgeEl.textContent = st.label;
        topRow.appendChild(storeEl);
        topRow.appendChild(badgeEl);

        const benefitEl = document.createElement('div');
        benefitEl.className = 's30-ticket-benefit';
        benefitEl.textContent = c.discountValue || '';

        top.appendChild(topRow);
        top.appendChild(benefitEl);
        card.appendChild(top);

        const divider = document.createElement('div');
        divider.className = 's30-ticket-divider';
        divider.setAttribute('aria-hidden', 'true');
        const dash = document.createElement('div');
        dash.className = 's30-ticket-dash';
        divider.appendChild(dash);
        card.appendChild(divider);

        const body = document.createElement('div');
        body.className = 's30-ticket-body';

        const titleEl = document.createElement('h2');
        titleEl.className = 's30-ticket-title';
        titleEl.textContent = c.title || '';
        body.appendChild(titleEl);

        const meta = document.createElement('div');
        meta.className = 's30-ticket-meta';

        const expRow = document.createElement('div');
        expRow.className = 's30-ticket-meta-row';
        expRow.innerHTML = '<svg class="s30-ticket-meta-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>';
        const expSpan = document.createElement('span');
        expSpan.textContent = formatCouponJpDate(c.expireDate);
        expRow.appendChild(expSpan);
        meta.appendChild(expRow);

        if (!unlimited && Number.isFinite(maxLimit) && maxLimit > 0) {
          const limRow = document.createElement('div');
          limRow.className = 's30-ticket-limit-row' + (st.isLow ? ' is-low' : '');
          limRow.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>';
          const limSpan = document.createElement('span');
          limSpan.textContent = formatFirstComeText(maxLimit, c.usedCount, unit);
          limRow.appendChild(limSpan);
          meta.appendChild(limRow);
        }

        body.appendChild(meta);

        const tags = document.createElement('div');
        tags.className = 's30-cond-tags';
        appendConditionPills(tags, c);
        body.appendChild(tags);

        if (noteText) {
          const note = document.createElement('p');
          note.className = 's30-cond-note';
          note.textContent = `※ ${noteText}`;
          body.appendChild(note);
        }

        const footer = document.createElement('div');
        footer.className = 's30-ticket-footer';
        const btn = document.createElement('button');
        btn.type = 'button';
        if (st.usable) {
          btn.className = 's30-btn-use';
          btn.innerHTML = '<span>提示画面を開く</span><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>';
        } else {
          btn.className = 's30-btn-view-muted';
          btn.textContent = `${st.label}の内容を見る`;
        }
        btn.addEventListener('click', () => openRedeemModal(c.id));
        footer.appendChild(btn);

        const storeBtn = document.createElement('button');
        storeBtn.type = 'button';
        storeBtn.className = 's30-store-info-link';
        storeBtn.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg><span>店舗の場所・営業時間を見る</span>';
        storeBtn.addEventListener('click', () => openStoreModal(c));
        footer.appendChild(storeBtn);
        body.appendChild(footer);

        card.appendChild(body);
        if (el.grid) el.grid.appendChild(card);
      });
    };

    renderWallet();

    if (section.dataset.s30Bound === 'true') return;
    section.dataset.s30Bound = 'true';

    el.tabBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        s30ActiveTab = btn.dataset.s30Tab || 'USABLE';
        renderWallet();
      });
    });

    const bindLightDismiss = (dialog) => {
      if (!dialog) return;
      if (typeof HTMLDialogElement !== 'undefined' && !('closedBy' in HTMLDialogElement.prototype)) {
        const isOutside = (ev) => {
          const r = dialog.getBoundingClientRect();
          return ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom;
        };
        let pressedOutside = false;
        dialog.addEventListener('pointerdown', (ev) => {
          pressedOutside = isOutside(ev);
        });
        dialog.addEventListener('pointerup', (ev) => {
          if (pressedOutside && isOutside(ev)) dialog.close('close');
        });
      }
      dialog.addEventListener('close', () => {
        dialog.returnValue = '';
      });
    };

    bindLightDismiss(el.modal);
    bindLightDismiss(el.storeModal);

    if (el.modal) {
      el.modal.addEventListener('close', () => {
        if (s30TearSession) {
          s30TearSession.destroy();
          s30TearSession = null;
        }
      });
    }

    if (el.rdClose && el.modal) {
      el.rdClose.addEventListener('click', () => el.modal.close('close'));
    }
    if (el.stModalClose && el.storeModal) {
      el.stModalClose.addEventListener('click', () => el.storeModal.close('close'));
    }

    s30RefreshHandler = () => {
      renderWallet();
      if (el.modal?.open && s30TearSession) {
        s30TearSession.refreshFromStore();
      }
    };
    if (typeof window !== 'undefined' && !s30StorageBound) {
      s30StorageBound = true;
      const storageKey = store.getStorageKey?.() || '';
      const refreshFromStorage = () => {
        if (!document.querySelector('.s30-view')) return;
        const synced = store.syncCouponsFromStorage?.();
        if (synced?.changed && typeof s30RefreshHandler === 'function') s30RefreshHandler();
      };
      window.addEventListener('storage', (ev) => {
        if (!storageKey || ev.key === storageKey) refreshFromStorage();
      });
      window.addEventListener('focus', refreshFromStorage);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') refreshFromStorage();
      });
    }
  }

  // =========================================================================
  // S31: クーポン提示・利用 (電子チケットもぎり仕様)
  // =========================================================================
  function destroyS31() {
    if (s31TearSession) {
      s31TearSession.destroy();
      s31TearSession = null;
    }
    s31RefreshHandler = null;
  }

  function renderS31(params) {
    const couponId = params?.id || "cpn-001";
    const state = store.getState();
    const coupon = (state.coupons || []).find(c => c.id === couponId) || (state.coupons || [])[0];
    if (!coupon) return renderEmptyState('S31', "クーポンが見つかりません", "受け取ったクーポンの一覧を確認してください。", "#s30", "クーポン一覧へ");
    const homeHref = resolveScreenHref('#s01');
    const walletHref = resolveScreenHref('#s30');
    const st = getS30CouponState(coupon);

    return `
      <section class="screen-view s30-view s31-view" data-screen="S31" data-coupon-id="${escapeHtml(coupon.id)}">
        <div class="s30-shell s31-shell">
          <nav class="s30-breadcrumb" aria-label="パンくずリスト">
            <a class="s30-breadcrumb-link" href="${escapeHtml(homeHref)}">ホーム</a>
            <span class="s30-breadcrumb-sep" aria-hidden="true">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
            </span>
            <a class="s30-breadcrumb-link" href="${escapeHtml(walletHref)}">受け取ったクーポン</a>
            <span class="s30-breadcrumb-sep" aria-hidden="true">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
            </span>
            <span class="s30-breadcrumb-current" aria-current="page">クーポンを使う</span>
          </nav>

          <div class="s31-card mt-tear-panel">
            <div class="mt-tear-header">
              <h1 class="mt-tear-heading s31-heading" id="s31-heading">${st.usable ? 'クーポンを使う' : 'クーポン詳細'}</h1>
              <div class="mt-tear-header-actions">
                ${renderTearSoundButtonMarkup('s31')}
                <a class="s31-back-pill" href="${escapeHtml(walletHref)}">一覧へ戻る</a>
              </div>
            </div>
            ${renderTearControlsMarkup('s31')}
          </div>

          ${renderTearConfirmDialogMarkup('s31')}

          <div class="s31-bottom-nav">
            <a class="s31-back-link" href="${escapeHtml(walletHref)}">受け取ったクーポン一覧へ戻る</a>
          </div>
        </div>
      </section>
    `;
  }

  function initS31(params) {
    if (typeof document === 'undefined') return;
    destroyS31();
    const section = document.querySelector('.s31-view');
    if (!section) return;
    const couponId = section.getAttribute('data-coupon-id') || params?.id || 'cpn-001';
    s31TearSession = createCouponTearSession({
      couponId,
      tearMount: document.getElementById('s31-tear-mount'),
      headingEl: document.getElementById('s31-heading'),
      multiInfoEl: document.getElementById('s31-multi-info'),
      statusBoxEl: document.getElementById('s31-status-box'),
      cautionEl: document.getElementById('s31-caution'),
      fallbackBtn: document.getElementById('s31-fallback-btn'),
      resetBtn: document.getElementById('s31-reset-btn'),
      doneCloseBtn: document.getElementById('s31-done-close-btn'),
      soundBtn: document.getElementById('s31-sound-btn'),
      codeEl: document.getElementById('s31-code'),
      confirmDialog: document.getElementById('s31-confirm-dialog'),
      onDoneClose: () => MachirikuApp.navigate('s30')
    });

    s31RefreshHandler = () => {
      if (s31TearSession) s31TearSession.refreshFromStore();
    };
    if (typeof window !== 'undefined' && !s31StorageBound) {
      s31StorageBound = true;
      const storageKey = store.getStorageKey?.() || '';
      const refreshFromStorage = () => {
        if (!document.querySelector('.s31-view')) return;
        const synced = store.syncCouponsFromStorage?.();
        if (synced?.changed && typeof s31RefreshHandler === 'function') s31RefreshHandler();
      };
      window.addEventListener('storage', (ev) => {
        if (!storageKey || ev.key === storageKey) refreshFromStorage();
      });
      window.addEventListener('focus', refreshFromStorage);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') refreshFromStorage();
      });
    }
  }

  // =========================================================================
  // S32: 事業主の実績・顧客評価 (さかさま不動産 仕様)
  // =========================================================================
  function renderS32() {
    const state = store.getState();
    const biz = state.users.business;
    const reviews = businessReviews(biz);

    return `
      <section class="screen-view s32-view" data-screen="S32">
        ${renderHeaderBanner("S32", "事業主の実績・顧客評価プロフィール", "オーナー・事業主", "さかさま不動産スタイルの透明性プロフィールです。過去の店舗経験、保有資格、来店客からの評価を公開します。")}

        <div style="display:grid; grid-template-columns:1fr 2fr; gap:1.75rem;">
          <div class="detail-card" style="text-align:center;">
            
            <h2 style="font-size:1.25rem; font-weight:800;">${biz.name}</h2>
            <div style="font-size:0.875rem; color:var(--text-muted); margin-bottom:1rem;">${biz.company}</div>
            
            <div style="background-color:var(--primary-50);  padding:1rem;  margin-bottom:1rem;">
              <div style="font-size:0.875rem; color:var(--primary-700); font-weight:700;">顧客満足度レーティング</div>
              <div style="font-size:2rem; font-weight:900; color:var(--primary-700); line-height:1.2;">${reviews.average}</div>
              <div style="font-size:0.875rem; color:var(--primary-700);">来店アンケート ${reviews.count}件</div>
            </div>

            <div style="font-size:0.875rem; color:var(--text-sub); text-align:left;">
              <div><strong>実務経験:</strong> ${biz.experienceYears}</div>
            </div>
          </div>

          <div>
            <div class="story-card-box">
              <h3 style="font-size:1.1rem; font-weight:800; margin-bottom:0.75rem;">■ 出店者の想い・ビジョン</h3>
              <div class="story-content-body">
                ${biz.story}
              </div>
            </div>

            <div class="detail-card">
              <h3 style="font-size:1.1rem; font-weight:800; margin-bottom:0.75rem;">■ 運営実績店舗</h3>
              <div>
                ${state.properties.filter(p => p.storePlan && state.applications.some(a => a.propId === p.id && a.applicantId === biz.id && a.status === 'contracted')).map(p => `<p><a class="secondary-action" href="#s05?id=${p.id}">${escapeHtml(p.storePlan.storeName)} / ${escapeHtml(p.title)}</a></p>`).join('') || '<p class="sample-note">公開された出店計画はまだありません。</p>'}
              </div>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  // =========================================================================
  // S33: 物件PR広告 (物件オーナー)
  // =========================================================================
  function renderS33(params) {
    const propId = params?.id || store.getProperties()[0]?.id;
    const prop = store.getPropertyById(propId);
    if (!prop) return renderEmptyState('S33', "物件が見つかりません", "掲載が終了したか、まだ物件が登録されていません。", "#s01", "物件一覧へ");

    return `
      <section class="screen-view s33-view" data-screen="S33">
        ${renderHeaderBanner("S33", "物件PR注目枠 広告掲載申込", "物件オーナー", "検索結果の最上部PR注目枠に物件を優先表示する広告オプションです。出店希望者の目に留まりやすくなります。", [{ label: "物件管理", hash: "#s11" }])}

        <div class="form-stepper-box">
          <div style="margin-bottom:1.5rem;">
            <h3 style="font-size:1.1rem; font-weight:800; margin-bottom:0.35rem;">対象物件: ${escapeHtml(prop.title)}</h3>
            <div style="font-size:0.875rem; color:var(--text-muted);">現在PR掲載状態: ${prop.isPr ? ' 掲載中' : '未掲載'}</div>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:1rem; margin-bottom:1.5rem;">
            <div style="border:2px solid var(--primary-600);  padding:1.25rem; background-color:var(--primary-50);">
              <div style="font-weight:800; font-size:1.05rem; color:var(--primary-800);">スタンダードPRプラン</div>
              <div style="font-size:1.5rem; font-weight:900; color:var(--accent-price); margin:0.4rem 0;">10,000円 <small style="font-size:0.875rem; color:var(--text-sub);">/月</small></div>
              <ul style="font-size:0.875rem; color:var(--text-sub); margin-left:1rem; line-height:1.6;">
                <li>検索結果トップに「PR」バッジ付きで固定表示</li>
                <li>地図上のピンにゴールドPRリボンを表示</li>
                <li>新着出店希望者への推薦メールに掲載</li>
              </ul>
            </div>

            <div style="  padding:1.25rem;">
              <div style="font-weight:800; font-size:1.05rem;">スポット2週間集中プラン</div>
              <div style="font-size:1.5rem; font-weight:900; color:var(--accent-price); margin:0.4rem 0;">6,000円 <small style="font-size:0.875rem; color:var(--text-sub);">/2週間</small></div>
              <ul style="font-size:0.875rem; color:var(--text-sub); margin-left:1rem; line-height:1.6;">
                <li>退去直後の空き期間を最短にする短期集中掲載</li>
                <li>需要スコア上位の注目枠として露出</li>
              </ul>
            </div>
          </div>

          <button type="button" class="btn-primary" style="width:100%; padding:0.85rem;" onclick="MachirikuScreens.handleApplyPr('${prop.id}')">
             スタンダードPRプランで掲載を申し込む
          </button>
        </div>
      </section>
    `;
  }

  // =========================================================================
  // イベントハンドラー実装群
  // =========================================================================

  function handleS01Search(form) {
    const fd = new FormData(form);
    store.setFilters({
      keyword: fd.get("keyword") || "",
      category: store.getState().filters.category
    });
  }

  function resetSearch() {
    store.setFilters({
      keyword: '',
      pref: 'all',
      cities: [],
      category: 'all',
      categories: [],
      rentMin: 0,
      rentMax: 500000,
      includeMgmtFee: false,
      noDeposit: false,
      sort: 'score_desc'
    }, { resetForm: true });
    areaModalState.isOpen = false;
    areaModalState.pendingCities = [];
    rentPopoverOpen = false;
    rentPopoverState.pendingMin = 0;
    rentPopoverState.pendingMax = 500000;
    rentPopoverState.includeMgmtFee = false;
    rentPopoverState.noDeposit = false;
    catPopoverOpen = false;
    catPopoverState.pendingCategories = [];
  }

  // エリアモーダル操作
  function openAreaModal() {
    const state = store.getState();
    const pref = (state.filters.pref && state.filters.pref !== 'all') ? state.filters.pref : '栃木';
    areaModalState.selectedPref = pref;
    const currentCities = (state.filters.cities && state.filters.cities.length > 0)
      ? state.filters.cities
      : (pref === '栃木' ? ['宇都宮市'] : []);
    areaModalState.pendingCities = [...currentCities];
    areaModalState.step = (state.filters.pref === 'all' && (!state.filters.cities || state.filters.cities.length === 0)) ? 'pref' : 'city';
    areaModalState.isOpen = true;
    rentPopoverOpen = false;
    catPopoverOpen = false;
    store.notify('ui');
  }

  function closeAreaModal() {
    areaModalState.isOpen = false;
    store.notify('ui');
  }

  function setAreaModalStep(step, pref) {
    areaModalState.step = step;
    if (pref) {
      areaModalState.selectedPref = pref;
      areaModalState.pendingCities = [];
    }
    store.notify('ui');
  }

  function handleAreaCityCheck(city, isChecked) {
    if (isChecked) {
      if (!areaModalState.pendingCities.includes(city)) {
        areaModalState.pendingCities.push(city);
      }
    } else {
      areaModalState.pendingCities = areaModalState.pendingCities.filter(c => c !== city);
    }
    store.notify('ui');
  }

  function handleAreaCitySoloSelect(city) {
    areaModalState.pendingCities = [city];
    areaModalState.isOpen = false;
    store.setFilters({
      pref: areaModalState.selectedPref,
      cities: [city]
    });
    if (typeof MachirikuApp !== 'undefined') MachirikuApp.showToast(city + " を適用しました");
  }

  function clearAreaSelection() {
    areaModalState.pendingCities = [];
    store.setFilters({
      pref: 'all',
      cities: []
    });
    store.notify('ui');
  }

  function applyAreaSelection() {
    areaModalState.isOpen = false;
    store.setFilters({
      pref: areaModalState.selectedPref,
      cities: [...areaModalState.pendingCities]
    });
    if (typeof MachirikuApp !== 'undefined') MachirikuApp.showToast("エリア条件を適用しました");
  }

  function filterByPref(prefName) {
    store.setFilters({ pref: prefName });
  }

  function scrollToMap() {
    const mapPane = document.getElementById('portal-map-pane');
    if (mapPane) {
      mapPane.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  const MUNICIPALITY_CENTERS = [
    // 栃木県内全14市
    { pref: '栃木', city: '日光市', lat: 36.7558, lng: 139.5990 },
    { pref: '栃木', city: '宇都宮市', lat: 36.5590, lng: 139.8830 },
    { pref: '栃木', city: '小山市', lat: 36.3150, lng: 139.8000 },
    { pref: '栃木', city: '栃木市', lat: 36.3820, lng: 139.7340 },
    { pref: '栃木', city: '足利市', lat: 36.3330, lng: 139.4520 },
    { pref: '栃木', city: '佐野市', lat: 36.3150, lng: 139.5790 },
    { pref: '栃木', city: '鹿沼市', lat: 36.5670, lng: 139.7450 },
    { pref: '栃木', city: '那須塩原市', lat: 36.9620, lng: 139.9830 },
    { pref: '栃木', city: '大田原市', lat: 36.8710, lng: 140.0150 },
    { pref: '栃木', city: 'さくら市', lat: 36.6850, lng: 139.9650 },
    { pref: '栃木', city: '那須烏山市', lat: 36.6560, lng: 140.1500 },
    { pref: '栃木', city: '下野市', lat: 36.3860, lng: 139.8530 },
    { pref: '栃木', city: '真岡市', lat: 36.4390, lng: 140.0130 },
    { pref: '栃木', city: '矢板市', lat: 36.8060, lng: 139.9240 },
    // 東京都
    { pref: '東京', city: '千代田区', lat: 35.6812, lng: 139.7671 },
    { pref: '東京', city: '新宿区', lat: 35.6938, lng: 139.7034 },
    { pref: '東京', city: '渋谷区', lat: 35.6620, lng: 139.7038 },
    { pref: '東京', city: '中央区', lat: 35.6707, lng: 139.7719 },
    { pref: '東京', city: '港区', lat: 35.6586, lng: 139.7514 },
    // 埼玉・群馬・茨城
    { pref: '埼玉', city: 'さいたま市', lat: 35.8617, lng: 139.6455 },
    { pref: '群馬', city: '前橋市', lat: 36.3912, lng: 139.0608 },
    { pref: '群馬', city: '高崎市', lat: 36.3225, lng: 139.0127 },
    { pref: '茨城', city: '水戸市', lat: 36.3659, lng: 140.4712 },
    { pref: '茨城', city: 'つくば市', lat: 36.0835, lng: 140.0764 }
  ];

  function resolveLocationFromCoords(lat, lng) {
    let nearest = null;
    let minDist = Infinity;
    for (const item of MUNICIPALITY_CENTERS) {
      const d = Math.hypot(item.lat - lat, item.lng - lng);
      if (d < minDist) {
        minDist = d;
        nearest = item;
      }
    }
    const approxKm = minDist * 111;
    if (nearest && approxKm <= 50) {
      const prefSuffix = (nearest.pref === '東京' ? '都' : (nearest.pref === '大阪' || nearest.pref === '京都' ? '府' : (nearest.pref === '北海道' ? '' : '県')));
      return {
        pref: nearest.pref,
        city: nearest.city,
        name: `${nearest.pref}${prefSuffix}${nearest.city}`
      };
    }
    return { pref: 'all', city: null, name: '現在地周辺' };
  }

  // Google Maps 逆ジオコーディング（Geocoder）を実行
  function reverseGeocodeWithGoogle(lat, lng, callback) {
    if (typeof google !== 'undefined' && google.maps && google.maps.Geocoder) {
      const geocoder = new google.maps.Geocoder();
      geocoder.geocode({ location: { lat, lng } }, (results, status) => {
        if (status === 'OK' && results && results[0]) {
          let pref = '';
          let city = '';
          for (const comp of results[0].address_components) {
            if (comp.types.includes('administrative_area_level_1')) {
              pref = comp.long_name.replace(/(都|道|府|県)$/, '');
            }
            if (comp.types.includes('locality')) {
              city = comp.long_name;
            } else if (!city && (comp.types.includes('sublocality_level_1') || comp.types.includes('administrative_area_level_2'))) {
              city = comp.long_name;
            }
          }
          if (pref || city) {
            const prefSuffix = (pref === '東京' ? '都' : (pref === '大阪' || pref === '京都' ? '府' : (pref === '北海道' ? '' : '県')));
            const fullName = `${pref}${prefSuffix}${city || ''}`;
            const formatted = results[0].formatted_address ? results[0].formatted_address.replace(/^日本、\s*/, '') : fullName;
            callback({
              pref: pref || '栃木',
              city: city || null,
              name: fullName,
              formattedAddress: formatted
            });
            return;
          }
        }
        // Geocoder がエラー（API未有効化や権限など）または該当なしの場合はフォールバック
        const fb = resolveLocationFromCoords(lat, lng);
        callback({
          ...fb,
          formattedAddress: fb.name
        });
      });
      return;
    }

    // Google Maps API 未初期化時のフォールバック
    const fb = resolveLocationFromCoords(lat, lng);
    callback({
      ...fb,
      formattedAddress: fb.name
    });
  }

  function handleCurrentLocationSearch() {
    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      if (typeof MachirikuApp !== 'undefined') {
        MachirikuApp.showToast('現在地を取得中...');
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const lat = position.coords.latitude;
          const lng = position.coords.longitude;

          // Google Maps 逆ジオコーディングで市区町村を取得
          reverseGeocodeWithGoogle(lat, lng, (loc) => {
            const pref = loc.pref || 'all';
            const cities = loc.city ? [loc.city] : [];

            areaModalState.selectedPref = pref;
            areaModalState.pendingCities = [...cities];
            areaModalState.step = cities.length > 0 ? 'city' : 'pref';
            areaModalState.isOpen = false;

            store.setFilters({
              pref: pref,
              cities: [...cities]
            });

            // 地図を現在地へ移動
            if (window.MachirikuMap && typeof window.MachirikuMap.panToLocation === 'function') {
              window.MachirikuMap.panToLocation(lat, lng, 14);
            }

            if (typeof MachirikuApp !== 'undefined') {
              const count = store.getFilteredProperties().length;
              const displayName = loc.name || (pref !== 'all' ? `${pref} ${cities.join(', ')}` : '現在地周辺');
              if (count > 0) {
                MachirikuApp.showToast(`現在地（${displayName}）の物件を表示中（${count}件）`);
              } else {
                MachirikuApp.showToast(`現在地（${displayName}）を検索しました（該当物件0件）`);
              }
            }
          });
        },
        () => {
          areaModalState.selectedPref = '栃木';
          areaModalState.pendingCities = ['宇都宮市'];
          areaModalState.step = 'city';
          areaModalState.isOpen = false;
          store.setFilters({ pref: '栃木', cities: ['宇都宮市'] });
          if (typeof MachirikuApp !== 'undefined') {
            MachirikuApp.showToast('現在地を取得できませんでした。対象エリア（栃木県宇都宮市）を表示します。');
          }
        },
        { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
      );
    } else {
      areaModalState.selectedPref = '栃木';
      areaModalState.pendingCities = ['宇都宮市'];
      areaModalState.step = 'city';
      areaModalState.isOpen = false;
      store.setFilters({ pref: '栃木', cities: ['宇都宮市'] });
      if (typeof MachirikuApp !== 'undefined') {
        MachirikuApp.showToast('位置情報サービスに対応していません。栃木県宇都宮市を表示します。');
      }
    }
  }

  // 賃料ポップオーバー操作
  function toggleRentPopover() {
    rentPopoverOpen = !rentPopoverOpen;
    if (rentPopoverOpen) {
      catPopoverOpen = false;
      const state = store.getState();
      rentPopoverState.pendingMin = state.filters.rentMin || 0;
      rentPopoverState.pendingMax = state.filters.rentMax || 500000;
      rentPopoverState.includeMgmtFee = Boolean(state.filters.includeMgmtFee);
      rentPopoverState.noDeposit = Boolean(state.filters.noDeposit);
    }
    store.notify('ui');
  }

  function closeRentPopover() {
    rentPopoverOpen = false;
    store.notify('ui');
  }

  function handleRentSelectChange(type, val) {
    const num = Number(val);
    if (type === 'min') {
      rentPopoverState.pendingMin = num;
      if (rentPopoverState.pendingMin > rentPopoverState.pendingMax) {
        rentPopoverState.pendingMax = rentPopoverState.pendingMin;
      }
    } else {
      rentPopoverState.pendingMax = num;
      if (rentPopoverState.pendingMax < rentPopoverState.pendingMin) {
        rentPopoverState.pendingMin = rentPopoverState.pendingMax;
      }
    }

    const minMan = Math.round((rentPopoverState.pendingMin || 0) / 10000);
    const maxMan = rentPopoverState.pendingMax >= 50000000 ? 50 : Math.min(50, Math.round(rentPopoverState.pendingMax / 10000));

    // スライダー位置を同期
    const minInput = document.getElementById('rent-slider-min');
    const maxInput = document.getElementById('rent-slider-max');
    if (minInput) minInput.value = minMan;
    if (maxInput) maxInput.value = maxMan;

    // トラック強調位置
    const highlight = document.getElementById('range-slider-highlight');
    if (highlight) {
      const left = (minMan / 50) * 100;
      const width = ((maxMan - minMan) / 50) * 100;
      highlight.style.left = `${left}%`;
      highlight.style.width = `${width}%`;
    }

    // 他方のセレクトも連動同期
    syncRentSelectValue('rent-sel-min', rentPopoverState.pendingMin, false);
    syncRentSelectValue('rent-sel-max', rentPopoverState.pendingMax, true);

    // ヒストグラムの強調更新（棒の高さは維持）
    updateRentHistogramHighlight(minMan, maxMan);

    // 該当物件数ライブプレビュー更新
    updateRentLivePreviewCount();
  }

  function handleRentOptionChange(opt, isChecked) {
    if (opt === 'mgmt') rentPopoverState.includeMgmtFee = Boolean(isChecked);
    if (opt === 'deposit') rentPopoverState.noDeposit = Boolean(isChecked);

    // 母集団とヒストグラムを再計算
    const baseProps = getRentHistogramBaseProperties();
    const { bins, maxCount, totalProperties } = computeRentHistogram(baseProps, rentPopoverState.includeMgmtFee);
    const minMan = Math.round((rentPopoverState.pendingMin || 0) / 10000);
    const maxMan = rentPopoverState.pendingMax >= 50000000 ? 50 : Math.min(50, Math.round(rentPopoverState.pendingMax / 10000));

    const histContainer = document.getElementById('rent-histogram-bars');
    if (histContainer) {
      histContainer.innerHTML = renderRentHistogramHtml(bins, maxCount, minMan, maxMan);
    }
    const summaryEl = document.getElementById('rent-hist-summary-text');
    if (summaryEl) {
      summaryEl.innerHTML = `賃料分布 (母集団 <strong>${totalProperties}件</strong>)`;
    }

    updateRentLivePreviewCount();
  }

  function resetRentFilters() {
    rentPopoverState.pendingMin = 0;
    rentPopoverState.pendingMax = 50000000;
    rentPopoverState.includeMgmtFee = false;
    rentPopoverState.noDeposit = false;
    store.setFilters({
      rentMin: 0,
      rentMax: 50000000,
      includeMgmtFee: false,
      noDeposit: false
    });
    rentPopoverOpen = false;
    if (typeof MachirikuApp !== 'undefined') MachirikuApp.showToast("賃料条件をリセットしました");
  }

  function applyRentFilters() {
    rentPopoverOpen = false;
    store.setFilters({
      rentMin: rentPopoverState.pendingMin,
      rentMax: rentPopoverState.pendingMax,
      includeMgmtFee: rentPopoverState.includeMgmtFee,
      noDeposit: rentPopoverState.noDeposit
    });
    if (typeof MachirikuApp !== 'undefined') MachirikuApp.showToast("賃料条件を適用しました");
  }

  // 業種ポップオーバー操作
  function toggleCatPopover() {
    catPopoverOpen = !catPopoverOpen;
    if (catPopoverOpen) {
      rentPopoverOpen = false;
      const state = store.getState();
      catPopoverState.pendingCategories = (state.filters.categories && state.filters.categories.length)
        ? [...state.filters.categories]
        : (state.filters.category !== 'all' ? [state.filters.category] : []);
    }
    store.notify('ui');
  }

  function closeCatPopover() {
    catPopoverOpen = false;
    store.notify('ui');
  }

  function toggleDemandAccordion(propId, btn) {
    if (typeof document === 'undefined') return;
    const subranks = document.getElementById(`demand-subranks-${propId}`);
    if (!subranks) return;
    const isHidden = (subranks.style.display === 'none' || subranks.hidden);
    subranks.style.display = isHidden ? 'flex' : 'none';
    subranks.hidden = !isHidden;
    if (btn) {
      btn.classList.toggle('is-open', isHidden);
      btn.setAttribute('aria-expanded', String(isHidden));
      btn.title = isHidden ? '2位・3位を折りたたむ' : '2位・3位の需要を表示';
    }
  }

  function toggleS02Section(targetId, btn) {
    if (typeof document === 'undefined') return;
    const target = document.getElementById(targetId);
    if (!target) return;
    const isExpanded = target.classList.contains('is-expanded');
    const nextOpen = !isExpanded;

    if (btn) {
      btn.setAttribute('aria-expanded', String(nextOpen));
    }

    if (nextOpen) {
      target.removeAttribute('hidden');
      void target.offsetHeight;
      target.classList.add('is-expanded');
    } else {
      target.classList.remove('is-expanded');
      const transitions = typeof target.getAnimations === 'function'
        ? target.getAnimations().filter((a) => (typeof CSSTransition !== 'undefined' ? a instanceof CSSTransition : true))
        : [];
      const finalizeClose = () => {
        if (!target.classList.contains('is-expanded')) {
          if (target.dataset.untilFound === 'true') {
            target.setAttribute('hidden', 'until-found');
          } else {
            target.setAttribute('hidden', '');
          }
          if (btn && typeof btn.scrollIntoView === 'function') {
            btn.scrollIntoView({ block: 'nearest' });
          }
        }
      };
      if (transitions.length > 0) {
        Promise.allSettled(transitions.map((t) => t.finished)).then(finalizeClose);
      } else {
        finalizeClose();
      }
    }
  }

  if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('beforematch', (event) => {
      const target = event.target;
      if (!target || !target.id) return;
      if (target.classList && target.classList.contains('s02-collapse-panel')) {
        target.classList.add('is-expanded');
      }
      const trigger = document.querySelector(`button[aria-controls="${CSS.escape(target.id)}"]`);
      if (trigger) {
        trigger.setAttribute('aria-expanded', 'true');
      }
    });
  }

  function handleCatCheckboxChange(catId, isChecked) {
    if (isChecked) {
      if (!catPopoverState.pendingCategories.includes(catId)) {
        catPopoverState.pendingCategories.push(catId);
      }
    } else {
      catPopoverState.pendingCategories = catPopoverState.pendingCategories.filter(id => id !== catId);
    }
    store.notify('ui');
  }

  function toggleAllCategories() {
    if (catPopoverState.pendingCategories.length === data.CATEGORIES.length) {
      catPopoverState.pendingCategories = [];
    } else {
      catPopoverState.pendingCategories = data.CATEGORIES.map(c => c.id);
    }
    store.notify('ui');
  }

  function applyCatFilters() {
    catPopoverOpen = false;
    const cats = [...catPopoverState.pendingCategories];
    store.setFilters({
      categories: cats,
      category: cats.length === 1 ? cats[0] : (cats.length === 0 ? 'all' : cats[0])
    });
    if (typeof MachirikuApp !== 'undefined') MachirikuApp.showToast("業種条件を適用しました");
  }

  // ドキュメントクリック / ESCキーでのポップオーバー・モーダルクローズ
  if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('click', (e) => {
      let changed = false;
      if (rentPopoverOpen) {
        const anchor = document.getElementById('rent-popover-anchor');
        if (anchor && !anchor.contains(e.target)) {
          rentPopoverOpen = false;
          changed = true;
        }
      }
      if (catPopoverOpen) {
        const anchor = document.getElementById('cat-popover-anchor');
        if (anchor && !anchor.contains(e.target)) {
          catPopoverOpen = false;
          changed = true;
        }
      }
      if (changed) store.notify('ui');
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (areaModalState.isOpen) {
          closeAreaModal();
        } else if (rentPopoverOpen || catPopoverOpen) {
          rentPopoverOpen = false;
          catPopoverOpen = false;
          store.notify('ui');
        }
      }
    });
  }

  function handleRentSliderInput(type, val) {
    const minInput = document.getElementById('rent-slider-min');
    const maxInput = document.getElementById('rent-slider-max');
    if (!minInput || !maxInput) return;

    let minVal = parseInt(minInput.value, 10) || 0;
    let maxVal = parseInt(maxInput.value, 10) || 50;

    // 下限が上限を超えないよう制御
    if (type === 'min' && minVal > maxVal) {
      minVal = maxVal;
      minInput.value = minVal;
    } else if (type === 'max' && maxVal < minVal) {
      maxVal = minVal;
      maxInput.value = maxVal;
    }

    // pending 状態の更新（適用ボタンを押すまでは検索の確定反映は行わない）
    rentPopoverState.pendingMin = minVal * 10000;
    rentPopoverState.pendingMax = maxVal >= 50 ? 50000000 : maxVal * 10000;

    // スライダートラック強調表示
    const highlight = document.getElementById('range-slider-highlight');
    if (highlight) {
      const left = (minVal / 50) * 100;
      const width = ((maxVal - minVal) / 50) * 100;
      highlight.style.left = `${left}%`;
      highlight.style.width = `${width}%`;
    }

    // ドロップダウン選択肢との双方向同期
    syncRentSelectValue('rent-sel-min', rentPopoverState.pendingMin, false);
    syncRentSelectValue('rent-sel-max', rentPopoverState.pendingMax, true);

    // ヒストグラムの選択範囲強調（棒の高さは維持し、in-rangeクラスのみ更新）
    updateRentHistogramHighlight(minVal, maxVal);

    // 該当物件数のライブプレビュー更新
    updateRentLivePreviewCount();
  }

  // セレクトボックスの値同期ヘルパー
  function syncRentSelectValue(selectId, yenVal, isMax) {
    const sel = document.getElementById(selectId);
    if (!sel) return;
    const val = Number(yenVal);
    let found = false;
    for (let i = 0; i < sel.options.length; i++) {
      if (Number(sel.options[i].value) === val) {
        sel.selectedIndex = i;
        found = true;
        break;
      }
    }
    if (!found) {
      const man = Math.round(val / 10000);
      const label = isMax && val >= 50000000 ? '上限なし' : (val === 0 ? (isMax ? '上限なし' : '下限なし') : `${man}万円`);
      let newOpt;
      if (typeof Option !== 'undefined') {
        newOpt = new Option(label, val, true, true);
      } else if (typeof document !== 'undefined' && document.createElement) {
        newOpt = document.createElement('option');
        newOpt.value = String(val);
        newOpt.textContent = label;
        newOpt.selected = true;
      } else {
        newOpt = { value: String(val), text: label, selected: true };
      }
      sel.add(newOpt, 0);
      sel.selectedIndex = 0;
    }
  }

  // ヒストグラムの選択範囲強調更新（高さは一切変えずクラスのみ更新）
  function updateRentHistogramHighlight(minMan, maxMan) {
    const histContainer = document.getElementById('rent-histogram-bars');
    if (!histContainer) return;
    const bars = histContainer.querySelectorAll('.hist-bar');
    bars.forEach(bar => {
      const binMin = Number(bar.dataset.min);
      const binMax = Number(bar.dataset.max);
      const inRange = binMax > minMan && binMin < maxMan;
      bar.classList.toggle('in-range', inRange);
    });
  }

  // 該当物件数のリアルタイム更新（要件3：ライブプレビュー）
  function updateRentLivePreviewCount() {
    const prospectiveCount = store.getFilteredProperties({
      rentMin: rentPopoverState.pendingMin,
      rentMax: rentPopoverState.pendingMax,
      includeMgmtFee: rentPopoverState.includeMgmtFee,
      noDeposit: rentPopoverState.noDeposit
    }).length;

    const previewEl = document.getElementById('rent-live-preview');
    if (previewEl) {
      if (prospectiveCount > 0) {
        previewEl.className = 'rent-live-preview';
        previewEl.innerHTML = `この条件に該当する物件: <strong class="preview-count">${prospectiveCount}件</strong>`;
      } else {
        previewEl.className = 'rent-live-preview is-zero';
        previewEl.innerHTML = `<span class="preview-zero-text">該当する物件: <strong>0件</strong> <small class="zero-hint">（賃料の範囲を広げてください）</small></span>`;
      }
    }

    const applyBtn = document.getElementById('btn-rent-apply');
    if (applyBtn) {
      applyBtn.textContent = `適用する (${prospectiveCount}件)`;
    }
  }

  // 棒グラフホバー時の情報表示
  function handleHistBarHover(el, label, count) {
    const tipEl = document.getElementById('rent-hist-hover-tip');
    const summaryEl = document.getElementById('rent-hist-summary-text');
    if (tipEl && count > 0) {
      tipEl.textContent = `${label}: ${count}件`;
      tipEl.style.display = 'inline-block';
      if (summaryEl) summaryEl.style.display = 'none';
    }
  }

  function handleHistBarLeave() {
    const tipEl = document.getElementById('rent-hist-hover-tip');
    const summaryEl = document.getElementById('rent-hist-summary-text');
    if (tipEl) tipEl.style.display = 'none';
    if (summaryEl) summaryEl.style.display = 'inline-block';
  }

  // 棒グラフクリック時：その賃料帯にスライダーを合わせる
  function handleHistBarClick(binMin, binMax) {
    const minInput = document.getElementById('rent-slider-min');
    const maxInput = document.getElementById('rent-slider-max');
    if (!minInput || !maxInput) return;
    minInput.value = binMin;
    maxInput.value = Math.min(50, binMax);
    handleRentSliderInput('min', binMin);
    handleRentSliderInput('max', Math.min(50, binMax));
  }

  function handleRentBoxChange(type, textVal) {
    let num = parseInt(String(textVal).replace(/[^\d]/g, ''), 10);
    const currentMin = Math.round((store.getState().filters.rentMin || 0) / 10000);
    const currentMax = Math.round((store.getState().filters.rentMax || 500000) / 10000);
    if (isNaN(num)) {
      num = type === 'min' ? 0 : 50;
    }
    num = Math.max(0, Math.min(50, num));

    if (type === 'min') {
      if (num > currentMax) num = currentMax;
      store.setFilters({ rentMin: num * 10000 });
    } else {
      if (num < currentMin) num = currentMin;
      store.setFilters({ rentMax: num >= 50 ? 50000000 : num * 10000 });
    }
  }

  function resetRentSlider() {
    store.setFilters({ rentMin: 0, rentMax: 50000000 });
    const minSlider = document.getElementById('rent-slider-min');
    const maxSlider = document.getElementById('rent-slider-max');
    if (minSlider) minSlider.value = '0';
    if (maxSlider) maxSlider.value = '50';
  }

  function filterByCat(catId) {
    store.setFilters({ category: catId });
  }

  function handleSortChange(sortVal) {
    store.setFilters({ sort: sortVal });
  }

  function handleToggleFollow(propId) {
    store.toggleFollowProperty(propId);
    const isNowFollowed = store.getState().currentUser.followedProps?.includes(propId);
    MachirikuApp.showToast(isNowFollowed ? '物件をフォローしました' : 'フォローを解除しました');
  }

  function validateRanks(form) {
    const r1 = form.rank1.value;
    const r2 = form.rank2.value;
    const r3 = form.rank3.value;

    if (r1 && r2 && r1 === r2) {
      alert("第1希望と第2希望に同じ業種は選択できません。別の業種をお選びください。");
      form.rank2.value = "";
    }
    if ((r1 && r3 && r1 === r3) || (r2 && r3 && r2 === r3)) {
      alert("第3希望に重複する業種は選択できません。別の業種をお選びください。");
      form.rank3.value = "";
    }
  }

  function handleVoteSubmit(propId, form) {
    const ranks = [form.rank1.value, form.rank2.value, form.rank3.value].filter(Boolean);
    const surveyData = {
      frequency: form.frequency ? form.frequency.value : '',
      timing: form.timing ? form.timing.value : '',
      comment: form.comment ? form.comment.value : ''
    };

    const res = store.submitVote(propId, ranks, surveyData);
    if (res.success) {
      MachirikuApp.showToast('投票内容を受け付けました');
      MachirikuApp.navigate('s02', { id: propId });
    }
  }

  function handleApplySubmit(propId, form) {
    const prop = store.getPropertyById(propId);
    if (!prop) { MachirikuApp.showToast('対象の情報が見つかりません。一覧から選び直してください。'); return; }
    const appData = {
      propId: propId,
      propTitle: prop.title,
      storeName: form.storeName.value,
      genreId: form.genreId.value,
      targetRent: form.targetRent?.value || prop.rent,
      targetOpenDate: form.targetOpenDate?.value || form.requestedStartOn?.value || '',
      contractKind: form.contractKind?.value || 'MONTHLY',
      requestedStartOn: form.requestedStartOn?.value || '',
      requestedEndOn: form.requestedEndOn?.value || '',
      viewingRequestedAt: form.viewingRequestedAt?.value || '',
      message: form.message?.value || form.concept?.value || '',
      concept: form.message?.value || form.concept?.value || ''
    };

    store.submitApplication(appData);
    MachirikuApp.showToast("出店エントリーを送信しました。 オーナーからの連絡をお待ちください");
    MachirikuApp.navigate('s09');
  }

  function handleAppAction(appId, status) {
    store.updateApplicationStatus(appId, status);
    MachirikuApp.showToast("ステータスを更新しました");
    MachirikuApp.navigate('s10', { id: appId });
  }

  function handlePropRegisterSubmit(form, editId) {
    const areaTsubo = Number(form.areaTsubo?.value) || 20;
    const facs = [];
    if (form.facGas?.checked) facs.push("都市ガス");
    if (form.facWater?.checked) facs.push("給排水設備");
    if (form.facGrease?.checked) facs.push("グリストラップ");
    if (form.facDuct?.checked) facs.push("換気ダクト");
    if (form.facPower?.checked) facs.push("動力電力");
    if (form.facSign?.checked) facs.push("看板スペース");
    if (form.facPark?.checked) facs.push("駐車場あり");
    if (form.facToilet?.checked) facs.push("専用トイレ");

    const propData = {
      title: form.title.value,
      address: form.address.value,
      access: form.access ? form.access.value : "東武宇都宮駅 徒歩5分",
      rent: Number(form.rent.value),
      managementFee: Number(form.managementFee?.value) || 0,
      deposit: form.deposit?.value || "敷金2ヶ月 / 礼金1ヶ月",
      securityDeposit: form.securityDeposit?.value || "30万円",
      areaTsubo: areaTsubo,
      areaSqm: Math.round(areaTsubo * 3.305785 * 10) / 10,
      floor: form.floor?.value || "1階路面",
      structure: form.structure?.value || "鉄骨造",
      builtYear: form.builtYear?.value || "1995年築",
      condition: form.condition?.value || "業種相談可",
      facilities: facs.length > 0 ? facs : ["都市ガス", "給排水設備"],
      statusLabel: form.statusLabel?.value || "募集中",
      description: form.description?.value || ""
    };

    if (editId) {
      store.updateProperty(editId, propData);
      MachirikuApp.showToast("物件情報を更新しました。");
    } else {
      store.registerProperty(propData);
      MachirikuApp.showToast("物件を登録し、掲載を開始しました。");
    }
    MachirikuApp.navigate('s11');
  }

  function handleDeleteProp(propId) {
    if (confirm("本当にこの物件を削除しますか？ ")) {
      store.deleteProperty(propId);
      MachirikuApp.showToast("物件を削除しました");
      MachirikuApp.navigate('s11');
    }
  }

  function handleSendOffer() {
    MachirikuApp.showToast("事業主様へオファーメッセージを送信しました。");
    MachirikuApp.navigate('s11');
  }

  function handleContractComplete(appId) {
    if (appId) {
      store.updateApplicationStatus(appId, "contracted");
      const app = store.getApplicationById(appId);
    if (!app) { MachirikuApp.showToast('対象の情報が見つかりません。一覧から選び直してください。'); return; }
      MachirikuApp.showToast("契約成立と引渡しを記録しました。");
      MachirikuApp.navigate('s15', { appId: appId, propId: app ? app.propId : undefined });
    } else {
      MachirikuApp.showToast("契約成立と引渡しを記録しました。");
      MachirikuApp.navigate('s15');
    }
  }

  function handlePublishPlanSubmit(form, propId) {
    const targetPropId = propId || form.propId?.value || store.getProperties()[0]?.id;
    const progressStatus = form.progressStatus?.value || 'PREPARING';
    store.publishStorePlan({
      propId: targetPropId,
      storeName: form.storeName.value,
      progressStatus: progressStatus,
      openDate: form.openDate.value,
      message: form.message.value,
      isOpenNow: progressStatus === 'OPENED'
    });
    MachirikuApp.showToast("出店計画を公開しました。 住民の進捗画面に反映されました");
    MachirikuApp.navigate('s05');
  }

  const LINE_AUTH_CONFIG = {
    channelId: '2012162622',
    localCallbackUrl: 'http://localhost:8000/machiriku/callback.html'
  };

  function handleLogout(isOnboarding) {
    const msg = isOnboarding ? '登録を中断してログアウトしますか？' : 'ログアウトしますか？';
    if (!confirm(msg)) {
      return;
    }
    try {
      if (typeof window !== 'undefined') {
        if (window.sessionStorage) {
          window.sessionStorage.removeItem('machiriku_onboarding');
          window.sessionStorage.removeItem('machiriku_user_display_name');
        }
        if (window.localStorage) {
          const keysToRemove = [];
          for (let i = 0; i < window.localStorage.length; i++) {
            const k = window.localStorage.key(i);
            if (k && k.startsWith('machiriku')) {
              keysToRemove.push(k);
            }
          }
          keysToRemove.forEach(k => window.localStorage.removeItem(k));
        }
        if (window.MachirikuStore && typeof window.MachirikuStore.resetState === 'function') {
          window.MachirikuStore.resetState();
        }
      }
    } catch (_) {}

    const ctx = (typeof window !== 'undefined' && window.__MACHIRIKU_CONTEXT_PATH__ !== undefined)
      ? window.__MACHIRIKU_CONTEXT_PATH__
      : (window.location.pathname.startsWith('/machiriku') ? '/machiriku' : '');

    if (ctx || window.location.pathname.includes('/machiriku')) {
      const logoutForm = typeof document !== 'undefined'
        ? document.querySelector('form[action*="/jp/machiriku/servlet/auth/Logout.action"]')
        : null;
      if (logoutForm) {
        logoutForm.onsubmit = null;
        logoutForm.submit();
        return;
      }
      window.location.href = (ctx || '/machiriku') + '/index.jsp?logged_out=1';
    } else {
      if (typeof MachirikuStore !== 'undefined' && typeof MachirikuStore.setRole === 'function') {
        MachirikuStore.setRole('resident');
      }
      if (typeof MachirikuApp !== 'undefined') {
        MachirikuApp.showToast('ログアウトしました');
        MachirikuApp.navigate('s01');
      } else {
        window.location.href = 'index.html';
      }
    }
  }

  function handleCreateSurveySubmit(form) {
    const prop = store.getPropertyById(form.storeSelect?.value);
    if (!prop) { MachirikuApp.showToast('対象物件を選んでください。'); return; }
    const srv = store.createSurvey({
      propId: prop.id,
      storeName: prop.storePlan?.storeName || prop.title,
      title: form.title.value,
      description: form.description.value,
      rewardCouponId: null,
      questions: [
        { id: "q1", type: "rating", text: "本日の店舗の総合満足度をお聞かせください", required: true },
        { id: "q2", type: "choice", text: form.q2Text.value, required: true }
      ]
    });
    MachirikuApp.showToast("アンケートを作成しました。 確認画面を開きます");
    MachirikuApp.navigate('s24', { id: srv.id });
  }

  function handlePublishSurveyConfirm(surveyId) {
    MachirikuApp.showToast("アンケートを公開し、店内掲示用QRコードを発行しました。");
    MachirikuApp.navigate('s25', { id: surveyId });
  }

  function setRating(val) {
    const input = document.getElementById("survey-rating-val");
    if (input) input.value = val;
    const box = document.getElementById("star-rating-box");
    if (box) {
      const stars = box.querySelectorAll("span");
      stars.forEach((s, idx) => {
        s.style.color = (idx < val) ? "var(--warning-text)" : "var(--border-strong)";
      });
    }
  }

  function handleSurveyResponseSubmit(surveyId, form) {
    const res = store.submitSurveyResponse(surveyId, {
      rating: form.rating.value,
      q2: form.q2.value,
      comment: form.comment.value
    });

    if (res.success) {
      MachirikuApp.showToast(res.rewardCouponId ? '回答ありがとうございました。クーポンを受け取りました' : '回答ありがとうございました。');
      MachirikuApp.navigate(res.rewardCouponId ? 's30' : 's26', res.rewardCouponId ? {} : { id: surveyId });
    }
  }

  function handleCreateCouponSubmit(form) {
    const appState = store.getState();
    const targetVal = form.targetType ? form.targetType.value : "all_voters";
    const label = targetVal === 'all_voters'
      ? 'この空き店舗に投票した住民'
      : (targetVal === 'all_citizens' ? 'マチリク登録住民全員' : '来店後アンケートの回答者');

    const candidates = getCouponStoreMetas(appState);
    const propId = form.propId?.value || candidates[0]?.id || '';
    const prop = candidates.some(m => m.id === propId) ? store.getPropertyById(propId) : null;
    if (!prop) { MachirikuApp.showToast('対象店舗を選んでください。'); return; }
    const meta = getCouponPropertyMeta(prop, appState);
    const isUnlimited = Boolean(form.unlimited?.checked);
    const usageMode = form.usageMode?.value === 'multi' ? 'multi' : 'once';
    const minSpendRaw = form.minSpend?.value ? String(form.minSpend.value).trim() : '';
    const conditionNote = form.conditionNote?.value ? String(form.conditionNote.value).trim() : '';
    const rules = form.rules
      ? (Array.isArray(form.rules) || form.rules.length !== undefined
          ? Array.from(form.rules).filter(r => r && r.checked).map(r => r.value)
          : (form.rules.checked ? [form.rules.value] : []))
      : [];
    const fallbackCondition = form.condition?.value || '';
    const conditionParts = [usageMode === 'multi' ? '期間中何度でも可' : '1人1回まで'];
    if (minSpendRaw && Number.isFinite(Number(minSpendRaw)) && Number(minSpendRaw) > 0) {
      conditionParts.push(`お会計${Math.floor(Number(minSpendRaw)).toLocaleString('ja-JP')}円以上`);
    }
    rules.forEach(r => conditionParts.push(r));
    if (conditionNote) conditionParts.push(conditionNote);
    const conditionText = fallbackCondition || conditionParts.join(' / ');

    store.createCoupon({
      propId: prop.id,
      storeName: meta.storeName,
      title: String(form.title?.value || '').trim(),
      type: form.type?.value || 'percent',
      discountValue: form.discountValue?.value || '',
      targetType: targetVal,
      targetLabel: label,
      unlimited: isUnlimited,
      maxLimit: isUnlimited ? null : form.maxLimit?.value,
      expireDate: form.expireDate?.value || '',
      usageMode,
      minSpend: minSpendRaw === '' ? null : Number(minSpendRaw),
      rules,
      conditionNote,
      condition: conditionText
    });

    MachirikuApp.showToast(
      targetVal === 'survey_respondent'
        ? 'アンケート用クーポンを登録しました'
        : '新しいクーポンを発行・配布開始しました'
    );
    MachirikuApp.navigate('s28');
  }

  function handleRedeemCoupon(couponId) {
    const res = store.redeemCoupon(couponId);
    if (res.success) {
      const isMulti = res.coupon?.usageMode === 'multi';
      const stamp = document.getElementById("used-stamp-mark");
      if (stamp && !isMulti) {
        stamp.classList.add("is-stamped");
        stamp.removeAttribute("aria-hidden");
      }
      MachirikuApp.showToast(
        isMulti
          ? `クーポンを利用しました（累計 ${res.coupon.usedCount}回目）`
          : "クーポンを利用しました。 ご利用ありがとうございました"
      );
      setTimeout(() => {
        MachirikuApp.navigate('s30');
      }, 1500);
    } else {
      alert(res.message);
    }
  }

  function handleApplyPr(propId) {
    store.applyPrAdvertisement(propId, "スタンダードPRプラン");
    MachirikuApp.showToast("PR広告の掲載を開始しました。 検索トップに表示されます");
    MachirikuApp.navigate('s01');
  }

  function markAllNotifsRead() {
    if (typeof store.markAllNotificationsRead === 'function') {
      store.markAllNotificationsRead();
    } else {
      const state = store.getState();
      state.notifications.forEach(n => n.isRead = true);
      store.notify();
    }
    MachirikuApp.showToast("すべての通知を既読にしました");
  }

  // S02 物件写真ギャラリー & カルーセル操作
  function selectGalleryImage(index) {
    if (!currentGallery.items || !currentGallery.items[index]) return;
    currentGallery.index = index;
    updateGalleryView(true);
  }

  function navGallery(delta) {
    if (!currentGallery.items || !currentGallery.items.length) return;
    const len = currentGallery.items.length;
    currentGallery.index = (currentGallery.index + delta + len) % len;
    updateGalleryView(true);
  }

  function scrollThumbs(direction) {
    const track = document.getElementById('gallery-thumbs-track');
    if (track) {
      track.scrollBy({ left: direction * 280, behavior: 'smooth' });
    }
  }

  function updateGalleryView(withTransition = true) {
    const item = currentGallery.items[currentGallery.index];
    if (!item) return;

    // スライダートラックをアニメーション移動
    const sliderTrack = document.getElementById('gallery-slider-track');
    if (sliderTrack) {
      sliderTrack.style.transition = withTransition ? 'transform 0.4s cubic-bezier(0.16, 1, 0.3, 1)' : 'none';
      sliderTrack.style.transform = `translateX(-${currentGallery.index * 100}%)`;
    }

    const idxEl = document.getElementById('gallery-current-index');
    if (idxEl) idxEl.textContent = String(currentGallery.index + 1);
    const statusEl = document.getElementById('s02-gallery-status');
    if (statusEl) {
      const labelText = item.label ? `：${item.label}` : '';
      statusEl.textContent = `${currentGallery.index + 1}枚目 / ${currentGallery.items.length}枚${labelText}`;
    }
    const captionEl = document.getElementById('gallery-caption-text');
    if (captionEl) captionEl.textContent = item.label;
    const kindEl = document.getElementById('gallery-kind-label');
    if (kindEl) kindEl.textContent = getKindLabel(item.kind);

    const track = document.getElementById('gallery-thumbs-track');
    if (track) {
      const reduceMotion = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      const btns = track.querySelectorAll('.gallery-thumb-btn');
      btns.forEach((btn, idx) => {
        if (idx === currentGallery.index) {
          btn.classList.add('is-selected');
          btn.setAttribute('aria-current', 'true');
          if (btn.scrollIntoView) {
            btn.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'nearest', inline: 'center' });
          }
        } else {
          btn.classList.remove('is-selected');
          btn.setAttribute('aria-current', 'false');
        }
      });
    }
  }

  // スライダーのポインタードラッグ＆スワイプ＆キーボード対応
  function initGallerySlider() {
    const view = document.getElementById('gallery-main-view');
    const track = document.getElementById('gallery-slider-track');
    if (!view || !track) return;
    if (view.dataset.sliderInit === 'true') return;
    view.dataset.sliderInit = 'true';

    let isDragging = false;
    let startX = 0;
    let currentDeltaX = 0;
    let viewWidth = 0;

    function onPointerDown(e) {
      if (e.target.closest('.gallery-nav-btn, .btn-gallery-all-overlay')) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;

      isDragging = true;
      startX = e.clientX;
      currentDeltaX = 0;
      viewWidth = view.offsetWidth || 1;
      track.style.transition = 'none';
      view.style.cursor = 'grabbing';
      if (view.setPointerCapture) {
        try { view.setPointerCapture(e.pointerId); } catch (_) {}
      }
    }

    function onPointerMove(e) {
      if (!isDragging) return;
      currentDeltaX = e.clientX - startX;
      const basePercent = -currentGallery.index * 100;
      const dragPercent = (currentDeltaX / viewWidth) * 100;
      track.style.transform = `translateX(${basePercent + dragPercent}%)`;
    }

    function onPointerUp(e) {
      if (!isDragging) return;
      isDragging = false;
      view.style.cursor = '';
      if (view.releasePointerCapture) {
        try { view.releasePointerCapture(e.pointerId); } catch (_) {}
      }

      const threshold = Math.min(60, viewWidth * 0.15);
      if (currentDeltaX < -threshold) {
        navGallery(1);
      } else if (currentDeltaX > threshold) {
        navGallery(-1);
      } else {
        updateGalleryView(true);
      }
      currentDeltaX = 0;
    }

    view.addEventListener('pointerdown', onPointerDown);
    view.addEventListener('pointermove', onPointerMove);
    view.addEventListener('pointerup', onPointerUp);
    view.addEventListener('pointercancel', onPointerUp);

    function onKeyDown(e) {
      if (!document.getElementById('gallery-main-view')) {
        window.removeEventListener('keydown', onKeyDown);
        return;
      }
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
      if (document.getElementById('photos-modal') || document.getElementById('lightbox-modal')) return;

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        navGallery(-1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        navGallery(1);
      }
    }
    window.addEventListener('keydown', onKeyDown);
  }

  let modalGalleryItems = [];
  let currentLightboxIdx = 0;

  function openAllPhotosModal(propId) {
    const prop = store.getPropertyById(propId);
    if (!prop) return;
    const rawItems = (prop.gallery && prop.gallery.length) ? prop.gallery : currentGallery.items;
    const items = rawItems.map(item => ({
      ...item,
      url: resolveAssetUrl(item.url || IMAGE_PLACEHOLDER)
    }));
    modalGalleryItems = items;
    closeAllPhotosModal();

    const modalHtml = `
      <dialog class="photos-modal-overlay photos-modal-dialog" id="photos-modal" aria-labelledby="photos-modal-title" onclick="if(event.target === this) MachirikuScreens.closeAllPhotosModal()">
        <div class="photos-modal-box">
          <div class="photos-modal-header">
            <h2 id="photos-modal-title" class="photos-modal-title">${escapeHtml(prop.title)} の写真 (${items.length}枚)</h2>
            <button type="button" class="photos-modal-close-btn" onclick="MachirikuScreens.closeAllPhotosModal()" aria-label="閉じる">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
            </button>
          </div>
          <div class="photos-modal-grid" id="photos-modal-grid">
            ${items.map((item, idx) => `
              <button type="button" class="photo-tile-item" onclick="MachirikuScreens.openLightbox(${idx})" aria-label="${escapeHtml(item.label || `${prop.title} の写真 ${idx + 1}`)}を拡大表示" title="クリックして拡大表示">
                <img src="${escapeHtml(item.url)}" alt="" loading="lazy" fetchpriority="low">
                <div class="photo-tile-hover-overlay" aria-hidden="true">
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg>
                </div>
              </button>
            `).join('')}
          </div>
        </div>
      </dialog>
    `;
    if (document.body && document.body.insertAdjacentHTML) {
      document.body.insertAdjacentHTML('beforeend', modalHtml);
      const modalEl = document.getElementById('photos-modal');
      if (modalEl) {
        modalEl.addEventListener('close', () => {
          closeLightbox();
          if (modalEl.isConnected) modalEl.remove();
        }, { once: true });
        if (typeof modalEl.showModal === 'function') {
          modalEl.showModal();
        } else {
          modalEl.setAttribute('open', '');
        }
      }
    }
  }

  function closeAllPhotosModal() {
    closeLightbox();
    const modal = document.getElementById('photos-modal');
    if (modal) {
      if (typeof modal.close === 'function' && modal.open) {
        modal.close();
      }
      if (modal.isConnected) modal.remove();
    }
  }

  let lightboxKeyHandler = null;

  function openLightbox(idx) {
    if (!modalGalleryItems || !modalGalleryItems[idx]) return;
    currentLightboxIdx = idx;
    closeLightbox();

    const item = modalGalleryItems[idx];
    const total = modalGalleryItems.length;

    const lightboxHtml = `
      <dialog class="lightbox-overlay lightbox-dialog" id="lightbox-modal" aria-label="写真の拡大表示" onclick="if(event.target === this) MachirikuScreens.closeLightbox()">
        <button type="button" class="lightbox-close-btn" onclick="MachirikuScreens.closeLightbox()" aria-label="拡大表示を閉じる">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
        </button>
        ${total > 1 ? `
          <button type="button" class="lightbox-nav-btn prev" onclick="event.stopPropagation(); MachirikuScreens.navLightbox(-1)" aria-label="前の写真">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>
          </button>
          <button type="button" class="lightbox-nav-btn next" onclick="event.stopPropagation(); MachirikuScreens.navLightbox(1)" aria-label="次の写真">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg>
          </button>
        ` : ''}
        <div class="lightbox-content-box" onclick="event.stopPropagation()">
          <img id="lightbox-img" src="${escapeHtml(item.url)}" alt="${escapeHtml(item.label || '')}" class="lightbox-image">
          <div class="lightbox-counter">${idx + 1} / ${total}</div>
        </div>
      </dialog>
    `;
    if (document.body && document.body.insertAdjacentHTML) {
      document.body.insertAdjacentHTML('beforeend', lightboxHtml);
      const lbEl = document.getElementById('lightbox-modal');
      if (lbEl) {
        lbEl.addEventListener('close', () => {
          if (typeof window !== 'undefined' && lightboxKeyHandler) {
            window.removeEventListener('keydown', lightboxKeyHandler);
            lightboxKeyHandler = null;
          }
          if (lbEl.isConnected) lbEl.remove();
        }, { once: true });
        if (typeof lbEl.showModal === 'function') {
          lbEl.showModal();
        } else {
          lbEl.setAttribute('open', '');
        }
      }
    }

    if (typeof window !== 'undefined') {
      if (lightboxKeyHandler) window.removeEventListener('keydown', lightboxKeyHandler);
      lightboxKeyHandler = (e) => {
        if (e.key === 'Escape') MachirikuScreens.closeLightbox();
        else if (e.key === 'ArrowLeft') MachirikuScreens.navLightbox(-1);
        else if (e.key === 'ArrowRight') MachirikuScreens.navLightbox(1);
      };
      window.addEventListener('keydown', lightboxKeyHandler);
    }
  }

  function closeLightbox() {
    if (typeof window !== 'undefined' && lightboxKeyHandler) {
      window.removeEventListener('keydown', lightboxKeyHandler);
      lightboxKeyHandler = null;
    }
    const lb = document.getElementById('lightbox-modal');
    if (lb) {
      if (typeof lb.close === 'function' && lb.open) {
        lb.close();
      }
      if (lb.isConnected) lb.remove();
    }
  }

  function navLightbox(delta) {
    if (!modalGalleryItems.length) return;
    const nextIdx = (currentLightboxIdx + delta + modalGalleryItems.length) % modalGalleryItems.length;
    currentLightboxIdx = nextIdx;

    const item = modalGalleryItems[nextIdx];
    const total = modalGalleryItems.length;

    const img = document.getElementById('lightbox-img');
    const counter = document.querySelector('#lightbox-modal .lightbox-counter');
    if (!img) {
      openLightbox(nextIdx);
      return;
    }

    // DOMを破棄せず、画像とカウンターのみをスムーズにインプレース更新（裏画面の露出を完全防止）
    img.style.opacity = '0.5';
    img.src = resolveAssetUrl(item.url);
    img.alt = item.label || '';
    img.onload = () => { img.style.opacity = '1'; };
    setTimeout(() => { if (img) img.style.opacity = '1'; }, 80);

    if (counter) {
      counter.textContent = `${nextIdx + 1} / ${total}`;
    }
  }

  function filterPhotosModal(kind) {}
  function selectGalleryFromModal(index) {
    selectGalleryImage(index);
    closeAllPhotosModal();
  }

  // QRコード描画ヘルパー (qrcode.js を使用)
  function renderQrCode(containerId, text) {
    const container = document.getElementById(containerId);
    if (!container) return;
    if (!window.qrcode) {
      container.textContent = 'QRコードを表示できません。ページを再読み込みしてください。';
      return;
    }
    try {
      const qr = window.qrcode(0, 'M');
      qr.addData(text);
      qr.make();
      container.innerHTML = qr.createImgTag(4, 8);
    } catch (e) {
      container.textContent = 'QRコードを表示できません。ページを再読み込みしてください。';
      console.warn("QR Code render error:", e);
    }
  }

  let s02GoogleMap = null;
  function initS02MiniMap() {
    if (typeof document === 'undefined') return;
    const container = document.getElementById('s02-location-map');
    if (!container) return;

    const lat = parseFloat(container.getAttribute('data-lat'));
    const lng = parseFloat(container.getAttribute('data-lng'));
    const title = container.getAttribute('data-title') || '対象物件';
    if (isNaN(lat) || isNaN(lng)) return;

    const mapPropId = container.getAttribute('data-prop-id') || `${lat},${lng}`;
    if (container.dataset.nativeMapPropId === mapPropId && s02GoogleMap) return;

    function renderNativeMap() {
      const pos = { lat, lng };
      s02GoogleMap = new google.maps.Map(container, {
        center: pos,
        zoom: 16,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: false,
        zoomControl: false,
        gestureHandling: 'greedy',
        scrollwheel: true
      });
      new google.maps.Marker({
        position: pos,
        map: s02GoogleMap,
        title: title
      });
      container.dataset.nativeMapPropId = mapPropId;
    }

    if (typeof google !== 'undefined' && google.maps && google.maps.Map) {
      renderNativeMap();
    } else {
      // Fallback iframe or wait for script load
      const q = encodeURIComponent(`${lat},${lng}`);
      container.innerHTML = `<iframe width="100%" height="100%" style="border:0;" loading="lazy" allowfullscreen referrerpolicy="no-referrer-when-downgrade" src="https://maps.google.com/maps?q=${q}&z=16&output=embed"></iframe>`;
      
      let checks = 0;
      const interval = setInterval(() => {
        checks++;
        if (typeof google !== 'undefined' && google.maps && google.maps.Map) {
          clearInterval(interval);
          renderNativeMap();
        } else if (checks > 10) {
          clearInterval(interval);
        }
      }, 500);
    }
  }

  return {
    renderEmptyState, resetSearch, handlePropertyImageError,
    renderS01, hydrateS02, renderS02, renderS03, renderS04, initS04, syncS04, destroyS04, renderS05, renderS06, initS06, syncS06, destroyS06, renderS07,
    renderS08, renderS09, renderS10, renderS11, renderS12, renderS13, renderS14,
    renderS15, renderS16, renderS17, renderS18, renderS19, initS19, syncS19, destroyS19, renderS20, renderS21, initS21, syncS21, destroyS21,
    renderS22, renderS23, renderS24, renderS25, renderS26, renderS27, renderS28,
    renderS29, renderS30, renderS31, renderS32, renderS33,
    handleS01Search,
    filterByCat,
    filterByPref,
    scrollToMap,
    handleCurrentLocationSearch,
    openAreaModal,
    closeAreaModal,
    setAreaModalStep,
    handleAreaCityCheck,
    handleAreaCitySoloSelect,
    clearAreaSelection,
    applyAreaSelection,
    toggleRentPopover,
    closeRentPopover,
    handleRentSelectChange,
    handleRentOptionChange,
    resetRentFilters,
    applyRentFilters,
    toggleCatPopover,
    toggleDemandAccordion,
    toggleS02Section,
    closeCatPopover,
    handleCatCheckboxChange,
    toggleAllCategories,
    applyCatFilters,
    handleRentSliderInput,
    handleRentBoxChange,
    resetRentSlider,
    handleHistBarHover,
    handleHistBarLeave,
    handleHistBarClick,
    handleSortChange,
    handleToggleFollow,
    validateRanks,
    handleVoteSubmit,
    handleApplySubmit,
    handleAppAction,
    handlePropRegisterSubmit,
    handleDeleteProp,
    handleSendOffer,
    handleContractComplete,
    handlePublishPlanSubmit,
    handleLogout,
    initS02MiniMap,
    initS18MapPicker,
    handleS18CurrentLocation,
    setS18Coords,
    toggleS18WorkMap,
    initS18WorkMapPicker,
    handleS18WorkCurrentLocation,
    setS18WorkCoords,
    handleS18ProfileSubmit,
    handleS18BusinessProfileSubmit,
    handleS18OwnerProfileSubmit,
    initS18BizAreaMap,
    setBizMapMode,
    clearBizDraw,
    setBizAreaFromSelect,
    handleCreateSurveySubmit,
    handlePublishSurveyConfirm,
    setRating,
    handleSurveyResponseSubmit,
    handleCreateCouponSubmit,
    initS28,
    initS29,
    initS30,
    initS31,
    destroyS31,
    handleRedeemCoupon,
    handleApplyPr,
    markAllNotifsRead,
    renderQrCode,
    initGallerySlider,
    selectGalleryImage,
    navGallery,
    scrollThumbs,
    openAllPhotosModal,
    closeAllPhotosModal,
    openLightbox,
    closeLightbox,
    navLightbox,
    filterPhotosModal,
    selectGalleryFromModal,
    switchResidentCatTab,
    toggleResidentIndustry,
    toggleAllResidentCatIndustries,
    removeResidentIndustry,
    clearAllResidentIndustries
  };
})();
