import type { ReactNode } from 'react';
import { href, ROUTES } from '../../app/router';
import { Page } from '../../components/layout/Page';
import { ButtonLink } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { cx } from '../../components/ui/cx';
import { Icon, type IconName } from '../../components/ui/Icon';
import { Notice } from '../../components/ui/Notice';
import { formatDateTime, formatNumber } from '../../lib/format';
import { FetchReposButton } from '../repos/components/FetchReposButton';
import { ResultCell } from '../repos/components/ResultCell';
import { useWorkspace } from '../repos/WorkspaceProvider';
import { useSettings } from '../settings/SettingsProvider';
import { computeStats } from './stats';

export function DashboardPage() {
  const { workspace, status, backend } = useWorkspace();
  const { token } = useSettings();
  const s = computeStats(workspace.rows);
  const hasRows = s.total > 0;

  return (
    <Page
      title="ダッシュボード"
      description="取得済みのリポジトリの状況と、未反映の変更・直近の操作結果をまとめて確認できます。"
      actions={token && <FetchReposButton variant={hasRows ? 'secondary' : 'primary'} />}
    >
      {!token && (
        <Notice tone="info" title="はじめに：GitHub のトークンを登録してください">
          <p>
            リポジトリの取得・説明の変更・アーカイブ・削除には GitHub の Personal Access Token が必要です。
            <a href={href(ROUTES.settings)}>設定画面</a>で登録すると使えるようになります。
          </p>
        </Notice>
      )}

      {status === 'ready' && !hasRows && token && (
        <Card title="まだリポジトリを取得していません">
          <p className="mb-4 text-fg-muted">上の「リポジトリ一覧を取得」を押すと、GitHub から一覧を読み込みます。</p>
        </Card>
      )}

      {hasRows && (
        <>
          <section aria-labelledby="kpi-heading">
            <h2 id="kpi-heading" className="visually-hidden">
              主要な指標
            </h2>
            <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
              <KpiCard icon="repo" label="リポジトリ" value={s.total} unit="件" note={`編集権限あり ${formatNumber(s.admin)} 件`} />
              <KpiCard icon="eye" label="公開" value={s.public} unit="件" note={`非公開 ${formatNumber(s.private + s.internal)} 件`} />
              <KpiCard icon="archive" label="アーカイブ済み" value={s.archived} unit="件" link={href(ROUTES.repos, { archived: '1' })} />
              <KpiCard icon="info" label="説明が空" value={s.noDescription} unit="件" link={href(ROUTES.repos, { empty: '1' })} />
              <KpiCard
                icon="edit"
                label="未反映の変更"
                value={s.pending}
                unit="件"
                tone={s.pending > 0 ? 'warning' : 'default'}
                link={href(ROUTES.repos, { changed: '1' })}
              />
              <KpiCard
                icon="check"
                label="選択中"
                value={s.selected}
                unit="件"
                tone={s.selected > 0 ? 'danger' : 'default'}
                link={href(ROUTES.repos, { selected: '1' })}
              />
            </ul>
          </section>

          <div className="grid gap-6 xl:grid-cols-2">
            <Card title="内訳" description="取得済みリポジトリに占める割合です。">
              <BarList
                total={s.total}
                items={[
                  { label: '公開（public）', value: s.public },
                  { label: '非公開（private）', value: s.private },
                  ...(s.internal > 0 ? [{ label: '内部（internal）', value: s.internal }] : []),
                  { label: 'アーカイブ以外', value: s.active },
                  { label: 'アーカイブ済み', value: s.archived },
                  { label: 'フォーク', value: s.forks },
                  { label: '説明あり', value: s.total - s.noDescription },
                ]}
              />
            </Card>
            <Card title="主な言語" description="GitHub が判定したメインの言語ごとのリポジトリ数です。">
              <BarList total={s.total} items={s.languages.map((l) => ({ label: l.name, value: l.count }))} />
            </Card>
          </div>

          <div className="grid gap-6 xl:grid-cols-3">
            <Card
              className="xl:col-span-2"
              title="最近の操作結果"
              actions={
                <ButtonLink variant="tertiary" size="sm" href={href(ROUTES.repos)}>
                  一覧を開く
                </ButtonLink>
              }
            >
              {s.recent.length === 0 ? (
                <p className="text-fg-muted">まだ操作の記録はありません。</p>
              ) : (
                <ul className="divide-y divide-line">
                  {s.recent.map((r) => (
                    <li key={r.id} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-start sm:gap-4">
                      <span className="font-mono text-sm font-bold break-all sm:w-1/3">{r.fullName}</span>
                      <div className="flex-1">
                        <ResultCell result={r.result} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
            <Card title="取得情報">
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                <dt className="font-bold">取得対象</dt>
                <dd>{workspace.target ? `Organization「${workspace.target}」` : '自分が所有するリポジトリ'}</dd>
                <dt className="font-bold">ユーザー</dt>
                <dd>{workspace.login ? `@${workspace.login}` : '—'}</dd>
                <dt className="font-bold">取得日時</dt>
                <dd className="tabular-nums">{formatDateTime(workspace.fetchedAt)}</dd>
                <dt className="font-bold">保存先</dt>
                <dd>
                  {backend === 'indexeddb'
                    ? 'IndexedDB（このブラウザ）'
                    : backend === 'localstorage'
                      ? 'localStorage（このブラウザ）'
                      : '—'}
                </dd>
              </dl>
              <p className="mt-4 text-sm">
                <a href={href(ROUTES.data)}>バックアップを書き出す</a>
              </p>
            </Card>
          </div>
        </>
      )}
    </Page>
  );
}

function KpiCard({
  icon,
  label,
  value,
  unit,
  note,
  link,
  tone = 'default',
}: {
  icon: IconName;
  label: string;
  value: number;
  unit: string;
  note?: string;
  link?: string;
  tone?: 'default' | 'warning' | 'danger';
}) {
  const body: ReactNode = (
    <>
      <span className="flex items-center gap-2 text-sm font-bold text-fg-muted">
        <Icon
          name={icon}
          className={cx('size-5', tone === 'warning' ? 'text-warning-fg' : tone === 'danger' ? 'text-danger-fg' : 'text-accent')}
        />
        {label}
      </span>
      <span className="mt-2 block text-3xl font-bold text-fg tabular-nums">
        {formatNumber(value)}
        <span className="ml-1 text-base font-normal text-fg-muted">{unit}</span>
      </span>
      {note && <span className="mt-1 block text-xs text-fg-muted">{note}</span>}
      {link && <span className="mt-1 block text-xs font-bold text-primary underline underline-offset-2">一覧で見る</span>}
    </>
  );
  const box = cx(
    'block h-full rounded-xl border bg-surface p-4 shadow-card',
    tone === 'warning' ? 'border-warning-line bg-warning-subtle' : tone === 'danger' ? 'border-danger bg-danger-subtle' : 'border-line',
  );
  return (
    <li>
      {link ? (
        <a href={link} className={cx(box, 'no-underline hover:border-primary')}>
          {body}
        </a>
      ) : (
        <div className={box}>{body}</div>
      )}
    </li>
  );
}

/** 単一色の横棒。値と割合を必ずテキストでも示す（色だけに頼らない） */
function BarList({ items, total }: { items: { label: string; value: number }[]; total: number }) {
  return (
    <ul className="flex flex-col gap-3">
      {items.map((item) => {
        const pct = total > 0 ? (item.value / total) * 100 : 0;
        return (
          <li key={item.label} className="grid grid-cols-[minmax(7rem,10rem)_1fr_auto] items-center gap-3 text-sm">
            <span className="truncate" title={item.label}>
              {item.label}
            </span>
            <span className="h-3 overflow-hidden rounded-full bg-surface-muted" aria-hidden="true">
              <span className="block h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
            </span>
            <span className="w-24 text-right tabular-nums">
              {formatNumber(item.value)} 件<span className="ml-1 text-fg-muted">({pct.toFixed(0)}%)</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
