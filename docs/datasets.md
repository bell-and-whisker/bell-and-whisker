# Bell and Whisker dataset catalog

**Draft.** Checked December 31, 2026 against the bundled CSV files and the source pages named below. Course `?dataset=` links use the slug. This catalog does not publish a host address.

Third-party data are not relicensed as CC BY 4.0. See `LICENSES/DATA.md` and `datasets/ATTRIBUTION.md`.

## License findings that stay open

- **WHO measles coverage** was replaced. The [WHO data-compilation terms](https://www.who.int/about/policies/publishing/data-policy/terms-and-conditions) grant use “for public health purposes” and say: “Any other alteration or modification of the Datasets (including abbreviations, additions, or deletions) may be made only with the prior written authorization of WHO.” Redistribution of a modified extract inside this MIT/CC BY repository is not clearly allowed. The old slug `lab-measles-vaccine-coverage-by-country` now shows a replacement notice.
- **Capital Bikeshare** was removed from the working tree. The [Data License Agreement](https://capitalbikeshare.com/data-license-agreement) forbids stand-alone redistribution. Old slugs `capital-bikeshare-rides`, `bikeshare`, and `bikeshare-50k` now show a replacement notice.
- **Unionstats**: [unionstats.com](https://unionstats.com/contents.htm) says use of the data requires citation of Hirsch, Macpherson, and Even. No standard open license is stated. The `u-s-union-membership` series matches that compilation. The December 2025 worker-level lab files are described in the course notes as CPS public-use extracts; if they were taken from Unionstats rather than the Census or BLS file, the same citation applies.
- **GSS** was replaced. [NORC terms](https://gss.norc.org/terms-and-conditions.html) ask for a citation and responsible use, and the copyright notice says: “No part of the contents of NORC websites may be reproduced, stored, or transmitted in any form or by any means, electronic or mechanical, in whole or in any part, without the express written consent of NORC.” Old slugs `astrological-signs` and `happiness-by-age-group` now show replacement notices.
- **chickwts** was replaced. R documents the source as Snedecor, “60. Query,” Biometrics 4(3), 1948, and the R `datasets` package is GPL-2 or later. The license that applies to a reshaped extract of that 1948 table is not settled. The old slug `chick-weights-by-feed` now shows a replacement notice.
- **World Bank health spending** is kept. The WDI series pages label both indicators CC BY-4.0. The [World Bank public-license page](https://datacatalog.worldbank.org/public-licenses) says: “The Creative Commons Attribution 4.0 International license allows users to copy, modify and distribute data in any format for any purpose, including commercial use. Users are only obligated to give appropriate credit (attribution) and indicate if they have made any changes, including translations.”

## Bundled files

| Slug | File | Source | License and attribution |
|---|---|---|---|
| `nhts-trips` | `nhts-trips.csv` | [2025 National Household Travel Survey](https://nhts.ornl.gov/downloads), FHWA trip file | U.S. federal public domain. [FHWA ownership notice](https://www.fhwa.dot.gov/disclaim.cfm); [17 U.S.C. §105](https://www.copyright.gov/title17/92chap1.html#105). Cite FHWA. |
| `nhts-trips-50k` | `nhts-trips-50k.csv` | Same 2025 NHTS trip file, 50,000-row benchmark extract | Same public-domain terms. Hidden from the main course dataset list. |
| `u-s-union-membership` | `u-s-union-membership.csv` | [Unionstats](https://www.unionstats.com/), from BLS CPS | Citation required: Hirsch, Barry T., David A. Macpherson, and William E. Even, Union Membership, Coverage, and Earnings from the CPS, https://unionstats.com. |
| `lab-union-membership-rates` | `lab-union-membership-rates.csv` | BLS CPS union series; course notes also point at Unionstats | If the figures are the Unionstats compilation, cite Unionstats. BLS material is public domain with citation: https://www.bls.gov/opub/copyright-information.htm. |
| `lab-union-membership-sample-of-400` | `lab-union-membership-sample-of-400.csv` | CPS December 2025 union question, course sample | Census and BLS public-use data are public domain. Cite Census/BLS. Confirm the file was drawn from the public-use file rather than a Unionstats table. |
| `lab-union-membership-all-workers-december-2025` | `lab-union-membership-all-workers-december-2025.csv` | CPS December 2025 union question | Same as the sample of 400. |
| `state-mmr-coverage-paired` | `state-mmr-coverage-paired.csv` | [CDC SchoolVaxView](https://www.cdc.gov/schoolvaxview/) | U.S. federal public domain. Cite CDC. |
| `lab-kindergarten-mmr-coverage-by-state` | `lab-kindergarten-mmr-coverage-by-state.csv` | CDC SchoolVaxView | U.S. federal public domain. Cite CDC. |
| `lab-monthly-co2-mauna-loa` | `lab-monthly-co2-mauna-loa.csv` | [NOAA GML Mauna Loa CO2](https://gml.noaa.gov/ccgg/trends/data.html) | NOAA data. Cite NOAA Global Monitoring Laboratory. |
| `lab-september-sea-ice-extent` | `lab-september-sea-ice-extent.csv` | [NSIDC Sea Ice Index](https://nsidc.org/data/g02135/versions/4); temperature anomaly from NASA GISTEMP | NSIDC asks for the Sea Ice Index citation as a condition of use. Cite NASA GISS for the anomaly. |
| `lab-household-wealth-shares` | `lab-household-wealth-shares.csv` | [Federal Reserve Distributional Financial Accounts](https://www.federalreserve.gov/releases/z1/dataviz/dfa/) | [Board disclaimer](https://www.federalreserve.gov/disclaimer.htm): public domain unless otherwise indicated. Cite the Board of Governors of the Federal Reserve System. |
| `lab-state-income-inequality` | `lab-state-income-inequality.csv` | U.S. Census Bureau ACS | Public domain. Cite the Census Bureau. |
| `lab-nis-mmr-coverage-by-state` | `lab-nis-mmr-coverage-by-state.csv` | [CDC ChildVaxView / NIS-Child](https://data.cdc.gov/Child-Vaccinations/Vaccination-Coverage-among-Young-Children-0-35-Mon/fhky-rtsk), ≥1 dose MMR, birth cohort 2016–2019 | U.S. federal public domain. [CDC use of agency materials](https://www.cdc.gov/other/agencymaterials.html). Cite CDC. |
| `lab-health-insurance-by-region` | `lab-health-insurance-by-region.csv` | U.S. Census Bureau health insurance tables | Public domain. Cite the Census Bureau. |
| `lab-health-insurance-by-nativity` | `lab-health-insurance-by-nativity.csv` | U.S. Census Bureau health insurance tables | Public domain. Cite the Census Bureau. |
| `health-insurance-by-age` | `health-insurance-by-age.csv` | U.S. Census Bureau health insurance tables | Public domain. Cite the Census Bureau. |
| `lab-loneliness-survey-counts` | `lab-loneliness-survey-counts.csv` | Census Household Pulse / HTOPS public-use file, as recorded in the course notes | Public domain if taken from the Census public-use file. Cite the Census Bureau. |
| `lab-county-loneliness` | `lab-county-loneliness.csv` | [CDC PLACES](https://www.cdc.gov/places/) | U.S. federal public domain. Cite CDC PLACES. |
| `lab-county-health` | `lab-county-health.csv` | CDC PLACES | U.S. federal public domain. Cite CDC PLACES. |
| `lab-world-health-spending-and-life-expectancy` | `lab-world-health-spending-and-life-expectancy.csv` | World Bank WDI `SH.XPD.CHEX.PC.CD` and `SP.DYN.LE00.IN` | CC BY 4.0. Cite World Bank. Health spending is compiled from WHO GHED; the WDI series itself is labeled CC BY-4.0. |
| `health-spending-and-life-expectancy` | `health-spending-and-life-expectancy.csv` | Same World Bank WDI series, 12-country video extract | Same CC BY 4.0 terms. |
| `lab-college-costs-over-time` | `lab-college-costs-over-time.csv` | NCES Digest of Education Statistics, Table 330.10 | NCES publications are public domain unless noted. Cite NCES. The older attribution line that named College Board is not the source recorded for this file. |
| `lab-california-renters-sample` | `lab-california-renters-sample.csv` | Census ACS PUMS | Public domain. Cite the Census Bureau. |
| `lab-california-wages-by-sex` | `lab-california-wages-by-sex.csv` | Census ACS PUMS | Public domain. Cite the Census Bureau. |
| `financial-survey-and-work-injuries` | `financial-survey-and-work-injuries.csv` | Federal Reserve SHED and BLS fatal occupational injuries | Federal Reserve public domain, cite the Board. BLS public domain, cite BLS. |
| `construction-employment` | `construction-employment.csv` | BLS CES | Public domain. Cite BLS. |
| `state-education-and-income` | `state-education-and-income.csv` | Census ACS | Public domain. Cite the Census Bureau. |
| `flight-delays-and-taxi-times` | `flight-delays-and-taxi-times.csv` | BTS On-Time Performance | Public domain. Cite BTS. |
| `oxnard-daily-high-temperatures` | `oxnard-daily-high-temperatures.csv` | NOAA NCEI GHCN-Daily | Public domain. Cite NOAA. |
| `weekday-sleep-hours` | `weekday-sleep-hours.csv` | CDC NHANES | Public domain. Cite CDC/NCHS. |
| `bmi-of-men` | `bmi-of-men.csv` | CDC NHANES | Public domain. Cite CDC/NCHS. |
| `waist-circumference-older-and-younger` | `waist-circumference-older-and-younger.csv` | CDC NHANES | Public domain. Cite CDC/NCHS. |
| `blood-pressure-first-and-third` | `blood-pressure-first-and-third.csv` | CDC NHANES | Public domain. Cite CDC/NCHS. |
| `fatal-crashes-by-day` | `fatal-crashes-by-day.csv` | NHTSA FARS | Public domain. Cite NHTSA. |
| `births-by-month` | `births-by-month.csv` | [CDC NVSS provisional state birth counts](https://www.cdc.gov/nchs/nvss/vsrr/VSRR_Provisional_Counts_State_Births.csv), 2023, summed across states | Public Domain U.S. Government. Cite CDC/NCHS. |
| `health-status-by-age-group` | `health-status-by-age-group.csv` | [CDC NHIS 2023 sample adult file](https://ftp.cdc.gov/pub/health_statistics/nchs/datasets/nhis/2023/) | U.S. federal public domain. Cite CDC/NCHS. |
| `oat-yields-by-variety` | `oat-yields-by-variety.csv` | [USDA ARS oat trial](https://doi.org/10.15482/usda.adc/28597334), 2023 extract | U.S. public domain. Cite USDA ARS. |
| `bike-share-temperature-and-rentals` | `bike-share-temperature-and-rentals.csv` | Course illustration | Course-authored. CC BY 4.0 with the course documentation. |

## Course links

Each course slug is a permanent ID. It opens with `?data=<slug>` or `?dataset=<slug>`. `?catalog=1` lists the current IDs, names, and columns. Replaced slugs stay reserved. They open a notice that the dataset was replaced and a one-click link to the new slug. They do not load the replacement rows under the old name.

| Old slug | Opens |
|---|---|
| `capital-bikeshare-rides`, `bikeshare` | `nhts-trips` |
| `bikeshare-50k` | `nhts-trips-50k` |
| `lab-measles-vaccine-coverage-by-country` | `lab-nis-mmr-coverage-by-state` |
| `astrological-signs` | `births-by-month` |
| `happiness-by-age-group` | `health-status-by-age-group` |
| `chick-weights-by-feed` | `oat-yields-by-variety` |

## Replacement map for the former Capital Bikeshare sample

| Old lesson use | Old variable | New variable |
|---|---|---|
| Right-skewed continuous duration for histograms, boxplots, outliers, intervals, and tests | `DurationMin` | `DurationMin` (NHTS `TRVLCMIN`) |
| Distance paired with duration | `DistanceMi` | `DistanceMi` (NHTS `TRPMILES`) |
| Two-level categorical for pies and chi-square | `RiderType` (Member, Casual) | `TripPurpose` (Work, Other) |
| Three-level categorical for ANOVA | `BikeType` (Classic, Electric, Docked) | `ModeGroup` (Vehicle, Transit, Walk or bike) |
| Time-of-day bars and pies | `TimeOfDay` | `TimeOfDay` from NHTS `STRTTIME` |
| 50,000-row performance benchmark | `bikeshare-50k` | `nhts-trips-50k` |

Citation: Federal Highway Administration. (2025). 2025 National Household Travel Survey, U.S. Department of Transportation, Washington, DC. Available online: https://nhts.ornl.gov.

## Replacement map for the other license flags

| Old lesson use | Old variable | New variable |
|---|---|---|
| Probability lab with a coverage rate and a count, about 200 places | `MCV1`, `Cases` by country | `MMR`, `SampleSize` by state |
| Chi-square goodness of fit, 12 categories, expected counts proportional to days | `Sign`, `Days`, `Observed` | `Month`, `Days`, `Births` |
| Chi-square test of independence, 4 by 3 survey counts | Age group by happiness | Age group by health status |
| One-way ANOVA, 3 groups | Horsebean, Linseed, Soybean chick weights | Reins, Sumo, Natty oat yields |
| Regression of life expectancy on health spending | `HealthSpending` or `Spending`, `LifeExp` | Same variables; World Bank CC BY 4.0 |
