/**
 * course-maps.js — Pilot schematic hole models (GPS anchor + yardages)
 * Grande Dunes Resort Club — Myrtle Beach SC
 * Robert Trent Jones Golf Club — Gainesville VA (White tees from member scorecard)
 */

const COURSE_MAPS = {
  /** OpenGolfAPI — Grande Dunes Resort Club (often searched as "Grand Dunes") */
  "48e8a8cd-b79d-4610-b720-1757eed44dea": {
    name: "Grande Dunes Resort Club",
    displayName: "Grand Dunes Golf Resort",
    city: "Myrtle Beach, SC",
    aliases: ["grande dunes", "grand dunes", "grande dune"],
    anchor: { lat: 33.7679192518, lng: -78.8189971447 },
    defaultGreenDepthYds: 32,
    holes: [
      { num: 1, par: 4, hcp: 10, bearingDeg: 20, greenDepthYds: 32, yardages: { Gold: 452, Black: 450, Blue: 419, White: 396, Silver: 365, Red: 331 } },
      { num: 2, par: 3, hcp: 16, bearingDeg: 40, greenDepthYds: 28, yardages: { Gold: 209, Black: 187, Blue: 163, White: 137, Silver: 142, Red: 121 } },
      { num: 3, par: 4, hcp: 6, bearingDeg: 60, greenDepthYds: 32, yardages: { Gold: 475, Black: 446, Blue: 411, White: 378, Silver: 360, Red: 346 } },
      { num: 4, par: 5, hcp: 4, bearingDeg: 80, greenDepthYds: 36, yardages: { Gold: 566, Black: 546, Blue: 525, White: 506, Silver: 491, Red: 448 } },
      { num: 5, par: 4, hcp: 14, bearingDeg: 100, greenDepthYds: 32, yardages: { Gold: 454, Black: 420, Blue: 398, White: 383, Silver: 365, Red: 297 } },
      { num: 6, par: 4, hcp: 18, bearingDeg: 120, greenDepthYds: 32, yardages: { Gold: 365, Black: 353, Blue: 330, White: 305, Silver: 271, Red: 254 } },
      { num: 7, par: 5, hcp: 12, bearingDeg: 140, greenDepthYds: 36, yardages: { Gold: 571, Black: 542, Blue: 519, White: 495, Silver: 476, Red: 444 } },
      { num: 8, par: 3, hcp: 8, bearingDeg: 160, greenDepthYds: 28, yardages: { Gold: 241, Black: 217, Blue: 179, White: 155, Silver: 129, Red: 110 } },
      { num: 9, par: 4, hcp: 2, bearingDeg: 180, greenDepthYds: 32, yardages: { Gold: 469, Black: 444, Blue: 420, White: 386, Silver: 359, Red: 325 } },
      { num: 10, par: 4, hcp: 13, bearingDeg: 200, greenDepthYds: 32, yardages: { Gold: 449, Black: 428, Blue: 406, White: 385, Silver: 349, Red: 330 } },
      { num: 11, par: 3, hcp: 17, bearingDeg: 220, greenDepthYds: 28, yardages: { Gold: 190, Black: 174, Blue: 150, White: 124, Silver: 110, Red: 95 } },
      { num: 12, par: 4, hcp: 15, bearingDeg: 240, greenDepthYds: 32, yardages: { Gold: 449, Black: 411, Blue: 382, White: 350, Silver: 333, Red: 315 } },
      { num: 13, par: 5, hcp: 1, bearingDeg: 260, greenDepthYds: 36, yardages: { Gold: 576, Black: 553, Blue: 536, White: 499, Silver: 479, Red: 441 } },
      { num: 14, par: 3, hcp: 5, bearingDeg: 280, greenDepthYds: 28, yardages: { Gold: 244, Black: 216, Blue: 189, White: 158, Silver: 152, Red: 122 } },
      { num: 15, par: 4, hcp: 7, bearingDeg: 300, greenDepthYds: 32, yardages: { Gold: 468, Black: 445, Blue: 423, White: 400, Silver: 378, Red: 355 } },
      { num: 16, par: 4, hcp: 3, bearingDeg: 320, greenDepthYds: 32, yardages: { Gold: 420, Black: 410, Blue: 381, White: 365, Silver: 350, Red: 326 } },
      { num: 17, par: 5, hcp: 11, bearingDeg: 340, greenDepthYds: 36, yardages: { Gold: 578, Black: 539, Blue: 512, White: 477, Silver: 444, Red: 374 } },
      { num: 18, par: 4, hcp: 9, bearingDeg: 0, greenDepthYds: 32, yardages: { Gold: 442, Black: 414, Blue: 394, White: 373, Silver: 357, Red: 319 } }
    ]
  },

  /** Robert Trent Jones Golf Club — Gainesville VA (not in OpenGolfAPI) */
  "rtj-gainesville-va": {
    name: "Robert Trent Jones Golf Club",
    displayName: "RTJ · Gainesville",
    city: "Gainesville, VA",
    aliases: [
      "rtj",
      "rtj gainesville",
      "rtj gc",
      "robert trent jones",
      "robert trent jones golf club",
      "turtle point",
      "lake manassas"
    ],
    anchor: { lat: 38.776, lng: -77.639 },
    defaultGreenDepthYds: 32,
    defaultTeeName: "White",
    holes: [
      { num: 1, par: 4, bearingDeg: 25, greenDepthYds: 32, yardages: { White: 360 } },
      { num: 2, par: 4, bearingDeg: 45, greenDepthYds: 32, yardages: { White: 360 } },
      { num: 3, par: 4, bearingDeg: 65, greenDepthYds: 32, yardages: { White: 415 } },
      { num: 4, par: 3, bearingDeg: 85, greenDepthYds: 28, yardages: { White: 140 } },
      { num: 5, par: 5, bearingDeg: 105, greenDepthYds: 36, yardages: { White: 495 } },
      { num: 6, par: 4, bearingDeg: 125, greenDepthYds: 32, yardages: { White: 360 } },
      { num: 7, par: 4, bearingDeg: 145, greenDepthYds: 32, yardages: { White: 375 } },
      { num: 8, par: 5, bearingDeg: 165, greenDepthYds: 36, yardages: { White: 490 } },
      { num: 9, par: 3, bearingDeg: 185, greenDepthYds: 28, yardages: { White: 160 } },
      { num: 10, par: 4, bearingDeg: 205, greenDepthYds: 32, yardages: { White: 315 } },
      { num: 11, par: 3, bearingDeg: 225, greenDepthYds: 28, yardages: { White: 145 } },
      { num: 12, par: 5, bearingDeg: 245, greenDepthYds: 36, yardages: { White: 440 } },
      { num: 13, par: 4, bearingDeg: 265, greenDepthYds: 32, yardages: { White: 405 } },
      { num: 14, par: 5, bearingDeg: 285, greenDepthYds: 36, yardages: { White: 470 } },
      { num: 15, par: 4, bearingDeg: 305, greenDepthYds: 32, yardages: { White: 385 } },
      { num: 16, par: 3, bearingDeg: 325, greenDepthYds: 28, yardages: { White: 135 } },
      { num: 17, par: 4, bearingDeg: 345, greenDepthYds: 32, yardages: { White: 330 } },
      { num: 18, par: 4, bearingDeg: 5, greenDepthYds: 32, yardages: { White: 390 } }
    ]
  }
};

const CourseMaps = {
  hasMap(courseId) {
    return Boolean(COURSE_MAPS[courseId]);
  },

  getCourse(courseId) {
    return COURSE_MAPS[courseId] || null;
  },

  /** Match pilot course by API id, manual name, or alias (e.g. "RTJ") */
  resolveCourseId(input) {
    if (!input) return null;
    const raw = String(input).trim();
    if (COURSE_MAPS[raw]) return raw;

    const s = raw.toLowerCase();
    for (const [id, course] of Object.entries(COURSE_MAPS)) {
      if (id.toLowerCase() === s) return id;
      const names = [course.name, course.displayName, ...(course.aliases || [])].filter(Boolean);
      for (const name of names) {
        const n = name.toLowerCase();
        if (s === n || s.includes(n) || n.includes(s)) return id;
      }
    }
    return null;
  },

  /** Build hole list with correct par for pilot courses (no OpenGolfAPI needed) */
  buildHolesFromMap(courseId, holeCount, nineSide) {
    const course = this.getCourse(courseId);
    if (!course?.holes?.length) return null;

    let cards = [...course.holes];
    if (holeCount === 9) {
      cards = nineSide === "back" ? cards.slice(9, 18) : cards.slice(0, 9);
    } else {
      cards = cards.slice(0, 18);
    }

    return cards.map((h) => ({
      holeNum: h.num,
      par: h.par,
      parFromMap: true
    }));
  },

  listPilotCourses() {
    return Object.entries(COURSE_MAPS).map(([id, c]) => ({
      id,
      name: c.displayName || c.name,
      city: c.city || ""
    }));
  },

  getHole(courseId, holeNum) {
    const c = this.getCourse(courseId);
    if (!c) return null;
    return c.holes.find((h) => h.num === holeNum) || null;
  },

  /** Match tee name from OpenGolfAPI picker to yardage key */
  resolveTeeKey(teeName) {
    if (!teeName) return "White";
    const t = teeName.trim();
    const keys = ["Gold", "Black", "Blue", "White", "Silver", "Red"];
    const hit = keys.find((k) => t.toLowerCase().startsWith(k.toLowerCase()));
    return hit || "White";
  },

  holeYardage(courseId, holeNum, teeName) {
    const hole = this.getHole(courseId, holeNum);
    if (!hole) return null;
    const key = this.resolveTeeKey(teeName);
    return hole.yardages[key] ?? hole.yardages.White ?? null;
  },

  schematicTeePoint(courseId, holeNum) {
    const course = this.getCourse(courseId);
    const hole = this.getHole(courseId, holeNum);
    if (!course || !hole) return null;
    const yardage = hole.yardages.White || 400;
    const green = SlouchGeo.destinationPoint(
      course.anchor.lat,
      course.anchor.lng,
      hole.bearingDeg,
      yardage
    );
    const tee = SlouchGeo.destinationPoint(
      course.anchor.lat,
      course.anchor.lng,
      hole.bearingDeg,
      -40
    );
    return { tee, green, bearingDeg: hole.bearingDeg, yardage };
  }
};
