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
- Percent inputs are displayed as percentages; model converts to fractions. Fuel enrichment is an editable commercial screening input (3.5–10.0 wt.% U-235). By default, procurement costs scale using relative linear interpolation of WNA published LEU benchmark examples, normalized to an assumed 4.5% reference so the workbook baseline is unchanged. The benchmark applies only through 5.0 wt.% U-235. Above 5%, automatic mode keeps the 5% commercial benchmark fixed and adds a separate illustrative package-price premium, equal to the 5% front-end cash cost × (assumed premium rate / 100) × percentage points above 5%. The default 10% per point is an analyst-selected example, not a market quote or physical model. The premium is paid at loading; original benchmark component quantities are unchanged. Supplier-quoted mode remains available and bypasses the premium. Changing assay alone in supplier mode does not change costs. The reference tails assay (0.25%) and fixed lb/kg conversion are documented rather than editable. No prediction of attainable burnup is made.
- The sensitivity curve varies only discharge burnup; it is not a design feasibility model. The pre-load carrying charge is included in front-end PV, not an added unit cost.
- Market data are dated assumptions, not live prices. Avoid double-counting the waste fee and physical disposal.
- Saved scenarios are stored on-device in browser local storage; clearing browser data removes them.

## Roadmap
1. Workbook parity and numerical verification — implemented base case and sensitivity anchors; expand independent scenario benchmarks.
2. Mobile-first dashboard — initial implementation; verify on physical devices.
3. Comparison and export — local scenarios and CSV implemented; add PDF reporting and import.
4. Maintenance — add automated CI, versioned source updates, accessibility checks and broader verification.

Enrichment benchmark sources: [WNA enrichment](https://world-nuclear.org/information-library/Nuclear-Fuel-Cycle/Conversion-Enrichment-and-Fabrication/Uranium-Enrichment) and [WNA glossary](https://world-nuclear.org/Information-Library/Facts-and-Figures/Nuclear-Glossary).
