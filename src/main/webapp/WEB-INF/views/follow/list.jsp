<%@ page language="java" contentType="text/html; charset=UTF-8" pageEncoding="UTF-8"%>
<jsp:include page="/WEB-INF/views/common/portal_header.jsp">
  <jsp:param name="title" value="フォローしている物件 | マチリク" />
  <jsp:param name="description" value="フォローした空き店舗の要望の集まりや、開店の動きをまとめて確認できます。" />
  <jsp:param name="pageScreenId" value="s04" />
  <jsp:param name="assetVersion" value="20261226_support_s21_mvc_v1" />
</jsp:include>

    <section class="screen-view s04-view" id="s04-section" data-screen="S04">
      <div class="s04-shell">
        <nav class="s04-breadcrumb" aria-label="パンくずリスト">
          <a class="s04-breadcrumb-link" href="${pageContext.request.contextPath}/index.jsp#s01">ホーム</a>
          <span class="s04-breadcrumb-sep" aria-hidden="true">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
          </span>
          <span class="s04-breadcrumb-current" aria-current="page">フォローしている物件</span>
        </nav>

        <div class="s04-page-head">
          <div>
            <div class="s04-page-title-row">
              <h1 class="s04-page-title">フォローしている物件</h1>
              <span class="s04-page-count-badge" id="s04-total-count-badge">0件</span>
            </div>
            <p class="s04-page-sub">気になる空き店舗の要望や、開店の動きをまとめて確認できます。</p>
          </div>
        </div>

        <div id="s04-role-notice" class="role-switch-notice" hidden>
          <span data-role-notice-text></span>
          <button type="button" id="s04-role-switch-btn" class="btn-primary btn-sm">地域住民に切り替える</button>
        </div>

        <div class="s04-controls-bar">
          <div class="s04-seg-tabs" role="group" aria-label="物件ステータスで絞り込み">
            <button type="button" class="s04-seg-tab is-active" data-s04-filter="all" aria-pressed="true">
              すべて <span class="s04-seg-count" id="s04-count-all">0</span>
            </button>
            <button type="button" class="s04-seg-tab" data-s04-filter="recruiting" aria-pressed="false">
              要望受付中 <span class="s04-seg-count" id="s04-count-recruiting">0</span>
            </button>
            <button type="button" class="s04-seg-tab" data-s04-filter="progress" aria-pressed="false">
              開店準備・開店済 <span class="s04-seg-count" id="s04-count-progress">0</span>
            </button>
          </div>

          <label class="s04-sort-wrap" for="s04-sort-select">
            <span>並び替え</span>
            <select class="s04-sort-select" id="s04-sort-select">
              <option value="updated" selected>更新が新しい順</option>
              <option value="votes">総投票が多い順</option>
              <option value="followed">フォローした順</option>
            </select>
          </label>
        </div>

        <div class="s04-property-grid" id="s04-property-grid" aria-live="polite"></div>

        <aside class="s04-explore-strip" id="s04-explore-strip" hidden>
          <div class="s04-explore-text">
            <strong>宇都宮の空き店舗をもっと探す</strong>
            <span>気になる物件をフォローすると、要望の集まりや開店決定のお知らせをまとめて確認できます。</span>
          </div>
          <a class="s04-btn-explore" href="${pageContext.request.contextPath}/index.jsp#s01">空き店舗を探す</a>
        </aside>
      </div>

      <dialog class="s04-detail-dialog" id="s04-detail-dialog" closedby="any" aria-labelledby="s04-detail-title">
        <div class="s04-detail-modal">
          <div class="s04-detail-modal-media">
            <img id="s04-detail-img" alt="" hidden>
            <div class="s04-media-placeholder" id="s04-detail-img-placeholder" aria-hidden="true">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <rect x="3" y="5" width="18" height="14" rx="2" ry="2"></rect>
                <circle cx="8.5" cy="10.5" r="1.5"></circle>
                <polyline points="21 15 16 10 5 19"></polyline>
              </svg>
              <span>写真未登録</span>
            </div>
            <button type="button" class="s04-modal-close-btn" id="s04-btn-close-detail" aria-label="閉じる" autofocus>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>
          </div>
          <div class="s04-detail-modal-body">
            <div class="s04-detail-modal-head">
              <h1 class="s04-detail-modal-title" id="s04-detail-title"></h1>
              <p class="s04-detail-modal-address" id="s04-detail-address"></p>
              <p class="s04-detail-my-vote" id="s04-detail-my-vote" hidden></p>
            </div>
            <div class="s04-detail-specs" id="s04-detail-specs"></div>
            <div class="s04-detail-score-aux">
              <span class="s04-detail-score-label">参考指標：需要スコア <strong id="s04-detail-score-val">—</strong></span>
              <button type="button" class="s04-info-btn" id="s04-score-help-btn" interestfor="s04-score-help-tip" popovertarget="s04-score-help-tip" popovertargetaction="show" aria-expanded="false" aria-label="需要スコアの算出方法">?</button>
              <div id="s04-score-help-tip" class="s04-score-toggletip" popover="hint" role="tooltip">
                近隣住民の順位投票（第1〜第3希望）と物件からの距離をもとに算出した、要望の強さの目安です。
              </div>
            </div>
            <div class="s04-ranking-list">
              <p class="s04-ranking-title">住民から集まっている要望（上位）</p>
              <div id="s04-detail-ranking"></div>
            </div>
            <a class="s04-detail-progress-link" id="s04-detail-progress-link" href="${pageContext.request.contextPath}/matching/progress.jsp" hidden>開店のようすを見る</a>
            <div class="s04-detail-modal-actions">
              <button type="button" class="s04-btn-unfollow-modal" id="s04-btn-modal-unfollow">フォローを解除</button>
              <a class="s04-btn-modal-primary" id="s04-btn-modal-detail" href="${pageContext.request.contextPath}/index.jsp#s01">物件詳細ページへ</a>
            </div>
          </div>
        </div>
      </dialog>

      <div class="s04-snackbar" id="s04-snackbar" popover="manual" role="region" aria-label="フォロー操作の通知">
        <span class="s04-snackbar-text" id="s04-snackbar-text">フォローを解除しました</span>
        <button type="button" class="s04-snackbar-undo" id="s04-btn-undo">元に戻す</button>
        <button type="button" class="s04-snackbar-close" id="s04-btn-snackbar-close" aria-label="通知を閉じる">×</button>
      </div>
      <div class="visually-hidden" id="s04-live-announcer" aria-live="polite" aria-atomic="true"></div>
    </section>

<jsp:include page="/WEB-INF/views/common/portal_footer.jsp">
  <jsp:param name="pageScreenId" value="s04" />
  <jsp:param name="assetVersion" value="20261226_support_s21_mvc_v1" />
</jsp:include>
