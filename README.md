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

## Shared sold-plot inventory

The updated map shows sold plots in red in both lighting modes. Selecting a sold plot shows a sold badge and keeps size and facing information. Unmarked plots are **not** confirmed available. The owner can mark or restore a plot from its detail panel, and the live map refreshes server status every 30 seconds.

The ChatGPT-hosted site uses its own durable database with signed-in owner authorization. For a standalone Vercel deployment, the included `api/plot-status.js` is a serverless endpoint with durable Redis storage and administrator-code authorization.

1. Create/connect an Upstash Redis database to the Vercel project.
2. Set `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` as private environment variables.
3. Set `PLOT_ADMIN_CODE` to a strong random code of at least 16 characters, shared only with sales administrators. Redeploy.
4. Open Plots, select a plot, and choose **Manage plot status**. Enter the admin code, select Sold or Not marked sold, and save.

The standalone deployment and ChatGPT-hosted site use separate inventory databases unless explicitly integrated. A static server does not support editing; the page reports status unavailable if the API is not configured. Never expose the database token or admin code in frontend files or Git.
