# Paediatric MCI Simulation Manager

The Paediatric MCI Simulation Manager is a Next.js web app for preparing paediatric mass casualty incident training exercises. It replaces paper setup forms with a structured digital workflow, helping instructors assign headset participants, roles, and casualty avatars across simulation waves.

## Why this exists
Current MCI setup relies on paper forms and manual selection, which increases the risk of configuration errors and slows exercise preparation. This app provides a consistent, guided setup process that is easier to review and print.

## Stack
- Next.js (App Router)
- TypeScript
- Tailwind CSS
- Vercel

## Key Features
- Instructor and simulation metadata capture
- Headset participant registration for up to 8 users
- Role assignment per participant
- Wave-based casualty avatar matrix selection
- Validation and configuration summary
- Print-friendly setup review

## Getting Started

```bash
git clone <your-repo-url>
cd mci-simulation-manager
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000 in your browser.

## Available Scripts
- `npm run dev` — Start the development server
- `npm run build` — Build the production app
- `npm run start` — Run the production build locally
- `npm run lint` — Run ESLint checks
- `npx tsc --noEmit` — Run TypeScript type check

## Project Structure
Refer to `ARCHITECTURE.md` for a full folder structure and architecture overview.

## Environment Variables
Copy `.env.example` to `.env.local` and update any values as needed.

## Deployment
1. Push the repository to GitHub.
2. Import the project into Vercel.
3. Configure any environment variables in Vercel.
4. Deploy and verify the live URL.

## Documentation
- `PROJECT_BRIEF.md` — High-level project goals and scope
- `FEATURE_SPEC.md` — Feature descriptions and acceptance criteria
- `ARCHITECTURE.md` — Architecture and folder layout
- `TODO.md` — Development checklist and phases
- `CHANGELOG.md` — Release notes and planned versions

## License
MIT

