# Architectural render source

These Blender scripts use the same numbered plot polygons, amenity fixtures, drains and roads as the interactive model. They produce illustrative architectural views, not approved engineering drawings.

From the repository root run:

```sh
node render-tools/export-model.mjs
blender -b -t 8 --python render-tools/render-masterplan.py
blender -b -t 8 --python render-tools/render-closeups.py
blender -b -t 8 --python render-tools/render-night.py
```

Inspect the five JPEGs under /tmp/yarvika-*.jpg and copy the corresponding images into the repository root using the filenames referenced in app.js.
