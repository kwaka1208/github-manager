# 公開・デプロイ手順

このアプリは GitHub Pages で公開することを前提に作っています。Fork や「Use this template」でコピーしたリポジトリでも、**ソースを書き換えずに**そのまま自動ビルド・公開できます。

## 1. リポジトリをコピーする

どちらの方法でもかまいません。

| 方法                  | 向いている場合                                             | 手順                                                                                          |
| --------------------- | ---------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| **Use this template** | 自分用に独立したリポジトリとして使う（履歴を引き継がない） | リポジトリのページで **Use this template → Create a new repository** を選び、名前を付けて作成 |
| **Fork**              | 元のリポジトリの更新を取り込みたい                         | リポジトリのページで **Fork** を押す                                                          |

> 「Use this template」ボタンが表示されない場合は、元のリポジトリで **Settings → General → Template repository** にチェックが入っているか確認してください（管理者が設定します）。

リポジトリ名は自由です。名前を変えても、公開パスや保存データの名前空間は自動で追従します。

## 2. GitHub Pages の公開元を「GitHub Actions」にする

コピーしたリポジトリで次のように設定します。

1. **Settings → Pages** を開く
2. **Build and deployment → Source** で **GitHub Actions** を選ぶ

これだけで準備は完了です。シークレットや環境変数の登録は不要です。

### Fork した場合の追加手順

Fork したリポジトリでは、セキュリティのため GitHub Actions が無効になっています。**Actions** タブを開き、**I understand my workflows, go ahead and enable them** を押して有効にしてください。

## 3. 公開する

- `main` ブランチに push すると、`.github/workflows/deploy.yml` が動いてビルド・公開します。
- 手動で公開したいときは **Actions → Deploy to GitHub Pages → Run workflow** を実行します。
- 公開が終わると、ワークフローの `deploy` ジョブに URL が表示されます。通常は `https://<ユーザー名>.github.io/<リポジトリ名>/` です。

## ワークフローの中身

`deploy.yml` は 2 つのジョブで構成しています。

1. **build**：`npm ci` → 型チェック・Lint・テスト → `npm run build` → `actions/upload-pages-artifact` で `dist/` をアップロード
2. **deploy**：`actions/deploy-pages` で GitHub Pages に公開

権限は `contents: read`・`pages: write`・`id-token: write` だけです。個人用のトークンやシークレットは使いません。同時に複数のデプロイが走らないよう、`concurrency: pages` を設定しています。

Pull Request とフィーチャーブランチへの push では、`ci.yml` が `npm run check`（型チェック・Lint・整形・テスト・ビルド）だけを実行します。

## ベースパスの決まり方

GitHub Pages のプロジェクトサイトは `/<リポジトリ名>/` の下で公開されるため、JavaScript や CSS の参照先もその下を指す必要があります。リポジトリ名をソースに書くとコピーしたときに壊れるので、`vite.config.ts` の `resolveBase()` でビルド時に決めています。

| 優先順 | 条件                                                                                            | ベースパス                                                      |
| ------ | ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| 1      | 環境変数 `BASE_PATH` がある（ワークフローが `actions/configure-pages` の `base_path` から渡す） | その値（例：`/my-copy/`。独自ドメインやユーザーサイトでは `/`） |
| 2      | GitHub Actions 上で `GITHUB_REPOSITORY` がある                                                  | `/<リポジトリ名>/`（`<owner>.github.io` リポジトリなら `/`）    |
| 3      | それ以外（ローカル）                                                                            | `./`（相対パス。どのディレクトリに置いても動く）                |

画面の切り替えはハッシュ（`#/repos` など）で行うため、ベースパスが変わってもルーティングは壊れません。

## OGP（SNS でシェアしたときの表示）

X（Twitter）や Facebook などは `og:image` に絶対 URL を求めます。リポジトリ名をソースに書かずに済むよう、ワークフローが `actions/configure-pages` の `base_url`（例：`https://<ユーザー名>.github.io/<リポジトリ名>`）を環境変数 `SITE_URL` としてビルドに渡し、`vite.config.ts` の `ogMeta()` がメタタグ（`og:url`・`og:image` など）を差し込みます。Fork・テンプレートでコピーしても、独自ドメインでも自動で正しい URL になります。`SITE_URL` が無いローカルビルドでは相対パス（`./og.png`）になります。

SNS は画像をキャッシュするため、差し替えてもしばらく古い画像が表示されることがあります。

## リロード時の 404 対策

GitHub Pages はサーバー側で URL を書き換えられないため、存在しないパスを開くと 404 になります。次の 2 段構えで対策しています。

1. **ハッシュルーティング**：画面の URL は `https://…/github-manager/#/repos` の形なので、リロードしても常に `index.html` が返ります。
2. **404.html フォールバック**：ビルド時に `index.html` を `404.html` として複製します（`vite.config.ts` の `spaFallback`）。誤って `https://…/github-manager/repos` のようなパスで開いた場合も、アプリが起動して `#/repos` に付け替えます（`src/app/spaRedirect.ts`）。

## 独自ドメインを使う場合

**Settings → Pages → Custom domain** にドメインを設定すると、`actions/configure-pages` が返す `base_path` が空になり、ベースパスは自動で `/` になります。ソースの変更は不要です。

## 保存データの名前空間

同じ `<ユーザー名>.github.io` の下に複数のリポジトリを公開すると、localStorage と IndexedDB は同じオリジンを共有します。データが混ざらないよう、保存キーには「アプリ ID ＋ 公開パス」を付けています。

- localStorage / sessionStorage：`github-manager@/<リポジトリ名>/:settings` など
- IndexedDB：データベース名 `github-manager@/<リポジトリ名>/`

コピーしたリポジトリの名前が違えば、自動で別の保存領域になります。逆に、リポジトリ名を変えると以前のデータは見えなくなるので、変える前に「データ管理」から JSON バックアップを書き出しておいてください。

## トラブルシューティング

| 症状                                                | 確認すること                                                                                     |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| ワークフローが動かない                              | Fork の場合は Actions を有効にしたか。Settings → Actions → General で Actions が許可されているか |
| `deploy` が「Pages が有効になっていない」で失敗する | Settings → Pages → Source が **GitHub Actions** になっているか                                   |
| `deploy` が環境の保護ルールで失敗する               | Settings → Environments → `github-pages` の Deployment branches に `main` が含まれているか       |
| 画面が真っ白で、JS / CSS が 404                     | ワークフローを手動で再実行する。`BASE_PATH` を独自に上書きしていないか                           |
| 公開後に古い画面が表示される                        | ブラウザを強制再読み込みする（ファイル名にハッシュが付くので、通常は数分で切り替わる）           |
| 一覧の取得で「HTTP 401」                            | トークンの期限切れ・入力ミス。設定画面で登録し直す                                               |
| 一覧の取得で「HTTP 403」「利用上限」                | GitHub API のレート制限。表示された時刻まで待つ                                                  |

## ローカルでビルドして別の場所に置く

```bash
npm ci
```

```bash
npm run build
```

`dist/` の中身を任意の静的ホスティングに置けば動きます。ローカルビルドは相対パス（`./`）で出力されるため、サブディレクトリに置いても問題ありません。ベースパスを固定したい場合は、ビルド時に `BASE_PATH=/path/ npm run build` のように指定します。
