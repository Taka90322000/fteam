<%@ page language="java" contentType="text/html; charset=UTF-8" pageEncoding="UTF-8"%>
<jsp:include page="/WEB-INF/views/common/portal_header.jsp">
  <jsp:param name="title" value="来店アンケート集計 | マチリク" />
  <jsp:param name="description" value="店舗アンケートの回答数、平均満足度、設問別内訳、属性別クロス集計、お客様の自由記述コメントを確認します。" />
  <jsp:param name="pageScreenId" value="s27" />
  <jsp:param name="assetVersion" value="20261226_support_s21_mvc_v1" />
</jsp:include>

    <section id="b07-section" class="screen-view b07-view" data-screen="B07">
      <!-- Print-Only Report Header -->
      <div class="b07-print-header" id="b07-print-header">
        <h1 class="b07-print-title" id="b07-print-title">来店アンケート集計レポート</h1>
        <div class="b07-print-meta b07-tnum" id="b07-print-meta"></div>
      </div>

      <!-- Breadcrumb -->
      <nav class="b07-breadcrumb b07-no-print" aria-label="現在の位置">
        <a href="${pageContext.request.contextPath}/index.jsp#s01">ホーム</a>
        <span aria-hidden="true">/</span>
        <a href="${pageContext.request.contextPath}/jp/machiriku/servlet/survey/SurveyManage.action">来店アンケート管理</a>
        <span aria-hidden="true">/</span>
        <span class="b07-breadcrumb-current" aria-current="page">来店アンケート集計</span>
      </nav>

      <!-- Layer A: Page Header & Export/Navigation -->
      <header class="b07-page-header b07-no-print">
        <div class="b07-page-title-wrap">
          <div class="b07-page-title-row">
            <h1 class="b07-page-title">来店アンケート集計ダッシュボード</h1>
            <span class="b07-owner-badge">出店事業主</span>
          </div>
          <p class="b07-page-lead">お客様の満足度・改善要望・客層傾向をひと目で把握し、次のお店づくりに活かせます。</p>
        </div>
        <div class="b07-page-header-actions">
          <button type="button" id="b07-export-csv-btn" class="b07-btn b07-btn-secondary">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
            CSV出力
          </button>
          <button type="button" id="b07-print-report-btn" class="b07-btn b07-btn-secondary">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>
            印刷・PDF保存
          </button>
          <span class="b07-header-divider" aria-hidden="true"></span>
          <a id="b07-link-manage" class="b07-btn b07-btn-ghost" href="${pageContext.request.contextPath}/jp/machiriku/servlet/survey/SurveyManage.action">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>
            管理一覧へ
          </a>
        </div>
      </header>

      <div id="b07-role-notice" class="role-switch-notice b07-no-print" hidden>
        <span data-role-notice-text></span>
        <button type="button" id="b07-role-switch-btn" class="btn-primary btn-sm">出店事業主に切り替える</button>
      </div>

      <div id="b07-no-surveys" class="b07-zero-state b07-no-print" hidden>
        <div class="b07-zero-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/></svg>
        </div>
        <h2 class="b07-zero-title">集計できるアンケートがまだありません</h2>
        <p class="b07-zero-desc">まずは来店アンケートを作成・公開し、店舗にQRコードを掲示してお客様の声を集めましょう。</p>
        <div class="b07-zero-actions">
          <a class="b07-btn b07-btn-primary" href="${pageContext.request.contextPath}/jp/machiriku/servlet/survey/SurveyAdd.action">＋ 新しいアンケートを作成</a>
          <a class="b07-btn b07-btn-secondary" href="${pageContext.request.contextPath}/jp/machiriku/servlet/survey/SurveyManage.action">管理一覧へ戻る</a>
        </div>
      </div>

      <div id="b07-dashboard" hidden>
        <!-- Layer B: Survey Selector & Operational Controls -->
        <section class="b07-selector-card b07-no-print" aria-label="表示アンケートの選択と操作">
          <div class="b07-selector-top">
            <div class="b07-selector-left">
              <label for="b07-survey-select" class="b07-selector-label">表示中のアンケート</label>
              <select id="b07-survey-select" class="b07-survey-select"></select>
              <span id="b07-status-badge" class="b07-status-badge is-open">
                <span class="b07-status-dot" aria-hidden="true"></span>
                <span id="b07-status-text">公開中</span>
              </span>
            </div>
            <div class="b07-selector-actions">
              <a id="b07-link-qr" class="b07-btn b07-btn-secondary" href="${pageContext.request.contextPath}/jp/machiriku/servlet/survey/SurveyQr.action">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3z"/><path d="M20 14v3h-3"/><path d="M14 20h7"/></svg>
                QRコード表示
              </a>
              <div id="b07-more-wrap" class="b07-more-wrap" hidden>
                <span class="b07-actions-divider" aria-hidden="true"></span>
                <button
                  type="button"
                  id="b07-more-btn"
                  class="b07-btn b07-btn-icon"
                  popovertarget="b07-more-menu"
                  aria-expanded="false"
                  aria-label="その他の操作"
                  title="その他の操作"
                >
                  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="19" cy="12" r="1.9"/></svg>
                </button>
                <div id="b07-more-menu" class="b07-more-menu" popover="auto">
                  <button type="button" id="b07-close-survey-btn" class="b07-more-item is-danger">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><line x1="9" y1="9" x2="15" y2="15"/><line x1="15" y1="9" x2="9" y2="15"/></svg>
                    <span>受付を終了する</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
          <div class="b07-selector-meta b07-tnum" id="b07-period-note"></div>
        </section>

        <!-- Zero-Response / Draft Empty State -->
        <section id="b07-zero-responses" class="b07-zero-state" hidden>
          <div class="b07-zero-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/></svg>
          </div>
          <h2 id="b07-zero-title" class="b07-zero-title" tabindex="-1">まだ回答が届いていません</h2>
          <p id="b07-zero-desc" class="b07-zero-desc">テーブルやレジ横にQRコードを掲示すると、お客様の回答がリアルタイムに集計されます。</p>
          <div class="b07-zero-actions">
            <a id="b07-zero-qr-link" class="b07-btn b07-btn-primary" href="${pageContext.request.contextPath}/jp/machiriku/servlet/survey/SurveyQr.action">店内掲示用QRを開く</a>
            <a id="b07-zero-answer-link" class="b07-btn b07-btn-secondary" href="${pageContext.request.contextPath}/jp/machiriku/servlet/survey/SurveyAnswer.action" hidden>住民視点で回答を試す</a>
          </div>
        </section>

        <!-- Active Dashboard Body -->
        <div id="b07-charts-area" hidden>
          <!-- L1: Executive Insight Banner -->
          <section class="b07-insight-banner" id="b07-insight-banner" aria-label="集計サマリー">
            <div class="b07-insight-lines" id="b07-insight-lines"></div>
            <div class="b07-insight-right" id="b07-insight-right"></div>
          </section>

          <!-- L1: 4 KPI Cards with Micro-Visualizations -->
          <section class="b07-kpi-section" aria-label="主要指標">
            <div class="b07-kpi-grid">
              <!-- KPI 1: Total Responses -->
              <article class="b07-kpi-card" id="b07-kpi-card-count">
                <div class="b07-kpi-head">
                  <span class="b07-kpi-label">回答総数</span>
                </div>
                <div class="b07-kpi-main">
                  <div class="b07-kpi-main-col">
                    <div class="b07-kpi-val-row">
                      <span id="b07-kpi-count" class="b07-kpi-num b07-tnum">0</span>
                      <span class="b07-kpi-unit">件</span>
                    </div>
                    <div class="b07-kpi-bar-track" aria-hidden="true">
                      <div id="b07-kpi-count-bar" class="b07-kpi-bar-fill is-confidence-aware" style="width: 0%;"></div>
                    </div>
                  </div>
                </div>
                <div id="b07-kpi-store" class="b07-kpi-sub b07-tnum"></div>
              </article>

              <!-- KPI 2: Average Rating -->
              <article class="b07-kpi-card" id="b07-kpi-card-avg">
                <div class="b07-kpi-head">
                  <span class="b07-kpi-label">平均総合満足度</span>
                  <span class="b07-kpi-profile-pill" title="共通の5段階満足度の平均は事業主プロフィールに反映され、物件オーナーも閲覧できます">プロフィール反映</span>
                </div>
                <div class="b07-kpi-main">
                  <div class="b07-kpi-main-col">
                    <div class="b07-kpi-val-row">
                      <span id="b07-kpi-avg" class="b07-kpi-num b07-tnum">—</span>
                      <span class="b07-kpi-unit">/ 5.0</span>
                    </div>
                    <div class="b07-star-meter" id="b07-kpi-star-meter"></div>
                  </div>
                </div>
                <div id="b07-kpi-avg-sub" class="b07-kpi-sub b07-tnum"></div>
              </article>

              <!-- KPI 3: Positive Rate -->
              <article class="b07-kpi-card" id="b07-kpi-card-pos">
                <div class="b07-kpi-head">
                  <span class="b07-kpi-label">高評価率（★4・★5）</span>
                </div>
                <div class="b07-kpi-main">
                  <div class="b07-kpi-val-row">
                    <span id="b07-kpi-positive" class="b07-kpi-num b07-tnum">—</span>
                    <span id="b07-kpi-positive-unit" class="b07-kpi-unit">%</span>
                  </div>
                  <svg class="b07-kpi-ring" id="b07-kpi-pos-ring" viewBox="0 0 44 44" aria-hidden="true" style="--pct: 0;">
                    <circle class="b07-kpi-ring-track" cx="22" cy="22" r="18" />
                    <circle class="b07-kpi-ring-fill" cx="22" cy="22" r="18" />
                  </svg>
                </div>
                <div id="b07-kpi-positive-sub" class="b07-kpi-sub b07-tnum"></div>
              </article>

              <!-- KPI 4: Coupon Usage -->
              <article class="b07-kpi-card" id="b07-kpi-card-coupon">
                <div class="b07-kpi-head">
                  <span class="b07-kpi-label">お礼クーポン利用率</span>
                </div>
                <div class="b07-kpi-main">
                  <div class="b07-kpi-main-col">
                    <div class="b07-kpi-val-row">
                      <span id="b07-kpi-coupon" class="b07-kpi-num b07-tnum">—</span>
                      <span id="b07-kpi-coupon-unit" class="b07-kpi-unit" hidden>%</span>
                    </div>
                    <div id="b07-kpi-coupon-viz" aria-hidden="true"></div>
                  </div>
                </div>
                <div id="b07-kpi-coupon-sub" class="b07-kpi-sub b07-tnum"></div>
              </article>
            </div>
            <p id="b07-kpi-confidence-note" class="b07-kpi-confidence-note" hidden>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
              回答数が10件未満のため、割合（%）は参考値として表示しています。
            </p>
          </section>

          <!-- L2: Q1 Distribution & Respondent Demographics -->
          <div class="b07-two-col">
            <section class="b07-panel" aria-labelledby="b07-dist-heading">
              <div class="b07-panel-head">
                <div>
                  <h2 class="b07-panel-title" id="b07-dist-heading">Q1. 総合満足度 5段階分布</h2>
                  <p class="b07-panel-sub">全回答の5段階評価の内訳（★5〜★1）</p>
                </div>
              </div>
              <div class="b07-q1-layout">
                <div class="b07-q1-hero">
                  <div id="b07-q1-hero-score" class="b07-q1-hero-score b07-tnum">—</div>
                  <div id="b07-q1-hero-stars" class="b07-star-meter"></div>
                  <div id="b07-q1-hero-meta" class="b07-q1-hero-meta b07-tnum"></div>
                </div>
                <div id="b07-rating-dist" class="b07-q1-dist-list"></div>
              </div>
              <p class="b07-q1-profile-note">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
                <span>共通の5段階満足度の平均・回答件数は<strong>事業主プロフィールに自動反映</strong>され、出店応募時に物件オーナーからも顧客評価として閲覧されます。</span>
              </p>
            </section>

            <section class="b07-panel" aria-labelledby="b07-demo-heading">
              <div class="b07-panel-head">
                <div>
                  <h2 class="b07-panel-title" id="b07-demo-heading">回答者の属性</h2>
                  <p class="b07-panel-sub">回答時の匿名データ（未回答は区別して集計）</p>
                </div>
              </div>
              <div id="b07-demo-summary" class="b07-demo-groups"></div>
            </section>
          </div>

          <!-- L2: Choice Question Breakdown -->
          <section id="b07-choice-panel" class="b07-panel" aria-labelledby="b07-choices-heading">
            <div class="b07-panel-head">
              <div>
                <h2 class="b07-panel-title" id="b07-choices-heading">設問別集計（選択式）</h2>
                <p class="b07-panel-sub">来店目的・評価されている強み・今後の要望を比較できます</p>
              </div>
              <div class="b07-seg-control b07-no-print" role="group" aria-label="選択肢の並び順" id="b07-choice-sort-group">
                <button type="button" class="b07-seg-btn is-active" data-b07-choice-sort="count" aria-pressed="true">回答が多い順</button>
                <button type="button" class="b07-seg-btn" data-b07-choice-sort="order" aria-pressed="false">設問順</button>
              </div>
            </div>
            <div id="b07-questions-results" class="b07-choice-grid"></div>
          </section>

          <!-- L2: Voice of Customer (Free-Text) -->
          <section id="b07-voc-panel" class="b07-panel b07-voc-panel" aria-labelledby="b07-voc-heading">
            <div class="b07-panel-head">
              <div>
                <h2 class="b07-panel-title" id="b07-voc-heading">お客様の声（自由記述）</h2>
                <p class="b07-panel-sub" id="b07-voc-sub">店舗のみに届くご感想・ご要望（一般非公開）</p>
              </div>
            </div>

            <search class="b07-voc-toolbar b07-no-print" id="b07-voc-toolbar" aria-label="お客様の声の絞り込み">
              <div class="b07-voc-toolbar-left">
                <div class="b07-seg-control" role="group" aria-label="★評価で絞り込み" id="b07-voc-star-filters">
                  <button type="button" class="b07-seg-btn is-active" data-b07-voc-filter="ALL" aria-pressed="true" id="b07-voc-btn-all">すべて</button>
                  <button type="button" class="b07-seg-btn" data-b07-voc-filter="HIGH" aria-pressed="false" id="b07-voc-btn-high">★4〜5</button>
                  <button type="button" class="b07-seg-btn" data-b07-voc-filter="LOW" aria-pressed="false" id="b07-voc-btn-low">★1〜3</button>
                </div>
              </div>
              <div class="b07-voc-toolbar-right">
                <div class="b07-voc-search-wrap">
                  <svg class="b07-voc-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                  <input type="search" id="b07-voc-search-input" class="b07-voc-search-input" placeholder="コメント・タグ・属性を検索" aria-label="お客様の声を検索" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false">
                  <button type="button" id="b07-voc-search-clear" class="b07-voc-search-clear" aria-label="検索語をクリア" hidden>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                  </button>
                </div>
                <select id="b07-voc-sort-select" class="b07-voc-sort-select" aria-label="コメントの並び替え">
                  <option value="newest">新しい順</option>
                  <option value="rating_desc">評価が高い順</option>
                  <option value="rating_asc">評価が低い順</option>
                </select>
              </div>
            </search>

            <div id="b07-voc-status-bar" class="b07-voc-status-bar b07-no-print" hidden>
              <span id="b07-voc-status-text" class="b07-tnum"></span>
              <button type="button" id="b07-voc-status-reset" class="b07-voc-reset-link">条件をクリア</button>
            </div>

            <div id="b07-voc-grid" class="b07-voc-grid"></div>
          </section>

          <!-- L3: Demographic Cross-Tab Analytics -->
          <section class="b07-panel" id="b07-cross-section" aria-labelledby="b07-cross-heading">
            <div class="b07-panel-head">
              <div>
                <h2 class="b07-panel-title" id="b07-cross-heading">属性別クロス集計</h2>
                <p class="b07-panel-sub">客層ごとの回答構成と全体平均からの満足度差を比較できます</p>
              </div>
            </div>

            <div class="b07-cross-toolbar b07-no-print">
              <div class="b07-seg-control" role="tablist" focusgroup="tablist nomemory" aria-label="クロス集計の軸" id="b07-cross-tabs">
                <button type="button" role="tab" id="b07-axis-age" aria-selected="true" focusgroupstart tabindex="0" class="b07-seg-btn is-active" data-b07-axis="age">年代別</button>
                <button type="button" role="tab" id="b07-axis-gender" aria-selected="false" tabindex="-1" class="b07-seg-btn" data-b07-axis="gender">性別</button>
                <button type="button" role="tab" id="b07-axis-municipality" aria-selected="false" tabindex="-1" class="b07-seg-btn" data-b07-axis="municipality">市区町村別</button>
              </div>
              <div class="b07-cross-toolbar-right">
                <span id="b07-cross-baseline-pill" class="b07-baseline-pill b07-tnum"></span>
                <select id="b07-cross-mobile-sort" class="b07-cross-mobile-sort" aria-label="属性の並び替え">
                  <option value="default">並び替え：デフォルト</option>
                  <option value="count_desc">回答数が多い順</option>
                  <option value="avg_desc">満足度が高い順</option>
                  <option value="avg_asc">満足度が低い順</option>
                  <option value="pos_desc">高評価率が高い順</option>
                </select>
              </div>
            </div>

            <div id="b07-cross-panel" role="tabpanel" aria-labelledby="b07-axis-age">
              <span id="b07-cross-sort-status" class="sr-only" role="status" aria-live="polite"></span>
              <div tabindex="0" role="region" aria-labelledby="b07-cross-caption" class="b07-table-wrap">
                <table class="b07-cross-table" id="b07-cross-table">
                  <caption id="b07-cross-caption">年代別の回答数・構成比・平均満足度・高評価率</caption>
                  <thead id="b07-cross-thead">
                    <tr>
                      <th scope="col" data-b07-th-key="label" data-type="string">
                        <button type="button" class="b07-th-sort-btn" data-b07-cross-sort="label" commandfor="b07-cross-table" command="--sort" aria-description="並び替え可能">
                          <span id="b07-cross-col-label">年代</span>
                          <span class="b07-sort-arrows" aria-hidden="true"></span>
                        </button>
                      </th>
                      <th scope="col" class="is-num" data-b07-th-key="count" data-type="number">
                        <button type="button" class="b07-th-sort-btn" data-b07-cross-sort="count" commandfor="b07-cross-table" command="--sort" aria-description="並び替え可能">
                          <span>回答数</span>
                          <span class="b07-sort-arrows" aria-hidden="true"></span>
                        </button>
                      </th>
                      <th scope="col" class="is-num">構成比</th>
                      <th scope="col" class="is-num" data-b07-th-key="avg" data-type="number">
                        <button type="button" class="b07-th-sort-btn" data-b07-cross-sort="avg" commandfor="b07-cross-table" command="--sort" aria-description="並び替え可能">
                          <span>平均満足度（全体差）</span>
                          <span class="b07-sort-arrows" aria-hidden="true"></span>
                        </button>
                      </th>
                      <th scope="col" class="is-num" data-b07-th-key="pos" data-type="number">
                        <button type="button" class="b07-th-sort-btn" data-b07-cross-sort="pos" commandfor="b07-cross-table" command="--sort" aria-description="並び替え可能">
                          <span>高評価率</span>
                          <span class="b07-sort-arrows" aria-hidden="true"></span>
                        </button>
                      </th>
                    </tr>
                  </thead>
                  <tbody id="b07-cross-tbody"></tbody>
                  <tfoot id="b07-cross-tfoot"></tfoot>
                </table>
              </div>
              <div id="b07-cross-mobile-cards" class="b07-cross-mobile-cards"></div>
              <p id="b07-cross-footnote" class="b07-cross-footnote" hidden>※ 回答数が2件以下の属性は、ばらつきが大きいため参考値として控えめに表示しています。</p>
            </div>
          </section>
        </div>
      </div>
    </section>

<jsp:include page="/WEB-INF/views/common/portal_footer.jsp">
  <jsp:param name="pageScreenId" value="s27" />
  <jsp:param name="assetVersion" value="20261226_support_s21_mvc_v1" />
</jsp:include>
