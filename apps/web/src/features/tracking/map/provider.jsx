import { LeafletTrackingMap } from './LeafletTrackingMap';

export const MAP_PROVIDER = 'leaflet-openstreetmap';

// Leaflet and OpenStreetMap are the current provider.
// A Google Maps or Mapbox provider can replace this export later.
export function TrackingMap(props) {
  return <LeafletTrackingMap {...props} />;
}
