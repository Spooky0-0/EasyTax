/**
 * South African Revenue Service (SARS) Tax Parameter Dictionary
 * Separates annual tax rules/rates from computational engine logic.
 */

export const TAX_YEARS = {
  Y2026: '2025/2026', // March 1, 2025 - Feb 28, 2026
  Y2027: '2026/2027'  // March 1, 2026 - Feb 28, 2027
};

export const TAX_SETTINGS = {
  raLimitY2026: 350000,
  raLimitY2027: 430000,
  tfsaCapY2026: 36000,
  tfsaCapY2027: 46000,
};

export function updateTaxSettings(newSettings) {
  Object.assign(TAX_SETTINGS, newSettings);
}

// 4. Transfer Duty Brackets (Property Purchases) - Global / Year-independent
export const TRANSFER_DUTY_BRACKETS = [
  { limit: 1210000, base: 0, rate: 0.00, threshold: 0 },
  { limit: 1663800, base: 0, rate: 0.03, threshold: 1210000 },
  { limit: 2329300, base: 13614, rate: 0.06, threshold: 1663800 },
  { limit: 2994800, base: 53544, rate: 0.08, threshold: 2329300 },
  { limit: 13310000, base: 106784, rate: 0.11, threshold: 2994800 },
  { limit: Infinity, base: 1241456, rate: 0.13, threshold: 13310000 }
];

// Wear and Tear lifespans - Global / Year-independent
export const WEAR_AND_TEAR_ASSETS = {
  COMPUTERS: { label: 'Computers, Laptops & Smartphones', lifeYears: 3 },
  SOFTWARE: { label: 'Computer Software (Purchased)', lifeYears: 2 },
  WEBSITES: { label: 'Websites & Web Portals', lifeYears: 5 },
  PASSENGER_VEHICLE: { label: 'Passenger Vehicle', lifeYears: 5 },
  BAKKIE: { label: 'Bakkie / Utility Delivery Vehicle (Commercial)', lifeYears: 4 },
  OFFICE_FURNITURE: { label: 'Office Furniture & Equipment', lifeYears: 6 }
};

export const TAX_CONSTANTS = {
  [TAX_YEARS.Y2026]: {
    get RA_LIMIT() { return TAX_SETTINGS.raLimitY2026; },
    get TFSA_CAP() { return TAX_SETTINGS.tfsaCapY2026; },
    
    PIT_BRACKETS: [
      { limit: 237100, base: 0, rate: 0.18, threshold: 0 },
      { limit: 370500, base: 42678, rate: 0.26, threshold: 237100 },
      { limit: 512800, base: 77362, rate: 0.31, threshold: 370500 },
      { limit: 673000, base: 121475, rate: 0.36, threshold: 512800 },
      { limit: 857900, base: 179147, rate: 0.39, threshold: 673000 },
      { limit: 1817000, base: 251258, rate: 0.41, threshold: 857900 },
      { limit: Infinity, base: 644489, rate: 0.45, threshold: 1817000 }
    ],
    
    REBATES: { primary: 17235, secondary: 9444, tertiary: 3145 },
    
    THRESHOLDS: { under65: 95750, age65to74: 148217, age75plus: 165689 },
    
    SBC_BRACKETS: [
      { limit: 95750, base: 0, rate: 0.00, threshold: 0 },
      { limit: 365000, base: 0, rate: 0.07, threshold: 95750 },
      { limit: 550000, base: 18848, rate: 0.21, threshold: 365000 },
      { limit: Infinity, base: 57698, rate: 0.27, threshold: 550000 }
    ],
    
    TURNOVER_BRACKETS: [
      { limit: 335000, base: 0, rate: 0.00, threshold: 0 },
      { limit: 500000, base: 0, rate: 0.01, threshold: 335000 },
      { limit: 750000, base: 1650, rate: 0.02, threshold: 500000 },
      { limit: 1000000, base: 6650, rate: 0.03, threshold: 750000 }
    ],
    
    TRAVEL_COST_SCALE: [
      { limit: 100000, fixed: 33343, fuel: 115.6, maintenance: 42.7 },
      { limit: 200000, fixed: 59554, fuel: 129.0, maintenance: 53.4 },
      { limit: 300000, fixed: 85817, fuel: 140.2, maintenance: 59.0 },
      { limit: 400000, fixed: 107824, fuel: 150.3, maintenance: 64.8 },
      { limit: 500000, fixed: 129833, fuel: 160.4, maintenance: 76.5 },
      { limit: 600000, fixed: 152783, fuel: 184.0, maintenance: 89.9 },
      { limit: 700000, fixed: 175733, fuel: 190.2, maintenance: 111.8 },
      { limit: 800000, fixed: 198683, fuel: 213.1, maintenance: 130.6 },
      { limit: Infinity, fixed: 198683, fuel: 213.1, maintenance: 130.6 }
    ],
    
    MEDICAL_CREDITS: { member: 364, firstDep: 364, addDep: 246 },
    
    TRAVEL_SIMPLIFIED_RATE: 4.76,
    TRAVEL_DEPRECIATION_CAP: 800000,
    
    DONATIONS_EXEMPTION: { natural: 100000, other: 10000 },
    
    CGT_EXCLUSION: { standard: 40000, death: 300000 },
    
    ASSESSED_LOSS_MAX_BRACKET_THRESHOLD: 1817000,
    
    ACCOMMODATION_ABATEMENT: 95750,
    
    SUBSISTENCE_MEALS: 548,
    SUBSISTENCE_INCIDENTALS: 169
  },
  [TAX_YEARS.Y2027]: {
    get RA_LIMIT() { return TAX_SETTINGS.raLimitY2027; },
    get TFSA_CAP() { return TAX_SETTINGS.tfsaCapY2027; },
    
    PIT_BRACKETS: [
      { limit: 245100, base: 0, rate: 0.18, threshold: 0 },
      { limit: 383100, base: 44118, rate: 0.26, threshold: 245100 },
      { limit: 530200, base: 79998, rate: 0.31, threshold: 383100 },
      { limit: 695800, base: 125599, rate: 0.36, threshold: 530200 },
      { limit: 887000, base: 185215, rate: 0.39, threshold: 695800 },
      { limit: 1878600, base: 259783, rate: 0.41, threshold: 887000 },
      { limit: Infinity, base: 666339, rate: 0.45, threshold: 1878600 }
    ],
    
    REBATES: { primary: 17820, secondary: 9765, tertiary: 3249 },
    
    THRESHOLDS: { under65: 99000, age65to74: 153250, age75plus: 171300 },
    
    SBC_BRACKETS: [
      { limit: 99000, base: 0, rate: 0.00, threshold: 0 },
      { limit: 365000, base: 0, rate: 0.07, threshold: 99000 },
      { limit: 550000, base: 18620, rate: 0.21, threshold: 365000 },
      { limit: Infinity, base: 57470, rate: 0.27, threshold: 550000 }
    ],
    
    TURNOVER_BRACKETS: [
      { limit: 600000, base: 0, rate: 0.00, threshold: 0 },
      { limit: 950000, base: 0, rate: 0.01, threshold: 600000 },
      { limit: 1400000, base: 3500, rate: 0.02, threshold: 950000 },
      { limit: 2300000, base: 12500, rate: 0.03, threshold: 1400000 }
    ],
    
    TRAVEL_COST_SCALE: [
      { limit: 115000, fixed: 38344, fuel: 132.9, maintenance: 49.1 },
      { limit: 230000, fixed: 68487, fuel: 148.4, maintenance: 61.4 },
      { limit: 345000, fixed: 98689, fuel: 161.2, maintenance: 67.8 },
      { limit: 460000, fixed: 125393, fuel: 173.4, maintenance: 74.0 },
      { limit: 575000, fixed: 152097, fuel: 185.5, maintenance: 86.9 },
      { limit: 690000, fixed: 180078, fuel: 212.8, maintenance: 102.0 },
      { limit: 805000, fixed: 208106, fuel: 216.5, maintenance: 114.5 },
      { limit: 920000, fixed: 237679, fuel: 220.1, maintenance: 126.9 },
      { limit: Infinity, fixed: 237679, fuel: 220.1, maintenance: 126.9 }
    ],
    
    MEDICAL_CREDITS: { member: 376, firstDep: 376, addDep: 254 },
    
    TRAVEL_SIMPLIFIED_RATE: 4.95,
    TRAVEL_DEPRECIATION_CAP: 920000,
    
    DONATIONS_EXEMPTION: { natural: 150000, other: 20000 },
    
    CGT_EXCLUSION: { standard: 50000, death: 440000 },
    
    ASSESSED_LOSS_MAX_BRACKET_THRESHOLD: 1878600,
    
    ACCOMMODATION_ABATEMENT: 99000,
    
    SUBSISTENCE_MEALS: 596,
    SUBSISTENCE_INCIDENTALS: 184
  }
};
