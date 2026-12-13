# Google ログインの設定手順

Google でログインすると、学習の進捗と書きかけのコードがアカウント（Cloudflare D1）に保存され、ほかの端末でも続きから学べるようになります。
コードはこのリポジトリに入っています。ここに書いてあるのは、**Google Cloud と Cloudflare の画面で、持ち主が 1 回だけ行う設定**です。

> 公開先は Cloudflare Workers の `https://types-tips.app/` です（Worker 名は `ts-app-daizen`。`https://ts-app-daizen.hirotatsu723.workers.dev` でも開けます）。以前の GitHub Pages への自動公開は止めています。

## 仕組み（全体像）

```
ブラウザ ──「ログイン」──▶ /api/auth/google/login ──▶ Google のログイン画面
                                                         │
ブラウザ ◀── Cookie（session）を付けて元のページへ ◀── /api/auth/google/callback
   │                                                   （サーバーが Google とコードを交換し、users・sessions に保存）
   └── 進捗が変わるたびに PUT /api/progress ──▶ D1 の progress テーブル
```

- サーバー：`server/index.ts`（Hono）。`/api/*` だけを受け持ち、それ以外は `dist` の画面を返します
- テーブル：`migrations/0001_init.sql`（users・sessions・progress）
- 画面側：`src/progress/sync.ts`（ログイン状態・取り込み・自動保存）、`src/app/Account.tsx`（ヘッダーのボタン）
- 初めてログインしたときは、そのブラウザにあった進捗とアカウントの進捗を合わせて（どちらかで済んでいれば済み）保存します

---

## 1. Cloudflare に D1 データベースを作る

1. Cloudflare のアカウントでログインします（手元のターミナルで）。

   ```bash
   npx wrangler login
   ```

2. データベースを作ります。

   ```bash
   npx wrangler d1 create ts-app-daizen-db
   ```

3. 表示された `database_id` を、`wrangler.jsonc` の `"database_id": "00000000-0000-0000-0000-000000000000"` と置き換えてコミットします。
   （wrangler が「設定に追加しますか？」と聞いてきた場合は、`d1_databases` が 2 つにならないよう、既存の項目の `database_id` だけを書き換えてください）

4. テーブルを作ります。

   ```bash
   npm run db:migrate:remote
   ```

## 2. デプロイして、独自ドメイン（types-tips.app）をつなぐ

```bash
npm run deploy
```

1. Cloudflare でドメイン `types-tips.app` を用意します（Cloudflare で購入するか、ほかで買ったドメインのネームサーバーを Cloudflare に向けます）。
2. Cloudflare ダッシュボードの Workers & Pages → ts-app-daizen → Settings → **Domains & Routes** → **Add** → **Custom domain** で `types-tips.app` を追加します。
3. 数分待って `https://types-tips.app/` が開ければ完了です。以下、この URL を「公開 URL」と呼びます。

> `.app` のドメインは HTTPS でしか開けません（ブラウザが強制します）。Cloudflare が証明書を自動で用意するので、追加の作業は要りません。

この時点ではまだ Google の設定がないので、ログインボタンを押すと「Google ログインの設定がまだありません」と出ます。

## 3. Google Cloud で OAuth クライアントを作る

1. [Google Cloud Console](https://console.cloud.google.com/) を開き、上部のプロジェクト選択から **新しいプロジェクト** を作ります（例：`ts-app-daizen`）。
2. 左のメニューから **Google Auth Platform**（または「API とサービス」→「OAuth 同意画面」）を開き、**開始** を押します。
   - アプリ名：`TSugite`
   - ユーザーサポートメール：自分のメールアドレス
   - 対象：**外部**
   - 連絡先メール：自分のメールアドレス
3. **ブランディング** で、次の欄も埋めて保存します（本番環境にするのに必要です）。
   - アプリのホームページ：`https://types-tips.app/`
   - アプリのプライバシー ポリシーのリンク：`https://types-tips.app/privacy`
   - アプリの利用規約のリンク：`https://types-tips.app/terms`
   - 承認済みドメイン：`types-tips.app`（`workers.dev` は「ドメインが見つかりません」となり登録できません）
   - 「アプリを公開」が押せないときは、ボタンにマウスを乗せると足りない項目が出ます
4. **データアクセス**（スコープ）では、`openid`・`.../auth/userinfo.email`・`.../auth/userinfo.profile` の 3 つだけを使います（追加しなくても既定で使えます）。これらは審査の要らない基本的なスコープです。
5. **対象** の画面で、公開ステータスを **本番環境** にします（「テスト」のままだと、テストユーザーに追加した人しかログインできません）。
6. **クライアント** → **クライアントを作成** で、次のように作ります。
   - アプリケーションの種類：**ウェブ アプリケーション**
   - 名前：`ts-app-daizen`
   - 承認済みの JavaScript 生成元：
     - `https://types-tips.app`
     - `http://localhost:5173`（手元で試す場合）
   - 承認済みのリダイレクト URI：
     - `https://types-tips.app/api/auth/google/callback`
     - `http://localhost:5173/api/auth/google/callback`（手元で試す場合）
7. 作成すると **クライアント ID** と **クライアント シークレット** が表示されます。シークレットはこの画面でしか全文を見られないので、次の手順ですぐに登録します。

> リダイレクト URI は 1 文字でも違うと `redirect_uri_mismatch` になります。末尾の `/` の有無や `http` / `https` に注意してください。
> `ts-app-daizen.hirotatsu723.workers.dev` は登録しないので、ログインは `https://types-tips.app/` で開いたときだけ使えます。

## 4. クライアント ID とシークレットを Cloudflare に登録する

シークレットはリポジトリには書きません。Cloudflare に「秘密の値」として登録します。

```bash
npx wrangler secret put GOOGLE_CLIENT_ID
# 聞かれたらクライアント ID を貼り付けて Enter
npx wrangler secret put GOOGLE_CLIENT_SECRET
# 聞かれたらクライアント シークレットを貼り付けて Enter
```

登録すると自動で反映されます。公開 URL を開いて、右上の **ログイン** から Google アカウントでログインできれば完了です。

## 5. （おすすめ）main に入ったら自動で公開されるようにする

Cloudflare ダッシュボードの Workers & Pages → ts-app-daizen → Settings → **Build** で GitHub の `Tatsu723/ts-app-daizen` を接続し、次のように設定します。

| 項目 | 値 |
| --- | --- |
| ブランチ | `main` |
| Build command | `npm run build` |
| Deploy command | `npx wrangler deploy`（既定のまま） |
| Builds for non-production branches | オフ（PR ごとのプレビューは使わない） |

これで PR をマージするたびに、画面とサーバーが公開されます。

- Deploy command に `wrangler d1 migrations apply` を入れないでください。Workers Builds が自動で作る API トークンには D1 を変更する権限がないため、ビルドが失敗します。
- テーブルを変える PR（`migrations/` にファイルを追加したもの）をマージしたときだけ、手元で `npm run db:migrate:remote` を実行します。デプロイより先に実行してください。

---

## 手元で動かす

Google のログインまで手元で試すときは、手順 3 で `http://localhost:5173` を登録しておきます。

1. リポジトリ直下に `.dev.vars` を作ります（`.gitignore` 済み。コミットしないこと）。

   ```
   GOOGLE_CLIENT_ID=（クライアント ID）
   GOOGLE_CLIENT_SECRET=（クライアント シークレット）
   ```

2. 起動します。

   ```bash
   npm run dev     # http://localhost:5173
   ```

`npm run dev` は、手元用の D1 へのテーブル作成（済んでいれば何もしない）、サーバー（`wrangler dev`、http://localhost:8787）、画面（Vite、http://localhost:5173）をまとめて行います。`/api` へのリクエストは Vite がサーバーに回すので、http://localhost:5173 を開けばログインまで試せます。

- 画面だけを動かしたいときは `npm run dev:web`（Vite だけ）。API がないのでログインボタンは出ず、localStorage だけで動きます
- ビルドした画面をサーバーごと確かめたいときは `npm run build` のあと `npm run dev:api` で http://localhost:8787 を開きます（このときは手順 3 で `http://localhost:8787` も登録しておきます）

## 困ったとき

| 症状 | 確かめること |
| --- | --- |
| ログインボタンが出ない | `npm run dev:web`（Vite だけ）で開いていないか。`/api/me` を開いて `{"user":null}` が返るか |
| 「Google ログインの設定がまだありません」 | 手順 4 のシークレット登録 |
| Google の画面で `redirect_uri_mismatch` | 手順 3 のリダイレクト URI が公開 URL と完全に同じか |
| ログイン後にトップへ戻り「ログインできませんでした」 | 10 分以上かかった、別のタブで始めた、などで確認用の Cookie が切れた。もう一度ログインする |
| 「保存できませんでした」と出る | 通信が切れていないか。`npm run db:migrate:remote` を実行したか |

## データの扱い

- 保存するのは Google アカウントの ID（`sub`）・メールアドレス・名前・アイコンの URL と、進捗・書きかけのコードだけです
- セッションの ID は Cookie（HttpOnly・Secure・SameSite=Lax）に入れ、データベースにはそのハッシュだけを保存します。有効期限は 30 日です
- ログアウトすると、そのブラウザに残っている進捗は消えます（アカウントには残ります）。共用のパソコンで使ったときのためです
- 「進捗をリセット」は、ログイン中ならアカウントの進捗も消します
