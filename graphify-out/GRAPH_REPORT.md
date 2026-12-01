# Graph Report - Blooom-Project  (2026-12-01)

## Corpus Check
- 194 files · ~146,965 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 12 file(s) not represented in the graph (top: (none) 7, .glsl 3, .example 1)

## Summary
- 1584 nodes · 4655 edges · 70 communities (66 shown, 4 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 39 edges (avg confidence: 0.87)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `40712565`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- fakeGateway.ts
- GiaThatRoom.jsx
- DemNayRoom.jsx
- TroiRoom.jsx
- Icon
- Press.jsx
- ThoRoom.jsx
- Blooom
- ESLint Tooling
- Package Metadata
- Vercel Deploy Config
- npm Scripts
- dependencies
- press-assets.mjs
- Repository Info
- GoRoiRoom.jsx
- look.js
- math.js
- state.ts
- review.ts
- PriceDemo.jsx
- sky.js
- PageShell.jsx
- evaluation.ts
- Quy tắc ứng xử
- CLAUDE.md
- types.ts
- App.tsx
- app.ts
- passwordReset.test.ts
- Insight.tsx
- compilerOptions
- auth.ts
- records.ts
- Shell.tsx
- compilerOptions
- site.test.ts
- Account.tsx
- app.ts
- Chrome.jsx
- ics.js
- aiGateway.ts
- format.ts
- Blooom — hệ thống thiết kế
- AppError
- main.tsx
- Ra mắt Blooom: sáu công cụ nhỏ, miễn phí, cho một ngày dễ thở hơn
- dev.mjs
- Chính sách bảo mật
- Hướng dẫn đóng góp
- main.jsx
- ref_node_assert
- Home.tsx
- client.ts
- passwordReset.test.ts
- CONTRIBUTING.md
- vite.config.js
- devDependencies
- Blooom — Thông tin nhanh
- Trước ngày ra mắt
- shared.test.ts
- primitives.tsx
- Không gian làm việc (`/app`)
- http.ts
- supabase.test.ts
- ConBaoNhieuRoom.jsx
- diff.ts
- postgresConfig.ts
- 6.1.0 — Tháng 12 năm 2026 · Sẵn sàng ra mắt

## God Nodes (most connected - your core abstractions)
1. `Icon()` - 52 edges
2. `Icon()` - 50 edges
3. `preact` - 46 edges
4. `authRoutes()` - 33 edges
5. `AppError` - 32 edges
6. `DemNayRoom()` - 27 edges
7. `GiaThatRoom()` - 27 edges
8. `Insight()` - 26 edges
9. `formatClock()` - 24 edges
10. `navigate()` - 24 edges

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

## Communities (70 total, 4 thin omitted)

### Community 0 - "fakeGateway.ts"
Cohesion: 0.11
Nodes (14): concreteness(), FakeCall, FakeGateway, FakeGatewayOptions, Fault, noteFrom(), readBody(), reviewFor() (+6 more)

### Community 1 - "GiaThatRoom.jsx"
Cohesion: 0.13
Nodes (27): formatClock(), formatHours(), formatVnd(), formatVndShort(), nf0, nf1, pad2(), parseClock() (+19 more)

### Community 2 - "DemNayRoom.jsx"
Cohesion: 0.15
Nodes (23): useNow(), areaPath(), smoothPath(), caffeineAt(), caffeineCurve(), DRINKS, fractionAt(), lastCallFor() (+15 more)

### Community 3 - "TroiRoom.jsx"
Cohesion: 0.11
Nodes (32): useStored(), load(), save(), ACTIVITIES, AQI_BANDS, aqiBand(), bestWindow(), clamp100() (+24 more)

### Community 4 - "Icon"
Cohesion: 0.19
Nodes (21): LOADERS, prefetchRoom(), ROOM_SKY, warm, lerp(), scroll, Chapter(), Closing() (+13 more)

### Community 5 - "Press.jsx"
Cohesion: 0.10
Nodes (37): REPO_URL, CONTACT_EMAIL, ISSUES_URL, LAUNCHED, OPERATOR, PRESS_EMAIL, REPO, SECURITY_URL (+29 more)

### Community 6 - "ThoRoom.jsx"
Cohesion: 0.19
Nodes (15): usePatch(), breathAt(), cycleLength(), cyclesFor(), FEELINGS, inOutSine(), patternById(), PATTERNS (+7 more)

### Community 7 - "Blooom"
Cohesion: 0.12
Nodes (16): Blooom, Bật phần AI, Bắt đầu, Các con số đứng trên đâu, Công nghệ, Cấu trúc dự án, Giấy phép, Giới thiệu, báo chí và pháp lý (+8 more)

### Community 8 - "ESLint Tooling"
Cohesion: 0.13
Nodes (14): eslint-config-prettier@^10.1.9, @eslint/js@^9.39.5, eslint-plugin-jsx-a11y@^6.10.2, eslint-plugin-react@^7.37.5, eslint-plugin-react-hooks@^7.1.1, globals@^17.14.0, typescript-eslint@^8.74.0, eslint-config-prettier (+6 more)

### Community 9 - "Package Metadata"
Cohesion: 0.14
Nodes (13): author, bugs, url, description, engines, node, homepage, keywords (+5 more)

### Community 10 - "Vercel Deploy Config"
Cohesion: 0.12
Nodes (15): maxDuration, build, env, buildCommand, BASE_PATH, VITE_ON_VERCEL, framework, functions (+7 more)

### Community 11 - "npm Scripts"
Cohesion: 0.11
Nodes (18): scripts, build, build:server, dev, dev:ai-stub, dev:api, dev:web, format (+10 more)

### Community 12 - "dependencies"
Cohesion: 0.10
Nodes (20): dependencies, drizzle-orm@^0.45.4, @electric-sql/pglite@^0.6.1, @fontsource-variable/bricolage-grotesque@^5.3.0, @fontsource-variable/fraunces@^5.3.0, @fontsource-variable/geist@^5.3.0, @fontsource-variable/geist-mono@^5.3.0, hono@^4.13.23 (+12 more)

### Community 13 - "press-assets.mjs"
Cohesion: 0.13
Nodes (19): args, BASE, logos(), MORNING, newPage(), OG_DIR, ONLY, PAGES (+11 more)

### Community 14 - "Repository Info"
Cohesion: 0.67
Nodes (3): repository, type, url

### Community 15 - "GoRoiRoom.jsx"
Cohesion: 0.19
Nodes (14): releaseText(), addDrink(), addSub(), Dump(), GoRoiRoom(), PROMPTS, Rest(), copy() (+6 more)

### Community 16 - "look.js"
Cohesion: 0.08
Nodes (55): aerosol(), airlight(), BO, BR, CAM_R, chapman(), clamp01(), display() (+47 more)

### Community 17 - "math.js"
Cohesion: 0.24
Nodes (8): dampHour(), ease, hourDelta(), progress(), seg(), smoothstep(), window4(), wrapHour()

### Community 18 - "state.ts"
Cohesion: 0.08
Nodes (49): addTask(), adoptStep(), markStep(), applying, applyRewrite(), bootError, commitDelete(), details (+41 more)

### Community 19 - "review.ts"
Cohesion: 0.19
Nodes (20): toPoint(), criterionLine(), fence(), recheckMessages(), repairMessages(), reviewMessages(), Emit, EMPTY (+12 more)

### Community 20 - "PriceDemo.jsx"
Cohesion: 0.13
Nodes (27): preact, CHAPTERS, ACTIVITIES, AirDemo(), pick(), airScene, hazeFor(), BreathDemo() (+19 more)

### Community 21 - "sky.js"
Cohesion: 0.07
Nodes (44): clamp(), damp(), isTouch, listeners, motion, initPointer(), pointer, capQuality() (+36 more)

### Community 22 - "PageShell.jsx"
Cohesion: 0.13
Nodes (34): App(), byId(), INSTRUMENTS, suggestionFor(), applyMeta(), HOME_META, lowerFirst(), metaFor() (+26 more)

### Community 23 - "evaluation.ts"
Cohesion: 0.15
Nodes (21): asList(), asText(), CAP, field(), finalizeRecheck(), finalizeReview(), FinalRecheck, FinalReview (+13 more)

### Community 24 - "Quy tắc ứng xử"
Cohesion: 0.25
Nodes (7): Cam kết, Ghi nhận, Phạm vi áp dụng, Quy tắc ứng xử, Thực thi, Tiêu chuẩn, Trách nhiệm

### Community 26 - "types.ts"
Cohesion: 0.07
Nodes (37): TestClient, KindId, AccountExport, AiStatusDTO, ApiError, ApiErrorBody, ApplyRewriteResult, EvalEvent (+29 more)

### Community 27 - "App.tsx"
Cohesion: 0.09
Nodes (51): @preact/signals, App(), AuthBanner(), AuthLayout(), AuthPage(), submit(), DRAFTS, OAUTH_ERRORS (+43 more)

### Community 28 - "app.ts"
Cohesion: 0.10
Nodes (25): DELETE, GET, Handler, handler(), OPTIONS, PATCH, POST, PUT (+17 more)

### Community 29 - "passwordReset.test.ts"
Cohesion: 0.15
Nodes (13): Status, C, escapeHtml(), passwordResetEmail(), PasswordResetEmailInput, consoleMailer(), createMailer(), mailDisabled() (+5 more)

### Community 30 - "Insight.tsx"
Cohesion: 0.14
Nodes (26): bandOf(), Exhibit(), CriterionRow(), Insight(), Points(), Problem(), Progress(), RewriteCard() (+18 more)

### Community 31 - "compilerOptions"
Cohesion: 0.10
Nodes (20): compilerOptions, forceConsistentCasingInFileNames, isolatedModules, jsx, jsxImportSource, lib, module, moduleResolution (+12 more)

### Community 32 - "auth.ts"
Cohesion: 0.09
Nodes (45): createAccount(), defaultWorkspaceName(), enabledProviders(), nameFromEmail(), normalizeEmail(), sessionPayload(), CURRENT, derive() (+37 more)

### Community 33 - "records.ts"
Cohesion: 0.08
Nodes (54): workspacesOf(), deleteOtherSessions(), aiEvaluations, EvaluationRow, rateLimits, recordRevisions, RecordRow, recordTasks (+46 more)

### Community 34 - "Shell.tsx"
Cohesion: 0.09
Nodes (33): review(), isTyping(), useKey(), useMedia(), AI_COPY, AiBadge(), NewNote(), NoteLinks() (+25 more)

### Community 35 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, forceConsistentCasingInFileNames, isolatedModules, lib, module, moduleResolution, noFallthroughCasesInSwitch, noImplicitOverride (+11 more)

### Community 36 - "site.test.ts"
Cohesion: 0.27
Nodes (16): contentSecurityPolicy(), escapeAttr(), escapeText(), inlineScriptHashes(), jsonLd(), retarget(), robots(), routeHtml() (+8 more)

### Community 37 - "Account.tsx"
Cohesion: 0.16
Nodes (20): diffStats(), api, Danger(), remove(), Data(), download(), revoke(), Drawer() (+12 more)

### Community 38 - "app.ts"
Cohesion: 0.18
Nodes (12): App, createApp(), Database, Env, Deps, sameOriginOnly(), Mailer, MailMessage (+4 more)

### Community 39 - "Chrome.jsx"
Cohesion: 0.22
Nodes (13): Không gian làm việc và máy chủ, Tiêu chuẩn mã nguồn, BASE, inkFor(), useFrame(), Clock(), DayRail(), DIGITS (+5 more)

### Community 40 - "ics.js"
Cohesion: 0.17
Nodes (19): RFC-5545, doExport(), downloadFile(), exportAll(), createIcs(), escapeText(), fold(), icsDate() (+11 more)

### Community 41 - "aiGateway.ts"
Cohesion: 0.09
Nodes (23): AiGateway, AttemptResult, backoffDelay(), ChatMessage, ChatMeta, ChatRequest, decodeHeader(), defaultRuntime (+15 more)

### Community 42 - "format.ts"
Cohesion: 0.16
Nodes (12): clock, dayMonth, fullDate, givenName(), greeting(), initial(), isMac, MOD (+4 more)

### Community 43 - "Blooom — hệ thống thiết kế"
Cohesion: 0.20
Nodes (10): Blooom — hệ thống thiết kế, Bầu trời (`src/gl/`), Bề mặt, Bố cục, Chuyển động, Chữ, Khoảng cách, Màu (+2 more)

### Community 44 - "AppError"
Cohesion: 0.15
Nodes (17): authorizeUrl(), credentialsFor(), exchangeCode(), getJson(), isProvider(), OAuthProfile, pkceChallenge(), providerFailed() (+9 more)

### Community 46 - "Ra mắt Blooom: sáu công cụ nhỏ, miễn phí, cho một ngày dễ thở hơn"
Cohesion: 0.20
Nodes (9): Bầu trời được tính, không được vẽ, Con số nào cũng có nguồn, Có thể dùng ngay, Liên hệ báo chí, Một không gian riêng để nghĩ cho rõ, Ra mắt Blooom: sáu công cụ nhỏ, miễn phí, cho một ngày dễ thở hơn, Riêng tư là mặc định, Sáu công cụ (+1 more)

### Community 48 - "Chính sách bảo mật"
Cohesion: 0.22
Nodes (9): Báo cáo lỗ hổng, Chính sách bảo mật, Không gian làm việc (`/app`), Lưu ý cho người dùng, Những vấn đề đáng quan tâm, Phiên bản được hỗ trợ, Phạm vi, Sáu công cụ (trang chủ) (+1 more)

### Community 49 - "Hướng dẫn đóng góp"
Cohesion: 0.29
Nodes (7): Báo lỗi, Chuẩn bị môi trường, Hướng dẫn đóng góp, Kiểm tra trước khi gửi PR, Pull request, Quy trình làm việc, Quy ước commit

### Community 50 - "main.jsx"
Cohesion: 0.11
Nodes (14): Card(), cardFor(), main(), q, initQuality(), toneAt(), DEFAULTS, RATES (+6 more)

### Community 51 - "ref_node_assert"
Cohesion: 0.25
Nodes (7): jsonCandidate(), NOTHING, Parsed, parsePartialJson(), readString(), readValue(), skipSpace()

### Community 52 - "Home.tsx"
Cohesion: 0.09
Nodes (46): BY_ID, Criterion, Kind, KINDS, KindTool, ago(), useAutoGrow(), useLayer() (+38 more)

### Community 53 - "client.ts"
Cohesion: 0.17
Nodes (11): drizzle-orm, DatabaseOptions, Db, openDatabase(), RowsResultHKT, migrate(), DatabaseSsl, clearRateLimit() (+3 more)

### Community 54 - "passwordReset.test.ts"
Cohesion: 0.29
Nodes (7): signUp(), passwordResets, check(), forgot(), login(), reset(), signUp()

### Community 55 - "CONTRIBUTING.md"
Cohesion: 0.33
Nodes (5): Cài đặt (5 phút), Các bảng, Khi thêm thay đổi cấu trúc, Mã hoá kết nối (SSL), Supabase — nơi lưu dữ liệu người dùng

### Community 56 - "vite.config.js"
Cohesion: 0.14
Nodes (8): dosTime(), zip(), ZipEntry, DEFAULT_SITE_URL, NOT_FOUND_META, ROUTES, OPEN_METEO, pressKit()

### Community 57 - "devDependencies"
Cohesion: 0.13
Nodes (15): devDependencies, eslint@^9.39.5, prettier@^3.10.1, tsx@^4.23.15, @types/node@^22.20.7, @types/pg@^8.23.1, typescript@^6.0.3, vite@^8.4.0 (+7 more)

### Community 58 - "Blooom — Thông tin nhanh"
Cohesion: 0.29
Nodes (6): Blooom — Thông tin nhanh, Cách viết tên, Hình ảnh trong bộ này, Nguồn khoa học, Sáu công cụ, Số liệu kỹ thuật

### Community 59 - "Trước ngày ra mắt"
Cohesion: 0.33
Nodes (5): 1. Cấu hình phải có, 2. Kiểm tra trước khi gửi báo chí, 3. Lời trích dẫn cho thông cáo — cần người sáng lập viết hoặc duyệt, 4. Bài đăng mạng xã hội (bản nháp), Trước ngày ra mắt

### Community 60 - "shared.test.ts"
Cohesion: 0.36
Nodes (7): contentHash(), excerpt(), locatePassage(), collapse(), fold(), isSpace(), titleFrom()

### Community 61 - "primitives.tsx"
Cohesion: 0.27
Nodes (9): ElementRef, ConfirmRequest, confirmRequest, dismissToast(), toasts, ConfirmDialog(), PopoverProps, Scrim() (+1 more)

### Community 62 - "Không gian làm việc (`/app`)"
Cohesion: 0.22
Nodes (9): Bề mặt, Bố cục, Chuyển động, Chữ, Khoảng cách và hình, Không gian làm việc (`/app`), Màu, Viết chữ (+1 more)

### Community 63 - "http.ts"
Cohesion: 0.36
Nodes (9): readSession(), records, clearSessionCookie(), clientIp(), cookieName(), currentSession(), requireUser(), setSessionCookie() (+1 more)

### Community 64 - "supabase.test.ts"
Cohesion: 0.40
Nodes (5): Migration, MIGRATIONS, indent(), renderSupabaseSql(), SUPABASE_MIGRATION_FILE

### Community 65 - "ConBaoNhieuRoom.jsx"
Cohesion: 0.16
Nodes (16): B, callHours(), expectedOccasions(), FREQUENCIES, remainingYears(), survival(), timeTogether(), ConBaoNhieuRoom() (+8 more)

### Community 66 - "diff.ts"
Cohesion: 0.33
Nodes (7): DiffOp, DiffPart, diffWords(), push(), regroup(), tidy(), tokenize()

### Community 67 - "postgresConfig.ts"
Cohesion: 0.38
Nodes (6): isSupabaseHost(), LOCAL_HOSTS, postgresConfig(), PostgresOptions, resolveMode(), SSL_PARAMS

### Community 68 - "6.1.0 — Tháng 12 năm 2026 · Sẵn sàng ra mắt"
Cohesion: 0.29
Nodes (6): 6.0.0, 6.1.0 — Tháng 12 năm 2026 · Sẵn sàng ra mắt, Bảo mật, Nhật ký thay đổi, Thay đổi, Thêm

## Knowledge Gaps
- **1 isolated node(s):** `RFC-5545`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 464 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `preact` connect `PriceDemo.jsx` to `GiaThatRoom.jsx`, `DemNayRoom.jsx`, `TroiRoom.jsx`, `Icon`, `Press.jsx`, `ThoRoom.jsx`, `Package Metadata`, `dependencies`, `GoRoiRoom.jsx`, `state.ts`, `PageShell.jsx`, `App.tsx`, `Insight.tsx`, `Shell.tsx`, `Account.tsx`, `Chrome.jsx`, `ics.js`, `main.tsx`, `main.jsx`, `Home.tsx`, `primitives.tsx`, `ConBaoNhieuRoom.jsx`?**
  _High betweenness centrality (0.277) - this node is a cross-community bridge._
- **What connects `RFC-5545` to the rest of the system?**
  _1 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `fakeGateway.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.11333333333333333 - nodes in this community are weakly interconnected._
- **Why does `drizzle-orm` connect `client.ts` to `auth.ts`, `supabase.test.ts`, `records.ts`, `Package Metadata`, `dependencies`, `review.ts`, `passwordReset.test.ts`, `types.ts`, `http.ts`?**
  _High betweenness centrality (0.027) - this node is a cross-community bridge._
- **Should `GiaThatRoom.jsx` be split into smaller, more focused modules?**
  _Cohesion score 0.12802275960170698 - nodes in this community are weakly interconnected._
- **Why does `Chính sách bảo mật` connect `Chính sách bảo mật` to `CONTRIBUTING.md`?**
  _High betweenness centrality (0.023) - this node is a cross-community bridge._
- **Should `DemNayRoom.jsx` be split into smaller, more focused modules?**
  _Cohesion score 0.14717741935483872 - nodes in this community are weakly interconnected._