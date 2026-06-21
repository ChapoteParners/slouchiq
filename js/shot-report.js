/**
 * shot-report.js — v2 end-of-round report
 */

const FEET20_YARDS = 20 / 3;

const ShotReport = {
  analyze(round) {
    const holes = round.holes.filter((h) => !h.pickedUp);
    const r = {
      teeShots: { count: 0, nearAvg: 0, playable: 0, playableTotal: 0 },
      approach: { playable: 0, total: 0, within20yds: 0, within20ydsTotal: 0 },
      scoringZone: { within20ft: 0, total: 0 },
      putting: { totalPutts: 0, threePutts: 0, holes: 0 }
    };

    holes.forEach((h) => {
      if (h.putts != null) {
        r.putting.holes++;
        r.putting.totalPutts += h.putts;
        if (h.putts >= 3) r.putting.threePutts++;
      }

      const teeShot = h.shots?.find((s) => s.isTeeShot);
      if (teeShot && h.par !== 3) {
        r.teeShots.count++;
        if (teeShot.playable === true) r.teeShots.playable++;
        if (teeShot.playable != null) r.teeShots.playableTotal++;

        if (teeShot.distanceYds && teeShot.club) {
          const range = SlouchStorage.getClubRange(teeShot.club);
          if (range?.avg) {
            const loss = 1 - (SLOUCH_DATA.distanceLossPct || 0.125);
            if (teeShot.distanceYds >= range.min * loss && teeShot.distanceYds <= range.max * 1.05) {
              r.teeShots.nearAvg++;
            }
          }
        }
      }

      const approachShot = h.shots?.find((s) => s.isApproachShot);
      if (approachShot) {
        r.approach.total++;
        if (approachShot.playable === true) r.approach.playable++;
        if (approachShot.bucket === "approach" && approachShot.within20ydsCenter != null) {
          r.approach.within20ydsTotal++;
          if (approachShot.within20ydsCenter) r.approach.within20yds++;
        }
      }

      const scoringShots = (h.shots || []).filter((s) => s.bucket === "scoring" && s.isApproachShot);
      scoringShots.forEach((s) => {
        if (s.within20ftPin != null) {
          r.scoringZone.total++;
          if (s.within20ftPin) r.scoringZone.within20ft++;
        }
      });
    });

    return r;
  },

  renderHTML(stats) {
    const pct = (n, d) => (d ? Math.round((n / d) * 100) : null);
    const teePlayPct = pct(stats.teeShots.playable, stats.teeShots.playableTotal);
    const teeDistPct = pct(stats.teeShots.nearAvg, stats.teeShots.count);
    const appPlayPct = pct(stats.approach.playable, stats.approach.total);
    const app20Pct = pct(stats.approach.within20yds, stats.approach.within20ydsTotal);
    const szPct = pct(stats.scoringZone.within20ft, stats.scoringZone.total);

    return `
      <div class="card report-card">
        <h3>Tee shots <span class="muted">(Par 4 & 5 · any club)</span></h3>
        <p class="report-stat">${line("Near your average", teeDistPct, stats.teeShots.count)}</p>
        <p class="report-stat">${line("Playable next shot", teePlayPct, stats.teeShots.playableTotal)}</p>
      </div>
      <div class="card report-card">
        <h3>Approach <span class="muted">(last shot before putter · &gt;100 yds)</span></h3>
        <p class="report-stat">${line("Playable", appPlayPct, stats.approach.total)}</p>
        <p class="report-stat">${line("Within 20 yds of center", app20Pct, stats.approach.within20ydsTotal)}</p>
      </div>
      <div class="card report-card">
        <h3>Scoring zone <span class="muted">(≤100 yds · onto green)</span></h3>
        <p class="report-stat">${line("Within 20 ft of pin", szPct, stats.scoringZone.total)}</p>
      </div>
      <div class="card report-card">
        <h3>Putting</h3>
        <p class="report-stat"><strong>${stats.putting.totalPutts}</strong> total putts</p>
        <p class="report-stat"><strong>${stats.putting.threePutts}</strong> three-putt holes</p>
      </div>
      <p class="muted report-foot">Club averages improve as you log rounds (10+ for trends).</p>`;

    function line(label, p, n) {
      if (!n) return `${label}: <span class="muted">— (no data this round)</span>`;
      return `${label}: <strong>${p != null ? p + "%" : "—"}</strong> <span class="muted">(${n} shots)</span>`;
    }
  }
};
