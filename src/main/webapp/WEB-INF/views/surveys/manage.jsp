<%@ page language="java" contentType="text/html; charset=UTF-8" pageEncoding="UTF-8"%>
<jsp:include page="/WEB-INF/views/common/portal_header.jsp">
  <jsp:param name="title" value="来店アンケート管理 | マチリク" />
  <jsp:param name="description" value="店舗で回答してもらう来店アンケートの作成、公開状態管理、QR掲示、集計結果を確認します。" />
  <jsp:param name="pageScreenId" value="s22" />
  <jsp:param name="assetVersion" value="20261212_survey_v19" />
</jsp:include>

    <section id="b04-section" class="screen-view b04-view" data-screen="B04">
      <nav class="b04-breadcrumb" aria-label="現在の位置">
        <a href="${pageContext.request.contextPath}/index.jsp#s01">ホーム</a>
        <span aria-hidden="true">/</span>
        <span aria-current="page">来店アンケート管理</span>
      </nav>

      <div class="b04-page-head">
        <div class="b04-page-head-text">
          <h1 class="b04-page-title">来店アンケート管理</h1>
        </div>
        <a id="b04-create-btn" class="b04-btn b04-btn-primary" href="${pageContext.request.contextPath}/jp/machiriku/servlet/survey/SurveyAdd.action">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          新しいアンケートを作成
        </a>
      </div>

      <div id="b04-role-notice" class="role-switch-notice" hidden>
        <span data-role-notice-text></span>
        <button type="button" id="b04-role-switch-btn" class="btn-primary btn-sm">出店事業主に切り替える</button>
      </div>

      <section class="b04-kpi-grid" aria-label="来店アンケートの全体指標">
        <div class="b04-kpi-card">
          <div class="b04-kpi-label"><span>管理アンケート数</span></div>
          <div class="b04-kpi-value-row">
            <span id="b04-kpi-total" class="b04-kpi-num">0</span>
            <span class="b04-kpi-unit">件</span>
          </div>
        </div>

        <div class="b04-kpi-card">
          <div class="b04-kpi-label">
            <span>公開中アンケート</span>
            <span id="b04-kpi-live-pill" class="b04-kpi-live-dot" hidden>受付中</span>
          </div>
          <div class="b04-kpi-value-row">
            <span id="b04-kpi-open" class="b04-kpi-num">0</span>
            <span class="b04-kpi-unit">件</span>
          </div>
        </div>

        <div class="b04-kpi-card">
          <div class="b04-kpi-label"><span>累計回答数</span></div>
          <div class="b04-kpi-value-row">
            <span id="b04-kpi-responses" class="b04-kpi-num">0</span>
            <span class="b04-kpi-unit">件</span>
          </div>
        </div>

        <div class="b04-kpi-card">
          <div class="b04-kpi-label"><span>平均総合満足度</span></div>
          <div class="b04-kpi-value-row">
            <svg class="b04-kpi-star-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.4l2.92 5.92 6.53.95-4.72 4.6 1.11 6.5L12 17.3l-5.84 3.07 1.11-6.5-4.72-4.6 6.53-.95L12 2.4z"/></svg>
            <span id="b04-kpi-rating" class="b04-kpi-num">—</span>
            <span class="b04-kpi-unit">/ 5.0</span>
          </div>
        </div>
      </section>

      <search class="b04-toolbar-panel" aria-label="アンケートの絞り込み">
        <div class="b04-toolbar-row">
          <div id="b04-status-tabs" class="b04-status-tabs" role="tablist" aria-label="公開状態で絞り込み">
            <button type="button" role="tab" id="b04-tab-all" class="b04-tab-btn" data-b04-status="ALL" aria-selected="true" aria-controls="b04-list-panel" tabindex="0">
              すべて <span id="b04-count-all" class="b04-tab-count">0</span>
            </button>
            <button type="button" role="tab" id="b04-tab-open" class="b04-tab-btn" data-b04-status="OPEN" aria-selected="false" aria-controls="b04-list-panel" tabindex="-1">
              公開中 <span id="b04-count-open" class="b04-tab-count">0</span>
            </button>
            <button type="button" role="tab" id="b04-tab-draft" class="b04-tab-btn" data-b04-status="DRAFT" aria-selected="false" aria-controls="b04-list-panel" tabindex="-1">
              下書き <span id="b04-count-draft" class="b04-tab-count">0</span>
            </button>
            <button type="button" role="tab" id="b04-tab-closed" class="b04-tab-btn" data-b04-status="CLOSED" aria-selected="false" aria-controls="b04-list-panel" tabindex="-1">
              受付終了 <span id="b04-count-closed" class="b04-tab-count">0</span>
            </button>
          </div>

          <div class="b04-result-meta">
            <span>表示中 <strong id="b04-visible-count">0</strong> 件</span>
          </div>
        </div>

        <div class="b04-filter-controls">
          <div class="b04-search-field">
            <svg class="b04-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input id="b04-keyword-filter" type="search" class="b04-form-input b04-search-input" placeholder="アンケート名・店舗名で検索" aria-label="アンケート名・店舗名で検索" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false">
            <button type="button" id="b04-keyword-clear" class="b04-search-clear" aria-label="検索をクリア" hidden>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          </div>

          <div class="b04-select-wrap">
            <select id="b04-store-filter" class="b04-form-select" aria-label="対象店舗で絞り込み">
              <option value="ALL">すべての店舗</option>
            </select>
          </div>

          <div class="b04-sort-wrap">
            <label for="b04-sort-select" class="b04-sort-label">並び替え</label>
            <select id="b04-sort-select" class="b04-form-select">
              <option value="status_priority">公開中を優先</option>
              <option value="updated_desc">更新が新しい順</option>
              <option value="responses_desc">回答数が多い順</option>
            </select>
          </div>
        </div>
      </search>

      <div id="b04-list-panel" role="tabpanel" aria-labelledby="b04-tab-all">
        <div id="b04-empty-state" class="b04-empty-card" hidden>
          <div class="b04-empty-icon" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="9" y1="15" x2="15" y2="15"/></svg>
          </div>
          <h2 id="b04-empty-title" class="b04-empty-title">条件に一致するアンケートはありません</h2>
          <p id="b04-empty-desc" class="b04-empty-desc">状態タブや検索条件を変更するか、新しいアンケートを作成してください。</p>
          <div class="b04-empty-actions">
            <button type="button" id="b04-reset-filters-btn" class="b04-btn b04-btn-secondary b04-btn-sm">絞り込みをリセット</button>
            <a id="b04-empty-create-btn" class="b04-btn b04-btn-primary b04-btn-sm" href="${pageContext.request.contextPath}/jp/machiriku/servlet/survey/SurveyAdd.action">＋ 新しいアンケートを作成</a>
          </div>
        </div>

        <div id="b04-survey-list" class="b04-survey-list"></div>
      </div>
    </section>

<jsp:include page="/WEB-INF/views/common/portal_footer.jsp">
  <jsp:param name="pageScreenId" value="s22" />
  <jsp:param name="assetVersion" value="20261212_survey_v19" />
</jsp:include>
