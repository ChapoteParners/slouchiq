# SlouchIQ — Golf Round Tracker

Track **playable golf** hole-by-hole with ✓ and ✗. After each round, get your **top 3 focuses** mapped to **Ball Striking**, **Course Management**, and **Mental Game** — plus coaching direction on what to work on.

No questionnaire. Open the app → **Start Round** → search course & tees via OpenGolfAPI.

---

## What each file does

| File | Purpose |
|------|---------|
| `index.html` | Screens: home, hole log, post-round, results, history, clubs |
| `css/style.css` | Dark mobile UI, ✓/✗ buttons, layout |
| `js/app.js` | Navigation, events, home dashboard |
| `js/round.js` | Hole-by-hole logging |
| `js/scoring.js` | ✓/✗ rules and stat math |
| `js/analysis.js` | Top 3 focuses, trends (last 5 & 10), coach hints |
| `js/clubs.js` | Club distance tracker → tee distance ranges |
| `js/storage.js` | Saves data in your browser (`localStorage`) |
| `js/data.js` | Labels, checklist items, coach copy |

---

## How to run

1. Open File Explorer → `slouchiq` folder  
2. Double-click **`index.html`**  
3. Click **Start Round**

**Reset all data** (browser console, F12):

```javascript
SlouchStorage.reset(); location.reload();
```

---

## Tracking rules (summary)

### Tee (Par 4 & 5 only — Par 3 uses approach only)
- **Distance ✓/✗** — vs your Driver range from Clubs tab (~12.5% loss = ✗)
- **Playability ✓/✗** — fairway or good miss vs trouble

### Approach
- ✓ = green or playable miss (~15–20 yd wedge path)
- ✗ = bunker, nasty short-sided, low chance inside 15–20 ft

### Wedge
- Every wedge attempt; ✓ = inside/equal 20 ft

### Putting
- Total putts, 3-putt per hole
- 3–6 ft and 6–10 ft: **Made** (0 or 1) and **Attempts** on separate lines

### During the round
- **Hole grid** at top — tap any hole number to jump back/forward
- **✗ reasons** appear for tee, approach, and wedge only (quick-tap chips)

### History
- **Delete round** — removes from history and trends (mock rounds, bad data, etc.)

### Post-round (~2 min)
- Strategic mistake checklist (counts)
- Mental score + blow-up holes
- Optional tags: Striking / Management / Mental on red shots

### Results
- **Top 3 only** — worst stats drive the list
- Trends: **last 5** and **last 10** rounds (all history kept)

---

## Expand later

- Native app (Capacitor / React Native)
- Cloud sync + accounts
- Practice plan tied to top 3
- Export round PDF for your coach

---

Built for amateur golfers who want **specific weaknesses**, not generic tips.
