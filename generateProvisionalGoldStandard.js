import { calculateITR12Tax } from './src/utils/taxCalculator.js';
import { TAX_YEARS } from './src/utils/taxConstants.js';
import fs from 'fs';

const inputs = {
  // Base Salary
  baseSalaries: 600000,
  
  // Rental Income (Provisional Income Source)
  rentalIncome: 120000,
  rentalExpenses: 40000, // R80,000 net rental profit
  
  // Provisional Tax Already Paid
  provisionalTaxPaid_Aug: 50000,
  provisionalTaxPaid_Feb: 50000, // Total provisional: R100,000
  
  // Other details
  userAge: 35,
  daysCurrentYear: 240,
  daysPrev5Years: 1200
};

// Calculate 2026 Tax Year (Y2026)
const output = calculateITR12Tax(inputs, TAX_YEARS.Y2026);

// Write to AuditLog.json
fs.writeFileSync(
  './AuditLog.json',
  JSON.stringify(output.auditLog, null, 2)
);

console.log('Successfully generated Provisional Taxpayer AuditLog.json!');
console.log('Provisional Taxpayer Flag:', output.results.isProvisionalTaxpayer);
console.log('Net Tax Liability:', output.results.netTaxDue);
console.log('Total Tax Paid (incl. Provisional):', output.results.totalTaxPaid);
console.log('Tax Owed/Refunded:', output.results.refundOrOwed >= 0 ? `REFUND of R${output.results.refundOrOwed}` : `OWED of R${-output.results.refundOrOwed}`);
console.log('Section 89quat Interest Warning:', output.results.s89quatInterestLikely ? 'LIKELY' : 'UNLIKELY');
