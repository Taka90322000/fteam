<%@ page language="java" contentType="text/html; charset=UTF-8" pageEncoding="UTF-8"%>
<jsp:include page="/WEB-INF/views/common/portal_header.jsp">
  <jsp:param name="title" value="開店の相談 | マチリク" />
  <jsp:param name="description" value="宇都宮市中心市街地での出店に向けて、内装・設備・補助金の専門サポートを利用できます。" />
  <jsp:param name="pageScreenId" value="s21" />
  <jsp:param name="assetVersion" value="20261226_support_s21_mvc_v1" />
</jsp:include>

    <section class="screen-view s21-view" id="s21-section" data-screen="S21">
      <div class="s21-shell">
        <nav class="s21-breadcrumb" aria-label="パンくずリスト">
          <ol>
            <li><a href="${pageContext.request.contextPath}/index.jsp#s01">ホーム</a></li>
            <li class="s21-breadcrumb-sep" aria-hidden="true">›</li>
            <li><a href="${pageContext.request.contextPath}/jp/machiriku/servlet/support/SupportService.action" aria-current="page">開店支援</a></li>
          </ol>
        </nav>

        <header class="s21-page-head">
          <h1 class="s21-page-title">開店の相談</h1>
          <p class="s21-page-sub">宇都宮市中心市街地での出店に向けて、内装・設備・補助金の専門サポートを利用できます。</p>
        </header>

        <div id="s21-role-notice" class="role-switch-notice" hidden>
          <span data-role-notice-text></span>
          <button type="button" id="s21-role-switch-btn" class="btn-primary btn-sm">出店事業主に切り替える</button>
        </div>

        <section class="s21-support-grid" aria-label="開店支援メニュー">
          <article class="s21-support-card">
            <div class="s21-card-top-row">
              <div class="s21-card-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" focusable="false">
                  <path d="M3 21h18"></path>
                  <path d="M5 21V7l8-4v18"></path>
                  <path d="M19 21V11l-6-4"></path>
                  <path d="M9 9v.01"></path>
                  <path d="M9 12v.01"></path>
                  <path d="M9 15v.01"></path>
                </svg>
              </div>
              <span class="s21-cat-tag">内装・施工</span>
            </div>
            <h2 class="s21-card-title">店舗内装設計・リノベーション</h2>
            <span class="s21-card-highlight">概算見積もり無料</span>
            <p class="s21-card-desc">宇都宮市内の商業店舗実績が豊富な設計・工務店ネットワークをご紹介。物件の条件に合わせた改装プランをご提案します。</p>
            <ul class="s21-card-points">
              <li><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><polyline points="20 6 9 17 4 12"></polyline></svg><span>現地確認・概算見積もりに対応</span></li>
              <li><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><polyline points="20 6 9 17 4 12"></polyline></svg><span>飲食・物販・サロン等の施工実績</span></li>
            </ul>
            <div class="s21-card-cta-wrap">
              <button type="button" class="s21-btn-card s21-btn-card-outline" data-s21-consult="店舗内装設計・リノベーション">相談を申し込む</button>
            </div>
          </article>

          <article class="s21-support-card">
            <div class="s21-card-top-row">
              <div class="s21-card-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" focusable="false">
                  <rect x="4" y="3" width="16" height="18" rx="2"></rect>
                  <line x1="4" y1="10" x2="20" y2="10"></line>
                  <line x1="8" y1="6.5" x2="8.01" y2="6.5"></line>
                  <line x1="8" y1="14" x2="8" y2="17"></line>
                </svg>
              </div>
              <span class="s21-cat-tag">設備・リース</span>
            </div>
            <h2 class="s21-card-title">厨房機器・什器リース</h2>
            <span class="s21-card-highlight">初期投資を抑えて導入</span>
            <p class="s21-card-desc">製氷機・冷凍冷蔵庫・フライヤーなどの厨房機器を月額サブスクリプションで導入でき、開業時の資金負担を軽減します。</p>
            <ul class="s21-card-points">
              <li><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><polyline points="20 6 9 17 4 12"></polyline></svg><span>製氷機・冷凍冷蔵庫・フライヤー完備</span></li>
              <li><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><polyline points="20 6 9 17 4 12"></polyline></svg><span>保守・交換サポート付きプランあり</span></li>
            </ul>
            <div class="s21-card-cta-wrap">
              <button type="button" class="s21-btn-card s21-btn-card-outline" id="s21-btn-open-catalog">カタログを見る</button>
            </div>
          </article>

          <article class="s21-support-card is-featured">
            <div class="s21-card-top-row">
              <div class="s21-card-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" focusable="false">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                  <polyline points="14 2 14 8 20 8"></polyline>
                  <line x1="9" y1="15" x2="15" y2="15"></line>
                  <line x1="9" y1="11" x2="13" y2="11"></line>
                </svg>
              </div>
              <span class="s21-cat-tag">資金・補助金</span>
            </div>
            <h2 class="s21-card-title">宇都宮市中心市街地創業補助金</h2>
            <span class="s21-card-highlight">最大150万円の改装費補助</span>
            <p class="s21-card-desc">空き店舗活用を対象とした補助金の要件確認から申請書類の作成まで、専門の税理士が伴走してサポートします。</p>
            <ul class="s21-card-points">
              <li><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><polyline points="20 6 9 17 4 12"></polyline></svg><span>補助対象要件の事前チェック</span></li>
              <li><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><polyline points="20 6 9 17 4 12"></polyline></svg><span>専門税理士による申請書類サポート</span></li>
            </ul>
            <div class="s21-card-cta-wrap">
              <button type="button" class="s21-btn-card s21-btn-card-primary" data-s21-consult="宇都宮市中心市街地創業補助金">補助金について相談する</button>
            </div>
          </article>
        </section>

        <section class="s21-bundle-banner" aria-label="まとめて相談">
          <div class="s21-bundle-copy">
            <h2>どれから進めればよいか迷っている方へ</h2>
            <p>内装・設備・補助金の組み合わせや進め方を、検討段階に合わせてまとめて相談できます（無料）。</p>
          </div>
          <button type="button" class="s21-btn-bundle" data-s21-consult="内装・設備・補助金のまとめて相談">まとめて相談する</button>
        </section>
      </div>

      <dialog class="s21-dialog" id="s21-consult-dialog" closedby="any" aria-labelledby="s21-consult-modal-title">
        <div class="s21-modal-panel">
          <div class="s21-modal-header">
            <h3 id="s21-consult-modal-title">相談を申し込む</h3>
            <button type="button" class="s21-modal-close-btn" data-s21-close-dialog="s21-consult-dialog" aria-label="閉じる">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
            </button>
          </div>
          <div class="s21-modal-body">
            <form id="s21-consult-form">
              <div class="s21-form-group">
                <label class="s21-form-label" for="s21-consult-topic">相談メニュー</label>
                <select id="s21-consult-topic" name="topic" class="s21-form-control s21-select">
                  <option value="店舗内装設計・リノベーション">店舗内装設計・リノベーション</option>
                  <option value="厨房機器・什器リース">厨房機器・什器リース</option>
                  <option value="宇都宮市中心市街地創業補助金">宇都宮市中心市街地創業補助金</option>
                  <option value="内装・設備・補助金のまとめて相談">内装・設備・補助金のまとめて相談</option>
                </select>
              </div>
              <div class="s21-form-group">
                <label class="s21-form-label" for="s21-consult-property">検討中の物件（任意）</label>
                <input type="text" id="s21-consult-property" name="propertyTitle" class="s21-form-control" list="s21-property-datalist" placeholder="例：オリオン通りサウスビル 1階/101" maxlength="120" />
                <datalist id="s21-property-datalist"></datalist>
              </div>
              <div class="s21-form-group">
                <label class="s21-form-label" for="s21-consult-note">相談内容・ご質問</label>
                <textarea id="s21-consult-note" name="note" class="s21-form-control" placeholder="業種や開業予定時期、気になっている点をご記入ください。" maxlength="1000"></textarea>
              </div>
              <div class="s21-modal-actions">
                <button type="button" class="s21-btn-modal-cancel" data-s21-close-dialog="s21-consult-dialog">キャンセル</button>
                <button type="submit" class="s21-btn-modal-submit">この内容で申し込む</button>
              </div>
            </form>
          </div>
        </div>
      </dialog>

      <dialog class="s21-dialog" id="s21-catalog-dialog" closedby="any" aria-labelledby="s21-catalog-modal-title">
        <div class="s21-modal-panel">
          <div class="s21-modal-header">
            <h3 id="s21-catalog-modal-title">厨房機器・什器リース カタログ（抜粋）</h3>
            <button type="button" class="s21-modal-close-btn" data-s21-close-dialog="s21-catalog-dialog" aria-label="閉じる" autofocus>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
            </button>
          </div>
          <div class="s21-modal-body">
            <ul class="s21-catalog-list">
              <li class="s21-catalog-item">
                <div class="s21-catalog-info">
                  <strong>アンダーカウンター製氷機（25kg）</strong>
                  <span>保守点検付き・カフェ／バー向け</span>
                </div>
                <span class="s21-catalog-price">月額 ¥6,800〜</span>
              </li>
              <li class="s21-catalog-item">
                <div class="s21-catalog-info">
                  <strong>業務用 縦型冷凍冷蔵庫（4ドア）</strong>
                  <span>省エネインバーター・搬入設置対応</span>
                </div>
                <span class="s21-catalog-price">月額 ¥11,500〜</span>
              </li>
              <li class="s21-catalog-item">
                <div class="s21-catalog-info">
                  <strong>卓上・自立ガスフライヤー（18L）</strong>
                  <span>飲食店・惣菜デリ向け</span>
                </div>
                <span class="s21-catalog-price">月額 ¥5,900〜</span>
              </li>
              <li class="s21-catalog-item">
                <div class="s21-catalog-info">
                  <strong>対面冷蔵ショーケース（900mm）</strong>
                  <span>ベーカリー・スイーツ・デリ向け</span>
                </div>
                <span class="s21-catalog-price">月額 ¥9,200〜</span>
              </li>
            </ul>
            <div class="s21-modal-actions">
              <button type="button" class="s21-btn-modal-cancel" data-s21-close-dialog="s21-catalog-dialog">閉じる</button>
              <button type="button" class="s21-btn-modal-submit" id="s21-btn-catalog-to-consult">リースを相談する</button>
            </div>
          </div>
        </div>
      </dialog>

      <div class="s21-snackbar" id="s21-snackbar" popover="manual"></div>
      <div class="sr-only" id="s21-live-announcer" role="status" aria-live="polite" aria-atomic="true"></div>
    </section>

<jsp:include page="/WEB-INF/views/common/portal_footer.jsp">
  <jsp:param name="pageScreenId" value="s21" />
  <jsp:param name="assetVersion" value="20261226_support_s21_mvc_v1" />
</jsp:include>
