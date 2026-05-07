Release Checklist for PROD-EPIC-196259

- [x] Document approved scope and success metrics in `docs/PROD-EPIC-196259.md`
- [x] Link design, backend, frontend, and QA stories in `docs/PROD-EPIC-196259.md`
- [ ] Create PR from `feat/prod-epic-196259-fix-dashboard-crashes-and-slow-loads-dur` into `main`
- [ ] Run `npm ci` and `npm run build` in CI; ensure successful artifact
- [ ] Deploy to Forge staging or run `forge tunnel` and smoke test
- [ ] QA: verify dashboard weekly report access on happy path, missing fields, Jira API errors, and slow resolver responses
- [ ] Confirm dashboard no longer crashes when report fields or labels are absent
- [ ] Monitor dashboard weekly report load time and resolver errors after rollout
