/**
 * distance.js — Phase A: green F/M/B + pin distance engine
 */

const SlouchDistance = {
  PIN_PROMPT_YARDS: 100,
  EARLY_PIN_YARDS: 150,

  /**
   * Green GPS points from calibrated tee GPS + hole schematic.
   * Tee GPS = where player tapped "Start from tee box".
   */
  greenPointsFromTee(teeGps, courseId, holeNum, teeName) {
    const hole = CourseMaps.getHole(courseId, holeNum);
    if (!hole || !teeGps?.lat) return null;

    const yardage = CourseMaps.holeYardage(courseId, holeNum, teeName);
    if (!yardage) return null;

    const depth = hole.greenDepthYds || 30;
    const half = depth / 2;
    const bearing = hole.bearingDeg;

    const center = SlouchGeo.destinationPoint(teeGps.lat, teeGps.lng, bearing, yardage);
    const front = SlouchGeo.destinationPoint(center.lat, center.lng, (bearing + 180) % 360, half);
    const back = SlouchGeo.destinationPoint(center.lat, center.lng, bearing, half);

    return {
      front,
      center,
      back,
      bearingDeg: bearing,
      holeYardage: yardage,
      greenDepthYds: depth
    };
  },

  /** Yards from ball GPS to each green reference point */
  distancesToGreen(ballGps, greenPoints) {
    if (!ballGps?.lat || !greenPoints) return null;
    const { lat, lng } = ballGps;
    const front = SlouchGeo.distanceYards(lat, lng, greenPoints.front.lat, greenPoints.front.lng);
    const center = SlouchGeo.distanceYards(lat, lng, greenPoints.center.lat, greenPoints.center.lng);
    const back = SlouchGeo.distanceYards(lat, lng, greenPoints.back.lat, greenPoints.back.lng);
    return { front, center, back };
  },

  pinDistance(distances, pinPlacement) {
    if (!distances) return null;
    const pin = SlouchGeo.normalizePin(pinPlacement);
    return SlouchGeo.pinDistanceYards(distances.front, distances.center, distances.back, pin);
  },

  shouldPromptPin(centerYards) {
    return centerYards != null && centerYards <= this.PIN_PROMPT_YARDS;
  },

  shouldShowEarlyPinButton(centerYards) {
    return centerYards != null && centerYards <= this.EARLY_PIN_YARDS;
  },

  /**
   * Full distance snapshot for UI / shot logging.
   * manualPinYds overrides computed pin distance when rangefinder entered.
   */
  computeSnapshot({
    courseId,
    holeNum,
    teeName,
    teeGps,
    ballGps,
    pinPlacement = "center",
    manualPinYds = null
  }) {
    const greenPoints = this.greenPointsFromTee(teeGps, courseId, holeNum, teeName);
    const distances = ballGps ? this.distancesToGreen(ballGps, greenPoints) : null;
    const pin = SlouchGeo.normalizePin(pinPlacement);
    const toPin =
      manualPinYds != null && manualPinYds !== ""
        ? Number(manualPinYds)
        : distances
          ? this.pinDistance(distances, pin)
          : null;

    return {
      greenPoints,
      distances,
      pinPlacement: pin,
      toPin,
      manualOverride: manualPinYds != null && manualPinYds !== "",
      promptPin: distances ? this.shouldPromptPin(distances.center) : false,
      showEarlyPin: distances ? this.shouldShowEarlyPinButton(distances.center) : false,
      source: manualPinYds != null && manualPinYds !== "" ? "manual" : "gps"
    };
  },

  /** Current phone GPS (Promise) — requires HTTPS + user permission */
  captureGps() {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error("Geolocation not supported"));
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) =>
          resolve({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            accuracyM: pos.coords.accuracy
          }),
        (err) => reject(err),
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
      );
    });
  },

  /** Schematic 0–1 position of ball along tee→green line (for Phase C preview) */
  ballProgress(ballGps, teeGps, greenCenter) {
    if (!ballGps || !teeGps || !greenCenter) return 0.5;
    const total = SlouchGeo.distanceYards(teeGps.lat, teeGps.lng, greenCenter.lat, greenCenter.lng);
    const fromTee = SlouchGeo.distanceYards(teeGps.lat, teeGps.lng, ballGps.lat, ballGps.lng);
    if (!total) return 0;
    return Math.max(0, Math.min(1, fromTee / total));
  }
};
