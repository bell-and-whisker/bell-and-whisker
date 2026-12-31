# Dataset attribution

Course datasets bundled in `public/datasets/` are redistributed for STAT C1000 under CC BY 4.0 unless a source note below says otherwise. None of these files are Pearson or StatCrunch data products. The mapping file `statcrunch-url-map.csv` records only old numeric data identifiers and the replacement slug.

## Public sources

- **Capital Bikeshare** trip records are published by Capital Bikeshare / Lyft as public trip history. `bikeshare-50k.csv` is a 50,000-row extract derived from the January 2024 trip file: duration in minutes, rider type, bike type, time of day, and straight-line distance in miles. The raw monthly zip is not committed.
- **Mauna Loa CO2** monthly means are from NOAA Global Monitoring Laboratory.
- **September sea-ice extent** is from the National Snow and Ice Data Center.
- **Household wealth shares** are from the Federal Reserve Distributional Financial Accounts.
- **Union membership** series follow the public BLS / unionstats figures used in the course labs.
- **Measles vaccine coverage** is from WHO/UNICEF estimates used in the probability lab.
- **County health and loneliness** tables are derived from public CDC PLACES county estimates.

## Course-authored sets

Video and example sets (sleep hours, BMI, chick weights, happiness counts, Oxnard temperatures, and the other `intro_stats_*` tables) are course-authored teaching extracts prepared for STAT C1000. They are licensed CC BY 4.0 with the rest of the course documentation.

## NIST StRD

`reference/nist/*.dat` are the public NIST Statistical Reference Datasets used only as accuracy oracles. They remain NIST publications.
