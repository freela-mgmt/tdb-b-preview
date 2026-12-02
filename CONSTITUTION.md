# Constitution — Next.js Monorepo (static-first, Firebase backend on demand)

Base rules of the monorepo. Every feature, refactor or fix must comply with this document. If a request **conflicts** with this constitution, **stop and ask the user** before implementing: explain the conflict, the options (follow the constitution, follow the request as a one-off exception, or update the constitution) and wait for the decision. Never resolve the conflict on your own.

Items marked `[TBD]` are pending decisions; do not invent values for them — ask.

**Autonomy:** everything this constitution requires is done without asking for permission (building/exporting, checking visual and functional behavior, updating docs and the changelog, applying the design system and purposeful motion, etc.). Ask the user only when a rule explicitly demands a question (conflicts with this document, `[TBD]` items, design assets when no upstream skill provided them) or when information that cannot be discovered is missing.

**No MCP servers.** The agent does not use or configure MCP servers for this project and never asks the user to authenticate in one. External context comes from the user, the repository, public web pages and local CLIs (`git`, `gh`, `firebase`, `pnpm`).

### Execution defaults — optional tooling

Storybook, automated tests, lint and coverage are **off by default**. Lighthouse is **on by default** for the existing website and the new preview, with saved before/after reports following site-studio/references/lighthouse-comparison.md. For the disabled tools (Storybook, tests, lint and coverage), preserve existing code/configuration but do not scaffold, update, run, start or publish them unless explicitly enabled. A request to build, continue, review visually or publish does not enable these disabled tools. Do not repeatedly ask to enable them. Record opt-ins in the handoff and project `config/workflow.json`; defaults are `tooling.storybook=false`, `quality.tests=false`, `quality.lint=false`, `quality.lighthouse=true`.

The default path still builds/exports the affected website/docs, checks links/images and basic navigation, and performs visual/motion review in the browser. Build-time checks intrinsically required by the selected framework remain part of the build; do not add a separate typecheck suite unless requested. Coverage thresholds and Storybook are not default release gates. Lighthouse reports are required when measurable; scores alone are not release gates. Sections below describing tests, lint, coverage and catalog requirements apply only to their explicit opt-ins. Preserve architecture, validation of real inputs, accessibility and security requirements regardless of optional tooling.

---

## 1. Purpose and scope tiers

Standard for monorepos that deliver websites (institutional sites, portals, landing pages, product pages) with Next.js, using a DDD architecture in which **every external dependency (SDKs, services, databases, APIs, tools) is isolated in infra and replaceable through configuration**.

### 1.1 Build only what the brief requires (mandatory)

The agent **derives the scope from the brief** and implements **only** the tiers it needs. Over-building is a violation just like under-building. Before coding, classify the request and record the chosen tier(s) in the plan:

| Tier | Triggered when the brief has… | What is built | What is NOT built |
|---|---|---|---|
| **T0 — Static** | Content only: landing page, institutional site, product page, portal of public content, links, `mailto:`/WhatsApp/phone CTAs | `apps/web` as a **static export**, deployed to GitHub Pages | No Process API, no Firebase, no queue, no listener, no auth, no database |
| **T1 — Data** | A form whose answers must be **stored** (contact, lead, quote, survey, newsletter signup), or dynamic data read from a database | T0 + **Process API** (`apps/api`) on **Cloud Functions for Firebase** + **Firestore** | No queue/listener unless T2 also applies |
| **T2 — Async** | Anything that must not block the user: **sending email**, notifications, heavy processing, integrations, retries | T1 + **queue** (Google Cloud **Pub/Sub**, via Firebase) + **listener** app | — |
| **T3 — Auth** | Logged-in area, member portal, admin panel, per-user data | T1 + **Firebase Authentication** | — |
| **T4 — Files** | Uploads or private downloads | T1 + **Cloud Storage for Firebase** | — |

Rules:
- Tiers combine (e.g. "contact form that emails the team" = T1 + T2). T2, T3 and T4 always imply T1.
- **Form ⇒ backend.** Any form whose data must be kept requires T1 (Process API + Firestore). A form that only opens `mailto:` stays T0.
- **Email/notification ⇒ async.** Sending email is never done inline in a request: it goes through T2 (publish to the queue, the listener sends).
- **Backend ⇒ Firebase.** Whenever a backend exists, every backend service comes from Firebase / Google Cloud under the Firebase project: Cloud Functions for Firebase (2nd gen), Firestore, Pub/Sub, Firebase Authentication, Cloud Storage for Firebase, Secret Manager, App Check. Do not introduce AWS, Azure or other clouds unless the user explicitly asks.
- If the brief is ambiguous about a tier (e.g. "contact section" without saying whether answers are stored), pick the **lowest** tier that satisfies it, state the assumption in the plan, and continue.
- Sections of this constitution tagged with a tier (e.g. **[T1+]**) apply **only** when that tier is in scope. Untagged sections always apply.

### 1.2 API layer architecture

```mermaid
flowchart LR
  B[Browser — static site on GitHub Pages<br/>apps/web] -->|process-api adapter, HTTPS + App Check| P[Process API<br/>Cloud Functions for Firebase — apps/api]
  P --> F[(Firestore)]
  P -->|queue port| Q[[Pub/Sub]]
  Q --> L[Listener<br/>apps/listeners/name]
```

- **T0:** only the browser and the static site exist. Data comes from CMS JSON at build time.
- **T1+:** the static site has no server of its own (GitHub Pages), so the **browser calls the Process API** through the `process-api` adapter. The Process API holds every process/business rule and the access to Firestore. It is protected by Firebase App Check, CORS restricted to the site origin, Zod validation, rate limiting and (T3) Firebase ID token verification.
- The UI never talks to Firestore, Pub/Sub or Storage SDKs for writes; it always goes through the Process API. Exception: the Firebase Auth client SDK (T3) and direct uploads with signed URLs issued by the Process API (T4).

---

## 2. Monorepo

```
/
├── apps/
│   ├── web/                # the website (Next.js, static export)            — always
│   ├── docs/               # project documentation (Next.js, static export)  — always
│   ├── storybook/          # component catalog (static build)                — opt-in
│   ├── api/                # Process API on Cloud Functions for Firebase     — [T1+]
│   └── listeners/<name>/   # queue listeners, one app per listener           — [T2]
├── packages/
│   ├── config-eslint/
│   ├── config-typescript/
│   ├── config-tailwind/    # theme: design tokens only
│   ├── design-system/      # reusable UI components built with Tailwind + the theme tokens
│   ├── config-vitest/
│   ├── changelog/          # generates the docs changelog page from Git
│   ├── contracts/          # Zod schemas shared by web ↔ api ↔ listeners    — [T1+]
│   └── core/               # AbstractFactory, ConfigManager port/adapters, base errors
├── design-assets/          # visual input (from the user or an upstream design skill), see § 10
├── deploy/                 # Firebase config (firebase.json, rules, indexes)  — [T1+]
├── .github/workflows/      # GitHub Actions: CI and GitHub Pages / Firebase deploys
├── CONSTITUTION.md
└── package.json
```

- Only create the apps and packages the scope tiers require (§ 1.1). A T0 project has no `apps/api`, `apps/listeners`, `packages/contracts` or `deploy/`.
- Package manager: **pnpm workspaces** + **Turborepo** (build/test/lint only on affected packages, with caching).
- The deployment directory is named `deploy/` to avoid colliding with the `infra/` layer of the applications.

### 2.1 Version control (Git)

- The monorepo is **always controlled by Git**. Nothing is delivered outside version control.
- The root `.gitignore` is kept up to date by the agent whenever new tooling, apps or artifacts appear. At minimum: `node_modules/`, `.next/`, `out/`, `dist/`, `build/`, `coverage/`, `storybook-static/`, `.turbo/`, `.env*` (except `.env.example`), `.firebase/`, `*-debug.log`, service account keys (`*serviceAccount*.json`, `*-adminsdk-*.json`), logs, `playwright-report/`, `test-results/`, OS/editor files.
- Secrets, local env files and build output are never committed.

---

## 3. Stack

| Item | Choice | Tier |
|---|---|---|
| Language | TypeScript (`strict: true`, no implicit `any`) | all |
| Website | Next.js — latest stable, App Router, **`output: 'export'`** (static) | all |
| UI | **Tailwind CSS only**, with a project theme (`packages/config-tailwind`) and design system (`packages/design-system`) | all |
| Motion | CSS transitions by default; `motion` (Framer Motion) for React UI motion; GSAP only for scroll storytelling. Never both libraries in the same component. Always honor `prefers-reduced-motion` | all |
| Input validation | Zod at every boundary | all |
| Unit / component tests | Vitest + React Testing Library (jsdom) | opt-in |
| E2E tests | Playwright | opt-in |
| Component catalog | Storybook (`@storybook/nextjs-vite`) | opt-in |
| Hosting (static) | **GitHub Pages** under the dedicated **`freela-mgmt`** GitHub account, via GitHub Actions | all |
| Process API | **Cloud Functions for Firebase (2nd gen)**, Node.js LTS, Fastify (or Express) app exported as an HTTPS function, OpenAPI 3 | T1+ |
| Database | **Firestore** | T1+ |
| Abuse protection | Firebase **App Check** (reCAPTCHA Enterprise) + rate limiting | T1+ |
| Async messaging | **Pub/Sub** (via Cloud Functions for Firebase triggers) | T2 |
| Email delivery | `notifications` port; adapter `firebase-trigger-email` (Firebase "Trigger Email" extension) or `smtp`; `mock` until credentials exist | T2 |
| Authentication | **Firebase Authentication** | T3 |
| File storage | **Cloud Storage for Firebase** | T4 |
| Secrets | Firebase/Google **Secret Manager** (`defineSecret`) and GitHub Actions secrets | T1+ |

### 3.1 Package registry

- Public npm registry. Lockfile `pnpm-lock.yaml`; CI installs with `--frozen-lockfile`.
- No private registry and no tokens in files.

---

## 4. Architecture (DDD + Ports & Adapters)

### 4.1 Structure per application

Each app with logic (`apps/web`, `apps/docs`, `apps/api`, listeners) follows this structure inside `src/`. In a T0 project, `apps/web` usually only has the `cms` and `config` ports — do not create empty domains or ports.

```
src/
├── domain/
│   ├── aggregates/<domain>/
│   ├── value-objects/<domain>/
│   ├── ports/<infra-type>/            # config, cms, repositories, queue, notifications, auth, storage…
│   └── usecases/<domain>/             # business contracts, one file per use case
├── application/<domain>/              # usecase implementations, one file per use case
├── infra/
│   ├── adapters/<infra-type>/<implementation>/   # mirrors domain/ports
│   └── factories/<domain>/            # ONE factory per domain
│
│   # Delivery — Next.js apps (web, docs):
├── app/                               # App Router pages and layouts (static)
├── components/                        # presentational React components
├── lib/                               # build-time helpers that instantiate factories
│
│   # Delivery — Process API (api) [T1+]:
├── http/                              # routes/controllers, input schemas, middlewares
└── index.ts                           # exports the HTTPS function(s)
```

Static export constraints for Next.js apps: no route handlers, no Server Actions, no middleware, no runtime server features. Data is read at **build time** (Server Components during `next build`) or at **runtime in client components** through the `process-api` adapter (T1+). `next/image` uses `images.unoptimized: true`. Dynamic routes use `generateStaticParams`.

### 4.2 Example `leads` domain [T1+]

```
domain/usecases/leads/submit-lead.usecase.ts                   → interface SubmitLeadUseCase
application/leads/submit-lead.ts                               → class SubmitLead implements SubmitLeadUseCase
domain/ports/repositories/lead-repository.port.ts              → interface LeadRepositoryPort
infra/adapters/repositories/firestore/firestore-lead-repository.adapter.ts   (apps/api)
infra/adapters/repositories/process-api/process-api-lead-repository.adapter.ts (apps/web)
infra/factories/leads/leads.factory.ts                         → class LeadsFactory extends AbstractFactory
```

### 4.3 Dependency rules (mandatory; automated lint is opt-in)

| Layer | May import | May not import |
|---|---|---|
| `domain` | only `domain` | `application`, `infra`, `app`, `components`, React, Next.js, external SDKs |
| `application` | `domain` | `infra`, `app`, `components`, external SDKs |
| `infra/adapters` | `domain`, external SDKs | `application`, `app`, `components` |
| `infra/factories` | `domain`, `application`, `infra/adapters`, `packages/core` | `app`, `components` |
| `lib` | `infra/factories`, `domain` (types) | `application`, `infra/adapters` directly |
| `app`, `components` | `lib`, `domain` (types/VOs) | `application`, `infra` directly |
| `http` (Process API) | `infra/factories`, `domain` (types/VOs) | `application`, `infra/adapters` directly |

- Keep these dependency rules in the implementation. ESLint enforcement (`eslint-plugin-boundaries` or `no-restricted-imports`) is available when lint is explicitly enabled.
- **External SDKs (Firebase Admin, Firebase client, Pub/Sub, SMTP, etc.) are imported only inside the corresponding adapter.**
- Adapters convert external errors into domain errors.

### 4.4 Naming conventions

| Artifact | File | Symbol |
|---|---|---|
| Port | `<name>.port.ts` | `interface <Name>Port` |
| Usecase (contract) | `<action>-<entity>.usecase.ts` | `interface <Action><Entity>UseCase` with `execute(input)` |
| Usecase (impl.) | `<action>-<entity>.ts` | `class <Action><Entity>` |
| Adapter | `<impl>-<name>.adapter.ts` | `class <Impl><Name>Adapter` |
| Factory | `<domain>.factory.ts` | `class <Domain>Factory` |
| Aggregate | `<name>.aggregate.ts` | `class <Name>` |
| Value Object | `<name>.vo.ts` | `class <Name>` |

- Folders and files in `kebab-case`; classes in `PascalCase`.
- **Code, comments, identifiers, config keys, commits and Markdown documentation are in English.** Exception: end-user content (`content/<locale>/`), which follows the site's locale (e.g. `pt-BR`).
- Factories are named after the domain, never after the implementation.

### 4.5 Data safety [T1+]

- Firestore access is request-scoped: no global transactions or cached snapshots across requests.
- **Every mutation is state-aware:** read the current document inside a Firestore **transaction**, validate the allowed domain transition, and write atomically. A failed precondition is a `409 Conflict`, never a silent success.
- **Every command is idempotent:** accept an idempotency key (e.g. client-generated UUID for a form submission); store it (document ID or unique field) and return the original result on retry. Listeners deduplicate before side effects (no duplicate emails).
- Preserve idempotency, transitions and conflicts. Automated coverage is added/run only when tests are explicitly enabled.

---

## 5. Factories

- **One factory per domain, one file**, in `infra/factories/<domain>/`.
- Every factory extends `AbstractFactory` (from `packages/core`) and **receives a `ConfigManager` in the constructor**.
- The factory is the **only place** that reads configuration and injects it into `application` and `infra` classes.

```ts
export abstract class AbstractFactory<TService, TInfra> {
  constructor(protected readonly config: ConfigManager) {}
  make(): TService {
    return this.makeService(this.makeInfra());
  }
  protected abstract makeService(infra: TInfra): TService;
  protected abstract makeInfra(): TInfra;
}
```

- Unknown selection key → explicit error (fail fast), never a silent fallback.

---

## 6. Swapping implementations through configuration (shift keys)

Every port with an adapter and every usecase with an implementation has a selection key, even with a single implementation.

```jsonc
{
  "infra": {
    "cms": { "provider": "json", "json": { "contentDir": "content" } },
    "repositories": {                                   // [T1+]
      "provider": "process-api",
      "process-api": { "baseUrl": "https://<region>-<project>.cloudfunctions.net/api", "timeoutMs": 8000 }
    }
  },
  "domains": {
    "leads": { "usecases": { "submitLead": "default" } }
  }
}
```

- Adapters: `infra.<port>.provider` + a block named after the provider; per-domain override `infra.<port>.overrides.<domain>.provider`.
- Usecases: `domains.<domain>.usecases.<usecase>`.
- The factory keeps a registry `{ [provider]: () => instance }`.
- **Secrets never live in config.** Config stores only the secret name (`Env`/`Secret` suffix). Public Firebase web config (apiKey, projectId, appId) is not a secret but still lives in config, not in code.
- Every shift key is documented in `apps/docs`.

---

## 7. ConfigManager

- Port in `packages/core` (re-exported in apps). Implementation: **JSON** (`config/default.json` + `config/<APP_ENV>.json`), validated with Zod at load; invalid config fails the build/start.
- In static Next.js apps, config is resolved **at build time**; only public values may reach the browser bundle.
- `CONFIG_PROVIDER=json|env` (default `json`).

---

## 8. Content (CMS)

- Port in `domain/ports/cms/`; implementation **JSON files** in `apps/<app>/content/<locale>/`, read at build time.
- All site copy lives in CMS JSON, never hardcoded in components.
- Ready for other CMSs via `infra.cms.provider`.

---

## 9. Next.js and React

- Server Components by default (rendered at build time). `"use client"` only for interactivity, state, browser APIs or runtime calls to the Process API.
- Build-time helpers in `src/lib/` instantiate the factory and call `make()`; client components receive data via props or call a client-safe service obtained from a client factory helper (`src/lib/client/`) that only wires the `process-api` adapter.
- **Composition root:** each page composes data and injects it into pure presentational components. Presentational components do not fetch data.
- `basePath`/`assetPrefix` come from config so the site works under `https://<user>.github.io/<repo>/` and under a custom domain.
- SEO is mandatory: metadata per page, Open Graph, `sitemap.xml`, `robots.txt`, JSON-LD (`Organization`/`Product`/`LocalBusiness` as applicable). Preview deployments of sites that recreate an existing company's site are `noindex` until the user says otherwise.

### 9.1 Process API (`apps/api`) [T1+]

- Same DDD architecture and standards.
- Delivered as an HTTPS function (Cloud Functions for Firebase 2nd gen) wrapping a Fastify/Express app; region and project from config/`.firebaserc`.
- `http/`: thin controllers that validate input (Zod), obtain the service from the factory and map domain errors to HTTP.
- **OpenAPI 3** in `apps/api/openapi/`, updated with every route change; Swagger UI at `/docs` controlled by `http.swagger.enabled`. Route versioning `/v1/...`.
- Security: CORS limited to the site origins, App Check token required on `/v1/*`, rate limiting per IP, payload size limits, honeypot field on public forms.
- Zod schemas shared with the web app live in `packages/contracts`.

### 9.2 Asynchronous services and listeners [T2]

- The async usecase lives in the Process API and publishes through the `queue` port; adapter `pubsub` (shift key `infra.queue.provider`). Topic names from config.
- **The listener is implemented in the same request**, as a separate app in `apps/listeners/<name>/`, delivered as a **Cloud Functions for Firebase Pub/Sub-triggered function** (`onMessagePublished`). Same DDD structure; `index.ts` is a thin entry point.
- Messages have a versioned, Zod-validated schema in `packages/contracts`. Listeners are idempotent, use retries and a dead-letter topic.
- Document the flow in `apps/docs`.

### 9.3 Notifications / email [T2]

- The notification usecase in the Process API **never sends directly**: it publishes to the queue.
- The listener delivers through the `notifications` port (`infra.notifications.provider`): `firebase-trigger-email` (writes to the extension's `mail` collection), `smtp`, or `mock`.
- If sender address, SMTP/extension setup or recipients are not provided, use `mock` (structured log + Firestore outbox) and mark the real channel `[TBD]`. Never invent credentials or addresses.

### 9.4 Authentication [T3]

- `auth` port, adapter `firebase-auth`. Sign-in UI in the static site via the Firebase Auth client SDK (inside the adapter).
- Static hosting cannot protect pages on the server, so **protected data is only ever served by the Process API**, which verifies the Firebase ID token (issuer, audience, signature) and domain roles (custom claims mapped via `infra.auth.firebase-auth.roleMapping`) on every request. Protected pages render a client-side guard, but security relies on the API.
- Firestore and Storage Security Rules deny direct client access unless explicitly designed otherwise.

### 9.5 File storage [T4]

- `storage` port, adapter `firebase-storage`. Uploads either through the Process API or **direct from the client with signed URLs issued by the Process API** — pick the simplest one that meets the size requirements and state it in the plan.
- Private buckets, size/content-type limits, Storage Security Rules written and tested.

---

## 10. Look and feel (Tailwind, design assets, design system and theme)

- **Tailwind CSS is the only styling technology.** No third-party UI kits, no CSS-in-JS. No hardcoded colors, fonts, spacing, radii or shadows outside the theme tokens.
- **Design input comes from `design-assets/`.** It is filled either by the user or by an upstream design skill (e.g. an art direction document, tokens, references, extracted brand assets from an existing site). If `design-assets/` is empty and no upstream skill provided a direction, ask the user for the assets folder; never fabricate a brand identity silently.
- From those assets the agent creates two separate packages:
  1. **Theme — `packages/config-tailwind`:** tokens only (palette, typography, spacing, radii, shadows, breakpoints, motion durations/easings, dark mode if applicable).
  2. **Design system — `packages/design-system`:** accessible React components and icons built only with theme-backed Tailwind classes. No business logic.
- Accessibility: **WCAG 2.1 AA** (semantics, focus, contrast, labels, reduced motion). If the palette fails contrast, report it and propose compliant adjustments.
- Keep the website responsive and efficient through basic visual/functional checks. Run Lighthouse by default and compare the new preview with the existing-site baseline; apply a hard score budget only when explicitly requested; preserve preview noindex even when it lowers the raw SEO score.

### 10.1 Purposeful motion (mandatory design step)

In the Site Studio flow, start design with emil-design-eng and ask-emil; record a per-page/interaction motion plan in design-assets/motion-plan.md. Once a first layout exists, run find-animation-opportunities, then select animate, choreograph, gestures or the relevant implementation skill based on purpose. Finish with review-animations and direct browser inspection. Sites must feel alive; generic hover alone is not an automatic substitute for motion design. Reject individual effects that hinder reading or action, and explain the omission. CSS-first and T0 never justify skipping this process. Honor reduced motion and pointer capabilities.

### 10.2 Storybook (`apps/storybook`, opt-in)

Do not create/update/build/start/publish Storybook by default. Preserve an existing catalog. Only when enabled, provide stories for new/changed components with fixtures, relevant variants, autodocs and the theme. Run addon-a11y/addon-vitest automation only when the corresponding test opt-in is also enabled.

---

## 11. Verification and optional quality tooling

Default verification is the required static build/export plus direct visual/functional checks: responsive pages, working images/links, basic navigation/contact actions, accessible semantics/focus and purposeful motion with reduced-motion behavior. Start only the necessary website/docs preview. Also run Lighthouse on the served preview and compare with the existing-site baseline when available. This does not enable automated suites, lint or Storybook.

When explicitly enabled, use the existing tools as appropriate: Vitest/RTL for unit and component tests, Playwright for E2E, Supertest/contracts/emulators for requested T1+ verification, ESLint for boundaries and Storybook addon tests for the enabled catalog. Coverage targets (90% per affected app) apply only to an explicitly requested coverage/full-test pass, not to ordinary site delivery. Add regression tests when the user has enabled automated tests; otherwise verify the corrected behavior directly. Tests never call real external services.

Report exactly which checks ran and which optional tools were disabled. Do not present omitted suites as passed. Optional tools must not block a default build or publication, but observed build/functionality failures must still be fixed.

---

## 12. Documentation (`docs` app)

- Every change updates `apps/docs` (CMS JSON): what it is, how to use it, domains/ports/adapters, shift keys, Process API routes (T1+), async flow (T2), and the scope tiers in use.
- **Changelog page (mandatory):** generated from Git by `pnpm changelog` (`packages/changelog`), never edited by hand, regenerated on every change; uncommitted work under "Unreleased".

---

## 13. Security

- Secrets only in Secret Manager (`defineSecret`) and GitHub Actions secrets; never in code, config or commits.
- Zod validation of every external input, output encoding, OWASP Top 10.
- No PII in logs, screenshots or test fixtures.
- Firestore and Storage Security Rules default to **deny all** and are versioned and tested (T1+).
- Content and assets taken from an existing website: keep facts (services, addresses, numbers), rewrite the copy, and flag images without a clear license as `[TBD - license]` instead of publishing them silently.

---

## 14. Deploy (GitHub Pages + Firebase) and CI

### Release stages — initial preview and final production

- **Every initial deployment is a preview under the dedicated `freela-mgmt` GitHub Pages account.** Build Next.js with `output: 'export'`; Pages cannot run the Node server produced by `output: 'standalone'`. Configure the repository basePath, asset paths, unoptimized images and pre-generated routes. Keep the preview noindex and visibly distinguish simulated interactions.
- **Do not deploy anything to Firebase during the initial preview**, including backend functions, rules, databases, queues, authentication or storage. Requested T1–T4 capabilities retain their intended architecture and local/emulator validation, but the public preview uses explicit demo fixtures/adapters. Do not collect real submissions, send emails, accept uploads or present simulated authentication/persistence as working. Existing real contact links can remain functional.
- **Firebase is the final release destination only when the user explicitly requests it after reviewing the preview.** A favorable review is not an instruction to deploy. Do not require a Firebase project or region merely to publish the Pages preview; collect those values when final release preparation needs them.
- For final production, use **Firebase Hosting** for the existing static export where suitable, with the production basePath/URLs and indexing policy reviewed; deploy the required Firebase backend targets only for the requested tiers. A future server-rendered/standalone Next.js release requires a separately verified Firebase-compatible server hosting configuration; do not upload a standalone build to static Hosting or change runtime mode automatically.
- Production workflows must be manually gated/separate from Pages preview pushes. A push to main must not automatically perform the first or an unrequested Firebase release. The deployment rules below apply within these stage boundaries.


- **CI/CD platform: GitHub Actions** under the dedicated **`freela-mgmt`** GitHub account. The default publication owner is `freela-mgmt`; do not fall back to the personal account.
- **Initial preview: static apps (`web`, `docs`; `storybook` only when enabled) → GitHub Pages.** GitHub Pages serves one site per repository, so a single Pages workflow assembles one artifact: `web` at the root, `docs` under `/docs`, Storybook under `/storybook` only for an explicitly enabled catalog build. It uses `actions/configure-pages`, `actions/upload-pages-artifact` and `actions/deploy-pages`, runs on push to `main` with path filters for these apps and their packages, and is preceded by the build and basic artifact checks; run full quality jobs only when explicitly enabled.
- `basePath` is `/<repo>` for `https://<user>.github.io/<repo>/` and empty for a custom domain (`CNAME` file in the artifact, configured only when the user provides the domain). Add `.nojekyll` to the artifact.
- **Firebase backend (T1+) → `firebase deploy`**, with **one workflow per backend app** (`api`, each listener) available only for the explicitly requested final release, filtered by changes to that app or the packages it depends on and deploying only its target (`--only functions:<codebase>`; rules/indexes in their own job). Authentication from GitHub Actions uses Workload Identity Federation (preferred) or a service account key stored as a GitHub secret.
- The Firebase **project ID and region are `[TBD]`**: ask the user once and store them in `.firebaserc`/config. Never invent them.
- **GitHub Pages preview publication is autonomous:** when the user requests building or continuing a site, create or reuse a suitable repository under the configured `freela-mgmt` owner, choose a descriptive repository name and public visibility when needed for Pages, enable Pages and publish without a separate confirmation. State the repository and public-source visibility in the delivery. Do not publish under a different owner without explicit user direction. Firebase final release remains a separate explicit user request; this preview authorization does not authorize Firebase deployment.
- Prerequisites the agent checks (and asks the user to fix, never to paste credentials in chat): `gh auth status` authenticated as `freela-mgmt` (verify `gh api user --jq .login`), or authenticated access explicitly authorized for that destination; do not request secrets in chat; `firebase login` (T1+).
- GitHub Pages on a free plan requires a **public** repository; warn the user that the source code becomes public.

---

## 15. Definition of Done (per change)

- [ ] Scope tiers classified from the brief and recorded in the plan; nothing built beyond them
- [ ] Domain modeled only where logic exists; factories, shift keys and config schema updated
- [ ] UI from `design-assets/`; theme and design system kept separate; Tailwind only; WCAG 2.1 AA; reduced motion respected
- [ ] Static export builds with the correct `basePath`; SEO metadata, sitemap, robots and JSON-LD present
- [ ] [T1+] Process API routes, OpenAPI, Swagger, App Check, CORS, rate limit; Firestore transactions + idempotency; rules deny-by-default and tested
- [ ] [T2] Queue usecase in the Process API, listener app implemented, dead-letter topic, idempotent delivery; email via `notifications` port (or `mock` + `[TBD]`)
- [ ] [T3] Firebase Auth adapter, token verification on every protected API route
- [ ] [T4] Storage port, rules and limits
- [ ] [Opt-in Storybook] Stories/catalog updated only when requested; preserve disabled catalog files
- [ ] [Opt-in tests/coverage] Requested automated suites and coverage targets verified; otherwise report disabled
- [ ] Docs and regenerated changelog
- [ ] Required build/export and basic visual/functional/motion checks completed; start only the previews in scope
- [ ] GitHub Actions workflows: Pages workflow for static apps; one workflow per Firebase backend app
- [ ] `.gitignore` updated; no secrets committed

---

## 16. Pending decisions

| Item | Status |
|---|---|
| GitHub repository name and visibility (`freela-mgmt` account) | `[choose autonomously for the Pages preview; preserve an existing repository and visibility when compatible]` |
| Custom domain for GitHub Pages | `[TBD - optional]` |
| Firebase project ID and region | `[TBD - ask when preparing the requested final Firebase release]` |
| Email sender, recipients and delivery setup (Trigger Email extension or SMTP) | `[TBD - use mock until provided]` |
| Design assets | `[from the user or an upstream design skill; ask only if both are missing]` |
