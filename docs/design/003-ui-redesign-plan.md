# 003: UI redesign — marketing site, blog, about, and app shell

> Status: draft plan, waiting on the open decisions in section 9.
> Owner: design team.
> Scope: `frontend/` only. No backend or API contract changes.
> Skills used: `ui-ux-pro-max` (rule priorities), `emil-design-eng`, `animate`, `find-animation-opportunities`, `review-animations` (motion), `apple-design` (press/response feel).

---

## 1. Where we are today

| Area | Current state | Problem |
|---|---|---|
| Routing | `/` is the Dashboard. No public pages at all | A visitor lands inside the tool with no explanation, story, or trust signals |
| Visual system | Hex values inline in every component (`#2A2A2A`, `#C8102E`...), `index.css` has 6 tokens, `App.css` is Vite boilerplate | No single source of truth; hard to theme; inconsistent greys (`gray-900` sidebar vs `#1A1A1A` top bar) |
| Typography | System font, no scale | Looks like a template; no brand voice |
| Motion | `transition-colors` on nav only | No press feedback, results "teleport" in on the scorer |
| Feedback | `alert()` for errors and "coming soon" | Blocks the page, feels unfinished |
| Identity | Hard-coded "AJ" avatar, founder email in Dashboard | Personal-project feel, not a startup |
| Pages | Dashboard, Job Scorer, Chat, Settings | No landing, about, blog, privacy, terms, contact, 404 |

## 2. Design direction: "Clean and alive" (revised 1 Dec 2026)

The first pass (dark, serif, red accents) read as generic. Revised direction after design review:

- **White, light-only marketing site.** Quiet surfaces, one hairline per edge, soft two-layer shadows. The app keeps its light/dark toggle and now defaults to light; a saved choice always wins.
- **Ink is the primary colour; flag colours are highlights.** Primary buttons are near-black (#0C0C0D). Green (#007A3D) means fit/success, red (#C8102E) marks documents and small accents. Never large red fills.
- **Show the product, do not decorate it.** The hero is a stage of real product objects (fit card with a score ring, CV, job post, a cover letter typing itself, preference chip) that enter once, bob gently and follow the pointer with depth. Each how-it-works step has an object that acts out the step on hover.
- **Heritage, in small doses.** The صمود wordmark and a red/green mark; no patterns or flag imagery as decoration.

### Tokens (`frontend/src/styles/site.css`)

| Token | Value | Use |
|---|---|---|
| `--bg` / `--surface` | `#FFFFFF` | Page, cards |
| `--surface-sunken` | `#F6F6F4` | Bands, object wells, footer |
| `--fg` | `#0C0C0D` | Headings, primary buttons |
| `--fg-2` / `--fg-3` | `#4B4B52` / `#6E6E76` | Body / captions (both pass AA on white) |
| `--hairline` | 8% ink | Card edges, dividers |
| `--brand-green` / `--brand-red` | `#007A3D` / `#C8102E` | Fit and success / documents and accents |
| `--r-sm/md/lg/xl` | 10 / 12 / 20 / 28px | Chips / buttons / cards / panels |
| `--elev-xs…lg` | two-layer shadows | Resting → floating |

Names avoid Tailwind v4's own theme variables (`--radius-*`, `--shadow-*`).

### Typography

- Display: **Bricolage Grotesque** (600, -0.035em, optical sizing). Hero 44→88px fluid, H2 32→52px.
- Body/UI: **Inter** (cv11, ss03), 16px base, lead 17→20px.
- Arabic: **IBM Plex Sans Arabic** for صمود.

### Sizing rationale

- Buttons: 52px for the single action a section asks for, 44px for everything else (touch minimum), 36px only for desktop chrome (grows to 44px on touch). Padding is 0.45 × height so every size keeps its proportions.
- Cards nest radii (outer = inner + padding) so corners look concentric.
- Text measure capped: hero 14ch, lead 34rem, section intros 640px.

## 3. Information architecture

```
Public (MarketingLayout: top nav + footer)
  /                 Landing
  /about            Story, mission, team, values
  /blog             Index: featured post, category filter, grid
  /blog/:slug       Article: reading time, TOC, author, related posts
  /privacy          How your documents are stored and used
  /terms            Terms of use
  /contact          Contact + feedback (mailto first, form later)
  *                 404 with tatreez motif

App (AppLayout: sidebar + top bar)   moves from / to /app
  /app              Dashboard
  /app/scorer       Job Scorer + cover letter
  /app/chat         Chat
  /app/settings     Documents, CV, preferences
```

Route-level code splitting (`React.lazy`) so the marketing bundle never ships the app pages, and the PDF generator only loads on the scorer.

## 4. Landing page, section by section

1. **Nav**: wordmark (Sumud + صمود), links (Product, How it works, Blog, About), "Open app" CTA. Becomes a blurred, bordered bar after 24px of scroll.
2. **Hero**: headline "Be Sumud in your job search." Sub: "Feed it your story once. Score every job, write every cover letter, in your voice." Primary CTA "Start applying smarter", secondary "See how it works". Right side: **animated product demo** (section 6).
3. **The problem**: three short stats-free lines on why applying is exhausting (time, tailoring, rejection). No invented numbers.
4. **How it works**: 3 steps (Feed your documents → Sumud learns your story → Apply with a score and a letter), connected by a line that draws as you scroll.
5. **Feature bento**: Job Fit Scorer (large tile with live ring), Cover Letter, Chat grounded in your docs, Document ingestion, CV preview, Preferences.
6. **Built on your data, not the internet**: RAG explained in plain words plus a privacy promise linking to `/privacy`.
7. **Founder story**: the Germany story from the README, pull-quote in serif, link to `/about`.
8. **From the blog**: latest 3 posts.
9. **FAQ**: accordion (native `<details>` for accessibility, animated height via `grid-template-rows`).
10. **Final CTA** band with the tatreez motif.
11. **Footer**: product, company (About, Blog, Contact), legal, GitHub, "Built with Palestinian pride".

No fake logos, testimonials or user counts. Social proof gets added only when it is real.

## 5. About and Blog

**About:** origin story, mission ("help job seekers keep going"), what Sumud means, values (Steadfast, Personal, Private, Open), team grid (Ahmad, Omar, Rawand: photo, role, one line, links), open-source note + license, contact CTA.

**Blog:**
- Content as Markdown files in `frontend/src/content/blog/*.md` with front-matter (title, slug, date, author, category, cover, excerpt). Loaded with Vite `import.meta.glob`, rendered with a small Markdown library. No CMS until we need one.
- Index: featured post hero, category chips (Job search, Cover letters, Building Sumud, Resilience), card grid.
- Article: cover, reading time, sticky table of contents on desktop, prose styles, author card, prev/next, related posts.
- Seed with 3 launch posts (drafted by me, edited by the team): "Why we built Sumud AI", "How the Job Fit Score works", "Writing a cover letter that sounds like you".

## 6. Motion plan (per the `animate` / `review-animations` standards)

Tokens added once and reused everywhere:

```css
--ease-out: cubic-bezier(0.23, 1, 0.32, 1);
--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1);
--dur-press: 140ms; --dur-ui: 200ms; --dur-reveal: 600ms;
```

| Moment | Frequency | Purpose | Recipe |
|---|---|---|---|
| Hero entrance | Once per visit | Delight | Headline words fade + rise 8px, 40ms stagger, `--ease-out`, CSS only |
| Hero floating objects | Marketing | Explanation | Objects enter once (900ms, staggered), bob on 6–9s sine loops, pointer parallax by depth (mouse only). Ring fills to 87 with a matching count-up, strengths settle in, letter types once. Bobbing pauses off-screen; reduced motion gets a still, complete scene |
| Scroll reveals | Once per section | Preventing a jarring change | `opacity 0 → 1`, `translateY(12px) → 0`, 600ms `--ease-out`, IntersectionObserver adds a class, fires once |
| "How it works" line | Once | Explanation | SVG stroke draw tied to scroll progress |
| Buttons, cards | Tens/day | Feedback | `:active { scale(0.97) }`, 140ms; hover lift only under `(hover: hover)` |
| Nav bar | Constant | State | Background/border transition 200ms `ease` |
| FAQ accordion | Occasional | State indication | `grid-template-rows: 0fr → 1fr` + opacity |
| Scorer result (app) | Occasional | State indication | Ring animates 0 → score once, cards fade in with 40ms stagger |
| App sidebar nav | 100+/day | none | **No animation.** Instant active state |

Rules: transform and opacity only, never `scale(0)`, never `ease-in`, all of it inside `@media (prefers-reduced-motion: no-preference)`. Tool choice: CSS + IntersectionObserver first; add **Motion** only if the hero demo needs springs or exit animations.

## 7. App shell refresh (no logic changes)

- Move pages under `/app`, apply tokens, replace inline hex values.
- Sidebar: wordmark, nav with icon + label, collapsible on mobile into a sheet, "Back to site" link, theme toggle.
- Replace `alert()` with an accessible toast (`aria-live="polite"`) and inline field errors.
- Skeletons instead of the spinner for >300ms loads; score ring component shared with the landing demo.
- Remove the hard-coded "AJ" avatar until auth exists; move the founder email to `/contact`.

## 8. Delivery phases

| Phase | Output | Size |
|---|---|---|
| 0. Foundations | Tokens, fonts, theme toggle, `Button`, `Container`, `Section`, `Card`, `Badge`, `Reveal`, router split into Marketing/App layouts, delete Vite boilerplate CSS | S |
| 1. Landing | All 11 sections + hero demo | L |
| 2. About + Blog | Pages, Markdown pipeline, 3 seed posts | M |
| 3. Supporting pages | Privacy, Terms, Contact, 404, per-route `<title>`/meta, OG image, favicon | S |
| 4. App shell | Layout, sidebar, toasts, skeletons, token migration of the 4 app pages | M |
| 5. QA | `review-animations` pass, a11y (keyboard, focus, contrast), 375px / 768px / 1440px, reduced motion, Lighthouse ≥ 90 | S |

Each phase is a reviewable commit; screenshots for design review after phases 1, 2 and 4.

## 9. Decisions (1 Dec 2026)

1. **URL structure**: landing at `/`, app under `/app/*`.
2. **Animation**: CSS + IntersectionObserver first; add Motion only if the hero demo needs springs or exits.
3. **Blog content**: Markdown files in `frontend/src/content/blog/`.
4. **Base branch**: build on top of `feature/frontend-themes-chat-streaming`, so streaming chat and its `data-theme` / `sumud-theme` mechanism are kept. The new tokens extend its CSS variables instead of replacing them.

Still needed from the team: photos/bios for the About page, a real contact address, GitHub/social links, and any pricing or waitlist plan.

## 10. QA results (Phase 5, 8 Dec 2026)

Checked on every public and app page, at 375, 768, 1024, 1280 and 1440px, light and dark (app).

| Area | Result |
|---|---|
| Accessibility (scripted) | One `h1` per page, no skipped heading levels, every link/button named, every field labelled, no duplicate ids, all text at or above WCAG AA contrast (lowest: 6.3:1 in the dark band) |
| Keyboard | Skip link first on Tab, visible 2px focus ring everywhere, mobile menu closes on Escape and returns focus to its button |
| Layout | No horizontal scroll at any width; hero floating objects and CTA chips start at 1024px (they covered content on tablets); feature tiles pair up 2×2 on tablets |
| Motion | Audited against `review-animations` standards: no `ease-in`, no `scale(0)`, no `transition: all`; parallax writes transforms per object instead of a parent CSS variable; JS smooth scrolling and toasts respect reduced motion |
| Performance | Job Scorer chunk 407 KB → 8 KB (PDF library loads on download); Markdown renderer only on blog articles; app and secondary pages lazy-loaded |

Not covered: Lighthouse (no runner in this environment), real backend responses (results checked with stubbed data until `.env` keys exist), screen-reader testing with NVDA/VoiceOver, and reduced motion emulated only by code review.
