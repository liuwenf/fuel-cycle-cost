# Fuel Cycle Economics
A mobile-first, browser-based economic screening calculator based on the December 2026 fuel-cycle spreadsheet.

## Run locally
```sh
python3 -m http.server 8000
# Open http://localhost:8000
node --test tests/model.test.mjs
```

No build step, dependencies or backend service are required. GitHub Pages: Settings → Pages → Deploy from branch → main / (root).

## Model and verification
- `model.mjs`: independent numerical engine and dated Low/Base/High assumptions.
- `app.mjs`: responsive dashboard, inputs, cost breakdown, discounted cash flow, burnup sensitivity, scenario storage and CSV export.
- `tests/model.test.mjs`: reference workbook benchmark and edge-case tests.
- Excel is the technical reference, not executed at runtime. The base cost matches 12.765923024304797 USD/MWh-e. The benchmark workbook itself is not published.
- Percent inputs are displayed as percentages; model converts to fractions. Procurement quantities are direct commercial inputs, not an enrichment calculation. The reference-only tails assay (0.25%) and fixed lb/kg conversion are documented rather than editable.
- The sensitivity curve varies only discharge burnup; it is not a design feasibility model. The pre-load carrying charge is included in front-end PV, not an added unit cost.
- Market data are dated assumptions, not live prices. Avoid double-counting the waste fee and physical disposal.
- Saved scenarios are stored on-device in browser local storage; clearing browser data removes them.

## Roadmap
1. Workbook parity and numerical verification — implemented base case and sensitivity anchors; expand independent scenario benchmarks.
2. Mobile-first dashboard — initial implementation; verify on physical devices.
3. Comparison and export — local scenarios and CSV implemented; add PDF reporting and import.
4. Maintenance — add automated CI, versioned source updates, accessibility checks and broader verification.
