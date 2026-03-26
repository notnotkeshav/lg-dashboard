# LG CRM Dashboard — Frontend

A React-based analytics dashboard for LG CRM, built on the Frappe/ERPNext stack. Provides hierarchical drill-down views from national overview down to individual manager performance.

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | React 19 + Vite 7 |
| Routing | React Router DOM 7 |
| Styling | Tailwind CSS 4 + Radix UI + shadcn |
| Charts | Recharts |
| Backend Integration | frappe-react-sdk |
| Date Handling | date-fns + react-date-range |

## Project Structure

```
src/
├── pages/              # Route-level page components
│   ├── Homepage.jsx    # National overview
│   ├── Region.jsx      # Regional drill-down
│   ├── Branch.jsx      # Branch-level details
│   └── Manager.jsx     # Manager/owner metrics
├── components/
│   ├── charts/         # Recharts wrappers (AreaChart, DonutChart, PieChart, StackedBarChart, etc.)
│   ├── common/         # Shared components (KPICard, FilterPanel, DataTable, DateRangeInput, etc.)
│   ├── UI/             # Layout components (Header, Footer)
│   └── ui/             # Primitive UI components (button, card)
├── contexts/
│   └── FilterContext.jsx   # Global filter state (persisted to localStorage)
├── hooks/
│   ├── useFrappeData.js    # Main data fetching hooks (country/region/branch)
│   └── useFilterOptions.js # Filter dropdown options
├── utils/
│   ├── api.js          # Low-level REST/RPC API helpers
│   ├── dateUtils.js    # Date formatting utilities
│   └── dataHelpers.js  # Aggregation and transformation helpers
└── constants/
    └── theme.js        # Brand colors and chart palette
```

## Routes

| Path | Page | Description |
|---|---|---|
| `/` | Homepage | National KPIs and regional summary |
| `/region/:regionId` | Region | Branches within a region |
| `/branch/:branchId` | Branch | Branch metrics with manager breakdown |
| `/manager/:managerId` | Manager | Individual manager performance |

## Data Architecture

Data flows from Frappe backend → `useFrappeData` hooks → aggregated via `useMemo` → rendered in pages.

**Frappe Doctypes used:**
- `CRM Contract` — revenue, dates, deal type, region, branch
- `CRM Deal` — opportunities with status and warranty/AMC flags
- `CRM Organization` — customers with industry and vertical
- `CRM Quotation` — quotes with status and amounts
- `Region Master` / `Region Branches` — region and branch hierarchy
- `CRM Industry` — industry tree with parent_vertical relationships

**Region hierarchy:** Regions can be nested (e.g. EAST → EAST-1, EAST-2). Parent regions automatically aggregate child metrics.

## Filters

The global `FilterContext` supports the following filters, persisted across page navigations:

- **Date range** — contract start date or customer PO date
- **Vertical** — industry vertical
- **Deal type** — AMC Renewal, Warranty Conversion, Lost AMC/Warranty Conversion
- **Status** — deal status
- **Contract status** — Active / Expired / Total
- **Branch** — specific branch selection

## Development

### Prerequisites

- Node.js 18+
- A running Frappe/Bench instance

### Setup

```bash
# Install dependencies
npm install

# Copy and configure environment variables
cp .env.example .env
```

**.env variables:**

```
VITE_FRAPPE_URL=http://127.0.0.1:8000
VITE_SITENAME=<your-site>
VITE_API_KEY=<api-key>
VITE_API_SECRET=<api-secret>
VITE_SOCKET_PORT=9000
VITE_BASENAME=/lg
VITE_DEBUG=false
```

### Commands

```bash
npm run dev      # Start dev server with HMR
npm run build    # Production build
npm run preview  # Preview production build
npm run lint     # Run ESLint
```
