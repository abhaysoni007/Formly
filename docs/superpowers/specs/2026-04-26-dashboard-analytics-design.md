# Dashboard Analytics Redesign

## Overview

Rebuild `dashboard.$id.tsx` into a multi-component analytics dashboard. Split into focused components, each receiving `form` and `responses` as props. No new API calls — all data fetched once in the route component.

## Architecture

```
src/routes/dashboard.$id.tsx          ← thin orchestrator, fetches data
src/components/dashboard/
  DashboardStats.tsx                  ← stat cards + sparkline
  ResponseCharts.tsx                  ← chart panel with dropdown
  ResponsesTable.tsx                  ← paginated sortable table
  DashboardExport.tsx                 ← CSV / PDF / Sheets buttons
```

All components are pure presentational: `(form: FormDoc, responses: ResponseDoc[]) => JSX`.

## Component Specs

### DashboardStats

- 4 stat cards: Total Responses, Questions, Status (Live/Draft), Response trend (% change this week vs last week)
- Replace fake activity meter with real Recharts `BarChart` sparkline: submissions per day, last 30 days
- Uses existing `glass-panel` + `font-display` styling

### ResponseCharts

- Dropdown (shadcn `Select`) with 4 modes: `Bar Chart | Pie Chart | Heatmap (Time) | Heatmap (Correlation)`
- Renders one chart card per question, auto-typed:
  - `select / radio` → `BarChart` (option label vs count) + switchable `PieChart`
  - `checkbox` → grouped `BarChart` (each option as a bar)
  - `rating` → `BarChart` distribution (x = rating value) + avg badge overlay
  - `number` → histogram: bucket responses into 5 ranges, render as `BarChart`
  - `date` → `LineChart` submissions over time
  - `short_text / long_text / email` → top-10 answers table, no chart
- Heatmap (Time): 7×24 CSS grid, rows = days of week, cols = hours, cell background opacity = count / max
- Heatmap (Correlation): shown only for questions with options (select/radio/checkbox). N×N matrix where cell[i][j] = % of respondents who answered both option i and option j. Rendered as CSS grid with color scale.
- All Recharts charts use existing `ChartContainer` / `ChartTooltipContent` from `src/components/ui/chart.tsx`
- Colors: use `--color-mocha`, `--color-latte`, `--color-espresso` CSS vars to stay on-brand

### ResponsesTable

- Columns: `Submitted At` (sortable, default desc) + one column per question (sortable)
- Client-side sort: toggle asc/desc on column header click
- Pagination: 20 rows/page, Prev/Next buttons, "Showing X–Y of Z"
- Multi-select values joined with `, `
- Empty state: "No responses yet" centered message

### DashboardExport

- Three buttons in a row: `Export CSV`, `Export PDF`, `Open in Sheets`
- CSV: construct header row from question titles, data rows from answers, `Blob` → `<a download="form-responses.csv">`
- PDF: inject a `.print-area` div with table, call `window.print()`, CSS `@media print` hides everything else
- Sheets: trigger CSV download, then `window.open("https://sheets.new")`, show `sonner` toast: "CSV downloaded — in Sheets use File → Import to upload it"

## Styling Constraints

- Match existing warm palette: `glass-panel`, `glass-soft`, `rounded-2xl`, `font-display`, `text-espresso`, `text-muted-foreground`
- No new dependencies — use Recharts (already installed), shadcn components, Lucide icons
- Responsive: all panels stack on mobile

## Out of Scope

- Server-side pagination (all data fits in memory for typical form volumes)
- Real-time updates / websocket
- OAuth Google Sheets integration
- Chart image export
