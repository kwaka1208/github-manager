import { useState } from 'react';
import { Button } from '../../../components/ui/Button';
import { Dialog } from '../../../components/ui/Dialog';
import { TextField } from '../../../components/ui/Field';
import { Icon } from '../../../components/ui/Icon';
import { Notice } from '../../../components/ui/Notice';
import { normalizeDescription, type RepoRow } from '../model';
import { descriptionSkipReason } from '../operations';
import { RepoNameList } from './RepoNameList';

interface ConfirmProps {
  open: boolean;
  rows: RepoRow[];
  onCancel: () => void;
  onConfirm: () => void;
}

/** 説明の反映前の確認（変更前 → 変更後を一覧で見せる） */
export function ApplyConfirmDialog({ open, rows, onCancel, onConfirm }: ConfirmProps) {
  const skipped = rows.filter((r) => descriptionSkipReason(r) !== null).length;
  return (
    <Dialog
      open={open}
      onClose={onCancel}
      size="lg"
      title={`説明を ${rows.length} 件更新します`}
      footer={
        <>
          <Button variant="secondary" onClick={onCancel} data-autofocus>
            キャンセル
          </Button>
          <Button onClick={onConfirm}>
            <Icon name="upload" />
            GitHub に反映する
          </Button>
        </>
      }
    >
      {skipped > 0 && (
        <Notice tone="warning" className="mb-4" title={`${skipped} 件は送信せずにスキップします`}>
          アーカイブ済み・編集権限なし・350 文字超えのリポジトリです。理由は「反映結果」に記録します。
        </Notice>
      )}
      <ol className="flex max-h-[50dvh] flex-col gap-3 overflow-y-auto">
        {rows.map((r) => {
          const reason = descriptionSkipReason(r);
          return (
            <li key={r.id} className="rounded-lg border border-line p-3">
              <p className="font-mono text-sm font-bold break-all">{r.fullName}</p>
              <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-3 text-sm">
                <dt className="text-fg-muted">変更前</dt>
                <dd className="break-words text-fg-muted">{normalizeDescription(r.original) || '（空）'}</dd>
                <dt className="font-bold">変更後</dt>
                <dd className="break-words">{normalizeDescription(r.description) || '（空にする）'}</dd>
              </dl>
              {reason && <p className="mt-1 text-sm font-bold text-warning-fg">スキップ：{reason}</p>}
            </li>
          );
        })}
      </ol>
    </Dialog>
  );
}

export function ArchiveConfirmDialog({ open, rows, onCancel, onConfirm }: ConfirmProps) {
  return (
    <Dialog
      open={open}
      onClose={onCancel}
      title={`${rows.length} 件のリポジトリをアーカイブします`}
      footer={
        <>
          <Button variant="secondary" onClick={onCancel} data-autofocus>
            キャンセル
          </Button>
          <Button onClick={onConfirm}>
            <Icon name="archive" />
            アーカイブする
          </Button>
        </>
      }
    >
      <RepoNameList rows={rows} />
      <p className="mt-4">アーカイブすると読み取り専用になります。GitHub のリポジトリの Settings からいつでも解除できます。</p>
    </Dialog>
  );
}

/** 削除は取り消せないため、件数を半角数字で入力させてから実行する（旧版と同じ確認方法） */
export function DeleteConfirmDialog({ open, rows, onCancel, onConfirm }: ConfirmProps) {
  const [typed, setTyped] = useState('');
  const matches = typed.trim() === String(rows.length);
  const close = () => {
    setTyped('');
    onCancel();
  };
  return (
    <Dialog
      open={open}
      onClose={close}
      tone="danger"
      title={`${rows.length} 件のリポジトリを完全に削除します`}
      footer={
        <>
          <Button variant="secondary" onClick={close} data-autofocus>
            キャンセル
          </Button>
          <Button
            variant="danger"
            aria-disabled={!matches}
            onClick={() => {
              if (!matches) return;
              setTyped('');
              onConfirm();
            }}
          >
            <Icon name="delete" />
            削除する
          </Button>
        </>
      }
    >
      <RepoNameList rows={rows} />
      <Notice tone="danger" className="my-4" title="削除は元に戻せません">
        コード・Issue・Pull Request・Wiki・リリースなどがすべて消えます。迷ったら、まずアーカイブを使ってください。
      </Notice>
      <TextField
        label={`確認のため、削除する件数「${rows.length}」を半角数字で入力してください`}
        inputMode="numeric"
        autoComplete="off"
        value={typed}
        onChange={(e) => setTyped(e.target.value)}
        error={typed !== '' && !matches ? '件数が一致しません' : undefined}
      />
    </Dialog>
  );
}

/** 未反映の変更がある状態で一覧を取り直すときの確認 */
export function RefetchConfirmDialog({
  open,
  pending,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  pending: number;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <Dialog
      open={open}
      onClose={onCancel}
      title="未反映の変更があります"
      footer={
        <>
          <Button variant="secondary" onClick={onCancel} data-autofocus>
            キャンセル
          </Button>
          <Button onClick={onConfirm}>取得し直す</Button>
        </>
      }
    >
      <p>{pending} 件の説明が GitHub に未反映です。取得し直すとこの変更は失われます。続けますか？</p>
    </Dialog>
  );
}
