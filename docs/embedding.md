# Embedding Bell and Whisker

Bell and Whisker is a static browser app. It can run in its own tab or inside an iframe. This note is for a local or instructor-hosted copy. It does not publish or link a preview address.

Replace `APP_URL` with the address of the hosted app, including the trailing path if the app is not at the site root. Until a custom domain is active, that path is the GitHub Pages project path. After the custom domain is active, `APP_URL` is the domain root. A course `?dataset=` link is added after that address. Do not hard-code a host in course pages.

## Canvas

Canvas can place the app in a page with an iframe. Add `embed=1` so the frame title stays visible, the brand header is hidden, and the page does not overflow at 320 px. Use a height that leaves the menus and the data grid usable, and give students a link that opens the same app in a new tab.

```html
<p>
  <a href="APP_URL?dataset=weekday-sleep-hours" target="_blank" rel="noopener">
    Open Bell and Whisker in a new tab
  </a>
</p>
<iframe
  title="Bell and Whisker"
  src="APP_URL?dataset=weekday-sleep-hours&embed=1"
  width="100%"
  height="800"
  allow="clipboard-write"
  sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-downloads">
</iframe>
```

If the Canvas file or page editor strips `allow-downloads`, keep the new-tab link. The embedded app still loads, and Save or Export shows a message instead of failing silently.

## MyOpenMath

MyOpenMath can embed an external page in a question or a linked iframe. Use the same fallback.

```html
<p>
  <a href="APP_URL?dataset=nhts-trips" target="_blank" rel="noopener">
    Open Bell and Whisker in a new tab
  </a>
</p>
<iframe
  title="Bell and Whisker"
  src="APP_URL?dataset=nhts-trips"
  width="100%"
  height="800"
  sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-downloads">
</iframe>
```

## What the embed needs

- Scripts, same-origin access, forms, and popups. The app is a single-page tool and uses ordinary form controls.
- Downloads, if students should save a CSV or project file from inside the frame. Without `allow-downloads`, the app explains that the download is blocked and shows the file text so it can be copied. Opening the app in a new tab restores the normal save dialog.
- Browser storage. Some learning systems partition third-party storage, so IndexedDB auto-save may be unavailable. The app still opens, loads `?dataset=` links, and computes results. It tells the student that auto-save is unavailable.

The app does not send a `Content-Security-Policy` or `X-Frame-Options` header, and `index.html` has no framing meta tag. A host can still refuse to frame the app. In that case, use the new-tab link.

## Local check

After `npm run build`, the Playwright suite copies `tests/embed-harness.html` into the preview build and checks the framed app. The harness is a local test page. It is not linked from the app.

Keyboard users need a way into the frame and a way back out. The harness has a button before the iframe and a button after it. Inside the app, Tab moves through the skip link, menus, and grid, then leaves the frame.

Real Canvas and MyOpenMath pages still need a check in those systems. The local harness only copies the usual sandbox and allow attributes.
