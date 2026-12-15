import { useEffect, useRef } from 'react';
import { CircleMarker, MapContainer, Popup, TileLayer, Tooltip, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

const COLORS = {
  TRACKING_ACTIVE: '#16A34A',
  LOCATION_STALE: '#F59E0B',
  CHECKED_OUT: '#64748B',
  LOCATION_PERMISSION_DENIED: '#DC2626',
  LOCATION_UNAVAILABLE: '#2563EB',
  TRACKING_INACTIVE: '#94A3B8',
};

function FlyTo({ position }) {
  const map = useMap();
  const positionRef = useRef(position);
  positionRef.current = position;
  const key = position ? `${position[0]},${position[1]}` : '';
  useEffect(() => {
    const next = positionRef.current;
    if (!next) return;
    map.flyTo(next, Math.max(map.getZoom(), 15), { duration: 0.5 });
  }, [map, key]);
  return null;
}

function FrameAll({ token, points }) {
  const map = useMap();
  const pointsRef = useRef(points);
  pointsRef.current = points;
  const signature = points.map((point) => point.join(',')).join('|');
  useEffect(() => {
    const current = pointsRef.current;
    if (!token || current.length === 0) return;
    if (current.length === 1) map.setView(current[0], 15);
    else map.fitBounds(current, { padding: [40, 40] });
  }, [token, map, signature]);
  return null;
}

export function LeafletTrackingMap({ employees, selectedId, onSelect, frameToken, statusLabel, liveLabel, staleLabel }) {
  const located = employees.filter((employee) => Number.isFinite(employee.lastLocation?.latitude) && Number.isFinite(employee.lastLocation?.longitude));
  const selected = located.find((employee) => employee.id === selectedId);
  const points = located.map((employee) => [employee.lastLocation.latitude, employee.lastLocation.longitude]);

  return (
    <MapContainer center={[20, 0]} zoom={2} scrollWheelZoom className="h-full w-full">
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <FlyTo position={selected ? [selected.lastLocation.latitude, selected.lastLocation.longitude] : null} />
      <FrameAll token={frameToken} points={points} />
      {located.map((employee) => {
        const color = COLORS[employee.displayedStatus] || COLORS.TRACKING_INACTIVE;
        return (
          <CircleMarker
            key={employee.id}
            center={[employee.lastLocation.latitude, employee.lastLocation.longitude]}
            radius={employee.id === selectedId ? 12 : 9}
            pathOptions={{ color, fillColor: color, fillOpacity: employee.live ? 0.95 : 0.55, weight: 2 }}
            eventHandlers={{ click: () => onSelect(employee.id) }}
          >
            {employee.id === selectedId ? <Tooltip permanent direction="top">{employee.name}</Tooltip> : null}
            <Popup>
              <strong>{employee.name}</strong>
              <br />
              {statusLabel(employee.displayedStatus)}
              <br />
              {employee.live ? liveLabel : staleLabel}
            </Popup>
          </CircleMarker>
        );
      })}
    </MapContainer>
  );
}
