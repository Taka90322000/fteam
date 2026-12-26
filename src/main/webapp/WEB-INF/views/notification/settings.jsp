<%@ page language="java" contentType="text/html; charset=UTF-8" pageEncoding="UTF-8"%>
<jsp:include page="/WEB-INF/views/common/portal_header.jsp">
  <jsp:param name="title" value="通知の設定 | マチリク" />
  <jsp:param name="description" value="通知の受け取り方法や気になるエリアの新着通知を設定できます。" />
  <jsp:param name="pageScreenId" value="s19" />
  <jsp:param name="assetVersion" value="20261226_support_s21_mvc_v1" />
</jsp:include>

    <section class="screen-view s19-view" id="s19-section" data-screen="S19">
      <div class="s19-shell">
        <nav class="s19-breadcrumb" aria-label="パンくずリスト">
          <ol>
            <li><a href="${pageContext.request.contextPath}/index.jsp#s01">ホーム</a></li>
            <li><a href="${pageContext.request.contextPath}/jp/machiriku/servlet/notification/NotificationList.action">お知らせ</a></li>
            <li><a href="${pageContext.request.contextPath}/jp/machiriku/servlet/notification/NotificationSettings.action" aria-current="page">通知の設定</a></li>
          </ol>
        </nav>

        <header class="s19-page-head">
          <h1 class="s19-page-title">通知の設定</h1>
          <a href="${pageContext.request.contextPath}/jp/machiriku/servlet/notification/NotificationList.action" class="s19-back-link">‹ お知らせへ戻る</a>
        </header>

        <form id="s19-settings-form" class="s19-settings-card" novalidate>
          <section class="s19-settings-section" aria-labelledby="s19-sec-channel">
            <h2 class="s19-section-title has-lead" id="s19-sec-channel">通知の受け取り方法</h2>
            <p class="s19-section-lead">ONにした方法で、開店の動き・クーポン・新着物件のお知らせをお届けします。</p>
            <ul class="s19-toggle-list">
              <li>
                <label class="s19-toggle-row" for="s19-ch-email">
                  <span class="s19-toggle-copy">
                    <span class="s19-toggle-label">メール通知</span>
                    <span class="s19-toggle-sub">登録メールアドレスへ受け取る</span>
                  </span>
                  <span class="s19-switch-wrap">
                    <input type="checkbox" role="switch" class="s19-switch-input" id="s19-ch-email" name="email" checked>
                    <span class="s19-switch-track" aria-hidden="true"><span class="s19-switch-thumb"></span></span>
                  </span>
                </label>
              </li>
              <li>
                <label class="s19-toggle-row" for="s19-ch-line">
                  <span class="s19-toggle-copy">
                    <span class="s19-toggle-label">LINE連携・プッシュ通知</span>
                    <span class="s19-toggle-sub">スマートフォンへリアルタイムに受け取る</span>
                  </span>
                  <span class="s19-switch-wrap">
                    <input type="checkbox" role="switch" class="s19-switch-input" id="s19-ch-line" name="line" checked>
                    <span class="s19-switch-track" aria-hidden="true"><span class="s19-switch-thumb"></span></span>
                  </span>
                </label>
              </li>
              <li>
                <label class="s19-toggle-row" for="s19-ch-sms">
                  <span class="s19-toggle-copy">
                    <span class="s19-toggle-label">SMS通知</span>
                    <span class="s19-toggle-sub">緊急の変更など重要なお知らせのみ受け取る</span>
                  </span>
                  <span class="s19-switch-wrap">
                    <input type="checkbox" role="switch" class="s19-switch-input" id="s19-ch-sms" name="sms">
                    <span class="s19-switch-track" aria-hidden="true"><span class="s19-switch-thumb"></span></span>
                  </span>
                </label>
              </li>
            </ul>
            <p class="s19-section-note">※サイト内「お知らせ」画面への通知は常に表示されます。</p>
          </section>

          <section class="s19-settings-section" aria-labelledby="s19-sec-area">
            <h2 class="s19-section-title" id="s19-sec-area">気になるエリアの新着通知</h2>
            <label class="s19-field-label" for="s19-area-select">対象エリア</label>
            <select id="s19-area-select" name="area" class="s19-select-box">
              <option value="central-all" selected>宇都宮市中心市街地 全域</option>
              <option value="orion">オリオン通り・江野町エリア</option>
              <option value="odori">宇都宮駅西口・大通りエリア</option>
              <option value="tobu">東武宇都宮駅・池上町エリア</option>
              <option value="kamagawa">釜川・二荒山神社周辺エリア</option>
            </select>
            <p class="s19-section-note">選んだエリアに新しい空き店舗や要望募集が追加されると、ONにした受け取り方法とお知らせ画面へ届きます。</p>
          </section>

          <div class="s19-card-footer">
            <span class="s19-save-status" id="s19-save-status" role="status" aria-live="polite">保存済み</span>
            <button type="submit" class="s19-btn-save" id="s19-btn-save" disabled>設定を保存する</button>
          </div>
        </form>

        <div class="s19-snackbar" id="s19-snackbar" popover="manual" role="status" aria-live="polite" aria-atomic="true"></div>
        <div class="visually-hidden" id="s19-live-announcer" aria-live="polite" aria-atomic="true"></div>
      </div>
    </section>

<jsp:include page="/WEB-INF/views/common/portal_footer.jsp">
  <jsp:param name="pageScreenId" value="s19" />
  <jsp:param name="assetVersion" value="20261226_support_s21_mvc_v1" />
</jsp:include>
