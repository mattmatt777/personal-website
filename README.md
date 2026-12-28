# personal-website

Source for Matthias Wong's personal site, built with Jekyll and the [cvless](https://github.com/piazzai/cvless) theme. It is hosted on Cloudflare Pages (free `*.pages.dev` address) and still builds on GitHub Pages at [mattmatt777.github.io/personal-website](https://mattmatt777.github.io/personal-website/) until that is switched off.

## Editing

- `index.md` is the home page (the About text under the particle banner).
- `cv.md` is the full CV page. It also prints cleanly from the browser.
- `blackjack.md` is the blackjack simulator page at /blackjack/. The game and the strategy simulator are in `assets/js/blackjack.js`.
- `_config.yml` holds your name, tagline, email, the lines under "Contact", and the icon links (LinkedIn, email, CV). Leave `url` and `baseurl` out: GitHub Pages fills them in, so the site works at the github.io address or at a custom domain without changes.
- `_config.yml` `taglong` is the subtitle under your name on the landing page and `motto` is the italic line below it.
- `_includes/` and `_layouts/default.html` override a few theme files so links work under `/personal-website/` as well as on a custom domain.
- `assets/` holds the favicons.

## Hosting

### Cloudflare Pages

Cloudflare builds the site on every push to `main`, and gives every pull request its own preview address. Project settings (Workers & Pages, then the project, then Settings, then Build):

- Framework preset: Jekyll
- Build command: `bundle exec jekyll build`
- Build output directory: `_site`
- Production branch: `main`

`.ruby-version` pins the Ruby version Cloudflare uses, and Cloudflare runs `bundle install` from the `Gemfile` before building.

### Server code (Pages Functions)

Files under `functions/` run on Cloudflare's servers instead of in the browser. The path of the file is the URL: `functions/api/hello.js` answers `/api/hello`. Use them for things the browser can't do safely, such as keeping an API key secret, saving scores or form entries (with Cloudflare KV or D1), or sending email. Jekyll skips this folder, and GitHub Pages ignores it, so it only works on the Cloudflare address.

### GitHub Pages

GitHub Pages is set to "Deploy from a branch", `main`, `/ (root)`, and also rebuilds on every push. It can be turned off in the repository settings under Pages once the Cloudflare address is the one in use.

## Preview locally

```sh
bundle install
bundle exec jekyll serve --config _config.yml,_config.dev.yml
```

Then open http://localhost:4000.

## Speed notes

- `assets/fonts/Piazzolla*-latin.woff2` are the theme's Piazzolla fonts cut down to Latin letters and punctuation (about a third of the size). `_sass/_fonts.scss` overrides the theme's font rules to use them, with `font-display: swap` so text appears before the fonts finish loading. To remake them from the theme's originals (needs `pip install fonttools brotli`):

  ```sh
  pyftsubset Piazzolla-Regular.woff2 --flavor=woff2 --layout-features='*' \
    --unicodes="U+0000-017F,U+0192,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0300-0304,U+0308,U+030A,U+030C,U+0327,U+2000-206F,U+2074,U+20AC,U+2122,U+2190-2199,U+2212,U+2215,U+FEFF,U+FFFD" \
    --output-file=Piazzolla-Regular-latin.woff2
  ```

  If you change a font file, give it a new name, because `_headers` tells browsers to keep fonts for a year.
- `_headers` sets cache times on Cloudflare Pages: fonts for a year, CSS and JS for 10 minutes with a background refresh.
- The theme's `bootstrap.min.js` isn't loaded, since nothing on the site uses Bootstrap's scripts.
