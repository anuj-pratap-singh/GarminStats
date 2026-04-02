# Garmin Stats

Local-first browser app for importing a Garmin `.fit` activity file, parsing it client-side, and visualizing:

- summary metrics
- breadcrumb track from latitude/longitude
- heart rate / power / elevation / pace charts
- lap table
- sample table

## Run

From this directory:

```bash
python3 -m http.server 8000
```

Then open:

```text
http://localhost:8000
```

## Notes

- The parser is intentionally focused on common activity messages used for running and similar workouts.
- No external mapping service is used in this version. The track is rendered on a plain SVG coordinate surface.
- A bundled CSV preview button is included so the UI can be previewed without re-importing the FIT file every time.
