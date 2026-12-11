<%@ page language="java" contentType="text/html; charset=UTF-8" pageEncoding="UTF-8"%>
<jsp:include page="/WEB-INF/views/common/portal_header.jsp">
  <jsp:param name="title" value="来店アンケート管理 | マチリク" />
  <jsp:param name="description" value="店舗で回答してもらう来店アンケートの作成、公開状態管理、QR掲示、集計結果を確認します。" />
  <jsp:param name="pageScreenId" value="s22" />
  <jsp:param name="assetVersion" value="20261212_survey_v2" />
</jsp:include>

    <section id="b04-section" class="screen-view b04-view" data-screen="B04">
      <div class="page-header-banner" data-screen="B04">
        <nav class="breadcrumb-trail" aria-label="現在の位置">
          <a href="${pageContext.request.contextPath}/index.jsp#s01">ホーム</a>
          <span aria-hidden="true">/</span>
          <span aria-current="page">来店アンケート管理</span>
        </nav>
        <div class="page-title-row">
          <h1 class="page-title">来店アンケート管理</h1>
          <span class="badge-status status-reviewing">出店事業主</span>
        </div>
        <p class="page-description">店舗の来店後アンケートを作成・公開し、店内掲示用QRの発行やお客様の満足度・集計結果を一元管理します。</p>
      </div>

      <div id="b04-role-notice" class="role-switch-notice" hidden>
        <span data-role-notice-text></span>
        <button type="button" id="b04-role-switch-btn" class="btn-primary btn-sm">出店事業主に切り替える</button>
      </div>

      <div class="metrics-kpi-grid matching-kpi-grid" aria-label="来店アンケートの全体指標">
        <div class="metric-card">
          <div class="metric-card-top"><span>管理アンケート数</span></div>
          <div class="metric-card-val"><span id="b04-kpi-total">0</span> <span class="kpi-unit">件</span></div>
          <div class="metric-card-footer"><span>作成済みアンケート合計</span></div>
        </div>
        <div class="metric-card">
          <div class="metric-card-top"><span>公開中アンケート</span></div>
          <div class="metric-card-val"><span id="b04-kpi-open">0</span> <span class="kpi-unit">件</span></div>
          <div class="metric-card-footer"><span>店頭QRで回答受付中</span></div>
        </div>
        <div class="metric-card">
          <div class="metric-card-top"><span>累計回答数</span></div>
          <div class="metric-card-val"><span id="b04-kpi-responses">0</span> <span class="kpi-unit">件</span></div>
          <div class="metric-card-footer"><span>1アカウント1回答集計</span></div>
        </div>
        <div class="metric-card">
          <div class="metric-card-top"><span>平均総合満足度</span></div>
          <div class="metric-card-val"><span id="b04-kpi-rating">—</span> <span class="kpi-unit">/ 5.0</span></div>
          <div class="metric-card-footer"><span>全公開店舗の加重平均</span></div>
        </div>
      </div>

      <div class="manage-toolbar b04-top-bar">
        <div id="b04-status-tabs" class="matching-tabs-scroller" role="tablist" aria-label="公開状態で絞り込み">
          <button type="button" role="tab" id="b04-tab-all" class="matching-tab-btn" data-b04-status="ALL" aria-selected="true" aria-controls="b04-list-panel" tabindex="0">
            すべて（<span id="b04-count-all">0</span>）
          </button>
          <button type="button" role="tab" id="b04-tab-open" class="matching-tab-btn" data-b04-status="OPEN" aria-selected="false" aria-controls="b04-list-panel" tabindex="-1">
            公開中（<span id="b04-count-open">0</span>）
          </button>
          <button type="button" role="tab" id="b04-tab-draft" class="matching-tab-btn" data-b04-status="DRAFT" aria-selected="false" aria-controls="b04-list-panel" tabindex="-1">
            下書き（<span id="b04-count-draft">0</span>）
          </button>
          <button type="button" role="tab" id="b04-tab-closed" class="matching-tab-btn" data-b04-status="CLOSED" aria-selected="false" aria-controls="b04-list-panel" tabindex="-1">
            受付終了（<span id="b04-count-closed">0</span>）
          </button>
        </div>
        <a id="b04-create-btn" class="btn-primary" href="${pageContext.request.contextPath}/jp/machiriku/servlet/survey/SurveyAdd.action">＋ 新しいアンケートを作成</a>
      </div>

      <search class="apply-list-toolbar matching-search-bar" aria-label="アンケートを絞り込み">
        <div class="apply-filters-group">
          <select id="b04-store-filter" class="form-select" aria-label="対象店舗で絞り込み">
            <option value="ALL">すべての店舗</option>
          </select>
          <input id="b04-keyword-filter" type="search" class="form-control matching-search-input" aria-label="アンケート名・店舗名で検索" placeholder="アンケート名・店舗名で検索" autocorrect="off" autocapitalize="none" spellcheck="false">
        </div>
        <div class="apply-count-badge">表示件数: <strong id="b04-visible-count">0</strong> 件</div>
      </search>

      <div id="b04-list-panel" role="tabpanel" aria-labelledby="b04-tab-all">
        <div id="b04-empty-state" class="detail-card manage-empty-card" hidden>
          <h2 id="b04-empty-title">来店アンケートはまだありません</h2>
          <p id="b04-empty-desc">業種別テンプレートを選んで、お店の来店後アンケートをすぐに作成できます。公開後は店内掲示用QRコードを発行できます。</p>
          <div class="manage-empty-actions">
            <a class="btn-primary" href="${pageContext.request.contextPath}/jp/machiriku/servlet/survey/SurveyAdd.action">＋ 新しいアンケートを作成する</a>
            <a class="btn-secondary" href="${pageContext.request.contextPath}/matching/opening-plan.jsp">出店計画の作成・公開へ</a>
          </div>
        </div>

        <div id="b04-survey-list" class="apply-cards-stack"></div>
      </div>
    </section>

<jsp:include page="/WEB-INF/views/common/portal_footer.jsp">
  <jsp:param name="pageScreenId" value="s22" />
  <jsp:param name="assetVersion" value="20261212_survey_v2" />
</jsp:include>
