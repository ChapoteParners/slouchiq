/**
 * courses.js — OpenGolfAPI course & tee search (no API key required)
 * https://opengolfapi.org/
 */

const OpenGolfAPI = {
  base: "https://api.opengolfapi.org/v1",

  async search(query) {
    if (!query || query.trim().length < 2) return [];
    const url = `${this.base}/courses/search?q=${encodeURIComponent(query.trim())}&limit=12`;
    const res = await fetch(url);
    if (!res.ok) throw new Error("Course search failed");
    const data = await res.json();
    return data.courses || [];
  },

  async getCourse(courseId) {
    const res = await fetch(`${this.base}/courses/${courseId}`);
    if (!res.ok) throw new Error("Could not load course");
    return res.json();
  },

  async getTees(courseId) {
    const res = await fetch(`${this.base}/courses/${courseId}/tees`);
    if (!res.ok) return [];
    const data = await res.json();
    return data.tees || [];
  },

  /** Dedupe tees by name+gender for cleaner picker */
  formatTeeLabel(tee) {
    const yards = tee.total_yardage ? ` · ${tee.total_yardage} yds` : "";
    const rating = tee.course_rating ? ` · ${tee.course_rating}/${tee.slope_rating}` : "";
    const gender = tee.gender ? ` (${tee.gender})` : "";
    return `${tee.tee_name}${gender}${yards}${rating}`;
  },

  /** Build holes with par from API scorecard */
  buildHolesFromScorecard(scorecard, holeCount, nineSide) {
    if (!scorecard?.length) return null;
    let cards = [...scorecard].sort((a, b) => a.hole_number - b.hole_number);
    if (holeCount === 9) {
      cards = nineSide === "back" ? cards.slice(9, 18) : cards.slice(0, 9);
    } else {
      cards = cards.slice(0, 18);
    }
    return cards.map((sc, i) => {
      const hole = SlouchScoring.emptyHole(i + 1);
      hole.par = sc.par || 4;
      hole.parFromApi = true;
      return hole;
    });
  }
};
