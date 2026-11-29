# Graph Report - Blooom-Project  (2026-11-29)

## Corpus Check
- 92 files · ~53,862 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 10 file(s) not represented in the graph (top: (none) 7, .glsl 3)

## Summary
- 577 nodes · 1613 edges · 26 communities (23 shown, 3 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 17 edges (avg confidence: 0.87)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `eda2fc90`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- sky.js
- GiaThatRoom.jsx
- DemNayRoom.jsx
- Troi Air & Weather
- App Shell, Router & Chrome
- GoRoiRoom.jsx
- ThoRoom.jsx
- Blooom — hệ thống thiết kế
- ESLint Tooling
- Package Metadata
- Vercel Deploy Config
- npm Scripts
- Runtime Dependencies
- Vite Build Config
- Repository Info
- Prettier Dependency
- look.js
- math.js
- scroll.js
- main.jsx
- preact
- light.js
- addTick
- pointer.js
- Quy tắc ứng xử
- CLAUDE.md

## God Nodes (most connected - your core abstractions)
1. `Icon()` - 38 edges
2. `preact` - 27 edges
3. `DemNayRoom()` - 27 edges
4. `GiaThatRoom()` - 27 edges
5. `formatClock()` - 24 edges
6. `frameLook()` - 23 edges
7. `addTick()` - 21 edges
8. `ConBaoNhieuRoom()` - 21 edges
9. `ThoRoom()` - 21 edges
10. `clamp()` - 20 edges

## Surprising Connections (you probably didn't know these)
- `Bầu trời (`src/gl/`)` --references--> `inkFor()`  [INFERRED]
  DESIGN.md → src/gl/look.js
- `Chuyển động` --references--> `dwell()`  [INFERRED]
  DESIGN.md → src/landing/director.js
- `Tiêu chuẩn mã nguồn` --references--> `useScene()`  [INFERRED]
  CONTRIBUTING.md → src/lib/hooks.js
- `Tiêu chuẩn mã nguồn` --references--> `useFrame()`  [INFERRED]
  CONTRIBUTING.md → src/lib/hooks.js
- `LinkButton()` --calls--> `Icon()`  [EXTRACTED]
  src/ui/controls.jsx → src/ui/Icon.jsx

## Import Cycles
- None detected.

## Communities (26 total, 3 thin omitted)

### Community 0 - "sky.js"
Cohesion: 0.26
Nodes (8): capQuality(), pinQuality(), bakeNoise(), compile(), link(), startSky(), TIERS, UNIFORMS

### Community 1 - "GiaThatRoom.jsx"
Cohesion: 0.07
Nodes (46): formatHours(), formatVnd(), formatVndShort(), nf0, nf1, pad2(), parseClock(), parseVnd() (+38 more)

### Community 2 - "DemNayRoom.jsx"
Cohesion: 0.14
Nodes (21): areaPath(), smoothPath(), caffeineAt(), caffeineCurve(), DRINKS, fractionAt(), lastCallFor(), METABOLISM (+13 more)

### Community 3 - "Troi Air & Weather"
Cohesion: 0.11
Nodes (38): ACTIVITIES, AirDemo(), pick(), hazeFor(), sampleDay(), useStored(), load(), save() (+30 more)

### Community 4 - "App Shell, Router & Chrome"
Cohesion: 0.09
Nodes (58): Tiêu chuẩn mã nguồn, App(), byId(), INSTRUMENTS, suggestionFor(), LOADERS, prefetchRoom(), ROOM_SKY (+50 more)

### Community 5 - "GoRoiRoom.jsx"
Cohesion: 0.10
Nodes (33): RFC-5545, releaseText(), doClear(), doExport(), clearAll(), downloadFile(), exportAll(), createIcs() (+25 more)

### Community 6 - "ThoRoom.jsx"
Cohesion: 0.16
Nodes (18): BreathDemo(), LABELS, LENGTH, SIGH, usePatch(), breathAt(), cycleLength(), cyclesFor() (+10 more)

### Community 7 - "Blooom — hệ thống thiết kế"
Cohesion: 0.05
Nodes (34): Báo lỗi, Chuẩn bị môi trường, Hướng dẫn đóng góp, Kiểm tra trước khi gửi PR, Pull request, Quy trình làm việc, Quy ước commit, Blooom — hệ thống thiết kế (+26 more)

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

### Community 16 - "look.js"
Cohesion: 0.08
Nodes (55): aerosol(), airlight(), BO, BR, CAM_R, chapman(), clamp01(), display() (+47 more)

### Community 17 - "math.js"
Cohesion: 0.17
Nodes (10): dampHour(), ease, hourDelta(), progress(), seg(), smoothstep(), window4(), wrapHour() (+2 more)

### Community 18 - "scroll.js"
Cohesion: 0.26
Nodes (10): isTouch, listeners, motion, initScroll(), measure(), onScroll(), onWheel(), refreshScroll() (+2 more)

### Community 19 - "main.jsx"
Cohesion: 0.11
Nodes (9): initScenes(), measure(), passProgress(), scenes, canvas, fonts, mounted, sheet (+1 more)

### Community 20 - "preact"
Cohesion: 0.18
Nodes (18): preact, CHAPTERS, airScene, ITEMS, PriceDemo(), SleepDemo(), UntangleDemo(), VisitsDemo() (+10 more)

### Community 21 - "light.js"
Cohesion: 0.53
Nodes (5): onViewportChange(), frame(), lightPane(), measure(), panes

### Community 22 - "addTick"
Cohesion: 0.23
Nodes (9): initQuality(), LEVELS, listeners, quality, addTick(), clock, frame(), start() (+1 more)

### Community 23 - "pointer.js"
Cohesion: 0.67
Nodes (3): damp(), initPointer(), pointer

### Community 24 - "Quy tắc ứng xử"
Cohesion: 0.25
Nodes (7): Cam kết, Ghi nhận, Phạm vi áp dụng, Quy tắc ứng xử, Thực thi, Tiêu chuẩn, Trách nhiệm

## Knowledge Gaps
- **1 isolated node(s):** `RFC-5545`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 177 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `preact` connect `preact` to `GiaThatRoom.jsx`, `DemNayRoom.jsx`, `Troi Air & Weather`, `App Shell, Router & Chrome`, `GoRoiRoom.jsx`, `ThoRoom.jsx`, `Package Metadata`, `Runtime Dependencies`, `main.jsx`?**
  _High betweenness centrality (0.227) - this node is a cross-community bridge._
- **What connects `RFC-5545` to the rest of the system?**
  _1 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `GiaThatRoom.jsx` be split into smaller, more focused modules?**
  _Cohesion score 0.07259615384615385 - nodes in this community are weakly interconnected._
- **Why does `Tiêu chuẩn mã nguồn` connect `App Shell, Router & Chrome` to `Blooom — hệ thống thiết kế`?**
  _High betweenness centrality (0.071) - this node is a cross-community bridge._
- **Should `DemNayRoom.jsx` be split into smaller, more focused modules?**
  _Cohesion score 0.14112903225806453 - nodes in this community are weakly interconnected._
- **Why does `Icon()` connect `App Shell, Router & Chrome` to `GiaThatRoom.jsx`, `DemNayRoom.jsx`, `Troi Air & Weather`, `GoRoiRoom.jsx`, `ThoRoom.jsx`?**
  _High betweenness centrality (0.070) - this node is a cross-community bridge._
- **Should `Troi Air & Weather` be split into smaller, more focused modules?**
  _Cohesion score 0.11014492753623188 - nodes in this community are weakly interconnected._