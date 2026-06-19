import { calculateITR12Tax } from './src/utils/taxCalculator.js';
import { TAX_YEARS } from './src/utils/taxConstants.js';
import fs from 'fs';

const inputs = {
  // Base Salary
  baseSalaries: 600000,
  
  // Capital Gains
  totalCGTGain: 100000,
  
  // Retirement Annuity contribution (will be limited by Section 11F)
  raContrib: 150000,
  raCarriedForward: 0,
  
  // Business Loss (Sole Proprietorship Trade)
  seRevenue: 50000,
  seCostOfSales: 150000, // Costs exceed revenue by R100,000 -> R100,000 loss
  solePropTradeType: 'standard',
  lossesInPast5Years: 0,
  escapeClauseApplied: false,
  
  // Travel Allowance & Claim (Section 8(1)(b))
  hasTravelClaim: true,
  totalAllowance: 48000,
  vehiclePurchaseValue: 400000,
  totalKmsAnnual: 25000,
  businessKmsAnnual: 10000,
  travelClaimMethod: 'scale', // SARS deemed cost scale
  
  // Vehicle Fringe Benefit (Seventh Schedule company car)
  vehicleValue: 450000,
  hasMaintenancePlan: true,
  employerClaimedVat: true,
  fuelPaid: true,

  // Medical Aid & Age
  hasMedical: true,
  medContributions: 48000, // R4,000 per month
  medDependents: 2, // Taxpayer + 2 dependents
  medOtherExpenses: 15000,
  hasDisability: false,
  userAge: 35,
  
  // Tax Paid
  totalTaxWithheld: 110000, // PAYE already paid
  
  // Residency
  daysCurrentYear: 220,
  daysPrev5Years: 1200
};

// Calculate 2026 Tax Year (Y2026)
const output = calculateITR12Tax(inputs, TAX_YEARS.Y2026);

// Write to AuditLog.json
fs.writeFileSync(
  './AuditLog.json',
  JSON.stringify(output.auditLog, null, 2)
);

console.log('Successfully generated AuditLog.json!');
console.log('Net Tax Liability:', output.results.netTaxDue);
console.log('Tax Owed/Refunded:', output.results.refundOrOwed >= 0 ? `REFUND of R${output.results.refundOrOwed}` : `OWED of R${-output.results.refundOrOwed}`);
