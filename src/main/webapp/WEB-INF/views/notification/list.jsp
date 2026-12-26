<%@ page language="java" contentType="text/html; charset=UTF-8" pageEncoding="UTF-8"%>
<%@ page import="jp.machiriku.bean.User" %>
<%
  User currentUser = session.getAttribute("user") instanceof User ? (User) session.getAttribute("user") : null;
%>
<jsp:include page="/WEB-INF/views/common/portal_header.jsp">
  <jsp:param name="title" value="お知らせ | マチリク" />
  <jsp:param name="description" value="投票した物件の動きや、獲得したクーポンの案内をまとめて確認できます。" />
  <jsp:param name="pageScreenId" value="s06" />
  <jsp:param name="assetVersion" value="20261226_support_s21_mvc_v1" />
</jsp:include>

    <section class="screen-view s06-view" id="s06-section" data-screen="S06">
      <div class="s06-shell">
        <nav class="s06-breadcrumb" aria-label="パンくずリスト">
          <ol>
            <li><a href="${pageContext.request.contextPath}/index.jsp#s01">ホーム</a></li>
            <li><a href="${pageContext.request.contextPath}/jp/machiriku/servlet/notification/NotificationList.action" aria-current="page">お知らせ</a></li>
          </ol>
        </nav>

        <header class="s06-page-head">
          <div class="s06-page-head-main">
            <div class="s06-page-title-row">
              <h1 class="s06-page-title">お知らせ</h1>
              <span class="s06-unread-summary-badge is-all-read" id="s06-unread-badge">0件</span>
            </div>
            <p class="s06-page-sub">投票した物件の動きや、獲得したクーポンの案内をまとめて確認できます。</p>
          </div>
          <a class="s06-settings-link" href="${pageContext.request.contextPath}/jp/machiriku/servlet/notification/NotificationSettings.action">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="3"></circle>
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
            </svg>
            <span>通知設定</span>
          </a>
        </header>

        <div class="s06-guest-notice" id="s06-guest-notice" role="note"<%= currentUser != null ? " hidden" : "" %>>
          <svg class="s06-guest-notice-icon" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="12" y1="16" x2="12" y2="12"></line>
            <line x1="12" y1="8" x2="12.01" y2="8"></line>
          </svg>
          <p class="s06-guest-notice-text">
            <span class="s06-guest-sentence">現在ログインしていないため、お知らせやクーポンはこのブラウザに保存されます。</span><span class="s06-guest-sentence">ログインすると別端末でも確認できます。</span>
          </p>
          <a class="s06-guest-login-link" href="${pageContext.request.contextPath}/jp/machiriku/servlet/auth/Login.action">ログイン</a>
        </div>

        <div class="s06-controls-bar">
          <div class="s06-seg-tabs" role="group" aria-label="お知らせの絞り込み">
            <button type="button" class="s06-seg-tab is-active" data-s06-filter="all" aria-pressed="true">
              すべて <span class="s06-seg-count" id="s06-count-all">0</span>
            </button>
            <button type="button" class="s06-seg-tab" data-s06-filter="unread" aria-pressed="false">
              未読 <span class="s06-seg-count" id="s06-count-unread">0</span>
            </button>
            <button type="button" class="s06-seg-tab" data-s06-filter="coupon" aria-pressed="false">
              クーポン <span class="s06-seg-count" id="s06-count-coupon">0</span>
            </button>
            <button type="button" class="s06-seg-tab" data-s06-filter="property" aria-pressed="false">
              物件・投票 <span class="s06-seg-count" id="s06-count-property">0</span>
            </button>
          </div>

          <button type="button" class="s06-btn-mark-all" id="s06-btn-mark-all" disabled>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
            <span id="s06-mark-all-label">すべて既読済み</span>
          </button>
        </div>

        <section class="s06-notif-panel" aria-label="お知らせ一覧">
          <ul class="s06-notif-list" id="s06-notif-list"></ul>
        </section>

        <div class="s06-snackbar" id="s06-snackbar" popover="manual" role="status" aria-live="polite" aria-atomic="true">
          <span class="s06-snackbar-text" id="s06-snackbar-text"></span>
          <button type="button" class="s06-snackbar-undo" id="s06-btn-undo" hidden>元に戻す</button>
          <button type="button" class="s06-snackbar-close" id="s06-btn-snackbar-close" aria-label="通知を閉じる">×</button>
        </div>
        <div class="visually-hidden" id="s06-live-announcer" aria-live="polite" aria-atomic="true"></div>
      </div>
    </section>

<jsp:include page="/WEB-INF/views/common/portal_footer.jsp">
  <jsp:param name="pageScreenId" value="s06" />
  <jsp:param name="assetVersion" value="20261226_support_s21_mvc_v1" />
</jsp:include>
