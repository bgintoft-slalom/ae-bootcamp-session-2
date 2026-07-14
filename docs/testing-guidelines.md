# Testing Guidelines

This document defines the core testing principles for the TODO app.

## 1. Test Strategy and Scope

- Use a testing pyramid approach.
- Unit tests cover isolated logic and components.
- Integration tests cover backend API behavior over HTTP.
- End-to-end (E2E) tests cover critical user journeys only.
- Every new feature or bug fix must include appropriate tests at the right layer.

## 2. Unit Tests

- Framework: Jest.
- Purpose: test individual functions and React components in isolation.
- Naming: use `*.test.js` or `*.test.ts`.
- Backend location: `packages/backend/__tests__/`.
- Frontend location: `packages/frontend/src/__tests__/`.
- File naming should match the target module or component when possible (for example, `app.test.js` for `app.js`).

## 3. Integration Tests (Backend API)

- Frameworks: Jest + Supertest.
- Purpose: test backend API endpoints using real HTTP requests against the app.
- Location: `packages/backend/__tests__/integration/`.
- Naming: use `*.test.js` or `*.test.ts`.
- Use descriptive names by domain or endpoint (for example, `todos-api.test.js`).

## 4. End-to-End (E2E) Tests

- Framework: Playwright (required).
- Purpose: validate complete UI workflows through browser automation.
- Location: `tests/e2e/`.
- Naming: use `*.spec.js` or `*.spec.ts`.
- Use user-journey-based file names (for example, `todo-workflow.spec.js`).
- Use one browser only for this project.
- Standard project browser: Chromium.
- Use the Page Object Model (POM) pattern for maintainability.
- Limit E2E coverage to 5 to 8 critical user journeys focused on happy paths and key edge cases.

## 5. Test Reliability and Isolation

- All tests must be independent and order-agnostic.
- Each test must create and clean up its own data.
- Setup and teardown hooks are required to ensure repeatable runs locally and in CI.
- Tests must be deterministic; avoid randomness unless explicitly controlled with mocks or fixtures.

## 6. Port and Environment Configuration

- Use environment variables with sensible defaults for all runtime ports.
- Backend standard: `const PORT = process.env.PORT || 3030;`.
- Frontend default remains port 3000 and can be overridden via `PORT`.
- Test code and CI workflows must not hardcode ports; use environment-driven configuration.

## 7. Maintainability and Quality Standards

- Prefer clear test names that describe behavior, not implementation details.
- Keep each test focused on one behavior.
- Avoid duplication by reusing shared test utilities and fixtures.
- Update or remove stale tests when behavior changes.
- A change is not complete until related tests are added or updated and passing.
