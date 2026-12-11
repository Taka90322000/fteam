<%@ page language="java" contentType="text/html; charset=UTF-8" pageEncoding="UTF-8"%>
<jsp:include page="/WEB-INF/views/common/portal_header.jsp">
  <jsp:param name="title" value="来店後アンケート回答 | マチリク" />
  <jsp:param name="description" value="お店のご利用満足度とご感想をお送りください。お礼クーポンが設定されている店舗では回答後にクーポンを受け取れます。" />
  <jsp:param name="pageScreenId" value="s26" />
  <jsp:param name="assetVersion" value="20261211_survey_v1" />
</jsp:include>

    <section id="r03-section" class="screen-view r03-view" data-screen="R03">
      <div class="page-header-banner" data-screen="R03">
        <nav class="breadcrumb-trail" aria-label="現在の位置">
          <a href="${pageContext.request.contextPath}/index.jsp#s01">ホーム</a>
          <span aria-hidden="true">/</span>
          <span aria-current="page">来店後アンケート回答</span>
        </nav>
        <div class="page-title-row">
          <h1 class="page-title">来店後アンケート回答</h1>
          <span class="badge-status status-voting">地域住民</span>
        </div>
        <p class="page-description">ご来店ありがとうございます。率直なご感想はお店のサービス向上に役立てられます。</p>
      </div>

      <div id="r03-role-notice" class="role-switch-notice" hidden>
        <span data-role-notice-text></span>
        <button type="button" id="r03-role-switch-btn" class="btn-primary btn-sm">地域住民に切り替える</button>
      </div>

      <div class="r03-container">
        <div id="r03-status-card" class="detail-card manage-empty-card" hidden>
          <h2 id="r03-status-title">アンケートを表示できません</h2>
          <p id="r03-status-desc"></p>
          <div class="manage-empty-actions">
            <a class="btn-primary" href="${pageContext.request.contextPath}/index.jsp#s01">空き店舗一覧へ</a>
            <a class="btn-secondary" href="${pageContext.request.contextPath}/matching/progress.jsp">開店のようすを見る</a>
          </div>
        </div>

        <div id="r03-complete-card" class="detail-card r03-complete-card" hidden>
          <div class="r03-complete-badge">回答完了</div>
          <h2 id="r03-complete-title" class="r03-complete-heading">ご回答ありがとうございました</h2>
          <p id="r03-complete-desc" class="r03-complete-text"></p>
          <div id="r03-complete-coupon-box" class="r03-reward-card" hidden></div>
          <div class="manage-empty-actions">
            <a id="r03-coupon-wallet-link" class="btn-primary" href="${pageContext.request.contextPath}/index.jsp#s30" hidden>受け取ったクーポンを確認する</a>
            <a class="btn-secondary" href="${pageContext.request.contextPath}/matching/progress.jsp">開店のようすを見る</a>
            <a class="btn-secondary" href="${pageContext.request.contextPath}/index.jsp#s01">ホームへ戻る</a>
          </div>
        </div>

        <div id="r03-form-card" class="form-stepper-box matching-form-card" hidden>
          <div class="stepper-header">
            <div id="r03-store-name" class="r03-store-kicker"></div>
            <h2 id="r03-survey-title" class="prop-target-heading"></h2>
            <p id="r03-survey-desc" class="prop-target-sub"></p>
            <div id="r03-reward-banner" class="condition-insight-banner r03-reward-banner" hidden></div>
          </div>

          <form id="r03-answer-form" action="${pageContext.request.contextPath}/jp/machiriku/servlet/survey/SurveyAnswer.action" method="POST" novalidate aria-labelledby="r03-survey-title">
            <fieldset id="r03-rating-fieldset" class="form-section-block form-fieldset-reset survey-rating-fieldset">
              <legend class="form-block-title">Q1. 本日の総合満足度をお聞かせください <span class="req-mark">*必須</span></legend>
              <p class="form-hint-text">1（不満）〜 5（とても満足）の星をクリックまたは左右キーで選択してください。</p>

              <div class="survey-star-picker" id="r03-star-picker">
                <input class="visually-hidden survey-star-input" type="radio" name="rating" id="r03-star-1" value="1" required>
                <label class="survey-star-label" for="r03-star-1" data-star="1">
                  <svg class="survey-star-svg" viewBox="0 0 24 24" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
                  <span class="survey-star-num">1</span>
                </label>

                <input class="visually-hidden survey-star-input" type="radio" name="rating" id="r03-star-2" value="2">
                <label class="survey-star-label" for="r03-star-2" data-star="2">
                  <svg class="survey-star-svg" viewBox="0 0 24 24" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
                  <span class="survey-star-num">2</span>
                </label>

                <input class="visually-hidden survey-star-input" type="radio" name="rating" id="r03-star-3" value="3">
                <label class="survey-star-label" for="r03-star-3" data-star="3">
                  <svg class="survey-star-svg" viewBox="0 0 24 24" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
                  <span class="survey-star-num">3</span>
                </label>

                <input class="visually-hidden survey-star-input" type="radio" name="rating" id="r03-star-4" value="4">
                <label class="survey-star-label" for="r03-star-4" data-star="4">
                  <svg class="survey-star-svg" viewBox="0 0 24 24" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
                  <span class="survey-star-num">4</span>
                </label>

                <input class="visually-hidden survey-star-input" type="radio" name="rating" id="r03-star-5" value="5">
                <label class="survey-star-label" for="r03-star-5" data-star="5">
                  <svg class="survey-star-svg" viewBox="0 0 24 24" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
                  <span class="survey-star-num">5</span>
                </label>
              </div>

              <div id="r03-rating-status" class="survey-rating-readout" role="status">未選択（星を1つ選択してください）</div>
              <div id="r03-rating-error" class="form-error-msg" hidden>総合満足度（1〜5の星評価）を選択してください。</div>
            </fieldset>

            <div id="r03-custom-questions" class="r03-custom-questions"></div>

            <div id="r03-snapshot-note" class="matching-legal-note r03-privacy-note" role="note"></div>

            <div class="form-actions-bar">
              <button type="submit" id="r03-submit-btn" class="btn-primary r03-submit-btn">回答を送信する</button>
            </div>
          </form>
        </div>
      </div>
    </section>

<jsp:include page="/WEB-INF/views/common/portal_footer.jsp">
  <jsp:param name="pageScreenId" value="s26" />
  <jsp:param name="assetVersion" value="20261211_survey_v1" />
</jsp:include>
