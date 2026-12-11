<%@ page language="java" contentType="text/html; charset=UTF-8" pageEncoding="UTF-8"%>
<jsp:include page="/WEB-INF/views/common/portal_header.jsp">
  <jsp:param name="title" value="来店アンケート作成・編集 | マチリク" />
  <jsp:param name="description" value="業種別テンプレートや独自設問（選択式・任意自由記述）を設定し、来店後アンケートを下書き保存します。" />
  <jsp:param name="pageScreenId" value="s23" />
  <jsp:param name="assetVersion" value="20261212_survey_v2" />
</jsp:include>

    <section id="b05-section" class="screen-view b05-view" data-screen="B05">
      <div class="page-header-banner" data-screen="B05">
        <nav class="breadcrumb-trail" aria-label="現在の位置">
          <a href="${pageContext.request.contextPath}/index.jsp#s01">ホーム</a>
          <span aria-hidden="true">/</span>
          <a href="${pageContext.request.contextPath}/jp/machiriku/servlet/survey/SurveyManage.action">来店アンケート管理</a>
          <span aria-hidden="true">/</span>
          <span id="b05-bc-current" aria-current="page">来店アンケート作成</span>
        </nav>
        <div class="page-title-row">
          <h1 id="b05-page-title" class="page-title">来店アンケート作成・編集</h1>
          <span class="badge-status status-reviewing">出店事業主</span>
        </div>
        <p class="page-description">必須の5段階満足度（Q1）に加え、最大9問の独自設問を作成できます。下書き（DRAFT）の間は何度でも編集でき、公開前プレビューから公開を確定します。</p>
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

      <div id="b05-editor-layout" class="o10-layout matching-two-col">
        <div class="o10-main-col">
          <div class="form-stepper-box matching-form-card">
            <div class="stepper-header">
              <div id="b05-edit-banner" class="matching-edit-banner" hidden>
                <span id="b05-edit-banner-text">下書きアンケートを編集中です</span>
                <a class="btn-secondary btn-xs" href="${pageContext.request.contextPath}/jp/machiriku/servlet/survey/SurveyAdd.action">新規作成に切り替え</a>
              </div>
              <h2 id="b05-form-heading" class="prop-target-heading">アンケート基本情報と設問の作成</h2>
              <p class="prop-target-sub">保存したアンケートはまず「下書き」として登録されます。公開前プレビュー画面で回答画面を確認してから公開できます。</p>
            </div>

            <div id="b05-form-error" class="b05-form-alert" role="alert" hidden></div>

            <form id="b05-survey-form" action="${pageContext.request.contextPath}/jp/machiriku/servlet/survey/SurveyAdd.action" method="POST" novalidate aria-labelledby="b05-form-heading">
              <input type="hidden" id="b05-survey-id" name="surveyId" value="">
              <input type="hidden" id="b05-source-template-id" name="sourceTemplateId" value="">

              <fieldset class="form-section-block form-fieldset-reset">
                <legend class="form-block-title">1. 対象店舗と基本情報</legend>

                <div class="form-group">
                  <label for="b05-store-select">対象店舗・出店物件 <span class="req-mark">*必須</span></label>
                  <select id="b05-store-select" name="tenancySelect" class="form-select" required aria-invalid="false" data-error="b05-store-error"></select>
                  <div id="b05-store-error" class="form-error-msg">対象の店舗・物件を選択してください。</div>
                </div>

                <div class="b05-template-box">
                  <div class="b05-template-head">
                    <label for="b05-template-select">業種別テンプレートから読み込む <span class="opt-mark">（任意）</span></label>
                    <span class="form-hint-text">業種に合う標準設問セットを読み込み、そのまま店舗に合わせて編集できます。</span>
                  </div>
                  <div class="b05-template-row">
                    <select id="b05-template-select" class="form-select">
                      <option value="">テンプレートを選択してください…</option>
                    </select>
                    <button type="button" id="b05-apply-template-btn" class="btn-secondary btn-sm">テンプレートを適用</button>
                  </div>
                </div>

                <div class="form-group">
                  <label for="b05-title">アンケートタイトル <span class="req-mark">*必須（最大200文字）</span></label>
                  <input id="b05-title" type="text" name="title" class="form-control" required maxlength="200" aria-invalid="false" aria-describedby="b05-title-hint" data-error="b05-title-error" placeholder="例: ご来店後の満足度・メニュー改善アンケート">
                  <div class="b05-field-meta">
                    <span id="b05-title-hint" class="form-hint-text">回答画面と管理一覧に表示される名称です。</span>
                    <span id="b05-title-counter" class="b05-char-counter">0 / 200</span>
                  </div>
                  <div id="b05-title-error" class="form-error-msg">アンケートタイトルを1〜200文字で入力してください。</div>
                </div>

                <div class="form-group">
                  <label for="b05-description">お客様への案内文 <span class="opt-mark">（任意・最大500文字）</span></label>
                  <textarea id="b05-description" name="description" class="form-control auto-grow-textarea" maxlength="500" rows="2" aria-invalid="false" aria-describedby="b05-desc-hint" data-error="b05-desc-error" placeholder="例: 本日はご来店ありがとうございます。1分ほどでご感想をお聞かせください。"></textarea>
                  <span id="b05-desc-hint" class="form-hint-text">回答フォーム上部に表示する挨拶文です。お礼クーポンの案内にも使えます。</span>
                  <div id="b05-desc-error" class="form-error-msg">案内文は500文字以内で入力してください。</div>
                </div>

                <div class="form-grid-2">
                  <div class="form-group">
                    <label for="b05-coupon-select">回答お礼クーポン <span class="opt-mark">（任意）</span></label>
                    <select id="b05-coupon-select" name="rewardCouponId" class="form-select">
                      <option value="">お礼クーポンを設定しない</option>
                    </select>
                    <span class="form-hint-text">設定すると、回答完了時に住民のクーポン一覧へ自動付与されます。</span>
                  </div>
                  <div class="form-group">
                    <label for="b05-ends-at">公開終了日時 <span class="opt-mark">（任意・未指定で無期限）</span></label>
                    <input id="b05-ends-at" type="datetime-local" name="endsAt" class="form-control" aria-invalid="false" aria-describedby="b05-ends-hint" data-error="b05-ends-error">
                    <span id="b05-ends-hint" class="form-hint-text">公開開始日時より後の日時のみ設定できます。</span>
                    <div id="b05-ends-error" class="form-error-msg">公開終了日時は現在時刻より後の日時を指定してください。</div>
                  </div>
                </div>
              </fieldset>

              <fieldset class="form-section-block form-fieldset-reset">
                <legend class="form-block-title">2. 設問の設定（Q1固定 ＋ 独自設問 最大9問）</legend>

                <div class="b05-fixed-q1-card" aria-label="Q1 固定必須設問">
                  <div class="b05-q-head">
                    <div class="b05-q-title-group">
                      <span class="badge-status status-voting">Q1 固定・必須</span>
                      <strong>本日の店舗の総合満足度をお聞かせください</strong>
                    </div>
                    <span class="qual-badge">5段階星評価（1〜5）</span>
                  </div>
                  <p class="form-hint-text">全店舗共通の総合評価項目です。回答時の1問目に自動表示され、削除や形式変更はできません。</p>
                </div>

                <div id="b05-questions-container" class="b05-questions-stack" aria-live="polite"></div>

                <div class="b05-add-q-bar">
                  <button type="button" id="b05-add-question-btn" class="btn-secondary">＋ 独自設問を追加する</button>
                  <span id="b05-question-limit-note" class="form-hint-text">現在 0 / 9 問（Q2〜Q10まで追加可能）</span>
                </div>
              </fieldset>

              <div class="form-actions-bar form-actions-split">
                <div class="matching-action-left">
                  <a class="btn-secondary" href="${pageContext.request.contextPath}/jp/machiriku/servlet/survey/SurveyManage.action">一覧へ戻る</a>
                  <button type="button" id="b05-save-draft-btn" class="btn-secondary">下書き保存する</button>
                </div>
                <button type="submit" id="b05-to-preview-btn" class="btn-primary">保存して公開前プレビューへ →</button>
              </div>
            </form>
          </div>
        </div>

        <aside class="o10-side-col" aria-label="作成状況とアンケート設計ガイド">
          <section class="detail-card o10-card" aria-labelledby="b05-summary-heading">
            <h2 id="b05-summary-heading" class="o10-card-heading">設定サマリー</h2>
            <dl id="b05-summary-dl" class="o10-summary-grid"></dl>
          </section>

          <section class="detail-card o10-card" aria-labelledby="b05-guide-heading">
            <h2 id="b05-guide-heading" class="o10-card-heading">悪いアンケートの例・設計ガイド</h2>
            <p class="matching-panel-lead">来店中・食後の短い時間で気持ちよく回答してもらうため、選択式中心で迷わない設問設計をおすすめします。</p>
            <ul class="b05-bad-example-list">
              <li class="b05-guide-item">
                <div class="b05-guide-ng"><span class="b05-tag-ng">NG</span> 自由記述ばかりの設問</div>
                <p class="b05-guide-good"><span class="b05-tag-ok">改善</span> まずは選択式で要点を聞き、自由記述は最後の1問・任意にする。</p>
              </li>
              <li class="b05-guide-item">
                <div class="b05-guide-ng"><span class="b05-tag-ng">NG</span> 「味と接客と価格はいかがですか？」</div>
                <p class="b05-guide-good"><span class="b05-tag-ok">改善</span> 1問につき1つのテーマに分け、どれを評価するか明確にする。</p>
              </li>
              <li class="b05-guide-item">
                <div class="b05-guide-ng"><span class="b05-tag-ng">NG</span> 選択肢が偏っている・当てはまる答えがない</div>
                <p class="b05-guide-good"><span class="b05-tag-ok">改善</span> 肯定〜中立〜改善をバランスよく用意し、最大8択以内で整理する。</p>
              </li>
              <li class="b05-guide-item">
                <div class="b05-guide-ng"><span class="b05-tag-ng">NG</span> 10問以上並べて回答に5分以上かかる</div>
                <p class="b05-guide-good"><span class="b05-tag-ok">改善</span> Q1を含め3〜5問（1分前後で完了）に絞ると回答率が向上します。</p>
              </li>
            </ul>
          </section>
        </aside>
      </div>
    </section>

<jsp:include page="/WEB-INF/views/common/portal_footer.jsp">
  <jsp:param name="pageScreenId" value="s23" />
  <jsp:param name="assetVersion" value="20261212_survey_v2" />
</jsp:include>
