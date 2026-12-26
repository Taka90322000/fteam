<%@ page language="java" contentType="text/html; charset=UTF-8" pageEncoding="UTF-8"%>
<%@ page import="java.time.LocalDate,java.time.format.DateTimeFormatter,jp.machiriku.tool.Html" %>
<%
  LocalDate today = LocalDate.now();
  LocalDate defaultExpire = today.plusMonths(1);
  String todayIso = today.format(DateTimeFormatter.ISO_LOCAL_DATE);
  String defaultExpireIso = defaultExpire.format(DateTimeFormatter.ISO_LOCAL_DATE);
  String defaultExpireJp = defaultExpire.getYear() + "年" + defaultExpire.getMonthValue() + "月" + defaultExpire.getDayOfMonth() + "日まで有効";
  String defaultExpireSlash = defaultExpireIso.replace('-', '/');
%>
<jsp:include page="/WEB-INF/views/common/portal_header.jsp">
  <jsp:param name="title" value="クーポンをつくる | マチリク" />
  <jsp:param name="description" value="出店店舗の割引率・割引額・無料サービスクーポンを作成し、投票住民・アンケート回答者・登録住民へ配布します。" />
  <jsp:param name="pageScreenId" value="s29" />
  <jsp:param name="assetVersion" value="20261226_support_s21_mvc_v1" />
</jsp:include>

    <section id="s29-section" class="screen-view s29-view" data-screen="S29">
      <div class="s29-shell">
        <nav class="s29-breadcrumb" aria-label="パンくずリスト">
          <a class="s29-breadcrumb-link" href="${pageContext.request.contextPath}/index.jsp#s01">ホーム</a>
          <span class="s29-breadcrumb-sep" aria-hidden="true">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
          </span>
          <a class="s29-breadcrumb-link" href="${pageContext.request.contextPath}/jp/machiriku/servlet/coupon/CouponManage.action">クーポン管理</a>
          <span class="s29-breadcrumb-sep" aria-hidden="true">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
          </span>
          <span class="s29-breadcrumb-current" aria-current="page">クーポンをつくる</span>
        </nav>

        <div class="s29-page-head">
          <h1 class="s29-page-title" id="s29-page-title">クーポンをつくる</h1>
        </div>

        <div id="s29-role-notice" class="role-switch-notice" hidden>
          <span data-role-notice-text></span>
          <button type="button" id="s29-role-switch-btn" class="btn-primary btn-sm">出店事業主に切り替える</button>
        </div>

        <div class="s29-issued-banner" id="s29-issued-banner" role="status" hidden>
          <div class="s29-issued-banner-text">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
            <span id="s29-issued-banner-msg">クーポンを発行しました</span>
          </div>
          <div class="s29-issued-banner-actions">
            <a class="s29-issued-link-btn" href="${pageContext.request.contextPath}/jp/machiriku/servlet/coupon/CouponManage.action">クーポン管理を見る</a>
            <button type="button" class="s29-issued-reset-btn" id="s29-reset-form-btn">続けてもう1件つくる</button>
          </div>
        </div>

        <div id="s29-error-announcer" class="sr-only" aria-live="polite"></div>

        <form id="s29-coupon-form" action="${pageContext.request.contextPath}/jp/machiriku/servlet/coupon/CouponAdd.action" method="POST" novalidate aria-labelledby="s29-page-title">
          <div class="s29-workspace-grid">
            <div class="s29-form-column">
              <!-- Section 1 -->
              <section class="s29-section-card" aria-labelledby="s29-sec-1-title">
                <div class="s29-section-head">
                  <span class="s29-section-num" aria-hidden="true">1</span>
                  <h2 class="s29-section-title" id="s29-sec-1-title">対象店舗と特典内容</h2>
                </div>

                <div class="s29-field-stack">
                  <div class="s29-field">
                    <label class="s29-field-label" for="s29-prop-select">対象店舗 <span class="s29-badge-req">必須</span></label>
                    <div class="s29-select-wrap">
                      <select id="s29-prop-select" name="propId" class="s29-select-control" required aria-invalid="false" data-error="s29-prop-error"><option value="">店舗を読み込み中…</option></select>
                      <span class="s29-select-chevron" aria-hidden="true">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
                      </span>
                    </div>
                    <div class="s29-error-msg" id="s29-prop-error" hidden>対象店舗を選択してください。</div>
                  </div>

                  <fieldset class="s29-field s29-fieldset">
                    <legend class="s29-field-label">クーポン種別 <span class="s29-badge-req">必須</span></legend>
                    <div class="s29-segmented">
                      <input class="sr-only s29-seg-input" type="radio" id="s29-type-percent" name="type" value="percent" checked>
                      <label class="s29-seg-btn" for="s29-type-percent">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="19" y1="5" x2="5" y2="19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/></svg>
                        割引率
                      </label>

                      <input class="sr-only s29-seg-input" type="radio" id="s29-type-amount" name="type" value="amount">
                      <label class="s29-seg-btn" for="s29-type-amount">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3l6 9 6-9"/><path d="M6 12h12"/><path d="M6 16h12"/><path d="M12 12v9"/></svg>
                        割引額
                      </label>

                      <input class="sr-only s29-seg-input" type="radio" id="s29-type-service" name="type" value="service">
                      <label class="s29-seg-btn" for="s29-type-service">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 12 20 22 4 22 4 12"/><rect x="2" y="7" width="20" height="5"/><line x1="12" y1="22" x2="12" y2="7"/><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"/><path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"/></svg>
                        無料サービス
                      </label>
                    </div>
                  </fieldset>

                  <div class="s29-field">
                    <label class="s29-field-label" for="s29-benefit-input" id="s29-benefit-label">割引率 <span class="s29-badge-req">必須</span></label>
                    <div class="s29-input-with-unit" id="s29-benefit-input-wrap">
                      <input id="s29-benefit-input" name="benefitValue" type="number" inputmode="numeric" min="1" max="99" step="1" class="s29-control" value="10" placeholder="10" required aria-invalid="false" data-error="s29-benefit-error">
                      <span class="s29-input-unit" id="s29-benefit-unit" aria-hidden="true">% OFF</span>
                    </div>
                    <div class="s29-chip-row" id="s29-benefit-presets" role="group" aria-label="よく使われる特典の候補"></div>
                    <div class="s29-error-msg" id="s29-benefit-error" hidden>割引・サービス内容を入力してください。</div>
                  </div>

                  <div class="s29-field">
                    <div class="s29-field-label-row">
                      <label class="s29-field-label" for="s29-title-input">クーポンタイトル <span class="s29-badge-req">必須</span></label>
                      <span class="s29-char-counter" id="s29-title-counter">0 / 40</span>
                    </div>
                    <input id="s29-title-input" name="title" type="text" maxlength="40" class="s29-control" placeholder="例: 【オープン感謝】全品10% OFFクーポン" required aria-invalid="false" data-error="s29-title-error">
                    <div class="s29-error-msg" id="s29-title-error" hidden>クーポンタイトルを入力してください。</div>
                  </div>
                </div>
              </section>

              <!-- Section 2 -->
              <section class="s29-section-card" aria-labelledby="s29-sec-2-title">
                <div class="s29-section-head">
                  <span class="s29-section-num" aria-hidden="true">2</span>
                  <h2 class="s29-section-title" id="s29-sec-2-title">配布対象と有効期間</h2>
                </div>

                <div class="s29-field-stack">
                  <fieldset class="s29-field s29-fieldset">
                    <legend class="s29-field-label">配布対象 <span class="s29-badge-req">必須</span></legend>
                    <div class="s29-target-grid">
                      <input class="sr-only s29-target-input" type="radio" id="s29-target-voters" name="targetType" value="all_voters" checked>
                      <label class="s29-target-card" for="s29-target-voters">
                        <span class="s29-target-left">
                          <span class="s29-radio-dot" aria-hidden="true"></span>
                          <span class="s29-target-copy">
                            <span class="s29-target-title">この空き店舗に投票した住民</span>
                            <span class="s29-target-sub">出店を待っていた地域住民へ一斉配布</span>
                          </span>
                        </span>
                        <span class="s29-target-reach" id="s29-reach-voters">対象 0人</span>
                      </label>

                      <input class="sr-only s29-target-input" type="radio" id="s29-target-survey" name="targetType" value="survey_respondent">
                      <label class="s29-target-card" for="s29-target-survey">
                        <span class="s29-target-left">
                          <span class="s29-radio-dot" aria-hidden="true"></span>
                          <span class="s29-target-copy">
                            <span class="s29-target-title">来店後アンケートの回答者</span>
                            <span class="s29-target-sub">来店アンケート画面のお礼クーポンに設定可能</span>
                          </span>
                        </span>
                        <span class="s29-target-reach is-auto">回答時に自動付与</span>
                      </label>

                      <input class="sr-only s29-target-input" type="radio" id="s29-target-citizens" name="targetType" value="all_citizens">
                      <label class="s29-target-card" for="s29-target-citizens">
                        <span class="s29-target-left">
                          <span class="s29-radio-dot" aria-hidden="true"></span>
                          <span class="s29-target-copy">
                            <span class="s29-target-title">マチリク登録住民全員</span>
                            <span class="s29-target-sub">宇都宮市内の登録住民へ広くお知らせ</span>
                          </span>
                        </span>
                        <span class="s29-target-reach">対象 約1,200人</span>
                      </label>
                    </div>
                  </fieldset>

                  <div class="s29-field-row-2">
                    <div class="s29-field">
                      <label class="s29-field-label" for="s29-limit-input">発行上限枚数 <span class="s29-badge-sys">利用先着</span></label>
                      <div class="s29-input-with-unit">
                        <input id="s29-limit-input" name="maxLimit" type="number" inputmode="numeric" min="1" max="10000" step="1" class="s29-control" value="100" aria-invalid="false" data-error="s29-limit-error">
                        <span class="s29-input-unit" id="s29-limit-unit" aria-hidden="true">枚</span>
                      </div>
                      <div class="s29-chip-row s29-limit-options">
                        <label class="s29-inline-check" for="s29-unlimited-check">
                          <input type="checkbox" id="s29-unlimited-check" name="unlimited">
                          <span>上限なし</span>
                        </label>
                      </div>
                      <div class="s29-error-msg" id="s29-limit-error" hidden>1〜10,000の整数を入力してください。</div>
                    </div>

                    <div class="s29-field">
                      <label class="s29-field-label" for="s29-expire-input">有効期限 <span class="s29-badge-req">必須</span></label>
                      <input id="s29-expire-input" name="expireDate" type="date" class="s29-control" min="<%= Html.escape(todayIso) %>" value="<%= Html.escape(defaultExpireIso) %>" required aria-invalid="false" data-error="s29-expire-error">
                      <div class="s29-chip-row" role="group" aria-label="有効期限のクイック設定">
                        <button type="button" class="s29-preset-chip is-active" data-s29-months="1" aria-pressed="true">1ヶ月後</button>
                        <button type="button" class="s29-preset-chip" data-s29-months="3" aria-pressed="false">3ヶ月後</button>
                        <button type="button" class="s29-preset-chip" data-s29-months="6" aria-pressed="false">半年後</button>
                      </div>
                      <div class="s29-error-msg" id="s29-expire-error" hidden>本日以降の日付を選択してください。</div>
                    </div>
                  </div>
                </div>
              </section>

              <!-- Section 3 -->
              <section class="s29-section-card" aria-labelledby="s29-sec-3-title">
                <div class="s29-section-head">
                  <span class="s29-section-num" aria-hidden="true">3</span>
                  <h2 class="s29-section-title" id="s29-sec-3-title">利用条件</h2>
                </div>

                <div class="s29-field-stack">
                  <div class="s29-field-row-2">
                    <fieldset class="s29-field s29-fieldset">
                      <legend class="s29-field-label">利用回数 <span class="s29-badge-sys">自動制限</span></legend>
                      <div class="s29-segmented s29-segmented-2">
                        <input class="sr-only s29-seg-input" type="radio" id="s29-usage-once" name="usageMode" value="once" checked>
                        <label class="s29-seg-btn" for="s29-usage-once">1人1回まで</label>

                        <input class="sr-only s29-seg-input" type="radio" id="s29-usage-multi" name="usageMode" value="multi">
                        <label class="s29-seg-btn" for="s29-usage-multi">期間中何度でも</label>
                      </div>
                    </fieldset>

                    <div class="s29-field">
                      <label class="s29-field-label" for="s29-min-spend-input">最低利用金額 <span class="s29-badge-staff">店頭確認</span></label>
                      <div class="s29-input-with-unit">
                        <input id="s29-min-spend-input" name="minSpend" type="number" inputmode="numeric" min="0" max="100000" step="100" class="s29-control" placeholder="指定なし" aria-invalid="false" data-error="s29-min-spend-error">
                        <span class="s29-input-unit" aria-hidden="true">円以上</span>
                      </div>
                      <div class="s29-chip-row" role="group" aria-label="最低利用金額の候補">
                        <button type="button" class="s29-preset-chip is-active" data-s29-min-spend="" aria-pressed="true">指定なし</button>
                        <button type="button" class="s29-preset-chip" data-s29-min-spend="500" aria-pressed="false">500円</button>
                        <button type="button" class="s29-preset-chip" data-s29-min-spend="1000" aria-pressed="false">1,000円</button>
                        <button type="button" class="s29-preset-chip" data-s29-min-spend="1500" aria-pressed="false">1,500円</button>
                        <button type="button" class="s29-preset-chip" data-s29-min-spend="2000" aria-pressed="false">2,000円</button>
                      </div>
                      <div class="s29-error-msg" id="s29-min-spend-error" hidden>0以上の金額を入力してください。</div>
                    </div>
                  </div>

                  <fieldset class="s29-field s29-fieldset">
                    <legend class="s29-field-label">店頭での適用ルール <span class="s29-badge-staff">複数選択可</span></legend>
                    <div class="s29-rule-toggle-grid">
                      <input class="sr-only s29-rule-input" type="checkbox" id="s29-rule-0" name="rules" value="他クーポン併用不可" checked>
                      <label class="s29-rule-toggle" for="s29-rule-0">
                        <span class="s29-rule-check-icon" aria-hidden="true"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg></span>
                        <span>他クーポン併用不可</span>
                      </label>

                      <input class="sr-only s29-rule-input" type="checkbox" id="s29-rule-1" name="rules" value="店内飲食限定">
                      <label class="s29-rule-toggle" for="s29-rule-1">
                        <span class="s29-rule-check-icon" aria-hidden="true"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg></span>
                        <span>店内飲食限定</span>
                      </label>

                      <input class="sr-only s29-rule-input" type="checkbox" id="s29-rule-2" name="rules" value="平日限定">
                      <label class="s29-rule-toggle" for="s29-rule-2">
                        <span class="s29-rule-check-icon" aria-hidden="true"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg></span>
                        <span>平日限定</span>
                      </label>

                      <input class="sr-only s29-rule-input" type="checkbox" id="s29-rule-3" name="rules" value="ランチ限定">
                      <label class="s29-rule-toggle" for="s29-rule-3">
                        <span class="s29-rule-check-icon" aria-hidden="true"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg></span>
                        <span>ランチ限定</span>
                      </label>

                      <input class="sr-only s29-rule-input" type="checkbox" id="s29-rule-4" name="rules" value="1グループ1枚まで">
                      <label class="s29-rule-toggle" for="s29-rule-4">
                        <span class="s29-rule-check-icon" aria-hidden="true"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg></span>
                        <span>1グループ1枚まで</span>
                      </label>
                    </div>
                  </fieldset>

                  <div class="s29-field">
                    <div class="s29-field-label-row">
                      <label class="s29-field-label" for="s29-condition-note-input">その他の補足 <span class="s29-badge-opt">任意</span></label>
                      <span class="s29-char-counter" id="s29-note-counter">0 / 60</span>
                    </div>
                    <input id="s29-condition-note-input" name="conditionNote" type="text" maxlength="60" class="s29-control" placeholder="例: セットメニュー・物販は対象外">
                  </div>
                </div>
              </section>
            </div>

            <!-- Right: Sticky Live Preview & Action -->
            <aside class="s29-preview-column" aria-label="住民側の表示プレビューと発行">
              <div class="s29-preview-box">
                <div class="s29-preview-label">
                  <span>住民側の表示プレビュー</span>
                  <span class="s29-preview-device-tag">スマホ表示</span>
                </div>

                <div class="s29-ticket">
                  <div class="s29-ticket-top">
                    <div class="s29-ticket-store" id="s29-pv-store">店舗名を読み込み中…</div>
                    <div class="s29-ticket-benefit" id="s29-pv-benefit">10% OFF</div>
                  </div>

                  <div class="s29-ticket-divider" aria-hidden="true">
                    <div class="s29-ticket-dash"></div>
                  </div>

                  <div class="s29-ticket-body">
                    <p class="s29-ticket-title is-placeholder" id="s29-pv-title">クーポンタイトルがここに表示されます</p>

                    <div class="s29-ticket-meta">
                      <div class="s29-ticket-meta-row">
                        <svg class="s29-ticket-meta-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                        <span id="s29-pv-expire"><%= Html.escape(defaultExpireJp) %></span>
                      </div>
                      <div class="s29-ticket-limit-note" id="s29-pv-limit-row">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                        <span id="s29-pv-limit">利用先着100枚（利用順・上限到達で終了）</span>
                      </div>
                      <div class="s29-ticket-cond-list" id="s29-pv-cond-tags"></div>
                      <div class="s29-ticket-cond-note" id="s29-pv-cond-note" hidden></div>
                    </div>

                    <div class="s29-ticket-cta-mock">店舗で提示して使う</div>
                  </div>
                </div>

                <dl class="s29-summary-list">
                  <div class="s29-summary-row">
                    <dt class="s29-summary-key">配布対象</dt>
                    <dd class="s29-summary-val" id="s29-sum-target">投票した住民（0人）</dd>
                  </div>
                  <div class="s29-summary-row">
                    <dt class="s29-summary-key">発行上限</dt>
                    <dd class="s29-summary-val" id="s29-sum-limit">利用先着 100枚</dd>
                  </div>
                  <div class="s29-summary-row">
                    <dt class="s29-summary-key">有効期限</dt>
                    <dd class="s29-summary-val" id="s29-sum-expire"><%= Html.escape(defaultExpireSlash) %></dd>
                  </div>
                  <div class="s29-summary-row">
                    <dt class="s29-summary-key">利用回数</dt>
                    <dd class="s29-summary-val" id="s29-sum-usage">1人1回まで（自動制限）</dd>
                  </div>
                  <div class="s29-summary-row">
                    <dt class="s29-summary-key">最低利用金額</dt>
                    <dd class="s29-summary-val" id="s29-sum-min-spend">指定なし</dd>
                  </div>
                  <div class="s29-summary-row">
                    <dt class="s29-summary-key">店頭確認ルール</dt>
                    <dd class="s29-summary-val" id="s29-sum-rules">他クーポン併用不可</dd>
                  </div>
                </dl>

                <div class="s29-action-stack">
                  <button type="submit" class="s29-btn-primary" id="s29-submit-btn">
                    入力内容を確認する
                  </button>
                  <a class="s29-btn-secondary s29-btn-link" href="${pageContext.request.contextPath}/jp/machiriku/servlet/coupon/CouponManage.action">クーポン管理へ戻る</a>
                </div>
              </div>
            </aside>
          </div>
        </form>

        <dialog class="s29-confirm-dialog" id="s29-confirm-modal" closedby="any" aria-labelledby="s29-modal-title">
          <div class="s29-modal-panel">
            <h2 class="s29-modal-title" id="s29-modal-title">この内容で発行・配布を開始しますか？</h2>
            <p class="s29-modal-desc" id="s29-modal-desc">発行すると、選択した配布対象へすぐにクーポンが公開されます。</p>
            <dl class="s29-modal-summary" id="s29-modal-summary"></dl>
            <form method="dialog" class="s29-modal-actions">
              <button type="submit" value="cancel" class="s29-btn-secondary" id="s29-modal-cancel" autofocus>修正に戻る</button>
              <button type="submit" value="confirm" class="s29-btn-primary" id="s29-modal-confirm">発行・配布開始</button>
            </form>
          </div>
        </dialog>
      </div>
    </section>

<jsp:include page="/WEB-INF/views/common/portal_footer.jsp">
  <jsp:param name="pageScreenId" value="s29" />
  <jsp:param name="assetVersion" value="20261226_support_s21_mvc_v1" />
</jsp:include>
