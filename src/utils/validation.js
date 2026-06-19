import { z } from 'zod';

/**
 * Validates a South African ID Number using the Luhn Algorithm.
 * SA ID format: YYMMDDSSSSCAZ
 * - YYMMDD: Date of birth
 * - SSSS: Gender (0-4999 female, 5000-9999 male)
 * - C: Citizenship (0 for SA Citizen, 1 for Foreign National / Permanent Resident)
 * - A: Usually 8 or 9 (historically classification, now 8 is common)
 * - Z: Check digit
 */
export function validateSaId(id) {
  if (!id || typeof id !== 'string') return false;
  const cleaned = id.replace(/\D/g, '');
  if (cleaned.length !== 13) return false;

  const year = parseInt(cleaned.substring(0, 2), 10);
  const month = parseInt(cleaned.substring(2, 4), 10);
  const day = parseInt(cleaned.substring(4, 6), 10);

  if (month < 1 || month > 12 || day < 1 || day > 31) return false;

  // Luhn Algorithm check
  let sum = 0;
  for (let i = 0; i < 13; i++) {
    let digit = parseInt(cleaned.charAt(i), 10);
    if (i % 2 === 1) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
  }
  return sum % 10 === 0;
}

/**
 * Sanitizes ZAR currency input strings (e.g., "R 10,000.50" -> 10000.5)
 */
export function sanitizeCurrency(val) {
  if (val === undefined || val === null) return 0;
  if (typeof val === 'number') return Math.max(0, val);
  
  let s = String(val).trim();
  if (!s) return 0;
  
  // Strip currency symbols, commas, spaces
  s = s.replace(/[R$\s,]/g, '');
  const parsed = parseFloat(s);
  
  if (isNaN(parsed) || parsed < 0) return 0;
  return parsed;
}

// 1. Profile Validation Schema (citizenship-aware)
export const profileSchema = z.object({
  fullName: z.string().min(2, "Full Name must be at least 2 characters"),
  citizenship: z.enum(["SA_Citizen", "Foreign_National"]),
  idNumber: z.string().optional().or(z.literal("")),
  passportNumber: z.string().optional().or(z.literal("")),
  bankName: z.string().min(2, "Bank Name must be at least 2 characters"),
  accountNumber: z.string().regex(/^\d{5,15}$/, "Account Number must be between 5 and 15 digits"),
  branchCode: z.string().regex(/^\d{6}$/, "Branch Code must be exactly 6 digits"),
  taxId: z.string().regex(/^\d{10}$/, "SARS Tax Reference Number must be exactly 10 digits").optional().or(z.literal(""))
}).refine((data) => {
  if (data.citizenship === 'SA_Citizen') {
    return !!data.idNumber && validateSaId(data.idNumber);
  }
  return true;
}, {
  message: "Invalid South African ID Number (failed Luhn algorithm check)",
  path: ["idNumber"]
}).refine((data) => {
  if (data.citizenship === 'Foreign_National') {
    return !!data.passportNumber && data.passportNumber.trim().length >= 6;
  }
  return true;
}, {
  message: "Passport Number is required and must be at least 6 alphanumeric characters",
  path: ["passportNumber"]
});

// 2. CSV Row Validation Schema
export const csvRowSchema = z.object({
  date: z.string().min(1, "Date is required"),
  description: z.string().min(1, "Description is required"),
  amount: z.union([z.number(), z.string()]).transform((val, ctx) => {
    if (typeof val === 'number') return val;
    
    let s = String(val).trim();
    let isNegative = false;
    if (s.endsWith('-')) {
      isNegative = true;
      s = s.substring(0, s.length - 1);
    }
    
    s = s.replace(/[R$\s,]/g, '');
    const parsed = parseFloat(s);
    if (isNaN(parsed)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Amount must be a valid number"
      });
      return z.NEVER;
    }
    
    return isNegative ? -parsed : parsed;
  })
});

// 3. Tax Input Schema
export const taxInputSchema = z.number({
  invalid_type_error: "Must be a number"
}).min(0, "Must be a positive value");
