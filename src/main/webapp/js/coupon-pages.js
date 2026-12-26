/**
 * マチリク (Machiriku) - クーポン管理・作成・受取・利用画面 (S28 / S29 / S30 / S31) コントローラー
 *
 * 将来のバックエンド(Java/DB)連携時は、本ファイル先頭の CouponRepository のみを
 * API呼び出しに差し替えることで、画面ロジックを変更せず移行できる構成とする。
 */
window.MachirikuCouponPages = (function () {
  const COUPON_ROUTES = {
    s28: "/jp/machiriku/servlet/coupon/CouponManage.action",
    s29: "/jp/machiriku/servlet/coupon/CouponAdd.action",
    s30: "/jp/machiriku/servlet/coupon/CouponList.action",
    r04: "/jp/machiriku/servlet/coupon/CouponList.action",
    s31: "/jp/machiriku/servlet/coupon/CouponUse.action",
    r05: "/jp/machiriku/servlet/coupon/CouponUse.action"
  };

  const BENEFIT_PRESETS = {
    percent: [
      { label: "5% OFF", value: "5" },
      { label: "10% OFF", value: "10" },
      { label: "15% OFF", value: "15" },
      { label: "20% OFF", value: "20" }
    ],
    amount: [
      { label: "100円引き", value: "100" },
      { label: "300円引き", value: "300" },
      { label: "500円引き", value: "500" },
      { label: "1,000円引き", value: "1000" }
    ],
    service: [
      { label: "ドリンク1杯無料", value: "ドリンク1杯無料" },
      { label: "ミニデザート進呈", value: "ミニデザート進呈" },
      { label: "トッピング1品無料", value: "トッピング1品無料" }
    ]
  };

  // =========================================================================
  // データアクセス窓口 (バックエンド/DAO 移行時の差し替え境界)
  // =========================================================================
  const CouponRepository = {
    getStore() {
      return window.MachirikuStore;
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
      return String(this.getState()?.currentRole || "resident").toLowerCase();
    },
    getCurrentRoleLabel() {
      const state = this.getState();
      return state?.currentUser?.roleName || state?.currentRole || "地域住民";
    },
    setRole(role) {
      this.getStore()?.setRole?.(role);
    },
    getPropertyById(id) {
      return id ? (this.getStore()?.getPropertyById?.(id) || null) : null;
    },
    resolveStoreName(prop, appState) {
      if (!prop) return "";
      const openingPlan = (appState?.openingPlans || []).find(pl => pl && pl.propId === prop.id && String(pl.storeName || "").trim());
      const relatedSurvey = (appState?.surveys || []).find(s => s && s.propId === prop.id && String(s.storeName || "").trim());
      const relatedCoupon = (appState?.coupons || []).find(c => c && c.propId === prop.id && String(c.storeName || "").trim());
      const name = String(
        prop.storePlan?.storeName ||
        openingPlan?.storeName ||
        prop.contractedStoreName ||
        relatedSurvey?.storeName ||
        relatedCoupon?.storeName ||
        ""
      ).trim();
      if (!name || name === prop.title) return "";
      return name;
    },
    getStoreCandidates() {
      const appState = this.getState();
      const properties = this.getStore()?.getProperties?.() || [];
      const seen = new Set();
      const list = [];
      properties.forEach((p) => {
        if (!p || !p.id || seen.has(p.id)) return;
        const storeName = this.resolveStoreName(p, appState);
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
    },
    getCoupons() {
      return this.getState()?.coupons || [];
    },
    getReceivedCouponIds() {
      const ids = this.getState()?.currentUser?.receivedCoupons;
      return Array.isArray(ids) ? ids : [];
    },
    getMyCoupons() {
      const ids = this.getReceivedCouponIds();
      if (!ids.length) return [];
      return this.getCoupons().filter(c => c && ids.includes(c.id));
    },
    getCouponById(id) {
      if (!id) return null;
      return this.getCoupons().find(c => c && c.id === id) || null;
    },
    syncCoupons() {
      return this.getStore()?.syncCouponsFromStorage?.() || { changed: false, coupons: this.getCoupons(), addedIds: [] };
    },
    getStorageKey() {
      return this.getStore()?.getStorageKey?.() || "";
    },
    getSurveys() {
      return this.getState()?.surveys || [];
    },
    createCoupon(payload) {
      return this.getStore()?.createCoupon?.(payload) || null;
    },
    toggleCouponStatus(couponId, nextStatus) {
      return this.getStore()?.toggleCouponStatus?.(couponId, nextStatus) || { success: false, message: "状態変更に失敗しました" };
    },
    redeemCoupon(couponId) {
      return this.getStore()?.redeemCoupon?.(couponId) || { success: false, message: "消込処理に失敗しました" };
    }
  };

  // =========================================================================
  // 共通ユーティリティ
  // =========================================================================
  function formatLocalIsoDate(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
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

  function formatJpDate(iso) {
    if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return "期限未設定";
    const [y, m, d] = iso.split("-").map(Number);
    return `${y}年${m}月${d}日まで有効`;
  }

  function formatSlashDate(iso) {
    return iso ? iso.replace(/-/g, "/") : "未設定";
  }

  function getLimitUnit(usageMode) {
    return usageMode === "multi" ? "回" : "枚";
  }

  function formatBenefit(type, rawValue) {
    const raw = String(rawValue ?? "").trim();
    if (!raw) return "";
    if (type === "percent") return `${raw}% OFF`;
    if (type === "amount") {
      const num = Number(raw);
      return Number.isFinite(num) && num > 0 ? `${num.toLocaleString("ja-JP")}円引き` : `${raw}円引き`;
    }
    return raw;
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

  function buildContextUrl(path, params = {}) {
    const base = getContextPath();
    const keys = Object.keys(params || {}).filter(k => params[k] !== undefined && params[k] !== null && params[k] !== "");
    const qs = keys.length
      ? `?${keys.map(k => `${encodeURIComponent(k)}=${encodeURIComponent(params[k])}`).join("&")}`
      : "";
    return `${base}${path}${qs}`;
  }

  function bindDialogLightDismiss(dialog, closeValue = "cancel") {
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
      if (pressedOutside && isOutside(ev)) dialog.close(closeValue);
    });
  }

  function showRoleNotice(noticeId, btnId, allowedRoles, roleLabel, switchToRole) {
    const el = document.getElementById(noticeId);
    if (!el) return;
    const isAuth = CouponRepository.isAuthenticated();
    const curRole = CouponRepository.getCurrentRole();
    const ok = allowedRoles.includes(curRole);
    el.hidden = ok;
    if (!ok) {
      const textEl = el.querySelector("[data-role-notice-text]");
      if (textEl) {
        textEl.textContent = isAuth
          ? `現在【${CouponRepository.getCurrentRoleLabel()}】アカウントでログイン中です。この画面の主な対象ロールは【${roleLabel}】です。`
          : `現在【${CouponRepository.getCurrentRoleLabel()}】視点で表示中です。この画面の主な対象ロールは【${roleLabel}】です。`;
      }
    }
    const btn = document.getElementById(btnId);
    if (btn) {
      btn.hidden = isAuth;
      if (btn.dataset.bound !== "true") {
        btn.dataset.bound = "true";
        btn.addEventListener("click", () => {
          if (CouponRepository.isAuthenticated()) return;
          CouponRepository.setRole(switchToRole);
        });
      }
    }
  }

  function populateStoreSelect(selectEl, preferredId) {
    if (!selectEl) return [];
    const candidates = CouponRepository.getStoreCandidates();
    const prevValue = selectEl.value;
    selectEl.replaceChildren();
    if (!candidates.length) {
      const emptyOpt = document.createElement("option");
      emptyOpt.value = "";
      emptyOpt.textContent = "出店済みの店舗がありません";
      selectEl.appendChild(emptyOpt);
      selectEl.disabled = true;
      return candidates;
    }
    selectEl.disabled = false;
    candidates.forEach((meta) => {
      const opt = document.createElement("option");
      opt.value = meta.id;
      opt.textContent = meta.optionLabel;
      selectEl.appendChild(opt);
    });
    if (preferredId && candidates.some(m => m.id === preferredId)) {
      selectEl.value = preferredId;
    } else if (prevValue && candidates.some(m => m.id === prevValue)) {
      selectEl.value = prevValue;
    } else {
      selectEl.value = candidates[0].id;
    }
    return candidates;
  }

  // =========================================================================
  // S29: クーポンをつくる ハイドレーション & コントローラー
  // =========================================================================
  let boundSyncPreview = null;

  function hydrateAddPage(params = {}) {
    if (typeof document === "undefined") return false;
    const section = document.getElementById("s29-section");
    if (!section) return false;

    showRoleNotice("s29-role-notice", "s29-role-switch-btn", ["business", "admin"], "出店事業主", "business");

    const form = document.getElementById("s29-coupon-form");
    const propSelect = document.getElementById("s29-prop-select");
    if (!form) return false;

    const preferredPropId = String(params.propId || "").trim();
    populateStoreSelect(propSelect, section.dataset.s29Bound === "true" ? "" : preferredPropId);

    if (section.dataset.s29Bound === "true") {
      if (typeof boundSyncPreview === "function") boundSyncPreview();
      return true;
    }
    section.dataset.s29Bound = "true";

    const el = {
      propSelect,
      propError: document.getElementById("s29-prop-error"),
      typeInputs: Array.from(form.querySelectorAll('input[name="type"]')),
      benefitLabel: document.getElementById("s29-benefit-label"),
      benefitInput: document.getElementById("s29-benefit-input"),
      benefitUnit: document.getElementById("s29-benefit-unit"),
      benefitPresets: document.getElementById("s29-benefit-presets"),
      benefitError: document.getElementById("s29-benefit-error"),
      titleInput: document.getElementById("s29-title-input"),
      titleCounter: document.getElementById("s29-title-counter"),
      titleError: document.getElementById("s29-title-error"),
      targetInputs: Array.from(form.querySelectorAll('input[name="targetType"]')),
      reachVoters: document.getElementById("s29-reach-voters"),
      unlimitedCheck: document.getElementById("s29-unlimited-check"),
      limitInput: document.getElementById("s29-limit-input"),
      limitUnit: document.getElementById("s29-limit-unit"),
      limitError: document.getElementById("s29-limit-error"),
      expireInput: document.getElementById("s29-expire-input"),
      expireError: document.getElementById("s29-expire-error"),
      monthChips: Array.from(form.querySelectorAll("[data-s29-months]")),
      usageInputs: Array.from(form.querySelectorAll('input[name="usageMode"]')),
      minSpendInput: document.getElementById("s29-min-spend-input"),
      minSpendChips: Array.from(form.querySelectorAll("[data-s29-min-spend]")),
      minSpendError: document.getElementById("s29-min-spend-error"),
      ruleInputs: Array.from(form.querySelectorAll('input[name="rules"]')),
      conditionNoteInput: document.getElementById("s29-condition-note-input"),
      noteCounter: document.getElementById("s29-note-counter"),
      pvStore: document.getElementById("s29-pv-store"),
      pvBenefit: document.getElementById("s29-pv-benefit"),
      pvTitle: document.getElementById("s29-pv-title"),
      pvExpire: document.getElementById("s29-pv-expire"),
      pvLimitRow: document.getElementById("s29-pv-limit-row"),
      pvLimit: document.getElementById("s29-pv-limit"),
      pvCondTags: document.getElementById("s29-pv-cond-tags"),
      pvCondNote: document.getElementById("s29-pv-cond-note"),
      sumTarget: document.getElementById("s29-sum-target"),
      sumLimit: document.getElementById("s29-sum-limit"),
      sumExpire: document.getElementById("s29-sum-expire"),
      sumUsage: document.getElementById("s29-sum-usage"),
      sumMinSpend: document.getElementById("s29-sum-min-spend"),
      sumRules: document.getElementById("s29-sum-rules"),
      modal: document.getElementById("s29-confirm-modal"),
      modalTitle: document.getElementById("s29-modal-title"),
      modalDesc: document.getElementById("s29-modal-desc"),
      modalSummary: document.getElementById("s29-modal-summary"),
      modalConfirm: document.getElementById("s29-modal-confirm"),
      issuedBanner: document.getElementById("s29-issued-banner"),
      issuedBannerMsg: document.getElementById("s29-issued-banner-msg"),
      resetFormBtn: document.getElementById("s29-reset-form-btn"),
      announcer: document.getElementById("s29-error-announcer")
    };

    const today = new Date();
    const todayIso = formatLocalIsoDate(today);
    if (el.expireInput) {
      if (!el.expireInput.min) el.expireInput.min = todayIso;
      if (!el.expireInput.value) el.expireInput.value = addMonthsLocalIso(today, 1);
    }

    let lastType = getSelectedValue(el.typeInputs, "percent");
    const dirtyFields = new WeakSet();
    const activeErrors = new WeakMap();
    let announceTimer = null;
    let announcedField = null;

    function getSelectedValue(inputs, fallback) {
      const checked = inputs.find(input => input.checked);
      return checked ? checked.value : fallback;
    }

    function getCurrentPropertyMeta() {
      const candidates = CouponRepository.getStoreCandidates();
      const propId = el.propSelect?.value || "";
      const matchedMeta = candidates.find(m => m.id === propId) || null;
      const prop = matchedMeta ? CouponRepository.getPropertyById(matchedMeta.id) : null;
      if (prop && matchedMeta) return { prop, meta: matchedMeta };
      return {
        prop: null,
        meta: {
          id: "",
          title: "出店店舗未設定",
          storeName: "出店店舗が未登録です",
          hasStoreName: false,
          voters: 0,
          optionLabel: "出店済みの店舗がありません"
        }
      };
    }

    function getFormState() {
      return {
        type: getSelectedValue(el.typeInputs, "percent"),
        benefitValue: el.benefitInput ? el.benefitInput.value : "",
        title: el.titleInput ? el.titleInput.value : "",
        targetType: getSelectedValue(el.targetInputs, "all_voters"),
        unlimited: Boolean(el.unlimitedCheck?.checked),
        maxLimit: el.limitInput ? el.limitInput.value : "",
        expireDate: el.expireInput ? el.expireInput.value : "",
        usageMode: getSelectedValue(el.usageInputs, "once"),
        minSpend: el.minSpendInput ? el.minSpendInput.value.trim() : "",
        rules: el.ruleInputs.filter(input => input.checked).map(input => input.value),
        conditionNote: el.conditionNoteInput ? el.conditionNoteInput.value : ""
      };
    }

    function getTargetLabel(targetType) {
      if (targetType === "all_voters") return "この空き店舗に投票した住民";
      if (targetType === "survey_respondent") return "来店後アンケートの回答者";
      return "マチリク登録住民全員";
    }

    function getTargetSummary(targetType, voters) {
      if (targetType === "all_voters") return `投票した住民（${voters.toLocaleString("ja-JP")}人）`;
      if (targetType === "survey_respondent") return "アンケート回答者（お礼用）";
      return "登録住民全員（約1,200人）";
    }

    function formatMinSpendText(s) {
      const spendNum = Number(s.minSpend);
      if (s.minSpend !== "" && Number.isFinite(spendNum) && spendNum > 0) {
        return `お会計${Math.floor(spendNum).toLocaleString("ja-JP")}円以上`;
      }
      return "指定なし";
    }

    function formatStaffRulesText(s) {
      const parts = [];
      s.rules.forEach(r => parts.push(r));
      if (s.conditionNote.trim()) parts.push(s.conditionNote.trim());
      return parts.length ? parts.join(" / ") : "指定なし";
    }

    function formatLimitSummary(s) {
      if (s.unlimited) return "上限なし";
      const limNum = Number(s.maxLimit);
      const unit = getLimitUnit(s.usageMode);
      return (s.maxLimit && Number.isFinite(limNum) && limNum > 0)
        ? `利用先着 ${Math.floor(limNum).toLocaleString("ja-JP")}${unit}`
        : "未設定";
    }

    function formatFullCondition(s) {
      const parts = [s.usageMode === "once" ? "1人1回まで" : "期間中何度でも可"];
      const spendNum = Number(s.minSpend);
      if (s.minSpend !== "" && Number.isFinite(spendNum) && spendNum > 0) {
        parts.push(`お会計${Math.floor(spendNum).toLocaleString("ja-JP")}円以上`);
      }
      s.rules.forEach(r => parts.push(r));
      if (s.conditionNote.trim()) parts.push(s.conditionNote.trim());
      return parts.join(" / ");
    }

    function linkError(inputEl, shown) {
      if (!inputEl) return;
      const errorId = inputEl.dataset?.error;
      if (!errorId) return;
      const ids = (inputEl.getAttribute("aria-describedby") || "").split(/\s+/).filter(id => id && id !== errorId);
      if (shown) ids.push(errorId);
      if (ids.length) inputEl.setAttribute("aria-describedby", ids.join(" "));
      else inputEl.removeAttribute("aria-describedby");
    }

    function spokenLabel(inputEl) {
      const lbl = inputEl?.labels?.[0];
      if (!lbl) return "";
      const clone = lbl.cloneNode(true);
      clone.querySelectorAll(".s29-badge-req, .s29-badge-opt, .s29-badge-sys, .s29-badge-staff, [aria-hidden='true']").forEach(n => n.remove());
      return clone.textContent.replace(/\s+/g, " ").trim();
    }

    function announceError(inputEl, message) {
      if (!el.announcer) return;
      const label = spokenLabel(inputEl);
      clearTimeout(announceTimer);
      el.announcer.textContent = "";
      announcedField = inputEl;
      announceTimer = setTimeout(() => {
        el.announcer.textContent = label ? `${label}: ${message}` : message;
      }, 500);
    }

    function clearFieldError(inputEl, errorEl) {
      if (!inputEl || !errorEl) return;
      inputEl.classList.remove("is-invalid");
      inputEl.setAttribute("aria-invalid", "false");
      linkError(inputEl, false);
      errorEl.hidden = true;
      activeErrors.delete(inputEl);
      if (announcedField === inputEl) {
        clearTimeout(announceTimer);
        if (el.announcer) el.announcer.textContent = "";
        announcedField = null;
      }
    }

    function setFieldError(inputEl, errorEl, msg, shouldAnnounce = false) {
      if (!inputEl || !errorEl) return;
      const prevMsg = activeErrors.get(inputEl);
      errorEl.textContent = msg;
      errorEl.hidden = false;
      inputEl.classList.add("is-invalid");
      inputEl.setAttribute("aria-invalid", "true");
      linkError(inputEl, true);
      activeErrors.set(inputEl, msg);
      if (shouldAnnounce && prevMsg !== msg) {
        announceError(inputEl, msg);
      }
    }

    function validateField(inputEl, shouldAnnounce = false) {
      const s = getFormState();
      if (inputEl === el.propSelect) {
        const { prop } = getCurrentPropertyMeta();
        if (!prop) {
          setFieldError(el.propSelect, el.propError, "対象店舗を選択してください。", shouldAnnounce);
          return false;
        }
        clearFieldError(el.propSelect, el.propError);
        return true;
      }
      if (inputEl === el.benefitInput) {
        const rawBenefit = s.benefitValue.trim();
        if (s.type === "service") {
          if (!rawBenefit) {
            setFieldError(el.benefitInput, el.benefitError, "無料サービス内容を入力してください。", shouldAnnounce);
            return false;
          }
        } else {
          const num = Number(rawBenefit);
          if (!rawBenefit || !Number.isFinite(num) || num <= 0) {
            setFieldError(el.benefitInput, el.benefitError, "1以上の数値を入力してください。", shouldAnnounce);
            return false;
          }
          if (s.type === "percent" && (num > 99 || !Number.isInteger(num))) {
            setFieldError(el.benefitInput, el.benefitError, "割引率は1〜99の整数で入力してください。", shouldAnnounce);
            return false;
          }
          if (s.type === "amount" && (num > 50000 || !Number.isInteger(num))) {
            setFieldError(el.benefitInput, el.benefitError, "割引額は1〜50,000の整数で入力してください。", shouldAnnounce);
            return false;
          }
        }
        clearFieldError(el.benefitInput, el.benefitError);
        return true;
      }
      if (inputEl === el.titleInput) {
        if (!s.title.trim()) {
          setFieldError(el.titleInput, el.titleError, "クーポンタイトルを入力してください。", shouldAnnounce);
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
          setFieldError(el.limitInput, el.limitError, "1〜10,000の整数を入力してください。", shouldAnnounce);
          return false;
        }
        clearFieldError(el.limitInput, el.limitError);
        return true;
      }
      if (inputEl === el.expireInput) {
        if (!s.expireDate || s.expireDate < todayIso) {
          setFieldError(el.expireInput, el.expireError, `本日（${formatSlashDate(todayIso)}）以降の日付を選択してください。`, shouldAnnounce);
          return false;
        }
        clearFieldError(el.expireInput, el.expireError);
        return true;
      }
      if (inputEl === el.minSpendInput) {
        if (s.minSpend !== "") {
          const spend = Number(s.minSpend);
          if (!Number.isFinite(spend) || spend < 0 || spend > 100000) {
            setFieldError(el.minSpendInput, el.minSpendError, "0〜100,000の金額を入力してください。", shouldAnnounce);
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
      fields.forEach((field) => {
        dirtyFields.add(field);
        const ok = validateField(field, false);
        if (!ok && !firstInvalid) firstInvalid = field;
      });
      if (firstInvalid) firstInvalid.focus();
      return !firstInvalid;
    }

    function renderBenefitPresets() {
      if (!el.benefitPresets) return;
      const s = getFormState();
      const presets = BENEFIT_PRESETS[s.type] || [];
      const currentVal = s.benefitValue.trim();
      el.benefitPresets.replaceChildren();
      presets.forEach((item) => {
        const isActive = currentVal === item.value;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "s29-preset-chip" + (isActive ? " is-active" : "");
        btn.setAttribute("aria-pressed", String(isActive));
        btn.textContent = item.label;
        btn.addEventListener("click", () => {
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
      const badge = document.createElement("span");
      badge.className = "s29-badge-req";
      badge.textContent = "必須";
      el.benefitLabel.appendChild(badge);
    }

    function applyTypeConfig(newType) {
      const changed = newType !== lastType;
      lastType = newType;
      if (newType === "percent") {
        setBenefitLabel("割引率");
        el.benefitInput.type = "number";
        el.benefitInput.inputMode = "numeric";
        el.benefitInput.min = "1";
        el.benefitInput.max = "99";
        el.benefitInput.step = "1";
        el.benefitInput.removeAttribute("maxlength");
        el.benefitInput.placeholder = "10";
        el.benefitUnit.textContent = "% OFF";
        el.benefitUnit.hidden = false;
        el.benefitInput.classList.remove("is-no-unit");
        if (el.titleInput) el.titleInput.placeholder = "例: 【オープン感謝】全品10% OFFクーポン";
        if (changed) el.benefitInput.value = "10";
      } else if (newType === "amount") {
        setBenefitLabel("割引額");
        el.benefitInput.type = "number";
        el.benefitInput.inputMode = "numeric";
        el.benefitInput.min = "1";
        el.benefitInput.max = "50000";
        el.benefitInput.step = "1";
        el.benefitInput.removeAttribute("maxlength");
        el.benefitInput.placeholder = "300";
        el.benefitUnit.textContent = "円引き";
        el.benefitUnit.hidden = false;
        el.benefitInput.classList.remove("is-no-unit");
        if (el.titleInput) el.titleInput.placeholder = "例: 【オープン感謝】300円引きクーポン";
        if (changed) el.benefitInput.value = "300";
      } else {
        setBenefitLabel("無料サービス内容");
        el.benefitInput.type = "text";
        el.benefitInput.inputMode = "text";
        el.benefitInput.removeAttribute("min");
        el.benefitInput.removeAttribute("max");
        el.benefitInput.removeAttribute("step");
        el.benefitInput.maxLength = 40;
        el.benefitInput.placeholder = "例: ドリンク1杯無料";
        el.benefitUnit.textContent = "";
        el.benefitUnit.hidden = true;
        el.benefitInput.classList.add("is-no-unit");
        if (el.titleInput) el.titleInput.placeholder = "例: 【ご来店特典】ドリンク1杯無料クーポン";
        if (changed) el.benefitInput.value = "ドリンク1杯無料";
      }
      clearFieldError(el.benefitInput, el.benefitError);
      renderBenefitPresets();
      renderPreview();
    }

    function renderPreview() {
      const { meta } = getCurrentPropertyMeta();
      const s = getFormState();

      if (el.pvStore) el.pvStore.textContent = meta.storeName;
      if (el.reachVoters) el.reachVoters.textContent = `対象 ${meta.voters.toLocaleString("ja-JP")}人`;

      const benefitText = formatBenefit(s.type, s.benefitValue);
      if (el.pvBenefit) {
        if (benefitText) {
          el.pvBenefit.textContent = benefitText;
          el.pvBenefit.classList.remove("is-placeholder");
        } else {
          el.pvBenefit.textContent = "特典内容を入力";
          el.pvBenefit.classList.add("is-placeholder");
        }
      }

      const titleText = s.title.trim();
      if (el.pvTitle) {
        if (titleText) {
          el.pvTitle.textContent = titleText;
          el.pvTitle.classList.remove("is-placeholder");
        } else {
          el.pvTitle.textContent = "クーポンタイトルがここに表示されます";
          el.pvTitle.classList.add("is-placeholder");
        }
      }

      if (el.titleCounter) {
        const len = s.title.length;
        el.titleCounter.textContent = `${len} / 40`;
        el.titleCounter.classList.toggle("is-near", len >= 36);
      }

      if (el.pvExpire) el.pvExpire.textContent = formatJpDate(s.expireDate);

      if (el.pvCondTags) {
        el.pvCondTags.replaceChildren();
        const usagePill = document.createElement("span");
        usagePill.className = "s29-ticket-cond-pill is-sys";
        usagePill.textContent = s.usageMode === "once" ? "1人1回まで" : "期間中何度でも可";
        el.pvCondTags.appendChild(usagePill);

        const spendNum = Number(s.minSpend);
        if (s.minSpend !== "" && Number.isFinite(spendNum) && spendNum > 0) {
          const spendPill = document.createElement("span");
          spendPill.className = "s29-ticket-cond-pill";
          spendPill.textContent = `お会計${Math.floor(spendNum).toLocaleString("ja-JP")}円以上`;
          el.pvCondTags.appendChild(spendPill);
        }

        s.rules.forEach((rule) => {
          const pill = document.createElement("span");
          pill.className = "s29-ticket-cond-pill";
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
          el.pvCondNote.textContent = "";
          el.pvCondNote.hidden = true;
        }
      }

      const limitUnit = getLimitUnit(s.usageMode);
      if (el.limitUnit) el.limitUnit.textContent = limitUnit;

      if (el.pvLimitRow && el.pvLimit) {
        const limNum = Number(s.maxLimit);
        if (!s.unlimited && s.maxLimit && Number.isFinite(limNum) && limNum > 0) {
          el.pvLimit.textContent = `利用先着${Math.floor(limNum).toLocaleString("ja-JP")}${limitUnit}（利用順・上限到達で終了）`;
          el.pvLimitRow.hidden = false;
        } else {
          el.pvLimitRow.hidden = true;
        }
      }

      if (el.sumTarget) el.sumTarget.textContent = getTargetSummary(s.targetType, meta.voters);
      if (el.sumLimit) el.sumLimit.textContent = formatLimitSummary(s);
      if (el.sumExpire) el.sumExpire.textContent = formatSlashDate(s.expireDate);
      if (el.sumUsage) el.sumUsage.textContent = s.usageMode === "once" ? "1人1回まで（自動制限）" : "期間中何度でも";
      if (el.sumMinSpend) el.sumMinSpend.textContent = formatMinSpendText(s);
      if (el.sumRules) el.sumRules.textContent = formatStaffRulesText(s);

      el.minSpendChips.forEach((chip) => {
        const active = chip.dataset.s29MinSpend === s.minSpend;
        chip.classList.toggle("is-active", active);
        chip.setAttribute("aria-pressed", String(active));
      });
    }

    function openConfirmModal() {
      const { meta } = getCurrentPropertyMeta();
      const s = getFormState();
      const isSurveyReward = s.targetType === "survey_respondent";
      if (el.modalTitle) {
        el.modalTitle.textContent = isSurveyReward
          ? "この内容でアンケート用クーポンを登録しますか？"
          : "この内容で発行・配布を開始しますか？";
      }
      if (el.modalDesc) {
        el.modalDesc.textContent = isSurveyReward
          ? "登録すると、来店アンケート画面でお礼クーポンとして設定できるようになります。"
          : "発行すると、選択した配布対象へすぐにクーポンが公開されます。";
      }
      if (el.modalConfirm) {
        el.modalConfirm.textContent = isSurveyReward ? "クーポンを登録する" : "発行・配布開始";
      }

      const rows = [
        ["対象店舗", meta.storeName],
        ["タイトル", s.title.trim()],
        ["特典内容", formatBenefit(s.type, s.benefitValue)],
        ["配布対象", getTargetSummary(s.targetType, meta.voters)],
        ["発行上限", formatLimitSummary(s)],
        ["有効期限", formatSlashDate(s.expireDate)],
        ["利用回数", s.usageMode === "once" ? "1人1回まで（自動制限）" : "期間中何度でも"],
        ["最低利用金額", formatMinSpendText(s)],
        ["店頭確認ルール", formatStaffRulesText(s)]
      ];

      if (el.modalSummary) {
        el.modalSummary.replaceChildren();
        rows.forEach(([k, v]) => {
          const row = document.createElement("div");
          row.className = "s29-summary-row";
          const keyEl = document.createElement("dt");
          keyEl.className = "s29-summary-key";
          keyEl.textContent = k;
          const valEl = document.createElement("dd");
          valEl.className = "s29-summary-val";
          valEl.textContent = v;
          row.appendChild(keyEl);
          row.appendChild(valEl);
          el.modalSummary.appendChild(row);
        });
      }

      if (el.modal && typeof el.modal.showModal === "function") {
        el.modal.returnValue = "";
        el.modal.showModal();
      } else {
        issueCoupon();
      }
    }

    function issueCoupon() {
      const { prop, meta } = getCurrentPropertyMeta();
      if (!prop) {
        window.MachirikuApp?.showToast?.("対象店舗を選んでください。");
        return;
      }
      const s = getFormState();
      const isSurveyReward = s.targetType === "survey_respondent";
      CouponRepository.createCoupon({
        propId: prop.id,
        storeName: meta.storeName,
        title: s.title.trim(),
        type: s.type,
        discountValue: formatBenefit(s.type, s.benefitValue),
        targetType: s.targetType,
        targetLabel: getTargetLabel(s.targetType),
        unlimited: s.unlimited,
        maxLimit: s.unlimited ? null : Math.floor(Number(s.maxLimit)),
        expireDate: s.expireDate,
        usageMode: s.usageMode,
        minSpend: s.minSpend === "" ? null : Number(s.minSpend),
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
      window.MachirikuApp?.showToast?.(
        isSurveyReward ? "アンケート用クーポンを登録しました" : "新しいクーポンを発行・配布開始しました"
      );
      const reduceMotion = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      if (typeof window !== "undefined" && window.scrollTo) {
        window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
      }
    }

    // Event bindings
    if (el.propSelect) {
      el.propSelect.addEventListener("change", () => {
        dirtyFields.add(el.propSelect);
        validateField(el.propSelect, true);
        renderPreview();
      });
    }

    el.typeInputs.forEach((input) => {
      input.addEventListener("change", () => {
        if (input.checked) applyTypeConfig(input.value);
      });
    });

    if (el.benefitInput) {
      el.benefitInput.addEventListener("input", () => {
        dirtyFields.add(el.benefitInput);
        if (el.benefitInput.getAttribute("aria-invalid") === "true") validateField(el.benefitInput, false);
        renderBenefitPresets();
        renderPreview();
      });
      el.benefitInput.addEventListener("blur", () => {
        if (dirtyFields.has(el.benefitInput)) validateField(el.benefitInput, true);
      });
    }

    if (el.titleInput) {
      el.titleInput.addEventListener("input", () => {
        dirtyFields.add(el.titleInput);
        if (el.titleInput.getAttribute("aria-invalid") === "true") validateField(el.titleInput, false);
        renderPreview();
      });
      el.titleInput.addEventListener("blur", () => {
        if (dirtyFields.has(el.titleInput)) validateField(el.titleInput, true);
      });
    }

    el.targetInputs.forEach((input) => {
      input.addEventListener("change", renderPreview);
    });

    if (el.unlimitedCheck) {
      el.unlimitedCheck.addEventListener("change", () => {
        const unlimited = el.unlimitedCheck.checked;
        el.limitInput.disabled = unlimited;
        el.limitUnit.classList.toggle("is-disabled", unlimited);
        clearFieldError(el.limitInput, el.limitError);
        renderPreview();
      });
    }

    if (el.limitInput) {
      el.limitInput.addEventListener("input", () => {
        dirtyFields.add(el.limitInput);
        if (el.limitInput.getAttribute("aria-invalid") === "true") validateField(el.limitInput, false);
        renderPreview();
      });
      el.limitInput.addEventListener("blur", () => {
        if (dirtyFields.has(el.limitInput)) validateField(el.limitInput, true);
      });
    }

    if (el.expireInput) {
      el.expireInput.addEventListener("input", () => {
        dirtyFields.add(el.expireInput);
        el.monthChips.forEach((c) => {
          c.classList.remove("is-active");
          c.setAttribute("aria-pressed", "false");
        });
        if (el.expireInput.getAttribute("aria-invalid") === "true") validateField(el.expireInput, false);
        renderPreview();
      });
      el.expireInput.addEventListener("blur", () => {
        if (dirtyFields.has(el.expireInput)) validateField(el.expireInput, true);
      });
    }

    el.monthChips.forEach((chip) => {
      chip.addEventListener("click", () => {
        const months = Number(chip.dataset.s29Months);
        el.expireInput.value = addMonthsLocalIso(today, months);
        dirtyFields.add(el.expireInput);
        el.monthChips.forEach((c) => {
          const active = c === chip;
          c.classList.toggle("is-active", active);
          c.setAttribute("aria-pressed", String(active));
        });
        clearFieldError(el.expireInput, el.expireError);
        renderPreview();
      });
    });

    el.usageInputs.forEach((input) => {
      input.addEventListener("change", renderPreview);
    });

    if (el.minSpendInput) {
      el.minSpendInput.addEventListener("input", () => {
        dirtyFields.add(el.minSpendInput);
        if (el.minSpendInput.getAttribute("aria-invalid") === "true") validateField(el.minSpendInput, false);
        renderPreview();
      });
      el.minSpendInput.addEventListener("blur", () => {
        if (dirtyFields.has(el.minSpendInput)) validateField(el.minSpendInput, true);
      });
    }

    el.minSpendChips.forEach((chip) => {
      chip.addEventListener("click", () => {
        el.minSpendInput.value = chip.dataset.s29MinSpend || "";
        dirtyFields.add(el.minSpendInput);
        clearFieldError(el.minSpendInput, el.minSpendError);
        renderPreview();
      });
    });

    el.ruleInputs.forEach((input) => {
      input.addEventListener("change", renderPreview);
    });

    if (el.conditionNoteInput) {
      el.conditionNoteInput.addEventListener("input", renderPreview);
    }

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!validateAll()) return;
      openConfirmModal();
    });

    if (el.modal) {
      if (!("closedBy" in HTMLDialogElement.prototype)) {
        const isOutside = (ev) => {
          const r = el.modal.getBoundingClientRect();
          return ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom;
        };
        let pressedOutside = false;
        el.modal.addEventListener("pointerdown", (ev) => {
          pressedOutside = isOutside(ev);
        });
        el.modal.addEventListener("pointerup", (ev) => {
          if (pressedOutside && isOutside(ev)) el.modal.close("cancel");
        });
      }

      el.modal.addEventListener("close", () => {
        const action = el.modal.returnValue;
        el.modal.returnValue = "";
        if (action === "confirm") {
          issueCoupon();
        }
      });
    }

    if (el.resetFormBtn) {
      el.resetFormBtn.addEventListener("click", () => {
        el.titleInput.value = "";
        el.minSpendInput.value = "";
        el.conditionNoteInput.value = "";
        clearFieldError(el.titleInput, el.titleError);
        clearFieldError(el.minSpendInput, el.minSpendError);
        if (el.issuedBanner) el.issuedBanner.hidden = true;
        renderPreview();
        el.titleInput.focus();
      });
    }

    boundSyncPreview = renderPreview;
    renderBenefitPresets();
    renderPreview();
    return true;
  }

  // =========================================================================
  // S28: クーポン管理 ハイドレーション & コントローラー
  // =========================================================================
  const s28FilterState = {
    status: "ALL",
    keyword: "",
    store: "ALL"
  };
  let boundSyncManage = null;

  function isUnlimitedCoupon(c) {
    return Boolean(c && (c.unlimited === true || c.maxLimit == null || Number(c.maxLimit) <= 0));
  }

  function computeCouponStatus(c, todayIso = formatLocalIsoDate(new Date())) {
    if (c.expireDate && c.expireDate < todayIso) {
      return { key: "ENDED", label: "期限終了", cls: "is-ended" };
    }
    const unlimited = isUnlimitedCoupon(c);
    const maxLimit = Number(c.maxLimit);
    if (!unlimited && Number.isFinite(maxLimit) && maxLimit > 0 && (Number(c.usedCount) || 0) >= maxLimit) {
      return { key: "ENDED", label: "上限終了", cls: "is-ended" };
    }
    if (c.status === "stopped" || c.manualPaused === true) {
      return { key: "PAUSED", label: "停止中", cls: "is-paused" };
    }
    return { key: "ACTIVE", label: "配布中", cls: "is-active" };
  }

  function getManageTargetMeta(c) {
    if (c.targetType === "survey_respondent") {
      const linkedCount = CouponRepository.getSurveys().filter(s => s && s.rewardCouponId === c.id).length;
      return {
        label: "来店後アンケートの回答者",
        sub: linkedCount > 0 ? `来店アンケートのお礼に設定中（${linkedCount}件）` : "来店アンケート画面で設定可能"
      };
    }
    if (c.targetType === "all_voters") {
      const prop = c.propId ? CouponRepository.getPropertyById(c.propId) : null;
      const voters = Math.max(0, Number(prop?.votesCount) || 0);
      return {
        label: c.targetLabel || "この空き店舗に投票した住民",
        sub: voters > 0 ? `${voters.toLocaleString("ja-JP")}人へ一斉配布済み` : "投票住民へ配布済み"
      };
    }
    return {
      label: c.targetLabel || "マチリク登録住民全員",
      sub: "約1,200人へ配布済み"
    };
  }

  function hydrateManagePage(params = {}) {
    if (typeof document === "undefined") return false;
    const section = document.getElementById("s28-section");
    if (!section) return false;

    showRoleNotice("s28-role-notice", "s28-role-switch-btn", ["business", "admin"], "出店事業主", "business");

    const requestedStatus = String(params.status || "").trim().toUpperCase();
    if (section.dataset.s28Bound !== "true" && ["ALL", "ACTIVE", "PAUSED", "ENDED"].includes(requestedStatus)) {
      s28FilterState.status = requestedStatus;
    }

    if (section.dataset.s28Bound === "true") {
      if (typeof boundSyncManage === "function") boundSyncManage();
      return true;
    }
    section.dataset.s28Bound = "true";

    const el = {
      kpiActive: document.getElementById("s28-kpi-active"),
      kpiLivePill: document.getElementById("s28-kpi-live-pill"),
      kpiTotal: document.getElementById("s28-kpi-total"),
      kpiUsed: document.getElementById("s28-kpi-used"),
      kpiSurvey: document.getElementById("s28-kpi-survey"),
      toolbarPanel: document.getElementById("s28-toolbar-panel"),
      countAll: document.getElementById("s28-count-all"),
      countActive: document.getElementById("s28-count-active"),
      countPaused: document.getElementById("s28-count-paused"),
      countEnded: document.getElementById("s28-count-ended"),
      visibleCount: document.getElementById("s28-visible-count"),
      tabBtns: Array.from(section.querySelectorAll("[data-s28-status]")),
      keywordInput: document.getElementById("s28-keyword-input"),
      keywordClear: document.getElementById("s28-keyword-clear"),
      storeFilter: document.getElementById("s28-store-filter"),
      tableCard: document.getElementById("s28-table-card"),
      tbody: document.getElementById("s28-coupon-tbody"),
      mobileList: document.getElementById("s28-mobile-list"),
      emptyFilter: document.getElementById("s28-empty-filter"),
      emptyAll: document.getElementById("s28-empty-all"),
      clearFiltersBtn: document.getElementById("s28-clear-filters-btn"),
      detailModal: document.getElementById("s28-detail-modal"),
      detailCloseBtn: document.getElementById("s28-detail-close-btn"),
      dtStore: document.getElementById("s28-dt-store"),
      dtBenefit: document.getElementById("s28-dt-benefit"),
      dtTitle: document.getElementById("s28-dt-title"),
      dtExpire: document.getElementById("s28-dt-expire"),
      dtLimitRow: document.getElementById("s28-dt-limit-row"),
      dtLimit: document.getElementById("s28-dt-limit"),
      dtCondTags: document.getElementById("s28-dt-cond-tags"),
      dtCondNote: document.getElementById("s28-dt-cond-note"),
      dtInfoList: document.getElementById("s28-dt-info-list"),
      dtModalFooter: document.getElementById("s28-dt-modal-footer"),
      confirmModal: document.getElementById("s28-confirm-modal"),
      confirmTitle: document.getElementById("s28-confirm-modal-title"),
      confirmDesc: document.getElementById("s28-confirm-desc"),
      confirmCloseBtn: document.getElementById("s28-confirm-close-btn"),
      confirmOkBtn: document.getElementById("s28-confirm-ok-btn")
    };

    const bindManageDialogLightDismiss = bindDialogLightDismiss;
    void bindManageDialogLightDismiss;

    const populateStoreFilter = () => {
      if (!el.storeFilter) return;
      const coupons = CouponRepository.getCoupons();
      const stores = Array.from(new Set(coupons.map(c => c.storeName).filter(Boolean)));
      if (s28FilterState.store !== "ALL" && !stores.includes(s28FilterState.store)) {
        s28FilterState.store = "ALL";
      }
      el.storeFilter.replaceChildren();
      const allOpt = document.createElement("option");
      allOpt.value = "ALL";
      allOpt.textContent = "すべての店舗";
      el.storeFilter.appendChild(allOpt);
      stores.forEach((s) => {
        const opt = document.createElement("option");
        opt.value = s;
        opt.textContent = s;
        el.storeFilter.appendChild(opt);
      });
      el.storeFilter.value = s28FilterState.store;
    };

    const buildUsageBlock = (c) => {
      const unit = getLimitUnit(c.usageMode);
      const unlimited = isUnlimitedCoupon(c);
      const used = Math.max(0, Number(c.usedCount) || 0);
      const maxLimit = unlimited ? null : Math.floor(Number(c.maxLimit));

      const wrap = document.createElement("div");
      wrap.className = "s28-usage-cell";

      const nums = document.createElement("div");
      nums.className = "s28-usage-nums";
      const strong = document.createElement("strong");
      strong.textContent = `${used.toLocaleString("ja-JP")}${unit}`;
      const cap = document.createElement("span");
      cap.className = "s28-usage-cap";
      cap.textContent = unlimited ? "/ 上限なし" : `/ ${maxLimit.toLocaleString("ja-JP")}${unit}`;
      nums.appendChild(strong);
      nums.appendChild(cap);
      wrap.appendChild(nums);

      if (!unlimited && maxLimit > 0) {
        const pct = Math.min(100, Math.round((used / maxLimit) * 100));
        const track = document.createElement("div");
        track.className = "s28-progress-track";
        const fill = document.createElement("div");
        fill.className = "s28-progress-fill" + (pct >= 100 ? " is-full" : (pct >= 80 ? " is-high" : ""));
        fill.style.width = `${pct}%`;
        track.appendChild(fill);
        wrap.appendChild(track);

        const caption = document.createElement("div");
        caption.className = "s28-usage-caption";
        caption.textContent = pct >= 100
          ? "上限到達"
          : `残り ${Math.max(0, maxLimit - used).toLocaleString("ja-JP")}${unit}（${pct}%消化）`;
        wrap.appendChild(caption);
      } else {
        const caption = document.createElement("div");
        caption.className = "s28-usage-caption";
        caption.textContent = "利用上限なし";
        wrap.appendChild(caption);
      }

      return wrap;
    };

    const fallbackCopy = (text) => {
      if (!document.body || typeof document.createElement !== "function") return;
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); } catch (_) {}
      document.body.removeChild(ta);
    };

    const copyText = (text, triggerBtn) => {
      const onCopied = () => {
        window.MachirikuApp?.showToast?.(`クーポン番号「${text}」をコピーしました`);
        if (triggerBtn) {
          clearTimeout(triggerBtn._copyTimer);
          triggerBtn.textContent = "コピー済み";
          triggerBtn.classList.add("is-copied");
          triggerBtn._copyTimer = setTimeout(() => {
            triggerBtn.textContent = "コピー";
            triggerBtn.classList.remove("is-copied");
          }, 1600);
        }
      };
      if (typeof navigator !== "undefined" && navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        navigator.clipboard.writeText(text)
          .then(onCopied)
          .catch(() => { fallbackCopy(text); onCopied(); });
      } else {
        fallbackCopy(text);
        onCopied();
      }
    };

    const openToggleConfirm = (couponId) => {
      const c = CouponRepository.getCoupons().find(item => item.id === couponId);
      if (!c || !el.confirmModal) return;
      const st = computeCouponStatus(c);
      if (st.key === "ENDED") return;
      const pausing = st.key === "ACTIVE";
      el.confirmModal.dataset.pendingId = couponId;

      if (el.confirmTitle) {
        el.confirmTitle.textContent = pausing
          ? "このクーポンの配布を停止しますか？"
          : "このクーポンの配布を再開しますか？";
      }
      if (el.confirmDesc) {
        el.confirmDesc.textContent = pausing
          ? `「${c.title}」を停止すると、住民は店頭でこのクーポンを利用できなくなります（アンケートのお礼付与も一時停止されます）。後からいつでも再開できます。`
          : `「${c.title}」を再開すると、有効期限内・上限内の範囲で再び利用可能になります。`;
      }
      if (el.confirmOkBtn) {
        el.confirmOkBtn.textContent = pausing ? "配布を停止する" : "配布を再開する";
        el.confirmOkBtn.classList.toggle("is-danger", pausing);
      }
      if (typeof el.confirmModal.showModal === "function") {
        el.confirmModal.returnValue = "";
        el.confirmModal.showModal();
      }
    };

    const openDetailModal = (couponId) => {
      const c = CouponRepository.getCoupons().find(item => item.id === couponId);
      if (!c || !el.detailModal) return;
      const st = computeCouponStatus(c);
      const unit = getLimitUnit(c.usageMode);
      const unlimited = isUnlimitedCoupon(c);
      const targetMeta = getManageTargetMeta(c);
      const rules = Array.isArray(c.rules) ? c.rules.filter(Boolean) : [];
      const minSpendNum = Number(c.minSpend);
      const hasMinSpend = c.minSpend !== null && c.minSpend !== undefined && String(c.minSpend).trim() !== "" && Number.isFinite(minSpendNum) && minSpendNum > 0;
      const conditionNote = c.conditionNote ? String(c.conditionNote).trim() : "";

      if (el.dtStore) el.dtStore.textContent = c.storeName || "";
      if (el.dtBenefit) el.dtBenefit.textContent = c.discountValue || "";
      if (el.dtTitle) el.dtTitle.textContent = c.title || "";
      if (el.dtExpire) el.dtExpire.textContent = formatJpDate(c.expireDate);

      if (el.dtLimitRow && el.dtLimit) {
        if (!unlimited && Number(c.maxLimit) > 0) {
          el.dtLimit.textContent = `利用先着${Math.floor(Number(c.maxLimit)).toLocaleString("ja-JP")}${unit}（利用順・上限到達で終了）`;
          el.dtLimitRow.hidden = false;
        } else {
          el.dtLimitRow.hidden = true;
        }
      }

      if (el.dtCondTags) {
        el.dtCondTags.replaceChildren();
        const modePill = document.createElement("span");
        modePill.className = "s28-ticket-cond-pill is-sys";
        modePill.textContent = c.usageMode === "multi" ? "期間中何度でも可" : "1人1回まで";
        el.dtCondTags.appendChild(modePill);

        if (hasMinSpend) {
          const sp = document.createElement("span");
          sp.className = "s28-ticket-cond-pill";
          sp.textContent = `お会計${Math.floor(minSpendNum).toLocaleString("ja-JP")}円以上`;
          el.dtCondTags.appendChild(sp);
        }
        rules.forEach((r) => {
          const p = document.createElement("span");
          p.className = "s28-ticket-cond-pill";
          p.textContent = r;
          el.dtCondTags.appendChild(p);
        });
      }

      if (el.dtCondNote) {
        if (conditionNote) {
          el.dtCondNote.textContent = `※ ${conditionNote}`;
          el.dtCondNote.hidden = false;
        } else {
          el.dtCondNote.textContent = "";
          el.dtCondNote.hidden = true;
        }
      }

      if (el.dtInfoList) {
        el.dtInfoList.replaceChildren();
        const staffRuleText = rules.length
          ? rules.join(" / ")
          : (!hasMinSpend && !conditionNote && c.condition ? c.condition : "指定なし");
        const rows = [
          ["状態", st.label],
          ["配布対象", `${targetMeta.label}（${targetMeta.sub}）`],
          ["利用状況", unlimited
            ? `${Math.max(0, Number(c.usedCount) || 0).toLocaleString("ja-JP")}${unit} / 上限なし`
            : `${Math.max(0, Number(c.usedCount) || 0).toLocaleString("ja-JP")} / ${Math.floor(Number(c.maxLimit)).toLocaleString("ja-JP")}${unit}（利用先着）`],
          ["最低利用金額", hasMinSpend ? `お会計${Math.floor(minSpendNum).toLocaleString("ja-JP")}円以上` : "指定なし"],
          ["店頭確認ルール", staffRuleText]
        ];
        if (conditionNote) rows.push(["その他の補足", conditionNote]);

        rows.forEach(([k, v]) => {
          const row = document.createElement("div");
          row.className = "s28-detail-row";
          const ke = document.createElement("dt");
          ke.className = "s28-detail-key";
          ke.textContent = k;
          const ve = document.createElement("dd");
          ve.className = "s28-detail-val";
          ve.textContent = v;
          row.appendChild(ke);
          row.appendChild(ve);
          el.dtInfoList.appendChild(row);
        });

        const codeRow = document.createElement("div");
        codeRow.className = "s28-detail-row";
        const ck = document.createElement("dt");
        ck.className = "s28-detail-key";
        ck.textContent = "クーポン番号";
        const cv = document.createElement("dd");
        cv.className = "s28-code-copy-wrap";
        const mono = document.createElement("span");
        mono.className = "s28-code-mono";
        mono.textContent = c.code || "-";
        const copyBtn = document.createElement("button");
        copyBtn.type = "button";
        copyBtn.className = "s28-copy-mini-btn";
        copyBtn.textContent = "コピー";
        copyBtn.addEventListener("click", () => copyText(c.code || "", copyBtn));
        cv.appendChild(mono);
        cv.appendChild(copyBtn);
        codeRow.appendChild(ck);
        codeRow.appendChild(cv);
        el.dtInfoList.appendChild(codeRow);
      }

      if (el.dtModalFooter) {
        el.dtModalFooter.replaceChildren();
        if (st.key === "ACTIVE" || st.key === "PAUSED") {
          const togBtn = document.createElement("button");
          togBtn.type = "button";
          togBtn.className = st.key === "ACTIVE" ? "s28-btn-danger-ghost" : "s28-btn-resume";
          togBtn.textContent = st.key === "ACTIVE" ? "配布を停止する" : "配布を再開する";
          togBtn.addEventListener("click", () => {
            el.detailModal.close("toggle");
            openToggleConfirm(c.id);
          });
          el.dtModalFooter.appendChild(togBtn);
        }

        const closeForm = document.createElement("form");
        closeForm.method = "dialog";
        const closeBtn = document.createElement("button");
        closeBtn.type = "submit";
        closeBtn.value = "close";
        closeBtn.className = "s28-btn-secondary";
        closeBtn.textContent = "閉じる";
        closeForm.appendChild(closeBtn);
        el.dtModalFooter.appendChild(closeForm);
      }

      if (typeof el.detailModal.showModal === "function") {
        el.detailModal.returnValue = "";
        el.detailModal.showModal();
      }
    };

    const renderList = () => {
      const coupons = CouponRepository.getCoupons();
      const todayIso = formatLocalIsoDate(new Date());

      let active = 0;
      let paused = 0;
      let ended = 0;
      let totalUsed = 0;
      let surveyLinked = 0;

      coupons.forEach((c) => {
        const st = computeCouponStatus(c, todayIso);
        if (st.key === "ACTIVE") active++;
        else if (st.key === "PAUSED") paused++;
        else ended++;
        totalUsed += Math.max(0, Number(c.usedCount) || 0);
        if (c.targetType === "survey_respondent" && st.key === "ACTIVE") surveyLinked++;
      });

      if (el.kpiActive) el.kpiActive.textContent = String(active);
      if (el.kpiLivePill) el.kpiLivePill.hidden = active === 0;
      if (el.kpiTotal) el.kpiTotal.textContent = String(coupons.length);
      if (el.kpiUsed) el.kpiUsed.textContent = totalUsed.toLocaleString("ja-JP");
      if (el.kpiSurvey) el.kpiSurvey.textContent = String(surveyLinked);

      if (el.countAll) el.countAll.textContent = String(coupons.length);
      if (el.countActive) el.countActive.textContent = String(active);
      if (el.countPaused) el.countPaused.textContent = String(paused);
      if (el.countEnded) el.countEnded.textContent = String(ended);

      el.tabBtns.forEach((btn) => {
        const isAct = btn.dataset.s28Status === s28FilterState.status;
        btn.classList.toggle("is-active", isAct);
        btn.setAttribute("aria-pressed", String(isAct));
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
      const filtered = coupons.filter((c) => {
        const st = computeCouponStatus(c, todayIso);
        if (s28FilterState.status !== "ALL" && st.key !== s28FilterState.status) return false;
        if (s28FilterState.store !== "ALL" && c.storeName !== s28FilterState.store) return false;
        if (kw) {
          const hay = `${c.title || ""} ${c.storeName || ""} ${c.code || ""} ${c.discountValue || ""}`.toLowerCase();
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

      filtered.forEach((c) => {
        const st = computeCouponStatus(c, todayIso);
        const targetMeta = getManageTargetMeta(c);
        const isExpired = Boolean(c.expireDate && c.expireDate < todayIso);
        const isMulti = c.usageMode === "multi";

        if (el.tbody) {
          const tr = document.createElement("tr");

          const td1 = document.createElement("td");
          const titleBtn = document.createElement("button");
          titleBtn.type = "button";
          titleBtn.className = "s28-cpn-title-btn";
          titleBtn.textContent = c.title || "";
          titleBtn.addEventListener("click", () => openDetailModal(c.id));
          td1.appendChild(titleBtn);

          const subRow = document.createElement("div");
          subRow.className = "s28-cpn-sub-row";
          const storeSpan = document.createElement("span");
          storeSpan.textContent = c.storeName || "";
          const modeTag = document.createElement("span");
          modeTag.className = "s28-mini-tag";
          modeTag.textContent = isMulti ? "何度でも" : "1人1回";
          subRow.appendChild(storeSpan);
          subRow.appendChild(modeTag);
          td1.appendChild(subRow);
          tr.appendChild(td1);

          const td2 = document.createElement("td");
          const pill = document.createElement("span");
          pill.className = "s28-benefit-pill";
          pill.textContent = c.discountValue || "";
          td2.appendChild(pill);
          tr.appendChild(td2);

          const td3 = document.createElement("td");
          const tMain = document.createElement("div");
          tMain.className = "s28-target-main";
          tMain.textContent = targetMeta.label;
          const tSub = document.createElement("div");
          tSub.className = "s28-target-sub";
          tSub.textContent = targetMeta.sub;
          td3.appendChild(tMain);
          td3.appendChild(tSub);
          tr.appendChild(td3);

          const td4 = document.createElement("td");
          td4.appendChild(buildUsageBlock(c));
          tr.appendChild(td4);

          const td5 = document.createElement("td");
          const expSpan = document.createElement("span");
          expSpan.className = "s28-expire-date" + (isExpired ? " is-expired" : "");
          expSpan.textContent = c.expireDate ? `${formatSlashDate(c.expireDate)} まで` : "未設定";
          td5.appendChild(expSpan);
          tr.appendChild(td5);

          const td6 = document.createElement("td");
          const stBadge = document.createElement("span");
          stBadge.className = `s28-status-badge ${st.cls}`;
          stBadge.textContent = st.label;
          td6.appendChild(stBadge);
          tr.appendChild(td6);

          const td7 = document.createElement("td");
          const actions = document.createElement("div");
          actions.className = "s28-row-actions";

          const detailBtn = document.createElement("button");
          detailBtn.type = "button";
          detailBtn.className = "s28-btn-secondary";
          detailBtn.textContent = "詳細";
          detailBtn.addEventListener("click", () => openDetailModal(c.id));
          actions.appendChild(detailBtn);

          if (st.key === "ACTIVE") {
            const stopBtn = document.createElement("button");
            stopBtn.type = "button";
            stopBtn.className = "s28-btn-danger-ghost";
            stopBtn.textContent = "停止";
            stopBtn.addEventListener("click", () => openToggleConfirm(c.id));
            actions.appendChild(stopBtn);
          } else if (st.key === "PAUSED") {
            const resumeBtn = document.createElement("button");
            resumeBtn.type = "button";
            resumeBtn.className = "s28-btn-resume";
            resumeBtn.textContent = "再開";
            resumeBtn.addEventListener("click", () => openToggleConfirm(c.id));
            actions.appendChild(resumeBtn);
          }

          td7.appendChild(actions);
          tr.appendChild(td7);
          el.tbody.appendChild(tr);
        }

        if (el.mobileList) {
          const card = document.createElement("article");
          card.className = "s28-mobile-card";

          const mHead = document.createElement("div");
          mHead.className = "s28-mobile-card-head";
          const mLeft = document.createElement("div");
          mLeft.className = "s28-mobile-card-title-wrap";
          const mTitle = document.createElement("button");
          mTitle.type = "button";
          mTitle.className = "s28-cpn-title-btn";
          mTitle.textContent = c.title || "";
          mTitle.addEventListener("click", () => openDetailModal(c.id));
          const mStore = document.createElement("div");
          mStore.className = "s28-cpn-sub-row";
          mStore.textContent = c.storeName || "";
          mLeft.appendChild(mTitle);
          mLeft.appendChild(mStore);

          const mStatus = document.createElement("span");
          mStatus.className = `s28-status-badge ${st.cls}`;
          mStatus.textContent = st.label;
          mHead.appendChild(mLeft);
          mHead.appendChild(mStatus);
          card.appendChild(mHead);

          const mBenefitRow = document.createElement("div");
          mBenefitRow.className = "s28-mobile-benefit-row";
          const mPill = document.createElement("span");
          mPill.className = "s28-benefit-pill";
          mPill.textContent = c.discountValue || "";
          const mMode = document.createElement("span");
          mMode.className = "s28-mini-tag";
          mMode.textContent = isMulti ? "期間中何度でも" : "1人1回まで";
          mBenefitRow.appendChild(mPill);
          mBenefitRow.appendChild(mMode);
          card.appendChild(mBenefitRow);

          const mGrid = document.createElement("div");
          mGrid.className = "s28-mobile-meta-grid";

          const g1 = document.createElement("div");
          const g1l = document.createElement("div");
          g1l.className = "s28-mobile-meta-label";
          g1l.textContent = "配布対象";
          const g1v = document.createElement("div");
          g1v.className = "s28-mobile-meta-val";
          g1v.textContent = targetMeta.label;
          g1.appendChild(g1l);
          g1.appendChild(g1v);

          const g2 = document.createElement("div");
          const g2l = document.createElement("div");
          g2l.className = "s28-mobile-meta-label";
          g2l.textContent = "有効期限";
          const g2v = document.createElement("div");
          g2v.className = "s28-mobile-meta-val" + (isExpired ? " is-expired" : "");
          g2v.textContent = c.expireDate ? `${formatSlashDate(c.expireDate)} まで` : "未設定";
          g2.appendChild(g2l);
          g2.appendChild(g2v);

          mGrid.appendChild(g1);
          mGrid.appendChild(g2);
          card.appendChild(mGrid);

          card.appendChild(buildUsageBlock(c));

          const mActions = document.createElement("div");
          mActions.className = "s28-mobile-card-actions";
          const mDetail = document.createElement("button");
          mDetail.type = "button";
          mDetail.className = "s28-btn-secondary";
          mDetail.textContent = "詳細・プレビュー";
          mDetail.addEventListener("click", () => openDetailModal(c.id));
          mActions.appendChild(mDetail);

          if (st.key === "ACTIVE" || st.key === "PAUSED") {
            const mTog = document.createElement("button");
            mTog.type = "button";
            mTog.className = st.key === "ACTIVE" ? "s28-btn-danger-ghost" : "s28-btn-resume";
            mTog.textContent = st.key === "ACTIVE" ? "配布を停止" : "配布を再開";
            mTog.addEventListener("click", () => openToggleConfirm(c.id));
            mActions.appendChild(mTog);
          } else {
            mActions.classList.add("is-single");
          }
          card.appendChild(mActions);
          el.mobileList.appendChild(card);
        }
      });
    };

    const syncAndRender = () => {
      populateStoreFilter();
      renderList();
    };

    el.tabBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        s28FilterState.status = btn.dataset.s28Status || "ALL";
        renderList();
      });
    });

    if (el.keywordInput) {
      el.keywordInput.value = s28FilterState.keyword;
      el.keywordInput.addEventListener("input", () => {
        s28FilterState.keyword = el.keywordInput.value;
        renderList();
      });
    }

    if (el.keywordClear) {
      el.keywordClear.addEventListener("click", () => {
        s28FilterState.keyword = "";
        if (el.keywordInput) {
          el.keywordInput.value = "";
          el.keywordInput.focus();
        }
        renderList();
      });
    }

    if (el.storeFilter) {
      el.storeFilter.addEventListener("change", () => {
        s28FilterState.store = el.storeFilter.value || "ALL";
        renderList();
      });
    }

    if (el.clearFiltersBtn) {
      el.clearFiltersBtn.addEventListener("click", () => {
        s28FilterState.status = "ALL";
        s28FilterState.keyword = "";
        s28FilterState.store = "ALL";
        if (el.keywordInput) el.keywordInput.value = "";
        if (el.storeFilter) el.storeFilter.value = "ALL";
        renderList();
      });
    }

    bindDialogLightDismiss(el.detailModal);
    bindDialogLightDismiss(el.confirmModal);

    if (el.detailCloseBtn && el.detailModal) {
      el.detailCloseBtn.addEventListener("click", () => el.detailModal.close("close"));
    }
    if (el.detailModal) {
      el.detailModal.addEventListener("close", () => {
        el.detailModal.returnValue = "";
      });
    }

    if (el.confirmCloseBtn && el.confirmModal) {
      el.confirmCloseBtn.addEventListener("click", () => el.confirmModal.close("cancel"));
    }
    if (el.confirmModal) {
      el.confirmModal.addEventListener("close", () => {
        const action = el.confirmModal.returnValue;
        const couponId = el.confirmModal.dataset.pendingId || "";
        el.confirmModal.returnValue = "";
        delete el.confirmModal.dataset.pendingId;
        if (action === "confirm" && couponId) {
          const res = CouponRepository.toggleCouponStatus(couponId);
          if (res.success && res.coupon) {
            window.MachirikuApp?.showToast?.(
              res.coupon.status === "stopped"
                ? `「${res.coupon.title}」の配布を停止しました`
                : `「${res.coupon.title}」の配布を再開しました`
            );
            renderList();
          } else if (res.message) {
            window.MachirikuApp?.showToast?.(res.message);
          }
        }
      });
    }

    if (typeof window !== "undefined") {
      const storageKey = CouponRepository.getStorageKey();
      const refreshFromStorage = () => {
        const synced = CouponRepository.syncCoupons();
        if (synced.changed) syncAndRender();
      };
      window.addEventListener("storage", (ev) => {
        if (!storageKey || ev.key === storageKey) refreshFromStorage();
      });
      window.addEventListener("focus", refreshFromStorage);
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") refreshFromStorage();
      });
    }

    boundSyncManage = syncAndRender;
    syncAndRender();
    return true;
  }

  // =========================================================================
  // S30 / S31: 受け取ったクーポン・クーポンを使う 共通ロジック
  // =========================================================================
  const TEAR_SOUND_ON_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>';
  const TEAR_SOUND_OFF_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>';
  const TEAR_CAUTION_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>';
  const TEAR_CHECK_SVG = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>';

  let s30ActiveTab = "USABLE";
  let boundSyncList = null;
  let s30TearSession = null;
  let s31TearSession = null;
  let s31RefreshHandler = null;

  function getS30SourceTag(c) {
    if (c.targetType === "survey_respondent") return "アンケートお礼";
    if (c.targetType === "all_voters") return "投票特典";
    return "限定配信";
  }

  function getS30CouponState(c, todayIso = formatLocalIsoDate(new Date())) {
    const isMulti = c.usageMode === "multi";
    if (!isMulti && c.isUsedByCurrentUser) {
      return {
        usable: false,
        statusKey: "USED",
        label: "利用済み",
        isLow: false,
        isWarn: false,
        reason: `利用済み（${c.redeemedAt || "利用完了"}）`
      };
    }
    if (c.status === "stopped" || c.manualPaused === true) {
      return {
        usable: false,
        statusKey: "STOPPED",
        label: "利用停止中",
        isLow: false,
        isWarn: true,
        reason: "現在利用停止中のためご利用いただけません"
      };
    }
    if (c.expireDate && c.expireDate < todayIso) {
      return {
        usable: false,
        statusKey: "EXPIRED",
        label: "期限終了",
        isLow: false,
        isWarn: false,
        reason: "有効期限が終了しました"
      };
    }
    const unlimited = isUnlimitedCoupon(c);
    const maxLimit = Number(c.maxLimit);
    const usedCount = Math.max(0, Number(c.usedCount) || 0);
    if (!unlimited && Number.isFinite(maxLimit) && maxLimit > 0 && usedCount >= maxLimit) {
      return {
        usable: false,
        statusKey: "LIMIT_REACHED",
        label: "上限終了",
        isLow: false,
        isWarn: false,
        reason: "利用上限に達したため終了しました"
      };
    }
    const unit = getLimitUnit(c.usageMode);
    const remaining = (!unlimited && Number.isFinite(maxLimit) && maxLimit > 0) ? Math.max(0, maxLimit - usedCount) : null;
    const isLow = remaining !== null && (remaining <= 15 || (remaining / maxLimit) <= 0.2);
    return {
      usable: true,
      statusKey: "USABLE",
      label: isLow ? `残り${remaining.toLocaleString("ja-JP")}${unit}` : getS30SourceTag(c),
      isLow,
      isWarn: isLow,
      remaining
    };
  }

  function getConditionNoteText(c) {
    const rules = Array.isArray(c.rules) ? c.rules.filter(Boolean) : [];
    const minSpendNum = Number(c.minSpend);
    const hasMinSpend = c.minSpend !== null && c.minSpend !== undefined && String(c.minSpend).trim() !== "" && Number.isFinite(minSpendNum) && minSpendNum > 0;
    const note = c.conditionNote ? String(c.conditionNote).trim() : "";
    if (note) return note;
    if (!rules.length && !hasMinSpend && c.condition) return String(c.condition).trim();
    return "";
  }

  function appendConditionPills(container, c) {
    if (!container) return;
    container.replaceChildren();
    const modePill = document.createElement("span");
    modePill.className = "s30-cond-pill is-sys";
    modePill.textContent = c.usageMode === "multi" ? "期間中何度でも" : "1人1回まで";
    container.appendChild(modePill);

    const minSpendNum = Number(c.minSpend);
    if (c.minSpend !== null && c.minSpend !== undefined && String(c.minSpend).trim() !== "" && Number.isFinite(minSpendNum) && minSpendNum > 0) {
      const sp = document.createElement("span");
      sp.className = "s30-cond-pill";
      sp.textContent = `お会計${Math.floor(minSpendNum).toLocaleString("ja-JP")}円以上`;
      container.appendChild(sp);
    }

    const rules = Array.isArray(c.rules) ? c.rules.filter(Boolean) : [];
    rules.forEach((rule) => {
      const p = document.createElement("span");
      p.className = "s30-cond-pill";
      p.textContent = rule;
      container.appendChild(p);
    });
  }

  function getStoreInfo(c) {
    const prop = c?.propId ? CouponRepository.getPropertyById(c.propId) : null;
    const addressParts = [];
    if (prop?.address) addressParts.push(String(prop.address).trim());
    if (prop?.title && (!prop.address || !String(prop.address).includes(prop.buildingName || prop.title))) {
      addressParts.push(String(prop.title).trim());
    }
    const targetHref = buildContextUrl("/matching/progress.jsp", c?.propId ? { id: c.propId } : {});
    return {
      storeName: c?.storeName || prop?.storePlan?.storeName || prop?.title || "店舗情報",
      address: addressParts.length ? addressParts.join(" ") : "宇都宮市内",
      access: prop?.access || "宇都宮エリア",
      hours: prop?.storePlan?.businessHours || prop?.storeProfile?.businessHours || c?.businessHours || "店舗ページでご確認ください",
      holiday: prop?.storePlan?.holiday || prop?.storeProfile?.holiday || c?.holiday || "不定休（店舗ページでご確認ください）",
      href: targetHref
    };
  }

  function formatFirstComeText(maxLimit, usedCount, unit) {
    const rem = Math.max(0, Math.floor(maxLimit) - Math.max(0, Number(usedCount) || 0));
    return `利用先着${Math.floor(maxLimit).toLocaleString("ja-JP")}${unit}（残り${rem.toLocaleString("ja-JP")}${unit}・上限到達で終了）`;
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

    const findCoupon = () => CouponRepository.getCouponById(couponId);

    const syncSoundButton = () => {
      if (!soundBtn) return;
      const muted = tearCtrl
        ? tearCtrl.isMuted()
        : Boolean(window.MachirikuTicketTear?.isMuted?.());
      const label = muted ? "効果音をオンにする" : "効果音をオフにする";
      soundBtn.setAttribute("aria-pressed", String(!muted));
      soundBtn.setAttribute("aria-label", label);
      soundBtn.setAttribute("title", label);
      soundBtn.classList.toggle("is-muted", muted);
      soundBtn.innerHTML = muted ? TEAR_SOUND_OFF_SVG : TEAR_SOUND_ON_SVG;
    };

    const setCautionWarning = () => {
      if (!cautionEl) return;
      cautionEl.className = "mt-tear-caution";
      cautionEl.innerHTML = `<span class="mt-tear-caution-icon" aria-hidden="true">${TEAR_CAUTION_SVG}</span><span class="mt-tear-caution-text"><span>お会計時にスタッフの前でスワイプしてください。</span><strong>一度確定すると元に戻せません。</strong></span>`;
      cautionEl.hidden = false;
    };

    const setCautionCompleted = (redeemedAt) => {
      if (!cautionEl) return;
      cautionEl.className = "mt-tear-caution is-completed";
      cautionEl.replaceChildren();
      const icon = document.createElement("span");
      icon.className = "mt-tear-caution-icon";
      icon.setAttribute("aria-hidden", "true");
      icon.innerHTML = TEAR_CHECK_SVG;
      const textWrap = document.createElement("span");
      textWrap.className = "mt-tear-caution-text";
      const msg = document.createElement("strong");
      msg.textContent = `利用を確定しました（利用日時：${redeemedAt || "利用完了"}）`;
      textWrap.appendChild(msg);
      cautionEl.appendChild(icon);
      cautionEl.appendChild(textWrap);
      cautionEl.hidden = false;
    };

    const syncFooterState = (couponObj, st, mode) => {
      if (headingEl) headingEl.textContent = st.usable || mode === "completed" || mode === "settled_multi" ? "クーポンを使う" : "クーポン詳細";
      if (codeEl) codeEl.textContent = couponObj?.code || "-";

      if (mode === "tearing") {
        if (cautionEl) cautionEl.hidden = true;
        if (fallbackBtn) fallbackBtn.hidden = true;
        if (resetBtn) resetBtn.hidden = true;
        if (doneCloseBtn) doneCloseBtn.hidden = true;
        if (statusBoxEl) statusBoxEl.hidden = true;
        if (soundBtn) soundBtn.hidden = false;
        return;
      }

      const isMulti = couponObj?.usageMode === "multi";
      const usedTimes = Math.max(0, Number(couponObj?.myUsedCount) || 0);

      if (mode === "settled_multi") {
        if (multiInfoEl) {
          multiInfoEl.textContent = `これまでの利用回数: ${usedTimes.toLocaleString("ja-JP")}回（最終: ${couponObj?.redeemedAt || "利用済み"}）`;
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

      if (mode === "completed") {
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
            multiInfoEl.textContent = `これまでの利用回数: ${usedTimes.toLocaleString("ja-JP")}回（最終: ${couponObj?.redeemedAt || "利用済み"}）`;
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
          statusBoxEl.textContent = st.reason || "このクーポンは利用できません";
          statusBoxEl.className = "mt-tear-status-box" + (st.statusKey === "STOPPED" ? " is-stopped" : "");
          statusBoxEl.hidden = false;
        }
      }
    };

    const initialCoupon = findCoupon();
    if (!initialCoupon) return null;
    const initialState = getS30CouponState(initialCoupon);
    syncFooterState(initialCoupon, initialState, "idle");

    if (tearMount && window.MachirikuTicketTear && typeof window.MachirikuTicketTear.mount === "function") {
      tearCtrl = window.MachirikuTicketTear.mount(tearMount, {
        coupon: initialCoupon,
        usable: initialState.usable,
        statusKey: initialState.statusKey,
        onCommit: () => {
          if (destroyed) return { ok: false };
          const res = CouponRepository.redeemCoupon(couponId);
          if (!res.success) {
            const fresh = findCoupon() || initialCoupon;
            const freshSt = getS30CouponState(fresh);
            syncFooterState(fresh, freshSt, "idle");
            if (typeof onAfterChange === "function") onAfterChange();
            window.MachirikuApp?.showToast?.(res.message || "このクーポンは利用できません");
            return { ok: false, coupon: fresh, statusKey: freshSt.statusKey };
          }
          const updated = res.coupon || findCoupon() || initialCoupon;
          const nextSt = getS30CouponState(updated);
          syncFooterState(updated, nextSt, "tearing");
          if (typeof onAfterChange === "function") onAfterChange();
          window.MachirikuApp?.showToast?.(
            updated.usageMode === "multi"
              ? "クーポンを利用しました（期間中は再度ご利用いただけます）"
              : "クーポンを利用済みにしました"
          );
          return { ok: true, coupon: updated };
        },
        onSettled: (settledCoupon) => {
          if (destroyed) return;
          const latest = findCoupon() || settledCoupon || initialCoupon;
          const latestSt = getS30CouponState(latest);
          const canResetMulti = latest.usageMode === "multi" && latestSt.usable;
          syncFooterState(latest, latestSt, canResetMulti ? "settled_multi" : "completed");
          const active = typeof document !== "undefined" ? document.activeElement : null;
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
      confirmDialog.returnValue = "";
      if (destroyed) return;
      if (result === "confirm" && tearCtrl) {
        tearCtrl.triggerTear();
      } else if (fallbackBtn && !fallbackBtn.hidden) {
        fallbackBtn.focus();
      }
    };

    bindDialogLightDismiss(confirmDialog, "cancel");

    const onFallbackClick = () => {
      if (destroyed || !tearCtrl) return;
      if (confirmDialog && typeof confirmDialog.showModal === "function") {
        confirmDialog.returnValue = "";
        confirmDialog.showModal();
      }
    };

    const onResetClick = () => {
      if (destroyed) return;
      const latest = findCoupon();
      if (!latest) return;
      const latestSt = getS30CouponState(latest);
      syncFooterState(latest, latestSt, "idle");
      if (tearCtrl) tearCtrl.reset(latest, latestSt.usable, latestSt.statusKey);
      if (latestSt.usable && fallbackBtn) fallbackBtn.focus();
    };

    const onDoneCloseClick = () => {
      if (destroyed) return;
      if (typeof onDoneClose === "function") onDoneClose();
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

    if (fallbackBtn) fallbackBtn.addEventListener("click", onFallbackClick);
    if (resetBtn) resetBtn.addEventListener("click", onResetClick);
    if (doneCloseBtn) doneCloseBtn.addEventListener("click", onDoneCloseClick);
    if (soundBtn) soundBtn.addEventListener("click", onSoundClick);
    if (confirmDialog) confirmDialog.addEventListener("close", onConfirmClose);

    return {
      refreshFromStore() {
        if (destroyed) return;
        const latest = findCoupon();
        if (!latest) return;
        const latestSt = getS30CouponState(latest);
        if (!latestSt.usable) {
          syncFooterState(latest, latestSt, "idle");
          if (tearCtrl) tearCtrl.reset(latest, false, latestSt.statusKey);
        }
      },
      destroy() {
        if (destroyed) return;
        destroyed = true;
        if (confirmDialog) {
          if (confirmDialog.open && typeof confirmDialog.close === "function") {
            confirmDialog.returnValue = "";
            confirmDialog.close();
          }
          confirmDialog.removeEventListener("close", onConfirmClose);
        }
        if (fallbackBtn) fallbackBtn.removeEventListener("click", onFallbackClick);
        if (resetBtn) resetBtn.removeEventListener("click", onResetClick);
        if (doneCloseBtn) doneCloseBtn.removeEventListener("click", onDoneCloseClick);
        if (soundBtn) soundBtn.removeEventListener("click", onSoundClick);
        if (tearCtrl) {
          tearCtrl.destroy();
          tearCtrl = null;
        }
      }
    };
  }

  // =========================================================================
  // S30: 受け取ったクーポン ハイドレーション & コントローラー
  // =========================================================================
  function hydrateListPage(params = {}) {
    if (typeof document === "undefined") return false;
    const section = document.getElementById("s30-section");
    if (!section) return false;

    showRoleNotice("s30-role-notice", "s30-role-switch-btn", ["resident"], "地域住民", "resident");

    const requestedTab = String(params.tab || "").trim().toUpperCase();
    if (section.dataset.s30Bound !== "true" && ["USABLE", "PAST"].includes(requestedTab)) {
      s30ActiveTab = requestedTab;
    }

    if (section.dataset.s30Bound === "true") {
      if (typeof boundSyncList === "function") boundSyncList();
      return true;
    }
    section.dataset.s30Bound = "true";

    const el = {
      grid: document.getElementById("s30-ticket-grid"),
      emptyCard: document.getElementById("s30-empty-card"),
      emptyTitle: document.getElementById("s30-empty-title"),
      emptyDesc: document.getElementById("s30-empty-desc"),
      emptyActionBtn: document.getElementById("s30-empty-action-btn"),
      tabBtns: Array.from(section.querySelectorAll("[data-s30-tab]")),
      countUsable: document.getElementById("s30-count-usable"),
      countPast: document.getElementById("s30-count-past"),
      modal: document.getElementById("s30-redeem-modal"),
      rdClose: document.getElementById("s30-rd-close"),
      rdTitle: document.getElementById("s30-rd-title"),
      rdTearMount: document.getElementById("s30-rd-tear-mount"),
      rdMultiInfo: document.getElementById("s30-rd-multi-info"),
      rdStatusBox: document.getElementById("s30-rd-status-box"),
      rdCaution: document.getElementById("s30-rd-caution"),
      rdFallbackBtn: document.getElementById("s30-rd-fallback-btn"),
      rdResetBtn: document.getElementById("s30-rd-reset-btn"),
      rdDoneCloseBtn: document.getElementById("s30-rd-done-close-btn"),
      rdSoundBtn: document.getElementById("s30-rd-sound-btn"),
      rdCode: document.getElementById("s30-rd-code"),
      rdConfirmDialog: document.getElementById("s30-rd-confirm-dialog"),
      storeModal: document.getElementById("s30-store-modal"),
      stModalTitle: document.getElementById("s30-st-modal-title"),
      stModalClose: document.getElementById("s30-st-modal-close"),
      stInfoList: document.getElementById("s30-st-info-list"),
      stOpenPageBtn: document.getElementById("s30-st-open-page-btn")
    };

    const openStoreModal = (c) => {
      if (!el.storeModal || !c) return;
      const info = getStoreInfo(c);
      if (el.stModalTitle) el.stModalTitle.textContent = info.storeName;
      if (el.stInfoList) {
        el.stInfoList.replaceChildren();
        [
          ["所在地", info.address],
          ["アクセス", info.access],
          ["営業時間", info.hours],
          ["定休日", info.holiday]
        ].forEach(([k, v]) => {
          const row = document.createElement("div");
          row.className = "s30-store-info-row";
          const ke = document.createElement("dt");
          ke.className = "s30-store-info-key";
          ke.textContent = k;
          const ve = document.createElement("dd");
          ve.className = "s30-store-info-val";
          ve.textContent = v;
          row.appendChild(ke);
          row.appendChild(ve);
          el.stInfoList.appendChild(row);
        });
      }
      if (el.stOpenPageBtn) el.stOpenPageBtn.setAttribute("href", info.href);
      if (typeof el.storeModal.showModal === "function") {
        el.storeModal.returnValue = "";
        el.storeModal.showModal();
      }
    };

    const openRedeemModal = (couponId) => {
      if (!el.modal) return;
      const c = CouponRepository.getMyCoupons().find(item => item.id === couponId);
      if (!c) return;
      if (s30TearSession) {
        s30TearSession.destroy();
        s30TearSession = null;
      }
      if (typeof el.modal.showModal === "function") {
        el.modal.returnValue = "";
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
        onDoneClose: () => el.modal?.close("close"),
        onAfterChange: renderWallet
      });
    };

    const renderWallet = () => {
      const todayIso = formatLocalIsoDate(new Date());
      const myCoupons = CouponRepository.getMyCoupons();
      const usableList = myCoupons.filter(c => getS30CouponState(c, todayIso).usable);
      const pastList = myCoupons.filter(c => !getS30CouponState(c, todayIso).usable);

      if (el.countUsable) el.countUsable.textContent = String(usableList.length);
      if (el.countPast) el.countPast.textContent = String(pastList.length);

      el.tabBtns.forEach((btn) => {
        const active = btn.dataset.s30Tab === s30ActiveTab;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
      });

      const list = s30ActiveTab === "USABLE" ? usableList : pastList;
      if (el.grid) el.grid.replaceChildren();

      if (!list.length) {
        if (el.grid) el.grid.hidden = true;
        if (el.emptyCard) el.emptyCard.hidden = false;
        if (s30ActiveTab === "USABLE") {
          if (el.emptyTitle) el.emptyTitle.textContent = "使えるクーポンはありません";
          if (el.emptyDesc) el.emptyDesc.textContent = "気になる空き店舗に投票するか、来店アンケートに答えると限定クーポンが届きます。";
          if (el.emptyActionBtn) el.emptyActionBtn.hidden = false;
        } else {
          if (el.emptyTitle) el.emptyTitle.textContent = "利用済み・終了したクーポンはありません";
          if (el.emptyDesc) el.emptyDesc.textContent = "店頭で利用したクーポンや停止・期限切れのクーポンがここに表示されます。";
          if (el.emptyActionBtn) el.emptyActionBtn.hidden = true;
        }
        return;
      }

      if (el.grid) el.grid.hidden = false;
      if (el.emptyCard) el.emptyCard.hidden = true;

      list.forEach((c) => {
        const st = getS30CouponState(c, todayIso);
        const unlimited = isUnlimitedCoupon(c);
        const maxLimit = Number(c.maxLimit);
        const unit = getLimitUnit(c.usageMode);
        const noteText = getConditionNoteText(c);

        const card = document.createElement("article");
        card.className = "s30-ticket-card" + (st.usable ? "" : " is-inactive");

        const top = document.createElement("div");
        top.className = "s30-ticket-top";

        const topRow = document.createElement("div");
        topRow.className = "s30-ticket-top-row";
        const storeEl = document.createElement("button");
        storeEl.type = "button";
        storeEl.className = "s30-ticket-store-link";
        storeEl.setAttribute("aria-label", `${c.storeName || "店舗"}の店舗情報を見る`);
        const storeNameSpan = document.createElement("span");
        storeNameSpan.textContent = c.storeName || "";
        storeEl.appendChild(storeNameSpan);
        storeEl.insertAdjacentHTML("beforeend", '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>');
        storeEl.addEventListener("click", () => openStoreModal(c));
        const badgeEl = document.createElement("span");
        badgeEl.className = "s30-ticket-badge-top" + (st.isWarn ? " is-warn" : "");
        badgeEl.textContent = st.label;
        topRow.appendChild(storeEl);
        topRow.appendChild(badgeEl);

        const benefitEl = document.createElement("div");
        benefitEl.className = "s30-ticket-benefit";
        benefitEl.textContent = c.discountValue || "";

        top.appendChild(topRow);
        top.appendChild(benefitEl);
        card.appendChild(top);

        const divider = document.createElement("div");
        divider.className = "s30-ticket-divider";
        divider.setAttribute("aria-hidden", "true");
        const dash = document.createElement("div");
        dash.className = "s30-ticket-dash";
        divider.appendChild(dash);
        card.appendChild(divider);

        const body = document.createElement("div");
        body.className = "s30-ticket-body";

        const titleEl = document.createElement("h2");
        titleEl.className = "s30-ticket-title";
        titleEl.textContent = c.title || "";
        body.appendChild(titleEl);

        const meta = document.createElement("div");
        meta.className = "s30-ticket-meta";

        const expRow = document.createElement("div");
        expRow.className = "s30-ticket-meta-row";
        expRow.innerHTML = '<svg class="s30-ticket-meta-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>';
        const expSpan = document.createElement("span");
        expSpan.textContent = formatJpDate(c.expireDate);
        expRow.appendChild(expSpan);
        meta.appendChild(expRow);

        if (!unlimited && Number.isFinite(maxLimit) && maxLimit > 0) {
          const limRow = document.createElement("div");
          limRow.className = "s30-ticket-limit-row" + (st.isLow ? " is-low" : "");
          limRow.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>';
          const limSpan = document.createElement("span");
          limSpan.textContent = formatFirstComeText(maxLimit, c.usedCount, unit);
          limRow.appendChild(limSpan);
          meta.appendChild(limRow);
        }

        body.appendChild(meta);

        const tags = document.createElement("div");
        tags.className = "s30-cond-tags";
        appendConditionPills(tags, c);
        body.appendChild(tags);

        if (noteText) {
          const note = document.createElement("p");
          note.className = "s30-cond-note";
          note.textContent = `※ ${noteText}`;
          body.appendChild(note);
        }

        const footer = document.createElement("div");
        footer.className = "s30-ticket-footer";
        const btn = document.createElement("button");
        btn.type = "button";
        if (st.usable) {
          btn.className = "s30-btn-use";
          btn.innerHTML = '<span>提示画面を開く</span><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>';
        } else {
          btn.className = "s30-btn-view-muted";
          btn.textContent = `${st.label}の内容を見る`;
        }
        btn.addEventListener("click", () => openRedeemModal(c.id));
        footer.appendChild(btn);

        const storeBtn = document.createElement("button");
        storeBtn.type = "button";
        storeBtn.className = "s30-store-info-link";
        storeBtn.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg><span>店舗の場所・営業時間を見る</span>';
        storeBtn.addEventListener("click", () => openStoreModal(c));
        footer.appendChild(storeBtn);
        body.appendChild(footer);

        card.appendChild(body);
        if (el.grid) el.grid.appendChild(card);
      });
    };

    el.tabBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        s30ActiveTab = btn.dataset.s30Tab || "USABLE";
        renderWallet();
      });
    });

    bindDialogLightDismiss(el.modal, "close");
    bindDialogLightDismiss(el.storeModal, "close");

    if (el.modal) {
      el.modal.addEventListener("close", () => {
        el.modal.returnValue = "";
        if (s30TearSession) {
          s30TearSession.destroy();
          s30TearSession = null;
        }
      });
    }
    if (el.storeModal) {
      el.storeModal.addEventListener("close", () => {
        el.storeModal.returnValue = "";
      });
    }
    if (el.rdClose && el.modal) {
      el.rdClose.addEventListener("click", () => el.modal.close("close"));
    }
    if (el.stModalClose && el.storeModal) {
      el.stModalClose.addEventListener("click", () => el.storeModal.close("close"));
    }

    const syncAll = () => {
      renderWallet();
      if (el.modal?.open && s30TearSession) {
        s30TearSession.refreshFromStore();
      }
    };

    if (typeof window !== "undefined") {
      const storageKey = CouponRepository.getStorageKey();
      const refreshFromStorage = () => {
        const synced = CouponRepository.syncCoupons();
        if (synced.changed) syncAll();
      };
      window.addEventListener("storage", (ev) => {
        if (!storageKey || ev.key === storageKey) refreshFromStorage();
      });
      window.addEventListener("focus", refreshFromStorage);
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") refreshFromStorage();
      });
    }

    boundSyncList = syncAll;
    renderWallet();
    return true;
  }

  // =========================================================================
  // S31: クーポンを使う（単独利用画面） ハイドレーション & コントローラー
  // =========================================================================
  function hydrateUsePage(params = {}) {
    if (typeof document === "undefined") return false;
    const section = document.getElementById("s31-section");
    if (!section) return false;

    if (s31TearSession) {
      s31TearSession.destroy();
      s31TearSession = null;
    }

    const cardEl = document.getElementById("s31-card");
    const emptyEl = document.getElementById("s31-empty-card");
    const requestedId = String(params.id || "").trim();
    const coupon = requestedId
      ? CouponRepository.getCouponById(requestedId)
      : (CouponRepository.getMyCoupons()[0] || CouponRepository.getCoupons()[0] || null);

    if (!coupon) {
      if (cardEl) cardEl.hidden = true;
      if (emptyEl) emptyEl.hidden = false;
      s31RefreshHandler = null;
      return true;
    }

    if (cardEl) cardEl.hidden = false;
    if (emptyEl) emptyEl.hidden = true;

    s31TearSession = createCouponTearSession({
      couponId: coupon.id,
      tearMount: document.getElementById("s31-tear-mount"),
      headingEl: document.getElementById("s31-heading"),
      multiInfoEl: document.getElementById("s31-multi-info"),
      statusBoxEl: document.getElementById("s31-status-box"),
      cautionEl: document.getElementById("s31-caution"),
      fallbackBtn: document.getElementById("s31-fallback-btn"),
      resetBtn: document.getElementById("s31-reset-btn"),
      doneCloseBtn: document.getElementById("s31-done-close-btn"),
      soundBtn: document.getElementById("s31-sound-btn"),
      codeEl: document.getElementById("s31-code"),
      confirmDialog: document.getElementById("s31-confirm-dialog"),
      onDoneClose: () => {
        if (typeof window !== "undefined") {
          window.location.href = buildContextUrl(COUPON_ROUTES.s30);
        }
      }
    });

    s31RefreshHandler = () => {
      if (s31TearSession) s31TearSession.refreshFromStore();
    };

    if (typeof window !== "undefined" && section.dataset.s31StorageBound !== "true") {
      section.dataset.s31StorageBound = "true";
      const storageKey = CouponRepository.getStorageKey();
      const refreshFromStorage = () => {
        const synced = CouponRepository.syncCoupons();
        if (synced.changed && typeof s31RefreshHandler === "function") s31RefreshHandler();
      };
      window.addEventListener("storage", (ev) => {
        if (!storageKey || ev.key === storageKey) refreshFromStorage();
      });
      window.addEventListener("focus", refreshFromStorage);
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") refreshFromStorage();
      });
    }

    return true;
  }

  function hydrate(screenId, params = {}) {
    switch (String(screenId || "").toLowerCase()) {
      case "s28":
        return hydrateManagePage(params);
      case "s29":
        return hydrateAddPage(params);
      case "s30":
      case "r04":
        return hydrateListPage(params);
      case "s31":
      case "r05":
        return hydrateUsePage(params);
      default:
        return false;
    }
  }

  function supports(screenId) {
    return Object.prototype.hasOwnProperty.call(COUPON_ROUTES, String(screenId || "").toLowerCase());
  }

  return {
    supports,
    hydrate
  };
})();
