# Architecture

## Overview
The Paediatric MCI Simulation Manager is built as a single-page workflow in Next.js using the App Router. The application is intentionally lightweight for the MVP, with no external database or authentication required.

## Technology Stack

| Layer          | Choice                          |
|----------------|---------------------------------|
| Framework      | Next.js 14+ (App Router)        |
| Language       | TypeScript                      |
| Styling        | Tailwind CSS                    |
| State          | React hooks + local browser storage |
| Deployment     | Vercel                          |
| Data storage   | Browser localStorage (MVP)      |
| Authentication | None (MVP)                      |

## Recommended Folder Structure

```
/
├── app/
│   ├── layout.tsx
│   ├── page.tsx
│   ├── globals.css
│   ├── api/                  # future server routes
│   └── components/           # page-level UI components
├── components/               # reusable UI components
├── lib/                      # utilities, helpers, validation logic
├── data/                     # static casualty definitions and presets
├── hooks/                    # custom hooks for form state and storage
├── types/                    # shared TypeScript types
├── public/                   # images, icons, static assets
├── styles/                   # Tailwind config, global CSS
├── .env.example
├── README.md
├── ARCHITECTURE.md
├── FEATURE_SPEC.md
├── PROJECT_BRIEF.md
├── TODO.md
└── CHANGELOG.md
```

## Data Flow
1. Instructor enters simulation metadata and participant details.
2. Wave selection and casualty avatar choices are made in the matrix.
3. Form validation checks required inputs and selection rules.
4. The completed scenario is saved to browser storage and displayed in a summary.
5. The summary is prepared for print or basic export.

## State Management
- Local component state manages current form values.
- Shared state is handled with custom hooks where needed.
- Browser localStorage persists configuration drafts in the MVP.
- No external state library is required for this phase.

## Integration Points
- Future API routes for server-side scenario generation or storage.
- Future third-party service integrations such as PDF generation or AI services.
- Vercel deployment for hosting.

## Security and Environment
- `.env.local` is ignored by Git and used for local secrets only.
- `.env.example` contains placeholder values for required environment variables.
- The MVP avoids client-side exposure of any secrets.

## Future Architecture
- Add `app/api/` routes when external services are required.
- Introduce a backend or database if saved scenarios must be shared between users.
- Add authentication for instructor accounts only once the workflow is stable.
- Add structured API contracts for casualty data, scenario export, and reporting.

