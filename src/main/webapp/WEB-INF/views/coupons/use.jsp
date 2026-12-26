<%@ page language="java" contentType="text/html; charset=UTF-8" pageEncoding="UTF-8"%>
<jsp:include page="/WEB-INF/views/common/portal_header.jsp">
  <jsp:param name="title" value="クーポンを使う | マチリク" />
  <jsp:param name="description" value="お会計時にスタッフへ提示し、ミシン目をスワイプしてクーポンを利用します。" />
  <jsp:param name="pageScreenId" value="s31" />
  <jsp:param name="assetVersion" value="20261226_support_s21_mvc_v1" />
</jsp:include>

    <section id="s31-section" class="screen-view s30-view s31-view" data-screen="S31">
      <div class="s30-shell s31-shell">
        <nav class="s30-breadcrumb" aria-label="パンくずリスト">
          <a class="s30-breadcrumb-link" href="${pageContext.request.contextPath}/index.jsp#s01">ホーム</a>
          <span class="s30-breadcrumb-sep" aria-hidden="true">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
          </span>
          <a class="s30-breadcrumb-link" href="${pageContext.request.contextPath}/jp/machiriku/servlet/coupon/CouponList.action">受け取ったクーポン</a>
          <span class="s30-breadcrumb-sep" aria-hidden="true">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
          </span>
          <span class="s30-breadcrumb-current" aria-current="page">クーポンを使う</span>
        </nav>

        <div class="s30-empty-card" id="s31-empty-card" hidden>
          <p class="s30-empty-title">クーポンが見つかりません</p>
          <p class="s30-empty-desc">受け取ったクーポンの一覧を確認してください。</p>
          <a class="s30-btn-inline-primary" href="${pageContext.request.contextPath}/jp/machiriku/servlet/coupon/CouponList.action">クーポン一覧へ</a>
        </div>

        <div class="s31-card mt-tear-panel" id="s31-card">
          <div class="mt-tear-header">
            <h1 class="mt-tear-heading s31-heading" id="s31-heading">クーポンを使う</h1>
            <div class="mt-tear-header-actions">
              <button type="button" class="mt-tear-sound-icon-btn is-muted" id="s31-sound-btn" aria-pressed="false" aria-label="効果音をオンにする" title="効果音をオンにする">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>
              </button>
              <a class="s31-back-pill" href="${pageContext.request.contextPath}/jp/machiriku/servlet/coupon/CouponList.action">一覧へ戻る</a>
            </div>
          </div>
          <div class="mt-tear-stage" id="s31-tear-mount"></div>
          <div class="mt-tear-footer">
            <p class="mt-tear-multi-info" id="s31-multi-info" hidden></p>
            <div class="mt-tear-status-box" id="s31-status-box" hidden></div>
            <div class="mt-tear-caution" id="s31-caution" hidden>
              <span class="mt-tear-caution-icon" aria-hidden="true">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
              </span>
              <span class="mt-tear-caution-text">
                <span>お会計時にスタッフの前でスワイプしてください。</span>
                <strong>一度確定すると元に戻せません。</strong>
              </span>
            </div>
            <div class="mt-tear-primary-actions">
              <button type="button" class="mt-tear-reset-btn" id="s31-reset-btn" hidden>次の会計用にリセット</button>
              <button type="button" class="mt-tear-done-close-btn" id="s31-done-close-btn" hidden>閉じる</button>
              <button type="button" class="mt-tear-fallback-link" id="s31-fallback-btn" hidden>スワイプできない場合はこちら</button>
            </div>
            <p class="mt-tear-code-caption" id="s31-code-caption">店舗確認用コード：<span class="mt-tear-code-val" id="s31-code">-</span></p>
          </div>
        </div>

        <dialog class="mt-tear-confirm-dialog" id="s31-confirm-dialog" closedby="any" aria-labelledby="s31-confirm-title">
          <div class="mt-tear-confirm-panel">
            <h2 class="mt-tear-confirm-title" id="s31-confirm-title">スワイプせずに利用を確定しますか？</h2>
            <p class="mt-tear-confirm-body">お会計時にスタッフの前で操作してください。<br>一度確定すると元に戻せません。</p>
            <form method="dialog" class="mt-tear-confirm-actions">
              <button type="submit" value="cancel" class="mt-tear-confirm-cancel" autofocus>キャンセル</button>
              <button type="submit" value="confirm" class="mt-tear-confirm-submit">利用を確定する</button>
            </form>
          </div>
        </dialog>

        <div class="s31-bottom-nav">
          <a class="s31-back-link" href="${pageContext.request.contextPath}/jp/machiriku/servlet/coupon/CouponList.action">受け取ったクーポン一覧へ戻る</a>
        </div>
      </div>
    </section>

<jsp:include page="/WEB-INF/views/common/portal_footer.jsp">
  <jsp:param name="pageScreenId" value="s31" />
  <jsp:param name="assetVersion" value="20261226_support_s21_mvc_v1" />
</jsp:include>
