# Custom domain

The production address is `https://bellandwhisker.com`. Do not merge this change until that name resolves to GitHub Pages.

The Pages build uses `PAGES_BASE=/`. `public/CNAME` contains `bellandwhisker.com`, and the build copies it into the Pages artifact.

Share links and course links use the current page origin and path, so a redirected `github.io` URL keeps `?data=`, `?dataset=`, `?recipe=`, and `#state=`.

## DNS for the apex

`A` records for `@`:

```text
185.199.108.153
185.199.109.153
185.199.110.153
185.199.111.153
```

`AAAA` records for `@`:

```text
2606:50c0:8000::153
2606:50c0:8001::153
2606:50c0:8002::153
2606:50c0:8003::153
```

## DNS for www

```text
www.bellandwhisker.com  CNAME  bell-and-whisker.github.io
```

## Pages setting

In the repository Pages settings, set the custom domain to `bellandwhisker.com` and turn on Enforce HTTPS when GitHub offers it.

## Keep the site out of search

Leave `<meta name="robots" content="noindex">` in `index.html` and leave `robots.txt` as `Disallow: /` until the course site is ready to be listed.
