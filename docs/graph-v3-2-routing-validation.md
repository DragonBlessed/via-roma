# Graph V3.2 Routing and Validation

## Day 1 - Estimated Travel-Time Methodology

| Mode | Speed (km/day) |
| --- | ---: |
| Road | 30 |
| Sea | 120 |
| River | 40 |
| Transfer | 30 |

Each synthetic transfer adds three hours to the distance-based estimate. The model does not account for seasons, wind, currents, terrain, or directional river speeds.

### Result

Every routing edge can receive a nonnegative travel-time weight.

## Day 2 - Travel-Time Edge Weights

Travel-time weights were assigned to all 38,618 directed edges in Graph V3.1. A synthetic case confirmed a longer sea route could be faster than a shorter road route. Parallel-edge selection was also tested.

### Result

The existing Dijkstra algorithm supports both routing objectives.

## Day 3 - Backend Routing Integration

The API accepts `distance` (default) or `time` and returns physical distance, estimated travel time, and travel time by mode.

### Result

Both objectives are available through the route endpoint.

## Day 4 - Frontend Routing Selection

The route planner offers **Shortest Distance** and **Fastest Estimated Travel**.

### Result

Users can select either objective from the map.

## Day 5 - Travel-Time Results and Route Visualization

Route summaries show estimated travel time by mode. The Roma–Salona route initially detoured through Ancona under both methods. NetworkX reproduced the detour.

### Result

Network topology explained the detour and motivated the maritime access audit.

## Day 6 - Mediterranean-Wide Maritime Accessibility Audit

### Matrinum Investigation

A temporary 1.424 km connector reduced the Roma–Salona test route from 650.54 to 453.21 km and the estimate from 12.40 to 9.40 days. The permanent build used the existing port-node and two-connector method.

### Regional Candidate Discovery

The audit covered 12,324 places and identified 647 potential transfers within 5 km of both networks. Evidence review narrowed 61 priority candidates to 44 additions. Ambiguous sites and possible duplicates were withheld.

### Graph V3.2 Construction

| Metric | V3.1 | V3.2 |
| --- | ---: | ---: |
| Nodes | 15,281 | 15,349 |
| Directed edges | 38,618 | 38,842 |
| Mapped places | 7,193 | 7,202 |
| Maritime transfer locations | 50 | 94 |
| Physical transfer connectors | 100 | 188 |
| Directed transfer edges | 200 | 376 |
| Weak components | 22 | 19 |
| Largest weak component coverage | 97.71% | 99.66% |

### Result

All 50 previous transfer locations and 44 approved additions were present. The connectors represent inferred connections. Weak component coverage does not establish directed reachability.

## Day 7 - Regression Testing and Production Integration

### Network-Wide Routing Regression

Six established routes and 100 sampled pairs yielded 424 graph and method comparisons. Custom Dijkstra agreed with NetworkX, and 74 of 105 reachable pairs took different paths under the two objectives.

| Outcome | Distance | Travel time |
| --- | ---: | ---: |
| Improved | 56 | 62 |
| Unchanged | 28 | 21 |
| Newly reachable | 19 | 19 |
| Increased cost | 2 | 3 |
| Still unreachable | 1 | 1 |
| Lost routes | 0 | 0 |

### Established Route Comparison

| Destination from Roma | V3.1 shortest (km) | V3.2 shortest (km) | V3.1 fastest (days) | V3.2 fastest (days) |
| --- | ---: | ---: | ---: | ---: |
| Capua | 197.56 | 188.20 | 5.75 | 5.38 |
| Constantinopolis | 1727.76 | 1727.08 | 26.78 | 23.07 |
| Alexandria | 2124.98 | 2124.30 | 19.788812 | 19.788823 |
| Kourion | 2706.72 | 2266.92 | 27.69 | 21.75 |
| Gades | 2260.42 | 1991.42 | 51.47 | 18.47 |
| Salona | 650.54 | 453.33 | 12.40 | 9.52 |

### Graph Structure Validation

The graph produced 19,426 display features. Checks found zero invalid weights, invalid geometries, or missing reverse transfers. The longest synthetic connector was 2.587 km.

### Reproducibility

Regenerated candidates reproduced 125 of 212 routing outcomes. Locking the 94 validated connections reproduced all 212 within tolerance from the existing V2 inputs.

```powershell
python scripts/build_multimodal_graph_v3.py `
    --scope mediterranean `
    --candidate-file data/curated/maritime_transfer_connections_v32.csv `
    --overrides data/curated/maritime_transfer_overrides.csv `
    --output-dir data/processed/graph_v32_locked
```

### Production Application Validation

The health endpoint reported 15,349 nodes, 38,842 directed edges, and 7,202 mapped places. The Python test suite passed (1 of 1). A separate post-rebuild chronology audit was not confirmed.

| Route | Method | Distance (km) | Estimated time (days) |
| --- | --- | ---: | ---: |
| Roma–Salona | Time | 453.33 | 9.52 |
| Roma–Constantinopolis | Distance | 1727.08 | 50.99 |
| Roma–Constantinopolis | Time | 2248.68 | 23.07 |

### Overall Result

Graph V3.2 preserved previous place mappings and improved maritime connectivity. On the selected expo route, fastest estimated travel covers about 522 km more and saves about 28 modeled days. Sampled computational checks do not establish historical accuracy. See [Map and Interface Validation](map-and-interface-validation.md) for the frontend checks.
