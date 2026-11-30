const R = 6371.0088;
const rad = (d: number) => (d * Math.PI) / 180;

/** Great-circle distance in km. */
export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function antipode(p: { lat: number; lng: number }): { lat: number; lng: number } {
  return { lat: -p.lat, lng: p.lng > 0 ? p.lng - 180 : p.lng + 180 };
}

export const fmtKm = (km: number) => `${Math.round(km).toLocaleString("en-US")} km`;

export function fmtCoord(p: { lat: number; lng: number }): string {
  const la = `${Math.abs(p.lat).toFixed(1)}°${p.lat >= 0 ? "N" : "S"}`;
  const lo = `${Math.abs(p.lng).toFixed(1)}°${p.lng >= 0 ? "E" : "W"}`;
  return `${la}, ${lo}`;
}
