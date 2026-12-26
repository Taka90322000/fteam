<%@ page language="java" contentType="text/html; charset=UTF-8" pageEncoding="UTF-8"%>
<jsp:include page="/WEB-INF/views/common/portal_header.jsp">
  <jsp:param name="title" value="受け取ったクーポン | マチリク" />
  <jsp:param name="description" value="受け取ったクーポンの確認や、お会計時のスタッフ提示・消込を行います。" />
  <jsp:param name="pageScreenId" value="s30" />
  <jsp:param name="assetVersion" value="20261226_support_s21_mvc_v1" />
</jsp:include>

    <section id="s30-section" class="screen-view s30-view" data-screen="S30">
      <div class="s30-shell">
        <nav class="s30-breadcrumb" aria-label="パンくずリスト">
          <a class="s30-breadcrumb-link" href="${pageContext.request.contextPath}/index.jsp#s01">ホーム</a>
          <span class="s30-breadcrumb-sep" aria-hidden="true">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
          </span>
          <span class="s30-breadcrumb-current" aria-current="page">受け取ったクーポン</span>
        </nav>

        <div class="s30-page-head">
          <div>
            <h1 class="s30-page-title">受け取ったクーポン</h1>
            <p class="s30-page-sub">お会計時に提示画面を開いて、スタッフにお見せください。</p>
          </div>

          <div class="s30-wallet-tabs" role="group" aria-label="クーポンの表示切替">
            <button type="button" class="s30-tab-btn is-active" aria-pressed="true" data-s30-tab="USABLE">
              使えるクーポン <span class="s30-tab-count" id="s30-count-usable">0</span>
            </button>
            <button type="button" class="s30-tab-btn" aria-pressed="false" data-s30-tab="PAST">
              利用済み・終了 <span class="s30-tab-count" id="s30-count-past">0</span>
            </button>
          </div>
        </div>

        <div id="s30-role-notice" class="role-switch-notice" hidden>
          <span data-role-notice-text></span>
          <button type="button" id="s30-role-switch-btn" class="btn-primary btn-sm">地域住民に切り替える</button>
        </div>

        <div class="s30-ticket-grid" id="s30-ticket-grid"></div>

        <div class="s30-empty-card" id="s30-empty-card" hidden>
          <p class="s30-empty-title" id="s30-empty-title">使えるクーポンはありません</p>
          <p class="s30-empty-desc" id="s30-empty-desc">気になる空き店舗に投票するか、来店アンケートに答えると限定クーポンが届きます。</p>
          <a class="s30-btn-inline-primary" id="s30-empty-action-btn" href="${pageContext.request.contextPath}/index.jsp#s01">空き店舗を探しに行く</a>
        </div>
      </div>

      <dialog class="s30-redeem-dialog" id="s30-redeem-modal" closedby="any" aria-labelledby="s30-rd-title">
        <div class="s30-redeem-panel mt-tear-panel">
          <div class="mt-tear-header">
            <h2 class="mt-tear-heading" id="s30-rd-title">クーポンを使う</h2>
            <div class="mt-tear-header-actions">
              <button type="button" class="mt-tear-sound-icon-btn is-muted" id="s30-rd-sound-btn" aria-pressed="false" aria-label="効果音をオンにする" title="効果音をオンにする">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>
              </button>
              <button type="button" class="s30-redeem-close mt-tear-close" id="s30-rd-close" aria-label="閉じる" autofocus>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
          </div>
          <div class="mt-tear-stage" id="s30-rd-tear-mount"></div>
          <div class="mt-tear-footer">
            <p class="mt-tear-multi-info" id="s30-rd-multi-info" hidden></p>
            <div class="mt-tear-status-box" id="s30-rd-status-box" hidden></div>
            <div class="mt-tear-caution" id="s30-rd-caution" hidden>
              <span class="mt-tear-caution-icon" aria-hidden="true">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
              </span>
              <span class="mt-tear-caution-text">
                <span>お会計時にスタッフの前でスワイプしてください。</span>
                <strong>一度確定すると元に戻せません。</strong>
              </span>
            </div>
            <div class="mt-tear-primary-actions">
              <button type="button" class="mt-tear-reset-btn" id="s30-rd-reset-btn" hidden>次の会計用にリセット</button>
              <button type="button" class="mt-tear-done-close-btn" id="s30-rd-done-close-btn" hidden>閉じる</button>
              <button type="button" class="mt-tear-fallback-link" id="s30-rd-fallback-btn" hidden>スワイプできない場合はこちら</button>
            </div>
            <p class="mt-tear-code-caption" id="s30-rd-code-caption">店舗確認用コード：<span class="mt-tear-code-val" id="s30-rd-code">-</span></p>
          </div>
        </div>
      </dialog>

      <dialog class="mt-tear-confirm-dialog" id="s30-rd-confirm-dialog" closedby="any" aria-labelledby="s30-rd-confirm-title">
        <div class="mt-tear-confirm-panel">
          <h2 class="mt-tear-confirm-title" id="s30-rd-confirm-title">スワイプせずに利用を確定しますか？</h2>
          <p class="mt-tear-confirm-body">お会計時にスタッフの前で操作してください。<br>一度確定すると元に戻せません。</p>
          <form method="dialog" class="mt-tear-confirm-actions">
            <button type="submit" value="cancel" class="mt-tear-confirm-cancel" autofocus>キャンセル</button>
            <button type="submit" value="confirm" class="mt-tear-confirm-submit">利用を確定する</button>
          </form>
        </div>
      </dialog>

      <dialog class="s30-store-dialog" id="s30-store-modal" closedby="any" aria-labelledby="s30-st-modal-title">
        <div class="s30-store-modal-panel">
          <div class="s30-store-modal-head">
            <h2 class="s30-store-modal-title" id="s30-st-modal-title">店舗情報</h2>
            <button type="button" class="s30-store-modal-close" id="s30-st-modal-close" aria-label="閉じる" autofocus>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          </div>
          <dl class="s30-store-info-list" id="s30-st-info-list"></dl>
          <a class="s30-btn-use s30-store-open-link" id="s30-st-open-page-btn" href="${pageContext.request.contextPath}/matching/progress.jsp">開店のようす・店舗詳細を見る</a>
        </div>
      </dialog>
    </section>

<jsp:include page="/WEB-INF/views/common/portal_footer.jsp">
  <jsp:param name="pageScreenId" value="s30" />
  <jsp:param name="assetVersion" value="20261226_support_s21_mvc_v1" />
</jsp:include>
