# Dataset attribution

Course datasets bundled in `public/datasets/` are teaching extracts prepared for STAT C1000. Most rows come from outside public sources, named below. None of these files are Pearson or StatCrunch data products. The mapping file `statcrunch-url-map.csv` records only old numeric data identifiers and the replacement slug.

This file does **not** relicense third-party data as CC BY 4.0. The checked license notes are in `docs/datasets.md` and `LICENSES/DATA.md`. Course documentation written for STAT C1000 remains CC BY 4.0; that license covers the course notes, not the underlying agency or survey data. The WHO measles extract stays under the WHO terms, including CC BY-NC-SA 3.0 IGO where that license applies.

Only `bike-share-temperature-and-rentals.csv` is an illustrative course example rather than an extract from an outside data release.

## Per-dataset sources

| File | Source | Link | License note |
|---|---|---|---|
| `nhts-trips-50k.csv` | FHWA 2025 National Household Travel Survey trip file: mode group, trip purpose, time of day, duration, and distance. 50,000-row benchmark extract. The raw zip is not committed. | https://nhts.ornl.gov/downloads | U.S. federal public domain; cite FHWA. License notes: https://www.fhwa.dot.gov/disclaim.cfm and https://www.copyright.gov/title17/92chap1.html#105 |
| `nhts-trips.csv` | FHWA 2025 National Household Travel Survey, 60-row course sample of household trips | https://nhts.ornl.gov/downloads | U.S. federal public domain; cite FHWA. Same license notes as the 50k extract. |
| `u-s-union-membership.csv` | Union membership rates and counts, unionstats.com (Hirsch, Macpherson, and Even), the series used in the course chapter | https://www.unionstats.com/ | Citation required; no standard open license stated |
| `lab-union-membership-rates.csv` | unionstats.com membership rates, 1983–2025 | https://www.unionstats.com/ | Citation required; no standard open license stated |
| `lab-union-membership-sample-of-400.csv` | Sample drawn for the course lab from the unionstats / BLS union-membership setting | https://www.unionstats.com/ | Confirm whether the rows came from the CPS public-use file or the Unionstats compilation |
| `lab-union-membership-all-workers-december-2025.csv` | Worker-level union indicator prepared from the unionstats / BLS CPS union series used in the confidence-interval lab | https://www.unionstats.com/ | Confirm whether the rows came from the CPS public-use file or the Unionstats compilation |
| `state-mmr-coverage-paired.csv` | CDC School Vaccination Coverage, kindergarten MMR, paired school years | https://www.cdc.gov/schoolvaxview/ | Public CDC data; cite CDC |
| `lab-kindergarten-mmr-coverage-by-state.csv` | CDC School Vaccination Coverage, kindergarten MMR by state | https://www.cdc.gov/schoolvaxview/ | Public CDC data; cite CDC |
| `lab-monthly-co2-mauna-loa.csv` | NOAA Global Monitoring Laboratory, Mauna Loa monthly mean CO2 | https://gml.noaa.gov/ccgg/trends/data.html | NOAA data; cite NOAA GML |
| `lab-september-sea-ice-extent.csv` | National Snow and Ice Data Center Sea Ice Index, September extent | https://nsidc.org/data/seaice_index | NSIDC data; cite NSIDC |
| `lab-household-wealth-shares.csv` | Federal Reserve Distributional Financial Accounts, wealth shares | https://www.federalreserve.gov/releases/z1/dataviz/dfa/ | Public domain; cite the Federal Reserve Board |
| `lab-state-income-inequality.csv` | U.S. Census Bureau, ACS state Gini index | https://www.census.gov/topics/income-poverty/income-inequality.html | Public Census data; cite Census Bureau |
| `lab-measles-vaccine-coverage-by-country.csv` | WHO/UNICEF measles-containing-vaccine coverage and reported cases | https://immunizationdata.who.int/ | WHO terms; CC BY-NC-SA 3.0 IGO where that license applies; not relicensed as CC BY 4.0 |
| `lab-world-health-spending-and-life-expectancy.csv` | World Bank WDI health spending and life expectancy; health spending credited to WHO | https://datacatalog.worldbank.org/search/dataset/0037712/world-development-indicators | World Bank CC BY 4.0; WHO source terms on health spending still to confirm |
| `health-spending-and-life-expectancy.csv` | World Bank WDI health spending and life expectancy, 12-country video extract | https://datacatalog.worldbank.org/search/dataset/0037712/world-development-indicators | World Bank CC BY 4.0; WHO source terms on health spending still to confirm |
| `lab-health-insurance-by-region.csv` | U.S. Census Bureau health-insurance coverage by region | https://www.census.gov/topics/health/health-insurance.html | Public Census data; cite Census Bureau |
| `lab-health-insurance-by-nativity.csv` | U.S. Census Bureau health-insurance coverage by nativity | https://www.census.gov/topics/health/health-insurance.html | Public Census data; cite Census Bureau |
| `health-insurance-by-age.csv` | U.S. Census Bureau health-insurance coverage by age group | https://www.census.gov/topics/health/health-insurance.html | Public Census data; cite Census Bureau |
| `lab-loneliness-survey-counts.csv` | CDC public survey counts of loneliness frequency, used in the probability-distributions lab | https://www.cdc.gov/ | Public CDC data; cite CDC |
| `lab-county-loneliness.csv` | CDC PLACES county loneliness estimates | https://www.cdc.gov/places/ | Public CDC data; cite CDC PLACES |
| `lab-county-health.csv` | CDC PLACES county uninsured and inactivity estimates | https://www.cdc.gov/places/ | Public CDC data; cite CDC PLACES |
| `lab-college-costs-over-time.csv` | NCES Digest of Education Statistics, Table 330.10 | https://nces.ed.gov/programs/digest/ | Public domain; cite NCES |
| `lab-california-renters-sample.csv` | U.S. Census Bureau ACS-style California renter sample used in the confidence-interval lab | https://www.census.gov/programs-surveys/acs | Public Census data; cite Census Bureau |
| `lab-california-wages-by-sex.csv` | U.S. Census Bureau wage extract for California workers, by sex | https://www.census.gov/programs-surveys/acs | Public Census data; cite Census Bureau |
| `financial-survey-and-work-injuries.csv` | Federal Reserve Survey of Household Economics and Decisionmaking financial-situation counts, paired with BLS fatal occupational injury counts | https://www.federalreserve.gov/consumerscommunities/shed.htm and https://www.bls.gov/iif/oshcfoi1.htm | Federal Reserve public domain, cite the Board. BLS public domain, cite BLS |
| `construction-employment.csv` | U.S. Bureau of Labor Statistics, construction employment | https://www.bls.gov/ces/ | Public BLS data; cite BLS |
| `state-education-and-income.csv` | U.S. Census Bureau, state bachelor's-degree share and median income | https://www.census.gov/ | Public Census data; cite Census Bureau |
| `flight-delays-and-taxi-times.csv` | Bureau of Transportation Statistics flight delay and taxi-out times | https://www.transtats.bts.gov/ | Public BTS data; cite BTS |
| `oxnard-daily-high-temperatures.csv` | NOAA daily high temperatures for Oxnard | https://www.ncei.noaa.gov/ | Public NOAA data; cite NOAA |
| `weekday-sleep-hours.csv` | CDC NHANES sleep-hours extract used in the confidence-interval video | https://www.cdc.gov/nchs/nhanes/ | Public CDC NHANES data; cite CDC/NCHS |
| `bmi-of-men.csv` | CDC NHANES body-mass index extract used in the hypothesis-testing video | https://www.cdc.gov/nchs/nhanes/ | Public CDC NHANES data; cite CDC/NCHS |
| `waist-circumference-older-and-younger.csv` | CDC NHANES waist circumference, older and younger adults | https://www.cdc.gov/nchs/nhanes/ | Public CDC NHANES data; cite CDC/NCHS |
| `blood-pressure-first-and-third.csv` | CDC NHANES blood-pressure readings, first and third measurements | https://www.cdc.gov/nchs/nhanes/ | Public CDC NHANES data; cite CDC/NCHS |
| `fatal-crashes-by-day.csv` | NHTSA Fatality Analysis Reporting System, fatal crashes by day of week | https://www.nhtsa.gov/research-data/fatality-analysis-reporting-system-fars | Public NHTSA data; cite NHTSA |
| `astrological-signs.csv` | NORC General Social Survey, astrological sign counts | https://gss.norc.org/ | GSS citation required; open redistribution license not found |
| `happiness-by-age-group.csv` | NORC General Social Survey, happiness by age group | https://gss.norc.org/ | GSS citation required; open redistribution license not found |
| `chick-weights-by-feed.csv` | R `chickwts` data, chick weights by feed, reshaped for the ANOVA videos | https://stat.ethz.ch/R-manual/R-devel/library/datasets/html/chickwts.html | Source Snedecor 1948; R package GPL-2 or later; extract license not settled |
| `bike-share-temperature-and-rentals.csv` | Illustrative course example of temperature and bike rentals. Not an extract from an outside data release. | — | Course illustration for STAT C1000 |

## NIST StRD

`reference/nist/*.dat` are the public NIST Statistical Reference Datasets used only as accuracy oracles. They remain NIST publications.
