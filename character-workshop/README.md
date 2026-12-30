> **2026-12-29 追記：本体サイト（aiux-official）への接続は済んでいる。**
> 下の「サーバー統合契約」の authorize / reserve / BUCKET にあたる実装は
> `src/app/character-workshop/` にあり、設定と確認の手順は `docs/character-workshop.md`。
> キャラ一覧（/characters）と /connection は本体側の受け口が直接さばくので、
> このキットの `worker/shelf.js` は単体プレビュー（`npm run dev`）とテスト用に残してある。
> 移植にあたって足したもの：分割での保存・読込（`ui/shelf.js`）、参考画像の圧縮と
> 分割での受け取り（`ui/paint.js`）、入口ページの枠（`ui/pages.mjs` の gatePage）、
> フッターの「利用について／ログアウト」。

# キャラクター工房 — 移植キット（2026-12-29）

公開中の本人限定版 v24（ソース 6475177a0a6b）から移植用に派生。既存の運用環境を更新するパッケージではない。元の公開設定、認証情報、Git履歴、保存済みキャラ、旧扉絵、初版資料への私的リンクは含めていない。3Dモデルは ui/kazue.mjs で生成する。最初に CLAUDE.md を読むこと。

## 手元で確認（Node.js 24 系で検証、外部ライブラリ不要）

このフォルダで npm test を実行。続いて npm run dev → http://127.0.0.1:3000/character-workshop/ を開く。終了は Ctrl+C。ポート変更例：npm run dev -- --port 3100。変更後は再起動。開発サーバーはローカル確認だけの固定ユーザー、キャラ一覧はメモリ保存、APIキーは読み込まない。画面とオフライン分岐の確認用であり、公開用ではない。
npm run build は dist/server/index.js を生成する。これはサーバー専用ESモジュール（Web Request → Response）。公開フォルダにコピーしたりブラウザにバンドルしたりしない。ビルドはコマンド実行時に行い、起動中に毎回ビルドしない。

## 元版からの主な変更点

- ホスティング固有のマニフェストとビルド依存を除去。各URLを相対化。既定の公開パスは /character-workshop/、末尾の / が必須。/character-workshop はGETで末尾 / へリダイレクト。サイト側の末尾スラッシュ削除と競合させない。/design-system は同じプレフィックスの下。画風は #style。HTML内の相対参照を壊す base タグを付けない。
- 旧版のログインヘッダー依存を廃止。外から届くユーザーIDや共有の固定IDは使わない。ブラウザの下書きと画像DBをユーザー別のキーに分離。これは暗号化やアクセス制御の代わりではない。共有PCやアカウント切替の際の端末データ消去・再読込・別タブ対策も公開前に設計する。
- 接続先とプロンプトは元版を維持。新しい環境には別途キーの登録が必要。テスト用のダミー値は本番に使わない。

## サーバー統合契約（まだ接続が必要な箇所）

以下はサーバー側の例。関数名は仮で、既存の認証・保存・課金制限の実装に結び付けること。単純な静的ページでは動かない。

```js
import workshop from './dist/server/index.js';
// /character-workshop とその配下だけをこのハンドラに渡す。
export async function route(request, services) {
  return workshop.fetch(request, {
    basePath: '/character-workshop',
    authorize: async req => {
      const session = await services.auth.verifiedSession(req);
      return session?.canUseWorkshop ? String(session.userId || '') : null;
    },
    reserve: ({user, route}) => services.quota.reserveAtomically(user, route),
    BUCKET: services.privateCharacterStore,
    OPENAI_API_KEY: services.secrets.OPENAI_API_KEY,
    OPENAI_MODEL: services.config.OPENAI_MODEL,
    OPENAI_IMAGE_MODEL: services.config.OPENAI_IMAGE_MODEL
  });
}
```

- basePath は末尾 / なし。リバースプロキシで既に接頭辞を除いた場合だけ空文字。外部から見たURL・Originを維持し、転送先は信頼するプロキシで固定。元サイトを含む他のルートは横取りしない。サーバー機能がなければ別途関数やWorkerを用意し、同一オリジンに振り分ける。フロントのみにキーを入れない。
- authorize は毎回、サーバーで検証したセッションから不変で一意な内部ID（文字列）を返す。未接続・未許可は403。公開トップやログイン導線はホスト側に設ける。認証が必要なHTMLとAPIは共有キャッシュに載せない。アカウントを変えるときは必ずアプリを再初期化する。
- reserve はキー有効時の各POST前に呼ばれ、厳密に true の時だけ通る。未実装・枠なしは429。これは接続口だけであり、永続カウンターは未実装。ユーザー・IPごとの短時間制限、1日あたりの文章と画像の別枠、全体の月額上限・停止スイッチをサーバーで実装。並列送信でも上限を超えない原子的な予約にする。現在は入力の詳細検証より前に呼ぶため、無効な試行の扱い、再試行の重複防止、実費精算を決める。画像は高品質選択を含め上限側で見積もる。/check-key は運営側限定または専用の低頻度枠を推奨。公開時の正確な料金案内に画面文言を調整する。
- BUCKET は非公開のオブジェクト保存。worker/shelf.js の list/get/put、prefix・cursor・customMetadata・etag・uploaded・条件付き書き込みが契約。DBを使う場合も同じユーザー内でのみ操作し、古い版の上書きは409にする。サーバーに届くJSONと画像の種類、実バイト数、ユーザー別容量を検証する。scripts/preview-bucket.mjs は本番不可。
- 元の秘密変数名は空白区切りの OPENAI API KEY。移植先では OPENAI_API_KEY としてサーバーのシークレット管理に登録。公開用は専用プロジェクトと別キーを推奨。公開用変数名・ログ・チャット・Gitには一切置かない。元コードの既定値は OPENAI_MODEL=gpt-4.1-mini、OPENAI_IMAGE_MODEL=gpt-image-2.6-flare。これはコード上の値で、移植先でのモデル提供や権限を保証しない。接続テストに加えて文章、参考画像あり・なしの実作画で確認する。

## 移植の地図（すべてプレフィックス配下）

| 入口 | 実装・役割 |
| --- | --- |
| GET /、/design-system、/assets/kazue-3d.js、/assets/kazue-front.png | worker/index.js、ui/pages.mjs、scripts/kazue-assets.mjs。ガイドは運営者用に制限 |
| GET /connection、POST /check-key | キー設定有無と画像モデルの参照。成功しても生成確認ではない |
| POST /story | worker/story.js。原案・資料・追問・補完・再構成。Responses API、80秒 |
| POST /interview | worker/index.js、editor.js。ゼロからの追問・人物像と脚本。Responses API、50秒 |
| POST /analyze-style | worker/images.js。画像から画風の文案を作る。Responses API |
| POST /paint | worker/images.js。参考画像なしは images/generations、ありは images/edits。縦3コマを1枚のPNGで返す |
| GET /characters、GET・PUT /characters/:id | worker/shelf.js、ui/shelf.js。一覧・読込・保存。X-Character-Version と X-Character-Card を保持 |

画像処理には最大170秒の中断タイマーがあり、作画要求は約9.4MB、キャラの保存はContent-Lengthで40MBまでを想定。ホストの制限によっては画像を非公開ストレージに直接アップロードし、作画をジョブ化して進捗を問い合わせる構成にする。途中停止、失敗時の回答保持、二重課金防止を確認。インラインJSとCSS、同一オリジンのWeb Worker、data:画像、blob:ダウンロードにも注意。CSPは本体全体を緩めずルート単位のnonce化・外部化で対応する。

## リリース前に確認すること
1. 既存トップと他のページが変わらない。未ログイン・利用枠超過時にOpenAIへ送信されない。アカウントAとBでキャラの一覧・画像・下書きを相互に見られない。同一端末のログアウト、別タブ、再ログインも試す。公開前に入力資料の送信先・保存・削除方法と利用条件を案内する。
2. PCとスマホで青い粒子・鼓動・回転（ドラッグ）を確認。停止と拡大のボタンはない。「素体を見る」はない。原案あり／なしで質問、自由記述、戻る、保存と再開を通す。固定設定が勝手に変わらず、最後にその人らしい3コマになること。
3. 実APIで少量検証。例：「商家の娘。強気に指図するが、暗闇が怖い」。AIの問いへの回答をもとに、行動や台詞で怖さが漏れる人物シートと3コマ脚本を作成。画風の分析、参考あり／なしの実作画、PNG保存を確認する。モック成功と実API成功を区別する。
4. 元サイトのキャラは別の非公開保存先、画風や下書きは旧オリジンの端末保存。自動移行しない。必要なら元サイトに本人限定の一括書出しを追加し、移植先で内容を確認して自分のアカウントへ新規取込する。テキストとPNGの保存だけでは編集状態は復元できない。旧サイトは検証が終わるまで保全。
5. 問題時は本体の導線と追加ルートを切り戻す。課金停止はサーバーで reserve を拒否。データを消さない。

参考：本体 https://comixai.dev/ ｜APIキーの管理 https://help.openai.com/en/articles/5112595-best-practices-for-api-key-safety
