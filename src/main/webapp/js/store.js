/**
 * マチリク (Machiriku) - 状態管理ストア & 業務ロジック
 * 準拠: 企画書、テーブル設計書3、画面設計書33画面
 */
window.MachirikuStore = (function() {
  const data = window.MACHIRIKU_DATA;

  // ローカルストレージキー（再読み込み時にも状態維持、リセット可能）
  // A new source snapshot must not be hidden by the previous mock dataset.
  // Previous keys are left intact; only the active dataset's state is loaded.
  const STORAGE_KEY = `machiriku_app_state_${data.DATASET_VERSION}`;

  const SURVEY_STATUS_LABELS = {
    DRAFT: "下書き",
    OPEN: "公開中",
    CLOSED: "受付終了"
  };

  // 初期ステート
  function getInitialState() {
    const usersMap = {
      resident: JSON.parse(JSON.stringify(data.USERS.resident)),
      business: JSON.parse(JSON.stringify(data.USERS.business)),
      owner: JSON.parse(JSON.stringify(data.USERS.owner)),
      admin: JSON.parse(JSON.stringify(data.USERS.admin))
    };
    const demoResidentId = String(usersMap.resident?.id || "usr-res-01");
    return {
      datasetVersion: data.DATASET_VERSION,
      currentRole: "resident", // resident, business, owner, admin
      users: usersMap,
      currentUser: usersMap.resident,
      userAnsweredSurveys: {
        [demoResidentId]: [...(usersMap.resident?.answeredSurveys || [])]
      },
      userReceivedCoupons: {
        [demoResidentId]: [...(usersMap.resident?.receivedCoupons || [])]
      },
      userFollowedProps: {
        [demoResidentId]: [...(usersMap.resident?.followedProps || [])]
      },
      userFollowedMeta: {
        [demoResidentId]: {}
      },
      properties: JSON.parse(JSON.stringify(data.PROPERTIES)),
      applications: JSON.parse(JSON.stringify(data.INITIAL_APPLICATIONS)),
      surveys: JSON.parse(JSON.stringify(data.INITIAL_SURVEYS)),
      coupons: JSON.parse(JSON.stringify(data.INITIAL_COUPONS)),
      offers: JSON.parse(JSON.stringify(data.INITIAL_OFFERS || [])),
      tenancies: JSON.parse(JSON.stringify(data.INITIAL_TENANCIES || [])),
      openingPlans: JSON.parse(JSON.stringify(data.INITIAL_OPENING_PLANS || [])),
      notifications: [],
      userNotificationSettings: {},
      supportConsultations: [],
      adminReports: [],
      filters: {
        keyword: "",
        pref: "栃木",
        cities: ["宇都宮市"],
        category: "all",
        categories: [],
        rentMin: 0,
        rentMax: 500000,
        includeMgmtFee: false,
        noDeposit: false,
        sort: "score_desc"
      }
    };
  }

  let persistenceAvailable = true;

  function loadState() {
    const initial = getInitialState();
    try {
      if (!window.localStorage) { persistenceAvailable = false; return initial; }
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return initial;
      const saved = JSON.parse(raw);
      const collections = ['properties', 'applications', 'surveys', 'coupons', 'notifications'];
      if (!saved || saved.datasetVersion !== data.DATASET_VERSION || collections.some(key => !Array.isArray(saved[key]))) return initial;
      if (collections.some(key => saved[key].some(item => !item || typeof item.id !== 'string'))) return initial;
      if (!saved.users || Object.keys(initial.users).some(role => !saved.users[role] || saved.users[role].role !== role)) return initial;
      // localStorageに実会員の氏名・メール・ログイン済みフラグを残さないよう、読込時に各ロールの本人情報を初期値へ戻す。
      for (const role of Object.keys(initial.users)) {
        const template = initial.users[role];
        const target = saved.users[role];
        target.name = template.name;
        target.email = template.email;
        delete target.displayName;
        delete target.userId;
        delete target.accountStatus;
        delete target.isLoggedIn;
      }
      const currentRole = saved.users[saved.currentRole] ? saved.currentRole : 'resident';
      // Upgrade previous covers or external URLs to local assets without resetting votes or follows.
      for (const prop of saved.properties) {
        if (typeof prop.statusLabel === 'string') {
          const sm = prop.statusLabel.match(/^出店決定・開店準備中[（(](.+)[）)]$/);
          if (sm) {
            if (!prop.contractedStoreName) prop.contractedStoreName = sm[1];
            prop.statusLabel = '出店決定・開店準備中';
          }
        }
        const source = data.PROPERTIES.find(item => item.id === prop.id);
        if (source) {
          // Photo-only catalog updates must reach saved previews without losing interaction data,
          // unless the owner has explicitly customized/cleared photos for this property.
          if (source.galleryVersion && prop.galleryVersion !== source.galleryVersion && !prop.photosEdited) {
            prop.gallery = JSON.parse(JSON.stringify(source.gallery));
            prop.galleryVersion = source.galleryVersion;
          }
          if (Array.isArray(prop.gallery)) {
            prop.gallery = prop.gallery.filter(g => g && g.url && g.url !== 'assets/property-placeholder.svg');
          }
          const ownerClearedPhotos = Boolean(
            (prop.photosEdited || prop.ownerId || prop.coverImage === 'assets/property-placeholder.svg') &&
            Array.isArray(prop.gallery) &&
            prop.gallery.length === 0
          );
          // If the property is not an owner-created custom listing, synchronize coverImage and access with the catalog master.
          if (!ownerClearedPhotos && !prop.photosEdited && (!prop.ownerId || !prop.coverImage || prop.coverImage === 'assets/property-placeholder.svg')) {
            prop.coverImage = source.coverImage;
            prop.imageCaption = source.imageCaption;
          }
          if (source.access) {
            prop.access = source.access;
          }
        } else {
          if (Array.isArray(prop.gallery)) {
            prop.gallery = prop.gallery.filter(g => (
              g && g.url && g.url !== 'assets/property-placeholder.svg' &&
              !(g.url === 'assets/properties/prop-orion-01/01_exterior.jpg' && g.label === '外観写真') &&
              !(g.url === 'assets/properties/prop-orion-01/02_interior.jpg' && g.label === '店内サンプル写真')
            ));
          } else {
            prop.gallery = [];
          }
          const firstExt = prop.gallery.find(g => g.kind === 'exterior') || prop.gallery[0];
          prop.coverImage = (firstExt && firstExt.url) || 'assets/property-placeholder.svg';
        }
      }
      // マスタに追加された新規物件（仮想物件など）を saved.properties にマージ
      for (const masterProp of data.PROPERTIES) {
        if (!saved.properties.some(p => p.id === masterProp.id)) {
          saved.properties.push(JSON.parse(JSON.stringify(masterProp)));
        }
      }
      const loadedFilters = { ...initial.filters, ...saved.filters };
      if (!loadedFilters.cities || loadedFilters.cities.length === 0) {
        if (!loadedFilters.pref || loadedFilters.pref === 'all' || loadedFilters.pref === '栃木') {
          loadedFilters.pref = '栃木';
          loadedFilters.cities = ['宇都宮市'];
        }
      }
      if (saved.users.business && initial.users.business) {
        if (!saved.users.business.businessName) {
          saved.users.business.businessName = initial.users.business.businessName || initial.users.business.company || "";
        }
        if (!Array.isArray(saved.users.business.preferredIndustries) || !saved.users.business.preferredIndustries.length) {
          saved.users.business.preferredIndustries = [...(initial.users.business.preferredIndustries || [])];
        }
      }
      if (!Array.isArray(saved.offers)) saved.offers = [];
      if (!Array.isArray(saved.tenancies)) saved.tenancies = [];
      if (!Array.isArray(saved.openingPlans)) saved.openingPlans = [];
      if (!Array.isArray(saved.supportConsultations)) saved.supportConsultations = [];
      if (saved.surveys.length === 0 && initial.surveys.length > 0) {
        saved.surveys = JSON.parse(JSON.stringify(initial.surveys));
      } else {
        saved.surveys = saved.surveys.map(s => normalizeSurveyRecord(s));
      }
      for (const initCpn of initial.coupons) {
        if (!saved.coupons.some(c => c.id === initCpn.id)) {
          saved.coupons.push(JSON.parse(JSON.stringify(initCpn)));
        }
      }
      const demoResidentId = String(initial.users.resident?.id || "usr-res-01");
      const userAnsweredSurveys = (saved.userAnsweredSurveys && typeof saved.userAnsweredSurveys === "object" && !Array.isArray(saved.userAnsweredSurveys))
        ? { ...saved.userAnsweredSurveys }
        : { [demoResidentId]: Array.isArray(saved.users.resident?.answeredSurveys) ? [...saved.users.resident.answeredSurveys] : [] };
      const userReceivedCoupons = (saved.userReceivedCoupons && typeof saved.userReceivedCoupons === "object" && !Array.isArray(saved.userReceivedCoupons))
        ? { ...saved.userReceivedCoupons }
        : { [demoResidentId]: Array.isArray(saved.users.resident?.receivedCoupons) ? [...saved.users.resident.receivedCoupons] : [] };
      const userFollowedProps = (saved.userFollowedProps && typeof saved.userFollowedProps === "object" && !Array.isArray(saved.userFollowedProps))
        ? { ...saved.userFollowedProps }
        : { [demoResidentId]: Array.isArray(saved.users.resident?.followedProps) ? [...saved.users.resident.followedProps] : [] };
      const userFollowedMeta = (saved.userFollowedMeta && typeof saved.userFollowedMeta === "object" && !Array.isArray(saved.userFollowedMeta))
        ? { ...saved.userFollowedMeta }
        : { [demoResidentId]: {} };
      if (!Array.isArray(userAnsweredSurveys[demoResidentId])) {
        userAnsweredSurveys[demoResidentId] = Array.isArray(saved.users.resident?.answeredSurveys) ? [...saved.users.resident.answeredSurveys] : [];
      }
      if (!Array.isArray(userReceivedCoupons[demoResidentId])) {
        userReceivedCoupons[demoResidentId] = Array.isArray(saved.users.resident?.receivedCoupons) ? [...saved.users.resident.receivedCoupons] : [];
      }
      if (!Array.isArray(userFollowedProps[demoResidentId])) {
        userFollowedProps[demoResidentId] = Array.isArray(saved.users.resident?.followedProps) ? [...saved.users.resident.followedProps] : [];
      }
      if (!userFollowedMeta[demoResidentId] || typeof userFollowedMeta[demoResidentId] !== "object" || Array.isArray(userFollowedMeta[demoResidentId])) {
        userFollowedMeta[demoResidentId] = {};
      }
      for (const role of Object.keys(saved.users)) {
        if (role === "resident") {
          saved.users.resident.answeredSurveys = [...userAnsweredSurveys[demoResidentId]];
          saved.users.resident.receivedCoupons = [...userReceivedCoupons[demoResidentId]];
          saved.users.resident.followedProps = [...userFollowedProps[demoResidentId]];
        } else {
          delete saved.users[role].answeredSurveys;
          delete saved.users[role].receivedCoupons;
        }
      }
      const normalizedNotifications = saved.notifications.map(n => normalizeNotificationRecord(n));
      const userNotificationSettings = (saved.userNotificationSettings && typeof saved.userNotificationSettings === "object" && !Array.isArray(saved.userNotificationSettings))
        ? { ...saved.userNotificationSettings }
        : {};
      return {
        ...initial,
        ...saved,
        notifications: normalizedNotifications,
        userNotificationSettings,
        userAnsweredSurveys,
        userReceivedCoupons,
        userFollowedProps,
        userFollowedMeta,
        currentRole,
        currentUser: saved.users[currentRole],
        filters: loadedFilters
      };
    } catch (_) {
      // Damaged or unavailable local storage must never prevent previewing a screen.
      persistenceAvailable = false;
      return initial;
    }
  }

  let state = loadState();

  function saveState() {
    try {
      if (!window.localStorage) { persistenceAvailable = false; return; }
      // 実会員の氏名・メール・ログイン状態はサーバーセッションから毎回取得し、localStorageには永続化しない。
      const demoResidentId = String(data.USERS.resident?.id || "usr-res-01");
      const sanitizedUsers = {};
      for (const role of Object.keys(state.users || {})) {
        const template = data.USERS[role] || {};
        const copy = { ...state.users[role], name: template.name, email: template.email };
        delete copy.displayName;
        delete copy.userId;
        delete copy.accountStatus;
        delete copy.isLoggedIn;
        if (role === "resident") {
          copy.answeredSurveys = [...(state.userAnsweredSurveys?.[demoResidentId] || [])];
          copy.receivedCoupons = [...(state.userReceivedCoupons?.[demoResidentId] || [])];
          copy.followedProps = [...(state.userFollowedProps?.[demoResidentId] || [])];
        } else {
          delete copy.answeredSurveys;
          delete copy.receivedCoupons;
        }
        sanitizedUsers[role] = copy;
      }
      const snapshot = {
        ...state,
        users: sanitizedUsers,
        currentUser: sanitizedUsers[state.currentRole] || sanitizedUsers.resident
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
      const unreadCount = Array.isArray(state.notifications)
        ? state.notifications.filter(n => n && !n.isRead).length
        : 0;
      window.localStorage.setItem("machiriku_unread_notif_count", String(unreadCount));
      persistenceAvailable = true;
    } catch (_) { persistenceAvailable = false; }
  }
  saveState();

  // イベントリスナー
  const listeners = [];

  function subscribe(fn) {
    listeners.push(fn);
    return () => {
      const idx = listeners.indexOf(fn);
      if (idx !== -1) listeners.splice(idx, 1);
    };
  }

  function notify(type = 'data', detail = {}) {
    saveState();
    listeners.forEach(fn => fn(state, { type, ...detail }));
  }

  let notifSeq = 0;

  function createNotifId() {
    notifSeq += 1;
    return `notif-${Date.now()}-${notifSeq}`;
  }

  function formatNotifTimestamp(dateObj = new Date()) {
    const d = dateObj instanceof Date && !Number.isNaN(dateObj.getTime()) ? dateObj : new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function formatNotifDate(dateStr) {
    const raw = String(dateStr || "").trim();
    const m = raw.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
    if (!m) return raw;
    return `${m[1]}/${m[2].padStart(2, "0")}/${m[3].padStart(2, "0")}`;
  }

  function normalizeNotificationRecord(raw) {
    const item = raw && typeof raw === "object" ? raw : {};
    const linkParams = (item.linkParams && typeof item.linkParams === "object" && !Array.isArray(item.linkParams))
      ? { ...item.linkParams }
      : {};
    const createdAt = typeof item.createdAt === "string" && item.createdAt ? item.createdAt : "";
    const dateText = typeof item.date === "string" && item.date
      ? item.date
      : (createdAt ? formatNotifTimestamp(new Date(createdAt)) : "");
    return {
      ...item,
      id: typeof item.id === "string" && item.id ? item.id : createNotifId(),
      type: typeof item.type === "string" && item.type ? item.type : "system",
      title: String(item.title ?? ""),
      body: String(item.body ?? ""),
      date: dateText,
      createdAt,
      linkScreen: typeof item.linkScreen === "string" ? item.linkScreen : "",
      linkParams,
      propId: typeof item.propId === "string" ? item.propId : String(linkParams.propId || ""),
      targetId: typeof item.targetId === "string" ? item.targetId : String(linkParams.id || linkParams.offerId || ""),
      isRead: Boolean(item.isRead)
    };
  }

  function pushNotification(entry = {}) {
    if (!Array.isArray(state.notifications)) state.notifications = [];
    const now = new Date();
    const linkParams = (entry.linkParams && typeof entry.linkParams === "object" && !Array.isArray(entry.linkParams))
      ? { ...entry.linkParams }
      : {};
    const notif = {
      id: createNotifId(),
      type: entry.type || "system",
      title: String(entry.title ?? ""),
      body: String(entry.body ?? ""),
      date: entry.date || formatNotifTimestamp(now),
      createdAt: now.toISOString(),
      linkScreen: entry.linkScreen || "",
      linkParams,
      propId: entry.propId ? String(entry.propId) : "",
      targetId: entry.targetId ? String(entry.targetId) : "",
      isRead: false
    };
    state.notifications.unshift(notif);
    return notif;
  }

  function markNotificationRead(notifId) {
    if (!notifId || !Array.isArray(state.notifications)) return { changed: false, notification: null };
    const notif = state.notifications.find(n => n && n.id === notifId);
    if (!notif) return { changed: false, notification: null };
    if (notif.isRead) return { changed: false, notification: notif };
    notif.isRead = true;
    notify("notification", { action: "read", notifId });
    return { changed: true, notification: notif };
  }

  function toggleNotificationRead(notifId) {
    if (!notifId || !Array.isArray(state.notifications)) return { changed: false, notification: null };
    const notif = state.notifications.find(n => n && n.id === notifId);
    if (!notif) return { changed: false, notification: null };
    notif.isRead = !notif.isRead;
    notify("notification", { action: "toggle", notifId, isRead: notif.isRead });
    return { changed: true, isRead: notif.isRead, notification: notif };
  }

  function markAllNotificationsRead() {
    if (!Array.isArray(state.notifications)) return [];
    const unreadIds = state.notifications.filter(n => n && !n.isRead).map(n => n.id);
    if (unreadIds.length === 0) return [];
    state.notifications.forEach(n => {
      if (n) n.isRead = true;
    });
    notify("notification", { action: "markAll", unreadIds });
    return unreadIds;
  }

  function restoreNotificationsUnread(ids = []) {
    if (!Array.isArray(state.notifications) || !Array.isArray(ids) || ids.length === 0) return 0;
    const idSet = new Set(ids);
    const restoredIds = [];
    state.notifications.forEach(n => {
      if (n && idSet.has(n.id) && n.isRead) {
        n.isRead = false;
        restoredIds.push(n.id);
      }
    });
    if (restoredIds.length > 0) {
      notify("notification", { action: "restoreUnread", restoredIds });
    }
    return restoredIds.length;
  }

  function resetState() {
    state = getInitialState();
    notify('reset');
  }

  // ロール切り替え（各ロールの作業状態・投票・所持クーポン・登録物件を維持）
  function setRole(role) {
    if (!state.users[role]) return;
    state.currentRole = role;
    state.currentUser = state.users[role];
    syncActiveResidentWallet();
    notify('role');
  }

  // 物件取得
  function getProperties() {
    return state.properties;
  }

  function getPropertyById(id) {
    return state.properties.find(p => p.id === id);
  }

  // フィルタリング済み物件一覧
  function getFilteredProperties(overrideFilters) {
    let list = [...state.properties];
    const filters = overrideFilters ? { ...state.filters, ...overrideFilters } : state.filters;
    const { keyword, area, pref, cities, category, categories, rentMin, rentMax, includeMgmtFee, noDeposit, sort } = filters;

    if (keyword && keyword.trim()) {
      const kw = keyword.trim().toLowerCase();
      list = list.filter(p => 
        [p.title, p.address, p.subtitle, p.condition, p.access, p.description].some(value => String(value || '').toLowerCase().includes(kw))
      );
    }

    if (pref && pref !== "all") {
      list = list.filter(p => p.address && p.address.includes(pref));
    }

    if (cities && Array.isArray(cities) && cities.length > 0) {
      list = list.filter(p => cities.some(city => p.address && p.address.includes(city)));
    }



    if (categories && Array.isArray(categories) && categories.length > 0) {
      list = list.filter(p => {
        return p.topDemands && p.topDemands.some(d => {
          const sub = data.SUBCATS[d.subcatId];
          return sub && (categories.includes(sub.categoryId) || categories.includes(sub.id));
        });
      });
    } else if (category && category !== "all") {
      list = list.filter(p => {
        return p.topDemands && p.topDemands.some(d => {
          const sub = data.SUBCATS[d.subcatId];
          return sub && (sub.categoryId === category || sub.id === category);
        });
      });
    }

    if (rentMin != null && rentMin > 0) {
      list = list.filter(p => {
        const effRent = includeMgmtFee ? (p.rent + (Number(p.managementFee) || 0)) : p.rent;
        return effRent >= rentMin;
      });
    }

    if (rentMax != null && rentMax > 0 && rentMax < 50000000) {
      list = list.filter(p => {
        const effRent = includeMgmtFee ? (p.rent + (Number(p.managementFee) || 0)) : p.rent;
        return effRent <= rentMax;
      });
    }

    if (noDeposit) {
      list = list.filter(p => {
        const depStr = String(p.deposit || '').toLowerCase();
        const keyStr = String(p.keyMoney || '').toLowerCase();
        const noDep = depStr.includes('なし') || depStr === '0' || !p.deposit || p.deposit === 0;
        const noKey = keyStr.includes('なし') || keyStr === '0' || !p.keyMoney || p.keyMoney === 0;
        return noDep && noKey;
      });
    }

    // ソート処理（PR枠は最優先ピン留め）
    list.sort((a, b) => {
      if (a.isPr && !b.isPr) return -1;
      if (!a.isPr && b.isPr) return 1;

      if (sort === "score_desc") return b.demandScore - a.demandScore;
      if (sort === "votes_desc") return b.votesCount - a.votesCount;
      if (sort === "rent_asc") return a.rent - b.rent;
      if (sort === "rent_desc") return b.rent - a.rent;
      if (sort === "area_desc") return b.areaSqm - a.areaSqm;
      return 0;
    });

    return list;
  }

  function setFilters(newFilters, options = {}) {
    state.filters = { ...state.filters, ...newFilters };
    notify('filters', options);
  }

  // お気に入り/フォロー切り替え
  function ensureFollowMaps() {
    if (!state.userFollowedProps || typeof state.userFollowedProps !== "object" || Array.isArray(state.userFollowedProps)) {
      state.userFollowedProps = {};
    }
    if (!state.userFollowedMeta || typeof state.userFollowedMeta !== "object" || Array.isArray(state.userFollowedMeta)) {
      state.userFollowedMeta = {};
    }
  }

  function toggleFollowProperty(propId) {
    if (!propId) return { success: false, followed: false };
    ensureFollowMaps();
    if (!Array.isArray(state.currentUser.followedProps)) state.currentUser.followedProps = [];
    const idx = state.currentUser.followedProps.indexOf(propId);
    const isResident = state.currentUser?.role === "resident";
    const accountId = getActiveUserAccountId();
    if (isResident) {
      if (!Array.isArray(state.userFollowedProps[accountId])) {
        state.userFollowedProps[accountId] = [...state.currentUser.followedProps];
      }
      if (!state.userFollowedMeta[accountId] || typeof state.userFollowedMeta[accountId] !== "object" || Array.isArray(state.userFollowedMeta[accountId])) {
        state.userFollowedMeta[accountId] = {};
      }
    }
    let isNowFollowed;
    if (idx !== -1) {
      state.currentUser.followedProps.splice(idx, 1);
      isNowFollowed = false;
      if (isResident) {
        state.userFollowedProps[accountId] = state.userFollowedProps[accountId].filter(id => id !== propId);
        delete state.userFollowedMeta[accountId][propId];
      }
    } else {
      state.currentUser.followedProps.push(propId);
      isNowFollowed = true;
      if (isResident) {
        if (!state.userFollowedProps[accountId].includes(propId)) {
          state.userFollowedProps[accountId].push(propId);
        }
        state.userFollowedMeta[accountId][propId] = { followedAt: new Date().toISOString() };
      }
    }
    notify('follow', { propId, followed: isNowFollowed });
    return { success: true, propId, followed: isNowFollowed };
  }

  function restoreFollowProperty(propId, index = -1, meta = null) {
    if (!propId) return { success: false };
    ensureFollowMaps();
    if (!Array.isArray(state.currentUser.followedProps)) state.currentUser.followedProps = [];
    const isResident = state.currentUser?.role === "resident";
    const accountId = getActiveUserAccountId();
    const followedAt = (meta && typeof meta.followedAt === "string" && meta.followedAt) ? meta.followedAt : new Date().toISOString();

    if (!state.currentUser.followedProps.includes(propId)) {
      const insertAt = (typeof index === "number" && Number.isFinite(index) && index >= 0)
        ? Math.min(index, state.currentUser.followedProps.length)
        : state.currentUser.followedProps.length;
      state.currentUser.followedProps.splice(insertAt, 0, propId);
    }

    if (isResident) {
      if (!Array.isArray(state.userFollowedProps[accountId])) {
        state.userFollowedProps[accountId] = [];
      }
      if (!state.userFollowedProps[accountId].includes(propId)) {
        const insertAt = (typeof index === "number" && Number.isFinite(index) && index >= 0)
          ? Math.min(index, state.userFollowedProps[accountId].length)
          : state.userFollowedProps[accountId].length;
        state.userFollowedProps[accountId].splice(insertAt, 0, propId);
      }
      if (!state.userFollowedMeta[accountId] || typeof state.userFollowedMeta[accountId] !== "object" || Array.isArray(state.userFollowedMeta[accountId])) {
        state.userFollowedMeta[accountId] = {};
      }
      state.userFollowedMeta[accountId][propId] = { followedAt };
    }
    notify('follow', { propId, followed: true, restored: true });
    return { success: true, propId };
  }

  function getFollowedMeta(propId) {
    if (!propId) return null;
    const accountId = getActiveUserAccountId();
    const entry = state.userFollowedMeta?.[accountId]?.[propId];
    return entry && typeof entry === "object" ? { ...entry } : null;
  }

  // 2地点間の概算距離 (km)
  function calcDistanceKm(lat1, lng1, lat2, lng2) {
    if ([lat1, lng1, lat2, lng2].some(v => typeof v !== 'number' || isNaN(v))) return null;
    const rad = Math.PI / 180;
    const dLat = (lat2 - lat1) * rad;
    const dLng = (lng2 - lng1) * rad;
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLng / 2) ** 2;
    return Math.round(6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 100) / 100;
  }

  // 順位投票実行 (S03 / R01)
  // 計算根拠: テーブル設計書 設計補足
  // 明細スコア = rank_weight / (1 + distance_km / distance_scale_km)
  function submitVote(propId, ranks, surveyData) {
    const prop = getPropertyById(propId);
    if (!prop) return { success: false, message: "物件が見つかりません" };

    // 重複業種の除去 & 有効値フィルタ
    const cleanRanks = [];
    const seen = new Set();
    (ranks || []).forEach(r => {
      if (r && !seen.has(r)) {
        seen.add(r);
        cleanRanks.push(r);
      }
    });

    if (cleanRanks.length === 0) {
      return { success: false, message: "第1希望の業種を選択してください" };
    }

    const userLocations = state.currentUser.locations || (data.USERS?.resident?.locations || []);
    const selectedLoc = userLocations.find(l => l.id === surveyData?.locationId) || userLocations[0];
    let distanceKm = state.currentUser.livingDistanceKm || 0.4;
    if (selectedLoc && prop.location) {
      const computed = calcDistanceKm(selectedLoc.lat, selectedLoc.lng, prop.location.lat, prop.location.lng);
      if (computed != null) distanceKm = computed;
    }
    const distanceScale = Number(prop.distanceScaleKm) || 1.5;
    const distanceFactor = 1 / (1 + distanceKm / distanceScale);
    const weights = [1.0, 0.6, 0.3];

    // 同一ユーザーが既に同一物件に投票済みかチェック（二重カウント・スコア無限増殖の防止）
    const curVote = state.currentUser.votedProps?.[propId];
    const isUpdate = Boolean(curVote);

    const rankKeys = ["rank1Votes", "rank2Votes", "rank3Votes"];

    // 既存投票がある場合は過去の加算スコア・票数を減算して再集計
    if (isUpdate && curVote.prevRanks && curVote.prevScoreAdded !== undefined) {
      prop.demandScore = Math.max(0, Math.round((prop.demandScore - curVote.prevScoreAdded) * 10) / 10);
      curVote.prevRanks.forEach((prevSubcat, idx) => {
        const prevWeight = weights[idx] || 0.3;
        const prevFactor = curVote.prevDistanceFactor || distanceFactor;
        const prevSubScore = Math.round(prevWeight * prevFactor * 10) / 10;
        const dem = prop.topDemands.find(d => d.subcatId === prevSubcat);
        if (dem) {
          dem.votes = Math.max(0, dem.votes - 1);
          const rk = rankKeys[idx];
          if (rk) {
            dem[rk] = Math.max(0, (dem[rk] || 0) - 1);
          }
          dem.score = Math.max(0, Math.round((dem.score - prevSubScore) * 10) / 10);
        }
      });
    } else {
      prop.votesCount += 1;
    }

    let addedTotalScore = 0;
    cleanRanks.forEach((subcatId, idx) => {
      const weight = weights[idx] || 0.3;
      const scoreAdded = Math.round(weight * distanceFactor * 10) / 10;
      addedTotalScore += scoreAdded;

      // 物件の需要ランキング集計を更新
      let targetDemand = prop.topDemands.find(d => d.subcatId === subcatId);
      if (!targetDemand) {
        const sub = data.SUBCATS[subcatId];
        targetDemand = {
          subcatId: subcatId,
          votes: 0,
          rank1Votes: 0,
          rank2Votes: 0,
          rank3Votes: 0,
          score: 0,
          label: sub ? sub.name : subcatId
        };
        prop.topDemands.push(targetDemand);
      }
      targetDemand.votes += 1;
      const rk = rankKeys[idx];
      if (rk) {
        targetDemand[rk] = (targetDemand[rk] || 0) + 1;
      }
      targetDemand.score = Math.round((targetDemand.score + scoreAdded) * 10) / 10;
    });

    // 順位の再ソート
    prop.topDemands.sort((a, b) => b.score - a.score);
    prop.demandScore = Math.round((prop.demandScore + addedTotalScore) * 10) / 10;

    // 住民の声を追加（再投票時は前回の同コメントを置換、自由コメントがあれば匿名表記・統一形式で追加）
    const nowLocal = new Date();
    const voteDateStr = `${nowLocal.getFullYear()}-${String(nowLocal.getMonth() + 1).padStart(2, '0')}-${String(nowLocal.getDate()).padStart(2, '0')}`;
    if (isUpdate && curVote.comment && curVote.comment.trim() && Array.isArray(prop.residentVoices)) {
      const oldIdx = prop.residentVoices.findIndex(v =>
        (curVote.voiceId && v.id === curVote.voiceId) ||
        (v.text === curVote.comment.trim() && (v.date === curVote.voiceDate || v.date === "本日"))
      );
      if (oldIdx !== -1) prop.residentVoices.splice(oldIdx, 1);
    }
    let savedVoiceId = "";
    if (surveyData && surveyData.comment && surveyData.comment.trim()) {
      const ageRaw = String(state.currentUser.ageGroup || "").trim();
      const genderRaw = String(state.currentUser.gender || "").trim();
      const demoParts = [];
      if (ageRaw && ageRaw !== "未設定") demoParts.push(ageRaw);
      if (genderRaw && genderRaw !== "回答しない") demoParts.push(genderRaw);
      const anonAuthor = demoParts.length ? `${demoParts.join("・")}（地域住民）` : "地域住民";
      savedVoiceId = `voice-${Date.now()}`;
      prop.residentVoices.unshift({
        id: savedVoiceId,
        author: anonAuthor,
        text: surveyData.comment.trim(),
        date: voteDateStr
      });
    }

    // ユーザー投票履歴を記録（過去の加算値を保持して安全な再投票に対応）
    if (!state.currentUser.votedProps) state.currentUser.votedProps = {};
    state.currentUser.votedProps[propId] = {
      ranks: [...cleanRanks],
      prevRanks: [...cleanRanks],
      prevScoreAdded: addedTotalScore,
      prevDistanceFactor: distanceFactor,
      locationId: selectedLoc ? selectedLoc.id : "loc-home",
      locationLabel: selectedLoc ? selectedLoc.label : "自宅",
      distanceKm: distanceKm,
      date: voteDateStr,
      voiceId: savedVoiceId,
      voiceDate: voteDateStr,
      comment: surveyData?.comment || "",
      frequency: surveyData?.frequency || "",
      timing: surveyData?.timing || ""
    };

    // 投票感謝通知とクーポン発行
    pushNotification({
      type: "vote",
      title: `${prop.title}への投票が反映されました`,
      body: `第1希望「${data.SUBCATS[cleanRanks[0]]?.name || ''}」で投票しました。今後の進捗や開店の動きをお知らせします。`,
      linkScreen: "s02",
      linkParams: { id: prop.id },
      propId: prop.id,
      targetId: prop.id
    });

    notify();
    return { success: true, addedScore: addedTotalScore, newTotalScore: prop.demandScore, isUpdate, distanceKm };
  }

  // 投票取り下げ (R01 / property_votes.withdrawn_at 相当)
  function withdrawVote(propId) {
    const prop = getPropertyById(propId);
    const curVote = state.currentUser.votedProps?.[propId];
    if (!prop || !curVote) return { success: false, message: "取り下げる投票が見つかりません" };

    const weights = [1.0, 0.6, 0.3];
    const rankKeys = ["rank1Votes", "rank2Votes", "rank3Votes"];
    if (curVote.prevScoreAdded !== undefined) {
      prop.demandScore = Math.max(0, Math.round((prop.demandScore - curVote.prevScoreAdded) * 10) / 10);
    }
    (curVote.prevRanks || []).forEach((prevSubcat, idx) => {
      const prevWeight = weights[idx] || 0.3;
      const prevFactor = curVote.prevDistanceFactor || 1;
      const prevSubScore = Math.round(prevWeight * prevFactor * 10) / 10;
      const dem = prop.topDemands.find(d => d.subcatId === prevSubcat);
      if (dem) {
        dem.votes = Math.max(0, dem.votes - 1);
        const rk = rankKeys[idx];
        if (rk) dem[rk] = Math.max(0, (dem[rk] || 0) - 1);
        dem.score = Math.max(0, Math.round((dem.score - prevSubScore) * 10) / 10);
      }
    });
    prop.votesCount = Math.max(0, (prop.votesCount || 1) - 1);
    if (curVote.comment && curVote.comment.trim() && Array.isArray(prop.residentVoices)) {
      const voiceIdx = prop.residentVoices.findIndex(v =>
        (curVote.voiceId && v.id === curVote.voiceId) ||
        (v.text === curVote.comment.trim() && (v.date === curVote.voiceDate || v.date === "本日"))
      );
      if (voiceIdx !== -1) prop.residentVoices.splice(voiceIdx, 1);
    }
    prop.topDemands.sort((a, b) => b.score - a.score);
    delete state.currentUser.votedProps[propId];
    notify();
    return { success: true };
  }

  // 出店応募送信 (S08 / B01)
  function submitApplication(appData) {
    const bizName = appData.businessName || state.currentUser.businessName || state.currentUser.company || "";
    const plannedStoreName = appData.plannedStoreName || "";
    const displayStoreName = plannedStoreName || appData.storeName || bizName || "新規店舗";
    const contractKind = appData.contractKind || "LONG";
    const newApp = {
      id: "app-" + Date.now(),
      propId: appData.propId,
      propTitle: appData.propTitle,
      applicantId: state.currentUser.id,
      applicantName: state.currentUser.name + (bizName ? `（${bizName}）` : ''),
      businessName: bizName,
      plannedStoreName: plannedStoreName,
      genreId: appData.genreId,
      genreName: data.SUBCATS[appData.genreId]?.name || "飲食店",
      storeName: displayStoreName,
      targetRent: Number(appData.targetRent) || 0,
      targetOpenDate: appData.targetOpenDate || appData.requestedStartOn || "",
      message: appData.message || appData.concept || "",
      concept: appData.concept || appData.message || "",
      contractKind: contractKind,
      requestedStartOn: appData.requestedStartOn || appData.targetOpenDate || "",
      requestedEndOn: contractKind === "POPUP" ? (appData.requestedEndOn || "") : "",
      viewingRequestedAt: appData.viewingRequestedAt || "",
      experienceYears: appData.experienceYears || "",
      checks: Array.isArray(appData.checks) ? appData.checks : [],
      ownerReply: "",
      repliedAt: null,
      chatMessages: [],
      status: "submitted",
      statusLabel: "新規応募受付中",
      submittedAt: new Date().toLocaleString("ja-JP"),
      hasDocuments: true
    };

    state.applications.unshift(newApp);

    // 物件ステータスを更新
    const prop = getPropertyById(appData.propId);
    if (prop && (prop.status === "voting" || prop.status === "listed")) {
      prop.status = "reviewing";
      prop.statusLabel = "出店応募あり・審査中";
    }

    // オーナー宛通知
    pushNotification({
      type: "application",
      title: `${prop?.title || "対象物件"}に${displayStoreName}様から出店応募`,
      body: `新しい出店申込が届きました。応募内容・事業計画を確認して審査へ進めてください。`,
      linkScreen: "o10",
      linkParams: { id: newApp.id, propId: newApp.propId || "" },
      propId: newApp.propId || "",
      targetId: newApp.id
    });

    notify();
    return newApp;
  }

  // 応募ステータス・返信更新 (O03)
  function updateApplicationStatus(appId, newStatus, ownerReply) {
    const app = state.applications.find(a => a.id === appId);
    if (!app) return null;
    app.status = newStatus;
    if (ownerReply !== undefined) {
      app.ownerReply = ownerReply;
      app.repliedAt = new Date().toLocaleString("ja-JP");
    }

    if (newStatus === "consulting" || newStatus === "interviewing") {
      app.status = "consulting";
      app.statusLabel = "面談・相談中";
    } else if (newStatus === "approved") {
      app.statusLabel = "出店合意（契約調整へ）";
    } else if (newStatus === "contracted") {
      app.statusLabel = "契約成立・引渡し完了";
      const prop = getPropertyById(app.propId);
      if (prop) {
        prop.status = "preparing";
        prop.listingStatus = "CONTRACTED";
        prop.statusLabel = "出店決定・開店準備中";
        if (app.storeName) prop.contractedStoreName = app.storeName;
      }
    } else if (newStatus === "rejected") {
      app.statusLabel = "見送り";
    } else if (newStatus === "withdrawn") {
      app.statusLabel = "応募辞退";
    }

    if (["consulting", "interviewing", "approved", "contracted", "rejected"].includes(newStatus)) {
      pushNotification({
        type: "application",
        title: `${app.propTitle || "対象物件"}（${app.storeName}）が「${app.statusLabel}」に更新`,
        body: `出店応募のステータスが「${app.statusLabel}」へ変更されました。詳細画面で最新状況を確認できます。`,
        linkScreen: "o10",
        linkParams: { id: app.id, propId: app.propId || "" },
        propId: app.propId || "",
        targetId: app.id
      });
    }

    notify();
    return app;
  }

  // 応募チャットメッセージ送信 (O10)
  function addApplicationMessage(appId, text, senderRole = "owner") {
    const app = state.applications.find(a => a.id === appId);
    const trimmed = String(text || "").trim();
    if (!app || !trimmed) return null;
    if (!Array.isArray(app.chatMessages)) {
      app.chatMessages = [];
      if (app.ownerReply && String(app.ownerReply).trim()) {
        app.chatMessages.push({
          id: "msg-legacy-" + Date.now(),
          senderRole: "owner",
          senderName: state.currentUser?.name || "物件オーナー",
          text: String(app.ownerReply).trim(),
          sentAt: app.repliedAt || ""
        });
      }
    }
    const nowText = new Date().toLocaleString("ja-JP");
    const msg = {
      id: "msg-" + Date.now(),
      senderRole,
      senderName: state.currentUser?.name || (senderRole === "owner" ? "物件オーナー" : "出店事業主"),
      text: trimmed,
      sentAt: nowText
    };
    app.chatMessages.push(msg);
    if (senderRole === "owner") {
      app.ownerReply = trimmed;
      app.repliedAt = nowText;
    }
    notify();
    return msg;
  }

  // 応募要件チェック確認更新 (O03 / application_checks 準拠)
  function updateApplicationCheck(appId, qualificationId, ownerCheckStatus, checkNote) {
    const app = state.applications.find(a => a.id === appId);
    if (!app || !Array.isArray(app.checks)) return null;
    const chk = app.checks.find(c => c.qualificationId === qualificationId);
    if (!chk) return null;
    chk.ownerCheckStatus = ownerCheckStatus;
    if (checkNote !== undefined) chk.checkNote = checkNote;
    notify();
    return chk;
  }

  // =========================================================================
  // 事業主オファー管理 (S13 / offers テーブル準拠)
  // =========================================================================
  const OFFER_STATUS_LABELS = {
    DRAFT: "下書き",
    SENT: "送信済み（回答待ち）",
    ACCEPTED: "承諾済み",
    DECLINED: "辞退"
  };

  function getOffers() {
    return Array.isArray(state.offers) ? state.offers : [];
  }

  function getOfferById(id) {
    return getOffers().find(o => o.id === id);
  }

  function saveOffer(offerData) {
    if (!Array.isArray(state.offers)) state.offers = [];
    const prop = getPropertyById(offerData.propId);
    const bizList = data.OFFER_CANDIDATE_BUSINESSES || [];
    const requestedBizId = String(offerData.businessUserId || "").trim();
    const creationKind = offerData.creationKind === "AUTO" ? "AUTO" : "MANUAL";
    const isUnassignedAuto = creationKind === "AUTO" && !requestedBizId;
    const biz = requestedBizId ? (bizList.find(b => b.id === requestedBizId) || null) : null;
    const nowText = new Date().toLocaleString("ja-JP");
    const requestedStatus = ["DRAFT", "SENT", "ACCEPTED", "DECLINED"].includes(offerData.offerStatus)
      ? offerData.offerStatus
      : "SENT";
    const status = isUnassignedAuto ? "DRAFT" : requestedStatus;
    const isAutoRegistered = creationKind === "AUTO" && Boolean(offerData.isAutoRegistered);
    const resolvedStatusLabel = isUnassignedAuto
      ? (isAutoRegistered ? "自動候補（登録済み・未送信）" : "下書き（自動候補）")
      : (OFFER_STATUS_LABELS[status] || status);

    const existing = offerData.id ? getOfferById(offerData.id) : null;
    if (existing) {
      existing.propId = offerData.propId || existing.propId;
      existing.propTitle = prop ? prop.title : (offerData.propTitle || existing.propTitle);
      if (isUnassignedAuto) {
        existing.businessUserId = "";
        existing.businessName = "条件一致事業主（自動候補）";
        existing.businessRepName = "";
      } else {
        existing.businessUserId = requestedBizId || existing.businessUserId;
        existing.businessName = biz ? biz.businessName : (offerData.businessName || existing.businessName);
        existing.businessRepName = biz ? biz.name : (offerData.businessRepName || existing.businessRepName);
      }
      existing.creationKind = creationKind;
      existing.isAutoRegistered = isAutoRegistered;
      existing.autoTargetSummary = String(offerData.autoTargetSummary ?? existing.autoTargetSummary ?? "").trim();
      existing.incentives = Array.isArray(offerData.incentives) ? [...offerData.incentives] : (existing.incentives || []);
      existing.message = String(offerData.message || "").trim();
      existing.offerStatus = status;
      existing.statusLabel = resolvedStatusLabel;
      if (status === "SENT" && !existing.sentAt) {
        existing.sentAt = nowText;
      }
      existing.updatedAt = nowText;

      if (status === "SENT") {
        pushNotification({
          type: "offer",
          title: `${existing.propTitle}のオーナーから出店オファーが届きました`,
          body: `${existing.businessName}様へ個別オファーが送信されました。条件を確認して応募へ進めます。`,
          linkScreen: "b02",
          linkParams: { tab: "offers", offerId: existing.id },
          propId: existing.propId || "",
          targetId: existing.id
        });
      }
      notify();
      return existing;
    }

    const newOffer = {
      id: "offer-" + Date.now(),
      propId: offerData.propId || "",
      propTitle: prop ? prop.title : (offerData.propTitle || ""),
      ownerUserId: state.users?.owner?.id || "usr-owner-01",
      ownerName: state.users?.owner?.name || "物件オーナー",
      businessUserId: isUnassignedAuto ? "" : (requestedBizId || "usr-biz-01"),
      businessName: isUnassignedAuto
        ? "条件一致事業主（自動候補）"
        : (biz ? biz.businessName : (offerData.businessName || "出店事業主")),
      businessRepName: isUnassignedAuto ? "" : (biz ? biz.name : (offerData.businessRepName || "")),
      creationKind,
      isAutoRegistered,
      autoTargetSummary: String(offerData.autoTargetSummary || "").trim(),
      incentives: Array.isArray(offerData.incentives) ? [...offerData.incentives] : [],
      message: String(offerData.message || "").trim(),
      offerStatus: status,
      statusLabel: resolvedStatusLabel,
      sentAt: status === "SENT" ? nowText : null,
      respondedAt: null,
      responseNote: "",
      createdAt: nowText,
      updatedAt: nowText
    };

    state.offers.unshift(newOffer);
    if (status === "SENT") {
      pushNotification({
        type: "offer",
        title: `${newOffer.propTitle}のオーナーから出店オファーが届きました`,
        body: `${newOffer.businessName}様へ個別オファーが送信されました。条件を確認して応募へ進めます。`,
        linkScreen: "b02",
        linkParams: { tab: "offers", offerId: newOffer.id },
        propId: newOffer.propId || "",
        targetId: newOffer.id
      });
    }
    notify();
    return newOffer;
  }

  function updateOfferStatus(offerId, nextStatus, responseNote = "") {
    const offer = getOfferById(offerId);
    if (!offer) return null;
    if (!["DRAFT", "SENT", "ACCEPTED", "DECLINED"].includes(nextStatus)) return null;
    if (nextStatus === "SENT" && offer.creationKind === "AUTO" && !offer.businessUserId) return null;
    const nowText = new Date().toLocaleString("ja-JP");
    offer.offerStatus = nextStatus;
    offer.statusLabel = OFFER_STATUS_LABELS[nextStatus] || nextStatus;
    offer.updatedAt = nowText;
    if (nextStatus === "SENT") {
      offer.sentAt = nowText;
      pushNotification({
        type: "offer",
        title: `${offer.propTitle}のオーナーから出店オファーが届きました`,
        body: `${offer.businessName}様へ個別オファーが送信されました。条件を確認して応募へ進めます。`,
        linkScreen: "b02",
        linkParams: { tab: "offers", offerId: offer.id },
        propId: offer.propId || "",
        targetId: offer.id
      });
    } else if (nextStatus === "ACCEPTED" || nextStatus === "DECLINED") {
      offer.respondedAt = nowText;
      if (responseNote) offer.responseNote = String(responseNote).trim();
      pushNotification({
        type: "offer",
        title: nextStatus === "ACCEPTED"
          ? `${offer.propTitle}へのオファーを${offer.businessName}様が承諾`
          : `${offer.propTitle}へのオファーを${offer.businessName}様が辞退`,
        body: `オファー回答が「${offer.statusLabel}」に更新されました。オファー履歴画面から内容を確認できます。`,
        linkScreen: "s13",
        linkParams: { propId: offer.propId || "", offerId: offer.id },
        propId: offer.propId || "",
        targetId: offer.id
      });
    }
    notify();
    return offer;
  }

  // =========================================================================
  // 契約成立・物件引渡し記録 (S14 / tenancies テーブル準拠)
  // =========================================================================
  const TENANCY_STATUS_LABELS = {
    CONTRACTED: "契約成立（引渡し確認待ち）",
    HANDED_OVER: "引渡し完了・開店準備中",
    OPEN: "営業中・オープン済み",
    CLOSED: "営業終了",
    CANCELLED: "契約キャンセル"
  };

  function getTenancies() {
    return Array.isArray(state.tenancies) ? state.tenancies : [];
  }

  function getTenancyById(id) {
    return getTenancies().find(t => t.id === id);
  }

  function getTenancyByApplicationId(appId) {
    return getTenancies().find(t => t.applicationId === appId);
  }

  function getTenancyByPropertyId(propId) {
    return getTenancies().find(t => t.propId === propId && t.tenancyStatus !== "CANCELLED");
  }

  function saveTenancy(tenancyData) {
    if (!Array.isArray(state.tenancies)) state.tenancies = [];
    const app = tenancyData.applicationId ? getApplicationById(tenancyData.applicationId) : null;
    const propId = tenancyData.propId || app?.propId || "";
    const prop = getPropertyById(propId);
    const startOn = String(tenancyData.contractStartOn || "").trim();
    const endOn = String(tenancyData.contractEndOn || "").trim();
    if (startOn && endOn && endOn < startOn) {
      return { success: false, message: "契約終了日は契約開始日以降の日付を指定してください。" };
    }

    const nowText = new Date().toLocaleString("ja-JP");
    const storeName = String(tenancyData.storeName || app?.storeName || "").trim() || "新規出店店舗";
    let record = tenancyData.id
      ? getTenancyById(tenancyData.id)
      : (tenancyData.applicationId ? getTenancyByApplicationId(tenancyData.applicationId) : null);

    if (record) {
      record.storeName = storeName;
      record.contractKind = tenancyData.contractKind || record.contractKind || app?.contractKind || "LONG";
      record.contractStartOn = startOn || record.contractStartOn;
      record.contractEndOn = endOn || record.contractEndOn;
      record.agreedRent = Number(tenancyData.agreedRent ?? record.agreedRent ?? prop?.rent ?? 0);
      record.contractTerm = String(tenancyData.contractTerm || record.contractTerm || "").trim();
      record.confirmedDate = String(tenancyData.confirmedDate || record.confirmedDate || new Date().toISOString().slice(0, 10));
      record.checklist = Array.isArray(tenancyData.checklist) ? [...tenancyData.checklist] : (record.checklist || []);
      record.handoverNotes = String(tenancyData.handoverNotes ?? record.handoverNotes ?? "").trim();
      record.updatedAt = nowText;
    } else {
      record = {
        id: "ten-" + Date.now(),
        applicationId: tenancyData.applicationId || "",
        propId: propId,
        propTitle: prop ? prop.title : (app?.propTitle || ""),
        businessUserId: app?.applicantId || state.users?.business?.id || "usr-biz-01",
        applicantName: app?.applicantName || state.users?.business?.name || "",
        genreId: app?.genreId || "",
        genreName: app?.genreName || "",
        storeName,
        contractKind: tenancyData.contractKind || app?.contractKind || "LONG",
        contractStartOn: startOn,
        contractEndOn: endOn,
        agreedRent: Number(tenancyData.agreedRent ?? app?.targetRent ?? prop?.rent ?? 0),
        contractTerm: String(tenancyData.contractTerm || "").trim(),
        tenancyStatus: "CONTRACTED",
        statusLabel: TENANCY_STATUS_LABELS.CONTRACTED,
        confirmedDate: String(tenancyData.confirmedDate || new Date().toISOString().slice(0, 10)),
        confirmedAt: nowText,
        ownerHandoverAt: null,
        businessHandoverAt: null,
        openedOn: null,
        checklist: Array.isArray(tenancyData.checklist) ? [...tenancyData.checklist] : [],
        handoverNotes: String(tenancyData.handoverNotes || "").trim(),
        createdAt: nowText,
        updatedAt: nowText
      };
      state.tenancies.unshift(record);
    }

    if (app) {
      app.storeName = storeName;
      if (record.agreedRent > 0) app.targetRent = record.agreedRent;
      if (app.status === "submitted" || app.status === "consulting") {
        app.status = "approved";
        app.statusLabel = "出店合意（契約調整へ）";
      }
    }

    if (prop && prop.status !== "opened" && prop.status !== "preparing") {
      prop.status = "agreed";
      prop.statusLabel = "契約成立・引渡し手続き中";
      prop.contractedStoreName = storeName;
    }

    pushNotification({
      type: "contract",
      title: `${record.propTitle}（${storeName}）の契約情報を記録`,
      body: "契約記録が保存されました。オーナー・事業主双方で物件引渡し確認を完了してください。",
      linkScreen: "s14",
      linkParams: { id: record.applicationId || "", propId: record.propId || "" },
      propId: record.propId || "",
      targetId: record.applicationId || record.id
    });

    notify();
    return { success: true, tenancy: record };
  }

  function confirmTenancyHandover(tenancyId, actorRole = "owner") {
    const record = getTenancyById(tenancyId);
    if (!record) return { success: false, message: "契約記録が見つかりません。" };
    const nowText = new Date().toLocaleString("ja-JP");
    if (actorRole === "business") {
      record.businessHandoverAt = nowText;
    } else {
      record.ownerHandoverAt = nowText;
    }
    record.updatedAt = nowText;

    const bothConfirmed = Boolean(record.ownerHandoverAt && record.businessHandoverAt);
    if (bothConfirmed && record.tenancyStatus === "CONTRACTED") {
      record.tenancyStatus = "HANDED_OVER";
      record.statusLabel = TENANCY_STATUS_LABELS.HANDED_OVER;

      const app = record.applicationId ? getApplicationById(record.applicationId) : null;
      if (app) {
        app.status = "contracted";
        app.statusLabel = "契約成立・引渡し完了";
      }
      const prop = getPropertyById(record.propId);
      if (prop) {
        prop.status = "preparing";
        prop.listingStatus = "CONTRACTED";
        prop.statusLabel = "出店決定・開店準備中";
        prop.contractedStoreName = record.storeName;
      }
      pushNotification({
        type: "progress",
        title: `${record.propTitle}で『${record.storeName}』の引渡しが完了`,
        body: "オーナー・事業主双方の引渡し確認が完了し、開店準備へ進みます。事業主は出店計画を作成・公開できます。",
        linkScreen: "s15",
        linkParams: { propId: record.propId || "", appId: record.applicationId || "" },
        propId: record.propId || "",
        targetId: record.propId || record.id
      });
    } else {
      pushNotification({
        type: "contract",
        title: actorRole === "business"
          ? `${record.propTitle}の物件受領を${record.storeName}様が確認`
          : `${record.propTitle}の引渡しをオーナーが確認`,
        body: "相手側の確認が完了すると引渡し完了となり、出店計画の公開へ進めます。",
        linkScreen: "s14",
        linkParams: { id: record.applicationId || "", propId: record.propId || "" },
        propId: record.propId || "",
        targetId: record.applicationId || record.id
      });
    }

    notify();
    return { success: true, tenancy: record, bothConfirmed };
  }

  function updateTenancyChecklist(tenancyId, checklist = []) {
    const record = getTenancyById(tenancyId);
    if (!record) return { success: false, message: "契約記録が見つかりません。" };
    record.checklist = Array.isArray(checklist) ? [...checklist] : [];
    record.updatedAt = new Date().toLocaleString("ja-JP");
    notify();
    return { success: true, tenancy: record };
  }

  // =========================================================================
  // 出店計画・お知らせ管理 (S15 / S05 / opening_plans テーブル準拠)
  // =========================================================================
  const PROGRESS_STATUS_LABELS = {
    PREPARING: "開店準備中",
    CONSTRUCTION: "内装・設備工事中",
    DATE_FIXED: "オープン日決定",
    OPENED: "開店・営業中"
  };

  const PUBLICATION_STATUS_LABELS = {
    DRAFT: "下書き（非公開）",
    PUBLISHED: "住民に公開中",
    ARCHIVED: "アーカイブ"
  };

  function getOpeningPlans(propId) {
    const all = Array.isArray(state.openingPlans) ? state.openingPlans : [];
    return propId ? all.filter(p => p.propId === propId) : all;
  }

  function getOpeningPlanById(planId) {
    return getOpeningPlans().find(p => p.id === planId);
  }

  function syncPropertyStorePlan(propId) {
    const prop = getPropertyById(propId);
    if (!prop) return;
    const published = getOpeningPlans(propId).filter(p => p.publicationStatus === "PUBLISHED");
    const latest = published[0] || null;
    const profile = prop.storeProfile || null;
    const tenancy = getTenancyByPropertyId(propId);
    const app = (state.applications || []).find(a => a.propId === propId && a.status !== "rejected" && a.status !== "withdrawn");

    if (profile || latest) {
      const effectiveProg = profile?.progressStatus || latest?.progressStatus || "PREPARING";
      const effectiveOpenDate = profile ? (profile.openDate || "") : (latest?.plannedOpenOn || "");
      const effectiveStoreName = profile?.storeName || app?.plannedStoreName || latest?.storeName || prop.contractedStoreName || tenancy?.storeName || "";
      const effectiveConcept = profile && profile.concept !== undefined
        ? profile.concept
        : (prop.storePlan?.concept || app?.concept || app?.message || "");
      const isOpen = effectiveProg === "OPENED";
      prop.status = isOpen ? "opened" : "preparing";
      prop.listingStatus = "CONTRACTED";
      if (effectiveStoreName) {
        prop.contractedStoreName = effectiveStoreName;
      }
      prop.statusLabel = isOpen
        ? "営業中"
        : (effectiveOpenDate
          ? `${PROGRESS_STATUS_LABELS[effectiveProg] || "開店準備中"}（${effectiveOpenDate} OPEN予定）`
          : (PROGRESS_STATUS_LABELS[effectiveProg] || "開店準備中"));
      prop.storePlan = {
        planId: latest?.id || "",
        storeName: effectiveStoreName,
        operatorName: profile?.operatorName || latest?.operatorName || state.users?.business?.name || "",
        progressStatus: effectiveProg,
        progressLabel: PROGRESS_STATUS_LABELS[effectiveProg] || effectiveProg,
        title: latest?.title || "",
        concept: effectiveConcept,
        openDate: effectiveOpenDate,
        message: latest?.body || "",
        publishedAt: latest?.publishedAt || "",
        updatedAt: profile?.updatedAt || latest?.updatedAt || "",
        photos: Array.isArray(latest?.photos) ? latest.photos : []
      };
      if (tenancy) {
        if (effectiveStoreName) tenancy.storeName = effectiveStoreName;
        if (isOpen) {
          tenancy.tenancyStatus = "OPEN";
          tenancy.statusLabel = TENANCY_STATUS_LABELS.OPEN;
          tenancy.openedOn = effectiveOpenDate || tenancy.openedOn || new Date().toISOString().slice(0, 10);
        } else if (tenancy.tenancyStatus === "OPEN") {
          tenancy.tenancyStatus = "HANDED_OVER";
          tenancy.statusLabel = TENANCY_STATUS_LABELS.HANDED_OVER;
        }
      }
    } else if (tenancy) {
      prop.storePlan = null;
      if (tenancy.tenancyStatus === "HANDED_OVER" || tenancy.tenancyStatus === "OPEN") {
        prop.status = "preparing";
        prop.statusLabel = "出店決定・開店準備中";
      }
    } else {
      prop.storePlan = null;
    }
  }

  function saveOpeningProfile(profileData) {
    const prop = getPropertyById(profileData?.propId);
    if (!prop) return { success: false, message: "対象物件が見つかりません。" };

    const storeName = String(profileData.storeName || "").trim();
    if (!storeName) return { success: false, message: "店舗名・屋号を入力してください。" };

    const concept = String(profileData.concept ?? "").trim();
    const progressStatus = ["PREPARING", "CONSTRUCTION", "DATE_FIXED", "OPENED"].includes(profileData.progressStatus)
      ? profileData.progressStatus
      : "PREPARING";
    const openDate = String(profileData.plannedOpenOn ?? profileData.openDate ?? "").trim();

    if (progressStatus === "OPENED" && !openDate) {
      return { success: false, message: "「開店・営業中」として保存する場合は実開店日を入力してください。" };
    }

    const prevProg = prop.storeProfile?.progressStatus || prop.storePlan?.progressStatus || "";
    const nowText = new Date().toLocaleString("ja-JP");
    prop.storeProfile = {
      storeName,
      concept,
      progressStatus,
      progressLabel: PROGRESS_STATUS_LABELS[progressStatus] || progressStatus,
      openDate,
      operatorName: state.currentUser?.name || state.users?.business?.name || "出店事業主",
      updatedAt: nowText
    };

    syncPropertyStorePlan(prop.id);

    if (progressStatus === "OPENED" && prevProg !== "OPENED") {
      pushNotification({
        type: "progress",
        title: `${prop.title}で『${storeName}』が開店しました`,
        body: `『${storeName}』が営業を開始しました（開店日：${openDate}）。開店のようすページで詳細を確認できます。`,
        linkScreen: "s05",
        linkParams: { id: prop.id },
        propId: prop.id,
        targetId: prop.id
      });
    }

    notify();
    return { success: true, storeProfile: prop.storeProfile };
  }

  function saveOpeningPlan(planData) {
    if (!Array.isArray(state.openingPlans)) state.openingPlans = [];
    const prop = getPropertyById(planData.propId);
    if (!prop) return { success: false, message: "対象物件が見つかりません。" };

    const tenancy = getTenancyByPropertyId(prop.id);
    const nowText = new Date().toLocaleString("ja-JP");
    let record = planData.id ? getOpeningPlanById(planData.id) : null;
    const wasPublished = Boolean(record && record.publicationStatus === "PUBLISHED");

    const progressSource = planData.progressStatus !== undefined
      ? planData.progressStatus
      : (record ? record.progressStatus : (prop.storeProfile?.progressStatus || "PREPARING"));
    const progressStatus = ["PREPARING", "CONSTRUCTION", "DATE_FIXED", "OPENED"].includes(progressSource)
      ? progressSource
      : "PREPARING";
    const publicationStatus = ["DRAFT", "PUBLISHED", "ARCHIVED"].includes(planData.publicationStatus)
      ? planData.publicationStatus
      : "PUBLISHED";
    const plannedOpenOn = (planData.plannedOpenOn !== undefined || planData.openDate !== undefined)
      ? String(planData.plannedOpenOn ?? planData.openDate ?? "").trim()
      : (record ? String(record.plannedOpenOn || "") : String(prop.storeProfile?.openDate || ""));

    if (!record && progressStatus === "OPENED" && publicationStatus === "PUBLISHED" && !plannedOpenOn) {
      return { success: false, message: "「開店・営業中」として公開する場合は実開店日を入力してください。" };
    }

    const storeName = planData.storeName !== undefined
      ? String(planData.storeName || "").trim()
      : (record ? String(record.storeName || "") : String(prop.storeProfile?.storeName || tenancy?.storeName || prop.contractedStoreName || "").trim());
    const resolvedStoreName = storeName || tenancy?.storeName || prop.contractedStoreName || prop.title;
    const title = String(planData.title || `${resolvedStoreName} 開店準備のお知らせ`).trim();
    const body = String(planData.body || planData.message || "").trim();
    const photos = Array.isArray(planData.photos) ? planData.photos.filter(ph => ph && ph.url) : [];

    if (record) {
      record.propId = prop.id;
      record.propTitle = prop.title;
      record.tenancyId = tenancy ? tenancy.id : (record.tenancyId || "");
      record.storeName = resolvedStoreName;
      record.title = title;
      record.body = body;
      record.plannedOpenOn = plannedOpenOn;
      record.progressStatus = progressStatus;
      record.progressLabel = PROGRESS_STATUS_LABELS[progressStatus] || progressStatus;
      record.publicationStatus = publicationStatus;
      record.publicationLabel = PUBLICATION_STATUS_LABELS[publicationStatus] || publicationStatus;
      record.photos = photos;
      if (publicationStatus === "PUBLISHED" && !record.publishedAt) {
        record.publishedAt = nowText;
      }
      record.updatedAt = nowText;
    } else {
      record = {
        id: "plan-" + Date.now(),
        tenancyId: tenancy ? tenancy.id : "",
        propId: prop.id,
        propTitle: prop.title,
        storeName: resolvedStoreName,
        operatorName: state.currentUser?.name || state.users?.business?.name || "出店事業主",
        title,
        body,
        plannedOpenOn,
        progressStatus,
        progressLabel: PROGRESS_STATUS_LABELS[progressStatus] || progressStatus,
        publicationStatus,
        publicationLabel: PUBLICATION_STATUS_LABELS[publicationStatus] || publicationStatus,
        photos,
        publishedAt: publicationStatus === "PUBLISHED" ? nowText : null,
        createdAt: nowText,
        updatedAt: nowText
      };
      state.openingPlans.unshift(record);
    }

    syncPropertyStorePlan(prop.id);

    if (publicationStatus === "PUBLISHED" && !wasPublished) {
      pushNotification({
        type: "progress",
        title: `『${resolvedStoreName}』の開店レポートが更新されました`,
        body: `「${title}」（${record.progressLabel}${plannedOpenOn ? `・${plannedOpenOn} 予定` : ""}）。開店のようすページで最新情報をご覧いただけます。`,
        linkScreen: "s05",
        linkParams: { id: prop.id },
        propId: prop.id,
        targetId: record.id
      });
    }

    notify();
    return { success: true, plan: record };
  }

  function updateOpeningPlanPublication(planId, nextPubStatus) {
    const plan = getOpeningPlanById(planId);
    if (!plan || !["DRAFT", "PUBLISHED", "ARCHIVED"].includes(nextPubStatus)) return null;
    const nowText = new Date().toLocaleString("ja-JP");
    plan.publicationStatus = nextPubStatus;
    plan.publicationLabel = PUBLICATION_STATUS_LABELS[nextPubStatus] || nextPubStatus;
    plan.updatedAt = nowText;
    if (nextPubStatus === "PUBLISHED") {
      plan.publishedAt = nowText;
      pushNotification({
        type: "progress",
        title: `『${plan.storeName}』の開店レポートが公開されました`,
        body: `「${plan.title}」（${plan.progressLabel}）が公開されました。開店のようすページで最新情報をご覧いただけます。`,
        linkScreen: "s05",
        linkParams: { id: plan.propId || "" },
        propId: plan.propId || "",
        targetId: plan.id
      });
    }
    syncPropertyStorePlan(plan.propId);
    notify();
    return plan;
  }

  // 出店計画公開 (S15 旧互換)
  function publishStorePlan(planData) {
    return saveOpeningPlan({
      propId: planData.propId,
      storeName: planData.storeName,
      title: planData.title || `${planData.storeName} 開店計画のお知らせ`,
      body: planData.message || planData.concept || "",
      plannedOpenOn: planData.openDate || planData.plannedOpenOn || "",
      progressStatus: planData.isOpenNow ? "OPENED" : (planData.progressStatus || "PREPARING"),
      publicationStatus: "PUBLISHED"
    });
  }

  // =========================================================================
  // 来店アンケート管理・回答・集計 (surveys 5テーブル制約準拠)
  // =========================================================================
  function toSurveyStatus(raw) {
    const upper = String(raw?.surveyStatus || "").toUpperCase();
    if (upper === "DRAFT" || upper === "OPEN" || upper === "CLOSED") return upper;
    const legacy = String(raw?.status || "").toLowerCase();
    if (legacy === "published" || legacy === "open") return "OPEN";
    if (legacy === "closed") return "CLOSED";
    return "DRAFT";
  }

  function toLegacySurveyStatus(surveyStatus) {
    if (surveyStatus === "OPEN") return "published";
    if (surveyStatus === "CLOSED") return "closed";
    return "draft";
  }

  function normalizeSurveyRecord(raw) {
    if (!raw || typeof raw !== "object") return raw;
    const surveyKind = raw.surveyKind === "TEMPLATE" ? "TEMPLATE" : "POST_VISIT";
    const surveyStatus = surveyKind === "TEMPLATE" ? "DRAFT" : toSurveyStatus(raw);
    const questions = Array.isArray(raw.questions)
      ? raw.questions
          .filter(q => q && q.id !== "q1" && q.type !== "rating")
          .slice(0, 9)
          .map((q, idx) => {
            const kind = (q.answerKind === "TEXT" || q.type === "text") ? "TEXT" : "SINGLE";
            const options = kind === "SINGLE" && Array.isArray(q.options)
              ? q.options
                  .map((opt, oIdx) => ({
                    id: String(opt?.id || `opt-${idx + 2}-${oIdx + 1}`),
                    optionText: String(opt?.optionText ?? opt?.text ?? opt ?? "").trim()
                  }))
                  .filter(opt => opt.optionText)
                  .slice(0, 8)
                  .map((opt, oIdx) => ({
                    ...opt,
                    displayOrder: oIdx + 1
                  }))
              : [];
            return {
              id: String(q.id || `q-${idx + 2}`),
              questionNo: idx + 2,
              questionText: String(q.questionText ?? q.text ?? "").trim(),
              text: String(q.questionText ?? q.text ?? "").trim(),
              answerKind: kind,
              isRequired: kind === "TEXT" ? false : Boolean(q.isRequired ?? q.required),
              options
            };
          })
      : [];
    const responses = Array.isArray(raw.responses) ? raw.responses : [];
    const count = responses.length;
    const ratingAvg = count > 0
      ? Math.round((responses.reduce((sum, r) => sum + (Number(r.rating) || 0), 0) / count) * 10) / 10
      : 0;
    const title = String(raw.title ?? raw.surveyTitle ?? "").trim();
    const endsAt = raw.endsAt || null;
    let startsAt = raw.startsAt || null;
    if ((surveyStatus === "OPEN" || surveyStatus === "CLOSED") && !startsAt) {
      startsAt = raw.createdAt || raw.updatedAt || new Date().toISOString();
      if (endsAt) {
        const endMs = Date.parse(endsAt);
        const startMs = Date.parse(startsAt);
        if (Number.isFinite(endMs) && (!Number.isFinite(startMs) || startMs >= endMs)) {
          startsAt = new Date(endMs - 1000).toISOString();
        }
      }
    }
    let qrToken = raw.qrToken || null;
    let qrTokenHash = raw.qrTokenHash || null;
    if (surveyStatus === "OPEN") {
      if (!qrToken) qrToken = generateHexToken(16);
      if (!qrTokenHash) qrTokenHash = generateHexToken(32);
    } else if (qrToken && !qrTokenHash) {
      qrTokenHash = generateHexToken(32);
    }
    return {
      ...raw,
      tenancyId: surveyKind === "POST_VISIT" ? (raw.tenancyId || (raw.propId ? `ten-virtual-${raw.propId}` : "ten-virtual-default")) : null,
      industryTypeId: surveyKind === "TEMPLATE" ? (raw.industryTypeId || null) : null,
      title,
      surveyTitle: title,
      description: String(raw.description ?? "").trim(),
      surveyKind,
      sourceTemplateId: raw.sourceTemplateId || null,
      surveyStatus,
      status: toLegacySurveyStatus(surveyStatus),
      statusLabel: SURVEY_STATUS_LABELS[surveyStatus],
      qrToken,
      qrTokenHash,
      startsAt,
      endsAt,
      rewardCouponId: raw.rewardCouponId || null,
      questions,
      responses,
      responseCount: count,
      ratingAvg
    };
  }

  function generateHexToken(byteLen) {
    const bytes = new Uint8Array(byteLen);
    if (typeof crypto !== "undefined" && crypto.getRandomValues) {
      crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < byteLen; i += 1) {
        bytes[i] = Math.floor(Math.random() * 256);
      }
    }
    return Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("");
  }

  function validateSurveyPayload(payload) {
    const src = payload || {};
    const surveyKind = src.surveyKind === "TEMPLATE" ? "TEMPLATE" : "POST_VISIT";
    const tenancyId = src.tenancyId ? String(src.tenancyId).trim() : null;
    const industryTypeId = src.industryTypeId ? String(src.industryTypeId).trim() : null;

    if (surveyKind === "POST_VISIT" && !tenancyId) {
      return { valid: false, message: "対象店舗（出店情報）を選択してください。" };
    }
    if (surveyKind === "TEMPLATE" && !industryTypeId) {
      return { valid: false, message: "テンプレートの業種小分類が指定されていません。" };
    }

    const title = String(src.title ?? src.surveyTitle ?? "").trim();
    if (!title) {
      return { valid: false, message: "アンケートタイトルを入力してください。" };
    }
    if (title.length > 200) {
      return { valid: false, message: "アンケートタイトルは200文字以内で入力してください。" };
    }

    const description = String(src.description ?? "").trim();
    if (description.length > 500) {
      return { valid: false, message: "案内文は500文字以内で入力してください。" };
    }

    const rawQuestions = Array.isArray(src.questions) ? src.questions : [];
    if (rawQuestions.length > 9) {
      return { valid: false, message: "独自設問は満足度（Q1）を除き最大9問まで設定できます。" };
    }

    const normalizedQuestions = [];
    for (let i = 0; i < rawQuestions.length; i += 1) {
      const q = rawQuestions[i] || {};
      const qNo = i + 2;
      const questionText = String(q.questionText ?? q.text ?? "").trim();
      if (!questionText) {
        return { valid: false, message: `Q${qNo}の質問文を入力してください。` };
      }
      if (questionText.length > 300) {
        return { valid: false, message: `Q${qNo}の質問文は300文字以内で入力してください。` };
      }
      const answerKind = q.answerKind === "TEXT" ? "TEXT" : (q.answerKind === "SINGLE" ? "SINGLE" : "");
      if (!answerKind) {
        return { valid: false, message: `Q${qNo}の回答形式が不正です。` };
      }
      const isRequired = answerKind === "TEXT" ? false : Boolean(q.isRequired);

      let normalizedOptions = [];
      if (answerKind === "SINGLE") {
        const rawOpts = Array.isArray(q.options) ? q.options : [];
        if (rawOpts.length < 2 || rawOpts.length > 8) {
          return { valid: false, message: `Q${qNo}（単一選択式）の選択肢は2〜8個で設定してください。` };
        }
        const seenTexts = new Set();
        for (let j = 0; j < rawOpts.length; j += 1) {
          const optRaw = rawOpts[j];
          const optText = String(typeof optRaw === "string" ? optRaw : (optRaw?.optionText ?? optRaw?.text ?? "")).trim();
          if (!optText) {
            return { valid: false, message: `Q${qNo}の選択肢${j + 1}を入力してください。` };
          }
          if (optText.length > 200) {
            return { valid: false, message: `Q${qNo}の選択肢は200文字以内で入力してください。` };
          }
          if (seenTexts.has(optText)) {
            return { valid: false, message: `Q${qNo}の選択肢「${optText}」が重複しています。` };
          }
          seenTexts.add(optText);
          normalizedOptions.push({
            id: String((typeof optRaw === "object" && optRaw?.id) || `opt-${Date.now()}-${qNo}-${j + 1}`),
            optionText: optText,
            displayOrder: j + 1
          });
        }
      }

      normalizedQuestions.push({
        id: String(q.id || `q-${Date.now()}-${qNo}`),
        questionNo: qNo,
        questionText,
        text: questionText,
        answerKind,
        isRequired,
        options: normalizedOptions
      });
    }

    const startsAt = src.startsAt ? String(src.startsAt).trim() : null;
    const endsAt = src.endsAt ? String(src.endsAt).trim() : null;
    if (endsAt) {
      const endMs = Date.parse(endsAt);
      if (!Number.isFinite(endMs)) {
        return { valid: false, message: "公開終了日時の形式が正しくありません。" };
      }
      if (startsAt) {
        const startMs = Date.parse(startsAt);
        if (Number.isFinite(startMs) && endMs <= startMs) {
          return { valid: false, message: "公開終了日時は公開開始日時より後の日時を指定してください。" };
        }
      }
    }

    return {
      valid: true,
      normalized: {
        tenancyId: surveyKind === "POST_VISIT" ? tenancyId : null,
        industryTypeId: surveyKind === "TEMPLATE" ? industryTypeId : null,
        propId: src.propId ? String(src.propId).trim() : "",
        storeName: String(src.storeName || "").trim(),
        title,
        surveyTitle: title,
        description,
        surveyKind,
        sourceTemplateId: src.sourceTemplateId ? String(src.sourceTemplateId).trim() : null,
        rewardCouponId: src.rewardCouponId ? String(src.rewardCouponId).trim() : null,
        endsAt,
        questions: normalizedQuestions
      }
    };
  }

  function getPostVisitSurveys() {
    return (state.surveys || []).filter(s => (s.surveyKind || "POST_VISIT") === "POST_VISIT");
  }

  function getSurveyTemplates(industryTypeId) {
    const list = Array.isArray(data.SURVEY_TEMPLATES) ? data.SURVEY_TEMPLATES : [];
    const cloned = JSON.parse(JSON.stringify(list));
    if (!industryTypeId) return cloned;
    return cloned.sort((a, b) => (a.industryTypeId === industryTypeId ? -1 : (b.industryTypeId === industryTypeId ? 1 : 0)));
  }

  function syncBusinessSurveyStats() {
    const bizUser = state.users?.business;
    if (!bizUser) return;
    const surveys = getPostVisitSurveys();
    bizUser.activeSurveys = surveys.map(s => s.id);
    const totalCount = surveys.reduce((sum, s) => sum + (Number(s.responseCount) || 0), 0);
    const weightedSum = surveys.reduce((sum, s) => sum + (Number(s.ratingAvg) || 0) * (Number(s.responseCount) || 0), 0);
    bizUser.reviewCount = totalCount;
    bizUser.avgSatisfaction = totalCount > 0 ? Math.round((weightedSum / totalCount) * 10) / 10 : 0;
  }

  // 来店アンケート作成 (B05 / 初期状態は必ず DRAFT)
  function createSurvey(surveyData) {
    const check = validateSurveyPayload({ ...surveyData, surveyKind: "POST_VISIT" });
    if (!check.valid) return { success: false, message: check.message };

    const nowIso = new Date().toISOString();
    const newSurvey = {
      id: "srv-" + Date.now(),
      ...check.normalized,
      surveyStatus: "DRAFT",
      status: "draft",
      statusLabel: SURVEY_STATUS_LABELS.DRAFT,
      qrToken: null,
      qrTokenHash: null,
      startsAt: null,
      ratingAvg: 0,
      responseCount: 0,
      responses: [],
      createdAt: nowIso,
      updatedAt: nowIso
    };

    state.surveys.unshift(newSurvey);
    syncBusinessSurveyStats();
    notify();
    return { success: true, survey: newSurvey };
  }

  // 来店アンケート更新 (B05 / DRAFT の間だけ編集可・部分更新時は既存値を保持)
  function updateSurvey(surveyId, surveyData) {
    const srv = getSurveyById(surveyId);
    if (!srv) return { success: false, message: "対象のアンケートが見つかりません。" };
    if (srv.surveyStatus !== "DRAFT") {
      return { success: false, code: "LOCKED", message: "公開後または受付終了済みのアンケートは編集できません。" };
    }

    const patch = surveyData && typeof surveyData === "object" ? surveyData : {};
    const mergedPayload = {
      tenancyId: srv.tenancyId,
      industryTypeId: srv.industryTypeId,
      propId: srv.propId,
      storeName: srv.storeName,
      title: srv.title,
      surveyTitle: srv.surveyTitle,
      description: srv.description,
      sourceTemplateId: srv.sourceTemplateId,
      rewardCouponId: srv.rewardCouponId,
      startsAt: srv.startsAt,
      endsAt: srv.endsAt,
      questions: srv.questions,
      ...patch,
      surveyKind: srv.surveyKind || "POST_VISIT"
    };
    if (patch.title !== undefined && patch.surveyTitle === undefined) {
      mergedPayload.surveyTitle = patch.title;
    } else if (patch.surveyTitle !== undefined && patch.title === undefined) {
      mergedPayload.title = patch.surveyTitle;
    }

    const check = validateSurveyPayload(mergedPayload);
    if (!check.valid) return { success: false, message: check.message };

    Object.assign(srv, check.normalized, {
      updatedAt: new Date().toISOString()
    });
    syncBusinessSurveyStats();
    notify();
    return { success: true, survey: srv };
  }

  // アンケート公開確定 (S24 / DRAFT -> OPEN, QRトークン・startsAt発行)
  function publishSurvey(surveyId, options = {}) {
    const srv = getSurveyById(surveyId);
    if (!srv) return { success: false, message: "対象のアンケートが見つかりません。" };
    if (srv.surveyKind === "TEMPLATE") {
      return { success: false, message: "テンプレートは直接公開できません。" };
    }
    if (srv.surveyStatus !== "DRAFT") {
      return { success: false, code: "INVALID_STATUS", message: "下書き状態のアンケートのみ公開できます。" };
    }

    const nowIso = new Date().toISOString();
    const nextEndsAt = options.endsAt !== undefined ? (String(options.endsAt || "").trim() || null) : srv.endsAt;
    const nextCouponId = options.rewardCouponId !== undefined ? (String(options.rewardCouponId || "").trim() || null) : srv.rewardCouponId;

    const check = validateSurveyPayload({
      ...srv,
      startsAt: nowIso,
      endsAt: nextEndsAt,
      rewardCouponId: nextCouponId
    });
    if (!check.valid) return { success: false, message: check.message };

    let qrToken = generateHexToken(16);
    let qrTokenHash = generateHexToken(32);
    const existingHashes = new Set((state.surveys || []).map(s => s.qrTokenHash).filter(Boolean));
    while (existingHashes.has(qrTokenHash)) {
      qrToken = generateHexToken(16);
      qrTokenHash = generateHexToken(32);
    }

    srv.endsAt = nextEndsAt;
    srv.rewardCouponId = nextCouponId;
    srv.startsAt = nowIso;
    srv.qrToken = qrToken;
    srv.qrTokenHash = qrTokenHash;
    srv.surveyStatus = "OPEN";
    srv.status = "published";
    srv.statusLabel = SURVEY_STATUS_LABELS.OPEN;
    srv.updatedAt = nowIso;

    syncBusinessSurveyStats();
    notify();
    return { success: true, survey: srv };
  }

  // 下書きアンケート削除 (B04 / DRAFT 限定)
  function deleteSurvey(surveyId) {
    const srv = getSurveyById(surveyId);
    if (!srv) return { success: false, message: "対象のアンケートが見つかりません。" };
    if ((srv.surveyKind || "POST_VISIT") === "TEMPLATE") {
      return { success: false, code: "INVALID_KIND", message: "テンプレートは削除できません。" };
    }
    if (srv.surveyStatus !== "DRAFT") {
      return { success: false, code: "INVALID_STATUS", message: "下書き状態のアンケートのみ削除できます。" };
    }

    const idx = (state.surveys || []).findIndex(s => s.id === srv.id);
    if (idx === -1) return { success: false, message: "対象のアンケートが見つかりません。" };
    state.surveys.splice(idx, 1);
    syncBusinessSurveyStats();
    notify();
    return { success: true, deletedId: srv.id };
  }

  // アンケート受付終了 (B04 / B07 / OPEN -> CLOSED)
  function closeSurvey(surveyId) {
    const srv = getSurveyById(surveyId);
    if (!srv) return { success: false, message: "対象のアンケートが見つかりません。" };
    if (srv.surveyStatus !== "OPEN") {
      return { success: false, code: "INVALID_STATUS", message: "公開中のアンケートのみ受付終了にできます。" };
    }

    let closeMs = Date.now();
    const startMs = srv.startsAt ? Date.parse(srv.startsAt) : NaN;
    if (Number.isFinite(startMs) && closeMs <= startMs) {
      closeMs = startMs + 1000;
    }
    const closeIso = new Date(closeMs).toISOString();
    srv.surveyStatus = "CLOSED";
    srv.status = "closed";
    srv.statusLabel = SURVEY_STATUS_LABELS.CLOSED;
    srv.updatedAt = closeIso;
    if (!srv.endsAt || (Number.isFinite(startMs) && Date.parse(srv.endsAt) <= startMs)) {
      srv.endsAt = closeIso;
    }

    notify();
    return { success: true, survey: srv };
  }

  function getActiveUserAccountId() {
    const u = state.currentUser;
    if (u && u.userId != null && String(u.userId).trim() !== "") {
      return String(u.userId).trim();
    }
    if (u && u.id) {
      return String(u.id);
    }
    return String(state.users?.resident?.id || "usr-res-01");
  }

  function syncActiveResidentWallet() {
    if (!state.userAnsweredSurveys || typeof state.userAnsweredSurveys !== "object") {
      state.userAnsweredSurveys = {};
    }
    if (!state.userReceivedCoupons || typeof state.userReceivedCoupons !== "object") {
      state.userReceivedCoupons = {};
    }
    ensureFollowMaps();
    if (state.currentUser && state.currentUser.role === "resident") {
      const accountId = getActiveUserAccountId();
      state.currentUser.answeredSurveys = [...(state.userAnsweredSurveys[accountId] || [])];
      state.currentUser.receivedCoupons = [...(state.userReceivedCoupons[accountId] || [])];
      if (!Array.isArray(state.userFollowedProps[accountId])) {
        state.userFollowedProps[accountId] = [];
      }
      state.currentUser.followedProps = [...state.userFollowedProps[accountId]];
    }
  }

  function parseCouponExpireMs(expireDate) {
    if (!expireDate) return Infinity;
    const text = String(expireDate).trim();
    if (!text) return Infinity;
    if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
      const [y, m, d] = text.split("-").map(Number);
      return new Date(y, m - 1, d, 23, 59, 59, 999).getTime();
    }
    const ms = Date.parse(text);
    return Number.isFinite(ms) ? ms : Infinity;
  }

  function isCouponExpired(cpn) {
    if (!cpn) return true;
    return Date.now() > parseCouponExpireMs(cpn.expireDate);
  }

  function isCouponIssuable(cpn) {
    if (!cpn) return { ok: false, reason: "NOT_FOUND" };
    if (cpn.status === "stopped" || (cpn.status && cpn.status !== "active")) {
      return { ok: false, reason: "STOPPED" };
    }
    if (isCouponExpired(cpn)) {
      return { ok: false, reason: "EXPIRED" };
    }
    const limit = Number(cpn.maxLimit);
    if (Number.isFinite(limit) && limit > 0 && (Number(cpn.issuedCount) || 0) >= limit) {
      return { ok: false, reason: "LIMIT_REACHED" };
    }
    return { ok: true, reason: null };
  }

  function hasAnsweredSurvey(surveyId) {
    if (!surveyId) return false;
    const srv = getSurveyById(surveyId);
    const accountId = getActiveUserAccountId();
    const history = state.userAnsweredSurveys?.[accountId];
    if (Array.isArray(history) && history.includes(surveyId)) {
      return true;
    }
    return Boolean(srv && Array.isArray(srv.responses) && srv.responses.some(r => String(r.residentUserId) === accountId));
  }

  function hasReceivedCoupon(couponId) {
    if (!couponId) return false;
    const accountId = getActiveUserAccountId();
    const received = state.userReceivedCoupons?.[accountId];
    return Array.isArray(received) && received.includes(couponId);
  }

  function extractMunicipalitySnapshot(user) {
    const candidates = [
      user?.municipality,
      user?.livingArea,
      user?.locations?.[0]?.address
    ];
    for (const raw of candidates) {
      let text = String(raw || "").trim();
      if (!text) continue;
      text = text.replace(/^(東京都|北海道|(?:京都|大阪)府|.{2,3}県)/, "").trim();
      const m = text.match(/^([^\d０-９\s]+?[市区町村])/);
      const result = (m ? m[1] : text.split(/[\s\d０-９]/)[0] || "").trim();
      if (result) return result.slice(0, 50);
    }
    return null;
  }

  // 来店アンケート回答送信 (R03 / 1アカウント1回答・公開状態・排他制約・属性スナップショット)
  function submitSurveyResponse(surveyId, responseData) {
    const srv = getSurveyById(surveyId);
    if (!srv || srv.surveyKind !== "POST_VISIT") {
      return { success: false, code: "NOT_FOUND", message: "アンケートが見つかりません。" };
    }
    if (srv.surveyStatus !== "OPEN") {
      return {
        success: false,
        code: "NOT_OPEN",
        message: srv.surveyStatus === "DRAFT"
          ? "このアンケートは公開準備中のため回答できません。"
          : "このアンケートの回答受付は終了しました。"
      };
    }
    if (srv.endsAt && Date.now() > Date.parse(srv.endsAt)) {
      return { success: false, code: "EXPIRED", message: "このアンケートの回答受付期間が終了しました。" };
    }
    const providedToken = responseData?.token != null ? String(responseData.token).trim() : "";
    if (providedToken && srv.qrToken && providedToken !== srv.qrToken) {
      return { success: false, code: "INVALID_TOKEN", message: "QRコードのトークンが無効です。店頭の最新QRコードをお読み取りください。" };
    }
    if (hasAnsweredSurvey(surveyId)) {
      return { success: false, code: "ALREADY_ANSWERED", message: "このアンケートには既に回答済みです（1アカウントにつき1回まで）。" };
    }

    const rating = Number(responseData?.rating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return { success: false, code: "INVALID_RATING", message: "総合満足度（1〜5段階の星評価）を選択してください。" };
    }

    const rawAnswers = responseData?.answers && typeof responseData.answers === "object" ? responseData.answers : {};
    const answerRecords = [];
    for (const q of (srv.questions || [])) {
      const rawVal = rawAnswers[q.id];
      if (q.answerKind === "SINGLE") {
        const selectedOptId = rawVal != null ? String(rawVal).trim() : "";
        if (!selectedOptId) {
          if (q.isRequired) {
            return { success: false, code: "REQUIRED_MISSING", questionId: q.id, message: `Q${q.questionNo}の選択肢をお選びください。` };
          }
          continue;
        }
        const matchedOpt = (q.options || []).find(o => o.id === selectedOptId);
        if (!matchedOpt) {
          return { success: false, code: "INVALID_OPTION", questionId: q.id, message: `Q${q.questionNo}の選択内容が不正です。` };
        }
        answerRecords.push({
          questionId: q.id,
          surveyId: srv.id,
          optionId: matchedOpt.id,
          textAnswer: null
        });
      } else {
        const text = rawVal != null ? String(rawVal).trim() : "";
        if (text.length > 1000) {
          return { success: false, code: "TEXT_TOO_LONG", questionId: q.id, message: `Q${q.questionNo}の自由記述は1000文字以内で入力してください。` };
        }
        if (text) {
          answerRecords.push({
            questionId: q.id,
            surveyId: srv.id,
            optionId: null,
            textAnswer: text
          });
        }
      }
    }

    const residentProfile = state.currentUser?.role === "resident" ? state.currentUser : (state.users?.resident || {});
    const rawAge = String(residentProfile.ageGroup || "").trim();
    const rawGender = String(residentProfile.gender || "").trim();
    const ageGroupSnapshot = ["10代", "20代", "30代", "40代", "50代", "60代以上"].includes(rawAge) ? rawAge : null;
    const genderSnapshot = ["男性", "女性", "その他"].includes(rawGender) ? rawGender : null;
    const municipalitySnapshot = extractMunicipalitySnapshot(residentProfile);

    const respondentAccountId = getActiveUserAccountId();
    const newResponse = {
      id: "resp-" + Date.now(),
      surveyId: srv.id,
      residentUserId: respondentAccountId,
      rating,
      ageGroupSnapshot,
      genderSnapshot,
      municipalitySnapshot,
      respondedAt: new Date().toISOString(),
      answers: answerRecords
    };

    srv.responses.unshift(newResponse);
    srv.responseCount = srv.responses.length;
    const totalRating = srv.responses.reduce((sum, r) => sum + (Number(r.rating) || 0), 0);
    srv.ratingAvg = Math.round((totalRating / srv.responses.length) * 10) / 10;
    syncBusinessSurveyStats();

    // 回答済み記録（ユーザーID / 回答アカウント単位で分離し、他ユーザー・他ロールへ波及させない）
    if (!state.userAnsweredSurveys || typeof state.userAnsweredSurveys !== "object") {
      state.userAnsweredSurveys = {};
    }
    if (!Array.isArray(state.userAnsweredSurveys[respondentAccountId])) {
      state.userAnsweredSurveys[respondentAccountId] = [];
    }
    if (!state.userAnsweredSurveys[respondentAccountId].includes(surveyId)) {
      state.userAnsweredSurveys[respondentAccountId].push(surveyId);
    }

    // お礼クーポン付与（上限・停止状態・有効期限を検証し、条件を満たす場合のみ発行）
    const rewardCandidate = srv.rewardCouponId ? state.coupons.find(c => c.id === srv.rewardCouponId) : null;
    const issueCheck = rewardCandidate ? isCouponIssuable(rewardCandidate) : { ok: false, reason: null };
    let grantedReward = null;
    if (rewardCandidate && issueCheck.ok) {
      if (!state.userReceivedCoupons || typeof state.userReceivedCoupons !== "object") {
        state.userReceivedCoupons = {};
      }
      if (!Array.isArray(state.userReceivedCoupons[respondentAccountId])) {
        state.userReceivedCoupons[respondentAccountId] = [];
      }
      if (!state.userReceivedCoupons[respondentAccountId].includes(rewardCandidate.id)) {
        state.userReceivedCoupons[respondentAccountId].push(rewardCandidate.id);
        rewardCandidate.issuedCount = (Number(rewardCandidate.issuedCount) || 0) + 1;
      }
      grantedReward = rewardCandidate;
    }

    syncActiveResidentWallet();

    const surveyTitle = srv.title || srv.surveyTitle || "来店後アンケート";
    const expireLabel = grantedReward ? formatNotifDate(grantedReward.expireDate) : "";
    pushNotification({
      type: grantedReward ? "coupon" : "survey",
      title: grantedReward
        ? `『${srv.storeName}』${grantedReward.discountValue}クーポンを獲得`
        : `『${srv.storeName}』アンケート回答を受け付けました`,
      body: grantedReward
        ? `「${surveyTitle}」へのご回答ありがとうございます。特典「${grantedReward.title || grantedReward.discountValue}」を進呈しました${expireLabel ? `（有効期限：${expireLabel}まで）` : ""}。`
        : `「${surveyTitle}」へのご回答ありがとうございます。いただいたご意見は今後の店舗づくりに活かされます。`,
      linkScreen: grantedReward ? "s30" : "s26",
      linkParams: grantedReward ? { id: grantedReward.id, tab: "USABLE" } : { id: srv.id },
      propId: srv.propId || "",
      targetId: grantedReward ? grantedReward.id : srv.id
    });

    notify();
    return {
      success: true,
      response: newResponse,
      rewardCouponId: grantedReward?.id || null,
      rewardSkippedReason: grantedReward ? null : issueCheck.reason,
      newAvgRating: srv.ratingAvg
    };
  }

  // クーポン作成 (S29)
  function syncCouponsFromStorage() {
    try {
      if (!window.localStorage) {
        return { changed: false, coupons: state.coupons || [], addedIds: [] };
      }
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return { changed: false, coupons: state.coupons || [], addedIds: [] };
      }
      const saved = JSON.parse(raw);
      if (!saved || saved.datasetVersion !== data.DATASET_VERSION || !Array.isArray(saved.coupons)) {
        return { changed: false, coupons: state.coupons || [], addedIds: [] };
      }
      const nextCoupons = saved.coupons.filter(c => c && typeof c.id === "string");
      const prevIds = new Set((state.coupons || []).map(c => c.id));
      const addedIds = nextCoupons.filter(c => !prevIds.has(c.id)).map(c => c.id);
      const changed = JSON.stringify(state.coupons || []) !== JSON.stringify(nextCoupons);
      if (changed) {
        state.coupons = nextCoupons;
      }
      return { changed, coupons: state.coupons, addedIds };
    } catch (_) {
      return { changed: false, coupons: state.coupons || [], addedIds: [] };
    }
  }

  function createCoupon(couponData) {
    const isUnlimited = couponData.unlimited === true || couponData.maxLimit === null;
    const rawLimit = Number(couponData.maxLimit);
    const parsedLimit = isUnlimited
      ? null
      : (Number.isFinite(rawLimit) && rawLimit > 0 ? Math.floor(rawLimit) : 100);
    const now = new Date();
    const localStartDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    const rawMinSpend = couponData.minSpend;
    const parsedMinSpend = (rawMinSpend !== undefined && rawMinSpend !== null && String(rawMinSpend).trim() !== "" && Number.isFinite(Number(rawMinSpend)) && Number(rawMinSpend) > 0)
      ? Math.floor(Number(rawMinSpend))
      : null;

    const isSurveyReward = couponData.targetType === "survey_respondent";
    const isAllCitizens = couponData.targetType === "all_citizens" || couponData.targetType === "all_residents";
    const isVoters = couponData.targetType === "all_voters";

    const recipientIds = [];
    if (!isSurveyReward) {
      if (!state.userReceivedCoupons || typeof state.userReceivedCoupons !== "object") {
        state.userReceivedCoupons = {};
      }
      const demoResidentId = String(state.users?.resident?.id || data.USERS?.resident?.id || "usr-res-01");
      const isLoggedIn = typeof state.currentUser?.isLoggedIn === "boolean"
        ? state.currentUser.isLoggedIn
        : (typeof document !== "undefined" && document.body?.getAttribute("data-authenticated") === "true");
      const activeResidentId = state.currentUser?.role === "resident" ? getActiveUserAccountId() : null;
      const demoVoted = Boolean(couponData.propId && state.users?.resident?.votedProps?.[couponData.propId]);
      const activeVoted = Boolean(activeResidentId && couponData.propId && state.currentUser?.votedProps?.[couponData.propId]);

      if (isAllCitizens || (isVoters && (!isLoggedIn || demoVoted))) {
        recipientIds.push(demoResidentId);
      }
      if (activeResidentId && !recipientIds.includes(activeResidentId) && (isAllCitizens || (isVoters && (!isLoggedIn || activeVoted)))) {
        recipientIds.push(activeResidentId);
      }
    }

    const uniqueSuffix = Math.random().toString(36).slice(2, 6);
    const newCoupon = {
      id: "cpn-" + Date.now() + "-" + uniqueSuffix,
      propId: couponData.propId,
      storeName: couponData.storeName,
      title: couponData.title,
      type: couponData.type,
      typeLabel: couponData.type === "percent" ? "割引率" : (couponData.type === "amount" ? "割引額" : "無料サービス"),
      discountValue: couponData.discountValue,
      condition: couponData.condition,
      usageMode: couponData.usageMode === "multi" ? "multi" : "once",
      minSpend: parsedMinSpend,
      rules: Array.isArray(couponData.rules) ? couponData.rules.map(r => String(r)).filter(Boolean) : [],
      conditionNote: couponData.conditionNote ? String(couponData.conditionNote).trim() : "",
      unlimited: isUnlimited,
      targetType: couponData.targetType,
      targetLabel: couponData.targetLabel,
      maxLimit: parsedLimit,
      issuedCount: recipientIds.length,
      usedCount: 0,
      startDate: couponData.startDate || localStartDate,
      expireDate: couponData.expireDate || "2026-12-31",
      status: "active",
      code: "CPN-" + Math.random().toString(36).substring(2, 8).toUpperCase(),
      isUsedByCurrentUser: false
    };

    state.coupons.unshift(newCoupon);

    // 配布対象となる住民ウォレットへ即時反映（アンケート回答者向けは回答時に付与）
    if (recipientIds.length > 0) {
      recipientIds.forEach(accountId => {
        if (!Array.isArray(state.userReceivedCoupons[accountId])) {
          state.userReceivedCoupons[accountId] = [];
        }
        if (!state.userReceivedCoupons[accountId].includes(newCoupon.id)) {
          state.userReceivedCoupons[accountId].unshift(newCoupon.id);
        }
      });
      const demoResidentId = String(state.users?.resident?.id || data.USERS?.resident?.id || "usr-res-01");
      if (state.users?.resident && Array.isArray(state.userReceivedCoupons[demoResidentId])) {
        state.users.resident.receivedCoupons = [...state.userReceivedCoupons[demoResidentId]];
      }
      syncActiveResidentWallet();
    }

    notify('coupon_create', { couponId: newCoupon.id });
    return newCoupon;
  }

  // クーポン配布停止・再開 (S28)
  function toggleCouponStatus(couponId, nextStatus) {
    const cpn = state.coupons.find(c => c.id === couponId);
    if (!cpn) return { success: false, code: "NOT_FOUND", message: "クーポンが見つかりません" };
    if (isCouponExpired(cpn)) {
      return { success: false, code: "EXPIRED", message: "有効期限が終了しているため状態を変更できません" };
    }
    const isUnlimited = cpn.unlimited === true || cpn.maxLimit == null || Number(cpn.maxLimit) <= 0;
    const limit = Number(cpn.maxLimit);
    if (!isUnlimited && Number.isFinite(limit) && limit > 0 && (Number(cpn.usedCount) || 0) >= limit) {
      return { success: false, code: "LIMIT_REACHED", message: "利用上限に達しているため状態を変更できません" };
    }

    const currentlyPaused = cpn.status === "stopped" || cpn.manualPaused === true;
    const resolvedStatus = nextStatus === "active" || nextStatus === "stopped"
      ? nextStatus
      : (currentlyPaused ? "active" : "stopped");

    cpn.status = resolvedStatus;
    cpn.manualPaused = resolvedStatus === "stopped";

    notify('coupon_status', { couponId: cpn.id, status: cpn.status });
    return { success: true, coupon: cpn };
  }

  // クーポン消込・利用 (S30 / S31)
  function redeemCoupon(couponId) {
    const cpn = state.coupons.find(c => c.id === couponId);
    if (!cpn) return { success: false, code: "NOT_FOUND", message: "クーポンが見つかりません" };
    if (cpn.status === "stopped" || cpn.manualPaused === true || (cpn.status && cpn.status !== "active")) {
      return { success: false, code: "STOPPED", message: "このクーポンは現在利用停止中のためご利用いただけません" };
    }
    if (isCouponExpired(cpn)) {
      return { success: false, code: "EXPIRED", message: "このクーポンは有効期限が切れているためご利用いただけません" };
    }
    const isUnlimited = cpn.unlimited === true || cpn.maxLimit == null || Number(cpn.maxLimit) <= 0;
    const limit = Number(cpn.maxLimit);
    if (!isUnlimited && Number.isFinite(limit) && limit > 0 && (Number(cpn.usedCount) || 0) >= limit) {
      return { success: false, code: "LIMIT_REACHED", message: "このクーポンは利用上限に達しました" };
    }
    if (cpn.usageMode !== "multi" && cpn.isUsedByCurrentUser) return { success: false, code: "ALREADY_USED", message: "このクーポンは既にご利用済みです" };

    if (cpn.usageMode !== "multi") {
      cpn.isUsedByCurrentUser = true;
    }
    cpn.usedCount = (Number(cpn.usedCount) || 0) + 1;
    cpn.myUsedCount = (Number(cpn.myUsedCount) || 0) + 1;
    const now = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    cpn.redeemedAt = `${now.getFullYear()}/${pad(now.getMonth() + 1)}/${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;

    notify('coupon_redeem', { couponId: cpn.id });
    return { success: true, coupon: cpn };
  }

  // 物件PR広告掲載申込 (S33)
  function applyPrAdvertisement(propId, planType) {
    const prop = getPropertyById(propId);
    if (!prop) return { success: false };

    prop.isPr = true;
    prop.prPlan = planType;
    prop.prExpiresAt = "2026-11-30";

    pushNotification({
      type: "system",
      title: `${prop.title}のPR広告掲載を開始しました`,
      body: `検索結果の最上部PR注目枠に掲載されました（プラン：${planType}）。`,
      linkScreen: "s02",
      linkParams: { id: prop.id },
      propId: prop.id,
      targetId: prop.id
    });

    notify();
    return { success: true };
  }

  function listingStatusToUiStatus(listingStatus) {
    switch (listingStatus) {
      case "DRAFT": return { status: "draft", statusLabel: "下書き" };
      case "PAUSED": return { status: "paused", statusLabel: "公開一時停止" };
      case "CONTRACTED": return { status: "preparing", statusLabel: "契約済み" };
      case "OPEN":
      default:
        return { status: "voting", statusLabel: "募集中" };
    }
  }

  function normalizePropertyPayload(propData, existing = {}) {
    const areaSqm = propData.areaSqm != null && Number(propData.areaSqm) > 0
      ? Math.round(Number(propData.areaSqm) * 100) / 100
      : (propData.areaTsubo ? Math.round(Number(propData.areaTsubo) * 3.30578 * 100) / 100 : (existing.areaSqm || 50));
    const areaTsubo = propData.areaTsubo != null && Number(propData.areaTsubo) > 0
      ? Math.round(Number(propData.areaTsubo) * 100) / 100
      : Math.round((areaSqm / 3.30578) * 100) / 100;

    const prefecture = propData.prefecture || existing.prefecture || "栃木県";
    const municipality = propData.municipality || existing.municipality || "宇都宮市";
    const addressLine = propData.addressLine || existing.addressLine || "";
    const address = propData.address || `${prefecture}${municipality}${addressLine}`.trim();

    const lat = propData.lat != null && !isNaN(Number(propData.lat)) ? Number(propData.lat) : (existing.location?.lat || 36.5610);
    const lng = propData.lng != null && !isNaN(Number(propData.lng)) ? Number(propData.lng) : (existing.location?.lng || 139.8830);

    const listingStatus = propData.listingStatus || existing.listingStatus || "OPEN";
    const uiStatus = listingStatusToUiStatus(listingStatus);

    const floorStr = (propData.floorNumber && propData.totalFloors)
      ? `${propData.floorNumber}/${propData.totalFloors}`
      : (propData.floor || existing.floor || "1階");

    const rawGallery = Array.isArray(propData.gallery)
      ? propData.gallery
      : (Array.isArray(existing.gallery) ? existing.gallery : []);
    const galleryInput = rawGallery.filter(g => g && g.url && g.url !== "assets/property-placeholder.svg");

    const firstExt = galleryInput.find(g => g.kind === "exterior") || galleryInput[0];
    const coverImage = propData.coverImage || (firstExt && firstExt.url) || "assets/property-placeholder.svg";

    const infra = propData.infrastructure || existing.infrastructure || {};
    const facLabels = [];
    (data.INFRASTRUCTURE_FACILITIES || []).forEach(item => {
      if (infra[item.key]) facLabels.push(item.label);
    });

    return {
      title: propData.title ?? existing.title ?? "",
      prefecture,
      municipality,
      addressLine,
      address,
      access: propData.access ?? existing.access ?? "",
      subtitle: propData.subtitle || `${floorStr} / ${areaSqm}㎡`,
      rent: propData.rent != null ? Number(propData.rent) : (existing.rent || 0),
      managementFee: propData.managementFee === "" || propData.managementFee == null ? null : Number(propData.managementFee),
      deposit: propData.deposit ?? existing.deposit ?? "掲載なし（要確認）",
      keyMoney: propData.keyMoney ?? existing.keyMoney ?? "掲載なし（要確認）",
      securityDeposit: propData.securityDeposit ?? existing.securityDeposit ?? "掲載なし（要確認）",
      areaSqm,
      areaTsubo,
      floorNumber: propData.floorNumber ?? existing.floorNumber ?? "1階",
      totalFloors: propData.totalFloors ?? existing.totalFloors ?? "",
      floor: floorStr,
      structure: propData.structure ?? existing.structure ?? "",
      builtYear: propData.builtYear ?? existing.builtYear ?? "",
      handover: propData.handover ?? existing.handover ?? "相談",
      permitStatus: propData.permitStatus || existing.permitStatus || "UNKNOWN",
      permitStatusLabel: propData.permitStatus === "OBTAINED" ? "取得済み" : (propData.permitStatus === "NOT_OBTAINED" ? "未取得（取得相談可）" : "要確認"),
      listingStatus,
      status: uiStatus.status,
      statusLabel: uiStatus.statusLabel,
      condition: propData.condition ?? existing.condition ?? "業種相談可",
      description: propData.description ?? existing.description ?? "",
      listingUrl: propData.listingUrl ?? existing.listingUrl ?? "",
      infrastructure: infra,
      facilities: facLabels.length ? facLabels : (propData.facilities || existing.facilities || []),
      allowedIndustries: Array.isArray(propData.allowedIndustries) ? propData.allowedIndustries : (existing.allowedIndustries || []),
      contractTerms: propData.contractTerms || existing.contractTerms || {
        longEnabled: true,
        popupEnabled: false,
        minDays: 3,
        maxDays: 30,
        dailyRentYen: null
      },
      distanceScaleKm: propData.distanceScaleKm != null ? Number(propData.distanceScaleKm) : (existing.distanceScaleKm || 10),
      location: { lat, lng },
      mapCoords: { x: 420, y: 280, lat, lng },
      coverImage,
      gallery: galleryInput.map((g, i) => ({ ...g, index: i })),
      photosEdited: Array.isArray(propData.gallery) ? true : Boolean(existing.photosEdited),
      ...(existing.galleryVersion ? { galleryVersion: existing.galleryVersion } : {})
    };
  }

  // 物件新規登録 (O04 / O05)
  function registerProperty(propData) {
    const normalized = normalizePropertyPayload(propData);
    const newProp = {
      id: "prop-" + Date.now(),
      code: "UT-NEW-" + Math.floor(Math.random() * 900 + 100),
      ...normalized,
      isPr: false,
      ownerId: state.currentUser.id,
      ownerName: state.currentUser.name,
      votesCount: 0,
      demandScore: 0,
      topDemands: [],
      residentVoices: []
    };

    state.properties.unshift(newProp);
    if (!state.users.owner.ownedPropIds) state.users.owner.ownedPropIds = [];
    if (!state.users.owner.ownedPropIds.includes(newProp.id)) {
      state.users.owner.ownedPropIds.push(newProp.id);
    }
    if (state.currentUser && state.currentUser !== state.users.owner) {
      if (!state.currentUser.ownedPropIds) state.currentUser.ownedPropIds = [];
      if (!state.currentUser.ownedPropIds.includes(newProp.id)) {
        state.currentUser.ownedPropIds.push(newProp.id);
      }
    }

    notify();
    return newProp;
  }

  // 物件更新 (O06 / O07)
  function updateProperty(propId, updateData) {
    const prop = getPropertyById(propId);
    if (!prop) return null;
    const normalized = normalizePropertyPayload(updateData, prop);
    Object.assign(prop, normalized);
    notify();
    return prop;
  }

  // 公開ステータス切替 (O01)
  function togglePropertyStatus(propId, nextListingStatus) {
    const prop = getPropertyById(propId);
    if (!prop) return null;
    const uiStatus = listingStatusToUiStatus(nextListingStatus);
    prop.listingStatus = nextListingStatus;
    prop.status = uiStatus.status;
    prop.statusLabel = uiStatus.statusLabel;
    notify();
    return prop;
  }

  // 削除影響件数の集計 (O08)
  function getPropertyDeletionImpact(propId) {
    const prop = getPropertyById(propId);
    if (!prop) return { votesCount: 0, appsCount: 0, activeAppsCount: 0, followsCount: 0 };
    const apps = (state.applications || []).filter(a => a.propId === propId);
    const activeApps = apps.filter(a => a.status !== "rejected" && a.status !== "withdrawn");
    let followsCount = 0;
    Object.values(state.users || {}).forEach(u => {
      if (Array.isArray(u.followedProps) && u.followedProps.includes(propId)) followsCount += 1;
    });
    return {
      votesCount: Number(prop.votesCount) || 0,
      appsCount: apps.length,
      activeAppsCount: activeApps.length,
      followsCount
    };
  }

  // オーナーデモサンプル物件割当（初期状態が空のときの確認補助）
  function assignDemoOwnerProperties() {
    const targetIds = (state.properties || []).slice(0, 2).map(p => p.id);
    if (!state.users.owner.ownedPropIds) state.users.owner.ownedPropIds = [];
    targetIds.forEach(id => {
      if (!state.users.owner.ownedPropIds.includes(id)) {
        state.users.owner.ownedPropIds.push(id);
      }
      const p = getPropertyById(id);
      if (p) p.ownerId = state.users.owner.id;
    });
    if (state.currentRole === "owner") {
      state.currentUser.ownedPropIds = [...state.users.owner.ownedPropIds];
    }
    notify();
    return targetIds;
  }

  // 各エンティティID指定取得ヘルパー
  function getSurveyById(id) {
    return state.surveys.find(s => s.id === id);
  }

  function getCouponById(id) {
    return state.coupons.find(c => c.id === id);
  }

  function getApplicationById(id) {
    return state.applications.find(a => a.id === id);
  }

  // 物件削除 (O08 / O09)
  function deleteProperty(propId) {
    const idx = state.properties.findIndex(p => p.id === propId);
    if (idx !== -1) {
      state.properties.splice(idx, 1);
      Object.values(state.users || {}).forEach(u => {
        if (Array.isArray(u.ownedPropIds)) {
          u.ownedPropIds = u.ownedPropIds.filter(id => id !== propId);
        }
        if (Array.isArray(u.followedProps)) {
          u.followedProps = u.followedProps.filter(id => id !== propId);
        }
      });
      ensureFollowMaps();
      Object.keys(state.userFollowedProps).forEach(accountId => {
        if (Array.isArray(state.userFollowedProps[accountId])) {
          state.userFollowedProps[accountId] = state.userFollowedProps[accountId].filter(id => id !== propId);
        }
      });
      Object.keys(state.userFollowedMeta).forEach(accountId => {
        if (state.userFollowedMeta[accountId] && typeof state.userFollowedMeta[accountId] === "object") {
          delete state.userFollowedMeta[accountId][propId];
        }
      });
      notify();
      return true;
    }
    return false;
  }

  // ユーザープロフィール・基本情報更新 (S18)
  function updateUserProfile(profileData) {
    if (!profileData) return null;
    if (!state.currentUser) {
      state.currentUser = state.users[state.currentRole] || {};
    }
    if (profileData.role || profileData.userRole) {
      const r = String(profileData.role || profileData.userRole).toLowerCase();
      if (state.users[r]) {
        state.currentRole = r;
        state.currentUser = state.users[r];
      }
      profileData.role = r;
    }
    if (profileData.displayName && !profileData.name) {
      profileData.name = profileData.displayName;
    }
    Object.assign(state.currentUser, profileData);
    if (state.users && state.users[state.currentRole]) {
      Object.assign(state.users[state.currentRole], profileData);
    }
    notify('profile', { user: state.currentUser });
    return state.currentUser;
  }

  // サーバーセッション情報（index.jsp / User bean）による認証ユーザーの反映
  function setSessionUser(userData) {
    if (!userData) {
      for (const role of Object.keys(state.users || {})) {
        const template = data.USERS[role] || {};
        const target = state.users[role];
        if (target) {
          target.name = template.name;
          target.email = template.email;
          delete target.displayName;
          delete target.userId;
          delete target.accountStatus;
          delete target.isLoggedIn;
        }
      }
      state.currentUser = state.users[state.currentRole] || state.users.resident;
      syncActiveResidentWallet();
      notify('profile', { user: state.currentUser });
      return null;
    }
    const r = String(userData.role || userData.userRole || state.currentRole || 'resident').toLowerCase();
    if (state.users[r]) {
      state.currentRole = r;
      state.currentUser = state.users[r];
    }
    if (!state.currentUser) {
      state.currentUser = {};
    }
    state.currentUser.isLoggedIn = true;
    if (userData.userId != null) state.currentUser.userId = userData.userId;
    if (userData.displayName || userData.name) {
      state.currentUser.name = userData.displayName || userData.name;
      state.currentUser.displayName = userData.displayName || userData.name;
    }
    if (userData.email !== undefined) state.currentUser.email = userData.email;
    if (userData.accountStatus) state.currentUser.accountStatus = userData.accountStatus;
    state.currentUser.role = r;
    const roleNames = { resident: '地域住民', business: '出店事業主', owner: '物件オーナー', admin: '運営管理者' };
    state.currentUser.roleName = roleNames[r] || r;
    Object.assign(state.currentUser, userData);
    if (state.users[r]) {
      Object.assign(state.users[r], state.currentUser);
    }
    syncActiveResidentWallet();
    notify('profile', { user: state.currentUser });
    return state.currentUser;
  }

  const NOTIFICATION_AREA_VALUES = ["central-all", "orion", "odori", "tobu", "kamagawa"];
  const DEFAULT_NOTIFICATION_SETTINGS = {
    email: true,
    line: true,
    sms: false,
    area: "central-all",
    updatedAt: null
  };

  function getActiveNotificationSettingsAccountId() {
    const user = state.currentUser;
    if (user && user.isLoggedIn && user.userId != null && user.userId !== "") {
      return `user-${user.userId}`;
    }
    return `role-${String(state.currentRole || "resident").toLowerCase()}`;
  }

  function normalizeNotificationSettings(raw) {
    const src = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
    const area = typeof src.area === "string" && NOTIFICATION_AREA_VALUES.includes(src.area)
      ? src.area
      : DEFAULT_NOTIFICATION_SETTINGS.area;
    return {
      email: typeof src.email === "boolean" ? src.email : DEFAULT_NOTIFICATION_SETTINGS.email,
      line: typeof src.line === "boolean" ? src.line : DEFAULT_NOTIFICATION_SETTINGS.line,
      sms: typeof src.sms === "boolean" ? src.sms : DEFAULT_NOTIFICATION_SETTINGS.sms,
      area,
      updatedAt: typeof src.updatedAt === "string" && src.updatedAt ? src.updatedAt : null
    };
  }

  function getNotificationSettings() {
    if (!state.userNotificationSettings || typeof state.userNotificationSettings !== "object" || Array.isArray(state.userNotificationSettings)) {
      state.userNotificationSettings = {};
    }
    const accountId = getActiveNotificationSettingsAccountId();
    return normalizeNotificationSettings(state.userNotificationSettings[accountId]);
  }

  function saveNotificationSettings(nextSettings = {}) {
    if (!state.userNotificationSettings || typeof state.userNotificationSettings !== "object" || Array.isArray(state.userNotificationSettings)) {
      state.userNotificationSettings = {};
    }
    const accountId = getActiveNotificationSettingsAccountId();
    const normalized = normalizeNotificationSettings({
      ...getNotificationSettings(),
      ...(nextSettings && typeof nextSettings === "object" ? nextSettings : {}),
      updatedAt: new Date().toISOString()
    });
    state.userNotificationSettings[accountId] = normalized;
    notify("notification_settings", { accountId, settings: normalized });
    return { success: true, settings: { ...normalized } };
  }

  const SUPPORT_CONSULTATION_TOPICS = [
    "店舗内装設計・リノベーション",
    "厨房機器・什器リース",
    "宇都宮市中心市街地創業補助金",
    "内装・設備・補助金のまとめて相談"
  ];

  function getSupportConsultations() {
    return Array.isArray(state.supportConsultations)
      ? state.supportConsultations.map(item => ({ ...item }))
      : [];
  }

  function submitSupportConsultation(payload = {}) {
    if (!Array.isArray(state.supportConsultations)) {
      state.supportConsultations = [];
    }
    const rawTopic = typeof payload.topic === "string" ? payload.topic.trim() : "";
    const topic = SUPPORT_CONSULTATION_TOPICS.includes(rawTopic)
      ? rawTopic
      : SUPPORT_CONSULTATION_TOPICS[0];
    const propertyTitle = String(payload.propertyTitle ?? "").trim().slice(0, 120);
    const note = String(payload.note ?? "").trim().slice(0, 1000);
    const record = {
      id: `sup-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      serviceKind: "OPENING_SUPPORT",
      orderStatus: "REQUESTED",
      topic,
      propertyTitle,
      note,
      requesterRole: state.currentRole || "business",
      requesterName: state.currentUser?.displayName || state.currentUser?.name || "",
      createdAt: new Date().toISOString()
    };
    state.supportConsultations.unshift(record);

    const bodyParts = [];
    if (propertyTitle) bodyParts.push(`検討中の物件：${propertyTitle}`);
    if (note) {
      const shortNote = note.length > 80 ? `${note.slice(0, 80)}…` : note;
      bodyParts.push(`相談内容：${shortNote}`);
    }
    bodyParts.push("担当者より順次ご連絡いたします。");
    pushNotification({
      type: "system",
      title: `「${topic}」の相談申し込みを受け付けました`,
      body: bodyParts.join(" / "),
      linkScreen: "s21",
      targetId: record.id
    });

    notify("support_consultation", { consultation: record });
    return { success: true, consultation: { ...record } };
  }

  return {
    getState: () => state,
    isPersistenceAvailable: () => persistenceAvailable,
    subscribe,
    notify,
    resetState,
    setRole,
    updateUserProfile,
    setSessionUser,
    getProperties,
    getPropertyById,
    getFilteredProperties,
    setFilters,
    toggleFollowProperty,
    restoreFollowProperty,
    getFollowedMeta,
    submitVote,
    withdrawVote,
    submitApplication,
    updateApplicationStatus,
    addApplicationMessage,
    updateApplicationCheck,
    getOffers,
    getOfferById,
    saveOffer,
    updateOfferStatus,
    getTenancies,
    getTenancyById,
    getTenancyByApplicationId,
    getTenancyByPropertyId,
    saveTenancy,
    confirmTenancyHandover,
    updateTenancyChecklist,
    getOpeningPlans,
    getOpeningPlanById,
    saveOpeningProfile,
    saveOpeningPlan,
    updateOpeningPlanPublication,
    publishStorePlan,
    validateSurveyPayload,
    getPostVisitSurveys,
    getSurveyTemplates,
    createSurvey,
    updateSurvey,
    publishSurvey,
    closeSurvey,
    deleteSurvey,
    hasAnsweredSurvey,
    hasReceivedCoupon,
    isCouponIssuable,
    submitSurveyResponse,
    syncCouponsFromStorage,
    getStorageKey: () => STORAGE_KEY,
    createCoupon,
    toggleCouponStatus,
    redeemCoupon,
    applyPrAdvertisement,
    registerProperty,
    updateProperty,
    togglePropertyStatus,
    getPropertyDeletionImpact,
    assignDemoOwnerProperties,
    deleteProperty,
    getSurveyById,
    getCouponById,
    getApplicationById,
    markNotificationRead,
    toggleNotificationRead,
    markAllNotificationsRead,
    restoreNotificationsUnread,
    getNotificationSettings,
    saveNotificationSettings,
    getSupportConsultations,
    submitSupportConsultation
  };
})();
