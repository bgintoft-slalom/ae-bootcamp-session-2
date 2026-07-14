# UI Guidelines

This document defines the core UI guidelines for the TODO app.

## 1. Component System

- Use Material UI (MUI) components for all core controls (buttons, inputs, dialogs, menus, chips, snackbar).
- Avoid custom components when an equivalent MUI component exists.
- Keep spacing and layout on an 8px grid.

## 2. Color and Theme

- Use a single light theme as default with clear semantic colors.
- Primary: action and navigation.
- Success: completed tasks.
- Warning: due soon.
- Error: overdue.
- Keep text/background contrast at WCAG AA minimum (4.5:1 for normal text).

## 3. Typography

- Use one consistent type scale (for example: page title, section title, body, caption).
- Limit font weights to reduce visual noise.
- Ensure readable line height and minimum body size of 14px.

## 4. Buttons and Actions

- Primary button style is filled and reserved for the main action in a view.
- Secondary actions use outlined or text buttons.
- Destructive actions (delete) must use error styling and confirmation dialog.

## 5. Task List Behavior

- Each task row should clearly show title, status, due date, and quick actions (edit/complete/delete).
- Sorting controls must be visible and explicit (for example: Due Date, Created Date, Priority).
- Default sort should be documented and consistent across sessions.

## 6. Forms and Validation

- Due date input must use a date picker with keyboard support.
- Inline validation messages should be shown near invalid fields.
- Disable submit only when required fields are invalid; always explain why.

## 7. Accessibility

- Full keyboard navigation for all interactive elements.
- Visible focus indicators on all focusable components.
- All icon-only buttons require accessible labels.
- Support screen readers with semantic landmarks and proper ARIA attributes.
- Do not rely on color alone to convey status (add icon/text labels).

## 8. Responsive Design

- Mobile-first layout with breakpoints for small, medium, and large screens.
- On small screens, actions may collapse into a menu but remain reachable in one tap.
- Minimum touch target size: 44x44px.

## 9. Feedback and States

- Show loading states (skeleton or progress indicator) for async actions.
- Show success/error feedback with snackbar alerts.
- Define empty state and no-results state with clear next action.

## 10. Consistency and Quality

- Reuse design tokens (colors, spacing, radius, shadows) from a centralized theme file.
- Keep icon style consistent across the app.
- Add UI tests for critical flows: create task, edit task, set due date, sort tasks.
