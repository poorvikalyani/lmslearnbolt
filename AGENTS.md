# Repository Guidelines

## Project Scope & Architecture

Read [project-scope.md](project-scope.md) before implementation; it defines the first release from [LMSPrd.pdf](LMSPrd.pdf). Preserve requirement IDs LMS-01 through LMS-05 when referencing features or acceptance checks.

Build a React frontend and Node.js/Express backend covering Courses, Activity (To Do, Completed, Wishlist), Profile, and Contact Us. Courses and Contact Us are public; Activity and Profile require sign-in. Free courses support enrollment; paid courses use support requests and operational access grants. Checkout, refunds, certificates, quizzes, and an administrator portal are deferred.

Keep sign-in, data-store, operational workflow, catalog/pricing, and support decisions explicit. Sample USD prices are illustrative, not approved launch values.

## Project Structure & Module Organization

The repository currently contains scope documents and this guide; application code and tooling are not scaffolded. Suggested directories:

- `src/`: source grouped by frontend/backend and feature.
- `tests/`: tests mirroring source modules.
- `assets/`: static resources.
- `docs/`: architecture and contributor notes.

Create directories as needed and document the actual structure in `README.md`.

## Build, Test, and Development Commands

No runnable commands exist yet. When adding tooling, document verified installation, development, build, lint, and test commands in `README.md`, including runtime versions. Commit the dependency lockfile.

## Coding Style & Naming Conventions

Configure a formatter and linter with the initial implementation. Use consistent indentation, descriptive names, focused modules, and established file naming patterns. Keep React typography, spacing, actions, and status styles consistent across modules.

## LMS Layout, Responsiveness & Accessibility

Apply this rule to every new or changed LMS page and shared UI component.

- **Follow the LMS design.** Keep routes in the shared shell in [`src/App.jsx`](src/App.jsx) and [`src/components/SiteShell.jsx`](src/components/SiteShell.jsx). Reuse the containers, typography, color tokens, buttons, spacing, and status patterns in [`src/styles.css`](src/styles.css) and [`src/lms/lms.css`](src/lms/lms.css) before adding page-specific styles.
- **Make the layout reflow.** Use flexible grids and wrapping controls. Keep navigation, course names and prices, and primary actions visible and usable as the viewport narrows. Prevent page-level horizontal scrolling. Give wide data tables a labeled scroll region that works with both mouse and keyboard.
- **Support mouse and keyboard.** Use native links for navigation and buttons for actions. Keep the DOM and visual order aligned, with logical Tab and Shift+Tab navigation and visible focus that sticky elements do not cover. Support Enter for links, Enter and Space for buttons, and arrow keys where the control pattern uses them. Let users dismiss menus and dialogs with Escape and return focus to the opener. Keep all actions available without hovering. Provide accessible names, associated form labels, readable contrast, and text for statuses and errors.
- **Verify before handoff.** Check affected views at 360, 768, and 1440 CSS pixels. Exercise the same primary flows with mouse and keyboard, including navigation, menus, and forms where present. Check focus and scan for accessibility issues with the existing Playwright and axe tooling. Record which widths and interactions were checked.

## Testing Guidelines

No framework or coverage threshold is configured. Add behavioral and regression tests with descriptive scenario/expectation names. Document individual and full-suite commands.

Validate LMS-01 through LMS-05, especially duplicate prevention, course-access restrictions, learner isolation, persistence across refresh/devices, and completion transitions. Check layouts at 360, 768, and 1440 CSS pixels; keyboard access, focus, labels, contrast, and textual statuses; and loading, empty, retry, and failed-save input preservation.

## Commit & Pull Request Guidelines

No Git history is available. Use imperative subjects, e.g., `Add course enrollment validation`. Describe changes, reference relevant LMS IDs and issues, record validation results, and include screenshots for UI changes. Explain configuration or migration steps.

## Security & Configuration

Persist prices and learner data server-side. Enforce ownership and lesson access on the server; make enrollment, wishlist saves, and completion duplicate-safe. Keep secrets out of version control and provide placeholder example configuration.

## Code Quality Lifecycle

- For each code change, review input handling, error paths, edge cases, and behavior with existing data. Simplify duplication and needless complexity in the changed code. Investigate likely performance bottlenecks and verify improvements before claiming them.
- Run relevant behavior and regression checks before handoff. The project hook runs Oxlint, the production build, and server tests at the end of each Codex turn. Run the same checks with `node hooks/code-quality/run.mjs` when the hook is unavailable. Apply format checks and relevant browser tests to the changed code, and report any failed, blocked, or skipped checks.

## New Page Code Reviews

For every new application page or route, use the `code-reviewer` skill (Code Reviewer) before handoff. Append a separate page review to the repository-root `CodeReview.html`, preserving previous reports. Include requirements, evidence-backed findings with severity and source locations, executed checks, and limitations. Review each route even when several pages share one file. Never report unexecuted checks as passed.

## New Page Lint Checks

- Before handing off any new application page or route, delegate its lint check to **Quality Checker** (`quality_checker`). If the client can only spawn general-purpose subagents, spawn one with that task name and give it the lint instructions below. Pass every new route and the paths of its page code and changed supporting JavaScript or TypeScript files. One run may cover multiple routes with shared files.
- Run `npm run lint -- --format json <paths>` from the repository root. If npm is unavailable, use `node node_modules/oxlint/bin/oxlint --format json <paths>`. Use the repository's Oxlint configuration and run without auto-fixes. Verify the requested paths were linted and report any coverage gaps.
- Append one entry per route to [Code Quality.html](Code%20Quality.html), preserving earlier entries. Include the date, route, checked paths, actual command, exit code, and outcome. Record each diagnostic with its severity, rule, message, file, line, and column when available. Use **Passed with warnings** when Oxlint reports warnings and exits successfully, **Failed** for lint errors, and **Blocked** if linting could not complete or required files were skipped. Fix lint errors introduced by the change and record the rerun before handoff.
