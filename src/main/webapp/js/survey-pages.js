/**
 * マチリク (Machiriku) - 来店アンケート系6画面 (B04/B05/S24/B06/R03/B07) コントローラー
 *
 * 将来のバックエンド(Java/DB)連携時は、本ファイル先頭の SurveyRepository のみを
 * API呼び出しに差し替えることで、画面ロジックを変更せず移行できる構成とする。
 */
window.MachirikuSurveyPages = (function () {
  const SURVEY_ROUTES = {
    b04: "/jp/machiriku/servlet/survey/SurveyManage.action",
    s22: "/jp/machiriku/servlet/survey/SurveyManage.action",
    b05: "/jp/machiriku/servlet/survey/SurveyAdd.action",
    s23: "/jp/machiriku/servlet/survey/SurveyAdd.action",
    s24: "/jp/machiriku/servlet/survey/SurveyPreview.action",
    b06: "/jp/machiriku/servlet/survey/SurveyQr.action",
    s25: "/jp/machiriku/servlet/survey/SurveyQr.action",
    r03: "/jp/machiriku/servlet/survey/SurveyAnswer.action",
    s26: "/jp/machiriku/servlet/survey/SurveyAnswer.action",
    b07: "/jp/machiriku/servlet/survey/SurveyResult.action",
    s27: "/jp/machiriku/servlet/survey/SurveyResult.action"
  };

  // =========================================================================
  // データアクセス窓口 (バックエンド/DAO 移行時の差し替え境界)
  // =========================================================================
  const SurveyRepository = {
    getStore() {
      return window.MachirikuStore;
    },
    getCurrentRole() {
      return this.getStore()?.getState?.()?.currentRole || "resident";
    },
    getCurrentRoleLabel() {
      const state = this.getStore()?.getState?.();
      return state?.currentUser?.roleName || state?.currentRole || "地域住民";
    },
    setRole(role) {
      this.getStore()?.setRole?.(role);
    },
    getSurveys() {
      return this.getStore()?.getPostVisitSurveys?.() || [];
    },
    getSurveyById(id) {
      const s = this.getStore()?.getSurveyById?.(id);
      return s && (s.surveyKind || "POST_VISIT") === "POST_VISIT" ? s : null;
    },
    getTemplates(industryTypeId) {
      return this.getStore()?.getSurveyTemplates?.(industryTypeId) || [];
    },
    getCoupons() {
      return this.getStore()?.getState?.()?.coupons || [];
    },
    syncCoupons() {
      return this.getStore()?.syncCouponsFromStorage?.() || { changed: false, coupons: this.getCoupons(), addedIds: [] };
    },
    getStorageKey() {
      return this.getStore()?.getStorageKey?.() || "";
    },
    getCouponById(id) {
      return id ? (this.getStore()?.getCouponById?.(id) || null) : null;
    },
    getStoreCandidates() {
      const store = this.getStore();
      const tenancies = (store?.getTenancies?.() || []).filter(t => t.tenancyStatus !== "CANCELLED");
      const candidates = [];
      const seenProps = new Set();

      tenancies.forEach((t) => {
        if (t.propId) seenProps.add(t.propId);
        candidates.push({
          tenancyId: t.id,
          propId: t.propId || "",
          storeName: t.storeName || t.propTitle || "出店店舗",
          industryTypeId: t.genreId || "",
          label: `${t.storeName || t.propTitle}（契約済店舗）`,
          isVirtual: false
        });
      });

      const props = store?.getProperties?.() || [];
      const prioritized = props.filter(p => p.status === "opened" || p.status === "preparing");
      const propList = prioritized.length ? prioritized : props;
      propList.forEach((p) => {
        if (seenProps.has(p.id)) return;
        const storeName = p.storePlan?.storeName || p.contractedStoreName || p.title;
        candidates.push({
          tenancyId: `ten-virtual-${p.id}`,
          propId: p.id,
          storeName,
          industryTypeId: p.topDemands?.[0]?.subcatId || "",
          label: p.storePlan?.storeName ? `${p.storePlan.storeName}（${p.title}）` : p.title,
          isVirtual: true
        });
      });
      return candidates;
    },
    getResidentSnapshotPreview() {
      const state = this.getStore()?.getState?.();
      const u = state?.currentUser?.role === "resident" ? state.currentUser : (state?.users?.resident || {});
      const age = (u.ageGroup && u.ageGroup !== "未設定") ? u.ageGroup : "未設定";
      const gender = (u.gender && u.gender !== "回答しない") ? u.gender : "回答しない";
      const rawAddr = String(u.livingArea || u.locations?.[0]?.address || "宇都宮市")
        .replace(/^(東京都|北海道|(?:京都|大阪)府|.{2,3}県)/, "")
        .trim();
      const m = rawAddr.match(/^([^\d０-９\s]+?[市区町村])/);
      const municipality = m ? m[1] : (rawAddr.split(/[\s\d０-９]/)[0] || "未設定");
      return { age, gender, municipality };
    },
    hasAnswered(surveyId) {
      return Boolean(this.getStore()?.hasAnsweredSurvey?.(surveyId));
    },
    hasReceivedCoupon(couponId) {
      return Boolean(this.getStore()?.hasReceivedCoupon?.(couponId));
    },
    isCouponIssuable(cpn) {
      return this.getStore()?.isCouponIssuable?.(cpn) || { ok: Boolean(cpn), reason: null };
    },
    isAuthenticated() {
      return Boolean(window.MachirikuApp?.isUserAuthenticated?.());
    },
    createSurvey(payload) {
      return this.getStore()?.createSurvey?.(payload);
    },
    updateSurvey(surveyId, payload) {
      return this.getStore()?.updateSurvey?.(surveyId, payload);
    },
    publishSurvey(surveyId, opts) {
      return this.getStore()?.publishSurvey?.(surveyId, opts);
    },
    closeSurvey(surveyId) {
      return this.getStore()?.closeSurvey?.(surveyId);
    },
    deleteSurvey(surveyId) {
      return this.getStore()?.deleteSurvey?.(surveyId);
    },
    submitResponse(surveyId, payload) {
      return this.getStore()?.submitSurveyResponse?.(surveyId, payload);
    }
  };

  // =========================================================================
  // 共通ユーティリティ
  // =========================================================================
  function getCtx() {
    if (typeof window !== "undefined" && window.__MACHIRIKU_CONTEXT_PATH__ !== undefined) {
      return String(window.__MACHIRIKU_CONTEXT_PATH__ || "").replace(/\/+$/, "");
    }
    const fromBody = document.body?.getAttribute?.("data-context-path");
    return fromBody ? String(fromBody).replace(/\/+$/, "") : "";
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (c) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[c]));
  }

  function buildUrl(path, params = {}) {
    const clean = path.startsWith("/") ? path : `/${path}`;
    const base = `${getCtx()}${clean}`;
    const sp = new URLSearchParams();
    Object.keys(params || {}).forEach((k) => {
      if (params[k] !== undefined && params[k] !== null && params[k] !== "") {
        sp.set(k, String(params[k]));
      }
    });
    const qs = sp.toString();
    return qs ? `${base}?${qs}` : base;
  }

  function surveyUrl(screenKey, params = {}) {
    const route = SURVEY_ROUTES[String(screenKey || "").toLowerCase()] || SURVEY_ROUTES.b04;
    return buildUrl(route, params);
  }

  function indexUrl(hash = "#s01") {
    return `${getCtx()}/index.jsp${hash}`;
  }

  function setText(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = val == null ? "" : String(val);
  }

  function showToast(msg) {
    window.MachirikuApp?.showToast?.(msg);
  }

  function formatDateTime(raw) {
    if (!raw) return "未設定";
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) return String(raw);
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function stripQuestionRequirementSuffix(text) {
    return String(text ?? "")
      .replace(/\s*[（(]\s*(?:任意|必須)(?:\s*[・/／]\s*自由記述)?\s*[）)]\s*$/, "")
      .trim();
  }

  function formatDateOnly(raw) {
    if (!raw) return "";
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) return String(raw);
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())}`;
  }

  function toDatetimeLocalValue(raw) {
    if (!raw) return "";
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) return "";
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function parseDatetimeLocalIso(rawVal) {
    const text = String(rawVal || "").trim();
    if (!text) return { ok: true, iso: null, ms: null };
    const d = new Date(text);
    const ms = d.getTime();
    if (!Number.isFinite(ms)) {
      return { ok: false, iso: null, ms: null };
    }
    return { ok: true, iso: d.toISOString(), ms };
  }

  async function copyTextWithFallback(text) {
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (_) {
        // 非HTTPS環境や権限拒否時は execCommand フォールバックへ
      }
    }
    if (typeof document !== "undefined" && typeof document.execCommand === "function") {
      const previousFocus = document.activeElement;
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "-9999px";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      let copied = false;
      try {
        copied = document.execCommand("copy");
      } catch (_) {
        copied = false;
      } finally {
        ta.remove();
        previousFocus?.focus?.({ preventScroll: true });
      }
      return copied;
    }
    return false;
  }

  let lastSurveyAnnouncement = "";

  function prefersReducedMotion() {
    try {
      return Boolean(typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches);
    } catch (_) {
      return false;
    }
  }

  function getSurveyLiveAnnouncer() {
    if (typeof document === "undefined" || !document.body) return null;
    let el = document.getElementById("survey-live-announcer");
    if (!el) {
      el = document.createElement("div");
      el.id = "survey-live-announcer";
      el.className = "sr-only";
      el.setAttribute("role", "status");
      el.setAttribute("aria-live", "polite");
      el.setAttribute("aria-atomic", "true");
      document.body.appendChild(el);
    }
    return el;
  }

  function announceSurveyStatus(message) {
    const announcer = getSurveyLiveAnnouncer();
    if (!announcer) return;
    let msg = String(message || "").replace(/\s+/g, " ").trim();
    if (!msg) {
      announcer.textContent = "";
      return;
    }
    if (msg === lastSurveyAnnouncement) {
      msg += "\u00A0";
    }
    lastSurveyAnnouncement = msg;
    if (typeof window !== "undefined" && typeof window.requestAnimationFrame === "function") {
      announcer.textContent = "";
      window.requestAnimationFrame(() => {
        announcer.textContent = msg;
      });
    } else {
      announcer.textContent = msg;
    }
  }

  function focusHeading(el) {
    if (!el) return;
    if (!el.hasAttribute?.("tabindex")) {
      el.setAttribute?.("tabindex", "-1");
    }
    el.focus?.({ preventScroll: false });
  }

  function initScrollFadeHint(scroller, orientation = "inline", useSentinels = false) {
    if (!scroller || scroller.dataset?.fadeInit === "true") return;
    if (scroller.dataset) scroller.dataset.fadeInit = "true";
    const supportsScrollTimeline = typeof CSS !== "undefined"
      && typeof CSS.supports === "function"
      && CSS.supports("animation-timeline", "scroll()");
    if (supportsScrollTimeline || typeof IntersectionObserver === "undefined") return;

    if (useSentinels) {
      const start = document.createElement("div");
      const end = document.createElement("div");
      [start, end].forEach((s) => {
        s.setAttribute("aria-hidden", "true");
        s.style.cssText = "min-inline-size:1px;min-block-size:1px;flex-shrink:0;pointer-events:none;";
      });
      scroller.prepend?.(start);
      scroller.append?.(end);
      const observer = new IntersectionObserver((entries) => {
        entries.forEach(({ target, isIntersecting }) => {
          if (target === start) scroller.classList.toggle("more-start", !isIntersecting);
          if (target === end) scroller.classList.toggle("more-end", !isIntersecting);
        });
      }, { root: scroller, threshold: 0 });
      observer.observe(start);
      observer.observe(end);
      return;
    }

    const first = scroller.firstElementChild;
    const last = scroller.lastElementChild;
    if (!first || !last) return;
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(({ target, intersectionRatio }) => {
        if (target === first) scroller.classList.toggle("more-start", intersectionRatio < 1);
        if (target === last) scroller.classList.toggle("more-end", intersectionRatio < 1);
      });
    }, { root: scroller, threshold: 1, rootMargin: "1px" });
    observer.observe(first);
    observer.observe(last);
  }

  function reorderNodes(container, orderedNodes, transitionTarget = null) {
    if (!container || !Array.isArray(orderedNodes)) return;
    const canMoveBefore = typeof Element !== "undefined" && Object.hasOwn(Element.prototype, "moveBefore");
    const apply = () => {
      orderedNodes.forEach((node) => {
        if (canMoveBefore) container.moveBefore(node, null);
        else if (typeof container.append === "function") container.append(node);
        else container.appendChild?.(node);
      });
    };
    const skipTransition = prefersReducedMotion() || orderedNodes.length > 200;
    if (!skipTransition && transitionTarget && typeof transitionTarget.startViewTransition === "function") {
      transitionTarget.startViewTransition(apply);
    } else if (!skipTransition && typeof document !== "undefined" && typeof document.startViewTransition === "function") {
      document.startViewTransition(apply);
    } else {
      apply();
    }
  }

  function supportsNativeFocusGroup() {
    return typeof HTMLElement !== "undefined" && "focusGroup" in HTMLElement.prototype;
  }

  function supportsCommandInvoker() {
    return typeof window !== "undefined"
      && "CommandEvent" in window
      && typeof HTMLButtonElement !== "undefined"
      && "commandForElement" in HTMLButtonElement.prototype;
  }

  function syncTabSelection(tablistEl, selector, isSelectedFn, panelEl) {
    if (!tablistEl) return;
    let activeTabId = "";
    tablistEl.querySelectorAll(selector).forEach((btn) => {
      const selected = Boolean(isSelectedFn(btn));
      btn.setAttribute("aria-selected", String(selected));
      btn.setAttribute("tabindex", selected ? "0" : "-1");
      if (selected) btn.setAttribute("focusgroupstart", "");
      else btn.removeAttribute("focusgroupstart");
      if (selected && btn.id) activeTabId = btn.id;
    });
    if (panelEl && activeTabId) {
      panelEl.setAttribute("aria-labelledby", activeTabId);
    }
  }

  function bindTablistKeyboard(tablistEl, selector, onSelect) {
    if (!tablistEl) return;
    tablistEl._onTabSelect = onSelect;
    if (tablistEl.dataset.kbBound === "true") return;
    tablistEl.dataset.kbBound = "true";
    if (supportsNativeFocusGroup()) {
      tablistEl.addEventListener("focusin", (e) => {
        const targetTab = e.target.closest?.(selector);
        if (targetTab && targetTab.getAttribute("aria-selected") !== "true") {
          if (typeof tablistEl._onTabSelect === "function") tablistEl._onTabSelect(targetTab);
        }
      });
      return;
    }
    tablistEl.addEventListener("keydown", (e) => {
      const tabs = Array.from(tablistEl.querySelectorAll(selector));
      if (!tabs.length) return;
      const curIdx = tabs.indexOf(e.target.closest(selector));
      if (curIdx === -1) return;
      let nextIdx = -1;
      if (e.key === "ArrowRight") nextIdx = (curIdx + 1) % tabs.length;
      else if (e.key === "ArrowLeft") nextIdx = (curIdx - 1 + tabs.length) % tabs.length;
      else if (e.key === "Home") nextIdx = 0;
      else if (e.key === "End") nextIdx = tabs.length - 1;
      if (nextIdx === -1) return;
      e.preventDefault();
      const targetTab = tabs[nextIdx];
      targetTab.focus();
      if (typeof tablistEl._onTabSelect === "function") tablistEl._onTabSelect(targetTab);
    });
  }

  function formatPeriodText(survey) {
    if (!survey) return "";
    if (survey.surveyStatus === "DRAFT") {
      return survey.endsAt ? `公開前（予定終了日時: ${formatDateTime(survey.endsAt)}）` : "公開前（下書き）";
    }
    const startText = survey.startsAt ? formatDateTime(survey.startsAt) : "開始済み";
    const endText = survey.endsAt ? formatDateTime(survey.endsAt) : "終了日時指定なし";
    return `受付期間: ${startText} 〜 ${endText}`;
  }

  function statusBadgeMeta(status) {
    switch (status) {
      case "OPEN":
        return { cls: "status-opened", label: "公開中" };
      case "CLOSED":
        return { cls: "b04-status-closed", label: "受付終了" };
      case "DRAFT":
      default:
        return { cls: "b04-status-draft", label: "下書き" };
    }
  }

  function showRoleNotice(noticeId, btnId, allowedRoles, roleLabel, switchToRole) {
    const el = document.getElementById(noticeId);
    if (!el) return;
    const isAuth = SurveyRepository.isAuthenticated();
    const curRole = SurveyRepository.getCurrentRole();
    const ok = allowedRoles.includes(curRole);
    el.hidden = ok;
    if (!ok) {
      const textEl = el.querySelector("[data-role-notice-text]");
      if (textEl) {
        textEl.textContent = isAuth
          ? `現在【${SurveyRepository.getCurrentRoleLabel()}】アカウントでログイン中です。この画面の主な対象ロールは【${roleLabel}】です。`
          : `現在【${SurveyRepository.getCurrentRoleLabel()}】視点で表示中です。この画面の主な対象ロールは【${roleLabel}】です。`;
      }
    }
    const btn = document.getElementById(btnId);
    if (btn) {
      // 本ログイン時はデモ用ロール切替UIを表示・実行させない
      btn.hidden = isAuth;
      if (btn.dataset.bound !== "true") {
        btn.dataset.bound = "true";
        btn.addEventListener("click", () => {
          if (SurveyRepository.isAuthenticated()) return;
          SurveyRepository.setRole(switchToRole);
        });
      }
    }
  }

  function bindDialogLightDismissFallback(dialog) {
    if (!dialog || ("closedBy" in HTMLDialogElement.prototype)) return;
    const isOutside = (e) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let startedOutside = false;
    dialog.addEventListener("pointerdown", (e) => {
      startedOutside = isOutside(e);
    });
    dialog.addEventListener("pointerup", (e) => {
      if (startedOutside && isOutside(e)) dialog.close("cancel");
      startedOutside = false;
    });
  }

  function openConfirmDialog({ id = "survey-confirm-dialog", dialogClass = "", title, subtitle = "", detailHtml = "", desc, cancelClass = "btn-secondary", confirmLabel = "確定する", confirmClass = "btn-primary", onConfirm }) {
    const prev = document.getElementById(id);
    if (prev) prev.remove();

    const dialog = document.createElement("dialog");
    dialog.id = id;
    dialog.className = dialogClass ? `o01-confirm-dialog ${dialogClass}` : "o01-confirm-dialog";
    dialog.setAttribute("closedby", "any");
    dialog.setAttribute("aria-labelledby", `${id}-title`);
    dialog.innerHTML = `
      <form method="dialog" class="o01-dialog-panel">
        <h1 id="${escapeHtml(id)}-title" class="o01-dialog-title">${escapeHtml(title)}</h1>
        ${subtitle ? `<p class="o01-dialog-prop">${escapeHtml(subtitle)}</p>` : ""}
        ${detailHtml || ""}
        <p class="o01-dialog-desc">${escapeHtml(desc)}</p>
        <div class="o01-dialog-actions">
          <button type="submit" value="cancel" class="${escapeHtml(cancelClass)} o01-dialog-cancel" autofocus>キャンセル</button>
          <button type="submit" value="confirm" class="${escapeHtml(confirmClass)} o01-dialog-confirm">${escapeHtml(confirmLabel)}</button>
        </div>
      </form>
    `;

    bindDialogLightDismissFallback(dialog);
    dialog.addEventListener("close", () => {
      const chosen = dialog.returnValue;
      dialog.returnValue = "";
      dialog.remove();
      if (chosen === "confirm" && typeof onConfirm === "function") {
        onConfirm();
      }
    }, { once: true });

    document.body.appendChild(dialog);
    dialog.showModal();
  }

  function renderQrInto(containerId, targetUrl, altText) {
    const container = document.getElementById(containerId);
    if (!container) return;
    container.replaceChildren();
    if (!window.qrcode) {
      const msg = document.createElement("p");
      msg.className = "sample-note";
      msg.textContent = "QRコード生成ライブラリを読み込めませんでした。ページを再読み込みしてください。";
      container.appendChild(msg);
      return;
    }
    try {
      const qr = window.qrcode(0, "M");
      qr.addData(targetUrl);
      qr.make();
      if (typeof qr.createSvgTag === "function") {
        container.innerHTML = qr.createSvgTag({ cellSize: 5, margin: 2, scalable: true });
        const svg = container.querySelector("svg");
        if (svg) {
          svg.setAttribute("role", "img");
          svg.setAttribute("aria-label", altText || "来店アンケート回答用QRコード");
          svg.setAttribute("shape-rendering", "crispEdges");
          const path = svg.querySelector("path");
          if (path) path.setAttribute("fill", "#18201c");
        }
      } else {
        container.innerHTML = qr.createImgTag(5, 4, altText || "来店アンケート回答用QRコード");
        const img = container.querySelector("img");
        if (img && !img.getAttribute("alt")) {
          img.setAttribute("alt", altText || "来店アンケート回答用QRコード");
        }
      }
    } catch (err) {
      const msg = document.createElement("p");
      msg.className = "sample-note";
      msg.textContent = "QRコードを生成できませんでした。";
      container.appendChild(msg);
    }
  }

  // =========================================================================
  // B04 (S22): 来店アンケート管理
  // =========================================================================
  let b04FilterStatus = "ALL";
  let b04FilterStore = "ALL";
  let b04FilterKeyword = "";
  let b04SortBy = "status_priority";

  const B04_STATUS_ORDER = { OPEN: 0, DRAFT: 1, CLOSED: 2 };
  const B04_QR_ICON_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3z"/><path d="M17 17h4v4h-4z"/></svg>';
  const B04_GIFT_ICON_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8"/><path d="M2 7h20v5H2z"/><path d="M12 22V7"/></svg>';
  const B04_STORE_ICON_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>';
  const B04_CALENDAR_ICON_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>';
  const B04_STAR_ICON_SVG = '<svg class="b04-mini-star" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.4l2.92 5.92 6.53.95-4.72 4.6 1.11 6.5L12 17.3l-5.84 3.07 1.11-6.5-4.72-4.6 6.53-.95L12 2.4z"/></svg>';
  const B04_TRASH_ICON_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>';

  function b04StatusMeta(status) {
    if (status === "OPEN") return { cls: "is-open", label: "公開中" };
    if (status === "CLOSED") return { cls: "is-closed", label: "受付終了" };
    return { cls: "is-draft", label: "下書き" };
  }

  function formatB04PeriodText(survey) {
    if (!survey) return "";
    if (survey.surveyStatus === "DRAFT") {
      return survey.endsAt ? `公開前（予定終了: ${formatDateTime(survey.endsAt)}）` : "公開前（下書き）";
    }
    const startText = survey.startsAt ? formatDateOnly(survey.startsAt) : "開始済み";
    if (survey.surveyStatus === "CLOSED") {
      return survey.endsAt ? `${startText} 〜 ${formatDateOnly(survey.endsAt)}（終了）` : `${startText} 〜 受付終了`;
    }
    const endText = survey.endsAt ? formatDateTime(survey.endsAt) : "無期限";
    return `${startText} 〜 ${endText}`;
  }

  function getSurveyUpdatedTs(survey) {
    const ms = Date.parse(survey?.updatedAt || survey?.createdAt || "");
    return Number.isFinite(ms) ? ms : 0;
  }

  function renderB04List(shouldAnnounce = false) {
    const surveys = SurveyRepository.getSurveys();
    const kw = b04FilterKeyword.trim().toLowerCase();
    const filtered = surveys.filter((s) => {
      if (b04FilterStatus !== "ALL" && s.surveyStatus !== b04FilterStatus) return false;
      if (b04FilterStore !== "ALL" && s.storeName !== b04FilterStore) return false;
      if (kw) {
        const hay = `${s.title ?? ""} ${s.storeName ?? ""} ${s.description ?? ""}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });

    filtered.sort((a, b) => {
      if (b04SortBy === "status_priority") {
        const diff = (B04_STATUS_ORDER[a.surveyStatus] ?? 9) - (B04_STATUS_ORDER[b.surveyStatus] ?? 9);
        if (diff !== 0) return diff;
        return getSurveyUpdatedTs(b) - getSurveyUpdatedTs(a);
      }
      if (b04SortBy === "responses_desc") {
        const aCnt = Array.isArray(a.responses) ? a.responses.length : 0;
        const bCnt = Array.isArray(b.responses) ? b.responses.length : 0;
        if (bCnt !== aCnt) return bCnt - aCnt;
        return getSurveyUpdatedTs(b) - getSurveyUpdatedTs(a);
      }
      return getSurveyUpdatedTs(b) - getSurveyUpdatedTs(a);
    });

    setText("b04-visible-count", filtered.length);
    if (shouldAnnounce) {
      announceSurveyStatus(`アンケートを${filtered.length}件表示しています`);
    }
    const emptyEl = document.getElementById("b04-empty-state");
    const listEl = document.getElementById("b04-survey-list");
    const resetBtn = document.getElementById("b04-reset-filters-btn");
    if (!listEl || !emptyEl) return;

    if (!filtered.length) {
      listEl.replaceChildren();
      emptyEl.hidden = false;
      if (resetBtn) resetBtn.hidden = surveys.length === 0;
      setText("b04-empty-title", surveys.length ? "条件に一致するアンケートはありません" : "来店アンケートはまだありません");
      setText("b04-empty-desc", surveys.length
        ? "状態タブや検索条件を変更するか、新しいアンケートを作成してください。"
        : "業種別テンプレートを選んで、お店の来店後アンケートをすぐに作成できます。公開後は店内掲示用QRコードを発行できます。");
      return;
    }

    emptyEl.hidden = true;
    listEl.innerHTML = filtered.map((s) => {
      const meta = b04StatusMeta(s.surveyStatus);
      const coupon = SurveyRepository.getCouponById(s.rewardCouponId);
      const totalQuestions = 1 + (s.questions?.length || 0);
      const periodLabel = formatB04PeriodText(s);
      const responses = Array.isArray(s.responses) ? s.responses : [];
      const respCount = responses.length;
      const directAvg = respCount > 0
        ? (responses.reduce((sum, r) => sum + (Number(r.rating) || 0), 0) / respCount).toFixed(1)
        : "—";

      const rightMetricsHtml = s.surveyStatus === "DRAFT"
        ? `<div class="b04-draft-hint">更新 ${escapeHtml(formatDateTime(s.updatedAt || s.createdAt))}</div>`
        : `
          <div class="b04-card-metrics">
            <div class="b04-mini-stat">
              <span class="b04-mini-stat-label">回答数</span>
              <span class="b04-mini-stat-val">${respCount}<small>件</small></span>
            </div>
            <div class="b04-mini-stat">
              <span class="b04-mini-stat-label">平均満足度</span>
              <span class="b04-mini-stat-val">${B04_STAR_ICON_SVG}${directAvg}</span>
            </div>
          </div>
        `;

      let actionsHtml = "";
      const srTitle = `<span class="sr-only">（${escapeHtml(s.title)}）</span>`;
      if (s.surveyStatus === "OPEN") {
        actionsHtml = `
          <a class="b04-btn b04-btn-secondary b04-btn-sm" href="${escapeHtml(surveyUrl("b06", { id: s.id }))}">${B04_QR_ICON_SVG}QRコード${srTitle}</a>
          <a class="b04-btn b04-btn-primary b04-btn-sm" href="${escapeHtml(surveyUrl("b07", { id: s.id }))}">集計を見る${srTitle}</a>
          <button type="button" class="b04-btn b04-btn-ghost-danger b04-btn-sm" data-b04-close="${escapeHtml(s.id)}">受付終了${srTitle}</button>
        `;
      } else if (s.surveyStatus === "DRAFT") {
        actionsHtml = `
          <a class="b04-btn b04-btn-secondary b04-btn-sm" href="${escapeHtml(surveyUrl("b05", { id: s.id }))}">編集${srTitle}</a>
          <a class="b04-btn b04-btn-primary b04-btn-sm" href="${escapeHtml(surveyUrl("s24", { id: s.id }))}">プレビュー・公開へ${srTitle}</a>
          <button type="button" class="b04-btn b04-btn-icon-danger b04-btn-sm" data-b04-delete="${escapeHtml(s.id)}" aria-label="${escapeHtml(s.title)} の下書きを削除" title="下書きを削除">${B04_TRASH_ICON_SVG}</button>
        `;
      } else {
        actionsHtml = `
          <a class="b04-btn b04-btn-secondary b04-btn-sm" href="${escapeHtml(surveyUrl("s24", { id: s.id }))}">設問を確認${srTitle}</a>
          <a class="b04-btn b04-btn-primary b04-btn-sm" href="${escapeHtml(surveyUrl("b07", { id: s.id }))}">集計を見る${srTitle}</a>
        `;
      }

      const couponBadge = coupon
        ? `<span class="b04-coupon-pill">${B04_GIFT_ICON_SVG}お礼クーポン: ${escapeHtml(coupon.discountValue)}</span>`
        : "";

      return `
        <article class="b04-survey-card ${escapeHtml(meta.cls)}">
          <div class="b04-card-main">
            <div class="b04-card-badges">
              <span class="b04-status-badge ${escapeHtml(meta.cls)}">${escapeHtml(meta.label)}</span>
              <span class="b04-meta-pill">全${totalQuestions}問</span>
              ${couponBadge}
            </div>
            <h2 class="b04-card-title">${escapeHtml(s.title)}</h2>
            <div class="b04-card-meta-line">
              <span class="b04-meta-item">${B04_STORE_ICON_SVG}${escapeHtml(s.storeName)}</span>
              <span class="b04-meta-item">${B04_CALENDAR_ICON_SVG}${escapeHtml(periodLabel)}</span>
            </div>
          </div>
          <div class="b04-card-right">
            ${rightMetricsHtml}
            <div class="b04-card-actions">
              ${actionsHtml}
            </div>
          </div>
        </article>
      `;
    }).join("");
  }

  function hydrateB04(params = {}) {
    if (!document.getElementById("b04-section")) return false;
    showRoleNotice("b04-role-notice", "b04-role-switch-btn", ["business", "admin"], "出店事業主", "business");

    const requestedStatus = String(params.status || "").toUpperCase();
    if (["ALL", "OPEN", "DRAFT", "CLOSED"].includes(requestedStatus) && !document.getElementById("b04-section").dataset.init) {
      b04FilterStatus = requestedStatus;
    }
    document.getElementById("b04-section").dataset.init = "true";

    const surveys = SurveyRepository.getSurveys();
    const openCount = surveys.filter(s => s.surveyStatus === "OPEN").length;
    const draftCount = surveys.filter(s => s.surveyStatus === "DRAFT").length;
    const closedCount = surveys.filter(s => s.surveyStatus === "CLOSED").length;
    const allResponses = surveys.flatMap(s => (Array.isArray(s.responses) ? s.responses : []));
    const totalResponses = allResponses.length;
    const overallAvg = totalResponses > 0
      ? (allResponses.reduce((sum, r) => sum + (Number(r.rating) || 0), 0) / totalResponses).toFixed(1)
      : "—";

    setText("b04-kpi-total", surveys.length);
    setText("b04-kpi-open", openCount);
    setText("b04-kpi-responses", totalResponses);
    setText("b04-kpi-rating", overallAvg);

    const livePill = document.getElementById("b04-kpi-live-pill");
    if (livePill) livePill.hidden = openCount === 0;

    setText("b04-count-all", surveys.length);
    setText("b04-count-open", openCount);
    setText("b04-count-draft", draftCount);
    setText("b04-count-closed", closedCount);

    const storeSelect = document.getElementById("b04-store-filter");
    if (storeSelect) {
      const storeNames = Array.from(new Set(surveys.map(s => s.storeName).filter(Boolean)));
      const prevVal = b04FilterStore;
      storeSelect.replaceChildren();
      const allOpt = document.createElement("option");
      allOpt.value = "ALL";
      allOpt.textContent = "すべての店舗";
      storeSelect.appendChild(allOpt);
      storeNames.forEach((name) => {
        const opt = document.createElement("option");
        opt.value = name;
        opt.textContent = name;
        storeSelect.appendChild(opt);
      });
      storeSelect.value = storeNames.includes(prevVal) ? prevVal : "ALL";
      b04FilterStore = storeSelect.value;
    }

    const sortSelect = document.getElementById("b04-sort-select");
    if (sortSelect) {
      sortSelect.value = b04SortBy;
      if (sortSelect.dataset.bound !== "true") {
        sortSelect.dataset.bound = "true";
        sortSelect.addEventListener("change", () => {
          b04SortBy = sortSelect.value || "status_priority";
          renderB04List(true);
        });
      }
    }

    const tabs = document.getElementById("b04-status-tabs");
    const panelEl = document.getElementById("b04-list-panel");
    const activateB04Tab = (btn) => {
      if (!btn || !tabs) return;
      b04FilterStatus = btn.getAttribute("data-b04-status") || "ALL";
      syncTabSelection(tabs, "[data-b04-status]", (b) => b === btn, panelEl);
      renderB04List(true);
    };

    if (tabs) {
      initScrollFadeHint(tabs, "inline", false);
      syncTabSelection(
        tabs,
        "[data-b04-status]",
        (btn) => btn.getAttribute("data-b04-status") === b04FilterStatus,
        panelEl
      );
      if (tabs.dataset.bound !== "true") {
        tabs.dataset.bound = "true";
        tabs.addEventListener("click", (e) => {
          const btn = e.target.closest("[data-b04-status]");
          if (btn) activateB04Tab(btn);
        });
      }
      bindTablistKeyboard(tabs, "[data-b04-status]", activateB04Tab);
    }

    if (storeSelect && storeSelect.dataset.bound !== "true") {
      storeSelect.dataset.bound = "true";
      storeSelect.addEventListener("change", () => {
        b04FilterStore = storeSelect.value;
        renderB04List(true);
      });
    }

    const kwInput = document.getElementById("b04-keyword-filter");
    const kwClear = document.getElementById("b04-keyword-clear");
    const syncClearBtn = () => {
      if (kwClear) kwClear.hidden = !b04FilterKeyword;
    };
    if (kwInput) {
      if (kwInput.value !== b04FilterKeyword) kwInput.value = b04FilterKeyword;
      syncClearBtn();
      if (kwInput.dataset.bound !== "true") {
        kwInput.dataset.bound = "true";
        let b04KwAnnounceTimer = 0;
        kwInput.addEventListener("input", () => {
          b04FilterKeyword = kwInput.value;
          syncClearBtn();
          renderB04List(false);
          clearTimeout(b04KwAnnounceTimer);
          b04KwAnnounceTimer = setTimeout(() => {
            const countText = document.getElementById("b04-visible-count")?.textContent || "0";
            announceSurveyStatus(`アンケートを${countText}件表示しています`);
          }, 350);
        });
      }
    }
    if (kwClear && kwClear.dataset.bound !== "true") {
      kwClear.dataset.bound = "true";
      kwClear.addEventListener("click", () => {
        b04FilterKeyword = "";
        if (kwInput) {
          kwInput.value = "";
          kwInput.focus();
        }
        syncClearBtn();
        renderB04List(true);
      });
    }

    const resetBtn = document.getElementById("b04-reset-filters-btn");
    if (resetBtn && resetBtn.dataset.bound !== "true") {
      resetBtn.dataset.bound = "true";
      resetBtn.addEventListener("click", () => {
        b04FilterStatus = "ALL";
        b04FilterStore = "ALL";
        b04FilterKeyword = "";
        if (kwInput) kwInput.value = "";
        syncClearBtn();
        if (storeSelect) storeSelect.value = "ALL";
        if (tabs) {
          syncTabSelection(
            tabs,
            "[data-b04-status]",
            (btn) => btn.getAttribute("data-b04-status") === "ALL",
            panelEl
          );
        }
        renderB04List(true);
      });
    }

    const listEl = document.getElementById("b04-survey-list");
    if (listEl && listEl.dataset.bound !== "true") {
      listEl.dataset.bound = "true";
      listEl.addEventListener("click", (e) => {
        const closeBtn = e.target.closest("[data-b04-close]");
        if (closeBtn) {
          const targetId = closeBtn.getAttribute("data-b04-close");
          const target = SurveyRepository.getSurveyById(targetId);
          if (!target) return;
          openConfirmDialog({
            id: "b04-close-survey-dialog",
            dialogClass: "b04-confirm-dialog",
            title: "アンケートの回答受付を終了しますか？",
            subtitle: `${target.storeName} ／ ${target.title}`,
            desc: "受付を終了すると、店頭のQRコードから新しい回答を受け付けなくなります。これまでに集まった集計結果は引き続き確認できます。",
            cancelClass: "b04-btn b04-btn-secondary b04-btn-sm",
            confirmLabel: "受付を終了する",
            confirmClass: "b04-btn b04-btn-ghost-danger b04-btn-sm",
            onConfirm: () => {
              const res = SurveyRepository.closeSurvey(target.id);
              if (res?.success) {
                showToast("アンケートの受付を終了しました");
              } else {
                showToast(res?.message || "受付終了に失敗しました");
              }
            }
          });
          return;
        }

        const deleteBtn = e.target.closest("[data-b04-delete]");
        if (deleteBtn) {
          const targetId = deleteBtn.getAttribute("data-b04-delete");
          const target = SurveyRepository.getSurveyById(targetId);
          if (!target || target.surveyStatus !== "DRAFT") return;
          openConfirmDialog({
            id: "b04-delete-survey-dialog",
            dialogClass: "b04-confirm-dialog",
            title: "下書きアンケートを削除しますか？",
            subtitle: `${target.storeName} ／ ${target.title}`,
            desc: "削除した下書きアンケートは元に戻せません。設定した設問内容もすべて削除されます。",
            cancelClass: "b04-btn b04-btn-secondary b04-btn-sm",
            confirmLabel: "削除する",
            confirmClass: "b04-btn b04-btn-ghost-danger b04-btn-sm",
            onConfirm: () => {
              const res = SurveyRepository.deleteSurvey(target.id);
              if (res?.success) {
                showToast("下書きアンケートを削除しました");
              } else {
                showToast(res?.message || "下書きの削除に失敗しました");
              }
            }
          });
        }
      });
    }

    renderB04List();
    return true;
  }

  // =========================================================================
  // B05 (S23): 来店アンケート作成・編集
  // =========================================================================
  let b05Questions = [];
  let b05LoadedKey = null;

  const B05_ESCAPE_LABELS = ["その他", "特になし"];

  function b05FindOptionIndexByLabel(q, label) {
    if (!q || !Array.isArray(q.options)) return -1;
    return q.options.findIndex((opt) => String(opt?.optionText || "").trim() === label);
  }

  function makeEmptyQuestion(answerKind = "SINGLE") {
    return {
      id: `q-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      questionText: "",
      answerKind,
      isRequired: answerKind === "SINGLE",
      options: answerKind === "SINGLE"
        ? [
            { id: `opt-${Date.now()}-1`, optionText: "", isAuto: false },
            { id: `opt-${Date.now()}-2`, optionText: "", isAuto: false }
          ]
        : []
    };
  }

  function hydrateB05(params = {}) {
    const section = document.getElementById("b05-section");
    if (!section) return false;
    showRoleNotice("b05-role-notice", "b05-role-switch-btn", ["business", "admin"], "出店事業主", "business");

    const requestedId = String(params.id || "").trim();
    const notFoundEl = document.getElementById("b05-not-found");
    const lockedEl = document.getElementById("b05-locked-card");
    const editorEl = document.getElementById("b05-editor-layout");
    const stickyFooter = document.getElementById("b05-sticky-footer");
    const editBanner = document.getElementById("b05-edit-banner");

    let targetSurvey = null;
    if (requestedId) {
      targetSurvey = SurveyRepository.getSurveyById(requestedId);
      if (!targetSurvey) {
        notFoundEl.hidden = false;
        lockedEl.hidden = true;
        editorEl.hidden = true;
        if (stickyFooter) stickyFooter.hidden = true;
        return true;
      }
      if (targetSurvey.surveyStatus !== "DRAFT") {
        notFoundEl.hidden = true;
        lockedEl.hidden = false;
        editorEl.hidden = true;
        if (stickyFooter) stickyFooter.hidden = true;
        setText("b05-locked-title", `このアンケートは「${statusBadgeMeta(targetSurvey.surveyStatus).label}」のため編集できません`);
        const qrLink = document.getElementById("b05-locked-qr-link");
        const resLink = document.getElementById("b05-locked-result-link");
        if (qrLink) {
          qrLink.hidden = targetSurvey.surveyStatus !== "OPEN";
          qrLink.href = surveyUrl("b06", { id: targetSurvey.id });
        }
        if (resLink) {
          resLink.href = surveyUrl("b07", { id: targetSurvey.id });
        }
        return true;
      }
    }

    notFoundEl.hidden = true;
    lockedEl.hidden = true;
    editorEl.hidden = false;
    if (stickyFooter) stickyFooter.hidden = false;

    const formEl = document.getElementById("b05-survey-form");
    const storeSelect = document.getElementById("b05-store-select");
    const tplSelect = document.getElementById("b05-template-select");
    const applyTplBtn = document.getElementById("b05-apply-template-btn");
    const tplNote = document.getElementById("b05-template-note");
    const couponSelect = document.getElementById("b05-coupon-select");
    const titleInput = document.getElementById("b05-title");
    const descInput = document.getElementById("b05-description");
    const endsInput = document.getElementById("b05-ends-at");
    const idInput = document.getElementById("b05-survey-id");
    const srcTplInput = document.getElementById("b05-source-template-id");
    const errorBox = document.getElementById("b05-form-error");

    const storeCandidates = SurveyRepository.getStoreCandidates();
    if (targetSurvey && targetSurvey.tenancyId) {
      const hasExistingStore = storeCandidates.some(
        c => c.tenancyId === targetSurvey.tenancyId || (targetSurvey.propId && c.propId === targetSurvey.propId)
      );
      if (!hasExistingStore) {
        storeCandidates.unshift({
          tenancyId: targetSurvey.tenancyId,
          propId: targetSurvey.propId || "",
          storeName: targetSurvey.storeName || "登録済み店舗",
          industryTypeId: "",
          label: `${targetSurvey.storeName || "登録済み店舗"}（保存済み店舗）`,
          isVirtual: true
        });
      }
    }
    const prevStoreVal = storeSelect.value;
    storeSelect.replaceChildren();
    storeCandidates.forEach((c) => {
      const opt = document.createElement("option");
      opt.value = c.tenancyId;
      opt.dataset.propId = c.propId;
      opt.dataset.storeName = c.storeName;
      opt.dataset.industryTypeId = c.industryTypeId;
      opt.textContent = c.label;
      storeSelect.appendChild(opt);
    });

    const templates = SurveyRepository.getTemplates();
    const prevTplVal = tplSelect.value;
    tplSelect.replaceChildren();
    const blankTplOpt = document.createElement("option");
    blankTplOpt.value = "";
    blankTplOpt.textContent = "テンプレートを選択してください…";
    tplSelect.appendChild(blankTplOpt);
    templates.forEach((tpl) => {
      const opt = document.createElement("option");
      opt.value = tpl.id;
      opt.textContent = `【${tpl.industryLabel}】${tpl.customerTitle || tpl.title}`;
      tplSelect.appendChild(opt);
    });
    if (prevTplVal) tplSelect.value = prevTplVal;

    const syncTemplatePreview = () => {
      const curId = tplSelect.value;
      const tpl = SurveyRepository.getTemplates().find(t => t.id === curId) || null;
      if (applyTplBtn) applyTplBtn.disabled = !tpl;
      if (tplNote) {
        if (tpl && (tpl.templateDescription || tpl.description)) {
          tplNote.textContent = tpl.templateDescription || tpl.description;
          tplNote.hidden = false;
        } else {
          tplNote.textContent = "";
          tplNote.hidden = true;
        }
      }
    };

    const rebuildCouponOptions = (couponsList, preferredValue) => {
      couponSelect.replaceChildren();
      const noCouponOpt = document.createElement("option");
      noCouponOpt.value = "";
      noCouponOpt.textContent = "お礼クーポンを設定しない";
      couponSelect.appendChild(noCouponOpt);
      (couponsList || []).forEach((c) => {
        const opt = document.createElement("option");
        opt.value = c.id;
        opt.textContent = `${c.title}（${c.discountValue}）`;
        couponSelect.appendChild(opt);
      });
      if (preferredValue && (couponsList || []).some(c => c.id === preferredValue)) {
        couponSelect.value = preferredValue;
      } else {
        couponSelect.value = "";
      }
    };

    const prevCouponVal = couponSelect.value;
    const syncedInitial = SurveyRepository.syncCoupons();
    rebuildCouponOptions(syncedInitial.coupons, prevCouponVal);

    const loadKey = requestedId || `new:${params.tenancyId || ""}:${params.propId || ""}:${params.templateId || ""}`;
    if (b05LoadedKey !== loadKey) {
      b05LoadedKey = loadKey;
      errorBox.hidden = true;
      errorBox.textContent = "";

      if (targetSurvey) {
        idInput.value = targetSurvey.id;
        srcTplInput.value = targetSurvey.sourceTemplateId || "";
        if (editBanner) {
          editBanner.hidden = false;
          setText("b05-edit-banner-text", `下書き『${targetSurvey.title}』を編集中です`);
        }
        setText("b05-bc-current", "下書き編集");
        setText("b05-page-title", "来店アンケート編集（下書き）");

        const matchedStore = storeCandidates.find(c => c.tenancyId === targetSurvey.tenancyId || (targetSurvey.propId && c.propId === targetSurvey.propId));
        if (matchedStore) storeSelect.value = matchedStore.tenancyId;
        titleInput.value = targetSurvey.title || "";
        descInput.value = targetSurvey.description || "";
        couponSelect.value = targetSurvey.rewardCouponId || "";
        endsInput.value = toDatetimeLocalValue(targetSurvey.endsAt);
        b05Questions = (targetSurvey.questions || []).map((q) => {
          const isReqSingle = q.answerKind !== "TEXT" && Boolean(q.isRequired);
          return {
            id: q.id,
            questionText: q.questionText || "",
            answerKind: q.answerKind === "TEXT" ? "TEXT" : "SINGLE",
            isRequired: isReqSingle,
            options: (q.options || []).map((o) => {
              const text = o.optionText || "";
              return {
                id: o.id,
                optionText: text,
                isAuto: isReqSingle && B05_ESCAPE_LABELS.includes(text.trim())
              };
            })
          };
        });
      } else {
        idInput.value = "";
        srcTplInput.value = "";
        if (editBanner) editBanner.hidden = true;
        setText("b05-bc-current", "新規アンケート作成");
        setText("b05-page-title", "来店アンケート作成");

        if (params.tenancyId && storeCandidates.some(c => c.tenancyId === params.tenancyId)) {
          storeSelect.value = params.tenancyId;
        } else if (params.propId) {
          const byProp = storeCandidates.find(c => c.propId === params.propId);
          if (byProp) storeSelect.value = byProp.tenancyId;
        }

        const initialTpl = params.templateId
          ? templates.find(t => t.id === params.templateId)
          : null;
        if (initialTpl) {
          tplSelect.value = initialTpl.id;
          srcTplInput.value = initialTpl.id;
          titleInput.value = initialTpl.customerTitle || initialTpl.title;
          descInput.value = initialTpl.description || "";
          b05Questions = initialTpl.questions.map(q => ({
            id: `q-${Date.now()}-${q.questionNo}`,
            questionText: q.questionText,
            answerKind: q.answerKind,
            isRequired: q.answerKind === "TEXT" ? false : Boolean(q.isRequired),
            options: (q.options || []).map((o, i) => ({
              id: `opt-${Date.now()}-${q.questionNo}-${i + 1}`,
              optionText: o.optionText,
              isAuto: false
            }))
          }));
        } else {
          tplSelect.value = "";
          titleInput.value = "";
          descInput.value = "";
          couponSelect.value = "";
          endsInput.value = "";
          b05Questions = [makeEmptyQuestion("SINGLE")];
        }
      }
    } else {
      if (prevStoreVal && storeCandidates.some(c => c.tenancyId === prevStoreVal)) storeSelect.value = prevStoreVal;
      if (prevCouponVal) couponSelect.value = prevCouponVal;
    }

    const updateTitleCounter = () => {
      const len = titleInput.value.length;
      const counterEl = document.getElementById("b05-title-counter");
      if (counterEl) {
        counterEl.textContent = `${len} / 200`;
        counterEl.classList.toggle("is-over", len > 200);
      }
    };

    const updateDescCounter = () => {
      const len = descInput.value.length;
      const counterEl = document.getElementById("b05-desc-counter");
      if (counterEl) {
        counterEl.textContent = `${len} / 500`;
        counterEl.classList.toggle("is-over", len > 500);
      }
    };

    const updateSummary = () => {
      const dl = document.getElementById("b05-summary-dl");
      if (!dl) return;
      const totalQ = 1 + b05Questions.length;
      const reqCount = 1 + b05Questions.filter(q => q.answerKind === "SINGLE" && q.isRequired).length;
      const singleCount = b05Questions.filter(q => q.answerKind === "SINGLE").length;
      const textCount = b05Questions.filter(q => q.answerKind === "TEXT").length;
      const selectedOpt = storeSelect.selectedOptions?.[0];
      const storeText = selectedOpt ? (selectedOpt.dataset.storeName || selectedOpt.textContent) : "未選択";
      const coupon = SurveyRepository.getCouponById(couponSelect.value);

      dl.innerHTML = `
        <div class="b05-summary-item">
          <dt>対象店舗</dt>
          <dd>${escapeHtml(storeText)}</dd>
        </div>
        <div class="b05-summary-item">
          <dt>合計設問数</dt>
          <dd>${totalQ} 問<span class="b05-summary-sub">Q1固定 ＋ 独自 ${b05Questions.length} 問</span></dd>
        </div>
        <div class="b05-summary-item">
          <dt>内訳</dt>
          <dd>5段階評価 1 / 選択式 ${singleCount} / 自由記述 ${textCount}</dd>
        </div>
        <div class="b05-summary-item">
          <dt>必須設問</dt>
          <dd>${reqCount} 問<span class="b05-summary-sub">Q1を含む</span></dd>
        </div>
        <div class="b05-summary-item">
          <dt>お礼クーポン</dt>
          <dd>${coupon ? `${escapeHtml(coupon.discountValue)}<span class="b05-summary-sub">${escapeHtml(coupon.title)}</span>` : "なし"}</dd>
        </div>
      `;
    };

    const renderQuestions = () => {
      const container = document.getElementById("b05-questions-container");
      const addBtn = document.getElementById("b05-add-question-btn");
      const limitNote = document.getElementById("b05-question-limit-note");
      if (!container) return;

      container.innerHTML = b05Questions.map((q, qIdx) => {
        const qNo = qIdx + 2;
        const isText = q.answerKind === "TEXT";
        const isReqSingle = !isText && Boolean(q.isRequired);
        const canMoveUp = qIdx > 0;
        const canMoveDown = qIdx < b05Questions.length - 1;
        const canAddOpt = !isText && q.options.length < 8;
        const canRemoveOpt = !isText && q.options.length > 2;
        const hasOther = !isText && b05FindOptionIndexByLabel(q, "その他") !== -1;
        const hasNone = !isText && b05FindOptionIndexByLabel(q, "特になし") !== -1;
        const showEscapeHint = isReqSingle && !hasOther && !hasNone;

        return `
          <article class="b05-q-card" data-q-index="${qIdx}">
            <div class="b05-q-card-head">
              <div class="b05-q-badge-group">
                <span class="b05-q-num-badge">Q${qNo}</span>
                ${isReqSingle ? '<span class="b05-badge-req">必須</span>' : '<span class="b05-badge-opt">任意</span>'}
              </div>
              <div class="b05-q-icon-actions">
                <button type="button" class="b05-icon-btn" data-q-move="-1" ${canMoveUp ? "" : "disabled"} aria-label="Q${qNo}を上へ移動" title="上へ移動">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><polyline points="18 15 12 9 6 15"/></svg>
                </button>
                <button type="button" class="b05-icon-btn" data-q-move="1" ${canMoveDown ? "" : "disabled"} aria-label="Q${qNo}を下へ移動" title="下へ移動">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>
                </button>
                <button type="button" class="b05-icon-btn is-danger" data-q-remove="${qIdx}" aria-label="Q${qNo}を削除" title="設問を削除">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/></svg>
                </button>
              </div>
            </div>

            <div class="b05-field">
              <label class="b05-field-label" for="b05-q-text-${qIdx}">質問文 <span class="b05-badge-req">必須</span></label>
              <input id="b05-q-text-${qIdx}" type="text" class="b05-input" maxlength="300" required aria-invalid="false" data-q-text="${qIdx}" data-error="b05-q-text-error-${qIdx}" value="${escapeHtml(q.questionText)}" placeholder="例: 本日ご注文いただいたメニューをお選びください">
              <div id="b05-q-text-error-${qIdx}" class="form-error-msg">Q${qNo}の質問文を1〜300文字で入力してください。</div>
            </div>

            <div class="b05-q-controls-bar">
              <div class="b05-segmented" role="group" aria-label="Q${qNo}の回答形式">
                <button type="button" class="b05-seg-btn ${!isText ? "is-active" : ""}" aria-pressed="${!isText ? "true" : "false"}" data-q-kind="SINGLE" data-q-idx="${qIdx}">単一選択式</button>
                <button type="button" class="b05-seg-btn ${isText ? "is-active" : ""}" aria-pressed="${isText ? "true" : "false"}" data-q-kind="TEXT" data-q-idx="${qIdx}">自由記述</button>
              </div>

              ${isText ? `
                <span class="b05-text-fixed-note">自由記述は常に任意回答になります</span>
              ` : `
                <label class="b05-toggle-wrap">
                  <input type="checkbox" role="switch" class="b05-toggle-input" data-q-required="${qIdx}" ${q.isRequired ? "checked" : ""}>
                  <span class="b05-toggle-track" aria-hidden="true"></span>
                  <span>回答を必須にする</span>
                </label>
              `}
            </div>

            ${isText ? "" : `
              <div class="b05-options-surface">
                <div class="b05-options-head">
                  <span>選択肢（2〜8個・重複不可）</span>
                  <span>${q.options.length} / 8</span>
                </div>
                <div class="b05-options-list">
                  ${q.options.map((opt, oIdx) => {
                    const showAutoTag = isReqSingle && Boolean(opt.isAuto);
                    return `
                      <div class="b05-option-row">
                        <span class="b05-option-num">${oIdx + 1}.</span>
                        <div class="b05-option-input-wrap${showAutoTag ? " is-auto" : ""}">
                          <input id="b05-opt-${qIdx}-${oIdx}" type="text" class="b05-input" maxlength="200" required aria-invalid="false" data-error="b05-q-opts-error-${qIdx}" data-opt-q="${qIdx}" data-opt-i="${oIdx}" value="${escapeHtml(opt.optionText)}" aria-label="Q${qNo}の選択肢${oIdx + 1}" placeholder="選択肢 ${oIdx + 1}">
                          ${showAutoTag ? '<span class="b05-auto-option-pill">必須補足</span>' : ""}
                        </div>
                        <button type="button" class="b05-icon-btn is-danger" data-opt-remove="${qIdx}:${oIdx}" ${canRemoveOpt ? "" : "disabled"} aria-label="選択肢${oIdx + 1}を削除" title="削除">
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                        </button>
                      </div>
                    `;
                  }).join("")}
                </div>
                <div id="b05-q-opts-error-${qIdx}" class="form-error-msg"></div>
                <div class="b05-option-foot">
                  <div class="b05-option-foot-left">
                    <button type="button" class="b05-btn-inline-add" data-opt-add="${qIdx}" ${canAddOpt ? "" : "disabled"}><span aria-hidden="true">＋</span> 選択肢を追加</button>
                    ${canAddOpt ? "" : '<span class="b05-field-hint">最大8個まで</span>'}
                  </div>
                  ${isReqSingle ? `
                    <div class="b05-quick-option-actions" role="group" aria-label="必須設問の補足選択肢を追加">
                      <button type="button" class="b05-quick-opt-btn${hasOther ? " is-added" : ""}" data-quick-opt="${qIdx}:その他" aria-pressed="${hasOther ? "true" : "false"}" ${!hasOther && !canAddOpt ? "disabled" : ""}><span aria-hidden="true">${hasOther ? "✓" : "＋"}</span> その他</button>
                      <button type="button" class="b05-quick-opt-btn${hasNone ? " is-added" : ""}" data-quick-opt="${qIdx}:特になし" aria-pressed="${hasNone ? "true" : "false"}" ${!hasNone && !canAddOpt ? "disabled" : ""}><span aria-hidden="true">${hasNone ? "✓" : "＋"}</span> 特になし</button>
                    </div>
                  ` : ""}
                </div>
                ${showEscapeHint ? '<p class="b05-escape-hint" role="status">必須設問では回答できないケースを防ぐため、「その他」または「特になし」の追加を推奨しています。</p>' : ""}
              </div>
            `}
          </article>
        `;
      }).join("");

      if (addBtn) addBtn.disabled = b05Questions.length >= 9;
      if (limitNote) {
        limitNote.textContent = b05Questions.length >= 9
          ? "現在 9 / 9 問（上限）"
          : `現在 ${b05Questions.length} / 9 問`;
      }
      updateSummary();
    };

    const syncFieldDescribedBy = (fieldEl, errorElId, attach) => {
      if (!fieldEl || !errorElId) return;
      const ids = (fieldEl.getAttribute("aria-describedby") || "")
        .split(/\s+/)
        .filter((id) => id && id !== errorElId);
      if (attach) ids.push(errorElId);
      if (ids.length) fieldEl.setAttribute("aria-describedby", ids.join(" "));
      else fieldEl.removeAttribute("aria-describedby");
    };

    const setFieldError = (fieldEl, errorElId, message) => {
      if (fieldEl) {
        fieldEl.setAttribute("aria-invalid", "true");
        fieldEl.classList.add("user-invalid-fallback");
        syncFieldDescribedBy(fieldEl, errorElId, true);
      }
      if (errorElId) {
        const errEl = document.getElementById(errorElId);
        if (errEl) {
          if (message) errEl.textContent = message;
          errEl.style.display = "block";
        }
      }
    };

    const clearFieldError = (fieldEl, errorElId) => {
      const targetErrId = errorElId || fieldEl?.getAttribute?.("data-error");
      if (fieldEl) {
        fieldEl.setAttribute("aria-invalid", "false");
        fieldEl.classList.remove("user-invalid-fallback");
        syncFieldDescribedBy(fieldEl, targetErrId, false);
      }
      if (targetErrId) {
        const errEl = document.getElementById(targetErrId);
        if (errEl) errEl.style.display = "";
      }
    };

    const clearAllFieldErrors = () => {
      formEl.querySelectorAll(".user-invalid-fallback").forEach((el) => {
        el.classList.remove("user-invalid-fallback");
      });
      formEl.querySelectorAll('[aria-invalid="true"]').forEach((el) => {
        el.setAttribute("aria-invalid", "false");
        const errId = el.getAttribute("data-error");
        if (errId) syncFieldDescribedBy(el, errId, false);
      });
      formEl.querySelectorAll(".form-error-msg").forEach((el) => {
        el.style.display = "";
      });
    };

    const collectPayload = () => {
      const selectedOpt = storeSelect.selectedOptions?.[0];
      const parsedEnds = parseDatetimeLocalIso(endsInput.value);
      return {
        tenancyId: storeSelect.value,
        propId: selectedOpt?.dataset?.propId || "",
        storeName: selectedOpt?.dataset?.storeName || "",
        sourceTemplateId: srcTplInput.value || null,
        title: titleInput.value,
        description: descInput.value,
        rewardCouponId: couponSelect.value || null,
        endsAt: parsedEnds.ok ? parsedEnds.iso : null,
        questions: b05Questions.map((q, idx) => ({
          id: q.id,
          questionNo: idx + 2,
          questionText: q.questionText,
          answerKind: q.answerKind,
          isRequired: q.answerKind === "TEXT" ? false : Boolean(q.isRequired),
          options: q.answerKind === "SINGLE"
            ? (q.options || []).map((o) => ({ id: o.id, optionText: o.optionText }))
            : []
        }))
      };
    };

    const validateB05Fields = () => {
      clearAllFieldErrors();
      let firstInvalidEl = null;
      let firstMessage = "";
      const recordInvalid = (el, errId, msg) => {
        setFieldError(el, errId, msg);
        if (!firstInvalidEl) {
          firstInvalidEl = el;
          firstMessage = msg;
        }
      };

      if (!String(storeSelect.value || "").trim()) {
        recordInvalid(storeSelect, "b05-store-error", "対象店舗・出店物件を選択してください。");
      }

      const trimmedTitle = String(titleInput.value || "").trim();
      if (!trimmedTitle) {
        recordInvalid(titleInput, "b05-title-error", "アンケートタイトルを入力してください。");
      } else if (trimmedTitle.length > 200) {
        recordInvalid(titleInput, "b05-title-error", "アンケートタイトルは200文字以内で入力してください。");
      }

      const trimmedDesc = String(descInput.value || "").trim();
      if (trimmedDesc.length > 500) {
        recordInvalid(descInput, "b05-desc-error", "案内文は500文字以内で入力してください。");
      }

      const parsedEnds = parseDatetimeLocalIso(endsInput.value);
      if (!parsedEnds.ok) {
        recordInvalid(endsInput, "b05-ends-error", "公開終了日時の形式が正しくありません。");
      } else if (parsedEnds.ms !== null && parsedEnds.ms <= Date.now()) {
        recordInvalid(endsInput, "b05-ends-error", "公開終了日時は現在時刻より後の日時を指定してください。");
      }

      b05Questions.forEach((q, qIdx) => {
        const qNo = qIdx + 2;
        const qTextEl = document.getElementById(`b05-q-text-${qIdx}`);
        const qText = String(q.questionText || "").trim();
        if (!qText) {
          recordInvalid(qTextEl, `b05-q-text-error-${qIdx}`, `Q${qNo}の質問文を入力してください。`);
        } else if (qText.length > 300) {
          recordInvalid(qTextEl, `b05-q-text-error-${qIdx}`, `Q${qNo}の質問文は300文字以内で入力してください。`);
        }

        if (q.answerKind === "SINGLE") {
          const opts = Array.isArray(q.options) ? q.options : [];
          const optsErrId = `b05-q-opts-error-${qIdx}`;
          let qOptErrMsg = "";
          if (opts.length < 2 || opts.length > 8) {
            qOptErrMsg = `Q${qNo}（単一選択式）の選択肢は2〜8個で設定してください。`;
            recordInvalid(document.getElementById(`b05-opt-${qIdx}-0`) || qTextEl, optsErrId, qOptErrMsg);
          } else {
            const seen = new Map();
            opts.forEach((opt, oIdx) => {
              const optEl = document.getElementById(`b05-opt-${qIdx}-${oIdx}`);
              const text = String(opt?.optionText || "").trim();
              if (!text) {
                const msg = `Q${qNo}の選択肢${oIdx + 1}を入力してください。`;
                if (!qOptErrMsg) qOptErrMsg = msg;
                recordInvalid(optEl, optsErrId, qOptErrMsg);
              } else if (text.length > 200) {
                const msg = `Q${qNo}の選択肢は200文字以内で入力してください。`;
                if (!qOptErrMsg) qOptErrMsg = msg;
                recordInvalid(optEl, optsErrId, qOptErrMsg);
              } else if (seen.has(text)) {
                const msg = `Q${qNo}の選択肢「${text}」が重複しています。`;
                if (!qOptErrMsg) qOptErrMsg = msg;
                recordInvalid(optEl, optsErrId, qOptErrMsg);
              } else {
                seen.set(text, oIdx);
              }
            });
          }
        }
      });

      return { valid: !firstInvalidEl, firstInvalidEl, firstMessage };
    };

    const submitSurvey = (goPreview) => {
      errorBox.hidden = true;
      errorBox.textContent = "";

      const fieldCheck = validateB05Fields();
      if (!fieldCheck.valid) {
        const msg = fieldCheck.firstMessage || "入力内容をご確認のうえ、もう一度お試しください。";
        errorBox.textContent = msg;
        errorBox.hidden = false;
        announceSurveyStatus(msg);
        if (fieldCheck.firstInvalidEl) {
          fieldCheck.firstInvalidEl.focus();
          fieldCheck.firstInvalidEl.scrollIntoView?.({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "center" });
        } else {
          errorBox.scrollIntoView?.({ behavior: prefersReducedMotion() ? "auto" : "nearest" });
        }
        return;
      }

      const payload = collectPayload();
      const editingId = idInput.value.trim();
      const res = editingId
        ? SurveyRepository.updateSurvey(editingId, payload)
        : SurveyRepository.createSurvey(payload);

      if (!res || !res.success) {
        errorBox.textContent = res?.message || "入力内容をご確認のうえ、もう一度お試しください。";
        errorBox.hidden = false;
        errorBox.scrollIntoView?.({ behavior: "smooth", block: "nearest" });
        const firstInvalid = formEl.querySelector('[aria-invalid="true"], :invalid');
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      b05LoadedKey = null;
      if (goPreview) {
        showToast("下書きを保存しました。公開前プレビューを開きます");
        window.location.href = surveyUrl("s24", { id: res.survey.id });
      } else {
        showToast("アンケートを下書き保存しました");
        window.location.href = surveyUrl("b04");
      }
    };

    if (formEl.dataset.bound !== "true") {
      formEl.dataset.bound = "true";
      let b05AnnounceTimer = 0;

      const scheduleB05Announce = (fieldEl, errorElId, msg) => {
        clearTimeout(b05AnnounceTimer);
        if (!fieldEl || !msg) return;
        b05AnnounceTimer = setTimeout(() => {
          if (fieldEl.getAttribute?.("aria-invalid") === "true") {
            announceSurveyStatus(msg);
          }
        }, 500);
      };

      const validateB05SingleField = (target) => {
        if (!target) return;
        if (target === storeSelect) {
          if (!String(storeSelect.value || "").trim()) {
            const msg = "対象店舗・出店物件を選択してください。";
            setFieldError(storeSelect, "b05-store-error", msg);
            scheduleB05Announce(storeSelect, "b05-store-error", msg);
          } else {
            clearFieldError(storeSelect, "b05-store-error");
          }
          return;
        }
        if (target === titleInput) {
          const val = String(titleInput.value || "").trim();
          if (!val) {
            const msg = "アンケートタイトルを入力してください。";
            setFieldError(titleInput, "b05-title-error", msg);
            scheduleB05Announce(titleInput, "b05-title-error", msg);
          } else if (val.length > 200) {
            const msg = "アンケートタイトルは200文字以内で入力してください。";
            setFieldError(titleInput, "b05-title-error", msg);
            scheduleB05Announce(titleInput, "b05-title-error", msg);
          } else {
            clearFieldError(titleInput, "b05-title-error");
          }
          return;
        }
        if (target === descInput) {
          const val = String(descInput.value || "").trim();
          if (val.length > 500) {
            const msg = "案内文は500文字以内で入力してください。";
            setFieldError(descInput, "b05-desc-error", msg);
            scheduleB05Announce(descInput, "b05-desc-error", msg);
          } else {
            clearFieldError(descInput, "b05-desc-error");
          }
          return;
        }
        if (target === endsInput) {
          const parsedEnds = parseDatetimeLocalIso(endsInput.value);
          if (!parsedEnds.ok) {
            const msg = "公開終了日時の形式が正しくありません。";
            setFieldError(endsInput, "b05-ends-error", msg);
            scheduleB05Announce(endsInput, "b05-ends-error", msg);
          } else if (parsedEnds.ms !== null && parsedEnds.ms <= Date.now()) {
            const msg = "公開終了日時は現在時刻より後の日時を指定してください。";
            setFieldError(endsInput, "b05-ends-error", msg);
            scheduleB05Announce(endsInput, "b05-ends-error", msg);
          } else {
            clearFieldError(endsInput, "b05-ends-error");
          }
          return;
        }
        const qTextIdxAttr = target.getAttribute?.("data-q-text");
        if (qTextIdxAttr !== null && qTextIdxAttr !== undefined) {
          const qIdx = Number(qTextIdxAttr);
          const qNo = qIdx + 2;
          const val = String(target.value || "").trim();
          if (!val) {
            const msg = `Q${qNo}の質問文を入力してください。`;
            setFieldError(target, `b05-q-text-error-${qIdx}`, msg);
            scheduleB05Announce(target, `b05-q-text-error-${qIdx}`, msg);
          } else if (val.length > 300) {
            const msg = `Q${qNo}の質問文は300文字以内で入力してください。`;
            setFieldError(target, `b05-q-text-error-${qIdx}`, msg);
            scheduleB05Announce(target, `b05-q-text-error-${qIdx}`, msg);
          } else {
            clearFieldError(target, `b05-q-text-error-${qIdx}`);
          }
          return;
        }
        const optQAttr = target.getAttribute?.("data-opt-q");
        if (optQAttr !== null && optQAttr !== undefined) {
          const qIdx = Number(optQAttr);
          const oIdx = Number(target.getAttribute("data-opt-i"));
          const qNo = qIdx + 2;
          const val = String(target.value || "").trim();
          const errId = `b05-q-opts-error-${qIdx}`;
          if (!val) {
            const msg = `Q${qNo}の選択肢${oIdx + 1}を入力してください。`;
            setFieldError(target, errId, msg);
            scheduleB05Announce(target, errId, msg);
          } else if (val.length > 200) {
            const msg = `Q${qNo}の選択肢は200文字以内で入力してください。`;
            setFieldError(target, errId, msg);
            scheduleB05Announce(target, errId, msg);
          } else {
            const opts = b05Questions[qIdx]?.options || [];
            const hasDup = opts.some((o, i) => i !== oIdx && String(o?.optionText || "").trim() === val);
            if (hasDup) {
              const msg = `Q${qNo}の選択肢「${val}」が重複しています。`;
              setFieldError(target, errId, msg);
              scheduleB05Announce(target, errId, msg);
            } else {
              clearFieldError(target, errId);
            }
          }
        }
      };

      formEl.addEventListener("blur", (e) => {
        const target = e.target;
        if (!target || !target.matches?.("select, input, textarea")) return;
        validateB05SingleField(target);
      }, true);

      titleInput.addEventListener("input", () => {
        updateTitleCounter();
        clearFieldError(titleInput, "b05-title-error");
      });
      descInput.addEventListener("input", () => {
        updateDescCounter();
        clearFieldError(descInput, "b05-desc-error");
      });
      endsInput.addEventListener("input", () => clearFieldError(endsInput, "b05-ends-error"));
      endsInput.addEventListener("change", () => {
        clearFieldError(endsInput, "b05-ends-error");
        validateB05SingleField(endsInput);
      });
      storeSelect.addEventListener("change", () => {
        clearFieldError(storeSelect, "b05-store-error");
        validateB05SingleField(storeSelect);
        updateSummary();
      });
      couponSelect.addEventListener("change", updateSummary);
      tplSelect.addEventListener("change", syncTemplatePreview);

      const qContainer = document.getElementById("b05-questions-container");
      qContainer.addEventListener("input", (e) => {
        const qText = e.target.closest("[data-q-text]");
        if (qText) {
          const idx = Number(qText.getAttribute("data-q-text"));
          if (b05Questions[idx]) b05Questions[idx].questionText = qText.value;
          clearFieldError(qText, `b05-q-text-error-${idx}`);
          return;
        }
        const optInput = e.target.closest("[data-opt-q]");
        if (optInput) {
          const qIdx = Number(optInput.getAttribute("data-opt-q"));
          const oIdx = Number(optInput.getAttribute("data-opt-i"));
          const opt = b05Questions[qIdx]?.options?.[oIdx];
          const prevTrimmed = String(opt?.optionText || "").trim();
          const newVal = optInput.value;
          const newTrimmed = String(newVal || "").trim();
          let needsRerender = false;
          if (opt) {
            opt.optionText = newVal;
            if (opt.isAuto && !B05_ESCAPE_LABELS.includes(newTrimmed)) {
              opt.isAuto = false;
              needsRerender = true;
            }
          }
          clearFieldError(optInput);
          const qCard = optInput.closest("[data-q-index]");
          qCard?.querySelectorAll('[data-opt-q].user-invalid-fallback').forEach((el) => {
            if (el === optInput || el.value.trim()) clearFieldError(el);
          });
          const optsErrEl = document.getElementById(`b05-q-opts-error-${qIdx}`);
          if (optsErrEl) optsErrEl.style.display = "";

          if (needsRerender || B05_ESCAPE_LABELS.includes(prevTrimmed) || B05_ESCAPE_LABELS.includes(newTrimmed)) {
            const caretStart = typeof optInput.selectionStart === "number" ? optInput.selectionStart : null;
            const caretEnd = typeof optInput.selectionEnd === "number" ? optInput.selectionEnd : caretStart;
            renderQuestions();
            const restored = document.getElementById(`b05-opt-${qIdx}-${oIdx}`);
            if (restored) {
              restored.focus();
              if (caretStart !== null && typeof restored.setSelectionRange === "function") {
                restored.setSelectionRange(caretStart, caretEnd);
              }
            }
          }
        }
      });

      qContainer.addEventListener("change", (e) => {
        const reqChk = e.target.closest("[data-q-required]");
        if (reqChk) {
          const qIdx = Number(reqChk.getAttribute("data-q-required"));
          if (b05Questions[qIdx] && b05Questions[qIdx].answerKind === "SINGLE") {
            b05Questions[qIdx].isRequired = reqChk.checked;
            renderQuestions();
            qContainer.querySelector(`[data-q-required="${qIdx}"]`)?.focus();
          }
        }
      });

      qContainer.addEventListener("click", (e) => {
        const segBtn = e.target.closest("[data-q-kind]");
        if (segBtn) {
          const qIdx = Number(segBtn.getAttribute("data-q-idx"));
          const nextKind = segBtn.getAttribute("data-q-kind") === "TEXT" ? "TEXT" : "SINGLE";
          const q = b05Questions[qIdx];
          if (!q || q.answerKind === nextKind) return;
          q.answerKind = nextKind;
          if (nextKind === "TEXT") {
            q.isRequired = false;
          } else if (!Array.isArray(q.options) || q.options.length < 2) {
            q.options = [
              { id: `opt-${Date.now()}-1`, optionText: "", isAuto: false },
              { id: `opt-${Date.now()}-2`, optionText: "", isAuto: false }
            ];
          }
          renderQuestions();
          return;
        }
        const moveBtn = e.target.closest("[data-q-move]");
        if (moveBtn) {
          const card = moveBtn.closest("[data-q-index]");
          const idx = Number(card?.getAttribute("data-q-index"));
          const delta = Number(moveBtn.getAttribute("data-q-move"));
          const targetIdx = idx + delta;
          if (idx >= 0 && targetIdx >= 0 && targetIdx < b05Questions.length) {
            const [item] = b05Questions.splice(idx, 1);
            b05Questions.splice(targetIdx, 0, item);
            renderQuestions();
            announceSurveyStatus(`設問をQ${idx + 2}からQ${targetIdx + 2}へ移動しました`);
          }
          return;
        }
        const rmQBtn = e.target.closest("[data-q-remove]");
        if (rmQBtn) {
          const idx = Number(rmQBtn.getAttribute("data-q-remove"));
          const q = b05Questions[idx];
          if (!q) return;
          const qNo = idx + 2;
          const isText = q.answerKind === "TEXT";
          const qText = (q.questionText || "").trim();
          const hasContent = Boolean(qText || (q.options || []).some(o => (o.optionText || "").trim()));
          const doDelete = () => {
            b05Questions.splice(idx, 1);
            renderQuestions();
            showToast(`Q${qNo} を削除しました`);
            announceSurveyStatus(`Q${qNo}を削除しました（現在${b05Questions.length}問）`);
          };
          if (hasContent || isText) {
            const typeLabel = isText
              ? "自由記述（任意）"
              : (q.isRequired ? "単一選択式（必須）" : "単一選択式（任意）");
            const bodyPreviewHtml = isText
              ? '<div class="b05-delete-preview-text">自由記述欄（任意回答・最大1,000文字）</div>'
              : `<ol class="b05-delete-preview-list">${(q.options || []).map((o, oIdx) => `<li><span class="b05-delete-opt-num">${oIdx + 1}.</span><span>${escapeHtml((o.optionText || "").trim() || "（未入力）")}</span></li>`).join("")}</ol>`;
            const detailHtml = `
              <div class="b05-delete-preview">
                <div class="b05-delete-preview-meta">
                  <span class="b05-q-num-badge">Q${qNo}</span>
                  <span class="b05-delete-preview-type">${escapeHtml(typeLabel)}</span>
                </div>
                <p class="b05-delete-preview-q">${escapeHtml(qText || "（質問文未入力）")}</p>
                ${bodyPreviewHtml}
              </div>
            `;
            openConfirmDialog({
              id: "b05-delete-question-dialog",
              title: `Q${qNo} を削除しますか？`,
              detailHtml,
              desc: isText
                ? "この自由記述設問を削除します。よろしいですか？"
                : "この設問の質問文と選択肢が削除されます。よろしいですか？",
              confirmLabel: "削除する",
              confirmClass: "btn-secondary btn-danger-outline",
              onConfirm: doDelete
            });
          } else {
            doDelete();
          }
          return;
        }
        const addOptBtn = e.target.closest("[data-opt-add]");
        if (addOptBtn) {
          const qIdx = Number(addOptBtn.getAttribute("data-opt-add"));
          const q = b05Questions[qIdx];
          if (q && q.options.length < 8) {
            q.options.push({ id: `opt-${Date.now()}-${q.options.length + 1}`, optionText: "", isAuto: false });
            renderQuestions();
            document.getElementById(`b05-opt-${qIdx}-${q.options.length - 1}`)?.focus();
          }
          return;
        }
        const rmOptBtn = e.target.closest("[data-opt-remove]");
        if (rmOptBtn) {
          const [qIdxStr, oIdxStr] = rmOptBtn.getAttribute("data-opt-remove").split(":");
          const q = b05Questions[Number(qIdxStr)];
          if (q && q.options.length > 2) {
            q.options.splice(Number(oIdxStr), 1);
            renderQuestions();
          }
          return;
        }
        const quickOptBtn = e.target.closest("[data-quick-opt]");
        if (quickOptBtn && !quickOptBtn.disabled) {
          const [qIdxStr, label] = quickOptBtn.getAttribute("data-quick-opt").split(":");
          const q = b05Questions[Number(qIdxStr)];
          if (!q || q.answerKind !== "SINGLE" || !q.isRequired) return;
          const existingIdx = b05FindOptionIndexByLabel(q, label);
          if (existingIdx !== -1) {
            if (q.options.length <= 2) {
              showToast("選択肢は最低2個必要なため削除できません");
              return;
            }
            q.options.splice(existingIdx, 1);
            announceSurveyStatus(`Q${Number(qIdxStr) + 2}から「${label}」を削除しました`);
          } else {
            if (q.options.length >= 8) {
              showToast("選択肢が上限（8個）に達しているため追加できません");
              return;
            }
            q.options.push({ id: `opt-${Date.now()}-${q.options.length + 1}`, optionText: label, isAuto: true });
            announceSurveyStatus(`Q${Number(qIdxStr) + 2}に「${label}」を追加しました`);
          }
          renderQuestions();
          qContainer.querySelector(`[data-quick-opt="${qIdxStr}:${label}"]`)?.focus();
        }
      });

      document.getElementById("b05-add-question-btn")?.addEventListener("click", () => {
        if (b05Questions.length >= 9) return;
        b05Questions.push(makeEmptyQuestion("SINGLE"));
        renderQuestions();
        announceSurveyStatus(`Q${b05Questions.length + 1}を追加しました（現在${b05Questions.length}問）`);
        document.getElementById(`b05-q-text-${b05Questions.length - 1}`)?.focus();
      });

      applyTplBtn?.addEventListener("click", () => {
        const tplId = tplSelect.value;
        if (!tplId) {
          showToast("先にテンプレートを選択してください");
          tplSelect.focus();
          return;
        }
        const tpl = SurveyRepository.getTemplates().find(t => t.id === tplId);
        if (!tpl) return;

        const applyNow = () => {
          srcTplInput.value = tpl.id;
          if (!titleInput.value.trim()) titleInput.value = tpl.customerTitle || tpl.title;
          if (!descInput.value.trim()) descInput.value = tpl.description || "";
          b05Questions = tpl.questions.map(q => ({
            id: `q-${Date.now()}-${q.questionNo}`,
            questionText: q.questionText,
            answerKind: q.answerKind,
            isRequired: q.answerKind === "TEXT" ? false : Boolean(q.isRequired),
            options: (q.options || []).map((o, i) => ({
              id: `opt-${Date.now()}-${q.questionNo}-${i + 1}`,
              optionText: o.optionText,
              isAuto: false
            }))
          }));
          clearAllFieldErrors();
          errorBox.hidden = true;
          errorBox.textContent = "";
          updateTitleCounter();
          updateDescCounter();
          renderQuestions();
          showToast(`「${tpl.industryLabel}」テンプレートを適用しました`);
          announceSurveyStatus(`「${tpl.industryLabel}」テンプレートを適用しました（独自設問${b05Questions.length}問）`);
        };

        const hasExistingInput =
          b05Questions.length !== 1 ||
          b05Questions.some((q) => {
            if ((q.questionText || "").trim()) return true;
            if (q.answerKind === "TEXT") return true;
            if (Array.isArray(q.options) && (q.options.length !== 2 || q.options.some(o => (o.optionText || "").trim()))) {
              return true;
            }
            return false;
          });
        if (hasExistingInput) {
          openConfirmDialog({
            id: "b05-apply-template-dialog",
            title: "設問をテンプレートで置き換えますか？",
            subtitle: `選択テンプレート: 【${tpl.industryLabel}】${tpl.customerTitle || tpl.title}`,
            desc: "現在編集中の独自設問（Q2〜）が選択した業種別テンプレートの内容に置き換わります。",
            confirmLabel: "置き換える",
            onConfirm: applyNow
          });
        } else {
          applyNow();
        }
      });

      document.getElementById("b05-save-draft-btn")?.addEventListener("click", () => submitSurvey(false));
      formEl.addEventListener("submit", (e) => {
        e.preventDefault();
        submitSurvey(true);
      });

      // 別タブ（S29）で新規クーポンを作成して戻ってきたとき、クーポンのプルダウンのみ自動再読み込み
      const reloadCouponDropdownOnly = () => {
        const liveSelect = document.getElementById("b05-coupon-select");
        if (!liveSelect) return;
        const sync = SurveyRepository.syncCoupons();
        const existingValues = Array.from(liveSelect.options || liveSelect.children || []).map(o => o.value).filter(Boolean);
        const nextValues = (sync.coupons || []).map(c => c.id);
        const domDiffers = existingValues.length !== nextValues.length
          || existingValues.some((v, idx) => v !== nextValues[idx]);
        if (!sync.changed && !domDiffers) return;

        const currentSelection = liveSelect.value;
        rebuildCouponOptions(sync.coupons, currentSelection);
        updateSummary();
        if (sync.addedIds && sync.addedIds.length > 0) {
          showToast("新しいクーポンを回答お礼クーポン一覧に反映しました");
        }
      };

      if (typeof window !== "undefined" && formEl.dataset.couponSyncBound !== "true") {
        formEl.dataset.couponSyncBound = "true";
        window.addEventListener("focus", reloadCouponDropdownOnly);
        window.addEventListener("storage", (e) => {
          const storageKey = SurveyRepository.getStorageKey();
          if (!e.key || !storageKey || e.key === storageKey) {
            reloadCouponDropdownOnly();
          }
        });
        document.addEventListener("visibilitychange", () => {
          if (document.visibilityState === "visible") {
            reloadCouponDropdownOnly();
          }
        });
      }
    }

    syncTemplatePreview();
    updateTitleCounter();
    updateDescCounter();
    renderQuestions();
    return true;
  }

  // =========================================================================
  // S24: アンケート公開前確認・プレビュー
  // =========================================================================
  let s24LoadedId = null;
  let s24TryState = { surveyId: null, rating: 0, picked: {}, texts: {}, scrollTop: 0 };

  const S24_GIFT_ICON_SVG = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 12 20 22 4 22 4 12"/><rect x="2" y="7" width="20" height="5" rx="1"/><line x1="12" y1="22" x2="12" y2="7"/><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"/><path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"/></svg>';
  const S24_STAR_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="12 2.5 15.09 8.76 22 9.77 17 14.64 18.18 21.52 12 18.27 5.82 21.52 7 14.64 2 9.77 8.91 8.76 12 2.5"/></svg>';

  function formatS24PeriodShort(survey, effectiveEndsIso) {
    if (!survey) return "";
    if (survey.surveyStatus === "DRAFT") {
      return effectiveEndsIso ? `公開確定〜${formatDateTime(effectiveEndsIso)}` : "公開確定〜無期限";
    }
    const startText = survey.startsAt ? formatDateTime(survey.startsAt) : "開始済み";
    const endText = effectiveEndsIso ? formatDateTime(effectiveEndsIso) : "無期限";
    return `${startText}〜${endText}`;
  }

  function hydrateS24(params = {}) {
    if (!document.getElementById("s24-section")) return false;
    showRoleNotice("s24-role-notice", "s24-role-switch-btn", ["business", "admin"], "出店事業主", "business");

    const surveyId = String(params.id || "").trim();
    const survey = surveyId ? SurveyRepository.getSurveyById(surveyId) : null;
    const notFoundEl = document.getElementById("s24-not-found");
    const contentEl = document.getElementById("s24-content");
    const badgeEl = document.getElementById("s24-status-badge");

    if (!survey) {
      s24LoadedId = null;
      s24TryState = { surveyId: null, rating: 0, picked: {}, texts: {}, scrollTop: 0 };
      notFoundEl.hidden = false;
      contentEl.hidden = true;
      if (badgeEl) {
        badgeEl.hidden = true;
        badgeEl.textContent = "";
      }
      return true;
    }

    if (s24TryState.surveyId !== survey.id) {
      s24TryState = { surveyId: survey.id, rating: 0, picked: {}, texts: {}, scrollTop: 0 };
    }

    notFoundEl.hidden = true;
    contentEl.hidden = false;

    const badge = statusBadgeMeta(survey.surveyStatus);
    if (badgeEl) {
      badgeEl.hidden = false;
      badgeEl.className = `s24-status-pill ${badge.cls}`;
      badgeEl.textContent = badge.label;
    }

    const isDraft = survey.surveyStatus === "DRAFT";
    const publishStepEl = document.getElementById("s24-step-publish");
    if (publishStepEl) {
      publishStepEl.classList.toggle("is-done", !isDraft);
      const numEl = publishStepEl.querySelector?.(".s24-step-num");
      if (numEl) numEl.textContent = isDraft ? "3" : "✓";
    }
    setText("s24-publish-heading", isDraft ? "公開設定・確定" : "公開状況・操作");

    const settingsBox = document.getElementById("s24-publish-settings");
    const endsInput = document.getElementById("s24-ends-at");
    const endsError = document.getElementById("s24-ends-error");
    const couponSelect = document.getElementById("s24-coupon-select");
    const lockWarn = document.getElementById("s24-lock-warning");
    const publishedBox = document.getElementById("s24-already-published-box");
    const actionsEl = document.getElementById("s24-actions");
    const phoneEl = document.getElementById("s24-phone-preview");

    settingsBox.hidden = !isDraft;
    lockWarn.hidden = !isDraft;
    publishedBox.hidden = isDraft;

    const totalQ = 1 + (survey.questions?.length || 0);
    const reqCount = 1 + (survey.questions || []).filter(q => q.answerKind === "SINGLE" && q.isRequired).length;

    const bindS24PhoneEvents = () => {
      if (!phoneEl || phoneEl.dataset.bound === "true") return;
      phoneEl.dataset.bound = "true";
      phoneEl.addEventListener("click", (e) => {
        const starBtn = e.target.closest("[data-s24-try-star]");
        if (starBtn) {
          const val = Number(starBtn.getAttribute("data-s24-try-star"));
          s24TryState.rating = val;
          phoneEl.querySelectorAll("[data-s24-try-star]").forEach((b) => {
            const n = Number(b.getAttribute("data-s24-try-star"));
            b.classList.toggle("is-lit", n <= val);
            b.setAttribute("aria-pressed", String(n === val));
          });
          return;
        }
        const optBtn = e.target.closest("[data-s24-try-opt]");
        if (optBtn) {
          const qId = optBtn.getAttribute("data-s24-try-q");
          const optId = optBtn.getAttribute("data-s24-try-opt");
          const isReq = optBtn.getAttribute("data-s24-try-req") === "true";
          const nextPicked = (!isReq && s24TryState.picked[qId] === optId) ? "" : optId;
          s24TryState.picked[qId] = nextPicked;
          const group = optBtn.closest("[data-s24-q-group]");
          group?.querySelectorAll("[data-s24-try-opt]").forEach((b) => {
            const picked = b.getAttribute("data-s24-try-opt") === nextPicked;
            b.classList.toggle("is-picked", picked);
            b.setAttribute("aria-pressed", String(picked));
          });
          return;
        }
        if (e.target.closest("[data-s24-mock-submit]")) {
          showToast("プレビューのため送信は行われません（操作感の確認用）");
        }
      });
      phoneEl.addEventListener("input", (e) => {
        const ta = e.target.closest("[data-s24-try-text]");
        if (ta) {
          const qId = ta.getAttribute("data-s24-try-text");
          if (qId) s24TryState.texts[qId] = ta.value;
        }
      });
      phoneEl.addEventListener("scroll", (e) => {
        if (e.target && e.target.classList?.contains("s24-phone-scroll")) {
          s24TryState.scrollTop = e.target.scrollTop;
        }
      }, { capture: true, passive: true });
    };

    bindS24PhoneEvents();

    const renderS24PreviewAndMeta = (effectiveCouponId, effectiveEndsIso) => {
      const coupon = SurveyRepository.getCouponById(effectiveCouponId);
      const periodShort = formatS24PeriodShort(survey, effectiveEndsIso);

      if (phoneEl) {
        const starsHtml = [1, 2, 3, 4, 5].map((n) => `
          <button type="button" class="s24-try-star-btn ${n <= s24TryState.rating ? "is-lit" : ""}" data-s24-try-star="${n}" aria-label="${n}点" aria-pressed="${s24TryState.rating === n ? "true" : "false"}">${S24_STAR_SVG}</button>
        `).join("");

        const questionsHtml = (survey.questions || []).map((q) => {
          const cleanQuestionText = stripQuestionRequirementSuffix(q.questionText);
          if (q.answerKind === "SINGLE") {
            const pickedId = s24TryState.picked[q.id] || "";
            return `
              <div class="s24-phone-q-card">
                <div class="s24-phone-q-head">
                  <span>Q${q.questionNo}. ${escapeHtml(cleanQuestionText)}</span>
                  ${q.isRequired ? '<span class="s24-badge-req">必須</span>' : '<span class="s24-badge-opt">任意</span>'}
                </div>
                <div class="s24-try-options" data-s24-q-group="${escapeHtml(q.id)}">
                  ${(q.options || []).map((o) => {
                    const isPicked = pickedId === o.id;
                    return `
                      <button type="button" class="s24-try-opt-btn ${isPicked ? "is-picked" : ""}" data-s24-try-q="${escapeHtml(q.id)}" data-s24-try-opt="${escapeHtml(o.id)}" data-s24-try-req="${q.isRequired ? "true" : "false"}" aria-pressed="${isPicked ? "true" : "false"}">
                        <span class="s24-try-radio-dot" aria-hidden="true"></span>
                        <span>${escapeHtml(o.optionText)}</span>
                      </button>
                    `;
                  }).join("")}
                </div>
              </div>
            `;
          }
          return `
            <div class="s24-phone-q-card">
              <div class="s24-phone-q-head">
                <span>Q${q.questionNo}. ${escapeHtml(cleanQuestionText)}</span>
                <span class="s24-badge-opt">任意</span>
              </div>
              <textarea class="s24-phone-textarea" data-s24-try-text="${escapeHtml(q.id)}" maxlength="1000" aria-label="Q${q.questionNo} 自由記述プレビュー" placeholder="ご自由にお書きください（最大1,000文字）">${escapeHtml(s24TryState.texts[q.id] || "")}</textarea>
            </div>
          `;
        }).join("");

        const couponBannerHtml = coupon ? `
          <div id="s24-phone-coupon-banner" class="s24-phone-coupon-banner">
            <span class="s24-phone-coupon-icon" aria-hidden="true">${S24_GIFT_ICON_SVG}</span>
            <div>
              <strong class="s24-phone-coupon-title">回答お礼クーポン付き</strong>
              <span id="s24-phone-coupon-text">${escapeHtml(coupon.title)}（${escapeHtml(coupon.discountValue)}）</span>
            </div>
          </div>
        ` : "";

        const prevScrollEl = phoneEl.querySelector?.(".s24-phone-scroll");
        if (prevScrollEl && typeof prevScrollEl.scrollTop === "number") {
          s24TryState.scrollTop = prevScrollEl.scrollTop;
        }

        phoneEl.innerHTML = `
          <div class="s24-phone-top" aria-hidden="true">
            <span class="s24-phone-notch"></span>
          </div>
          <div class="s24-phone-scroll" tabindex="0" role="region" aria-label="スマートフォン回答画面プレビュー（スクロール可能）">
            <div class="s24-phone-appbar">
              <span class="s24-phone-store-tag">${escapeHtml(survey.storeName)}</span>
              <h2 class="s24-phone-survey-title">${escapeHtml(survey.title)}</h2>
              ${survey.description ? `<p class="s24-phone-survey-desc">${escapeHtml(survey.description)}</p>` : ""}
            </div>
            <div class="s24-phone-body">
              ${couponBannerHtml}
              <div class="s24-phone-q-card">
                <div class="s24-phone-q-head">
                  <span>Q1. 本日の店舗の総合満足度をお聞かせください</span>
                  <span class="s24-badge-req">必須</span>
                </div>
                <div class="s24-try-stars" role="group" aria-label="星評価プレビュー">${starsHtml}</div>
              </div>
              ${questionsHtml}
              <button type="button" class="s24-phone-submit-mock" data-s24-mock-submit="true">回答を送信する（プレビュー）</button>
              <div id="s24-phone-period-foot" class="s24-phone-period-foot">受付期間：${escapeHtml(periodShort)}</div>
            </div>
          </div>
        `;

        const nextScrollEl = phoneEl.querySelector?.(".s24-phone-scroll");
        if (nextScrollEl) {
          if (s24TryState.scrollTop > 0) nextScrollEl.scrollTop = s24TryState.scrollTop;
          initScrollFadeHint(nextScrollEl, "block", true);
        }
      }

      const metaDl = document.getElementById("s24-meta-dl");
      if (metaDl) {
        metaDl.innerHTML = `
          <div class="s24-kv-row"><dt>対象店舗</dt><dd>${escapeHtml(survey.storeName)}</dd></div>
          <div class="s24-kv-row"><dt>タイトル</dt><dd>${escapeHtml(survey.title)}</dd></div>
          <div class="s24-kv-row"><dt>設問構成</dt><dd>合計 ${totalQ} 問（必須 ${reqCount} 問）</dd></div>
          <div class="s24-kv-row"><dt>受付期間</dt><dd>${escapeHtml(periodShort)}</dd></div>
          <div class="s24-kv-row"><dt>お礼クーポン</dt><dd>${coupon ? escapeHtml(coupon.discountValue) : "なし"}</dd></div>
        `;
      }
    };

    if (isDraft) {
      const preserveDraftEdits = (s24LoadedId === survey.id);
      const prevEndsVal = preserveDraftEdits ? endsInput.value : toDatetimeLocalValue(survey.endsAt);
      const prevCouponVal = preserveDraftEdits ? couponSelect.value : (survey.rewardCouponId || "");

      endsInput.value = prevEndsVal;
      if (!preserveDraftEdits) {
        endsInput.classList.remove("user-invalid-fallback");
        endsInput.setAttribute("aria-invalid", "false");
        endsInput.removeAttribute("aria-describedby");
        if (endsError) endsError.style.display = "none";
      }

      const syncedCoupons = SurveyRepository.syncCoupons();
      const coupons = syncedCoupons.coupons || SurveyRepository.getCoupons();
      couponSelect.replaceChildren();
      const noneOpt = document.createElement("option");
      noneOpt.value = "";
      noneOpt.textContent = "お礼クーポンを設定しない";
      couponSelect.appendChild(noneOpt);
      coupons.forEach((c) => {
        const opt = document.createElement("option");
        opt.value = c.id;
        opt.textContent = `${c.title}（${c.discountValue}）`;
        couponSelect.appendChild(opt);
      });
      couponSelect.value = coupons.some(c => c.id === prevCouponVal) ? prevCouponVal : "";
      s24LoadedId = survey.id;

      const syncS24EndsValidation = (showErrors = false) => {
        const parsed = parseDatetimeLocalIso(endsInput.value);
        if (!parsed.ok) {
          if (showErrors) {
            endsInput.classList.add("user-invalid-fallback");
            endsInput.setAttribute("aria-invalid", "true");
            endsInput.setAttribute("aria-describedby", "s24-ends-error");
            if (endsError) {
              endsError.textContent = "公開終了日時の形式が正しくありません。";
              endsError.style.display = "block";
            }
          }
          return { valid: false, iso: null };
        }
        if (parsed.ms !== null && parsed.ms <= Date.now()) {
          if (showErrors) {
            endsInput.classList.add("user-invalid-fallback");
            endsInput.setAttribute("aria-invalid", "true");
            endsInput.setAttribute("aria-describedby", "s24-ends-error");
            if (endsError) {
              endsError.textContent = "公開終了日時は現在時刻（公開開始日時）より後の日時を指定してください。";
              endsError.style.display = "block";
            }
          }
          return { valid: false, iso: parsed.iso };
        }
        endsInput.classList.remove("user-invalid-fallback");
        endsInput.setAttribute("aria-invalid", "false");
        endsInput.removeAttribute("aria-describedby");
        if (endsError) endsError.style.display = "none";
        return { valid: true, iso: parsed.iso };
      };

      const refreshLivePreview = (showEndsErr = false) => {
        const check = syncS24EndsValidation(showEndsErr);
        renderS24PreviewAndMeta(couponSelect.value || null, check.valid ? check.iso : null);
      };

      endsInput.oninput = () => {
        if (endsInput.getAttribute("aria-invalid") === "true") {
          refreshLivePreview(false);
        } else {
          const parsed = parseDatetimeLocalIso(endsInput.value);
          renderS24PreviewAndMeta(couponSelect.value || null, parsed.ok && parsed.ms > Date.now() ? parsed.iso : null);
        }
      };
      endsInput.onblur = () => {
        const check = syncS24EndsValidation(true);
        if (!check.valid && endsError?.textContent) announceSurveyStatus(endsError.textContent);
        renderS24PreviewAndMeta(couponSelect.value || null, check.valid ? check.iso : null);
      };
      endsInput.onchange = () => {
        const check = syncS24EndsValidation(true);
        if (!check.valid && endsError?.textContent) announceSurveyStatus(endsError.textContent);
        renderS24PreviewAndMeta(couponSelect.value || null, check.valid ? check.iso : null);
      };
      couponSelect.onchange = () => refreshLivePreview(false);

      refreshLivePreview(false);

      actionsEl.innerHTML = `
        <button type="button" id="s24-publish-btn" class="s24-btn s24-btn-primary">公開してQRコードを発行する</button>
        <div class="s24-secondary-row">
          <a class="s24-btn s24-btn-secondary" href="${escapeHtml(surveyUrl("b05", { id: survey.id }))}">内容を修正する</a>
          <a class="s24-btn s24-btn-secondary" href="${escapeHtml(surveyUrl("b04"))}">管理一覧へ戻る</a>
        </div>
      `;

      document.getElementById("s24-publish-btn")?.addEventListener("click", () => {
        const endsCheck = syncS24EndsValidation(true);
        if (!endsCheck.valid) {
          endsInput.focus();
          return;
        }

        openConfirmDialog({
          id: "s24-publish-confirm-dialog",
          title: "この内容でアンケートを公開しますか？",
          subtitle: `${survey.storeName} / ${survey.title}`,
          desc: "公開すると回答受付が開始され、店内掲示用QRコード（卓上POP）が発行されます。公開後は設問の編集ができなくなります。",
          confirmLabel: "公開を確定する",
          onConfirm: () => {
            const res = SurveyRepository.publishSurvey(survey.id, {
              endsAt: endsCheck.iso,
              rewardCouponId: couponSelect.value || null
            });
            if (!res?.success) {
              showToast(res?.message || "公開に失敗しました");
              return;
            }
            s24LoadedId = null;
            showToast("アンケートを公開し、店内掲示用QRコードを発行しました");
            window.location.href = surveyUrl("b06", { id: survey.id });
          }
        });
      });
    } else {
      s24LoadedId = null;
      renderS24PreviewAndMeta(survey.rewardCouponId, survey.endsAt);
      publishedBox.textContent = survey.surveyStatus === "OPEN"
        ? "このアンケートはすでに公開中です。店内掲示用QRコードの印刷や集計結果を確認できます。"
        : "このアンケートは受付終了済みです。集計結果画面で回答データを確認できます。";

      actionsEl.innerHTML = `
        ${survey.surveyStatus === "OPEN" ? `<a class="s24-btn s24-btn-primary" href="${escapeHtml(surveyUrl("b06", { id: survey.id }))}">店内掲示用QRを開く</a>` : ""}
        <div class="s24-secondary-row">
          <a class="s24-btn s24-btn-secondary" href="${escapeHtml(surveyUrl("b07", { id: survey.id }))}">集計結果を見る</a>
          <a class="s24-btn s24-btn-secondary" href="${escapeHtml(surveyUrl("b04"))}">管理一覧へ戻る</a>
        </div>
      `;
    }
    return true;
  }

  // =========================================================================
  // B06 (S25): 店内掲示用QR
  // =========================================================================
  let b06PopTheme = "classic";
  let b06CopyTimer = null;
  let b06LastCopyStatus = "";
  const B06_GIFT_ICON_SVG = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 12 20 22 4 22 4 12"/><rect x="2" y="7" width="20" height="5"/><line x1="12" y1="22" x2="12" y2="7"/><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"/><path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"/></svg>';

  function formatCouponPopLabel(coupon) {
    if (!coupon) return "";
    const title = String(coupon.title || "").trim();
    const val = String(coupon.discountValue || "").trim();
    if (title && val) {
      return title.includes(val) ? title : `${title}（${val}）`;
    }
    return title || val;
  }

  function downloadQrPng(targetUrl, surveyId) {
    if (!window.qrcode) {
      showToast("QRコード生成ライブラリを読み込めませんでした");
      return false;
    }
    try {
      const qr = window.qrcode(0, "M");
      qr.addData(targetUrl);
      qr.make();
      const moduleCount = qr.getModuleCount();
      const scale = 16;
      const quiet = 4;
      const canvasSize = (moduleCount + quiet * 2) * scale;
      const canvas = document.createElement("canvas");
      canvas.width = canvasSize;
      canvas.height = canvasSize;
      const ctx = canvas.getContext?.("2d");
      if (!ctx) {
        showToast("PNG画像の生成に対応していない環境です");
        return false;
      }
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvasSize, canvasSize);
      ctx.fillStyle = "#18201c";
      for (let r = 0; r < moduleCount; r += 1) {
        for (let c = 0; c < moduleCount; c += 1) {
          if (qr.isDark(r, c)) {
            ctx.fillRect((c + quiet) * scale, (r + quiet) * scale, scale, scale);
          }
        }
      }
      const safeId = String(surveyId || "survey").replace(/[^a-zA-Z0-9_-]/g, "");
      const link = document.createElement("a");
      link.download = `machiriku-survey-qr-${safeId || "pop"}.png`;
      link.href = canvas.toDataURL("image/png");
      document.body.appendChild(link);
      link.click();
      link.remove();
      showToast("QRコード画像（PNG）を保存しました");
      return true;
    } catch (_) {
      showToast("QRコード画像（PNG）の保存に失敗しました");
      return false;
    }
  }

  function hydrateB06(params = {}) {
    if (!document.getElementById("b06-section")) return false;
    showRoleNotice("b06-role-notice", "b06-role-switch-btn", ["business", "admin"], "出店事業主", "business");

    const surveyId = String(params.id || "").trim();
    const survey = surveyId
      ? SurveyRepository.getSurveyById(surveyId)
      : (SurveyRepository.getSurveys().find(s => s.surveyStatus === "OPEN") || SurveyRepository.getSurveys()[0]);

    const notFoundEl = document.getElementById("b06-not-found");
    const draftGateEl = document.getElementById("b06-draft-gate");
    const contentEl = document.getElementById("b06-content");
    const badgeEl = document.getElementById("b06-status-badge");

    if (!survey) {
      notFoundEl.hidden = false;
      draftGateEl.hidden = true;
      contentEl.hidden = true;
      if (badgeEl) {
        badgeEl.hidden = true;
        badgeEl.textContent = "";
      }
      return true;
    }

    if (survey.surveyStatus === "DRAFT") {
      notFoundEl.hidden = true;
      draftGateEl.hidden = false;
      contentEl.hidden = true;
      if (badgeEl) {
        badgeEl.hidden = true;
        badgeEl.textContent = "";
      }
      const previewLink = document.getElementById("b06-to-preview-link");
      const editLink = document.getElementById("b06-to-edit-link");
      if (previewLink) previewLink.href = surveyUrl("s24", { id: survey.id });
      if (editLink) editLink.href = surveyUrl("b05", { id: survey.id });
      return true;
    }

    notFoundEl.hidden = true;
    draftGateEl.hidden = true;
    contentEl.hidden = false;

    const isClosed = survey.surveyStatus === "CLOSED";
    if (badgeEl) {
      badgeEl.hidden = false;
      badgeEl.className = `b06-status-badge ${isClosed ? "is-closed" : "is-open"}`;
      badgeEl.textContent = isClosed ? "受付終了" : "公開中";
    }

    const closedNotice = document.getElementById("b06-closed-notice");
    if (closedNotice) closedNotice.hidden = !isClosed;

    const relativeAnswerPath = surveyUrl("r03", {
      id: survey.id,
      ...(survey.qrToken ? { token: survey.qrToken } : {})
    });
    const origin = (window.location?.origin && window.location.origin !== "null")
      ? window.location.origin
      : "https://machiriku.utsunomiya.local";
    const absoluteAnswerUrl = `${origin}${relativeAnswerPath}`;

    setText("b06-pop-store", survey.storeName);
    setText("b06-pop-survey-title", survey.title);
    setText("b06-side-store", survey.storeName);
    setText("b06-side-title", survey.title);

    const periodEl = document.getElementById("b06-pop-period");
    if (periodEl) {
      if (survey.endsAt) {
        const endDateStr = formatDateOnly(survey.endsAt);
        periodEl.textContent = isClosed ? `回答期限：${endDateStr}（受付終了）` : `回答期限：${endDateStr}まで`;
        periodEl.hidden = false;
      } else {
        periodEl.textContent = "";
        periodEl.hidden = true;
      }
    }

    const urlInput = document.getElementById("b06-answer-url-input");
    if (urlInput) {
      urlInput.value = absoluteAnswerUrl;
      if (urlInput.dataset.bound !== "true") {
        urlInput.dataset.bound = "true";
        urlInput.addEventListener("click", () => urlInput.select?.());
      }
    }

    const incentiveEl = document.getElementById("b06-pop-incentive");
    const coupon = SurveyRepository.getCouponById(survey.rewardCouponId);
    if (incentiveEl) {
      if (coupon) {
        incentiveEl.className = "b06-pop-reward";
        incentiveEl.innerHTML = `
          <div class="b06-pop-reward-icon" aria-hidden="true">${B06_GIFT_ICON_SVG}</div>
          <div class="b06-pop-reward-text">
            <span class="b06-pop-reward-eyebrow">ご回答お礼クーポン進呈</span>
            <span class="b06-pop-reward-main">${escapeHtml(formatCouponPopLabel(coupon))}</span>
          </div>
        `;
      } else {
        incentiveEl.className = "b06-pop-reward is-plain";
        incentiveEl.textContent = "いただいたご感想は今後のお店づくりに大切に活かします";
      }
    }

    const popSheet = document.getElementById("b06-pop-sheet");
    const styleSwitcher = document.getElementById("b06-style-switcher");
    const applyB06Theme = (theme) => {
      b06PopTheme = theme === "minimal" ? "minimal" : "classic";
      if (popSheet) popSheet.classList.toggle("theme-minimal", b06PopTheme === "minimal");
      styleSwitcher?.querySelectorAll("[data-b06-theme]").forEach((btn) => {
        btn.setAttribute("aria-pressed", btn.getAttribute("data-b06-theme") === b06PopTheme ? "true" : "false");
      });
    };
    applyB06Theme(b06PopTheme);
    if (styleSwitcher && styleSwitcher.dataset.bound !== "true") {
      styleSwitcher.dataset.bound = "true";
      styleSwitcher.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-b06-theme]");
        if (!btn) return;
        applyB06Theme(btn.getAttribute("data-b06-theme"));
      });
    }

    renderQrInto("b06-qr-container", absoluteAnswerUrl, `${survey.storeName} 来店アンケートQRコード`);

    const openAnswerLink = document.getElementById("b06-open-answer-link");
    const openResultLink = document.getElementById("b06-open-result-link");
    const openPreviewLink = document.getElementById("b06-open-preview-link");
    if (openAnswerLink) openAnswerLink.href = relativeAnswerPath;
    if (openResultLink) openResultLink.href = surveyUrl("b07", { id: survey.id });
    if (openPreviewLink) openPreviewLink.href = surveyUrl("s24", { id: survey.id });

    const printBtn = document.getElementById("b06-print-btn");
    if (printBtn && printBtn.dataset.bound !== "true") {
      printBtn.dataset.bound = "true";
      printBtn.addEventListener("click", () => window.print());
    }

    const downloadBtn = document.getElementById("b06-download-qr-btn");
    if (downloadBtn) {
      downloadBtn.onclick = () => downloadQrPng(absoluteAnswerUrl, survey.id);
    }

    const copyBtn = document.getElementById("b06-copy-url-btn");
    const copyStatusEl = document.getElementById("b06-copy-status");
    const executeB06Copy = async () => {
      const targetVal = urlInput ? urlInput.value : absoluteAnswerUrl;
      const copied = await copyTextWithFallback(targetVal);
      if (b06CopyTimer) clearTimeout(b06CopyTimer);
      if (copied) {
        if (copyBtn) copyBtn.textContent = "✓ コピー済";
        showToast("回答用URLをクリップボードにコピーしました");
        let statusMsg = "回答用URLをコピーしました";
        if (statusMsg === b06LastCopyStatus) statusMsg += "\u00A0";
        b06LastCopyStatus = statusMsg;
        if (copyStatusEl) copyStatusEl.textContent = statusMsg;
        b06CopyTimer = setTimeout(() => {
          if (copyBtn) copyBtn.textContent = "URLをコピー";
          if (copyStatusEl) copyStatusEl.textContent = "";
        }, 2200);
      } else {
        showToast("URLをコピーできませんでした（表示中のURLを手動でコピーしてください）");
        let statusMsg = "URLのコピーに失敗しました";
        if (statusMsg === b06LastCopyStatus) statusMsg += "\u00A0";
        b06LastCopyStatus = statusMsg;
        if (copyStatusEl) copyStatusEl.textContent = statusMsg;
      }
    };
    if (urlInput) {
      urlInput._onCopyCommand = executeB06Copy;
      if (urlInput.dataset.cmdBound !== "true") {
        urlInput.dataset.cmdBound = "true";
        urlInput.addEventListener("command", (e) => {
          if (e.command === "--copy") urlInput._onCopyCommand?.();
        });
      }
    }
    if (copyBtn) {
      if (supportsCommandInvoker()) {
        copyBtn.onclick = null;
      } else {
        copyBtn.onclick = executeB06Copy;
      }
    }

    return true;
  }

  // =========================================================================
  // R03 (S26): 来店後アンケート回答
  // =========================================================================
  const STAR_LABELS = {
    1: "不満",
    2: "やや不満",
    3: "ふつう",
    4: "満足",
    5: "とても満足"
  };
  const R03_GIFT_ICON_SVG = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 12 20 22 4 22 4 12"/><rect x="2" y="7" width="20" height="5"/><line x1="12" y1="22" x2="12" y2="7"/><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"/><path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"/></svg>';

  let r03SelectedRating = 0;
  let r03HoverRating = 0;
  let r03JustSubmitted = null;

  function hydrateR03(params = {}) {
    if (!document.getElementById("r03-section")) return false;
    showRoleNotice("r03-role-notice", "r03-role-switch-btn", ["resident"], "地域住民", "resident");

    const surveyId = String(params.id || "").trim();
    const token = String(params.token || "").trim();
    const survey = surveyId
      ? SurveyRepository.getSurveyById(surveyId)
      : (SurveyRepository.getSurveys().find(s => s.surveyStatus === "OPEN") || SurveyRepository.getSurveys()[0]);

    const statusCard = document.getElementById("r03-status-card");
    const completeCard = document.getElementById("r03-complete-card");
    const formCard = document.getElementById("r03-form-card");

    const showBlocked = (title, desc) => {
      statusCard.hidden = false;
      completeCard.hidden = true;
      formCard.hidden = true;
      setText("r03-status-title", title);
      setText("r03-status-desc", desc);
      announceSurveyStatus(title);
      focusHeading(document.getElementById("r03-status-title"));
    };

    if (!survey) {
      showBlocked("アンケートが見つかりません", "指定されたアンケートは存在しないか、現在ご利用いただけません。");
      return true;
    }
    if (survey.surveyStatus === "DRAFT") {
      showBlocked("このアンケートは公開準備中です", "店舗側での公開確定後にご回答いただけます。しばらくお待ちください。");
      return true;
    }
    if (survey.surveyStatus === "CLOSED" || (survey.endsAt && Date.now() > Date.parse(survey.endsAt))) {
      showBlocked("このアンケートの回答受付は終了しました", "ご協力ありがとうございました。受付期間が終了したため、現在は回答できません。");
      return true;
    }
    if (token && survey.qrToken && token !== survey.qrToken) {
      showBlocked("QRコードの有効性が確認できませんでした", "店頭に掲示されている最新のQRコードを再度お読み取りください。");
      return true;
    }

    const coupon = SurveyRepository.getCouponById(survey.rewardCouponId);
    const couponIssuable = coupon ? SurveyRepository.isCouponIssuable(coupon).ok : false;

    const showComplete = (isJustSubmitted, grantedCouponId = null) => {
      statusCard.hidden = true;
      formCard.hidden = true;
      completeCard.hidden = false;
      setText("r03-complete-title", isJustSubmitted ? "ご回答ありがとうございました" : "このアンケートは回答済みです");
      setText("r03-complete-desc", isJustSubmitted
        ? `いただいたご感想は、${survey.storeName}の今後のサービス向上に役立てられます。`
        : "来店アンケートへのご回答は1アカウントにつき1回までとなります。");

      const shownCoupon = isJustSubmitted
        ? (grantedCouponId ? SurveyRepository.getCouponById(grantedCouponId) : null)
        : (coupon && SurveyRepository.hasReceivedCoupon(coupon.id) ? coupon : null);
      const couponBox = document.getElementById("r03-complete-coupon-box");
      const walletLink = document.getElementById("r03-coupon-wallet-link");
      if (shownCoupon && couponBox && walletLink) {
        couponBox.hidden = false;
        walletLink.hidden = false;
        couponBox.innerHTML = `
          <div class="r03-reward-icon" aria-hidden="true">${R03_GIFT_ICON_SVG}</div>
          <div>
            <span class="r03-coupon-ticket-badge">お礼クーポンを受け取りました</span>
            <div class="r03-coupon-ticket-name">${escapeHtml(formatCouponPopLabel(shownCoupon))}</div>
            <div class="r03-coupon-ticket-store">${escapeHtml(shownCoupon.storeName || survey.storeName)}</div>
            <div class="r03-coupon-ticket-note">画面上部の「クーポン」に保存・次回以降利用可</div>
          </div>
        `;
      } else if (couponBox && walletLink) {
        couponBox.hidden = true;
        couponBox.replaceChildren();
        walletLink.hidden = true;
      }
      announceSurveyStatus(isJustSubmitted ? "ご回答ありがとうございました" : "このアンケートは回答済みです");
      focusHeading(document.getElementById("r03-complete-title"));
    };

    if (r03JustSubmitted && r03JustSubmitted.surveyId === survey.id && SurveyRepository.hasAnswered(survey.id)) {
      showComplete(true, r03JustSubmitted.rewardCouponId);
      return true;
    }

    if (SurveyRepository.hasAnswered(survey.id)) {
      showComplete(false);
      return true;
    }

    r03JustSubmitted = null;
    r03SelectedRating = 0;
    r03HoverRating = 0;

    statusCard.hidden = true;
    completeCard.hidden = true;
    formCard.hidden = false;

    setText("r03-store-name", survey.storeName);
    setText("r03-survey-title", survey.title);
    setText("r03-survey-desc", survey.description || "本日はご来店ありがとうございます。今後のサービス向上の参考に、1分ほどでご感想をお聞かせください。");

    const rewardBanner = document.getElementById("r03-reward-banner");
    if (rewardBanner) {
      if (coupon && couponIssuable) {
        rewardBanner.hidden = false;
        rewardBanner.innerHTML = `
          <div class="r03-reward-icon" aria-hidden="true">${R03_GIFT_ICON_SVG}</div>
          <div class="r03-reward-copy">
            <span class="r03-reward-eyebrow">回答お礼クーポン付き</span>
            <span class="r03-reward-title">回答完了後に「${escapeHtml(formatCouponPopLabel(coupon))}」を受け取れます</span>
            <span class="r03-reward-meta">画面上部の「クーポン」に保存・次回以降利用可</span>
          </div>
        `;
      } else {
        rewardBanner.hidden = true;
        rewardBanner.replaceChildren();
      }
    }

    const snap = SurveyRepository.getResidentSnapshotPreview();
    setText("r03-snapshot-note", `1アカウントにつき1回まで回答できます。回答時の住民属性（年代: ${snap.age} / 性別: ${snap.gender} / 居住市区町村: ${snap.municipality}）のみ匿名統計として記録し、番地や位置情報は記録しません。`);

    const customWrap = document.getElementById("r03-custom-questions");
    if (customWrap) {
      customWrap.innerHTML = (survey.questions || []).map((q) => {
        const cleanQuestionText = stripQuestionRequirementSuffix(q.questionText);
        if (q.answerKind === "SINGLE") {
          return `
            <fieldset class="r03-q-card" data-r03-q="${escapeHtml(q.id)}" data-r03-required="${q.isRequired ? "true" : "false"}">
              <legend class="sr-only">Q${q.questionNo}. ${escapeHtml(cleanQuestionText)}（${q.isRequired ? "必須" : "任意"}）</legend>
              <div class="r03-q-head">
                <span class="r03-q-title" aria-hidden="true">Q${q.questionNo}. ${escapeHtml(cleanQuestionText)}</span>
                <span class="r03-q-badge ${q.isRequired ? "is-req" : "is-opt"}">${q.isRequired ? "必須" : "任意"}</span>
              </div>
              <div class="r03-choice-list" data-r03-choice-group="${escapeHtml(q.id)}">
                ${(q.options || []).map((opt, idx) => `
                  <label class="r03-choice-item" for="r03-q-${escapeHtml(q.id)}-opt-${idx}">
                    <input id="r03-q-${escapeHtml(q.id)}-opt-${idx}" type="radio" name="q_${escapeHtml(q.id)}" value="${escapeHtml(opt.id)}" ${q.isRequired && idx === 0 ? "required" : ""}>
                    <span>${escapeHtml(opt.optionText)}</span>
                  </label>
                `).join("")}
              </div>
              ${!q.isRequired ? `
                <div class="r03-clear-row" data-r03-clear-row="${escapeHtml(q.id)}" hidden>
                  <button type="button" class="r03-clear-link" data-clear-radio="q_${escapeHtml(q.id)}" data-clear-qid="${escapeHtml(q.id)}">選択を解除</button>
                </div>
              ` : ""}
              <div class="r03-q-error" id="r03-q-error-${escapeHtml(q.id)}" hidden>いずれか1つを選択してください。</div>
            </fieldset>
          `;
        }
        return `
          <div class="r03-q-card" data-r03-q="${escapeHtml(q.id)}">
            <div class="r03-q-head">
              <label class="r03-q-title" for="r03-text-${escapeHtml(q.id)}">Q${q.questionNo}. ${escapeHtml(cleanQuestionText)}</label>
              <span class="r03-q-badge is-opt">任意</span>
            </div>
            <p class="r03-text-privacy-note">ご記入いただいた内容は店舗のみに届き、一般公開されません。</p>
            <textarea id="r03-text-${escapeHtml(q.id)}" name="q_${escapeHtml(q.id)}" class="r03-textarea" data-r03-text-qid="${escapeHtml(q.id)}" maxlength="1000" placeholder="ご感想やご要望がありましたらご自由にお書きください（最大1000文字）"></textarea>
            <div class="r03-char-count"><span data-r03-char-count="${escapeHtml(q.id)}">0</span> / 1000</div>
          </div>
        `;
      }).join("");
    }

    const formEl = document.getElementById("r03-answer-form");
    const starFieldset = document.getElementById("r03-rating-fieldset");
    const ratingInput = document.getElementById("r03-rating-input");
    const ratingCaption = document.getElementById("r03-rating-caption");
    const ratingStatus = document.getElementById("r03-rating-status");
    const ratingError = document.getElementById("r03-rating-error");
    const progCountEl = document.getElementById("r03-prog-count");
    const progFillEl = document.getElementById("r03-prog-fill");

    const requiredSingleQuestions = (survey.questions || []).filter(q => q.answerKind === "SINGLE" && q.isRequired);
    const totalRequired = 1 + requiredSingleQuestions.length;

    const updateProgress = () => {
      let done = r03SelectedRating > 0 ? 1 : 0;
      requiredSingleQuestions.forEach((q) => {
        if (formEl?.querySelector(`input[name="q_${CSS.escape(q.id)}"]:checked`)) {
          done += 1;
        }
      });
      if (progCountEl) progCountEl.textContent = `${done} / ${totalRequired}`;
      if (progFillEl) progFillEl.style.width = `${Math.round((done / totalRequired) * 100)}%`;
    };

    const setRatingErrorState = (hasError) => {
      starFieldset?.classList.toggle("has-error", Boolean(hasError));
      if (ratingError) ratingError.hidden = !hasError;
      if (ratingInput) {
        ratingInput.setAttribute("aria-invalid", hasError ? "true" : "false");
        const ids = (ratingInput.getAttribute("aria-describedby") || "")
          .split(/\s+/)
          .filter(id => id && id !== "r03-rating-error");
        if (hasError) ids.push("r03-rating-error");
        if (ids.length) ratingInput.setAttribute("aria-describedby", ids.join(" "));
        else ratingInput.removeAttribute("aria-describedby");
      }
    };

    const renderStars = () => {
      const val = Math.min(5, Math.max(0, Number(r03SelectedRating) || 0));
      if (ratingInput) {
        ratingInput.value = String(val);
        ratingInput.setAttribute?.("value", String(val));
        ratingInput.style?.setProperty?.("--min", "0");
        ratingInput.style?.setProperty?.("--max", "5");
        ratingInput.style?.setProperty?.("--step", "1");
        ratingInput.style?.setProperty?.("--control-value", String(val));
        const valText = val > 0
          ? `5段階中 ${val}（${STAR_LABELS[val] || ""}）`
          : "未選択";
        ratingInput.setAttribute("aria-valuetext", valText);
      }
      if (ratingCaption) {
        ratingCaption.textContent = val > 0
          ? `★${val}：${STAR_LABELS[val] || ""}`
          : "星をタップまたはスライドして選択";
      }
      if (ratingStatus) {
        ratingStatus.textContent = val > 0
          ? `選択中: 星${val}つ（${STAR_LABELS[val] || ""}）`
          : "未選択";
      }
      if (val > 0) {
        setRatingErrorState(false);
      }
    };

    const syncFromRatingInput = () => {
      const raw = Number(ratingInput?.value);
      r03SelectedRating = Number.isFinite(raw) ? Math.min(5, Math.max(0, Math.round(raw))) : 0;
      r03HoverRating = 0;
      ratingInput?.style?.removeProperty?.("--pointer-x");
      renderStars();
      updateProgress();
    };

    setRatingErrorState(false);
    renderStars();
    updateProgress();

    if (ratingInput) {
      ratingInput._onRatingSync = syncFromRatingInput;
      if (ratingInput.dataset.bound !== "true") {
        ratingInput.dataset.bound = "true";
        const clearPointerPreview = () => {
          ratingInput.style?.removeProperty?.("--pointer-x");
        };
        ratingInput.addEventListener("input", () => ratingInput._onRatingSync?.());
        ratingInput.addEventListener("change", () => ratingInput._onRatingSync?.());
        ratingInput.addEventListener("pointermove", (e) => {
          if (e.pointerType === "touch" || ratingInput.disabled) return;
          const rect = ratingInput.getBoundingClientRect?.();
          if (!rect || !rect.width) return;
          const isRtl = typeof getComputedStyle === "function" && getComputedStyle(ratingInput).direction === "rtl";
          const x = isRtl ? rect.right - e.clientX : e.clientX - rect.left;
          ratingInput.style?.setProperty?.("--pointer-x", String(Math.min(1, Math.max(0, x / rect.width))));
        });
        ["pointerleave", "pointercancel", "blur"].forEach((evt) => {
          ratingInput.addEventListener(evt, clearPointerPreview);
        });
      }
    }

    if (customWrap) {
      customWrap._onUpdateProgress = updateProgress;
      const syncChoiceGroupStyles = (block) => {
        if (!block) return;
        block.querySelectorAll(".r03-choice-item").forEach((lbl) => {
          const inp = lbl.querySelector('input[type="radio"]');
          lbl.classList.toggle("is-selected", Boolean(inp && inp.checked));
        });
      };

      const setChoiceGroupError = (block, qId, hasError) => {
        if (!block) return;
        block.classList.toggle("has-error", Boolean(hasError));
        const msg = block.querySelector(".r03-q-error");
        if (msg) msg.hidden = !hasError;
        const errId = qId ? `r03-q-error-${qId}` : "";
        block.querySelectorAll('input[type="radio"]').forEach((inp) => {
          inp.setAttribute("aria-invalid", hasError ? "true" : "false");
          if (errId) {
            const ids = (inp.getAttribute("aria-describedby") || "")
              .split(/\s+/)
              .filter(id => id && id !== errId);
            if (hasError) ids.push(errId);
            if (ids.length) inp.setAttribute("aria-describedby", ids.join(" "));
            else inp.removeAttribute("aria-describedby");
          }
        });
      };

      if (customWrap.dataset.bound !== "true") {
        customWrap.dataset.bound = "true";
        customWrap.addEventListener("change", (e) => {
          const target = e.target;
          if (!target || !target.matches('input[type="radio"]')) return;
          const block = target.closest("[data-r03-q]");
          if (!block) return;
          const qId = block.getAttribute("data-r03-q");
          syncChoiceGroupStyles(block);
          setChoiceGroupError(block, qId, false);
          const clearRow = qId ? block.querySelector(`[data-r03-clear-row="${CSS.escape(qId)}"]`) : null;
          if (clearRow) clearRow.hidden = false;
          customWrap._onUpdateProgress?.();
        });
        customWrap.addEventListener("click", (e) => {
          const clr = e.target.closest("[data-clear-radio]");
          if (!clr) return;
          const name = clr.getAttribute("data-clear-radio");
          const qId = clr.getAttribute("data-clear-qid");
          const block = clr.closest("[data-r03-q]");
          customWrap.querySelectorAll(`input[name="${CSS.escape(name)}"]`).forEach((r) => { r.checked = false; });
          syncChoiceGroupStyles(block);
          const clearRow = qId ? block?.querySelector(`[data-r03-clear-row="${CSS.escape(qId)}"]`) : null;
          if (clearRow) clearRow.hidden = true;
          customWrap._onUpdateProgress?.();
        });
        customWrap.addEventListener("input", (e) => {
          const ta = e.target.closest("[data-r03-text-qid]");
          if (!ta) return;
          const qId = ta.getAttribute("data-r03-text-qid");
          const cnt = qId ? customWrap.querySelector(`[data-r03-char-count="${CSS.escape(qId)}"]`) : null;
          if (cnt) cnt.textContent = String(ta.value.length);
        });
      }
      customWrap._setChoiceGroupError = setChoiceGroupError;
    }

    const submitBtn = document.getElementById("r03-submit-btn");
    if (submitBtn) submitBtn.disabled = false;

    formEl.onsubmit = (e) => {
      e.preventDefault();
      let firstErrCard = null;
      let firstFocusTarget = null;
      let invalidCount = 0;

      if (!r03SelectedRating) {
        setRatingErrorState(true);
        invalidCount += 1;
        firstErrCard = starFieldset;
        firstFocusTarget = ratingInput || null;
      }

      const answersMap = {};
      (survey.questions || []).forEach((q) => {
        const block = customWrap?.querySelector(`[data-r03-q="${CSS.escape(q.id)}"]`);
        if (q.answerKind === "SINGLE") {
          const chosen = formEl.querySelector(`input[name="q_${CSS.escape(q.id)}"]:checked`);
          if (!chosen && q.isRequired) {
            customWrap?._setChoiceGroupError?.(block, q.id, true);
            invalidCount += 1;
            if (!firstErrCard) firstErrCard = block;
            if (!firstFocusTarget) {
              firstFocusTarget = formEl.querySelector(`input[name="q_${CSS.escape(q.id)}"]`);
            }
          } else if (chosen) {
            customWrap?._setChoiceGroupError?.(block, q.id, false);
            answersMap[q.id] = chosen.value;
          }
        } else {
          const ta = document.getElementById(`r03-text-${q.id}`);
          if (ta && ta.value.trim()) {
            answersMap[q.id] = ta.value.trim();
          }
        }
      });

      if (firstErrCard) {
        firstErrCard.scrollIntoView?.({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "center" });
        firstFocusTarget?.focus?.();
        const errMsg = `未回答の必須設問が${invalidCount}件あります。先頭の設問へ移動します。`;
        announceSurveyStatus(errMsg);
        showToast("未回答の必須設問があります");
        return;
      }

      if (submitBtn) submitBtn.disabled = true;
      const res = SurveyRepository.submitResponse(survey.id, {
        rating: r03SelectedRating,
        token,
        answers: answersMap
      });

      if (!res || !res.success) {
        if (submitBtn) submitBtn.disabled = false;
        showToast(res?.message || "回答を送信できませんでした");
        if (res?.code === "ALREADY_ANSWERED") {
          showComplete(false);
        }
        return;
      }

      r03JustSubmitted = { surveyId: survey.id, rewardCouponId: res.rewardCouponId || null };
      showToast(res.rewardCouponId ? "ご回答ありがとうございました。クーポンを獲得しました" : "ご回答ありがとうございました");
      showComplete(true, res.rewardCouponId);
      window.scrollTo?.({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
    };

    return true;
  }

  // =========================================================================
  // B07 (S27): 来店アンケート集計ダッシュボード
  // =========================================================================
  const B07_AGE_ORDER = ["10代", "10代以下", "20代", "30代", "40代", "50代", "60代以上", "未回答"];
  const B07_GENDER_ORDER = ["女性", "男性", "その他", "未回答"];
  const B07_DEMO_COLORS = [
    "var(--b07-demo-c1)",
    "var(--b07-demo-c2)",
    "var(--b07-demo-c3)",
    "var(--b07-demo-c4)",
    "var(--b07-demo-c5)"
  ];
  const B07_GENDER_COLOR_MAP = {
    "女性": "var(--b07-demo-c2)",
    "男性": "var(--b07-demo-c4)",
    "その他": "var(--b07-demo-c5)",
    "未回答": "var(--b07-demo-c5)"
  };
  const B07_AXIS_LABELS = { age: "年代", gender: "性別", municipality: "市区町村" };
  const B07_STAR_SVG_PATH = "M12 2.4l2.92 5.92 6.53.95-4.72 4.6 1.11 6.5L12 17.3l-5.84 3.07 1.11-6.5-4.72-4.6 6.53-.95L12 2.4z";
  const B07_COLLATOR = typeof Intl !== "undefined" && Intl.Collator
    ? new Intl.Collator("ja", { numeric: true, sensitivity: "base" })
    : null;

  let b07SelectedSurveyId = null;
  let b07ChoiceSort = "count";
  let b07VocFilter = "ALL";
  let b07VocSearch = "";
  let b07VocSort = "newest";
  let b07ExpandedComments = new Set();
  let b07CrossAxis = "age";
  let b07CrossSortKey = "default";
  let b07CrossSortDir = "desc";
  let b07CrossRenderedSig = "";

  function b07SafePct(num, den) {
    if (!Number.isFinite(num) || !Number.isFinite(den) || den <= 0) return 0;
    return Math.max(0, Math.min(100, Math.round((num / den) * 100)));
  }

  function b07SafeAvg(values) {
    const nums = values.filter(Number.isFinite);
    if (!nums.length) return null;
    return nums.reduce((a, b) => a + b, 0) / nums.length;
  }

  function b07NormalizeDemo(response, axis) {
    if (axis === "age") {
      const v = String(response?.ageGroupSnapshot || "").trim();
      return (!v || v === "未設定") ? "未回答" : v;
    }
    if (axis === "gender") {
      const v = String(response?.genderSnapshot || "").trim();
      return (!v || v === "未設定" || v === "回答しない") ? "未回答" : v;
    }
    const v = String(response?.municipalitySnapshot || "").trim();
    return (!v || v === "未設定") ? "未回答" : v;
  }

  function b07RenderStarMeterHtml(avg) {
    const safeVal = avg == null ? 0 : Math.max(0, Math.min(5, Number(avg) || 0));
    const displayVal = safeVal.toFixed(1);
    const labelText = avg == null ? "集計データなし" : `5段階中 ${displayVal}`;
    return `<meter class="b07-star-meter-native" min="0" max="5" value="${displayVal}" style="--control-value:${displayVal};--min:0;--max:5;" aria-label="平均総合満足度" aria-valuetext="${escapeHtml(labelText)}">${escapeHtml(labelText)}</meter>`;
  }

  function b07ComputeChoiceStats(q, responses) {
    const qAnswers = responses
      .map(r => (r.answers || []).find(a => a.questionId === q.id && a.optionId))
      .filter(Boolean);
    const validCount = qAnswers.length;
    const knownOptionIds = new Set((q.options || []).map(o => o.id));
    const deletedOptionCount = qAnswers.filter(a => !knownOptionIds.has(a.optionId)).length;

    const items = (q.options || []).map((opt, idx) => {
      const count = qAnswers.filter(a => a.optionId === opt.id).length;
      return {
        label: opt.optionText,
        count,
        pct: b07SafePct(count, validCount),
        origIndex: idx
      };
    });
    if (deletedOptionCount > 0) {
      items.push({
        label: "その他の選択肢（削除済み）",
        count: deletedOptionCount,
        pct: b07SafePct(deletedOptionCount, validCount),
        origIndex: items.length
      });
    }

    const posCounts = items.filter(i => i.count > 0).map(i => i.count);
    const maxCount = posCounts.length ? Math.max(...posCounts) : 0;
    const minPosCount = posCounts.length ? Math.min(...posCounts) : 0;
    const topItems = items.filter(i => i.count > 0 && i.count === maxCount);
    const isAllTied = posCounts.length > 1 && maxCount === minPosCount;
    const highlightTop = maxCount > 0 && !isAllTied && topItems.length <= 2;

    return {
      validCount,
      validPct: b07SafePct(validCount, responses.length),
      items,
      maxCount,
      topItems,
      isAllTied,
      highlightTop
    };
  }

  function b07ComputeCrossRows(responses, axis, overallAvg) {
    const groups = new Map();
    responses.forEach((r) => {
      const key = b07NormalizeDemo(r, axis);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(r);
    });
    const total = responses.length;
    const baseAvg = overallAvg == null ? 0 : Number(overallAvg.toFixed(1));

    return Array.from(groups.entries()).map(([label, list]) => {
      const ratings = list.map(r => Number(r.rating)).filter(Number.isFinite);
      const avgRaw = b07SafeAvg(ratings);
      const avgFixed = avgRaw == null ? null : Number(avgRaw.toFixed(1));
      const delta = avgFixed == null ? 0 : Number((avgFixed - baseAvg).toFixed(1));
      const posCount = ratings.filter(v => v >= 4).length;
      return {
        label,
        count: list.length,
        pct: b07SafePct(list.length, total),
        avg: avgFixed,
        delta,
        posCount,
        posPct: b07SafePct(posCount, ratings.length),
        isUnset: label === "未回答"
      };
    });
  }

  function b07SortCrossRows(rows, axis, sortKey, sortDir) {
    const normal = rows.filter(r => !r.isUnset);
    const unset = rows.filter(r => r.isUnset);

    normal.sort((a, b) => {
      if (sortKey === "default") {
        if (axis === "age") {
          const ia = B07_AGE_ORDER.indexOf(a.label);
          const ib = B07_AGE_ORDER.indexOf(b.label);
          return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
        }
        if (axis === "gender") {
          const ia = B07_GENDER_ORDER.indexOf(a.label);
          const ib = B07_GENDER_ORDER.indexOf(b.label);
          return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
        }
        if (b.count !== a.count) return b.count - a.count;
        return (b.avg || 0) - (a.avg || 0);
      }
      let cmp = 0;
      if (sortKey === "label") {
        if (axis === "age") {
          cmp = (B07_AGE_ORDER.indexOf(a.label) === -1 ? 99 : B07_AGE_ORDER.indexOf(a.label)) -
                (B07_AGE_ORDER.indexOf(b.label) === -1 ? 99 : B07_AGE_ORDER.indexOf(b.label));
        } else {
          cmp = B07_COLLATOR ? B07_COLLATOR.compare(a.label, b.label) : a.label.localeCompare(b.label, "ja");
        }
      } else if (sortKey === "count") {
        cmp = a.count - b.count;
      } else if (sortKey === "avg") {
        cmp = (a.avg || 0) - (b.avg || 0);
      } else if (sortKey === "pos") {
        cmp = a.posPct - b.posPct;
      }
      return sortDir === "asc" ? cmp : -cmp;
    });

    return normal.concat(unset);
  }

  function b07ResolveChoiceLabel(q, optionId) {
    if (!optionId) return "";
    const found = (q.options || []).find(o => o.id === optionId);
    return found ? found.optionText : "その他の選択肢（削除済み）";
  }

  function b07FormatSelectOptionLabel(survey) {
    const statusLabel = statusBadgeMeta(survey.surveyStatus).label;
    const rawTitle = String(survey.title || "").trim();
    const cleanTitle = rawTitle
      .replace(/(?:[（(]\s*(?:下書き|公開中|受付終了|未公開)\s*[）)]\s*)+$/, "")
      .trim() || rawTitle;
    return `${survey.storeName}｜${cleanTitle}（${statusLabel}）`;
  }

  function b07ExtractComments(survey, responses) {
    const textQuestions = (survey.questions || []).filter(q => q.answerKind === "TEXT");
    const singleQuestions = (survey.questions || []).filter(q => q.answerKind === "SINGLE");
    const tagQuestions = singleQuestions.slice(0, 3);
    const entries = [];

    responses.forEach((r, rIdx) => {
      const ctxTags = [];
      tagQuestions.forEach((sq) => {
        const ans = (r.answers || []).find(
          a => a.questionId === sq.id && a.optionId != null && String(a.optionId).trim() !== ""
        );
        if (!ans) return;
        const label = b07ResolveChoiceLabel(sq, ans.optionId).trim();
        if (!label || label === "その他" || label === "特にない") return;
        const qText = String(sq.questionText || "");
        let prefix = `Q${sq.questionNo}`;
        let variant = "";
        if (/目的|きっかけ/.test(qText)) {
          prefix = "目的";
        } else if (/満足|良かった|強み/.test(qText)) {
          prefix = "満足";
          variant = "is-strength";
        } else if (/嬉しい|要望|改善|期待|サービス|増やしてほしい|充実/.test(qText)) {
          prefix = "要望";
          variant = "is-demand";
        }
        ctxTags.push({ prefix, label, variant });
      });

      textQuestions.forEach((tq) => {
        const ans = (r.answers || []).find(
          a => a.questionId === tq.id && typeof a.textAnswer === "string" && a.textAnswer.trim().length > 0
        );
        if (!ans) return;
        entries.push({
          commentKey: `${r.id || rIdx}_${tq.id}`,
          questionNo: tq.questionNo,
          rating: Number(r.rating) || 0,
          respondedAt: r.respondedAt || "",
          respondedTs: Date.parse(r.respondedAt || "") || 0,
          age: b07NormalizeDemo(r, "age"),
          gender: b07NormalizeDemo(r, "gender"),
          municipality: b07NormalizeDemo(r, "municipality"),
          text: ans.textAnswer.trim(),
          ctxTags
        });
      });
    });

    return { textQuestions, entries };
  }

  function b07HighlightText(text, query) {
    const safe = escapeHtml(text);
    if (!query) return safe;
    const escapedQ = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return safe.replace(new RegExp(`(${escapedQ})`, "gi"), "<mark>$1</mark>");
  }

  function b07CsvCell(val) {
    let s = String(val == null ? "" : val);
    if (/^[=+\-@]/.test(s)) s = "'" + s;
    if (/[",\r\n]/.test(s)) s = `"${s.replace(/"/g, '""')}"`;
    return s;
  }

  function b07ExportCsv(survey) {
    const responses = Array.isArray(survey?.responses) ? survey.responses : [];
    if (!responses.length) return false;

    const ratings = responses.map(r => Number(r.rating)).filter(Number.isFinite);
    const avg = b07SafeAvg(ratings);
    const posPct = b07SafePct(ratings.filter(v => v >= 4).length, ratings.length);
    const coupon = SurveyRepository.getCouponById(survey.rewardCouponId);
    const couponRate = coupon && coupon.issuedCount > 0
      ? `${b07SafePct(coupon.usedCount, coupon.issuedCount)}% (${coupon.usedCount}/${coupon.issuedCount})`
      : (coupon ? "0% (0/0)" : "未設定");
    const nowText = formatDateTime(new Date().toISOString());
    const singleQs = (survey.questions || []).filter(q => q.answerKind === "SINGLE");
    const textQs = (survey.questions || []).filter(q => q.answerKind === "TEXT");

    const lines = [];
    lines.push(["【基本情報・KPIサマリー】"]);
    lines.push(["店舗名", survey.storeName]);
    lines.push(["アンケート名", survey.title]);
    lines.push(["ステータス", statusBadgeMeta(survey.surveyStatus).label]);
    lines.push(["受付期間", formatPeriodText(survey)]);
    lines.push(["出力日時", nowText]);
    lines.push(["回答総数", `${responses.length}件`]);
    lines.push(["平均総合満足度", avg != null ? avg.toFixed(1) : "—"]);
    lines.push(["高評価率（★4・★5）", `${posPct}%`]);
    lines.push(["お礼クーポン利用率", couponRate]);
    lines.push([]);

    lines.push(["【設問別集計】"]);
    lines.push(["設問番号", "設問文", "選択肢", "回答数", "構成比(%)"]);
    [5, 4, 3, 2, 1].forEach((star) => {
      const cnt = ratings.filter(v => v === star).length;
      lines.push(["Q1", "店舗の総合満足度", `★${star} ${STAR_LABELS[star]}`, cnt, b07SafePct(cnt, ratings.length)]);
    });
    singleQs.forEach((q) => {
      const st = b07ComputeChoiceStats(q, responses);
      st.items.forEach((it) => {
        lines.push([`Q${q.questionNo}`, stripQuestionRequirementSuffix(q.questionText), it.label, it.count, it.pct]);
      });
    });
    lines.push([]);

    lines.push(["【属性別クロス集計】"]);
    lines.push(["軸", "属性", "回答数", "構成比(%)", "平均満足度", "高評価率(%)"]);
    ["age", "gender", "municipality"].forEach((ax) => {
      const rows = b07SortCrossRows(b07ComputeCrossRows(responses, ax, avg), ax, "default", "desc");
      rows.forEach((r) => {
        lines.push([B07_AXIS_LABELS[ax], r.label, r.count, r.pct, r.avg != null ? r.avg.toFixed(1) : "—", r.posPct]);
      });
    });
    lines.push([]);

    lines.push(["【回答明細・自由記述】"]);
    const qHeaders = singleQs.map(q => `Q${q.questionNo}:${stripQuestionRequirementSuffix(q.questionText)}`);
    const tHeaders = textQs.map(q => `Q${q.questionNo}:${stripQuestionRequirementSuffix(q.questionText)}`);
    lines.push(["回答日時", "総合満足度", "年代", "性別", "市区町村"].concat(qHeaders).concat(tHeaders));
    responses.forEach((r) => {
      const qVals = singleQs.map((q) => {
        const a = (r.answers || []).find(x => x.questionId === q.id && x.optionId);
        return a ? b07ResolveChoiceLabel(q, a.optionId) : "";
      });
      const tVals = textQs.map((q) => {
        const a = (r.answers || []).find(x => x.questionId === q.id && typeof x.textAnswer === "string");
        return a ? a.textAnswer.trim() : "";
      });
      lines.push([
        formatDateTime(r.respondedAt),
        Number(r.rating) || "",
        b07NormalizeDemo(r, "age"),
        b07NormalizeDemo(r, "gender"),
        b07NormalizeDemo(r, "municipality")
      ].concat(qVals).concat(tVals));
    });

    const csvText = lines.map(row => row.map(b07CsvCell).join(",")).join("\r\n");
    try {
      const d = new Date();
      const pad = n => String(n).padStart(2, "0");
      const compactDate = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
      const safeId = String(survey.id || "survey").replace(/[^a-zA-Z0-9_-]/g, "");
      const blob = new Blob(["\uFEFF" + csvText], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `machiriku_survey_${safeId}_${compactDate}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast(`集計データをCSVでダウンロードしました（${responses.length}件）`);
      return true;
    } catch (_) {
      showToast("CSV出力に失敗しました");
      return false;
    }
  }

  function hydrateB07(params = {}) {
    if (!document.getElementById("b07-section")) return false;
    showRoleNotice("b07-role-notice", "b07-role-switch-btn", ["business", "admin"], "出店事業主", "business");

    const getReportableSurveys = () => SurveyRepository.getSurveys()
      .filter(s => s.surveyStatus === "OPEN" || s.surveyStatus === "CLOSED")
      .sort((a, b) => {
        const statusDiff = (a.surveyStatus === "OPEN" ? 0 : 1) - (b.surveyStatus === "OPEN" ? 0 : 1);
        if (statusDiff !== 0) return statusDiff;
        return getSurveyUpdatedTs(b) - getSurveyUpdatedTs(a);
      });

    const surveys = getReportableSurveys();
    const noSurveysEl = document.getElementById("b07-no-surveys");
    const dashboardEl = document.getElementById("b07-dashboard");

    if (!surveys.length) {
      noSurveysEl.hidden = false;
      dashboardEl.hidden = true;
      const csvBtn = document.getElementById("b07-export-csv-btn");
      const printBtn = document.getElementById("b07-print-report-btn");
      if (csvBtn) csvBtn.disabled = true;
      if (printBtn) printBtn.disabled = true;
      return true;
    }

    noSurveysEl.hidden = true;
    dashboardEl.hidden = false;

    const selectEl = document.getElementById("b07-survey-select");
    selectEl.replaceChildren();
    surveys.forEach((s) => {
      const opt = document.createElement("option");
      opt.value = s.id;
      opt.textContent = b07FormatSelectOptionLabel(s);
      selectEl.appendChild(opt);
    });

    const urlQueryId = (() => {
      try {
        return new URLSearchParams(window.location?.search || "").get("id") || "";
      } catch (_) {
        return "";
      }
    })().trim();
    const requestedId = String(urlQueryId || params.id || "").trim();
    const initialSurvey = (b07SelectedSurveyId && surveys.find(s => s.id === b07SelectedSurveyId))
      || (requestedId && surveys.find(s => s.id === requestedId))
      || surveys.find(s => s.surveyStatus === "OPEN")
      || surveys[0];
    b07SelectedSurveyId = initialSurvey.id;
    selectEl.value = initialSurvey.id;

    const getActiveSurvey = () => {
      const list = getReportableSurveys();
      return list.find(s => s.id === b07SelectedSurveyId) || list[0] || null;
    };

    const supportsAnchorPosition = () => {
      try {
        return Boolean(window.CSS && typeof window.CSS.supports === "function" && window.CSS.supports("position-area: block-end"));
      } catch (_) {
        return false;
      }
    };

    const supportsNativePopover = () => {
      try {
        return Boolean(window.HTMLElement && Object.prototype.hasOwnProperty.call(window.HTMLElement.prototype, "popover"));
      } catch (_) {
        return false;
      }
    };

    const positionMoreMenuFallback = (btn, menu) => {
      if (!btn || !menu || supportsAnchorPosition()) return;
      if (typeof btn.getBoundingClientRect !== "function" || typeof menu.getBoundingClientRect !== "function") return;
      menu.classList.add("is-js-positioned");
      const btnRect = btn.getBoundingClientRect();
      const menuRect = menu.getBoundingClientRect();
      const vw = window.innerWidth || 1024;
      const vh = window.innerHeight || 768;
      const menuW = menuRect.width || 196;
      const menuH = menuRect.height || 52;
      const left = Math.max(8, Math.min(vw - menuW - 8, btnRect.right - menuW));
      const belowTop = btnRect.bottom + 6;
      const top = (belowTop + menuH > vh - 8 && btnRect.top - menuH - 6 >= 8)
        ? btnRect.top - menuH - 6
        : Math.max(8, belowTop);
      menu.style.left = `${Math.round(left)}px`;
      menu.style.top = `${Math.round(top)}px`;
    };

    const hideMoreMenu = () => {
      const moreBtn = document.getElementById("b07-more-btn");
      const moreMenu = document.getElementById("b07-more-menu");
      if (moreMenu) {
        if (typeof moreMenu.hidePopover === "function") {
          try { moreMenu.hidePopover(); } catch (_) {}
        }
        moreMenu.classList.remove("is-fallback-open");
      }
      if (moreBtn) moreBtn.setAttribute("aria-expanded", "false");
    };

    const pulseVocPanel = () => {
      const panel = document.getElementById("b07-voc-panel");
      if (!panel || panel.hidden) return;
      panel.classList.remove("is-pulse");
      void panel.offsetWidth;
      panel.classList.add("is-pulse");
      panel.scrollIntoView?.({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "nearest" });
    };

    const renderQ1Panel = (responses) => {
      const ratings = responses.map(r => Number(r.rating)).filter(Number.isFinite);
      const avg = b07SafeAvg(ratings);
      const posCount = ratings.filter(v => v >= 4).length;
      const posPct = b07SafePct(posCount, ratings.length);

      setText("b07-q1-hero-score", avg != null ? avg.toFixed(1) : "—");
      const heroStars = document.getElementById("b07-q1-hero-stars");
      if (heroStars) heroStars.innerHTML = b07RenderStarMeterHtml(avg);
      setText("b07-q1-hero-meta", `全${ratings.length}件・高評価 ${posPct}%`);

      const distEl = document.getElementById("b07-rating-dist");
      if (!distEl) return;
      distEl.innerHTML = [5, 4, 3, 2, 1].map((star) => {
        const cnt = ratings.filter(v => v === star).length;
        const pct = b07SafePct(cnt, ratings.length);
        const starCls = star >= 4 ? "" : star === 3 ? "is-mid" : "is-low";
        const fillColor = star >= 4 ? "#e09f1f" : star === 3 ? "#76837c" : "#c04b3c";
        return `
          <div class="b07-dist-row${cnt === 0 ? " is-empty" : ""}">
            <span class="b07-dist-label">
              <span class="b07-dist-star-tag ${starCls} b07-tnum">
                <svg viewBox="0 0 24 24" fill="${fillColor}" aria-hidden="true"><path d="${B07_STAR_SVG_PATH}"/></svg>
                ${star}
              </span>
              <span class="b07-dist-label-text">${STAR_LABELS[star]}</span>
            </span>
            <span class="b07-dist-track" aria-hidden="true">
              <span class="b07-dist-fill star-${star}" style="width:${pct}%;"></span>
            </span>
            <span class="b07-dist-val b07-tnum">${cnt}件 (${pct}%)</span>
          </div>
        `;
      }).join("");
    };

    const renderDemographics = (responses) => {
      const demoEl = document.getElementById("b07-demo-summary");
      if (!demoEl) return;
      const total = responses.length;
      const groups = [
        { label: "年代構成", key: "age", mode: "age" },
        { label: "性別構成", key: "gender", mode: "gender" },
        { label: "居住市区町村", key: "municipality", mode: "municipality" }
      ];

      demoEl.innerHTML = groups.map((g) => {
        const map = new Map();
        responses.forEach((r) => {
          const val = b07NormalizeDemo(r, g.key);
          map.set(val, (map.get(val) || 0) + 1);
        });
        let items = Array.from(map.entries()).map(([label, count]) => ({ label, count }));
        if (g.mode === "age") {
          items.sort((a, b) => (B07_AGE_ORDER.indexOf(a.label) === -1 ? 99 : B07_AGE_ORDER.indexOf(a.label)) - (B07_AGE_ORDER.indexOf(b.label) === -1 ? 99 : B07_AGE_ORDER.indexOf(b.label)));
          items = items.map((it, idx) => ({ ...it, color: it.label === "未回答" ? B07_DEMO_COLORS[4] : B07_DEMO_COLORS[Math.min(idx, 4)] }));
        } else if (g.mode === "gender") {
          items.sort((a, b) => (B07_GENDER_ORDER.indexOf(a.label) === -1 ? 99 : B07_GENDER_ORDER.indexOf(a.label)) - (B07_GENDER_ORDER.indexOf(b.label) === -1 ? 99 : B07_GENDER_ORDER.indexOf(b.label)));
          items = items.map(it => ({ ...it, color: B07_GENDER_COLOR_MAP[it.label] || B07_DEMO_COLORS[4] }));
        } else {
          items.sort((a, b) => b.count - a.count);
          if (items.length > 5) {
            const top4 = items.slice(0, 4);
            const otherCount = items.slice(4).reduce((s, x) => s + x.count, 0);
            items = top4.concat([{ label: "その他", count: otherCount }]);
          }
          items = items.map((it, idx) => ({
            ...it,
            color: (it.label === "その他" || it.label === "未回答") ? B07_DEMO_COLORS[4] : B07_DEMO_COLORS[Math.min(idx, 4)]
          }));
        }

        const maxCount = items.length ? Math.max(...items.map(i => i.count)) : 0;
        const topItems = items.filter(i => i.count === maxCount);
        const hasDominant = items.length > 1 && topItems.length === 1;
        const highlightText = hasDominant ? `${topItems[0].label}が最多（${b07SafePct(topItems[0].count, total)}%）` : "";
        const ariaSummary = items.map(it => `${it.label} ${b07SafePct(it.count, total)}%`).join("、");

        return `
          <div class="b07-demo-group">
            <div class="b07-demo-group-head">
              <h3 class="b07-demo-group-title">${escapeHtml(g.label)}</h3>
              ${highlightText ? `<span class="b07-demo-group-highlight b07-tnum">${escapeHtml(highlightText)}</span>` : ""}
            </div>
            <div class="b07-demo-stack-bar" role="img" aria-label="${escapeHtml(g.label)}：${escapeHtml(ariaSummary)}">
              ${items.map(it => `<div class="b07-demo-stack-seg" style="flex:${it.count} 0 0; background:${it.color};" title="${escapeHtml(it.label)}: ${it.count}件 (${b07SafePct(it.count, total)}%)"></div>`).join("")}
            </div>
            <div class="b07-demo-legend">
              ${items.map(it => `
                <span class="b07-demo-legend-item b07-tnum${hasDominant && it.count === maxCount ? " is-dominant" : ""}">
                  <span class="b07-demo-dot" style="background:${it.color};" aria-hidden="true"></span>
                  <span class="b07-demo-legend-name">${escapeHtml(it.label)}</span>
                  <span class="b07-demo-legend-val">${it.count}件 (${b07SafePct(it.count, total)}%)</span>
                </span>
              `).join("")}
            </div>
          </div>
        `;
      }).join("");
    };

    const renderChoiceQuestions = (survey, responses) => {
      const panelEl = document.getElementById("b07-choice-panel");
      const gridEl = document.getElementById("b07-questions-results");
      if (!gridEl) return;

      const singleQs = (survey.questions || []).filter(q => q.answerKind === "SINGLE");
      if (panelEl) panelEl.hidden = !singleQs.length;
      if (!singleQs.length) {
        gridEl.innerHTML = "";
        return;
      }

      gridEl.dataset.count = String(singleQs.length);
      gridEl.dataset.oddTail = singleQs.length >= 5 && singleQs.length % 2 === 1 ? "true" : "false";

      document.querySelectorAll("#b07-choice-sort-group [data-b07-choice-sort]").forEach((btn) => {
        const active = btn.getAttribute("data-b07-choice-sort") === b07ChoiceSort;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", active ? "true" : "false");
      });

      gridEl.innerHTML = singleQs.map((q) => {
        const stats = b07ComputeChoiceStats(q, responses);
        const sortedItems = stats.items.slice().sort((a, b) => {
          if (b07ChoiceSort === "count") {
            if (b.count !== a.count) return b.count - a.count;
            return a.origIndex - b.origIndex;
          }
          return a.origIndex - b.origIndex;
        });
        const topTagLabel = stats.topItems.length === 2 ? "同率1位" : "最多";
        const warnValid = stats.validPct < 80;

        return `
          <article class="b07-q-result-card">
            <div class="b07-q-meta-bar">
              <span class="b07-q-meta-left">
                <span class="b07-q-num-badge">Q${q.questionNo}</span>
                <span class="b07-q-role-label">単一選択</span>
                <span class="b07-q-req-pill ${q.isRequired ? "is-required" : "is-optional"}">${q.isRequired ? "必須" : "任意"}</span>
              </span>
              <span class="b07-q-valid-badge b07-tnum${warnValid ? " is-warn" : ""}">回答 ${stats.validCount}/${responses.length}件 (${stats.validPct}%)</span>
            </div>
            <h3 class="b07-q-result-title">${escapeHtml(stripQuestionRequirementSuffix(q.questionText))}</h3>
            <div class="b07-opt-list">
              ${sortedItems.map((it) => {
                const isTop = stats.highlightTop && it.count === stats.maxCount;
                const isZero = it.count === 0;
                const rowCls = isTop ? " is-top" : isZero ? " is-zero" : "";
                return `
                  <div class="b07-opt-row${rowCls}">
                    <div class="b07-opt-top-line">
                      <span class="b07-opt-label-wrap">
                        <span class="b07-opt-label">${escapeHtml(it.label)}</span>
                        ${isTop ? `<span class="b07-opt-top-pill">${topTagLabel}</span>` : ""}
                      </span>
                      <span class="b07-opt-val b07-tnum">${it.count}件 (${it.pct}%)</span>
                    </div>
                    <div class="b07-opt-track" aria-hidden="true">
                      <div class="b07-opt-fill" style="width:${it.pct}%;"></div>
                    </div>
                  </div>
                `;
              }).join("")}
            </div>
          </article>
        `;
      }).join("");
    };

    const renderVocSection = (survey, responses, shouldAnnounce = false) => {
      const vocPanel = document.getElementById("b07-voc-panel");
      const gridEl = document.getElementById("b07-voc-grid");
      if (!gridEl) return;

      const { textQuestions, entries: allComments } = b07ExtractComments(survey, responses);
      if (vocPanel) vocPanel.hidden = textQuestions.length === 0;
      if (textQuestions.length === 0) {
        gridEl.innerHTML = "";
        return;
      }

      setText(
        "b07-voc-heading",
        textQuestions.length === 1
          ? `お客様の声（Q${textQuestions[0].questionNo}・自由記述）`
          : "お客様の声（自由記述）"
      );
      setText(
        "b07-voc-sub",
        `全${responses.length}件の回答のうち、${allComments.length}件の自由記述が寄せられています（店舗のみ閲覧可能）`
      );

      const highCount = allComments.filter(c => c.rating >= 4).length;
      const lowCount = allComments.filter(c => c.rating <= 3).length;

      const btnAll = document.getElementById("b07-voc-btn-all");
      const btnHigh = document.getElementById("b07-voc-btn-high");
      const btnLow = document.getElementById("b07-voc-btn-low");
      if (btnAll) btnAll.innerHTML = `すべて <span class="b07-tnum">(${allComments.length})</span>`;
      if (btnHigh) btnHigh.innerHTML = `★4〜5 <span class="b07-tnum">(${highCount})</span>`;
      if (btnLow) btnLow.innerHTML = `${lowCount > 0 ? '<span class="b07-seg-alert-dot" aria-hidden="true"></span>' : ""}★1〜3 <span class="b07-tnum">(${lowCount})</span>`;

      if (!["ALL", "HIGH", "LOW"].includes(b07VocFilter)) b07VocFilter = "ALL";
      [[btnAll, "ALL"], [btnHigh, "HIGH"], [btnLow, "LOW"]].forEach(([btn, key]) => {
        if (!btn) return;
        const active = b07VocFilter === key;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", active ? "true" : "false");
      });

      const searchInput = document.getElementById("b07-voc-search-input");
      const searchClear = document.getElementById("b07-voc-search-clear");
      const sortSelect = document.getElementById("b07-voc-sort-select");
      if (searchClear) searchClear.hidden = b07VocSearch.trim() === "";
      if (searchInput) searchInput.disabled = allComments.length === 0;
      if (sortSelect) {
        sortSelect.disabled = allComments.length === 0;
        sortSelect.value = b07VocSort;
      }

      const q = b07VocSearch.trim().toLowerCase();
      const filtered = allComments.filter((c) => {
        if (b07VocFilter === "HIGH" && c.rating < 4) return false;
        if (b07VocFilter === "LOW" && c.rating > 3) return false;
        if (q) {
          const hay = [c.text, c.age, c.gender, c.municipality, ...c.ctxTags.map(t => `${t.prefix} ${t.label}`)].join(" ").toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      filtered.sort((a, b) => {
        if (b07VocSort === "rating_desc") return (b.rating - a.rating) || (b.respondedTs - a.respondedTs);
        if (b07VocSort === "rating_asc") return (a.rating - b.rating) || (b.respondedTs - a.respondedTs);
        return b.respondedTs - a.respondedTs;
      });

      const isFiltered = b07VocFilter !== "ALL" || q !== "";
      const statusBar = document.getElementById("b07-voc-status-bar");
      if (statusBar) {
        statusBar.hidden = !(isFiltered && allComments.length > 0);
        if (!statusBar.hidden) {
          setText("b07-voc-status-text", `絞り込み結果：${filtered.length}件 / 全${allComments.length}件`);
        }
      }

      if (allComments.length === 0) {
        gridEl.innerHTML = `
          <div class="b07-voc-empty">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
            <p class="b07-voc-empty-title">まだ自由記述のコメントはありません</p>
            <p class="b07-voc-empty-desc">お客様がアンケートで任意コメントを入力すると、ここに表示されます。</p>
          </div>
        `;
        return;
      }

      if (filtered.length === 0) {
        let title = "";
        let desc = "";
        let btnText = "すべてのコメントを表示";
        if (q) {
          title = `「${escapeHtml(b07VocSearch.trim())}」に一致するコメントはありません`;
          desc = "別のキーワードで試すか、★評価の絞り込みを解除してご確認ください。";
          btnText = "検索・絞り込みをリセット";
        } else if (b07VocFilter === "LOW") {
          title = "★1〜3のコメントはありません";
          desc = "現在のコメントはすべて★4以上の高評価です。";
        } else {
          title = "★4〜5のコメントはまだありません";
          desc = "すべてのコメントから改善のヒントを確認できます。";
        }
        gridEl.innerHTML = `
          <div class="b07-voc-empty">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <p class="b07-voc-empty-title">${title}</p>
            <p class="b07-voc-empty-desc">${desc}</p>
            <button type="button" class="b07-btn b07-btn-secondary b07-btn-sm" data-b07-voc-reset="true">${btnText}</button>
          </div>
        `;
        if (shouldAnnounce) announceSurveyStatus("条件に一致するお客様の声はありません");
        return;
      }

      const showQNumTag = textQuestions.length > 1;
      gridEl.innerHTML = filtered.map((c) => {
        const isLow = c.rating <= 3;
        const isLong = c.text.length > 96;
        const isExpanded = b07ExpandedComments.has(c.commentKey);
        return `
          <article class="b07-comment-card${isLow ? " is-low-rating" : ""}">
            <div class="b07-comment-head">
              <span class="b07-comment-star-badge b07-tnum${isLow ? " is-low" : ""}">
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${B07_STAR_SVG_PATH}"/></svg>
                ★${c.rating}
              </span>
              <span class="b07-comment-date b07-tnum">${escapeHtml(formatDateTime(c.respondedAt))}</span>
            </div>
            <div class="b07-comment-body-wrap">
              <p class="b07-comment-body${isLong && !isExpanded ? " is-clamped" : ""}">${b07HighlightText(c.text, b07VocSearch.trim())}</p>
              ${isLong ? `<button type="button" class="b07-comment-expand-btn" data-b07-expand="${escapeHtml(c.commentKey)}">${isExpanded ? "閉じる" : "続きを読む"}</button>` : ""}
            </div>
            ${(showQNumTag || c.ctxTags.length) ? `
              <div class="b07-comment-tags">
                ${showQNumTag ? `<span class="b07-ctx-tag"><span class="b07-ctx-tag-prefix">設問:</span>Q${c.questionNo}</span>` : ""}
                ${c.ctxTags.map(t => `<span class="b07-ctx-tag${t.variant ? ` ${t.variant}` : ""}"><span class="b07-ctx-tag-prefix">${escapeHtml(t.prefix)}:</span>${b07HighlightText(t.label, b07VocSearch.trim())}</span>`).join("")}
              </div>
            ` : ""}
            <div class="b07-comment-footer">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
              <span>${escapeHtml([c.age === "未回答" ? "年代未回答" : c.age, c.gender === "未回答" ? "性別未回答" : c.gender, c.municipality === "未回答" ? "地域未回答" : c.municipality].join("・"))}</span>
            </div>
          </article>
        `;
      }).join("");
      if (shouldAnnounce) {
        announceSurveyStatus(`お客様の声を${filtered.length}件表示しています`);
      }
    };

    const renderCrossTable = (responses, announceSort = false) => {
      const axis = b07CrossAxis;
      const ratings = responses.map(r => Number(r.rating)).filter(Number.isFinite);
      const overallAvg = b07SafeAvg(ratings);
      const overallPosPct = b07SafePct(ratings.filter(v => v >= 4).length, ratings.length);

      const crossTabs = document.getElementById("b07-cross-tabs");
      const crossPanel = document.getElementById("b07-cross-panel");
      if (crossTabs) {
        syncTabSelection(crossTabs, "[data-b07-axis]", (btn) => btn.getAttribute("data-b07-axis") === axis, crossPanel);
        crossTabs.querySelectorAll("[data-b07-axis]").forEach((btn) => {
          btn.classList.toggle("is-active", btn.getAttribute("data-b07-axis") === axis);
        });
      }

      const axisLabel = B07_AXIS_LABELS[axis] || "属性";
      setText("b07-cross-col-label", axisLabel);
      setText("b07-cross-caption", `${axisLabel}別の回答数・構成比・平均満足度・高評価率`);
      setText("b07-cross-baseline-pill", `全体平均 ★${overallAvg != null ? overallAvg.toFixed(1) : "—"}・n=${responses.length}`);

      const thead = document.getElementById("b07-cross-thead");
      if (thead) {
        thead.querySelectorAll("th[data-b07-th-key]").forEach((th) => {
          const key = th.getAttribute("data-b07-th-key");
          if (key === b07CrossSortKey) {
            th.setAttribute("aria-sort", b07CrossSortDir === "asc" ? "ascending" : "descending");
          } else {
            th.removeAttribute("aria-sort");
          }
        });
      }

      const rawRows = b07ComputeCrossRows(responses, axis, overallAvg);
      const baseRows = b07SortCrossRows(rawRows, axis, "default", "desc");
      const rows = b07SortCrossRows(rawRows, axis, b07CrossSortKey, b07CrossSortDir);
      const maxCount = rows.length ? Math.max(...rows.map(r => r.count)) : 0;
      const hasLowSample = rows.some(r => r.count <= 2);

      const formatDelta = d => (d > 0 ? `+${d.toFixed(1)}` : d < 0 ? d.toFixed(1) : "±0.0");
      const deltaClass = d => (d >= 0.2 ? "is-pos" : d <= -0.2 ? "is-neg" : "is-flat");

      const tableEl = document.getElementById("b07-cross-table");
      const tbody = document.getElementById("b07-cross-tbody");
      const mobileCards = document.getElementById("b07-cross-mobile-cards");
      const dataSig = `${b07SelectedSurveyId}:${axis}:${baseRows.map(r => `${r.label}|${r.count}|${r.avg ?? ""}|${r.posPct}`).join(";")}`;

      const getNodeOrder = (container, selector) => {
        if (!container || typeof container.querySelectorAll !== "function") return null;
        const nodes = Array.from(container.querySelectorAll(selector));
        if (nodes.length !== baseRows.length) return null;
        const nodeMap = new Map(nodes.map(n => [n.getAttribute("data-sort-label"), n]));
        const ordered = rows.map(r => nodeMap.get(r.label)).filter(Boolean);
        return ordered.length === baseRows.length ? ordered : null;
      };

      const canReorderExisting = b07CrossRenderedSig === dataSig
        && tbody
        && typeof tbody.querySelectorAll === "function"
        && tbody.querySelectorAll("tr").length === baseRows.length;

      if (canReorderExisting) {
        const orderedRows = getNodeOrder(tbody, "tr");
        if (orderedRows) reorderNodes(tbody, orderedRows, tableEl);
        const orderedCards = getNodeOrder(mobileCards, ".b07-cross-m-card");
        if (orderedCards) reorderNodes(mobileCards, orderedCards, mobileCards);
      } else {
        b07CrossRenderedSig = dataSig;
        if (tbody) {
          tbody.innerHTML = rows.map((r) => {
            const isLow = r.count <= 2;
            const isMax = r.count === maxCount && rows.filter(x => x.count === maxCount).length === 1;
            const hlCls = !isLow && r.delta >= 0.3 ? " is-highlight-pos" : (!isLow && r.delta <= -0.3 ? " is-highlight-neg" : "");
            const rowCls = ((isLow ? "is-low-sample" : "") + hlCls).trim();
            return `
              <tr${rowCls ? ` class="${rowCls}"` : ""} data-sort-label="${escapeHtml(r.label)}" data-sort-count="${r.count}" data-sort-avg="${r.avg != null ? r.avg : ""}" data-sort-pos="${r.posPct}">
                <th scope="row" data-value="${escapeHtml(r.label)}">
                  <span class="b07-cross-attr-name">${escapeHtml(r.label)}</span>
                  ${isLow ? '<span class="b07-low-sample-chip" title="回答数が2件以下のため参考値です">参考</span>' : ""}
                </th>
                <td class="is-num b07-tnum" data-value="${r.count}">${r.count}<span class="b07-cell-unit">件</span></td>
                <td class="is-num b07-tnum" data-value="${r.pct}">
                  <span class="b07-ratio-cell">
                    <span>${r.pct}%</span>
                    <span class="b07-mini-track" aria-hidden="true"><span class="b07-mini-fill${isMax ? " is-max" : ""}" style="width:${r.pct}%;"></span></span>
                  </span>
                </td>
                <td class="is-num b07-tnum" data-value="${r.avg != null ? r.avg : ""}">
                  <span class="b07-avg-cell">
                    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${B07_STAR_SVG_PATH}"/></svg>
                    <span class="b07-avg-score-num">${r.avg != null ? r.avg.toFixed(1) : "—"}</span>
                    <span class="b07-cell-unit">/ 5.0</span>
                    <span class="b07-delta-badge ${deltaClass(r.delta)}">${formatDelta(r.delta)}</span>
                  </span>
                </td>
                <td class="is-num b07-tnum" data-value="${r.posPct}" title="${r.posCount} / ${r.count} 件が高評価">${r.posPct}%</td>
              </tr>
            `;
          }).join("");
        }

        if (mobileCards) {
          mobileCards.innerHTML = rows.map((r) => {
            const isLow = r.count <= 2;
            return `
              <div class="b07-cross-m-card${isLow ? " is-low-sample" : ""}" data-sort-label="${escapeHtml(r.label)}" data-sort-count="${r.count}" data-sort-avg="${r.avg != null ? r.avg : ""}" data-sort-pos="${r.posPct}">
                <div class="b07-cross-m-top">
                  <span>
                    <strong class="b07-cross-attr-name">${escapeHtml(r.label)}</strong>
                    ${isLow ? '<span class="b07-low-sample-chip">参考</span>' : ""}
                  </span>
                  <span class="b07-avg-cell b07-tnum">
                    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${B07_STAR_SVG_PATH}"/></svg>
                    <span class="b07-avg-score-num">${r.avg != null ? r.avg.toFixed(1) : "—"}</span>
                    <span class="b07-delta-badge ${deltaClass(r.delta)}">${formatDelta(r.delta)}</span>
                  </span>
                </div>
                <div class="b07-cross-m-bar" aria-hidden="true"><div class="b07-mini-fill" style="width:${r.pct}%;"></div></div>
                <div class="b07-cross-m-bottom b07-tnum">
                  <span>回答 ${r.count}件（${r.pct}%）</span>
                  <span>高評価率 ${r.posPct}%</span>
                </div>
              </div>
            `;
          }).join("");
        }
      }

      const tfoot = document.getElementById("b07-cross-tfoot");
      if (tfoot) {
        tfoot.innerHTML = `
          <tr>
            <th scope="row">全体平均（基準）</th>
            <td class="is-num b07-tnum">${responses.length}<span class="b07-cell-unit">件</span></td>
            <td class="is-num b07-tnum">100%</td>
            <td class="is-num b07-tnum">
              <span class="b07-avg-cell">
                <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${B07_STAR_SVG_PATH}"/></svg>
                <span>${overallAvg != null ? overallAvg.toFixed(1) : "—"}</span>
                <span class="b07-cell-unit">/ 5.0</span>
                <span class="b07-delta-badge is-flat">基準</span>
              </span>
            </td>
            <td class="is-num b07-tnum">${overallPosPct}%</td>
          </tr>
        `;
      }

      const footnote = document.getElementById("b07-cross-footnote");
      if (footnote) footnote.hidden = !hasLowSample;

      if (announceSort) {
        const keyNames = { label: axisLabel, count: "回答数", avg: "平均満足度", pos: "高評価率", default: "デフォルト" };
        const dirText = b07CrossSortDir === "asc" ? "昇順" : "降順";
        setText("b07-cross-sort-status", `${keyNames[b07CrossSortKey] || ""}の${dirText}に並び替えました（${rows.length}行）`);
      }
    };

    const renderDashboard = (surveyId) => {
      const reportable = getReportableSurveys();
      const survey = reportable.find(s => s.id === surveyId) || reportable[0];
      if (!survey) return;
      b07SelectedSurveyId = survey.id;
      hideMoreMenu();

      const responses = Array.isArray(survey.responses) ? survey.responses : [];
      const count = responses.length;
      const hasAnalytics = count > 0 && survey.surveyStatus !== "DRAFT";
      const coupon = SurveyRepository.getCouponById(survey.rewardCouponId);

      const badge = statusBadgeMeta(survey.surveyStatus);
      const badgeEl = document.getElementById("b07-status-badge");
      const statusTextEl = document.getElementById("b07-status-text");
      if (badgeEl) {
        const cls = survey.surveyStatus === "OPEN" ? "is-open" : (survey.surveyStatus === "CLOSED" ? "is-closed" : "is-draft");
        badgeEl.className = `b07-status-badge ${cls}`;
        if (statusTextEl) statusTextEl.textContent = badge.label;
        else badgeEl.textContent = badge.label;
      }

      const csvBtn = document.getElementById("b07-export-csv-btn");
      const printBtn = document.getElementById("b07-print-report-btn");
      if (csvBtn) {
        csvBtn.disabled = !hasAnalytics;
        csvBtn.title = hasAnalytics ? "集計データをCSVでダウンロード" : "回答が1件以上あると出力できます";
      }
      if (printBtn) {
        printBtn.disabled = !hasAnalytics;
        printBtn.title = hasAnalytics ? "集計レポートを印刷・PDF保存" : "回答が1件以上あると出力できます";
      }

      const qrLink = document.getElementById("b07-link-qr");
      const moreWrap = document.getElementById("b07-more-wrap");
      const closeBtn = document.getElementById("b07-close-survey-btn");
      if (qrLink) {
        const isClosedSurvey = survey.surveyStatus === "CLOSED";
        qrLink.hidden = survey.surveyStatus === "DRAFT";
        qrLink.classList.toggle("is-disabled", isClosedSurvey);
        qrLink.classList.toggle("b07-btn-primary", survey.surveyStatus === "OPEN" && count === 0);
        qrLink.classList.toggle("b07-btn-secondary", !(survey.surveyStatus === "OPEN" && count === 0));
        if (isClosedSurvey) {
          qrLink.removeAttribute("href");
          qrLink.setAttribute("aria-disabled", "true");
          qrLink.setAttribute("tabindex", "-1");
        } else {
          qrLink.setAttribute("href", surveyUrl("b06", { id: survey.id }));
          qrLink.removeAttribute("aria-disabled");
          qrLink.removeAttribute("tabindex");
        }
      }
      const isOpenSurvey = survey.surveyStatus === "OPEN";
      if (moreWrap) moreWrap.hidden = !isOpenSurvey;
      if (closeBtn) {
        closeBtn.hidden = !isOpenSurvey;
        closeBtn.onclick = () => {
          hideMoreMenu();
          const couponImpactHtml = coupon
            ? `「${escapeHtml(coupon.discountValue)}」の新規配布は停止されます。すでに回答者へ配布済みのクーポンは、有効期限内であれば引き続き利用できます。`
            : "お礼クーポンは未設定です（配布済みクーポンへの影響はありません）。";
          openConfirmDialog({
            id: "b07-close-dialog",
            dialogClass: "b04-confirm-dialog b07-close-confirm-dialog",
            title: "アンケートの回答受付を終了しますか？",
            subtitle: `${survey.storeName} ／ ${survey.title}`,
            detailHtml: `
              <div class="b07-close-impact-box">
                <p class="b07-close-impact-title">受付終了による影響</p>
                <ul class="b07-close-impact-list">
                  <li><strong>終了後の再開・再公開はできません。</strong>管理一覧を含め元に戻せないため、再実施する場合は新しいアンケートを作成してください。</li>
                  <li><strong>既存のQRコード：</strong>読み取っても「回答受付は終了しました」と表示され、新しい回答は受け付けなくなります。</li>
                  <li><strong>お礼クーポン：</strong>${couponImpactHtml}</li>
                </ul>
              </div>
            `,
            desc: "これまでに集まった集計結果の閲覧やCSV出力・印刷は、受付終了後も引き続き行えます。",
            cancelClass: "b04-btn b04-btn-secondary b04-btn-sm",
            confirmLabel: "受付を終了する",
            confirmClass: "b04-btn b04-btn-ghost-danger b04-btn-sm",
            onConfirm: () => {
              const res = SurveyRepository.closeSurvey(survey.id);
              if (res?.success) showToast("アンケートの受付を終了しました");
            }
          });
        };
      }

      const periodText = formatPeriodText(survey).replace(/^受付期間:\s*/, "");
      const latestAt = count > 0
        ? responses.slice().sort((a, b) => (Date.parse(b.respondedAt || "") || 0) - (Date.parse(a.respondedAt || "") || 0))[0]?.respondedAt
        : null;

      const metaRow = document.getElementById("b07-period-note");
      if (metaRow) {
        metaRow.innerHTML = `
          <span class="b07-meta-chip">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
            ${escapeHtml(survey.storeName)}
          </span>
          <span class="b07-meta-chip">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
            ${escapeHtml(periodText)}
          </span>
          ${latestAt ? `
            <span class="b07-meta-chip">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
              最終回答：${escapeHtml(formatDateTime(latestAt))}
            </span>
          ` : ""}
        `;
      }

      setText("b07-print-title", `${survey.title}｜集計レポート`);
      setText("b07-print-meta", `${survey.storeName} ／ ${badge.label} ／ ${periodText} ／ 出力：${formatDateTime(new Date().toISOString())}`);

      const zeroEl = document.getElementById("b07-zero-responses");
      const chartsEl = document.getElementById("b07-charts-area");
      if (!hasAnalytics) {
        if (zeroEl) zeroEl.hidden = false;
        if (chartsEl) chartsEl.hidden = true;
        const zeroQr = document.getElementById("b07-zero-qr-link");
        const zeroAns = document.getElementById("b07-zero-answer-link");
        if (survey.surveyStatus === "CLOSED") {
          setText("b07-zero-title", "回答がないまま受付を終了しました");
          setText("b07-zero-desc", "このアンケートには回答が登録されていません。管理一覧から別のアンケートを確認できます。");
          if (zeroQr) {
            zeroQr.href = surveyUrl("b04");
            zeroQr.textContent = "管理一覧へ戻る";
          }
        } else {
          setText("b07-zero-title", "まだ回答が届いていません");
          setText("b07-zero-desc", "テーブルやレジ横にQRコードを掲示すると、お客様の回答がリアルタイムに集計されます。");
          if (zeroQr) {
            zeroQr.href = surveyUrl("b06", { id: survey.id });
            zeroQr.textContent = "店内掲示用QRを開く";
          }
        }
        if (zeroAns) {
          zeroAns.hidden = survey.surveyStatus !== "OPEN";
          zeroAns.href = surveyUrl("r03", { id: survey.id, ...(survey.qrToken ? { token: survey.qrToken } : {}) });
        }
        return;
      }

      if (zeroEl) zeroEl.hidden = true;
      if (chartsEl) chartsEl.hidden = false;

      // L1: Executive Insight Banner
      const ratings = responses.map(r => Number(r.rating)).filter(Number.isFinite);
      const avg = b07SafeAvg(ratings);
      const posCount = ratings.filter(v => v >= 4).length;
      const posPct = b07SafePct(posCount, ratings.length);
      const { entries: allComments } = b07ExtractComments(survey, responses);
      const lowCommentsCount = allComments.filter(c => c.rating <= 3).length;
      const levelText = avg == null ? "集計中" : (avg >= 4.2 ? "高水準" : (avg >= 3.5 ? "おおむね良好" : "改善の余地あり"));

      const singleQs = (survey.questions || []).filter(q => q.answerKind === "SINGLE");
      const singleStats = singleQs.map(q => ({ q, stats: b07ComputeChoiceStats(q, responses) }));
      const allChoicesTied = singleStats.length > 0 && singleStats.every(({ stats }) =>
        stats.validCount === 0 || stats.isAllTied || stats.topItems.length > 2
      );
      const formatTopSummary = (entry) => {
        if (!entry) return null;
        const { stats } = entry;
        if (stats.validCount === 0 || stats.maxCount === 0 || stats.isAllTied || stats.topItems.length > 2) {
          return null;
        }
        if (stats.topItems.length === 2) {
          return `${stats.topItems[0].label}・${stats.topItems[1].label}（各${stats.topItems[0].pct}%）`;
        }
        return `${stats.topItems[0].label}（${stats.topItems[0].pct}%）`;
      };
      const strengthEntry = singleStats.find(({ q }) => /満足|良かった|強み/.test(q.questionText || "")) || singleStats[0] || null;
      const demandEntry = singleStats.find(({ q }) => q !== strengthEntry?.q && /嬉しい|要望|改善|期待|増やしてほしい|充実/.test(q.questionText || ""))
        || (singleStats.length > 1 ? singleStats[singleStats.length - 1] : null);
      const strengthText = formatTopSummary(strengthEntry);
      const demandText = formatTopSummary(demandEntry);

      const isLowConf = count < 10;
      const isCompactBanner = isLowConf || allChoicesTied;
      const bannerEl = document.getElementById("b07-insight-banner");
      const insightLines = document.getElementById("b07-insight-lines");
      const insightRight = document.getElementById("b07-insight-right");
      if (bannerEl) bannerEl.classList.toggle("is-compact", isCompactBanner);

      if (insightLines && insightRight) {
        if (isCompactBanner) {
          const alertBtnHtml = lowCommentsCount > 0
            ? `<button type="button" class="b07-insight-alert-btn b07-tnum" data-b07-jump-low="true">要確認コメント ${lowCommentsCount}件 →</button>`
            : "";
          if (isLowConf) {
            const tagLabel = isOpenSurvey ? "集計初期" : "受付終了";
            const tagCls = isOpenSurvey ? "is-early" : "is-action";
            const msgText = isOpenSurvey
              ? `現在 ${count}件 — 傾向把握に向けて店頭QRで回答を集めましょう`
              : `受付終了済み（全 ${count}件）— 下の各設問から回答内訳を確認できます`;
            insightLines.innerHTML = `
              <div class="b07-insight-row">
                <span class="b07-insight-tag ${tagCls}">${tagLabel}</span>
                <span class="b07-insight-strong b07-tnum">${msgText}</span>
                ${alertBtnHtml}
              </div>
            `;
            insightRight.innerHTML = isOpenSurvey
              ? `<a class="b07-sample-hint-link" href="${escapeHtml(surveyUrl("b06", { id: survey.id }))}">店頭QRで回答を増やす →</a>`
              : "";
          } else {
            const msgText = isOpenSurvey
              ? `現在 ${count}件 — 選択肢の回答が分散しており明確な偏りはまだ出ていません。店頭QRで引き続き回答を集めましょう`
              : `受付終了済み（全 ${count}件）— 各選択肢への回答が分散しています`;
            insightLines.innerHTML = `
              <div class="b07-insight-row">
                <span class="b07-insight-tag is-early">傾向集計中</span>
                <span class="b07-insight-strong b07-tnum">${msgText}</span>
                ${alertBtnHtml}
              </div>
            `;
            insightRight.innerHTML = isOpenSurvey
              ? `<a class="b07-sample-hint-link" href="${escapeHtml(surveyUrl("b06", { id: survey.id }))}">店頭QRで回答を増やす →</a>`
              : "";
          }
        } else {
          const hintParts = [];
          if (strengthText) hintParts.push(`支持されている点：<strong>${escapeHtml(strengthText)}</strong>`);
          if (demandText) hintParts.push(`改善・要望トップ：<strong>${escapeHtml(demandText)}</strong>`);
          insightLines.innerHTML = `
            <div class="b07-insight-row">
              <span class="b07-insight-tag">現在の評価</span>
              <span class="b07-insight-strong b07-tnum">${levelText}（平均 ★${avg != null ? avg.toFixed(1) : "—"}・高評価率 ${posPct}%）</span>
              ${lowCommentsCount > 0 ? `<button type="button" class="b07-insight-alert-btn b07-tnum" data-b07-jump-low="true">要確認コメント ${lowCommentsCount}件 →</button>` : ""}
            </div>
            ${hintParts.length ? `
              <div class="b07-insight-row">
                <span class="b07-insight-tag is-action">次のヒント</span>
                <span class="b07-insight-sub">${hintParts.join(" ／ ")}</span>
              </div>
            ` : ""}
          `;
          insightRight.innerHTML = `<span class="b07-baseline-pill b07-tnum">${isOpenSurvey ? `回答 ${count}件・傾向分析可能` : `受付終了・全 ${count}件`}</span>`;
        }
      }

      // L1: 4 KPI Cards (reference-value note unified to #b07-kpi-confidence-note only)
      ["b07-kpi-card-count", "b07-kpi-card-pos"].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.dataset.confidence = isLowConf ? "low" : "normal";
      });
      const confNote = document.getElementById("b07-kpi-confidence-note");
      if (confNote) confNote.hidden = !isLowConf;

      setText("b07-kpi-count", count);
      const targetN = 30;
      const countBar = document.getElementById("b07-kpi-count-bar");
      if (countBar) countBar.style.width = `${Math.min(100, Math.round((count / targetN) * 100))}%`;
      setText("b07-kpi-store", count < targetN ? `傾向把握の目安（${targetN}件）まであと ${targetN - count}件` : `傾向把握の目安（${targetN}件）を達成`);

      setText("b07-kpi-avg", avg != null ? avg.toFixed(1) : "—");
      const kpiStars = document.getElementById("b07-kpi-star-meter");
      if (kpiStars) kpiStars.innerHTML = b07RenderStarMeterHtml(avg);
      const star5 = ratings.filter(v => v === 5).length;
      const star4 = ratings.filter(v => v === 4).length;
      setText("b07-kpi-avg-sub", `★5が${star5}件・★4が${star4}件`);

      setText("b07-kpi-positive", String(posPct));
      const posUnit = document.getElementById("b07-kpi-positive-unit");
      if (posUnit) posUnit.hidden = false;
      const posRing = document.getElementById("b07-kpi-pos-ring");
      if (posRing?.style?.setProperty) posRing.style.setProperty("--pct", String(posPct));
      setText("b07-kpi-positive-sub", `${posCount} / ${ratings.length} 件が高評価`);

      const couponUnit = document.getElementById("b07-kpi-coupon-unit");
      const couponViz = document.getElementById("b07-kpi-coupon-viz");
      if (coupon && coupon.issuedCount > 0) {
        const cPct = b07SafePct(coupon.usedCount, coupon.issuedCount);
        setText("b07-kpi-coupon", String(cPct));
        if (couponUnit) couponUnit.hidden = false;
        if (couponViz) {
          couponViz.innerHTML = coupon.issuedCount <= 10
            ? `<div class="b07-kpi-seg-bar">${Array.from({ length: coupon.issuedCount }, (_, idx) => `<span class="b07-kpi-seg-unit${idx < coupon.usedCount ? " is-filled" : ""}"></span>`).join("")}</div>`
            : `<div class="b07-kpi-bar-track"><div class="b07-kpi-bar-fill" style="width:${cPct}%;"></div></div>`;
        }
        setText("b07-kpi-coupon-sub", `${coupon.discountValue}（利用 ${coupon.usedCount}枚 / 配布 ${coupon.issuedCount}枚）`);
      } else {
        setText("b07-kpi-coupon", "—");
        if (couponUnit) couponUnit.hidden = true;
        if (couponViz) couponViz.innerHTML = "";
        setText("b07-kpi-coupon-sub", coupon ? `${coupon.discountValue}（まだ配布実績がありません）` : "お礼クーポン未設定");
      }

      // L2 & L3 panels
      renderQ1Panel(responses);
      renderDemographics(responses);
      renderChoiceQuestions(survey, responses);
      renderVocSection(survey, responses);
      renderCrossTable(responses, false);
    };

    // Bind static interactive controls once (all handlers read fresh active survey)
    const sectionEl = document.getElementById("b07-section");
    if (sectionEl && sectionEl.dataset.b07Bound !== "true") {
      sectionEl.dataset.b07Bound = "true";

      const moreBtn = document.getElementById("b07-more-btn");
      const moreMenu = document.getElementById("b07-more-menu");
      if (moreBtn && moreMenu) {
        moreMenu.addEventListener("toggle", (e) => {
          const isOpen = e.newState === "open";
          moreBtn.setAttribute("aria-expanded", isOpen ? "true" : "false");
          if (isOpen) positionMoreMenuFallback(moreBtn, moreMenu);
        });
        if (!supportsNativePopover()) {
          moreBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            const willOpen = !moreMenu.classList.contains("is-fallback-open");
            moreMenu.classList.toggle("is-fallback-open", willOpen);
            moreBtn.setAttribute("aria-expanded", willOpen ? "true" : "false");
            if (willOpen) positionMoreMenuFallback(moreBtn, moreMenu);
          });
          document.addEventListener?.("click", (e) => {
            if (!moreMenu.classList.contains("is-fallback-open")) return;
            if (e.target && typeof e.target.closest === "function" && (e.target.closest("#b07-more-menu") || e.target.closest("#b07-more-btn"))) {
              return;
            }
            hideMoreMenu();
          });
          document.addEventListener?.("keydown", (e) => {
            if (e.key === "Escape" && moreMenu.classList.contains("is-fallback-open")) {
              hideMoreMenu();
              moreBtn.focus();
            }
          });
        }
      }

      document.getElementById("b07-export-csv-btn")?.addEventListener("click", () => {
        const s = getActiveSurvey();
        if (s) b07ExportCsv(s);
      });

      document.getElementById("b07-print-report-btn")?.addEventListener("click", () => {
        window.print?.();
      });

      document.getElementById("b07-insight-lines")?.addEventListener("click", (e) => {
        if (e.target.closest("[data-b07-jump-low]")) {
          const s = getActiveSurvey();
          if (!s) return;
          b07VocFilter = "LOW";
          renderVocSection(s, s.responses || [], true);
          pulseVocPanel();
        }
      });

      document.getElementById("b07-choice-sort-group")?.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-b07-choice-sort]");
        if (!btn) return;
        const s = getActiveSurvey();
        if (!s) return;
        b07ChoiceSort = btn.getAttribute("data-b07-choice-sort") || "count";
        renderChoiceQuestions(s, s.responses || []);
        announceSurveyStatus(b07ChoiceSort === "count" ? "選択肢を回答が多い順に並び替えました" : "選択肢を設問順に並び替えました");
      });

      document.getElementById("b07-voc-star-filters")?.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-b07-voc-filter]");
        if (!btn) return;
        const s = getActiveSurvey();
        if (!s) return;
        b07VocFilter = btn.getAttribute("data-b07-voc-filter") || "ALL";
        renderVocSection(s, s.responses || [], true);
      });

      const resetVocFilters = () => {
        const s = getActiveSurvey();
        if (!s) return;
        b07VocFilter = "ALL";
        b07VocSearch = "";
        const inp = document.getElementById("b07-voc-search-input");
        if (inp) inp.value = "";
        renderVocSection(s, s.responses || [], true);
      };

      document.getElementById("b07-voc-status-reset")?.addEventListener("click", resetVocFilters);

      let vocSearchTimer = null;
      document.getElementById("b07-voc-search-input")?.addEventListener("input", (e) => {
        const val = e.target.value;
        clearTimeout(vocSearchTimer);
        vocSearchTimer = setTimeout(() => {
          b07VocSearch = val;
          const s = getActiveSurvey();
          if (s) renderVocSection(s, s.responses || [], true);
        }, 120);
      });

      document.getElementById("b07-voc-search-clear")?.addEventListener("click", () => {
        b07VocSearch = "";
        const inp = document.getElementById("b07-voc-search-input");
        if (inp) {
          inp.value = "";
          inp.focus();
        }
        const s = getActiveSurvey();
        if (s) renderVocSection(s, s.responses || [], true);
      });

      document.getElementById("b07-voc-sort-select")?.addEventListener("change", (e) => {
        b07VocSort = e.target.value || "newest";
        const s = getActiveSurvey();
        if (s) renderVocSection(s, s.responses || [], true);
      });

      document.getElementById("b07-voc-grid")?.addEventListener("click", (e) => {
        if (e.target.closest("[data-b07-voc-reset]")) {
          resetVocFilters();
          return;
        }
        const expBtn = e.target.closest("[data-b07-expand]");
        if (expBtn) {
          const cid = expBtn.getAttribute("data-b07-expand");
          if (b07ExpandedComments.has(cid)) b07ExpandedComments.delete(cid);
          else b07ExpandedComments.add(cid);
          const s = getActiveSurvey();
          if (s) renderVocSection(s, s.responses || []);
        }
      });

      const crossTabs = document.getElementById("b07-cross-tabs");
      const activateCrossTab = (btn) => {
        if (!btn) return;
        const s = getActiveSurvey();
        if (!s) return;
        b07CrossAxis = btn.getAttribute("data-b07-axis") || "age";
        b07CrossSortKey = "default";
        const mSort = document.getElementById("b07-cross-mobile-sort");
        if (mSort) mSort.value = "default";
        renderCrossTable(s.responses || [], false);
      };
      if (crossTabs) {
        crossTabs.addEventListener("click", (e) => {
          const btn = e.target.closest("[data-b07-axis]");
          if (btn) activateCrossTab(btn);
        });
        bindTablistKeyboard(crossTabs, "[data-b07-axis]", activateCrossTab);
      }

      const handleCrossSortButton = (btn) => {
        if (!btn) return;
        const s = getActiveSurvey();
        if (!s) return;
        const key = btn.getAttribute("data-b07-cross-sort");
        if (b07CrossSortKey === key) {
          b07CrossSortDir = b07CrossSortDir === "desc" ? "asc" : "desc";
        } else {
          b07CrossSortKey = key;
          b07CrossSortDir = key === "label" ? "asc" : "desc";
        }
        renderCrossTable(s.responses || [], true);
      };

      const crossTableEl = document.getElementById("b07-cross-table");
      if (crossTableEl) {
        crossTableEl.addEventListener("command", (e) => {
          if (e.command !== "--sort") return;
          const btn = e.source?.closest?.("[data-b07-cross-sort]");
          if (btn) handleCrossSortButton(btn);
        });
      }
      if (!supportsCommandInvoker()) {
        document.getElementById("b07-cross-thead")?.addEventListener("click", (e) => {
          const btn = e.target.closest("[data-b07-cross-sort]");
          if (btn) handleCrossSortButton(btn);
        });
      }

      document.getElementById("b07-cross-mobile-sort")?.addEventListener("change", (e) => {
        const s = getActiveSurvey();
        if (!s) return;
        const val = e.target.value || "default";
        if (val === "default") {
          b07CrossSortKey = "default";
          b07CrossSortDir = "desc";
        } else {
          const [key, dir] = val.split("_");
          b07CrossSortKey = key;
          b07CrossSortDir = dir;
        }
        renderCrossTable(s.responses || [], true);
      });
    }

    selectEl.onchange = () => {
      b07SelectedSurveyId = selectEl.value;
      b07VocFilter = "ALL";
      b07VocSearch = "";
      b07ExpandedComments.clear();
      b07CrossSortKey = "default";
      b07CrossRenderedSig = "";
      const inp = document.getElementById("b07-voc-search-input");
      if (inp) inp.value = "";
      const mSort = document.getElementById("b07-cross-mobile-sort");
      if (mSort) mSort.value = "default";
      try {
        if (window.history && typeof window.history.replaceState === "function") {
          window.history.replaceState(null, "", surveyUrl("b07", { id: b07SelectedSurveyId }));
        }
      } catch (_) {}
      renderDashboard(b07SelectedSurveyId);
    };

    renderDashboard(b07SelectedSurveyId);
    return true;
  }

  function hydrate(screenId, params = {}) {
    switch (String(screenId || "").toLowerCase()) {
      case "s22":
      case "b04":
        return hydrateB04(params);
      case "s23":
      case "b05":
        return hydrateB05(params);
      case "s24":
        return hydrateS24(params);
      case "s25":
      case "b06":
        return hydrateB06(params);
      case "s26":
      case "r03":
        return hydrateR03(params);
      case "s27":
      case "b07":
        return hydrateB07(params);
      default:
        return false;
    }
  }

  function supports(screenId) {
    return Object.prototype.hasOwnProperty.call(SURVEY_ROUTES, String(screenId || "").toLowerCase());
  }

  return {
    supports,
    hydrate
  };
})();
