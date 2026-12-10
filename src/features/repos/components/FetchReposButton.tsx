import { useState } from 'react';
import { Button, type ButtonProps } from '../../../components/ui/Button';
import { Icon } from '../../../components/ui/Icon';
import { isChanged } from '../model';
import { useWorkspace } from '../WorkspaceProvider';
import { RefetchConfirmDialog } from './ConfirmDialogs';

/** 「一覧を取得」ボタン。未反映の変更があれば上書き前に確認する */
export function FetchReposButton({ variant = 'secondary', size }: Pick<ButtonProps, 'variant' | 'size'>) {
  const { workspace, busy, run } = useWorkspace();
  const [confirming, setConfirming] = useState(false);
  const pending = workspace.rows.filter(isChanged).length;
  const hasRows = workspace.rows.length > 0;

  const handleClick = () => {
    if (pending > 0) setConfirming(true);
    else void run('fetch');
  };

  return (
    <>
      <Button variant={variant} size={size} onClick={handleClick} disabled={busy !== null}>
        <Icon name="refresh" />
        {hasRows ? '一覧を取得し直す' : 'リポジトリ一覧を取得'}
      </Button>
      <RefetchConfirmDialog
        open={confirming}
        pending={pending}
        onCancel={() => setConfirming(false)}
        onConfirm={() => {
          setConfirming(false);
          void run('fetch');
        }}
      />
    </>
  );
}
