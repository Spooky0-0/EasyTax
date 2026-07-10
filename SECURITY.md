# Security Policy: EasyTax SA

EasyTax SA handles highly sensitive financial data (SA ID numbers, employment income, medical certificates, bank transactions). We maintain a client-side first security design to ensure absolute POPIA compliance and protect taxpayer privacy.

## 1. Security Architecture

### 🔑 Client-Side Sovereignty
*   All documents dropped into the dropzones are encrypted directly in the user's browser using AES-256-GCM symmetric keys.
*   Decryption occurs in the browser context. Plain documents are never stored or transmitted to server registries unencrypted.
*   Local data stored in `localStorage` is scoped to the client session.

### 🛡️ POPIA Compliance
We comply fully with the South African Protection of Personal Information Act (POPIA):
1.  **Accountability**: Financial logs are hashed via SHA-256 to allow verified auditing without exposing plaintext details.
2.  **Processing Limitation**: No personal identity parameters are sent to external third parties.
3.  **Security Safeguards**: Standard practitioner digital signatures and biometric unlock guards block unauthorized physical access to the local cache.

---

## 2. Reporting a Vulnerability

We welcome security audits and bug disclosures to keep taxpayer profiles safe.

*   Please **do not** open public GitHub issues for security vulnerabilities.
*   Submit detailed vulnerability reports directly to our secure email: `security@easytax.co.za`.
*   Include step-by-step reproduction guidelines, client payloads, and any browser console/telemetry logs.
*   We aim to respond to all security inquiries within 24 hours and patch high-severity concerns within 72 hours.
