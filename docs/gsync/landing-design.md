# GSYNC Design: Landing UX changes (GSYNC-DESIGN-460218)

Status: Draft
Related: GSYNC-EPIC-460218

Summary
- Goal: Reduce customer pain around 'landing' and improve measurable outcomes for the affected segment.
- Deliverables in this doc: revised user flow, updated screens/state descriptions, edge cases and empty/error states, and engineering handoff notes.

Revised user flow
1. Entry
   - User opens the GoalSync panel from the host app (Jira panel).
   - Panel loads minimal shell immediately and shows a loading state for goal data.
2. Data load
   - If the goal loads successfully, show primary goal information (name, progress, labels).
   - If the goal has no labels or content, show an empty state with a clear call-to-action (CTA) and guidance.
3. Error
   - If the backend fails, show an inline error with the error message and a Retry button.
4. Interaction
   - From the panel, user can click items to open details in the host app (Engineering note: add links/events).

Primary screens / states
- Loading
  - Visible immediately when the panel mounts.
  - Copy: "Loading goal information…"
  - Accessibility: `aria-live="polite"` so screen readers announce progress.
- Success (normal)
  - Shows: Goal name (title), Progress (percentage or progress bar), Labels (list)
  - If labels empty: show "No labels available for this goal." with muted styling and guidance to add labels in the host app.
- Empty (no goal data)
  - If the backend returns no goal or goal is null: show a friendly empty screen with two CTAs: "Refresh" and "Open in Jira".
- Error
  - Show inline alert color (red) with the message and a `Retry` button.
  - Include a simple technical hint if available (e.g., "Timeout connecting to backend").

Edge cases
- Partial data (missing progress): show N/A for missing fields and surface an inline hint that data is incomplete.
- Large label lists: limit visible labels to 10, show "+N more" with an affordance to view all.
- Slow networks: if load takes longer than 3s, show a skeleton or spinner; for now we show concise copy.
- Authorization error (401/403): show specific message "Access denied — reconnect your account" and CTA to re-authenticate.
- Rate limiting / 429: show message "Rate limit exceeded — retry in a few seconds" and disable Retry for 10s.

Accessibility
- Use `aria-live` regions for loading and error messages.
- All interactive controls must be keyboard-focusable.
- Colors: ensure error color has sufficient contrast.

Engineering handoff
- Files changed: `src/components/GoalSyncApp.jsx` implements the UI states (loading, success, error, idle).
- API contract expectations:
  - Endpoint name: `fetchGoalData` (invoked via `@forge/bridge` `invoke` in the panel).
  - Expected response shape:
    ```json
    {
      "goalName": "string",
      "progress": "string", // e.g. "42%" or a numeric value
      "labels": ["label1", "label2"]
    }
    ```
  - Error handling: return standard HTTP-like errors via the resolver so the UI can show messages.
- Recommended backend behavior:
  - Return `null` or `404` when there is no linked goal; UI should treat this as empty state.
  - Return structured error details for auth failures (401) and rate limit (429).
- Engineering notes:
  - Add a link/bridge event when clicking a label or goal title to open the full goal in Jira.
  - Consider adding pagination for labels if > 10.

Acceptance criteria checklist
- Revised UX flow is documented (this doc).
- UI states for loading/error/empty are specified (see "Primary screens / states").
- Engineering handoff notes attached (API contract + files changed).

Next actions
- Backend: ensure resolver `fetchGoalData` conforms to contract and surface auth and rate-limit errors.
- Design: review copy for tone and translations.
- QA: test loading, success with/without labels, error states, and auth scenarios.

