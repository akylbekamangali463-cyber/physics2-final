# Physics II · Study & Practice

Physics 2 practice site with **300 multiple-choice questions** from 15 lectures, answer explanations, mistake review, animated lecture covers and three reading themes. Opens immediately without registration. Guest progress and current tests stay in this browser, with no progress API requests. Optional email/password accounts at `/account` provide per-account progress sync. Guest and account progress remain separate; clearing browser data removes guest progress.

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

`data/practice.json` holds 89 problems and reference activities from all ten practices, with English conditions, normalized formulas and English worked steps. `web/js/practice.js` renders these as readable cards with solution reveals, search, topic navigation and browser-local review marks. Old `#document/solutions/PAGE` links select the corresponding practice. Source ambiguities and incomplete puzzle references are explicitly retained. PDFs remain optional references.

## Observatory Studio appearance

`web/studio.css` provides the compact responsive navigation, editorial hero, practice rail and aligned lecture cards across Gold, Paper and Slate Focus themes. Lecture artwork adds topic-specific vector pulses on click; `web/js/studio.js` adds restrained pointer parallax on the hero. Decorative motion respects the motion toggle and reduced-motion preference.

## Guided course and preparation modes

The learning path has 15 units, 45 theory readings, 15 worked examples, 15 independent exercises and five-question checkpoints. A unit is complete after its five reading/example/practice steps are marked and a checkpoint score of at least 4/5 is recorded. Course reading marks, working notes, practice review marks and final-ticket answers remain local to the browser, scoped to the signed-in account or guest. Lecture-question records still sync for signed-in accounts.

Mock exams use 20 questions spanning all 15 units, a persisted 30-minute wall-clock deadline, editable answers and explanations revealed only after submission. Exam completion updates lecture-question records once. It is a practice simulation, not an official exam prediction.

The bank retains 300 questions: 60 were refreshed with core application questions and new IDs; unchanged question IDs preserve their answer history. Historical retired-question database rows are retained but excluded from current progress. `data/question-updates.json` records the replacements.

The worked practices include 83 physics problems with detailed Given/Find/method/working/answer/check sections and 250 native MathML equations. Six incomplete puzzles or reference keys are optional and excluded from the main physics route. Original PDFs remain available as source references.

Run `npm test` for authentication, per-account progress, question revisions, guided-course progression, exam timing/resumption and full mathematical working checks. No new database migration is required for this update.
