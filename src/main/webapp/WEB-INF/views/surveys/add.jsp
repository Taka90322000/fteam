<%@ page language="java" contentType="text/html; charset=UTF-8" pageEncoding="UTF-8"%>
<jsp:include page="/WEB-INF/views/common/portal_header.jsp">
  <jsp:param name="title" value="来店アンケート作成・編集 | マチリク" />
  <jsp:param name="description" value="業種別テンプレートや独自設問（選択式・任意自由記述）を設定し、来店後アンケートを下書き保存します。" />
  <jsp:param name="pageScreenId" value="s23" />
  <jsp:param name="assetVersion" value="20261226_support_s21_mvc_v1" />
</jsp:include>

    <section id="b05-section" class="screen-view b05-view" data-screen="B05">
      <nav class="b05-breadcrumb" aria-label="現在の位置">
        <a href="${pageContext.request.contextPath}/index.jsp#s01">ホーム</a>
        <span aria-hidden="true">/</span>
        <a href="${pageContext.request.contextPath}/jp/machiriku/servlet/survey/SurveyManage.action">来店アンケート管理</a>
        <span aria-hidden="true">/</span>
        <span id="b05-bc-current" aria-current="page">新規アンケート作成</span>
      </nav>

      <div class="b05-page-head">
        <div>
          <h1 id="b05-page-title" class="b05-page-title">来店アンケート作成</h1>
        </div>
        <ol class="b05-stepper" aria-label="作成ステップ">
          <li class="b05-step is-current" aria-current="step"><span class="b05-step-num">1</span>作成</li>
          <li class="b05-step-sep" aria-hidden="true">›</li>
          <li class="b05-step"><span class="b05-step-num">2</span>プレビュー</li>
          <li class="b05-step-sep" aria-hidden="true">›</li>
          <li class="b05-step"><span class="b05-step-num">3</span>公開・QR</li>
        </ol>
      </div>

      <div id="b05-role-notice" class="role-switch-notice" hidden>
        <span data-role-notice-text></span>
        <button type="button" id="b05-role-switch-btn" class="btn-primary btn-sm">出店事業主に切り替える</button>
      </div>

      <div id="b05-not-found" class="detail-card manage-empty-card" hidden>
        <h2>指定されたアンケートが見つかりません</h2>
        <p>URL が誤っているか、削除された可能性があります。管理一覧から対象を選び直してください。</p>
        <div class="manage-empty-actions">
          <a class="btn-primary" href="${pageContext.request.contextPath}/jp/machiriku/servlet/survey/SurveyManage.action">アンケート管理へ戻る</a>
          <a class="btn-secondary" href="${pageContext.request.contextPath}/jp/machiriku/servlet/survey/SurveyAdd.action">新規アンケートを作成する</a>
        </div>
      </div>

      <div id="b05-locked-card" class="detail-card manage-empty-card" hidden>
        <h2 id="b05-locked-title">このアンケートは編集できません</h2>
        <p id="b05-locked-desc">公開中（OPEN）または受付終了（CLOSED）のアンケートは、回答データの整合性を保つため設問・タイトルをロックしています。QR表示または集計結果をご確認ください。</p>
        <div class="manage-empty-actions">
          <a id="b05-locked-qr-link" class="btn-primary" href="${pageContext.request.contextPath}/jp/machiriku/servlet/survey/SurveyQr.action">店内掲示用QRを見る</a>
          <a id="b05-locked-result-link" class="btn-secondary" href="${pageContext.request.contextPath}/jp/machiriku/servlet/survey/SurveyResult.action">集計結果を見る</a>
          <a class="btn-secondary" href="${pageContext.request.contextPath}/jp/machiriku/servlet/survey/SurveyManage.action">管理一覧へ戻る</a>
        </div>
      </div>

      <div id="b05-editor-layout" class="b05-editor-grid">
        <div class="b05-main-col">
          <div id="b05-edit-banner" class="b05-edit-banner" hidden>
            <span id="b05-edit-banner-text">下書きアンケートを編集中です</span>
            <a class="b05-btn b05-btn-secondary b05-btn-sm" href="${pageContext.request.contextPath}/jp/machiriku/servlet/survey/SurveyAdd.action">新規作成に切り替え</a>
          </div>

          <div id="b05-form-error" class="b05-form-alert" role="alert" hidden></div>

          <form id="b05-survey-form" action="${pageContext.request.contextPath}/jp/machiriku/servlet/survey/SurveyAdd.action" method="POST" novalidate aria-labelledby="b05-page-title">
            <input type="hidden" id="b05-survey-id" name="surveyId" value="">
            <input type="hidden" id="b05-source-template-id" name="sourceTemplateId" value="">

            <section class="b05-card b05-section-card" aria-labelledby="b05-sec1-heading">
              <div class="b05-section-head">
                <h2 id="b05-sec1-heading" class="b05-section-title">
                  <span class="b05-section-num">1</span>対象店舗と基本情報
                </h2>
              </div>

              <div class="b05-field-stack">
                <div class="b05-field">
                  <label class="b05-field-label" for="b05-store-select">対象店舗・出店物件 <span class="b05-badge-req">必須</span></label>
                  <select id="b05-store-select" name="tenancySelect" class="b05-select" required aria-invalid="false" data-error="b05-store-error"></select>
                  <div id="b05-store-error" class="form-error-msg">対象の店舗・物件を選択してください。</div>
                </div>

                <div class="b05-template-banner">
                  <label class="b05-field-label" for="b05-template-select">業種別テンプレートから読み込む <span class="b05-badge-opt">任意</span></label>
                  <div class="b05-template-controls">
                    <select id="b05-template-select" class="b05-select">
                      <option value="">テンプレートを選択してください…</option>
                    </select>
                    <button type="button" id="b05-apply-template-btn" class="b05-btn b05-btn-secondary b05-btn-sm" disabled>テンプレートを適用</button>
                  </div>
                  <div id="b05-template-note" class="b05-template-preview-note" hidden></div>
                </div>

                <div class="b05-field">
                  <div class="b05-field-label-row">
                    <label class="b05-field-label" for="b05-title">アンケートタイトル <span class="b05-badge-req">必須</span></label>
                    <span id="b05-title-counter" class="b05-char-counter">0 / 200</span>
                  </div>
                  <input id="b05-title" type="text" name="title" class="b05-input" required maxlength="200" aria-invalid="false" data-error="b05-title-error" placeholder="例: ご来店アンケート">
                  <div id="b05-title-error" class="form-error-msg">アンケートタイトルを1〜200文字で入力してください。</div>
                </div>

                <div class="b05-field">
                  <div class="b05-field-label-row">
                    <label class="b05-field-label" for="b05-description">お客様への案内文 <span class="b05-badge-opt">任意</span></label>
                    <span id="b05-desc-counter" class="b05-char-counter">0 / 500</span>
                  </div>
                  <textarea id="b05-description" name="description" class="b05-textarea auto-grow-textarea" maxlength="500" rows="3" aria-invalid="false" data-error="b05-desc-error" placeholder="例: 本日はご来店ありがとうございます。より良いお店づくりのため、1分ほどご感想をお聞かせください。"></textarea>
                  <div id="b05-desc-error" class="form-error-msg">案内文は500文字以内で入力してください。</div>
                </div>

                <div class="b05-field-row-2">
                  <div class="b05-field">
                    <div class="b05-field-label-row">
                      <label class="b05-field-label" for="b05-coupon-select">回答お礼クーポン <span class="b05-badge-opt">任意</span></label>
                      <a id="b05-new-coupon-link" class="b05-new-coupon-btn" href="${pageContext.request.contextPath}/jp/machiriku/servlet/coupon/CouponAdd.action" target="_blank" rel="noopener noreferrer" aria-label="クーポンを新規作成する（別タブで開く）">
                        <span>クーポンを新規作成する</span>
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
                      </a>
                    </div>
                    <select id="b05-coupon-select" name="rewardCouponId" class="b05-select">
                      <option value="">お礼クーポンを設定しない</option>
                    </select>
                  </div>
                  <div class="b05-field">
                    <div class="b05-field-label-row">
                      <label class="b05-field-label" for="b05-ends-at">公開終了日時 <span class="b05-badge-opt">任意</span></label>
                    </div>
                    <input id="b05-ends-at" type="datetime-local" name="endsAt" class="b05-input" aria-invalid="false" data-error="b05-ends-error">
                    <div id="b05-ends-error" class="form-error-msg">公開終了日時は現在時刻より後の日時を指定してください。</div>
                  </div>
                </div>
              </div>
            </section>

            <section class="b05-questions-section" aria-labelledby="b05-sec2-heading">
              <div class="b05-section-head b05-section-head-plain">
                <h2 id="b05-sec2-heading" class="b05-section-title">
                  <span class="b05-section-num">2</span>設問の設定（Q1固定 ＋ 独自設問 最大9問）
                </h2>
                <span id="b05-question-limit-note" class="b05-q-limit-label">現在 0 / 9 問</span>
              </div>

              <div class="b05-fixed-q1-card" aria-label="Q1 固定必須設問">
                <div class="b05-q1-top">
                  <div class="b05-q1-badges">
                    <span class="b05-q1-num-badge">Q1</span>
                    <span class="b05-badge-req">必須</span>
                  </div>
                  <span class="b05-q1-lock-pill">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" aria-hidden="true">
                      <rect x="3" y="11" width="18" height="11" rx="2"/>
                      <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                    </svg>
                    固定設問・編集不可
                  </span>
                </div>
                <div class="b05-q1-body">
                  <p class="b05-q1-question-text">本日の店舗の総合満足度をお聞かせください</p>
                  <span class="b05-q1-star-preview">
                    <span class="b05-q1-stars" aria-hidden="true">★★★★★</span>
                    <span>5段階評価</span>
                  </span>
                </div>
              </div>

              <div id="b05-questions-container" class="b05-questions-stack"></div>

              <button type="button" id="b05-add-question-btn" class="b05-btn-ghost-add"><span aria-hidden="true">＋</span> 独自設問を追加する</button>
            </section>
          </form>
        </div>

        <aside class="b05-sidebar" aria-label="設定サマリーと設計ガイド">
          <section class="b05-card b05-summary-card" aria-labelledby="b05-summary-heading">
            <h2 id="b05-summary-heading" class="b05-sidebar-title">設定サマリー</h2>
            <dl id="b05-summary-dl" class="b05-summary-list"></dl>
          </section>

          <details class="b05-guide-details">
            <summary class="b05-guide-summary">
              <span>回答率が上がる設計のコツ（4件）</span>
              <svg class="b05-guide-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>
            </summary>
            <div class="b05-guide-body">
              <div class="b05-guide-item">
                <div class="b05-guide-ng">NG: 自由記述ばかりの設問</div>
                <div class="b05-guide-ok">選択式で要点を聞き、自由記述は最後の1問・任意にすると負担が減ります。</div>
              </div>
              <div class="b05-guide-item">
                <div class="b05-guide-ng">NG: 「味と接客と価格はいかがですか？」</div>
                <div class="b05-guide-ok">1問につき1テーマに分けると、改善ポイントが明確に集計できます。</div>
              </div>
              <div class="b05-guide-item">
                <div class="b05-guide-ng">NG: 必須設問で当てはまる選択肢がない</div>
                <div class="b05-guide-ok">必須設問には「その他」「特になし」を含めることで、回答者の途中離脱を防げます。</div>
              </div>
              <div class="b05-guide-item">
                <div class="b05-guide-ng">NG: 10問以上で回答に5分かかる</div>
                <div class="b05-guide-ok">Q1を含め3〜5問（約1分）に絞ると回答率が大きく上がります。</div>
              </div>
            </div>
          </details>
        </aside>
      </div>

      <div id="b05-sticky-footer" class="b05-sticky-footer-bar">
        <div class="b05-sticky-footer-inner">
          <div class="b05-footer-left">
            <a class="b05-btn b05-btn-secondary" href="${pageContext.request.contextPath}/jp/machiriku/servlet/survey/SurveyManage.action">一覧へ戻る</a>
            <button type="button" id="b05-save-draft-btn" class="b05-btn b05-btn-secondary">下書き保存する</button>
          </div>
          <div class="b05-footer-right">
            <button type="submit" form="b05-survey-form" id="b05-to-preview-btn" class="b05-btn b05-btn-primary">保存して公開前プレビューへ →</button>
          </div>
        </div>
      </div>
    </section>

<jsp:include page="/WEB-INF/views/common/portal_footer.jsp">
  <jsp:param name="pageScreenId" value="s23" />
  <jsp:param name="assetVersion" value="20261226_support_s21_mvc_v1" />
</jsp:include>
