/**
 * マチリク (Machiriku) - 開店の相談 / 開店支援サービス (S21) コントローラー
 *
 * 将来のバックエンド(Java/DB)連携時は、本ファイル先頭の SupportRepository のみを
 * API呼び出しに差し替えることで、画面ロジックを変更せず移行できる構成とする。
 */
window.MachirikuSupportPages = (function () {
  const SUPPORT_ROUTES = {
    s21: "/jp/machiriku/servlet/support/SupportService.action"
  };

  const CONSULT_TOPICS = [
    "店舗内装設計・リノベーション",
    "厨房機器・什器リース",
    "宇都宮市中心市街地創業補助金",
    "内装・設備・補助金のまとめて相談"
  ];

  // =========================================================================
  // データアクセス窓口 (バックエンド/DAO 移行時の差し替え境界)
  // =========================================================================
  const SupportRepository = {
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
      return this.getStore()?.getProperties?.() || [];
    },
    getSupportConsultations() {
      return this.getStore()?.getSupportConsultations?.() || [];
    },
    submitSupportConsultation(payload) {
      return this.getStore()?.submitSupportConsultation?.(payload) || { success: false };
    }
  };

  // =========================================================================
  // 状態・共通ユーティリティ
  // =========================================================================
  let snackbarTimer = 0;
  let snackbarPaused = false;
  let returnFocusEl = null;
  let switchingDialogs = false;

  function supports(screenId) {
    return Object.prototype.hasOwnProperty.call(SUPPORT_ROUTES, String(screenId || "").toLowerCase());
  }

  function supportsPopover() {
    if (typeof HTMLElement === "undefined") return false;
    return "popover" in HTMLElement.prototype;
  }

  function announce(message) {
    if (typeof document === "undefined") return;
    const announcer = document.getElementById("s21-live-announcer");
    if (!announcer) return;
    announcer.textContent = "";
    setTimeout(() => {
      const el = document.getElementById("s21-live-announcer");
      if (el) el.textContent = String(message || "");
    }, 20);
  }

  function clearSnackbarTimer() {
    if (snackbarTimer) {
      clearTimeout(snackbarTimer);
      snackbarTimer = 0;
    }
  }

  function hideSnackbar() {
    clearSnackbarTimer();
    if (typeof document === "undefined") return;
    const snackbar = document.getElementById("s21-snackbar");
    if (!snackbar) return;
    snackbar.classList.remove("is-visible");
    if (supportsPopover() && typeof snackbar.hidePopover === "function") {
      try {
        if (snackbar.matches(":popover-open")) snackbar.hidePopover();
      } catch (_) {}
    }
  }

  function scheduleSnackbarHide() {
    clearSnackbarTimer();
    if (snackbarPaused) return;
    snackbarTimer = setTimeout(() => {
      const snackbar = typeof document !== "undefined" ? document.getElementById("s21-snackbar") : null;
      if (snackbar && snackbar.contains(document.activeElement)) return;
      hideSnackbar();
    }, 3400);
  }

  function showSnackbar(message) {
    if (typeof document === "undefined") return;
    announce(message);
    const snackbar = document.getElementById("s21-snackbar");
    if (!snackbar) return;
    snackbar.textContent = String(message || "");
    snackbar.classList.add("is-visible");
    if (supportsPopover() && typeof snackbar.showPopover === "function") {
      try {
        if (!snackbar.matches(":popover-open")) snackbar.showPopover();
      } catch (_) {}
    }
    snackbarPaused = false;
    scheduleSnackbarHide();
  }

  function openDialog(dialog) {
    if (!dialog) return;
    if (typeof dialog.showModal === "function") {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute("open", "");
    }
  }

  function closeDialog(dialog, reason = "cancel") {
    if (!dialog) return;
    if (typeof dialog.close === "function") {
      if (dialog.open) dialog.close(reason);
    } else if (dialog.hasAttribute("open")) {
      dialog.removeAttribute("open");
      if (!switchingDialogs && returnFocusEl && returnFocusEl.isConnected) {
        try { returnFocusEl.focus(); } catch (_) {}
        returnFocusEl = null;
      }
    }
  }

  function openConsult(topic, openerEl) {
    const consultDialog = document.getElementById("s21-consult-dialog");
    const catalogDialog = document.getElementById("s21-catalog-dialog");
    const topicSelect = document.getElementById("s21-consult-topic");
    if (!consultDialog) return;
    if (topicSelect && topic && CONSULT_TOPICS.includes(topic)) {
      topicSelect.value = topic;
    }
    switchingDialogs = true;
    if (catalogDialog && catalogDialog.open) {
      closeDialog(catalogDialog, "switch");
    }
    switchingDialogs = false;
    if (openerEl && typeof openerEl.focus === "function") {
      returnFocusEl = openerEl;
    }
    openDialog(consultDialog);
  }

  function openCatalog(openerEl) {
    const catalogDialog = document.getElementById("s21-catalog-dialog");
    if (!catalogDialog) return;
    if (openerEl && typeof openerEl.focus === "function") {
      returnFocusEl = openerEl;
    }
    openDialog(catalogDialog);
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
      if (pressedOutside && isOutside(ev)) closeDialog(dialog, "dismiss");
    });
  }

  function bindDialogBehavior(dialog) {
    if (!dialog || dialog.dataset?.s21DialogBound === "true") return;
    if (dialog.dataset) dialog.dataset.s21DialogBound = "true";
    bindDialogLightDismiss(dialog);
    dialog.addEventListener("close", () => {
      if (switchingDialogs) return;
      const target = returnFocusEl;
      returnFocusEl = null;
      if (target && target.isConnected && typeof target.focus === "function") {
        try { target.focus(); } catch (_) {}
      }
    });
  }

  function syncRoleNotice() {
    const el = document.getElementById("s21-role-notice");
    if (!el) return;
    const isAuth = SupportRepository.isAuthenticated();
    const curRole = SupportRepository.getCurrentRole();
    const allowed = ["business", "admin"].includes(curRole);
    el.hidden = allowed;
    if (!allowed) {
      const textEl = el.querySelector("[data-role-notice-text]");
      if (textEl) {
        textEl.textContent = isAuth
          ? `現在【${SupportRepository.getCurrentRoleLabel()}】アカウントでログイン中です。この画面の主な対象ロールは【出店事業主】です。`
          : `現在【${SupportRepository.getCurrentRoleLabel()}】視点で表示中です。この画面の主な対象ロールは【出店事業主】です。`;
      }
    }
    const btn = document.getElementById("s21-role-switch-btn");
    if (btn) {
      btn.hidden = isAuth;
      if (btn.dataset?.bound !== "true") {
        if (btn.dataset) btn.dataset.bound = "true";
        btn.addEventListener("click", () => {
          if (SupportRepository.isAuthenticated()) return;
          SupportRepository.setRole("business");
        });
      }
    }
  }

  function populatePropertyDatalist() {
    const datalist = document.getElementById("s21-property-datalist");
    if (!datalist) return;
    const seen = new Set();
    const frag = document.createDocumentFragment();
    SupportRepository.getProperties().forEach((p) => {
      const title = String(p?.title || "").trim();
      if (!title || seen.has(title)) return;
      seen.add(title);
      const opt = document.createElement("option");
      opt.value = title;
      frag.appendChild(opt);
    });
    datalist.textContent = "";
    datalist.appendChild(frag);
  }

  function sync() {
    if (typeof document === "undefined") return;
    if (!document.getElementById("s21-section")) return;
    syncRoleNotice();
    populatePropertyDatalist();
  }

  function hydrate(screenId) {
    if (!supports(screenId) || typeof document === "undefined") return;
    const section = document.getElementById("s21-section");
    if (!section) return;

    if (section.dataset.s21Bound !== "true") {
      section.dataset.s21Bound = "true";

      const consultDialog = document.getElementById("s21-consult-dialog");
      const catalogDialog = document.getElementById("s21-catalog-dialog");
      bindDialogBehavior(consultDialog);
      bindDialogBehavior(catalogDialog);

      section.querySelectorAll("[data-s21-consult]").forEach((btn) => {
        btn.addEventListener("click", () => {
          openConsult(btn.getAttribute("data-s21-consult") || CONSULT_TOPICS[0], btn);
        });
      });

      const openCatalogBtn = document.getElementById("s21-btn-open-catalog");
      if (openCatalogBtn) {
        openCatalogBtn.addEventListener("click", () => openCatalog(openCatalogBtn));
      }

      const catalogToConsultBtn = document.getElementById("s21-btn-catalog-to-consult");
      if (catalogToConsultBtn) {
        catalogToConsultBtn.addEventListener("click", () => {
          openConsult("厨房機器・什器リース", openCatalogBtn || catalogToConsultBtn);
        });
      }

      section.querySelectorAll("[data-s21-close-dialog]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.getAttribute("data-s21-close-dialog");
          const dlg = id ? document.getElementById(id) : null;
          closeDialog(dlg, "cancel");
        });
      });

      const consultForm = document.getElementById("s21-consult-form");
      if (consultForm) {
        consultForm.addEventListener("submit", (e) => {
          e.preventDefault();
          const topicEl = document.getElementById("s21-consult-topic");
          const propEl = document.getElementById("s21-consult-property");
          const noteEl = document.getElementById("s21-consult-note");
          const rawTopic = topicEl ? topicEl.value : CONSULT_TOPICS[0];
          const topic = CONSULT_TOPICS.includes(rawTopic) ? rawTopic : CONSULT_TOPICS[0];
          const propertyTitle = propEl ? propEl.value : "";
          const note = noteEl ? noteEl.value : "";

          SupportRepository.submitSupportConsultation({ topic, propertyTitle, note });

          closeDialog(consultDialog, "submit");
          consultForm.reset();
          showSnackbar(`「${topic}」の相談申し込みを受け付けました`);
        });
      }

      const snackbar = document.getElementById("s21-snackbar");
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
        snackbar.addEventListener("focusout", (ev) => {
          if (!snackbar.contains(ev.relatedTarget)) {
            snackbarPaused = false;
            scheduleSnackbarHide();
          }
        });
      }
    }

    sync();
  }

  function destroy() {
    hideSnackbar();
    returnFocusEl = null;
    switchingDialogs = false;
    ["s21-consult-dialog", "s21-catalog-dialog"].forEach((id) => {
      const dlg = typeof document !== "undefined" ? document.getElementById(id) : null;
      if (dlg) closeDialog(dlg, "navigate");
    });
  }

  return {
    supports,
    hydrate,
    sync,
    destroy
  };
})();
