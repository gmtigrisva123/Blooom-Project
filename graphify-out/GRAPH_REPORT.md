# Graph Report - Blooom-Project  (2026-11-29)

## Corpus Check
- 165 files · ~120,838 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 12 file(s) not represented in the graph (top: (none) 7, .glsl 3, .example 1)

## Summary
- 1365 nodes · 4000 edges · 58 communities (51 shown, 7 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 31 edges (avg confidence: 0.87)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `ce174211`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- fakeGateway.ts
- GiaThatRoom.jsx
- DemNayRoom.jsx
- Troi Air & Weather
- Chapter.jsx
- preact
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
- chapters.jsx
- main.jsx
- http.ts
- evaluation.ts
- Quy tắc ứng xử
- CLAUDE.md
- types.ts
- App.tsx
- api/index.ts
- Chrome.jsx
- Insight.tsx
- compilerOptions
- workspaces.ts
- review.ts
- Shell.tsx
- compilerOptions
- Home.tsx
- primitives.tsx
- supabase.test.ts
- RecordView.tsx
- ics.js
- GatewayError
- sessions.ts
- Blooom — hệ thống thiết kế
- auth.ts
- main.tsx
- Không gian làm việc (`/app`)
- dev.mjs
- Chính sách bảo mật
- Hướng dẫn đóng góp
- aiGateway.ts
- format.ts
- AiGateway
- prompts.ts
- Supabase — nơi lưu dữ liệu người dùng
- FakeGateway
- prettier@^3.10.1

## God Nodes (most connected - your core abstractions)
1. `Icon()` - 46 edges
2. `preact` - 41 edges
3. `Icon()` - 38 edges
4. `AppError` - 28 edges
5. `DemNayRoom()` - 27 edges
6. `GiaThatRoom()` - 27 edges
7. `authRoutes()` - 26 edges
8. `Insight()` - 26 edges
9. `formatClock()` - 24 edges
10. `frameLook()` - 23 edges

## Surprising Connections (you probably didn't know these)
- `Không gian làm việc và máy chủ` --references--> `AppError`  [INFERRED]
  CONTRIBUTING.md → server/lib/errors.ts
- `Bầu trời (`src/gl/`)` --references--> `inkFor()`  [INFERRED]
  DESIGN.md → src/gl/look.js
- `Chuyển động` --references--> `dwell()`  [INFERRED]
  DESIGN.md → src/landing/director.js
- `Chuyển động` --references--> `useSmoothText()`  [INFERRED]
  DESIGN.md → src/workspace/lib/hooks.ts
- `Tiêu chuẩn mã nguồn` --references--> `useScene()`  [INFERRED]
  CONTRIBUTING.md → src/lib/hooks.js

## Import Cycles
- None detected.

## Communities (58 total, 7 thin omitted)

### Community 0 - "fakeGateway.ts"
Cohesion: 0.14
Nodes (13): concreteness(), FakeCall, FakeGatewayOptions, Fault, noteFrom(), readBody(), reviewFor(), seeded() (+5 more)

### Community 1 - "GiaThatRoom.jsx"
Cohesion: 0.13
Nodes (29): ITEMS, PriceDemo(), usePatch(), formatHours(), formatNumber(), formatVnd(), formatVndShort(), nf0 (+21 more)

### Community 2 - "DemNayRoom.jsx"
Cohesion: 0.14
Nodes (24): SleepDemo(), useNow(), areaPath(), smoothPath(), caffeineAt(), caffeineCurve(), DRINKS, fractionAt() (+16 more)

### Community 3 - "Troi Air & Weather"
Cohesion: 0.11
Nodes (37): ACTIVITIES, AirDemo(), pick(), hazeFor(), sampleDay(), ACTIVITIES, AQI_BANDS, aqiBand() (+29 more)

### Community 4 - "Chapter.jsx"
Cohesion: 0.21
Nodes (19): LOADERS, prefetchRoom(), ROOM_SKY, warm, href(), linkHandler(), scroll, inkFor() (+11 more)

### Community 5 - "preact"
Cohesion: 0.10
Nodes (26): preact, releaseText(), doClear(), doExport(), useStored(), clearAll(), downloadFile(), exportAll() (+18 more)

### Community 6 - "ThoRoom.jsx"
Cohesion: 0.15
Nodes (20): Không gian làm việc và máy chủ, Tiêu chuẩn mã nguồn, BreathDemo(), LABELS, LENGTH, SIGH, useFrame(), breathAt() (+12 more)

### Community 7 - "Blooom"
Cohesion: 0.13
Nodes (15): Blooom, Bật phần AI, Bắt đầu, Các con số đứng trên đâu, Công nghệ, Cấu trúc dự án, Giấy phép, Hiệu năng (+7 more)

### Community 8 - "ESLint Tooling"
Cohesion: 0.13
Nodes (19): devDependencies, eslint@^9.39.5, eslint-config-prettier@^10.1.9, @eslint/js@^9.39.5, eslint-plugin-jsx-a11y@^6.10.2, eslint-plugin-react@^7.37.5, eslint-plugin-react-hooks@^7.1.1, globals@^17.14.0 (+11 more)

### Community 9 - "Package Metadata"
Cohesion: 0.10
Nodes (19): author, bugs, url, description, tsx@^4.23.15, @types/pg@^8.23.1, typescript@^6.0.3, engines (+11 more)

### Community 10 - "Vercel Deploy Config"
Cohesion: 0.13
Nodes (14): maxDuration, build, env, buildCommand, BASE_PATH, VITE_ON_VERCEL, framework, functions (+6 more)

### Community 11 - "npm Scripts"
Cohesion: 0.12
Nodes (17): scripts, build, build:server, dev, dev:ai-stub, dev:api, dev:web, format (+9 more)

### Community 12 - "dependencies"
Cohesion: 0.10
Nodes (20): dependencies, drizzle-orm@^0.45.4, @electric-sql/pglite@^0.6.1, @fontsource-variable/bricolage-grotesque@^5.3.0, @fontsource-variable/fraunces@^5.3.0, @fontsource-variable/geist@^5.3.0, @fontsource-variable/geist-mono@^5.3.0, hono@^4.13.23 (+12 more)

### Community 14 - "Repository Info"
Cohesion: 0.67
Nodes (3): repository, type, url

### Community 15 - "ConBaoNhieuRoom.jsx"
Cohesion: 0.13
Nodes (20): WEEKDAYS, B, callHours(), expectedOccasions(), FREQUENCIES, remainingYears(), survival(), timeTogether() (+12 more)

### Community 16 - "look.js"
Cohesion: 0.08
Nodes (55): aerosol(), airlight(), BO, BR, CAM_R, chapman(), clamp01(), display() (+47 more)

### Community 17 - "scroll.js"
Cohesion: 0.11
Nodes (25): clamp(), damp(), dampHour(), ease, hourDelta(), lerp(), progress(), seg() (+17 more)

### Community 18 - "state.ts"
Cohesion: 0.09
Nodes (51): excerpt(), titleFrom(), remove(), Data(), download(), revoke(), save(), save() (+43 more)

### Community 19 - "sky.js"
Cohesion: 0.10
Nodes (27): isTouch, listeners, motion, pointer, capQuality(), initQuality(), LEVELS, listeners (+19 more)

### Community 20 - "chapters.jsx"
Cohesion: 0.16
Nodes (12): CHAPTERS, airScene, UntangleDemo(), VisitsDemo(), figure(), Pane(), Range(), HANOI_WINTER (+4 more)

### Community 21 - "main.jsx"
Cohesion: 0.11
Nodes (10): addScene(), initScenes(), measure(), passProgress(), scenes, canvas, fonts, mounted (+2 more)

### Community 22 - "http.ts"
Cohesion: 0.11
Nodes (23): drizzle-orm, App, createApp(), readSession(), Database, DatabaseOptions, openDatabase(), RowsResultHKT (+15 more)

### Community 23 - "evaluation.ts"
Cohesion: 0.08
Nodes (36): asList(), asText(), CAP, field(), finalizeRecheck(), finalizeReview(), FinalRecheck, FinalReview (+28 more)

### Community 24 - "Quy tắc ứng xử"
Cohesion: 0.25
Nodes (7): Cam kết, Ghi nhận, Phạm vi áp dụng, Quy tắc ứng xử, Thực thi, Tiêu chuẩn, Trách nhiệm

### Community 26 - "types.ts"
Cohesion: 0.07
Nodes (38): signUp(), TestClient, KindId, AccountExport, AiStatusDTO, ApiError, ApiErrorBody, ApplyRewriteResult (+30 more)

### Community 27 - "App.tsx"
Cohesion: 0.13
Nodes (24): @preact/signals, App(), AuthPage(), submit(), DRAFTS, OAUTH_ERRORS, PROVIDERS, api (+16 more)

### Community 28 - "api/index.ts"
Cohesion: 0.11
Nodes (24): DELETE, GET, Handler, handler(), OPTIONS, PATCH, POST, PUT (+16 more)

### Community 29 - "Chrome.jsx"
Cohesion: 0.17
Nodes (25): App(), byId(), INSTRUMENTS, suggestionFor(), RoomShell(), BASE, navigate(), origin (+17 more)

### Community 30 - "Insight.tsx"
Cohesion: 0.15
Nodes (31): bandOf(), Exhibit(), CriterionRow(), Insight(), review(), Points(), Problem(), Progress() (+23 more)

### Community 31 - "compilerOptions"
Cohesion: 0.10
Nodes (20): compilerOptions, forceConsistentCasingInFileNames, isolatedModules, jsx, jsxImportSource, lib, module, moduleResolution (+12 more)

### Community 32 - "workspaces.ts"
Cohesion: 0.08
Nodes (43): createAccount(), defaultWorkspaceName(), enabledProviders(), normalizeEmail(), sessionPayload(), workspacesOf(), aiEvaluations, EvaluationRow (+35 more)

### Community 33 - "review.ts"
Cohesion: 0.11
Nodes (44): Db, RecordRow, ownedRecord(), ownedWorkspace(), toEvaluation(), toPoint(), toRecord(), toRevisionMeta() (+36 more)

### Community 34 - "Shell.tsx"
Cohesion: 0.08
Nodes (40): KINDS, givenName(), initial(), isTyping(), useKey(), Command, Palette(), PaletteDialog() (+32 more)

### Community 35 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, forceConsistentCasingInFileNames, isolatedModules, lib, module, moduleResolution, noFallthroughCasesInSwitch, noImplicitOverride (+11 more)

### Community 36 - "Home.tsx"
Cohesion: 0.11
Nodes (35): SHIMMER, Sparkline(), greeting(), today(), useAutoGrow(), useNow(), link(), paths (+27 more)

### Community 37 - "primitives.tsx"
Cohesion: 0.20
Nodes (17): commonPrefix(), ElementRef, reduceMotion, useLayer(), AccountDrawer(), Danger(), Drawer(), Password() (+9 more)

### Community 38 - "supabase.test.ts"
Cohesion: 0.19
Nodes (10): Migration, MIGRATIONS, isSupabaseHost(), LOCAL_HOSTS, PostgresOptions, resolveMode(), SSL_PARAMS, indent() (+2 more)

### Community 39 - "RecordView.tsx"
Cohesion: 0.12
Nodes (22): diffStats(), useMedia(), addTask(), missing, runs, saveStates, setSplitRatio(), splitRatio (+14 more)

### Community 40 - "ics.js"
Cohesion: 0.24
Nodes (14): RFC-5545, createIcs(), escapeText(), fold(), icsDate(), nextAt(), nextWeekday(), pad() (+6 more)

### Community 41 - "GatewayError"
Cohesion: 0.21
Nodes (7): decodeHeader(), describe(), GatewayError, messageOf(), parseRetryAfter(), toGatewayError(), streamJson()

### Community 42 - "sessions.ts"
Cohesion: 0.20
Nodes (11): ActiveSession, createSession(), deleteOtherSessions(), deleteSession(), hashToken(), sessions, UserRow, users (+3 more)

### Community 43 - "Blooom — hệ thống thiết kế"
Cohesion: 0.20
Nodes (10): Blooom — hệ thống thiết kế, Bầu trời (`src/gl/`), Bề mặt, Bố cục, Chuyển động, Chữ, Khoảng cách, Màu (+2 more)

### Community 44 - "auth.ts"
Cohesion: 0.09
Nodes (38): nameFromEmail(), authorizeUrl(), credentialsFor(), exchangeCode(), getJson(), isProvider(), OAuthProfile, pkceChallenge() (+30 more)

### Community 46 - "Không gian làm việc (`/app`)"
Cohesion: 0.22
Nodes (9): Bề mặt, Bố cục, Chuyển động, Chữ, Khoảng cách và hình, Không gian làm việc (`/app`), Màu, Viết chữ (+1 more)

### Community 48 - "Chính sách bảo mật"
Cohesion: 0.22
Nodes (9): Báo cáo lỗ hổng, Chính sách bảo mật, Không gian làm việc (`/app`), Lưu ý cho người dùng, Những vấn đề đáng quan tâm, Phiên bản được hỗ trợ, Phạm vi, Sáu công cụ (trang chủ) (+1 more)

### Community 49 - "Hướng dẫn đóng góp"
Cohesion: 0.29
Nodes (7): Báo lỗi, Chuẩn bị môi trường, Hướng dẫn đóng góp, Kiểm tra trước khi gửi PR, Pull request, Quy trình làm việc, Quy ước commit

### Community 51 - "aiGateway.ts"
Cohesion: 0.19
Nodes (12): AttemptResult, backoffDelay(), ChatMeta, ChatRequest, defaultRuntime, GatewayConfig, GatewayErrorCode, GatewayRuntime (+4 more)

### Community 52 - "format.ts"
Cohesion: 0.22
Nodes (9): ago(), clock, dayMonth, fullDate, isMac, MOD, startOfDay(), weekday (+1 more)

### Community 53 - "AiGateway"
Cohesion: 0.31
Nodes (3): AiGateway, Probe, AiState

### Community 54 - "prompts.ts"
Cohesion: 0.33
Nodes (7): ChatMessage, criterionLine(), fence(), recheckMessages(), repairMessages(), reviewMessages(), Criterion

### Community 55 - "Supabase — nơi lưu dữ liệu người dùng"
Cohesion: 0.33
Nodes (5): Cài đặt (5 phút), Các bảng, Khi thêm thay đổi cấu trúc, Mã hoá kết nối (SSL), Supabase — nơi lưu dữ liệu người dùng

## Knowledge Gaps
- **1 isolated node(s):** `RFC-5545`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 391 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **7 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `preact` connect `preact` to `GiaThatRoom.jsx`, `DemNayRoom.jsx`, `Troi Air & Weather`, `Chapter.jsx`, `Home.tsx`, `ThoRoom.jsx`, `primitives.tsx`, `Shell.tsx`, `Package Metadata`, `RecordView.tsx`, `dependencies`, `main.tsx`, `ConBaoNhieuRoom.jsx`, `chapters.jsx`, `main.jsx`, `App.tsx`, `Chrome.jsx`, `Insight.tsx`?**
  _High betweenness centrality (0.339) - this node is a cross-community bridge._
- **What connects `RFC-5545` to the rest of the system?**
  _1 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `fakeGateway.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.14285714285714285 - nodes in this community are weakly interconnected._
- **Why does `drizzle-orm` connect `http.ts` to `workspaces.ts`, `review.ts`, `supabase.test.ts`, `Package Metadata`, `sessions.ts`, `dependencies`, `auth.ts`, `types.ts`?**
  _High betweenness centrality (0.042) - this node is a cross-community bridge._
- **Should `GiaThatRoom.jsx` be split into smaller, more focused modules?**
  _Cohesion score 0.13170731707317074 - nodes in this community are weakly interconnected._
- **Why does `Blooom` connect `Blooom` to `CONTRIBUTING.md`?**
  _High betweenness centrality (0.038) - this node is a cross-community bridge._
- **Should `DemNayRoom.jsx` be split into smaller, more focused modules?**
  _Cohesion score 0.1443850267379679 - nodes in this community are weakly interconnected._