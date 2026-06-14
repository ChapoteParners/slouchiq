/**
 * scoring.js — ✓/✗ rules and round stat calculations
 */

const SlouchScoring = {
  emptyHole(holeNum) {
    return {
      holeNum,
      par: 4,
      pickedUp: false,
      teeDistance: null,
      teePlayability: null,
      teeDistanceReason: null,
      teePlayabilityReason: null,
      approach: null,
      approachReason: null,
      wedges: [],
      putting: {
        total: 2,
        threePutt: false,
        makes36: { made: 0, attempts: 0 },
        makes610: { made: 0, attempts: 0 }
      }
    };
  },

  /** Par 3: tee section N/A — approach only when applicable */
  isTeeApplicable(par) {
    return par !== 3;
  },

  /** Check if entered distance qualifies as ✓ vs club range */
  isDistanceInRange(actualYards, range) {
    if (!range || actualYards == null) return null;
    const lossThreshold = 1 - SLOUCH_DATA.distanceLossPct;
    const minAcceptable = range.min * lossThreshold;
    return actualYards >= minAcceptable && actualYards <= range.max * 1.05;
  },

  /** Red events for post-round review — tee / approach / wedge only (not putting) */
  getRedEvents(hole, holeIndex) {
    const events = [];
    const label = (t) => `Hole ${holeIndex + 1} — ${t}`;
    const reasonLabel = (area, reasonId) => {
      if (!reasonId) return "";
      const list = SLOUCH_DATA.redReasons[area] || [];
      const r = list.find((x) => x.id === reasonId);
      return r ? ` — ${r.label}` : "";
    };

    if (hole.teeDistance === false) {
      events.push({
        id: `${holeIndex}-td`,
        holeIndex,
        area: "teeDistance",
        label: label("Tee distance") + reasonLabel("teeDistance", hole.teeDistanceReason)
      });
    }
    if (hole.teePlayability === false) {
      events.push({
        id: `${holeIndex}-tp`,
        holeIndex,
        area: "teePlayability",
        label: label("Tee playability") + reasonLabel("teePlayability", hole.teePlayabilityReason)
      });
    }
    if (hole.approach === false) {
      events.push({
        id: `${holeIndex}-ap`,
        holeIndex,
        area: "approach",
        label: label("Approach") + reasonLabel("approach", hole.approachReason)
      });
    }
    hole.wedges.forEach((w, wi) => {
      if (w.success === false) {
        events.push({
          id: `${holeIndex}-w${wi}`,
          holeIndex,
          area: "wedge",
          label: label(`Wedge ${wi + 1}`) + reasonLabel("wedge", w.reason)
        });
      }
    });

    return events;
  },

  /** Hole status for navigator: complete | partial | empty | pickup */
  holeStatus(hole) {
    if (hole.pickedUp) return "pickup";
    let touched = hole.approach !== null;
    if (SlouchScoring.isTeeApplicable(hole.par)) {
      touched = touched || hole.teeDistance !== null || hole.teePlayability !== null;
    }
    if (hole.wedges.length) touched = true;
    if (hole.putting.total !== 2 || hole.putting.threePutt) touched = true;
    if (hole.putting.makes36.attempts || hole.putting.makes610.attempts) touched = true;

    if (!touched) return "empty";

    const reds =
      hole.teeDistance === false ||
      hole.teePlayability === false ||
      hole.approach === false ||
      hole.wedges.some((w) => w.success === false);

    const complete =
      hole.approach !== null &&
      (!SlouchScoring.isTeeApplicable(hole.par) || (hole.teeDistance !== null && hole.teePlayability !== null));

    if (complete && !reds) return "good";
    if (complete || touched) return reds ? "red" : "partial";
    return "partial";
  },

  /** Round-level stats for analysis */
  computeRoundStats(round) {
    const holes = round.holes.filter((h) => !h.pickedUp);
    const stats = {
      teeDistance: { pass: 0, total: 0 },
      teePlayability: { pass: 0, total: 0 },
      approach: { pass: 0, total: 0 },
      wedge: { pass: 0, total: 0 },
      putting: { threePutts: 0, holes: 0, onePutts: 0, totalPutts: 0, m36: { m: 0, a: 0 }, m610: { m: 0, a: 0 } },
      strategic: { total: 0 },
      mental: { score: round.postRound?.mentalScore ?? 3, blowUps: round.postRound?.blowUpHoles ?? 0 }
    };

    holes.forEach((h) => {
      if (SlouchScoring.isTeeApplicable(h.par)) {
        if (h.teeDistance !== null) {
          stats.teeDistance.total++;
          if (h.teeDistance) stats.teeDistance.pass++;
        }
        if (h.teePlayability !== null) {
          stats.teePlayability.total++;
          if (h.teePlayability) stats.teePlayability.pass++;
        }
      }
      if (h.approach !== null) {
        stats.approach.total++;
        if (h.approach) stats.approach.pass++;
      }
      h.wedges.forEach((w) => {
        stats.wedge.total++;
        if (w.success) stats.wedge.pass++;
      });
      stats.putting.holes++;
      stats.putting.totalPutts += h.putting.total;
      if (h.putting.total === 1) stats.putting.onePutts++;
      if (h.putting.threePutt) stats.putting.threePutts++;
      stats.putting.m36.m += h.putting.makes36.made;
      stats.putting.m36.a += h.putting.makes36.attempts;
      stats.putting.m610.m += h.putting.makes610.made;
      stats.putting.m610.a += h.putting.makes610.attempts;
    });

    const sm = round.postRound?.strategic || {};
    stats.strategic.total = Object.values(sm).reduce((a, b) => a + (b || 0), 0);

    return stats;
  },

  pct(pass, total) {
    if (!total) return null;
    return Math.round((pass / total) * 100);
  },

  /** Leak score: higher = worse (more important to fix). Returns 0–100 */
  leakScore(area, stats, round) {
    switch (area) {
      case "teeDistance": {
        const p = this.pct(stats.teeDistance.pass, stats.teeDistance.total);
        return p == null ? 0 : 100 - p;
      }
      case "teePlayability": {
        const p = this.pct(stats.teePlayability.pass, stats.teePlayability.total);
        return p == null ? 0 : 100 - p;
      }
      case "approach": {
        const p = this.pct(stats.approach.pass, stats.approach.total);
        return p == null ? 0 : 100 - p;
      }
      case "wedge": {
        const p = this.pct(stats.wedge.pass, stats.wedge.total);
        return p == null ? 0 : 100 - p;
      }
      case "putting": {
        let score = 0;
        if (stats.putting.holes) {
          score += (stats.putting.threePutts / stats.putting.holes) * 40;
        }
        if (stats.putting.m36.a > 0) {
          score += (1 - stats.putting.m36.m / stats.putting.m36.a) * 30;
        }
        if (stats.putting.m610.a > 0) {
          score += (1 - stats.putting.m610.m / stats.putting.m610.a) * 20;
        }
        return Math.min(100, Math.round(score));
      }
      case "strategic":
        return Math.min(100, stats.strategic.total * 12);
      case "mental": {
        const m = round.postRound?.mentalScore ?? 3;
        const blow = round.postRound?.blowUpHoles ?? 0;
        return Math.min(100, (6 - m) * 12 + blow * 8);
      }
      default:
        return 0;
    }
  }
};
