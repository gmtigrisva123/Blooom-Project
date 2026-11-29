# Graph Report - Blooom-Project  (2026-11-29)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 481 nodes · 1517 edges · 16 communities (14 shown, 2 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 6 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `72259c81`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- WebGL Sky & Scroll Engine
- Gia That Money & Controls
- Landing Chapters & Math
- Troi Air & Weather
- App Shell, Router & Chrome
- Dem Nay Sleep & Caffeine
- Storage, ICS & Privacy
- Tho Breathing Room
- ESLint Tooling
- Package Metadata
- Vercel Deploy Config
- npm Scripts
- Runtime Dependencies
- Vite Build Config
- Repository Info
- Prettier Dependency

## God Nodes (most connected - your core abstractions)
1. `Icon()` - 39 edges
2. `preact` - 28 edges
3. `GiaThatRoom()` - 27 edges
4. `DemNayRoom()` - 27 edges
5. `formatClock()` - 26 edges
6. `lerp()` - 22 edges
7. `seg()` - 22 edges
8. `Chapter()` - 22 edges
9. `clamp()` - 21 edges
10. `ConBaoNhieuRoom()` - 21 edges

## Surprising Connections (you probably didn't know these)
- `start()` --calls--> `scrollToY()`  [EXTRACTED]
  src/landing/Hero.jsx → src/engine/scroll.js
- `choreo()` --calls--> `seg()`  [EXTRACTED]
  src/landing/chapters/GiaThatChapter.jsx → src/engine/math.js
- `LinkButton()` --calls--> `Icon()`  [EXTRACTED]
  src/ui/controls.jsx → src/ui/Icon.jsx
- `Chapter()` --calls--> `clamp()`  [EXTRACTED]
  src/landing/Chapter.jsx → src/engine/math.js
- `ThoChapter()` --calls--> `clamp()`  [EXTRACTED]
  src/landing/chapters/ThoChapter.jsx → src/engine/math.js

## Import Cycles
- None detected.

## Communities (16 total, 2 thin omitted)

### Community 0 - "WebGL Sky & Scroll Engine"
Cohesion: 0.05
Nodes (56): clamp(), damp(), isTouch, listeners, motion, initPointer(), pointer, capQuality() (+48 more)

### Community 1 - "Gia That Money & Controls"
Cohesion: 0.07
Nodes (52): GiaThatChapter(), choreo(), inst, ITEMS, SAMPLE, formatHours(), formatNumber(), formatVnd() (+44 more)

### Community 2 - "Landing Chapters & Math"
Cohesion: 0.09
Nodes (51): linkHandler(), dampHour(), ease, hourDelta(), lerp(), progress(), rng(), seg() (+43 more)

### Community 3 - "Troi Air & Weather"
Cohesion: 0.08
Nodes (46): addScene(), releaseText(), useStored(), load(), save(), ACTIVITIES, AQI_BANDS, aqiBand() (+38 more)

### Community 4 - "App Shell, Router & Chrome"
Cohesion: 0.10
Nodes (41): preact, App(), byId(), INSTRUMENTS, suggestionFor(), LOADERS, prefetchRoom(), ROOM_SKY (+33 more)

### Community 5 - "Dem Nay Sleep & Caffeine"
Cohesion: 0.14
Nodes (25): DemNayChapter(), DOSES, inst, areaPath(), smoothPath(), caffeineAt(), caffeineCurve(), DRINKS (+17 more)

### Community 6 - "Storage, ICS & Privacy"
Cohesion: 0.15
Nodes (22): RFC-5545, doClear(), doExport(), clearAll(), downloadFile(), exportAll(), createIcs(), escapeText() (+14 more)

### Community 7 - "Tho Breathing Room"
Cohesion: 0.20
Nodes (14): usePatch(), breathAt(), cycleLength(), cyclesFor(), FEELINGS, inOutSine(), patternById(), PATTERNS (+6 more)

### Community 8 - "ESLint Tooling"
Cohesion: 0.17
Nodes (15): devDependencies, eslint@^9.39.5, eslint-config-prettier@^10.1.9, @eslint/js@^9.39.5, eslint-plugin-jsx-a11y@^6.10.2, eslint-plugin-react@^7.37.5, eslint-plugin-react-hooks@^7.1.1, globals@^17.14.0 (+7 more)

### Community 9 - "Package Metadata"
Cohesion: 0.14
Nodes (13): author, bugs, url, description, engines, node, homepage, keywords (+5 more)

### Community 10 - "Vercel Deploy Config"
Cohesion: 0.17
Nodes (11): build, env, buildCommand, BASE_PATH, VITE_ON_VERCEL, framework, headers, installCommand (+3 more)

### Community 11 - "npm Scripts"
Cohesion: 0.20
Nodes (10): scripts, build, dev, format, format:check, lint, lint:fix, preview (+2 more)

### Community 12 - "Runtime Dependencies"
Cohesion: 0.33
Nodes (6): dependencies, @fontsource-variable/bricolage-grotesque@^5.3.0, @fontsource-variable/fraunces@^5.3.0, preact@^11.2.0, @fontsource-variable/bricolage-grotesque, @fontsource-variable/fraunces

### Community 14 - "Repository Info"
Cohesion: 0.67
Nodes (3): repository, type, url

## Knowledge Gaps
- **1 isolated node(s):** `RFC-5545`
  These have ≤1 connection - possible missing edges. (Counts symbols only; 129 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `preact` connect `App Shell, Router & Chrome` to `WebGL Sky & Scroll Engine`, `Gia That Money & Controls`, `Landing Chapters & Math`, `Troi Air & Weather`, `Dem Nay Sleep & Caffeine`, `Storage, ICS & Privacy`, `Tho Breathing Room`, `Package Metadata`, `Runtime Dependencies`?**
  _High betweenness centrality (0.256) - this node is a cross-community bridge._
- **What connects `RFC-5545` to the rest of the system?**
  _1 weakly-connected nodes found - possible missing edges._
- **Should `WebGL Sky & Scroll Engine` be split into smaller, more focused modules?**
  _Cohesion score 0.0519311911716975 - nodes in this community are weakly interconnected._
- **Why does `Icon()` connect `Troi Air & Weather` to `Gia That Money & Controls`, `Landing Chapters & Math`, `App Shell, Router & Chrome`, `Dem Nay Sleep & Caffeine`, `Tho Breathing Room`?**
  _High betweenness centrality (0.069) - this node is a cross-community bridge._
- **Should `Gia That Money & Controls` be split into smaller, more focused modules?**
  _Cohesion score 0.06735159817351598 - nodes in this community are weakly interconnected._
- **Why does `scripts` connect `npm Scripts` to `Package Metadata`?**
  _High betweenness centrality (0.036) - this node is a cross-community bridge._
- **Should `Landing Chapters & Math` be split into smaller, more focused modules?**
  _Cohesion score 0.09471153846153846 - nodes in this community are weakly interconnected._