/**
 * shot-round.js — v2 hands-off shot tracking
 */

const ShotRound = {
  round: null,
  holeIndex: 0,
  phase: "ready", // ready | walking | playability | green
  selectedClub: null,
  lastPosition: null,
  watchId: null,
  pendingPlayability: null, // tee | approach

  SCORING_ZONE_YDS: 100,
  WALK_THRESHOLD_YDS: 28,
  FEET20_YDS: 20 / 3,

  start(options) {
    const { holeCount, courseInfo, holes } = options;
    this.round = {
      version: 2,
      id: Date.now().toString(),
      startedAt: new Date().toISOString(),
      courseName: courseInfo?.displayName || "",
      courseId: courseInfo?.courseId || null,
      teeName: courseInfo?.teeName || "White",
      holeCount,
      holes: holes.map((h) => ({
        holeNum: h.holeNum,
        par: h.par,
        teeGps: null,
        shots: [],
        putts: null,
        pickedUp: false
      }))
    };
    this.holeIndex = 0;
    this.phase = "ready";
    this.selectedClub = null;
    SlouchStorage.save({ activeRound: this.round });
    this.beginHole();
  },

  resume(activeRound) {
    this.round = activeRound;
    const idx = activeRound.holes.findIndex((h) => h.putts == null && !h.pickedUp);
    this.holeIndex = idx >= 0 ? idx : Math.max(0, activeRound.holeCount - 1);
    this.phase = "ready";
    this.selectedClub = null;
    this.pendingPlayability = null;

    const h = this.currentHole();
    if (h?.shots?.length) {
      const last = h.shots[h.shots.length - 1];
      this.lastPosition = last.toGps || last.fromGps || h.teeGps;
    } else {
      this.lastPosition = h?.teeGps || null;
    }

    this.beginHole({ skipTeeCapture: !!h?.teeGps });
  },

  currentHole() {
    return this.round?.holes[this.holeIndex];
  },

  persist() {
    SlouchStorage.save({ activeRound: this.round });
  },

  defaultClubForHole() {
    const h = this.currentHole();
    if (!h) return "Driver";
    if (!h.shots.length && h.par !== 3) return "Driver";
    return SlouchStorage.load().lastClub || "7 Iron";
  },

  async beginHole(options = {}) {
    this.stopWatch();
    this.phase = "ready";
    this.pendingPlayability = null;
    const h = this.currentHole();
    if (!h || h.pickedUp) return;

    if (!this.selectedClub) {
      this.selectedClub = this.defaultClubForHole();
    }

    this.render();
    this.renderHoleNav();

    if (!options.skipTeeCapture && !h.teeGps) {
      try {
        SlouchApp.showToast("Locking tee GPS…");
        h.teeGps = await SlouchDistance.captureGps();
        this.lastPosition = { ...h.teeGps };
        this.persist();
        this.render();
      } catch (e) {
        SlouchApp.showToast("Allow location for yardages");
      }
    }

    this.startLiveGps();
  },

  getDistances(gps) {
    const h = this.currentHole();
    if (!h?.teeGps || !gps || !this.round.courseId) return null;
    if (!CourseMaps.hasMap(this.round.courseId)) return null;
    return SlouchDistance.computeSnapshot({
      courseId: this.round.courseId,
      holeNum: h.holeNum,
      teeName: this.round.teeName,
      teeGps: h.teeGps,
      ballGps: gps,
      pinPlacement: "center"
    });
  },

  selectClub(club) {
    if (club === "Putter") {
      this.goGreen();
      return;
    }
    this.selectedClub = club;
    SlouchStorage.save({ lastClub: club });
    this.renderClubPicker();
  },

  hit() {
    const club = this.selectedClub;
    if (!club || club === "Putter") return;

    const h = this.currentHole();
    const from = this.lastPosition || h.teeGps;
    if (!from) {
      SlouchApp.showToast("Waiting for GPS…");
      return;
    }

    const snap = this.getDistances(from);
    const centerYds = snap?.distances?.center;

    h.shots.push({
      club,
      fromGps: { ...from },
      toGps: null,
      distanceYds: null,
      playable: null,
      isTeeShot: h.shots.length === 0 && h.par !== 3,
      isApproachShot: false,
      bucket: this.bucketFor(centerYds),
      within20ydsCenter: centerYds != null ? centerYds <= 20 : null,
      within20ftPin: null,
      distToCenter: centerYds,
      distToPin: snap?.toPin
    });

    this.phase = "walking";
    this.render();
    this.startWalkWatch(from);
    this.persist();
  },

  bucketFor(centerYds) {
    if (centerYds == null) return null;
    return centerYds <= this.SCORING_ZONE_YDS ? "scoring" : "approach";
  },

  startLiveGps() {
    if (!navigator.geolocation) return;
    this.stopWatch();
    this.watchId = navigator.geolocation.watchPosition(
      (pos) => {
        if (this.phase !== "ready") return;
        this.lastPosition = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracyM: pos.coords.accuracy
        };
        this.renderDistancesOnly();
      },
      () => {},
      { enableHighAccuracy: true, maximumAge: 3000, timeout: 15000 }
    );
  },

  startWalkWatch(fromGps) {
    this.stopWatch();
    if (!navigator.geolocation) return;

    this.watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const gps = { lat: pos.coords.latitude, lng: pos.coords.longitude, accuracyM: pos.coords.accuracy };
        const d = SlouchGeo.distanceYards(fromGps.lat, fromGps.lng, gps.lat, gps.lng);
        if (d >= this.WALK_THRESHOLD_YDS) {
          this.onBallArrived(gps, fromGps);
        }
      },
      () => {},
      { enableHighAccuracy: true, maximumAge: 2000, timeout: 12000 }
    );
  },

  stopWatch() {
    if (this.watchId != null) {
      navigator.geolocation.clearWatch(this.watchId);
      this.watchId = null;
    }
  },

  onBallArrived(ballGps, fromGps) {
    this.stopWatch();
    const h = this.currentHole();
    const shot = h.shots[h.shots.length - 1];
    if (!shot || shot.toGps) return;

    shot.toGps = { ...ballGps };
    shot.distanceYds = SlouchGeo.distanceYards(fromGps.lat, fromGps.lng, ballGps.lat, ballGps.lng);

    SlouchStorage.save({
      clubShots: [
        ...SlouchStorage.load().clubShots,
        { distance: shot.distanceYds, club: shot.club, at: new Date().toISOString(), source: "round" }
      ]
    });

    const snap = this.getDistances(ballGps);
    if (snap?.distances) {
      shot.distToCenter = snap.distances.center;
      shot.distToPin = snap.toPin;
      shot.bucket = this.bucketFor(snap.distances.center);
      shot.within20ydsCenter = snap.distances.center <= 20;
      if (shot.bucket === "scoring" && snap.toPin != null) {
        shot.within20ftPin = snap.toPin <= this.FEET20_YDS;
      }
    }

    this.lastPosition = { ...ballGps };

    if (shot.isTeeShot && h.par !== 3 && shot.playable == null) {
      this.pendingPlayability = "tee";
      this.phase = "playability";
    } else {
      this.phase = "ready";
      this.startLiveGps();
    }

    this.persist();
    this.render();
  },

  setPlayable(val) {
    const h = this.currentHole();
    if (this.pendingPlayability === "tee") {
      const tee = h.shots.find((s) => s.isTeeShot);
      if (tee) tee.playable = val;
      this.pendingPlayability = null;
      this.phase = "ready";
      this.startLiveGps();
    } else if (this.pendingPlayability === "approach") {
      const approach = h.shots.filter((s) => s.isApproachShot).pop() || h.shots[h.shots.length - 1];
      if (approach) {
        approach.isApproachShot = true;
        approach.playable = val;
      }
      this.pendingPlayability = null;
      this.phase = "green";
    }
    this.persist();
    this.render();
  },

  goGreen() {
    this.stopWatch();
    const h = this.currentHole();
    const last = h.shots[h.shots.length - 1];

    if (last) {
      last.isApproachShot = true;
      const snap = this.getDistances(this.lastPosition);
      if (snap?.distances) {
        last.distToCenter = snap.distances.center;
        last.distToPin = snap.toPin;
        last.bucket = this.bucketFor(snap.distances.center);
        last.within20ydsCenter = snap.distances.center <= 20;
        if (last.bucket === "scoring" && snap.toPin != null) {
          last.within20ftPin = snap.toPin <= this.FEET20_YDS;
        }
      }

      const needsApproachPrompt = last.playable == null;
      if (needsApproachPrompt) {
        this.pendingPlayability = "approach";
        this.phase = "green";
        this.render();
        return;
      }
    }

    this.pendingPlayability = null;
    this.phase = "green";
    this.render();
  },

  finishPutts(n) {
    const h = this.currentHole();
    h.putts = n;
    this.selectedClub = null;
    this.persist();
    this.advanceHole();
  },

  setPutts(n) {
    this.finishPutts(n);
  },

  advanceHole() {
    this.stopWatch();
    if (this.holeIndex < this.round.holeCount - 1) {
      this.holeIndex++;
      this.beginHole();
    } else {
      SlouchApp.showShotResults(this.finishRound());
    }
  },

  markPickedUp() {
    this.currentHole().pickedUp = true;
    SlouchApp.showToast("Hole picked up");
    this.advanceHole();
  },

  goToHole(index) {
    if (index < 0 || index >= this.round.holeCount) return;
    this.holeIndex = index;
    this.selectedClub = null;
    const h = this.currentHole();
    if (h?.shots?.length) {
      const last = h.shots[h.shots.length - 1];
      this.lastPosition = last.toGps || last.fromGps || h.teeGps;
    } else {
      this.lastPosition = h?.teeGps || null;
    }
    this.beginHole({ skipTeeCapture: true });
  },

  finishRound() {
    this.stopWatch();
    this.round.completedAt = new Date().toISOString();
    this.round.report = ShotReport.analyze(this.round);
    const data = SlouchStorage.load();
    const rounds = [...data.rounds, this.round];
    SlouchStorage.save({ rounds, activeRound: null });
    const completed = rounds[rounds.length - 1];
    this.round = null;
    return completed;
  },

  renderDistancesOnly() {
    const h = this.currentHole();
    if (!h) return;
    const gps = this.lastPosition || h.teeGps;
    const snap = gps ? this.getDistances(gps) : null;

    const hero = document.getElementById("v2-hero-yards");
    if (hero) {
      hero.textContent = snap?.distances?.center != null ? snap.distances.center : "—";
    }

    const fmb = document.getElementById("v2-fmb");
    if (fmb && snap?.distances) {
      fmb.innerHTML = `<span>F ${snap.distances.front}</span><span>C ${snap.distances.center}</span><span>B ${snap.distances.back}</span>`;
      fmb.classList.remove("hidden");
    }

    const pinEl = document.getElementById("v2-to-pin");
    if (pinEl) {
      pinEl.textContent = snap?.toPin != null ? `${snap.toPin} yds to pin` : "";
    }
  },

  render() {
    const h = this.currentHole();
    if (!h) return;

    document.getElementById("round-course-label").textContent =
      (this.round.courseName || "Round") + (this.round.teeName ? ` · ${this.round.teeName}` : "");
    document.getElementById("round-hole-label").textContent = `Hole ${h.holeNum} · Par ${h.par}`;

    document.getElementById("v2-status").textContent = this.statusText();
    document.getElementById("v2-par-hint").textContent =
      h.par === 3 ? "Par 3 — tee playability skipped" : "";

    this.renderDistancesOnly();

    const lastShot = h.shots[h.shots.length - 1];
    const carryEl = document.getElementById("v2-last-carry");
    if (carryEl) {
      if (lastShot?.distanceYds && this.phase === "ready") {
        carryEl.textContent = `Last shot: ${lastShot.distanceYds} yds (${lastShot.club})`;
        carryEl.classList.remove("hidden");
      } else {
        carryEl.classList.add("hidden");
      }
    }

    document.getElementById("v2-phase-ready")?.classList.toggle("hidden", this.phase !== "ready");
    document.getElementById("v2-phase-walking")?.classList.toggle("hidden", this.phase !== "walking");
    document.getElementById("v2-phase-playability")?.classList.toggle("hidden", this.phase !== "playability");
    document.getElementById("v2-phase-green")?.classList.toggle("hidden", this.phase !== "green");

    const plabel = document.getElementById("v2-playability-label");
    if (plabel) {
      plabel.textContent =
        this.pendingPlayability === "tee" ? "Tee shot — playable next shot?" : "Approach — playable?";
    }

    const showGreenPutts = this.phase === "green" && this.pendingPlayability !== "approach";
    document.getElementById("v2-putt-buttons")?.classList.toggle("hidden", !showGreenPutts);
    document.getElementById("v2-approach-play-row")?.classList.toggle("hidden", this.pendingPlayability !== "approach");

    const hitBtn = document.getElementById("btn-v2-hit");
    if (hitBtn) {
      hitBtn.disabled = !this.selectedClub || this.selectedClub === "Putter";
    }

    this.renderClubPicker();
    this.renderHoleNav();
  },

  statusText() {
    switch (this.phase) {
      case "walking":
        return "Walk to your ball — detecting automatically…";
      case "playability":
        return "Quick tap — playable?";
      case "green":
        return this.pendingPlayability === "approach" ? "Last shot playable?" : "How many putts?";
      default:
        return "Select club · tap Hit (or Putt on green)";
    }
  },

  renderClubPicker() {
    const el = document.getElementById("v2-club-picker");
    if (!el) return;
    const clubs = [...SLOUCH_DATA.clubs, "Putter"];
    el.innerHTML = clubs
      .map((c) => {
        const label = c === "Putter" ? "⛳ Putt" : c.replace(" ", "");
        const cls = [
          "club-chip",
          c === this.selectedClub ? "club-chip--active" : "",
          c === "Putter" ? "club-chip--putter" : ""
        ]
          .filter(Boolean)
          .join(" ");
        return `<button type="button" class="${cls}" data-club="${c}">${label}</button>`;
      })
      .join("");
  },

  renderHoleNav() {
    const nav = document.getElementById("hole-nav");
    if (!nav || !this.round) return;
    nav.innerHTML = this.round.holes
      .map((hole, i) => {
        const done = hole.putts != null || hole.pickedUp;
        const active = i === this.holeIndex ? " hole-pill--active" : "";
        const cls = done ? "good" : "partial";
        return `<button type="button" class="hole-pill hole-pill--${cls}${active}" data-hole-jump="${i}">${hole.holeNum}</button>`;
      })
      .join("");
  }
};

window.ShotRound = ShotRound;
