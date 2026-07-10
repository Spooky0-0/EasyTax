# Changelog - EasyTax SA

All notable changes to the EasyTax SA automated tax filing application are documented in this file.

---

## [1.2.0] - 2026-07-10
### Added
*   **Provisional & SME Tax Center (`SmeProvisionalCenter.jsx`)**:
    *   Provisional tax planner estimating August & February payments (IRP6).
    *   SBC corporate tax optimizer comparing Section 12E rates against individual tax scales.
    *   Micro-SME turnover tax vs. SBC structure advisor.
*   **Fast Audit Mode**: Bypasses mock AES encryption and OCR animation steps, reducing processing delays to `50ms` for power-user tax practitioners.
*   **Session Rollback Journal**: Saves a rolling log of the last 5 session cache states, enabling quick rollback via a dashboard dropdown.
*   **Filer Type Profiling**: Added individual vs corporate filer toggle, adapting return checklists dynamically.
*   **Logbook SVG Map**: Stylized CSS-animated vector map of South Africa plotting Sandton, Midrand, Pretoria, Cape Town, Durban, and OR Tambo hub connections.
*   **SARS Gateway Connection Diagnostics**: Real-time handshake latency logs inside the eFiling bridge overlay.
*   **High-Contrast Mode**: Integrated high-contrast light mode variables and CSS theme override checkbox.

---

## [1.1.0] - 2026-07-09
### Added
*   **Plain Text Document Parsing**: Integrated client-side `.txt` certificate reader extracting source codes (3601, 4102, 4005) via RegExp patterns.
*   **Daphne AI Tax Co-Pilot**: Context-aware Q&A advisor referencing active taxpayer calculations.
*   **Biometric Vault locks**: Gated document vault access with interactive fingerprint scanner modal.
*   **Profile Portability**: Added password-encrypted `.easytax` binary profile backups/restores.
*   **Konami Diagnostic Overlay**: Daphne Security Shield modal showing checksums and digital build signatures.

---

## [1.0.0] - 2026-07-08
### Added
*   **BEL300 Compliant Math Engine**: Core ITR12 tax calculators covering rebates, RA caps, medical aid credits, fringe benefits, and subsistence allowances.
*   **CSV Reconciler**: sniffs and maps bank statements to double-entry ledger templates.
*   **eFiling Linker**: Simulated SARS bridge accepting credentials and OTP.
*   **Secure Vault**: Client-side encrypted POPIA document inventory.
*   **Vitest Suite**: 29 unit tests covering PIT thresholds and residence tests.
