/**
 * data.js — SlouchIQ labels, categories, coach hints, strategic checklist
 */

const SLOUCH_DATA = {
  categories: {
    ballStriking: "Ball Striking",
    courseManagement: "Course Management",
    mentalGame: "Mental Game"
  },

  /** Maps tracking areas to parent category */
  areaCategory: {
    teeDistance: "ballStriking",
    teePlayability: "ballStriking",
    approach: "ballStriking",
    wedge: "ballStriking",
    putting: "ballStriking",
    strategic: "courseManagement",
    mental: "mentalGame"
  },

  strategicMistakes: [
    { id: "elevation", label: "Forgot elevation change" },
    { id: "wind", label: "Ignored wind conditions" },
    { id: "hero", label: "Tried a hero shot" },
    { id: "wrongClub", label: "Wrong club selection" },
    { id: "wrongTarget", label: "Wrong target / aim line" },
    { id: "aggressivePin", label: "Attacked pin when shouldn't" },
    { id: "noLayup", label: "Didn't lay up when needed" }
  ],

  coachHints: {
    ballStriking: {
      teeDistance: "Look for a coach who focuses on contact quality and consistent distance — not just swing speed.",
      teePlayability: "Work with someone who teaches shot shape and dispersion control off the tee.",
      approach: "Find a coach who trains approach strategy — miss patterns and proximity, not just GIR.",
      wedge: "Short-game specialist: wedge distance control and landing spots inside 20 feet.",
      putting: "Putting coach or instructor strong on lag putting and short-putt routine (3–10 ft)."
    },
    courseManagement: {
      default: "Seek a playing lesson pro who teaches course strategy — club selection, targets, and risk/reward."
    },
    mentalGame: {
      default: "Look for a mental performance coach or instructor who builds pre-shot routine, commitment, and reset habits."
    }
  },

  areaLabels: {
    teeDistance: "Tee distance",
    teePlayability: "Tee playability",
    approach: "Approach playability",
    wedge: "Wedge proximity (20 ft)",
    putting: "Putting",
    strategic: "Strategic decisions",
    mental: "Mental process"
  },

  clubs: [
    "Driver", "3 Wood", "5 Wood", "4 Iron", "5 Iron", "6 Iron",
    "7 Iron", "8 Iron", "9 Iron", "PW", "GW", "SW", "LW"
  ],

  /** Distance loss threshold vs personal average */
  distanceLossPct: 0.125,

  /** Default driver range if no club data */
  defaultDriverRange: { min: 200, max: 260 },

  /** Quick-tap reasons when marking ✗ (tee / approach / wedge only) */
  redReasons: {
    teeDistance: [
      { id: "short", label: "Too short vs normal" },
      { id: "long", label: "Way long / through fairway" },
      { id: "contact", label: "Bad strike (thin/heavy)" }
    ],
    teePlayability: [
      { id: "trees", label: "In trees / punch-out" },
      { id: "bunker", label: "Fairway bunker" },
      { id: "ob", label: "OB / lost ball" },
      { id: "rough", label: "Deep rough / penalty area" },
      { id: "blocked", label: "No clear path to green" }
    ],
    approach: [
      { id: "bunker", label: "In bunker" },
      { id: "shortSided", label: "Short-sided / tough up-and-down" },
      { id: "long", label: "Long / wrong level" },
      { id: "contact", label: "Bad strike" },
      { id: "water", label: "Water / penalty" }
    ],
    wedge: [
      { id: "distance", label: "Outside 20 ft" },
      { id: "contact", label: "Bad strike" },
      { id: "wrongClub", label: "Wrong club / shot choice" }
    ]
  }
};
