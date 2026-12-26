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

## Live A2S CRM availability

The PIN-protected 3D viewer requests its same-origin read-only proxy at `/api/plot-status`. The server reads the CRM endpoint using a server-only shared credential. It matches CRM plot numbers 1–114 and refreshes every 30 seconds while the viewer is visible.

- **Green:** available (verified in the CRM).
- **Amber:** booked / reserved (CRM Reserved).
- **Red:** sold.
- **Gray:** status not verified or unavailable.

Manage all availability in the CRM. Booking records also update CRM inventory. The layout cannot write to the CRM and does not use Redis or an administrator code. If the feed is unavailable, it stops advertising previously available plots and marks the display stale; previously booked and sold plots remain marked as last known. No customer details, prices, or internal CRM IDs are returned.

The layout is deployed separately from the CRM and main website with a server-enforced PIN. The platform URL can be reached without a ChatGPT account, but every map asset and the inventory feed require a valid PIN session. Run `npm run build` to embed all browser assets in the server Worker at `dist/server/index.js`. No public static output is published: the PIN gate protects every map file and API request. Configure `PLOT_AVAILABILITY_KEY` only in the layout server and CRM runtime. Configure `LAYOUT_ACCESS_PIN` as a server secret and bind the separate D1 database (`DB`) for rate limits and eight-hour sessions. Never put credentials in frontend code. Plain static local hosting shows unconfirmed status rather than pretending to have live CRM access. The worker refuses to serve the map or availability if the PIN or session database is unavailable. The old Vercel API is disabled.

Run the status validation checks with `node --test tests/availability.test.mjs`.
