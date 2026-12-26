<%@ page language="java" contentType="text/html; charset=UTF-8" pageEncoding="UTF-8"%>
<jsp:include page="/WEB-INF/views/common/portal_header.jsp">
  <jsp:param name="title" value="店内掲示用QR | マチリク" />
  <jsp:param name="description" value="テーブルやレジ横に掲示できる印刷対応の来店アンケート卓上POPとQRコードを表示します。" />
  <jsp:param name="pageScreenId" value="s25" />
  <jsp:param name="assetVersion" value="20261226_support_s21_mvc_v1" />
</jsp:include>

    <section id="b06-section" class="screen-view b06-view" data-screen="B06">
      <nav class="b06-breadcrumb btn-print-hide" aria-label="現在の位置">
        <a href="${pageContext.request.contextPath}/index.jsp#s01">ホーム</a>
        <span aria-hidden="true">/</span>
        <a href="${pageContext.request.contextPath}/jp/machiriku/servlet/survey/SurveyManage.action">来店アンケート管理</a>
        <span aria-hidden="true">/</span>
        <span aria-current="page">店内掲示用QR</span>
      </nav>

      <div class="b06-page-head btn-print-hide">
        <div>
          <h1 class="b06-page-title">店内掲示用QR（卓上POP）</h1>
          <p class="b06-page-desc">テーブル席やレジ横にそのまま置ける印刷対応POPです。QRの印刷・画像保存や回答用URLの共有ができます。</p>
        </div>
        <ol class="b06-stepper" aria-label="作成ステップ">
          <li class="b06-step is-done"><span class="b06-step-dot" aria-hidden="true">✓</span>作成</li>
          <li class="b06-step-sep" aria-hidden="true">›</li>
          <li class="b06-step is-done"><span class="b06-step-dot" aria-hidden="true">✓</span>プレビュー</li>
          <li class="b06-step-sep" aria-hidden="true">›</li>
          <li class="b06-step is-current" aria-current="step"><span class="b06-step-dot">3</span>公開・QR</li>
        </ol>
      </div>

      <div id="b06-role-notice" class="role-switch-notice btn-print-hide" hidden>
        <span data-role-notice-text></span>
        <button type="button" id="b06-role-switch-btn" class="btn-primary btn-sm">出店事業主に切り替える</button>
      </div>

      <div id="b06-not-found" class="detail-card manage-empty-card btn-print-hide" hidden>
        <h2>対象のアンケートが見つかりません</h2>
        <p>アンケート一覧から対象のアンケートを選び直してください。</p>
        <div class="manage-empty-actions">
          <a class="b06-btn b06-btn-primary" href="${pageContext.request.contextPath}/jp/machiriku/servlet/survey/SurveyManage.action">アンケート管理へ戻る</a>
        </div>
      </div>

      <div id="b06-draft-gate" class="detail-card manage-empty-card btn-print-hide" hidden>
        <h2>公開前（下書き）のためQRコードは未発行です</h2>
        <p>QRコードは「公開前確認・プレビュー」画面で公開を確定したタイミングで発行されます。先に内容をご確認のうえ公開してください。</p>
        <div class="manage-empty-actions">
          <a id="b06-to-preview-link" class="b06-btn b06-btn-primary" href="${pageContext.request.contextPath}/jp/machiriku/servlet/survey/SurveyPreview.action">公開前プレビューを開く</a>
          <a id="b06-to-edit-link" class="b06-btn b06-btn-secondary" href="${pageContext.request.contextPath}/jp/machiriku/servlet/survey/SurveyAdd.action">下書きを編集する</a>
        </div>
      </div>

      <div id="b06-content" hidden>
        <div id="b06-closed-notice" class="condition-insight-banner b06-closed-banner btn-print-hide" hidden>
          このアンケートは<strong>受付終了（CLOSED）</strong>のため、現在はQRコードを読み取っても回答画面は「受付終了」案内が表示されます。
        </div>

        <div class="b06-grid">
          <!-- Left: Tabletop POP Stage -->
          <section class="b06-pop-stage" aria-label="印刷用卓上POPプレビュー">
            <div class="b06-stage-bar btn-print-hide">
              <span class="b06-stage-label">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>
                印刷用 卓上POPプレビュー
              </span>
              <div id="b06-style-switcher" class="b06-style-switcher" role="group" aria-label="POPの配色切り替え">
                <button type="button" class="b06-style-btn" data-b06-theme="classic" aria-pressed="true">標準デザイン</button>
                <button type="button" class="b06-style-btn" data-b06-theme="minimal" aria-pressed="false">白ベース（インク節約）</button>
              </div>
            </div>

            <article id="b06-pop-sheet" class="b06-pop-sheet">
              <div class="b06-pop-header">
                <div class="b06-pop-brand-pill">マチリク 来店アンケート</div>
                <h2 id="b06-pop-store" class="b06-pop-store-name">店舗名</h2>
              </div>

              <div class="b06-pop-body">
                <p class="b06-pop-catchcopy">本日のご来店の感想を<br>お聞かせください</p>
                <p id="b06-pop-survey-title" class="b06-pop-survey-title"></p>

                <div class="b06-pop-qr-frame">
                  <div id="b06-qr-container" class="b06-qr-box" aria-label="来店アンケートQRコード"></div>
                </div>

                <p class="b06-pop-scan-hint">スマホのカメラで読み取り → <strong>約1分で回答完了</strong></p>

                <div id="b06-pop-incentive" class="b06-pop-reward"></div>

                <p id="b06-pop-period" class="b06-pop-period" hidden></p>
              </div>

              <div class="b06-pop-footer-area">
                <div class="b06-pop-footer-brand">マチリク 宇都宮市空き店舗活用プラットフォーム</div>
              </div>
            </article>

            <div class="b06-stage-caption btn-print-hide">A4普通紙で印刷して外枠に沿ってカットすると、市販のA5カード立て（スタンド）にそのまま収まります。</div>
          </section>

          <!-- Right: Actions & Share Sidebar -->
          <aside class="b06-side-col btn-print-hide" aria-label="印刷・共有操作">
            <section class="b06-side-card">
              <div class="b06-card-head-row">
                <h2 class="b06-side-card-title">印刷・確認アクション</h2>
                <span id="b06-status-badge" class="b06-status-badge is-open" hidden></span>
              </div>

              <div class="b06-summary-meta">
                <span id="b06-side-store" class="b06-summary-store"></span>
                <span id="b06-side-title" class="b06-summary-title"></span>
              </div>

              <div class="b06-action-stack">
                <button type="button" id="b06-print-btn" class="b06-btn b06-btn-primary b06-btn-full">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>
                  この卓上POPを印刷する
                </button>

                <button type="button" id="b06-download-qr-btn" class="b06-btn b06-btn-secondary b06-btn-full">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                  QR画像を保存（PNG）
                </button>

                <div class="b06-action-pair">
                  <a id="b06-open-answer-link" class="b06-btn b06-btn-secondary b06-btn-sm" href="${pageContext.request.contextPath}/jp/machiriku/servlet/survey/SurveyAnswer.action">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="2" width="14" height="20" rx="2" ry="2"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg>
                    回答画面を開く
                  </a>
                  <a id="b06-open-result-link" class="b06-btn b06-btn-secondary b06-btn-sm" href="${pageContext.request.contextPath}/jp/machiriku/servlet/survey/SurveyResult.action">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
                    集計結果を見る
                  </a>
                </div>
              </div>

              <div class="b06-edit-guide">
                <span>公開後の設問はロックされます。受付停止や内容確認は</span>
                <a id="b06-open-preview-link" class="b06-inline-link" href="${pageContext.request.contextPath}/jp/machiriku/servlet/survey/SurveyPreview.action">公開内容の確認へ</a>
              </div>
            </section>

            <section class="b06-side-card">
              <div class="b06-card-head-row">
                <h2 class="b06-side-card-title">回答用URLの共有</h2>
              </div>

              <div class="b06-url-box">
                <input id="b06-answer-url-input" class="b06-url-input" type="text" readonly value="" aria-label="回答用URL">
                <button type="button" id="b06-copy-url-btn" class="b06-btn b06-btn-secondary b06-btn-sm" command="--copy" commandfor="b06-answer-url-input">URLをコピー</button>
              </div>
              <span id="b06-copy-status" class="sr-only" role="status" aria-live="polite"></span>
              <p class="b06-url-hint">SNSやLINE公式アカウントへの案内にはURLコピー、チラシやレシート印字には上の「QR画像を保存（PNG）」をご利用ください。</p>
            </section>

            <section class="b06-side-card">
              <h2 class="b06-side-card-title">店頭設置のコツ</h2>
              <ul class="b06-tips-list">
                <li><span class="b06-tip-dot">1</span><span>レジ横やテーブルの中央など、お会計待ち・提供待ちの目線に入る場所が回答率アップに効果的です。</span></li>
                <li><span class="b06-tip-dot">2</span><span>「白ベース（インク節約）」に切り替えると、モノクロ印刷や普通紙でもくっきり出力できます。</span></li>
                <li><span class="b06-tip-dot">3</span><span>回答が溜まったら「集計結果を見る」から満足度とコメントをリアルタイムに確認できます。</span></li>
              </ul>
            </section>

            <div class="b06-back-link-row">
              <a class="b06-back-link" href="${pageContext.request.contextPath}/jp/machiriku/servlet/survey/SurveyManage.action">← 来店アンケート管理へ戻る</a>
            </div>
          </aside>
        </div>
      </div>
    </section>

<jsp:include page="/WEB-INF/views/common/portal_footer.jsp">
  <jsp:param name="pageScreenId" value="s25" />
  <jsp:param name="assetVersion" value="20261226_support_s21_mvc_v1" />
</jsp:include>
