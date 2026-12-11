---
name: app-loading-reliability
description: "Diagnose and fix an app that fails, hangs, or feels unreliable while loading. Use for Next.js startup, blank screens, auth redirects, Firebase initialization, loading states, and production build or runtime failures in this repository."
argument-hint: "Describe the loading failure, when it happens, and any error message"
---

# App Loading Reliability

Make the reported app-loading path reliable by identifying and correcting its root cause. Do not promise that failures can never happen; report the tested paths and any remaining environment or deployment risks.

## Procedure

1. Establish the expected behavior and reproduction conditions. Capture the route, whether the failure occurs on a cold load or refresh, signed-in or signed-out state, browser/device, and the exact visible or console error. If the symptom is underspecified, ask one focused question while continuing with available evidence.
2. Read the project instructions and identify the owning path: package scripts, Next.js route/layout, client/server boundary, loading and error UI, providers, Firebase initialization/auth listeners, and required public environment-variable names. Never print or request secret values; verify only whether required keys are configured.
3. Reproduce with the narrowest useful check. In this repository, use `npm run typecheck` and `npm run build` for static/build failures; use `npm run dev` for browser behavior (the configured dev port is 9002). Inspect the browser console and failed network requests when browser tooling is available. Keep build failures distinct from runtime, auth, and network failures.
4. Trace the concrete loading sequence from route entry through provider initialization, auth resolution, and navigation. Check for thrown initialization errors, unresolved loading state, redirect loops, hydration issues, unavailable assets, and missing configuration. Form a testable root-cause hypothesis before editing.
5. Make the smallest root-cause fix. Keep loading, success, and failure states distinct; avoid indefinite spinners when an error or retry path is appropriate. Preserve existing project conventions and public APIs. Respect explicit source comments and repository instructions, including the warning not to modify `initializeFirebase` unless evidence establishes that this constraint must be revisited.
6. Run a focused check immediately after the edit, then verify the relevant full path: direct route load and refresh, signed-out and signed-in behavior when applicable, and relevant error handling. Run typecheck and production build if available. Do not claim browser verification if no browser check was performed.
7. Summarize the root cause, files changed, checks and outcomes, and remaining limitations such as unavailable credentials, external Firebase/network dependencies, or untested deployment configuration.

## Completion Criteria

- The original failure is reproduced or its cause is supported by concrete code or diagnostic evidence.
- The corrected route reaches its expected destination or presents a useful recoverable error instead of hanging or crashing.
- Relevant build/type checks pass, and the user is told plainly about any check that could not be run.
- No credentials or environment-variable values are exposed; unrelated code stays untouched.
