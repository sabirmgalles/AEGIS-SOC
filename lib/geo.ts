/**
 * Approximate country centroids (ISO 3166-1 alpha-2 -> lat/lng) for plotting
 * attack origin/destination on the threat map when only a country code is
 * known (e.g. from a GeoIP lookup upstream). This is a deliberately small,
 * extensible starter set — extend with a full ISO-3166 dataset as needed.
 *
 * NOTE: this is centroid-level precision, not per-IP geolocation. Wire a
 * real GeoIP provider (MaxMind, ip-api, ipinfo) in the ingestion pipeline
 * for actual per-event coordinates; this table is the fallback/display layer.
 */
export const COUNTRY_CENTROIDS: Record<string, { lat: number; lng: number; name: string }> = {
  TN: { lat: 33.8869, lng: 9.5375, name: "Tunisia" },
  DE: { lat: 51.1657, lng: 10.4515, name: "Germany" },
  US: { lat: 37.0902, lng: -95.7129, name: "United States" },
  CN: { lat: 35.8617, lng: 104.1954, name: "China" },
  RU: { lat: 61.524, lng: 105.3188, name: "Russia" },
  FR: { lat: 46.2276, lng: 2.2137, name: "France" },
  GB: { lat: 55.3781, lng: -3.436, name: "United Kingdom" },
  BR: { lat: -14.235, lng: -51.9253, name: "Brazil" },
  IN: { lat: 20.5937, lng: 78.9629, name: "India" },
  NL: { lat: 52.1326, lng: 5.2913, name: "Netherlands" },
  KR: { lat: 35.9078, lng: 127.7669, name: "South Korea" },
  IR: { lat: 32.4279, lng: 53.688, name: "Iran" },
  UA: { lat: 48.3794, lng: 31.1656, name: "Ukraine" },
  VN: { lat: 14.0583, lng: 108.2772, name: "Vietnam" },
  UNKNOWN: { lat: 0, lng: 0, name: "Unknown" },
};

export function centroidForCountry(code?: string | null) {
  if (!code) return COUNTRY_CENTROIDS.UNKNOWN;
  return COUNTRY_CENTROIDS[code.toUpperCase()] ?? COUNTRY_CENTROIDS.UNKNOWN;
}
