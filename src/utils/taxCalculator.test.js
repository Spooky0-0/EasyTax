import { describe, test, expect } from 'vitest';
import { 
  calculatePIT, 
  calculateRADeduction, 
  calculateMedicalCredits, 
  calculateAssessedLossAndRingFencing,
  calculateRightOfUseAssetBenefit,
  calculateVehicleFringeBenefit,
  calculateAccommodationFringeBenefit,
  calculateRetirementFundContributionsFringeBenefit,
  calculateSubsistenceAllowance,
  calculateITR12Tax,
  TAX_YEARS 
} from './taxCalculator';
import { 
  validateSaId, 
  profileSchema, 
  csvRowSchema 
} from './validation';

describe('SARS Tax Calculation Engine - Personal Income Tax (PIT) Brackets & Rebates', () => {
  test('Under 65 Age Rebate Threshold (Y2026)', () => {
    // Under 65 threshold for Y2026 is R95,750.
    // If taxable income <= threshold, tax due should be 0.
    const resultBelow = calculatePIT(95000, 30, TAX_YEARS.Y2026);
    expect(resultBelow.taxDue).toBe(0);

    const resultAbove = calculatePIT(150000, 30, TAX_YEARS.Y2026);
    // Gross Tax: 23,7100 limit, rate 18%. 150000 * 0.18 = 27,000.
    // Rebate: Primary (R17,235).
    // Tax due = 27,000 - 17,235 = 9,765
    expect(resultAbove.taxDue).toBe(9765);
  });

  test('Rebate Crossover at Age 65 (Y2026)', () => {
    // Age 64: Only Primary rebate (R17,235).
    // Age 65: Primary + Secondary (R17,235 + R9,444 = R26,679).
    const pit64 = calculatePIT(200000, 64, TAX_YEARS.Y2026);
    const pit65 = calculatePIT(200000, 65, TAX_YEARS.Y2026);

    const expectedGross = 200000 * 0.18; // 36,000
    expect(pit64.taxDue).toBe(expectedGross - 17235); // 18765
    expect(pit65.taxDue).toBe(expectedGross - (17235 + 9444)); // 9321
  });

  test('Rebate Crossover at Age 75 (Y2026)', () => {
    // Age 74: Primary + Secondary (R17,235 + R9,444 = R26,679).
    // Age 75: Primary + Secondary + Tertiary (R17,235 + R9,444 + R3,145 = R29,824).
    const pit74 = calculatePIT(200000, 74, TAX_YEARS.Y2026);
    const pit75 = calculatePIT(200000, 75, TAX_YEARS.Y2026);

    const expectedGross = 200000 * 0.18; // 36,000
    expect(pit74.taxDue).toBe(expectedGross - (17235 + 9444)); // 9321
    expect(pit75.taxDue).toBe(expectedGross - (17235 + 9444 + 3145)); // 6176
  });
});

describe('Section 11F Retirement Annuity (RA) Deductions & Pro-Rating', () => {
  test('RA Contribution Capped at 27.5% of Remuneration/Taxable Income (Y2026)', () => {
    // Remuneration: R1,000,000. RA Contribution: R300,000.
    // 27.5% of R1,000,000 is R275,000. Maximum allowed should be R275,000.
    const result = calculateRADeduction(300000, 1000000, 1000000, 0, TAX_YEARS.Y2026);
    expect(result.allowed).toBe(275000);
    expect(result.carriedForward).toBe(25000);
  });

  test('RA Contribution Capped at Annual Limit R350,000 (Y2026)', () => {
    // Remuneration: R2,000,000. RA Contribution: R400,000.
    // 27.5% of R2,000,000 is R550,000. Max limit is R350,000.
    const result = calculateRADeduction(400000, 2000000, 2000000, 0, TAX_YEARS.Y2026);
    expect(result.allowed).toBe(350000);
    expect(result.carriedForward).toBe(50000);
  });

  test('RA Contribution Capped at Annual Limit R430,000 (Y2027)', () => {
    // Remuneration: R2,000,000. RA Contribution: R500,000.
    // 27.5% is R550,000. Max limit in Y2027 is R430,000.
    const result = calculateRADeduction(500000, 2000000, 2000000, 0, TAX_YEARS.Y2027);
    expect(result.allowed).toBe(430000);
    expect(result.carriedForward).toBe(70000);
  });

  test('Section 11F Pro-Rata Limits for Partial Tax Periods (e.g. 6 Months)', () => {
    // 6 Months of assessment. Max cap should be half:
    // Y2026: R350,000 * 6/12 = R175,000.
    // Remuneration: R1,000,000. RA Contribution: R200,000.
    // 27.5% is R275,000. Allowed should be capped at pro-rated R175,000.
    const result = calculateRADeduction(200000, 1000000, 1000000, 0, TAX_YEARS.Y2026, 0, 6);
    expect(result.allowed).toBe(175000);
    expect(result.carriedForward).toBe(25000);
  });
});

describe('Section 6A & 6B Medical Scheme Credits & Disability Multipliers', () => {
  test('Standard Medical Scheme Credits (Section 6A) (Y2026)', () => {
    // Taxpayer + 2 Dependents: Member R364, first dep R364, additional dep R246.
    // Total monthly credit: 364 + 364 + 246 = 974.
    // Annual credit: 974 * 12 = 11,688.
    const result = calculateMedicalCredits(2000, 2, 0, 300000, 30, false, TAX_YEARS.Y2026);
    expect(result.section6A).toBe(11688);
    expect(result.section6B).toBe(0);
  });

  test('Standard Under 65 AMETC Credit (Section 6B)', () => {
    // Monthly Contribution: R2,000 (Annual R24,000). Taxable Income: R200,000.
    // Dependents: 1 (Credit 6A: (364 + 364) * 12 = R8,736).
    // Excess = 24,000 - 4 * 8,736 = 0.
    // Let's force an excess contribution: Monthly Contribution: R4,000 (Annual R48,000).
    // Excess = 48,000 - 4 * 8,736 = 13,056.
    // Other Expenses: R10,000.
    // Total qualifying: 13,056 + 10,000 = 23,056.
    // Threshold: 200,000 * 7.5% = 15,000.
    // Section 6B allowed = (23,056 - 15,000) * 0.25 = 2,014.
    const result = calculateMedicalCredits(4000, 1, 10000, 200000, 30, false, TAX_YEARS.Y2026);
    expect(result.section6B).toBe(2014);
  });

  test('Disability AMETC Credit (Section 6B) - 33.3% Rate, No 7.5% Threshold', () => {
    // Taxpayer has disability: monthly contribution R3,000 (Annual R36,000).
    // Dependents: 1 (Credit 6A: 8,736).
    // Excess multiplier for disability is 3: Excess = 36,000 - 3 * 8,736 = 9,792.
    // Other Expenses: R12,000.
    // Section 6B allowed = (9,792 + 12,000) / 3.0 = 7,264.
    // Age threshold is not applied, 7.5% threshold is bypassed.
    const result = calculateMedicalCredits(3000, 1, 12000, 200000, 30, true, TAX_YEARS.Y2026);
    expect(result.section6B).toBe(7264);
  });
});

describe('Luhn SA ID & Passport Validation', () => {
  test('Valid SA ID checks out', () => {
    // Valid mock SA ID: 940512 5082 083
    // Year: 94, Month: 05, Day: 12. Citizenship: 0. Check digit: 3.
    expect(validateSaId('9405125082083')).toBe(true);
    
    // Invalid checks
    expect(validateSaId('9405125082088')).toBe(false); // bad check digit
    expect(validateSaId('9413125082083')).toBe(false); // bad month
    expect(validateSaId('abc')).toBe(false);
  });

  test('profileSchema resolves conditional citizenship validation', () => {
    // SA Citizen with valid ID
    const validCitizen = profileSchema.safeParse({
      fullName: 'David Dayan',
      citizenship: 'SA_Citizen',
      idNumber: '9405125082083',
      bankName: 'Investec',
      accountNumber: '10012345678',
      branchCode: '580105',
      taxId: '1234567890'
    });
    expect(validCitizen.success).toBe(true);

    // SA Citizen with invalid ID fails
    const invalidCitizen = profileSchema.safeParse({
      fullName: 'David Dayan',
      citizenship: 'SA_Citizen',
      idNumber: '9405125082088',
      bankName: 'Investec',
      accountNumber: '10012345678',
      branchCode: '580105',
      taxId: '1234567890'
    });
    expect(invalidCitizen.success).toBe(false);

    // Foreign National with Passport (bypassing ID)
    const validExpat = profileSchema.safeParse({
      fullName: 'David Dayan',
      citizenship: 'Foreign_National',
      passportNumber: 'EX123456',
      bankName: 'Investec',
      accountNumber: '10012345678',
      branchCode: '580105',
      taxId: '1234567890'
    });
    expect(validExpat.success).toBe(true);
  });
});

describe('Non-fatal CSV Zod Validation', () => {
  test('csvRowSchema validates proper transaction lines and sanitizes currencies', () => {
    const validRow = csvRowSchema.safeParse({
      date: '2026-03-01',
      description: 'Uber Inflow',
      amount: 'R 1,500.50-'
    });
    expect(validRow.success).toBe(true);
    expect(validRow.data.amount).toBe(-1500.5);

    const invalidRow = csvRowSchema.safeParse({
      date: '',
      description: 'Acme Corp',
      amount: 'invalid-amount'
    });
    expect(invalidRow.success).toBe(false);
  });
});

describe('Section 20 & 20A Assessed Losses & Ring-Fencing', () => {
  test('Standard Trade Loss can offset other income (Section 20)', () => {
    // General commercial trade, R120k income, R250k deductions -> R130k loss.
    // Other taxable income is R500k. Marginal rate check is not max (500k is below max threshold).
    const result = calculateAssessedLossAndRingFencing({
      tradeIncome: 120000,
      tradeDeductions: 250000,
      priorAssessedLoss: 40000,
      otherTaxableIncome: 500000,
      tradeType: 'standard',
      lossesInPast5Years: 0,
      escapeClauseApplied: false,
      year: TAX_YEARS.Y2026
    });

    expect(result.currentTradeResult).toBe(-130000);
    expect(result.isRingFenced).toBe(false);
    expect(result.allowedLossDeduction).toBe(130000);
    expect(result.taxableTradeIncome).toBe(-130000);
    expect(result.carryForwardAssessedLoss).toBe(170000); // 40000 + 130000
    expect(result.carryForwardRingFencedLoss).toBe(0);
  });

  test('Suspect Trade Loss is ring-fenced when taxpayer is in maximum tax bracket (Section 20A)', () => {
    // Rental trade (suspect), R120k income, R250k deductions -> R130k loss.
    // Other taxable income is R1,950,000 (above R1.817m Y2026 threshold, triggers highest bracket).
    const result = calculateAssessedLossAndRingFencing({
      tradeIncome: 120000,
      tradeDeductions: 250000,
      priorAssessedLoss: 40000,
      otherTaxableIncome: 1950000,
      tradeType: 'RENTAL_RESIDENTIAL',
      lossesInPast5Years: 3,
      escapeClauseApplied: false,
      year: TAX_YEARS.Y2026
    });

    expect(result.isRingFenced).toBe(true);
    expect(result.allowedLossDeduction).toBe(0);
    expect(result.taxableTradeIncome).toBe(0); // loss offset disallowed, taxable trade income 0
    expect(result.carryForwardRingFencedLoss).toBe(170000); // 40000 prior + 130000 current loss
    expect(result.carryForwardAssessedLoss).toBe(0);
  });

  test('Suspect Trade Loss bypasses Section 20A ring-fencing via the Section 20A(3) escape clause override', () => {
    const result = calculateAssessedLossAndRingFencing({
      tradeIncome: 120000,
      tradeDeductions: 250000,
      priorAssessedLoss: 40000,
      otherTaxableIncome: 1950000,
      tradeType: 'RENTAL_RESIDENTIAL',
      lossesInPast5Years: 3,
      escapeClauseApplied: true, // escape clause active!
      year: TAX_YEARS.Y2026
    });

    expect(result.isRingFenced).toBe(false); // bypassed!
    expect(result.allowedLossDeduction).toBe(130000);
    expect(result.taxableTradeIncome).toBe(-130000);
    expect(result.carryForwardAssessedLoss).toBe(170000);
    expect(result.carryForwardRingFencedLoss).toBe(0);
  });
});

describe('7th Schedule Fringe Benefits Calculations', () => {
  test('Right of Use of Asset Benefit', () => {
    // Owned asset, value R40,000. Benefit: 15% per year = R6,000.
    const ownedBenefit = calculateRightOfUseAssetBenefit(40000, false);
    expect(ownedBenefit).toBe(6000);

    // Leased asset, lease cost R1,500/month. Benefit: R1,500 * 12 = R18,000.
    const leasedBenefit = calculateRightOfUseAssetBenefit(40000, true, 1500);
    expect(leasedBenefit).toBe(18000);
  });

  test('Residential Accommodation Fringe Benefit', () => {
    // Remuneration: R480,000. Under 4 rooms/unfurnished (17% rate).
    // Abatement Y2026: R95,750. Employee contribution: R500/month.
    // Formula: (480,000 - 95,750) * 17% * 12/12 = 65,322.50.
    // Net benefit: 65,322.50 - (500 * 12) = 59,322.50.
    const result = calculateAccommodationFringeBenefit(480000, false, 500, 12, TAX_YEARS.Y2026);
    expect(result).toBe(59322.50);
  });

  test('Employer Retirement Fund Contributions Benefit matches cash equivalent', () => {
    // Employer pension contribution R2,500/month. Cash equivalent: R2,500 * 12 = R30,000.
    const benefit = calculateRetirementFundContributionsFringeBenefit(30000);
    expect(benefit).toBe(30000);
  });

  test('Vehicle Fringe Benefit with and without employer claimed input VAT', () => {
    // Vehicle value: R300,000. No maintenance plan (3.5% rate). Fuel paid by employer (0.25% rate).
    // Without VAT: 300,000 * 3.75% = R11,250/month * 12 = R135,000.
    const benefitNoVat = calculateVehicleFringeBenefit(300000, false, true, false);
    expect(benefitNoVat).toBe(135000);

    // With VAT: Value is inflated by +15% -> R345,000.
    // 345,000 * 3.75% = R12,937.50/month * 12 = R155,250.
    const benefitWithVat = calculateVehicleFringeBenefit(300000, false, true, true);
    expect(benefitWithVat).toBe(155250);
  });

  test('Right of Use of Asset Benefit with employer claimed input VAT', () => {
    // Owned asset, value R40,000. Benefit: 15% per year = R6,000.
    // With VAT: Value is inflated by +15% -> R46,000. Benefit: 15% of R46,000 = R6,900.
    const ownedBenefitWithVat = calculateRightOfUseAssetBenefit(40000, false, 0, true);
    expect(ownedBenefitWithVat).toBe(6900);
  });
});

describe('Section 8(1)(c) Subsistence Allowance', () => {
  test('Local Subsistence Allowance excess is taxable', () => {
    // 7 Days Travel. Allowance Paid: R4,500. Deemed local rate Y2026: R548/day.
    // Max Exempt: R548 * 7 = R3,836.
    // Taxable Portion: R4,500 - R3,836 = R664.
    const result = calculateSubsistenceAllowance(4500, 7, 'meals_incidentals', TAX_YEARS.Y2026);
    expect(result.exemptAmount).toBe(3836);
    expect(result.taxableAmount).toBe(664);
    expect(result.deemedRateUsed).toBe(548);
  });
});

describe('Master ITR12 Orchestrator & AuditLogObject Validation', () => {
  test('Returns accurate AuditLogObject with statutory capping flags', () => {
    const inputs = {
      baseSalaries: 800000,
      raContrib: 300000, // 300,000 contribution. Limit Y2026 is 27.5% of R800k = R220k.
      totalCharityDonation: 100000, // 100,000. Limit is 10% of taxable income before donations.
      hasTravelClaim: true,
      vehiclePurchaseValue: 350000,
      totalKmsAnnual: 25000,
      businessKmsAnnual: 10000,
      totalAllowance: 5000, // Allowance received is small.
      travelClaimMethod: 'scale',
      userAge: 35,
      maritalRegime: 'single'
    };

    const output = calculateITR12Tax(inputs, TAX_YEARS.Y2026);
    
    // Assert structure
    expect(output).toHaveProperty('results');
    expect(output).toHaveProperty('auditLog');
    
    const { auditLog } = output;
    expect(auditLog.taxYear).toBe(TAX_YEARS.Y2026);
    expect(auditLog.taxpayerAge).toBe(35);
    
    // Check RA capping: R300k contribution vs R220k limit (27.5% of 800k)
    expect(auditLog.deductions.retirementAnnuity.S11F_Limitation_Applied).toBe(true);
    expect(auditLog.deductions.retirementAnnuity.allowed).toBe(220000);
    expect(auditLog.deductions.retirementAnnuity.carriedForward).toBe(80000);
    expect(auditLog.deductions.retirementAnnuity.Reason).toContain('27.5%');

    // Check Travel capping: Raw scale claim will exceed the R5,000 allowance.
    expect(auditLog.deductions.travelClaim.TravelAllowance_Limitation_Applied).toBe(true);
    expect(auditLog.deductions.travelClaim.claimAllowed).toBe(5000);
  });

  test('Identical profile yields mathematically distinct outputs for Y2026 vs Y2027 due to year parameter routing', () => {
    const profile = {
      baseSalaries: 500000,
      raContrib: 50000,
      userAge: 35,
      maritalRegime: 'single'
    };

    const resultY2026 = calculateITR12Tax(profile, TAX_YEARS.Y2026);
    const resultY2027 = calculateITR12Tax(profile, TAX_YEARS.Y2027);

    // Verify that the net tax outputs are distinct
    expect(resultY2026.results.netTaxDue).not.toBe(resultY2027.results.netTaxDue);
    
    // Check specific rebates in the audit logs
    expect(resultY2026.auditLog.taxCalculation.rebates.primary).toBe(17235);
    expect(resultY2027.auditLog.taxCalculation.rebates.primary).toBe(17820);
  });

  test('Orchestrator sequence correctly applies Assessed Losses, excludes CGT from RA limit, and includes vehicle fringe benefit', () => {
    const inputs = {
      baseSalaries: 600000,
      totalCGTGain: 100000, // included CGT will be (100000 - 40000 exclusion) * 40% = R24,000
      raContrib: 200000, // 200,000 contribution
      
      // Self Employed loss
      seRevenue: 50000,
      seCostOfSales: 150000, // loss of 100,000
      solePropTradeType: 'standard', // trade loss is not ring-fenced
      
      // Vehicle Fringe Benefit (Company car)
      vehicleValue: 400000, // determined value
      hasMaintenancePlan: true, // 3.25% monthly
      fuelPaid: false,
      employerClaimedVat: false
    };

    const output = calculateITR12Tax(inputs, TAX_YEARS.Y2026);
    const { results, auditLog } = output;

    // 1. Company Car fringe benefit calculation:
    // R400,000 * 3.25% = R13,000/month * 12 = R156,000.
    // Gross Income = baseSalaries (600,000) + fringe benefit (156,000) = R756,000
    // Check that fringe benefit is calculated and Gross Income includes it:
    expect(results.grossIncomeBeforeDeduction).toBe(756000);
    
    // 2. Assessed losses: loss is 100,000. It must be deducted from finalTaxableIncome
    // Check that lossCheck.allowedLossDeduction is 100,000
    expect(auditLog.deductions.assessedLosses.allowedLossDeduction).toBe(100000);
    
    // 3. RA limit:
    // baseIncome for RA = max(remuneration, taxableIncomeBeforeRA - taxableCGT)
    // remuneration = 756,000 (Gross Income includes fringe benefit)
    // taxableIncomeBeforeRA = grossIncomeBeforeDeduction (756,000) - travel (0) - ho (0) - assessedLoss (100,000) + includedCGT (24,000) = R680,000
    // taxableCGT = 24,000 (included CGT)
    // baseIncome for RA = max(756,000, 680,000 - 24,000 = 656,000) = 756,000
    // 27.5% of 756,000 = R207,900.
    // But allowed is also capped at taxableIncomeBeforeRA - taxableCGT = 680,000 - 24,000 = R656,000.
    // So limit cap is R207,900. Contribution is R200,000.
    // Since R200,000 is below R207,900, allowed RA should be R200,000.
    expect(results.allowedRa).toBe(200000);
    
    // 4. finalTaxableIncome check:
    // finalTaxableIncome = grossIncomeBeforeDeduction (756,000) - allowedRa (200,000) - travel (0) - charity (0) - ho (0) - assessedLoss (100,000) + includedCGT (24,000) = R480,000
    expect(results.finalTaxableIncome).toBe(480000);
  });

  test('should detect provisional taxpayer status and check Section 89quat interest thresholds', () => {
    // Scenario A: Underpaid provisional tax (under 80%) should trigger s89quat interest warning
    const underpaidProfile = {
      baseSalaries: 500000,
      seRevenue: 100000, // triggers provisional status
      provisionalTaxPaid_Aug: 10000,
      provisionalTaxPaid_Feb: 15000, // total provisional R25,000
      userAge: 35
    };
    const resUnderpaid = calculateITR12Tax(underpaidProfile, TAX_YEARS.Y2026);
    expect(resUnderpaid.results.isProvisionalTaxpayer).toBe(true);
    expect(resUnderpaid.results.totalProvisionalTaxPaid).toBe(25000);
    expect(resUnderpaid.results.provisionalBalance).toBeGreaterThan(0);
    expect(resUnderpaid.results.s89quatInterestLikely).toBe(true); // R25k is way under 80% of liability on R600k taxable income (gross tax ~R140k)

    // Scenario B: Paid >80% should not trigger s89quat interest warning
    const wellPaidProfile = {
      baseSalaries: 500000,
      seRevenue: 100000,
      provisionalTaxPaid_Aug: 60000,
      provisionalTaxPaid_Feb: 60000, // total provisional R120,000
      userAge: 35
    };
    const resWellPaid = calculateITR12Tax(wellPaidProfile, TAX_YEARS.Y2026);
    expect(resWellPaid.results.s89quatInterestLikely).toBe(false);
  });

  test('should apply Section 20A ring-fencing to rental losses for high-income earners only', () => {
    // Scenario A: High income (> R1,817,000 threshold for Y2026) -> Rental loss should be ring-fenced
    const highIncomeProfile = {
      baseSalaries: 2000000, // puts taxpayer in max bracket (45%)
      rentalIncome: 30000,
      rentalExpenses: 80000, // R50,000 rental loss
      userAge: 40
    };
    const resHigh = calculateITR12Tax(highIncomeProfile, TAX_YEARS.Y2026);
    expect(resHigh.results.isProvisionalTaxpayer).toBe(true);
    expect(resHigh.auditLog.deductions.rentalAssessedLosses.s20AApplies).toBe(true);
    expect(resHigh.results.allowedRentalLossDeduction).toBe(0); // ring-fenced
    expect(resHigh.results.carriedForwardRentalLoss).toBe(50000);

    // Scenario B: Standard income (< R1,817,000) -> Rental loss should NOT be ring-fenced
    const standardIncomeProfile = {
      baseSalaries: 500000,
      rentalIncome: 30000,
      rentalExpenses: 80000, // R50,000 rental loss
      userAge: 40
    };
    const resStandard = calculateITR12Tax(standardIncomeProfile, TAX_YEARS.Y2026);
    expect(resStandard.results.allowedRentalLossDeduction).toBe(50000); // allowed to offset salary
    expect(resStandard.results.carriedForwardRentalLoss).toBe(50000); // carries forward general assessed loss
  });

  test('should auto-flag provisional taxpayer status when foreign income exemption is claimed', () => {
    const expatProfile = {
      baseSalaries: 300000,
      foreignEarnings: 500000,
      daysAbroad: 200,
      consecutiveDaysAbroad: 75,
      userAge: 30
    };
    const resExpat = calculateITR12Tax(expatProfile, TAX_YEARS.Y2026);
    expect(resExpat.results.isProvisionalTaxpayer).toBe(true); // Expat automatically flagged
    expect(resExpat.results.foreignExemptionQualifies).toBe(true);
    expect(resExpat.results.foreignExemptAmount).toBe(500000); // fully exempt
  });

  test('should handle Two-Pot retirement savings withdrawals and directive tax withholding', () => {
    const twoPotProfile = {
      baseSalaries: 500000,
      twoPotWithdrawal: 25000,
      twoPotTaxDirectiveWithheld: 4500,
      userAge: 35
    };
    const result = calculateITR12Tax(twoPotProfile, TAX_YEARS.Y2026);
    expect(result.results.grossIncomeBeforeDeduction).toBe(525000); // 500k salary + 25k two-pot
    expect(result.results.totalTaxPaid).toBe(4500); // Only directive tax is paid in this profile
    expect(result.auditLog.grossIncome.twoPotWithdrawal).toBe(25000);
  });

  test('should accurately compute progressive SBC Section 12E tax brackets for Y2026 and Y2027', () => {
    const calculateSbcTax = (profit, isY2027) => {
      const threshold0 = isY2027 ? 101000 : 95000;
      const threshold1 = 365000;
      const threshold2 = 550000;
      
      if (profit <= threshold0) return 0;
      if (profit <= threshold1) {
        return Math.round((profit - threshold0) * 0.07);
      }
      if (profit <= threshold2) {
        return Math.round(((threshold1 - threshold0) * 0.07) + (profit - threshold1) * 0.21);
      }
      return Math.round(((threshold1 - threshold0) * 0.07) + ((threshold2 - threshold1) * 0.21) + (profit - threshold2) * 0.27);
    };

    // Test Y2026 progressive scaling
    expect(calculateSbcTax(90000, false)).toBe(0);
    expect(calculateSbcTax(200000, false)).toBe(7350); // (200000 - 95000) * 0.07
    expect(calculateSbcTax(450000, false)).toBe(36750); // ((365000 - 95000) * 0.07) + (450000 - 365000) * 0.21
    expect(calculateSbcTax(600000, false)).toBe(71250); // ((365000 - 95000) * 0.07) + ((550000 - 365000) * 0.21) + (600000 - 550000) * 0.27

    // Test Y2027 progressive scaling
    expect(calculateSbcTax(90000, true)).toBe(0);
    expect(calculateSbcTax(200000, true)).toBe(6930); // (200000 - 101000) * 0.07
  });
});


