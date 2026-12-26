# YARVIKA · Interactive 3D Plot Layout

Standalone interactive 3D masterplan for Acres to Squares. The viewer contains 114 numbered plots, day/night views, a cyan lift animation when selecting a plot, brochure-derived area and road-facing details, 16 brochure amenities and conceptual infrastructure.

## Run locally

No npm installation or bundler is required. Start a local static HTTP server from the repository root:

```sh
python3 -m http.server 8080
```

Open http://localhost:8080. The root directory is the static hosting output and contains the entry point `index.html` and all runtime files (including the vendored Three.js libraries). No Site hosting credentials are needed.

## Plot details

1 akkanam = 36 sq ft. Calculated square footage and facing directions use brochure measurements. Areas from incomplete or irregular dimensions are marked as estimates; verify all plot areas against the official schedule. Availability and pricing are not confirmed. The visualized utilities and amenities are illustrative, not as-built engineering drawings.

See [render-tools/README.md](render-tools/README.md) to regenerate the architectural renders.
