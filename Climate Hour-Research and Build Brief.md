# Climate the need of the Hour

## TerraHour: the design to borrow/inspire 

TerraHour is not a climate site: it is an open-source world clock by Alessio Coci (MIT licence, first released October 2026) whose craft comes from restraint. It draws the world as a dot-matrix (braille in the terminal), shades the night side live, and gives every city a 24-hour bar. A [browser port](https://github.com/itrus/terrahour) adds the sun and moon drawn where each is overhead, all in one offline HTML file with no build step.

The lesson for a climate project is the visual grammar, not the subject:

- **One time axis everything hangs off.** TerraHour scrubs through a day in 15-minute steps and snaps back to "now". Our equivalent scrubs through years (1850 to 2100) and snaps back to today.
- **The map is made of dots, and every dot means something.** Each land dot is coloured by a real attribute (its time zone). Ours colours each dot by a climate value at that grid cell.
- **Live state on a still canvas.** Day/night moves slowly in real time; our carbon counter and temperature anomaly do the same.
- **Themes and an ambient mode.** TerraHour ships many themes and a screensaver view. A climate "ambient mode" (just the clock and the warming map) suits classrooms and lobby screens.
- **Small, honest, offline.** No accounts, one file, fast. That constraint forces data to be pre-processed and versioned, which is exactly what correctness needs.

Source: [ACoci86/terrahour](https://github.com/ACoci86/terrahour).

## Concept: a clock for the climate

Working title **Climate Hour**: a dot-matrix Earth that answers three questions in order, each as one screen.

1. **How much time is left?** The clock: remaining carbon budget counting down live, plus the warming meter. Global, one number, impossible to miss.
2. **Where will it hurt?** The map: each country or grid cell shaded by projected impact, with a warming-level slider (1.5, 2, 2.7, 3 °C) instead of a year slider, so the map shows consequences of choices, not dates.
3. **Why there, and what changes it?** A country card: hazard, exposure, vulnerability and readiness side by side, with past losses and emissions responsibility for contrast.

The narrative spine is the **justice gap**: the places the map paints darkest are mostly the places that emitted least. Showing emissions per person next to projected harm makes that visible without editorialising.

An optional fourth mode, **Ambient**, shows only the counter and a slowly breathing anomaly map, for classrooms and displays.

## Data catalogue: the global indicators

Every headline number below comes from one primary dataset with a DOI or an official page, and each one changes on a known schedule. Values are the latest published as of 4 December 2026; the app must pull them at build time, never hard-code them.

| Indicator | Latest value | Primary source | Cadence | How to show it |
| --- | --- | --- | --- | --- |
| Remaining carbon budget, 1.5 °C (50% chance) | 130 GtCO₂ from 1 Jan 2026, roughly 3 years at current emissions; Global Carbon Budget 2026 puts it at 150 GtCO₂ | [IGCC 2025, Forster et al., ESSD 2026](https://indicators.climate.copernicus.eu/) (data CC-BY 4.0 on Zenodo); [GCB 2026](https://www.carbonbrief.org/analysis-fossil-fuel-co2-emissions-set-to-dip-in-2026-as-iran-conflict-hits-oil-use) | Yearly (June IGCC, November GCB) | The clock. Also a likelihood switch: 83% chance leaves only about 30 GtCO₂ |
| Annual CO₂ emissions | Fossil + cement 38.2 GtCO₂ in 2026 (projected, down about 0.4%); land use 5.1 GtCO₂ | [Global Carbon Project 2026](https://essd.copernicus.org/preprints/essd-2026-895) | Yearly, November | Tick rate of the clock; stacked area 1850 to now |
| Global temperature, monthly | October 2026: +1.75 °C vs 1850–1900; last 12 months +1.51 °C; 2026 virtually certain to exceed 1.5 °C | [Copernicus C3S, ERA5](https://climate.copernicus.eu/copernicus-warmest-october-record-2026-virtually-certain-exceed-15degc) | Monthly, about day 6 | Warming meter; warming stripes |
| Global temperature, daily | Preliminary anomalies above 2 °C for many days in late November 2026, record near 2.3 °C on 28 Nov (El Niño year) | [Copernicus Climate Pulse](https://climate.copernicus.eu/surface-air-temperature-october-2026) via [Down To Earth](https://www.downtoearth.org.in/climate-change/global-temperatures-breach-2c-as-november-2026-on-course-to-become-the-hottest-on-record) | Daily, about 2-day lag | Live ticker, clearly labelled "single day, not the Paris measure" |
| Human-induced warming | 1.5 °C on current trends around 2030 | [IGCC 2025](https://essd.copernicus.org/articles/18/3889/2026/index.html) | Yearly | The "long-term" needle beside the noisy monthly one |
| CO₂ concentration | May 2026 record 432.3 ppm (NOAA), 432.00 (Scripps); 2026 annual forecast 429.4 ppm | [NOAA GML](https://gml.noaa.gov/ccgg/trends/), [Scripps](https://today.ucsd.edu/story/annual-carbon-dioxide-peak-reaches-432-parts-per-million), [Met Office](https://www.metoffice.gov.uk/research/climate/seasonal-to-decadal/seasonal-forecast/forecasts/co2-forecast-for-2026) | Monthly; weekly available | Keeling curve against the 280 ppm pre-industrial line |
| Global mean sea level | About 98 mm above 1993 (May 2026); long-term rate about 4.4 mm/yr and more than doubled since 1993 | [NASA Sea Level](https://science.nasa.gov/?p=907748), [JPL](https://www.jpl.nasa.gov/images/pia26619-nasa-analysis-shows-la-nina-limited-sea-level-rise-in-2025/) | Monthly | Porthole gauge; note 2025 rose only 0.8 mm because of La Niña |
| Warming outlook to 2100 | 2.7 °C under current policies (up from 2.6 °C); targets scenario lower | [Climate Action Tracker, Nov 2026](https://climateactiontracker.org/publications/warming-projections-global-update-2026/) | Yearly, at each COP | Sets the default position of the map slider |

Worth adding in later versions, pulled at build time: Arctic and Antarctic sea-ice extent (NSIDC), ocean heat content (NOAA NCEI), methane concentration (NOAA GML), glacier mass balance (WGMS), and marine heatwave area (IGCC).

## Who gets hit hardest: regional and country datasets

No single index answers "which countries will be hit worst", so the map should offer four lenses that measure different things, and say which is which. Mixing them on one colour scale is the most common error in climate maps.

| Lens | Dataset | What it measures | Coverage | Key finding to surface |
| --- | --- | --- | --- | --- |
| Past losses (looking back) | [Germanwatch Climate Risk Index 2027](https://www.natureworldnews.com/articles/73913/20261118/dominica-myanmar-honduras-top-new-ranking-countries-hit-hardest-extreme-weather.htm), released 17 Nov 2026 at COP31 | Deaths, people affected and economic loss from extreme weather, absolute and relative, built on EM-DAT | About 174 countries, 1996–2025 plus 2025 alone | Dominica, Myanmar, Honduras top the 30-year ranking; Jamaica, Sri Lanka, Spain top 2025; India ranks 10th; heatwaves caused nearly 70% of recorded deaths |
| Vulnerability and readiness (now) | [ND-GAIN Country Index](https://gain.nd.edu/our-work/country-index/download-data/) | Exposure, sensitivity, adaptive capacity across six sectors (water, food, health, ecosystems, habitat, infrastructure) plus economic, governance and social readiness | 185 countries, 1995 to latest, free CSV | Norway and Finland lead; small islands and the Sahel trail. Best source for the "sensitivity" layer you mentioned |
| Humanitarian risk (now) | [INFORM Risk Index](https://drmkc.jrc.ec.europa.eu/inform-index/INFORM-Risk/Results-and-data) (EU JRC); climate-only cut by the [IMF](https://data.imf.org/en/datasets/IMF.STA:INFORMRISK) | Hazard and exposure, vulnerability, lack of coping capacity, each 0–10 | 191 countries, 74 indicators, yearly; INFORM Climate Change adds projections | Lets you show why a country ranks high: the Philippines is driven by hazard exposure (8.3) |
| Future exposure (by warming level) | [Lenton et al. 2023, Nature Sustainability](https://www.nature.com/articles/s41893-023-01132-6), human climate niche (data on figshare) | People pushed outside the temperature range humans have historically lived in; "dangerous heat" = mean annual temperature of 29 °C or more | Global grid, by country, at 1.5 / 2.7 / 3.6 / 4.4 °C | At 2.7 °C about 2 billion people (22%) face dangerous heat versus about 5% at 1.5 °C; India (over 600 million) and Nigeria (over 300 million) most exposed; about 140 million more people per extra 0.1 °C |
| Physical projections (by grid cell) | [World Bank Climate Change Knowledge Portal](https://climateknowledgeportal.worldbank.org/download-data), CMIP6 at 0.25° | Temperature, precipitation, heat days, extreme rain, sea level, cyclones, per scenario and period | Country, subnational and grid; free API and an open AWS bucket | The source for coloring each map dot; open data licence |

**How to map these honestly**

- Rank-based indices (CRI, ND-GAIN rank) are relative: a falling rank can mean others got worse. Show the score, not only the rank.
- CRI is retrospective; Germanwatch itself warns that a low rank does not mean a country is safe. Label it "what has happened", never "risk ahead".
- Normalise by people. Absolute losses favour large rich economies; per-capita and percent-of-GDP views tell the vulnerability story.
- Pair each harm layer with emissions per person (Global Carbon Project) for the justice view.
- Use the warming level, not the year, as the slider for projections: it removes scenario guesswork and matches how IPCC AR6 reports regional change.

## Data-correctness rules

The credibility of the whole project rests on a handful of distinctions that most climate visuals get wrong. Each rule below becomes a test in the data pipeline.

1. **State the baseline on every temperature.** Copernicus reports both vs 1991–2020 and vs 1850–1900; October 2026 was +0.90 °C on the first and +1.75 °C on the second. Always show the pre-industrial figure and print the baseline beside it.
2. **A month or a day above 1.5 °C is not "passing 1.5".** The Paris limit refers to a roughly 20-year average. Show monthly, 12-month and human-induced warming as three distinct needles.
3. **The carbon budget is a range, not a number.** It depends on the chance of staying under the limit (50%, 67%, 83%) and is for CO₂ only, not CO₂-equivalent. Two respected sources differ today (130 vs 150 GtCO₂); show the source and let the user switch.
4. **Recalculate the countdown, don't just extrapolate.** The Climate Clock's original deadline used the MCC Berlin method on IPCC SR1.5 numbers. Recompute each year from the newest budget and emissions rate, and stamp the clock with "budget as of".
5. **Never use retracted work.** Kotz, Levermann and Wenz (Nature, 2024), the widely quoted "19% income loss by 2050" study, was [retracted in December 2025](https://www.nature.com/articles/s41586-025-09726-0?error=server_error). Run a retraction check (Crossref / Retraction Watch) on every cited DOI at each build.
6. **Projections carry spread.** Show the CMIP6 ensemble median with the 10th–90th percentile band; never a single model run.
7. **Distinguish preliminary from final.** Copernicus daily values and GCB current-year emissions are projections or preliminary; mark them with a dotted style until finalised.
8. **Index vintages must not mix.** CRI 2027 covers 1996–2025; CRI 2026 covered 1995–2024. Store the edition with every value.
9. **Data gaps are data.** Countries missing from an index render as hatched "no data", never as zero or as the lowest colour.
10. **Cite on the screen.** Every number has a tappable source chip: dataset, version, date accessed, licence.

## UI and UX specification

One screen, three layers, one slider: the dot-matrix globe is always visible, and everything else is a panel over it.

| Element | Behaviour | Detail that makes it feel finished |
| --- | --- | --- |
| Carbon clock (top) | Counts the remaining budget down in tonnes, ticking at the current emission rate (about 1,300 tCO₂ per second at 42 GtCO₂/yr) | Likelihood toggle 50 / 67 / 83%; "budget as of" date; years-left shown alongside tonnes |
| Warming meter | Three needles: last month, last 12 months, human-induced long-term | Baseline printed under each; 1.5 and 2 °C marks; daily value as a faint ghost needle |
| Dot-matrix map | About 10,000 land dots on an equal-area grid; each dot coloured by the active layer | Night shading kept from TerraHour as an Easter-egg theme; hover shows the cell's value and country |
| Warming-level slider (bottom) | Snaps to 1.2 (today), 1.5, 2.0, 2.7, 3.0 °C | A marker at 2.7 °C labelled "current policies"; scrubbing animates dots, not a page reload |
| Layer switcher | Past losses · Vulnerability · Dangerous heat · Rainfall change · Sea level · Emissions per person | Each layer has its own legend and a one-line "what this measures" |
| Country card | Opens on click or search | Score bars for hazard / vulnerability / readiness; CRI rank with edition; emissions per person vs world average; sources |
| Compare mode | Two countries side by side | Same scales on both, always |
| Ambient mode | Full-screen clock and breathing map | Auto-advances layers every 30 s; for classrooms |

**Colour and type**

- Use perceptually uniform, colour-blind-safe ramps: sequential (viridis-like) for magnitudes, diverging (blue–red, centred on zero) for change. Never rainbow.
- Harm layers use one hue family; emissions use another, so the justice comparison reads at a glance.
- Tabular numerals in a monospaced face for the counters, so digits don't jitter as they tick.

**Accessibility and education**

- Every map layer has a sortable table view (screen readers, and teachers who want the list).
- Respect reduced-motion: the clock updates once a second without animation.
- A "Teach" drawer per layer: what it is, why it matters, one classroom question, and the caveat.
- Language: plain English first, with translations keyed from day one so new languages are a file, not a rebuild.

## Architecture and data pipeline

Keep TerraHour's spirit: a static site that works offline, fed by a scheduled pipeline that turns raw datasets into small, versioned JSON files.

1. **Fetch** (scheduled GitHub Action, weekly; monthly for Copernicus, yearly for indices): download NOAA GML CSV, Copernicus ERA5 monthly series, GCP and IGCC files from Zenodo, ND-GAIN and INFORM spreadsheets, CRI tables, CCKP CMIP6 aggregates from the open AWS bucket.
2. **Validate**: schema checks, range checks (for example CO₂ between 400 and 450 ppm), baseline tags present, edition and DOI present, retraction lookup on every DOI. A failed check blocks the publish and keeps the last good data.
3. **Transform** (Python with xarray and pandas): regrid projections to the dot grid, compute country aggregates, join on ISO 3166 alpha-3 codes, precompute each warming-level layer.
4. **Publish**: one `manifest.json` (dataset, version, accessed date, licence, checksum) plus small layer files, committed so every change is diffable.
5. **Render** (front end): SvelteKit or plain TypeScript, the dot map on a single `<canvas>` (or WebGL via regl for smooth scrubbing), Natural Earth boundaries, D3 for scales and colour.

Country matching is a quiet source of errors: map every dataset to ISO alpha-3 through one lookup table, and log any country that fails to match instead of dropping it.

## Build roadmap

Ship the clock first; it needs the least data and proves the visual language.

1. **Clock and meter.** Carbon countdown with likelihood toggle, three-needle warming meter, Keeling curve. Data: IGCC, GCP, Copernicus, NOAA.
2. **Dot map with one layer.** Equal-area dot grid, country hover, Germanwatch CRI 2027 as the first layer with honest "looking back" labelling.
3. **Vulnerability and justice.** ND-GAIN and INFORM layers, emissions per person, country card, compare mode.
4. **Future by warming level.** CCKP CMIP6 heat and rainfall layers and the human-climate-niche exposure layer on the warming-level slider.
5. **Teach and Ambient.** Lesson drawers, table views, ambient mode, translations.
6. **Expert review before launch.** Have a climate scientist check every label and caveat; publish the methods page and the manifest.

## Sources

- [TerraHour (ACoci86/terrahour)](https://github.com/ACoci86/terrahour) and [web port (itrus/terrahour)](https://github.com/itrus/terrahour)
- [Indicators of Global Climate Change 2025 explorer](https://indicators.climate.copernicus.eu/) and [ESSD paper](https://essd.copernicus.org/articles/18/3889/2026/index.html)
- [Climate Change Tracker: remaining carbon budget](https://climatechangetracker.org/igcc/current-remaining-carbon-budget-and-trajectory-till-exhaustion)
- [Global Carbon Budget 2026 preprint](https://essd.copernicus.org/preprints/essd-2026-895) and [Carbon Brief analysis](https://www.carbonbrief.org/analysis-fossil-fuel-co2-emissions-set-to-dip-in-2026-as-iran-conflict-hits-oil-use)
- [Climate Clock: the deadline](https://climateclock.world/deadline)
- [Copernicus: October 2026 bulletin](https://climate.copernicus.eu/copernicus-warmest-october-record-2026-virtually-certain-exceed-15degc) and [surface air temperature, October 2026](https://climate.copernicus.eu/surface-air-temperature-october-2026)
- [Down To Earth: November 2026 daily anomalies](https://www.downtoearth.org.in/climate-change/global-temperatures-breach-2c-as-november-2026-on-course-to-become-the-hottest-on-record)
- [NOAA GML CO₂ trends](https://gml.noaa.gov/ccgg/trends/), [Scripps May 2026 peak](https://today.ucsd.edu/story/annual-carbon-dioxide-peak-reaches-432-parts-per-million), [Met Office 2026 CO₂ forecast](https://www.metoffice.gov.uk/research/climate/seasonal-to-decadal/seasonal-forecast/forecasts/co2-forecast-for-2026)
- [NASA sea level vital sign](https://science.nasa.gov/?p=907748) and [JPL 2025 sea level analysis](https://www.jpl.nasa.gov/images/pia26619-nasa-analysis-shows-la-nina-limited-sea-level-rise-in-2025/)
- [Climate Action Tracker, November 2026 update](https://climateactiontracker.org/publications/warming-projections-global-update-2026/)
- [Climate Risk Index 2027 coverage](https://www.natureworldnews.com/articles/73913/20261118/dominica-myanmar-honduras-top-new-ranking-countries-hit-hardest-extreme-weather.htm) and [Germanwatch CRI page](https://www.germanwatch.org/en/cri)
- [ND-GAIN data download](https://gain.nd.edu/our-work/country-index/download-data/)
- [INFORM Risk results and data](https://drmkc.jrc.ec.europa.eu/inform-index/INFORM-Risk/Results-and-data) and [IMF climate-driven INFORM](https://data.imf.org/en/datasets/IMF.STA:INFORMRISK)
- [Lenton et al. 2023, Quantifying the human cost of global warming](https://www.nature.com/articles/s41893-023-01132-6) and [University of Exeter summary](https://news.exeter.ac.uk/?p=4359)
- [World Bank CCKP data download](https://climateknowledgeportal.worldbank.org/download-data) and [CCKP on AWS](https://registry.opendata.aws/wbg-cckp/)
- [Nature retraction note, Kotz et al.](https://www.nature.com/articles/s41586-025-09726-0?error=server_error)
