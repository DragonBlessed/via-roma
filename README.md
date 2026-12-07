# Via Roma

**Roman Transportation Network Explorer**

Explore reconstructed Roman transportation networks across the Mediterranean and compare routes by distance and estimated travel time.

## Features

- Physical basemap, optional Roman Empire overlay for 200 CE, and historical period highlighting.
- Historical place search, segment details, and coloring by chronology evidence.
- Shortest-distance and fastest estimated travel routes across road, river, sea, and transfer connections.

## Stack

React, TypeScript, Vite, and MapLibre GL JS for the frontend. Python, FastAPI, and Uvicorn for the backend.

## Run Instructions

### Data

Place the validated Graph V3.2 files in `data/processed/`. Git excludes these generated files.

- `mediterranean_graph_v3.pkl`
- `mediterranean_graph_v3_place_nodes.csv`

The [locked rebuild](docs/graph-v3-2-routing-validation.md#reproducibility) starts from existing V2 inputs and writes `_candidate` files. Use the validated outputs at the runtime paths above.

Copy `physical-style.json` from the prepared checkout into `frontend/public/basemap/`, with the four GeoJSON files listed in [Data Sources](docs/data-sources.md).

### Backend

From the project root:

```powershell
conda activate roman-capstone
python -m uvicorn backend.api.main:app --reload
```

Check <http://127.0.0.1:8000/health>. Graph V3.2 has 15,349 nodes, 38,842 directed edges, and 7,202 mapped places.

### Frontend

In a second PowerShell window, from the project root, use Node.js 22.12 or newer on a supported Node release:

```powershell
cd frontend
npm ci
npm run dev -- --port 5173 --strictPort
```

Open <http://localhost:5173>. Run `npm ci` on first setup or after the lockfile changes. Use `npm run build` to check the production bundle.

## Demo

Select **Roma** and **Constantinopolis**. Compare both routing methods, toggle the Roman Empire and chronology layers, then inspect a segment. See [verified route results](docs/graph-v3-2-routing-validation.md#production-application-validation).

## Interpretation

Travel times use simplified speeds and transfer penalties. Historical highlighting and the reconstructed 200 CE boundary provide map context. Routing uses the loaded transportation graph.

## Documentation

- [Data Sources](docs/data-sources.md)
- [Data Dictionary](docs/data-dictionary.md)
- [Graph V3.2 Routing and Validation](docs/graph-v3-2-routing-validation.md)
- [Map and Interface Validation](docs/map-and-interface-validation.md)
