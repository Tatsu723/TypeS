# Google ログインの設定手順

Google でログインすると、学習の進捗と書きかけのコードがアカウント（Cloudflare D1）に保存され、ほかの端末でも続きから学べるようになります。
コードはこのリポジトリに入っています。ここに書いてあるのは、**Google Cloud と Cloudflare の画面で、持ち主が 1 回だけ行う設定**です。

> 公開先は Cloudflare Workers です（`https://ts-app-daizen.hirotatsu723.workers.dev`）。以前の GitHub Pages への自動公開は止めています。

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

## 2. 一度デプロイして URL を決める

```bash
npm run deploy
```

最後に `https://ts-app-daizen.<アカウント名>.workers.dev` のような URL が表示されます。これが公開先の URL です（以下「公開 URL」）。
独自ドメインを使う場合は、Cloudflare ダッシュボードの Workers & Pages → ts-app-daizen → Settings → Domains & Routes で追加し、そのドメインを公開 URL として扱います。

この時点ではまだ Google の設定がないので、ログインボタンを押すと「Google ログインの設定がまだありません」と出ます。

## 3. Google Cloud で OAuth クライアントを作る

1. [Google Cloud Console](https://console.cloud.google.com/) を開き、上部のプロジェクト選択から **新しいプロジェクト** を作ります（例：`ts-app-daizen`）。
2. 左のメニューから **Google Auth Platform**（または「API とサービス」→「OAuth 同意画面」）を開き、**開始** を押します。
   - アプリ名：`TypeScriptから始めるアプリ開発大全`
   - ユーザーサポートメール：自分のメールアドレス
   - 対象：**外部**
   - 連絡先メール：自分のメールアドレス
3. **ブランディング** で、次の欄も埋めて保存します（本番環境にするのに必要です）。
   - アプリのホームページ：`https://（公開 URL のドメイン）/`
   - アプリのプライバシー ポリシーのリンク：`https://（公開 URL のドメイン）/privacy`
   - アプリの利用規約のリンク：`https://（公開 URL のドメイン）/terms`
   - 承認済みドメイン：公開 URL のドメインのうち、登録できる一番上の部分（`ts-app-daizen.<アカウント名>.workers.dev` なら `<アカウント名>.workers.dev`。独自ドメインなら `example.com` の部分）
   - 「アプリを公開」が押せないときは、ボタンにマウスを乗せると足りない項目が出ます
4. **データアクセス**（スコープ）では、`openid`・`.../auth/userinfo.email`・`.../auth/userinfo.profile` の 3 つだけを使います（追加しなくても既定で使えます）。これらは審査の要らない基本的なスコープです。
5. **対象** の画面で、公開ステータスを **本番環境** にします（「テスト」のままだと、テストユーザーに追加した人しかログインできません）。
6. **クライアント** → **クライアントを作成** で、次のように作ります。
   - アプリケーションの種類：**ウェブ アプリケーション**
   - 名前：`ts-app-daizen`
   - 承認済みの JavaScript 生成元：
     - `https://（公開 URL のドメイン）`
     - `http://localhost:8787`（手元で試す場合）
   - 承認済みのリダイレクト URI：
     - `https://（公開 URL のドメイン）/api/auth/google/callback`
     - `http://localhost:8787/api/auth/google/callback`（手元で試す場合）
7. 作成すると **クライアント ID** と **クライアント シークレット** が表示されます。シークレットはこの画面でしか全文を見られないので、次の手順ですぐに登録します。

> リダイレクト URI は 1 文字でも違うと `redirect_uri_mismatch` になります。末尾の `/` の有無や `http` / `https` に注意してください。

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

--- | --- |
| ブランチ | `main` |
| Build command | `npm run build` |
| Deploy command | `npx wrangler d1 migrations apply ts-app-daizen-db --remote && npx wrangler deploy` |

これで PR をマージするたびに、テーブルの変更（`migrations/` に追加したもの）と画面・サーバーがまとめて公開されます。

Project の「アプリurl」も新しい URL に書き換えておくと迷いません。

---

## 手元で動かす

Google のログインまで手元で試すときは、手順 3 で `http://localhost:8787` を登録しておきます。

1. リポジトリ直下に `.dev.vars` を作ります（`.gitignore` 済み。コミットしないこと）。

   ```
   GOOGLE_CLIENT_ID=（クライアント ID）
   GOOGLE_CLIENT_SECRET=（クライアント シークレット）
   ```

2. 手元用の D1 にテーブルを作り、ビルドしてから起動します。

   ```bash
   npm run db:migrate:local
   npm run build
   npm run dev:api     # http://localhost:8787
   ```

`npm run dev`（Vite だけ、http://localhost:5173）では API がないので、ログインボタンは出ず、これまでどおり localStorage だけで動きます。画面だけを直すときはこちらが速いです。

## 困ったとき

| 症状 | 確かめること |
| --- | --- |
| ログインボタンが出ない | `npm run dev` で開いていないか。`/api/me` を開いて `{"user":null}` が返るか |
| 「Google ログインの設定がまだありません」 | 手順 4 のシークレット登録 |
| Google の画面で `redirect_uri_mismatch` | 手順 3 のリダイレクト URI が公開 URL と完全に同じか |
| ログイン後にトップへ戻り「ログインできませんでした」 | 10 分以上かかった、別のタブで始めた、などで確認用の Cookie が切れた。もう一度ログインする |
| 「保存できませんでした」と出る | 通信が切れていないか。`npm run db:migrate:remote` を実行したか |

## データの扱い

- 保存するのは Google アカウントの ID（`sub`）・メールアドレス・名前・アイコンの URL と、進捗・書きかけのコードだけです
- セッションの ID は Cookie（HttpOnly・Secure・SameSite=Lax）に入れ、データベースにはそのハッシュだけを保存します。有効期限は 30 日です
- ログアウトすると、そのブラウザに残っている進捗は消えます（アカウントには残ります）。共用のパソコンで使ったときのためです
- 「進捗をリセット」は、ログイン中ならアカウントの進捗も消します
