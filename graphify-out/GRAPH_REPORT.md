# Graph Report - Blooom-Project  (2026-11-29)

## Corpus Check
- 159 files · ~118,032 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 11 file(s) not represented in the graph (top: (none) 7, .glsl 3, .example 1)

## Summary
- 1342 nodes · 3949 edges · 52 communities (47 shown, 5 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 31 edges (avg confidence: 0.87)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `4da2e890`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- aiGateway.ts
- GiaThatRoom.jsx
- DemNayRoom.jsx
- Troi Air & Weather
- Chapter.jsx
- shared.jsx
- ThoRoom.jsx
- Blooom
- ESLint Tooling
- Package Metadata
- Vercel Deploy Config
- npm Scripts
- dependencies
- Vite Build Config
- Repository Info
- ConBaoNhieuRoom.jsx
- look.js
- scroll.js
- state.ts
- sky.js
- AirDemo.jsx
- main.jsx
- http.ts
- review.ts
- Quy tắc ứng xử
- CLAUDE.md
- types.ts
- preact
- app.ts
- App.jsx
- Insight.tsx
- compilerOptions
- records.ts
- account.ts
- Shell.tsx
- compilerOptions
- Home.tsx
- primitives.tsx
- client.ts
- oauth.ts
- Chrome.jsx
- navigate
- Palette.tsx
- Blooom — hệ thống thiết kế
- auth.ts
- main.tsx
- Không gian làm việc (`/app`)
- dev.mjs
- Chính sách bảo mật
- Hướng dẫn đóng góp
- Bắt đầu

## God Nodes (most connected - your core abstractions)
1. `Icon()` - 46 edges
2. `preact` - 41 edges
3. `Icon()` - 38 edges
4. `AppError` - 28 edges
5. `GiaThatRoom()` - 27 edges
6. `DemNayRoom()` - 27 edges
7. `authRoutes()` - 26 edges
8. `Insight()` - 26 edges
9. `formatClock()` - 24 edges
10. `frameLook()` - 23 edges

## Surprising Connections (you probably didn't know these)
- `Chuyển động` --references--> `useSmoothText()`  [INFERRED]
  DESIGN.md → src/workspace/lib/hooks.ts
- `Không gian làm việc và máy chủ` --references--> `AppError`  [INFERRED]
  CONTRIBUTING.md → server/lib/errors.ts
- `Bầu trời (`src/gl/`)` --references--> `inkFor()`  [INFERRED]
  DESIGN.md → src/gl/look.js
- `Chuyển động` --references--> `dwell()`  [INFERRED]
  DESIGN.md → src/landing/director.js
- `Tiêu chuẩn mã nguồn` --references--> `useScene()`  [INFERRED]
  CONTRIBUTING.md → src/lib/hooks.js

## Import Cycles
- None detected.

## Communities (52 total, 5 thin omitted)

### Community 0 - "aiGateway.ts"
Cohesion: 0.05
Nodes (37): AiGateway, AttemptResult, backoffDelay(), ChatMessage, ChatMeta, ChatRequest, decodeHeader(), defaultRuntime (+29 more)

### Community 1 - "GiaThatRoom.jsx"
Cohesion: 0.14
Nodes (20): formatHours(), formatVnd(), formatVndShort(), nf0, nf1, parseVnd(), habitCost(), hourlyRate() (+12 more)

### Community 2 - "DemNayRoom.jsx"
Cohesion: 0.15
Nodes (23): useNow(), areaPath(), smoothPath(), caffeineAt(), caffeineCurve(), DRINKS, fractionAt(), lastCallFor() (+15 more)

### Community 3 - "Troi Air & Weather"
Cohesion: 0.11
Nodes (34): useStored(), load(), save(), ACTIVITIES, AQI_BANDS, aqiBand(), bestWindow(), clamp100() (+26 more)

### Community 4 - "Chapter.jsx"
Cohesion: 0.17
Nodes (26): prefetchRoom(), href(), linkHandler(), lerp(), scroll, Chapter(), Closing(), DataControls() (+18 more)

### Community 5 - "shared.jsx"
Cohesion: 0.10
Nodes (29): RFC-5545, releaseText(), downloadFile(), createIcs(), escapeText(), fold(), icsDate(), nextAt() (+21 more)

### Community 6 - "ThoRoom.jsx"
Cohesion: 0.15
Nodes (19): BreathDemo(), LABELS, LENGTH, SIGH, usePatch(), breathAt(), cycleLength(), cyclesFor() (+11 more)

### Community 7 - "Blooom"
Cohesion: 0.18
Nodes (11): Blooom, Các con số đứng trên đâu, Công nghệ, Cấu trúc dự án, Giấy phép, Hiệu năng, Không gian làm việc · `/app`, Sáu công cụ (+3 more)

### Community 8 - "ESLint Tooling"
Cohesion: 0.13
Nodes (19): devDependencies, eslint@^9.39.5, eslint-config-prettier@^10.1.9, @eslint/js@^9.39.5, eslint-plugin-jsx-a11y@^6.10.2, eslint-plugin-react@^7.37.5, eslint-plugin-react-hooks@^7.1.1, globals@^17.14.0 (+11 more)

### Community 9 - "Package Metadata"
Cohesion: 0.09
Nodes (21): author, bugs, url, description, prettier@^3.10.1, tsx@^4.23.15, @types/node@^22.20.7, @types/pg@^8.23.1 (+13 more)

### Community 10 - "Vercel Deploy Config"
Cohesion: 0.13
Nodes (14): maxDuration, build, env, buildCommand, BASE_PATH, VITE_ON_VERCEL, framework, functions (+6 more)

### Community 11 - "npm Scripts"
Cohesion: 0.12
Nodes (16): scripts, build, build:server, dev, dev:ai-stub, dev:api, dev:web, format (+8 more)

### Community 12 - "dependencies"
Cohesion: 0.10
Nodes (21): dependencies, drizzle-orm@^0.45.4, @electric-sql/pglite@^0.6.1, @fontsource-variable/bricolage-grotesque@^5.3.0, @fontsource-variable/fraunces@^5.3.0, @fontsource-variable/geist@^5.3.0, @fontsource-variable/geist-mono@^5.3.0, hono@^4.13.23 (+13 more)

### Community 14 - "Repository Info"
Cohesion: 0.67
Nodes (3): repository, type, url

### Community 15 - "ConBaoNhieuRoom.jsx"
Cohesion: 0.14
Nodes (21): parseClock(), B, callHours(), expectedOccasions(), FREQUENCIES, remainingYears(), survival(), timeTogether() (+13 more)

### Community 16 - "look.js"
Cohesion: 0.08
Nodes (53): aerosol(), airlight(), BO, BR, CAM_R, chapman(), clamp01(), display() (+45 more)

### Community 17 - "scroll.js"
Cohesion: 0.14
Nodes (19): clamp(), damp(), dampHour(), ease, hourDelta(), progress(), seg(), smoothstep() (+11 more)

### Community 18 - "state.ts"
Cohesion: 0.07
Nodes (50): review(), addTask(), markStep(), applying, applyRewrite(), bootError, commitDelete(), details (+42 more)

### Community 19 - "sky.js"
Cohesion: 0.10
Nodes (28): isTouch, listeners, motion, capQuality(), initQuality(), LEVELS, listeners, pinQuality() (+20 more)

### Community 20 - "AirDemo.jsx"
Cohesion: 0.14
Nodes (23): CHAPTERS, ACTIVITIES, AirDemo(), pick(), airScene, hazeFor(), ITEMS, PriceDemo() (+15 more)

### Community 21 - "main.jsx"
Cohesion: 0.09
Nodes (13): addScene(), initScenes(), measure(), passProgress(), scenes, DEFAULTS, RATES, sky (+5 more)

### Community 22 - "http.ts"
Cohesion: 0.18
Nodes (13): hono, deleteExpiredSessions(), readSession(), clearSessionCookie(), cookieName(), currentSession(), requireUser(), setSessionCookie() (+5 more)

### Community 23 - "review.ts"
Cohesion: 0.06
Nodes (66): toPoint(), asList(), asText(), CAP, field(), finalizeRecheck(), finalizeReview(), FinalRecheck (+58 more)

### Community 24 - "Quy tắc ứng xử"
Cohesion: 0.25
Nodes (7): Cam kết, Ghi nhận, Phạm vi áp dụng, Quy tắc ứng xử, Thực thi, Tiêu chuẩn, Trách nhiệm

### Community 26 - "types.ts"
Cohesion: 0.06
Nodes (39): signUp(), TestClient, KindId, AccountExport, ApiError, ApiErrorBody, ApplyRewriteResult, EvalEvent (+31 more)

### Community 27 - "preact"
Cohesion: 0.14
Nodes (28): preact, App(), AuthPage(), DRAFTS, OAUTH_ERRORS, PROVIDERS, BASE, href() (+20 more)

### Community 28 - "app.ts"
Cohesion: 0.09
Nodes (26): DELETE, GET, OPTIONS, PATCH, POST, PUT, ready, zod (+18 more)

### Community 29 - "App.jsx"
Cohesion: 0.21
Nodes (18): App(), byId(), INSTRUMENTS, suggestionFor(), LOADERS, ROOM_SKY, warm, RoomShell() (+10 more)

### Community 30 - "Insight.tsx"
Cohesion: 0.15
Nodes (31): bandOf(), Exhibit(), CriterionRow(), Insight(), Points(), Problem(), Progress(), RewriteCard() (+23 more)

### Community 31 - "compilerOptions"
Cohesion: 0.10
Nodes (20): compilerOptions, forceConsistentCasingInFileNames, isolatedModules, jsx, jsxImportSource, lib, module, moduleResolution (+12 more)

### Community 32 - "records.ts"
Cohesion: 0.09
Nodes (36): ActiveSession, aiEvaluations, EvaluationRow, oauthAccounts, rateLimits, recordRevisions, RecordRow, records (+28 more)

### Community 33 - "account.ts"
Cohesion: 0.16
Nodes (26): workspacesOf(), deleteOtherSessions(), ownedRecord(), ownedWorkspace(), readBody(), toEvaluation(), toRecord(), toRevisionMeta() (+18 more)

### Community 34 - "Shell.tsx"
Cohesion: 0.10
Nodes (29): givenName(), initial(), commonPrefix(), isTyping(), reduceMotion, useKey(), useMedia(), AccountButton() (+21 more)

### Community 35 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, forceConsistentCasingInFileNames, isolatedModules, lib, module, moduleResolution, noFallthroughCasesInSwitch, noImplicitOverride (+11 more)

### Community 36 - "Home.tsx"
Cohesion: 0.11
Nodes (32): Kind, KINDS, Sparkline(), ago(), clock, dayMonth, fullDate, greeting() (+24 more)

### Community 37 - "primitives.tsx"
Cohesion: 0.14
Nodes (21): api, ElementRef, useLayer(), Danger(), Drawer(), Password(), Profile(), Usage() (+13 more)

### Community 38 - "client.ts"
Cohesion: 0.15
Nodes (15): drizzle-orm, createAccount(), defaultWorkspaceName(), enabledProviders(), normalizeEmail(), sessionPayload(), DatabaseOptions, Db (+7 more)

### Community 39 - "oauth.ts"
Cohesion: 0.18
Nodes (14): authorizeUrl(), credentialsFor(), exchangeCode(), getJson(), isProvider(), OAuthProfile, pkceChallenge(), providerFailed() (+6 more)

### Community 40 - "Chrome.jsx"
Cohesion: 0.18
Nodes (16): Không gian làm việc và máy chủ, Tiêu chuẩn mã nguồn, BASE, scrollToY(), inkFor(), tour(), useFrame(), Clock() (+8 more)

### Community 41 - "navigate"
Cohesion: 0.20
Nodes (20): submit(), navigate(), remove(), Data(), download(), revoke(), save(), save() (+12 more)

### Community 42 - "Palette.tsx"
Cohesion: 0.17
Nodes (14): Command, PaletteDialog(), choose(), close(), onKey(), paletteOpen, resolvedTheme, toggleSidebar() (+6 more)

### Community 43 - "Blooom — hệ thống thiết kế"
Cohesion: 0.20
Nodes (10): Blooom — hệ thống thiết kế, Bầu trời (`src/gl/`), Bề mặt, Bố cục, Chuyển động, Chữ, Khoảng cách, Màu (+2 more)

### Community 44 - "auth.ts"
Cohesion: 0.11
Nodes (29): nameFromEmail(), CURRENT, derive(), hashPassword(), needsRehash(), Params, parse(), TEST_PARAMS (+21 more)

### Community 46 - "Không gian làm việc (`/app`)"
Cohesion: 0.22
Nodes (9): Bề mặt, Bố cục, Chuyển động, Chữ, Khoảng cách và hình, Không gian làm việc (`/app`), Màu, Viết chữ (+1 more)

### Community 48 - "Chính sách bảo mật"
Cohesion: 0.22
Nodes (9): Báo cáo lỗ hổng, Chính sách bảo mật, Không gian làm việc (`/app`), Lưu ý cho người dùng, Những vấn đề đáng quan tâm, Phiên bản được hỗ trợ, Phạm vi, Sáu công cụ (trang chủ) (+1 more)

### Community 49 - "Hướng dẫn đóng góp"
Cohesion: 0.29
Nodes (7): Báo lỗi, Chuẩn bị môi trường, Hướng dẫn đóng góp, Kiểm tra trước khi gửi PR, Pull request, Quy trình làm việc, Quy ước commit

### Community 51 - "Bắt đầu"
Cohesion: 0.50
Nodes (4): Bật phần AI, Bắt đầu, Lệnh, Triển khai

## Knowledge Gaps
- **1 isolated node(s):** `RFC-5545`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 387 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **5 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `preact` connect `preact` to `GiaThatRoom.jsx`, `DemNayRoom.jsx`, `Troi Air & Weather`, `Chapter.jsx`, `shared.jsx`, `ThoRoom.jsx`, `Package Metadata`, `dependencies`, `ConBaoNhieuRoom.jsx`, `state.ts`, `AirDemo.jsx`, `main.jsx`, `types.ts`, `App.jsx`, `Insight.tsx`, `Shell.tsx`, `Home.tsx`, `primitives.tsx`, `Chrome.jsx`, `Palette.tsx`, `main.tsx`?**
  _High betweenness centrality (0.367) - this node is a cross-community bridge._
- **What connects `RFC-5545` to the rest of the system?**
  _1 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `aiGateway.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.051923076923076926 - nodes in this community are weakly interconnected._
- **Why does `drizzle-orm` connect `client.ts` to `records.ts`, `account.ts`, `Package Metadata`, `dependencies`, `auth.ts`, `http.ts`, `review.ts`, `types.ts`, `app.ts`?**
  _High betweenness centrality (0.025) - this node is a cross-community bridge._
- **Should `GiaThatRoom.jsx` be split into smaller, more focused modules?**
  _Cohesion score 0.14112903225806453 - nodes in this community are weakly interconnected._
- **Why does `Blooom` connect `Blooom` to `CONTRIBUTING.md`, `Bắt đầu`?**
  _High betweenness centrality (0.020) - this node is a cross-community bridge._
- **Should `DemNayRoom.jsx` be split into smaller, more focused modules?**
  _Cohesion score 0.14717741935483872 - nodes in this community are weakly interconnected._