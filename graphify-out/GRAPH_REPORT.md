# Graph Report - Blooom-Project  (2026-11-28)

## Corpus Check
- 96 files · ~59,276 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 7 file(s) not represented in the graph (top: (none) 5, .example 1, .webmanifest 1)

## Summary
- 836 nodes · 1798 edges · 36 communities (34 shown, 2 thin omitted)
- Extraction: 95% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 78 edges (avg confidence: 0.86)
- Token cost: 553,244 input · 0 output

## Community Hubs (Navigation)
- App Routing & Auth UI
- Focus, Progress & Today Pages
- Supabase Database Schema
- Experiments, Groups & Library Pages
- App State & Auth Service
- Deploy Workflow
- Landing Hero & Memory Chart
- Design System Principles
- CI Workflow
- Lighthouse Workflow
- Experiments & Statistics Engine
- Contributor & PR Guidelines
- README Product Overview
- Monthly UI Review Workflow
- Runtime Dependencies
- ESLint Tooling
- Dependabot Config
- HTML Shell & SEO
- Bug Report Template
- Feature Request Template
- Package Metadata
- Progress Page Screenshots
- Study Groups Screenshots
- Prettier Config
- Flashcards Screenshots
- Security Policy
- Focus Timer Screenshots
- Vercel Config
- Brand Icons & Logos
- NPM Scripts
- Issue Template Config
- Vite Build Config
- Dev Type & Format Deps
- Design Tokens Source
- Repository Metadata

## God Nodes (most connected - your core abstractions)
1. `useApp()` - 43 edges
2. `Blooom Design System (DESIGN.md)` - 33 edges
3. `react` - 28 edges
4. `Blooom README` - 27 edges
5. `Today()` - 26 edges
6. `lucide-react` - 22 edges
7. `Dialog()` - 22 edges
8. `Cards()` - 21 edges
9. `Progress()` - 19 edges
10. `App()` - 16 edges

## Surprising Connections (you probably didn't know these)
- `Before/After Screenshots Requirement` --semantically_similar_to--> `Pull Request Rules (one concern, screenshots, green CI)`  [INFERRED] [semantically similar]
  .github/PULL_REQUEST_TEMPLATE.md → CONTRIBUTING.md
- `PR Verification Checklist (lint, build, 1280px/375px, light/dark, console)` --semantically_similar_to--> `Manual Pre-PR Checks (375/1280px, light/dark, Tab focus, shortcuts Ctrl+K, 1-6, Space, R)`  [INFERRED] [semantically similar]
  .github/PULL_REQUEST_TEMPLATE.md → CONTRIBUTING.md
- `PR Verification Checklist (lint, build, 1280px/375px, light/dark, console)` --references--> `npm Scripts (dev, build, preview, lint, format, verify)`  [INFERRED]
  .github/PULL_REQUEST_TEMPLATE.md → README.md
- `Node.js 20+ Requirement` --conceptually_related_to--> `Node.js 22.12+ Requirement`  [AMBIGUOUS]
  CONTRIBUTING.md → README.md
- `Browser-Only localStorage Data Model` --conceptually_related_to--> `No Silent Local Fallback When DB Config Missing`  [AMBIGUOUS]
  SECURITY.md → README.md

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Pre-PR Quality Gate** — _github_pull_request_template_verification_checklist, contributing_npm_run_verify, contributing_manual_checks, readme_ci_workflow [INFERRED 0.85]
- **Four-Accent Colour System** — design_pear_accent, design_blue_accent_2, design_coral_accent_3, design_mint_growth [EXTRACTED 1.00]
- **Cut-Paper Material Rendering** — design_cut_paper_world, design_svg_paper_grain, design_seeded_torn_edge, design_elevation_shadows, design_card_stock_buttons, design_kraft_progress_strip [INFERRED 0.85]
- **Study group discovery and membership flow** — public_shots_nhom_hoc_light_group_scope_tabs, public_shots_nhom_hoc_light_subject_filter_chips, public_shots_nhom_hoc_light_group_search, public_shots_nhom_hoc_dark_study_group_card, public_shots_nhom_hoc_light_group_membership_actions, public_shots_nhom_hoc_light_create_group_cta [INFERRED 0.85]
- **Blooom light/dark dual theme system** — public_shots_nhom_hoc_dark_dark_theme, public_shots_nhom_hoc_light_light_theme, public_shots_nhom_hoc_light_theme_toggle [INFERRED 0.85]
- **Focus session flow: timer, controls, daily session log, streak** — public_shots_tap_trung_dark_pomodoro_timer_card, public_shots_tap_trung_dark_timer_controls, public_shots_tap_trung_dark_today_sessions_panel, public_shots_tap_trung_dark_streak_widget [INFERRED 0.85]
- **Flashcard spaced review flow** — public_shots_the_nho_dark_review_due_hero, public_shots_the_nho_dark_14_day_review_forecast, public_shots_the_nho_dark_flashcard_stats_panel, public_shots_the_nho_dark_spaced_repetition [INFERRED 0.85]
- **Tien do progress dashboard components** — public_shots_tien_do_dark_weekly_goal_card, public_shots_tien_do_dark_week_comparison_card, public_shots_tien_do_dark_study_time_chart, public_shots_tien_do_dark_streak_plant_widget [INFERRED 0.85]
- **Blooom App/PWA Icon Set (B mark on dark rounded tile)** — public_apple_touch_icon_app_icon, public_favicon_32_favicon, public_icon_192_pwa_icon, public_icon_512_pwa_icon, public_icon_maskable_512_maskable_icon [INFERRED 0.85]

## Communities (36 total, 2 thin omitted)

### Community 0 - "App Routing & Auth UI"
Cohesion: 0.06
Nodes (64): react, App(), AUTH_ROUTES, AuthPage(), SIDE_POINTS, EmailSent(), WEBMAIL, HeroDemo() (+56 more)

### Community 1 - "Focus, Progress & Today Pages"
Cohesion: 0.09
Nodes (56): Focus(), NumberStep(), PRESETS, BADGE_ICONS, BestHours(), GoalForm(), hour(), Progress() (+48 more)

### Community 2 - "Supabase Database Schema"
Cohesion: 0.07
Nodes (53): articles_published_idx, articles_touch_updated_at, auth_events_user_time_idx, card_reviews_card_idx, card_reviews_user_idx, cards_note_idx, cards_touch_updated_at, cards_user_due_idx (+45 more)

### Community 3 - "Experiments, Groups & Library Pages"
Cohesion: 0.12
Nodes (48): lucide-react, average(), BLANK, CreateForm(), ExperimentCard(), Experiments(), oneDecimal(), CreateGroupForm() (+40 more)

### Community 4 - "App State & Auth Service"
Cohesion: 0.08
Nodes (44): AppContext, AppProvider(), DEFAULT_GOALS, ADMIN_CODE_LENGTH, buildAccount(), ensureProfile(), fetchActivity(), fetchProfile() (+36 more)

### Community 5 - "Deploy Workflow"
Cohesion: 0.05
Nodes (41): name, runs-on, steps, timeout-minutes, concurrency, cancel-in-progress, group, environment (+33 more)

### Community 6 - "Landing Hero & Memory Chart"
Cohesion: 0.10
Nodes (37): DECK, seasoned(), START, WEEK, build(), { forgotten, reviewed, reviews }, forgottenEnd, forgottenPath (+29 more)

### Community 7 - "Design System Principles"
Cohesion: 0.10
Nodes (26): Blooom Design System (DESIGN.md), Blue accent-2 (links, focus ring), Card-Stock Buttons, Chosen Pill is Ink with Paper Type, Colour Palette (paper hue 95, ink hue 255, OKLCH), Component Token Map (button-primary, chip-selected, card, sticker, garden-soil...), Coral accent-3 (one loud moment, sticker), Dialogs (centred card / bottom sheet) (+18 more)

### Community 8 - "CI Workflow"
Cohesion: 0.07
Nodes (27): concurrency, cancel-in-progress, group, jobs, verify, name, on, pull_request (+19 more)

### Community 9 - "Lighthouse Workflow"
Cohesion: 0.07
Nodes (27): name, runs-on, steps, timeout-minutes, BASE_PATH, jobs, audit, name (+19 more)

### Community 10 - "Experiments & Statistics Engine"
Cohesion: 0.14
Nodes (22): analyseExperiment(), metricById(), METRICS, MIN_TRIALS_PER_ARM, nextAllocation(), RECOMMENDED_TRIALS_PER_ARM, recordTrial(), TEMPLATES (+14 more)

### Community 11 - "Contributor & PR Guidelines"
Cohesion: 0.11
Nodes (18): Pull Request Template, PR Change Type Checklist, PR Verification Checklist (lint, build, 1280px/375px, light/dark, console), Code of Conduct, Contributor Covenant v1.4, Enforcement via Maintainer on GitHub, Code of Conduct Scope, Conduct Standards (+10 more)

### Community 12 - "README Product Overview"
Cohesion: 0.12
Nodes (13): Blooom README, Anonymous Sign-In (Dùng thử), Hand-Cut Paper Design World, deploy.yml workflow (GitHub Pages), lighthouse.yml workflow, MIT License, monthly-ui-review.yml workflow, Node.js 22.12+ Requirement (+5 more)

### Community 13 - "Monthly UI Review Workflow"
Cohesion: 0.11
Nodes (18): jobs, open-review-issue, name, on, schedule, workflow_dispatch, name, runs-on (+10 more)

### Community 14 - "Runtime Dependencies"
Cohesion: 0.11
Nodes (19): dependencies, canvas-confetti@^1.9.4, @fontsource-variable/quicksand@^5.3.0, gsap@^3.15.1, @gsap/react@^2.1.2, lucide-react@^1.27.0, react@^18.3.1, react-dom@^18.3.1 (+11 more)

### Community 15 - "ESLint Tooling"
Cohesion: 0.15
Nodes (17): devDependencies, eslint@^9.39.5, eslint-config-prettier@^10.1.8, @eslint/js@^9.39.5, eslint-plugin-jsx-a11y@^6.10.2, eslint-plugin-react@^7.37.5, eslint-plugin-react-hooks@^7.1.1, eslint-plugin-react-refresh@^0.5.3 (+9 more)

### Community 16 - "Dependabot Config"
Cohesion: 0.11
Nodes (18): include, prefix, prefix-development, minor-and-patch, update-types, day, interval, time (+10 more)

### Community 17 - "HTML Shell & SEO"
Cohesion: 0.12
Nodes (15): Dark Mode as Second Rendering, Not Inversion, Motion Rules (ease-snap, transform/opacity only, two landing moments, reduced motion), CSS-Only App Splash (#root:not(:empty)), JSON-LD WebApplication Schema, /src/main.jsx Module Entry, SEO / Open Graph / Twitter Meta Tags, Pre-Paint Theme Bootstrap Script (blooom_theme), Blooom (study app) (+7 more)

### Community 18 - "Bug Report Template"
Cohesion: 0.12
Nodes (16): description, label, options, placeholder, render, value, body, attributes (+8 more)

### Community 19 - "Feature Request Template"
Cohesion: 0.12
Nodes (16): description, label, options, placeholder, body, attributes, id, type (+8 more)

### Community 20 - "Package Metadata"
Cohesion: 0.12
Nodes (15): author, bugs, url, description, @types/react@^18.3.18, engines, node, homepage (+7 more)

### Community 21 - "Progress Page Screenshots"
Cohesion: 0.18
Nodes (14): Tien do (Progress) page screenshot - dark theme, Global search (Ctrl K) and theme toggle header, Blooom sidebar navigation, Streak plant widget (7 ngay lien tiep, Cap 5 cay con), Thoi gian hoc (Study time bar chart), So voi tuan truoc (Week-over-week comparison), Muc tieu tuan nay (Weekly goal card), Tien do (Progress) page screenshot - light theme (+6 more)

### Community 22 - "Study Groups Screenshots"
Cohesion: 0.21
Nodes (15): Blooom logo (handwritten multicolor wordmark), Dark theme (near-black textured background, inverted active states), Global search bar (Ctrl K) for cards, groups, documents, Nhom hoc (Study Groups) page - dark theme screenshot, Sidebar navigation (Hoc / Cung nhau & kham pha sections), 7-day streak widget (plant growth bars T2-CN, Cap 5 cay con), Study group card (subject tag, title, description, member count, action), Create group CTA (yellow + Tao nhom button) (+7 more)

### Community 23 - "Prettier Config"
Cohesion: 0.15
Nodes (12): arrowParens, bracketSameLine, bracketSpacing, endOfLine, jsxSingleQuote, overrides, printWidth, semi (+4 more)

### Community 24 - "Flashcards Screenshots"
Cohesion: 0.29
Nodes (12): 14-Day Review Forecast Bar Chart, Dark Theme, Flashcard List Item (question, answer, subject tag, due status, strength meter), Flashcard Stats Panel (total, mastered, estimated retention 96%), Cards Due Today Hero with 'On ngay' CTA, Flashcards Page Screenshot (Dark Theme), App Sidebar Navigation (Hoc / Cung nhau & kham pha), 7-Day Streak Plant Growth Widget (+4 more)

### Community 25 - "Security Policy"
Cohesion: 0.18
Nodes (10): Bug Report Template (bug_report.yml), version, Security Policy, Uploads Stored as Data URLs (~3 MB limit), Dependency Vulnerabilities, GitHub Security Advisories Private Reporting, Browser-Only localStorage Data Model, Supported Versions (2.x supported, 1.x not) (+2 more)

### Community 26 - "Focus Timer Screenshots"
Cohesion: 0.26
Nodes (12): Focus (Tập trung) Screen - Dark Theme Screenshot, Global Search Bar (Ctrl K) and Theme Toggle Header, Pomodoro Timer Card (24:59, progress bar, subject Toán), Sidebar Navigation (Học / Cùng nhau & khám phá), Streak Widget (7 ngày liên tiếp, Cấp 5 cây con, weekly plant growth), Timer Controls (Tạm dừng / Xong sớm, lưu lại / Reset / Sound toggle), Today Sessions Panel (Hôm nay: 50 phút, 2 phiên), Focus (Tập trung) Screen - Light Theme Screenshot (+4 more)

### Community 27 - "Vercel Config"
Cohesion: 0.17
Nodes (11): build, env, buildCommand, BASE_PATH, VITE_ON_VERCEL, framework, headers, installCommand (+3 more)

### Community 28 - "Brand Icons & Logos"
Cohesion: 0.22
Nodes (10): Apple Touch Icon, Blooom Wordmark Logo, Blooom B Monogram Mark, Favicon 32px, PWA Icon 192px, PWA Icon 512px, Maskable PWA Icon 512px, Daily Review Flashcard Card (Ôn bài hôm nay) (+2 more)

### Community 29 - "NPM Scripts"
Cohesion: 0.22
Nodes (9): scripts, build, dev, format, format:check, lint, lint:fix, preview (+1 more)

### Community 30 - "Issue Template Config"
Cohesion: 0.33
Nodes (5): blank_issues_enabled, contact_links, about, name, url

### Community 31 - "Vite Build Config"
Cohesion: 0.33
Nodes (4): vite@^8.1.5, @vitejs/plugin-react@^6.0.4, vite, @vitejs/plugin-react

### Community 32 - "Dev Type & Format Deps"
Cohesion: 0.33
Nodes (4): prettier@^3.9.6, @types/react-dom@^18.3.5, prettier, @types/react-dom

### Community 35 - "Repository Metadata"
Cohesion: 0.67
Nodes (3): repository, type, url

## Ambiguous Edges - Review These
- `Node.js 20+ Requirement` → `Node.js 22.12+ Requirement`  [AMBIGUOUS]
  CONTRIBUTING.md · relation: conceptually_related_to
- `Browser-Only localStorage Data Model` → `No Silent Local Fallback When DB Config Missing`  [AMBIGUOUS]
  SECURITY.md · relation: conceptually_related_to
- `Browser-Only localStorage Data Model` → `Supabase`  [AMBIGUOUS]
  SECURITY.md · relation: conceptually_related_to

## Knowledge Gaps
- **48 isolated node(s):** `PR Change Type Checklist`, `Contributor Covenant v1.4`, `Conduct Standards`, `Enforcement via Maintainer on GitHub`, `Code of Conduct Scope` (+43 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 273 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Pre-Paint Theme Bootstrap Script (blooom_theme)` connect `HTML Shell & SEO` to `App Routing & Auth UI`?**
  _High betweenness centrality (0.142) - this node is a cross-community bridge._
- **What connects `PR Change Type Checklist`, `Contributor Covenant v1.4`, `Conduct Standards` to the rest of the system?**
  _48 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `App Routing & Auth UI` be split into smaller, more focused modules?**
  _Cohesion score 0.060240963855421686 - nodes in this community are weakly interconnected._
- **Why does `react` connect `App Routing & Auth UI` to `Focus, Progress & Today Pages`, `Experiments, Groups & Library Pages`, `App State & Auth Service`, `Landing Hero & Memory Chart`, `Runtime Dependencies`, `Package Metadata`?**
  _High betweenness centrality (0.137) - this node is a cross-community bridge._
- **Should `Focus, Progress & Today Pages` be split into smaller, more focused modules?**
  _Cohesion score 0.08909995477159656 - nodes in this community are weakly interconnected._

### Low-confidence Hints
_AMBIGUOUS edges — the extractor was unsure. Verify before acting on these._

- **What is the exact relationship between `Node.js 20+ Requirement` and `Node.js 22.12+ Requirement`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._
- **What is the exact relationship between `Browser-Only localStorage Data Model` and `No Silent Local Fallback When DB Config Missing`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._