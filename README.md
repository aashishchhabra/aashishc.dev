# aashishc.dev

Personal portfolio site for Aashish Chhabra — Senior Lead Engineer, platform engineering and architecture leader.

Plain HTML, CSS and JavaScript with no build step and no libraries. The home page is `index.html` (inline styles and script); fonts come from Google Fonts.

## Local preview

Just open the file directly, or serve it locally:

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Deployment (GitHub Pages)

1. Push this repo to GitHub as `aashishc.dev`.
2. In the repo, go to **Settings → Pages**.
3. Under **Build and deployment → Source**, choose **Deploy from a branch**.
4. Branch: `main`, folder: `/ (root)`. Save.
5. **Custom domain** should show `aashishc.dev` automatically (read from the `CNAME` file at the repo root). Once GitHub finishes issuing the SSL certificate (can take up to ~30 min after DNS resolves), check **Enforce HTTPS**.

### DNS

The domain is registered on Cloudflare. Records point at GitHub Pages' four apex IPs, added as **DNS only** (grey cloud, not proxied) — Cloudflare's proxy interferes with GitHub's SSL certificate issuance and domain verification:

- `A` records for the apex domain (`aashishc.dev`) → `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
- Optional `CNAME` record for `www` → `aashishchhabra.github.io`

If the domain ever moves to a new registrar/DNS provider, or Pages needs to be re-pointed, the `CNAME` file and the `og:url` / `canonical` / `og:image` / `twitter:image` meta tags in `index.html` and both case study pages, plus `robots.txt` and `sitemap.xml`, are where the domain is hardcoded.

## Features

- Pipeline hero comparing project onboarding before and after the CI/CD framework
- Three project stories: CI/CD (example marker file), Kafka-as-a-Service (request flow) and Cloudera (cluster scale), plus five shorter project tiles
- Career steps, "How I work" switches, skills grouped by depth, certifications and awards
- Contact section by country (India, Australia, UK) with the matching résumé as PDF or Word
- Two case study pages with interactive architecture diagrams
- Command Center terminal and a `⌘K` / `Ctrl+K` jump palette
- Light and dark themes (saved, defaults to the system preference); content stays readable without JavaScript
- Anonymous, cookie-free visit counting via GoatCounter (`aashishc.goatcounter.com`); elements with a `data-track` attribute are counted as click events (`resume-pdf-*`, `resume-docx-*`, `hero-resume-*`, `contact-*`, `copy-*`)

## Structure

- `index.html` — the home page
- `case-study-kafka.html`, `case-study-kaas.html` — case studies
- `tokens.css` — colours, fonts and base styles shared by every page
- `404.html`, `robots.txt`, `sitemap.xml` — error page and search engine files
- `resume-data/facts.yaml` — single source of truth for résumé content
- `resume-data/generate_resume.py` — generator (reportlab + python-docx); run `python3 resume-data/generate_resume.py` after editing `facts.yaml` to regenerate every PDF and Word file; PDFs embed the bundled Liberation Sans fonts in `resume-data/fonts/` (SIL OFL) so text extracts cleanly in any parser
- `Aashish-Chhabra-Resume-India`, `Aashish-Chhabra-Resume-Australia`, `Aashish-Chhabra-CV-UK` (each as `.pdf` and `.docx`) — the generated résumés: India 3 pages, Australia 3 pages, UK a 3-page CV
- `og-image.png` — social share preview (1200×630), built from `og/preview.html` with `node og/build.js`; after rebuilding, raise the `?v=` number on the image tags in `index.html`
- `404.html` + `assets/404/` — the not-found page and its three.js game (the bundle command is at the top of `game.js`)
- `CNAME` — custom domain for GitHub Pages
- `README.md` — this file
