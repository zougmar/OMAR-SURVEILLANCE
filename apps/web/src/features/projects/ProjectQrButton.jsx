import { useState } from 'react';
import QRCode from 'qrcode';
import { Dialog } from '../../components/ui/Dialog';
import { useI18n } from '../../context/I18nContext';
import { projectsApi } from '../../services/resources';

export function ProjectQrButton({ project }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [image, setImage] = useState('');
  const [error, setError] = useState('');

  async function openCode(event) {
    event.stopPropagation();
    setError('');
    setImage('');
    setOpen(true);
    try {
      const code = await projectsApi.checkInCode(project.id);
      setImage(await QRCode.toDataURL(code.payload, { margin: 1, width: 280 }));
    } catch {
      setError(t('common.errorTitle'));
    }
  }

  return (
    <>
      <button type="button" className="rounded-lg bg-canvas px-2 py-1 text-xs font-semibold text-electric" onClick={openCode}>
        {t('projects.qr')}
      </button>
      <Dialog open={open} title={project.title} onClose={() => setOpen(false)}>
        <p className="text-sm text-muted">{t('projects.qrHelp')}</p>
        {image ? <img src={image} alt="" className="mx-auto mt-4 h-56 w-56" /> : null}
        {error ? <p className="mt-3 text-sm text-danger">{error}</p> : null}
        <p className="mt-3 text-sm text-ink">{project.projectCode}</p>
      </Dialog>
    </>
  );
}
