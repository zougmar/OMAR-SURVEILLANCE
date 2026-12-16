import { formatPersonName, resolveErrorMessage } from '@omar/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ImagePlus, Send, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Avatar } from '../../components/shared/Avatar';
import { Dialog } from '../../components/ui/Dialog';
import { useI18n } from '../../context/I18nContext';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../hooks/useAuth';
import { api } from '../../services/api';
import { formatDate, formatTime } from '../../lib/format';
import { projectsApi, tasksApi } from '../../services/resources';

function ChatImage({ path }) {
  const [src, setSrc] = useState('');
  useEffect(() => {
    if (!path) return undefined;
    let active = true;
    let url = '';
    api.get(path, { responseType: 'blob' }).then((response) => {
      if (!active) return;
      url = URL.createObjectURL(response.data);
      setSrc(url);
    }).catch(() => {
      if (active) setSrc('');
    });
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [path]);
  if (!src) return <div className="h-40 w-56 animate-pulse rounded-xl bg-slate-200" />;
  return <img src={src} alt="" className="max-h-64 max-w-full rounded-xl object-cover" />;
}

function dayKey(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

export function DiscussionButton({ projectId, taskId, title }) {
  const { t, language } = useI18n();
  const { user } = useAuth();
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const scroller = useRef(null);
  const fileInput = useRef(null);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const target = taskId ? 'task' : 'project';
  const id = taskId || projectId;
  const messages = useQuery({
    queryKey: ['discussion', target, id],
    queryFn: () => (taskId ? tasksApi.messages(taskId) : projectsApi.messages(projectId)),
    enabled: open && Boolean(id),
  });
  const send = useMutation({
    mutationFn: (payload) => (taskId ? tasksApi.addMessage(taskId, payload) : projectsApi.addMessage(projectId, payload)),
    onSuccess: () => {
      setText('');
      clearFile();
      queryClient.invalidateQueries({ queryKey: ['discussion', target, id] });
    },
    onError: (error) => notify(resolveErrorMessage(error, t), 'danger'),
  });

  useEffect(() => {
    if (!open) return undefined;
    const node = scroller.current;
    if (node) node.scrollTop = node.scrollHeight;
    return undefined;
  }, [open, messages.data]);

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  function clearFile() {
    if (preview) URL.revokeObjectURL(preview);
    setPreview('');
    setFile(null);
  }

  function chooseFile(event) {
    const next = event.target.files?.[0];
    event.target.value = '';
    if (!next) return;
    const type = next.type === 'image/jpg' || next.type === 'image/pjpeg' ? 'image/jpeg' : next.type;
    const known = ['image/jpeg', 'image/png', 'image/webp'].includes(type);
    if (next.type && !known) {
      notify(t('errors.INVALID_FILE_TYPE'), 'danger');
      return;
    }
    if (next.size > 5 * 1024 * 1024) {
      notify(t('errors.FILE_TOO_LARGE'), 'danger');
      return;
    }
    if (preview) URL.revokeObjectURL(preview);
    setFile(next);
    setPreview(URL.createObjectURL(next));
  }

  const items = messages.data || [];
  const canSend = Boolean(text.trim() || file) && !send.isPending;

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
      <Dialog
        open={open}
        title={title || t('discussion.title')}
        description={t(taskId ? 'discussion.taskHelp' : 'discussion.projectHelp')}
        onClose={() => setOpen(false)}
        width="max-w-2xl"
        scroll={false}
        layer="z-[80]"
      >
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-slate-200" onClick={(event) => event.stopPropagation()}>
          <div ref={scroller} className="min-h-0 flex-1 space-y-4 overflow-y-auto bg-canvas px-4 py-4">
            {messages.isLoading ? <p className="text-sm text-muted">{t('common.loading')}</p> : null}
            {!messages.isLoading && items.length === 0 ? (
              <div className="grid h-full place-items-center px-6 text-center">
                <p className="max-w-sm text-sm text-muted">{t('discussion.empty')}</p>
              </div>
            ) : null}
            {items.map((message, index) => {
              const mine = message.author?.id && message.author.id === user?.employee?.id;
              const showDay = index === 0 || dayKey(message.createdAt) !== dayKey(items[index - 1].createdAt);
              return (
                <div key={message.id}>
                  {showDay ? (
                    <p className="mb-3 text-center text-xs font-medium text-muted">{formatDate(message.createdAt, language)}</p>
                  ) : null}
                  <div className={`flex items-end gap-2 ${mine ? 'flex-row-reverse' : ''}`}>
                    {mine ? <span className="w-8 shrink-0" /> : (
                      <Avatar name={formatPersonName(message.author)} image={message.author?.profileImage} className="h-8 w-8 text-xs" />
                    )}
                    <div className={`max-w-[75%] ${mine ? 'items-end' : 'items-start'} flex flex-col`}>
                      <p className={`mb-1 text-xs text-muted ${mine ? 'text-end' : ''}`}>
                        {mine ? t('discussion.you') : (formatPersonName(message.author) || '—')}
                        <span className="ms-2">{formatTime(message.createdAt, language)}</span>
                      </p>
                      <div className={`rounded-2xl px-3 py-2 text-sm shadow-sm ${mine ? 'rounded-ee-md bg-electric text-white' : 'rounded-es-md bg-white text-ink'}`}>
                        {message.image?.url ? <ChatImage path={message.image.url} /> : null}
                        {message.body ? <p className={message.image?.url ? 'mt-2 whitespace-pre-wrap' : 'whitespace-pre-wrap'}>{message.body}</p> : null}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          <form
            className="border-t border-slate-200 bg-white p-3"
            onSubmit={(event) => {
              event.preventDefault();
              if (!canSend) return;
              send.mutate({ body: text.trim(), file });
            }}
          >
            {preview ? (
              <div className="mb-2 flex items-center gap-2">
                <img src={preview} alt="" className="h-14 w-14 rounded-lg object-cover" />
                <button type="button" className="inline-flex items-center gap-1 text-xs font-semibold text-muted" onClick={clearFile}>
                  <X size={14} />
                  {t('discussion.removeImage')}
                </button>
              </div>
            ) : null}
            <div className="flex items-end gap-2">
              <button
                type="button"
                className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-canvas text-ink"
                title={t('discussion.attach')}
                aria-label={t('discussion.attach')}
                onClick={() => fileInput.current?.click()}
              >
                <ImagePlus size={18} />
              </button>
              <input
                ref={fileInput}
                type="file"
                accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                className="hidden"
                onChange={chooseFile}
              />
              <textarea
                rows={2}
                className="min-h-11 flex-1 resize-none rounded-xl border border-slate-200 px-3 py-2 text-sm"
                value={text}
                placeholder={t('discussion.placeholder')}
                onChange={(event) => setText(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault();
                    if (canSend) send.mutate({ body: text.trim(), file });
                  }
                }}
              />
              <button type="submit" className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-electric text-white disabled:opacity-50" disabled={!canSend} aria-label={t('discussion.send')}>
                <Send size={18} />
              </button>
            </div>
          </form>
        </div>
      </Dialog>
    </>
  );
}
