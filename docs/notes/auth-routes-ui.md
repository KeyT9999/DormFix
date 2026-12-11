# Auth routes and polished UI plan

## Goal

Replace the combined inline authentication panel with clear `/login` and `/register` pages, add client-side route structure, and give DormFix a more considered responsive interface without changing the existing API contract or maintenance-request behavior.

## Scope

1. Add React Router declarative routes for the request board, sign-in, and registration pages.
2. Build separate login and registration forms using the existing auth API and token storage.
3. Add a shared branded auth layout and a dashboard header with account actions.
4. Update the unauthenticated request form to link to the dedicated auth pages.
5. Refine design tokens and responsive styles for the auth and dashboard surfaces.

## Acceptance notes

- `/login` and `/register` load directly and link to each other.
- Successful authentication stores the existing bearer token and returns to the request board.
- Guest users can still view the request board; request creation remains gated by sign-in.
- Signed-in users can sign out from the dashboard header.
- Form labels, validation feedback, keyboard focus, and mobile layouts remain accessible.
- No backend or database behavior changes.
