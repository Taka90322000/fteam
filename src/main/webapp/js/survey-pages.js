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

  function syncTabSelection(tablistEl, selector, isSelectedFn, panelEl) {
    if (!tablistEl) return;
    let activeTabId = "";
    tablistEl.querySelectorAll(selector).forEach((btn) => {
      const selected = Boolean(isSelectedFn(btn));
      btn.setAttribute("aria-selected", String(selected));
      btn.setAttribute("tabindex", selected ? "0" : "-1");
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
        <h2 id="${escapeHtml(id)}-title" class="o01-dialog-title">${escapeHtml(title)}</h2>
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

  function renderB04List() {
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
      if (s.surveyStatus === "OPEN") {
        actionsHtml = `
          <a class="b04-btn b04-btn-secondary b04-btn-sm" href="${escapeHtml(surveyUrl("b06", { id: s.id }))}">${B04_QR_ICON_SVG}QRコード</a>
          <a class="b04-btn b04-btn-primary b04-btn-sm" href="${escapeHtml(surveyUrl("b07", { id: s.id }))}">集計を見る</a>
          <button type="button" class="b04-btn b04-btn-ghost-danger b04-btn-sm" data-b04-close="${escapeHtml(s.id)}">受付終了</button>
        `;
      } else if (s.surveyStatus === "DRAFT") {
        actionsHtml = `
          <a class="b04-btn b04-btn-secondary b04-btn-sm" href="${escapeHtml(surveyUrl("b05", { id: s.id }))}">編集</a>
          <a class="b04-btn b04-btn-primary b04-btn-sm" href="${escapeHtml(surveyUrl("s24", { id: s.id }))}">プレビュー・公開へ</a>
          <button type="button" class="b04-btn b04-btn-icon-danger b04-btn-sm" data-b04-delete="${escapeHtml(s.id)}" aria-label="${escapeHtml(s.title)} の下書きを削除" title="下書きを削除">${B04_TRASH_ICON_SVG}</button>
        `;
      } else {
        actionsHtml = `
          <a class="b04-btn b04-btn-secondary b04-btn-sm" href="${escapeHtml(surveyUrl("s24", { id: s.id }))}">設問を確認</a>
          <a class="b04-btn b04-btn-primary b04-btn-sm" href="${escapeHtml(surveyUrl("b07", { id: s.id }))}">集計を見る</a>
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
          renderB04List();
        });
      }
    }

    const tabs = document.getElementById("b04-status-tabs");
    const panelEl = document.getElementById("b04-list-panel");
    const activateB04Tab = (btn) => {
      if (!btn || !tabs) return;
      b04FilterStatus = btn.getAttribute("data-b04-status") || "ALL";
      syncTabSelection(tabs, "[data-b04-status]", (b) => b === btn, panelEl);
      renderB04List();
    };

    if (tabs) {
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
        renderB04List();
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
        kwInput.addEventListener("input", () => {
          b04FilterKeyword = kwInput.value;
          syncClearBtn();
          renderB04List();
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
        renderB04List();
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
        renderB04List();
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

  function makeEmptyQuestion(answerKind = "SINGLE") {
    return {
      id: `q-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      questionText: "",
      answerKind,
      isRequired: answerKind === "SINGLE",
      options: answerKind === "SINGLE"
        ? [
            { id: `opt-${Date.now()}-1`, optionText: "" },
            { id: `opt-${Date.now()}-2`, optionText: "" }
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
        b05Questions = (targetSurvey.questions || []).map((q) => ({
          id: q.id,
          questionText: q.questionText || "",
          answerKind: q.answerKind === "TEXT" ? "TEXT" : "SINGLE",
          isRequired: q.answerKind === "TEXT" ? false : Boolean(q.isRequired),
          options: (q.options || []).map(o => ({ id: o.id, optionText: o.optionText || "" }))
        }));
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
            options: (q.options || []).map((o, i) => ({ id: `opt-${Date.now()}-${q.questionNo}-${i + 1}`, optionText: o.optionText }))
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
        const canMoveUp = qIdx > 0;
        const canMoveDown = qIdx < b05Questions.length - 1;
        const canAddOpt = !isText && q.options.length < 8;
        const canRemoveOpt = !isText && q.options.length > 2;

        return `
          <article class="b05-q-card" data-q-index="${qIdx}">
            <div class="b05-q-card-head">
              <div class="b05-q-badge-group">
                <span class="b05-q-num-badge">Q${qNo}</span>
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
                  ${q.options.map((opt, oIdx) => `
                    <div class="b05-option-row">
                      <span class="b05-option-num">${oIdx + 1}.</span>
                      <input id="b05-opt-${qIdx}-${oIdx}" type="text" class="b05-input" maxlength="200" required aria-invalid="false" data-opt-q="${qIdx}" data-opt-i="${oIdx}" value="${escapeHtml(opt.optionText)}" aria-label="Q${qNo}の選択肢${oIdx + 1}" placeholder="選択肢 ${oIdx + 1}">
                      <button type="button" class="b05-icon-btn is-danger" data-opt-remove="${qIdx}:${oIdx}" ${canRemoveOpt ? "" : "disabled"} aria-label="選択肢${oIdx + 1}を削除" title="削除">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                      </button>
                    </div>
                  `).join("")}
                </div>
                <div id="b05-q-opts-error-${qIdx}" class="form-error-msg"></div>
                <div class="b05-option-foot">
                  <button type="button" class="b05-btn-inline-add" data-opt-add="${qIdx}" ${canAddOpt ? "" : "disabled"}>＋ 選択肢を追加</button>
                  <span class="b05-field-hint">${canAddOpt ? "" : "上限（8個）に達しています"}</span>
                </div>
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
          options: q.answerKind === "SINGLE" ? q.options : []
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
        errorBox.textContent = fieldCheck.firstMessage || "入力内容をご確認のうえ、もう一度お試しください。";
        errorBox.hidden = false;
        if (fieldCheck.firstInvalidEl) {
          fieldCheck.firstInvalidEl.focus();
          fieldCheck.firstInvalidEl.scrollIntoView?.({ behavior: "smooth", block: "center" });
        } else {
          errorBox.scrollIntoView?.({ behavior: "smooth", block: "nearest" });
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

      titleInput.addEventListener("input", () => {
        updateTitleCounter();
        clearFieldError(titleInput, "b05-title-error");
      });
      descInput.addEventListener("input", () => {
        updateDescCounter();
        clearFieldError(descInput, "b05-desc-error");
      });
      endsInput.addEventListener("input", () => clearFieldError(endsInput, "b05-ends-error"));
      endsInput.addEventListener("change", () => clearFieldError(endsInput, "b05-ends-error"));
      storeSelect.addEventListener("change", () => {
        clearFieldError(storeSelect, "b05-store-error");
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
          if (b05Questions[qIdx]?.options?.[oIdx]) {
            b05Questions[qIdx].options[oIdx].optionText = optInput.value;
          }
          clearFieldError(optInput);
          const qCard = optInput.closest("[data-q-index]");
          qCard?.querySelectorAll('[data-opt-q].user-invalid-fallback').forEach((el) => {
            if (el === optInput || el.value.trim()) clearFieldError(el);
          });
          const optsErrEl = document.getElementById(`b05-q-opts-error-${qIdx}`);
          if (optsErrEl) optsErrEl.style.display = "";
        }
      });

      qContainer.addEventListener("change", (e) => {
        const reqChk = e.target.closest("[data-q-required]");
        if (reqChk) {
          const qIdx = Number(reqChk.getAttribute("data-q-required"));
          if (b05Questions[qIdx] && b05Questions[qIdx].answerKind === "SINGLE") {
            b05Questions[qIdx].isRequired = reqChk.checked;
            updateSummary();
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
              { id: `opt-${Date.now()}-1`, optionText: "" },
              { id: `opt-${Date.now()}-2`, optionText: "" }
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
            q.options.push({ id: `opt-${Date.now()}-${q.options.length + 1}`, optionText: "" });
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
        }
      });

      document.getElementById("b05-add-question-btn")?.addEventListener("click", () => {
        if (b05Questions.length >= 9) return;
        b05Questions.push(makeEmptyQuestion("SINGLE"));
        renderQuestions();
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
              optionText: o.optionText
            }))
          }));
          clearAllFieldErrors();
          errorBox.hidden = true;
          errorBox.textContent = "";
          updateTitleCounter();
          updateDescCounter();
          renderQuestions();
          showToast(`「${tpl.industryLabel}」テンプレートを適用しました`);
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
          <div class="s24-phone-scroll" tabindex="0" aria-label="スマートフォン回答画面プレビュー（スクロール可能）">
            <div class="s24-phone-appbar">
              <span class="s24-phone-store-tag">${escapeHtml(survey.storeName)}</span>
              <h3 class="s24-phone-survey-title">${escapeHtml(survey.title)}</h3>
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
        if (nextScrollEl && s24TryState.scrollTop > 0) {
          nextScrollEl.scrollTop = s24TryState.scrollTop;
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

      endsInput.oninput = () => refreshLivePreview(true);
      endsInput.onchange = () => refreshLivePreview(true);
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
    if (copyBtn) {
      copyBtn.onclick = async () => {
        const copied = await copyTextWithFallback(absoluteAnswerUrl);
        if (b06CopyTimer) clearTimeout(b06CopyTimer);
        if (copied) {
          copyBtn.textContent = "✓ コピー済";
          showToast("回答用URLをクリップボードにコピーしました");
          let statusMsg = "回答用URLをコピーしました";
          if (statusMsg === b06LastCopyStatus) statusMsg += "\u00A0";
          b06LastCopyStatus = statusMsg;
          if (copyStatusEl) copyStatusEl.textContent = statusMsg;
          b06CopyTimer = setTimeout(() => {
            copyBtn.textContent = "URLをコピー";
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
              <div class="r03-q-error" hidden>いずれか1つを選択してください。</div>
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
    const starPicker = document.getElementById("r03-star-picker");
    const starBtns = Array.from(starPicker?.querySelectorAll(".r03-star-btn") || []);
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

    const renderStars = () => {
      const activeVal = r03HoverRating > 0 ? r03HoverRating : r03SelectedRating;
      starBtns.forEach((btn) => {
        const val = Number(btn.getAttribute("data-star"));
        const isChecked = val === r03SelectedRating;
        btn.classList.toggle("is-filled", val <= activeVal);
        btn.setAttribute("aria-checked", isChecked ? "true" : "false");
        btn.tabIndex = (r03SelectedRating > 0 ? isChecked : val === 1) ? 0 : -1;
      });
      if (ratingStatus) {
        ratingStatus.textContent = r03SelectedRating > 0
          ? `選択中: 星${r03SelectedRating}つ（${STAR_LABELS[r03SelectedRating] || ""}）`
          : "未選択";
      }
      if (r03SelectedRating > 0) {
        starFieldset?.classList.remove("has-error");
        if (ratingError) ratingError.hidden = true;
      }
    };

    const selectStar = (val) => {
      r03SelectedRating = Math.min(5, Math.max(1, Number(val) || 0));
      r03HoverRating = 0;
      renderStars();
      updateProgress();
    };

    starFieldset?.classList.remove("has-error");
    if (ratingError) ratingError.hidden = true;
    renderStars();
    updateProgress();

    if (starPicker) {
      starPicker._onStarSelect = selectStar;
      starPicker._onStarHover = (v) => { r03HoverRating = v; renderStars(); };
      if (starPicker.dataset.bound !== "true") {
        starPicker.dataset.bound = "true";
        starPicker.addEventListener("pointerover", (e) => {
          const btn = e.target.closest(".r03-star-btn");
          if (btn) starPicker._onStarHover?.(Number(btn.getAttribute("data-star")));
        });
        starPicker.addEventListener("pointerleave", () => {
          starPicker._onStarHover?.(0);
        });
        starPicker.addEventListener("click", (e) => {
          const btn = e.target.closest(".r03-star-btn");
          if (btn) starPicker._onStarSelect?.(Number(btn.getAttribute("data-star")));
        });
        starPicker.addEventListener("keydown", (e) => {
          const btns = Array.from(starPicker.querySelectorAll(".r03-star-btn"));
          const curIdx = btns.indexOf(e.target.closest(".r03-star-btn"));
          if (curIdx === -1) return;
          let nextIdx = -1;
          if (e.key === "ArrowRight" || e.key === "ArrowDown") nextIdx = (curIdx + 1) % btns.length;
          else if (e.key === "ArrowLeft" || e.key === "ArrowUp") nextIdx = (curIdx - 1 + btns.length) % btns.length;
          else if (e.key === "Home") nextIdx = 0;
          else if (e.key === "End") nextIdx = btns.length - 1;
          else if (e.key === " " || e.key === "Enter") {
            e.preventDefault();
            starPicker._onStarSelect?.(Number(btns[curIdx].getAttribute("data-star")));
            return;
          }
          if (nextIdx === -1) return;
          e.preventDefault();
          btns[nextIdx].focus();
          starPicker._onStarSelect?.(Number(btns[nextIdx].getAttribute("data-star")));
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

      if (customWrap.dataset.bound !== "true") {
        customWrap.dataset.bound = "true";
        customWrap.addEventListener("change", (e) => {
          const target = e.target;
          if (!target || !target.matches('input[type="radio"]')) return;
          const block = target.closest("[data-r03-q]");
          if (!block) return;
          syncChoiceGroupStyles(block);
          block.classList.remove("has-error");
          const msg = block.querySelector(".r03-q-error");
          if (msg) msg.hidden = true;
          const qId = block.getAttribute("data-r03-q");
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
    }

    const submitBtn = document.getElementById("r03-submit-btn");
    if (submitBtn) submitBtn.disabled = false;

    formEl.onsubmit = (e) => {
      e.preventDefault();
      let firstErrCard = null;
      let firstFocusTarget = null;

      if (!r03SelectedRating) {
        starFieldset?.classList.add("has-error");
        if (ratingError) ratingError.hidden = false;
        firstErrCard = starFieldset;
        firstFocusTarget = starBtns[0] || null;
      }

      const answersMap = {};
      (survey.questions || []).forEach((q) => {
        const block = customWrap?.querySelector(`[data-r03-q="${CSS.escape(q.id)}"]`);
        if (q.answerKind === "SINGLE") {
          const chosen = formEl.querySelector(`input[name="q_${CSS.escape(q.id)}"]:checked`);
          if (!chosen && q.isRequired) {
            block?.classList.add("has-error");
            const msg = block?.querySelector(".r03-q-error");
            if (msg) msg.hidden = false;
            if (!firstErrCard) firstErrCard = block;
            if (!firstFocusTarget) {
              firstFocusTarget = formEl.querySelector(`input[name="q_${CSS.escape(q.id)}"]`);
            }
          } else if (chosen) {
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
        firstErrCard.scrollIntoView?.({ behavior: "smooth", block: "center" });
        firstFocusTarget?.focus?.();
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
      window.scrollTo?.({ top: 0, behavior: "smooth" });
    };

    return true;
  }

  // =========================================================================
  // B07 (S27): 来店アンケート集計
  // =========================================================================
  let b07CrossAxis = "age";
  let b07SelectedSurveyId = null;

  function buildCrossRows(responses, axis) {
    const groups = new Map();
    const keyOrder = axis === "age"
      ? ["10代", "20代", "30代", "40代", "50代", "60代以上", "未設定"]
      : (axis === "gender" ? ["女性", "男性", "その他", "未回答"] : []);

    keyOrder.forEach(k => groups.set(k, []));

    responses.forEach((r) => {
      let key;
      if (axis === "age") key = r.ageGroupSnapshot || "未設定";
      else if (axis === "gender") key = r.genderSnapshot || "未回答";
      else key = r.municipalitySnapshot || "未設定";
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(r);
    });

    const entries = Array.from(groups.entries()).filter(([, list]) => list.length > 0);
    if (axis === "municipality") {
      entries.sort((a, b) => b[1].length - a[1].length);
    }
    return entries.map(([label, list]) => {
      const count = list.length;
      const avg = (list.reduce((s, r) => s + (Number(r.rating) || 0), 0) / count).toFixed(1);
      const posRate = Math.round((list.filter(r => Number(r.rating) >= 4).length / count) * 100);
      const share = Math.round((count / responses.length) * 1000) / 10;
      return { label, count, share, avg, posRate };
    });
  }

  function hydrateB07(params = {}) {
    if (!document.getElementById("b07-section")) return false;
    showRoleNotice("b07-role-notice", "b07-role-switch-btn", ["business", "admin"], "出店事業主", "business");

    const surveys = SurveyRepository.getSurveys();
    const noSurveysEl = document.getElementById("b07-no-surveys");
    const dashboardEl = document.getElementById("b07-dashboard");

    if (!surveys.length) {
      noSurveysEl.hidden = false;
      dashboardEl.hidden = true;
      return true;
    }

    noSurveysEl.hidden = true;
    dashboardEl.hidden = false;

    const selectEl = document.getElementById("b07-survey-select");
    selectEl.replaceChildren();
    surveys.forEach((s) => {
      const opt = document.createElement("option");
      opt.value = s.id;
      opt.textContent = `${s.storeName}｜${s.title}（${statusBadgeMeta(s.surveyStatus).label}）`;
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

    const renderDashboard = (surveyId) => {
      const survey = SurveyRepository.getSurveyById(surveyId) || SurveyRepository.getSurveys()[0];
      if (!survey) return;
      b07SelectedSurveyId = survey.id;

      const badge = statusBadgeMeta(survey.surveyStatus);
      const badgeEl = document.getElementById("b07-status-badge");
      if (badgeEl) {
        badgeEl.className = `badge-status ${badge.cls}`;
        badgeEl.textContent = badge.label;
      }

      const qrLink = document.getElementById("b07-link-qr");
      const closeBtn = document.getElementById("b07-close-survey-btn");
      if (qrLink) {
        qrLink.href = surveyUrl("b06", { id: survey.id });
        qrLink.hidden = survey.surveyStatus === "DRAFT";
      }
      if (closeBtn) {
        closeBtn.hidden = survey.surveyStatus !== "OPEN";
        closeBtn.onclick = () => {
          openConfirmDialog({
            id: "b07-close-dialog",
            title: "アンケートの回答受付を終了しますか？",
            subtitle: `${survey.storeName} / ${survey.title}`,
            desc: "受付終了（CLOSED）にすると、店頭のQRコードから新規の回答を受け付けなくなります。",
            confirmLabel: "受付を終了する",
            confirmClass: "btn-secondary btn-danger-outline",
            onConfirm: () => {
              const res = SurveyRepository.closeSurvey(survey.id);
              if (res?.success) showToast("アンケートの受付を終了しました");
            }
          });
        };
      }

      setText("b07-period-note", `${survey.storeName} ／ ${formatPeriodText(survey)}`);

      const responses = survey.responses || [];
      const count = responses.length;
      const avg = count > 0
        ? (responses.reduce((sum, r) => sum + (Number(r.rating) || 0), 0) / count).toFixed(1)
        : "—";
      const posCount = responses.filter(r => Number(r.rating) >= 4).length;
      const posRate = count > 0 ? `${Math.round((posCount / count) * 100)}%` : "—";

      setText("b07-kpi-count", count);
      setText("b07-kpi-store", survey.storeName);
      setText("b07-kpi-avg", avg);
      setText("b07-kpi-positive", posRate);
      setText("b07-kpi-positive-sub", count > 0 ? `${posCount} / ${count} 件が高評価` : "回答が集まると表示されます");

      const coupon = SurveyRepository.getCouponById(survey.rewardCouponId);
      if (coupon) {
        const rate = coupon.issuedCount > 0 ? `${Math.round((coupon.usedCount / coupon.issuedCount) * 100)}%` : "0%";
        setText("b07-kpi-coupon", rate);
        setText("b07-kpi-coupon-sub", `${coupon.discountValue}｜利用 ${coupon.usedCount} / 配布 ${coupon.issuedCount} 枚`);
      } else {
        setText("b07-kpi-coupon", "未設定");
        setText("b07-kpi-coupon-sub", "お礼クーポンなし");
      }

      const zeroEl = document.getElementById("b07-zero-responses");
      const chartsEl = document.getElementById("b07-charts-area");
      if (count === 0) {
        zeroEl.hidden = false;
        chartsEl.hidden = true;
        const zeroQr = document.getElementById("b07-zero-qr-link");
        const zeroAns = document.getElementById("b07-zero-answer-link");
        if (zeroQr) {
          zeroQr.href = survey.surveyStatus === "DRAFT"
            ? surveyUrl("s24", { id: survey.id })
            : surveyUrl("b06", { id: survey.id });
          zeroQr.textContent = survey.surveyStatus === "DRAFT" ? "公開前プレビューを開く" : "店内掲示用QRを開く";
        }
        if (zeroAns) {
          zeroAns.hidden = survey.surveyStatus !== "OPEN";
          zeroAns.href = surveyUrl("r03", { id: survey.id, ...(survey.qrToken ? { token: survey.qrToken } : {}) });
        }
        return;
      }

      zeroEl.hidden = true;
      chartsEl.hidden = false;

      // 1. 5段階満足度分布
      const distEl = document.getElementById("b07-rating-dist");
      if (distEl) {
        distEl.innerHTML = [5, 4, 3, 2, 1].map((star) => {
          const c = responses.filter(r => Number(r.rating) === star).length;
          const pct = Math.round((c / count) * 100);
          return `
            <div class="b07-dist-row">
              <span class="b07-dist-label">★${star} ${STAR_LABELS[star]}</span>
              <div class="b07-dist-track"><div class="b07-dist-fill" style="width:${pct}%;"></div></div>
              <span class="b07-dist-count">${c}件 (${pct}%)</span>
            </div>
          `;
        }).join("");
      }

      // 2. 属性構成チップ
      const demoEl = document.getElementById("b07-demo-summary");
      if (demoEl) {
        const renderChips = (title, rows) => `
          <div>
            <div class="b07-demo-group-title">${escapeHtml(title)}</div>
            <div class="b07-demo-chips">
              ${rows.map(row => `<span class="qual-badge">${escapeHtml(row.label)}: ${row.count}件（${row.share}%）</span>`).join("")}
            </div>
          </div>
        `;
        demoEl.innerHTML =
          renderChips("年代構成", buildCrossRows(responses, "age")) +
          renderChips("性別構成", buildCrossRows(responses, "gender")) +
          renderChips("居住市区町村", buildCrossRows(responses, "municipality"));
      }

      // 3. 設問別集計
      const qResultsEl = document.getElementById("b07-questions-results");
      if (qResultsEl) {
        if (!survey.questions?.length) {
          qResultsEl.innerHTML = '<p class="sample-note">独自設問は設定されていません（Q1 総合満足度のみ）。</p>';
        } else {
          qResultsEl.innerHTML = survey.questions.map((q) => {
            if (q.answerKind === "SINGLE") {
              const qAnswers = responses
                .map(r => (r.answers || []).find(a => a.questionId === q.id && a.optionId))
                .filter(Boolean);
              const answeredTotal = qAnswers.length;
              const knownOptionIds = new Set((q.options || []).map(o => o.id));
              const deletedOptionCount = qAnswers.filter(a => !knownOptionIds.has(a.optionId)).length;
              const optionRows = (q.options || []).map((opt) => ({
                label: opt.optionText,
                count: qAnswers.filter(a => a.optionId === opt.id).length
              }));
              if (deletedOptionCount > 0) {
                optionRows.push({
                  label: "その他の選択肢（削除済み）",
                  count: deletedOptionCount
                });
              }
              return `
                <div class="b07-q-result-card">
                  <div class="b07-q-result-head">
                    <div class="b07-q-result-title">Q${q.questionNo}. ${escapeHtml(q.questionText)}</div>
                    <span class="qual-badge">単一選択式・有効回答 ${answeredTotal} 件</span>
                  </div>
                  <div class="b07-dist-list">
                    ${optionRows.map((row) => {
                      const pct = answeredTotal > 0 ? Math.round((row.count / answeredTotal) * 100) : 0;
                      return `
                        <div class="b07-dist-row b07-dist-row-option">
                          <span class="b07-dist-label">${escapeHtml(row.label)}</span>
                          <div class="b07-dist-track"><div class="b07-dist-fill" style="width:${pct}%;"></div></div>
                          <span class="b07-dist-count">${row.count}件 (${pct}%)</span>
                        </div>
                      `;
                    }).join("")}
                  </div>
                </div>
              `;
            }

            const textEntries = responses
              .map((r) => {
                const ans = (r.answers || []).find(
                  a => a.questionId === q.id && typeof a.textAnswer === "string" && a.textAnswer.trim().length > 0
                );
                return ans ? { response: r, text: ans.textAnswer.trim() } : null;
              })
              .filter(Boolean);

            return `
              <div class="b07-q-result-card">
                <div class="b07-q-result-head">
                  <div class="b07-q-result-title">Q${q.questionNo}. ${escapeHtml(q.questionText)}</div>
                  <span class="qual-badge">自由記述・${textEntries.length} 件</span>
                </div>
                ${textEntries.length ? textEntries.map(({ response, text }) => {
                  const meta = [
                    response.ageGroupSnapshot || "年代未設定",
                    response.genderSnapshot || "性別未回答",
                    response.municipalitySnapshot || "市区町村未設定"
                  ].join(" / ");
                  return `
                    <div class="quote-bubble">
                      <div class="quote-meta">
                        <span class="response-score">満足度 ★${Number(response.rating)}</span>
                        <span>${escapeHtml(meta)} ・ ${escapeHtml(formatDateTime(response.respondedAt))}</span>
                      </div>
                      <p class="b07-free-text-body">${escapeHtml(text)}</p>
                    </div>
                  `;
                }).join("") : '<p class="sample-note">この設問への自由記述コメントはまだありません。</p>'}
              </div>
            `;
          }).join("");
        }
      }

      // 4. 属性別クロス集計テーブル
      const renderCrossTable = () => {
        const axisMeta = {
          age: { col: "年代", caption: "年代別の来店アンケート回答数・平均満足度・構成比" },
          gender: { col: "性別", caption: "性別別の来店アンケート回答数・平均満足度・構成比" },
          municipality: { col: "居住市区町村", caption: "居住市区町村別の来店アンケート回答数・平均満足度・構成比" }
        }[b07CrossAxis] || { col: "属性", caption: "属性別クロス集計" };

        setText("b07-cross-col-label", axisMeta.col);
        setText("b07-cross-caption", axisMeta.caption);

        const rows = buildCrossRows(responses, b07CrossAxis);
        const tbody = document.getElementById("b07-cross-tbody");
        if (!tbody) return;
        tbody.innerHTML = rows.map(row => `
          <tr>
            <th scope="row">${escapeHtml(row.label)}</th>
            <td>${row.count} 件</td>
            <td>${row.share}%</td>
            <td><strong>${row.avg}</strong> / 5.0</td>
            <td>${row.posRate}%</td>
          </tr>
        `).join("");
      };

      const crossTabs = document.getElementById("b07-cross-tabs");
      const crossPanel = document.getElementById("b07-cross-panel");
      const activateCrossTab = (btn) => {
        if (!btn || !crossTabs) return;
        b07CrossAxis = btn.getAttribute("data-b07-axis") || "age";
        syncTabSelection(crossTabs, "[data-b07-axis]", (b) => b === btn, crossPanel);
        renderCrossTable();
      };
      if (crossTabs) {
        syncTabSelection(
          crossTabs,
          "[data-b07-axis]",
          (btn) => btn.getAttribute("data-b07-axis") === b07CrossAxis,
          crossPanel
        );
        crossTabs.onclick = (e) => {
          const btn = e.target.closest("[data-b07-axis]");
          if (btn) activateCrossTab(btn);
        };
        bindTablistKeyboard(crossTabs, "[data-b07-axis]", activateCrossTab);
      }

      renderCrossTable();
    };

    selectEl.onchange = () => {
      b07SelectedSurveyId = selectEl.value;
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
