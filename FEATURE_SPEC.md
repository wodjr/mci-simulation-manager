# Feature Spec

## Overview
The Paediatric MCI Simulation Manager helps instructors set up paediatric mass casualty incident exercises. It guides users through simulation metadata, participant registration, role assignment, and casualty wave selection using a checkbox-based matrix.

## Core Features

### 1. Simulation Setup Form
- Description: Capture exercise date, name, venue, instructor details, and app version.
- User story: As an instructor, I want to enter simulation metadata quickly so that I can start configuring the exercise.
- Acceptance criteria:
  - The form accepts required simulation fields.
  - Instructor name and session details are visible on the summary.

### 2. Headset Participant Registration
- Description: Register participants for up to 8 headsets with ID, first name, last name, and role.
- User story: As a trainer, I want to assign roles to each headset so the team knows responsibilities.
- Acceptance criteria:
  - Each headset row supports ID, first name, last name, and role selection.
  - At least two headsets are required before a scenario can be saved.

### 3. Role Assignment
- Description: Select roles using checkbox groups for each headset row.
- User story: As an instructor, I want to assign roles such as doctor, nurse, or assessor so teams are clear.
- Acceptance criteria:
  - Roles are stored per participant.
  - The UI prevents or warns when required roles are missing.

### 4. Wave & Avatar Selection Matrix
- Description: Select casualty avatars across up to four waves from the casualty menu.
- User story: As a facilitator, I want to choose up to 6 avatars total and assign wave triggers.
- Acceptance criteria:
  - The matrix displays available avatars and wave rows.
  - Selection rules enforce a maximum of 6 avatars across all waves.
  - The chosen avatars appear in the summary.

### 5. Validation and Summary
- Description: Validate the form and display a summary of all settings before export.
- User story: As a user, I want to confirm my configuration before the simulation begins.
- Acceptance criteria:
  - Invalid or missing fields show clear error messages.
  - The summary page shows participants, roles, and selected casualties.

### 6. Export / Print-Friendly Output
- Description: Provide a print-friendly summary and basic export-ready view.
- User story: As a facilitator, I want a printable setup sheet for use during the exercise.
- Acceptance criteria:
  - The summary page is formatted for printing.
  - A copy-friendly layout is available even if file export is deferred.

## User Flows
1. Instructor opens the app and lands on the setup page.
2. Instructor enters simulation metadata.
3. Instructor registers headset participants and assigns roles.
4. Instructor selects casualty avatars for each wave.
5. App validates setup rules and shows any issues.
6. Instructor reviews the summary and prints or saves the configuration.

## UI Considerations
- Responsive form layout that works from tablet to desktop.
- Clear section headings and groupings for simulation info, participants, and waves.
- Accessible form controls with labels and focus state.
- Inline validation and user-friendly messages.
- Print-friendly summary page.

## Non-Functional Requirements
| Requirement     | Target                                          |
|-----------------|-------------------------------------------------|
| Mobile support  | Works correctly on 375px screens and larger     |
| Accessibility   | Labelled form controls and visible focus state  |
| Performance     | Initial page load under 3 seconds               |
| TypeScript      | No implicit any; types declared for shared data |
| Build           | `npm run build` passes without errors           |
| Deployment      | Vercel preview deploys successfully             |

## Deferred Features (Not in MVP)
- User authentication
- Remote database persistence
- Real-time collaboration
- AI scenario generation
- Full PDF export and signed reports
- Dark mode

