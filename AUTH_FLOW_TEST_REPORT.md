# Auth Flow Test Report

Date: 2026-04-25

## Scope

Validated the signup/login auth form behavior around password handling, password validation, and API-side signup enforcement.

## Bugs Found And Fixed

| ID | Area | Bug | Fix | Status |
| --- | --- | --- | --- | --- |
| AUTH-001 | Signup/Login mode switch | Password typed in signup remained prefilled after switching to login. | Added `switchMode()` root handler that clears `password` and `confirmPassword` whenever auth mode changes. | Fixed |
| AUTH-002 | Signup confirm password | Confirm-password placeholder was not user-friendly. | Changed placeholder to `confirm your password`. | Fixed |
| AUTH-003 | Signup validation | Signup had weak frontend/backend password checks. | Frontend and backend now require 8+ characters, uppercase, lowercase, number, and special character. | Fixed |
| AUTH-004 | Signup validation | Signup allowed submitting mismatched password confirmation from the UI path. | Signup blocks before API call when confirmation does not match. | Fixed |

## Test Cases

| Test Case | Type | Expected Result | Actual Result | Status |
| --- | --- | --- | --- | --- |
| TC-001 Confirm password field exists | Regression | Signup page contains `confirmPassword` field. | Field exists. | Pass |
| TC-002 Confirm password placeholder | Regression | Placeholder is `confirm your password`. | Placeholder matches exactly. | Pass |
| TC-003 Mode switch root handler | Regression | Signup/login tab clicks use a single auth-mode handler. | Tabs call `switchMode(m)`. | Pass |
| TC-004 Password state isolation | Regression | Switching modes clears password and confirm-password only. | `setPassword("")` and `setConfirmPassword("")` are called; email is preserved. | Pass |
| TC-005 Frontend strong-password validation | Regression | UI requires length, uppercase, lowercase, number, and special character. | All checks are present. | Pass |
| TC-006 Frontend mismatch validation | Regression | Signup blocks mismatched confirmation before calling API. | Mismatch guard is present before `signup(...)`. | Pass |
| TC-007 Backend strong-password validation | Regression | API enforces the same strong-password policy. | Backend `validatePassword()` enforces all required checks. | Pass |
| TC-008 Backend syntax | Static | `backend/endpoints.js` parses successfully. | `node --check backend/endpoints.js` passed. | Pass |
| TC-009 Production build | Integration | Vite client and SSR builds complete. | `npm run build` passed. | Pass |
| TC-010 Focused lint | Static | Touched auth files have no ESLint errors. | `npx eslint src/routes/auth.tsx backend/endpoints.js tests/auth-flow-regression.test.mjs` passed. | Pass |
| TC-011 Live auth route availability | Smoke | `http://localhost:8080/auth` serves successfully. | HTTP 200 observed before final verification. | Pass |

## Commands Run

```powershell
node tests/auth-flow-regression.test.mjs
node --check backend/endpoints.js
npm run build
npx eslint src/routes/auth.tsx backend/endpoints.js tests/auth-flow-regression.test.mjs
Invoke-WebRequest -Uri 'http://localhost:8080/auth' -UseBasicParsing -TimeoutSec 3
```

## Notes

- Browser automation was not run because `agent-browser`, Playwright, and React Testing Library are not installed in this workspace.
- Whole-repo `npm run lint` currently fails due existing Prettier and hook warnings across unrelated files. Focused lint on the files touched in this auth change passes.
- Backend validation changes require restarting the backend server before API-side password enforcement is active.

## Final Verdict

The reported password-prefill bug is fixed at the auth-mode state root. Signup password validation is enforced on both frontend and backend, confirm-password is required for signup, and the touched files pass focused regression, syntax, lint, and production build checks.
