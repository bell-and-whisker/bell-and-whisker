# Custom domain

This note prepares a custom domain. It does not activate one. Do not add a `CNAME` file, and do not change the Pages settings, until the domain name is known and someone chooses to turn it on.

The current test site stays on the GitHub Pages project path. The production build reads `PAGES_BASE`. The default is `/bell-and-whisker/`. A site served at the domain root uses `PAGES_BASE=/`.

This repository publishes Pages from a GitHub Actions workflow. For that publishing source, GitHub ignores a `CNAME` file and does not require one. The steps below still include the file, because a branch publish would commit it, and because the repository setting is what actually names the domain.

Replace `example.com` with the purchased domain when it is known. The GitHub Pages default host for this organization is `bell-and-whisker.github.io`.

## 1. CNAME file

When the domain is known and the switch is approved, the apex or `www` name can be recorded in a `CNAME` file at the site root:

```text
example.com
```

Do not add that file yet. The Actions deploy does not read it. Saving the custom domain in the repository Pages settings is the step that counts.

## 2. DNS for the apex

At the DNS provider, point `example.com` at GitHub Pages.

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

Remove any default parking record the DNS provider added. Do not use a wildcard record.

Check the result:

```bash
dig example.com +noall +answer -t A
dig example.com +noall +answer -t AAAA
```

## 3. DNS for www

Create a `CNAME` record:

```text
www.example.com  CNAME  bell-and-whisker.github.io
```

Point it at `bell-and-whisker.github.io` only. Do not include the repository name.

```bash
dig www.example.com +noall +answer -t CNAME
```

## 4. Pages custom-domain setting

1. Open the repository Settings.
2. Open Pages.
3. Under Custom domain, enter the domain and save.

Do this before relying on the DNS records. GitHub recommends verifying the domain first so another account cannot claim it.

## 5. Build base

After the custom domain is the address students will open, set the repository variable `PAGES_BASE` to `/` and redeploy `main`. Until then leave `PAGES_BASE` unset, so the build stays at `/bell-and-whisker/`.

The web app manifest uses relative `start_url` and `scope` values, so the installed app follows whichever base the build used.

## 6. Enforce HTTPS

When GitHub shows Enforce HTTPS, turn it on. The checkbox can take up to 24 hours to become available after DNS is correct.

## 7. Redirect check

Open both addresses and confirm the unused one redirects to the chosen domain:

```bash
curl -sI https://example.com/ | head
curl -sI https://www.example.com/ | head
curl -sI http://example.com/ | head
```

If the Pages setting names `example.com`, `https://www.example.com/` should redirect to `https://example.com/`. If the setting names `www.example.com`, the apex should redirect to `www`. `http://` should redirect to `https://` after Enforce HTTPS is on.

Also confirm a course link still opens, for example `https://example.com/?dataset=weekday-sleep-hours`, and that the page still sends `noindex`.

## Keep the test site out of search

Leave `<meta name="robots" content="noindex">` in `index.html` and leave `robots.txt` as `Disallow: /` until the course site is ready to be listed.
