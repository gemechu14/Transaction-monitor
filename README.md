# Transaction Monitoring and Integration Hub (frontend)

The web app for Coop's integration team. It has two parts:

- **Monitoring**: transaction figures from the WSO2 API Gateway, by channel and by day.
- **Integration Hub**: the requests other teams and companies send, the API catalog, the project board, member workload and approvals.

All data comes from the backend ([transaction-monitoring-backend](../transaction-monitoring-backend)). This app has no API routes of its own.

## Pages

| Section | Page | What it shows |
| --- | --- | --- |
| Monitoring | Overview | Today's totals and the trend, by channel |
| | Channels | Each channel's figures and daily history |
| | Comparison | Two channels or two periods side by side |
| Integration | Requests | The queue, ranked by priority, with the request drawer (details, gates, files, history) |
| | Project board | Assigned work by stage: Design, In progress, Testing, Acceptance, Release, Done |
| | API catalog | Every API from request to retirement, with endpoints and Postman export |
| | Approvals | Members' changes to live APIs, waiting for the manager |
| Team | Members | Who is free or busy this fortnight, and each member's projects and APIs |
| | Settings | Branding, service levels, priority weights and channels |

Anomalies, Transactions, Reconciliation and Reports are hidden until their WSO2 APIs are ready (see `src/config/nav.ts`).

### Roles

- **Manager** (`ADMIN`): sees and changes everything; scores and assigns requests and approves changes.
- **Member** (`USER`): sees their own projects and APIs, and adds files, details and APIs to them.
- **Director** (`DIRECTOR`): reads everything and changes nothing.

## How a request moves

API requests go through: Triage, Design, Build, Test, UAT, Release, Closed. Access and support requests go through: Review, In work, Confirm, Closed.

This follows the team's Third-Party API Integration SOP:

1. Someone logs a request with a few fields. The integration details and files are added later on the request.
2. The manager scores it, sets the risk tier and size (5, 10 or 15 working days), and assigns an owner. They can't do this until the integration details are filled in.
3. Gates 2, 3 and 4 are checklists. The request can't move into Build, UAT or go-live until each gate's checks are ticked.

## Getting started

You need Node.js 20 or later, and the backend running (by default on port 3001).

```bash
npm install
cp .env.example .env    # then fill it in, see below
npm run dev -- -p 3002  # http://localhost:3002
```

### Environment

| Variable | What it is for |
| --- | --- |
| `AUTH_BACKEND_URL` | The backend's address, e.g. `http://localhost:3001`. Every `/api` call is proxied to it, so the browser sees one origin. |
| `NEXT_PUBLIC_AUTH_API_BASE_URL` | Only if the browser calls the backend directly, with CORS set up. Use this or `AUTH_BACKEND_URL`, not both. |
| `NEXT_PUBLIC_API_BASE_URL` | The WSO2 API Gateway base URL. |

## Scripts

| Command | Does |
| --- | --- |
| `npm run dev` | Starts the dev server |
| `npm run build` | Builds for production |
| `npm start` | Runs the production build |
| `npm run lint` | Runs ESLint |
| `npx tsc --noEmit` | Type-checks |

## Deploying

`scripts/deploy-test.sh deploy` builds the site on your machine and ships it to the test server over SSH; the server needs only Node.js. `rollback` goes back to the previous release and `status` shows what is live. Deploy the backend first with its own script, which also looks after the database.

The production settings are built into the site, so they come from `PROD_*` lines in your `.env` (e.g. `PROD_AUTH_BACKEND_URL`), used without the prefix; your local lines are never used in the build. How to reach the server is in `DEPLOY_*` lines. See `.env.example` and the top of the script.

## Code layout

```
src/
  app/(dashboard)/   one folder per page
  components/        one folder per area (integration, team, settings, ...), plus shared, data-table and ui (shadcn on Base UI)
  config/            labels, colours, stages and the sidebar
  hooks/             TanStack Query hooks, one per resource
  lib/api/           fetch calls to the backend, and readable error messages
  lib/validation/    zod schemas for every form
  types/             shapes of the backend's responses
```

## Conventions

- **Validation**: every form checks its input with a zod schema in `src/lib/validation`. The rules match the backend's.
- **Dates**: Gregorian calendar, shown in Addis Ababa time (`Africa/Addis_Ababa`).
- **Numbers**: cards show full numbers, not 1.2K.
- **Tables**: use the shared `DataTable` (`src/components/data-table`) for search, filters and sorting.
- **Errors**: a failed load shows `QueryErrorAlert` in place of the page's content, never next to it.

Built with Next.js 16, React 19, TanStack Query, Tailwind CSS 4, shadcn/ui (Base UI) and zod 4.
