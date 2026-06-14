/**
 * round.js — Hole-by-hole round logging
 */

const SlouchRound = {
  round: null,
  holeIndex: 0,

  start(options) {
    const { holeCount, courseInfo, holes } = options;
    this.round = {
      id: Date.now().toString(),
      startedAt: new Date().toISOString(),
      courseName: courseInfo?.displayName || "",
      courseId: courseInfo?.courseId || null,
      teeName: courseInfo?.teeName || "",
      teeId: courseInfo?.teeId || null,
      holeCount,
      holes: holes || [],
      postRound: {
        strategic: {},
        mentalScore: 3,
        blowUpHoles: 0
      },
      analysis: null
    };
    this.holeIndex = 0;
    SlouchStorage.save({ activeRound: this.round });
    this.renderHole();
    this.renderHoleNav();
    this.updateTeeHint();
  },

  resume(activeRound) {
    this.round = activeRound;
    this.holeIndex = 0;
    this.renderHole();
    this.renderHoleNav();
    this.updateTeeHint();
  },

  currentHole() {
    return this.round?.holes[this.holeIndex];
  },

  goToHole(index) {
    if (index < 0 || index >= this.round.holeCount) return;
    this.holeIndex = index;
    this.renderHole();
    this.renderHoleNav();
  },

  setPar(par) {
    const h = this.currentHole();
    h.par = par;
    if (par === 3) {
      h.teeDistance = null;
      h.teePlayability = null;
      h.teeDistanceReason = null;
      h.teePlayabilityReason = null;
    }
    this.renderHole();
    this.renderHoleNav();
    this.persist();
  },

  setField(field, value) {
    const h = this.currentHole();
    const boolVal = value === "true" || value === true;
    if (field === "teeDistance" || field === "teePlayability" || field === "approach") {
      h[field] = boolVal;
      if (boolVal) {
        if (field === "teeDistance") h.teeDistanceReason = null;
        if (field === "teePlayability") h.teePlayabilityReason = null;
        if (field === "approach") h.approachReason = null;
      }
    }
    this.syncVxButtons();
    this.renderRedReasons();
    this.renderHoleNav();
    this.persist();
  },

  setRedReason(area, reasonId, wedgeIndex) {
    const h = this.currentHole();
    if (area === "teeDistance") h.teeDistanceReason = reasonId;
    else if (area === "teePlayability") h.teePlayabilityReason = reasonId;
    else if (area === "approach") h.approachReason = reasonId;
    else if (area === "wedge" && wedgeIndex != null) {
      h.wedges[wedgeIndex].reason = reasonId;
    }
    this.renderRedReasons();
    this.persist();
  },

  addWedge() {
    this.currentHole().wedges.push({ success: null, reason: null });
    this.renderWedges();
    this.persist();
  },

  setWedgeSuccess(index, success) {
    const w = this.currentHole().wedges[index];
    w.success = success;
    if (success) w.reason = null;
    this.renderWedges();
    this.renderRedReasons();
    this.renderHoleNav();
    this.persist();
  },

  removeWedge(index) {
    this.currentHole().wedges.splice(index, 1);
    this.renderWedges();
    this.renderRedReasons();
    this.persist();
  },

  updatePutting(key, delta) {
    const p = this.currentHole().putting;
    const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

    switch (key) {
      case "total":
        p.total = clamp(p.total + delta, 1, 8);
        break;
      case "m36m":
        p.makes36.made = clamp(p.makes36.made + delta, 0, 1);
        break;
      case "m36a":
        p.makes36.attempts = clamp(p.makes36.attempts + delta, 0, 4);
        if (p.makes36.attempts === 0) p.makes36.made = 0;
        if (p.makes36.made > 1) p.makes36.made = 1;
        if (p.makes36.made > p.makes36.attempts) p.makes36.made = Math.min(1, p.makes36.attempts);
        break;
      case "m610m":
        p.makes610.made = clamp(p.makes610.made + delta, 0, 1);
        break;
      case "m610a":
        p.makes610.attempts = clamp(p.makes610.attempts + delta, 0, 4);
        if (p.makes610.attempts === 0) p.makes610.made = 0;
        if (p.makes610.made > 1) p.makes610.made = 1;
        if (p.makes610.made > p.makes610.attempts) p.makes610.made = Math.min(1, p.makes610.attempts);
        break;
    }
    this.renderPutting();
    this.renderHoleNav();
    this.persist();
  },

  toggleThreePutt() {
    const p = this.currentHole().putting;
    p.threePutt = !p.threePutt;
    if (p.threePutt && p.total < 3) p.total = 3;
    this.renderPutting();
    this.renderHoleNav();
    this.persist();
  },

  markPickedUp() {
    this.currentHole().pickedUp = true;
    SlouchApp.showToast("Hole marked picked up");
    this.renderHoleNav();
    this.goNext();
  },

  goPrev() {
    if (this.holeIndex > 0) {
      this.holeIndex--;
      this.renderHole();
      this.renderHoleNav();
    }
  },

  goNext() {
    if (this.holeIndex < this.round.holeCount - 1) {
      this.holeIndex++;
      this.renderHole();
      this.renderHoleNav();
    } else {
      SlouchApp.showPostRound();
    }
  },

  persist() {
    SlouchStorage.save({ activeRound: this.round });
  },

  renderHole() {
    const h = this.currentHole();
    if (!h) return;

    const teeLabel = this.round.teeName ? ` · ${this.round.teeName}` : "";
    document.getElementById("round-hole-label").textContent =
      `Hole ${h.holeNum} of ${this.round.holeCount}`;
    document.getElementById("round-course-label").textContent =
      (this.round.courseName || `${this.round.holeCount}-hole round`) + teeLabel;

    document.querySelectorAll(".par-btn").forEach((btn) => {
      btn.classList.toggle("par-btn--active", Number(btn.dataset.par) === h.par);
    });

    const teeSection = document.getElementById("section-tee");
    teeSection.classList.toggle("hidden", h.par === 3);

    const parFromApi = h.parFromApi;
    document.getElementById("par-api-hint")?.classList.toggle("hidden", !parFromApi);

    document.getElementById("btn-prev-hole").disabled = this.holeIndex === 0;
    document.getElementById("btn-next-hole").textContent =
      this.holeIndex === this.round.holeCount - 1 ? "Finish round" : "Next hole";

    this.syncVxButtons();
    this.renderRedReasons();
    this.renderWedges();
    this.renderPutting();
  },

  /** Scrollable hole grid — tap any hole to jump */
  renderHoleNav() {
    const nav = document.getElementById("hole-nav");
    if (!nav || !this.round) return;

    nav.innerHTML = this.round.holes
      .map((hole, i) => {
        const status = SlouchScoring.holeStatus(hole);
        const active = i === this.holeIndex ? " hole-pill--active" : "";
        return `<button type="button" class="hole-pill hole-pill--${status}${active}" data-hole-jump="${i}" aria-label="Hole ${hole.holeNum}">${hole.holeNum}</button>`;
      })
      .join("");
  },

  syncVxButtons() {
    const h = this.currentHole();
    const map = {
      teeDistance: h.teeDistance,
      teePlayability: h.teePlayability,
      approach: h.approach
    };

    Object.entries(map).forEach(([field, val]) => {
      document.querySelectorAll(`.vx-btns[data-field="${field}"] .vx-btn`).forEach((btn) => {
        const bval = btn.dataset.val === "true";
        btn.classList.toggle("vx-btn--selected", val === bval);
      });
    });
  },

  renderRedReasons() {
    const h = this.currentHole();
    this.renderReasonBlock("tee-distance-reasons", "teeDistance", h.teeDistance === false, h.teeDistanceReason);
    this.renderReasonBlock("tee-play-reasons", "teePlayability", h.teePlayability === false, h.teePlayabilityReason);
    this.renderReasonBlock("approach-reasons", "approach", h.approach === false, h.approachReason);
  },

  renderReasonBlock(containerId, area, show, selectedId) {
    const el = document.getElementById(containerId);
    if (!el) return;
    if (!show) {
      el.classList.add("hidden");
      el.innerHTML = "";
      return;
    }
    el.classList.remove("hidden");
    const reasons = SLOUCH_DATA.redReasons[area] || [];
    el.innerHTML = `
      <p class="reason-prompt">Why ✗? <span class="optional">(tap one)</span></p>
      <div class="reason-chips">
        ${reasons
          .map(
            (r) =>
              `<button type="button" class="reason-chip ${selectedId === r.id ? "reason-chip--selected" : ""}" data-reason-area="${area}" data-reason-id="${r.id}">${r.label}</button>`
          )
          .join("")}
      </div>`;
  },

  renderWedges() {
    const h = this.currentHole();
    const list = document.getElementById("wedge-list");
    const empty = document.getElementById("wedge-empty");
    const reasonsHost = document.getElementById("wedge-reasons-host");

    if (!h.wedges.length) {
      list.innerHTML = "";
      if (reasonsHost) reasonsHost.innerHTML = "";
      empty.classList.remove("hidden");
      return;
    }
    empty.classList.add("hidden");

    list.innerHTML = h.wedges
      .map(
        (w, i) => `
      <li class="wedge-item">
        <span>Wedge ${i + 1}</span>
        <div class="vx-btns">
          <button type="button" class="vx-btn vx-btn--check ${w.success === true ? "vx-btn--selected" : ""}" data-wedge="${i}" data-val="true">✓ ≤20ft</button>
          <button type="button" class="vx-btn vx-btn--x ${w.success === false ? "vx-btn--selected" : ""}" data-wedge="${i}" data-val="false">✗</button>
        </div>
        <button type="button" class="btn-icon btn-icon--sm" data-remove-wedge="${i}">×</button>
      </li>`
      )
      .join("");

    if (reasonsHost) {
      reasonsHost.innerHTML = h.wedges
        .map((w, i) => {
          if (w.success !== false) return "";
          const reasons = SLOUCH_DATA.redReasons.wedge || [];
          return `
          <div class="wedge-reason-block">
            <p class="reason-prompt">Wedge ${i + 1} — why ✗?</p>
            <div class="reason-chips">
              ${reasons
                .map(
                  (r) =>
                    `<button type="button" class="reason-chip ${w.reason === r.id ? "reason-chip--selected" : ""}" data-reason-area="wedge" data-reason-id="${r.id}" data-wedge-index="${i}">${r.label}</button>`
                )
                .join("")}
            </div>
          </div>`;
        })
        .join("");
    }
  },

  renderPutting() {
    const p = this.currentHole().putting;
    document.getElementById("putt-total").textContent = p.total;
    document.getElementById("putt-m36m").textContent = p.makes36.made;
    document.getElementById("putt-m36a").textContent = p.makes36.attempts;
    document.getElementById("putt-m610m").textContent = p.makes610.made;
    document.getElementById("putt-m610a").textContent = p.makes610.attempts;

    const m36mPlus = document.querySelector('[data-putt="m36m"][data-delta="1"]');
    const m610mPlus = document.querySelector('[data-putt="m610m"][data-delta="1"]');
    if (m36mPlus) m36mPlus.disabled = p.makes36.made >= 1;
    if (m610mPlus) m610mPlus.disabled = p.makes610.made >= 1;

    const tbtn = document.getElementById("toggle-three-putt");
    tbtn.textContent = p.threePutt ? "Yes" : "No";
    tbtn.classList.toggle("toggle-btn--on", p.threePutt);
  },

  updateTeeHint() {
    const range = SlouchStorage.getClubRange("Driver");
    const el = document.getElementById("tee-range-hint");
    if (!range || !range.count) {
      el.textContent = "Add Driver shots in Clubs tab — distance ✓ uses your personal range.";
      return;
    }
    el.textContent = `Driver range: ${range.min}–${range.max} yds (avg ${range.avg}). >${Math.round(SLOUCH_DATA.distanceLossPct * 100)}% loss = ✗.`;
  },

  buildPostRoundUI() {
    const list = document.getElementById("strategic-list");
    if (!this.round.postRound.strategic) {
      this.round.postRound.strategic = {};
    }
    SLOUCH_DATA.strategicMistakes.forEach((m) => {
      if (this.round.postRound.strategic[m.id] == null) {
        this.round.postRound.strategic[m.id] = 0;
      }
    });

    list.innerHTML = SLOUCH_DATA.strategicMistakes.map(
      (m) => `
      <li class="checklist-item">
        <span>${m.label}</span>
        <div class="stepper">
          <button type="button" class="stepper-btn" data-strategic="${m.id}" data-delta="-1">−</button>
          <span id="strat-${m.id}">${this.round.postRound.strategic[m.id]}</span>
          <button type="button" class="stepper-btn" data-strategic="${m.id}" data-delta="1">+</button>
        </div>
      </li>`
    ).join("");

    document.getElementById("mental-score").value = this.round.postRound.mentalScore;
    document.getElementById("mental-score-label").textContent = this.round.postRound.mentalScore;
    document.getElementById("blowup-count").textContent = this.round.postRound.blowUpHoles;

    this.renderRedSummary();
  },

  renderRedSummary() {
    const card = document.getElementById("red-summary-card");
    if (!card) return;
    const events = [];
    this.round.holes.forEach((h, i) => events.push(...SlouchScoring.getRedEvents(h, i)));

    if (!events.length) {
      card.classList.add("hidden");
      return;
    }
    card.classList.remove("hidden");
    document.getElementById("red-summary-list").innerHTML = events
      .map((ev) => `<li>${ev.label}</li>`)
      .join("");
  },

  finishRound() {
    this.round.completedAt = new Date().toISOString();
    this.round.analysis = SlouchAnalysis.analyzeRound(this.round);

    const data = SlouchStorage.load();
    const rounds = [...data.rounds, this.round];
    SlouchStorage.save({ rounds, activeRound: null });
    this.round = null;
    return rounds[rounds.length - 1];
  }
};
