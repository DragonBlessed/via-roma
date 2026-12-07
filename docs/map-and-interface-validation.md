# Map and Interface Validation

## Day 1 - Physical Basemap and Roman Empire Overlay

Natural Earth supplies land, coastlines, lakes, and rivers. The optional 200 CE boundary uses the Ancient World Mapping Center reconstruction.

### Overlay Validation

| Check | Result |
| --- | --- |
| Local extent data | 112 polygon features |
| Style repair | Added the missing Roman source, fill, and border above land |
| Browser verification | Fill and border appear and disappear with the checkbox |

### Result

The overlay shows one reconstructed extent independently of the historical period selector and routing.

## Day 2 - Chronology Display and Route Planner

The network includes flags for construction evidence before the first period and for unparsed attributions. Chronology coloring uses matching legend swatches and muted gray for segments without usable evidence. Segment details show the attribution once and explain when a period cannot be assigned.

**Calculate Route** is visible from the start, enables when both places are selected, and shows a loading state while the route runs.

### Frontend Validation

| Check | Result |
| --- | --- |
| TypeScript and MapLibre color expressions | PASS |
| Browser smoke test for both routing methods, map toggles, and segment details | PASS |
| Production build and bundled map assets | PASS |

### Result

The map and sidebar checks passed with the existing Graph V3.2.

### Overall Result

The updated map and sidebar are ready for the demo. See [Graph V3.2 Routing and Validation](graph-v3-2-routing-validation.md) for the routing benchmarks.
