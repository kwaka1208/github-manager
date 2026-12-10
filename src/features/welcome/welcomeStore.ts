import { readJson, writeJson } from '../../lib/storage/localStore';

/**
 * 「次回から表示しない」の保存。
 * 説明や免責の文言を大きく変えたときは WELCOME_VERSION を上げると、全員にもう一度表示される。
 */
export const WELCOME_VERSION = 1;
const STORAGE_NAME = 'welcome-dismissed';

export function isWelcomeDismissed(): boolean {
  return readJson(STORAGE_NAME) === WELCOME_VERSION;
}

export function setWelcomeDismissed(dismissed: boolean): void {
  writeJson(STORAGE_NAME, dismissed ? WELCOME_VERSION : null);
}
