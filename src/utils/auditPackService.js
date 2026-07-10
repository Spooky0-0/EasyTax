/**
 * EasyTax SA - SARS working paper compiler and audit pack exporter
 * Formats structured AuditLogObjects into professional ASCII-bordered audit trails.
 */

export function generateWorkingPaperText(auditLog) {
  if (!auditLog) return "No calculation audit logs available.";

  const {
    taxYear,
    taxpayerAge,
    timestamp,
    residency,
    grossIncome,
    cgt,
    deductions,
    taxableIncome,
    taxCalculation,
    medicalCredits,
    tfsaPenalty,
    finalPosition
  } = auditLog;

  const border = "================================================================================\n";
  const sectionSep = "--------------------------------------------------------------------------------\n";

  let out = "";
  out += border;
  out += "                      EASYTAX SA - STATUTORY TAX AUDIT PACK                      \n";
  out += `                       YEAR OF ASSESSMENT: ${taxYear}                      \n`;
  out += `                     Generated on: ${new Date(timestamp).toLocaleString()}                     \n`;
  out += border;
  out += "\n";

  out += "1. TAXPAYER METADATA & RESIDENCY\n";
  out += sectionSep;
  out += `Taxpayer Age: ${taxpayerAge} years old\n`;
  out += `Rebate Category: ${taxpayerAge >= 75 ? "Tertiary (Age 75+)" : (taxpayerAge >= 65 ? "Secondary (Age 65-74)" : "Primary (Under 65)")}\n`;
  out += `Physical Presence Test: ${residency.isResident ? "RESIDENT" : "NON-RESIDENT"} (Days in current year: ${residency.daysCurrentYear}, preceding years: ${residency.daysPrev5Years})\n`;
  out += "\n";

  out += "2. GROSS INCOME RECONCILIATION\n";
  out += sectionSep;
  out += `[+] Base Employment Salary:           R ${grossIncome.salary.toLocaleString(undefined, {minimumFractionDigits: 2})}\n`;
  out += `[+] Partnership Profits:              R ${grossIncome.partnershipProfit.toLocaleString(undefined, {minimumFractionDigits: 2})}\n`;
  out += `[+] Net Rental Profit:                R ${grossIncome.rentalProfit.toLocaleString(undefined, {minimumFractionDigits: 2})}\n`;
  out += `[+] Trust Beneficiary Income:         R ${grossIncome.trustBeneficiaryIncome.toLocaleString(undefined, {minimumFractionDigits: 2})}\n`;
  out += `[+] Taxable Sole Proprietor Profit:   R ${grossIncome.taxableBusinessProfit.toLocaleString(undefined, {minimumFractionDigits: 2})}\n`;
  out += `[+] Two-Pot Savings Withdrawals:      R ${(grossIncome.twoPotWithdrawal || 0).toLocaleString(undefined, {minimumFractionDigits: 2})}\n`;
  out += `[+] Included Taxable Capital Gains:   R ${cgt.taxableAmountIncluded.toLocaleString(undefined, {minimumFractionDigits: 2})} (Raw Gain: R ${cgt.gainInput.toLocaleString()})\n`;
  out += `[=] TOTAL GROSS INCOME:                R ${grossIncome.totalGross.toLocaleString(undefined, {minimumFractionDigits: 2})}\n`;
  out += "\n";

  out += "3. DEDUCTIONS & STATUTORY LIMITATIONS\n";
  out += sectionSep;
  
  // Retirement Annuity
  const ra = deductions.retirementAnnuity;
  out += `[-] Retirement Annuity (Section 11F):\n`;
  out += `    - Total Contributions:            R ${ra.totalRA.toLocaleString(undefined, {minimumFractionDigits: 2})} (Current: R ${ra.contributionInput.toLocaleString()}, Prior: R ${ra.priorCarriedForward.toLocaleString()})\n`;
  out += `    - Allowed Deduction:              R ${ra.allowed.toLocaleString(undefined, {minimumFractionDigits: 2})}\n`;
  out += `    - Carried Forward to Next Year:   R ${ra.carriedForward.toLocaleString(undefined, {minimumFractionDigits: 2})}\n`;
  out += `    * S11F Limitation Applied:        ${ra.S11F_Limitation_Applied ? "YES" : "NO"}\n`;
  out += `    * Reason:                         ${ra.Reason}\n\n`;

  // Travel Claim
  const travel = deductions.travelClaim;
  out += `[-] Travel Claim (Section 8(1)(b)):\n`;
  out += `    - Travel Claim Method:            ${travel.methodUsed.toUpperCase()}\n`;
  out += `    - Travel Allowance Received:      R ${travel.allowancePaid.toLocaleString(undefined, {minimumFractionDigits: 2})}\n`;
  out += `    - Allowed Deduction:              R ${travel.claimAllowed.toLocaleString(undefined, {minimumFractionDigits: 2})}\n`;
  out += `    * Limitation Applied:             ${travel.TravelAllowance_Limitation_Applied ? "YES" : "NO"}\n`;
  out += `    * Reason:                         ${travel.Reason}\n\n`;

  // Home Office
  const ho = deductions.homeOffice;
  out += `[-] Home Office Apportionment:\n`;
  out += `    - Apportionment Ratio:            ${(ho.ratio * 100).toFixed(2)}%\n`;
  out += `    - Allowed Deduction:              R ${ho.allowed.toLocaleString(undefined, {minimumFractionDigits: 2})}\n\n`;

  // Charity Donations
  const donation = deductions.charityDonation;
  out += `[-] Charity Donations (Section 18A):\n`;
  out += `    - Donation Input Value:           R ${donation.donationInput.toLocaleString(undefined, {minimumFractionDigits: 2})}\n`;
  out += `    - Allowed Deduction:              R ${donation.allowed.toLocaleString(undefined, {minimumFractionDigits: 2})}\n`;
  out += `    * S18A Limitation Applied:        ${donation.S18A_Limitation_Applied ? "YES" : "NO"}\n`;
  out += `    * Reason:                         ${donation.Reason}\n\n`;

  // Assessed Losses
  const loss = deductions.assessedLosses;
  out += `[-] Sole Proprietor Assessed Losses (Section 20 & 20A):\n`;
  out += `    - Trade Net Position:             R ${loss.netResult.toLocaleString(undefined, {minimumFractionDigits: 2})} (Gross: R ${loss.tradeIncome.toLocaleString()}, Expenses: R ${loss.tradeDeductions.toLocaleString()})\n`;
  out += `    - Prior Assessed Loss Brought Fwd: R ${loss.priorAssessedLoss.toLocaleString(undefined, {minimumFractionDigits: 2})}\n`;
  out += `    - Suspect Trade:                  ${loss.isSuspectTrade ? "YES" : "NO"}\n`;
  out += `    - Loss years in past 5 years:      ${loss.hasThreeLossYears ? "YES" : "NO"} (${loss.lossesInPast5Years} loss years)\n`;
  out += `    * Section 20A Applies:            ${loss.s20AApplies ? "YES" : "NO"} (High Marginal Tax Rate Check)\n`;
  out += `    * Assessed Loss Ring-Fenced:      ${loss.S20A_RingFenced ? "YES" : "NO"}\n`;
  out += `    - Allowed Loss Offset (S20):      R ${loss.allowedLossDeduction.toLocaleString(undefined, {minimumFractionDigits: 2})}\n`;
  out += `    - Carried Forward General Loss:   R ${loss.carryForwardGeneralLoss.toLocaleString(undefined, {minimumFractionDigits: 2})}\n`;
  out += `    - Carried Forward Ring-Fenced Loss: R ${loss.carryForwardRingFencedLoss.toLocaleString(undefined, {minimumFractionDigits: 2})}\n`;
  out += `    * Reason:                         ${loss.Reason}\n\n`;

  out += `[=] FINAL TAXABLE INCOME:              R ${taxableIncome.toLocaleString(undefined, {minimumFractionDigits: 2})}\n`;
  out += "\n";

  out += "4. TAX LIABILITY & REBATE DEDUCTIONS\n";
  out += sectionSep;
  out += `Base Personal Income Tax (PIT):       R ${taxCalculation.grossTaxBeforeRebates.toLocaleString(undefined, {minimumFractionDigits: 2})}\n`;
  out += `Rebates Applied:\n`;
  out += `    - Primary Rebate:                 -R ${taxCalculation.rebates.primary.toLocaleString(undefined, {minimumFractionDigits: 2})}\n`;
  out += `    - Secondary Rebate (Age 65+):     -R ${taxCalculation.rebates.secondary.toLocaleString(undefined, {minimumFractionDigits: 2})}\n`;
  out += `    - Tertiary Rebate (Age 75+):      -R ${taxCalculation.rebates.tertiary.toLocaleString(undefined, {minimumFractionDigits: 2})}\n`;
  out += `    - Total Rebates:                  -R ${taxCalculation.rebates.total.toLocaleString(undefined, {minimumFractionDigits: 2})}\n`;
  out += `[=] Tax Due Before Credits:           R ${taxCalculation.taxDueBeforeCredits.toLocaleString(undefined, {minimumFractionDigits: 2})}\n`;
  out += "\n";

  out += "5. MEDICAL SCHEME TAX CREDITS (Section 6A & 6B)\n";
  out += sectionSep;
  out += `[-] Section 6A Medical Tax Credit:    -R ${medicalCredits.section6A.toLocaleString(undefined, {minimumFractionDigits: 2})}\n`;
  out += `[-] Section 6B AMETC Credit:          -R ${medicalCredits.section6B.toLocaleString(undefined, {minimumFractionDigits: 2})}\n`;
  out += `[=] Total Medical Credits Allowed:    -R ${medicalCredits.totalCredits.toLocaleString(undefined, {minimumFractionDigits: 2})}\n`;
  out += `    * Registered Disability Bypass:    ${medicalCredits.disabilityBypassApplied ? "YES" : "NO"}\n`;
  out += `    * S6B Limitation Applied:          ${medicalCredits.S6B_Limitation_Applied ? "YES" : "NO"}\n`;
  out += `    * Reason:                         ${medicalCredits.Reason}\n`;
  out += "\n";

  out += "6. TAX-FREE SAVINGS ACCOUNT PENALTIES\n";
  out += sectionSep;
  out += `[+] TFSA Contribution:                R ${tfsaPenalty.contributionInput.toLocaleString(undefined, {minimumFractionDigits: 2})}\n`;
  out += `[+] Excess TFSA Contribution:         R ${tfsaPenalty.excessAmount.toLocaleString(undefined, {minimumFractionDigits: 2})}\n`;
  out += `[=] TFSA Penalty Tax (40%):           R ${tfsaPenalty.penaltyTax.toLocaleString(undefined, {minimumFractionDigits: 2})}\n`;
  out += `    * Penalty Applied:                ${tfsaPenalty.penaltyApplied ? "YES" : "NO"}\n`;
  out += "\n";

  out += "7. FINAL ASSESSMENT POSITION\n";
  out += sectionSep;
  out += `Net Tax Liability to SARS:            R ${finalPosition.netTaxLiability.toLocaleString(undefined, {minimumFractionDigits: 2})}\n`;
  out += `Less Total Tax Paid/Withheld (PAYE):  -R ${finalPosition.totalTaxWithheld.toLocaleString(undefined, {minimumFractionDigits: 2})}\n`;
  if (finalPosition.totalProvisionalTaxPaid > 0 || auditLog.isProvisionalTaxpayer) {
    out += `Less Provisional Tax Paid (IRP6):     -R ${finalPosition.totalProvisionalTaxPaid.toLocaleString(undefined, {minimumFractionDigits: 2})}\n`;
  }
  
  if (finalPosition.s89quatInterestLikely) {
    out += `\n!!! WARNING: Section 89quat interest may be charged by SARS because provisional payments were less than 80% of actual tax liability. !!!\n`;
    out += `    Reason: ${finalPosition.Reason}\n\n`;
  }
  
  out += border;
  
  if (finalPosition.refundOrOwed >= 0) {
    out += `>>> ESTIMATED SARS REFUND AMOUNT:      R ${finalPosition.refundOrOwed.toLocaleString(undefined, {minimumFractionDigits: 2})} <<<\n`;
  } else {
    out += `>>> ESTIMATED AMOUNT OWED TO SARS:     R ${Math.abs(finalPosition.refundOrOwed).toLocaleString(undefined, {minimumFractionDigits: 2})} <<<\n`;
  }
  out += border;
  out += "\n";
  out += "                      * END OF WORKING PAPER PACK *\n";
  
  return out;
}

export function downloadAuditPackFile(memberName, auditLog) {
  const textContent = generateWorkingPaperText(auditLog);
  const blob = new Blob([textContent], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement('a');
  link.href = url;
  
  const sanitizedName = memberName.replace(/\s+/g, '_');
  const yearSuffix = auditLog.taxYear.split('/')[1] || auditLog.taxYear;
  link.download = `SARS_ITR12_AuditPack_${sanitizedName}_Y${yearSuffix}.txt`;
  
  document.body.appendChild(link);
  link.click();
  
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadAuditPackPDF(memberName, auditLog) {
  const textContent = generateWorkingPaperText(auditLog);
  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    alert("Popup blocker prevented launching print pack. Please allow popups for this site.");
    return;
  }
  printWindow.document.write(`
    <html>
      <head>
        <title>SARS ITR12 Working Paper Audit Pack - ${memberName}</title>
        <style>
          body {
            font-family: 'Courier New', Courier, monospace;
            background-color: white;
            color: black;
            padding: 30px;
            font-size: 11px;
            line-height: 1.35;
          }
          pre {
            white-space: pre-wrap;
            word-wrap: break-word;
          }
          @media print {
            body {
              padding: 0;
            }
          }
        </style>
      </head>
      <body>
        <pre>${textContent}</pre>
        <script>
          window.onload = function() {
            setTimeout(function() {
              window.print();
              window.close();
            }, 300);
          }
        </script>
      </body>
    </html>
  `);
  printWindow.document.close();
}
