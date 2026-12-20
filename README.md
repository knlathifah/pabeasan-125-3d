# Tebing Pabeasan 125 — 3D Climbing Routes

An interactive, bilingual (Indonesian / English) 3D scrollytelling site about **Tebing Pabeasan 125** (often called Citatah 125) in Padalarang, West Bandung, Indonesia — often described as the birthplace of Indonesian rock climbing.

Built with the **ArcGIS Maps SDK for JavaScript 4.34** (`SceneView`, `GeoJSONLayer`, 3D path symbols) and hosted on GitHub Pages. Inspired by the ArcGIS StoryMap *Unaweep Canyon — 3D Climbing Routes*.

## Features
- Camera fly-throughs driven by scrolling: location, history, karst & mining, the North Wall, highlights
- 23 sport routes of **North Wall 125** drawn as 3D tubes, coloured by difficulty band
- Click a route (map or list) for grade, length, bolts and stars; filter by difficulty
- ID / EN language toggle (remembered per browser)

## Data
| File | Content |
|---|---|
| `data/routes_north_wall.geojson` | Route lines with Z (metres above ground) and attributes |
| `data/wall_north.geojson` | Illustrative wall panel |
| `data/poi.geojson` | Sector / area points |

Route names, grades, lengths and bolt counts come from [theCrag — Citatah 125](https://www.thecrag.com/en/climbing/indonesia/area/1121876772). **Line positions on the wall are illustrative only, not an official topo — do not use them for route finding.** History and conservation facts: digitalMamaID (2026) and Wikipedia *Citatah Cliffs*.

## Run locally
Any static server works:
```bash
python3 -m http.server 8000
```
Then open http://localhost:8000.

## Author
Khadijah Nurul Lathifah — Technical Support Analyst, Esri Indonesia.
