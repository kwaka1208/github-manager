import type { ReactNode } from 'react';
import { href, ROUTES } from '../../app/router';
import { Page } from '../../components/layout/Page';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Notice } from '../../components/ui/Notice';
import { useShowWelcome } from '../welcome/WelcomeProvider';

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <li className="flex gap-4">
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary font-bold text-on-primary" aria-hidden="true">
        {n}
      </span>
      <div className="min-w-0 pt-1">
        <h3 className="font-bold">
          <span className="visually-hidden">手順 {n}：</span>
          {title}
        </h3>
        <div className="mt-1 text-fg-muted [&_a]:font-bold">{children}</div>
      </div>
    </li>
  );
}

export function HelpPage() {
  const showWelcome = useShowWelcome();
  return (
    <Page
      title="使い方"
      description="GitHub のリポジトリの説明（Description）をまとめて書き換えたり、不要なリポジトリをまとめてアーカイブ・削除したりするためのツールです。"
      actions={
        <Button variant="secondary" onClick={showWelcome}>
          はじめの案内と免責事項を表示
        </Button>
      }
    >
      <Card title="基本の流れ">
        <ol className="flex flex-col gap-5">
          <Step n={1} title="トークンを登録する">
            <a href={href(ROUTES.settings)}>設定</a>で GitHub の Personal Access Token
            と取得対象（自分のリポジトリ／Organization）を登録し、「保存して接続を確認」を押します。
          </Step>
          <Step n={2} title="一覧を取得する">
            <a href={href(ROUTES.repos)}>リポジトリ</a>
            で「リポジトリ一覧を取得」を押します。一覧はこのブラウザに保存され、再読み込みしても残ります。
          </Step>
          <Step n={3} title="説明を書き換える">
            表の「説明（編集可）」を書き換えると黄色になり「未反映」と表示されます。「元に戻す」で取り消せます。CSV
            で編集して読み込むこともできます。
          </Step>
          <Step n={4} title="GitHub に反映する">
            「説明を反映」を押し、確認画面で変更前・変更後を確かめて実行します。結果は「反映結果」列に残ります。
          </Step>
          <Step n={5} title="アーカイブ・削除する">
            対象の行にチェックを入れ、「アーカイブ」または「削除…」を押します。削除は、確認のため件数を半角数字で入力したときだけ実行されます。
          </Step>
        </ol>
      </Card>

      <Card title="スキップされる場合">
        <ul className="list-disc space-y-1 pl-5">
          <li>アーカイブ済みのリポジトリの説明は変更できません（アーカイブを解除してから取得し直してください）。</li>
          <li>編集権限（admin）のないリポジトリは、説明の変更・アーカイブ・削除ができません。</li>
          <li>説明は 350 文字までです。改行はスペースに置き換えて送ります。空欄にすると GitHub 側の説明も空になります。</li>
          <li>取得後にリポジトリ名が変わった場合、そのリポジトリの更新は失敗します。一覧を取得し直してください。</li>
          <li>「自分が所有するリポジトリ」には、コラボレーターとして参加しているものは含みません。</li>
        </ul>
      </Card>

      <Notice tone="danger" title="削除は元に戻せません">
        コード・Issue・Pull Request・Wiki・リリースなどがすべて消えます。迷ったら、まずアーカイブを使ってください。アーカイブは GitHub の
        Settings からいつでも解除できます。
      </Notice>

      <Card title="データの保存について">
        <ul className="list-disc space-y-1 pl-5">
          <li>
            一覧・編集中の説明・反映結果は、このブラウザの IndexedDB に保存されます。サーバーには送りません（GitHub API との通信を除く）。
          </li>
          <li>トークンは既定でタブを閉じると消えます。「このブラウザに記憶する」を選んだ場合のみ localStorage に保存します。</li>
          <li>
            ブラウザのサイトデータを削除すると作業データも消えます。<a href={href(ROUTES.data)}>データ管理</a>から JSON
            バックアップを書き出しておけます。
          </li>
          <li>同じアプリを複数のタブで同時に編集すると、後から保存した内容で上書きされます。1 つのタブで操作してください。</li>
        </ul>
      </Card>

      <Card title="キーボード操作">
        <ul className="list-disc space-y-1 pl-5">
          <li>Tab / Shift + Tab で項目を移動し、Space でチェック、Enter でボタンを押せます。</li>
          <li>ダイアログは Esc で閉じます（処理中を除く）。</li>
          <li>画面の先頭で Tab を押すと「本文へスキップ」が表示されます。</li>
        </ul>
      </Card>
    </Page>
  );
}
