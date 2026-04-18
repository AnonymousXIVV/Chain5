# Chain-IQ CRM

A dual-purpose cryptocurrency portfolio dashboard and CRM/admin management system.

## Architecture

- **Frontend**: React 19 (Create React App) in `chain-iq-frontend/`
- **Admin Backend**: PHP 8.2 (`backend/api.php`) with SQLite database, running on port 8000
- **Frontend Dev Server**: React dev server on port 5000 with proxy to PHP backend
- **Styling**: Tailwind CSS + component-level CSS files; dark theme with CSS variables
- **Routing**: React Router DOM v7
- **Icons**: FontAwesome
- **QR Codes**: `qrcode.react` (QRCodeSVG component)
- **API Layer**: `src/api.js` — uses relative URLs (proxy to PHP on port 8000); fallback demo data for offline use

## Project Structure

```
.
├── start.sh                        # Startup script: starts PHP backend + React frontend
├── server.js                       # Express server for production: serves build + proxies PHP API locally
├── package.json                    # Root package
├── backend/
│   ├── api.php                     # PHP REST API (users, offices, teams, leads, cards, crypto, etc.)
│   ├── db.php                      # SQLite PDO layer + schema + seed data
│   └── database.sqlite             # SQLite database (auto-created)
└── chain-iq-frontend/
    ├── package.json                # "proxy": "http://127.0.0.1:8000" for dev
    └── src/
        ├── admin/                  # CRM admin module
        │   ├── App.jsx             # Admin app: Super Admin, Office Manager, Team Leader, Agent panels
        │   ├── styles.css          # Admin dark theme (--bg, --panel, --surface, --border, --accent)
        │   └── components/
        │       ├── Header/         # Admin topbar (search, user info)
        │       ├── Login/          # StaffLogin.jsx (Office Manager, TL, Agent login)
        │       ├── SuperAdminPanel/
        │       ├── CryptoAddresses/ # QR code display
        │       ├── Balances/
        │       ├── CardManagement/
        │       ├── Transactions/
        │       ├── Settings/
        │       ├── AuditLogs/
        │       ├── Notifications/
        │       └── UserManagement/
        ├── components/             # Shared client components (Modals, etc.)
        ├── contexts/               # DataContext (client app)
        ├── pages/                  # Client pages (Cards, CryptoAssets, Support, etc.)
        ├── App.js                  # Client app router
        ├── api.js                  # API communication (relative URLs → PHP proxy)
        └── index.js                # Entry point
```

## Routes

- `/` — Landing page
- `/login` — Client login
- `/dashboard/*` — Client crypto dashboard (cards, transactions, crypto, support)
- `/admin/staff-login` — Staff login (Office Managers, Team Leaders, Agents)
- `/admin/super-admin/super1` — Super Admin panel
- `/admin/office-manager/:id` — Office Manager panel
- `/admin/team-leader/:id` — Team Leader panel
- `/admin/agent/:id` — Agent panel

## Live Market Data

### Trades Page (`src/pages/Trades.js`)
- **Multi-category market selector**: Crypto (12 pairs), Stocks (12), Forex (8), Commodities (8)
- **Live price ticker** updates every 30 seconds (2 calls/min):
  - Crypto: CoinGecko `/coins/markets` API (no key required)
  - Stocks/Forex/Commodities: PHP backend proxy at `/api.php/market-quote?symbol=YAHOO_SYMBOL` → Yahoo Finance API
- **TradingView widget** integrates live OHLCV charts, changes symbol when market is selected
- **Simulated order book + trades** regenerate from live price every 2.5 seconds
- **PHP proxy** (`backend/api.php` — `case 'market-quote'`) uses curl/file_get_contents to fetch Yahoo Finance data from the server-side to avoid CORS

### Dashboard & CryptoAssets (`src/contexts/DataContext.js`)
- Live crypto price refresh every 20 seconds (3 calls/min) via CoinGecko `/coins/markets`
- Maps asset tickers (BTC, ETH, SOL, etc.) to CoinGecko coin IDs
- Updates `cryptoDataState.price` and `change` fields in place — all dashboard balance totals and the crypto table update automatically

### Converter (`src/pages/CryptoAssets.js`)
- Fully reactive: price changes propagate instantly as user types
- Swap button to flip From/To assets
- Shows live unit price for both assets and estimated USD value

## Key Design Decisions

### Data Architecture (Admin CRM)
- `initialData` in `admin/App.jsx` generates a hierarchical demo dataset: 4 offices, 20 teams, 160 agents, 4,300 leads
- Leads are the CRM account source of truth: Super Admin financial tools map `data.leads` into account context, and lead IDs (`lead-*`) are used for balances, cards, transactions, password flows, KYC, assignment, suspension, activation, and deletion. Do not reintroduce a separate CRM client/user pool.
- Staff records remain in the SQLite `users` table for Super Admin, Office Manager, Team Leader, and Agent login/portfolio management only.
- Lead account fields persist in SQLite via `leads.balances_json`, `leads.balance_history_json`, `leads.account_status`, `leads.kyc_status`, and `leads.client_password`; `/auth/register` creates leads, `/auth/login` falls back to lead email + lead password for dashboard access, and `/api.php/leads/{id}` handles lead update/delete.
- **Lead Hierarchy** (originate from superadmin pool):
  - 200 unassigned leads (superadmin pool only — visible only to Super Admin)
  - 100 office-level leads per office (400 total — pending team assignment)
  - 25 team-level leads per team (500 total — pending agent assignment)
  - 20 agent-level leads per agent (3,200 total — assigned directly to agents)
- PHP/SQLite is used for **persistence** (mutations via create/update/delete)
- PHP data overrides `initialData` only if the database has ≥ 4 offices, ≥ 20 teams, ≥ 100 users, ≥ 1,000 leads

### Lead Filtering Logic (Role-Based)
- **Super Admin**: sees ALL leads (4,300 — including unassigned pool)
- **Office Manager**: sees leads where `assignedToOffice === currentUser.officeId`
- **Team Leader**: sees leads where `assignedToTeam === currentUser.teamId`
- **Agent**: sees leads where `assignedToAgent === currentUser.id`
- All roles filter from the **single central `data.leads` array** — no separate pools

### Lead Assignment (`setLeadAssignment`)
- Explicit `null` = clear that level; `undefined` = keep existing value
- Assigning to an agent auto-derives team and office from the agent record
- Changing team without changing agent auto-clears agent (avoids stale assignment)
- Changing office without changing team auto-clears team and agent

### CRM Panels & Components
- `AllLeadsTable` (SuperAdmin): paginated global leads table with clickable rows that open a full lead profile modal (details, assignment chain, reassign/unassign/delete), Active/Bin view toggle, pool stats cards
- Lead Profile Modal: shows assignment hierarchy, stage selector, comment editor, reassign controls, comment history. Buttons: Save, Return to Pool, Move to Bin
- **Soft-delete Bin** (`data.deletedLeads`): deleted leads moved to bin with timestamp; Bin tab shows restore/permanent delete per lead
- `OfficeLeadsTable` (OfficeManager): paginated leads table scoped to office, checkbox multi-select, bulk assign to team or agent
- SuperAdmin hierarchy rows show real lead counts/stage breakdown from `data.leads`
- "Assign Lead to Office" form replaced old broken "Assign Client to Office" (was filtering wrong data source)

### Login Status & Notifications
- **Set Online/Offline buttons removed** from OfficeManagerPanel (team leaders + agents) and TeamLeaderPanel action dropdown — status is now read-only
- `lastLoginAt` ISO timestamp recorded in user record when `setUserLoginState(id, true)` is called
- `data.sysNotifications` array: hierarchy-cascade notifications — when any staff member comes online, notifications are pushed to everyone above them (Agent → Team Leader + Office Manager + Super Admin; TL → OM + SA; OM → SA)
- **Notifications tab** (SuperAdmin): full UI with unread count badge, unread filter, mark-all-read, dismiss individual, clear all. Unread items highlighted with gold left border.

### PHP Backend Proxy
- `"proxy": "http://127.0.0.1:8000"` in `chain-iq-frontend/package.json`
- `API_URL = ''` in `src/api.js` (relative URLs), so dev server proxies all `/api.php/*` calls to PHP

### Binance Design System (Applied Globally)
Both the user frontend (App.css) and admin CRM (admin/styles.css) use exact Binance colors:
```
Background:  #0B0E11   (--color-surface-0 / --bg)
Panel:       #1E2026   (--color-surface-1 / --panel)
Surface:     #2B3139   (--color-surface-2 / --surface)
Border:      #2B3139   (--color-border-primary / --border)
Text:        #EAECEF   (--color-text-primary / --text)
Muted:       #848E9C   (--color-text-secondary / --muted)
Accent:      #F0B90B   (--color-accent-yellow / --accent)
Green:       #0ECB81   (buy/success)
Red:         #F6465D   (sell/danger)
```
- **Sidebar**: 220px width, compact 38px nav items, 2px yellow left-border active indicator
- **Header/Topbar**: 56px height (down from 76px/64px), no box-shadow
- **Modals**: 4px border-radius, #1E2026 background, #2B3139 border
- **Cards**: 4px border-radius, border on hover changes to #474D57
- **Trades page**: Right panel has `height: 100%` + `overflow-x: hidden` fix
- Admin modal/actions were tightened to compact grey-first Binance styling; yellow is reserved for accent states instead of broad button fills.
- Agent lead detail transaction history is read-only. Transaction creation/removal is restricted to Super Admin transaction management.
- Team Leader impersonation into Agent pages preserves a return path and shows a back-to-team action from both the agent list and lead detail screens.
- Settings was rebuilt with dedicated Binance-style cards, grid-based fields, separate color controls, aligned action buttons, and no overlapping button/input layouts.
- A stronger shared CRM/client modal and form styling layer now enforces compact grey-first modal surfaces, inputs, footers, and button rows.

### Staff Passwords
- Stored in `localStorage` under key `chainiq_staff_passwords`
- Passwords set via Super Admin override the default password from `initialData`

## Development

```bash
bash start.sh   # starts PHP on port 8000 + React on port 5000
```

Or start separately:
```bash
php -S 127.0.0.1:8000 -t backend backend/api.php &
cd chain-iq-frontend && npm start
```

## Production / Deployment

Build the frontend and serve with Express:

```bash
npm run build   # builds frontend
npm start       # starts Express server on port 5000
```

The Express production server starts the PHP backend on `127.0.0.1:8000` and proxies `/api.php/*` internally, keeping API access server-side while serving the React build from port 5000.
