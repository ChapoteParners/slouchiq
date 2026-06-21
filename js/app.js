/**
 * app.js — SlouchIQ main controller
 */

const SlouchApp = {
  selectedHoles: 9,
  nineSide: "front",
  selectedCourse: null,
  selectedCourseDetail: null,
  searchTimer: null,

  init() {
    this.bindEvents();
    this.refreshHome();
    SlouchClubs.render();

    const data = SlouchStorage.load();
    if (data.activeRound) {
      if (confirm("Resume your in-progress round?")) {
        if (data.activeRound.version === 2) {
          ShotRound.resume(data.activeRound);
        } else {
          SlouchStorage.save({ activeRound: null });
          this.showToast("Old round format cleared — start a new round");
          return;
        }
        this.showScreen("round");
      } else {
        SlouchStorage.save({ activeRound: null });
      }
    }
  },

  bindEvents() {
    document.querySelectorAll(".hole-count-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".hole-count-btn").forEach((b) => b.classList.remove("hole-count-btn--active"));
        btn.classList.add("hole-count-btn--active");
        this.selectedHoles = Number(btn.dataset.holes);
        document.getElementById("nine-side-row")?.classList.toggle("hidden", this.selectedHoles !== 9);
      });
    });

    document.querySelectorAll(".nine-side-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".nine-side-btn").forEach((b) => b.classList.remove("nine-side-btn--active"));
        btn.classList.add("nine-side-btn--active");
        this.nineSide = btn.dataset.nine;
      });
    });

    const searchInput = document.getElementById("course-search-input");
    searchInput?.addEventListener("input", () => {
      clearTimeout(this.searchTimer);
      this.searchTimer = setTimeout(() => this.searchCourses(searchInput.value), 350);
    });

    document.getElementById("course-search-results")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-course-id]");
      if (btn) this.selectCourse(btn.dataset.courseId, btn.dataset.courseName);
    });

    document.getElementById("btn-start-round")?.addEventListener("click", () => this.handleStartRound());

    document.getElementById("pilot-course-list")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-pilot-id]");
      if (!btn) return;
      const course = CourseMaps.getCourse(btn.dataset.pilotId);
      if (!course) return;
      document.getElementById("course-search-input").value = "";
      document.getElementById("course-search-results")?.classList.add("hidden");
      document.getElementById("course-name-manual").value = course.name;
      document.getElementById("selected-course-panel")?.classList.add("hidden");
      this.selectedCourse = { id: btn.dataset.pilotId, name: course.name };
      this.selectedCourseDetail = null;
      const teeSelect = document.getElementById("tee-select");
      if (teeSelect) {
        const tee = course.defaultTeeName || "White";
        teeSelect.innerHTML = `<option value="pilot" data-tee-name="${tee}" selected>${tee} tees (pilot map)</option>`;
      }
      document.getElementById("nine-side-row")?.classList.toggle("hidden", this.selectedHoles !== 9);
      this.showToast(`${course.displayName || course.name} ready — tap Start Round`);
    });

    this.renderPilotCourses();

    document.getElementById("btn-open-distance-lab")?.addEventListener("click", () => {
      SlouchDistanceLab.init();
      this.showScreen("distance-lab");
    });

    document.getElementById("btn-round-exit")?.addEventListener("click", () => {
      if (confirm("Exit round? Progress is saved — you can resume later.")) {
        ShotRound.stopWatch();
        this.showScreen("home");
      }
    });

    document.getElementById("btn-v2-pickup")?.addEventListener("click", () => ShotRound.markPickedUp());
    document.getElementById("btn-v2-pickup-header")?.addEventListener("click", () => ShotRound.markPickedUp());

    document.getElementById("hole-nav")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-hole-jump]");
      if (btn) ShotRound.goToHole(Number(btn.dataset.holeJump));
    });

    document.getElementById("v2-club-picker")?.addEventListener("click", (e) => {
      const chip = e.target.closest("[data-club]");
      if (chip) ShotRound.selectClub(chip.dataset.club);
    });

    document.getElementById("btn-v2-hit")?.addEventListener("click", () => ShotRound.hit());

    document.getElementById("v2-play-yes")?.addEventListener("click", () => ShotRound.setPlayable(true));
    document.getElementById("v2-play-no")?.addEventListener("click", () => ShotRound.setPlayable(false));

    document.getElementById("v2-phase-green")?.addEventListener("click", (e) => {
      const ap = e.target.closest("[data-approach-play]");
      if (ap) {
        ShotRound.setPlayable(ap.dataset.approachPlay === "true");
        return;
      }
      const putt = e.target.closest("[data-putts]");
      if (putt) ShotRound.setPutts(Number(putt.dataset.putts));
    });

    document.getElementById("btn-results-home")?.addEventListener("click", () => this.showScreen("home"));

    document.getElementById("history-list")?.addEventListener("click", (e) => {
      const del = e.target.closest("[data-delete-round]");
      if (del) this.deleteRound(del.dataset.deleteRound);
    });

    document.querySelectorAll(".bottom-nav__item").forEach((btn) => {
      btn.addEventListener("click", () => {
        const nav = btn.dataset.nav;
        this.setNavActive(nav);
        if (nav === "home-main") {
          this.showScreen("home");
          return;
        }
        this.showScreen("main");
        document.querySelectorAll(".tab-panel").forEach((p) => {
          p.classList.toggle("tab-panel--active", p.dataset.panel === nav);
        });
        if (nav === "history") this.renderHistory();
        if (nav === "clubs") SlouchClubs.render();
      });
    });

    document.getElementById("club-shot-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const dist = Number(document.getElementById("club-distance").value);
      const club = document.getElementById("club-select").value;
      if (SlouchClubs.addShot(dist, club)) {
        this.showToast(`${club}: ${dist} yds logged`);
        e.target.reset();
      }
    });
  },

  async searchCourses(query) {
    const list = document.getElementById("course-search-results");
    if (!query || query.length < 2) {
      list.classList.add("hidden");
      list.innerHTML = "";
      return;
    }
    list.innerHTML = '<li class="search-results__loading">Searching…</li>';
    list.classList.remove("hidden");
    try {
      const courses = await OpenGolfAPI.search(query);
      if (!courses.length) {
        list.innerHTML = '<li class="muted">No courses found — use manual name below.</li>';
        return;
      }
      list.innerHTML = courses
        .map(
          (c) => `
        <li>
          <button type="button" class="search-result-btn" data-course-id="${c.id}" data-course-name="${this.escapeAttr(c.course_name || c.club_name)}">
            <strong>${c.course_name || c.club_name}</strong>
            <span class="muted">${c.city || ""}, ${c.state || ""}</span>
          </button>
        </li>`
        )
        .join("");
    } catch (err) {
      list.innerHTML = '<li class="muted">Search unavailable — use manual course name.</li>';
    }
  },

  escapeAttr(s) {
    return String(s).replace(/"/g, "&quot;");
  },

  renderPilotCourses() {
    const el = document.getElementById("pilot-course-list");
    if (!el) return;
    el.innerHTML = CourseMaps.listPilotCourses()
      .map(
        (c) =>
          `<button type="button" class="btn btn--outline pilot-course-btn" data-pilot-id="${this.escapeAttr(c.id)}">${c.name}<span class="muted">${c.city}</span></button>`
      )
      .join("");
  },

  async selectCourse(courseId, courseName) {
    document.getElementById("course-search-results").classList.add("hidden");
    document.getElementById("course-search-input").value = courseName;
    document.getElementById("course-name-manual").value = "";

    const panel = document.getElementById("selected-course-panel");
    panel.classList.remove("hidden");
    document.getElementById("selected-course-name").textContent = courseName;

    const teeSelect = document.getElementById("tee-select");
    teeSelect.innerHTML = '<option value="">Loading tees…</option>';

    try {
      const [detail, tees] = await Promise.all([
        OpenGolfAPI.getCourse(courseId),
        OpenGolfAPI.getTees(courseId)
      ]);
      this.selectedCourse = { id: courseId, name: courseName };
      this.selectedCourseDetail = detail;
      document.getElementById("nine-side-row")?.classList.toggle("hidden", this.selectedHoles !== 9);

      if (!tees.length) {
        teeSelect.innerHTML = '<option value="">No tees listed — par from scorecard if available</option>';
        return;
      }

      teeSelect.innerHTML =
        '<option value="">Select tees played</option>' +
        tees
          .map(
            (t) =>
              `<option value="${t.id}" data-tee-name="${this.escapeAttr(t.tee_name)}">${OpenGolfAPI.formatTeeLabel(t)}</option>`
          )
          .join("");
    } catch (e) {
      teeSelect.innerHTML = '<option value="">Could not load tees</option>';
      this.showToast("Course loaded — pick tees or continue manually");
    }
  },

  async handleStartRound() {
    const manual = document.getElementById("course-name-manual").value.trim();
    const holeCount = this.selectedHoles;
    let holes = null;
    let courseInfo = {
      displayName: manual || this.selectedCourse?.name || "",
      courseId: this.selectedCourse?.id || null,
      teeName: "",
      teeId: null
    };

    const teeSelect = document.getElementById("tee-select");
    const teeOpt = teeSelect?.selectedOptions[0];
    if (teeOpt?.value) {
      courseInfo.teeId = teeOpt.value;
      courseInfo.teeName = teeOpt.dataset.teeName || teeOpt.textContent.split("·")[0].trim();
    }
    if (!courseInfo.teeName) {
      courseInfo.teeName = "White";
    }

    const mapId =
      CourseMaps.resolveCourseId(courseInfo.courseId) ||
      CourseMaps.resolveCourseId(manual) ||
      CourseMaps.resolveCourseId(this.selectedCourse?.name);
    if (mapId) {
      courseInfo.courseId = mapId;
      const mapped = CourseMaps.getCourse(mapId);
      if (mapped && !courseInfo.displayName) {
        courseInfo.displayName = mapped.name;
      }
      if (mapped?.defaultTeeName && !teeOpt?.value) {
        courseInfo.teeName = mapped.defaultTeeName;
      }
    }

    if (this.selectedCourseDetail?.scorecard?.length) {
      holes = OpenGolfAPI.buildHolesFromScorecard(
        this.selectedCourseDetail.scorecard,
        holeCount,
        this.nineSide
      );
    }

    if (!holes && mapId) {
      holes = CourseMaps.buildHolesFromMap(mapId, holeCount, this.nineSide);
    }

    if (!holes) {
      holes = [];
      for (let i = 1; i <= holeCount; i++) {
        holes.push(SlouchScoring.emptyHole(i));
      }
    }

    if (!courseInfo.displayName && this.selectedCourse?.name) {
      courseInfo.displayName = this.selectedCourse.name;
    }

    ShotRound.start({ holeCount, courseInfo, holes });
    this.showScreen("round");
  },

  showShotResults(completed) {
    const tee = completed.teeName ? ` · ${completed.teeName}` : "";
    document.getElementById("results-subtitle").textContent = completed.courseName
      ? `${completed.courseName}${tee} — ${this.formatDate(completed.completedAt)}`
      : this.formatDate(completed.completedAt);
    document.getElementById("results-content").innerHTML = ShotReport.renderHTML(
      completed.report || ShotReport.analyze(completed)
    );
    this.showScreen("results");
    this.refreshHome();
  },

  deleteRound(roundId) {
    if (!confirm("Delete this round? It will be removed from history and trends.")) return;
    SlouchStorage.deleteRound(roundId);
    this.showToast("Round deleted");
    this.refreshHome();
  },

  showScreen(name) {
    document.querySelectorAll(".screen").forEach((s) => {
      s.classList.toggle("screen--active", s.dataset.screen === name);
    });
    const hideNav = ["round", "post", "results", "distance-lab"].includes(name);
    document.getElementById("global-nav")?.classList.toggle("bottom-nav--hidden", hideNav);
    if (name === "home") this.setNavActive("home-main");
  },

  setNavActive(nav) {
    document.querySelectorAll(".bottom-nav__item").forEach((b) => {
      b.classList.toggle("bottom-nav__item--active", b.dataset.nav === nav);
    });
  },

  refreshHome() {
    const rounds = SlouchStorage.load().rounds || [];
    const last = rounds[rounds.length - 1];

    const lastEmpty = document.getElementById("home-last-empty");
    const lastContent = document.getElementById("home-last-content");
    if (last?.version === 2 && last.report) {
      lastEmpty.classList.add("hidden");
      lastContent.classList.remove("hidden");
      const p = last.report.putting;
      lastContent.innerHTML = `<p><strong>${p.totalPutts}</strong> putts · <strong>${p.threePutts}</strong> three-putts</p><p class="muted">See History for full round report.</p>`;
    } else if (last?.analysis?.top3?.length) {
      lastEmpty.classList.add("hidden");
      lastContent.classList.remove("hidden");
      lastContent.innerHTML = last.analysis.top3
        .map((t, i) => `<p><strong>#${i + 1}</strong> ${t.label}</p>`)
        .join("");
    } else {
      lastEmpty?.classList.remove("hidden");
      lastContent?.classList.add("hidden");
    }

    const v2rounds = rounds.filter((r) => r.version === 2);
    const trendsEmpty = document.getElementById("home-trends-empty");
    const trendsContent = document.getElementById("home-trends-content");
    if (v2rounds.length >= 1) {
      trendsEmpty?.classList.add("hidden");
      trendsContent?.classList.remove("hidden");
      trendsContent.innerHTML = `<p>${v2rounds.length} shot-tracked round${v2rounds.length > 1 ? "s" : ""} logged.</p><p class="muted">Club averages build automatically from GPS shots.</p>`;
    } else {
      trendsEmpty?.classList.remove("hidden");
      trendsContent?.classList.add("hidden");
    }

    this.renderHistory();
  },

  renderHistory() {
    const el = document.getElementById("history-list");
    const trendsEl = document.getElementById("trends-content");
    const rounds = SlouchStorage.load().rounds || [];

    if (!rounds.length) {
      el.innerHTML = '<p class="empty-state">No completed rounds yet.</p>';
      trendsEl.innerHTML = '<p class="empty-state">Trends appear after your first round.</p>';
      return;
    }

    el.innerHTML = [...rounds]
      .reverse()
      .map((r) => {
        const tee = r.teeName ? ` · ${r.teeName}` : "";
        return `
      <div class="card history-card">
        <div class="history-card__head">
          <strong>${r.courseName || `${r.holeCount}-hole round`}${tee}</strong>
          <span class="muted">${this.formatDate(r.completedAt)}</span>
        </div>
        <p class="muted">${r.version === 2 ? "Shot-tracked round" : r.analysis?.summaryLine || "Round logged"}</p>
        <button type="button" class="btn btn--outline btn--sm btn--danger-text" data-delete-round="${r.id}">Delete round</button>
      </div>`;
      })
      .join("");

    const v2rounds = rounds.filter((r) => r.version === 2);
    if (v2rounds.length) {
      trendsEl.innerHTML = `<p class="muted">${v2rounds.length} v2 round(s) — open a completed round on device for report details.</p>`;
    } else {
      trendsEl.innerHTML = '<p class="empty-state">Trends appear after your first round.</p>';
    }
  },

  formatDate(iso) {
    if (!iso) return "";
    return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  },

  showToast(msg) {
    const t = document.getElementById("toast");
    t.textContent = msg;
    t.classList.add("toast--visible");
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => t.classList.remove("toast--visible"), 2600);
  }
};

document.addEventListener("DOMContentLoaded", () => SlouchApp.init());
window.SlouchApp = SlouchApp;
