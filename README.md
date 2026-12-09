# In Transit · 2026

[Open the map](https://kaydanych.github.io/in-transit/)

A static map of illustrative flight and rail connections. Drag to pan, scroll or pinch to zoom, and use the fit button to return to the full view.

Flight legs and Rail legs are enabled by default. Switch either off to view grouped journeys. Each row in legs.json and routes.json contains a mode (0 air, 1 rail), two approximate longitude/latitude pairs and a count. Pairs are undirected and sorted geographically. Curves are illustrative, not recorded tracks.

Serve the directory with a local HTTP server to preview. GitHub Pages serves the root of main.

Geography from Natural Earth via world-atlas 2.0.2. City coordinates adapted and rounded from [GeoNames](https://www.geonames.org/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Airport data from mwgg/airports. D3 7.9.0 and TopoJSON Client 3.1.0 are bundled locally. See vendor for licenses.
