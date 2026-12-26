<%@ page language="java" contentType="text/html; charset=UTF-8" pageEncoding="UTF-8"%>
<jsp:include page="/WEB-INF/views/common/portal_header.jsp">
  <jsp:param name="title" value="アンケート公開前確認・プレビュー | マチリク" />
  <jsp:param name="description" value="住民がスマートフォンで回答する実画面プレビューを確認し、アンケートを公開してQRコードを発行します。" />
  <jsp:param name="pageScreenId" value="s24" />
  <jsp:param name="assetVersion" value="20261226_support_s21_mvc_v1" />
</jsp:include>

    <section id="s24-section" class="screen-view s24-view" data-screen="S24">
      <nav class="s24-breadcrumb" aria-label="現在の位置">
        <a href="${pageContext.request.contextPath}/index.jsp#s01">ホーム</a>
        <span aria-hidden="true">/</span>
        <a href="${pageContext.request.contextPath}/jp/machiriku/servlet/survey/SurveyManage.action">来店アンケート管理</a>
        <span aria-hidden="true">/</span>
        <span aria-current="page">公開前確認・プレビュー</span>
      </nav>

      <div class="s24-page-head">
        <div>
          <h1 class="s24-page-title">公開前確認・プレビュー</h1>
        </div>
        <ol class="s24-stepper" aria-label="作成ステップ">
          <li class="s24-step is-done"><span class="s24-step-num" aria-hidden="true">✓</span>作成</li>
          <li class="s24-step-sep" aria-hidden="true">›</li>
          <li class="s24-step is-current" aria-current="step"><span class="s24-step-num">2</span>プレビュー</li>
          <li class="s24-step-sep" aria-hidden="true">›</li>
          <li id="s24-step-publish" class="s24-step"><span class="s24-step-num">3</span>公開・QR</li>
        </ol>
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

      <div id="s24-content" class="s24-preview-grid" hidden>
        <div class="s24-stage-cell">
          <section class="s24-preview-stage" aria-label="スマートフォン回答画面プレビュー">
            <div class="s24-stage-toolbar">
              <span class="s24-stage-title">スマートフォン回答画面プレビュー</span>
            </div>

            <div class="s24-phone-device">
              <div id="s24-phone-preview" class="s24-phone-screen"></div>
            </div>
          </section>
        </div>

        <aside class="s24-right-col" aria-label="公開内容の確認と公開操作">
          <section class="s24-card" aria-labelledby="s24-meta-heading">
            <div class="s24-card-head">
              <h2 id="s24-meta-heading" class="s24-card-title">公開内容の確認</h2>
              <span id="s24-status-badge" class="s24-status-pill b04-status-draft" hidden></span>
            </div>
            <dl id="s24-meta-dl" class="s24-kv-list"></dl>
          </section>

          <section class="s24-card" aria-labelledby="s24-publish-heading">
            <div class="s24-card-head">
              <h2 id="s24-publish-heading" class="s24-card-title">公開設定・確定</h2>
            </div>

            <div id="s24-publish-settings" class="s24-field-stack" hidden>
              <div class="s24-field">
                <label class="s24-field-label" for="s24-ends-at">公開終了日時 <span class="s24-badge-opt">任意</span></label>
                <input id="s24-ends-at" type="datetime-local" class="s24-input" aria-invalid="false" data-error="s24-ends-error">
                <div id="s24-ends-error" class="form-error-msg">公開終了日時は現在時刻（公開開始日時）より後の日時を指定してください。</div>
              </div>

              <div class="s24-field">
                <label class="s24-field-label" for="s24-coupon-select">お礼クーポン <span class="s24-badge-opt">任意</span></label>
                <select id="s24-coupon-select" class="s24-select">
                  <option value="">お礼クーポンを設定しない</option>
                </select>
              </div>
            </div>

            <div id="s24-lock-warning" class="s24-warn-box" hidden>
              <svg class="s24-warn-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
                <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
              </svg>
              <div>
                <strong>公開後は設問を編集できません</strong><br>
                回答データの整合性を保つため、公開確定後はタイトル・設問・選択肢がロックされます。修正がある場合は先に「内容を修正する」へお戻りください。
              </div>
            </div>

            <div id="s24-already-published-box" class="condition-insight-banner s24-published-note" hidden></div>

            <div id="s24-actions" class="s24-side-actions"></div>
          </section>
        </aside>
      </div>
    </section>

<jsp:include page="/WEB-INF/views/common/portal_footer.jsp">
  <jsp:param name="pageScreenId" value="s24" />
  <jsp:param name="assetVersion" value="20261226_support_s21_mvc_v1" />
</jsp:include>
