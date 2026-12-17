import { parseCheckInQr, resolveErrorMessage } from '@omar/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Html5Qrcode } from 'html5-qrcode';
import { useEffect, useRef, useState } from 'react';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { useI18n } from '../../context/I18nContext';
import { TrackingMap } from '../tracking/map/provider';
import { formatTime, localDate } from '../../lib/format';
import { trackingApi } from '../../services/resources';

const STATUS_LABEL = {
  TRACKING_ACTIVE: 'tracking.liveNow',
  TRACKING_INACTIVE: 'tracking.sharingOff',
  LOCATION_PERMISSION_DENIED: 'tracking.permissionMissing',
  LOCATION_UNAVAILABLE: 'tracking.unavailable',
  LOCATION_STALE: 'tracking.metricsStale',
  CHECKED_OUT: 'tracking.metricsCheckedOut',
};

function readFix() {
  if (!navigator.geolocation) return Promise.resolve({ permission: 'unavailable', location: null });
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (position) => resolve({
        permission: 'granted',
        location: {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          ...(Number.isFinite(position.coords.accuracy) ? { accuracy: position.coords.accuracy } : {}),
        },
      }),
      (error) => resolve({ permission: error.code === 1 ? 'denied' : 'unavailable', location: null }),
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 5000 },
    );
  });
}

export function ShiftPresence() {
  const { t, language } = useI18n();
  const queryClient = useQueryClient();
  const date = localDate();
  const [scanning, setScanning] = useState(false);
  const [message, setMessage] = useState('');
  const scannerRef = useRef(null);
  const handled = useRef(false);
  const checkInRef = useRef(null);

  const status = useQuery({
    queryKey: ['tracking', 'status', date],
    queryFn: () => trackingApi.status(date),
    refetchInterval: 15_000,
  });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['tracking', 'status'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    queryClient.invalidateQueries({ queryKey: ['tracking', 'live'] });
  };

  const checkIn = useMutation({
    mutationFn: async (code) => {
      const fix = await readFix();
      return trackingApi.checkIn({
        localDate: date,
        permission: fix.permission,
        location: fix.location,
        ...(code ? { checkInCode: code } : {}),
      });
    },
    onSuccess: () => {
      setMessage('');
      refresh();
    },
    onError: (error) => setMessage(resolveErrorMessage(error, t)),
  });

  const checkOut = useMutation({
    mutationFn: () => trackingApi.checkOut({ localDate: date, permission: 'granted', location: null }),
    onSuccess: () => {
      setMessage('');
      refresh();
    },
    onError: (error) => setMessage(resolveErrorMessage(error, t)),
  });

  useEffect(() => {
    if (!status.data?.sharing || !navigator.geolocation) return undefined;
    let lastSent = 0;
    const watch = navigator.geolocation.watchPosition((position) => {
      const now = Date.now();
      if (now - lastSent < 30_000) return;
      lastSent = now;
      const speed = position.coords.speed;
      const heading = position.coords.heading;
      trackingApi.location({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        ...(Number.isFinite(position.coords.accuracy) ? { accuracy: position.coords.accuracy } : {}),
        ...(Number.isFinite(speed) && speed >= 0 ? { speed } : {}),
        ...(Number.isFinite(heading) && heading >= 0 && heading < 360 ? { heading } : {}),
        recordedAt: new Date(position.timestamp || now).toISOString(),
        source: 'foreground',
      }).then(() => queryClient.invalidateQueries({ queryKey: ['tracking', 'status'] })).catch(() => {});
    });
    return () => navigator.geolocation.clearWatch(watch);
  }, [status.data?.sharing, queryClient]);

  checkInRef.current = (code) => checkIn.mutate(code);

  useEffect(() => {
    if (!scanning) return undefined;
    handled.current = false;
    let stopped = false;
    const scanner = new Html5Qrcode('shift-qr-reader');
    scannerRef.current = scanner;
    const onScan = (value) => {
      if (handled.current || stopped) return;
      handled.current = true;
      const code = parseCheckInQr(value);
      setScanning(false);
      if (!code) {
        setMessage(t('attendance.invalidQr'));
        return;
      }
      setMessage('');
      checkInRef.current(code);
    };
    Html5Qrcode.getCameras()
      .then((cameras) => {
        const camera = cameras[cameras.length - 1] || cameras[0];
        if (!camera || stopped) throw new Error('camera');
        return scanner.start(camera.id, { fps: 8, qrbox: { width: 220, height: 220 } }, onScan, () => {});
      })
      .catch(() => {
        if (!stopped) setMessage(t('attendance.cameraNeeded'));
      });
    return () => {
      stopped = true;
      scanner.stop().then(() => scanner.clear()).catch(() => {});
    };
  }, [scanning, t]);

  const record = status.data;
  const site = record?.attendance?.site;
  const point = record?.lastLocation;
  const located = Number.isFinite(point?.latitude) && Number.isFinite(point?.longitude);
  const self = located ? [{
    id: 'self',
    name: t('attendance.title'),
    displayedStatus: record.displayedStatus,
    live: record.live,
    lastLocation: point,
  }] : [];
  const attendanceLabel = record?.attendanceStatus === 'checked_in'
    ? t('attendance.statusCheckedIn')
    : record?.attendanceStatus === 'checked_out'
      ? t('attendance.statusCheckedOut')
      : t('attendance.statusNone');

  return (
    <section className="rounded-2xl bg-white p-4 shadow-card sm:p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h2 className="text-base font-semibold text-ink">{t('attendance.title')}</h2>
          <p className="mt-1 max-w-xl text-sm text-muted">{t('attendance.scanHelp')}</p>
          <p className="mt-3 text-sm font-semibold text-ink">{attendanceLabel}</p>
          <p className="text-sm text-muted">{t('attendance.site')}: {site ? `${site.projectCode} · ${site.title}` : '—'}</p>
          <p className="text-sm text-muted">{t(STATUS_LABEL[record?.displayedStatus] || 'tracking.unavailable')}</p>
          <p className="text-sm text-muted">{t('tracking.lastUpdate')}: {formatTime(point?.recordedAt, language)}</p>
          {record?.sharing ? <p className="mt-2 text-sm font-semibold text-success">{t('tracking.sharingOn')}</p> : <p className="mt-2 text-sm text-muted">{t('attendance.locationExplanation')}</p>}
        </div>
        <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap">
          <Button className="w-full sm:w-auto" busy={checkIn.isPending} onClick={() => { setMessage(''); setScanning(true); }}>{t('attendance.scanQr')}</Button>
          <Button className="w-full sm:w-auto" tone="secondary" busy={checkIn.isPending} onClick={() => checkIn.mutate(undefined)}>{t('attendance.checkIn')}</Button>
          <Button className="w-full sm:w-auto" tone="secondary" busy={checkOut.isPending} onClick={() => checkOut.mutate()} disabled={record?.attendanceStatus !== 'checked_in'}>{t('attendance.checkOut')}</Button>
        </div>
      </div>
      {message ? <p className="mt-3 text-sm text-danger">{message}</p> : null}
      <div className="relative z-0 mt-4 h-72 overflow-hidden rounded-2xl bg-canvas">
        {located ? (
          <TrackingMap
            employees={self}
            selectedId="self"
            onSelect={() => {}}
            frameToken={1}
            statusLabel={(value) => t(STATUS_LABEL[value] || 'tracking.unavailable')}
            liveLabel={t('tracking.liveNow')}
            staleLabel={t('tracking.notLive')}
          />
        ) : (
          <div className="grid h-full place-items-center px-6 text-center text-sm text-muted">{t('tracking.noFix')}</div>
        )}
      </div>
      <Dialog open={scanning} title={t('attendance.scanQr')} description={t('attendance.scanHelp')} onClose={() => setScanning(false)}>
        <div id="shift-qr-reader" className="overflow-hidden rounded-xl" />
      </Dialog>
    </section>
  );
}
