# Graph Report - agent-a1ad0808ba13cab8e  (2026-12-01)

## Corpus Check
- 171 files · ~127,637 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 13 file(s) not represented in the graph (top: (none) 8, .glsl 3, .example 1)

## Summary
- 1429 nodes · 4224 edges · 63 communities (57 shown, 6 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 37 edges (avg confidence: 0.87)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `326fce67`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- fakeGateway.ts
- GiaThatRoom.jsx
- DemNayRoom.jsx
- Troi Air & Weather
- Icon
- GoRoiRoom.jsx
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
- math.js
- state.ts
- sky.js
- preact
- main.jsx
- http.ts
- evaluation.ts
- Quy tắc ứng xử
- CLAUDE.md
- types.ts
- App.tsx
- env.ts
- App.jsx
- Insight.tsx
- compilerOptions
- records.ts
- review.ts
- Shell.tsx
- compilerOptions
- Home.tsx
- Account.tsx
- supabase.test.ts
- RecordView.tsx
- shared.jsx
- aiGateway.ts
- passwordReset.test.ts
- Blooom — hệ thống thiết kế
- auth.ts
- main.tsx
- Không gian làm việc (`/app`)
- dev.mjs
- Chính sách bảo mật
- Hướng dẫn đóng góp
- oauth.ts
- scroll.js
- primitives.tsx
- AiGateway
- Chrome.jsx
- README.md
- TestClient
- prettier@^3.10.1
- ref_node_assert
- diff.ts
- kindOf
- Bắt đầu
- locatePassage

## God Nodes (most connected - your core abstractions)
1. `Icon()` - 52 edges
2. `preact` - 42 edges
3. `Icon()` - 38 edges
4. `authRoutes()` - 33 edges
5. `AppError` - 32 edges
6. `GiaThatRoom()` - 27 edges
7. `DemNayRoom()` - 27 edges
8. `Insight()` - 26 edges
9. `navigate()` - 24 edges
10. `link()` - 24 edges

## Surprising Connections (you probably didn't know these)
- `Chuyển động` --references--> `dwell()`  [INFERRED]
  DESIGN.md → src/landing/director.js
- `Bầu trời (`src/gl/`)` --references--> `inkFor()`  [INFERRED]
  DESIGN.md → src/gl/look.js
- `Không gian làm việc và máy chủ` --references--> `AppError`  [INFERRED]
  CONTRIBUTING.md → server/lib/errors.ts
- `Chuyển động` --references--> `useSmoothText()`  [INFERRED]
  DESIGN.md → src/workspace/lib/hooks.ts
- `Tiêu chuẩn mã nguồn` --references--> `useScene()`  [INFERRED]
  CONTRIBUTING.md → src/lib/hooks.js

## Import Cycles
- None detected.

## Communities (63 total, 6 thin omitted)

### Community 0 - "fakeGateway.ts"
Cohesion: 0.11
Nodes (14): concreteness(), FakeCall, FakeGateway, FakeGatewayOptions, Fault, noteFrom(), readBody(), reviewFor() (+6 more)

### Community 1 - "GiaThatRoom.jsx"
Cohesion: 0.13
Nodes (26): usePatch(), formatHours(), formatVnd(), formatVndShort(), nf0, nf1, parseClock(), parseVnd() (+18 more)

### Community 2 - "DemNayRoom.jsx"
Cohesion: 0.15
Nodes (22): areaPath(), smoothPath(), caffeineAt(), caffeineCurve(), DRINKS, fractionAt(), lastCallFor(), METABOLISM (+14 more)

### Community 3 - "Troi Air & Weather"
Cohesion: 0.12
Nodes (31): exportAll(), load(), save(), ACTIVITIES, AQI_BANDS, aqiBand(), bestWindow(), clamp100() (+23 more)

### Community 4 - "Icon"
Cohesion: 0.17
Nodes (25): prefetchRoom(), href(), linkHandler(), lerp(), addScene(), scroll, Chapter(), Closing() (+17 more)

### Community 5 - "GoRoiRoom.jsx"
Cohesion: 0.15
Nodes (18): releaseText(), formatClock(), pad2(), addDrink(), bedIcs(), addSub(), Dump(), GoRoiRoom() (+10 more)

### Community 6 - "ThoRoom.jsx"
Cohesion: 0.16
Nodes (17): BreathDemo(), LABELS, LENGTH, SIGH, breathAt(), cycleLength(), cyclesFor(), FEELINGS (+9 more)

### Community 7 - "Blooom"
Cohesion: 0.18
Nodes (11): Blooom, Các con số đứng trên đâu, Công nghệ, Cấu trúc dự án, Giấy phép, Hiệu năng, Không gian làm việc · `/app`, Sáu công cụ (+3 more)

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
Cohesion: 0.16
Nodes (17): useStored(), B, callHours(), expectedOccasions(), FREQUENCIES, remainingYears(), survival(), timeTogether() (+9 more)

### Community 16 - "look.js"
Cohesion: 0.08
Nodes (53): aerosol(), airlight(), BO, BR, CAM_R, chapman(), clamp01(), display() (+45 more)

### Community 17 - "math.js"
Cohesion: 0.16
Nodes (11): dampHour(), ease, hourDelta(), progress(), seg(), smoothstep(), window4(), wrapHour() (+3 more)

### Community 18 - "state.ts"
Cohesion: 0.07
Nodes (51): EvalStage, ReviewRequest, markStep(), aiStatus, applying, applyRewrite(), commitDelete(), ConfirmRequest (+43 more)

### Community 19 - "sky.js"
Cohesion: 0.10
Nodes (28): damp(), initPointer(), pointer, capQuality(), initQuality(), LEVELS, listeners, pinQuality() (+20 more)

### Community 20 - "preact"
Cohesion: 0.15
Nodes (23): preact, CHAPTERS, ACTIVITIES, AirDemo(), pick(), airScene, hazeFor(), ITEMS (+15 more)

### Community 21 - "main.jsx"
Cohesion: 0.11
Nodes (9): initScenes(), measure(), passProgress(), scenes, canvas, fonts, mounted, sheet (+1 more)

### Community 22 - "http.ts"
Cohesion: 0.08
Nodes (38): Không gian làm việc và máy chủ, App, bootstrap(), createApp(), createGateway(), readSession(), Database, Env (+30 more)

### Community 23 - "evaluation.ts"
Cohesion: 0.19
Nodes (18): asList(), asText(), CAP, field(), finalizeRecheck(), finalizeReview(), FinalRecheck, FinalReview (+10 more)

### Community 24 - "Quy tắc ứng xử"
Cohesion: 0.25
Nodes (7): Cam kết, Ghi nhận, Phạm vi áp dụng, Quy tắc ứng xử, Thực thi, Tiêu chuẩn, Trách nhiệm

### Community 26 - "types.ts"
Cohesion: 0.11
Nodes (30): KindId, AccountExport, AiStatusDTO, ApiError, ApiErrorBody, ApplyRewriteResult, EvalEvent, EvaluationDTO (+22 more)

### Community 27 - "App.tsx"
Cohesion: 0.08
Nodes (49): @preact/signals, App(), AuthBanner(), AuthLayout(), AuthPage(), submit(), DRAFTS, OAUTH_ERRORS (+41 more)

### Community 28 - "env.ts"
Cohesion: 0.11
Nodes (23): DELETE, GET, Handler, handler(), OPTIONS, PATCH, POST, PUT (+15 more)

### Community 29 - "App.jsx"
Cohesion: 0.19
Nodes (19): App(), byId(), INSTRUMENTS, suggestionFor(), LOADERS, ROOM_SKY, warm, RoomShell() (+11 more)

### Community 30 - "Insight.tsx"
Cohesion: 0.18
Nodes (25): Chuyển động, Criterion, bandOf(), Exhibit(), CriterionRow(), Insight(), review(), Points() (+17 more)

### Community 31 - "compilerOptions"
Cohesion: 0.10
Nodes (20): compilerOptions, forceConsistentCasingInFileNames, isolatedModules, jsx, jsxImportSource, lib, module, moduleResolution (+12 more)

### Community 32 - "records.ts"
Cohesion: 0.06
Nodes (60): aiEvaluations, EvaluationRow, oauthAccounts, rateLimits, recordRevisions, RecordRow, records, recordTasks (+52 more)

### Community 33 - "review.ts"
Cohesion: 0.19
Nodes (19): toPoint(), newId(), ChatMessage, criterionLine(), fence(), recheckMessages(), repairMessages(), reviewMessages() (+11 more)

### Community 34 - "Shell.tsx"
Cohesion: 0.12
Nodes (31): initial(), minutesUntil(), commonPrefix(), isTyping(), reduceMotion, useKey(), useMedia(), AccountButton() (+23 more)

### Community 35 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, forceConsistentCasingInFileNames, isolatedModules, lib, module, moduleResolution, noFallthroughCasesInSwitch, noImplicitOverride (+11 more)

### Community 36 - "Home.tsx"
Cohesion: 0.13
Nodes (19): EvaluationPoint, SHIMMER, Sparkline(), greeting(), today(), useAutoGrow(), useNow(), creating (+11 more)

### Community 37 - "Account.tsx"
Cohesion: 0.19
Nodes (18): diffStats(), AccountDrawer(), Danger(), remove(), Data(), download(), revoke(), Drawer() (+10 more)

### Community 38 - "supabase.test.ts"
Cohesion: 0.16
Nodes (13): DatabaseOptions, Migration, MIGRATIONS, DatabaseSsl, isSupabaseHost(), LOCAL_HOSTS, postgresConfig(), PostgresOptions (+5 more)

### Community 39 - "RecordView.tsx"
Cohesion: 0.09
Nodes (25): clock, dayMonth, fullDate, givenName(), isMac, MOD, startOfDay(), weekday (+17 more)

### Community 40 - "shared.jsx"
Cohesion: 0.19
Nodes (18): RFC-5545, doExport(), downloadFile(), createIcs(), escapeText(), fold(), icsDate(), nextAt() (+10 more)

### Community 41 - "aiGateway.ts"
Cohesion: 0.12
Nodes (19): AttemptResult, backoffDelay(), ChatMeta, ChatRequest, decodeHeader(), defaultRuntime, describe(), GatewayConfig (+11 more)

### Community 42 - "passwordReset.test.ts"
Cohesion: 0.12
Nodes (12): drizzle-orm, signUp(), openDatabase(), RowsResultHKT, migrate(), passwordResets, check(), forgot() (+4 more)

### Community 43 - "Blooom — hệ thống thiết kế"
Cohesion: 0.20
Nodes (10): Blooom — hệ thống thiết kế, Bầu trời (`src/gl/`), Bề mặt, Bố cục, Chuyển động, Chữ, Khoảng cách, Màu (+2 more)

### Community 44 - "auth.ts"
Cohesion: 0.07
Nodes (51): createAccount(), defaultWorkspaceName(), enabledProviders(), nameFromEmail(), normalizeEmail(), sessionPayload(), workspacesOf(), CURRENT (+43 more)

### Community 46 - "Không gian làm việc (`/app`)"
Cohesion: 0.25
Nodes (8): Bề mặt, Bố cục, Chữ, Khoảng cách và hình, Không gian làm việc (`/app`), Màu, Viết chữ, Ý tưởng

### Community 48 - "Chính sách bảo mật"
Cohesion: 0.22
Nodes (9): Báo cáo lỗ hổng, Chính sách bảo mật, Không gian làm việc (`/app`), Lưu ý cho người dùng, Những vấn đề đáng quan tâm, Phiên bản được hỗ trợ, Phạm vi, Sáu công cụ (trang chủ) (+1 more)

### Community 49 - "Hướng dẫn đóng góp"
Cohesion: 0.29
Nodes (7): Báo lỗi, Chuẩn bị môi trường, Hướng dẫn đóng góp, Kiểm tra trước khi gửi PR, Pull request, Quy trình làm việc, Quy ước commit

### Community 50 - "oauth.ts"
Cohesion: 0.18
Nodes (14): authorizeUrl(), credentialsFor(), exchangeCode(), getJson(), isProvider(), OAuthProfile, pkceChallenge(), providerFailed() (+6 more)

### Community 51 - "scroll.js"
Cohesion: 0.23
Nodes (13): clamp(), isTouch, listeners, motion, initScroll(), measure(), onScroll(), onWheel() (+5 more)

### Community 52 - "primitives.tsx"
Cohesion: 0.13
Nodes (30): KINDS, ago(), ElementRef, useLayer(), navigate(), Command, Palette(), PaletteDialog() (+22 more)

### Community 53 - "AiGateway"
Cohesion: 0.27
Nodes (4): AiGateway, Probe, ReviewDeps, AiState

### Community 54 - "Chrome.jsx"
Cohesion: 0.23
Nodes (12): Tiêu chuẩn mã nguồn, BASE, inkFor(), useFrame(), Clock(), DayRail(), DIGITS, Header() (+4 more)

### Community 55 - "README.md"
Cohesion: 0.22
Nodes (5): Cài đặt (5 phút), Các bảng, Khi thêm thay đổi cấu trúc, Mã hoá kết nối (SSL), Supabase — nơi lưu dữ liệu người dùng

### Community 58 - "ref_node_assert"
Cohesion: 0.25
Nodes (7): jsonCandidate(), NOTHING, Parsed, parsePartialJson(), readString(), readValue(), skipSpace()

### Community 59 - "diff.ts"
Cohesion: 0.33
Nodes (7): DiffOp, DiffPart, diffWords(), push(), regroup(), tidy(), tokenize()

### Community 60 - "kindOf"
Cohesion: 0.28
Nodes (6): criterionOf(), kindOf(), overallScore(), SCORE_BANDS, ScoreBand, KindTag()

### Community 61 - "Bắt đầu"
Cohesion: 0.50
Nodes (4): Bật phần AI, Bắt đầu, Lệnh, Triển khai

### Community 62 - "locatePassage"
Cohesion: 0.83
Nodes (4): locatePassage(), collapse(), fold(), isSpace()

## Knowledge Gaps
- **1 isolated node(s):** `RFC-5545`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 408 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **6 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `preact` connect `preact` to `GiaThatRoom.jsx`, `DemNayRoom.jsx`, `Troi Air & Weather`, `Icon`, `GoRoiRoom.jsx`, `ThoRoom.jsx`, `Package Metadata`, `dependencies`, `ConBaoNhieuRoom.jsx`, `main.jsx`, `App.tsx`, `App.jsx`, `Insight.tsx`, `Shell.tsx`, `Home.tsx`, `Account.tsx`, `RecordView.tsx`, `shared.jsx`, `main.tsx`, `primitives.tsx`, `Chrome.jsx`?**
  _High betweenness centrality (0.325) - this node is a cross-community bridge._
- **What connects `RFC-5545` to the rest of the system?**
  _1 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `fakeGateway.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.11333333333333333 - nodes in this community are weakly interconnected._
- **Why does `drizzle-orm` connect `passwordReset.test.ts` to `records.ts`, `review.ts`, `supabase.test.ts`, `Package Metadata`, `dependencies`, `auth.ts`, `http.ts`, `types.ts`?**
  _High betweenness centrality (0.029) - this node is a cross-community bridge._
- **Should `GiaThatRoom.jsx` be split into smaller, more focused modules?**
  _Cohesion score 0.13063063063063063 - nodes in this community are weakly interconnected._
- **Why does `scripts` connect `npm Scripts` to `Package Metadata`?**
  _High betweenness centrality (0.029) - this node is a cross-community bridge._
- **Should `Troi Air & Weather` be split into smaller, more focused modules?**
  _Cohesion score 0.12280701754385964 - nodes in this community are weakly interconnected._