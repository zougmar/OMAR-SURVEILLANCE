import { resolveErrorMessage } from '@omar/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { Dialog } from '../../components/ui/Dialog';
import { useI18n } from '../../context/I18nContext';
import { useToast } from '../../context/ToastContext';
import { readImageFile } from '../../lib/imageFile';
import { api } from '../../services/api';
import { projectsApi, tasksApi } from '../../services/resources';

function StoredImage({ path }) {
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
  if (!src) return null;
  return <img src={src} alt="" className="h-24 w-24 rounded-xl object-cover" />;
}

export function PhotoButton({ projectId, taskId }) {
  const { t } = useI18n();
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const fileInput = useRef(null);
  const [open, setOpen] = useState(false);
  const target = taskId ? 'task' : 'project';
  const id = taskId || projectId;
  const photos = useQuery({
    queryKey: ['photos', target, id],
    queryFn: () => (taskId ? tasksApi.photos(taskId) : projectsApi.photos(projectId)),
    enabled: open && Boolean(id),
  });
  const upload = useMutation({
    mutationFn: (file) => (taskId ? tasksApi.addPhoto(taskId, file) : projectsApi.addPhoto(projectId, file)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['photos', target, id] });
      notify(t('tasks.workUpdateSaved'), 'success');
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
        {t('tasks.addPhoto')}
      </button>
      <Dialog open={open} title={t('tasks.addPhoto')} onClose={() => setOpen(false)}>
        <button
          type="button"
          className="rounded-xl bg-electric px-3 py-2 text-sm font-semibold text-white disabled:opacity-60"
          disabled={upload.isPending}
          onClick={() => fileInput.current?.click()}
        >
          {upload.isPending ? t('common.loading') : t('tasks.addPhoto')}
        </button>
        <input
          ref={fileInput}
          type="file"
          accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
          className="hidden"
          onChange={async (event) => {
            const next = event.target.files?.[0];
            if (!next) return;
            const image = await readImageFile(next);
            event.target.value = '';
            if (!image?.file) {
              notify(t(image?.error === 'size' ? 'errors.FILE_TOO_LARGE' : 'errors.INVALID_FILE_TYPE'), 'danger');
              return;
            }
            upload.mutate(image.file);
          }}
        />
        <div className="mt-4 flex flex-wrap gap-3">
          {(photos.data || []).filter((item) => item.image?.url).map((item) => (
            <StoredImage key={item.id} path={item.image.url} />
          ))}
        </div>
        {(photos.data || []).length === 0 && !photos.isLoading ? <p className="mt-3 text-sm text-muted">{t('discussion.noPhotos')}</p> : null}
      </Dialog>
    </>
  );
}
