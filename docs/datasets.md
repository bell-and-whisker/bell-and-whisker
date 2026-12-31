# Bell and Whisker dataset catalog

**Draft.** Checked December 31, 2026 against the bundled CSV files and the source pages named below. Course `?dataset=` links use the slug. This catalog does not publish a host address.

Third-party data are not relicensed as CC BY 4.0. See `LICENSES/DATA.md` and `datasets/ATTRIBUTION.md`.

## License findings that stay open

- **WHO measles coverage** (`lab-measles-vaccine-coverage-by-country.csv`): WHO copyright policy licenses WHO publications under CC BY-NC-SA 3.0 IGO. WHO data compilations also have separate WHO data terms: public-health use, attribution, and limits on modification and commercial promotion. Either reading is incompatible with relicensing the file as CC BY 4.0. The file stays bundled under the WHO terms.
- **Capital Bikeshare** was removed from the working tree. The [Data License Agreement](https://capitalbikeshare.com/data-license-agreement) forbids stand-alone redistribution. Old slugs `capital-bikeshare-rides`, `bikeshare`, and `bikeshare-50k` now show a replacement notice. The CSV files remain in git history.
- **Unionstats**: [unionstats.com](https://unionstats.com/contents.htm) says use of the data requires citation of Hirsch, Macpherson, and Even. No standard open license is stated. The `u-s-union-membership` series matches that compilation. The December 2025 worker-level lab files are described in the course notes as CPS public-use extracts; if they were taken from Unionstats rather than the Census or BLS file, the same citation applies.
- **GSS** (`astrological-signs.csv`, `happiness-by-age-group.csv`): [NORC terms](https://gss.norc.org/terms-and-conditions.html) require the GSS citation and responsible use. A separate open redistribution license for derived count tables was not found.
- **chickwts** (`chick-weights-by-feed.csv`): R documents the source as Snedecor, "60. Query," Biometrics 4(3), 1948. The R `datasets` package is GPL-2 or later. The course file is a small reshaped extract. The license that applies to that extract is not settled.
- **World Bank health spending** (`lab-world-health-spending-and-life-expectancy.csv`, `health-spending-and-life-expectancy.csv`): World Bank WDI is CC BY 4.0, and the World Bank says some third-party indicators have different terms. The health-spending source is WHO. Confirm whether WHO terms apply before treating these files as CC BY 4.0.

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
| `lab-measles-vaccine-coverage-by-country` | `lab-measles-vaccine-coverage-by-country.csv` | [WHO immunization data](https://immunizationdata.who.int/) | WHO terms and CC BY-NC-SA 3.0 IGO. Not relicensed as CC BY 4.0. Cite WHO. |
| `lab-health-insurance-by-region` | `lab-health-insurance-by-region.csv` | U.S. Census Bureau health insurance tables | Public domain. Cite the Census Bureau. |
| `lab-health-insurance-by-nativity` | `lab-health-insurance-by-nativity.csv` | U.S. Census Bureau health insurance tables | Public domain. Cite the Census Bureau. |
| `health-insurance-by-age` | `health-insurance-by-age.csv` | U.S. Census Bureau health insurance tables | Public domain. Cite the Census Bureau. |
| `lab-loneliness-survey-counts` | `lab-loneliness-survey-counts.csv` | Census Household Pulse / HTOPS public-use file, as recorded in the course notes | Public domain if taken from the Census public-use file. Cite the Census Bureau. |
| `lab-county-loneliness` | `lab-county-loneliness.csv` | [CDC PLACES](https://www.cdc.gov/places/) | U.S. federal public domain. Cite CDC PLACES. |
| `lab-county-health` | `lab-county-health.csv` | CDC PLACES | U.S. federal public domain. Cite CDC PLACES. |
| `lab-world-health-spending-and-life-expectancy` | `lab-world-health-spending-and-life-expectancy.csv` | [World Bank WDI](https://datacatalog.worldbank.org/search/dataset/0037712/world-development-indicators); health spending credited to WHO | World Bank CC BY 4.0, with possible WHO source terms on health spending. Flagged. |
| `health-spending-and-life-expectancy` | `health-spending-and-life-expectancy.csv` | World Bank WDI; health spending credited to WHO | Same flag as the lab file. |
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
| `astrological-signs` | `astrological-signs.csv` | NORC GSS | Citation and responsible use required. Open redistribution license not found. |
| `happiness-by-age-group` | `happiness-by-age-group.csv` | NORC GSS | Same GSS terms. |
| `chick-weights-by-feed` | `chick-weights-by-feed.csv` | R `chickwts`; Snedecor 1948, Biometrics | License of the reshaped extract is not settled. Cite the 1948 source and R. |
| `bike-share-temperature-and-rentals` | `bike-share-temperature-and-rentals.csv` | Course illustration | Course-authored. CC BY 4.0 with the course documentation. |

## Course links

Each course slug opens with `?dataset=<slug>`. The old Capital Bikeshare slugs `capital-bikeshare-rides`, `bikeshare`, and `bikeshare-50k` stay reserved. They open a notice that the dataset was replaced and a one-click link to `nhts-trips` or `nhts-trips-50k`. They do not load the NHTS rows under the old name.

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
