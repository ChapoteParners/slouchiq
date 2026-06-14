/**
 * clubs.js — Club distance tracker (feeds tee distance range)
 */

const SlouchClubs = {
  render() {
    this.renderRanges();
    this.renderShotList();
  },

  addShot(distance, club) {
    if (!distance || distance <= 0 || !club) return false;
    const data = SlouchStorage.load();
    const clubShots = [...data.clubShots, { distance, club, at: new Date().toISOString() }];
    SlouchStorage.save({ clubShots });
    this.render();
    SlouchRound.updateTeeHint();
    return true;
  },

  renderRanges() {
    const el = document.getElementById("club-ranges");
    const ranges = SLOUCH_DATA.clubs
      .map((c) => ({ club: c, range: SlouchStorage.getClubRange(c) }))
      .filter((r) => r.range && r.range.count > 0);

    if (!ranges.length) {
      el.innerHTML = '<p class="empty-state">Log shots to build your distance ranges.</p>';
      return;
    }

    el.innerHTML = ranges
      .map(
        (r) => `
      <div class="range-row">
        <strong>${r.club}</strong>
        <span>${r.range.min}–${r.range.max} yds</span>
        <span class="muted">avg ${r.range.avg} · n=${r.range.count}</span>
      </div>`
      )
      .join("");
  },

  renderShotList() {
    const list = document.getElementById("club-shot-list");
    const shots = [...SlouchStorage.load().clubShots].reverse().slice(0, 30);

    if (!shots.length) {
      list.innerHTML = '<li class="empty-state">No shots logged yet.</li>';
      return;
    }

    list.innerHTML = shots
      .map(
        (s) =>
          `<li class="history-item"><span>${s.club} — ${s.distance} yds</span><span class="history-item__date">${SlouchApp.formatDate(s.at)}</span></li>`
      )
      .join("");
  }
};
