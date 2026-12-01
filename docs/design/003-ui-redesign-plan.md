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

## 2. Design direction: "Steadfast editorial"

Sumud means steadfastness. The look should feel calm, grounded and confident, not a neon AI-SaaS template.

- **Mood:** editorial and warm. Large serif display type, generous whitespace, one strong accent per screen.
- **Heritage, done with restraint:** a tatreez (Palestinian cross-stitch) geometric motif used as a faint grid/pattern in the hero, section dividers and the 404, never as wallpaper. Watermelon colours stay, but red is reserved for primary actions and green for success/score states so each colour keeps meaning.
- **Dark-first**, with a light theme designed in parallel (tokens make this cheap).

### Colour tokens (semantic, defined once in `index.css` `@theme`)

| Token | Dark | Light | Use |
|---|---|---|---|
| `--color-bg` | `#0F0E0D` warm black | `#F6F3EC` paper | Page background |
| `--color-surface` | `#181715` | `#FFFFFF` | Cards, panels |
| `--color-surface-2` | `#211F1C` | `#EFEBE2` | Inputs, nested surfaces |
| `--color-border` | `#2C2A26` | `#DDD7CB` | Hairlines |
| `--color-fg` | `#F4F1EA` | `#151412` | Primary text |
| `--color-muted` | `#A39E93` | `#5E594F` | Secondary text (checked ≥ 4.5:1 on bg) |
| `--color-accent` | `#E0263F` | `#C8102E` | Primary CTA, focus ring |
| `--color-success` | `#2FA36B` | `#007A3D` | Scores, "strong fit", confirmations |
| `--color-olive` | `#8A9A5B` | `#5F6B3A` | Tatreez motif, tags, blog categories |

Dark mode uses lifted variants of red/green (not the raw flag hex) so they pass contrast on near-black.

### Typography

- Display: **Instrument Serif** (headlines, blog titles, big numbers).
- UI/body: **Geist** or **Inter** variable, 16px base, 1.6 line height, 65–75ch measure for blog prose.
- Arabic: **IBM Plex Sans Arabic** for the صمود wordmark and any Arabic copy.
- Scale: 12 / 14 / 16 / 18 / 24 / 32 / 48 / 72 (hero, clamp-based). Tabular figures for scores and counts.
- Fonts self-hosted or Google Fonts with `display=swap`; preload only the display face.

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
| Hero product demo | Marketing | Explanation | A job description types in → score ring fills to 87 → matching points tick in → letter paragraph writes. Loops, pauses off-screen, static final frame under reduced motion |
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
