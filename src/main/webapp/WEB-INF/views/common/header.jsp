<%@ page language="java" contentType="text/html; charset=UTF-8" pageEncoding="UTF-8"%>
<%@ page import="jp.machiriku.bean.User,jp.machiriku.servlet.auth.LogoutAction" %>
<%-- 各画面からincludeする共通ヘッダー。画面名・初期設定中の表示・ログイン状態を受け取る。 --%>
<%!
  // 表示名や利用区分などの文字列をHTML向けに置換し、タグとして解釈されることを防ぐ。
  private String escapeHtml(String value) {
    return value == null ? "" : value.replace("&", "&amp;").replace("<", "&lt;")
        .replace(">", "&gt;").replace("\"", "&quot;").replace("'", "&#39;");
  }
%>
<%
  // include元の指定を優先し、指定がなければセッションの会員情報や既定値を使う。
  boolean isOnboarding = "true".equalsIgnoreCase(request.getParameter("isOnboarding"));
  String roleLabel = request.getParameter("roleLabel") != null ? request.getParameter("roleLabel") : "地域住民";
  String paramUserName = request.getParameter("userName");
  String attrDisplayName = request.getAttribute("displayName") instanceof String ? (String) request.getAttribute("displayName") : null;
  String sessionUserName = session.getAttribute("userName") instanceof String ? (String) session.getAttribute("userName") : null;
  User currentUser = session.getAttribute("user") instanceof User ? (User) session.getAttribute("user") : null;
  String rawHeaderRole = session.getAttribute("userRole") instanceof String ? (String) session.getAttribute("userRole") : null;
  boolean isDemoSession = currentUser == null && rawHeaderRole != null
      && java.util.Set.of("resident", "business", "owner", "admin").contains(rawHeaderRole);
  String logoutCsrfToken = LogoutAction.csrfToken(session);
  String userName = paramUserName != null ? paramUserName : "LINEユーザー";
  if (currentUser != null) {
    if (attrDisplayName != null && !attrDisplayName.isBlank()) {
      userName = attrDisplayName;
    } else if (paramUserName != null && !paramUserName.isBlank()) {
      userName = paramUserName;
    } else if (sessionUserName != null && !sessionUserName.isBlank()) {
      userName = sessionUserName;
    } else if (currentUser.getDisplayName() != null && !currentUser.getDisplayName().isBlank()) {
      userName = currentUser.getDisplayName();
    }
  }
%>
<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="theme-color" content="#1b4332">
  <title><%= escapeHtml(request.getParameter("title") != null ? request.getParameter("title") : "マチリク | 宇都宮の空き店舗と、欲しいお店") %></title>
  <link rel="stylesheet" href="${pageContext.request.contextPath}/css/main.css?v=20261226_support_s21_mvc_v1">
</head>
<body>
  <a class="skip-link" href="#main-app-container">本文へ移動</a>
  <header class="site-header">
    <div class="header-top">
      <a class="brand-area" href="<%= isOnboarding ? "javascript:void(0)" : (request.getContextPath() + "/index.jsp") %>" aria-label="マチリク ホーム" <%= isOnboarding ? "style=\"cursor:default;\" onclick=\"return false;\"" : "" %>>
        <span class="brand-logo-badge">マチリク</span>
        <span class="brand-titles">
          <span class="brand-name">宇都宮市</span>
        </span>
      </a>
      <div class="header-nav-right">
        <%-- 初期設定中は利用区分と編集中の名前を、通常時はログイン状態を表示する。 --%>
        <% if (isOnboarding) { %>
          <span id="header-role-badge" class="header-role-badge">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
            <span id="header-role-badge-text"><%= escapeHtml(roleLabel) %></span>
          </span>
          <span class="btn-header-action profile-link" style="cursor:default;"><span id="header-user-name"><%= escapeHtml(userName) %></span></span>
        <% } else if (currentUser != null) { %>
          <a id="header-notif-link" href="${pageContext.request.contextPath}/jp/machiriku/servlet/notification/NotificationList.action" class="btn-header-action notification-link" aria-label="お知らせ" title="お知らせ">
            <svg class="m-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"
              stroke-linecap="round" stroke-linejoin="round">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
              <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
            </svg>
            <span id="header-notif-badge" class="badge-counter" hidden>0</span>
          </a>
          <a href="${pageContext.request.contextPath}/jp/machiriku/servlet/user/Profile.action" class="btn-header-action profile-link">
            <span id="header-user-name"><%= escapeHtml(userName) %></span>
          </a>
        <% } else if (isDemoSession) { %>
          <a id="header-notif-link" href="${pageContext.request.contextPath}/jp/machiriku/servlet/notification/NotificationList.action" class="btn-header-action notification-link" aria-label="お知らせ" title="お知らせ">
            <svg class="m-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"
              stroke-linecap="round" stroke-linejoin="round">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
              <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
            </svg>
            <span id="header-notif-badge" class="badge-counter" hidden>0</span>
          </a>
          <form action="${pageContext.request.contextPath}/jp/machiriku/servlet/auth/Logout.action" method="POST" style="display:inline; margin:0;">
            <input type="hidden" name="csrfToken" value="<%= escapeHtml(logoutCsrfToken) %>">
            <input type="hidden" name="next" value="login">
            <button type="submit" class="btn-header-action profile-link" style="border:none; cursor:pointer; font:inherit;">
              <span>ログイン</span>
            </button>
          </form>
        <% } else { %>
          <a id="header-notif-link" href="${pageContext.request.contextPath}/jp/machiriku/servlet/notification/NotificationList.action" class="btn-header-action notification-link" aria-label="お知らせ" title="お知らせ">
            <svg class="m-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"
              stroke-linecap="round" stroke-linejoin="round">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
              <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
            </svg>
            <span id="header-notif-badge" class="badge-counter" hidden>0</span>
          </a>
          <a href="${pageContext.request.contextPath}/jp/machiriku/servlet/auth/Login.action" class="btn-header-action profile-link">
            <span>ログイン</span>
          </a>
        <% } %>
      </div>
    </div>
  </header>
  <script>
    (function() {
      function updateHeaderTicker() {
        var nameEl = document.getElementById('header-user-name');
        if (!nameEl) return;
        var link = nameEl.closest('.profile-link');
        if (!link) return;
        link.classList.remove('has-overflow');
        nameEl.style.removeProperty('--header-name-scroll-dist');
        nameEl.style.removeProperty('--header-name-scroll-duration');
        var textWidth = nameEl.scrollWidth;
        var containerWidth = link.clientWidth;
        var overflow = textWidth - containerWidth;
        if (overflow > 3) {
          var scrollDist = overflow + 8;
          var duration = Math.max(3.5, Math.min(10, Math.round(scrollDist / 18 * 10) / 10));
          nameEl.style.setProperty('--header-name-scroll-dist', '-' + scrollDist + 'px');
          nameEl.style.setProperty('--header-name-scroll-duration', duration + 's');
          link.classList.add('has-overflow');
        }
      }
      window.MachirikuHeaderTicker = { update: updateHeaderTicker };
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function() {
          updateHeaderTicker();
          setTimeout(updateHeaderTicker, 300);
        });
      } else {
        updateHeaderTicker();
        setTimeout(updateHeaderTicker, 300);
      }
      window.addEventListener('resize', function() {
        clearTimeout(window._headerTickerTimer);
        window._headerTickerTimer = setTimeout(updateHeaderTicker, 150);
      });
      var nameEl = document.getElementById('header-user-name');
      if (nameEl && window.MutationObserver) {
        new MutationObserver(updateHeaderTicker).observe(nameEl, { childList: true, characterData: true, subtree: true });
      }
      function readUnreadNotifCount() {
        try {
          if (!window.localStorage) return 0;
          var cached = window.localStorage.getItem('machiriku_unread_notif_count');
          if (cached !== null) {
            var n = parseInt(cached, 10);
            return Number.isFinite(n) && n > 0 ? n : 0;
          }
          for (var i = 0; i < window.localStorage.length; i++) {
            var k = window.localStorage.key(i);
            if (!k || k.indexOf('machiriku_app_state_') !== 0) continue;
            var raw = window.localStorage.getItem(k);
            if (!raw) continue;
            var parsed = JSON.parse(raw);
            if (parsed && Array.isArray(parsed.notifications)) {
              return parsed.notifications.filter(function(item) { return item && !item.isRead; }).length;
            }
          }
        } catch (_) {}
        return 0;
      }
      function updateHeaderNotifBadge() {
        var badge = document.getElementById('header-notif-badge');
        var link = document.getElementById('header-notif-link');
        if (!badge) return;
        var count = readUnreadNotifCount();
        if (count > 0) {
          badge.hidden = false;
          badge.textContent = count > 99 ? '99+' : String(count);
          badge.style.display = 'inline-flex';
          if (link) {
            var label = 'お知らせ（未読 ' + count + '件）';
            link.setAttribute('aria-label', label);
            link.setAttribute('title', label);
          }
        } else {
          badge.hidden = true;
          badge.textContent = '0';
          badge.style.display = 'none';
          if (link) {
            link.setAttribute('aria-label', 'お知らせ');
            link.setAttribute('title', 'お知らせ');
          }
        }
      }
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', updateHeaderNotifBadge);
      } else {
        updateHeaderNotifBadge();
      }
      window.addEventListener('storage', function(e) {
        if (!e || !e.key || e.key === 'machiriku_unread_notif_count' || e.key.indexOf('machiriku_app_state_') === 0) {
          updateHeaderNotifBadge();
        }
      });
    })();
  </script>
  <%-- 初期設定を進めている間は、通常ページ用の下段ナビゲーションを表示しない。 --%>
  <% if (!isOnboarding) { %>
  <nav class="header-subnav" aria-label="メインメニュー">
    <div class="subnav-links">
      <a href="${pageContext.request.contextPath}/index.jsp" class="subnav-link">ホーム</a>
      <% if (currentUser == null && !isDemoSession) { %>
      <a href="${pageContext.request.contextPath}/jp/machiriku/servlet/auth/Login.action" class="subnav-link <%= "login".equals(request.getParameter("activeNav")) ? "is-active" : "" %>">ログイン</a>
      <a href="${pageContext.request.contextPath}/jp/machiriku/servlet/auth/Register.action" class="subnav-link <%= "register".equals(request.getParameter("activeNav")) ? "is-active" : "" %>">新規会員登録</a>
      <% } else if (isDemoSession) { %>
      <form action="${pageContext.request.contextPath}/jp/machiriku/servlet/auth/Logout.action" method="POST" style="display:inline; margin:0;">
        <input type="hidden" name="csrfToken" value="<%= escapeHtml(logoutCsrfToken) %>">
        <input type="hidden" name="next" value="login">
        <button type="submit" class="subnav-link" style="background:none; border:none; cursor:pointer; font:inherit;">ログイン</button>
      </form>
      <form action="${pageContext.request.contextPath}/jp/machiriku/servlet/auth/Logout.action" method="POST" style="display:inline; margin:0;">
        <input type="hidden" name="csrfToken" value="<%= escapeHtml(logoutCsrfToken) %>">
        <input type="hidden" name="next" value="register">
        <button type="submit" class="subnav-link" style="background:none; border:none; cursor:pointer; font:inherit;">新規会員登録</button>
      </form>
      <form action="${pageContext.request.contextPath}/jp/machiriku/servlet/auth/Logout.action" method="POST" style="display:inline; margin:0;" onsubmit="return confirm('デモ表示を終了してログアウトしますか？');">
        <input type="hidden" name="csrfToken" value="<%= escapeHtml(logoutCsrfToken) %>">
        <button type="submit" class="subnav-link" style="background:none; border:none; cursor:pointer; font:inherit;">デモ終了（ログアウト）</button>
      </form>
      <% } else { %>
      <form action="${pageContext.request.contextPath}/jp/machiriku/servlet/auth/Logout.action" method="POST" style="display:inline; margin:0;" onsubmit="return confirm('ログアウトしますか？');">
        <input type="hidden" name="csrfToken" value="<%= escapeHtml(logoutCsrfToken) %>">
        <button type="submit" class="subnav-link" style="background:none; border:none; cursor:pointer; font:inherit;">ログアウト</button>
      </form>
      <% } %>
    </div>
  </nav>
  <% } %>
  <main class="main-content" id="main-app-container" tabindex="-1">
