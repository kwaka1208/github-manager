# GitHub リポジトリ管理

GitHub のリポジトリの説明（Description）をまとめて書き換えたり、不要なリポジトリをまとめてアーカイブ・削除したりするための Web アプリです。ブラウザだけで動き、データはそのブラウザの中に保存します。

> **v2 で作り直しました。** 以前は Google スプレッドシートに組み込む Apps Script（GAS）でしたが、スプレッドシートへの依存をなくし、React 19 で作ったスタンドアロンの Web アプリに移行しました。GitHub Pages で公開でき、Fork や「Use this template」でコピーすれば、ソースを書き換えずに自分用として公開できます。旧版の機能はすべて引き継いでいます（[旧版との対応](docs/architecture.md#旧版gasからの移行)）。

**公開版**：https://kwaka1208.github.io/github-manager/

## できること

- 自分が所有するリポジトリ、または指定した Organization のリポジトリを一覧で取得する
- 表の中で説明を書き換え、変更した行だけをまとめて GitHub に反映する（変更した欄は黄色＋「未反映」表示）
- チェックしたリポジトリをまとめてアーカイブ・削除する（削除は件数の入力で確認）
- 結果を行ごとに「反映結果」として残す。アーカイブ済み・編集権限なし・350 文字超えは送らずにスキップする
- キーワード検索、公開範囲・状態・権限・フォークでの絞り込み、並び替え
- ダッシュボードで件数・内訳・言語・未反映の変更・直近の操作結果を確認する
- JSON でバックアップ・復元、CSV で書き出し・説明の一括読み込み
- 初回起動時に、ツールの説明と免責事項を表示する（「次回から表示しない」つき）
- 5 種類のカラーセット（デジタル庁 標準ブルー／ティール／インディゴ／スレート／ダーク）をすぐに切り替える

詳しい操作は [操作マニュアル](docs/user-guide.md) を見てください。

## 自分の環境にコピーして公開する

ソースコードを書き換える必要はありません。

1. このリポジトリを **Fork** するか、**Use this template → Create a new repository** で自分のアカウントにコピーします。リポジトリ名は自由に決めてかまいません。
2. コピーしたリポジトリの **Settings → Pages → Build and deployment → Source** で **GitHub Actions** を選びます。
3. `main` ブランチに push すると、自動でビルドされて公開されます。すぐに公開したいときは **Actions → Deploy to GitHub Pages → Run workflow** を実行します。
4. 公開先は `https://<あなたのユーザー名>.github.io/<リポジトリ名>/` です（Actions の実行結果にも URL が表示されます）。

> **Fork した場合**：Fork 先では GitHub Actions が初めは止まっています。**Actions** タブを開き、「I understand my workflows, go ahead and enable them」を押して有効にしてから、上の手順 3 を行ってください。

シークレットの登録は不要です。ワークフローは `GITHUB_TOKEN` と `pages: write` / `id-token: write` の権限だけで動きます。独自ドメインやユーザーサイト（`<ユーザー名>.github.io` リポジトリ）でも、ベースパスは自動で決まります。詳しくは [公開・デプロイ手順](docs/deployment.md) を見てください。

## ローカルで動かす

必要なもの：**Node.js 22.12 以上**（`.nvmrc` は 22）と npm。

```bash
npm install
```

```bash
npm run dev
```

表示された URL（通常は http://localhost:5173/）をブラウザで開きます。

| コマンド                          | 内容                                                                       |
| --------------------------------- | -------------------------------------------------------------------------- |
| `npm run dev`                     | 開発サーバーを起動する（変更が即座に反映される）                           |
| `npm run build`                   | 型チェックのうえ `dist/` に本番用ファイルを出力する                        |
| `npm run preview`                 | ビルド結果をローカルで確認する                                             |
| `npm run typecheck`               | TypeScript の型チェック                                                    |
| `npm run lint`                    | ESLint                                                                     |
| `npm run format` / `format:check` | Prettier で整形する／整形済みか確認する                                    |
| `npm test`                        | ユニットテスト（Vitest。全カラーセットのコントラスト比の検査を含む）       |
| `npm run check`                   | 上の確認をまとめて実行する（CI と同じ）                                    |
| `npm run og:export`               | OGP 画像を書き出す（`design/og.svg` → `public/og.png`。Playwright が必要） |

`npm run build` で作った `dist/` は相対パスで出力されるので、任意の静的ホスティングやサブディレクトリにそのまま置いても動きます。

## はじめに必要なもの：GitHub のトークン

GitHub の **Settings → Developer settings → Personal access tokens** で作成し、アプリの「設定」画面で登録します。

- **Fine-grained token（推奨）**
  - Repository access：対象のリポジトリ（すべて、または選択）
  - Repository permissions：`Administration: Read and write`、`Metadata: Read-only`
  - Organization のリポジトリを扱う場合は、Resource owner にその Organization を選ぶ
- **Classic token**：`repo` スコープ（公開リポジトリだけなら `public_repo`）。削除も使う場合は `delete_repo` も必要

### トークンの保存場所と注意点

| 設定                                   | 保存先         | 消えるタイミング                                         |
| -------------------------------------- | -------------- | -------------------------------------------------------- |
| 「このブラウザに記憶する」オフ（既定） | sessionStorage | そのタブを閉じたとき                                     |
| 「このブラウザに記憶する」オン         | localStorage   | 「トークンを削除」または「すべて削除する」を実行するまで |

- 保存キーは `github-manager@/<公開パス>/:github-token` です（例：`github-manager@/github-manager/:github-token`）。
- 値は**暗号化せず、文字列のまま**保存します。ブラウザの開発者ツールで見ることができます。
- 送信先は GitHub API（`api.github.com`）だけです。JSON・CSV のバックアップには含めません。
- **同じオリジンのページからは読めます。** 保存キーの名前空間はデータが混ざらないための仕組みで、読み取りを防ぐものではありません。localStorage は `https://<ユーザー名>.github.io` 単位で共有されるため、同じアカウントで GitHub Pages に公開している他のリポジトリのページや、悪意のあるブラウザ拡張機能からは、技術的に読み取れます。sessionStorage はタブごとに分かれるので、他のタブで開いたページからは読まれません。

おすすめの使い方：

- 基本は「記憶する」をオフで使う
- Fine-grained token で対象リポジトリを絞り、有効期限を短めにする
- 共用の PC では「記憶する」を使わない
- 同じオリジンに信頼できないページを公開しない（気になる場合は独自ドメインなど別のオリジンで公開する）

## データの保存とバックアップ

- 一覧・編集中の説明・反映結果は **IndexedDB**、設定とカラーセットは **localStorage** に保存します。リロードしても残ります。
- 同じ `<ユーザー名>.github.io` に複数のリポジトリを公開しても混ざらないよう、保存キーには「アプリ ID ＋ 公開パス」の名前空間（例：`github-manager@/github-manager/`）を付けています。
- **ブラウザの閲覧履歴データやサイトデータを削除すると、作業データも消えます。** 大きな作業の前や別の PC に移るときは、「データ管理」から JSON バックアップを書き出してください。

## 技術構成

| 項目         | 採用技術                                                                                                    |
| ------------ | ----------------------------------------------------------------------------------------------------------- |
| UI           | React 19.3（`ref` を通常の props として扱う、`useActionState`、`<title>` の自動反映など React 19 の書き方） |
| 言語         | TypeScript 6.0（`strict`、`exactOptionalPropertyTypes`、`noUncheckedIndexedAccess`）                        |
| ビルド       | Vite 8                                                                                                      |
| スタイル     | Tailwind CSS 4 ＋ CSS カスタムプロパティ（デザイントークン）                                                |
| 検証         | zod（GitHub API のレスポンスとバックアップの形式）                                                          |
| フォント     | Noto Sans JP（`@fontsource-variable/noto-sans-jp` で同梱。外部の CDN を使わない）                           |
| テスト・品質 | Vitest、ESLint（typescript-eslint・react-hooks）、Prettier                                                  |
| 公開         | GitHub Actions ＋ GitHub Pages（`actions/deploy-pages`）                                                    |

## ディレクトリ構成

```
.
├── .github/workflows/
│   ├── deploy.yml          # main への push でビルドして GitHub Pages に公開
│   └── ci.yml              # Pull Request などでの品質チェック
├── design/
│   └── og.svg              # OGP 画像の原本（公開しない。PNG はここから書き出す）
├── docs/                   # 設計書・デザイン仕様・公開手順・操作マニュアル
├── public/                 # そのままコピーされる静的ファイル（favicon、og.png）
├── scripts/
│   └── export-og.mjs       # OGP 画像の書き出し
├── src/
│   ├── app/                # ルーティング（ハッシュ）、404 フォールバック、全体の組み立て
│   ├── components/
│   │   ├── layout/         # ヘッダー・サイドバー・フッター、画面の外枠
│   │   └── ui/             # ボタン・入力欄・ダイアログ・お知らせなどの汎用部品
│   ├── features/
│   │   ├── dashboard/      # ダッシュボード（集計）
│   │   ├── data/           # バックアップ・CSV の入出力、データ管理画面
│   │   ├── help/           # 使い方
│   │   ├── repos/          # 一覧・編集・一括操作（中心となる機能）
│   │   ├── settings/       # トークン・取得対象の設定
│   │   └── theme/          # カラーセット（テーマトークン・切替）
│   ├── lib/
│   │   ├── github/         # GitHub REST API クライアント
│   │   └── storage/        # 名前空間付きの localStorage / IndexedDB
│   ├── index.css           # Tailwind とデザイントークンの接続、基本スタイル
│   └── main.tsx            # エントリポイント
├── index.html
└── vite.config.ts          # ベースパスの自動決定、404.html の生成
```

## ドキュメント

| ドキュメント                                   | 内容                                                                                                       |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| [docs/architecture.md](docs/architecture.md)   | 設計書：構成、データモデル、保存方式、GitHub API の使い方、旧版からの移行                                  |
| [docs/design-system.md](docs/design-system.md) | UI／デザイン仕様：デジタル庁デザインシステム準拠の方針、タイポグラフィ、カラーセットの仕組みとカスタマイズ |
| [docs/deployment.md](docs/deployment.md)       | 公開・デプロイ手順：Fork／テンプレートからの公開、ベースパス、404 対策、トラブルシューティング             |
| [docs/user-guide.md](docs/user-guide.md)       | 操作マニュアル：全機能の使い方、エクスポート／インポート、注意点                                           |

## 免責事項

本ツールは [MIT License](LICENSE) のもと、現状のまま無保証で提供しています。本ツールの不具合や操作によって、GitHub 上のリポジトリやブラウザに保存したデータの消失・破損などの損害が生じても、crossroads inc. は一切の責任を負いません。リポジトリの削除は元に戻せないため、大切なデータは事前にバックアップを取ってからご利用ください。

アプリを初めて開いたときにも、ツールの説明とあわせてこの内容を表示します（「次回から表示しない」を選ぶと以降は表示しません。「使い方」画面からいつでも見直せます）。

## ライセンス

[MIT License](LICENSE)

© crossroads inc.
