/**
 * geo.js — GPS math: haversine, bearings, pin distance formula
 */

const SlouchGeo = {
  METERS_TO_YARDS: 1.09361,
  EARTH_RADIUS_M: 6371000,

  toRad(deg) {
    return (deg * Math.PI) / 180;
  },

  toDeg(rad) {
    return (rad * 180) / Math.PI;
  },

  /** Great-circle distance in yards */
  distanceYards(lat1, lng1, lat2, lng2) {
    const m = this.haversineMeters(lat1, lng1, lat2, lng2);
    return Math.round(m * this.METERS_TO_YARDS);
  },

  haversineMeters(lat1, lng1, lat2, lng2) {
    const φ1 = this.toRad(lat1);
    const φ2 = this.toRad(lat2);
    const Δφ = this.toRad(lat2 - lat1);
    const Δλ = this.toRad(lng2 - lng1);
    const a =
      Math.sin(Δφ / 2) ** 2 + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) ** 2;
    return 2 * this.EARTH_RADIUS_M * Math.asin(Math.sqrt(a));
  },

  /** Point reached from start, bearing (°), distance (yards) */
  destinationPoint(lat, lng, bearingDeg, distanceYards) {
    const δ = (distanceYards / this.METERS_TO_YARDS) / this.EARTH_RADIUS_M;
    const θ = this.toRad(bearingDeg);
    const φ1 = this.toRad(lat);
    const λ1 = this.toRad(lng);

    const φ2 = Math.asin(
      Math.sin(φ1) * Math.cos(δ) + Math.cos(φ1) * Math.sin(δ) * Math.cos(θ)
    );
    const λ2 =
      λ1 +
      Math.atan2(
        Math.sin(θ) * Math.sin(δ) * Math.cos(φ1),
        Math.cos(δ) - Math.sin(φ1) * Math.sin(φ2)
      );

    return { lat: this.toDeg(φ2), lng: this.toDeg(λ2) };
  },

  /**
   * Amateur pin distance from F/M/B yardages (always round half-gap up).
   * pin: "front" | "center" | "back"
   */
  pinDistanceYards(front, center, back, pin = "center") {
    if (pin === "front") {
      return center - Math.ceil(Math.max(0, center - front) / 2);
    }
    if (pin === "back") {
      return center + Math.ceil(Math.max(0, back - center) / 2);
    }
    return center;
  },

  /** Normalize pin id */
  normalizePin(pin) {
    if (pin === "front" || pin === "back" || pin === "center") return pin;
    return "center";
  }
};
