import { formatPersonName, resolveErrorMessage } from '@omar/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Dialog } from '../../components/ui/Dialog';
import { useI18n } from '../../context/I18nContext';
import { useToast } from '../../context/ToastContext';
import { formatTime } from '../../lib/format';
import { projectsApi, tasksApi } from '../../services/resources';

export function DiscussionButton({ projectId, taskId }) {
  const { t, language } = useI18n();
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const target = taskId ? 'task' : 'project';
  const id = taskId || projectId;
  const messages = useQuery({
    queryKey: ['discussion', target, id],
    queryFn: () => (taskId ? tasksApi.messages(taskId) : projectsApi.messages(projectId)),
    enabled: open && Boolean(id),
  });
  const send = useMutation({
    mutationFn: (body) => (taskId ? tasksApi.addMessage(taskId, body) : projectsApi.addMessage(projectId, body)),
    onSuccess: () => {
      setText('');
      queryClient.invalidateQueries({ queryKey: ['discussion', target, id] });
      notify(t('discussion.sent'), 'success');
    },
    onError: (error) => notify(resolveErrorMessage(error, t), 'danger'),
  });

  return (
    <>
      <button
        type="button"
        className="rounded-lg bg-canvas px-2 py-1 text-xs font-semibold text-electric"
        onClick={(event) => {
          event.stopPropagation();
          setOpen(true);
        }}
      >
        {t('discussion.open')}
      </button>
      <Dialog open={open} title={t('discussion.title')} description={t(taskId ? 'discussion.taskHelp' : 'discussion.projectHelp')} onClose={() => setOpen(false)}>
        {messages.isLoading ? <p className="text-sm text-muted">{t('common.loading')}</p> : null}
        {(messages.data || []).length === 0 && !messages.isLoading ? <p className="text-sm text-muted">{t('discussion.empty')}</p> : (
          <ul className="max-h-64 space-y-3 overflow-y-auto">
            {(messages.data || []).map((message) => (
              <li key={message.id} className="rounded-xl bg-canvas px-3 py-2">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-xs font-semibold text-ink">{formatPersonName(message.author) || '—'}</p>
                  <time className="text-xs text-muted" dateTime={message.createdAt}>{formatTime(message.createdAt, language)}</time>
                </div>
                <p className="mt-1 text-sm text-ink">{message.body}</p>
              </li>
            ))}
          </ul>
        )}
        <form
          className="mt-4 flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            const body = text.trim();
            if (body) send.mutate(body);
          }}
        >
          <input
            className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm"
            value={text}
            placeholder={t('discussion.placeholder')}
            onChange={(event) => setText(event.target.value)}
          />
          <button type="submit" className="rounded-xl bg-electric px-3 py-2 text-sm font-semibold text-white disabled:opacity-60" disabled={send.isPending || !text.trim()}>
            {t('discussion.send')}
          </button>
        </form>
      </Dialog>
    </>
  );
}
