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
        SlouchRound.resume(data.activeRound);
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

    document.getElementById("btn-round-exit")?.addEventListener("click", () => {
      if (confirm("Exit round? Progress is saved — you can resume later.")) {
        this.showScreen("home");
      }
    });

    document.getElementById("btn-hole-pickup")?.addEventListener("click", () => SlouchRound.markPickedUp());

    document.getElementById("hole-nav")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-hole-jump]");
      if (btn) SlouchRound.goToHole(Number(btn.dataset.holeJump));
    });

    document.querySelectorAll(".par-btn").forEach((btn) => {
      btn.addEventListener("click", () => SlouchRound.setPar(Number(btn.dataset.par)));
    });

    document.querySelectorAll(".vx-btns[data-field]").forEach((group) => {
      group.querySelectorAll(".vx-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          SlouchRound.setField(group.dataset.field, btn.dataset.val);
        });
      });
    });

    document.getElementById("screen-round")?.addEventListener("click", (e) => {
      const reasonBtn = e.target.closest("[data-reason-id]");
      if (!reasonBtn || reasonBtn.dataset.wedgeIndex != null) return;
      SlouchRound.setRedReason(reasonBtn.dataset.reasonArea, reasonBtn.dataset.reasonId, null);
    });

    document.getElementById("btn-add-wedge")?.addEventListener("click", () => SlouchRound.addWedge());

    document.getElementById("wedge-list")?.addEventListener("click", (e) => {
      const wedgeBtn = e.target.closest("[data-wedge]");
      if (wedgeBtn) {
        SlouchRound.setWedgeSuccess(Number(wedgeBtn.dataset.wedge), wedgeBtn.dataset.val === "true");
        return;
      }
      const remove = e.target.closest("[data-remove-wedge]");
      if (remove) SlouchRound.removeWedge(Number(remove.dataset.removeWedge));
    });

    document.getElementById("wedge-reasons-host")?.addEventListener("click", (e) => {
      const reasonBtn = e.target.closest("[data-reason-id]");
      if (reasonBtn) {
        SlouchRound.setRedReason("wedge", reasonBtn.dataset.reasonId, Number(reasonBtn.dataset.wedgeIndex));
      }
    });

    document.querySelectorAll(".stepper-btn[data-putt]").forEach((btn) => {
      btn.addEventListener("click", () => {
        SlouchRound.updatePutting(btn.dataset.putt, Number(btn.dataset.delta));
      });
    });

    document.getElementById("toggle-three-putt")?.addEventListener("click", () => SlouchRound.toggleThreePutt());

    document.getElementById("btn-prev-hole")?.addEventListener("click", () => SlouchRound.goPrev());
    document.getElementById("btn-next-hole")?.addEventListener("click", () => SlouchRound.goNext());

    document.getElementById("strategic-list")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-strategic]");
      if (!btn) return;
      const id = btn.dataset.strategic;
      const delta = Number(btn.dataset.delta);
      const pr = SlouchRound.round.postRound;
      pr.strategic[id] = Math.max(0, (pr.strategic[id] || 0) + delta);
      document.getElementById(`strat-${id}`).textContent = pr.strategic[id];
      SlouchRound.persist();
    });

    document.getElementById("mental-score")?.addEventListener("input", (e) => {
      SlouchRound.round.postRound.mentalScore = Number(e.target.value);
      document.getElementById("mental-score-label").textContent = e.target.value;
      SlouchRound.persist();
    });

    document.getElementById("blowup-minus")?.addEventListener("click", () => {
      const pr = SlouchRound.round.postRound;
      pr.blowUpHoles = Math.max(0, pr.blowUpHoles - 1);
      document.getElementById("blowup-count").textContent = pr.blowUpHoles;
      SlouchRound.persist();
    });
    document.getElementById("blowup-plus")?.addEventListener("click", () => {
      SlouchRound.round.postRound.blowUpHoles++;
      document.getElementById("blowup-count").textContent = SlouchRound.round.postRound.blowUpHoles;
      SlouchRound.persist();
    });

    document.getElementById("btn-finish-round")?.addEventListener("click", () => {
      const completed = SlouchRound.finishRound();
      document.getElementById("results-content").innerHTML = SlouchAnalysis.renderResultsHTML(completed.analysis);
      document.getElementById("results-coach").innerHTML = SlouchAnalysis.renderCoachHTML(completed.analysis);
      const tee = completed.teeName ? ` · ${completed.teeName}` : "";
      document.getElementById("results-subtitle").textContent = completed.courseName
        ? `${completed.courseName}${tee} — ${this.formatDate(completed.completedAt)}`
        : this.formatDate(completed.completedAt);
      this.showScreen("results");
      this.refreshHome();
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
      document.getElementById("nine-side-row")?.classList.toggle(
        "hidden",
        this.selectedHoles !== 9 || !detail.scorecard?.length
      );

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

    if (this.selectedCourseDetail?.scorecard?.length) {
      holes = OpenGolfAPI.buildHolesFromScorecard(
        this.selectedCourseDetail.scorecard,
        holeCount,
        this.nineSide
      );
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

    SlouchRound.start({ holeCount, courseInfo, holes });
    this.showScreen("round");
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
    const hideNav = ["round", "post", "results"].includes(name);
    document.getElementById("global-nav")?.classList.toggle("bottom-nav--hidden", hideNav);
    if (name === "home") this.setNavActive("home-main");
    if (name === "post") SlouchRound.buildPostRoundUI();
  },

  setNavActive(nav) {
    document.querySelectorAll(".bottom-nav__item").forEach((b) => {
      b.classList.toggle("bottom-nav__item--active", b.dataset.nav === nav);
    });
  },

  showPostRound() {
    this.showScreen("post");
  },

  refreshHome() {
    const rounds = SlouchStorage.load().rounds || [];
    const last = rounds[rounds.length - 1];

    const lastEmpty = document.getElementById("home-last-empty");
    const lastContent = document.getElementById("home-last-content");
    if (last?.analysis?.top3?.length) {
      lastEmpty.classList.add("hidden");
      lastContent.classList.remove("hidden");
      lastContent.innerHTML = last.analysis.top3
        .map((t, i) => `<p><strong>#${i + 1}</strong> ${t.label} <span class="muted">(${SLOUCH_DATA.categories[t.category]})</span></p>`)
        .join("");
    } else {
      lastEmpty?.classList.remove("hidden");
      lastContent?.classList.add("hidden");
    }

    const t5 = SlouchAnalysis.computeTrends(rounds, 5);
    const t10 = SlouchAnalysis.computeTrends(rounds, 10);
    const trendsEmpty = document.getElementById("home-trends-empty");
    const trendsContent = document.getElementById("home-trends-content");
    if (rounds.length >= 1) {
      trendsEmpty?.classList.add("hidden");
      trendsContent?.classList.remove("hidden");
      trendsContent.innerHTML = SlouchAnalysis.renderTrendsHTML(t5, t10);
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
        <p class="muted">${r.analysis?.summaryLine || "Round logged"}</p>
        <button type="button" class="btn btn--outline btn--sm btn--danger-text" data-delete-round="${r.id}">Delete round</button>
      </div>`;
      })
      .join("");

    const t5 = SlouchAnalysis.computeTrends(rounds, 5);
    const t10 = SlouchAnalysis.computeTrends(rounds, 10);
    trendsEl.innerHTML = SlouchAnalysis.renderTrendsHTML(t5, t10);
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
