<%@ page language="java" contentType="text/html; charset=UTF-8" pageEncoding="UTF-8"%>
<jsp:include page="/WEB-INF/views/common/portal_header.jsp">
  <jsp:param name="title" value="開店のようす・出店進捗 | マチリク" />
  <jsp:param name="description" value="出店が決まった空き店舗の開店準備・工事進捗・オープン予定日を地域住民向けに公開します。" />
  <jsp:param name="pageScreenId" value="s05" />
  <jsp:param name="assetVersion" value="20261226_support_s21_mvc_v1" />
</jsp:include>

    <section id="s05-section" class="screen-view s05-view" data-screen="S05">
      <div class="page-header-banner" data-screen="S05">
        <nav class="breadcrumb-trail" aria-label="現在の位置">
          <a href="${pageContext.request.contextPath}/index.jsp#s01">ホーム</a>
          <span aria-hidden="true">/</span>
          <a id="s05-bc-list-link" href="${pageContext.request.contextPath}/matching/progress.jsp" hidden>開店のようす一覧</a>
          <span id="s05-bc-list-sep" aria-hidden="true" hidden>/</span>
          <span id="s05-bc-current" aria-current="page">開店のようす</span>
        </nav>
        <div class="page-title-row">
          <h1 id="s05-page-title" class="page-title">開店のようす・出店進捗一覧</h1>
          <div class="s05-title-actions">
            <span id="s05-header-badge" class="badge-status status-voting" hidden>公開プレビュー</span>
            <a id="s05-back-list-btn" class="btn-secondary btn-sm" href="${pageContext.request.contextPath}/matching/progress.jsp" hidden>← 店舗一覧へ戻る</a>
          </div>
        </div>
        <p id="s05-page-desc" class="page-description">宇都宮市内の空き店舗で出店が決まった店舗の準備状況やオープン予定日の一覧です。気になる店舗を選ぶと詳しい進捗レポートを確認できます。</p>
      </div>

      <div id="s05-empty-state" class="detail-card manage-empty-card" hidden>
        <h2 id="s05-empty-title">公開中の開店お知らせはまだありません</h2>
        <p id="s05-empty-desc">空き店舗に欲しいお店を投票したり、気になる物件をフォローしておくと、出店決定後の開店準備のようすを確認できます。</p>
        <div class="manage-empty-actions">
          <a id="s05-empty-back-list" class="btn-secondary" href="${pageContext.request.contextPath}/matching/progress.jsp" hidden>開店のようす一覧へ戻る</a>
          <a class="btn-primary" href="${pageContext.request.contextPath}/index.jsp#s01">空き店舗を探して投票・フォローする</a>
          <a class="btn-secondary" href="${pageContext.request.contextPath}/matching/opening-plan.jsp">事業主として出店計画を作成する</a>
        </div>
      </div>

      <div id="s05-list-view" hidden>
        <div class="s05-list-toolbar">
          <div id="s05-list-tabs" class="s05-filter-chips" role="group" aria-label="進捗状況で絞り込み">
            <button type="button" class="s05-filter-chip" data-s05-filter="ALL" aria-pressed="true">すべて</button>
            <button type="button" class="s05-filter-chip" data-s05-filter="PREP" aria-pressed="false">準備・工事中</button>
            <button type="button" class="s05-filter-chip" data-s05-filter="DATE_FIXED" aria-pressed="false">オープン日決定</button>
            <button type="button" class="s05-filter-chip" data-s05-filter="OPENED" aria-pressed="false">開店・営業中</button>
          </div>
          <span class="apply-count-badge">公開店舗: <strong id="s05-project-count">0</strong> 件</span>
        </div>

        <div id="s05-list-filtered-empty" class="detail-card manage-empty-card" hidden>
          <h3>該当する進捗ステータスの店舗はありません</h3>
          <p>「すべて」タブに切り替えると公開中のすべての店舗を表示できます。</p>
        </div>

        <div id="s05-list-grid" class="s05-list-grid"></div>
      </div>

      <div id="s05-detail-view" hidden>
        <div class="detail-layout-grid">
          <div class="detail-main-pane">
            <article class="detail-card s05-hero-card">
              <div class="s05-hero-top">
                <div class="s05-hero-media">
                  <img id="s05-hero-img" class="progress-image" src="${pageContext.request.contextPath}/assets/property-placeholder.svg" alt="">
                </div>
                <div class="s05-hero-info">
                  <div class="manage-prop-badges">
                    <span id="s05-status-pill" class="badge-status status-preparing">開店準備中</span>
                    <span id="s05-genre-pill" class="qual-badge" hidden></span>
                  </div>
                  <h2 id="s05-store-title" class="s05-store-heading">店舗名</h2>
                  <dl id="s05-prop-specs" class="s05-hero-specs"></dl>
                </div>
              </div>
              <div id="s05-hero-concept-box" class="s05-hero-concept" hidden>
                <span class="s05-concept-label">店舗コンセプト・お店の特徴</span>
                <p id="s05-hero-concept-text" class="s05-concept-text"></p>
              </div>
              <div class="s05-hero-steps-wrap">
                <ol id="s05-opening-steps" class="opening-steps" aria-label="開店までの進み具合"></ol>
              </div>
            </article>

            <section class="detail-card" aria-labelledby="s05-timeline-heading">
              <div class="o10-card-head-row">
                <h2 id="s05-timeline-heading" class="detail-card-title">事業主からのお知らせ・進捗レポート</h2>
                <span id="s05-updates-count" class="o10-checks-summary-badge">0件</span>
              </div>
              <div id="s05-timeline-list" class="s05-timeline-stack"></div>
            </section>
          </div>

          <aside class="detail-side-pane" aria-label="フォローと関連操作">
            <div class="cta-box-card">
              <h2 class="detail-card-title">開店のお知らせを受け取る</h2>
              <p id="s05-follow-desc" class="sample-note">ログイン後、サイト内の通知と「フォロー」一覧で工事の進捗や開店のお知らせを確認できます。</p>
              <button type="button" id="s05-follow-btn" class="btn-primary" aria-pressed="false">ログインしてこの店舗をフォロー</button>

              <dl id="s05-side-specs" class="s05-side-specs"></dl>

              <div class="s05-side-actions">
                <a id="s05-coupon-link" class="secondary-action" href="${pageContext.request.contextPath}/jp/machiriku/servlet/coupon/CouponList.action" hidden>受け取ったクーポンを見る</a>
                <a id="s05-detail-link" class="secondary-action" href="${pageContext.request.contextPath}/property/detail.jsp">物件の詳細を見る</a>
                <a id="s05-plan-edit-link" class="secondary-action" href="${pageContext.request.contextPath}/matching/opening-plan.jsp" hidden>出店計画・進捗を更新する（事業主）</a>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </section>

<jsp:include page="/WEB-INF/views/common/portal_footer.jsp">
  <jsp:param name="pageScreenId" value="s05" />
  <jsp:param name="assetVersion" value="20261226_support_s21_mvc_v1" />
</jsp:include>
