# 設計書

## 概要

GitHub のリポジトリを一覧にし、説明の一括編集・アーカイブ・削除を行うシングルページアプリケーション（SPA）です。サーバーは持たず、ブラウザから GitHub REST API を直接呼び出します。作業データはブラウザの IndexedDB と localStorage に保存します。

```
┌───────────────── ブラウザ ─────────────────┐
│  React 19 SPA（GitHub Pages から配信）       │
│   ├─ UI（features/*、components/*）          │
│   ├─ 状態（WorkspaceProvider：useReducer）   │──── HTTPS（Bearer トークン） ───▶ api.github.com
│   └─ 保存（lib/storage）                     │
│        ├─ IndexedDB：一覧・編集内容・結果    │
│        ├─ localStorage：設定・カラーセット   │
│        └─ sessionStorage：トークン（既定）   │
└──────────────────────────────────────────────┘
```

## 旧版（GAS）からの移行

v1 は Google スプレッドシートにバインドした Apps Script でした。v2 ではスプレッドシートと Apps Script への依存をすべて取り除き、同じ操作をブラウザだけで行えるようにしました。

### 機能の対応表

| 旧版（スプレッドシート）                              | v2（Web アプリ）                                                         |
| ----------------------------------------------------- | ------------------------------------------------------------------------ |
| メニュー「初期設定（トークン・取得対象）」            | 「設定」画面のフォーム。接続確認（`GET /user`）も同じ                    |
| トークンを Script Properties に保存                   | sessionStorage（既定）または localStorage（「記憶する」選択時）          |
| メニュー「リポジトリ一覧を取得」                      | 「一覧を取得」ボタン。未反映の変更があれば上書き前に確認                 |
| シート「リポジトリ」の各列                            | 「リポジトリ」画面の表（下の列対応を参照）                               |
| 「説明（編集可）」の書き換え → 黄色                   | 表の説明欄を書き換え → 黄色の枠＋「未反映」バッジ＋文字数                |
| 350 文字の入力規則（警告）                            | 文字数カウンターと超過表示。反映時はスキップ                             |
| メニュー「説明の変更を GitHub に反映」                | 「説明を反映」ボタン → 変更前／変更後の確認 → 20 件ずつ並列送信          |
| 「選択」チェック → 行が薄い赤                         | 行のチェック → 行が薄い赤（危険操作の対象であることを示す）              |
| メニュー「チェックしたリポジトリをアーカイブ」        | 「アーカイブ」ボタン → 確認ダイアログ                                    |
| メニュー「チェックしたリポジトリを削除…」（件数入力） | 「削除…」ボタン → 件数を半角数字で入力したときだけ実行                   |
| 処理後にチェックをすべて外す                          | 同じ（成功・失敗にかかわらず選択を外す）                                 |
| 削除に成功した行をシートから消す                      | 同じ（一覧から消す）                                                     |
| 「反映結果」列                                        | 「反映結果」列（成功／失敗／スキップをアイコンとラベルで表示、日時つき） |
| 結果のダイアログ（成功・失敗件数）                    | 結果ダイアログ（件数に加え、失敗・スキップの理由の一覧）                 |
| LockService による多重実行の防止                      | 実行中は全操作ボタンを無効化し、進捗バーを表示                           |
| 編集不可列の警告付き保護                              | 取得値は表示のみ。アーカイブ済み・権限なしの説明欄は読み取り専用         |
| 数式インジェクション対策（`'` を付ける）              | CSV 書き出し時に同じ対策。読み込み時に元に戻す                           |

### 列の対応

| 旧版の列                         | v2 での表示                                                            |
| -------------------------------- | ---------------------------------------------------------------------- |
| 選択                             | 表の左端のチェックボックス                                             |
| ID / リポジトリ                  | 「リポジトリ」列（名前は GitHub へのリンク、その下に ID）              |
| 説明（編集可）                   | 「説明（編集可）」列                                                   |
| 公開範囲 / アーカイブ / 編集権限 | 「リポジトリ」列のバッジ（public / private、アーカイブ済み、権限なし） |
| URL                              | リポジトリ名のリンク                                                   |
| 最終プッシュ                     | 「最終プッシュ」列                                                     |
| 反映結果                         | 「反映結果」列                                                         |
| _取得時の説明（非表示）          | 内部データ `original`。変更の判定と「元に戻す」に使う                  |

### v2 で追加した機能

- キーワード検索、公開範囲・状態・権限・フォーク・未反映・選択中・説明なしでの絞り込み、5 種類の並び替え
- ダッシュボード（件数、内訳、言語、最近の操作結果）
- 行ごとの「元に戻す」と「変更をすべて元に戻す」
- JSON バックアップ・復元、CSV の書き出しと説明の一括読み込み
- カラーセットの切り替え（5 種類）
- フォーク・言語・スター数の表示

## ディレクトリと責務

機能単位（feature-based）で分け、依存は `features → components / lib` の一方向にしています。

| パス                      | 責務                                                                                                                            |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `src/app/`                | ハッシュルーター（`useSyncExternalStore`）、404 フォールバックからの付け替え、Provider の組み立て                               |
| `src/components/ui/`      | 機能に依存しない UI 部品（Button、Dialog、Field、Notice、Card、Badge、Toast、Icon）                                             |
| `src/components/layout/`  | ヘッダー・サイドバー・フッター、画面の外枠（`Page`）                                                                            |
| `src/features/repos/`     | ドメインモデル（`model.ts`）、一括操作（`operations.ts`）、絞り込み（`filter.ts`）、状態と保存（`WorkspaceProvider.tsx`）、画面 |
| `src/features/settings/`  | トークン・取得対象の保存と画面                                                                                                  |
| `src/features/theme/`     | カラーセットのトークン（`themes.css`）・一覧（`themes.ts`）・切替                                                               |
| `src/features/data/`      | JSON バックアップ・CSV の変換と検証（`backup.ts`）、データ管理画面                                                              |
| `src/features/welcome/`   | 初回起動時の案内（ツールの説明・免責事項）と「次回から表示しない」の保存                                                        |
| `src/features/dashboard/` | 集計（`stats.ts`）と画面                                                                                                        |
| `src/lib/github/`         | GitHub REST API クライアント（fetch ＋ zod による検証）                                                                         |
| `src/lib/storage/`        | 名前空間、localStorage、IndexedDB（使えない場合は localStorage に切り替え）                                                     |

## データモデル

```ts
// src/features/repos/model.ts
interface RepoRow {
  id: number; // GitHub のリポジトリ ID
  fullName: string; // owner/name
  description: string; // 編集中の説明
  original: string; // 取得時（最後に反映した時点）の説明
  visibility: 'public' | 'private' | 'internal';
  archived: boolean;
  fork: boolean;
  language: string | null;
  stars: number;
  admin: boolean; // 編集（管理）権限
  url: string;
  pushedAt: string | null;
  selected: boolean; // アーカイブ・削除の対象
  result: { kind: 'success' | 'error' | 'skipped'; message: string; at: string } | null;
}

interface Workspace {
  version: 1;
  target: string; // 取得対象（空 = 自分のリポジトリ）
  login: string | null; // 取得したユーザー
  fetchedAt: string | null;
  rows: RepoRow[];
}
```

- 「未反映の変更」は `normalize(description) !== normalize(original)` で判定します（改行をスペースに、前後の空白を除去）。状態としては持たず、毎回計算します。
- 状態の更新は `workspaceReducer` に集約しています（取得・編集・取り消し・選択・結果の反映・CSV 取り込み・置き換え）。変更のない行のオブジェクトは使い回すので、表の行コンポーネントは編集した行だけが再描画されます。

## 保存方式

| データ                                   | 保存先                                                       | キー（名前空間付き）                            |
| ---------------------------------------- | ------------------------------------------------------------ | ----------------------------------------------- |
| 作業データ（`Workspace`）                | IndexedDB（DB 名 = 名前空間、ストア `kv`、キー `workspace`） | `github-manager@/<公開パス>/`                   |
| 設定（取得対象、最後に確認したユーザー） | localStorage                                                 | `github-manager@/<公開パス>/:settings`          |
| カラーセット                             | localStorage                                                 | `github-manager@/<公開パス>/:theme`             |
| はじめの案内を表示しない設定             | localStorage                                                 | `github-manager@/<公開パス>/:welcome-dismissed` |
| トークン                                 | sessionStorage（既定）／localStorage（記憶する）             | `github-manager@/<公開パス>/:github-token`      |

- 名前空間は実行時に `new URL(import.meta.env.BASE_URL, location.href).pathname` から求めます（`src/lib/storage/namespace.ts`）。リポジトリ名が違えば自動で別の領域になります。
- 一覧は件数が増えると localStorage の容量（5MB 前後）を超えるおそれがあるため、IndexedDB に保存します。IndexedDB が使えない環境では localStorage に切り替えます。
- 書き込みは入力のたびではなく、300ms 待ってからまとめて行います。タブを閉じる・裏に回るときは待たずに保存します。
- 読み込み時は zod で形式を検証し、壊れたデータは読み込みません。
- 複数タブで同時に編集すると、後から保存したタブの内容で上書きされます。
- トークンは暗号化せずに保存します。localStorage・sessionStorage はオリジン単位の仕組みなので、名前空間は「混ざらない」ことを保証しますが、同じオリジン（`https://<ユーザー名>.github.io`）の他のページからの読み取りは防げません。既定を sessionStorage（タブを閉じると消え、他のタブからは読めない）にしているのはこのためです。詳しくは README の「トークンの保存場所と注意点」を参照してください。

### バックアップ形式

JSON バックアップは次の形です（トークンは含めません）。`format` と `version` で判別し、読み込み時に zod で検証します。

```json
{
  "format": "github-manager-backup",
  "version": 1,
  "exportedAt": "2026-12-10T07:00:00.000Z",
  "appVersion": "2.0.0",
  "settings": { "target": "" },
  "theme": "blue",
  "workspace": { "version": 1, "target": "", "login": "octocat", "fetchedAt": "…", "rows": [] }
}
```

CSV は UTF-8（BOM 付き）・CRLF で、列は `ID, リポジトリ, 説明（編集中）, 取得時の説明, 公開範囲, アーカイブ, フォーク, 言語, スター, 編集権限, URL, 最終プッシュ, 反映結果, 反映日時` です。読み込みでは `ID` または `リポジトリ` で突き合わせ、`説明（編集中）`（`説明`・`description` でも可）の値を編集中の説明として取り込みます。

## GitHub API の使い方

`src/lib/github/client.ts` が `fetch` で直接呼び出します（`api.github.com` は CORS に対応）。ヘッダーは `Authorization: Bearer <token>`、`Accept: application/vnd.github+json`、`X-GitHub-Api-Version: 2022-11-28` です。

| 操作                      | API                                                                           |
| ------------------------- | ----------------------------------------------------------------------------- |
| 接続確認                  | `GET /user`                                                                   |
| 自分のリポジトリ          | `GET /user/repos?affiliation=owner&per_page=100`（`Link` ヘッダーで全ページ） |
| Organization のリポジトリ | `GET /orgs/{org}/repos?type=all&per_page=100`                                 |
| 説明の変更                | `PATCH /repos/{owner}/{repo}` `{ "description": "…" }`                        |
| アーカイブ                | `PATCH /repos/{owner}/{repo}` `{ "archived": true }`                          |
| 削除                      | `DELETE /repos/{owner}/{repo}`                                                |

- 一括操作は 20 件ずつ並列に送ります（旧版の `UrlFetchApp.fetchAll` と同じ単位）。1 件の失敗は他の行に影響しません。
- 送る前に、アーカイブ済み・権限なし・350 文字超えを判定してスキップします。
- エラーは「HTTP 401（トークンが無効か期限切れです）：Bad credentials」のように、状態コード・日本語のヒント・GitHub のメッセージをまとめて表示します。レート制限のときは回復時刻を示します。
- レスポンスは zod で検証し、アプリの内部には型の保証されたデータだけを渡します。

## 画面とルーティング

| ハッシュ     | 画面                                                                                            |
| ------------ | ----------------------------------------------------------------------------------------------- |
| `#/`         | ダッシュボード                                                                                  |
| `#/repos`    | リポジトリ（`?changed=1`・`?selected=1`・`?empty=1`・`?archived=1` で絞り込みを指定して開ける） |
| `#/data`     | データ管理                                                                                      |
| `#/settings` | 設定                                                                                            |
| `#/help`     | 使い方                                                                                          |

画面を移動すると、見出しにフォーカスを移し、`<title>` を画面名に変えます（React 19 の `<title>` の自動反映）。

## React 19 の書き方

- `forwardRef` は使わず、`ref` を通常の props として受け取ります（`Button` は `ComponentProps<'button'>` をそのまま受ける）。
- Context は `<Context value={…}>` で提供し、`use(Context)` で読みます。
- 設定フォームは `useActionState` と `<form action>` で、送信中の状態と結果を扱います。
- `useEffect` は外部システムとの同期（IndexedDB への保存、`<dialog>` の開閉、イベントの購読）にだけ使い、値の計算はレンダリング中に行います。
- propTypes は使わず、TypeScript の型で props を定義します。

## テスト

| ファイル                              | 内容                                                                                             |
| ------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `src/features/theme/contrast.test.ts` | `themes.css` を読み、全カラーセットで 33 組の前景・背景のコントラスト比が WCAG AA を満たすか検査 |
| `src/features/repos/*.test.ts`        | Reducer、絞り込み、一括操作（スキップ判定、エラー、20 件ずつの処理）                             |
| `src/features/data/backup.test.ts`    | JSON の往復、トークンを含まないこと、CSV の往復と読み込み                                        |
| `src/lib/**/*.test.ts`                | CSV パーサー、GitHub クライアント（ページング、エラー）、名前空間                                |
