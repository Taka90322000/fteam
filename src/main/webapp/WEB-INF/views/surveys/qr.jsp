<%@ page language="java" contentType="text/html; charset=UTF-8" pageEncoding="UTF-8"%>
<jsp:include page="/WEB-INF/views/common/portal_header.jsp">
  <jsp:param name="title" value="店内掲示用QR | マチリク" />
  <jsp:param name="description" value="テーブルやレジ横に掲示できる印刷対応の来店アンケート卓上POPとQRコードを表示します。" />
  <jsp:param name="pageScreenId" value="s25" />
  <jsp:param name="assetVersion" value="20261212_survey_v13" />
</jsp:include>

    <section id="b06-section" class="screen-view b06-view" data-screen="B06">
      <div class="page-header-banner btn-print-hide" data-screen="B06">
        <nav class="breadcrumb-trail" aria-label="現在の位置">
          <a href="${pageContext.request.contextPath}/index.jsp#s01">ホーム</a>
          <span aria-hidden="true">/</span>
          <a href="${pageContext.request.contextPath}/jp/machiriku/servlet/survey/SurveyManage.action">来店アンケート管理</a>
          <span aria-hidden="true">/</span>
          <span aria-current="page">店内掲示用QR</span>
        </nav>
        <div class="page-title-row">
          <h1 class="page-title">店内掲示用QR（卓上POP）</h1>
          <span id="b06-status-badge" class="badge-status status-opened" hidden></span>
        </div>
        <p class="page-description">テーブル席やレジ横にそのまま置ける印刷対応POPです。お客様がスマートフォンで読み取るとアンケート回答画面が開きます。</p>
      </div>

      <div id="b06-role-notice" class="role-switch-notice btn-print-hide" hidden>
        <span data-role-notice-text></span>
        <button type="button" id="b06-role-switch-btn" class="btn-primary btn-sm">出店事業主に切り替える</button>
      </div>

      <div id="b06-not-found" class="detail-card manage-empty-card btn-print-hide" hidden>
        <h2>対象のアンケートが見つかりません</h2>
        <p>アンケート一覧から対象のアンケートを選び直してください。</p>
        <div class="manage-empty-actions">
          <a class="btn-primary" href="${pageContext.request.contextPath}/jp/machiriku/servlet/survey/SurveyManage.action">アンケート管理へ戻る</a>
        </div>
      </div>

      <div id="b06-draft-gate" class="detail-card manage-empty-card btn-print-hide" hidden>
        <h2>公開前（下書き）のためQRコードは未発行です</h2>
        <p>QRコードは「公開前確認・プレビュー」画面で公開を確定したタイミングで発行されます。先に内容をご確認のうえ公開してください。</p>
        <div class="manage-empty-actions">
          <a id="b06-to-preview-link" class="btn-primary" href="${pageContext.request.contextPath}/jp/machiriku/servlet/survey/SurveyPreview.action">公開前プレビューを開く</a>
          <a id="b06-to-edit-link" class="btn-secondary" href="${pageContext.request.contextPath}/jp/machiriku/servlet/survey/SurveyAdd.action">下書きを編集する</a>
        </div>
      </div>

      <div id="b06-content" hidden>
        <div id="b06-closed-notice" class="condition-insight-banner btn-print-hide" hidden>
          このアンケートは<strong>受付終了（CLOSED）</strong>のため、現在はQRコードを読み取っても回答画面は「受付終了」案内が表示されます。
        </div>

        <div class="b06-toolbar btn-print-hide">
          <button type="button" id="b06-print-btn" class="btn-primary">この卓上POPを印刷する</button>
          <button type="button" id="b06-copy-url-btn" class="btn-secondary">回答用URLをコピー</button>
          <a id="b06-open-answer-link" class="btn-secondary" href="${pageContext.request.contextPath}/jp/machiriku/servlet/survey/SurveyAnswer.action">住民として回答画面を開く</a>
          <a id="b06-open-result-link" class="btn-secondary" href="${pageContext.request.contextPath}/jp/machiriku/servlet/survey/SurveyResult.action">集計結果を見る</a>
        </div>

        <article id="b06-pop-sheet" class="tabletop-pop-preview" aria-label="印刷用卓上POPプレビュー">
          <div class="pop-header-tag">マチリク 来店アンケート</div>
          <h2 id="b06-pop-store" class="pop-store-title">店舗名</h2>
          <p class="pop-catchcopy">本日のご来店の感想をお聞かせください</p>
          <p id="b06-pop-survey-title" class="pop-survey-subtitle"></p>

          <div class="pop-qr-wrapper">
            <div id="b06-qr-container" class="b06-qr-box"></div>
          </div>

          <p class="pop-scan-instruction">スマートフォンのカメラで上記QRコードを読み取ると回答画面が開きます（約1分）</p>

          <div id="b06-pop-incentive" class="pop-incentive-box"></div>

          <p id="b06-pop-period" class="pop-period-note"></p>
          <p id="b06-pop-url-text" class="pop-url-caption btn-print-hide"></p>

          <div class="pop-fold-line" aria-hidden="true"></div>
          <div class="pop-brand-footer">マチリク 宇都宮市空き店舗活用プラットフォーム</div>
        </article>
      </div>
    </section>

<jsp:include page="/WEB-INF/views/common/portal_footer.jsp">
  <jsp:param name="pageScreenId" value="s25" />
  <jsp:param name="assetVersion" value="20261212_survey_v13" />
</jsp:include>
