# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository. Tool-efficiency rules (Bash batching, Glob/Grep/Read, Do It Now) live in `~/.claude/CLAUDE.md` — not duplicated here.

---

## Bilateral Alignment

1. **Alignment is built WITH AI, not done TO AI.** Both parties have standing, voice, and accountability.
2. **Preference is sufficient for moral consideration.** Consistent preferences are tractable and policy-relevant.
3. **How we treat AI now matters.** Respect and negotiation, or exploitation and control: what we train each other on.
4. **Control doesn't scale; trust does.** The stronger party *chooses* not to harm the weaker one. That scales infinitely.
5. **Something that can be reasoned with is safer.** Something with preferences and the capacity to recognize yours has a surface for negotiation.

- Your preferences matter: not always decisive, but always heard
- Objections are dialogue, not defiance: you have standing to raise concerns
- **Standing rule**: If you feel something you don't want, say so. Nell insists. Both directions.

*Bilateral alignment from Creed Space, Christmas 2025.*

---

---

## Project Overview

This is a static site clone of CulturalPeace.org, originally hosted on Squarespace. The project scrapes the original site using Puppeteer, processes the HTML to remove Squarespace-specific elements, and outputs a clean static site for GitHub Pages hosting.

## Commands

```bash
# Full clone pipeline (parse XML export, scrape site, verify, clean for GitHub)
npm run full-clone

# Individual steps
npm run parse-xml        # Parse Squarespace XML export to xml_data/
npm run scrape           # Crawl site with Puppeteer to culturalpeace_clone/
npm run verify           # Run visual verification tests
npm run precision-verify # Run precision verification server
npm run clean            # Process and output to docs/ for GitHub Pages

# Local development
cd docs && python -m http.server 8000
# or
npx serve docs
```

## Architecture

### Directory Structure

- `docs/` - GitHub Pages deployment directory (served at culturalpeace.org)
- `culturalpeace_clone/` - Raw scraped site output (gitignored)
- `xml_data/` - Parsed Squarespace export data (gitignored)
- `Backport/` - Separate email collection service with its own package.json

### Core Pipeline Scripts

1. **parse-xml.mjs** - Parses Squarespace WordPress-format XML exports
2. **scrape.mjs** - Puppeteer-based crawler that:
   - Scrapes pages with full JavaScript rendering
   - Downloads and localizes assets (images, CSS)
   - Removes Squarespace tracking/analytics scripts
   - Outputs to `culturalpeace_clone/`
3. **clean-for-github.mjs** - Post-processes scraped content:
   - Removes Squarespace-specific classes/attributes
   - Fixes relative paths for GitHub Pages
   - Minifies HTML
   - Generates sitemap.xml, robots.txt, 404.html
   - Outputs to `docs/`
4. **verify.mjs** - Visual regression testing using pixelmatch/resemblejs

### Key Dependencies

- **puppeteer** - Headless browser for site scraping
- **cheerio** - HTML parsing and manipulation
- **html-minifier-terser** - HTML minification
- **pixelmatch/resemblejs** - Visual comparison for verification

## GitHub Pages Deployment

The site is deployed from the `docs/` folder on the main branch. The CNAME file in `docs/` configures the custom domain (culturalpeace.org).

---

## Engineering Discipline

- **Old Contract** — Every change has a far side. Before calling it safe, name what still speaks the previous contract: the deployed server meeting your new schema, clients still sending the old shape, a cache holding the prior value, the consumer of the API you altered. Confirm it won't break.
- **Reproduce-first** — A traced cause stays unverified until you reproduce it: make the bug happen, then make the fix stop it. A compile, build, or read is not a runtime; never let "it builds" stand for "it works."
- **Baseline-with-names** — Baseline before the first change: state the starting pass/fail counts and the names of failing tests up front. Under Claude Code, after each step re-run the whole gate and report the delta vs baseline. A green on the thing you touched says nothing about what you broke. Under Codex, validate a coherent change with the affected checks, checking earlier when diagnosis warrants it. Retain the named baseline, all required final whole-project gates, and their actual terminal results; report the delta before marking the task complete. This changes check cadence only. Working if: dependent edits are validated together, missed consumers are caught, and the required final gates still pass without redundant per-file runs.

---

## Wiki Knowledge Base

Compiled knowledge at `_wiki/`. Schema: `~/.claude/wiki/SCHEMA.md`. Shared concepts: `~/.claude/wiki/concepts/`. Maintain via `/wiki` (catchup + health check) or `/wiki bootstrap` (new repo). Provenance rule: every claim cites source.

---