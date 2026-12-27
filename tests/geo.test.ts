import { describe, it, expect } from "vitest";
import { centroidForCountry, COUNTRY_CENTROIDS } from "../lib/geo";

describe("geo centroid lookup", () => {
  it("returns known country coordinates", () => {
    expect(centroidForCountry("DE")).toEqual(COUNTRY_CENTROIDS.DE);
    expect(centroidForCountry("tn")).toEqual(COUNTRY_CENTROIDS.TN); // case-insensitive
  });

  it("falls back to UNKNOWN for missing/unrecognized codes", () => {
    expect(centroidForCountry(undefined)).toEqual(COUNTRY_CENTROIDS.UNKNOWN);
    expect(centroidForCountry(null)).toEqual(COUNTRY_CENTROIDS.UNKNOWN);
    expect(centroidForCountry("ZZ")).toEqual(COUNTRY_CENTROIDS.UNKNOWN);
  });
});
