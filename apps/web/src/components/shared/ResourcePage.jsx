import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { resolveErrorMessage } from '@omar/shared';
import { useI18n } from '../../context/I18nContext';
import { useAuth } from '../../hooks/useAuth';
import { useDebounced } from '../../hooks/useDebounced';
import { Button } from '../ui/Button';
import { DataTable } from '../ui/DataTable';
import { Dialog } from '../ui/Dialog';
import { EmptyState, ErrorState, TableSkeleton } from '../ui/Feedback';
import { PageHeader } from '../ui/PageHeader';

export function ResourcePage({
  title,
  subtitle,
  queryKey,
  fetcher,
  columns,
  emptyTitle,
  emptyDescription,
  createLabel,
  canCreate,
  renderCreate,
  renderDetails,
  dialogClassName,
}) {
  const { t } = useI18n();
  const { user } = useAuth();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const [selected, setSelected] = useState(null);
  const q = useDebounced(search);
  const query = useQuery({
    queryKey: [queryKey, user?.id, q, page],
    queryFn: () => fetcher({ q: q || undefined, page, limit: 20 }),
  });
  const rows = query.data?.items || [];
  const meta = query.data?.meta;

  return (
    <section>
      <PageHeader
        title={title}
        subtitle={subtitle}
        actions={canCreate ? <Button onClick={() => setCreating(true)}>{createLabel}</Button> : null}
      />
      <div className="rounded-2xl bg-white shadow-card">
        <div className="border-b border-slate-100 p-4">
          <label className="block text-sm">
            <span className="sr-only">{t('common.search')}</span>
            <input
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
              value={search}
              placeholder={t('common.search')}
              onChange={(event) => { setSearch(event.target.value); setPage(1); }}
            />
          </label>
        </div>
        {query.isLoading ? <TableSkeleton /> : null}
        {query.isError ? (
          <ErrorState
            title={t('common.errorTitle')}
            description={resolveErrorMessage(query.error, t)}
            onRetry={() => query.refetch()}
            retryLabel={t('common.retry')}
          />
        ) : null}
        {!query.isLoading && !query.isError && rows.length === 0 ? (
          <EmptyState
            title={q ? t('common.noResults') : emptyTitle}
            description={q ? '' : emptyDescription}
          />
        ) : null}
        {!query.isLoading && !query.isError && rows.length > 0 ? (
          <DataTable columns={columns} rows={rows} rowKey={(row) => row.id} onRow={setSelected} />
        ) : null}
        {meta?.totalPages > 1 ? (
          <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
            <span className="text-muted">{t('common.page', { page: meta.page, total: meta.totalPages })}</span>
            <div className="flex gap-2">
              <Button tone="secondary" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>{t('common.previous')}</Button>
              <Button tone="secondary" disabled={page >= meta.totalPages} onClick={() => setPage((value) => value + 1)}>{t('common.next')}</Button>
            </div>
          </div>
        ) : null}
      </div>
      {renderCreate ? renderCreate({ open: creating, onClose: () => setCreating(false) }) : null}
      <Dialog open={Boolean(selected)} title={selected ? (columns.find((column) => column.key === 'name')?.render?.(selected) || t('common.details')) : t('common.details')} onClose={() => setSelected(null)} className={dialogClassName}>
        {selected ? (
          <>
            <dl className="grid gap-3 text-sm">
              {columns.filter((column) => column.details !== false).map((column) => (
                <div key={column.key} className="grid gap-1 sm:grid-cols-3 sm:gap-3">
                  <dt className="text-muted">{column.header}</dt>
                  <dd className="min-w-0 break-words text-ink sm:col-span-2">{column.render ? column.render(selected) : selected[column.key] || '—'}</dd>
                </div>
              ))}
            </dl>
            {renderDetails ? <div className="mt-5">{renderDetails(selected)}</div> : null}
          </>
        ) : null}
      </Dialog>
    </section>
  );
}
