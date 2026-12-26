<%@ page language="java" contentType="text/html; charset=UTF-8" pageEncoding="UTF-8"%>
<jsp:include page="/WEB-INF/views/common/portal_header.jsp">
  <jsp:param name="title" value="クーポン管理 | マチリク" />
  <jsp:param name="description" value="発行済みクーポンの配布状況・利用状況の確認、住民側プレビュー、配布の停止・再開を管理します。" />
  <jsp:param name="pageScreenId" value="s28" />
  <jsp:param name="assetVersion" value="20261226_support_s21_mvc_v1" />
</jsp:include>

    <section id="s28-section" class="screen-view s28-view" data-screen="S28">
      <div class="s28-shell">
        <nav class="s28-breadcrumb" aria-label="パンくずリスト">
          <a class="s28-breadcrumb-link" href="${pageContext.request.contextPath}/index.jsp#s01">ホーム</a>
          <span class="s28-breadcrumb-sep" aria-hidden="true">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
          </span>
          <span class="s28-breadcrumb-current" aria-current="page">クーポン管理</span>
        </nav>

        <div class="s28-page-head">
          <h1 class="s28-page-title">クーポンの管理</h1>
          <a class="s28-btn-primary" href="${pageContext.request.contextPath}/jp/machiriku/servlet/coupon/CouponAdd.action" id="s28-create-coupon-btn">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            新しいクーポンをつくる
          </a>
        </div>

        <div id="s28-role-notice" class="role-switch-notice" hidden>
          <span data-role-notice-text></span>
          <button type="button" id="s28-role-switch-btn" class="btn-primary btn-sm">出店事業主に切り替える</button>
        </div>

        <section class="s28-kpi-grid" aria-label="クーポンの全体指標">
          <div class="s28-kpi-card">
            <div class="s28-kpi-label">
              <span>配布中クーポン</span>
              <span class="s28-kpi-live-pill" id="s28-kpi-live-pill" hidden><span class="s28-kpi-live-dot" aria-hidden="true"></span>稼働中</span>
            </div>
            <div class="s28-kpi-value-row">
              <span class="s28-kpi-num" id="s28-kpi-active">0</span>
              <span class="s28-kpi-unit">件</span>
            </div>
          </div>

          <div class="s28-kpi-card">
            <div class="s28-kpi-label"><span>管理クーポン総数</span></div>
            <div class="s28-kpi-value-row">
              <span class="s28-kpi-num" id="s28-kpi-total">0</span>
              <span class="s28-kpi-unit">件</span>
            </div>
          </div>

          <div class="s28-kpi-card">
            <div class="s28-kpi-label"><span>累計利用数</span></div>
            <div class="s28-kpi-value-row">
              <span class="s28-kpi-num" id="s28-kpi-used">0</span>
              <span class="s28-kpi-unit">回</span>
            </div>
          </div>

          <div class="s28-kpi-card">
            <div class="s28-kpi-label"><span>アンケートお礼連携</span></div>
            <div class="s28-kpi-value-row">
              <span class="s28-kpi-num" id="s28-kpi-survey">0</span>
              <span class="s28-kpi-unit">件</span>
            </div>
          </div>
        </section>

        <search class="s28-toolbar-panel" id="s28-toolbar-panel" aria-label="クーポンの絞り込み">
          <div class="s28-toolbar-top">
            <div class="s28-status-tabs" role="group" aria-label="状態で絞り込み">
              <button type="button" class="s28-tab-btn is-active" aria-pressed="true" data-s28-status="ALL">
                すべて <span class="s28-tab-count" id="s28-count-all">0</span>
              </button>
              <button type="button" class="s28-tab-btn" aria-pressed="false" data-s28-status="ACTIVE">
                配布中 <span class="s28-tab-count" id="s28-count-active">0</span>
              </button>
              <button type="button" class="s28-tab-btn" aria-pressed="false" data-s28-status="PAUSED">
                停止中 <span class="s28-tab-count" id="s28-count-paused">0</span>
              </button>
              <button type="button" class="s28-tab-btn" aria-pressed="false" data-s28-status="ENDED">
                終了 <span class="s28-tab-count" id="s28-count-ended">0</span>
              </button>
            </div>
            <div class="s28-result-meta">表示中 <strong id="s28-visible-count">0</strong> 件</div>
          </div>

          <div class="s28-filter-row">
            <div class="s28-search-field">
              <span class="s28-search-icon" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
              </span>
              <input type="search" id="s28-keyword-input" class="s28-search-input" placeholder="クーポン名・店舗名・コードで検索" aria-label="クーポン名・店舗名・コードで検索" autocomplete="off">
              <button type="button" id="s28-keyword-clear" class="s28-search-clear" aria-label="検索をクリア" hidden>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>

            <div class="s28-select-wrap">
              <select id="s28-store-filter" class="s28-select-control" aria-label="店舗で絞り込み">
                <option value="ALL">すべての店舗</option>
              </select>
              <span class="s28-select-chevron" aria-hidden="true">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
              </span>
            </div>
          </div>
        </search>

        <div class="s28-table-card" id="s28-table-card" tabindex="0" role="region" aria-label="クーポン一覧">
          <table class="s28-coupon-table">
            <thead>
              <tr>
                <th scope="col">クーポン名・店舗</th>
                <th scope="col">特典内容</th>
                <th scope="col">配布対象</th>
                <th scope="col">利用状況（利用先着）</th>
                <th scope="col">有効期限</th>
                <th scope="col">状態</th>
                <th scope="col" class="s28-th-actions">操作</th>
              </tr>
            </thead>
            <tbody id="s28-coupon-tbody"></tbody>
          </table>
        </div>

        <div class="s28-mobile-list" id="s28-mobile-list"></div>

        <div class="s28-empty-state" id="s28-empty-filter" hidden>
          <p class="s28-empty-title">条件に一致するクーポンがありません</p>
          <p class="s28-empty-desc">絞り込み条件を解除するか、新しいクーポンを作成してください。</p>
          <button type="button" class="s28-btn-secondary" id="s28-clear-filters-btn">絞り込みをリセット</button>
        </div>

        <div class="s28-empty-state" id="s28-empty-all" hidden>
          <p class="s28-empty-title">クーポンはまだありません</p>
          <p class="s28-empty-desc">対象店舗と特典の内容を選んで、最初のクーポンを作成しましょう。</p>
          <a class="s28-btn-primary" href="${pageContext.request.contextPath}/jp/machiriku/servlet/coupon/CouponAdd.action">新しいクーポンをつくる</a>
        </div>
      </div>

      <dialog class="s28-dialog" id="s28-detail-modal" closedby="any" aria-labelledby="s28-detail-modal-title">
        <div class="s28-modal-panel">
          <div class="s28-modal-head">
            <h2 class="s28-modal-title" id="s28-detail-modal-title">クーポン詳細・住民側プレビュー</h2>
            <button type="button" class="s28-modal-close" id="s28-detail-close-btn" aria-label="閉じる" autofocus>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          </div>

          <div class="s28-ticket">
            <div class="s28-ticket-top">
              <div class="s28-ticket-store" id="s28-dt-store"></div>
              <div class="s28-ticket-benefit" id="s28-dt-benefit"></div>
            </div>
            <div class="s28-ticket-divider" aria-hidden="true"><div class="s28-ticket-dash"></div></div>
            <div class="s28-ticket-body">
              <p class="s28-ticket-title" id="s28-dt-title"></p>
              <div class="s28-ticket-meta">
                <div class="s28-ticket-meta-row">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                  <span id="s28-dt-expire"></span>
                </div>
                <div class="s28-ticket-limit-note" id="s28-dt-limit-row">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                  <span id="s28-dt-limit"></span>
                </div>
                <div class="s28-ticket-cond-list" id="s28-dt-cond-tags"></div>
                <div class="s28-ticket-cond-note" id="s28-dt-cond-note" hidden></div>
              </div>
            </div>
          </div>

          <dl class="s28-detail-list" id="s28-dt-info-list"></dl>

          <div class="s28-modal-footer" id="s28-dt-modal-footer"></div>
        </div>
      </dialog>

      <dialog class="s28-dialog s28-dialog-sm" id="s28-confirm-modal" closedby="any" aria-labelledby="s28-confirm-modal-title">
        <div class="s28-modal-panel">
          <div class="s28-modal-head">
            <h2 class="s28-modal-title" id="s28-confirm-modal-title">このクーポンの配布を停止しますか？</h2>
            <button type="button" class="s28-modal-close" id="s28-confirm-close-btn" aria-label="閉じる">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          </div>
          <p class="s28-confirm-desc" id="s28-confirm-desc"></p>
          <form method="dialog" class="s28-modal-footer">
            <button type="submit" value="cancel" class="s28-btn-secondary" id="s28-confirm-cancel-btn" autofocus>キャンセル</button>
            <button type="submit" value="confirm" class="s28-btn-primary" id="s28-confirm-ok-btn">配布を停止する</button>
          </form>
        </div>
      </dialog>
    </section>

<jsp:include page="/WEB-INF/views/common/portal_footer.jsp">
  <jsp:param name="pageScreenId" value="s28" />
  <jsp:param name="assetVersion" value="20261226_support_s21_mvc_v1" />
</jsp:include>
