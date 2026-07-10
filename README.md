# EasyTax SA - Automated ITR12 Tax Advisor & Optimization Engine

EasyTax SA is a premium, client-side-secured South African tax filing, audit compliance, and optimization web application built for the **2025/2026 and 2026/2027 tax years**. It replaces legacy questionnaire interfaces with an advanced **"Document-First"** tax-filing workflow.

---

## 🚀 Key Features

*   **Document-First Smart Upload Hub**: Drag-and-drop official SARS tax certificates (IRP5, IT3b, Medical Aid, RA, Two-Pot, Travel Logs, Plain Text) with animated scanning and client-side encryption simulation.
*   **Human-in-the-Loop OCR Verification**: Interactive verification overlay (`OcrVerificationOverlay`) displaying recognized fields directly on the uploaded documents before they enter calculation states.
*   **Heuristic CSV Reconciler**: Bank statement CSV sniffer and mapping wizard mapping Date, Description, and Amount columns with Split Debit/Credit auto-detection and custom transaction category matching.
*   **Provisional & SME Tax Center (`SmeProvisionalCenter.jsx`)**:
    *   **Provisional Tax Planner (IRP6)**: Estimates August & February provisional payments. Warns users of Section 89quat underestimation penalties if estimates differ by >20% on incomes > R1 million.
    *   **SBC Tax Optimizer (Section 12E)**: Compiles and compares Sole Proprietor (Individual PIT) tax brackets against Small Business Corporation (SBC) scaling rates, highlighting ZAR tax savings.
    *   **Micro-SME Turnover Tax Advisor**: Evaluates micro-business turnover limits (Max R1m) and suggests Turnover Tax setups over SBC structures.
*   **SAICA BEL300 Compliant Math Engine**:
    *   Unified dynamic parameters for multi-year assessment (Y2026 and Y2027).
    *   Section 20 & 20A Assessed Losses & suspect trade ring-fencing checks.
    *   Seventh Schedule fringe benefits (company cars, right of use, accommodation) with VAT adjustments.
    *   Section 8(1)(c) deemed subsistence allowances.
    *   Section 11F Retirement Annuity cap check (preventing capital gains offsets).
    *   Section 6A & 6B medical scheme credits.
    *   Two-Pot savings component withdrawal marginal tax computations.
*   **POPIA-Ready Audit Center**:
    *   **Integrity Verification Engine**: Cross-references uploaded certificates (IT3b interest, Net IRP5 salary, Medical contributions) against transaction aggregates from reconciled CSV ledgers to flag discrepancies.
    *   **Digital Audit Evidence Pack**: Compiles and downloads a POPIA-compliant manifest (`AuditEvidencePack_PR-0009352.zip`) indexing all certificates, transaction mappings, and secure SHA-256 hashes.
    *   **ASCII Working Papers**: Monospace statutory working papers exportable directly via native browser print layouts.

---

## 📂 Codebase File Structure

```
satax-wizard/
├── src/
│   ├── main.jsx                 # Application entry point
│   ├── App.jsx                  # Main router, session manager, and family member state
│   ├── App.css / index.css      # Dark-mode styling configurations & HSL design system
│   │
│   ├── components/              # UI Component Modules
│   │   ├── Dashboard.jsx        # Smart dropzone, reactive tax funnel, and compliance widgets
│   │   ├── SmeProvisionalCenter # Provisional IRP6 & SBC progressive tax optimizers
│   │   ├── DaphneCopilot.jsx    # Interactive AI co-pilot and advice center
│   │   ├── ConversationalWizard # 4-step basic profile setups
│   │   ├── BulkReconciliation   # CSV auto-mapping and transaction category matching
│   │   ├── AutomatedBookkeeper  # Dynamic Profit & Loss and double-entry balance sheets
│   │   ├── OcrVerificationOverlay # Human-in-the-loop OCR verification displays
│   │   ├── SecureVault.jsx      # Encrypted document inventory and hash ledger
│   │   ├── SarsLinker.jsx       # eFiling credentials bridge simulator
│   │   ├── AdminPanel.jsx       # SARS Practitioner tools and practitioners log
│   │   ├── Calculators.jsx      # Standalone calculators (subsistence, wear & tear, travel)
│   │   └── AuthGate.jsx / SubscriptionTiers.jsx / ProfileAccount.jsx
│   │
│   └── utils/                   # Business Logic & Core Mathematical Modules
│       ├── taxCalculator.js     # Master ITR12 Orchestrator (PIT, RA, Medical, CGT, SBC, Two-Pot)
│       ├── taxConstants.js      # Statutory parameter dictionary for Y2026 and Y2027
│       ├── auditPackService.js  # Raw ASCII working papers compiler & PDF print tab generator
│       ├── validation.js        # Luhn algorithm SA ID and Zod CSV row sanitizers
│       └── supabaseClient.js    # Authentication and cloud storage adapter
```

---

## 🔄 State & Core Calculation Flow

```
   [File Upload / CSV Drop]
              │
              ▼
   [Client-Side AES & SHA-256 Hash]
              │
              ▼
   [OcrVerificationOverlay]
              │
    (Manually Verified)
              │
              ▼
   [localStorage: satax_wizard_progress_X] <─── [CSV Reconciled profit/loss]
              │
      (Single Source of Truth)
              │
              ▼
   [useMemo: compile inputs]
              │
              ▼
   [calculateITR12Tax Orchestrator] ───► [Save Audit Log to cache]
              │
              ├─────────────────────────┐
              ▼                         ▼
   [Reactive Tax Funnel Sidebar]     [ASCII Working Paper / Audit Pack PDF]
```

---

## 🔒 Advanced Platform Upgrades & Security Features

This build incorporates several security, automation, and diagnostic features to optimize the taxpayer filing lifecycle:

1.  **Fast Audit Mode**
    *   A dashboard header checkbox that bypasses mock AES encryption and OCR progress bar sequences (reduces delays to `50ms`), enabling instant bulk document loading for tax practitioners.
2.  **Rolling Session Rollback Journal**
    *   Tracks and stores the last 5 progress state iterations in local memory. If a bad file is uploaded or calculations get misaligned, users can restore previous assessments instantly using the "Restore State" dropdown.
3.  **Individual vs Corporate SME Profiling**
    *   Allows switching active taxpayer profiles between "Individual Filer" and "Corporate SME Filer". Adjusts checklists dynamically (e.g. hides medical aid/RA for corporations and shows wear-and-tear / VAT / SBC items).
4.  **Animated SVG South Africa Hub Mapping**
    *   Inside the travel logbook routing planner, pick preset travel hubs (Sandton, Midrand, Pretoria, Cape Town, Durban, OR Tambo) and trace path vectors dynamically on a CSS-animated SVG map showing pings and route glows.
5.  **Biometric Vault Locking & Portability**
    *   Vault access is gated behind a premium simulated **Biometric Fingerprint Scanner** lock. Supports exporting password-encrypted `.easytax` backup binaries.
6.  **SARS Sync Connection Diagnostics**
    *   SARS eFiling gateway bridge features detailed diagnostic pings, security handshake trace reports, and OTP validation checkers.
7.  **Diagnostic Security Easter Eggs**
    *   Entering the Konami Code sequence (`ArrowUp`, `ArrowUp`, `ArrowDown`, `ArrowDown`, `ArrowLeft`, `ArrowRight`, `ArrowLeft`, `ArrowRight`, `b`, `a`) on the dashboard unlocks the **Daphne Security Shield** showing builds, digital signatures, and checksums.

---

## 🛠️ Dev Commands & Testing

To run the project locally, install dependencies and execute the development server commands:

```bash
# Install dependencies
npm install

# Run the local development server (Vite)
npm run dev

# Run Vitest test runner
npm run test

# Run tests once without watch mode
npm run test -- --run

# Compile a production build
npm run build
```

Please Note: Still In production, this is like my hobby.
