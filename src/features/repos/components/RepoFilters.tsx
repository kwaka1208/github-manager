import { Button } from '../../../components/ui/Button';
import { Checkbox, inputClass, SelectField } from '../../../components/ui/Field';
import { Icon } from '../../../components/ui/Icon';
import { DEFAULT_FILTER, isFilterActive, type RepoFilter } from '../filter';

interface Props {
  filter: RepoFilter;
  onChange: (next: RepoFilter) => void;
}

/** 検索・絞り込み・並び替え */
export function RepoFilters({ filter, onChange }: Props) {
  const set = <K extends keyof RepoFilter>(key: K, value: RepoFilter[K]) => onChange({ ...filter, [key]: value });

  return (
    <search className="flex flex-col gap-4" aria-label="リポジトリの絞り込み">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="repo-search" className="font-bold">
          キーワード
        </label>
        <div className="relative">
          <Icon name="search" className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-fg-muted" />
          <input
            id="repo-search"
            type="search"
            value={filter.query}
            onChange={(e) => set('query', e.target.value)}
            placeholder="リポジトリ名・説明・言語で検索（スペース区切りで AND）"
            className={`${inputClass} min-h-12 pl-10`}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        <SelectField
          label="公開範囲"
          value={filter.visibility}
          onChange={(e) => set('visibility', e.target.value as RepoFilter['visibility'])}
        >
          <option value="all">すべて</option>
          <option value="public">公開（public）</option>
          <option value="private">非公開（private）</option>
          <option value="internal">内部（internal）</option>
        </SelectField>
        <SelectField label="状態" value={filter.status} onChange={(e) => set('status', e.target.value as RepoFilter['status'])}>
          <option value="all">すべて</option>
          <option value="active">アーカイブ以外</option>
          <option value="archived">アーカイブ済み</option>
        </SelectField>
        <SelectField
          label="編集権限"
          value={filter.permission}
          onChange={(e) => set('permission', e.target.value as RepoFilter['permission'])}
        >
          <option value="all">すべて</option>
          <option value="admin">あり</option>
          <option value="readonly">なし</option>
        </SelectField>
        <SelectField label="種類" value={filter.kind} onChange={(e) => set('kind', e.target.value as RepoFilter['kind'])}>
          <option value="all">すべて</option>
          <option value="source">フォーク以外</option>
          <option value="fork">フォーク</option>
        </SelectField>
        <SelectField label="並び順" value={filter.sort} onChange={(e) => set('sort', e.target.value as RepoFilter['sort'])}>
          <option value="name-asc">名前（A→Z）</option>
          <option value="name-desc">名前（Z→A）</option>
          <option value="pushed-desc">最終プッシュ（新しい順）</option>
          <option value="pushed-asc">最終プッシュ（古い順）</option>
          <option value="stars-desc">スター（多い順）</option>
        </SelectField>
      </div>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <Checkbox label="未反映の変更のみ" checked={filter.onlyChanged} onChange={(e) => set('onlyChanged', e.target.checked)} />
        <Checkbox label="選択中のみ" checked={filter.onlySelected} onChange={(e) => set('onlySelected', e.target.checked)} />
        <Checkbox label="説明が空のみ" checked={filter.onlyNoDescription} onChange={(e) => set('onlyNoDescription', e.target.checked)} />
        {isFilterActive(filter) && (
          <Button variant="tertiary" size="sm" onClick={() => onChange({ ...DEFAULT_FILTER, sort: filter.sort })}>
            条件をクリア
          </Button>
        )}
      </div>
    </search>
  );
}
