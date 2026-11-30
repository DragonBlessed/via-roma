# Week 8 Data Analysis

## Day 1 - Estimated Travel-Time Methodology

Week 8 introduced estimated travel-time routing as an alternative to shortest-distance routing. Transportation modes were assigned simplified effective daily travel speeds:

| Mode | Speed (km/day) |
| --- | ---: |
| Road | 30 |
| Sea | 120 |
| River | 40 |
| Transfer | 30 |

Each synthetic transfer edge also received a fixed three-hour penalty. Travel time is calculated as distance divided by the corresponding speed, plus the penalty for transfer edges.

These values are modeling assumptions rather than precise historical travel schedules. The model does not account for seasonal conditions, wind, currents, terrain, or directional river speeds.

### Result

A consistent nonnegative edge-weight model was established for estimated travel-time routing.

## Day 2 - Travel-Time Edge Weights

A new `backend/routing/travel_time.py` module was introduced to calculate and assign travel-time weights to the transportation graph.

All 38,618 directed edges in Graph V3.1 were assigned travel-time weights. A synthetic routing example demonstrated that a longer sea route could have a lower estimated travel time than a shorter road route. Parallel-edge selection was also tested.

### Result

The existing custom Dijkstra algorithm could optimize either distance or estimated travel time without changing the underlying shortest-path algorithm.

## Day 3 - Backend Routing Integration

The routing service and FastAPI route endpoint were expanded to support two optimization methods:

- `distance`: minimize total distance in kilometers (default).
- `time`: minimize total estimated travel time in days.

The route response was expanded to include the selected routing method, total estimated travel time, and estimated travel time by transportation mode. Physical distance remains separately reported when optimizing for time.

### Result

Both routing objectives became available through the backend API.

## Day 4 - Frontend Routing Selection

The frontend gained a routing-method selector allowing users to choose between shortest distance and fastest estimated travel. The selected method is passed to the backend when calculating a route.

### Result

Users can compare transportation routes using either optimization objective from the map interface.

## Day 5 - Travel-Time Results and Route Visualization

The route summary was expanded to display estimated travel time and travel time by transportation mode alongside existing distance and route information.

An investigation of Roma to Salona found that both optimization methods initially used the same indirect maritime route through Ancona. NetworkX agreed with the custom Dijkstra result, indicating that the detour was caused by network topology rather than the routing algorithm.

### Result

Travel-time information became visible in the frontend, and the Roma-to-Salona investigation identified a remaining limitation in maritime accessibility.

## Day 6 - Mediterranean-Wide Maritime Accessibility Audit

### Matrinum Investigation

Matrinum (Pleiades ID 413197) was identified as a potential road-to-sea transfer location near the maritime routes associated with Hadria. A temporary direct connector approximately 1.424 km long was tested between nearby road and maritime nodes.

| Metric | Graph V3.1 | Temporary simulation |
| --- | ---: | ---: |
| Roma-Salona distance (km) | 650.542066 | 453.207027 |
| Estimated travel time (days) | 12.403607 | 9.396915 |

Both routing methods agreed with NetworkX. The temporary connector was not written to the runtime graph. The permanent build retained the existing port-node and two-connector methodology instead.

### Regional Candidate Discovery

The candidate analyzer was expanded to support an audit of all regional routing places, rather than only places with maritime classifications or curated overrides.

- Regional historical places audited: 12,324
- Existing maritime transfer locations: 50
- Potential additional transfers within 5 km of both networks: 647
- Explicitly classified maritime candidates: 39
- Untagged candidates: 608
- Untagged candidates within 2 km of both networks: 216

A maritime endpoint audit evaluated proximity to route endpoints, historical place-name matches, existing maritime classifications, curated evidence, and potential duplicates.

| Evidence classification | Candidates |
| --- | ---: |
| Tagged maritime endpoint | 15 |
| Named maritime endpoint | 45 |
| Curated historical evidence | 1 |
| Review only | 586 |
| Total | 647 |

The 61 priority candidates were reduced to 44 proposed additions: 41 named-endpoint candidates, two tagged-endpoint candidates, and Matrinum. Possible duplicate locations and ambiguous identities were withheld. Candidates with insufficient evidence were not automatically connected to passing sea lanes.

The graph builder was expanded to accept alternative candidate files and output directories for isolated builds. Evidence-approved local transfers can now be included even when the land and sea networks are already in the same weak component.

### Graph V3.2 Construction

| Metric | Graph V3.1 | Graph V3.2 |
| --- | ---: | ---: |
| Nodes | 15,281 | 15,349 |
| Directed edges | 38,618 | 38,842 |
| Mapped Pleiades places | 7,193 | 7,202 |
| Maritime transfer locations | 50 | 94 |
| Physical transfer connectors | 100 | 188 |
| Directed transfer edges | 200 | 376 |
| Weak components | 22 | 19 |
| Largest weak component nodes | 14,931 | 15,297 |
| Largest weak component coverage | 97.71% | 99.66% |

Transfer selection validation confirmed that all 50 existing locations were retained, all 44 intended additions were present, and no unexpected or duplicate transfer records were introduced.

### Result

Graph V3.2 increased maritime transfer locations by 88% and improved regional connectivity. The new connectors represent inferred transportation interfaces rather than independently verified historical infrastructure. Weak component coverage does not guarantee directed reachability between every pair of places.

## Day 7 - Regression Testing and Production Integration

### Network-Wide Routing Regression

Six established regression routes and 100 reproducibly sampled origin-destination pairs were tested on Graph V3.1 and Graph V3.2 using both routing methods. This produced 424 graph/method comparisons.

| Outcome | Distance | Travel time |
| --- | ---: | ---: |
| Improved | 56 | 62 |
| Unchanged | 28 | 21 |
| Newly reachable | 19 | 19 |
| Increased cost | 2 | 3 |
| Still unreachable | 1 | 1 |
| Lost routes | 0 | 0 |

The custom Dijkstra results agreed with NetworkX, and optimization consistency checks passed. All previously mapped places were preserved. The five observed cost increases were small: approximately 0.24 and 1.37 meters for distance and about one second each for travel time. Among 105 reachable sampled pairs, 74 had different paths when switching routing methods.

### Established Route Comparison

| Destination from Roma | V3.1 shortest distance (km) | V3.2 shortest distance (km) | V3.1 fastest time (days) | V3.2 fastest time (days) |
| --- | ---: | ---: | ---: | ---: |
| Capua | 197.56 | 188.20 | 5.75 | 5.38 |
| Constantinopolis | 1727.76 | 1727.08 | 26.78 | 23.07 |
| Alexandria | 2124.98 | 2124.30 | 19.788812 | 19.788823 |
| Kourion | 2706.72 | 2266.92 | 27.69 | 21.75 |
| Gades | 2260.42 | 1991.42 | 51.47 | 18.47 |
| Salona | 650.54 | 453.33 | 12.40 | 9.52 |

Roma to Gades experienced an estimated fastest-travel-time reduction of approximately 64%. Roma to Salona experienced a shortest-distance reduction of approximately 30%.

### Graph Structure Validation

- Road edges: 35,708
- River edges: 1,678
- Sea edges: 1,080
- Transfer edges: 376
- Rendered network features: 19,426
- Invalid weights: 0
- Invalid geometries: 0
- Missing reverse transfers: 0
- Longest synthetic connector: 2.586673 km
- Total physical synthetic transfer distance: 112.456421 km
- Overall: PASS

### Reproducibility

The first rebuild from regenerated candidate inputs reproduced the graph counts and approved locations but only 125 of the 212 routing outcomes. The diagnostic identified changed Itiner-e land and sea segment selections despite identical transfer processing order.

The 94 validated connection records were preserved in `data/curated/maritime_transfer_connections_v32.csv`. The graph was rebuilt using this locked dataset and the curated overrides rather than relying on repeated nearest-segment discovery.

- Transfer locations reproduced: 94
- Routing outcomes reproduced: 212 of 212, within the original numerical tolerance
- Overall: PASS

The production graph was replaced with the validated locked build. Future reproduction of V3.2 should use the locked candidate dataset explicitly:

```powershell
python scripts/build_multimodal_graph_v3.py `
    --scope mediterranean `
    --candidate-file data/curated/maritime_transfer_connections_v32.csv `
    --overrides data/curated/maritime_transfer_overrides.csv `
    --output-dir data/processed/graph_v32_locked
```

This reproduces the validated graph from the existing V2 inputs; it does not establish reproducibility of every upstream preprocessing step.

### Production Application Validation

The live backend health endpoint reported 15,349 nodes, 38,842 directed edges, 7,202 mapped places, and 7,117 unique place nodes. Production API results matched the validated trial routes.

| Route | Method | Distance (km) | Estimated time (days) |
| --- | --- | ---: | ---: |
| Roma-Salona | Time | 453.33 | 9.52 |
| Roma-Constantinopolis | Distance | 1727.08 | 50.99 |
| Roma-Constantinopolis | Time | 2248.68 | 23.07 |

The frontend passed manual verification. The existing Python test suite passed (1 test collected, 1 passed). Final TypeScript compilation, Vite production build, and post-rebuild chronology audit remain to be confirmed.

### Week 8 Result

Week 8 introduced estimated travel-time routing and expanded maritime accessibility across the Mediterranean transportation network. The resulting Graph V3.2 preserves existing mapped places, improves connectivity, and reproduces the sampled routing outcomes from curated connection inputs.

Roma to Constantinopolis was selected as the primary expo demonstration. The fastest estimated route travels approximately 522 km farther than the shortest-distance route but saves approximately 28 days by relying more heavily on maritime transportation.

Remaining limitations include incomplete historical port coverage, inferred synthetic connectors, and simplified transportation speeds. Computational regression testing does not establish historical accuracy, and the sampled results should not be interpreted as exhaustive validation of every possible route.

Week 9 will focus on application polish, documentation, reliability, and expo preparation rather than further expansion of graph topology.
