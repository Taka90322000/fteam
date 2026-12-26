/**
 * マチリク (Machiriku) - お知らせ / 通知一覧 (S06)・通知の設定 (S19) コントローラー
 *
 * 将来のバックエンド(Java/DB)連携時は、本ファイル先頭の NotifyRepository のみを
 * API呼び出しに差し替えることで、画面ロジックを変更せず移行できる構成とする。
 */
window.MachirikuNotifyPages = (function () {
  const NOTIFY_ROUTES = {
    s06: "/jp/machiriku/servlet/notification/NotificationList.action",
    s19: "/jp/machiriku/servlet/notification/NotificationSettings.action"
  };

  // =========================================================================
  // データアクセス窓口 (バックエンド/DAO 移行時の差し替え境界)
  // =========================================================================
  const NotifyRepository = {
    getStore() {
      return window.MachirikuStore;
    },
    getState() {
      return this.getStore()?.getState?.() || {};
    },
    isAuthenticated() {
      if (typeof window.MachirikuApp?.isUserAuthenticated === "function") {
        return Boolean(window.MachirikuApp.isUserAuthenticated());
      }
      if (typeof document !== "undefined" && document.body) {
        return document.body.getAttribute("data-authenticated") === "true";
      }
      return false;
    },
    getNotifications() {
      const list = this.getState()?.notifications;
      return Array.isArray(list) ? list : [];
    },
    getCouponById(id) {
      return this.getStore()?.getCouponById?.(id) || null;
    },
    markNotificationRead(notifId) {
      return this.getStore()?.markNotificationRead?.(notifId) || { changed: false, notification: null };
    },
    toggleNotificationRead(notifId) {
      return this.getStore()?.toggleNotificationRead?.(notifId) || { changed: false, notification: null };
    },
    markAllNotificationsRead() {
      return this.getStore()?.markAllNotificationsRead?.() || [];
    },
    restoreNotificationsUnread(ids) {
      return this.getStore()?.restoreNotificationsUnread?.(ids) || 0;
    },
    getNotificationSettings() {
      return this.getStore()?.getNotificationSettings?.()
        || { email: true, line: true, sms: false, area: "central-all", updatedAt: null };
    },
    saveNotificationSettings(nextSettings) {
      return this.getStore()?.saveNotificationSettings?.(nextSettings)
        || { success: false, settings: nextSettings };
    },
    getStorageKey() {
      return this.getStore()?.getStorageKey?.() || "";
    }
  };

  // =========================================================================
  // 状態・共通ユーティリティ
  // =========================================================================
  let activeFilter = "all";
  let undoSnapshot = null;
  let snackbarTimer = 0;
  let snackbarPaused = false;
  let snackbarDuration = 4200;
  let skipNextSync = false;

  const LEGACY_PREFIX_RE = /^【(?:投票完了|新規出店応募|応募ステータス更新|出店オファー|オファー承諾|オファー辞退|契約記録保存|引渡し完了|受領確認済|引渡し確認済|開店のお知らせ|開店のようす更新|開店のようす公開|PR掲載開始)】\s*/;

  function supports(screenId) {
    return Object.prototype.hasOwnProperty.call(NOTIFY_ROUTES, String(screenId || "").toLowerCase());
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, c => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[c]));
  }

  function supportsPopover() {
    if (typeof HTMLElement === "undefined") return false;
    return "popover" in HTMLElement.prototype;
  }

  function getContextPath() {
    if (typeof window !== "undefined" && window.__MACHIRIKU_CONTEXT_PATH__ !== undefined) {
      return String(window.__MACHIRIKU_CONTEXT_PATH__ || "").replace(/\/+$/, "");
    }
    return String(document.body?.getAttribute?.("data-context-path") || "").replace(/\/+$/, "");
  }

  function buildUrl(screenId, params = {}) {
    if (typeof window !== "undefined" && typeof window.MachirikuApp?.buildScreenUrl === "function") {
      return window.MachirikuApp.buildScreenUrl(screenId, params);
    }
    const base = getContextPath();
    const qs = Object.keys(params || {})
      .filter(k => params[k] !== undefined && params[k] !== null && String(params[k]) !== "")
      .map(k => `${encodeURIComponent(k)}=${encodeURIComponent(params[k])}`)
      .join("&");
    const id = String(screenId || "s01").toLowerCase();
    if (id === "s16") return `${base}/jp/machiriku/servlet/auth/Login.action`;
    if (id === "s06") return `${base}${NOTIFY_ROUTES.s06}${qs ? `?${qs}` : ""}`;
    if (id === "s19") return `${base}${NOTIFY_ROUTES.s19}${qs ? `?${qs}` : ""}`;
    if (id === "s21") return `${base}/jp/machiriku/servlet/support/SupportService.action${qs ? `?${qs}` : ""}`;
    return `${base}/index.jsp#${id}${qs ? `?${qs}` : ""}`;
  }

  function formatTimestamp(rawIso, fallbackText) {
    if (rawIso) {
      const d = new Date(rawIso);
      if (!Number.isNaN(d.getTime())) {
        const pad = num => String(num).padStart(2, "0");
        return {
          label: `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`,
          iso: d.toISOString()
        };
      }
    }
    return {
      label: String(fallbackText || ""),
      iso: ""
    };
  }

  function formatDateLabel(rawDate) {
    const m = String(rawDate || "").trim().match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
    if (!m) return String(rawDate || "").trim();
    return `${m[1]}/${m[2].padStart(2, "0")}/${m[3].padStart(2, "0")}`;
  }

  function getIconSvg(iconType) {
    if (iconType === "coupon") {
      return `
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v3a2 2 0 0 0 0 4v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-3a2 2 0 0 0 0-4V7z"></path>
          <line x1="9" y1="5" x2="9" y2="19" stroke-dasharray="2 2"></line>
        </svg>
      `;
    }
    if (iconType === "vote") {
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

  function resolveDestination(n) {
    const rawScreen = String(n?.linkScreen || "").trim().toLowerCase();
    if (!rawScreen || !/^[a-z0-9]+$/.test(rawScreen)) {
      return { screenId: "", params: {}, href: "" };
    }
    const cleanParams = {};
    if (n?.linkParams && typeof n.linkParams === "object" && !Array.isArray(n.linkParams)) {
      Object.keys(n.linkParams).forEach(k => {
        const v = n.linkParams[k];
        if (v !== undefined && v !== null && String(v) !== "") {
          cleanParams[k] = String(v);
        }
      });
    }
    if (!cleanParams.id && n?.targetId && ["o10", "s10", "s02", "s05", "s30", "s26", "s14"].includes(rawScreen)) {
      cleanParams.id = String(n.targetId);
    }
    if (!cleanParams.propId && n?.propId && ["o10", "s13", "s14", "s15"].includes(rawScreen)) {
      cleanParams.propId = String(n.propId);
    }
    let screenId = rawScreen;
    if ((rawScreen === "o03" || rawScreen === "s10") && cleanParams.id) {
      screenId = "o10";
    }
    return { screenId, params: cleanParams, href: buildUrl(screenId, cleanParams) };
  }

  function normalizeLegacyCopy(type, rawTitle, rawBody, n) {
    let title = String(rawTitle || "").replace(LEGACY_PREFIX_RE, "");
    let body = String(rawBody || "");

    if (type === "coupon" && title === "アンケートへのご回答ありがとうございました") {
      const couponObj = n?.targetId ? NotifyRepository.getCouponById(n.targetId) : null;
      if (couponObj) {
        title = `『${couponObj.storeName}』${couponObj.discountValue}クーポンを獲得`;
        const expireLabel = formatDateLabel(couponObj.expireDate);
        body = `アンケートへのご回答ありがとうございます。特典「${couponObj.title || couponObj.discountValue}」を進呈しました${expireLabel ? `（有効期限：${expireLabel}まで）` : ""}。`;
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

  function normalizeNotification(n) {
    const type = String(n?.type || "system").toLowerCase();
    const dest = resolveDestination(n);
    const ts = formatTimestamp(n?.createdAt, n?.date);
    const copy = normalizeLegacyCopy(type, n?.title, n?.body, n);

    let category = "property";
    let iconType = "progress";
    let categoryLabel = "物件・お知らせ";
    let actionLabel = "詳細を見る";

    if (type === "coupon") {
      category = "coupon";
      iconType = "coupon";
      categoryLabel = "クーポン獲得";
      actionLabel = "クーポンを確認する";
    } else if (type === "vote") {
      category = "property";
      iconType = "vote";
      categoryLabel = "投票完了";
      actionLabel = "物件の詳細を見る";
    } else if (type === "progress") {
      category = "property";
      iconType = "progress";
      categoryLabel = "開店の動き";
      actionLabel = dest.screenId === "s15" ? "出店計画を作成する" : "開店のようすを見る";
    } else if (type === "application") {
      category = "property";
      iconType = "progress";
      categoryLabel = "出店応募";
      actionLabel = "申込の詳細を確認する";
    } else if (type === "offer") {
      category = "property";
      iconType = "progress";
      categoryLabel = "出店オファー";
      actionLabel = dest.screenId === "s13" ? "オファー履歴を確認する" : "オファーを確認する";
    } else if (type === "contract") {
      category = "property";
      iconType = "progress";
      categoryLabel = "契約・引渡し";
      actionLabel = "契約・引渡しを確認する";
    } else if (type === "survey") {
      category = "property";
      iconType = "vote";
      categoryLabel = "アンケート";
      actionLabel = "アンケートを確認する";
    }

    return {
      id: String(n?.id || ""),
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

  function getNormalizedNotifications() {
    return NotifyRepository.getNotifications().map(normalizeNotification);
  }

  function filterNotifications(items) {
    return items.filter(n => {
      if (activeFilter === "unread") return !n.isRead;
      if (activeFilter === "coupon") return n.category === "coupon";
      if (activeFilter === "property") return n.category === "property";
      return true;
    });
  }

  function buildListHtml(items, totalCount) {
    if (items.length === 0) {
      if (totalCount === 0) {
        const homeHref = buildUrl("s01");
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
      const isUnreadEmpty = activeFilter === "unread";
      return `
        <li class="s06-empty-state">
          <div class="s06-empty-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
              <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
            </svg>
          </div>
          <h2>${isUnreadEmpty ? "未読のお知らせはありません" : "該当するお知らせはありません"}</h2>
          <p>${isUnreadEmpty ? "新しいお知らせが届くと、こちらに一覧で表示されます。" : "他のタブからすべてのお知らせを確認できます。"}</p>
          <button type="button" class="s06-btn-secondary" data-s06-show-all="true">すべてのお知らせを見る</button>
        </li>
      `;
    }

    return items.map(item => `
      <li class="s06-notif-item${item.isRead ? "" : " is-unread"}" data-notif-id="${escapeHtml(item.id)}">
        <div class="s06-notif-icon type-${escapeHtml(item.iconType)}" aria-hidden="true">
          ${getIconSvg(item.iconType)}
        </div>
        <div class="s06-notif-body">
          <div class="s06-notif-meta-row">
            <div class="s06-notif-badges">
              <span class="s06-cat-chip type-${escapeHtml(item.iconType)}">${escapeHtml(item.categoryLabel)}</span>
              ${item.isRead ? "" : '<span class="s06-unread-chip">未読</span>'}
            </div>
            <time class="s06-notif-time"${item.timeIso ? ` datetime="${escapeHtml(item.timeIso)}"` : ""}>${escapeHtml(item.timeLabel)}</time>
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
            ` : "<span></span>"}
            <button type="button" class="s06-read-toggle-btn" data-s06-toggle-read-id="${escapeHtml(item.id)}">${item.isRead ? "未読に戻す" : "既読にする"}</button>
          </div>
        </div>
      </li>
    `).join("");
  }

  function announce(message) {
    if (typeof document === "undefined") return;
    const announcer = document.getElementById("s06-live-announcer");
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

  function hideSnackbar(clearUndo = false) {
    clearSnackbarTimer();
    if (clearUndo) undoSnapshot = null;
    if (typeof document === "undefined") return;
    const snackbar = document.getElementById("s06-snackbar");
    if (!snackbar) return;
    if (supportsPopover() && typeof snackbar.hidePopover === "function") {
      try {
        if (snackbar.matches(":popover-open")) {
          snackbar.hidePopover();
        }
      } catch (_) {}
    }
    snackbar.classList.remove("is-visible");
  }

  function scheduleSnackbarHide() {
    clearSnackbarTimer();
    if (snackbarPaused) return;
    snackbarTimer = setTimeout(() => {
      const snackbar = typeof document !== "undefined" ? document.getElementById("s06-snackbar") : null;
      if (snackbar && snackbar.contains(document.activeElement)) return;
      hideSnackbar(false);
    }, snackbarDuration);
  }

  function showSnackbar(message, { canUndo = false, duration = 4200 } = {}) {
    if (typeof document === "undefined") return;
    const snackbar = document.getElementById("s06-snackbar");
    const textEl = document.getElementById("s06-snackbar-text");
    const undoBtn = document.getElementById("s06-btn-undo");
    if (!snackbar || !textEl) return;

    snackbarDuration = duration;
    textEl.textContent = message;
    if (undoBtn) undoBtn.hidden = !canUndo;
    if (supportsPopover() && typeof snackbar.showPopover === "function") {
      try {
        if (!snackbar.matches(":popover-open")) {
          snackbar.showPopover();
        }
      } catch (_) {}
    }
    snackbar.classList.add("is-visible");
    announce(canUndo ? `${message}。元に戻す操作が利用できます。` : message);
    snackbarPaused = false;
    scheduleSnackbarHide();
  }

  // =========================================================================
  // 描画同期・イベントバインド・クリーンアップ (S06 / S19)
  // =========================================================================
  function syncS06() {
    if (skipNextSync || typeof document === "undefined") return;
    const section = document.getElementById("s06-section");
    if (!section) return;

    const items = getNormalizedNotifications();
    const total = items.length;
    const unreadCount = items.filter(n => !n.isRead).length;
    const couponCount = items.filter(n => n.category === "coupon").length;
    const propertyCount = items.filter(n => n.category === "property").length;

    const cAll = document.getElementById("s06-count-all");
    const cUnread = document.getElementById("s06-count-unread");
    const cCoupon = document.getElementById("s06-count-coupon");
    const cProperty = document.getElementById("s06-count-property");
    if (cAll) cAll.textContent = String(total);
    if (cUnread) cUnread.textContent = String(unreadCount);
    if (cCoupon) cCoupon.textContent = String(couponCount);
    if (cProperty) cProperty.textContent = String(propertyCount);

    const badgeEl = document.getElementById("s06-unread-badge");
    const btnMarkAll = document.getElementById("s06-btn-mark-all");
    const markAllLabel = document.getElementById("s06-mark-all-label");
    const guestNotice = document.getElementById("s06-guest-notice");

    if (guestNotice) {
      guestNotice.hidden = NotifyRepository.isAuthenticated();
    }

    if (badgeEl) {
      if (total === 0) {
        badgeEl.textContent = "0件";
        badgeEl.classList.add("is-all-read");
      } else if (unreadCount > 0) {
        badgeEl.textContent = `未読 ${unreadCount}件`;
        badgeEl.classList.remove("is-all-read");
      } else {
        badgeEl.textContent = "すべて既読";
        badgeEl.classList.add("is-all-read");
      }
    }

    if (btnMarkAll) btnMarkAll.disabled = unreadCount === 0;
    if (markAllLabel) markAllLabel.textContent = unreadCount > 0 ? "すべて既読にする" : "すべて既読済み";

    section.querySelectorAll("[data-s06-filter]").forEach(btn => {
      const isActive = btn.getAttribute("data-s06-filter") === activeFilter;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-pressed", String(isActive));
    });

    const listEl = document.getElementById("s06-notif-list");
    if (listEl) {
      const filtered = filterNotifications(items);
      listEl.innerHTML = buildListHtml(filtered, total);
    }
  }

  function hydrateS06(params = {}) {
    if (typeof document === "undefined") return;
    const section = document.getElementById("s06-section");
    if (!section) return;

    if (section.dataset.s06Bound !== "true") {
      section.dataset.s06Bound = "true";

      const reqFilter = String(params?.filter || "").toLowerCase();
      if (["all", "unread", "coupon", "property"].includes(reqFilter)) {
        activeFilter = reqFilter;
      }

      section.querySelectorAll("[data-s06-filter]").forEach(btn => {
        btn.addEventListener("click", () => {
          activeFilter = btn.getAttribute("data-s06-filter") || "all";
          sync();
        });
      });

      const btnMarkAll = document.getElementById("s06-btn-mark-all");
      if (btnMarkAll) {
        btnMarkAll.addEventListener("click", () => {
          const unreadIds = NotifyRepository.markAllNotificationsRead();
          if (!unreadIds || unreadIds.length === 0) return;
          undoSnapshot = unreadIds;
          showSnackbar(`${unreadIds.length}件のお知らせをすべて既読にしました`, { canUndo: true, duration: 6000 });
        });
      }

      const listEl = document.getElementById("s06-notif-list");
      if (listEl) {
        listEl.addEventListener("click", e => {
          const showAllBtn = e.target.closest("[data-s06-show-all]");
          if (showAllBtn) {
            activeFilter = "all";
            sync();
            return;
          }

          const toggleBtn = e.target.closest("[data-s06-toggle-read-id]");
          if (toggleBtn) {
            const id = toggleBtn.getAttribute("data-s06-toggle-read-id");
            const res = NotifyRepository.toggleNotificationRead(id);
            if (res && res.changed) {
              undoSnapshot = null;
              showSnackbar(res.isRead ? "お知らせを既読にしました" : "お知らせを未読に戻しました", {
                canUndo: false,
                duration: 4200
              });
            }
            return;
          }

          const openLink = e.target.closest("[data-s06-open-id]");
          if (openLink) {
            const id = openLink.getAttribute("data-s06-open-id");
            if (id) {
              // 遷移中はクリック対象の <a> を破棄しないよう同期を1フレーム遅延させる
              skipNextSync = true;
              try {
                NotifyRepository.markNotificationRead(id);
              } finally {
                skipNextSync = false;
              }
              setTimeout(() => {
                sync();
              }, 0);
            }
          }
        });
      }

      const snackbar = document.getElementById("s06-snackbar");
      if (snackbar) {
        snackbar.addEventListener("mouseenter", () => {
          snackbarPaused = true;
          clearSnackbarTimer();
        });
        snackbar.addEventListener("mouseleave", () => {
          snackbarPaused = false;
          if (!snackbar.contains(document.activeElement)) {
            scheduleSnackbarHide();
          }
        });
        snackbar.addEventListener("focusin", () => {
          snackbarPaused = true;
          clearSnackbarTimer();
        });
        snackbar.addEventListener("focusout", ev => {
          if (!snackbar.contains(ev.relatedTarget)) {
            snackbarPaused = false;
            scheduleSnackbarHide();
          }
        });
      }

      const undoBtn = document.getElementById("s06-btn-undo");
      if (undoBtn) {
        undoBtn.addEventListener("click", () => {
          if (!undoSnapshot || undoSnapshot.length === 0) return;
          const ids = undoSnapshot;
          undoSnapshot = null;
          hideSnackbar(false);
          NotifyRepository.restoreNotificationsUnread(ids);
          announce(`${ids.length}件のお知らせを未読に戻しました。`);
        });
      }

      const snackbarCloseBtn = document.getElementById("s06-btn-snackbar-close");
      if (snackbarCloseBtn) {
        snackbarCloseBtn.addEventListener("click", () => {
          hideSnackbar(true);
        });
      }
    }

    syncS06();
  }

  // S19: 通知の設定
  let s19SavedSnapshot = null;
  let s19SnackbarTimer = 0;
  let s19SnackbarPaused = false;

  function announceS19(message) {
    if (typeof document === "undefined") return;
    const announcer = document.getElementById("s19-live-announcer");
    if (announcer) {
      announcer.textContent = "";
      setTimeout(() => {
        announcer.textContent = message;
      }, 30);
    }
  }

  function clearS19SnackbarTimer() {
    if (s19SnackbarTimer) {
      clearTimeout(s19SnackbarTimer);
      s19SnackbarTimer = 0;
    }
  }

  function hideS19Snackbar() {
    clearS19SnackbarTimer();
    if (typeof document === "undefined") return;
    const snackbar = document.getElementById("s19-snackbar");
    if (!snackbar) return;
    if (supportsPopover() && typeof snackbar.hidePopover === "function") {
      try {
        if (snackbar.matches(":popover-open")) {
          snackbar.hidePopover();
        }
      } catch (_) {}
    }
    snackbar.classList.remove("is-visible");
  }

  function scheduleS19SnackbarHide() {
    clearS19SnackbarTimer();
    if (s19SnackbarPaused) return;
    s19SnackbarTimer = setTimeout(() => {
      const snackbar = typeof document !== "undefined" ? document.getElementById("s19-snackbar") : null;
      if (snackbar && snackbar.contains(document.activeElement)) return;
      hideS19Snackbar();
    }, 3200);
  }

  function showS19Snackbar(message) {
    if (typeof document === "undefined") return;
    const snackbar = document.getElementById("s19-snackbar");
    if (!snackbar) return;
    snackbar.textContent = message;
    if (supportsPopover() && typeof snackbar.showPopover === "function") {
      try {
        if (!snackbar.matches(":popover-open")) {
          snackbar.showPopover();
        }
      } catch (_) {}
    }
    snackbar.classList.add("is-visible");
    announceS19(message);
    s19SnackbarPaused = false;
    scheduleS19SnackbarHide();
  }

  function readS19FormValues() {
    return {
      email: Boolean(document.getElementById("s19-ch-email")?.checked),
      line: Boolean(document.getElementById("s19-ch-line")?.checked),
      sms: Boolean(document.getElementById("s19-ch-sms")?.checked),
      area: document.getElementById("s19-area-select")?.value || "central-all"
    };
  }

  function syncS19(resetFromStore = true) {
    if (typeof document === "undefined") return;
    const section = document.getElementById("s19-section");
    if (!section) return;

    const chEmail = document.getElementById("s19-ch-email");
    const chLine = document.getElementById("s19-ch-line");
    const chSms = document.getElementById("s19-ch-sms");
    const areaSelect = document.getElementById("s19-area-select");

    if (resetFromStore || !s19SavedSnapshot) {
      const saved = NotifyRepository.getNotificationSettings();
      s19SavedSnapshot = {
        email: Boolean(saved.email),
        line: Boolean(saved.line),
        sms: Boolean(saved.sms),
        area: saved.area || "central-all"
      };
      if (chEmail) chEmail.checked = s19SavedSnapshot.email;
      if (chLine) chLine.checked = s19SavedSnapshot.line;
      if (chSms) chSms.checked = s19SavedSnapshot.sms;
      if (areaSelect) areaSelect.value = s19SavedSnapshot.area;
    }

    const current = readS19FormValues();
    const dirty = (
      current.email !== s19SavedSnapshot.email ||
      current.line !== s19SavedSnapshot.line ||
      current.sms !== s19SavedSnapshot.sms ||
      current.area !== s19SavedSnapshot.area
    );

    const btnSave = document.getElementById("s19-btn-save");
    const saveStatus = document.getElementById("s19-save-status");
    if (btnSave) btnSave.disabled = !dirty;
    if (saveStatus) {
      saveStatus.textContent = dirty ? "未保存の変更があります" : "保存済み";
      saveStatus.classList.toggle("is-dirty", dirty);
    }
  }

  function hydrateS19() {
    if (typeof document === "undefined") return;
    const section = document.getElementById("s19-section");
    if (!section) return;

    if (section.dataset.s19Bound !== "true") {
      section.dataset.s19Bound = "true";

      ["s19-ch-email", "s19-ch-line", "s19-ch-sms", "s19-area-select"].forEach(id => {
        const el = document.getElementById(id);
        if (el) {
          el.addEventListener("change", () => syncS19(false));
        }
      });

      const form = document.getElementById("s19-settings-form");
      if (form) {
        form.addEventListener("submit", e => {
          e.preventDefault();
          const current = readS19FormValues();
          if (
            s19SavedSnapshot &&
            current.email === s19SavedSnapshot.email &&
            current.line === s19SavedSnapshot.line &&
            current.sms === s19SavedSnapshot.sms &&
            current.area === s19SavedSnapshot.area
          ) {
            return;
          }
          const res = NotifyRepository.saveNotificationSettings(current);
          if (res && res.success && res.settings) {
            s19SavedSnapshot = {
              email: Boolean(res.settings.email),
              line: Boolean(res.settings.line),
              sms: Boolean(res.settings.sms),
              area: res.settings.area || "central-all"
            };
          } else {
            s19SavedSnapshot = { ...current };
          }
          syncS19(false);
          showS19Snackbar("通知設定を保存しました");
        });
      }

      const snackbar = document.getElementById("s19-snackbar");
      if (snackbar) {
        snackbar.addEventListener("mouseenter", () => {
          s19SnackbarPaused = true;
          clearS19SnackbarTimer();
        });
        snackbar.addEventListener("mouseleave", () => {
          s19SnackbarPaused = false;
          if (!snackbar.contains(document.activeElement)) {
            scheduleS19SnackbarHide();
          }
        });
        snackbar.addEventListener("focusin", () => {
          s19SnackbarPaused = true;
          clearS19SnackbarTimer();
        });
        snackbar.addEventListener("focusout", ev => {
          if (!snackbar.contains(ev.relatedTarget)) {
            s19SnackbarPaused = false;
            scheduleS19SnackbarHide();
          }
        });
      }
    }

    syncS19(true);
  }

  function destroyS19() {
    hideS19Snackbar();
    s19SavedSnapshot = null;
  }

  function hydrate(screenId, params = {}) {
    const id = String(screenId || "").toLowerCase();
    if (id === "s06") return hydrateS06(params);
    if (id === "s19") return hydrateS19();
  }

  function sync() {
    if (typeof document === "undefined") return;
    if (document.getElementById("s06-section")) syncS06();
    if (document.getElementById("s19-section")) syncS19(true);
  }

  function destroy() {
    hideSnackbar(true);
    skipNextSync = false;
    destroyS19();
  }

  return {
    supports,
    hydrate,
    sync,
    syncS06,
    syncS19,
    destroy
  };
})();
