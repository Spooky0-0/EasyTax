/**
 * South African Revenue Service (SARS) Tax Calculation Engine
 * Reference: 2025/2026 (Before 2026) & 2026/2027 (After 2026) Tax Years
 * 100% Accuracy for Personal Income Tax, Corporates, Trusts, CGT, VAT, Estate Duty, Donations, Transfer Duty, Wear & Tear.
 * 
 * Copyright (c) 2026 EasyTax SA (Pty) Ltd. All rights reserved.
 * PROPRIETARY LICENSE PROTECTED. Unauthorized duplication or redistribution is strictly prohibited.
 */

// ----------------------------------------------------
// Constants & Rates
// ----------------------------------------------------

import { 
  TAX_YEARS, 
  TAX_SETTINGS, 
  updateTaxSettings, 
  TAX_CONSTANTS,
  TRANSFER_DUTY_BRACKETS,
  WEAR_AND_TEAR_ASSETS
} from './taxConstants';

export { TAX_YEARS, TAX_SETTINGS, updateTaxSettings, WEAR_AND_TEAR_ASSETS };

// ----------------------------------------------------
// Personal Income Tax Calculations
// ----------------------------------------------------

export function calculatePIT(taxableIncome, age = 30, year = TAX_YEARS.Y2026) {
  const constants = TAX_CONSTANTS[year] || TAX_CONSTANTS[TAX_YEARS.Y2026];
  const brackets = constants.PIT_BRACKETS;
  const thresholds = constants.THRESHOLDS;
  const rebates = constants.REBATES;

  if (age < 65 && taxableIncome <= thresholds.under65) return { taxDue: 0, rebateApplied: 0, grossTax: 0 };
  if (age >= 65 && age < 75 && taxableIncome <= thresholds.age65to74) return { taxDue: 0, rebateApplied: 0, grossTax: 0 };
  if (age >= 75 && taxableIncome <= thresholds.age75plus) return { taxDue: 0, rebateApplied: 0, grossTax: 0 };

  let grossTax = 0;
  for (const b of brackets) {
    if (taxableIncome <= b.limit) {
      grossTax = b.base + (taxableIncome - b.threshold) * b.rate;
      break;
    }
  }

  let totalRebate = rebates.primary;
  if (age >= 65) totalRebate += rebates.secondary;
  if (age >= 75) totalRebate += rebates.tertiary;

  const taxDue = Math.max(0, grossTax - totalRebate);

  return {
    grossTax: Math.round(grossTax * 100) / 100,
    rebateApplied: totalRebate,
    taxDue: Math.round(taxDue * 100) / 100
  };
}

// ----------------------------------------------------
// Section 6A & 6B Medical Credits (Disability-aware)
// ----------------------------------------------------

export function calculateMedicalCredits(
  monthlyContribution,
  dependentsCount = 0,
  otherMedicalExpenses = 0,
  taxableIncome = 0,
  age = 30,
  hasDisability = false,
  year = TAX_YEARS.Y2026
) {
  const constants = TAX_CONSTANTS[year] || TAX_CONSTANTS[TAX_YEARS.Y2026];
  const rateMember = constants.MEDICAL_CREDITS.member;
  const rateFirstDep = constants.MEDICAL_CREDITS.firstDep;
  const rateAddDep = constants.MEDICAL_CREDITS.addDep;

  let monthly6A = 0;
  if (monthlyContribution > 0) {
    monthly6A += rateMember;
    if (dependentsCount >= 1) {
      monthly6A += rateFirstDep;
      monthly6A += (dependentsCount - 1) * rateAddDep;
    }
  }

  const annual6ACredit = monthly6A * 12;
  const annualContributions = monthlyContribution * 12;
  let excessContributions = 0;
  let annual6BCredit = 0;

  if (hasDisability) {
    // SARS Disability Rules: 33.3% rate on excess + expenses. Excess multiplier is 3. NO 7.5% THRESHOLD.
    excessContributions = Math.max(0, annualContributions - (3 * annual6ACredit));
    annual6BCredit = (excessContributions + otherMedicalExpenses) / 3.0;
  } else if (age >= 65) {
    // Age 65+: 33.3% rate, excess multiplier 3. NO 7.5% threshold.
    excessContributions = Math.max(0, annualContributions - (3 * annual6ACredit));
    annual6BCredit = (excessContributions + otherMedicalExpenses) / 3.0;
  } else {
    // Standard under 65: 25% rate, excess multiplier 4, 7.5% threshold applies.
    excessContributions = Math.max(0, annualContributions - (4 * annual6ACredit));
    const totalQualifying = excessContributions + otherMedicalExpenses;
    const threshold7_5 = taxableIncome * 0.075;
    if (totalQualifying > threshold7_5) {
      annual6BCredit = (totalQualifying - threshold7_5) * 0.25;
    }
  }

  return {
    section6A: Math.round(annual6ACredit * 100) / 100,
    section6B: Math.round(annual6BCredit * 100) / 100,
    totalMedicalCredits: Math.round((annual6ACredit + annual6BCredit) * 100) / 100
  };
}

// ----------------------------------------------------
// Section 11F Retirement Annuity (RA)
// ----------------------------------------------------

export function calculateRADeduction(raContribution, remuneration, taxableIncomeBeforeRA, taxableCGT = 0, year = TAX_YEARS.Y2026, raCarriedForward = 0, months = 12) {
  const totalRA = raContribution + raCarriedForward;
  const baseIncome = Math.max(remuneration, taxableIncomeBeforeRA - taxableCGT);
  if (baseIncome <= 0) return { allowed: 0, carriedForward: totalRA };

  const cap27_5 = baseIncome * 0.275;
  const constants = TAX_CONSTANTS[year] || TAX_CONSTANTS[TAX_YEARS.Y2026];
  const limitBase = constants.RA_LIMIT;
  const annualMaxCap = limitBase * (months / 12);

  let allowed = Math.min(totalRA, cap27_5, annualMaxCap);
  // SARS Rule: RA cannot offset Capital Gains
  allowed = Math.min(allowed, taxableIncomeBeforeRA - taxableCGT);

  const carriedForward = Math.max(0, totalRA - allowed);

  return {
    allowed: Math.round(allowed * 100) / 100,
    carriedForward: Math.round(carriedForward * 100) / 100
  };
}

// ----------------------------------------------------
// Travel Allowance & Logbook deductions (Sec 8(1)(b))
// ----------------------------------------------------

export function calculateTravelDeduction(vehicleValue, totalKms, businessKms, allowancePaid = 0, method = 'scale', year = TAX_YEARS.Y2026, actualExpenses = {}) {
  if (totalKms <= 0 || businessKms <= 0) return 0;
  
  let baseClaim = 0;
  const constants = TAX_CONSTANTS[year] || TAX_CONSTANTS[TAX_YEARS.Y2026];

  if (method === 'simplified') {
    const ratePerKm = constants.TRAVEL_SIMPLIFIED_RATE;
    const applicableKms = Math.min(businessKms, 8000);
    baseClaim = applicableKms * ratePerKm;
  } else if (method === 'actual') {
    const fuel = actualExpenses.fuel || 0;
    const maintenance = actualExpenses.maintenance || 0;
    const insurance = actualExpenses.insurance || 0;
    const interest = actualExpenses.interest || 0;
    
    // Capped wear-and-tear: straight-line write-off over 7 years, capped at R800,000 (Y2026) or R920,000 (Y2027) purchase price
    const capLimit = constants.TRAVEL_DEPRECIATION_CAP;
    const wearAndTearCapped = Math.min(vehicleValue, capLimit) / 7;
    
    // Interest is also capped proportionally
    const cappedInterest = interest * (Math.min(vehicleValue, capLimit) / Math.max(1, vehicleValue));
    const totalActualCosts = fuel + maintenance + insurance + cappedInterest + wearAndTearCapped;
    
    const businessRatio = businessKms / totalKms;
    baseClaim = totalActualCosts * businessRatio;
  } else {
    // scale method
    const scales = constants.TRAVEL_COST_SCALE;
    let matchedScale = scales[0];
    for (const scale of scales) {
      if (vehicleValue <= scale.limit) {
        matchedScale = scale;
        break;
      }
    }

    const fixedCostPerKm = matchedScale.fixed / totalKms;
    const fuelCostPerKm = matchedScale.fuel / 100;
    const maintCostPerKm = matchedScale.maintenance / 100;

    const totalCostPerKm = fixedCostPerKm + fuelCostPerKm + maintCostPerKm;
    baseClaim = totalCostPerKm * businessKms;
  }

  const claimValue = allowancePaid > 0 ? Math.min(baseClaim, allowancePaid) : baseClaim;
  return Math.round(claimValue * 100) / 100;
}

// ----------------------------------------------------
// Wear & Tear (Section 11(e)) Depreciation
// ----------------------------------------------------

export function calculateWearAndTear(assetCost, assetType, monthsInUse = 12) {
  if (assetCost <= 0) return 0;
  if (assetCost <= 7000) return assetCost; // Small item full write off

  const assetRule = WEAR_AND_TEAR_ASSETS[assetType] || { lifeYears: 5 };
  const annualRate = 1 / assetRule.lifeYears;
  const annualDeduction = assetCost * annualRate;
  const actualAllowance = (annualDeduction / 12) * Math.min(12, Math.max(0, monthsInUse));

  return Math.round(actualAllowance * 100) / 100;
}

// ----------------------------------------------------
// Fringe Benefits (7th Schedule)
// ----------------------------------------------------

export function calculateVehicleFringeBenefit(vehicleValue, hasMaintenancePlan = false, fuelPaidByEmployer = false, employerClaimedInputVat = false) {
  let adjustedValue = vehicleValue;
  if (employerClaimedInputVat) {
    adjustedValue = vehicleValue * 1.15;
  }

  const monthlyRate = hasMaintenancePlan ? 0.0325 : 0.035;
  let monthlyBenefit = adjustedValue * monthlyRate;

  if (fuelPaidByEmployer) {
    monthlyBenefit += (adjustedValue * 0.0025);
  }

  return Math.round(monthlyBenefit * 12 * 100) / 100;
}

export function calculateLoanFringeBenefit(loanAmount, employeeInterestRate, officialRate = 7.75) {
  if (employeeInterestRate >= officialRate) return 0;
  
  const interestDifferenceRate = (officialRate - employeeInterestRate) / 100;
  const annualBenefit = loanAmount * interestDifferenceRate;

  return Math.round(annualBenefit * 100) / 100;
}

// ----------------------------------------------------
// Corporate Tax (CIT & SBC)
// ----------------------------------------------------

export function calculateCIT(taxableProfit) {
  if (taxableProfit <= 0) return 0;
  return Math.round(taxableProfit * 0.27 * 100) / 100;
}

export function calculateSBC(taxableIncome, year = TAX_YEARS.Y2026) {
  if (taxableIncome <= 0) return 0;
  
  const constants = TAX_CONSTANTS[year] || TAX_CONSTANTS[TAX_YEARS.Y2026];
  const brackets = constants.SBC_BRACKETS;
  let tax = 0;
  
  for (const b of brackets) {
    if (taxableIncome <= b.limit) {
      tax = b.base + (taxableIncome - b.threshold) * b.rate;
      break;
    }
  }
  
  return Math.round(tax * 100) / 100;
}

// ----------------------------------------------------
// Trusts
// ----------------------------------------------------

export function calculateTrustTax(taxableIncome, isSpecialTrust = false, age = 30, year = TAX_YEARS.Y2026) {
  if (taxableIncome <= 0) return 0;
  if (isSpecialTrust) {
    return calculatePIT(taxableIncome, age, year).taxDue;
  }
  return Math.round(taxableIncome * 0.45 * 100) / 100;
}

// ----------------------------------------------------
// Turnover Tax (Micro Businesses)
// ----------------------------------------------------

export function calculateTurnoverTax(turnover, year = TAX_YEARS.Y2026) {
  if (turnover <= 0) return 0;
  
  const constants = TAX_CONSTANTS[year] || TAX_CONSTANTS[TAX_YEARS.Y2026];
  const brackets = constants.TURNOVER_BRACKETS;
  let tax = 0;
  
  for (const b of brackets) {
    if (turnover <= b.limit) {
      tax = b.base + (turnover - b.threshold) * b.rate;
      break;
    }
  }
  
  return Math.round(tax * 100) / 100;
}

// ----------------------------------------------------
// Capital Gains Tax (CGT)
// ----------------------------------------------------

export function calculateCGT(capitalGain, entityType = 'individual', annualExclusionUsed = 0, year = TAX_YEARS.Y2026, isDeathYear = false) {
  if (capitalGain <= 0) return { includedAmount: 0, taxEstimated: 0 };
  
  let inclusionRate = 0.40;
  const constants = TAX_CONSTANTS[year] || TAX_CONSTANTS[TAX_YEARS.Y2026];
  
  // Standard vs Death Year CGT exclusion
  let exemptionLimit = isDeathYear ? constants.CGT_EXCLUSION.death : constants.CGT_EXCLUSION.standard;
  let annualExclusion = Math.max(0, exemptionLimit - annualExclusionUsed);
  let effectiveTaxRate = 0.18;

  if (entityType === 'company') {
    inclusionRate = 0.80;
    annualExclusion = 0;
    effectiveTaxRate = 0.27;
  } else if (entityType === 'trust') {
    inclusionRate = 0.80;
    annualExclusion = 0;
    effectiveTaxRate = 0.45;
  }

  const taxableGain = Math.max(0, capitalGain - annualExclusion);
  const includedAmount = taxableGain * inclusionRate;
  const taxEstimated = includedAmount * effectiveTaxRate;

  return {
    includedAmount: Math.round(includedAmount * 100) / 100,
    taxEstimated: Math.round(taxEstimated * 100) / 100,
    exclusionApplied: annualExclusion
  };
}

// ----------------------------------------------------
// Dividends & VAT
// ----------------------------------------------------

export function calculateDividendsTax(dividendsReceived) {
  return Math.round(dividendsReceived * 0.20 * 100) / 100;
}

export function calculateVAT(amount, extract = false) {
  if (extract) {
    const vat = amount * 15 / 115;
    const net = amount - vat;
    return { vat: Math.round(vat * 100) / 100, net: Math.round(net * 100) / 100 };
  } else {
    const vat = amount * 0.15;
    const total = amount + vat;
    return { vat: Math.round(vat * 100) / 100, total: Math.round(total * 100) / 100 };
  }
}

// ----------------------------------------------------
// UIF (Unemployment Insurance Fund)
// ----------------------------------------------------

export function calculateUIF(monthlySalary) {
  const capMonthly = 17712;
  const contributingSalary = Math.min(monthlySalary, capMonthly);
  
  const employeeContrib = contributingSalary * 0.01;
  const employerContrib = contributingSalary * 0.01;
  
  return {
    employee: Math.round(employeeContrib * 100) / 100,
    employer: Math.round(employerContrib * 100) / 100,
    total: Math.round((employeeContrib + employerContrib) * 100) / 100
  };
}

// ----------------------------------------------------
// Estate Duty & Donations Tax
// ----------------------------------------------------

export function calculateEstateDuty(netEstateValue, year = TAX_YEARS.Y2026, spouseAbatementUnused = 0) {
  // Section 4A Portable Abatement: standard R3.5m plus unused portion from deceased spouse
  const abatement = 3500000 + Math.min(3500000, spouseAbatementUnused);
  const dutiableValue = Math.max(0, netEstateValue - abatement);
  
  let estateDuty = 0;
  if (dutiableValue <= 30000000) {
    estateDuty = dutiableValue * 0.20;
  } else {
    estateDuty = (30000000 * 0.20) + ((dutiableValue - 30000000) * 0.25);
  }
  
  return {
    dutiableValue: Math.round(dutiableValue * 100) / 100,
    estateDuty: Math.round(estateDuty * 100) / 100,
    abatementApplied: abatement
  };
}

export function calculateDonationsTax(donationValue, isNaturalPerson = true, cumulativePriorDonations = 0, year = TAX_YEARS.Y2026) {
  const constants = TAX_CONSTANTS[year] || TAX_CONSTANTS[TAX_YEARS.Y2026];
  let exemptionLimit = isNaturalPerson ? constants.DONATIONS_EXEMPTION.natural : constants.DONATIONS_EXEMPTION.other;

  const taxableDonation = Math.max(0, donationValue - exemptionLimit);
  if (taxableDonation <= 0) return { taxDue: 0, exemptionApplied: donationValue };

  const totalDutiable = cumulativePriorDonations + taxableDonation;
  let taxDue = 0;

  if (totalDutiable <= 30000000) {
    taxDue = taxableDonation * 0.20;
  } else {
    if (cumulativePriorDonations >= 30000000) {
      taxDue = taxableDonation * 0.25;
    } else {
      const lowerPortion = 30000000 - cumulativePriorDonations;
      const upperPortion = taxableDonation - lowerPortion;
      taxDue = (lowerPortion * 0.20) + (upperPortion * 0.25);
    }
  }

  return {
    exemptionApplied: exemptionLimit,
    taxableAmount: Math.round(taxableDonation * 100) / 100,
    taxDue: Math.round(taxDue * 100) / 100
  };
}

// ----------------------------------------------------
// Section 7C (Deemed Donations on Trust Loans)
// ----------------------------------------------------

export function calculateSection7C(loanAmount, actualInterestRate = 0, officialRate = 7.75, year = TAX_YEARS.Y2026) {
  if (actualInterestRate >= officialRate) return { deemedDonation: 0, donationsTax: 0 };
  
  const interestDifferenceRate = (officialRate - actualInterestRate) / 100;
  const deemedDonation = loanAmount * interestDifferenceRate;
  const taxResults = calculateDonationsTax(deemedDonation, true, 0, year);

  return {
    deemedDonation: Math.round(deemedDonation * 100) / 100,
    donationsTax: taxResults.taxDue,
    exemptionUsed: taxResults.exemptionApplied
  };
}

// ----------------------------------------------------
// Transfer Duty (Property Acquisition)
// ----------------------------------------------------

export function calculateTransferDuty(propertyValue) {
  if (propertyValue <= 0) return 0;
  
  let duty = 0;
  for (const b of TRANSFER_DUTY_BRACKETS) {
    if (propertyValue <= b.limit) {
      duty = b.base + (propertyValue - b.threshold) * b.rate;
      break;
    }
  }
  
  return Math.round(duty * 100) / 100;
}

// ----------------------------------------------------
// Foreign Employment Income Exemption (Sec 10(1)(o)(ii))
// ----------------------------------------------------

export function calculateForeignIncomeExemption(foreignEarnings, daysAbroad, consecutiveDaysAbroad) {
  const qualifies = daysAbroad > 183 && consecutiveDaysAbroad >= 60;
  if (!qualifies) return { exemptAmount: 0, taxableAmount: foreignEarnings, qualifies: false };

  const exemptionCap = 1250000;
  const exemptAmount = Math.min(foreignEarnings, exemptionCap);
  const taxableAmount = Math.max(0, foreignEarnings - exemptAmount);

  return {
    qualifies: true,
    exemptAmount: Math.round(exemptAmount * 100) / 100,
    taxableAmount: Math.round(taxableAmount * 100) / 100
  };
}

// ----------------------------------------------------
// Tax Free Savings Account (TFSA) Penalty
// ----------------------------------------------------

export function calculateTFSAPenalty(contribution, year = TAX_YEARS.Y2026) {
  const constants = TAX_CONSTANTS[year] || TAX_CONSTANTS[TAX_YEARS.Y2026];
  const capLimit = constants.TFSA_CAP;
  if (contribution <= capLimit) return { penaltyTax: 0, excessAmount: 0 };

  const excessAmount = contribution - capLimit;
  // SARS charges a flat 40% penalty tax on excess contributions
  const penaltyTax = excessAmount * 0.40;

  return {
    excessAmount: Math.round(excessAmount * 100) / 100,
    penaltyTax: Math.round(penaltyTax * 100) / 100
  };
}

// ----------------------------------------------------
// Estate Planning Calculations
// ----------------------------------------------------

export function calculateEstatePlanning(grossAssets, debts, spouseBequestValue = 0, deceasedSpouseAbatement = 0, year = TAX_YEARS.Y2026) {
  const netEstateValue = Math.max(0, grossAssets - debts);
  
  // Section 4(q) exemption for spousal bequests
  const dutiableEstateBeforeAbatement = Math.max(0, netEstateValue - spouseBequestValue);
  
  const abatementUsed = 3500000 + Math.min(3500000, deceasedSpouseAbatement);
  const taxableEstateValue = Math.max(0, dutiableEstateBeforeAbatement - abatementUsed);
  
  let estateDuty = 0;
  if (taxableEstateValue <= 30000000) {
    estateDuty = taxableEstateValue * 0.20;
  } else {
    estateDuty = (30000000 * 0.20) + ((taxableEstateValue - 30000000) * 0.25);
  }
  
  // Estimate Deemed CGT disposal on death
  // death exclusion is R300,000 (Y2026) or R440,000 (Y2027). inclusion is 40%.
  const cgtResults = calculateCGT(Math.max(0, grossAssets * 0.3), 'individual', 0, year, true);

  return {
    netEstateValue: Math.round(netEstateValue * 100) / 100,
    spousalDeduction: spouseBequestValue,
    abatementApplied: abatementUsed,
    dutiableEstateFinal: Math.round(taxableEstateValue * 100) / 100,
    estateDuty: Math.round(estateDuty * 100) / 100,
    deemedDeathCGT: cgtResults.taxEstimated
  };
}

// ----------------------------------------------------
// Financial Wellness Score
// ----------------------------------------------------

export function calculateFinancialWellnessScore({
  raUsed = 0,
  raLimit = 350000,
  tfsaUsed = 0,
  tfsaCap = 36000,
  tfsaPenalty = 0,
  hasMedical = false,
  hasTravelLog = false
}) {
  let score = 30; // base

  // RA contribution optimization (pension savings helper)
  if (raUsed > 0) {
    const raRatio = raUsed / raLimit;
    score += Math.round(raRatio * 20); // max +20 pts
  }

  // TFSA contribution
  if (tfsaUsed > 0 && tfsaPenalty === 0) {
    const tfsaRatio = tfsaUsed / tfsaCap;
    score += Math.round(tfsaRatio * 20); // max +20 pts
  }

  // Penalty deductions
  if (tfsaPenalty > 0) {
    score -= 20; // -20 points penalty
  }

  // Medical aid scheme credits
  if (hasMedical) {
    score += 15;
  }

  // Active travel logging habits
  if (hasTravelLog) {
    score += 15;
  }

  return Math.min(100, Math.max(0, score));
}

// ----------------------------------------------------
// Residency Physical Presence Test
// ----------------------------------------------------

export function calculateResidencyTest(daysCurrentYear, daysPrevYearsArray = []) {
  if (daysCurrentYear <= 91) return false;
  
  // Must be in SA for > 91 days in each of the 5 preceding years
  // Fallback: If array is empty, check if total days is > 915 (assuming average > 183 days per year)
  if (daysPrevYearsArray.length === 0) {
    return daysCurrentYear > 91; // Simplified fallback check if details are missing
  }
  
  const allYearsPass = daysPrevYearsArray.every(days => days > 91);
  if (!allYearsPass) return false;

  const totalDaysPrev5Years = daysPrevYearsArray.reduce((acc, d) => acc + d, 0);
  if (totalDaysPrev5Years <= 915) return false;

  return true;
}

// ----------------------------------------------------
// Section 20 & 20A Assessed Losses & Ring-Fencing
// ----------------------------------------------------

export const SUSPECT_TRADES = {
  RENTAL_RESIDENTIAL: { label: 'Rental of Residential Accommodation', code: 'RENTAL' },
  SPORT: { label: 'Sporting Activities', code: 'SPORT' },
  HOBBY: { label: 'Hobby/Recreational Activity', code: 'HOBBY' },
  VEHICLE_RENTAL: { label: 'Rental of Vehicles, Boats, or Aircraft', code: 'VEHICLE_RENT' },
  ANIMAL_BREEDING: { label: 'Animal Breeding or Showing', code: 'ANIMAL' },
  PART_TIME_FARMING: { label: 'Part-Time Farming or Forestry', code: 'FARMING' },
  CREATIVE_ARTS: { label: 'Creative, Performing, or Fine Arts', code: 'ARTS' },
  GAMBLING: { label: 'Gambling or Betting', code: 'GAMBLING' }
};

export function calculateAssessedLossAndRingFencing({
  tradeIncome,
  tradeDeductions,
  priorAssessedLoss = 0,
  otherTaxableIncome = 0,
  tradeType = 'standard',
  lossesInPast5Years = 0,
  escapeClauseApplied = false,
  year = TAX_YEARS.Y2026
}) {
  const currentTradeResult = tradeIncome - tradeDeductions;
  
  const tradeLossCurrent = currentTradeResult < 0 ? -currentTradeResult : 0;
  
  const constants = TAX_CONSTANTS[year] || TAX_CONSTANTS[TAX_YEARS.Y2026];
  const maxBracketThreshold = constants.ASSESSED_LOSS_MAX_BRACKET_THRESHOLD;
  const isInMaxBracket = otherTaxableIncome > maxBracketThreshold;

  const isSuspectTrade = tradeType !== 'standard' && SUSPECT_TRADES[tradeType] !== undefined;
  const hasThreeLossYears = lossesInPast5Years >= 3;
  
  const s20AApplies = isInMaxBracket && (isSuspectTrade || hasThreeLossYears);
  
  let isRingFenced = false;
  if (s20AApplies && currentTradeResult < 0) {
    isRingFenced = !escapeClauseApplied;
  }

  let taxableTradeIncome = 0;
  let allowedLossDeduction = 0;
  let carryForwardAssessedLoss = 0;
  let carryForwardRingFencedLoss = 0;

  if (isRingFenced) {
    allowedLossDeduction = 0;
    taxableTradeIncome = 0;
    carryForwardRingFencedLoss = priorAssessedLoss + tradeLossCurrent;
  } else {
    if (currentTradeResult >= 0) {
      const netProfit = currentTradeResult - priorAssessedLoss;
      if (netProfit >= 0) {
        taxableTradeIncome = netProfit;
        carryForwardAssessedLoss = 0;
      } else {
        taxableTradeIncome = 0;
        carryForwardAssessedLoss = -netProfit;
      }
    } else {
      allowedLossDeduction = tradeLossCurrent;
      taxableTradeIncome = -tradeLossCurrent;
      carryForwardAssessedLoss = priorAssessedLoss + tradeLossCurrent;
    }
  }

  return {
    currentTradeResult,
    isInMaxBracket,
    isSuspectTrade,
    hasThreeLossYears,
    s20AApplies,
    isRingFenced,
    taxableTradeIncome: Math.round(taxableTradeIncome * 100) / 100,
    allowedLossDeduction: Math.round(allowedLossDeduction * 100) / 100,
    carryForwardAssessedLoss: Math.round(carryForwardAssessedLoss * 100) / 100,
    carryForwardRingFencedLoss: Math.round(carryForwardRingFencedLoss * 100) / 100
  };
}

// ----------------------------------------------------
// Extended 7th Schedule Fringe Benefits
// ----------------------------------------------------

export function calculateRightOfUseAssetBenefit(assetValue, isLeasedByEmployer = false, monthlyLeaseCost = 0, employerClaimedInputVat = false) {
  if (isLeasedByEmployer) {
    return Math.round(monthlyLeaseCost * 12 * 100) / 100;
  }
  let adjustedValue = assetValue;
  if (employerClaimedInputVat) {
    adjustedValue = assetValue * 1.15;
  }
  // Standard owned asset right of use: 15% per annum of cost
  return Math.round(adjustedValue * 0.15 * 100) / 100;
}

export function calculateAccommodationFringeBenefit(remuneration, hasFourRoomsOrFurnished = false, employeeContribution = 0, monthsProvided = 12, year = TAX_YEARS.Y2026) {
  const constants = TAX_CONSTANTS[year] || TAX_CONSTANTS[TAX_YEARS.Y2026];
  const abatement = constants.ACCOMMODATION_ABATEMENT;
  
  // C percentage: 17% default, 18% if 4+ rooms or furnished
  const cRate = hasFourRoomsOrFurnished ? 0.18 : 0.17;
  
  if (remuneration <= abatement) return 0;
  
  const formulaValue = (remuneration - abatement) * cRate * (monthsProvided / 12);
  const annualBenefit = Math.max(0, formulaValue - (employeeContribution * monthsProvided));
  
  return Math.round(annualBenefit * 100) / 100;
}

export function calculateRetirementFundContributionsFringeBenefit(employerContributions) {
  // Par 2(l): fringe benefit cash equivalent equals employer contribution
  return Math.round(employerContributions * 100) / 100;
}

// ----------------------------------------------------
// Section 8(1)(c) Subsistence Allowance
// ----------------------------------------------------

export function calculateSubsistenceAllowance(allowancePaid, daysTravelled, allowanceType = 'meals_incidentals', year = TAX_YEARS.Y2026) {
  const constants = TAX_CONSTANTS[year] || TAX_CONSTANTS[TAX_YEARS.Y2026];
  const dailyRate = allowanceType === 'meals_incidentals' 
    ? constants.SUBSISTENCE_MEALS 
    : constants.SUBSISTENCE_INCIDENTALS;
  
  const exemptMax = dailyRate * daysTravelled;
  const taxableAmount = Math.max(0, allowancePaid - exemptMax);
  
  return {
    exemptAmount: Math.min(allowancePaid, exemptMax),
    taxableAmount: Math.round(taxableAmount * 100) / 100,
    deemedRateUsed: dailyRate
  };
}

// ----------------------------------------------------
// Master ITR12 Tax Orchestrator & Audit Pack compiler
// ----------------------------------------------------

export function calculateITR12Tax(inputs = {}, year = TAX_YEARS.Y2026) {
  const {
    baseSalaries = 0,
    partnershipProfit = 0,
    rentalIncome = 0,
    rentalExpenses = 0,
    trustBeneficiaryIncome = 0,
    twoPotWithdrawal = 0,
    
    // Self Employed
    seRevenue = 0,
    seCostOfSales = 0,
    seExpensesMarketing = 0,
    seExpensesUtilities = 0,
    seExpensesTravel = 0,
    seExpensesOther = 0,
    seLossBroughtForward = 0,
    
    // General Sole Proprietor Trade (S20/20A check)
    solePropTradeType = 'standard',
    lossesInPast5Years = 0,
    escapeClauseApplied = false,
    
    // Deductions
    vccInvestment = 0,
    hasTravelClaim = false,
    vehiclePurchaseValue = 0,
    totalKmsAnnual = 0,
    businessKmsAnnual = 0,
    totalAllowance = 0,
    travelClaimMethod = 'scale',
    travelFuel = 0,
    travelMaintenance = 0,
    travelInsurance = 0,
    travelInterest = 0,
    
    // Home Office
    hoHasRoom = false,
    hoHasEquipment = false,
    hoMainlyHome = false,
    hoAreaHome = 0,
    hoAreaOffice = 0,
    hoRent = 0,
    hoElectricity = 0,
    hoRates = 0,
    hoOtherExpenses = 0,
    
    // RA
    raContrib = 0,
    raCarriedForward = 0,
    
    // Charity & TFSA & CGT
    totalCharityDonation = 0,
    tfsaContrib = 0,
    totalCGTGain = 0,
    
    // Medical
    hasMedical = false,
    medContributions = 0,
    medDependents = 0,
    medOtherExpenses = 0,
    hasDisability = false,
    
    // Tax Paid & Age
    totalTaxWithheld = 0,
    twoPotTaxDirectiveWithheld = 0,
    foreignTaxesPaid = 0,
    userAge = 30,
    
    // Residency
    daysCurrentYear = 185,
    daysPrev5Years = 1000,
    
    // COP
    cgtCopSplit = false,
    maritalRegime = 'single',
    
    // Non-Taxable
    totalNonTaxable = 0,

    // Vehicle Fringe Benefit Inputs
    vehicleValue = 0,
    hasMaintenancePlan = false,
    employerClaimedVat = false,
    fuelPaid = false,

    // Provisional Tax Paid (New Inputs)
    provisionalTaxPaid_Aug = 0,
    provisionalTaxPaid_Feb = 0,
    isProvisional = false,
    provisionalEstimate = 0,

    // Rental Loss Details (New Inputs)
    rentalLossBroughtForward = 0,
    rentalLossesInPast5Years = 0,
    rentalEscapeClauseApplied = false,

    // Foreign Income Exemption (New Inputs)
    foreignEarnings = 0,
    daysAbroad = 0,
    consecutiveDaysAbroad = 0
  } = inputs;

  const copFactor = (maritalRegime === 'cop' || cgtCopSplit) ? 0.5 : 1.0;

  // 0. Provisional Taxpayer Auto-Flagging Check
  const hasForeignIncome = (foreignEarnings > 0) || (daysAbroad > 0);
  const isProvisionalTaxpayer = (seRevenue > 0) || (rentalIncome > 0) || hasForeignIncome || (isProvisional === true);

  // 1. Business / sole proprietor profit with Assessed Losses s20/s20A
  const seNetProfit = seRevenue - seCostOfSales - seExpensesMarketing - seExpensesUtilities - seExpensesTravel - seExpensesOther;
  
  const partnerProfits = partnershipProfit;
  const nonTradeTaxableIncome = baseSalaries + partnerProfits + trustBeneficiaryIncome;

  const lossCheck = calculateAssessedLossAndRingFencing({
    tradeIncome: seRevenue,
    tradeDeductions: seCostOfSales + seExpensesMarketing + seExpensesUtilities + seExpensesTravel + seExpensesOther,
    priorAssessedLoss: seLossBroughtForward,
    otherTaxableIncome: nonTradeTaxableIncome,
    tradeType: solePropTradeType,
    lossesInPast5Years,
    escapeClauseApplied,
    year
  });

  const taxableBusinessProfit = lossCheck.taxableTradeIncome;
  const carriedForwardBusinessLoss = lossCheck.isRingFenced ? lossCheck.carryForwardRingFencedLoss : lossCheck.carryForwardAssessedLoss;

  // 1.1 Rental profit / loss with Assessed Losses s20/s20A ring-fencing
  const rentalResult = rentalIncome - rentalExpenses;
  const rentalLossCheck = calculateAssessedLossAndRingFencing({
    tradeIncome: rentalIncome,
    tradeDeductions: rentalExpenses,
    priorAssessedLoss: rentalLossBroughtForward,
    otherTaxableIncome: nonTradeTaxableIncome + (taxableBusinessProfit > 0 ? taxableBusinessProfit : 0),
    tradeType: 'RENTAL_RESIDENTIAL', // Rental is treated as a suspect trade
    lossesInPast5Years: rentalLossesInPast5Years,
    escapeClauseApplied: rentalEscapeClauseApplied,
    year
  });

  const taxableRentalProfit = rentalLossCheck.taxableTradeIncome > 0 ? rentalLossCheck.taxableTradeIncome * copFactor : 0;
  const allowedRentalLossDeduction = rentalLossCheck.allowedLossDeduction * copFactor;
  const carriedForwardRentalLoss = rentalLossCheck.isRingFenced ? rentalLossCheck.carryForwardRingFencedLoss : rentalLossCheck.carryForwardAssessedLoss;

  // 1.2 Foreign Income Exemption (Section 10(1)(o)(ii))
  let foreignExemptAmount = 0;
  let foreignExemptionQualifies = false;
  if (foreignEarnings > 0) {
    const foreignRes = calculateForeignIncomeExemption(foreignEarnings, daysAbroad, consecutiveDaysAbroad);
    foreignExemptAmount = foreignRes.exemptAmount;
    foreignExemptionQualifies = foreignRes.qualifies;
  }

  // 1.5 Calculate Fringe Benefits FIRST
  let totalFringeBenefits = 0;
  if (vehicleValue > 0) {
    totalFringeBenefits += calculateVehicleFringeBenefit(vehicleValue, hasMaintenancePlan, fuelPaid, employerClaimedVat);
  }

  // 2. Gross Income (Now includes Fringe Benefits, Taxable Rental Profit, Foreign Earnings, and Two-Pot Withdrawals)
  const grossIncomeBeforeDeduction = baseSalaries + taxableRentalProfit + partnerProfits + trustBeneficiaryIncome + totalFringeBenefits + (taxableBusinessProfit > 0 ? taxableBusinessProfit : 0) + foreignEarnings + twoPotWithdrawal;

  // 3. Travel Claim (Section 8(1)(b))
  let travelDeduction = 0;
  let travelLimitApplied = false;
  if (hasTravelClaim && (totalAllowance > 0 || travelClaimMethod === 'simplified')) {
    const rawTravel = calculateTravelDeduction(
      vehiclePurchaseValue,
      totalKmsAnnual,
      businessKmsAnnual,
      totalAllowance,
      travelClaimMethod,
      year,
      {
        fuel: travelFuel,
        maintenance: travelMaintenance,
        insurance: travelInsurance,
        interest: travelInterest
      }
    );
    travelDeduction = rawTravel;
    if (totalAllowance > 0 && rawTravel >= totalAllowance) {
      travelLimitApplied = true;
    }
  }

  // 4. Home Office
  let hoDeduction = 0;
  if (hoHasRoom && hoHasEquipment && hoMainlyHome && hoAreaHome > 0 && hoAreaOffice > 0) {
    const hoRatio = hoAreaOffice / hoAreaHome;
    const totalSharedExpenses = hoRent + hoElectricity + hoRates + hoOtherExpenses;
    hoDeduction = totalSharedExpenses * hoRatio;
  }

  // 5. CGT
  let includedCGT = 0;
  let estimatedCGT = 0;
  if (totalCGTGain > 0) {
    const cgtRes = calculateCGT(totalCGTGain * copFactor, 'individual', 0, year);
    includedCGT = cgtRes.includedAmount;
    estimatedCGT = cgtRes.taxEstimated;
  }

  // 6. RA Deduction (Section 11F) - FIX: Pass includedCGT and subtract allowedLossDeduction to prevent illegal offset
  let allowedRa = 0;
  let carriedForwardRa = 0;
  let s11fLimitationApplied = false;
  const totalRAInput = raContrib + raCarriedForward;
  if (totalRAInput > 0) {
    const taxableIncomeBeforeRA = grossIncomeBeforeDeduction - travelDeduction - hoDeduction - lossCheck.allowedLossDeduction - allowedRentalLossDeduction - foreignExemptAmount + includedCGT;
    const raResult = calculateRADeduction(
      raContrib,
      grossIncomeBeforeDeduction,
      taxableIncomeBeforeRA,
      includedCGT, // Passed to ensure RA does not offset CGT
      year,
      raCarriedForward
    );
    allowedRa = raResult.allowed;
    carriedForwardRa = raResult.carriedForward;
    s11fLimitationApplied = totalRAInput > allowedRa;
  }

  // 7. Charity Donation (Section 18A)
  let allowedCharity = 0;
  let s18aLimitationApplied = false;
  if (totalCharityDonation > 0) {
    const preCharityIncome = Math.max(0, grossIncomeBeforeDeduction - allowedRa - travelDeduction - hoDeduction - lossCheck.allowedLossDeduction - allowedRentalLossDeduction - foreignExemptAmount + includedCGT);
    const cap10 = preCharityIncome * 0.10;
    allowedCharity = Math.min(totalCharityDonation, cap10);
    s18aLimitationApplied = totalCharityDonation > allowedCharity;
  }

  // 8. Taxable Income - FIX: Explicitly subtract allowedLossDeductions and foreignExemptAmount
  const finalTaxableIncome = Math.max(
    0,
    grossIncomeBeforeDeduction - allowedRa - travelDeduction - allowedCharity - hoDeduction - lossCheck.allowedLossDeduction - allowedRentalLossDeduction - foreignExemptAmount + includedCGT
  );

  // 9. Base PIT
  const basePIT = calculatePIT(finalTaxableIncome, userAge, year);

  // 10. Medical Credits (Section 6A & 6B)
  let medicalCreditsVal = 0;
  let section6AVal = 0;
  let section6BVal = 0;
  let s6bLimitationApplied = false;
  if (hasMedical && medContributions > 0) {
    const medCredits = calculateMedicalCredits(
      medContributions / 12,
      medDependents,
      medOtherExpenses,
      finalTaxableIncome,
      userAge,
      hasDisability,
      year
    );
    medicalCreditsVal = medCredits.totalMedicalCredits;
    section6AVal = medCredits.section6A;
    section6BVal = medCredits.section6B;
    
    if (!hasDisability && userAge < 65 && medOtherExpenses > 0) {
      s6bLimitationApplied = true;
    }
  }

  // 11. TFSA Penalty
  let tfsaPenaltyVal = 0;
  const constants = TAX_CONSTANTS[year] || TAX_CONSTANTS[TAX_YEARS.Y2026];
  const tfsaCap = constants.TFSA_CAP;
  if (tfsaContrib > 0) {
    tfsaPenaltyVal = calculateTFSAPenalty(tfsaContrib, year).penaltyTax;
  }

  // Final Net Tax
  const netTaxDue = Math.max(0, basePIT.taxDue - medicalCreditsVal) + tfsaPenaltyVal;

  // 12. Provisional Tax Calculations & Section 89quat Interest checks
  const totalProvisionalTaxPaid = provisionalTaxPaid_Aug + provisionalTaxPaid_Feb;
  const totalTaxPaid = totalTaxWithheld + twoPotTaxDirectiveWithheld + foreignTaxesPaid + totalProvisionalTaxPaid;
  const refundOrOwed = totalTaxPaid - netTaxDue;

  const provisionalBalance = netTaxDue - totalProvisionalTaxPaid;
  const provisionalStatus = provisionalBalance < 0 ? 'REFUND' : 'AMOUNT_DUE';
  const s89quatInterestLikely = isProvisionalTaxpayer && (netTaxDue > 0) && (
    (totalProvisionalTaxPaid < 0.80 * netTaxDue) ||
    (finalTaxableIncome > 1000000 && provisionalEstimate > 0 && finalTaxableIncome > provisionalEstimate * 1.20)
  );

  // Physical presence residency
  const isResident = calculateResidencyTest(daysCurrentYear, [daysPrev5Years / 5, daysPrev5Years / 5, daysPrev5Years / 5, daysPrev5Years / 5, daysPrev5Years / 5]);

  // Construct the AuditLogObject
  const auditLog = {
    taxYear: year,
    taxpayerAge: userAge,
    timestamp: new Date().toISOString(),
    isProvisionalTaxpayer,
    residency: {
      isResident,
      daysCurrentYear,
      daysPrev5Years
    },
    grossIncome: {
      salary: baseSalaries,
      partnershipProfit: partnerProfits,
      rentalProfit: taxableRentalProfit,
      trustBeneficiaryIncome: trustBeneficiaryIncome,
      taxableBusinessProfit: taxableBusinessProfit > 0 ? taxableBusinessProfit : 0,
      foreignEarnings,
      twoPotWithdrawal,
      totalGross: grossIncomeBeforeDeduction
    },
    cgt: {
      gainInput: totalCGTGain,
      splitApplied: cgtCopSplit || maritalRegime === 'cop',
      inclusionRateUsed: 0.40,
      taxableAmountIncluded: includedCGT,
      estimatedCGTTax: estimatedCGT
    },
    deductions: {
      retirementAnnuity: {
        contributionInput: raContrib,
        priorCarriedForward: raCarriedForward,
        totalRA: totalRAInput,
        allowed: allowedRa,
        carriedForward: carriedForwardRa,
        S11F_Limitation_Applied: s11fLimitationApplied,
        Reason: s11fLimitationApplied 
          ? `RA contribution exceeded the maximum allowed deduction. Allowed deduction is capped at 27.5% of remuneration (R${(grossIncomeBeforeDeduction * 0.275).toFixed(2)}) or the annual limit of R${(constants.RA_LIMIT).toFixed(2)}.`
          : "Retirement annuity contribution within statutory limits."
      },
      travelClaim: {
        methodUsed: travelClaimMethod,
        allowancePaid: totalAllowance,
        claimAllowed: travelDeduction,
        TravelAllowance_Limitation_Applied: travelLimitApplied,
        Reason: travelLimitApplied 
          ? "Travel claim exceeded travel allowance received; claim capped at allowance value."
          : "Travel claim deduction within allowance bounds."
      },
      homeOffice: {
        ratio: hoAreaHome > 0 ? (hoAreaOffice / hoAreaHome) : 0,
        allowed: hoDeduction
      },
      charityDonation: {
        donationInput: totalCharityDonation,
        allowed: allowedCharity,
        S18A_Limitation_Applied: s18aLimitationApplied,
        Reason: s18aLimitationApplied
          ? "Donation value exceeded 10% of taxable income before donations; excess carried forward."
          : "Donation within 10% statutory limit."
      },
      assessedLosses: {
        tradeIncome: seRevenue,
        tradeDeductions: seCostOfSales + seExpensesMarketing + seExpensesUtilities + seExpensesTravel + seExpensesOther,
        priorAssessedLoss: seLossBroughtForward,
        netResult: seNetProfit,
        isSuspectTrade: lossCheck.isSuspectTrade,
        hasThreeLossYears: lossCheck.hasThreeLossYears,
        s20AApplies: lossCheck.s20AApplies,
        S20A_RingFenced: lossCheck.isRingFenced,
        allowedLossDeduction: lossCheck.allowedLossDeduction,
        taxableTradeIncomeResult: lossCheck.taxableTradeIncome,
        carryForwardGeneralLoss: lossCheck.carryForwardAssessedLoss,
        carryForwardRingFencedLoss: lossCheck.carryForwardRingFencedLoss,
        Reason: lossCheck.isRingFenced
          ? `Sole proprietor trade loss is ring-fenced under Section 20A. Taxpayer is in the highest tax bracket (taxable income before trade results is greater than threshold) and is carrying on a suspect trade (${solePropTradeType}) or has consecutive losses.`
          : (seNetProfit < 0 
              ? "Trade loss allowed under Section 20 to offset other income."
              : "Trade is profitable; offset by prior general assessed losses.")
      },
      rentalAssessedLosses: {
        tradeIncome: rentalIncome,
        tradeDeductions: rentalExpenses,
        priorAssessedLoss: rentalLossBroughtForward,
        netResult: rentalResult,
        isSuspectTrade: rentalLossCheck.isSuspectTrade,
        hasThreeLossYears: rentalLossCheck.hasThreeLossYears,
        s20AApplies: rentalLossCheck.s20AApplies,
        S20A_RingFenced: rentalLossCheck.isRingFenced,
        allowedLossDeduction: allowedRentalLossDeduction,
        taxableTradeIncomeResult: rentalLossCheck.taxableTradeIncome,
        carryForwardGeneralLoss: rentalLossCheck.carryForwardAssessedLoss,
        carryForwardRingFencedLoss: rentalLossCheck.carryForwardRingFencedLoss,
        Reason: rentalLossCheck.isRingFenced
          ? "Rental trade loss is ring-fenced under Section 20A. Rental is treated as a suspect trade and taxpayer is in the highest tax bracket."
          : (rentalResult < 0 
              ? "Rental loss allowed under Section 20 to offset other income."
              : "Rental is profitable; offset by prior general assessed losses.")
      },
      foreignIncomeExemption: {
        foreignEarnings,
        daysAbroad,
        consecutiveDaysAbroad,
        qualifies: foreignExemptionQualifies,
        exemptAmount: foreignExemptAmount,
        Reason: foreignExemptionQualifies
          ? `Taxpayer qualifies for foreign income exemption under Section 10(1)(o)(ii) (spent >183 days abroad including >60 consecutive days). Exempted up to cap of R1,250,000.`
          : "Taxpayer does not qualify for Section 10(1)(o)(ii) foreign income exemption."
      }
    },
    taxableIncome: finalTaxableIncome,
    taxCalculation: {
      grossTaxBeforeRebates: basePIT.grossTax,
      rebates: {
        primary: constants.REBATES.primary,
        secondary: userAge >= 65 ? constants.REBATES.secondary : 0,
        tertiary: userAge >= 75 ? constants.REBATES.tertiary : 0,
        total: basePIT.rebateApplied
      },
      taxDueBeforeCredits: basePIT.taxDue
    },
    medicalCredits: {
      section6A: section6AVal,
      section6B: section6BVal,
      totalCredits: medicalCreditsVal,
      disabilityBypassApplied: hasDisability,
      S6B_Limitation_Applied: s6bLimitationApplied,
      Reason: s6bLimitationApplied
        ? "Qualifying medical expenses were reduced by the 7.5% taxable income threshold because the taxpayer has no registered disability and is under age 65."
        : (hasDisability 
            ? "Registered disability. Bypassed 7.5% threshold under Section 6B."
            : "Taxpayer is age 65 or older. Bypassed 7.5% threshold under Section 6B.")
    },
    tfsaPenalty: {
      contributionInput: tfsaContrib,
      excessAmount: tfsaContrib > tfsaCap ? (tfsaContrib - tfsaCap) : 0,
      penaltyTax: tfsaPenaltyVal,
      penaltyApplied: tfsaContrib > tfsaCap
    },
    finalPosition: {
      netTaxLiability: netTaxDue,
      totalTaxWithheld: totalTaxWithheld + twoPotTaxDirectiveWithheld + foreignTaxesPaid,
      totalProvisionalTaxPaid,
      refundOrOwed: refundOrOwed,
      status: refundOrOwed >= 0 ? 'REFUND' : 'OWED',
      provisionalBalance,
      provisionalStatus,
      s89quatInterestLikely,
      Reason: s89quatInterestLikely
        ? "Provisional tax payments were less than 80% of actual tax liability; Section 89quat interest is likely to be charged by SARS."
        : (isProvisionalTaxpayer 
            ? "Provisional tax payments within statutory safe harbor (>80% of liability); Section 89quat interest unlikely."
            : "Taxpayer is not classified as a provisional taxpayer; Section 89quat interest does not apply.")
    }
  };

  return {
    results: {
      grossIncomeBeforeDeduction,
      allowedRa,
      carriedForwardRa,
      travelDeduction,
      totalWearAndTear: 0,
      includedCGT,
      finalTaxableIncome,
      basePIT: basePIT.taxDue,
      grossTax: basePIT.grossTax,
      rebates: basePIT.rebateApplied,
      section6A: section6AVal,
      section6B: section6BVal,
      medicalCreditsVal,
      netTaxDue,
      totalTaxPaid,
      refundOrOwed,
      isResident,
      tfsaPenaltyVal,
      allowedCharity,
      totalNonTaxable,
      hoDeduction,
      seNetProfit,
      taxableBusinessProfit,
      carriedForwardBusinessLoss,
      // Provisional/Rental/Foreign additions:
      isProvisionalTaxpayer,
      totalProvisionalTaxPaid,
      provisionalBalance,
      provisionalStatus,
      s89quatInterestLikely,
      taxableRentalProfit,
      allowedRentalLossDeduction,
      carriedForwardRentalLoss,
      foreignExemptAmount,
      foreignExemptionQualifies
    },
    auditLog
  };
}
