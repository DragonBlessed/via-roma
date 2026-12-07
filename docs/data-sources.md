# Data Sources

## Itiner-e

Dataset:
A High-Resolution Dataset of Roads of the Roman Empire

Version:
Static version 2024

Authors:
de Soto et al.

Source:
https://www.itiner-e.org/

Archive:
Zenodo DOI 10.5281/zenodo.17122148

Downloaded:
2026-09-06

Purpose:
Primary Roman road geometry and road metadata.

---

## Pleiades

Dataset:
Pleiades Gazetteer of Ancient Places

Version:
2025

Source:
https://pleiades.stoa.org/

Downloaded:
2026-09-06

Purpose:
Ancient settlements, names, locations, temporal metadata,
and historical source information.

Natural Earth

Dataset: Land (1:10m), lakes, and rivers (1:50m)  
Version: v5.1.2  
Source: [Natural Earth GeoJSON](https://github.com/nvkelso/natural-earth-vector/tree/v5.1.2/geojson)  
License: [Public domain](https://www.naturalearthdata.com/about/terms-of-use/)  
Purpose: Physical basemap.

| Source filename | Local filename in `frontend/public/basemap/` |
| --- | --- |
| `ne_10m_land.geojson` | `land.geojson` |
| `ne_50m_lakes.geojson` | `lakes.geojson` |
| `ne_50m_rivers_lake_centerlines.geojson` | `rivers.geojson` |

---

## Ancient World Mapping Center

Dataset: Roman Empire extent in 200 CE  
Source: [AWMC GeoJSON](https://github.com/AWMC/geodata/tree/master/Cultural-Data/political_shading/roman_empire_ce_200_extent)  
License: [ODbL 1.0](https://github.com/AWMC/geodata/blob/master/LICENSE.txt)  
Purpose: Reconstructed imperial extent overlay, with credit to AWMC and OpenStreetMap contributors.

Save `roman_empire_ce_200_extent.geojson` as `roman-empire-200.geojson` and `LICENSE.txt` as `AWMC-LICENSE.txt` in `frontend/public/basemap/`.
