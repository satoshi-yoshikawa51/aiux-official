# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## このリポジトリについて

吉川聡史（COMIXAI）のオフィシャルサイト **https://comixai.dev**。Next.js 16（App Router）/ React 19 / TypeScript。Vercelにデプロイ。

コメント・コミットメッセージ・UI文言はすべて日本語。既存コードのトーンに合わせること。

## コマンド

```bash
npm run dev          # 開発サーバ（http://localhost:3000）
npm run build        # 本番ビルド ＝ 実質の型チェック／唯一の検証手段
npm run og:glossary  # OGP画像を一括生成（Playwright/Chromium を使用）
npm run img:optimize # 表示に使う画像を軽量化（元画像は残す）
npm run ga:report    # GA4のデータをAPIで取ってレポート表示（要 環境変数）
npm run yonkoma:list  # 4コマを描ける対象(slug)と入稿済みの一覧
npm run yonkoma:video # 入稿済み4コマをショート動画(mp4)にする（要 ffmpeg-static、API不要）
npm run cw:test       # キャラクター工房の通し確認（先に npm run build。OpenAIは偽物）
```

4コマのネーム・ネタ作りは人間の仕事（AIに生成させない方針）。**入稿はデータ編集不要で、
`public/yonkoma/<glossary|prompts>/<slug>.png` を置くだけ**。詳細は `docs/yonkoma.md`。

`ga:report` は `GA_PROPERTY_ID` と `GA_SERVICE_ACCOUNT_JSON` を環境変数で渡す。
**サービスアカウントのJSONキーはリポジトリに置かない。** 準備の手順は
`scripts/ga-report.mjs` の冒頭コメントに全部書いてある。

**テストもLintも設定されていない。** 変更の検証は `npm run build` が通ることで行う（`tsconfig` は `strict: true`）。

## アーキテクチャ

### ページの組み立てパターン

`src/app/<route>/page.tsx` は原則サーバーコンポーネントで、以下を担当する：

1. `export const metadata` — title / description / keywords / `alternates.canonical` / OpenGraph（`/og/...png` を指定）/ twitter card
2. `JSON_LD` 定数 — BreadcrumbList を含む構造化データを `<script type="application/ld+json">` で埋め込む
3. `<Nav home={false} />` → `<Breadcrumb trail={...} />` → 本文 → `<Footer />`
4. インタラクティブ部分は同ディレクトリの別ファイル（`game.tsx` / `browser.tsx` / `player.tsx` 等）に `"use client"` で切り出す

新規ページを足すときは既存ページ（`src/app/nou/page.tsx` などが素直な見本）をそのまま踏襲する。

### 見た目のシステム

- **CSSフレームワークは使っていない。** `src/app/globals.css` の `:root` に約80個のデザイントークン（`--ink-900` `--paper-50` `--red-500` `--radius-sm` `--shadow-pop-sm` など）を定義し、コンポーネントは**インラインstyleから `var(--...)` を参照する**。色やサイズを直値でハードコードしない。
- `src/app/ds.tsx` — `"use client"` のデザインシステムprimitive（`Button` `Card` `Badge` 等）。「マンガのインク＋紙」がテーマで、太い黒枠＋ポップシャドウが基本。
- `src/app/site-chrome.tsx` — `Nav` / `Footer` / `PAGE`（`min(1080px, 92vw)` のページ幅定数）。ナビ項目の追加はここ1箇所。
- `src/app/site-ui.tsx` — `Breadcrumb` / `SectionHead` / `ShareRow` / `RelatedArticleCard` / `toneBg` などページ横断の部品。
- フォントとPhosphorアイコンは npm からセルフホスト（`layout.tsx` でimport）。**外部CDNを足さない**（LCP対策の意図的な設計）。

### アイコンは Phosphor に統一する

UIのアイコンは **Phosphor（`@phosphor-icons/web`）だけ**を使う。絵文字はUIに置かない。
端末とOSで字形・色・太さが丸ごと変わってしまい、同じページでも見え方が揃わないため。

```tsx
<i className="ph-bold ph-rocket-launch" style={{ marginRight: 6 }} />
```

- **ウェイトは `ph-bold` のみ。** `layout.tsx` が読み込んでいるのはboldだけなので、
  `ph-fill` や `ph-regular` を書いても**何も表示されない**。増やすときはimportから。
- 色は親から継承する。`color: "var(--red-500)"` のようにトークンで渡す。サイズは `fontSize`。
- アイコン名は [phosphoricons.com](https://phosphoricons.com) で確認する。
  **存在しない名前を書いても型エラーにもビルドエラーにもならず、黙って何も出ない**（幅0になる）。
- 新規アイコンを足したら、ブラウザで `getBoundingClientRect().width > 0` を見るのが
  いちばん確実な確認方法。実在しない名前なら幅0、実在すれば font-size 相当の幅になる。

データ側は `emoji:` ではなく **`icon: string`（Phosphorのアイコン名）** で持つ。
`prompts/data.ts`・`faq/parts.tsx`・`guide/data.tsx`・`compare/data.ts`・`claude-app/courses.ts`
がその形になっているので、新しいセクションもこれに揃える。

#### 絵文字のままにしてよいもの

「アイコン」ではなく**中身そのもの**になっている絵文字は、置き換えない：

- **`/zukan`（図鑑）** — 収集対象そのものが絵文字
- **ゲームの登場人物・カード・プレイヤーが仕分ける選択肢** — 反射AI⚡／熟考AI🧠、ご褒美🍖、
  スロップ🗑️など。**それを説明している本文の絵文字も、画面と食い違わないよう合わせて残す**。
  ゲームで置き換えてよいのは画面のクローム（正誤マーク・設定・タブなど）だけ
- **`history/eras.ts` の `scene`** — イラストが入るまでのプレースホルダとして3コマ分の絵で情景を出している
- **`/tokenizer`** — 絵文字がどうトークンに分割されるかが主題
- **note記事のタイトル**（🎍など。出典どおりに出したい）と、絵文字そのものを解説している本文
- **悪い例として引用しているSNS投稿**（絵文字だらけなのが例の主旨）
- **Xへ流す `share:` 文言** — プレーンテキストなのでアイコンを置けない
- **`quiz` / `uso` の判定 `emoji`** — ページのmetadataのtitleに入るので文字列である必要がある

#### SNSのロゴ

XやGitHubなどのロゴは**商標なので描き直さない**。Phosphorの `ph-x-logo` `ph-github-logo`
のような公式形のグリフをそのまま使う。

### コンテンツはTypeScriptで持つ

セクションごとに `data.ts` があり、型付き配列＋`getX(slug)` ヘルパ＋`X_UPDATED` 日付定数をエクスポートする。`[slug]/page.tsx` はそれを元に静的生成し、`sitemap.ts` が全 `data.ts` から `*_UPDATED` を読んで lastModified を組み立てる。

| 場所 | 中身 |
|---|---|
| `src/app/data.ts` | トップの記事／マガジン／SNS／Formspree宛先。README記載の「よくある編集」はここ |
| `glossary/data.ts` + `terms-wave2*.ts` | AI用語集150語（5,000行超。波ごとにファイル分割） |
| `prompts/data.ts` + `recipes-*.ts` | プロンプト集24レシピ |
| `works/data.ts` `guide/data.tsx` `faq/data.ts` `manga/data.ts` `calendar/events.ts` | 各セクションのコンテンツ |
| `public/yonkoma/` + `yonkoma/registry.ts` | 手描き4コマ。**データファイルなし**（置いた画像が正）。registryがfsを見て用語/レシピページとギャラリーに配る |

**WORKS（つくったもの）の並び**は `works/data.ts` の `worksByCategory()` が `lastUpdated` から
自動で決める。カテゴリの中は新しい順、カテゴリ同士も「いちばん新しい作品を持つ方」が上。
トップと `/works` の両方がこれを使うので、配列の順番や呼び出し側で手で並べ替えない。
新作・更新は `lastUpdated` を正しく入れれば勝手に上に来る。

**コンテンツを追加したら**：該当 `data.ts` → `*_UPDATED` 定数 → `sitemap.ts`（新セクションの場合）→ OGP画像（`npm run og:glossary`）の順で更新する。

**用語集に新しい用語を書くときは `docs/glossary-writing.md` を必ず読む。**
トンマナ（ですます・ベンダー中立・「2026年◯月時点」でぼかす）と、
linksを用語集内リンクだけで済ませない探し方（note記事→マンガ連載→体験ゲーム→用語集の優先順）が決めてある。

### 自動更新される生成ファイル（手で編集しない）

GitHub Actions が外部から取得してコミットする：

- `src/app/note-articles.json` — noteの全記事（毎週月曜 8:40 JST）
- `src/app/glossary/article-meta.json`、`src/app/manga/episodes.json` — 同上
- `src/app/calendar/news-headlines.json`、`event-images.json` — AIニュース（毎朝 6:40 JST）

**例外的に手書きなのは `src/app/note-article-meta.json`**。badge / tone / tags / excerpt のキュレーション情報で、生成側より優先される。新記事のメタを整えるときはこれを編集する。

**Claude Codeのサンドボックスからは note.com などの外部サイトに到達できない。** そのため取得は `.github/workflows/refresh-*.yml`（GitHub Actionsランナー）側で行う設計になっている。スクリプトを直接実行してデータを取りにいこうとしないこと。ワークフローには開発ブランチ名を直書きした `push` トリガもあるので、スクリプトを触ったら合わせて確認する。

### APIルート（`src/app/api/`）

`search`（AI司書＝サイト内RAG検索）と `uketsuke`（AI受付）が Claude API を直接fetchで叩く。`ANTHROPIC_API_KEY` が未設定・エラーのときは**AI要約なしの検索結果表示に降格する**フォールバックが入っているので、この挙動を壊さないこと。インスタンス内メモリの簡易レートリミットも同様。

### その他

- `/game` は `public/game/index.html`（自己完結の3Dゲーム）へ `next.config.ts` の rewrites で配信。
- `aiux-official.vercel.app` → `comixai.dev` の308リダイレクトも `next.config.ts` にある。
- `/news`（Prism）と `/zukan` は `robots: { index: false }`。`sitemap.ts` にも意図的に入れていない。
- `PrismNews/` はサイト本体とは無関係の SwiftUI iPhoneアプリ（Xcodeで開くもの）。Webのビルド対象ではない。
- `ComixaiAcademy/` は Expo製の学習アプリ。**サイトとは別プロジェクト**で、検証も別（`npm run typecheck` と `npx expo export --platform web`）。触るときは `ComixaiAcademy/CLAUDE.md` と `ComixaiAcademy/README.md` を読む。とくに**3Dアバターの手当て**は、道具の順番と「試して駄目だったやり方」がREADMEにまとまっている。
- `character-workshop/` と `/character-workshop/` は「キャラクター工房」。ChatGPTで作った元版の移植で、
  **ここだけ OpenAI API** を使う（Claude APIに置き換えない）。画面・設問・プロンプト・3Dモデルは
  キット（`character-workshop/ui/` `worker/`）が持ち、本体側は受け口（`src/app/character-workshop/`）だけ。
  見た目も本体のデザイントークンではなくキットのCSS。触るときは **`docs/character-workshop.md`** と
  `character-workshop/CLAUDE.md` を読む。検証は `npm run build` のあと `npm run cw:test`。
  **末尾スラッシュつきが正のURL**で、`next.config.ts` に例外がある。
- `/academy` のメインビジュアルは、アプリのWeb版を `?demo=1` で iframe に入れている（→ `ComixaiAcademy/src/lib/demo.ts`）。体験モードの決まりごと（1本目だけ／ガチャはかんばん／記録を残さない）はそのファイル1つに集めてある。**宣伝用の別ビルドは作らない。**

## Git

- コミットメッセージは日本語の Conventional Commits：`feat: 〜` `fix: 〜` `chore: 〜` `style: 〜`
- 作業ブランチで開発し、mainへは基本PR経由。

### Vercelのプレビューを確認するとき

このリポジトリには **Vercelのプロジェクトが2つ**ある。

| プロジェクト | Root Directory | 中身 |
|---|---|---|
| `aiux-official` | （リポジトリ直下） | comixai.dev 本体 |
| `comixai-academy` | `ComixaiAcademy/` | Expo製の学習アプリ（Web版） |

**プレビューURLの取り方**：PRを立てて、**PRのコメントを読む**。Vercelのbotが
プロジェクトごとに `Preview` のリンクを表で貼ってくれる。

```
mcp__github__pull_request_read（method: get_comments）
```

**commit status の `target_url` はVercelの管理画面を指すだけで、プレビューURLではない。**
ここで止まってしまいがちなので、必ずコメントまで見ること。

**Claude Codeのサンドボックスからは `*.vercel.app` にも `comixai.dev` にも到達できない**
（プロキシが弾く）。見え方の確認はユーザーに頼むしかないので、URLを渡して
「どこを見てほしいか」を具体的に書く。ローカルで確かめられるのは
`npm run build` が通ることと、ローカルサーバー＋Playwrightでのスクリーンショットまで。

`comixai-academy` のチェックが **「Canceled by Ignored Build Step」になるのは正常**。
`ComixaiAcademy/` に変更が無いコミットではアプリをビルドしない設定にしてある
（`ignoreCommand`）。その場合もブランチ固定のプレビューURLは、直近でビルドされた
コミットの内容を指している。
