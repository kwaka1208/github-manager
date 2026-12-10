import { useActionState, useState } from 'react';
import { Page } from '../../components/layout/Page';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Checkbox, TextField } from '../../components/ui/Field';
import { Icon } from '../../components/ui/Icon';
import { Notice } from '../../components/ui/Notice';
import { useToast } from '../../components/ui/Toast';
import { createGitHubClient } from '../../lib/github/client';
import { ThemePicker } from '../theme/ThemePicker';
import { useSettings } from './SettingsProvider';

type ConnectionState = { tone: 'success' | 'danger'; message: string } | null;

/** Organization 名として使える形か（英数字とハイフン、39 文字以内） */
const ORG_PATTERN = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/;

export function SettingsPage() {
  return (
    <Page title="設定" description="GitHub への接続と、画面のカラーセットを設定します。">
      <ConnectionCard />
      <Card
        title="カラーセット"
        description="選ぶとすぐに画面全体の配色が切り替わります。選択はこのブラウザに保存されます。どの配色も WCAG AA のコントラスト比を満たしています。"
      >
        <ThemePicker />
      </Card>
    </Page>
  );
}

function ConnectionCard() {
  const { token, rememberToken, target, login, setToken, removeToken, updateSettings } = useSettings();
  const notify = useToast();
  const [showToken, setShowToken] = useState(false);
  const [mode, setMode] = useState<'owner' | 'org'>(target ? 'org' : 'owner');

  // React 19 の form action：送信中は isPending、結果は state に入る
  const [state, formAction, isPending] = useActionState<ConnectionState, FormData>(async (_prev, form) => {
    const inputToken = String(form.get('token') ?? '').trim();
    const remember = form.get('remember') === 'on';
    const org = mode === 'org' ? String(form.get('org') ?? '').trim() : '';
    const nextToken = inputToken || token;

    if (!nextToken) return { tone: 'danger', message: 'トークンを入力してください。' };
    if (mode === 'org' && !ORG_PATTERN.test(org))
      return { tone: 'danger', message: 'Organization 名を正しく入力してください（英数字とハイフン）。' };

    setToken(nextToken, remember);
    updateSettings({ target: org });
    try {
      const name = await createGitHubClient(nextToken).getAuthenticatedLogin();
      updateSettings({ login: name });
      notify(`GitHub ユーザー「${name}」として接続できました`, 'success');
      return { tone: 'success', message: `設定を保存しました。GitHub ユーザー「${name}」として接続できました。` };
    } catch (e) {
      return { tone: 'danger', message: `設定は保存しましたが、接続確認に失敗しました。${e instanceof Error ? e.message : ''}` };
    }
  }, null);

  return (
    <Card title="GitHub への接続" description="トークンと、一覧を取得する対象を設定します。">
      <form action={formAction} className="flex max-w-2xl flex-col gap-6">
        {state && (
          <Notice tone={state.tone} role={state.tone === 'danger' ? 'alert' : 'status'}>
            <p className="text-base">{state.message}</p>
          </Notice>
        )}

        <div className="flex flex-col gap-2">
          <TextField
            label="Personal Access Token"
            name="token"
            type={showToken ? 'text' : 'password'}
            autoComplete="off"
            spellCheck={false}
            placeholder={token ? '設定済み（変更する場合のみ入力）' : 'github_pat_… または ghp_…'}
            required={!token}
            hint={
              token ? (
                <>
                  <Icon name="key" className="mr-1 inline size-4 align-text-bottom" />
                  設定済みです（{rememberToken ? 'このブラウザに記憶' : 'このタブを閉じるまで保持'}
                  ）。空欄のまま保存すると現在のトークンを使います。
                </>
              ) : (
                'GitHub の Settings → Developer settings → Personal access tokens で作成します。'
              )
            }
          />
          <Checkbox label="トークンを表示する" checked={showToken} onChange={(e) => setShowToken(e.target.checked)} />
        </div>

        <Checkbox
          name="remember"
          defaultChecked={rememberToken}
          label="このブラウザにトークンを記憶する"
          hint="オフのときはタブを閉じると消えます（sessionStorage）。共用 PC ではオフにしてください。"
        />

        <fieldset className="flex flex-col gap-3">
          <legend className="mb-1 font-bold">取得対象</legend>
          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="radio"
              name="mode"
              value="owner"
              checked={mode === 'owner'}
              onChange={() => setMode('owner')}
              className="size-5 accent-primary"
            />
            自分が所有するリポジトリ
          </label>
          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="radio"
              name="mode"
              value="org"
              checked={mode === 'org'}
              onChange={() => setMode('org')}
              className="size-5 accent-primary"
            />
            Organization のリポジトリ
          </label>
          {mode === 'org' && (
            <TextField
              label="Organization 名"
              name="org"
              defaultValue={target}
              required
              autoComplete="off"
              spellCheck={false}
              placeholder="例：my-company"
              className="ml-7"
            />
          )}
        </fieldset>

        <div className="flex flex-wrap gap-3">
          <Button type="submit" disabled={isPending}>
            {isPending ? '確認中…' : '保存して接続を確認'}
          </Button>
          {token && (
            <Button
              variant="danger-secondary"
              onClick={() => {
                removeToken();
                updateSettings({ login: null });
                notify('トークンを削除しました', 'info');
              }}
            >
              トークンを削除
            </Button>
          )}
        </div>
        {login && token && <p className="text-sm text-fg-muted">最後に接続を確認したユーザー：@{login}</p>}
      </form>

      <details className="mt-8 max-w-2xl rounded-lg border border-line p-4">
        <summary className="cursor-pointer font-bold">トークンに必要な権限</summary>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm">
          <li>
            <strong>Fine-grained token（推奨）</strong>：Repository access で対象のリポジトリを選び、Repository permissions の
            「Administration: Read and write」と「Metadata: Read-only」を付けます。Organization のリポジトリを扱う場合は Resource owner
            にその Organization を選びます。
          </li>
          <li>
            <strong>Classic token</strong>
            ：「repo」スコープ（公開リポジトリだけなら「public_repo」）。削除も使う場合は「delete_repo」も必要です。
          </li>
          <li>トークンはこのブラウザの中にだけ保存し、GitHub API（api.github.com）以外には送信しません。バックアップにも含めません。</li>
        </ul>
      </details>
    </Card>
  );
}
