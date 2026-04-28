Title: GoalSync — Landing UX: revised flow and states

Summary
-------
This document describes the updated user flow and screens for the GoalSync "landing" experience (panel shown in Jira issue). It defines loading, error, empty and success UI states, edge cases, and engineering handoff notes.

1. User flow (revised)
- Entry point: user opens an issue with GoalSync panel.
- Panel loads remote data via resolver `fetchGoalData`.
- While awaiting response: show Loading state with a friendly message and accessible `aria-busy`.
- On success: show Goal details (name, progress, labels, ML status).
- On empty (no goal configured): show Empty state with actionable instructions to configure goal.
- On error: show Error state with retry and contact instructions.

2. UI states
- Loading
  - Message: "Loading goal information…"
  - Accessibility: `aria-busy="true"`, `aria-live="polite"`.
  - Visual: minimal placeholder text; keep panels compact for fast perceived performance.

- Error
  - Message: context-specific (e.g. "Failed to load goal data.")
  - Actions: `Retry` button which triggers resolver call again.
  - Visual: use subtle red text and icon in full product; in the panel we use color `#b00020`.

- Empty
  - Message: "No goal found"
  - Copy: explain how to add a goal in the issue fields and list next steps.

- Success
  - Show `Goal: <name>`, `Progress: <value or N/A>`, `Labels`, and optional `ML Status` if returned.

3. Edge cases & notes
- Partial data: If `progress` missing, show `N/A` and a tooltip suggesting required field type.
- Labels not present: show "No labels available".
- ML prediction missing: omit ML Status row.
- Resolver failure / 500: show Error state. Include logs in backend.
- Network flakiness: Retry available; debounced retries recommended on engineering side to avoid rate limits.

4. Acceptance criteria mapping
- Revised UX flow documented: this doc.
- UI states specified: Loading, Error, Empty, Success above.
- Engineering handoff notes: see next section.

5. Engineering handoff
- API surface: resolver `fetchGoalData` should return: `{ goalName?: string, progress?: string, labels?: string[], mlPrediction?: string }`.
- Data conventions: `progress` should be a string with percent (e.g. "42%") if present; otherwise omit or return null.
- Error handling: return non-2xx or throw to let UI show error state.
- Telemetry: instrument load, success, empty, and error events with issue key and elapsed time.

6. Small visual spec for implementation
- Loading text: 14px regular
- Headings: 16px bold
- Error color: `#b00020`

7. Tests to add
- Component tests for each UI state (loading, error, empty, success).
- Integration test mocking resolver responses.

Revision: 2026-04-28
