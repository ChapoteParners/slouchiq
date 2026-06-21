/**
 * storage.js — Save rounds, club shots, and settings in the browser
 */

const STORAGE_KEY = "slouchiq_v1";

const SlouchStorage = {
  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return this.defaults();
      return { ...this.defaults(), ...JSON.parse(raw) };
    } catch (e) {
      console.warn("SlouchStorage load failed", e);
      return this.defaults();
    }
  },

  save(updates) {
    const merged = { ...this.load(), ...updates };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
    return merged;
  },

  defaults() {
    return {
      clubShots: [],
      rounds: [],
      activeRound: null,
      lastClub: "Driver"
    };
  },

  reset() {
    localStorage.removeItem(STORAGE_KEY);
    return this.defaults();
  },

  /** Remove a completed round — excluded from trends and history */
  deleteRound(roundId) {
    const data = this.load();
    const rounds = (data.rounds || []).filter((r) => r.id !== roundId);
    return this.save({ rounds });
  },

  /** Club range from shot history: min/max with ~10% buffer */
  getClubRange(clubName) {
    const shots = this.load().clubShots.filter((s) => s.club === clubName);
    if (!shots.length) {
      if (clubName === "Driver") return { ...SLOUCH_DATA.defaultDriverRange, count: 0 };
      return null;
    }
    const distances = shots.map((s) => s.distance);
    const avg = distances.reduce((a, b) => a + b, 0) / distances.length;
    const spread = Math.max(...distances) - Math.min(...distances);
    const buffer = Math.max(spread / 2, avg * 0.08);
    return {
      min: Math.round(Math.min(...distances) - buffer * 0.3),
      max: Math.round(Math.max(...distances) + buffer * 0.3),
      avg: Math.round(avg),
      count: distances.length
    };
  }
};
