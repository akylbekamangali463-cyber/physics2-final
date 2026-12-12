# Physics II · Study & Practice

Physics 2 practice site with **300 multiple-choice questions** from 15 lectures, answer explanations, mistake review, animated lecture covers and four switchable themes. Opens immediately without registration. Guest progress and current tests stay in this browser, with no progress API requests. Optional email/password accounts at `/account` provide per-account progress sync. Guest and account progress remain separate; clearing browser data removes guest progress.

## Project files

| File / folder | Edit here to change |
| --- | --- |
| `data/questions.json` | Questions, answers and explanations |
| `web/app.html` | Signed-in page structure |
| `web/app.css` | Appearance and themes |
| `web/js/app.js` | Quiz and progress behaviour |
| `web/js/motion.js`, `themes.js`, `click-effects.js` | Animations and interaction |
| `web/login.html`, `web/login.css`, `web/js/login.js` | Registration and login |
| `web/assets/lecture-atlas.png` | Lecture artwork |
| `src/worker.js` | Authentication and progress API |
| `migrations/` | Database schema |

Run `npm install`, then `npm test`. The build generates `dist/worker.js`; do not edit that generated file.

## Deploy from GitHub to Cloudflare Workers Free

1. In Cloudflare choose **Workers & Pages → Create application → From Git repository → GitHub**.
2. Connect this repository. Use Worker name **physics2-final**, branch **main**, root directory **/**.
3. Build command: **npm run build**. Deploy command: **npx wrangler deploy**.
4. Use **Workers Free**. No paid plan or custom domain is required.
5. Bind a D1 database with variable name **DB**. The configuration supports automatic provisioning; if you create the database manually, name it **physics2-final-db** and add its real `database_id` to `wrangler.jsonc`.
6. Initialize the database with `npm run db:migrate` using your signed-in local Wrangler, or run the four migration statements, in order, in the D1 dashboard console.
7. Add **AUTH_PASSWORD_PEPPER** as an encrypted Worker **Secret** in Cloudflare Settings. Use a random value of at least 32 characters and retain it securely. Never store its value in GitHub or client code. Registration only works after this secret and the schema are configured.
8. Test account creation, login, saved progress and logout on the workers.dev URL returned by Cloudflare.

Once Git integration is connected, commits pushed to main can trigger Cloudflare builds and production deployments. Keep the Worker name in the dashboard and wrangler.jsonc identical. Use pull requests for changes you want to review before publication.

### Accounts and data

The email is a login identifier; verification email and password recovery are not implemented. Passwords are HMAC-preprocessed with the deployment-only secret, then hashed using PBKDF2-SHA256 with random per-account salts. Session cookies are HttpOnly, Secure and SameSite=Lax; only token digests are saved. Authentication has rate limits and progress is scoped to the session account.

This repository contains **no production accounts, password hashes, sessions or secret values**. An existing database is not copied automatically. To preserve old accounts, migrate their records and retain the original password pepper; new host cookies require users to sign in again.

## Official references

- https://developers.cloudflare.com/workers/ci-cd/builds/
- https://developers.cloudflare.com/workers/configuration/secrets/
- https://developers.cloudflare.com/d1/get-started/


## Practice & Finals

The `#materials` section includes 42-page practice solutions and 14-page annotated exam notes. The source documents are served from `public/materials/` using Workers Static Assets and can be read or downloaded without an account. The image-heavy exam PDF is optimized for web delivery; the source notes and solutions are reference documents, not automatically graded questions. Edit document titles and page indexes in `web/js/app.js`.



## Interactive final ticket

`web/js/final-review.js` provides ten transcribed exam questions with answer checking, formulas, worked explanations and common mistakes. The native reader replaces the final PDF embed at `#document/final`; the annotated PDF remains an optional reference. Final-ticket answers are saved locally, separately from lecture progress, for both guests and signed-in users.

## Native worked practices

`data/practice.json` holds 89 problems and reference activities from all ten practices, with English conditions, normalized formulas and Russian worked steps. `web/js/practice.js` renders these as readable cards with solution reveals, search, topic navigation and browser-local review marks. Old `#document/solutions/PAGE` links select the corresponding practice. Source ambiguities and incomplete puzzle references are explicitly retained. PDFs remain optional references.

## Observatory Studio appearance

`web/studio.css` provides the compact responsive navigation, editorial hero, practice rail and aligned lecture cards across the four existing themes. Lecture artwork adds topic-specific vector pulses on click; `web/js/studio.js` adds restrained pointer parallax on the hero. Decorative motion respects the motion toggle and reduced-motion preference.
