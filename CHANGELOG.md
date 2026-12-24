# Changelog

## Unreleased

- **Fix: impossible calendar dates were accepted as real days.** `dayNum()` parsed `YYYY-MM-DD` with `Date.UTC`, which rolls `2026-02-30` to `2026-03-02`. Dates that do not round-trip to the same year, month and day are now rejected (valid leap days such as `2028-02-29` still work). Non-finite hours and wages are ignored, and `restore()` drops impossible or non-string dates and reversed vacation ranges.
- Rules: add `rules/2027.json` (令和9年分). NTA No.1199 and No.1410 keep the 令和8年分 amounts for 令和9年分 (基礎控除 104万円, 給与所得控除 74万円 / 給与収入220万円以下). The 令和9年度与党税制改正大綱 decided on 2026-12-18 does not change those amounts, 扶養親族の所得要件 62万円, 扶養控除, or 特定親族特別控除. The page loads the table for the calendar year (2026 through 2026, 2027 from 2027). `kyuyoKojo.desc` in both tables now says 給与収入220万円以下. Year labels follow the loaded table; both JSON files are precached.
- Notes (ja/zh/en, READMEs): since April 2026 a health-insurance dependent with wage income only can be judged from the employment contract (労働条件通知書 etc.); unplanned overtime that later pushes the year over the line does not end the dependency if it stays within reason; contracts without stated hours ("シフト制による") can't use this. Source added: Japan Pension Service, 労働契約内容による年間収入での被扶養者の認定 (2026-05-01) and the MHLW notice of 2025-10-01. Fonts re-subset for the new characters; `i18n.js?v=` bumped.

## 0.3.3 — 2026-11-29

- **Fix: a crafted backup file could inject HTML.** Job ids from a restored file went into `<option value="…">` unescaped, so a file with a job id like `"><img onerror=…>` ran script when it was loaded. Ids are now escaped, and `restore()` keeps only short `[A-Za-z0-9_-]` ids (others and duplicates get a new id; their shifts follow). Renaming such a job also no longer throws.
- Accessibility: the wage, income, paydays, weekly hours, week counts and student-visa switch are now tied to their labels; shift, job and vacation rows give screen readers a name for every field (date, start, end, hours, job, wage, first/last day; ja/zh/en) instead of none or "h"; the language and age buttons report which one is selected (`aria-pressed`). A test checks every input and select has a name.

## 0.3.2 — 2026-11-20

- When the calendar year is past the rule table's year (e.g. January 2027 with the 2026 table), a notice says the numbers use last year's rules (ja/zh/en).
- Fonts: the subset fonts were missing about 60 characters added with shifts and backups (e.g. 掛け持ち, 削除), so those showed in a fallback font. Rebuilt, and a test now fails when UI text uses a character the subset lacks.

## 0.3.1 — 2026-10-27

- **Fix: the ＋ job / shift / vacation buttons were invisible** (they shared a class with the hidden scroll summary), so shifts could not be entered at all in 0.3.0.
- Shifts: save a backup file and restore it on another device (JSON, nothing leaves the browser otherwise).
- Shifts: times like `24:30` are rejected (only `24:00` = end of day).
- Projection: a negative or non-numeric weekly-hours value no longer lowers the year-end estimate.
- Offline: the 192px app icon is cached too (service worker cache v3).
- Tests: i18n key parity (ja/zh/en), precache/manifest assets, 2026 rule table sanity.

## 0.3.0 — 2026-10-24

- Shifts: enter date + start/end (past midnight is fine) or just hours, per employer.
- Several jobs: hours and income from every employer are added up; planned shift income is checked against the income walls.
- Student visa: rolling check over any 7 consecutive days (28 h), long-vacation periods (8 h/day; 40 h only when all 7 days are in the vacation, otherwise 28 h), and hours still free today.
- Rules: `intlVacDay` (8 h/day) with its source; `shifts.js` with unit tests.
- Data stays in localStorage.

## 0.2.0

- Share button fix, yearly inputs reset, offline support.
