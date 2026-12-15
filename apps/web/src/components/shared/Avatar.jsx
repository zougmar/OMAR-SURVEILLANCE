import { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { cn } from '../../lib/cn';

export function Avatar({ name, image, className }) {
  const [src, setSrc] = useState(null);
  const initial = (name || 'O').trim().slice(0, 1).toUpperCase();

  useEffect(() => {
    if (!image) {
      setSrc(null);
      return undefined;
    }
    let active = true;
    let url = '';
    api.get(image, { responseType: 'blob' })
      .then((response) => {
        if (!active) return;
        url = URL.createObjectURL(response.data);
        setSrc(url);
      })
      .catch(() => {
        if (active) setSrc(null);
      });
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [image]);

  return (
    <span className={cn('grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-full bg-navy text-sm font-semibold text-white', className)}>
      {src ? <img src={src} alt="" className="h-full w-full object-cover" /> : initial}
    </span>
  );
}
