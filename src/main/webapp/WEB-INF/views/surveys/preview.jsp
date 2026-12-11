<%@ page language="java" contentType="text/html; charset=UTF-8" pageEncoding="UTF-8"%>
<jsp:include page="/WEB-INF/views/common/portal_header.jsp">
  <jsp:param name="title" value="アンケート公開前確認・プレビュー | マチリク" />
  <jsp:param name="description" value="住民がスマートフォンで回答する実画面プレビューを確認し、アンケートを公開してQRコードを発行します。" />
  <jsp:param name="pageScreenId" value="s24" />
  <jsp:param name="assetVersion" value="20261212_survey_v2" />
</jsp:include>

    <section id="s24-section" class="screen-view s24-view" data-screen="S24">
      <div class="page-header-banner" data-screen="S24">
        <nav class="breadcrumb-trail" aria-label="現在の位置">
          <a href="${pageContext.request.contextPath}/index.jsp#s01">ホーム</a>
          <span aria-hidden="true">/</span>
          <a href="${pageContext.request.contextPath}/jp/machiriku/servlet/survey/SurveyManage.action">来店アンケート管理</a>
          <span aria-hidden="true">/</span>
          <span aria-current="page">公開前確認・プレビュー</span>
        </nav>
        <div class="page-title-row">
          <h1 class="page-title">アンケート公開前確認・プレビュー</h1>
          <span id="s24-status-badge" class="badge-status b04-status-draft" hidden></span>
        </div>
        <p class="page-description">お客様がスマートフォンで実際に回答する画面の見え方を確認し、問題がなければ公開して店内掲示用QRコードを発行します。</p>
      </div>

      <div id="s24-role-notice" class="role-switch-notice" hidden>
        <span data-role-notice-text></span>
        <button type="button" id="s24-role-switch-btn" class="btn-primary btn-sm">出店事業主に切り替える</button>
      </div>

      <div id="s24-not-found" class="detail-card manage-empty-card" hidden>
        <h2>プレビュー対象のアンケートが見つかりません</h2>
        <p>アンケート一覧から対象のアンケートを選び直すか、新しく作成してください。</p>
        <div class="manage-empty-actions">
          <a class="btn-primary" href="${pageContext.request.contextPath}/jp/machiriku/servlet/survey/SurveyManage.action">アンケート管理へ戻る</a>
          <a class="btn-secondary" href="${pageContext.request.contextPath}/jp/machiriku/servlet/survey/SurveyAdd.action">新規アンケートを作成</a>
        </div>
      </div>

      <div id="s24-content" class="o10-layout matching-two-col" hidden>
        <div class="o10-main-col">
          <div class="detail-card">
            <div class="o10-card-head-row">
              <h2 class="detail-card-title">スマートフォン回答画面プレビュー</h2>
              <span class="o10-checks-summary-badge">住民側の表示イメージ</span>
            </div>
            <div class="s24-phone-frame">
              <div class="s24-phone-notch" aria-hidden="true"></div>
              <div id="s24-phone-preview" class="s24-phone-body"></div>
            </div>
          </div>
        </div>

        <aside class="o10-side-col" aria-label="公開設定と確定操作">
          <section class="detail-card o10-card" aria-labelledby="s24-meta-heading">
            <h2 id="s24-meta-heading" class="o10-card-heading">公開内容の確認</h2>
            <dl id="s24-meta-dl" class="o10-summary-grid"></dl>

            <div id="s24-publish-settings" class="s24-publish-settings" hidden>
              <div class="form-group">
                <label for="s24-ends-at">公開終了日時 <span class="opt-mark">（任意）</span></label>
                <input id="s24-ends-at" type="datetime-local" class="form-control" aria-invalid="false" data-error="s24-ends-error">
                <span class="form-hint-text">空欄の場合は手動で「受付終了」にするまで回答を受け付けます。</span>
                <div id="s24-ends-error" class="form-error-msg">公開終了日時は現在時刻（公開開始日時）より後の日時を指定してください。</div>
              </div>

              <div class="form-group">
                <label for="s24-coupon-select">お礼クーポン <span class="opt-mark">（任意）</span></label>
                <select id="s24-coupon-select" class="form-select">
                  <option value="">お礼クーポンを設定しない</option>
                </select>
              </div>
            </div>

            <div id="s24-lock-warning" class="condition-insight-banner s24-lock-banner" hidden>
              <strong>ご注意：</strong>公開確定（OPEN）後は、回答の整合性を保つためタイトル・設問・選択肢の編集ができなくなります。修正がある場合は先に「修正する」へお戻りください。
            </div>

            <div id="s24-already-published-box" class="condition-insight-banner" hidden></div>

            <div id="s24-actions" class="s24-side-actions"></div>
          </section>
        </aside>
      </div>
    </section>

<jsp:include page="/WEB-INF/views/common/portal_footer.jsp">
  <jsp:param name="pageScreenId" value="s24" />
  <jsp:param name="assetVersion" value="20261212_survey_v2" />
</jsp:include>
