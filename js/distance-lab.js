/**
 * distance-lab.js — Phase A field test UI (Carroll Valley pilot)
 */

const SlouchDistanceLab = {
  state: {
    courseId: "48e8a8cd-b79d-4610-b720-1757eed44dea",
    holeNum: 1,
    teeKey: "White",
    teeGps: null,
    ballGps: null,
    pinPlacement: "center",
    manualYds: "",
    pinPromptForced: false
  },
  _bound: false,
  _animTimer: null,

  init() {
    if (!this._bound) {
      this.bindEvents();
      this._bound = true;
    }
    this.renderHoleOptions();
    this.startSchematicAnim();
    this.refresh();
  },

  startSchematicAnim() {
    clearInterval(this._animTimer);
    this._animTimer = setInterval(() => this.refresh(), 800);
  },

  stopSchematicAnim() {
    clearInterval(this._animTimer);
    this._animTimer = null;
  },

  bindEvents() {
    document.getElementById("lab-hole-select")?.addEventListener("change", (e) => {
      this.state.holeNum = Number(e.target.value);
      this.state.pinPromptForced = false;
      this.refresh();
    });

    document.getElementById("lab-tee-select")?.addEventListener("change", (e) => {
      this.state.teeKey = e.target.value;
      this.refresh();
    });

    document.querySelectorAll(".lab-pin-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".lab-pin-btn").forEach((b) => b.classList.remove("lab-pin-btn--active"));
        btn.classList.add("lab-pin-btn--active");
        this.state.pinPlacement = btn.dataset.pin;
        this.refresh();
      });
    });

    document.getElementById("lab-manual-yds")?.addEventListener("input", (e) => {
      this.state.manualYds = e.target.value;
      this.refresh();
    });

    document.getElementById("lab-btn-tee-gps")?.addEventListener("click", () => this.captureTee());
    document.getElementById("lab-btn-ball-gps")?.addEventListener("click", () => this.captureBall());
    document.getElementById("lab-btn-clear-manual")?.addEventListener("click", () => {
      this.state.manualYds = "";
      document.getElementById("lab-manual-yds").value = "";
      this.refresh();
    });

    document.getElementById("lab-btn-back-home")?.addEventListener("click", () => {
      this.stopSchematicAnim();
      SlouchApp.showScreen("home");
    });

    document.getElementById("lab-btn-show-pin")?.addEventListener("click", () => {
      this.state.pinPromptForced = true;
      document.getElementById("lab-pin-prompt")?.classList.remove("hidden");
      this.refresh();
    });
  },

  renderHoleOptions() {
    const sel = document.getElementById("lab-hole-select");
    if (!sel) return;
    const course = CourseMaps.getCourse(this.state.courseId);
    sel.innerHTML = course.holes
      .map(
        (h) =>
          `<option value="${h.num}">Hole ${h.num} — Par ${h.par} (${h.yardages[this.state.teeKey] || h.yardages.White} yds)</option>`
      )
      .join("");
  },

  async captureTee() {
    try {
      SlouchApp.showToast("Getting GPS for tee…");
      this.state.teeGps = await SlouchDistance.captureGps();
      SlouchApp.showToast("Tee GPS saved");
      this.refresh();
    } catch (e) {
      SlouchApp.showToast("GPS failed — allow location & use HTTPS");
    }
  },

  async captureBall() {
    try {
      SlouchApp.showToast("Getting GPS for ball…");
      this.state.ballGps = await SlouchDistance.captureGps();
      SlouchApp.showToast("Ball GPS saved");
      this.refresh();
    } catch (e) {
      SlouchApp.showToast("GPS failed — allow location & use HTTPS");
    }
  },

  refresh() {
    const { courseId, holeNum, teeKey, teeGps, ballGps, pinPlacement, manualYds } = this.state;
    const hole = CourseMaps.getHole(courseId, holeNum);
    const snap = SlouchDistance.computeSnapshot({
      courseId,
      holeNum,
      teeName: teeKey,
      teeGps,
      ballGps,
      pinPlacement,
      manualPinYds: manualYds === "" ? null : manualYds
    });

    document.getElementById("lab-hole-meta").textContent = hole
      ? `Par ${hole.par} · ${CourseMaps.holeYardage(courseId, holeNum, teeKey)} yds (${teeKey})`
      : "";

    const setDist = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val != null ? `${val}` : "—";
    };

    setDist("lab-dist-front", snap.distances?.front);
    setDist("lab-dist-center", snap.distances?.center);
    setDist("lab-dist-back", snap.distances?.back);
    setDist("lab-dist-pin", snap.toPin);

    const pinCard = document.getElementById("lab-pin-prompt");
    const showPin = snap.promptPin || this.state.pinPromptForced;
    if (pinCard) {
      pinCard.classList.toggle("hidden", !showPin);
    }

    const earlyBtn = document.getElementById("lab-early-pin-wrap");
    if (earlyBtn) {
      earlyBtn.classList.toggle("hidden", !snap.showEarlyPin || showPin);
    }

    const src = document.getElementById("lab-distance-source");
    if (src) {
      src.textContent = snap.manualOverride
        ? "Using rangefinder override"
        : snap.distances
          ? `GPS · ±${Math.round(this.state.ballGps?.accuracyM || 0)}m accuracy`
          : "Set tee GPS, then ball GPS";
    }

    this.renderSchematic(snap);
  },

  renderSchematic(snap) {
    const canvas = document.getElementById("lab-schematic");
    if (!canvas || !snap.greenPoints || !this.state.teeGps) return;

    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const pad = 24;
    const teeX = pad;
    const teeY = h - pad;
    const greenX = w - pad;
    const greenY = pad + 20;

    ctx.strokeStyle = "rgba(255,255,255,0.15)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(teeX, teeY);
    ctx.lineTo(greenX, greenY);
    ctx.stroke();

    ctx.fillStyle = "rgba(91, 141, 239, 0.9)";
    ctx.beginPath();
    ctx.arc(teeX, teeY, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#8b9aab";
    ctx.font = "11px DM Sans, sans-serif";
    ctx.fillText("Tee", teeX - 8, teeY + 22);

    ctx.fillStyle = "rgba(45, 212, 160, 0.35)";
    ctx.fillRect(greenX - 14, greenY - 10, 28, 20);
    ctx.strokeStyle = "rgba(45, 212, 160, 0.8)";
    ctx.strokeRect(greenX - 14, greenY - 10, 28, 20);
    ctx.fillStyle = "#2dd4a0";
    ctx.fillText("Green", greenX - 18, greenY - 16);

    if (this.state.ballGps) {
      const progress = SlouchDistance.ballProgress(
        this.state.ballGps,
        this.state.teeGps,
        snap.greenPoints.center
      );
      const bx = teeX + (greenX - teeX) * progress;
      const by = teeY + (greenY - teeY) * progress;

      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(bx, by, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.6)";
      ctx.lineWidth = 2;
      ctx.stroke();

      if (Date.now() % 1000 < 500) {
        ctx.fillStyle = "rgba(255,255,255,0.25)";
        ctx.beginPath();
        ctx.arc(bx, by, 12, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
};
