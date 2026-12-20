# あと何時間（ato-jikan）

[![demo](https://img.shields.io/badge/demo-live-DA291C?style=flat)](https://jasonin2099.github.io/ato-jikan/)
[![stars](https://img.shields.io/github/stars/Jasonin2099/ato-jikan?style=flat&label=stars&color=1D1D1F&logo=github)](https://github.com/Jasonin2099/ato-jikan/stargazers)
[![last commit](https://img.shields.io/github/last-commit/Jasonin2099/ato-jikan?style=flat&label=last%20commit&color=1A7F37)](https://github.com/Jasonin2099/ato-jikan/commits/main)
[![license](https://img.shields.io/github/license/Jasonin2099/ato-jikan?style=flat&label=license&color=6E6E73)](LICENSE)
[![HTML5](https://img.shields.io/badge/HTML5-3C3C43?style=flat&logo=html5&logoColor=white)](https://developer.mozilla.org/docs/Web/HTML)

[English](README.en.md) ・ [中文](README.zh.md)

学生バイト向け：**扶養の壁（2026年分・令和8年／2027年分・令和9年）を超えずに、今年あと何時間働けるか**を逆算するツール。留学生の「週28時間」上限も同時に計算し、共有用の結果画像（1600×2000）を作れます。

**▶ 使う：** https://jasonin2099.github.io/ato-jikan/

![日本語・中文・English の画面](docs/hero.png)

## できること
- 時給・今年の総支給額・残りの給料日回数から「あと何時間」を算出
- 136 / 150 / 159 / 178 / 197万円 の壁を一覧表示（それぞれ公的な出典つき）
- いまの週の勤務時間から年末の見込みと、親の控除額の変化を表示
- 留学生モード：授業期間 週28時間・長期休業 週40時間で上限を計算
- 日本語／中文／English 切り替え（ブラウザの言語で自動選択・選択を記憶）、ダークモード対応
- 計算はすべて端末内。どこにも送信しません
- 一度開けばオフラインでも使えます。ホーム画面に追加も可

### シフト・掛け持ち・週28時間チェック（留学生）

- **連続する7日間で28時間**：資格外活動許可の「1週28時間以内」は暦の週ではなく、どの日から数えた7日間でも守る必要があります。シフトを入れると全ての7日間を調べ、超える期間と「今日あと何時間入れられるか」を表示します。
- **長期休業**：学則で定める長期休業期間は1日8時間以内。期間は自分で入力します（初日・最終日を含む）。7日間すべてが休業中のときだけ週40時間（8時間×5日）、休業の始まり・終わりをまたぐ7日間は保守的に28時間で判定します。
- **掛け持ち**：バイト先ごとに時給を入れ、全部の時間を合算してチェックします。今後の予定シフトの収入も年収の壁に加えて判定します。
- 日をまたぐシフトは0時で分けて翌日に数え、時間が重なるシフトは1回だけ数えます。データはブラウザ（localStorage）にだけ保存されます。
- 出典：[出入国在留管理庁 資格外活動許可](https://www.moj.go.jp/isa/applications/procedures/nyuukokukanri07_00003.html)

## ルールと出典
数値は [`rules/2026.json`](rules/2026.json) と [`rules/2027.json`](rules/2027.json) にあり、各項目に出典URLと年度を記載しています。令和8年分・令和9年分の基礎控除104万円・給与所得控除74万円（給与収入220万円以下）は同じです。令和9年度与党税制改正大綱（2026-12-18）でも、このツールが使う金額は変わっていません。

| 壁 | 内容 | 出典 |
|---|---|---|
| 136万円 | 74万（給与所得控除）＋62万（扶養親族の所得要件） | 国税庁 No.1410 / 令和8年度改正 |
| 150万円未満 | 19〜22歳の健康保険被扶養者（それ以外は130万円未満） | 日本年金機構 |
| 159万円 | 特定親族特別控除が63万円から減り始める | 国税庁 No.1177 |
| 178万円 | 74万＋基礎控除104万：本人に所得税 | 国税庁 No.1199 |
| 197万円 | 特定親族特別控除がゼロ | 国税庁 No.1177 |
| 週28時間 | 留学生の資格外活動 | 出入国在留管理庁 |

## 注意（免責）
- **住民税は計算していません。** 非課税ラインが自治体ごとに異なるためです。
- **長期休業中の上限は保守的に週40時間**（1日8時間 × 労働基準法第32条）で計算しています。
- 給与収入のみが対象です。税の壁は1〜12月に**支払われた**額、健康保険の扶養は**今後1年の収入見込み**で判定されます（交通費を含む場合あり）。2026年4月からは、給与だけなら労働条件通知書などの契約内容から見込む年収で判定でき、予定外の残業などで結果的に超えても社会通念上妥当な範囲なら扶養のままです（時間が書かれていない「シフト制による」契約では使えません。[日本年金機構](https://www.nenkin.go.jp/oshirase/taisetu/jigyosho/2026/202605/0501.html)）。
- 目安です。個別の判断は勤務先・親の健康保険・税務署・入管にご確認ください。本ツールの利用による損害について作者は責任を負いません。

## 開発
```
npm test        # node --test（Node 18+）
python3 -m http.server   # http://localhost:8000
```
- `calc.js` … DOMに依存しない純粋な計算モジュール（ブラウザ／Node両対応）
- `rules/2026.json` / `rules/2027.json` … 年度ごとのルール。ページは暦年に合わせて読み込む（2026年は2026、2027年以降は2027）
- `index.html` … ページ（依存なし・ビルド不要）
- `i18n.js` … 日本語／中文／English の文言（未翻訳は日本語にフォールバック）
- `fonts/` … Noto Sans CJK のサブセット。文言を変えたら `python3 tools/subset-fonts.py`

ルールの誤りを見つけたら、出典つきで Issue / PR をお願いします。

## ライセンス
MIT


Icons: [Lucide](https://lucide.dev) (ISC License), inlined as SVG.
