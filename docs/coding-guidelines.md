# Coding Guidelines

This document describes the coding style and quality principles for the TODO app project. The goal is to keep code readable, maintainable, and consistent across both frontend and backend packages.

## Coding Style and Formatting

Code should be formatted consistently across the repository and aligned with project tooling so contributors do not spend review time on style-only differences. Favor clear, descriptive names for variables, functions, and files, and keep units of code focused on a single responsibility. When logic grows complex, prefer guard clauses and early returns over deep nesting. Keep files small enough to be understandable at a glance, and split modules when responsibilities begin to diverge.

## Import Organization and Module Boundaries

Imports should be organized in a predictable order: external libraries first, then internal modules, then relative modules, and finally styles or assets. Keep import sections clean by removing unused imports and avoiding circular dependencies. Shared utilities should generally favor named exports to improve discoverability and reduce accidental renames. Maintain clear module boundaries so UI concerns stay in frontend code, while request handling and business logic remain in backend services.

## Linting and Static Quality Gates

ESLint is the baseline quality gate for this project and should pass before code is merged. Lint warnings should be treated as fix-now issues unless there is a documented reason to defer. Rule exceptions should be rare and explicit; avoid disabling rules inline without a clear justification. CI and local checks should be used to prevent regressions and keep code quality standards consistent across contributors.

## DRY and Reuse Principles

Apply the DRY principle with judgment. Repeated patterns should be extracted into shared helpers, hooks, or utilities when duplication is real and stable, but avoid premature abstraction during early implementation. Prefer simple, intention-revealing abstractions and centralize shared constants, configuration values, and validation rules so behavior stays consistent across the codebase.

## Readability, Maintainability, and Comments

Prioritize readability over cleverness or micro-optimizations. Write code that is easy to test and reason about. Comments should explain why a decision was made, not restate what code already expresses clearly. Keep public APIs and component props explicit and minimal, and remove dead code or stale TODO comments when touching related areas.

## Error Handling and Reliability

Handle errors explicitly at system boundaries, including API handlers, asynchronous flows, and user-triggered actions. Use meaningful, actionable messages for developers while keeping user-facing messages clear and safe. Avoid silent failures and log enough context for debugging without exposing sensitive information. Validate inputs at boundaries and prefer predictable control flow over exception-heavy logic.

## Testing Expectations

Code changes are not complete until corresponding tests are added or updated and passing. Unit tests should cover core business logic and edge cases, integration tests should validate important backend contracts, and end-to-end coverage should focus on critical user journeys. Keep tests deterministic, isolated, and maintainable, and treat flaky tests as defects to fix immediately.

## Frontend Quality Practices

Frontend code should keep presentation concerns in components and move complex stateful or reusable logic into hooks or utilities. Accessibility should be a default requirement, including semantic markup, keyboard support, and clear interaction states. Avoid unnecessary prop drilling by using composition or state patterns intentionally. Keep styling aligned with project UI guidelines and shared theme tokens.

## Backend Quality Practices

Backend route handlers should stay thin, with core business logic implemented in service-layer modules. Request inputs must be validated and sanitized before processing. API responses should use consistent shapes and appropriate HTTP status codes. Keep data access concerns separated from transport logic, and include structured logging and error context to support observability.

## Change Scope and Code Review Discipline

Keep changes focused and scoped to a clear purpose to simplify review and reduce risk. Document non-obvious technical decisions in pull request descriptions or related docs. When behavior or conventions change, update documentation in the same change set. During review, prioritize clarity, correctness, testability, and maintainability, and leave code better than it was found.
