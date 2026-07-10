# Contributing to EasyTax SA

Thank you for contributing to EasyTax SA! To maintain high code quality, security standards, and POPIA compliance, please adhere to the guidelines outlined below.

## 1. Development Principles
*   **Security First**: EasyTax SA is a client-side secured application. No taxpayer financial documents or plain values should be uploaded to unencrypted databases. Encryption (AES-256-GCM) must run client-side.
*   **Aesthetic Quality**: Every UI change must conform to our HSL design system. Avoid raw, generic styles. Leverage smooth micro-interactions, responsive flex layouts, and high-contrast properties.
*   **SST (Single Source of Truth)**: React components must derive states from the centralized family member state (`familyMembers` in `App.jsx`) and local storage workspace progress (`satax_wizard_progress_X`). Avoid scattered states.

## 2. Code Style & Standards
*   Use React 19 standard functional hooks.
*   Follow clean code standards: descriptive variables, comments explaining tax source codes, and boundary validation checkers.
*   Write Zod schemas in `src/utils/validation.js` for any new forms or data formats.

## 3. Contribution Workflow
1.  **Fork & Branch**: Create a feature branch matching your upgrade: `git checkout -b feature/your-feature-name`.
2.  **Code & Validate**: Write clear, document-supported modifications.
3.  **Run Tests**: Ensure all tests pass using the Vitest command:
    ```bash
    npm run test
    ```
4.  **Verify Production Build**: Run Vite production builder to ensure clean assets:
    ```bash
    npm run build
    ```
5.  **Commit**: Commit changes with clear, structured messages. Explain the tax code or logic affected (e.g. `feat: implement SBC Section 12E brackets`).
6.  **Pull Request**: Submit PRs to the main branch. All PRs require review from a SAICA-accredited tax practitioner and lead architect.
