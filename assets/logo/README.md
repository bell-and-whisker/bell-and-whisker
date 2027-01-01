# Bell and Whisker logo

The approved logo is a seal whose body is a bell curve, with a box-and-whisker muzzle and the nose on the median.

These files are the approved artwork. Do not redraw them.

| File | What it is |
|---|---|
| `bell_and_whisker_logo.svg` / `.png` | Logo with the wordmark, 1200×1040 |
| `bell_and_whisker_icon.svg` / `.png` | App icon, 1024×1024 |
| `make_logo_final.py` | Script that draws the approved SVG and PNG files |

The logo is licensed under [CC BY 4.0](../../LICENSE-docs), the same license as the documentation.

## Regenerate the approved files

`make_logo_final.py` needs Python, CairoSVG, and the Nunito font named in the script:

```bash
python3 -m pip install cairosvg pillow
python3 assets/logo/make_logo_final.py
```

Run it from `assets/logo/` if you want the regenerated files beside the script. A regenerated file can differ byte-for-byte when the installed font differs. The committed SVG and PNG files are the approved versions.

## Regenerate the app icons

Favicon, Apple touch, and PWA icons are derived from `bell_and_whisker_icon.svg`. They are generated locally. The app does not call a third-party icon service.

```bash
python3 -m pip install cairosvg pillow
python3 scripts/generate-brand-icons.py
```

That writes:

- `public/favicon.svg` and `public/icon.svg`
- `public/favicon-32.png` and `public/favicon.ico`
- `public/apple-touch-icon.png` at 180×180
- `public/icon-192.png` and `public/icon-512.png`
- `public/icon-192-maskable.png` and `public/icon-512-maskable.png`, with the art kept inside the maskable safe zone
