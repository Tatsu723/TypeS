# ドメインを types-tips.app から tsugite.app に移す手順

アプリ名を「TypeS（チップス）」から「TSugite（つぎて）」に変えたのに合わせて、公開 URL を `https://types-tips.app/` から `https://tsugite.app/` に移します。
コード側（canonical・OGP・構造化データ・サイトマップ・robots.txt・各ドキュメント）はすでに `tsugite.app` に書き換えてあります。ここに書いてあるのは、**Cloudflare・Google Cloud・Search Console の画面で、持ち主が行う作業**です。

上から順に進めてください。旧ドメインは、少なくとも半年〜1年は手放さずに残しておきます（リダイレクトと検索順位の引き継ぎに使うため）。

## 1. Cloudflare で tsugite.app をつなぐ

1. Cloudflare でドメイン `tsugite.app` を用意します（Cloudflare で購入するか、ほかで買ったドメインのネームサーバーを Cloudflare に向けます）。
2. Workers & Pages → ts-app-daizen → Settings → **Domains & Routes** → **Add** → **Custom domain** で `tsugite.app` を追加します。
3. 数分待って `https://tsugite.app/` が開ければ完了です。
4. この時点では `types-tips.app` のカスタムドメインは**外さずに残します**（2 のリダイレクトが済むまで）。

## 2. 旧ドメインから新ドメインへ転送する（301 リダイレクト）

旧 URL のブックマークや検索結果から来た人を、同じページの新 URL へ送ります。

1. Cloudflare ダッシュボードで `types-tips.app` のゾーンを開き、**Rules** → **Redirect Rules** → **Create rule**（Single Redirect）を選びます。
2. 次のように設定します。
   - 条件：**All incoming requests**（ホスト名が `types-tips.app` のすべてのリクエスト）
   - 種類：**Dynamic**
   - 式：`concat("https://tsugite.app", http.request.uri.path)`
   - ステータスコード：**301**
   - **Preserve query string** にチェック
3. 保存したら、Worker の **Domains & Routes** から `types-tips.app` のカスタムドメインを外します（外さないと Worker が先に応答して、転送されないことがあります）。DNS レコードは残しておく必要があるので、外したあとに `types-tips.app` へプロキシ（オレンジの雲）付きの A レコード `192.0.2.1`（ダミー）を追加します。
4. `https://types-tips.app/learn/ts/ch04` を開いて、`https://tsugite.app/learn/ts/ch04` に移れば成功です。

## 3. Google ログイン（OAuth）の設定を新ドメインに合わせる

Google Cloud コンソール → **API とサービス**で、次を変更します（[google-login-setup.md](google-login-setup.md) の手順 3 と同じ画面です）。

- **OAuth 同意画面（ブランディング）**
  - アプリ名：`TSugite`
  - アプリのホームページ：`https://tsugite.app/`
  - プライバシー ポリシー：`https://tsugite.app/privacy`
  - 利用規約：`https://tsugite.app/terms`
  - 承認済みドメイン：`tsugite.app` を追加
- **認証情報 → OAuth 2.0 クライアント ID**
  - 承認済みの JavaScript 生成元：`https://tsugite.app` を追加
  - 承認済みのリダイレクト URI：`https://tsugite.app/api/auth/google/callback` を追加

旧ドメインの項目は、転送がうまく動いているのを確かめてから消してかまいません。

## 4. Search Console でドメインの移転を伝える

1. Search Console で `tsugite.app` を新しいプロパティとして追加し、[seo.md](seo.md) の手順で所有権の確認とサイトマップ（`https://tsugite.app/sitemap.xml`）の送信をします。
2. 旧プロパティ `types-tips.app` を開き、**設定** → **アドレス変更** で、移転先に `tsugite.app` を選んで送信します。2 のリダイレクトが動いていないと、この手順は通りません。

## 学習中の人への影響

- **Google でログインしている人**：進捗はアカウント（D1）に保存されているので、新しいドメインでもう一度ログインすれば続きから学べます。
- **ログインしていない人**：進捗と書きかけのコードはブラウザの localStorage に、ドメインごとに保存されています。ドメインが変わると**新しいドメインでは見えなくなります**（旧ドメインのデータは消えませんが、転送されるので開けなくなります）。引き継ぎたい人には、移転の前に旧ドメインで Google ログインしてもらうよう案内してください。
