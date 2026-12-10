import { Button } from '../../../components/ui/Button';
import { Dialog } from '../../../components/ui/Dialog';
import { Notice } from '../../../components/ui/Notice';
import { useWorkspace } from '../WorkspaceProvider';

/** 操作結果のダイアログ（成功件数・失敗件数・失敗の理由） */
export function ReportDialog() {
  const { report, dismissReport } = useWorkspace();
  return (
    <Dialog
      open={report !== null}
      onClose={dismissReport}
      title={report?.title ?? ''}
      footer={
        <Button onClick={dismissReport} data-autofocus>
          OK
        </Button>
      }
    >
      {report?.message && (
        <Notice tone={report.tone} role={report.tone === 'danger' ? 'alert' : 'status'}>
          <p className="text-base">{report.message}</p>
        </Notice>
      )}
      {report?.outcome && (
        <div className="flex flex-col gap-4">
          <dl className="grid grid-cols-2 gap-3">
            <div className="rounded-lg bg-success-subtle p-3">
              <dt className="text-sm font-bold text-success-fg">成功</dt>
              <dd className="text-2xl font-bold">{report.outcome.ok} 件</dd>
            </div>
            <div className={report.outcome.ng > 0 ? 'rounded-lg bg-danger-subtle p-3' : 'rounded-lg bg-surface-muted p-3'}>
              <dt className={report.outcome.ng > 0 ? 'text-sm font-bold text-danger-fg' : 'text-sm font-bold text-fg-muted'}>
                失敗・スキップ
              </dt>
              <dd className="text-2xl font-bold">{report.outcome.ng} 件</dd>
            </div>
          </dl>
          {report.outcome.failures.length > 0 && (
            <div>
              <h3 className="mb-2 font-bold">失敗・スキップの理由</h3>
              <ul className="max-h-64 overflow-y-auto rounded-lg border border-line text-sm">
                {report.outcome.failures.map((f) => (
                  <li key={f.fullName} className="border-b border-line px-3 py-2 last:border-b-0">
                    <span className="font-mono font-bold break-all">{f.fullName}</span>
                    <span className="block text-fg-muted">{f.message}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-sm text-fg-muted">同じ内容を一覧の「反映結果」列にも記録しています。</p>
            </div>
          )}
        </div>
      )}
    </Dialog>
  );
}
