# Learnbolt LMS Portal

Learnbolt is a responsive React and Express LMS with public course browsing and admissions, plus authenticated Student, Faculty, and Admin dashboards. See [the homepage spec](specs/HomePage.md), [the login and dashboard spec](specs/LogIn.md), and [the release requirements](project-scope.md).

## PDF chatbot

The bottom-right LMS chatbot is available on every route. The project's local MCP PDF reader uses `pdf-parse` 2.4.5 to read the repository-root `LMSPrd.pdf` with its original page numbers. The chatbot matches supported questions to exact excerpts and shows a clickable PDF page citation. Unmatched questions and questions about a signed-in learner's own courses or account receive `Answer not available`.

Local answers require no account or API key. Run `npm run dev` or start the API with `node server/index.js` alongside the frontend. Try asking “Can I enroll in a free course?” or “Where can I find Contact Us?” To opt into wider phrasing support, set `LMS_CHATBOT_MODE=openai` and `OPENAI_API_KEY` in the ignored `.env` file. That mode sends unmatched questions and PDF text to OpenAI `gpt-5.4-mini`. The server verifies the returned excerpt against the cited page.

Run `node --test tests/server/chatbot.test.js` to verify the local API through MCP and `npm test -- chatbot.spec.js` to check the widget.

## Develop

Use Node.js 20.19+ within the 20.x line or Node.js 22.12+. The project was scaffolded with `npx --yes create-vite@9.4.0 --template react` and verified with Node.js 26.14.0 and npm 11.21.3.

```sh
npm ci
npm run db:start
npm run dev
npm run build
npm run preview
npm run lint
npm run format:check
```

Open the URL printed by Vite. The development command runs the Express API and React frontend together. Run `npm run format` to apply Prettier formatting.

The Windows database helper uses PostgreSQL 19 from `C:/Program Files/PostgreSQL/19/bin`. To use another installation, run `npm run db:start -- "C:/path/to/PostgreSQL/bin"`. It creates a dedicated local cluster under `tmp/lms-postgres`, starts it on `127.0.0.1:5433`, creates `lms_portal`, and writes generated connection credentials to the ignored `.env` file. Run it again after restarting your computer. The API creates the registration table and the tables in [server/lms-schema.sql](server/lms-schema.sql) when it starts.

For an existing PostgreSQL database, copy `.env.example` to `.env` and set `DATABASE_URL` for a database user with table creation and read/write permissions. The Express API uses port 3001. Vite proxies `/api` requests to this local API. If you change the API port, update the Vite proxy too.

## Code quality lifecycle

[The hook runner](hooks/code-quality/run.mjs) applies the repository's Oxlint rules, builds the production frontend in a temporary directory, and runs all server tests. Run it directly with `node hooks/code-quality/run.mjs`.

Local Codex loads [the project hook configuration](.codex/hooks.json). Review and trust it in the desktop app's **Review hooks** prompt or the CLI's `/hooks` menu. Once trusted, the hook provides review instructions at prompt submission and runs the checks at the end of every turn. On failure it requests one follow-up pass, then surfaces any remaining failures.

Open Codex at the repository root if your Node version manager resolves Node only from that directory.

The code review covers edge cases, behavior-preserving refactors, and performance findings supported by evidence. Run the relevant browser tests for UI changes and follow the per-route review and lint reporting rules in [AGENTS.md](AGENTS.md).

## Set up the first Admin

Set `LMS_ADMIN_NAME`, `LMS_ADMIN_EMAIL`, and `LMS_ADMIN_PASSWORD` in the setup command’s environment. Use a temporary password of 15 to 128 characters and clear it from the environment after setup. Run `npm run admin:setup` or invoke `node scripts/setup-admin.mjs` directly. The command requires an empty Admin role and creates one account. Open `#/login`, choose **Admin**, and change the password at first sign-in. The temporary credential expires after 24 hours.

The Admin dashboard can create staff and learners, publish courses, link faculty to courses and students, and grant paid access after support approval. Faculty can create students on their roster and assign authorized courses. Account creation and password reset display a temporary password once for staff to share securely. To recover the first Admin, set that Admin’s email and a new temporary password in the command environment, then run `npm run admin:setup -- --reset` or `node scripts/setup-admin.mjs --reset`. Existing sessions are revoked.

The public catalog reads courses published by an Admin. Configure the permitted course currencies with `LMS_COURSE_CURRENCIES`. The local default is `USD`. Review catalog prices and the public support address before launch. Serve the frontend and API on the same HTTPS origin in production. Set `NODE_ENV=production` for Secure session cookies. Set `LMS_SECURE_COOKIE=true` for an HTTPS preview. Sessions expire after eight hours. When a local reverse proxy overwrites client-supplied forwarding headers, set `LMS_TRUST_LOCAL_PROXY=true` so login rate limits use the forwarded client address.

## Test

```sh
npx playwright install chromium
npm test
npm test -- courses.spec.js
npm test -- external-data.spec.js
npm test -- activity.spec.js
npm test -- registration.spec.js
npm test -- dashboard.spec.js
npm test -- lms.spec.js
npm run test:server
```

Set `PLAYWRIGHT_CHANNEL=chrome` to use an installed Google Chrome browser. Browser tests cover the 360, 768, and 1440 CSS-pixel layouts, keyboard navigation, registration validation and retry, course search, public contact, and automated accessibility checks. Registration browser tests mock API responses. Server tests exercise validation, controlled errors, and parameterized repository behavior.

Set `LMS_DB_TESTS=1` before running `npm test -- lms.spec.js` to exercise the role workflow with real PostgreSQL. The test requires `CREATE DATABASE` permission on the configured test server. It creates and removes a randomly named test database. Use `LMS_REVIEW_SCREENSHOTS=1` to save screenshots at each review width.

The live browser-to-PostgreSQL flow was also verified locally, including concurrent retries and saved rows read through a fresh database connection. Temporary verification rows were removed after those checks.

External Data fetches sample users when opened. Its tests intercept the [JSONPlaceholder users endpoint](https://jsonplaceholder.typicode.com/users) to verify loading, empty results, horizontal scrolling, and recovery after a failed request.

The Dashboard link in the footer opens `#/dashboard`. Each visit fetches the latest aggregated admission counts from `GET /api/dashboard/admissions`. The API reads only counts grouped by course and location from `public.registration`; it does not return names or email addresses. The page shows tied leaders, two sorted bar charts, and loading, empty, and retry states. Dashboard browser tests use controlled API responses; server tests verify aggregation and failure handling.

## Structure

The homepage hero includes a Bootstrap course carousel with manual previous/next controls, course indicators, arrow-key navigation, and touch swiping. The same carousel appears above the navigation on the Courses page, where the navigation stays visible as the banner scrolls away. Home and Courses share the MEAN Stack, MERN Stack, and Full Stack browser. MEAN Stack expands into selectable subcourses with introduction headings. The Courses search matches course and MEAN subcourse names.

- `src/pages/` contains the homepage sections and the linked modules.
- `src/components/` contains the shared site chrome and decorative dashboard mockup in the homepage hero.
- `src/lms/` contains sign-in, session state, and the role dashboards.
- `server/` contains the Express registration, admissions, and LMS APIs, and their PostgreSQL repositories.
- `scripts/start-local-db.mjs` prepares and starts the dedicated Windows development database.
- `src/content.js` holds the sample course catalog, navigation, and placeholder support email.
- `src/styles.css` defines the shared typography, palette, responsive layouts, and button interactions.
- `public/` contains the site icon and repeating dot texture.
- `tests/` contains Playwright browser checks.

## Preview scope

- **LMS-01** includes the stack course browser and the PostgreSQL-backed published catalog. The sample detail routes use illustrative prices. Persistent wishlist storage is part of the full release.
- **LMS-02** supports free enrollment, faculty course assignments, and authorized paid-access grants. Lesson delivery is part of the full release.
- **LMS-03** shows a signed-in Student their persisted courses on Activity. Signed-out visitors can opt into sample data to preview To Do, Completed, Wishlist, and lesson progression. Sample changes reset on navigation or refresh.
- **LMS-04** uses PostgreSQL-backed account identity for sign-in. Learner display-name editing belongs to the Profile feature in the full release.
- **LMS-05** includes a public Contact Us page with a placeholder email. An approved address is required before publication.

Registration collects full name, email, course, and location. The client and API trim and validate every field. A submission identifier prevents duplicate records when a request is retried. Failed saves retain the entered details on the page.

The homepage hero dashboard graphic, AI assistant badge, organization names, testimonials, and free trial call to action are design preview content. The separate admissions dashboard displays live registration counts. Cabinet Grotesk and Satoshi load from Fontshare with system fonts as a fallback.
