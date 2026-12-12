/**
 * マチリク (Machiriku) - マスターデータ & 初期状態
 * 宇都宮市 空き店舗マッチング・地域需要プラットフォーム
 * 準拠: 企画書、画面設計書(33画面)、テーブル設計書(7大分類・27小分類、33テーブル)
 */
window.MACHIRIKU_DATA = (function() {
  // 7大分類・27小分類マスタ (マチリク_テーブル設計書3.xlsx 準拠)
  const CATEGORIES = [
    {
      id: "C01", code: "C01", name: "飲食", order: 1, color: "#e07a5f",
      subcategories: [
        { id: "I0101", code: "I0101", name: "カフェ・喫茶店", icon: "" },
        { id: "I0102", code: "I0102", name: "レストラン", icon: "" },
        { id: "I0103", code: "I0103", name: "ラーメン・麺類", icon: "" },
        { id: "I0104", code: "I0104", name: "定食・食堂", icon: "" },
        { id: "I0105", code: "I0105", name: "居酒屋・バー", icon: "" },
        { id: "I0106", code: "I0106", name: "弁当・テイクアウト", icon: "" },
        { id: "I0107", code: "I0107", name: "パン屋・ベーカリー", icon: "" }
      ]
    },
    {
      id: "C02", code: "C02", name: "小売", order: 2, color: "#3d5a80",
      subcategories: [
        { id: "I0201", code: "I0201", name: "コンビニ・小型スーパー", icon: "" },
        { id: "I0202", code: "I0202", name: "食料品・生鮮店", icon: "" },
        { id: "I0203", code: "I0203", name: "雑貨・生活用品店", icon: "" },
        { id: "I0204", code: "I0204", name: "衣料品・セレクトショップ", icon: "" },
        { id: "I0205", code: "I0205", name: "書店・文具店", icon: "" },
        { id: "I0206", code: "I0206", name: "花屋・フラワーショップ", icon: "" }
      ]
    },
    {
      id: "C03", code: "C03", name: "美容・健康", order: 3, color: "#81b29a",
      subcategories: [
        { id: "I0301", code: "I0301", name: "美容室・ヘアサロン", icon: "" },
        { id: "I0302", code: "I0302", name: "理容室・バーバー", icon: "" },
        { id: "I0303", code: "I0303", name: "ネイル・エステサロン", icon: "" },
        { id: "I0304", code: "I0304", name: "ジム・フィットネススタジオ", icon: "" }
      ]
    },
    {
      id: "C04", code: "C04", name: "教育・仕事", order: 4, color: "#2a9d8f",
      subcategories: [
        { id: "I0401", code: "I0401", name: "学習塾・スクール", icon: "" },
        { id: "I0402", code: "I0402", name: "コワーキングスペース", icon: "" }
      ]
    },
    {
      id: "C05", code: "C05", name: "趣味・娯楽", order: 5, color: "#f4a261",
      subcategories: [
        { id: "I0501", code: "I0501", name: "ゲーム・ホビーショップ", icon: "" },
        { id: "I0502", code: "I0502", name: "娯楽施設", icon: "" },
        { id: "I0503", code: "I0503", name: "文化・体験教室", icon: "" }
      ]
    },
    {
      id: "C06", code: "C06", name: "生活サービス", order: 6, color: "#6d597a",
      subcategories: [
        { id: "I0601", code: "I0601", name: "クリーニング店", icon: "" },
        { id: "I0602", code: "I0602", name: "修理サービス", icon: "" },
        { id: "I0603", code: "I0603", name: "ペット関連店舗", icon: "" }
      ]
    },
    {
      id: "C07", code: "C07", name: "医療・福祉", order: 7, color: "#457b9d",
      subcategories: [
        { id: "I0701", code: "I0701", name: "クリニック", icon: "" },
        { id: "I0702", code: "I0702", name: "福祉・介護サービス", icon: "" }
      ]
    }
  ];

  // 全小分類のフラットマップ
  const SUBCATS = {};
  CATEGORIES.forEach(cat => {
    cat.subcategories.forEach(sub => {
      SUBCATS[sub.id] = { ...sub, categoryId: cat.id, categoryName: cat.name, color: cat.color };
    });
  });

  // 基本インフラ設備の共通定義（DBのboolean/マスタ列と1対1対応）
  const INFRASTRUCTURE_FACILITIES = [
    { key: "hasInuki", label: "居抜き" },
    { key: "hasParking", label: "駐車場あり" },
    { key: "hasBarrierFree", label: "バリアフリー" },
    { key: "hasPrivateToilet", label: "専用トイレ" },
    { key: "hasIndividualAc", label: "個別空調" },
    { key: "hasPower", label: "動力あり" },
    { key: "hasCityGas", label: "都市ガス" },
    { key: "hasWaterDrainage", label: "給排水" },
    { key: "hasGreaseTrap", label: "グリストラップ" },
    { key: "hasExhaustDuct", label: "排気ダクト" }
  ];

  // Virtual property catalog. Galleries: tools/update-generated-galleries.cjs
  const DATASET_VERSION = "machiriku-v20261116b";
  const PROPERTIES = [
  {
    "id": "prop-orion-01",
    "code": "PROP-ORION-001",
    "source": {
      "site": "マチリク専任AI査定物件",
      "url": "https://machiriku.city.utsunomiya.local/properties/prop-orion-01",
      "listingId": "prop-orion-01",
      "displayListingNumber": "PROP-ORION-001",
      "retrievedAt": "2026-10-26T10:00:00+09:00",
      "listingUpdatedAt": "2026-10-26",
      "listingUpdatedAtRaw": "2026/10/26"
    },
    "title": "オリオン通りサウスビル 1階/101",
    "buildingName": "オリオン通りサウスビル",
    "unitNumber": "101",
    "propertyType": "賃貸店舗",
    "subtitle": "路面貸店舗 / 1階/4階建 / 52.8㎡",
    "sourceArea": "宇都宮市江野町",
    "address": "栃木県宇都宮市江野町5-12",
    "access": "東武宇都宮駅 徒歩3分",
    "rent": 198000,
    "rentRaw": "19.8万円",
    "rentTaxStatus": "税込",
    "managementFee": 15000,
    "deposit": "2ヶ月",
    "keyMoney": "1ヶ月",
    "securityDeposit": "なし",
    "otherFees": [
      {
        "name": "商店街共益費",
        "amountRaw": "月額5,000円"
      },
      {
        "name": "仲介手数料",
        "amountRaw": "賃料1ヶ月分＋税"
      }
    ],
    "areaTsubo": 15.97,
    "areaSqm": 52.8,
    "areaTsuboBasis": "calculated (52.8 sqm / 3.305785)",
    "floor": "1階/4階建",
    "floorNumber": "1階",
    "totalFloors": "4階建",
    "structure": "RC(鉄筋コンクリート造)",
    "builtYear": "2008年3月",
    "handover": "相談（即時可）",
    "listingStatusRaw": "空き店舗（居抜き）",
    "condition": "元カフェ・ベーカリー居抜き（厨房設備残置・譲渡無償）",
    "infrastructure": {
      "hasInuki": true,
      "hasParking": false,
      "hasBarrierFree": false,
      "hasPrivateToilet": true,
      "hasIndividualAc": false,
      "hasPower": true,
      "hasCityGas": true,
      "hasWaterDrainage": true,
      "hasGreaseTrap": true,
      "hasExhaustDuct": true
    },
    "featureTags": [
      "アーケード商店街直結（雨天集客力高）",
      "前面ガラス張りファサード",
      "木目調エントランス",
      "即引渡し可"
    ],
    "permittedUses": [
      "カフェ・喫茶店",
      "ベーカリー",
      "スイーツ・テイクアウト",
      "軽飲食",
      "物販"
    ],
    "facilities": [
      "アーケード商店街直結（雨天集客力高）",
      "前面ガラス張りファサード",
      "木目調エントランス",
      "動力あり",
      "グリストラップ完備",
      "専用水洗トイレ",
      "都市ガス・給排水",
      "即引渡し可"
    ],
    "description": "宇都宮市の中心商業地「オリオン通り商店街」のアーケード内に位置する好立地路面店舗です。全天候型の歩行者専用アーケードに面しており、平日・休日を問わず安定した人通りがあります。前面大判ガラスサッシと落ち着いた木目調エントランスで視認性に優れ、店内はモダンなウッド＆スチール調。カウンター・給排水・排気ダクトが整っており、カフェ、ベーカリー、スイーツショップ等に最適です。",
    "broker": {
      "name": "マチリク宇都宮中心街エリアデスク",
      "listingReference": "MCH-ORION-2026-01"
    },
    "status": "listed",
    "statusLabel": "募集中",
    "isPr": false,
    "ownerId": "owner_utsunomiya_01",
    "ownerName": "オリオン商業開発株式会社",
    "location": {
      "lat": 36.559312,
      "lng": 139.882105,
      "accuracy": "pinpoint",
      "sourceUrl": "https://machiriku.city.utsunomiya.local/properties/prop-orion-01"
    },
    "mapCoords": {
      "x": 410,
      "y": 285,
      "lat": 36.559312,
      "lng": 139.882105,
      "isApproximate": false
    },
    "isOutOfMap": false,
    "coverImage": "assets/properties/prop-orion-01/01_exterior.jpg",
    "imageCaption": "外観 / オリオン通りアーケード沿い1階路面",
    "gallery": [
      {
        "index": 0,
        "kind": "exterior",
        "label": "外観（オリオン通りアーケード沿い1階路面）",
        "url": "assets/properties/prop-orion-01/01_exterior.jpg",
        "localPath": "assets/properties/prop-orion-01/01_exterior.jpg"
      },
      {
        "index": 1,
        "kind": "interior",
        "label": "内装（客席・木目カウンターとシックな黒スチール調）",
        "url": "assets/properties/prop-orion-01/02_interior.jpg",
        "localPath": "assets/properties/prop-orion-01/02_interior.jpg"
      }
    ],
    "votesCount": 342,
    "demandScore": 435.6,
    "topDemands": [
      {
        "subcatId": "I0101",
        "label": "カフェ・喫茶店",
        "votes": 160,
        "rank1Votes": 110,
        "rank2Votes": 36,
        "rank3Votes": 14,
        "score": 105.9
      },
      {
        "subcatId": "I0107",
        "label": "パン屋・ベーカリー",
        "votes": 148,
        "rank1Votes": 78,
        "rank2Votes": 48,
        "rank3Votes": 22,
        "score": 86.2
      },
      {
        "subcatId": "I0106",
        "label": "弁当・テイクアウト",
        "votes": 162,
        "rank1Votes": 42,
        "rank2Votes": 68,
        "rank3Votes": 52,
        "score": 72.8
      },
      {
        "subcatId": "I0203",
        "label": "雑貨・生活用品店",
        "votes": 114,
        "rank1Votes": 38,
        "rank2Votes": 42,
        "rank3Votes": 34,
        "score": 55.1
      },
      {
        "subcatId": "I0205",
        "label": "書店・文具店",
        "votes": 86,
        "rank1Votes": 26,
        "rank2Votes": 32,
        "rank3Votes": 28,
        "score": 39.1
      },
      {
        "subcatId": "I0206",
        "label": "花屋・フラワーショップ",
        "votes": 64,
        "rank1Votes": 18,
        "rank2Votes": 22,
        "rank3Votes": 24,
        "score": 27.6
      },
      {
        "subcatId": "I0402",
        "label": "コワーキングスペース",
        "votes": 48,
        "rank1Votes": 14,
        "rank2Votes": 18,
        "rank3Votes": 16,
        "score": 21.9
      },
      {
        "subcatId": "I0503",
        "label": "文化・体験教室",
        "votes": 42,
        "rank1Votes": 10,
        "rank2Votes": 14,
        "rank3Votes": 18,
        "score": 16.9
      },
      {
        "subcatId": "I0602",
        "label": "修理サービス",
        "votes": 26,
        "rank1Votes": 6,
        "rank2Votes": 8,
        "rank3Votes": 12,
        "score": 10.1
      }
    ],
    "sourceImages": [],
    "missingFields": [],
    "fieldEvidence": {},
    "sourceNotes": [],
    "residentVoices": [
      {
        "author": "30代・女性（地域住民）",
        "text": "オリオン通りを毎朝通勤で通るので、朝7時台からテイクアウトできる焼きたてパンとコーヒーのお店があったら絶対通います！",
        "date": "2026-10-24"
      },
      {
        "author": "40代・女性（地域住民）",
        "text": "買い物の合間にゆっくり座れる落ち着いたカフェが欲しいです。ベビーカーでも入りやすい段差なしの路面店なら最高です。",
        "date": "2026-10-22"
      },
      {
        "author": "20代（地域住民）",
        "text": "放課後や休日に友達と立ち寄れる映えるスイーツやカフェがあると嬉しい。夜も少し遅くまで営業してほしい！",
        "date": "2026-10-20"
      }
    ]
  },
  {
    "id": "prop-odori-02",
    "code": "PROP-ODORI-002",
    "source": {
      "site": "マチリク専任AI査定物件",
      "url": "https://machiriku.city.utsunomiya.local/properties/prop-odori-02",
      "listingId": "prop-odori-02",
      "displayListingNumber": "PROP-ODORI-002",
      "retrievedAt": "2026-10-26T10:00:00+09:00",
      "listingUpdatedAt": "2026-10-26",
      "listingUpdatedAtRaw": "2026/10/26"
    },
    "title": "宇都宮大通りフロントタワー 1階/102",
    "buildingName": "宇都宮大通りフロントタワー",
    "unitNumber": "102",
    "propertyType": "賃貸店舗事務所",
    "subtitle": "大通り角地店舗 / 1階/8階建 / 66.2㎡",
    "sourceArea": "宇都宮市本町",
    "address": "栃木県宇都宮市本町3-8",
    "access": "東武宇都宮駅 徒歩8分",
    "rent": 285000,
    "rentRaw": "28.5万円",
    "rentTaxStatus": "税込",
    "managementFee": 22000,
    "deposit": "3ヶ月",
    "keyMoney": "1ヶ月",
    "securityDeposit": "なし",
    "otherFees": [
      {
        "name": "共用部看板使用料",
        "amountRaw": "月額10,000円"
      },
      {
        "name": "仲介手数料",
        "amountRaw": "賃料1ヶ月分＋税"
      }
    ],
    "areaTsubo": 20.03,
    "areaSqm": 66.2,
    "areaTsuboBasis": "calculated (66.2 sqm / 3.305785)",
    "floor": "1階/8階建",
    "floorNumber": "1階",
    "totalFloors": "8階建",
    "structure": "SRC(鉄骨鉄筋コンクリート造)",
    "builtYear": "2015年9月",
    "handover": "即時",
    "listingStatusRaw": "空室（元調剤薬局・物販居抜き）",
    "condition": "元調剤薬局居抜き（受付カウンター、待合、バックヤード残置）",
    "infrastructure": {
      "hasInuki": true,
      "hasParking": false,
      "hasBarrierFree": true,
      "hasPrivateToilet": true,
      "hasIndividualAc": true,
      "hasPower": false,
      "hasCityGas": false,
      "hasWaterDrainage": true,
      "hasGreaseTrap": false,
      "hasExhaustDuct": false
    },
    "featureTags": [
      "宇都宮大通り交差点角地（圧倒的視認性）",
      "全自動ドア",
      "バックヤード・調剤室ブース",
      "ビル共用ゴミ置場",
      "機械警備システム"
    ],
    "permittedUses": [
      "クリニック",
      "調剤薬局・ドラッグストア",
      "金融・保険窓口",
      "物販",
      "ショールーム"
    ],
    "facilities": [
      "宇都宮大通り交差点角地（圧倒的視認性）",
      "全自動ドア・完全バリアフリー設計",
      "車椅子対応トイレ",
      "大容量個別空調2系統",
      "バックヤード・調剤室ブース",
      "ビル共用ゴミ置場",
      "機械警備システム"
    ],
    "description": "宇都宮市の目抜き通り「大通り」と本町交差点の角地に堂々と佇む高層タワービルの1階路面区画です。バス停目の前で通行量・交通量ともに宇都宮随一。大開口のガラスウォールにより交差点の全方向から店舗内が視認できます。元調剤薬局のため、清潔な待合空間と調剤ブース、給排水、バリアフリートイレが整備済み。内科・歯科・皮膚科クリニックや処方薬局、大手ブランドショールームに最適です。",
    "broker": {
      "name": "大通りビジネスプロパティ株式会社",
      "listingReference": "MCH-ODORI-2026-02"
    },
    "status": "listed",
    "statusLabel": "募集中",
    "isPr": false,
    "ownerId": "owner_utsunomiya_02",
    "ownerName": "宇都宮本町都市開発",
    "location": {
      "lat": 36.562104,
      "lng": 139.884518,
      "accuracy": "pinpoint",
      "sourceUrl": "https://machiriku.city.utsunomiya.local/properties/prop-odori-02"
    },
    "mapCoords": {
      "x": 430,
      "y": 230,
      "lat": 36.562104,
      "lng": 139.884518,
      "isApproximate": false
    },
    "isOutOfMap": false,
    "coverImage": "assets/properties/prop-odori-02/01_exterior.jpg",
    "imageCaption": "外観 / 宇都宮大通り・本町交差点角地ビル1階",
    "gallery": [
      {
        "index": 0,
        "kind": "exterior",
        "label": "外観 / 宇都宮大通り・本町交差点角地ビル1階",
        "url": "assets/properties/prop-odori-02/01_exterior.jpg",
        "localPath": "assets/properties/prop-odori-02/01_exterior.jpg"
      },
      {
        "kind": "interior",
        "label": "内装（受付カウンター・待合・調剤ブース）",
        "url": "assets/properties/prop-odori-02/02_interior.jpg",
        "localPath": "assets/properties/prop-odori-02/02_interior.jpg",
        "index": 1
      }
    ],
    "votesCount": 289,
    "demandScore": 371.9,
    "topDemands": [
      {
        "subcatId": "I0701",
        "label": "クリニック",
        "votes": 146,
        "rank1Votes": 108,
        "rank2Votes": 26,
        "rank3Votes": 12,
        "score": 100.5
      },
      {
        "subcatId": "I0201",
        "label": "コンビニ・小型スーパー",
        "votes": 150,
        "rank1Votes": 72,
        "rank2Votes": 54,
        "rank3Votes": 24,
        "score": 85.9
      },
      {
        "subcatId": "I0101",
        "label": "カフェ・喫茶店",
        "votes": 136,
        "rank1Votes": 32,
        "rank2Votes": 56,
        "rank3Votes": 48,
        "score": 59.2
      },
      {
        "subcatId": "I0601",
        "label": "クリーニング店",
        "votes": 94,
        "rank1Votes": 28,
        "rank2Votes": 36,
        "rank3Votes": 30,
        "score": 43.9
      },
      {
        "subcatId": "I0106",
        "label": "弁当・テイクアウト",
        "votes": 86,
        "rank1Votes": 20,
        "rank2Votes": 32,
        "rank3Votes": 34,
        "score": 36.1
      },
      {
        "subcatId": "I0402",
        "label": "コワーキングスペース",
        "votes": 48,
        "rank1Votes": 14,
        "rank2Votes": 16,
        "rank3Votes": 18,
        "score": 22.0
      },
      {
        "subcatId": "I0702",
        "label": "福祉・介護サービス",
        "votes": 32,
        "rank1Votes": 10,
        "rank2Votes": 12,
        "rank3Votes": 10,
        "score": 14.5
      },
      {
        "subcatId": "I0602",
        "label": "修理サービス",
        "votes": 27,
        "rank1Votes": 5,
        "rank2Votes": 8,
        "rank3Votes": 14,
        "score": 9.8
      }
    ],
    "sourceImages": [],
    "missingFields": [],
    "fieldEvidence": {},
    "sourceNotes": [],
    "residentVoices": [
      {
        "author": "60代以上・女性（地域住民）",
        "text": "大通り沿いに気軽に相談できる専門クリニックやドラッグストアがあると、高齢者でも通いやすくて非常に助かります。",
        "date": "2026-10-23"
      },
      {
        "author": "40代・男性（地域住民）",
        "text": "昼休みや仕事帰りにサッと立ち寄れる調剤薬局や健康相談スポットができると重宝します。",
        "date": "2026-10-21"
      }
    ],
    "galleryVersion": "2026-10-26-interiors-v1"
  },
  {
    "id": "prop-tobu-03",
    "code": "PROP-TOBU-003",
    "source": {
      "site": "マチリク専任AI査定物件",
      "url": "https://machiriku.city.utsunomiya.local/properties/prop-tobu-03",
      "listingId": "prop-tobu-03",
      "displayListingNumber": "PROP-TOBU-003",
      "retrievedAt": "2026-10-26T10:00:00+09:00",
      "listingUpdatedAt": "2026-10-26",
      "listingUpdatedAtRaw": "2026/10/26"
    },
    "title": "東武宇都宮駅前ダイニングテラス 2階/201",
    "buildingName": "東武宇都宮駅前ダイニングテラス",
    "unitNumber": "201",
    "propertyType": "賃貸店舗",
    "subtitle": "飲食専用フロア / 2階/3階建 / 59.4㎡",
    "sourceArea": "宇都宮市池上町",
    "address": "栃木県宇都宮市池上町4-2",
    "access": "東武宇都宮駅 徒歩2分",
    "rent": 176000,
    "rentRaw": "17.6万円",
    "rentTaxStatus": "税込",
    "managementFee": 18000,
    "deposit": "2ヶ月",
    "keyMoney": "1ヶ月",
    "securityDeposit": "なし",
    "otherFees": [
      {
        "name": "ダクト清掃積立金",
        "amountRaw": "月額4,000円"
      },
      {
        "name": "仲介手数料",
        "amountRaw": "賃料1ヶ月分＋税"
      }
    ],
    "areaTsubo": 17.97,
    "areaSqm": 59.4,
    "areaTsuboBasis": "calculated (59.4 sqm / 3.305785)",
    "floor": "2階/3階建",
    "floorNumber": "2階",
    "totalFloors": "3階建",
    "structure": "鉄骨造",
    "builtYear": "2012年7月",
    "handover": "即時",
    "listingStatusRaw": "空き店舗（元イタリアンバル居抜き）",
    "condition": "元イタリアンバル居抜き（厨房設備・カウンター・エアコン完備）",
    "infrastructure": {
      "hasInuki": true,
      "hasParking": false,
      "hasBarrierFree": false,
      "hasPrivateToilet": true,
      "hasIndividualAc": true,
      "hasPower": false,
      "hasCityGas": true,
      "hasWaterDrainage": true,
      "hasGreaseTrap": true,
      "hasExhaustDuct": true
    },
    "featureTags": [
      "東武宇都宮駅西口徒歩2分の抜群の集客立地",
      "道路に面した専用独立直通階段",
      "開放的なオープンテラス・バルコニー席",
      "業務用給湯器",
      "深夜営業相談可"
    ],
    "permittedUses": [
      "居酒屋・バー",
      "レストラン",
      "バル・ビストロ",
      "カフェ・軽食"
    ],
    "facilities": [
      "東武宇都宮駅西口徒歩2分の抜群の集客立地",
      "道路に面した専用独立直通階段",
      "開放的なオープンテラス・バルコニー席",
      "重飲食対応大型排気ダクト・グリストラップ",
      "専用水洗トイレ",
      "都市ガス・業務用給湯器",
      "深夜営業相談可"
    ],
    "description": "東武宇都宮駅西口から徒歩2分、飲食店が軒を連ねる池上町エリアの飲食専門ビル2階区画です。1階から直接上がれる独立専用階段を備えており、隠れ家感と視認性を両立。元人気イタリアンバルの居抜きで、ダークウッド調のバーカウンター、厨房給排水、ダクト、テラス席がそのまま残置されています。初期投資を大幅に抑えて本格的なバルやダイニングバーを開業可能です。",
    "broker": {
      "name": "宇都宮駅前テナントエージェント",
      "listingReference": "MCH-TOBU-2026-03"
    },
    "status": "listed",
    "statusLabel": "募集中",
    "isPr": false,
    "ownerId": "owner_utsunomiya_03",
    "ownerName": "池上リアルエステート",
    "location": {
      "lat": 36.557821,
      "lng": 139.880432,
      "accuracy": "pinpoint",
      "sourceUrl": "https://machiriku.city.utsunomiya.local/properties/prop-tobu-03"
    },
    "mapCoords": {
      "x": 370,
      "y": 295,
      "lat": 36.557821,
      "lng": 139.880432,
      "isApproximate": false
    },
    "isOutOfMap": false,
    "coverImage": "assets/properties/prop-tobu-03/01_exterior.jpg",
    "imageCaption": "外観 / 東武駅前通り・2階専用バルコニーと直通階段",
    "gallery": [
      {
        "index": 0,
        "kind": "exterior",
        "label": "外観 / 東武駅前通り・2階専用バルコニーと直通階段",
        "url": "assets/properties/prop-tobu-03/01_exterior.jpg",
        "localPath": "assets/properties/prop-tobu-03/01_exterior.jpg"
      },
      {
        "kind": "interior",
        "label": "内装（ダークウッドのバーカウンター・客席）",
        "url": "assets/properties/prop-tobu-03/02_interior.jpg",
        "localPath": "assets/properties/prop-tobu-03/02_interior.jpg",
        "index": 1
      },
      {
        "kind": "interior",
        "label": "内装（窓際の客席・カウンター別アングル）",
        "url": "assets/properties/prop-tobu-03/03_interior.jpg",
        "localPath": "assets/properties/prop-tobu-03/03_interior.jpg",
        "index": 2
      }
    ],
    "votesCount": 315,
    "demandScore": 403.1,
    "topDemands": [
      {
        "subcatId": "I0105",
        "label": "居酒屋・バー",
        "votes": 168,
        "rank1Votes": 118,
        "rank2Votes": 34,
        "rank3Votes": 16,
        "score": 111.7
      },
      {
        "subcatId": "I0102",
        "label": "レストラン",
        "votes": 158,
        "rank1Votes": 82,
        "rank2Votes": 52,
        "rank3Votes": 24,
        "score": 91.5
      },
      {
        "subcatId": "I0103",
        "label": "ラーメン・麺類",
        "votes": 138,
        "rank1Votes": 38,
        "rank2Votes": 58,
        "rank3Votes": 42,
        "score": 63.2
      },
      {
        "subcatId": "I0101",
        "label": "カフェ・喫茶店",
        "votes": 118,
        "rank1Votes": 28,
        "rank2Votes": 46,
        "rank3Votes": 44,
        "score": 50.2
      },
      {
        "subcatId": "I0104",
        "label": "定食・食堂",
        "votes": 86,
        "rank1Votes": 22,
        "rank2Votes": 34,
        "rank3Votes": 30,
        "score": 38.6
      },
      {
        "subcatId": "I0106",
        "label": "弁当・テイクアウト",
        "votes": 56,
        "rank1Votes": 12,
        "rank2Votes": 20,
        "rank3Votes": 24,
        "score": 22.5
      },
      {
        "subcatId": "I0402",
        "label": "コワーキングスペース",
        "votes": 35,
        "rank1Votes": 9,
        "rank2Votes": 12,
        "rank3Votes": 14,
        "score": 14.5
      },
      {
        "subcatId": "I0502",
        "label": "娯楽施設",
        "votes": 28,
        "rank1Votes": 6,
        "rank2Votes": 10,
        "rank3Votes": 12,
        "score": 10.9
      }
    ],
    "sourceImages": [],
    "missingFields": [],
    "fieldEvidence": {},
    "sourceNotes": [],
    "residentVoices": [
      {
        "author": "30代・男性（地域住民）",
        "text": "仕事帰りにふらっと一人でも立ち寄れる、ワインやクラフトビールが美味しいバルを熱望しています！",
        "date": "2026-10-25"
      },
      {
        "author": "20代・女性（地域住民）",
        "text": "女子会やデートに使える雰囲気が良くて美味しい料理が出るビストロができると嬉しいです。",
        "date": "2026-10-22"
      }
    ],
    "galleryVersion": "2026-10-26-interiors-v1"
  },
  {
    "id": "prop-union-04",
    "code": "PROP-UNION-004",
    "source": {
      "site": "マチリク専任AI査定物件",
      "url": "https://machiriku.city.utsunomiya.local/properties/prop-union-04",
      "listingId": "prop-union-04",
      "displayListingNumber": "PROP-UNION-004",
      "retrievedAt": "2026-10-26T10:00:00+09:00",
      "listingUpdatedAt": "2026-10-26",
      "listingUpdatedAtRaw": "2026/10/26"
    },
    "title": "ユニオンストリートスクエア 1階/101",
    "buildingName": "ユニオンストリートスクエア",
    "unitNumber": "101",
    "propertyType": "賃貸店舗",
    "subtitle": "路面セレクトショップ / 1階/3階建 / 41.2㎡",
    "sourceArea": "宇都宮市伝馬町",
    "address": "栃木県宇都宮市伝馬町2-18",
    "access": "東武宇都宮駅 徒歩5分",
    "rent": 143000,
    "rentRaw": "14.3万円",
    "rentTaxStatus": "税込",
    "managementFee": 10000,
    "deposit": "2ヶ月",
    "keyMoney": "1ヶ月",
    "securityDeposit": "なし",
    "otherFees": [
      {
        "name": "ユニオン通り商店会費",
        "amountRaw": "月額3,000円"
      },
      {
        "name": "仲介手数料",
        "amountRaw": "賃料1ヶ月分＋税"
      }
    ],
    "areaTsubo": 12.46,
    "areaSqm": 41.2,
    "areaTsuboBasis": "calculated (41.2 sqm / 3.305785)",
    "floor": "1階/3階建",
    "floorNumber": "1階",
    "totalFloors": "3階建",
    "structure": "RC(鉄筋コンクリート造)",
    "builtYear": "2016年11月",
    "handover": "即時",
    "listingStatusRaw": "空き店舗（元セレクトショップ居抜き）",
    "condition": "元アパレル・雑貨店（コンクリート打放し・アイアン什器・配線ダクト）",
    "infrastructure": {
      "hasInuki": true,
      "hasParking": false,
      "hasBarrierFree": true,
      "hasPrivateToilet": true,
      "hasIndividualAc": false,
      "hasPower": false,
      "hasCityGas": false,
      "hasWaterDrainage": false,
      "hasGreaseTrap": false,
      "hasExhaustDuct": false
    },
    "featureTags": [
      "宇都宮カルチャー発信地「ユニオン通り」路面店",
      "コンクリート打ち放し×黒アイアンの洗練デザイン",
      "天井高3.2mの開放感とライティングレール",
      "モルタル仕上げフロア",
      "試着室スペース・バックヤード",
      "自動ドア"
    ],
    "permittedUses": [
      "衣料品・セレクトショップ",
      "雑貨・生活用品店",
      "書店・ギャラリー",
      "古着・ヴィンテージ",
      "コーヒースタンド"
    ],
    "facilities": [
      "宇都宮カルチャー発信地「ユニオン通り」路面店",
      "コンクリート打ち放し×黒アイアンの洗練デザイン",
      "天井高3.2mの開放感とライティングレール",
      "モルタル仕上げフロア",
      "試着室スペース・バックヤード",
      "専用水洗トイレ",
      "前面歩道平坦・自動ドア"
    ],
    "description": "若者カルチャーやこだわり派が集まる宇都宮屈指のストリート「ユニオン通り」の好立地路面店舗です。コンクリート打ち放しの外壁とブラックアイアンフレームのガラスファサードが際立つモダン建築。天井高が約3.2mあり、スポットライト配線レールやフィッティングスペース、什器が美しく配置できます。アパレル、ヴィンテージ、ライフスタイル雑貨、デザインスタジオ等に最適な空間です。",
    "broker": {
      "name": "ユニオンクリエイティブ不動産",
      "listingReference": "MCH-UNION-2026-04"
    },
    "status": "listed",
    "statusLabel": "募集中",
    "isPr": false,
    "ownerId": "owner_utsunomiya_04",
    "ownerName": "ユニオンアセットマネジメント",
    "location": {
      "lat": 36.558542,
      "lng": 139.876521,
      "accuracy": "pinpoint",
      "sourceUrl": "https://machiriku.city.utsunomiya.local/properties/prop-union-04"
    },
    "mapCoords": {
      "x": 320,
      "y": 280,
      "lat": 36.558542,
      "lng": 139.876521,
      "isApproximate": false
    },
    "isOutOfMap": false,
    "coverImage": "assets/properties/prop-union-04/01_exterior.jpg",
    "imageCaption": "外観 / ユニオン通り・コンクリート打放し路面店",
    "gallery": [
      {
        "index": 0,
        "kind": "exterior",
        "label": "外観 / ユニオン通り・コンクリート打放し路面店",
        "url": "assets/properties/prop-union-04/01_exterior.jpg",
        "localPath": "assets/properties/prop-union-04/01_exterior.jpg"
      },
      {
        "kind": "interior",
        "label": "内装（モルタル床・黒アイアンラック・照明レール）",
        "url": "assets/properties/prop-union-04/02_interior.jpg",
        "localPath": "assets/properties/prop-union-04/02_interior.jpg",
        "index": 1
      }
    ],
    "votesCount": 264,
    "demandScore": 336.0,
    "topDemands": [
      {
        "subcatId": "I0204",
        "label": "衣料品・セレクトショップ",
        "votes": 148,
        "rank1Votes": 104,
        "rank2Votes": 30,
        "rank3Votes": 14,
        "score": 101.0
      },
      {
        "subcatId": "I0203",
        "label": "雑貨・生活用品店",
        "votes": 138,
        "rank1Votes": 68,
        "rank2Votes": 48,
        "rank3Votes": 22,
        "score": 79.6
      },
      {
        "subcatId": "I0101",
        "label": "カフェ・喫茶店",
        "votes": 118,
        "rank1Votes": 34,
        "rank2Votes": 46,
        "rank3Votes": 38,
        "score": 54.8
      },
      {
        "subcatId": "I0205",
        "label": "書店・文具店",
        "votes": 84,
        "rank1Votes": 24,
        "rank2Votes": 32,
        "rank3Votes": 28,
        "score": 38.2
      },
      {
        "subcatId": "I0301",
        "label": "美容室・ヘアサロン",
        "votes": 58,
        "rank1Votes": 16,
        "rank2Votes": 22,
        "rank3Votes": 20,
        "score": 25.3
      },
      {
        "subcatId": "I0501",
        "label": "ゲーム・ホビーショップ",
        "votes": 44,
        "rank1Votes": 10,
        "rank2Votes": 16,
        "rank3Votes": 18,
        "score": 18.3
      },
      {
        "subcatId": "I0206",
        "label": "花屋・フラワーショップ",
        "votes": 33,
        "rank1Votes": 5,
        "rank2Votes": 12,
        "rank3Votes": 16,
        "score": 12.1
      },
      {
        "subcatId": "I0602",
        "label": "修理サービス",
        "votes": 19,
        "rank1Votes": 3,
        "rank2Votes": 6,
        "rank3Votes": 10,
        "score": 6.7
      }
    ],
    "sourceImages": [],
    "missingFields": [],
    "fieldEvidence": {},
    "sourceNotes": [],
    "residentVoices": [
      {
        "author": "20代・男性（地域住民）",
        "text": "ユニオン通りらしい、エッジの効いた国内デザイナーズや上質な古着を扱うセレクトショップが入ってほしいです！",
        "date": "2026-10-24"
      },
      {
        "author": "30代・女性（地域住民）",
        "text": "器や日用品を丁寧にセレクトした暮らしの道具店があると、散歩ついでに立ち寄りたい。",
        "date": "2026-10-21"
      }
    ],
    "galleryVersion": "2026-10-26-interiors-v1"
  },
  {
    "id": "prop-lrt-05",
    "code": "PROP-LRT-005",
    "source": {
      "site": "マチリク専任AI査定物件",
      "url": "https://machiriku.city.utsunomiya.local/properties/prop-lrt-05",
      "listingId": "prop-lrt-05",
      "displayListingNumber": "PROP-LRT-005",
      "retrievedAt": "2026-10-26T10:00:00+09:00",
      "listingUpdatedAt": "2026-10-26",
      "listingUpdatedAtRaw": "2026/10/26"
    },
    "title": "東宿郷LRTステーションフロント 2階/202",
    "buildingName": "東宿郷LRTステーションフロント",
    "unitNumber": "202",
    "propertyType": "賃貸店舗事務所",
    "subtitle": "LRT駅前オフィス / 2階/6階建 / 74.5㎡",
    "sourceArea": "宇都宮市東宿郷",
    "address": "栃木県宇都宮市東宿郷3丁目2-5",
    "access": "東宿郷駅 徒歩2分",
    "rent": 230000,
    "rentRaw": "23.0万円",
    "rentTaxStatus": "税込",
    "managementFee": 25000,
    "deposit": "3ヶ月",
    "keyMoney": "1ヶ月",
    "securityDeposit": "なし",
    "otherFees": [
      {
        "name": "共益費・清掃費",
        "amountRaw": "管理費に含む"
      },
      {
        "name": "仲介手数料",
        "amountRaw": "賃料1ヶ月分＋税"
      }
    ],
    "areaTsubo": 22.54,
    "areaSqm": 74.5,
    "areaTsuboBasis": "calculated (74.5 sqm / 3.305785)",
    "floor": "2階/6階建",
    "floorNumber": "2階",
    "totalFloors": "6階建",
    "structure": "S造(鉄骨造)",
    "builtYear": "2021年4月",
    "handover": "相談（2026年11月可）",
    "listingStatusRaw": "空室（築浅オフィス・コワーキング）",
    "condition": "築浅美室（OAフロア、個別空調、男女別トイレ、EV完備）",
    "infrastructure": {
      "hasInuki": false,
      "hasParking": false,
      "hasBarrierFree": true,
      "hasPrivateToilet": false,
      "hasIndividualAc": true,
      "hasPower": false,
      "hasCityGas": false,
      "hasWaterDrainage": true,
      "hasGreaseTrap": false,
      "hasExhaustDuct": false
    },
    "featureTags": [
      "LRT東宿郷駅徒歩2分の超好アクセス",
      "築浅ガラスカーテンウォール外観",
      "OAフロア（床下配線）完備",
      "男女別共用トイレ・給湯室",
      "エレベーター2基完備",
      "機械警備・非接触ICカードキー",
      "光ファイバー引き込み済み"
    ],
    "permittedUses": [
      "コワーキングスペース",
      "IT・デザインオフィス",
      "士業事務所",
      "資格スクール",
      "サテライト拠点"
    ],
    "facilities": [
      "次世代型路面電車「LRT東宿郷駅」徒歩2分の超好アクセス",
      "築浅ガラスカーテンウォール外観・高い企業イメージ",
      "OAフロア（床下配線）完備",
      "男女別共用トイレ・給湯室",
      "エレベーター2基完備",
      "機械警備・非接触ICカードキー",
      "光ファイバー引き込み済み"
    ],
    "description": "宇都宮駅東口の再開発とLRT開通により急速に発展する東宿郷エリアの築浅ハイグレードオフィスビル2階です。LRT東宿郷停留所から徒歩2分、JR宇都宮駅東口からも徒歩7分と交通利便性は抜群。2面採光の明るいガラスカーテンウォールで視界が開け、OAフロアや個別空調、男女別共用部を完備。芳賀工業団地方面へのアクセスも良く、企業のサテライトオフィスやコワーキングスペースに最適です。",
    "broker": {
      "name": "東宿郷プロパティマネジメント",
      "listingReference": "MCH-LRT-2026-05"
    },
    "status": "listed",
    "statusLabel": "募集中",
    "isPr": false,
    "ownerId": "owner_utsunomiya_05",
    "ownerName": "東宿郷開発パートナーズ",
    "location": {
      "lat": 36.558234,
      "lng": 139.905612,
      "accuracy": "pinpoint",
      "sourceUrl": "https://machiriku.city.utsunomiya.local/properties/prop-lrt-05"
    },
    "mapCoords": {
      "x": 680,
      "y": 280,
      "lat": 36.558234,
      "lng": 139.905612,
      "isApproximate": false
    },
    "isOutOfMap": false,
    "coverImage": "assets/properties/prop-lrt-05/01_exterior.jpg",
    "imageCaption": "外観 / LRT東宿郷駅前・近代的なガラスカーテンウォールビル",
    "gallery": [
      {
        "index": 0,
        "kind": "exterior",
        "label": "外観 / LRT東宿郷駅前・近代的なガラスカーテンウォールビル",
        "url": "assets/properties/prop-lrt-05/01_exterior.jpg",
        "localPath": "assets/properties/prop-lrt-05/01_exterior.jpg"
      },
      {
        "kind": "interior",
        "label": "内装（執務エリア・ガラス会議室・LRT通り）",
        "url": "assets/properties/prop-lrt-05/02_interior.jpg",
        "localPath": "assets/properties/prop-lrt-05/02_interior.jpg",
        "index": 1
      }
    ],
    "votesCount": 198,
    "demandScore": 258.6,
    "topDemands": [
      {
        "subcatId": "I0402",
        "label": "コワーキングスペース",
        "votes": 120,
        "rank1Votes": 86,
        "rank2Votes": 24,
        "rank3Votes": 10,
        "score": 83.8
      },
      {
        "subcatId": "I0401",
        "label": "学習塾・スクール",
        "votes": 92,
        "rank1Votes": 42,
        "rank2Votes": 34,
        "rank3Votes": 16,
        "score": 51.1
      },
      {
        "subcatId": "I0101",
        "label": "カフェ・喫茶店",
        "votes": 94,
        "rank1Votes": 24,
        "rank2Votes": 38,
        "rank3Votes": 32,
        "score": 41.7
      },
      {
        "subcatId": "I0106",
        "label": "弁当・テイクアウト",
        "votes": 72,
        "rank1Votes": 18,
        "rank2Votes": 26,
        "rank3Votes": 28,
        "score": 30.7
      },
      {
        "subcatId": "I0201",
        "label": "コンビニ・小型スーパー",
        "votes": 54,
        "rank1Votes": 12,
        "rank2Votes": 20,
        "rank3Votes": 22,
        "score": 22.0
      },
      {
        "subcatId": "I0701",
        "label": "クリニック",
        "votes": 30,
        "rank1Votes": 8,
        "rank2Votes": 12,
        "rank3Votes": 10,
        "score": 13.5
      },
      {
        "subcatId": "I0304",
        "label": "ジム・フィットネススタジオ",
        "votes": 25,
        "rank1Votes": 5,
        "rank2Votes": 8,
        "rank3Votes": 12,
        "score": 9.5
      },
      {
        "subcatId": "I0503",
        "label": "文化・体験教室",
        "votes": 17,
        "rank1Votes": 3,
        "rank2Votes": 6,
        "rank3Votes": 8,
        "score": 6.3
      }
    ],
    "sourceImages": [],
    "missingFields": [],
    "fieldEvidence": {},
    "sourceNotes": [],
    "residentVoices": [
      {
        "author": "30代・男性（地域住民）",
        "text": "LRT通勤沿線でドロップイン利用できる電源・Wi-Fi完備のコワーキングスペースが欲しいです。",
        "date": "2026-10-23"
      },
      {
        "author": "40代・男性（地域住民）",
        "text": "新幹線とLRTの両方に近いこの立地で、打ち合わせもできる洗練されたシェアオフィスを希望します。",
        "date": "2026-10-19"
      }
    ],
    "galleryVersion": "2026-10-26-interiors-v1"
  },
  {
    "id": "prop-kamagawa-06",
    "code": "PROP-KAMAGAWA-006",
    "source": {
      "site": "マチリク専任AI査定物件",
      "url": "https://machiriku.city.utsunomiya.local/properties/prop-kamagawa-06",
      "listingId": "prop-kamagawa-06",
      "displayListingNumber": "PROP-KAMAGAWA-006",
      "retrievedAt": "2026-10-26T10:00:00+09:00",
      "listingUpdatedAt": "2026-10-26",
      "listingUpdatedAtRaw": "2026/10/26"
    },
    "title": "釜川プロムナードビル 1階/101",
    "buildingName": "釜川プロムナードビル",
    "unitNumber": "101",
    "propertyType": "賃貸店舗",
    "subtitle": "親水遊歩道テラス店舗 / 1階/3階建 / 46.5㎡",
    "sourceArea": "宇都宮市中央",
    "address": "栃木県宇都宮市中央5丁目1-14",
    "access": "東武宇都宮駅 徒歩7分",
    "rent": 158000,
    "rentRaw": "15.8万円",
    "rentTaxStatus": "税込",
    "managementFee": 12000,
    "deposit": "2ヶ月",
    "keyMoney": "1ヶ月",
    "securityDeposit": "なし",
    "otherFees": [
      {
        "name": "テラス使用承諾費",
        "amountRaw": "賃料に含む"
      },
      {
        "name": "仲介手数料",
        "amountRaw": "賃料1ヶ月分＋税"
      }
    ],
    "areaTsubo": 14.07,
    "areaSqm": 46.5,
    "areaTsuboBasis": "calculated (46.5 sqm / 3.305785)",
    "floor": "1階/3階建",
    "floorNumber": "1階",
    "totalFloors": "3階建",
    "structure": "RC(鉄筋コンクリート造)",
    "builtYear": "2010年5月",
    "handover": "相談",
    "listingStatusRaw": "空き店舗（元フレンチビストロ居抜き）",
    "condition": "元ビストロ・カフェ居抜き（テラス席、タイル厨房カウンター、ダクト）",
    "infrastructure": {
      "hasInuki": true,
      "hasParking": false,
      "hasBarrierFree": false,
      "hasPrivateToilet": true,
      "hasIndividualAc": true,
      "hasPower": false,
      "hasCityGas": true,
      "hasWaterDrainage": true,
      "hasGreaseTrap": true,
      "hasExhaustDuct": true
    },
    "featureTags": [
      "釜川沿いのせせらぎ遊歩道直結",
      "ウッドデッキ調の専用親水テラススペース",
      "赤レンガタイル調の温もりある外観",
      "オープンキッチン"
    ],
    "permittedUses": [
      "レストラン",
      "カフェ・喫茶店",
      "ワインバー・ビストロ",
      "ベーカリー",
      "スイーツ"
    ],
    "facilities": [
      "釜川沿いのせせらぎ遊歩道直結（宇都宮のオアシス空間）",
      "ウッドデッキ調の専用親水テラススペース",
      "赤レンガタイル調の温もりある外観",
      "オープンキッチン・グリストラップ・給排水",
      "店舗専用トイレ",
      "個別空調",
      "ガス・水道引き込み済み"
    ],
    "description": "宇都宮市民の憩いの場である「釜川プロムナード」に面した希少な1階リバーサイド店舗です。川沿いのシダレヤナギの緑と水辺のせせらぎを眺めながら食事ができる専用テラスが特徴。元人気フレンチビストロの居抜きで、オープンキッチンカウンターと客席の動線が機能的。春の桜や新緑の季節には絶景のロケーションとなり、テラスカフェやワインビストロに抜群の人気を誇ります。",
    "broker": {
      "name": "釜川リバーサイドエージェント",
      "listingReference": "MCH-KAMA-2026-06"
    },
    "status": "listed",
    "statusLabel": "募集中",
    "isPr": false,
    "ownerId": "owner_utsunomiya_06",
    "ownerName": "釜川水辺都市開発",
    "location": {
      "lat": 36.557218,
      "lng": 139.886241,
      "accuracy": "pinpoint",
      "sourceUrl": "https://machiriku.city.utsunomiya.local/properties/prop-kamagawa-06"
    },
    "mapCoords": {
      "x": 480,
      "y": 310,
      "lat": 36.557218,
      "lng": 139.886241,
      "isApproximate": false
    },
    "isOutOfMap": false,
    "coverImage": "assets/properties/prop-kamagawa-06/01_exterior.jpg",
    "imageCaption": "外観 / 釜川遊歩道直結・親水テラス付き路面店",
    "gallery": [
      {
        "index": 0,
        "kind": "exterior",
        "label": "外観 / 釜川遊歩道直結・親水テラス付き路面店",
        "url": "assets/properties/prop-kamagawa-06/01_exterior.jpg",
        "localPath": "assets/properties/prop-kamagawa-06/01_exterior.jpg"
      },
      {
        "kind": "interior",
        "label": "内装（釜川沿いの客席・テラスドア）",
        "url": "assets/properties/prop-kamagawa-06/02_interior.jpg",
        "localPath": "assets/properties/prop-kamagawa-06/02_interior.jpg",
        "index": 1
      },
      {
        "kind": "facility",
        "label": "設備（オープンキッチン・シンク・コンロ）",
        "url": "assets/properties/prop-kamagawa-06/03_facility.jpg",
        "localPath": "assets/properties/prop-kamagawa-06/03_facility.jpg",
        "index": 2
      }
    ],
    "votesCount": 278,
    "demandScore": 348.8,
    "topDemands": [
      {
        "subcatId": "I0101",
        "label": "カフェ・喫茶店",
        "votes": 148,
        "rank1Votes": 102,
        "rank2Votes": 32,
        "rank3Votes": 14,
        "score": 99.1
      },
      {
        "subcatId": "I0102",
        "label": "レストラン",
        "votes": 138,
        "rank1Votes": 72,
        "rank2Votes": 46,
        "rank3Votes": 20,
        "score": 81.3
      },
      {
        "subcatId": "I0105",
        "label": "居酒屋・バー",
        "votes": 106,
        "rank1Votes": 40,
        "rank2Votes": 38,
        "rank3Votes": 28,
        "score": 53.4
      },
      {
        "subcatId": "I0107",
        "label": "パン屋・ベーカリー",
        "votes": 102,
        "rank1Votes": 26,
        "rank2Votes": 40,
        "rank3Votes": 36,
        "score": 45.0
      },
      {
        "subcatId": "I0206",
        "label": "花屋・フラワーショップ",
        "votes": 64,
        "rank1Votes": 18,
        "rank2Votes": 24,
        "rank3Votes": 22,
        "score": 29.6
      },
      {
        "subcatId": "I0203",
        "label": "雑貨・生活用品店",
        "votes": 48,
        "rank1Votes": 10,
        "rank2Votes": 18,
        "rank3Votes": 20,
        "score": 19.3
      },
      {
        "subcatId": "I0205",
        "label": "書店・文具店",
        "votes": 32,
        "rank1Votes": 6,
        "rank2Votes": 12,
        "rank3Votes": 14,
        "score": 12.4
      },
      {
        "subcatId": "I0603",
        "label": "ペット関連店舗",
        "votes": 24,
        "rank1Votes": 4,
        "rank2Votes": 8,
        "rank3Votes": 12,
        "score": 8.7
      }
    ],
    "sourceImages": [],
    "missingFields": [],
    "fieldEvidence": {},
    "sourceNotes": [],
    "residentVoices": [
      {
        "author": "50代・女性（地域住民）",
        "text": "釜川の景色を見ながら美味しいランチやお茶を楽しめるテラスカフェが復活してくれたら嬉しいです。",
        "date": "2026-10-24"
      },
      {
        "author": "30代・男性（地域住民）",
        "text": "夜にふらっと寄ってナチュールワインと小皿料理が楽しめる大人のビストロを期待しています。",
        "date": "2026-10-22"
      }
    ],
    "galleryVersion": "2026-10-26-interiors-v1"
  },
  {
    "id": "prop-bamba-07",
    "code": "PROP-BAMBA-007",
    "source": {
      "site": "マチリク専任AI査定物件",
      "url": "https://machiriku.city.utsunomiya.local/properties/prop-bamba-07",
      "listingId": "prop-bamba-07",
      "displayListingNumber": "PROP-BAMBA-007",
      "retrievedAt": "2026-10-26T10:00:00+09:00",
      "listingUpdatedAt": "2026-10-26",
      "listingUpdatedAtRaw": "2026/10/26"
    },
    "title": "バンバスクエア 1階/103",
    "buildingName": "バンバスクエア",
    "unitNumber": "103",
    "propertyType": "賃貸店舗",
    "subtitle": "門前町和モダン店舗 / 1階/3階建 / 49.6㎡",
    "sourceArea": "宇都宮市馬場通り",
    "address": "栃木県宇都宮市馬場通り1丁目3-6",
    "access": "東武宇都宮駅 徒歩6分",
    "rent": 165000,
    "rentRaw": "16.5万円",
    "rentTaxStatus": "税込",
    "managementFee": 10000,
    "deposit": "2ヶ月",
    "keyMoney": "1ヶ月",
    "securityDeposit": "なし",
    "otherFees": [
      {
        "name": "門前通り振興会費",
        "amountRaw": "月額2,500円"
      },
      {
        "name": "仲介手数料",
        "amountRaw": "賃料1ヶ月分＋税"
      }
    ],
    "areaTsubo": 15,
    "areaSqm": 49.6,
    "areaTsuboBasis": "calculated (49.6 sqm / 3.305785)",
    "floor": "1階/3階建",
    "floorNumber": "1階",
    "totalFloors": "3階建",
    "structure": "鉄骨造",
    "builtYear": "2014年8月",
    "handover": "相談（即時可）",
    "listingStatusRaw": "空き店舗（元和菓子甘味処居抜き）",
    "condition": "元和カフェ・甘味処居抜き（木製格子戸、小上がり畳、茶房カウンター）",
    "infrastructure": {
      "hasInuki": true,
      "hasParking": false,
      "hasBarrierFree": false,
      "hasPrivateToilet": true,
      "hasIndividualAc": true,
      "hasPower": false,
      "hasCityGas": true,
      "hasWaterDrainage": true,
      "hasGreaseTrap": false,
      "hasExhaustDuct": false
    },
    "featureTags": [
      "二荒山神社門前町・バンバ通りの石畳沿い",
      "無垢材格子戸ファサード・暖簾掛け",
      "小上がり畳スペースと無垢一枚板風カウンター",
      "和モダン手洗い洗面",
      "参拝客・観光客の自然な流入動線"
    ],
    "permittedUses": [
      "和菓子・甘味処",
      "日本茶カフェ",
      "定食・和食",
      "工芸品・お土産",
      "着物・和小物"
    ],
    "facilities": [
      "宇都宮の総鎮守「二荒山神社」門前町・バンバ通りの石畳沿い",
      "落ち着きのある無垢材格子戸ファサード・暖簾掛け",
      "小上がり畳スペースと無垢一枚板風カウンター",
      "茶房用給排水・ミニ厨房・給湯器",
      "和モダン手洗い洗面・専用トイレ",
      "都市ガス・個別エアコン",
      "参拝客・観光客の自然な流入動線"
    ],
    "description": "宇都宮の歴史の中心「二荒山神社」の門前町・バンバ通りに面した和モダンの貸店舗です。石畳の歩道に調和する美しい木製格子戸と暖簾掛けフックが特徴。元和菓子・甘味処の居抜きで、白木とダークブラウンの無垢材カウンター、畳敷きの小上がり席、和紙シェードの照明が整備されており、日本茶カフェ、和菓子・甘味処、うどん・蕎麦店、伝統工芸品店等にそのまま活用できます。",
    "broker": {
      "name": "宇都宮門前町不動産",
      "listingReference": "MCH-BAMBA-2026-07"
    },
    "status": "listed",
    "statusLabel": "募集中",
    "isPr": false,
    "ownerId": "owner_utsunomiya_07",
    "ownerName": "馬場通り資産管理合同会社",
    "location": {
      "lat": 36.561532,
      "lng": 139.885814,
      "accuracy": "pinpoint",
      "sourceUrl": "https://machiriku.city.utsunomiya.local/properties/prop-bamba-07"
    },
    "mapCoords": {
      "x": 440,
      "y": 220,
      "lat": 36.561532,
      "lng": 139.885814,
      "isApproximate": false
    },
    "isOutOfMap": false,
    "coverImage": "assets/properties/prop-bamba-07/01_exterior.jpg",
    "imageCaption": "外観 / 二荒山神社前バンバ通り・和モダン木製格子戸",
    "gallery": [
      {
        "index": 0,
        "kind": "exterior",
        "label": "外観 / 二荒山神社前バンバ通り・和モダン木製格子戸",
        "url": "assets/properties/prop-bamba-07/01_exterior.jpg",
        "localPath": "assets/properties/prop-bamba-07/01_exterior.jpg"
      },
      {
        "kind": "interior",
        "label": "内装（木製格子・白木カウンター・畳小上がり）",
        "url": "assets/properties/prop-bamba-07/02_interior.jpg",
        "localPath": "assets/properties/prop-bamba-07/02_interior.jpg",
        "index": 1
      }
    ],
    "votesCount": 295,
    "demandScore": 368.7,
    "topDemands": [
      {
        "subcatId": "I0101",
        "label": "カフェ・喫茶店",
        "votes": 156,
        "rank1Votes": 106,
        "rank2Votes": 34,
        "rank3Votes": 16,
        "score": 102.3
      },
      {
        "subcatId": "I0107",
        "label": "パン屋・ベーカリー",
        "votes": 134,
        "rank1Votes": 68,
        "rank2Votes": 42,
        "rank3Votes": 24,
        "score": 76.3
      },
      {
        "subcatId": "I0503",
        "label": "文化・体験教室",
        "votes": 102,
        "rank1Votes": 46,
        "rank2Votes": 34,
        "rank3Votes": 22,
        "score": 54.8
      },
      {
        "subcatId": "I0104",
        "label": "定食・食堂",
        "votes": 112,
        "rank1Votes": 30,
        "rank2Votes": 44,
        "rank3Votes": 38,
        "score": 50.2
      },
      {
        "subcatId": "I0203",
        "label": "雑貨・生活用品店",
        "votes": 82,
        "rank1Votes": 20,
        "rank2Votes": 32,
        "rank3Votes": 30,
        "score": 35.2
      },
      {
        "subcatId": "I0106",
        "label": "弁当・テイクアウト",
        "votes": 60,
        "rank1Votes": 12,
        "rank2Votes": 22,
        "rank3Votes": 26,
        "score": 23.8
      },
      {
        "subcatId": "I0206",
        "label": "花屋・フラワーショップ",
        "votes": 40,
        "rank1Votes": 8,
        "rank2Votes": 14,
        "rank3Votes": 18,
        "score": 15.5
      },
      {
        "subcatId": "I0204",
        "label": "衣料品・セレクトショップ",
        "votes": 29,
        "rank1Votes": 5,
        "rank2Votes": 10,
        "rank3Votes": 14,
        "score": 10.6
      }
    ],
    "sourceImages": [],
    "missingFields": [],
    "fieldEvidence": {},
    "sourceNotes": [],
    "residentVoices": [
      {
        "author": "50代・女性（地域住民）",
        "text": "お参りの帰りにお抹茶や季節の和菓子を楽しめる上品な甘味処があると本当に嬉しいです。",
        "date": "2026-10-25"
      },
      {
        "author": "30代・男性（地域住民）",
        "text": "宇都宮の伝統や食文化を発信するような、こだわりの和カフェやテイクアウト店を期待しています。",
        "date": "2026-10-20"
      }
    ],
    "galleryVersion": "2026-10-26-interiors-v1"
  },
  {
    "id": "prop-stone-08",
    "code": "PROP-STONE-008",
    "source": {
      "site": "マチリク専任AI査定物件",
      "url": "https://machiriku.city.utsunomiya.local/properties/prop-stone-08",
      "listingId": "prop-stone-08",
      "displayListingNumber": "PROP-STONE-008",
      "retrievedAt": "2026-10-26T10:00:00+09:00",
      "listingUpdatedAt": "2026-10-26",
      "listingUpdatedAtRaw": "2026/10/26"
    },
    "title": "南宇都宮大谷石スタジオ・蔵 1階",
    "buildingName": "南宇都宮大谷石蔵スタジオ",
    "unitNumber": "1階",
    "propertyType": "賃貸店舗事務所",
    "subtitle": "大谷石蔵リノベ物件 / 1階/1階建 / 57.2㎡",
    "sourceArea": "宇都宮市吉野",
    "address": "栃木県宇都宮市吉野2丁目6-15",
    "access": "南宇都宮駅 徒歩3分",
    "rent": 135000,
    "rentRaw": "13.5万円",
    "rentTaxStatus": "税込",
    "managementFee": 8000,
    "deposit": "2ヶ月",
    "keyMoney": "1ヶ月",
    "securityDeposit": "なし",
    "otherFees": [
      {
        "name": "敷地内駐車場1台",
        "amountRaw": "月額6,000円"
      },
      {
        "name": "仲介手数料",
        "amountRaw": "賃料1ヶ月分＋税"
      }
    ],
    "areaTsubo": 17.3,
    "areaSqm": 57.2,
    "areaTsuboBasis": "calculated (57.2 sqm / 3.305785)",
    "floor": "1階/1階建",
    "floorNumber": "1階",
    "totalFloors": "1階建（平屋）",
    "structure": "大谷石造・木造平屋",
    "builtYear": "1952年築（2020年耐震・設備リノベーション済）",
    "handover": "即時",
    "listingStatusRaw": "空室（大谷石蔵リノベスタジオ）",
    "condition": "大谷石現し内装、モルタル土間床、天井高4.0m、耐震補強済",
    "infrastructure": {
      "hasInuki": false,
      "hasParking": true,
      "hasBarrierFree": false,
      "hasPrivateToilet": true,
      "hasIndividualAc": true,
      "hasPower": false,
      "hasCityGas": false,
      "hasWaterDrainage": true,
      "hasGreaseTrap": false,
      "hasExhaustDuct": false
    },
    "featureTags": [
      "宇都宮の文化遺産「大谷石造り」の歴史的蔵建築",
      "2020年耐震改修・水回り設備完全刷新済み",
      "天井高約4.0mの木造トラス大空間",
      "作品展示用スポットライトライティングレール"
    ],
    "permittedUses": [
      "クリエイティブスタジオ",
      "アートギャラリー",
      "工房・クラフト体験教室",
      "アンティーク・雑貨",
      "カフェ・アトリエ"
    ],
    "facilities": [
      "宇都宮の文化遺産「大谷石造り」の歴史的蔵建築",
      "2020年耐震改修・水回り設備完全刷新済み",
      "天井高約4.0mの木造トラス大空間",
      "作品展示用スポットライトライティングレール",
      "新品水洗トイレ・給排水シンク完備",
      "エアコン完備（大谷石の高い蓄熱・調湿効果あり）",
      "敷地内専用駐車場あり"
    ],
    "description": "南宇都宮駅前の大谷石蔵群エリアに位置する、本物の大谷石造りの蔵をリノベーションした唯一無二の貸テナントです。大谷石特有の温もりあるテクスチャーと高い調湿性・遮音性を備え、4m超の木造トラス天井が圧倒的な存在感を放ちます。2020年に耐震補強と水回り設備の全面更新を完了。陶芸・木工などのクラフト工房、現代アートギャラリー、写真スタジオ、隠れ家カフェに最適です。",
    "broker": {
      "name": "大谷石ヘリテージ不動産",
      "listingReference": "MCH-STONE-2026-08"
    },
    "status": "listed",
    "statusLabel": "募集中",
    "isPr": false,
    "ownerId": "owner_utsunomiya_08",
    "ownerName": "吉野大谷石保存会",
    "location": {
      "lat": 36.541245,
      "lng": 139.872314,
      "accuracy": "pinpoint",
      "sourceUrl": "https://machiriku.city.utsunomiya.local/properties/prop-stone-08"
    },
    "mapCoords": {
      "x": null,
      "y": null,
      "lat": 36.541245,
      "lng": 139.872314,
      "isApproximate": true
    },
    "isOutOfMap": true,
    "coverImage": "assets/properties/prop-stone-08/01_exterior.jpg",
    "imageCaption": "外観 / 南宇都宮・歴史ある大谷石造りの蔵",
    "gallery": [
      {
        "index": 0,
        "kind": "exterior",
        "label": "外観 / 南宇都宮・歴史ある大谷石造りの蔵",
        "url": "assets/properties/prop-stone-08/01_exterior.jpg",
        "localPath": "assets/properties/prop-stone-08/01_exterior.jpg"
      },
      {
        "kind": "interior",
        "label": "内装（大谷石壁・木造トラス・展示スペース）",
        "url": "assets/properties/prop-stone-08/02_interior.jpg",
        "localPath": "assets/properties/prop-stone-08/02_interior.jpg",
        "index": 1
      },
      {
        "kind": "interior",
        "label": "内装（入口側からの採光・展示スペース別アングル）",
        "url": "assets/properties/prop-stone-08/03_interior.jpg",
        "localPath": "assets/properties/prop-stone-08/03_interior.jpg",
        "index": 2
      },
      {
        "kind": "facility",
        "label": "設備（作業台・収納棚・展示用スポットライト）",
        "url": "assets/properties/prop-stone-08/04_facility.jpg",
        "localPath": "assets/properties/prop-stone-08/04_facility.jpg",
        "index": 3
      }
    ],
    "votesCount": 185,
    "demandScore": 237.6,
    "topDemands": [
      {
        "subcatId": "I0503",
        "label": "文化・体験教室",
        "votes": 104,
        "rank1Votes": 72,
        "rank2Votes": 22,
        "rank3Votes": 10,
        "score": 70.6
      },
      {
        "subcatId": "I0203",
        "label": "雑貨・生活用品店",
        "votes": 94,
        "rank1Votes": 42,
        "rank2Votes": 34,
        "rank3Votes": 18,
        "score": 51.5
      },
      {
        "subcatId": "I0101",
        "label": "カフェ・喫茶店",
        "votes": 94,
        "rank1Votes": 30,
        "rank2Votes": 36,
        "rank3Votes": 28,
        "score": 44.4
      },
      {
        "subcatId": "I0206",
        "label": "花屋・フラワーショップ",
        "votes": 54,
        "rank1Votes": 16,
        "rank2Votes": 20,
        "rank3Votes": 18,
        "score": 24.4
      },
      {
        "subcatId": "I0205",
        "label": "書店・文具店",
        "votes": 46,
        "rank1Votes": 12,
        "rank2Votes": 16,
        "rank3Votes": 18,
        "score": 19.4
      },
      {
        "subcatId": "I0107",
        "label": "パン屋・ベーカリー",
        "votes": 37,
        "rank1Votes": 7,
        "rank2Votes": 14,
        "rank3Votes": 16,
        "score": 14.3
      },
      {
        "subcatId": "I0603",
        "label": "ペット関連店舗",
        "votes": 22,
        "rank1Votes": 4,
        "rank2Votes": 8,
        "rank3Votes": 10,
        "score": 8.3
      },
      {
        "subcatId": "I0301",
        "label": "美容室・ヘアサロン",
        "votes": 14,
        "rank1Votes": 2,
        "rank2Votes": 4,
        "rank3Votes": 8,
        "score": 4.7
      }
    ],
    "sourceImages": [],
    "missingFields": [],
    "fieldEvidence": {},
    "sourceNotes": [],
    "residentVoices": [
      {
        "author": "30代・女性（地域住民）",
        "text": "大谷石の蔵の空間は本当に特別。ワークショップや展示ができるギャラリースタジオができると文化の発信地になります！",
        "date": "2026-10-23"
      },
      {
        "author": "40代・男性（地域住民）",
        "text": "南宇都宮の石蔵文化を守りつつ、休日に行きたくなるような体験工房やカフェに期待しています。",
        "date": "2026-10-18"
      }
    ],
    "galleryVersion": "2026-10-26-interiors-v1"
  },
  {
    "id": "prop-tomatsuri-09",
    "code": "PROP-TOMATSURI-009",
    "source": {
      "site": "マチリク専任AI査定物件",
      "url": "https://machiriku.city.utsunomiya.local/properties/prop-tomatsuri-09",
      "listingId": "prop-tomatsuri-09",
      "displayListingNumber": "PROP-TOMATSURI-009",
      "retrievedAt": "2026-10-26T10:00:00+09:00",
      "listingUpdatedAt": "2026-10-26",
      "listingUpdatedAtRaw": "2026/10/26"
    },
    "title": "戸祭競輪場通りサニープレイス 1階/102",
    "buildingName": "戸祭競輪場通りサニープレイス",
    "unitNumber": "102",
    "propertyType": "賃貸店舗",
    "subtitle": "ロードサイドサロン / 1階/2階建 / 78.0㎡",
    "sourceArea": "宇都宮市中戸祭町",
    "address": "栃木県宇都宮市中戸祭町825-4",
    "access": "東武宇都宮駅 徒歩28分",
    "rent": 210000,
    "rentRaw": "21.0万円",
    "rentTaxStatus": "税込",
    "managementFee": 15000,
    "deposit": "2ヶ月",
    "keyMoney": "1ヶ月",
    "securityDeposit": "なし",
    "otherFees": [
      {
        "name": "専用駐車場3台分",
        "amountRaw": "賃料に含む"
      },
      {
        "name": "仲介手数料",
        "amountRaw": "賃料1ヶ月分＋税"
      }
    ],
    "areaTsubo": 23.6,
    "areaSqm": 78,
    "areaTsuboBasis": "calculated (78.0 sqm / 3.305785)",
    "floor": "1階/2階建",
    "floorNumber": "1階",
    "totalFloors": "2階建",
    "structure": "鉄骨造",
    "builtYear": "2017年3月",
    "handover": "相談（即時可）",
    "listingStatusRaw": "空き店舗（元美容室ヘアサロン居抜き）",
    "condition": "元ヘアサロン居抜き（セット面4席配線、シャンプー配管2台分、ボイラー残置）",
    "infrastructure": {
      "hasInuki": true,
      "hasParking": true,
      "hasBarrierFree": false,
      "hasPrivateToilet": true,
      "hasIndividualAc": true,
      "hasPower": false,
      "hasCityGas": true,
      "hasWaterDrainage": true,
      "hasGreaseTrap": false,
      "hasExhaustDuct": false
    },
    "featureTags": [
      "主要幹線道路「競輪場通り」沿いロードサイド",
      "店舗前面に専用無料駐車場3台分完備",
      "白を基調とした開放的なガラス張りファサード",
      "セット面用床下配線・スポット照明",
      "スタッフルーム・洗濯機パン"
    ],
    "permittedUses": [
      "美容室・ヘアサロン",
      "理容室・バーバー",
      "ネイル・エステサロン",
      "ジム・フィットネススタジオ",
      "整体・整骨院"
    ],
    "facilities": [
      "宇都宮市北部の主要幹線道路「競輪場通り」沿い好立地",
      "店舗前面に専用無料駐車場3台分完備（車社会対応）",
      "白を基調とした明るく開放的なガラス張りファサード",
      "大型ガス給湯器・サロン用給排水配管残置",
      "セット面用床下配線・スポット照明",
      "スタッフルーム・洗濯機パン・専用トイレ",
      "個別天井カセット型エアコン2基"
    ],
    "description": "宇都宮市の人気住宅エリア・戸祭地区を通る幹線「競輪場通り」沿いのロードサイド店舗です。店舗正面に専用駐車場3台分を備えており、マイカー来客に完全対応。白を基調とした爽やかなファサードと大判ガラス面で車通りからの視認性も抜群です。元人気ヘアサロンの居抜きで、セット面配線、シャンプー台配管、大型給湯ボイラー、スタッフルームが残置されており、サロン開業コストを劇的に圧縮できます。",
    "broker": {
      "name": "栃木ロードサイドテナントセンター",
      "listingReference": "MCH-TOMAT-2026-09"
    },
    "status": "listed",
    "statusLabel": "募集中",
    "isPr": false,
    "ownerId": "owner_utsunomiya_09",
    "ownerName": "戸祭エステート開発",
    "location": {
      "lat": 36.578412,
      "lng": 139.878523,
      "accuracy": "pinpoint",
      "sourceUrl": "https://machiriku.city.utsunomiya.local/properties/prop-tomatsuri-09"
    },
    "mapCoords": {
      "x": null,
      "y": null,
      "lat": 36.578412,
      "lng": 139.878523,
      "isApproximate": true
    },
    "isOutOfMap": true,
    "coverImage": "assets/properties/prop-tomatsuri-09/01_exterior.jpg",
    "imageCaption": "外観 / 競輪場通りロードサイド・白基調店舗と専用駐車場",
    "gallery": [
      {
        "index": 0,
        "kind": "exterior",
        "label": "外観 / 競輪場通りロードサイド・白基調店舗と専用駐車場",
        "url": "assets/properties/prop-tomatsuri-09/01_exterior.jpg",
        "localPath": "assets/properties/prop-tomatsuri-09/01_exterior.jpg"
      },
      {
        "kind": "interior",
        "label": "内装（セット面・ミラー・シャンプーブース）",
        "url": "assets/properties/prop-tomatsuri-09/02_interior.jpg",
        "localPath": "assets/properties/prop-tomatsuri-09/02_interior.jpg",
        "index": 1
      }
    ],
    "votesCount": 210,
    "demandScore": 272.2,
    "topDemands": [
      {
        "subcatId": "I0301",
        "label": "美容室・ヘアサロン",
        "votes": 126,
        "rank1Votes": 92,
        "rank2Votes": 24,
        "rank3Votes": 10,
        "score": 88.6
      },
      {
        "subcatId": "I0304",
        "label": "ジム・フィットネススタジオ",
        "votes": 90,
        "rank1Votes": 42,
        "rank2Votes": 32,
        "rank3Votes": 16,
        "score": 50.8
      },
      {
        "subcatId": "I0303",
        "label": "ネイル・エステサロン",
        "votes": 88,
        "rank1Votes": 28,
        "rank2Votes": 36,
        "rank3Votes": 24,
        "score": 42.6
      },
      {
        "subcatId": "I0302",
        "label": "理容室・バーバー",
        "votes": 58,
        "rank1Votes": 18,
        "rank2Votes": 22,
        "rank3Votes": 18,
        "score": 27.1
      },
      {
        "subcatId": "I0601",
        "label": "クリーニング店",
        "votes": 62,
        "rank1Votes": 12,
        "rank2Votes": 24,
        "rank3Votes": 26,
        "score": 25.0
      },
      {
        "subcatId": "I0101",
        "label": "カフェ・喫茶店",
        "votes": 48,
        "rank1Votes": 8,
        "rank2Votes": 18,
        "rank3Votes": 22,
        "score": 18.3
      },
      {
        "subcatId": "I0603",
        "label": "ペット関連店舗",
        "votes": 30,
        "rank1Votes": 6,
        "rank2Votes": 10,
        "rank3Votes": 14,
        "score": 11.5
      },
      {
        "subcatId": "I0202",
        "label": "食料品・生鮮店",
        "votes": 22,
        "rank1Votes": 4,
        "rank2Votes": 8,
        "rank3Votes": 10,
        "score": 8.3
      }
    ],
    "sourceImages": [],
    "missingFields": [],
    "fieldEvidence": {},
    "sourceNotes": [],
    "residentVoices": [
      {
        "author": "30代・女性（地域住民）",
        "text": "駐車場があって通いやすい美容室やネイルサロンが欲しいです。平日の昼間にサッと行けるお店を希望！",
        "date": "2026-10-24"
      },
      {
        "author": "40代・男性（地域住民）",
        "text": "仕事帰りや週末に寄れるパーソナルジムや整体院ができると健康のために通いたいです。",
        "date": "2026-10-20"
      }
    ],
    "galleryVersion": "2026-10-26-interiors-v1"
  },
  {
    "id": "prop-miyukigahara-10",
    "code": "PROP-MIYUKIGAHARA-010",
    "source": {
      "site": "マチリク専任AI査定物件",
      "url": "https://machiriku.city.utsunomiya.local/properties/prop-miyukigahara-10",
      "listingId": "prop-miyukigahara-10",
      "displayListingNumber": "PROP-MIYUKIGAHARA-010",
      "retrievedAt": "2026-10-26T10:00:00+09:00",
      "listingUpdatedAt": "2026-10-26",
      "listingUpdatedAtRaw": "2026/10/26"
    },
    "title": "御幸ケ原コミュニティプラザ 1階/101",
    "buildingName": "御幸ケ原コミュニティプラザ",
    "unitNumber": "101",
    "propertyType": "賃貸店舗事務所",
    "subtitle": "郊外タウン複合店舗 / 1階/2階建 / 80.5㎡",
    "sourceArea": "宇都宮市御幸ケ原町",
    "address": "栃木県宇都宮市御幸ケ原町142-8",
    "access": "岡本駅 徒歩18分",
    "rent": 182000,
    "rentRaw": "18.2万円",
    "rentTaxStatus": "税込",
    "managementFee": 18000,
    "deposit": "2ヶ月",
    "keyMoney": "1ヶ月",
    "securityDeposit": "なし",
    "otherFees": [
      {
        "name": "共用駐車場10台分利用権",
        "amountRaw": "共益費に含む"
      },
      {
        "name": "仲介手数料",
        "amountRaw": "賃料1ヶ月分＋税"
      }
    ],
    "areaTsubo": 24.35,
    "areaSqm": 80.5,
    "areaTsuboBasis": "calculated (80.5 sqm / 3.305785)",
    "floor": "1階/2階建",
    "floorNumber": "1階",
    "totalFloors": "2階建",
    "structure": "RC(鉄筋コンクリート造)",
    "builtYear": "2013年10月",
    "handover": "即時",
    "listingStatusRaw": "空室（元学習塾・スクール居抜き）",
    "condition": "元個別指導学習塾居抜き（個別ブース・ホワイトボード・教卓・OA配線完備）",
    "infrastructure": {
      "hasInuki": true,
      "hasParking": true,
      "hasBarrierFree": true,
      "hasPrivateToilet": false,
      "hasIndividualAc": true,
      "hasPower": false,
      "hasCityGas": false,
      "hasWaterDrainage": false,
      "hasGreaseTrap": false,
      "hasExhaustDuct": false
    },
    "featureTags": [
      "御幸ケ原の大型ファミリー住宅地中心部・生活道路沿い",
      "敷地内共用大型駐車場10台以上・駐輪場あり",
      "個別学習指導ブース・机・椅子・ホワイトボード残置",
      "共用男女別トイレ・洗面所",
      "LED照明"
    ],
    "permittedUses": [
      "学習塾・スクール",
      "文化・体験教室",
      "小児・一般クリニック",
      "デイサービス・福祉",
      "プログラミング教室"
    ],
    "facilities": [
      "御幸ケ原の大型ファミリー住宅地中心部・生活道路沿い",
      "敷地内共用大型駐車場10台以上完備・駐輪場あり",
      "個別学習指導ブース・机・椅子・ホワイトボード残置",
      "共用男女別トイレ・洗面所",
      "個別空調エアコン2系統・LED照明",
      "バリアフリー対応エントランス",
      "即時開業可能"
    ],
    "description": "宇都宮市東部の成熟したファミリーベッドタウン「御幸ケ原町」の複合コミュニティビル1階テナントです。前面に10台以上駐車可能な共用駐車場を備えており、近隣小中学校からのアクセスも良好。元大手個別指導学習塾の居抜きで、個別ブースやホワイトボード、面談コーナー、事務スペースがそのまま活用できます。学習塾、英語・プログラミングスクール、小児科クリニック、福祉施設等に最適です。",
    "broker": {
      "name": "御幸都市開発エステート",
      "listingReference": "MCH-MIYUKI-2026-10"
    },
    "status": "listed",
    "statusLabel": "募集中",
    "isPr": false,
    "ownerId": "owner_utsunomiya_10",
    "ownerName": "御幸ケ原タウンマネジメント",
    "location": {
      "lat": 36.586231,
      "lng": 139.919542,
      "accuracy": "pinpoint",
      "sourceUrl": "https://machiriku.city.utsunomiya.local/properties/prop-miyukigahara-10"
    },
    "mapCoords": {
      "x": null,
      "y": null,
      "lat": 36.586231,
      "lng": 139.919542,
      "isApproximate": true
    },
    "isOutOfMap": true,
    "coverImage": "assets/properties/prop-miyukigahara-10/01_exterior.jpg",
    "imageCaption": "外観 / 御幸ケ原タウンセンター・1階共用駐車場付き",
    "gallery": [
      {
        "index": 0,
        "kind": "exterior",
        "label": "外観 / 御幸ケ原タウンセンター・1階共用駐車場付き",
        "url": "assets/properties/prop-miyukigahara-10/01_exterior.jpg",
        "localPath": "assets/properties/prop-miyukigahara-10/01_exterior.jpg"
      },
      {
        "kind": "interior",
        "label": "内装（個別学習ブース・ホワイトボード）",
        "url": "assets/properties/prop-miyukigahara-10/02_interior.jpg",
        "localPath": "assets/properties/prop-miyukigahara-10/02_interior.jpg",
        "index": 1
      },
      {
        "kind": "interior",
        "label": "内装（教材棚から見た教室・窓側の採光）",
        "url": "assets/properties/prop-miyukigahara-10/03_interior.jpg",
        "localPath": "assets/properties/prop-miyukigahara-10/03_interior.jpg",
        "index": 2
      }
    ],
    "votesCount": 176,
    "demandScore": 227.6,
    "topDemands": [
      {
        "subcatId": "I0401",
        "label": "学習塾・スクール",
        "votes": 106,
        "rank1Votes": 78,
        "rank2Votes": 20,
        "rank3Votes": 8,
        "score": 75.8
      },
      {
        "subcatId": "I0701",
        "label": "クリニック",
        "votes": 76,
        "rank1Votes": 34,
        "rank2Votes": 28,
        "rank3Votes": 14,
        "score": 42.4
      },
      {
        "subcatId": "I0503",
        "label": "文化・体験教室",
        "votes": 68,
        "rank1Votes": 22,
        "rank2Votes": 26,
        "rank3Votes": 20,
        "score": 32.7
      },
      {
        "subcatId": "I0702",
        "label": "福祉・介護サービス",
        "votes": 52,
        "rank1Votes": 16,
        "rank2Votes": 20,
        "rank3Votes": 16,
        "score": 24.3
      },
      {
        "subcatId": "I0202",
        "label": "食料品・生鮮店",
        "votes": 48,
        "rank1Votes": 10,
        "rank2Votes": 18,
        "rank3Votes": 20,
        "score": 19.6
      },
      {
        "subcatId": "I0106",
        "label": "弁当・テイクアウト",
        "votes": 40,
        "rank1Votes": 8,
        "rank2Votes": 14,
        "rank3Votes": 18,
        "score": 15.7
      },
      {
        "subcatId": "I0601",
        "label": "クリーニング店",
        "votes": 29,
        "rank1Votes": 5,
        "rank2Votes": 10,
        "rank3Votes": 14,
        "score": 10.8
      },
      {
        "subcatId": "I0602",
        "label": "修理サービス",
        "votes": 17,
        "rank1Votes": 3,
        "rank2Votes": 6,
        "rank3Votes": 8,
        "score": 6.3
      }
    ],
    "sourceImages": [],
    "missingFields": [],
    "fieldEvidence": {},
    "sourceNotes": [],
    "residentVoices": [
      {
        "author": "40代・女性（地域住民）",
        "text": "子供が安全に通えるプログラミングや英語のスクールが徒歩圏内にできたらぜひ通わせたいです。",
        "date": "2026-10-22"
      },
      {
        "author": "30代・男性（地域住民）",
        "text": "駐車場が広くて送り迎えがしやすい学習塾や習い事教室がこの地域には必要です。",
        "date": "2026-10-18"
      }
    ],
    "galleryVersion": "2026-10-26-interiors-v1"
  }
];

  const USERS = {
    resident: {
      id: "usr-res-01",
      name: "田中 一郎",
      role: "resident",
      roleName: "地域住民",
      email: "tanaka.ichiro@example.com",
      phone: "090-1234-5678",
      livingArea: "宇都宮市江野町",
      ageGroup: "30代",
      gender: "女性",
      livingDistanceKm: 0.4,
      locations: [
        { id: "loc-home", label: "自宅", address: "栃木県宇都宮市江野町5丁目付近", lat: 36.5608, lng: 139.8825 },
        { id: "loc-work", label: "職場・学校", address: "栃木県宇都宮市川向町1丁目付近（宇都宮駅）", lat: 36.5590, lng: 139.8980 }
      ],
      followedProps: [],
      votedProps: {},
      receivedCoupons: [],
      answeredSurveys: []
    },
    business: {
      id: "usr-biz-01",
      name: "鈴木 健太",
      role: "business",
      roleName: "出店事業主",
      businessName: "合同会社日光珈琲舎",
      brand: "日光焙煎珈琲スタンド / 釜川クラフトピッツァ",
      company: "合同会社日光珈琲舎",
      preferredIndustries: ["I0101", "I0107"],
      email: "suzuki.kenta@nikko-coffee.jp",
      phone: "",
      experienceYears: "飲食業界歴12年（うち店舗統括マネージャー5年）",
      qualifications: [
        { name: "調理師免許", number: "第12458号 (栃木県知事)", verified: true },
        { name: "食品衛生責任者", number: "東食第8823号", verified: true },
        { name: "防火管理者（甲種）", number: "宇消第1044号", verified: true }
      ],
      story: "栃木県日光市出身。都内のスペシャルティコーヒー専門店やイタリアンバルで12年修行を積み、地元栃木の魅力を食と空間で発信したいとUターンしました。単なる飲食店にとどまらず、地域の生産者と街の人々が日常的に交差する『サードプレイス』を創出することを目指しています。",
      avgSatisfaction: 4.5,
      reviewCount: 4,
      activeSurveys: ["srv-init-01", "srv-init-02"],
      activeCoupons: ["cpn-survey-01"]
    },
    owner: {
      id: "usr-owner-01",
      name: "佐藤 武雄",
      role: "owner",
      roleName: "物件オーナー",
      email: "sato.takeo@sato-fudosan.co.jp",
      phone: "",
      company: "佐藤不動産管理（個人オーナー）",
      ownedPropIds: [],
      activePrPropIds: []
    },
    admin: {
      id: "usr-admin-01",
      name: "マチリク事務局管理者",
      role: "admin",
      roleName: "運営管理者",
      email: "admin@machiriku.utsunomiya.jp"
    }
  };

  // HOME'S supplies listing facts, not applications, reviews, owners or coupons.
  const INITIAL_APPLICATIONS = [];

  // 業種別アンケートテンプレート (surveys.survey_kind = 'TEMPLATE', survey_status = 'DRAFT')
  const SURVEY_TEMPLATES = [
    {
      id: "tpl-I0101",
      tenancyId: null,
      industryTypeId: "I0101",
      industryLabel: "カフェ・喫茶店",
      surveyKind: "TEMPLATE",
      surveyStatus: "DRAFT",
      title: "カフェ・喫茶店向け 来店アンケート",
      customerTitle: "ご来店アンケート",
      templateDescription: "ドリンク・フードの満足度や居心地について、お客様から手軽に声をいただく基本セットです。",
      description: "本日はご来店ありがとうございます。より良いお店づくりのため、1分ほどアンケートにご協力ください。",
      questions: [
        {
          id: "tpl-q-101-2",
          questionNo: 2,
          questionText: "今回のご来店目的を教えてください",
          answerKind: "SINGLE",
          isRequired: true,
          options: [
            { id: "tpl-opt-101-2-1", optionText: "休憩・ひと休み", displayOrder: 1 },
            { id: "tpl-opt-101-2-2", optionText: "友人・家族との会話", displayOrder: 2 },
            { id: "tpl-opt-101-2-3", optionText: "仕事・勉強・読書", displayOrder: 3 },
            { id: "tpl-opt-101-2-4", optionText: "テイクアウト利用", displayOrder: 4 }
          ]
        },
        {
          id: "tpl-q-101-3",
          questionNo: 3,
          questionText: "特に満足いただいた点はどれですか？",
          answerKind: "SINGLE",
          isRequired: true,
          options: [
            { id: "tpl-opt-101-3-1", optionText: "コーヒー・ドリンクの味", displayOrder: 1 },
            { id: "tpl-opt-101-3-2", optionText: "フード・スイーツの味", displayOrder: 2 },
            { id: "tpl-opt-101-3-3", optionText: "店内の雰囲気・居心地", displayOrder: 3 },
            { id: "tpl-opt-101-3-4", optionText: "スタッフの接客", displayOrder: 4 },
            { id: "tpl-opt-101-3-5", optionText: "価格とのバランス", displayOrder: 5 }
          ]
        },
        {
          id: "tpl-q-101-4",
          questionNo: 4,
          questionText: "今後あったら嬉しいメニューや時間帯はありますか？",
          answerKind: "SINGLE",
          isRequired: false,
          options: [
            { id: "tpl-opt-101-4-1", optionText: "朝モーニング営業の拡充", displayOrder: 1 },
            { id: "tpl-opt-101-4-2", optionText: "季節限定ドリンク・スイーツ", displayOrder: 2 },
            { id: "tpl-opt-101-4-3", optionText: "ランチ・軽食セット", displayOrder: 3 },
            { id: "tpl-opt-101-4-4", optionText: "今のままで十分満足", displayOrder: 4 }
          ]
        },
        {
          id: "tpl-q-101-5",
          questionNo: 5,
          questionText: "お店へのご感想・ご要望があればお聞かせください（任意）",
          answerKind: "TEXT",
          isRequired: false,
          options: []
        }
      ]
    },
    {
      id: "tpl-I0102",
      tenancyId: null,
      industryTypeId: "I0102",
      industryLabel: "レストラン・飲食",
      surveyKind: "TEMPLATE",
      surveyStatus: "DRAFT",
      title: "レストラン・飲食店向け 来店アンケート",
      customerTitle: "お食事のご感想アンケート",
      templateDescription: "お料理の提供スピード・ボリューム・再来店意向を把握する標準テンプレートです。",
      description: "本日はお食事にお越しいただきありがとうございます。今後のメニューや接客の改善に活かしてまいります。",
      questions: [
        {
          id: "tpl-q-102-2",
          questionNo: 2,
          questionText: "お料理の味・ボリュームはいかがでしたか？",
          answerKind: "SINGLE",
          isRequired: true,
          options: [
            { id: "tpl-opt-102-2-1", optionText: "期待以上だった", displayOrder: 1 },
            { id: "tpl-opt-102-2-2", optionText: "ちょうど良く満足した", displayOrder: 2 },
            { id: "tpl-opt-102-2-3", optionText: "普通", displayOrder: 3 },
            { id: "tpl-opt-102-2-4", optionText: "改善してほしい点があった", displayOrder: 4 }
          ]
        },
        {
          id: "tpl-q-102-3",
          questionNo: 3,
          questionText: "当店のことを何でお知りになりましたか？",
          answerKind: "SINGLE",
          isRequired: false,
          options: [
            { id: "tpl-opt-102-3-1", optionText: "通りがかり・店頭を見て", displayOrder: 1 },
            { id: "tpl-opt-102-3-2", optionText: "マチリク（開店のようす）", displayOrder: 2 },
            { id: "tpl-opt-102-3-3", optionText: "SNS・マップ検索", displayOrder: 3 },
            { id: "tpl-opt-102-3-4", optionText: "知人・家族の紹介", displayOrder: 4 }
          ]
        },
        {
          id: "tpl-q-102-4",
          questionNo: 4,
          questionText: "またご来店いただけますか？",
          answerKind: "SINGLE",
          isRequired: true,
          options: [
            { id: "tpl-opt-102-4-1", optionText: "ぜひまた来たい", displayOrder: 1 },
            { id: "tpl-opt-102-4-2", optionText: "機会があれば来たい", displayOrder: 2 },
            { id: "tpl-opt-102-4-3", optionText: "わからない", displayOrder: 3 }
          ]
        },
        {
          id: "tpl-q-102-5",
          questionNo: 5,
          questionText: "お気づきの点やスタッフへのメッセージ（任意）",
          answerKind: "TEXT",
          isRequired: false,
          options: []
        }
      ]
    },
    {
      id: "tpl-I0203",
      tenancyId: null,
      industryTypeId: "I0203",
      industryLabel: "雑貨・小売店",
      surveyKind: "TEMPLATE",
      surveyStatus: "DRAFT",
      title: "雑貨・小売店向け 来店アンケート",
      customerTitle: "お買い物アンケート",
      templateDescription: "品揃え・店内の見やすさ・立ち寄りやすさを確認するテンプレートです。",
      description: "本日はご来店ありがとうございます。商品選びや店内の雰囲気についてぜひご意見をお聞かせください。",
      questions: [
        {
          id: "tpl-q-203-2",
          questionNo: 2,
          questionText: "店内の商品陳列・見やすさはいかがでしたか？",
          answerKind: "SINGLE",
          isRequired: true,
          options: [
            { id: "tpl-opt-203-2-1", optionText: "とても見やすかった", displayOrder: 1 },
            { id: "tpl-opt-203-2-2", optionText: "おおむね見やすかった", displayOrder: 2 },
            { id: "tpl-opt-203-2-3", optionText: "やや探しにくかった", displayOrder: 3 }
          ]
        },
        {
          id: "tpl-q-203-3",
          questionNo: 3,
          questionText: "今後さらに増やしてほしい商品ジャンルはどれですか？",
          answerKind: "SINGLE",
          isRequired: false,
          options: [
            { id: "tpl-opt-203-3-1", optionText: "日常使いの生活雑貨", displayOrder: 1 },
            { id: "tpl-opt-203-3-2", optionText: "ギフト・贈り物向けアイテム", displayOrder: 2 },
            { id: "tpl-opt-203-3-3", optionText: "地元作家・栃木の特産品", displayOrder: 3 },
            { id: "tpl-opt-203-3-4", optionText: "その他", displayOrder: 4 }
          ]
        },
        {
          id: "tpl-q-203-4",
          questionNo: 4,
          questionText: "お探しの商品やご要望があればご記入ください（任意）",
          answerKind: "TEXT",
          isRequired: false,
          options: []
        }
      ]
    },
    {
      id: "tpl-I0301",
      tenancyId: null,
      industryTypeId: "I0301",
      industryLabel: "美容室・サービス",
      surveyKind: "TEMPLATE",
      surveyStatus: "DRAFT",
      title: "美容・生活サービス向け 来店アンケート",
      customerTitle: "ご利用アンケート",
      templateDescription: "カウンセリングの丁寧さ・仕上がり・予約のしやすさを確認するテンプレートです。",
      description: "本日はご来店ありがとうございます。施術やサービスの品質向上のため、率直なご感想をお聞かせください。",
      questions: [
        {
          id: "tpl-q-301-2",
          questionNo: 2,
          questionText: "事前のご説明・カウンセリングは十分でしたか？",
          answerKind: "SINGLE",
          isRequired: true,
          options: [
            { id: "tpl-opt-301-2-1", optionText: "とても丁寧で安心できた", displayOrder: 1 },
            { id: "tpl-opt-301-2-2", optionText: "おおむね十分だった", displayOrder: 2 },
            { id: "tpl-opt-301-2-3", optionText: "もう少し相談したかった", displayOrder: 3 }
          ]
        },
        {
          id: "tpl-q-301-3",
          questionNo: 3,
          questionText: "店舗への通いやすさ・予約の取りやすさはいかがですか？",
          answerKind: "SINGLE",
          isRequired: true,
          options: [
            { id: "tpl-opt-301-3-1", optionText: "通いやすく予約も取りやすい", displayOrder: 1 },
            { id: "tpl-opt-301-3-2", optionText: "平日・夕方以降の枠を増やしてほしい", displayOrder: 2 },
            { id: "tpl-opt-301-3-3", optionText: "土日祝の枠を増やしてほしい", displayOrder: 3 }
          ]
        },
        {
          id: "tpl-q-301-4",
          questionNo: 4,
          questionText: "施術やサービスへのご感想をお聞かせください（任意）",
          answerKind: "TEXT",
          isRequired: false,
          options: []
        }
      ]
    },
    {
      id: "tpl-I0401",
      tenancyId: null,
      industryTypeId: "I0401",
      industryLabel: "教室・コワーキング",
      surveyKind: "TEMPLATE",
      surveyStatus: "DRAFT",
      title: "教室・コワーキング向け 来店アンケート",
      customerTitle: "施設利用アンケート",
      templateDescription: "利用環境の快適さや設備ニーズを把握するためのテンプレートです。",
      description: "本日はご利用ありがとうございます。より快適な空間づくりのため、簡単なアンケートにご協力ください。",
      questions: [
        {
          id: "tpl-q-401-2",
          questionNo: 2,
          questionText: "学習・作業環境（音・明るさ・座席）の快適さはいかがでしたか？",
          answerKind: "SINGLE",
          isRequired: true,
          options: [
            { id: "tpl-opt-401-2-1", optionText: "とても集中できた", displayOrder: 1 },
            { id: "tpl-opt-401-2-2", optionText: "おおむね快適だった", displayOrder: 2 },
            { id: "tpl-opt-401-2-3", optionText: "改善してほしい点がある", displayOrder: 3 }
          ]
        },
        {
          id: "tpl-q-401-3",
          questionNo: 3,
          questionText: "今後充実してほしい設備・サポートは何ですか？",
          answerKind: "SINGLE",
          isRequired: false,
          options: [
            { id: "tpl-opt-401-3-1", optionText: "電源・Wi-Fi・オンライン会議ブース", displayOrder: 1 },
            { id: "tpl-opt-401-3-2", optionText: "駐輪・送迎スペースの案内", displayOrder: 2 },
            { id: "tpl-opt-401-3-3", optionText: "定期利用・回数券プラン", displayOrder: 3 },
            { id: "tpl-opt-401-3-4", optionText: "現在の設備で満足", displayOrder: 4 }
          ]
        },
        {
          id: "tpl-q-401-4",
          questionNo: 4,
          questionText: "ご意見・ご要望があればご記入ください（任意）",
          answerKind: "TEXT",
          isRequired: false,
          options: []
        }
      ]
    }
  ];

  const INITIAL_COUPONS = [
    {
      id: "cpn-survey-01",
      propId: "prop-orion-01",
      storeName: "日光焙煎珈琲スタンド オリオン通り店",
      title: "アンケート回答お礼 ドリンク50円引き",
      type: "amount",
      typeLabel: "割引額",
      discountValue: "50円引き",
      condition: "次回ご来店時・ドリンク全品対象（1会計1回まで）",
      targetType: "survey_respondent",
      targetLabel: "来店後アンケートに回答したお客様",
      maxLimit: 200,
      issuedCount: 4,
      usedCount: 2,
      startDate: "2026-11-15",
      expireDate: "2027-03-31",
      status: "active",
      code: "CPN-ORION50",
      isUsedByCurrentUser: false
    }
  ];

  const INITIAL_SURVEYS = [
    {
      id: "srv-init-01",
      tenancyId: "ten-virtual-prop-orion-01",
      propId: "prop-orion-01",
      storeName: "日光焙煎珈琲スタンド オリオン通り店",
      industryTypeId: null,
      title: "ご来店後の満足度・メニュー改善アンケート",
      surveyTitle: "ご来店後の満足度・メニュー改善アンケート",
      description: "本日はご来店ありがとうございます。今後のメニューや営業時間づくりの参考に、1分ほどでご感想をお聞かせください。",
      surveyKind: "POST_VISIT",
      sourceTemplateId: "tpl-I0101",
      surveyStatus: "OPEN",
      status: "published",
      statusLabel: "公開中",
      qrToken: "mchrk01orion2026open9f4a2c8e1b7d",
      qrTokenHash: "7f83b1657ff1fc53b92dc18148a1d65dfc2d4b1fa3d677284addd200126d9069",
      startsAt: "2026-11-15T09:00:00+09:00",
      endsAt: null,
      rewardCouponId: "cpn-survey-01",
      questions: [
        {
          id: "q-init-01-2",
          questionNo: 2,
          questionText: "今回のご来店目的を教えてください",
          answerKind: "SINGLE",
          isRequired: true,
          options: [
            { id: "opt-init-01-2-1", optionText: "休憩・ひと休み", displayOrder: 1 },
            { id: "opt-init-01-2-2", optionText: "友人・家族との会話", displayOrder: 2 },
            { id: "opt-init-01-2-3", optionText: "仕事・勉強・読書", displayOrder: 3 },
            { id: "opt-init-01-2-4", optionText: "テイクアウト利用", displayOrder: 4 }
          ]
        },
        {
          id: "q-init-01-3",
          questionNo: 3,
          questionText: "特に満足いただいた点はどれですか？",
          answerKind: "SINGLE",
          isRequired: true,
          options: [
            { id: "opt-init-01-3-1", optionText: "コーヒー・ドリンクの味", displayOrder: 1 },
            { id: "opt-init-01-3-2", optionText: "焼き菓子・軽食の味", displayOrder: 2 },
            { id: "opt-init-01-3-3", optionText: "店内の雰囲気・居心地", displayOrder: 3 },
            { id: "opt-init-01-3-4", optionText: "スタッフの接客", displayOrder: 4 }
          ]
        },
        {
          id: "q-init-01-4",
          questionNo: 4,
          questionText: "今後あったら嬉しいサービスはどれですか？",
          answerKind: "SINGLE",
          isRequired: false,
          options: [
            { id: "opt-init-01-4-1", optionText: "朝7時台からのモーニング営業", displayOrder: 1 },
            { id: "opt-init-01-4-2", optionText: "デカフェ・豆乳オプションの拡充", displayOrder: 2 },
            { id: "tpl-opt-01-4-3", optionText: "季節限定の地元いちごスイーツ", displayOrder: 3 },
            { id: "opt-init-01-4-4", optionText: "今のままで十分満足", displayOrder: 4 }
          ]
        },
        {
          id: "q-init-01-5",
          questionNo: 5,
          questionText: "お店へのご感想・ご要望があればお聞かせください（任意）",
          answerKind: "TEXT",
          isRequired: false,
          options: []
        }
      ],
      responses: [
        {
          id: "resp-init-01",
          surveyId: "srv-init-01",
          residentUserId: "usr-demo-r2",
          rating: 5,
          ageGroupSnapshot: "20代",
          genderSnapshot: "女性",
          municipalitySnapshot: "宇都宮市",
          respondedAt: "2026-12-08T14:20:00+09:00",
          answers: [
            { questionId: "q-init-01-2", surveyId: "srv-init-01", optionId: "opt-init-01-2-1", textAnswer: null },
            { questionId: "q-init-01-3", surveyId: "srv-init-01", optionId: "opt-init-01-3-1", textAnswer: null },
            { questionId: "q-init-01-4", surveyId: "srv-init-01", optionId: "tpl-opt-01-4-3", textAnswer: null },
            { questionId: "q-init-01-5", surveyId: "srv-init-01", optionId: null, textAnswer: "ハンドドリップの香りが良く、アーケード内で雨の日も立ち寄りやすかったです。" }
          ]
        },
        {
          id: "resp-init-02",
          surveyId: "srv-init-01",
          residentUserId: "usr-demo-r3",
          rating: 4,
          ageGroupSnapshot: "30代",
          genderSnapshot: "男性",
          municipalitySnapshot: "宇都宮市",
          respondedAt: "2026-12-09T08:45:00+09:00",
          answers: [
            { questionId: "q-init-01-2", surveyId: "srv-init-01", optionId: "opt-init-01-2-4", textAnswer: null },
            { questionId: "q-init-01-3", surveyId: "srv-init-01", optionId: "opt-init-01-3-4", textAnswer: null },
            { questionId: "q-init-01-4", surveyId: "srv-init-01", optionId: "opt-init-01-4-1", textAnswer: null },
            { questionId: "q-init-01-5", surveyId: "srv-init-01", optionId: null, textAnswer: "通勤前に買えるとさらに通いやすくなります。" }
          ]
        },
        {
          id: "resp-init-03",
          surveyId: "srv-init-01",
          residentUserId: "usr-demo-r4",
          rating: 5,
          ageGroupSnapshot: "40代",
          genderSnapshot: "女性",
          municipalitySnapshot: "鹿沼市",
          respondedAt: "2026-12-09T16:10:00+09:00",
          answers: [
            { questionId: "q-init-01-2", surveyId: "srv-init-01", optionId: "opt-init-01-2-2", textAnswer: null },
            { questionId: "q-init-01-3", surveyId: "srv-init-01", optionId: "opt-init-01-3-3", textAnswer: null },
            { questionId: "q-init-01-4", surveyId: "srv-init-01", optionId: "opt-init-01-4-2", textAnswer: null }
          ]
        },
        {
          id: "resp-init-04",
          surveyId: "srv-init-01",
          residentUserId: "usr-demo-r5",
          rating: 4,
          ageGroupSnapshot: "50代",
          genderSnapshot: "男性",
          municipalitySnapshot: "宇都宮市",
          respondedAt: "2026-12-10T11:30:00+09:00",
          answers: [
            { questionId: "q-init-01-2", surveyId: "srv-init-01", optionId: "opt-init-01-2-3", textAnswer: null },
            { questionId: "q-init-01-3", surveyId: "srv-init-01", optionId: "opt-init-01-3-2", textAnswer: null },
            { questionId: "q-init-01-4", surveyId: "srv-init-01", optionId: "opt-init-01-4-4", textAnswer: null },
            { questionId: "q-init-01-5", surveyId: "srv-init-01", optionId: null, textAnswer: "カウンター席が広く落ち着いて作業できました。" }
          ]
        }
      ],
      ratingAvg: 4.5,
      responseCount: 4,
      createdAt: "2026-11-15T08:30:00+09:00",
      updatedAt: "2026-11-15T09:00:00+09:00"
    },
    {
      id: "srv-init-02",
      tenancyId: "ten-virtual-prop-kamagawa-06",
      propId: "prop-kamagawa-06",
      storeName: "釜川テラス ベーカリー＆デリ",
      industryTypeId: null,
      title: "週末ブランチ営業に関するアンケート（下書き）",
      surveyTitle: "週末ブランチ営業に関するアンケート（下書き）",
      description: "ご来店ありがとうございます。週末ブランチの時間帯や人気メニューについてお聞かせください。",
      surveyKind: "POST_VISIT",
      sourceTemplateId: "tpl-I0102",
      surveyStatus: "DRAFT",
      status: "draft",
      statusLabel: "下書き",
      qrToken: null,
      qrTokenHash: null,
      startsAt: null,
      endsAt: null,
      rewardCouponId: null,
      questions: [
        {
          id: "q-init-02-2",
          questionNo: 2,
          questionText: "お料理の味・ボリュームはいかがでしたか？",
          answerKind: "SINGLE",
          isRequired: true,
          options: [
            { id: "opt-init-02-2-1", optionText: "期待以上だった", displayOrder: 1 },
            { id: "opt-init-02-2-2", optionText: "ちょうど良く満足した", displayOrder: 2 },
            { id: "opt-init-02-2-3", optionText: "普通", displayOrder: 3 }
          ]
        },
        {
          id: "q-init-02-3",
          questionNo: 3,
          questionText: "今後期待したいメニューやご要望があればお書きください（任意）",
          answerKind: "TEXT",
          isRequired: false,
          options: []
        }
      ],
      responses: [],
      ratingAvg: 0,
      responseCount: 0,
      createdAt: "2026-12-10T10:00:00+09:00",
      updatedAt: "2026-12-10T10:00:00+09:00"
    }
  ];
  const INITIAL_OFFERS = [];
  const INITIAL_TENANCIES = [];
  const INITIAL_OPENING_PLANS = [];

  // S13: オファー候補事業主プロフィール一覧（business_profiles / business_qualifications / user_preferred_industries 準拠）
  const OFFER_CANDIDATE_BUSINESSES = [
    {
      id: "usr-biz-01",
      name: "鈴木 健太",
      businessName: "合同会社日光珈琲舎",
      representativeName: "鈴木 健太",
      employeeCount: 4,
      preferredArea: "宇都宮市中心市街地・オリオン通り・釜川周辺",
      preferredIndustries: ["I0101", "I0107"],
      preferredRentMin: 140000,
      preferredRentMax: 220000,
      preferredAreaTsuboMin: 12,
      preferredAreaTsuboMax: 20,
      experienceYears: "飲食業界歴12年（うち店舗統括マネージャー5年）",
      managementExperience: "都内カフェ・バル2店舗の立ち上げおよび運営統括を経験",
      qualifications: ["調理師免許", "食品衛生責任者", "防火管理者（甲種）"],
      story: "地元栃木の魅力を食と空間で発信し、地域の生産者と住民が日常的に集えるサードプレイスづくりを目指しています。"
    },
    {
      id: "usr-biz-02",
      name: "小林 誠",
      businessName: "麺処 こばやし",
      representativeName: "小林 誠",
      employeeCount: 3,
      preferredArea: "東武宇都宮駅・池上町・大通り周辺",
      preferredIndustries: ["I0103", "I0104"],
      preferredRentMin: 150000,
      preferredRentMax: 250000,
      preferredAreaTsuboMin: 15,
      preferredAreaTsuboMax: 25,
      experienceYears: "飲食業界歴9年（ラーメン専門店料理長5年）",
      managementExperience: "路面店（18席）の仕込み・原価管理・スタッフ育成を担当",
      qualifications: ["調理師免許", "食品衛生責任者"],
      story: "宇都宮の地元野菜と自家製麺を使った毎日通える一杯を届けたく、居抜き設備を活かせる中心街店舗を探しています。"
    },
    {
      id: "usr-biz-03",
      name: "渡辺 美咲",
      businessName: "宇都宮ベーカリーラボ",
      representativeName: "渡辺 美咲",
      employeeCount: 2,
      preferredArea: "宇都宮市江野町・ユニオン通り・馬場通り周辺",
      preferredIndustries: ["I0107", "I0106"],
      preferredRentMin: 120000,
      preferredRentMax: 200000,
      preferredAreaTsuboMin: 10,
      preferredAreaTsuboMax: 18,
      experienceYears: "製パン・焼菓子製造歴7年",
      managementExperience: "週末マルシェ・ポップアップ出店を3年間継続運営",
      qualifications: ["食品衛生責任者", "菓子製造業許可"],
      story: "朝の通勤・通学時に焼きたてパンとコーヒーを気軽に買える街角のベーカリーを宇都宮中心街に開きたいと考えています。"
    },
    {
      id: "usr-biz-04",
      name: "佐藤 彩香",
      businessName: "Salon Mignon 宇都宮",
      representativeName: "佐藤 彩香",
      employeeCount: 2,
      preferredArea: "戸祭・競輪場通り・駐車場付きロードサイド",
      preferredIndustries: ["I0301", "I0303"],
      preferredRentMin: 150000,
      preferredRentMax: 230000,
      preferredAreaTsuboMin: 18,
      preferredAreaTsuboMax: 28,
      experienceYears: "美容師歴10年（店長経験3年）",
      managementExperience: "完全予約制ヘアサロンの顧客管理・店舗運営を担当",
      qualifications: ["美容師免許・美容所開設届"],
      story: "子育て世代や近隣住民の方が車で気軽に立ち寄れる、落ち着いたプライベートヘアサロンを出店希望です。"
    }
  ];

  // S13: オーナーからの優遇・支援提案条件マスタ
  const OFFER_INCENTIVE_OPTIONS = [
    { key: "free_rent", label: "フリーレント1ヶ月相談可" },
    { key: "interior_support", label: "内装改修工事の補助相談可" },
    { key: "deposit_split", label: "敷金・保証金の分納相談可" },
    { key: "popup_trial", label: "ポップアップ短期お試し出店可" },
    { key: "inuki_transfer", label: "居抜き設備の無償譲渡可" }
  ];

  // 資格・許可・必要書類マスタ (machiriku_schema.sql: qualifications 準拠)
  const QUALIFICATIONS = [
    {
      id: "qual-food-hygiene",
      name: "食品衛生責任者",
      kind: "QUALIFICATION",
      kindLabel: "資格",
      guidanceText: "飲食店営業に必須の資格です。各都道府県の食品衛生協会の講習会（1日）で取得できます（調理師・栄養士等の資格者は講習免除）。",
      guidanceUrl: "https://www.city.utsunomiya.lg.jp/kurashi/eisei/shokuhin/index.html"
    },
    {
      id: "qual-cook",
      name: "調理師免許",
      kind: "QUALIFICATION",
      kindLabel: "資格",
      guidanceText: "実務経験2年以上または養成施設卒業で都道府県試験により取得可能です。",
      guidanceUrl: "https://www.pref.tochigi.lg.jp/e07/welfare/eisei/eisei/chourishi.html"
    },
    {
      id: "qual-restaurant-permit",
      name: "飲食店営業許可（保健所）",
      kind: "PERMIT",
      kindLabel: "営業許可",
      guidanceText: "宇都宮市保健所への事前相談・図面確認・施設検査を経て交付される許可です（着工前の図面相談を推奨）。",
      guidanceUrl: "https://www.city.utsunomiya.lg.jp/kurashi/eisei/shokuhin/1006431.html"
    },
    {
      id: "qual-confectionery-permit",
      name: "菓子製造業許可",
      kind: "PERMIT",
      kindLabel: "営業許可",
      guidanceText: "パン・焼き菓子を製造して販売・卸売する場合に保健所への申請が必要です。",
      guidanceUrl: "https://www.city.utsunomiya.lg.jp/kurashi/eisei/shokuhin/1006431.html"
    },
    {
      id: "qual-barber-beauty",
      name: "美容師免許・美容所開設届",
      kind: "QUALIFICATION",
      kindLabel: "資格・届出",
      guidanceText: "美容師国家資格（厚生労働大臣免許）および宇都宮市保健所への美容所開設届・検査確認が必要です。",
      guidanceUrl: "https://www.city.utsunomiya.lg.jp/kurashi/eisei/seikatsu/index.html"
    },
    {
      id: "qual-fire-mgr",
      name: "防火管理者（甲種）",
      kind: "QUALIFICATION",
      kindLabel: "資格",
      guidanceText: "収容人員30名以上の飲食店・物販店等で選任義務が発生する場合があります（消防本部講習で取得）。",
      guidanceUrl: "https://www.city.utsunomiya.lg.jp/kurashi/bosai/shobo/index.html"
    },
    {
      id: "qual-biz-plan",
      name: "出店事業計画書・収支計画",
      kind: "DOCUMENT",
      kindLabel: "提出書類",
      guidanceText: "初期投資額・月次収支見込み・ターゲット顧客層を記載した簡易事業計画をご用意ください（宇都宮市創業支援窓口でも相談可能）。",
      guidanceUrl: "https://www.city.utsunomiya.lg.jp/sangyo/sangyo/shogyo/index.html"
    }
  ];

  const QUALIFICATIONS_MAP = QUALIFICATIONS.reduce((acc, q) => {
    acc[q.id] = q;
    return acc;
  }, {});

  // 業種別 必要資格・許可要件 (industry_qualification_requirements 準拠)
  const INDUSTRY_QUALIFICATION_REQUIREMENTS = {
    I0101: [
      { qualificationId: "qual-food-hygiene", isRequired: true, conditionText: "カフェ・喫茶店営業で1店舗につき1名選任必須" },
      { qualificationId: "qual-restaurant-permit", isRequired: false, conditionText: "物件決定後に宇都宮市保健所で取得申請（着工前相談推奨）" },
      { qualificationId: "qual-biz-plan", isRequired: false, conditionText: "オーナー審査・面談時の補足資料として推奨" }
    ],
    I0102: [
      { qualificationId: "qual-food-hygiene", isRequired: true, conditionText: "飲食店営業で選任必須" },
      { qualificationId: "qual-cook", isRequired: false, conditionText: "調理専門性の証明として推奨" },
      { qualificationId: "qual-fire-mgr", isRequired: false, conditionText: "収容人員30名以上の客席を設ける場合に必要" }
    ],
    I0103: [
      { qualificationId: "qual-food-hygiene", isRequired: true, conditionText: "飲食店営業で選任必須" },
      { qualificationId: "qual-restaurant-permit", isRequired: false, conditionText: "換気・グリストラップ設備確認の上、保健所で申請" }
    ],
    I0104: [
      { qualificationId: "qual-food-hygiene", isRequired: true, conditionText: "飲食店営業で選任必須" },
      { qualificationId: "qual-cook", isRequired: false, conditionText: "保有している場合は信頼性アピールに有効" }
    ],
    I0105: [
      { qualificationId: "qual-food-hygiene", isRequired: true, conditionText: "飲食店営業で選任必須" },
      { qualificationId: "qual-fire-mgr", isRequired: true, conditionText: "夜間営業・客席規模に応じて選任または防火計画確認が必要" }
    ],
    I0106: [
      { qualificationId: "qual-food-hygiene", isRequired: true, conditionText: "テイクアウト・弁当販売でも選任必須" },
      { qualificationId: "qual-restaurant-permit", isRequired: false, conditionText: "惣菜・飲食店営業許可を保健所へ申請" }
    ],
    I0107: [
      { qualificationId: "qual-food-hygiene", isRequired: true, conditionText: "製造販売の衛生管理責任者として必須" },
      { qualificationId: "qual-confectionery-permit", isRequired: true, conditionText: "パン・焼き菓子製造販売には菓子製造業許可の事前要件確認が必要" }
    ],
    I0301: [
      { qualificationId: "qual-barber-beauty", isRequired: true, conditionText: "美容師免許の保有および保健所への美容所開設届が必須" }
    ],
    I0302: [
      { qualificationId: "qual-barber-beauty", isRequired: true, conditionText: "理容師免許および理容所開設届が必要" }
    ],
    DEFAULT_NON_FOOD: [
      { qualificationId: "qual-biz-plan", isRequired: false, conditionText: "業態概要・運営体制の確認資料として用意を推奨" }
    ]
  };

  // 全33画面仕様定義（レビュー画面S20およびルーター制御用）
  const SCREENS_SPEC = [
    { id: "s01", num: "S01", name: "物件検索・地図・需要", role: "all", roleLabel: "全員", desc: "空き店舗を一覧・地図から探す。需要ランキング表示とアットホーム風カード・Mapbox風地図連携", refExcel: "Row 4 (S01 / home)" },
    { id: "s02", num: "S02", name: "物件詳細", role: "all", roleLabel: "全員", desc: "物件詳細情報、設備、Decidim風住民需要分析、投票・出店応募への導線", refExcel: "Row 5 (S02 / property/detail)" },
    { id: "s03", num: "S03", name: "順位投票・任意アンケート", role: "resident", roleLabel: "地域住民", desc: "第1〜第3希望の順位投票（1.0/0.6/0.3pt係数・距離減衰）、利用意向アンケート", refExcel: "Row 9 (R01 投票)" },
    { id: "s04", num: "S04", name: "フォロー物件一覧", role: "resident", roleLabel: "地域住民", desc: "クリップした物件の状況・出店進捗ステータス確認", refExcel: "企画書 A85-89" },
    { id: "s05", num: "S05", name: "出店計画・進捗閲覧", role: "all", roleLabel: "全員", desc: "決定した事業主のストーリー、開店までのオープンタイムライン・進捗公開", refExcel: "企画書 A49-50 / Decidim" },
    { id: "s06", num: "S06", name: "通知一覧", role: "all", roleLabel: "全員", desc: "投票物件の進捗通知、クーポン獲得通知、応募審査状況の案内", refExcel: "企画書 A31/A87" },
    { id: "s07", num: "S07", name: "物件・地域の需要分析", role: "business_owner", roleLabel: "事業主・オーナー", desc: "shadcn/ui風メトリクス・7大分類別集計グラフ・住民生の声データ", refExcel: "Row 13/15 (B03/O02 需要分析)" },
    { id: "s08", num: "S08", name: "出店申込・資格確認", role: "business", roleLabel: "出店事業主", desc: "想い・ストーリー、事業計画、調理師・食品衛生等の資格確認ステップフォーム", refExcel: "Row 11 (B01 出店応募)" },
    { id: "s09", num: "S09", name: "出店申込一覧", role: "owner_business", roleLabel: "オーナー・事業主", desc: "応募事業主の一覧テーブル・審査進捗ステータス管理", refExcel: "Row 12 (B02 応募状況確認)" },
    { id: "s10", num: "S10", name: "申込詳細・可否判断", role: "owner_business", roleLabel: "オーナー・事業主", desc: "応募者の想い・計画・実績評価確認、面談・承認・合意アクション", refExcel: "Row 16 (O03 出店希望確認)" },
    { id: "s11", num: "S11", name: "登録物件管理", role: "owner", roleLabel: "物件オーナー", desc: "所有物件のステータス管理、応募状況、需要サマリー、PR枠申込導線", refExcel: "Row 14 (O01 登録物件管理)" },
    { id: "s12", num: "S12", name: "物件登録・編集", role: "owner", roleLabel: "物件オーナー", desc: "賃料、面積、設備チェック、写真アップロード、掲載申請フォーム", refExcel: "Row 17/19 (O04/O06 物件登録・編集)" },
    { id: "s13", num: "S13", name: "事業主へのオファー", role: "owner", roleLabel: "物件オーナー", desc: "オーナーから希望業種の事業主へ直接出店を打診するメッセージ送信", refExcel: "企画書 A32-35" },
    { id: "s14", num: "S14", name: "契約成立・物件引渡し", role: "owner_business", roleLabel: "オーナー・事業主", desc: "賃貸借契約締結記録、引渡し完了、開店準備フェーズへの移行", refExcel: "企画書 A30/D35-38" },
    { id: "s15", num: "S15", name: "出店計画の作成・公開", role: "business", roleLabel: "出店事業主", desc: "オープン予定日、店舗名、内装写真、住民への開店メッセージ作成・公開", refExcel: "企画書 A49-50" },
    { id: "s16", num: "S16", name: "ログイン", role: "all", roleLabel: "全員", desc: "利用者認証（ワンクリックでのデモロール切り替えログイン機能付き）", refExcel: "Row 6 (S03 / auth/login)" },
    { id: "s17", num: "S17", name: "種別別の会員登録", role: "all", roleLabel: "全員", desc: "住民・事業主・オーナー別の登録フォーム、formrun風ステップUI", refExcel: "Row 7 (S04 / auth/register)" },
    { id: "s18", num: "S18", name: "プロフィール・経験・資格編集", role: "all", roleLabel: "全員", desc: "事業主の修行経験年数・保有資格証、住民の生活エリア設定", refExcel: "企画書 A18-21/A46" },
    { id: "s19", num: "S19", name: "通知・オファー条件設定", role: "all", roleLabel: "全員", desc: "新着物件通知、投票・応募通知、希望エリア・賃料帯のアラート設定", refExcel: "企画書 A31/A69" },
    { id: "s20", num: "S20", name: "画面一覧・仕様対応表", role: "all", roleLabel: "設計レビュー", desc: "全33画面のマッピング一覧、1クリック画面ジャンプ、仕様準拠表", refExcel: "Row 3 (画面一覧表)" },
    { id: "s21", num: "S21", name: "開店支援サービス", role: "business", roleLabel: "出店事業主", desc: "内装設計施工、厨房機器リース、宇都宮市創業補助金等の提携サポート", refExcel: "企画書 A51-68/A178" },
    { id: "s22", num: "S22", name: "来店アンケート管理", role: "business", roleLabel: "出店事業主", desc: "店舗アンケートの公開状態管理、回答数・平均スコア推移", refExcel: "Row 27 (B04 来店アンケート管理)" },
    { id: "s23", num: "S23", name: "来店アンケート作成", role: "business", roleLabel: "出店事業主", desc: "総合満足度(固定必須)＋独自設問作成、テンプレート選択、設問ガイド", refExcel: "Row 28 (B05 来店アンケート作成)" },
    { id: "s24", num: "S24", name: "アンケート公開前確認", role: "business", roleLabel: "出店事業主", desc: "スマホ実画面プレビュー、受付期間・お礼クーポンの設定と確認", refExcel: "企画書 A51-59" },
    { id: "s25", num: "S25", name: "店内掲示用QR", role: "business", roleLabel: "出店事業主", desc: "印刷対応卓上POPレイアウト、高精細QRコード生成、住民回答への直接リンク", refExcel: "Row 29 (B06 店内掲示用QR)" },
    { id: "s26", num: "S26", name: "来店後アンケート回答", role: "resident", roleLabel: "地域住民", desc: "スマホ最適化の回答フォーム、スター評価、回答完了でクーポン付与", refExcel: "Row 30 (R03 来店後アンケート回答)" },
    { id: "s27", num: "S27", name: "来店アンケート集計", role: "business", roleLabel: "出店事業主", desc: "shadcn/ui風集計ダッシュボード、満足度分布、年代別クロス集計、生の声一覧", refExcel: "Row 31 (B07 来店アンケート集計)" },
    { id: "s28", num: "S28", name: "クーポン作成・配布管理", role: "business", roleLabel: "出店事業主", desc: "STORES風クーポン管理テーブル、発行数・利用数・上限コントロール", refExcel: "Row 32 (B08 クーポン作成・配布管理)" },
    { id: "s29", num: "S29", name: "クーポン設定", role: "business", roleLabel: "出店事業主", desc: "種別(割引/値引/サービス)、対象(投票者/アンケート回答者)、上限枚数設定", refExcel: "企画書 A63-68" },
    { id: "s30", num: "S30", name: "受け取ったクーポン", role: "resident", roleLabel: "地域住民", desc: "まちのコイン風ウォレット、獲得済みチケット一覧、利用期限バッジ", refExcel: "Row 33 (R04 受け取ったクーポン)" },
    { id: "s31", num: "S31", name: "クーポン提示・利用", role: "resident", roleLabel: "地域住民", desc: "店頭提示UI、店員消込スライダー、USEDスタンプアニメーション演出", refExcel: "Row 34 (R05 クーポン提示・利用)" },
    { id: "s32", num: "S32", name: "事業主の実績・顧客評価", role: "owner_business", roleLabel: "オーナー・事業主", desc: "さかさま不動産風プロフィール、来店客平均満足度(4.4)、経歴・クチコミ公開", refExcel: "企画書 A46-48/A54" },
    { id: "s33", num: "S33", name: "物件PR広告", role: "owner", roleLabel: "物件オーナー", desc: "オーナー向け収益プラン、検索トップ注目枠への掲載申込・シミュレーション", refExcel: "企画書 A170-176" }
  ];

  const PROPERTY_FORM_OPTIONS = {
    deposits: ["なし", "1ヶ月", "2ヶ月", "3ヶ月", "4ヶ月", "5ヶ月", "6ヶ月", "相談"],
    keyMonies: ["なし", "1ヶ月", "2ヶ月", "3ヶ月", "相談"],
    securityDeposits: ["なし", "1ヶ月", "2ヶ月", "3ヶ月", "6ヶ月", "10万円", "20万円", "30万円", "50万円", "100万円", "相談"],
    floorNumbers: ["地下2階", "地下1階", "1階", "2階", "3階", "4階", "5階", "6階", "7階", "8階", "9階", "10階以上", "一棟貸し", "その他"],
    totalFloors: ["1階建（平屋）", "2階建", "3階建", "4階建", "5階建", "6階建", "7階建", "8階建", "9階建", "10階建", "11階建以上"],
    structures: ["木造", "軽量鉄骨造", "鉄骨造", "S造(鉄骨造)", "RC(鉄筋コンクリート造)", "SRC(鉄骨鉄筋コンクリート造)", "ALC", "その他"],
    handovers: ["即時", "相談（即時可）", "相談", "1ヶ月後", "2ヶ月後", "3ヶ月後", "要相談"]
  };

  return {
    DATASET_VERSION,
    CATEGORIES,
    SUBCATS,
    INFRASTRUCTURE_FACILITIES,
    PROPERTY_FORM_OPTIONS,
    PROPERTIES,
    USERS,
    INITIAL_APPLICATIONS,
    SURVEY_TEMPLATES,
    INITIAL_SURVEYS,
    INITIAL_COUPONS,
    INITIAL_OFFERS,
    INITIAL_TENANCIES,
    INITIAL_OPENING_PLANS,
    OFFER_CANDIDATE_BUSINESSES,
    OFFER_INCENTIVE_OPTIONS,
    QUALIFICATIONS,
    QUALIFICATIONS_MAP,
    INDUSTRY_QUALIFICATION_REQUIREMENTS,
    SCREENS_SPEC
  };
})();
