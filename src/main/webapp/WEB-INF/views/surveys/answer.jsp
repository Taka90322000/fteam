<%@ page language="java" contentType="text/html; charset=UTF-8" pageEncoding="UTF-8"%>
<jsp:include page="/WEB-INF/views/common/portal_header.jsp">
  <jsp:param name="title" value="来店後アンケート回答 | マチリク" />
  <jsp:param name="description" value="お店のご利用満足度とご感想をお送りください。お礼クーポンが設定されている店舗では回答後にクーポンを受け取れます。" />
  <jsp:param name="pageScreenId" value="s26" />
  <jsp:param name="assetVersion" value="20261226_support_s21_mvc_v1" />
</jsp:include>

    <section id="r03-section" class="screen-view r03-view" data-screen="R03">
      <div class="r03-shell">
        <div id="r03-role-notice" class="role-switch-notice" hidden>
          <span data-role-notice-text></span>
          <button type="button" id="r03-role-switch-btn" class="btn-primary btn-sm">地域住民に切り替える</button>
        </div>

        <!-- Blocked / Not Found / Closed / Draft Status View -->
        <section id="r03-status-card" class="r03-status-card" hidden>
          <div class="r03-status-icon" aria-hidden="true">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
          </div>
          <h1 id="r03-status-title" class="r03-complete-title" tabindex="-1">アンケートを表示できません</h1>
          <p id="r03-status-desc" class="r03-complete-desc"></p>
          <div class="r03-complete-actions">
            <a class="r03-btn r03-btn-primary" href="${pageContext.request.contextPath}/index.jsp#s01">空き店舗一覧へ</a>
            <a class="r03-btn r03-btn-secondary" href="${pageContext.request.contextPath}/matching/progress.jsp">開店のようすを見る</a>
          </div>
        </section>

        <!-- Completion / Already Answered View -->
        <section id="r03-complete-card" class="r03-complete-card" hidden>
          <div class="r03-complete-check" aria-hidden="true">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
          </div>
          <h1 id="r03-complete-title" class="r03-complete-title" tabindex="-1">ご回答ありがとうございました</h1>
          <p id="r03-complete-desc" class="r03-complete-desc"></p>

          <div id="r03-complete-coupon-box" class="r03-coupon-ticket" hidden></div>

          <div class="r03-complete-actions">
            <a id="r03-coupon-wallet-link" class="r03-btn r03-btn-primary" href="${pageContext.request.contextPath}/jp/machiriku/servlet/coupon/CouponList.action" hidden>受け取ったクーポンを確認する</a>
            <div class="r03-complete-sub-actions">
              <a class="r03-btn r03-btn-secondary" href="${pageContext.request.contextPath}/matching/progress.jsp">開店のようすを見る</a>
              <a class="r03-btn r03-btn-secondary" href="${pageContext.request.contextPath}/index.jsp#s01">ホームへ戻る</a>
            </div>
          </div>
        </section>

        <!-- Active Survey Form View -->
        <div id="r03-form-card" hidden>
          <section class="r03-survey-hero">
            <div id="r03-store-name" class="r03-hero-store-pill"></div>
            <h1 id="r03-survey-title" class="r03-hero-title"></h1>
            <p id="r03-survey-desc" class="r03-hero-desc"></p>
          </section>

          <div class="r03-progress-strip" aria-label="必須設問の回答進捗">
            <span class="r03-progress-label">必須設問 <strong id="r03-prog-count">0 / 1</strong></span>
            <div class="r03-progress-track">
              <div id="r03-prog-fill" class="r03-progress-fill"></div>
            </div>
          </div>

          <div id="r03-reward-banner" class="r03-reward-card" hidden></div>

          <form id="r03-answer-form" class="r03-q-stack" action="${pageContext.request.contextPath}/jp/machiriku/servlet/survey/SurveyAnswer.action" method="POST" novalidate aria-labelledby="r03-survey-title">
            <!-- Q1: Fixed 5-Star Rating (MWG range slider with CSS mask) -->
            <div id="r03-rating-fieldset" class="r03-q-card">
              <div class="r03-q-head">
                <label class="r03-q-title" for="r03-rating-input">Q1. 本日の店舗の総合満足度をお聞かせください</label>
                <span class="r03-q-badge is-req">必須</span>
              </div>
              <div class="r03-rating-control-wrap">
                <input
                  id="r03-rating-input"
                  name="rating"
                  type="range"
                  class="r03-rating-range"
                  min="0"
                  max="5"
                  step="1"
                  value="0"
                  aria-valuetext="未選択"
                  aria-invalid="false"
                >
                <span id="r03-rating-caption" class="r03-rating-caption" aria-hidden="true">星をタップまたはスライドして選択</span>
              </div>
              <span id="r03-rating-status" class="sr-only" role="status" aria-live="polite">未選択</span>
              <div id="r03-rating-error" class="r03-q-error" hidden>総合満足度（星1〜5）を選択してください。</div>
            </div>

            <div id="r03-custom-questions" class="r03-q-stack"></div>

            <div id="r03-snapshot-note" class="r03-privacy-note" role="note"></div>

            <div class="r03-submit-wrap">
              <button type="submit" id="r03-submit-btn" class="r03-btn r03-btn-primary">回答を送信する</button>
            </div>
          </form>
        </div>
      </div>
    </section>

<jsp:include page="/WEB-INF/views/common/portal_footer.jsp">
  <jsp:param name="pageScreenId" value="s26" />
  <jsp:param name="assetVersion" value="20261226_support_s21_mvc_v1" />
</jsp:include>
