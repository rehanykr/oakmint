# Oakmint Studio website

A static site: `index.html`, `css/`, `js/` and `assets/`. There is no build step, so any static host (Vercel included) serves it as it is.

## Before launch

- **Email:** replace `[OAKMINT EMAIL]` in `index.html`. It appears four times: two `mailto:` links and the two visible labels.
- **Lamdec Roofings screenshots:** add `assets/lamdec-desktop.jpg` (16:10, at least 1600px wide) and `assets/lamdec-phone.jpg` (about 9:19.5, at least 600px wide). They appear automatically. Until then a neutral placeholder shows.
- **Share image:** `assets/og.png` is linked with a relative path. Some apps need a full URL, so once the domain is set, change the `og:image` and `twitter:image` tags to `https://your-domain/assets/og.png`.

## Notes

- Colours come from the logo kit: forest `#1F3D2B` for buttons and mint `#8FD3B6` for markers and the button in the dark section.
- Fonts are self-hosted in `assets/fonts` (Newsreader, Hanken Grotesk, plus the concept-site fonts).
- The hero is "the unveiling": the page opens under a deep green curtain with "See it" set large. Scrolling lifts the curtain and sets the full line, "See it before you pay.", over a line drawing of the Oakmint mark. The markup is the `uv` section in `index.html`; the timeline is in `js/main.js`.
- Smooth scrolling uses Lenis (`js/lenis.min.js`, MIT). Visitors who prefer reduced motion get native scrolling, no fades, and the finished hero without the curtain.
