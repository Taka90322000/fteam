/**
 * マチリク (Machiriku) - フォローしている物件一覧 (S04) コントローラー
 *
 * 将来のバックエンド(Java/DB)連携時は、本ファイル先頭の FollowRepository のみを
 * API呼び出しに差し替えることで、画面ロジックを変更せず移行できる構成とする。
 */
window.MachirikuFollowPages = (function () {
  const FOLLOW_ROUTES = {
    s04: "/jp/machiriku/servlet/follow/FollowList.action"
  };

  const RECENT_WINDOW_MS = 14 * 24 * 60 * 60 * 1000;
  const IMAGE_PLACEHOLDER = "assets/property-placeholder.svg";

  const PLACEHOLDER_SVG = `
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="2" ry="2"></rect>
      <circle cx="8.5" cy="10.5" r="1.5"></circle>
      <polyline points="21 15 16 10 5 19"></polyline>
    </svg>
  `;

  // =========================================================================
  // データアクセス窓口 (バックエンド/DAO 移行時の差し替え境界)
  // =========================================================================
  const FollowRepository = {
    getStore() {
      return window.MachirikuStore;
    },
    getData() {
      return window.MACHIRIKU_DATA || {};
    },
    getState() {
      return this.getStore()?.getState?.() || {};
    },
    isAuthenticated() {
      if (typeof window.MachirikuApp?.isUserAuthenticated === "function") {
        return window.MachirikuApp.isUserAuthenticated();
      }
      const user = this.getState()?.currentUser;
      if (user && typeof user.isLoggedIn === "boolean") return user.isLoggedIn;
      return typeof document !== "undefined" && document.body?.getAttribute("data-authenticated") === "true";
    },
    getCurrentRole() {
      const state = this.getState();
      return String(state.currentRole || state.currentUser?.role || "resident").toLowerCase();
    },
    getCurrentRoleLabel() {
      const state = this.getState();
      return state.currentUser?.roleName || state.currentRole || "地域住民";
    },
    setRole(role) {
      this.getStore()?.setRole?.(role);
    },
    getProperties() {
      return this.getState()?.properties || [];
    },
    getFollowedIds() {
      const ids = this.getState()?.currentUser?.followedProps;
      return Array.isArray(ids) ? ids : [];
    },
    getFollowedMeta(propId) {
      return this.getStore()?.getFollowedMeta?.(propId) || null;
    },
    toggleFollowProperty(propId) {
      return this.getStore()?.toggleFollowProperty?.(propId) || { success: false, followed: false };
    },
    restoreFollowProperty(propId, index, meta) {
      return this.getStore()?.restoreFollowProperty?.(propId, index, meta) || { success: false };
    },
    getStorageKey() {
      return this.getStore()?.getStorageKey?.() || "";
    }
  };

  // =========================================================================
  // 状態・共通ユーティリティ
  // =========================================================================
  const failedImages = new Set();
  let activeFilter = "all";
  let activeSort = "updated";
  let selectedPropId = null;
  let lastRemoved = null;
  let snackbarTimer = 0;
  let snackbarPaused = false;
  let lastTriggerEl = null;
  let hintFallbackBound = false;

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, c => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[c]));
  }

  function getContextPath() {
    if (typeof window !== "undefined" && window.__MACHIRIKU_CONTEXT_PATH__ !== undefined) {
      return String(window.__MACHIRIKU_CONTEXT_PATH__ || "").replace(/\/+$/, "");
    }
    const fromBody = typeof document !== "undefined" ? document.body?.getAttribute?.("data-context-path") : "";
    if (fromBody != null && fromBody !== "") return String(fromBody).replace(/\/+$/, "");
    if (typeof window !== "undefined" && window.location?.pathname?.startsWith("/machiriku")) {
      return "/machiriku";
    }
    return "";
  }

  function resolveAssetUrl(url) {
    if (!url) return "";
    const s = String(url);
    if (/^(?:https?:|data:|blob:|\/|\.\.\/)/i.test(s)) return s;
    const ctx = getContextPath();
    return ctx ? `${ctx}/${s.replace(/^\/+/, "")}` : s;
  }

  function resolveHomeHref() {
    const ctx = getContextPath();
    return `${ctx}/index.jsp#s01`;
  }

  function resolveDetailHref(propId) {
    const ctx = getContextPath();
    return `${ctx}/property/detail.jsp?id=${encodeURIComponent(propId)}`;
  }

  function resolveProgressHref(propId) {
    const ctx = getContextPath();
    return `${ctx}/matching/progress.jsp?id=${encodeURIComponent(propId)}`;
  }

  function formatRent(num) {
    return (Number(num) / 10000).toLocaleString("ja-JP", { maximumFractionDigits: 4 });
  }

  function formatArea(prop) {
    if (prop.areaTsubo != null && prop.areaTsubo !== "") {
      return `${prop.areaTsubo}坪`;
    }
    if (prop.areaSqm != null && prop.areaSqm !== "") {
      return `${prop.areaSqm}㎡`;
    }
    return "—";
  }

  function formatRentTile(prop, isProgress) {
    if (isProgress && (prop.status === "preparing" || prop.status === "opened")) {
      return "成約済み";
    }
    if (prop.rent == null || Number.isNaN(Number(prop.rent))) {
      return "要確認";
    }
    return `${formatRent(prop.rent)}万円`;
  }

  function isProgressProp(prop, state) {
    if (!prop) return false;
    if (["agreed", "preparing", "opened"].includes(prop.status)) return true;
    if (prop.storePlan) return true;
    return (state.openingPlans || []).some(pl => pl && pl.propId === prop.id && pl.publicationStatus === "PUBLISHED");
  }

  function resolveStoreName(prop, state) {
    const publishedPlan = (state.openingPlans || []).find(
      pl => pl && pl.propId === prop.id && pl.publicationStatus === "PUBLISHED" && String(pl.storeName || "").trim()
    );
    const anyName = String(
      prop.storePlan?.storeName ||
      publishedPlan?.storeName ||
      prop.contractedStoreName ||
      ""
    ).trim();
    return anyName && anyName !== prop.title ? anyName : "";
  }

  function getDateMs(value) {
    if (!value) return 0;
    const ms = Date.parse(String(value));
    return Number.isFinite(ms) ? ms : 0;
  }

  function formatFullDate(ms) {
    if (!ms) return "";
    const d = new Date(ms);
    if (Number.isNaN(d.getTime())) return "";
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}/${m}/${day}更新`;
  }

  function buildRelativeNote(prop, state, isProgress, storeName, latestMeta = {}) {
    const plans = (state.openingPlans || []).filter(pl => pl && pl.propId === prop.id && pl.publicationStatus === "PUBLISHED");
    const latestPlan = plans.slice().sort((a, b) => getDateMs(b.publishedAt || b.updatedAt || b.createdAt) - getDateMs(a.publishedAt || a.updatedAt || a.createdAt))[0];
    const propCoupons = (state.coupons || []).filter(c => c && c.propId === prop.id && c.status === "active");

    if (isProgress) {
      const openDate = prop.storePlan?.openDate || latestPlan?.openDate || "";
      if (prop.status === "opened") {
        return propCoupons.length > 0
          ? "営業中・利用できるクーポン配信あり"
          : (openDate ? `${openDate.replace(/-/g, "/")} 開店済み` : "営業中・開店のようすを公開中");
      }
      if (openDate) {
        return propCoupons.length > 0
          ? `${openDate.replace(/-/g, "/")} オープン予定・限定クーポン配信あり`
          : `${openDate.replace(/-/g, "/")} オープン予定・準備状況を確認できます`;
      }
      if (latestPlan?.title) {
        return `最新レポート：${latestPlan.title}`;
      }
      return storeName ? `${storeName} の開店準備が進んでいます` : "開店準備の続報を確認できます";
    }

    const { latestNotifMs = 0, latestVoiceMs = 0, latestAppMs = 0 } = latestMeta;
    const relatedNotifs = (state.notifications || []).filter(
      n => n && n.type !== "vote" && (n.propId === prop.id || n.linkParams?.id === prop.id || n.linkParams?.propId === prop.id)
    );
    if (relatedNotifs.length > 0 && latestNotifMs >= Math.max(latestVoiceMs, latestAppMs)) {
      const latestNotif = relatedNotifs[0];
      if (latestNotif.title) return latestNotif.title;
    }

    const relatedApps = (state.applications || []).filter(a => a && a.propId === prop.id && a.status !== "rejected" && a.status !== "withdrawn");
    if (relatedApps.length > 0) {
      return `出店応募・相談 ${relatedApps.length}件`;
    }

    const voices = Array.isArray(prop.residentVoices) ? prop.residentVoices : [];
    if (voices.length > 0) {
      return `住民の声 ${voices.length}件`;
    }

    const votesCount = Number(prop.votesCount || 0);
    if (votesCount > 0) {
      return `住民からの要望 ${votesCount.toLocaleString("ja-JP")}票を集計中`;
    }
    return "現在、要望投票を受付中";
  }

  function resolveUserVote(prop, state) {
    const entry = state.currentUser?.votedProps?.[prop.id];
    if (!entry) return null;
    const subcats = FollowRepository.getData().SUBCATS || {};
    const rawRanks = Array.isArray(entry.ranks) ? entry.ranks.filter(Boolean) : [];
    const labels = rawRanks.map(subcatId => {
      if (subcats[subcatId]?.name) return subcats[subcatId].name;
      const hit = (prop.topDemands || []).find(d => d && d.subcatId === subcatId);
      return hit?.label || "";
    }).filter(Boolean);
    return {
      labels,
      primaryLabel: labels[0] || "",
      hasMultiple: labels.length > 1,
      date: entry.date || "",
      cardText: labels[0]
        ? `自分の投票：${labels[0]}${labels.length > 1 ? " ほか" : ""}`
        : "この物件に投票済み",
      detailText: labels.length
        ? `自分の投票：${labels.map((l, idx) => `第${idx + 1}希望 ${l}`).join(" ／ ")}`
        : "この物件に投票済みです"
    };
  }

  function shortStatusLabel(prop, isProgress) {
    if (!prop) return isProgress ? "開店準備中" : "要望受付中";
    if (prop.status === "opened") return "開店済";
    if (prop.status === "preparing") return "開店準備中";
    if (prop.status === "agreed") return "契約手続き中";
    if (prop.status === "reviewing") return "出店審査中";
    if (prop.status === "listed" || prop.status === "voting") return "要望受付中";
    const raw = String(prop.statusLabel || "").trim();
    if (!raw || raw === "募集中") return isProgress ? "開店準備中" : "要望受付中";
    const stripped = raw.replace(/[（(][^）)]*[）)]\s*$/, "").trim();
    return stripped === "募集中" ? "要望受付中" : (stripped || raw);
  }

  function buildItem(prop, state, followIndex) {
    const subcats = FollowRepository.getData().SUBCATS || {};
    const isProgress = isProgressProp(prop, state);
    const storeName = resolveStoreName(prop, state);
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

    const rawCover = prop.coverImage || (prop.gallery && prop.gallery[0] && (prop.gallery[0].url || prop.gallery[0].localPath)) || "";
    const resolvedCover = rawCover ? resolveAssetUrl(rawCover) : "";
    const hasImage = Boolean(rawCover) && rawCover !== IMAGE_PLACEHOLDER && !failedImages.has(rawCover) && !failedImages.has(resolvedCover);

    const statusLabel = prop.statusLabel || (isProgress ? (prop.status === "opened" ? "開店済" : "開店準備中") : "要望受付中");
    const shortLabel = shortStatusLabel(prop, isProgress);
    const showStoreDecided = isProgress && Boolean(storeName);

    const userVote = resolveUserVote(prop, state);
    const latestPlanMs = (state.openingPlans || [])
      .filter(pl => pl && pl.propId === prop.id && pl.publicationStatus === "PUBLISHED")
      .reduce((max, pl) => Math.max(max, getDateMs(pl.publishedAt || pl.updatedAt || pl.createdAt)), 0);
    const storePlanMs = getDateMs(prop.storePlan?.publishedAt || prop.storePlan?.updatedAt);
    const latestNotifMs = (state.notifications || [])
      .filter(n => n && n.type !== "vote" && (n.propId === prop.id || n.linkParams?.id === prop.id || n.linkParams?.propId === prop.id))
      .reduce((max, n) => Math.max(max, getDateMs(n.createdAt || n.date)), 0);
    const latestVoiceMs = (prop.residentVoices || []).reduce((max, v) => Math.max(max, getDateMs(v?.date)), 0);
    const latestAppMs = (state.applications || [])
      .filter(a => a && a.propId === prop.id)
      .reduce((max, a) => Math.max(max, getDateMs(a.updatedAt || a.submittedAt || a.createdAt)), 0);
    const propUpdatedMs = getDateMs(prop.updatedAt);
    const propertyUpdatedMs = Math.max(latestPlanMs, storePlanMs, latestNotifMs, latestVoiceMs, latestAppMs, propUpdatedMs);
    const sourceUpdatedMs = getDateMs(prop.source?.listingUpdatedAt || prop.source?.retrievedAt);
    const updatedAtMs = propertyUpdatedMs || sourceUpdatedMs;
    const nowMs = Date.now();
    const isRecentUpdate = propertyUpdatedMs > 0 && (nowMs - propertyUpdatedMs) <= RECENT_WINDOW_MS && (propertyUpdatedMs - nowMs) <= 86400000;

    const meta = FollowRepository.getFollowedMeta(prop.id);
    const followedAtMs = getDateMs(meta?.followedAt);

    const ranking = demands.slice(0, 3).map((d, idx) => ({
      label: `${idx + 1}位 ${d.label || subcats[d.subcatId]?.name || "希望業種"}`,
      votes: `${Number(d.votes || 0).toLocaleString("ja-JP")}票`
    }));

    return {
      id: prop.id,
      prop,
      title: prop.title || "物件名未設定",
      address: prop.address || "住所未設定",
      statusGroup: isProgress ? "progress" : "recruiting",
      statusLabel,
      shortStatusLabel: shortLabel,
      showStoreDecided,
      score: Number(prop.demandScore || 0),
      demandBoxLabel: showStoreDecided ? "出店決定・予定店舗" : "いま1位の要望",
      topDemandLabel: showStoreDecided
        ? storeName
        : (topDemand ? (topDemand.label || subcats[topDemand.subcatId]?.name || "希望業種") : "まだ投票がありません"),
      topVotes: showStoreDecided ? 0 : topVotes,
      totalVotes,
      ratio: showStoreDecided ? 100 : topRatio,
      userVote,
      userVoted: Boolean(userVote),
      updateNote: buildRelativeNote(prop, state, isProgress, storeName, { latestNotifMs, latestVoiceMs, latestAppMs }),
      updatedDateText: formatFullDate(updatedAtMs),
      isRecentUpdate,
      areaText: formatArea(prop),
      rentText: formatRentTile(prop, isProgress),
      imageUrl: hasImage ? resolvedCover : "",
      hasImage,
      ranking,
      updatedAtMs,
      followedAtMs,
      followIndex,
      hasProgressPage: isProgress
    };
  }

  function getItems() {
    const state = FollowRepository.getState();
    const properties = FollowRepository.getProperties();
    const followedIds = FollowRepository.getFollowedIds();
    const items = [];
    followedIds.forEach((id, idx) => {
      const prop = properties.find(p => p && p.id === id);
      if (prop) items.push(buildItem(prop, state, idx));
    });
    return items;
  }

  // =========================================================================
  // 通知スナックバー / ダイアログ補助
  // =========================================================================
  function supportsPopover() {
    return typeof HTMLElement !== "undefined" && Object.hasOwn(HTMLElement.prototype, "popover");
  }

  function announce(message) {
    if (typeof document === "undefined") return;
    if (typeof document.ariaNotify === "function") {
      document.ariaNotify(message);
      return;
    }
    const announcer = document.getElementById("s04-live-announcer");
    if (announcer) {
      announcer.textContent = "";
      setTimeout(() => {
        announcer.textContent = message;
      }, 30);
    }
  }

  function clearSnackbarTimer() {
    if (snackbarTimer) {
      clearTimeout(snackbarTimer);
      snackbarTimer = 0;
    }
  }

  function scheduleSnackbarHide() {
    clearSnackbarTimer();
    if (snackbarPaused) return;
    snackbarTimer = setTimeout(() => {
      const snackbar = document.getElementById("s04-snackbar");
      if (snackbar && snackbar.contains(document.activeElement)) return;
      hideSnackbar(false);
    }, 6000);
  }

  function hideSnackbar(restoreFocus = false) {
    clearSnackbarTimer();
    const snackbar = document.getElementById("s04-snackbar");
    if (!snackbar) return;
    const hadFocus = snackbar.contains(document.activeElement);
    if (supportsPopover() && typeof snackbar.hidePopover === "function") {
      try {
        if (snackbar.matches(":popover-open")) snackbar.hidePopover();
      } catch (_) {}
    }
    snackbar.classList.remove("is-visible");
    if (restoreFocus && hadFocus && lastTriggerEl && lastTriggerEl.isConnected) {
      lastTriggerEl.focus();
    }
  }

  function showSnackbar(message, canUndo = false) {
    const snackbar = document.getElementById("s04-snackbar");
    const textEl = document.getElementById("s04-snackbar-text");
    const undoBtn = document.getElementById("s04-btn-undo");
    if (!snackbar || !textEl) return;

    const dialog = document.getElementById("s04-detail-dialog");
    if (dialog && dialog.open) return;

    textEl.textContent = message;
    if (undoBtn) undoBtn.hidden = !canUndo;
    if (supportsPopover() && typeof snackbar.showPopover === "function") {
      try {
        if (!snackbar.matches(":popover-open")) snackbar.showPopover();
      } catch (_) {}
    }
    snackbar.classList.add("is-visible");
    announce(canUndo ? `${message}。元に戻す操作が利用できます。` : message);
    snackbarPaused = false;
    scheduleSnackbarHide();
  }

  function bindDialogLightDismiss(dialog) {
    if (!dialog || dialog.dataset?.lightDismissBound === "true") return;
    if (typeof HTMLDialogElement !== "undefined" && "closedBy" in HTMLDialogElement.prototype) return;
    if (dialog.dataset) dialog.dataset.lightDismissBound = "true";
    const isOutside = (ev) => {
      const r = dialog.getBoundingClientRect();
      return ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom;
    };
    let pressedOutside = false;
    dialog.addEventListener("pointerdown", (ev) => {
      pressedOutside = isOutside(ev);
    });
    dialog.addEventListener("pointerup", (ev) => {
      if (pressedOutside && isOutside(ev)) dialog.close("dismiss");
    });
  }

  function openDetailModal(propId) {
    const dialog = document.getElementById("s04-detail-dialog");
    if (!dialog) return;
    const item = getItems().find(it => it.id === propId);
    if (!item) return;

    selectedPropId = propId;
    hideSnackbar(false);

    const imgEl = document.getElementById("s04-detail-img");
    const placeholderEl = document.getElementById("s04-detail-img-placeholder");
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
        imgEl.removeAttribute("src");
        imgEl.alt = "";
        imgEl.hidden = true;
        placeholderEl.hidden = false;
      }
    }

    const titleEl = document.getElementById("s04-detail-title");
    if (titleEl) titleEl.textContent = item.title;
    const addressEl = document.getElementById("s04-detail-address");
    if (addressEl) addressEl.textContent = item.address;

    const myVoteEl = document.getElementById("s04-detail-my-vote");
    if (myVoteEl) {
      if (item.userVote) {
        myVoteEl.textContent = item.userVote.detailText;
        myVoteEl.hidden = false;
      } else {
        myVoteEl.textContent = "";
        myVoteEl.hidden = true;
      }
    }

    const specsEl = document.getElementById("s04-detail-specs");
    if (specsEl) {
      const votesTileText = item.totalVotes > 0 ? `${item.totalVotes.toLocaleString("ja-JP")}票` : "受付中";
      specsEl.innerHTML = `
        <div class="s04-spec-tile"><span>ステータス</span><strong>${escapeHtml(item.shortStatusLabel)}</strong></div>
        <div class="s04-spec-tile"><span>総投票数</span><strong>${escapeHtml(votesTileText)}</strong></div>
        <div class="s04-spec-tile"><span>広さ / 賃料</span><strong>${escapeHtml(item.areaText)} / ${escapeHtml(item.rentText)}</strong></div>
      `;
    }

    const scoreAuxVal = document.getElementById("s04-detail-score-val");
    if (scoreAuxVal) scoreAuxVal.textContent = `${item.score.toFixed(1)}pt`;

    const rankingEl = document.getElementById("s04-detail-ranking");
    if (rankingEl) {
      rankingEl.innerHTML = item.ranking.length
        ? item.ranking.map(r => `<div class="s04-ranking-row"><span>${escapeHtml(r.label)}</span><strong>${escapeHtml(r.votes)}</strong></div>`).join("")
        : '<p class="s04-ranking-empty">まだ投票がありません。物件詳細ページから希望業種を投票できます。</p>';
    }

    const progressLink = document.getElementById("s04-detail-progress-link");
    if (progressLink) {
      progressLink.hidden = !item.hasProgressPage;
      progressLink.href = resolveProgressHref(item.id);
    }

    const detailLink = document.getElementById("s04-btn-modal-detail");
    if (detailLink) detailLink.href = resolveDetailHref(item.id);

    if (typeof dialog.showModal === "function") {
      dialog.returnValue = "";
      dialog.showModal();
    }
  }

  function removeFollow(propId, triggerEl = null) {
    const followedIds = FollowRepository.getFollowedIds();
    const index = followedIds.indexOf(propId);
    if (index === -1) return;
    const prop = FollowRepository.getProperties().find(p => p && p.id === propId);
    const meta = FollowRepository.getFollowedMeta(propId);
    lastRemoved = {
      propId,
      index,
      meta,
      title: prop?.title || "選択した物件"
    };
    lastTriggerEl = triggerEl || document.activeElement || null;

    const dialog = document.getElementById("s04-detail-dialog");
    if (dialog && dialog.open) dialog.close("unfollow");

    FollowRepository.toggleFollowProperty(propId);
    showSnackbar(`「${lastRemoved.title}」のフォローを解除しました`, true);
  }

  function updateRoleNotice() {
    const noticeEl = document.getElementById("s04-role-notice");
    if (!noticeEl) return;
    const curRole = FollowRepository.getCurrentRole();
    const isResident = curRole === "resident";
    noticeEl.hidden = isResident;
    if (isResident) return;

    const isAuth = FollowRepository.isAuthenticated();
    const roleLabel = FollowRepository.getCurrentRoleLabel();
    const textEl = noticeEl.querySelector("[data-role-notice-text]");
    if (textEl) {
      textEl.textContent = isAuth
        ? `現在【${roleLabel}】アカウントでログイン中です。この画面の主な対象ロールは【地域住民】です。`
        : `現在【${roleLabel}】視点で表示中です。この画面の主な対象ロールは【地域住民】です。`;
    }
    const switchBtn = document.getElementById("s04-role-switch-btn");
    if (switchBtn) {
      switchBtn.hidden = isAuth;
      if (switchBtn.dataset.bound !== "true") {
        switchBtn.dataset.bound = "true";
        switchBtn.addEventListener("click", () => {
          if (FollowRepository.isAuthenticated()) return;
          FollowRepository.setRole("resident");
        });
      }
    }
  }

  // =========================================================================
  // 描画・同期・ライフサイクル
  // =========================================================================
  function sync() {
    if (typeof document === "undefined") return;
    const section = document.getElementById("s04-section");
    if (!section) return;

    updateRoleNotice();

    const items = getItems();
    const total = items.length;
    const recCount = items.filter(it => it.statusGroup === "recruiting").length;
    const progCount = items.filter(it => it.statusGroup === "progress").length;

    const badgeEl = document.getElementById("s04-total-count-badge");
    const cAll = document.getElementById("s04-count-all");
    const cRec = document.getElementById("s04-count-recruiting");
    const cProg = document.getElementById("s04-count-progress");
    if (badgeEl) badgeEl.textContent = `${total}件`;
    if (cAll) cAll.textContent = String(total);
    if (cRec) cRec.textContent = String(recCount);
    if (cProg) cProg.textContent = String(progCount);

    section.querySelectorAll("[data-s04-filter]").forEach(btn => {
      const isActive = btn.getAttribute("data-s04-filter") === activeFilter;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-pressed", String(isActive));
    });

    const sortSelect = document.getElementById("s04-sort-select");
    if (sortSelect && sortSelect.value !== activeSort) {
      sortSelect.value = activeSort;
    }

    const exploreStrip = document.getElementById("s04-explore-strip");
    if (exploreStrip) exploreStrip.hidden = total === 0;

    const grid = document.getElementById("s04-property-grid");
    if (!grid) return;

    const filtered = items
      .filter(it => activeFilter === "all" || it.statusGroup === activeFilter)
      .slice()
      .sort((a, b) => {
        if (activeSort === "votes") return b.totalVotes - a.totalVotes || b.updatedAtMs - a.updatedAtMs || a.followIndex - b.followIndex;
        if (activeSort === "updated") return b.updatedAtMs - a.updatedAtMs || b.totalVotes - a.totalVotes || a.followIndex - b.followIndex;
        if (a.followedAtMs && b.followedAtMs && a.followedAtMs !== b.followedAtMs) {
          return a.followedAtMs - b.followedAtMs;
        }
        return a.followIndex - b.followIndex;
      });

    if (filtered.length === 0) {
      const homeHref = resolveHomeHref();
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
        <div class="s04-prop-media${item.hasImage ? "" : " is-empty"}">
          ${item.hasImage
            ? `<img src="${escapeHtml(item.imageUrl)}" alt="${escapeHtml(item.title)}の外観" loading="lazy" decoding="async" referrerpolicy="no-referrer">`
            : `<div class="s04-media-placeholder" aria-hidden="true">${PLACEHOLDER_SVG}<span>写真未登録</span></div>`}
          <div class="s04-media-overlay-top">
            <span class="s04-status-pill${item.statusGroup === "progress" ? " is-prep" : ""}" title="${escapeHtml(item.statusLabel)}">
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
              ${item.topVotes > 0 ? `<span class="s04-demand-votes">${item.topVotes.toLocaleString("ja-JP")}票<small class="s04-demand-share">（全体の${item.ratio}%）</small></span>` : ""}
            </div>
            <div class="s04-demand-bar-track" aria-hidden="true">
              <div class="s04-demand-bar-fill" style="width:${item.ratio}%;"></div>
            </div>
            <div class="s04-update-note${item.isRecentUpdate ? " is-recent" : ""}">
              ${item.isRecentUpdate ? '<span class="s04-update-dot" aria-hidden="true"></span><span class="s04-new-badge">新着</span>' : ""}
              <span class="s04-update-text">${escapeHtml(item.updateNote)}</span>
            </div>
          </div>
          <div class="s04-prop-footer">
            <div class="s04-footer-meta">
              <span class="s04-footer-votes">${item.totalVotes > 0 ? `総投票 <strong>${item.totalVotes.toLocaleString("ja-JP")}票</strong>` : "投票受付中"}</span>
              ${item.updatedDateText ? `<span class="s04-footer-sep" aria-hidden="true">・</span><span class="s04-footer-date">${escapeHtml(item.updatedDateText)}</span>` : ""}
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
    `).join("");

    grid.querySelectorAll(".s04-prop-media img").forEach(img => {
      img.addEventListener("error", () => {
        const media = img.closest(".s04-prop-media");
        if (!media) return;
        failedImages.add(img.getAttribute("src") || "");
        img.remove();
        media.classList.add("is-empty");
        const placeholder = document.createElement("div");
        placeholder.className = "s04-media-placeholder";
        placeholder.setAttribute("aria-hidden", "true");
        placeholder.innerHTML = `${PLACEHOLDER_SVG}<span>写真未登録</span>`;
        media.insertBefore(placeholder, media.firstChild);
      }, { once: true });
    });
  }

  function hydrateListPage() {
    if (typeof document === "undefined") return false;
    const section = document.getElementById("s04-section");
    if (!section) return false;

    if (section.dataset.s04Bound !== "true") {
      section.dataset.s04Bound = "true";

      const grid = document.getElementById("s04-property-grid");
      if (grid) {
        grid.addEventListener("click", (e) => {
          const unfollowBtn = e.target.closest("[data-s04-unfollow-id]");
          if (unfollowBtn) {
            e.preventDefault();
            e.stopPropagation();
            removeFollow(unfollowBtn.getAttribute("data-s04-unfollow-id"), unfollowBtn);
            return;
          }
          const showAllBtn = e.target.closest("[data-s04-show-all]");
          if (showAllBtn) {
            activeFilter = "all";
            sync();
            return;
          }
          const openBtn = e.target.closest("[data-s04-open-id]");
          if (openBtn) {
            openDetailModal(openBtn.getAttribute("data-s04-open-id"));
          }
        });
        grid.addEventListener("keydown", (e) => {
          if (e.key === "Escape") {
            const btn = e.target.closest(".s04-follow-icon-btn");
            if (btn) btn.classList.add("is-tip-dismissed");
          }
        });
        grid.addEventListener("pointerleave", (e) => {
          const wrap = e.target.closest?.(".s04-follow-action-wrap");
          const btn = wrap?.querySelector(".s04-follow-icon-btn");
          if (btn) btn.classList.remove("is-tip-dismissed");
        }, true);
        grid.addEventListener("focusout", (e) => {
          const btn = e.target.closest(".s04-follow-icon-btn");
          if (btn) btn.classList.remove("is-tip-dismissed");
        });
      }

      if (!hintFallbackBound && typeof document !== "undefined") {
        hintFallbackBound = true;
        const probe = document.createElement("div");
        if ("popover" in probe) {
          probe.popover = "hint";
          if (probe.popover !== "hint") {
            document.addEventListener("beforetoggle", ({ target, newState }) => {
              const isS04Toggletip = target?.id === "s04-score-help-tip" && target.getAttribute("popover") === "hint";
              if (newState === "open" && isS04Toggletip) {
                target.popover = "auto";
              }
            }, true);
          }
        }
        document.addEventListener("toggle", (ev) => {
          if (ev.target?.id !== "s04-score-help-tip") return;
          const helpBtn = document.getElementById("s04-score-help-btn");
          if (helpBtn) helpBtn.setAttribute("aria-expanded", String(ev.newState === "open"));
        }, true);
      }

      section.querySelectorAll("[data-s04-filter]").forEach(btn => {
        btn.addEventListener("click", () => {
          activeFilter = btn.getAttribute("data-s04-filter") || "all";
          sync();
        });
      });

      const sortSelect = document.getElementById("s04-sort-select");
      if (sortSelect) {
        sortSelect.addEventListener("change", () => {
          activeSort = sortSelect.value || "updated";
          sync();
        });
      }

      const dialog = document.getElementById("s04-detail-dialog");
      if (dialog) {
        bindDialogLightDismiss(dialog);
        dialog.addEventListener("close", () => {
          dialog.returnValue = "";
          selectedPropId = null;
        });
      }

      const closeDetailBtn = document.getElementById("s04-btn-close-detail");
      if (closeDetailBtn && dialog) {
        closeDetailBtn.addEventListener("click", () => dialog.close("close"));
      }

      const modalUnfollowBtn = document.getElementById("s04-btn-modal-unfollow");
      if (modalUnfollowBtn) {
        modalUnfollowBtn.addEventListener("click", () => {
          if (selectedPropId) removeFollow(selectedPropId, modalUnfollowBtn);
        });
      }

      const snackbar = document.getElementById("s04-snackbar");
      if (snackbar) {
        snackbar.addEventListener("mouseenter", () => {
          snackbarPaused = true;
          clearSnackbarTimer();
        });
        snackbar.addEventListener("mouseleave", () => {
          snackbarPaused = false;
          if (!snackbar.contains(document.activeElement)) scheduleSnackbarHide();
        });
        snackbar.addEventListener("focusin", () => {
          snackbarPaused = true;
          clearSnackbarTimer();
        });
        snackbar.addEventListener("focusout", (ev) => {
          if (!snackbar.contains(ev.relatedTarget)) {
            snackbarPaused = false;
            scheduleSnackbarHide();
          }
        });
      }

      const undoBtn = document.getElementById("s04-btn-undo");
      if (undoBtn) {
        undoBtn.addEventListener("click", () => {
          if (!lastRemoved) return;
          const restored = lastRemoved;
          lastRemoved = null;
          hideSnackbar(true);
          FollowRepository.restoreFollowProperty(restored.propId, restored.index, restored.meta);
          announce(`「${restored.title}」のフォローを元に戻しました。`);
        });
      }

      const snackbarCloseBtn = document.getElementById("s04-btn-snackbar-close");
      if (snackbarCloseBtn) {
        snackbarCloseBtn.addEventListener("click", () => hideSnackbar(true));
      }

      if (typeof window !== "undefined" && section.dataset.s04StorageBound !== "true") {
        section.dataset.s04StorageBound = "true";
        const storageKey = FollowRepository.getStorageKey();
        window.addEventListener("storage", (ev) => {
          if (!storageKey || ev.key === storageKey) sync();
        });
      }
    }

    sync();
    return true;
  }

  function destroy() {
    hideSnackbar(false);
    selectedPropId = null;
    lastTriggerEl = null;
    const dialog = typeof document !== "undefined" ? document.getElementById("s04-detail-dialog") : null;
    if (dialog && dialog.open) {
      try { dialog.close("navigate"); } catch (_) {}
    }
  }

  function hydrate(screenId) {
    if (String(screenId || "").toLowerCase() === "s04") {
      return hydrateListPage();
    }
    return false;
  }

  function supports(screenId) {
    return Object.prototype.hasOwnProperty.call(FOLLOW_ROUTES, String(screenId || "").toLowerCase());
  }

  return {
    supports,
    hydrate,
    sync,
    destroy
  };
})();
