/**
 * analysis.js — Top 3 focuses, categories, coach hints, trends
 */

const SlouchAnalysis = {
  analyzeRound(round) {
    const stats = SlouchScoring.computeRoundStats(round);
    const areas = ["teeDistance", "teePlayability", "approach", "wedge", "putting", "strategic", "mental"];

    const ranked = areas
      .map((area) => ({
        area,
        leak: SlouchScoring.leakScore(area, stats, round),
        category: SLOUCH_DATA.areaCategory[area],
        label: SLOUCH_DATA.areaLabels[area]
      }))
      .filter((a) => a.leak > 0)
      .sort((a, b) => b.leak - a.leak);

    const top3 = ranked.slice(0, 3);
    const categoryTotals = { ballStriking: 0, courseManagement: 0, mentalGame: 0 };

    ranked.forEach((r) => {
      categoryTotals[r.category] = (categoryTotals[r.category] || 0) + r.leak;
    });

    const dominantCategory = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1])[0];

    return {
      stats,
      top3,
      ranked,
      categoryTotals,
      dominantCategory: dominantCategory
        ? { key: dominantCategory[0], label: SLOUCH_DATA.categories[dominantCategory[0]] }
        : null,
      summaryLine: this.buildSummaryLine(top3, dominantCategory)
    };
  },

  buildSummaryLine(top3, dominantCategory) {
    if (!top3.length) return "Solid round — keep logging to spot patterns.";
    const cat = dominantCategory ? SLOUCH_DATA.categories[dominantCategory[0]] : "Ball Striking";
    return `${cat} was your biggest opportunity today. Focus on: ${top3.map((t) => t.label).join(", ")}.`;
  },

  getCoachHint(area, categoryKey) {
    const hints = SLOUCH_DATA.coachHints;
    if (categoryKey === "ballStriking" && hints.ballStriking[area]) {
      return hints.ballStriking[area];
    }
    if (categoryKey === "courseManagement") return hints.courseManagement.default;
    if (categoryKey === "mentalGame") return hints.mentalGame.default;
    return hints.ballStriking.approach;
  },

  renderResultsHTML(analysis) {
    if (!analysis.top3.length) {
      return `<div class="card"><p class="empty-state">Log more ✓/✗ data next round for sharper focuses.</p></div>`;
    }

    return analysis.top3
      .map(
        (item, i) => `
      <div class="result-card result-card--rank-${i + 1}">
        <span class="result-rank">#${i + 1}</span>
        <div>
          <span class="tag tag--${item.category}">${SLOUCH_DATA.categories[item.category]}</span>
          <h3>${item.label}</h3>
          <p class="muted">Leak score: ${item.leak}/100 — prioritize this in practice</p>
        </div>
      </div>`
      )
      .join("");
  },

  renderCoachHTML(analysis) {
    const items = analysis.top3.map((t) => ({
      label: t.label,
      hint: this.getCoachHint(t.area, t.category)
    }));

    return `
      <h3>Coaching direction</h3>
      ${items
        .map(
          (item) => `
        <div class="coach-block">
          <strong>${item.label}</strong>
          <p class="muted">${item.hint}</p>
        </div>`
        )
        .join("")}
      <p class="summary-line">${analysis.summaryLine}</p>
    `;
  },

  /** Aggregate trends for last N completed rounds */
  computeTrends(rounds, n) {
    const slice = rounds.slice(-n);
    if (!slice.length) return null;

    const keys = ["teeDistance", "teePlayability", "approach", "wedge"];
    const agg = {};
    keys.forEach((k) => (agg[k] = { pass: 0, total: 0 }));

    let threePutts = 0;
    let puttHoles = 0;
    let strategic = 0;

    slice.forEach((r) => {
      const s = r.analysis?.stats || SlouchScoring.computeRoundStats(r);
      keys.forEach((k) => {
        agg[k].pass += s[k].pass;
        agg[k].total += s[k].total;
      });
      threePutts += s.putting.threePutts;
      puttHoles += s.putting.holes;
      strategic += s.strategic.total;
    });

    return {
      rounds: slice.length,
      teeDistance: SlouchScoring.pct(agg.teeDistance.pass, agg.teeDistance.total),
      teePlayability: SlouchScoring.pct(agg.teePlayability.pass, agg.teePlayability.total),
      approach: SlouchScoring.pct(agg.approach.pass, agg.approach.total),
      wedge: SlouchScoring.pct(agg.wedge.pass, agg.wedge.total),
      threePuttRate: puttHoles ? Math.round((threePutts / puttHoles) * 100) : null,
      strategicAvg: slice.length ? (strategic / slice.length).toFixed(1) : null
    };
  },

  renderTrendsHTML(trends5, trends10) {
    if (!trends5 && !trends10) {
      return '<p class="empty-state">No trend data yet.</p>';
    }

    const row = (label, v5, v10, suffix = "%") => {
      const fmt = (v) => (v == null ? "—" : `${v}${suffix}`);
      return `
        <div class="trend-row">
          <span>${label}</span>
          <span>Last 5: <strong>${fmt(v5)}</strong></span>
          <span>Last 10: <strong>${fmt(v10)}</strong></span>
        </div>`;
    };

    return `
      <p class="muted trend-note">All history kept — trends use your most recent rounds only.</p>
      ${row("Tee distance ✓", trends5?.teeDistance, trends10?.teeDistance)}
      ${row("Tee playable ✓", trends5?.teePlayability, trends10?.teePlayability)}
      ${row("Approach ✓", trends5?.approach, trends10?.approach)}
      ${row("Wedge ✓", trends5?.wedge, trends10?.wedge)}
      ${row("3-putt rate", trends5?.threePuttRate, trends10?.threePuttRate)}
      ${row("Strategic mistakes / round", trends5?.strategicAvg, trends10?.strategicAvg, "")}
    `;
  }
};
