# Data URL format

Version 1. Bell and Whisker reads these links in the browser. MyOpenMath can generate them per seed. This note does not publish a host address. Put the query on `APP_URL`, the current app address.

## Permanent course IDs

`?data=<id>` opens a bundled course dataset. The ID is the slug in `public/datasets/manifest.json`. The name and columns stay with that ID.

Examples:

- `?data=weekday-sleep-hours`
- `?data=lab-monthly-co2-mauna-loa`
- `?data=nhts-trips&proc=histogram&x=DurationMin`

`?dataset=<id>` still opens the same file. `?catalog=1` lists every current ID, name, and column.

Replaced IDs stay reserved and show a replacement notice. They do not load the new rows under the old ID.

## Legacy inline values

These older forms still open:

- `?data=12,15,9&name=Weights` — one column
- `?cols=Hours:1,2,3|Score:65,70,78` — named columns

A `data` value that is a course ID is not treated as a one-value column.

## Version 1 inline tables

MyOpenMath should emit one of these forms.

### Named columns

`?data=v1.cols.` followed by `Name:value,value` groups separated by `|`.

```
?data=v1.cols.Hours:1,2,3|Score:65,70,78
```

Two-variable data is the same form with two names.

### Categorical counts

`?data=v1.counts.` uses the same named-column text. Use one column for the category and one for the count.

```
?data=v1.counts.Hand:Left,Right|Count:40,12
```

### Compact tables

Long tables use `v1.b.` plus a base64url payload:

1. Write one byte for the column count, then two bytes for the row count, low byte first.
2. For each column, write the name as a length byte plus UTF-8. If the column has at most 255 distinct values and fewer than half as many distinct values as rows, write `1`, the dictionary size, each distinct value, then one dictionary index per row. Otherwise write `0` and each value as a length byte plus UTF-8.
3. Compress those bytes with raw DEFLATE (no zlib header).
4. Encode with base64url (`+` → `-`, `/` → `_`, no `=` padding).

```
?data=v1.b.<payload>
```

`v1.z.` is UTF-8 JSON `{"v":1,"columns":[...],"rows":[...]}` with the same DEFLATE and base64url steps. `v1.t.` is that JSON as uncompressed base64url. Prefer `v1.b.` when the link must stay short.

A reader that does not know a later `v1.` form shows an error and does not guess the columns.

## Limits

The compact `v1.b.` form is the one to use for a full inline table. The permanent ID is shorter still, and it is the form to use for a bundled course dataset.
