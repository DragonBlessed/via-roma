# Week 7 Data Analysis

## Day 1 - Historical Period Model

Week 7 began by defining a curated historical-period model for Via Roma.

The purpose of the model is to provide historical context for transportation
construction evidence without treating sparse Itiner-e chronology as complete
road operational lifespans.

The following periods were defined:

- Middle Republic: 264-133 BCE
- Late Republic: 133-27 BCE
- Early Empire: 27 BCE-96 CE
- High Empire: 96-192 CE
- Severan and Soldier-Emperor Era: 193-284 CE
- Tetrarchic and Constantinian Late Empire: 284-395 CE
- Later Roman and Early Byzantine World: 395-526 CE
- Justinianic Age: 527-565 CE

The historical-period definitions were stored in:

`frontend/src/data/historicalPeriods.ts`

### Interpretation

A historical period represents chronological context for construction or
formalization evidence.

Selecting a period does not imply that highlighted roads existed only during
that period or that unhighlighted roads were absent.

### Result

Via Roma now has an explicit historical-period model that can be used without
modifying the routing graph or making unsupported claims about road lifespans.


## Day 2 - Construction Period Parsing and Matching

A reusable frontend chronology utility was created:

`frontend/src/utils/historicalPeriodMatching.ts`

The utility parses common Itiner-e construction-period formats including:

- single years
- BCE ranges
- CE ranges
- ranges crossing BCE and CE

Examples include:

- Claudius (46 CE)
- Trajan (98-117 CE)
- Manius Aquilius (129-126 BCE)

Construction attributions are matched to a Via Roma historical period when
their parsed chronology overlaps the period's date range.

Ambiguous or non-numeric values are deliberately not guessed.

Examples include:

- Julius Caesar
- Byzantine
- Tetrarchy or later
- complex multi-range attributions

### Result

Via Roma can now convert common Itiner-e construction attributions into
historical-period evidence while preserving ambiguous source values without
artificial classification.


## Day 3 - Historical Context Selector

A historical-context selector was added to the Route Planner interface.

Users can select:

- no historical period
- Middle Republic
- Late Republic
- Early Empire
- High Empire
- Severan / Third Century
- Tetrarchic / Constantinian
- Later Roman
- Justinianic

The selector also displays the selected period's name and date range.

At this stage, period selection did not modify routing or transportation-network
visibility.

### Result

Historical-period state became part of the interactive frontend while remaining
separate from the shortest-path routing system.


## Day 4 - Historical Period Evidence Highlighting

Transportation features were enriched with historical-period evidence flags
derived from their Itiner-e construction attribution.

A dedicated historical-period MapLibre layer was added above the background
transportation network.

Matching construction evidence is highlighted in gold.

For example, selecting the High Empire can highlight construction evidence
associated with figures such as:

- Nerva
- Trajan
- Hadrian
- Marcus Aurelius

The historical-period overlay uses a separate map layer and therefore does not
replace the existing transportation-mode or chronology-evidence styling.

### Result

Historical-period selections now produce visible spatial changes on the Via
Roma map without modifying the underlying transportation graph.


## Day 5 - Cumulative Historical Evidence Timeline

Historical-period visualization was changed from isolated period highlighting
to cumulative chronological evidence.

Selecting a later historical period includes evidence associated with earlier
periods.

For example:

Middle Republic

-> Middle Republic construction evidence

Late Republic

-> Middle Republic evidence
-> Late Republic evidence

High Empire

-> Middle Republic evidence
-> Late Republic evidence
-> Early Empire evidence
-> High Empire evidence

The interface was also expanded with a historical-context description explaining
the meaning of the selected period.

### Interpretation

The cumulative visualization represents construction evidence accumulated
through historical periods.

It does not establish that every earlier road remained continuously operational
during the selected period.

### Result

Via Roma can now visually communicate the growth of known Roman transportation
construction evidence across successive historical contexts.


## Day 6 - Historical Evidence Layers and Uncertainty Handling

The cumulative historical visualization was refined into two evidence layers.

Gold represents:

- construction or formalization evidence associated with the currently selected
  historical period

Bronze represents:

- parseable construction evidence associated with earlier historical periods

Parseable evidence entirely before the first Via Roma period, 264 BCE, is also
treated as earlier baseline evidence.

This allows the map to distinguish between previously accumulated evidence and
evidence associated with the currently selected period.

Ambiguous construction attributions are preserved but are not automatically
assigned to a Via Roma historical period.

Examples include:

- Byzantine
- Julius Caesar
- Tetrarchy or later

The segment-details interface explains when an attribution cannot be
automatically classified.

### Result

The historical timeline now communicates both chronological accumulation and
source uncertainty.

Users can distinguish the evidence associated with the current period from
evidence attributed to earlier periods without treating either category as a
complete statement of road operational status.


## Day 7 - Regression Validation, Application Integration, and Week 7 Freeze

Week 7 concluded with regression testing of the historical-context interface,
frontend production build, and existing routing system.

### Historical Context Regression

The historical selector was tested sequentially across:

- Middle Republic
- Late Republic
- Early Empire
- High Empire
- Severan / Third Century
- Tetrarchic / Constantinian
- Later Roman
- Justinianic

The expected visualization behavior was:

- gold represents construction evidence associated with the selected period
- bronze represents earlier parseable construction evidence
- accumulated evidence generally increases through later periods
- moving backward through periods reduces the accumulated evidence
- no historical period removes the historical overlay

Ambiguous construction attributions remain unclassified rather than being
automatically assigned to a period.

### Routing Regression

The historical-context system does not alter Graph-v3.1 or Dijkstra weighting.

Previously validated route distances must therefore remain unchanged.

Primary regression routes:

- Roma -> Capua: 197.564324 km
- Roma -> Salona: 650.542066 km

The complete regression set also includes:

- Roma -> Constantinopolis: 1,727.762033 km
- Roma -> Alexandria: 2,124.975053 km
- Roma -> Kourion: 2,706.720601 km
- Roma -> Gades: 2,260.424236 km

### Automated Test Suite

`pytest`:

- Tests collected: PENDING
- Tests passed: PENDING
- Tests failed: PENDING
- Overall: PENDING

### TypeScript Validation

`npx tsc --noEmit`:

- Result: PENDING

### Frontend Production Build

`npm run build`:

- Modules transformed: PENDING
- Build result: PENDING

### Week 7 Result

Week 7 transformed Via Roma's chronology metadata into an interactive
historical-context feature.

Users can now move through major periods of Roman history and observe the
spatial distribution of construction evidence associated with each period.

The cumulative bronze-and-gold visualization distinguishes earlier evidence
from evidence associated with the selected historical context.

The feature remains intentionally separate from routing.

Via Roma therefore avoids claiming that sparse construction chronology defines
the exact operational Roman transportation network at a particular date.

Potential future work includes:

- political and provincial boundary overlays
- additional historical contextual information
- curated historically reconstructed network snapshots
- travel-time routing
- Roman army movement models
- expo interface polish and explanation