<%@ page language="java" contentType="text/html; charset=UTF-8" pageEncoding="UTF-8"%>
<jsp:include page="/WEB-INF/views/common/portal_header.jsp">
  <jsp:param name="title" value="来店アンケート集計 | マチリク" />
  <jsp:param name="description" value="店舗アンケートの回答数、平均満足度、設問別内訳、属性別クロス集計、お客様の自由記述コメントを確認します。" />
  <jsp:param name="pageScreenId" value="s27" />
  <jsp:param name="assetVersion" value="20261212_survey_v15" />
</jsp:include>

    <section id="b07-section" class="screen-view b07-view" data-screen="B07">
      <div class="page-header-banner" data-screen="B07">
        <nav class="breadcrumb-trail" aria-label="現在の位置">
          <a href="${pageContext.request.contextPath}/index.jsp#s01">ホーム</a>
          <span aria-hidden="true">/</span>
          <a href="${pageContext.request.contextPath}/jp/machiriku/servlet/survey/SurveyManage.action">来店アンケート管理</a>
          <span aria-hidden="true">/</span>
          <span aria-current="page">来店アンケート集計</span>
        </nav>
        <div class="page-title-row">
          <h1 class="page-title">来店アンケート集計ダッシュボード</h1>
          <span class="badge-status status-reviewing">出店事業主</span>
        </div>
        <p class="page-description">お客様からの満足度分布、設問ごとの選択内訳、年代・性別・居住市区町村別の傾向、自由記述コメントをまとめて分析します。</p>
      </div>

      <div id="b07-role-notice" class="role-switch-notice" hidden>
        <span data-role-notice-text></span>
        <button type="button" id="b07-role-switch-btn" class="btn-primary btn-sm">出店事業主に切り替える</button>
      </div>

      <div id="b07-no-surveys" class="detail-card manage-empty-card" hidden>
        <h2>集計できるアンケートがまだありません</h2>
        <p>まずは来店アンケートを作成・公開し、店舗にQRコードを掲示してお客様の声を集めましょう。</p>
        <div class="manage-empty-actions">
          <a class="btn-primary" href="${pageContext.request.contextPath}/jp/machiriku/servlet/survey/SurveyAdd.action">＋ 新しいアンケートを作成</a>
          <a class="btn-secondary" href="${pageContext.request.contextPath}/jp/machiriku/servlet/survey/SurveyManage.action">管理一覧へ戻る</a>
        </div>
      </div>

      <div id="b07-dashboard" class="shadcn-dashboard" hidden>
        <div class="analytics-selector-bar">
          <div class="analytics-selector-group">
            <label for="b07-survey-select">集計対象アンケート:</label>
            <select id="b07-survey-select" class="form-select analytics-select"></select>
            <span id="b07-status-badge" class="badge-status status-opened">公開中</span>
          </div>
          <div class="analytics-quick-links">
            <a id="b07-link-qr" class="btn-secondary btn-sm" href="${pageContext.request.contextPath}/jp/machiriku/servlet/survey/SurveyQr.action">QRコード表示</a>
            <button type="button" id="b07-close-survey-btn" class="btn-secondary btn-sm btn-danger-outline" hidden>受付を終了する</button>
            <a id="b07-link-manage" class="btn-secondary btn-sm" href="${pageContext.request.contextPath}/jp/machiriku/servlet/survey/SurveyManage.action">管理一覧へ</a>
          </div>
        </div>

        <div id="b07-period-note" class="condition-insight-banner"></div>

        <div class="metrics-kpi-grid" aria-label="アンケート集計サマリー">
          <div class="metric-card">
            <div class="metric-card-top"><span>回答総数</span></div>
            <div class="metric-card-val"><span id="b07-kpi-count">0</span> <span class="kpi-unit">件</span></div>
            <div class="metric-card-footer"><span id="b07-kpi-store"></span></div>
          </div>
          <div class="metric-card">
            <div class="metric-card-top"><span>平均総合満足度</span></div>
            <div class="metric-card-val"><span id="b07-kpi-avg">—</span> <span class="kpi-unit">/ 5.0</span></div>
            <div class="metric-card-footer"><span>Q1 5段階評価の平均値</span></div>
          </div>
          <div class="metric-card">
            <div class="metric-card-top"><span>高評価率（★4・★5）</span></div>
            <div class="metric-card-val"><span id="b07-kpi-positive">—</span></div>
            <div class="metric-card-footer"><span id="b07-kpi-positive-sub">満足度4以上の割合</span></div>
          </div>
          <div class="metric-card">
            <div class="metric-card-top"><span>お礼クーポン状況</span></div>
            <div class="metric-card-val"><span id="b07-kpi-coupon">—</span></div>
            <div class="metric-card-footer"><span id="b07-kpi-coupon-sub">未設定</span></div>
          </div>
        </div>

        <div id="b07-zero-responses" class="detail-card manage-empty-card" hidden>
          <h2>まだ回答が届いていません</h2>
          <p id="b07-zero-desc">店内のテーブルやレジ横にQRコードを掲示すると、お客様の回答がリアルタイムに集計されます。</p>
          <div class="manage-empty-actions">
            <a id="b07-zero-qr-link" class="btn-primary" href="${pageContext.request.contextPath}/jp/machiriku/servlet/survey/SurveyQr.action">店内掲示用QRを開く</a>
            <a id="b07-zero-answer-link" class="btn-secondary" href="${pageContext.request.contextPath}/jp/machiriku/servlet/survey/SurveyAnswer.action" hidden>住民視点で回答を試す</a>
          </div>
        </div>

        <div id="b07-charts-area" class="shadcn-dashboard" hidden>
          <div class="analytics-two-col">
            <section class="detail-card" aria-labelledby="b07-dist-heading">
              <h2 id="b07-dist-heading" class="detail-card-title">Q1. 総合満足度 5段階分布</h2>
              <div id="b07-rating-dist" class="b07-dist-list"></div>
            </section>

            <section class="detail-card" aria-labelledby="b07-demo-heading">
              <h2 id="b07-demo-heading" class="detail-card-title">回答者の属性構成（匿名スナップショット）</h2>
              <div id="b07-demo-summary" class="b07-demo-summary"></div>
            </section>
          </div>

          <section class="detail-card" aria-labelledby="b07-questions-heading">
            <h2 id="b07-questions-heading" class="detail-card-title">設問別集計（選択式内訳・自由記述一覧）</h2>
            <div id="b07-questions-results" class="b07-questions-results"></div>
          </section>

          <section class="detail-card" aria-labelledby="b07-cross-heading">
            <div class="matching-section-head">
              <div>
                <h2 id="b07-cross-heading" class="detail-card-title">属性別クロス集計</h2>
                <p class="form-hint-text">回答時に記録した年代・性別・居住市区町村ごとの回答数と平均満足度を比較します。</p>
              </div>
            </div>

            <div id="b07-cross-tabs" class="matching-tabs-scroller" role="tablist" aria-label="クロス集計軸の切替">
              <button type="button" role="tab" id="b07-axis-age" class="matching-tab-btn" data-b07-axis="age" aria-selected="true" aria-controls="b07-cross-panel" tabindex="0">年代別</button>
              <button type="button" role="tab" id="b07-axis-gender" class="matching-tab-btn" data-b07-axis="gender" aria-selected="false" aria-controls="b07-cross-panel" tabindex="-1">性別別</button>
              <button type="button" role="tab" id="b07-axis-municipality" class="matching-tab-btn" data-b07-axis="municipality" aria-selected="false" aria-controls="b07-cross-panel" tabindex="-1">居住市区町村別</button>
            </div>

            <div id="b07-cross-panel" role="tabpanel" aria-labelledby="b07-axis-age">
              <div tabindex="0" role="region" aria-labelledby="b07-cross-caption" class="data-table-wrapper b07-table-region">
                <table class="shadcn-table b07-cross-table">
                  <caption id="b07-cross-caption" class="b07-table-caption">年代別の来店アンケート回答数・平均満足度・構成比</caption>
                  <thead>
                    <tr>
                      <th scope="col" id="b07-cross-col-label">年代</th>
                      <th scope="col">回答数</th>
                      <th scope="col">構成比</th>
                      <th scope="col">平均満足度</th>
                      <th scope="col">高評価率（★4以上）</th>
                    </tr>
                  </thead>
                  <tbody id="b07-cross-tbody"></tbody>
                </table>
              </div>
            </div>
          </section>
        </div>
      </div>
    </section>

<jsp:include page="/WEB-INF/views/common/portal_footer.jsp">
  <jsp:param name="pageScreenId" value="s27" />
  <jsp:param name="assetVersion" value="20261212_survey_v15" />
</jsp:include>
