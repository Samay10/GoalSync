# PROD-EPIC-196259: Dashboard Weekly Report Stability

## Approved Scope

Improve dashboard weekly report access for enterprise users by preventing panel crashes, reducing resolver work on the critical load path, and documenting release readiness.

Approved by: pm@company.com

## Success Metrics

- Dashboard weekly report access returns a usable panel instead of crashing when Jira fields are missing or malformed.
- Resolver response avoids blocking on external ML subprocess execution during dashboard load.
- Dashboard weekly report smoke tests cover happy path, missing fields, Jira API errors, and slow response behavior.
- Post-release monitoring checks resolver errors and customer reports for weekly report access regressions.

## Linked Stories

- Design: PROD-DESIGN-196259 - Review dashboard empty, unavailable, and loading states for weekly report access.
- Backend: PROD-BE-196259 - Harden Jira field normalization and remove slow blocking work from weekly report resolver path.
- Frontend: PROD-FE-196259 - Add defensive dashboard rendering for partial weekly report data.
- QA: PROD-QA-196259 - Validate weekly report dashboard stability, load behavior, and fallback states.

## Implementation Notes

- Backend now normalizes missing issue context, Jira fields, labels, and progress before responding.
- Backend uses an in-process deterministic risk heuristic so dashboard load does not depend on Python package startup or subprocess I/O.
- Frontend normalizes resolver responses before rendering and ignores late async updates after unmount.
