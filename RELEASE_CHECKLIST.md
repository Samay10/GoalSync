Release Checklist for PROD-EPIC-825049
- [ ] Link design/backend/frontend/QA stories to the epic
- [ ] Create PR from `feat/prod-epic-825049-fix-blank-issue-panel-caused-by-bad-reso` into `main`
- [ ] Run `npm ci` and `npm run build` in CI; ensure successful artifact
- [ ] Deploy to Forge staging (or run `forge tunnel` + smoke test)
- [ ] QA: verify issue panel loads for several Jira issues (happy path, missing fields, API errors)
- [ ] Add release notes and update CHANGELOG
- [ ] Monitor rollout for errors and user reports

