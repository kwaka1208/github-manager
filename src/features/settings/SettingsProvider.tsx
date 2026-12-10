import { createContext, use, useCallback, useState, type ReactNode } from 'react';
import { z } from 'zod';
import { readJson, writeJson } from '../../lib/storage/localStore';
import { clearToken, loadToken, saveToken } from './credentials';

/** localStorage に置く設定（秘密情報は含めない） */
const settingsSchema = z.object({
  /** 取得対象。空 = 自分が所有するリポジトリ / 文字列 = Organization 名（旧 GITHUB_TARGET） */
  target: z.string().catch(''),
  /** 最後に接続確認できた GitHub ユーザー（表示用） */
  login: z.string().nullable().catch(null),
});

export type Settings = z.infer<typeof settingsSchema>;

const STORAGE_NAME = 'settings';

function loadSettings(): Settings {
  const parsed = settingsSchema.safeParse(readJson(STORAGE_NAME) ?? {});
  return parsed.success ? parsed.data : { target: '', login: null };
}

interface SettingsContextValue extends Settings {
  token: string;
  rememberToken: boolean;
  updateSettings: (patch: Partial<Settings>) => void;
  setToken: (token: string, remember: boolean) => void;
  removeToken: () => void;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const [credential, setCredential] = useState(loadToken);

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      writeJson(STORAGE_NAME, next);
      return next;
    });
  }, []);

  const setToken = useCallback((token: string, remember: boolean) => {
    saveToken(token, remember);
    setCredential({ token, remember });
  }, []);

  const removeToken = useCallback(() => {
    clearToken();
    setCredential({ token: '', remember: false });
  }, []);

  return (
    <SettingsContext
      value={{
        ...settings,
        token: credential.token,
        rememberToken: credential.remember,
        updateSettings,
        setToken,
        removeToken,
      }}
    >
      {children}
    </SettingsContext>
  );
}

export function useSettings(): SettingsContextValue {
  const ctx = use(SettingsContext);
  if (!ctx) throw new Error('useSettings は SettingsProvider の内側で使ってください');
  return ctx;
}
