# キャラクター工房（/character-workshop/）

ChatGPTで作った「COMIXAI キャラクター工房 v24」を、本体サイトに載せたもの。
質問に答えてキャラクターを立て、人物シート・起承転結の4コマの脚本・縦4段1ページの作画までつくる。
**AIは OpenAI API**（本体のほかの機能は Claude API。ここだけ別）。

## どこに何があるか

| 場所 | 中身 |
|---|---|
| `character-workshop/` | 元版の移植キット。**画面・設問・プロンプト・3Dモデルの本体**。`ui/` `worker/` `scripts/` を編集し、`dist/` は自動生成（Git管理外） |
| `src/app/character-workshop/[[...path]]/route.ts` | 本体サイト側の受け口。ログイン・回数・保存・4.5MB対策を足してキットへ渡す |
| `src/app/character-workshop/_lib/` | `config`（設定）/ `session`（会員証）/ `ledger`（回数と一覧の台帳）/ `objects`（保存先）/ `shelf`（キャラ一覧）/ `gate`（入口） |
| `scripts/character-workshop-test.mjs` | 本体に載せた状態の通し確認（OpenAIは偽物） |

`npm run dev` と `npm run build` の前に、キットのビルド（`character-workshop/dist/`）が自動で走る。

## 確認のしかた

```bash
npm run build
```

```bash
npm run cw:test
```

`cw:test` は、キット単体のテスト → 本体に載せた通し確認の順に走る。確かめているのは
「本体を壊していない／未ログインと上限超過ではOpenAIへ送らない／人ごとに中身が混ざらない／
4.5MBを超える保存と作画が通る」。**OpenAI・Redis・Blob の実物は通していない**ので、
それはプレビュー環境で確かめる（下の「公開前の確認」）。

手元で画面を見るだけなら `npm run dev` → http://localhost:3000/character-workshop/
（設定なしで入れる。保存はメモリで、再起動すると消える。AIは未接続の表示になる）。

## Vercelで設定するもの

すべて Vercel の **Project → Settings → Environment Variables**（と Storage）で設定する。
**キー・鍵・招待コードは、チャットにもリポジトリにも書かない。**

### 1. 保存先を2つつなぐ（Storage タブ）

| つなぐもの | 何に使う | できる環境変数 |
|---|---|---|
| **Upstash for Redis**（Marketplace） | 回数の台帳、キャラ一覧の索引 | `KV_REST_API_URL` `KV_REST_API_TOKEN`（または `UPSTASH_REDIS_REST_*`） |
| **Blob**（**Private** で作る） | キャラの中身（文章＋画像） | `BLOB_READ_WRITE_TOKEN` |

どちらかが無い間は、生成も保存も**断る側**に倒れる（メモリに逃げない）。

### 2. 環境変数

| 名前 | 必須 | 中身 |
|---|---|---|
| `OPENAI_API_KEY` | ○ | OpenAIのAPIキー。**工房専用のプロジェクトで発行し、OpenAI側でも月額の上限を掛ける**。種類は Sensitive |
| `CW_SESSION_SECRET` | ○ | 会員証の署名に使う鍵。32文字以上のランダムな文字列。変えると全員ログアウトになり、招待コードの人のデータも別人扱いになるので**変えない** |
| `CW_ACCESS` | ○ | `closed`（準備中・既定）/ `invite`（招待コード制）/ `open`（だれでも） |
| `CW_INVITE_CODES` | invite時 | 招待コード。カンマ区切り、**1人に1つ、8文字以上**。コード＝その人のアカウント。消すとその人は入れなくなる |
| `CW_SHARED_CODES` | 任意 | **全員に同じものを配る合言葉**（8文字以上）。入口を通すだけで、アカウントは端末（ブラウザ）ごとに別。変えると全員入り直しになり、それまでのキャラは開けなくなる |
| `CW_ADMIN_CODES` | 任意 | 運営者のコード。`closed` でも入れて、「接続を確認」とデザインガイドが開ける |
| `OPENAI_MODEL` / `OPENAI_IMAGE_MODEL` | 任意 | 既定は元版と同じ `gpt-4.1-mini` / `gpt-image-2.6-flare` |
| `CW_GENERATION` | 任意 | `off` で生成だけ止める（閲覧・保存は生きる） |

回数の上限（かっこ内は既定値）:

| 名前 | 中身 |
|---|---|
| `CW_TEXT_PER_USER_DAY`（120）/ `CW_IMAGE_PER_USER_DAY`（3） | 1人・1日 |
| `CW_TEXT_PER_IP_DAY`（240）/ `CW_IMAGE_PER_IP_DAY`（6） | 1つの回線・1日 |
| `CW_TEXT_ALL_DAY`（1500）/ `CW_IMAGE_ALL_DAY`（30） | 全体・1日 |
| `CW_TEXT_ALL_MONTH`（15000）/ `CW_IMAGE_ALL_MONTH`（300） | 全体・1か月。**運営の持ち出しの天井はここで決まる** |
| `CW_CHARACTERS_PER_USER`（30）/ `CW_STORAGE_MB_PER_USER`（150） | 保存できる人数と容量 |

「文章」は質問づくり・人物シート・画風の分析。1キャラで最大30回ほど使う。
日付の区切りは日本時間。環境変数を変えたら**再デプロイ**が要る。

### 3. いますぐ止めたいとき

再デプロイを待たずに止めるには、Upstash の画面（Data Browser / CLI）で

```
SET cw:halt 1
```

生成（OpenAIへの送信）が即座に全部止まる。戻すときは `DEL cw:halt`。

## しくみの要点

- **だれか** — 本体にログインは無いので、工房だけの会員証（署名つき・HttpOnlyのCookie）を持つ。
  招待コードで入った人は、コードから導いたIDになる（別の端末でも同じ人）。
  共通の合言葉（`CW_SHARED_CODES`）と `open` の「はじめる」は、そのブラウザだけのID。
  別の端末やCookieを消したあとは、続きが開けない。1つの回線から1日に作れる数は5つまで。
- **何回まで** — OpenAIへ送る**前に**、台帳で枠を予約する。数えるのと増やすのを Redis の
  スクリプト1本でやるので、同時に押されても上限を超えない。数えられないときは送らない。
- **どこに保存** — 中身は Blob（非公開）、索引は Redis。必ず「ログイン中の本人のID」の下だけを見る。
  保存は直前に読んだ版が合うときだけ通す（別の画面の古い内容で上書きしない）。
- **4.5MBの壁** — Vercelの関数は1回4.5MBまで。大きいキャラは3MBごとに切って送り、
  最後の1回で中身を検証して確定する。作画結果も大きければ切って返す。
  画面側の相方は `character-workshop/ui/shelf.js` と `ui/paint.js`（片方だけ変えない）。
- **末尾スラッシュ** — 工房は `./story` のような相対URLで通信するので `/character-workshop/` が正。
  `next.config.ts` で、工房だけ「末尾スラッシュを外す」の例外にしてある。

## 公開前の確認（プレビュー環境で）

1. 本体のトップ・用語集・`/game` がこれまでどおり開く。`/glossary/` が `/glossary` へ送られる
2. `/character-workshop/` に入口が出る。招待コードで入れる。PCとスマホで青い粒子・鼓動・回転・拡大
3. 招待コードA・Bで、キャラの一覧と中身が互いに見えない。ログアウト → 別コードで入り直しても混ざらない
4. **実APIで少量**：原案「商家の娘。強気に指図するが、暗闇が怖い」→ 質問 → 人物シート → 4コマ脚本 →
   画風の分析 → 作画（参考画像あり・なし）→ PNG保存 → 一覧から開き直す
5. 作画を上限回数まで回し、次が「上限に達しました」で止まる。OpenAIの利用画面で回数が合う
6. Upstashで `SET cw:halt 1` → 生成が止まる → `DEL cw:halt` で戻る

## 戻し方

`CW_ACCESS=closed` にして再デプロイすれば、入口が「準備中」になり、だれも生成できない
（データは消えない）。機能ごと外すなら、このPRを revert すれば本体は元どおり。

## まだ決めていないこと

- **一般公開の入り方**：`open`（登録なし・ブラウザごと）で出すか、Googleログインなどを足すか。
  `open` は端末を替えると続きが開けない。ログインを足す場所は `_lib/session.ts` の1か所。
- **無料枠と月の天井**：上の既定値は仮。OpenAIの料金表から「1日・1か月でいくらまで」を決めて入れる。
- **本体からの導線**：WORKS の紹介カード、OGP画像、sitemap は未着手（いまは `noindex`）。
- **Vercelのプラン**：いまは Hobby。Blob 1GB・Redis の無料枠で足りるのはテストまで。
