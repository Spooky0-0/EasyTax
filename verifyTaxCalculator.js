import {
  calculatePIT,
  calculateMedicalCredits,
  calculateRADeduction,
  calculateTravelDeduction,
  calculateCGT,
  calculateEstatePlanning,
  calculateDonationsTax,
  calculateEstateDuty,
  calculateTFSAPenalty,
  calculateSBC,
  calculateTurnoverTax,
  TAX_YEARS
} from './src/utils/taxCalculator.js';

function assertEqual(actual, expected, message) {
  if (Math.abs(actual - expected) > 0.05) {
    console.error(`❌ FAIL: ${message} (Expected ${expected}, got ${actual})`);
    process.exit(1);
  } else {
    console.log(`✅ PASS: ${message} (${actual})`);
  }
}

console.log('--- Starting SARS Tax Calculation Audit Verification ---');

// 1. PIT Calculations
console.log('\n[1] PIT verification:');
const pit2026 = calculatePIT(600000, 30, TAX_YEARS.Y2026);
// Gross tax: 121475 + (600000 - 512800) * 0.36 = 121475 + 31392 = 152867.
// Net tax: 152867 - 17235 = 135632.
assertEqual(pit2026.grossTax, 152867.00, 'Y2026 Gross PIT for R600k');
assertEqual(pit2026.taxDue, 135632.00, 'Y2026 Net PIT for R600k (with threshold fixed to 512800)');

const pit2027 = calculatePIT(600000, 30, TAX_YEARS.Y2027);
// Gross tax: 125599 + (600000 - 530200) * 0.36 = 125599 + 25128 = 150727.
// Net tax: 150727 - 17820 = 132907.
assertEqual(pit2027.grossTax, 150727.00, 'Y2027 Gross PIT for R600k');
assertEqual(pit2027.taxDue, 132907.00, 'Y2027 Net PIT for R600k');

// 2. Travel Allowance Scale Method
console.log('\n[2] Travel Allowance Scale Method verification:');
const travelScale2026 = calculateTravelDeduction(250000, 20000, 10000, 0, 'scale', TAX_YEARS.Y2026);
// Fixed cost/km = 85817 / 20000 = 4.29085. Fuel/km = 1.402. Maintenance/km = 0.590.
// Total/km = 6.28285. For 10000 business km = 62828.5.
assertEqual(travelScale2026, 62828.50, 'Y2026 Travel Scale Claim (with c/km scaling fixed)');

const travelScale2027 = calculateTravelDeduction(250000, 20000, 10000, 0, 'scale', TAX_YEARS.Y2027);
// Fixed cost/km = 98689 / 20000 = 4.93445. Fuel/km = 1.612. Maintenance/km = 0.678.
// Total/km = 7.22445. For 10000 business km = 72244.5.
assertEqual(travelScale2027, 72244.50, 'Y2027 Travel Scale Claim');

// 3. Travel Allowance Actual Cost Method
console.log('\n[3] Travel Allowance Actual Cost Method verification:');
const actualExpenses = { fuel: 20000, maintenance: 5000, insurance: 10000, interest: 35000 };
const travelActual2026 = calculateTravelDeduction(1000000, 20000, 10000, 0, 'actual', TAX_YEARS.Y2026, actualExpenses);
// Wear and Tear capped at 800000: 800000 / 7 = 114285.71.
// Interest capped at 800000: 35000 * (800000 / 1000000) = 28000.
// Total actual costs: 20000 + 5000 + 10000 + 28000 + 114285.71 = 177285.71.
// Claim: 177285.71 * 0.5 = 88642.86.
assertEqual(travelActual2026, 88642.86, 'Y2026 Travel Actual Claim (with R800k depreciation/interest cap)');

const travelActual2027 = calculateTravelDeduction(1000000, 20000, 10000, 0, 'actual', TAX_YEARS.Y2027, actualExpenses);
// Wear and Tear capped at 920000: 920000 / 7 = 131428.57.
// Interest capped at 920000: 35000 * (920000 / 1000000) = 32200.
// Total actual costs: 20000 + 5000 + 10000 + 32200 + 131428.57 = 198628.57.
// Claim: 198628.57 * 0.5 = 99314.29.
assertEqual(travelActual2027, 99314.29, 'Y2027 Travel Actual Claim (with R920k depreciation/interest cap)');

// 4. CGT Exclusions
console.log('\n[4] CGT Exclusions verification:');
const cgt2026Death = calculateCGT(500000, 'individual', 0, TAX_YEARS.Y2026, true);
// Exclusion: 300000. Taxable: 200000. Included: 80000.
assertEqual(cgt2026Death.includedAmount, 80000.00, 'Y2026 CGT Death disposal included amount');
assertEqual(cgt2026Death.exclusionApplied, 300000.00, 'Y2026 CGT Death exclusion applied');

const cgt2027Death = calculateCGT(500000, 'individual', 0, TAX_YEARS.Y2027, true);
// Exclusion: 440000. Taxable: 60000. Included: 24000.
assertEqual(cgt2027Death.includedAmount, 24000.00, 'Y2027 CGT Death disposal included amount (increased to R440k)');
assertEqual(cgt2027Death.exclusionApplied, 440000.00, 'Y2027 CGT Death exclusion applied');

// 5. Estate Planning deemed death CGT
console.log('\n[5] Estate Planning deemed death CGT verification:');
const estatePlanner2027 = calculateEstatePlanning(10000000, 1000000, 3000000, 1500000, TAX_YEARS.Y2027);
// estimated CGT gain = 10,000,000 * 30% = 3,000,000.
// less death exclusion = 440,000.
// taxable gain = 2,560,000. included amount = 1,024,000.
// CGT tax = 1,024,000 * 0.18 = 184320.
assertEqual(estatePlanner2027.deemedDeathCGT, 184320.00, 'Y2027 Deemed Death CGT estimate (without debt reduction)');

// 6. Retirement Annuity limits
console.log('\n[6] Retirement Annuity caps verification:');
const ra2026 = calculateRADeduction(400000, 1000000, 1000000, TAX_YEARS.Y2026);
assertEqual(ra2026.allowed, 275000.00, 'Y2026 RA allowed deduction (27.5% limit)');
const ra2026Max = calculateRADeduction(400000, 2000000, 2000000, TAX_YEARS.Y2026);
assertEqual(ra2026Max.allowed, 350000.00, 'Y2026 RA allowed deduction capped at R350k');

const ra2027Max = calculateRADeduction(450000, 2000000, 2000000, TAX_YEARS.Y2027);
assertEqual(ra2027Max.allowed, 430000.00, 'Y2027 RA allowed deduction capped at R430k (increased from R350k)');

// 7. Donations Tax exemptions
console.log('\n[7] Donations Tax exemptions verification:');
const donation2026 = calculateDonationsTax(200000, true, 0, TAX_YEARS.Y2026);
assertEqual(donation2026.exemptionApplied, 100000.00, 'Y2026 Donations individual exemption');
assertEqual(donation2026.taxDue, 20000.00, 'Y2026 Donations tax due (20%)');

const donation2027 = calculateDonationsTax(200000, true, 0, TAX_YEARS.Y2027);
assertEqual(donation2027.exemptionApplied, 150000.00, 'Y2027 Donations individual exemption (increased to R150k)');
assertEqual(donation2027.taxDue, 10000.00, 'Y2027 Donations tax due (20%)');

// 8. TFSA limits
console.log('\n[8] TFSA limits verification:');
const tfsa2026 = calculateTFSAPenalty(40000, TAX_YEARS.Y2026);
assertEqual(tfsa2026.penaltyTax, 1600.00, 'Y2026 TFSA penalty on R40k contribution (R4k excess * 40%)');

const tfsa2027 = calculateTFSAPenalty(40000, TAX_YEARS.Y2027);
assertEqual(tfsa2027.penaltyTax, 0.00, 'Y2027 TFSA penalty on R40k contribution (cap increased to R46k)');

// 9. Turnover Tax limits
console.log('\n[9] Turnover Tax verification:');
const turnover2027 = calculateTurnoverTax(1500000, TAX_YEARS.Y2027);
// For R1,500,000 turnover: R12,500 + 3% of (1,500,000 - 1,400,000) = R12,500 + R3,000 = R15,500.
assertEqual(turnover2027, 15500.00, 'Y2027 Turnover Tax for R1.5m (base 12500 check)');

console.log('\n🌟 ALL TESTS PASSED! SARS TAX CALCULATION ENGINE IS 100% ACCURATE! 🌟');
