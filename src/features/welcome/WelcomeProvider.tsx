import { createContext, use, useCallback, useState, type ReactNode } from 'react';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { Checkbox } from '../../components/ui/Field';
import { Icon } from '../../components/ui/Icon';
import { Notice } from '../../components/ui/Notice';
import { isWelcomeDismissed, setWelcomeDismissed } from './welcomeStore';

const WelcomeContext = createContext<(() => void) | null>(null);

/** 初回起動時の案内（ツールの説明と免責事項）。「使い方」画面からいつでも開き直せる */
export function WelcomeProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(() => !isWelcomeDismissed());
  const [dontShowAgain, setDontShowAgain] = useState(isWelcomeDismissed);

  const show = useCallback(() => {
    setDontShowAgain(isWelcomeDismissed());
    setOpen(true);
  }, []);

  const close = () => {
    setWelcomeDismissed(dontShowAgain);
    setOpen(false);
  };

  return (
    <WelcomeContext value={show}>
      {children}
      <Dialog
        open={open}
        onClose={close}
        size="lg"
        title="GitHub リポジトリ管理へようこそ"
        footer={
          <div className="flex w-full flex-wrap items-center justify-between gap-3">
            <Checkbox label="次回から表示しない" checked={dontShowAgain} onChange={(e) => setDontShowAgain(e.target.checked)} />
            <Button onClick={close} data-autofocus>
              内容を確認して始める
            </Button>
          </div>
        }
      >
        <div className="flex flex-col gap-5">
          <p>
            GitHub
            のリポジトリの説明（Description）をまとめて書き換えたり、不要なリポジトリをまとめてアーカイブ・削除したりするためのツールです。
          </p>

          <section aria-labelledby="welcome-features">
            <h3 id="welcome-features" className="mb-2 font-bold">
              できること
            </h3>
            <ul className="flex flex-col gap-1.5">
              {[
                'リポジトリ一覧を取得し、表の中で説明を書き換えて、まとめて GitHub に反映する',
                'チェックしたリポジトリを、まとめてアーカイブ・削除する',
                'JSON・CSV でバックアップ・復元する',
              ].map((t) => (
                <li key={t} className="flex gap-2">
                  <Icon name="check" className="mt-1 size-4 text-success-fg" />
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="welcome-data">
            <h3 id="welcome-data" className="mb-2 font-bold">
              データの扱い
            </h3>
            <p className="text-sm">
              一覧や設定はこのブラウザの中にだけ保存し、サーバーには送りません（GitHub API
              との通信を除く）。ブラウザのサイトデータを削除すると作業データも消えます。 使い始めるには「設定」で GitHub の Personal Access
              Token を登録してください。
            </p>
          </section>

          <Notice tone="warning" title="免責事項">
            <p>
              本ツールは MIT License のもと、現状のまま無保証で提供しています。本ツールの不具合や操作によって、GitHub
              上のリポジトリやブラウザに保存したデータの消失・破損などの損害が生じても、crossroads inc. は一切の責任を負いません。
            </p>
            <p className="mt-2">
              リポジトリの削除は元に戻せません。大切なデータは事前にバックアップを取り、内容を確認してからご利用ください。
            </p>
          </Notice>
        </div>
      </Dialog>
    </WelcomeContext>
  );
}

/** 案内ダイアログを開く関数 */
export function useShowWelcome(): () => void {
  const ctx = use(WelcomeContext);
  if (!ctx) throw new Error('useShowWelcome は WelcomeProvider の内側で使ってください');
  return ctx;
}
