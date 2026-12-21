/**
 * マチリク (Machiriku) - クーポン作成画面 (S29) コントローラー
 *
 * 将来のバックエンド(Java/DB)連携時は、本ファイル先頭の CouponRepository のみを
 * API呼び出しに差し替えることで、画面ロジックを変更せず移行できる構成とする。
 */
window.MachirikuCouponPages = (function () {
  const COUPON_ROUTES = {
    s29: "/jp/machiriku/servlet/coupon/CouponAdd.action"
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
    createCoupon(payload) {
      return this.getStore()?.createCoupon?.(payload) || null;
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

  function hydrate(screenId, params = {}) {
    switch (String(screenId || "").toLowerCase()) {
      case "s29":
        return hydrateAddPage(params);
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
