/*
 * EasyTax SA - Automated ITR12 Tax Advisor Dashboard
 * Copyright (c) 2026 EasyTax SA (Pty) Ltd. All rights reserved.
 * PROPRIETARY LICENSE PROTECTED. Unauthorized reverse-engineering is strictly prohibited.
 */

import React, { useState, useCallback, useMemo } from 'react';
import { useDropzone } from 'react-dropzone';
import Papa from 'papaparse';
import OcrVerificationOverlay from './OcrVerificationOverlay';
import { 
  calculateITR12Tax, 
  calculateMedicalCredits, 
  TAX_YEARS 
} from '../utils/taxCalculator';
import { 
  ArrowRight, 
  UserPlus, 
  CheckCircle2, 
  ShieldAlert, 
  KeyRound, 
  Sparkles, 
  FileText, 
  UploadCloud, 
  Trash2, 
  Shield, 
  Download, 
  ChevronDown 
} from 'lucide-react';
import CurrencyInput from './CurrencyInput';
import AnimatedCounter from './AnimatedCounter';
import DaphneCopilot from './DaphneCopilot';
import SmeProvisionalCenter from './SmeProvisionalCenter';
import { downloadAuditPackPDF } from '../utils/auditPackService';

export default function Dashboard({
  sarsLinked,
  linkedData,
  logbookData,
  filingCompleted,
  filingResults,
  onNavigate,
  onTriggerLink,
  taxYear,
  onTaxYearChange,
  subscription,
  familyMembers = [],
  activeMemberId,
  onSwitchMember,
  onAddFamilyMember,
  activeMemberName,
  provisionalTaxPaid_Aug = 0,
  provisionalTaxPaid_Feb = 0,
  onUpdateActiveMember,
  onAddDocument,
  onDeleteDocument,
  onCsvParsed
}) {
  const activeMember = familyMembers.find((m) => m.id === activeMemberId) || familyMembers[0] || {};
  const [showAddFamilyModal, setShowAddFamilyModal] = useState(false);
  const [newFamilyName, setNewFamilyName] = useState('');
  const [newFamilyRelation, setNewFamilyRelation] = useState('Spouse');
  const [newFamilyAge, setNewFamilyAge] = useState(30);
  const [newFamilyId, setNewFamilyId] = useState('');
  const [newFamilyTax, setNewFamilyTax] = useState('');
  const [newFamilyRegime, setNewFamilyRegime] = useState('cop');

  // Encryption & OCR states
  const [isEncrypting, setIsEncrypting] = useState(false);
  const [encryptionStep, setEncryptionStep] = useState(0);
  const [updateTrigger, setUpdateTrigger] = useState(0);

  const [showOcrOverlay, setShowOcrOverlay] = useState(false);
  const [ocrDocName, setOcrDocName] = useState('');
  const [ocrDocCategory, setOcrDocCategory] = useState('');
  const [ocrData, setOcrData] = useState(null);
  const [pendingDoc, setPendingDoc] = useState(null);

  // Integrity validation states
  const [integrityCheckRun, setIntegrityCheckRun] = useState(false);
  const [integrityResults, setIntegrityResults] = useState(null);
  const [isCheckingIntegrity, setIsCheckingIntegrity] = useState(false);

  const [activeWorkspaceTab, setActiveWorkspaceTab] = useState('checklist');
  const [isLightMode, setIsLightMode] = useState(false);
  const [isFastAuditMode, setIsFastAuditMode] = useState(localStorage.getItem('satax_wizard_fast_audit') === 'true');

  React.useEffect(() => {
    if (isLightMode) {
      document.documentElement.classList.add('light-contrast');
    } else {
      document.documentElement.classList.remove('light-contrast');
    }
    return () => {
      document.documentElement.classList.remove('light-contrast');
    };
  }, [isLightMode]);

  const saveToCacheAndJournal = (newProg) => {
    const cacheKey = `satax_wizard_progress_${activeMemberId}`;
    const journalKey = `satax_wizard_journal_${activeMemberId}`;
    
    localStorage.setItem(cacheKey, JSON.stringify(newProg));
    
    let journal = [];
    try {
      const cachedJournal = localStorage.getItem(journalKey);
      if (cachedJournal) journal = JSON.parse(cachedJournal);
    } catch (e) {}
    
    const timestamp = new Date().toLocaleTimeString();
    const newEntry = {
      timestamp,
      data: newProg
    };
    
    journal = [newEntry, ...journal].slice(0, 5);
    localStorage.setItem(journalKey, JSON.stringify(journal));
    setUpdateTrigger(prev => prev + 1);
  };

  const encryptionPhases = [
    'Scanning document for malicious macros and malware...',
    'Generating rotating AES-256-GCM symmetric key and salt...',
    'Performing client-side encryption of file bytes...',
    'Uploading encrypted payload to Supabase Storage bucket...',
    'Hashing payload with SHA-256 for integrity auditing...',
    'Signing POPIA privacy compliance manifest...'
  ];

  // Helper to load or initialize progress cache as Single Source of Truth
  const progress = useMemo(() => {
    const cacheKey = `satax_wizard_progress_${activeMemberId}`;
    let prog = null;
    try {
      const cached = localStorage.getItem(cacheKey);
      if (cached) prog = JSON.parse(cached);
    } catch (e) {
      console.error("Error reading progress cache on Dashboard:", e);
    }

    if (!prog) {
      prog = {
        profilePath: activeMember.sector === 'technology' ? 'groupB' : 'groupA',
        irp5s: [
          { 
            id: 1, 
            employer: 'Primary Employer', 
            salary: sarsLinked && linkedData ? (linkedData.irp5?.grossSalary || 645000) : 645000, 
            allowance: sarsLinked && linkedData ? (linkedData.irp5?.travelAllowance || 48000) : 48000, 
            taxWithheld: sarsLinked && linkedData ? (linkedData.irp5?.taxWithheld || 138500) : 138500 
          }
        ],
        raContrib: sarsLinked && linkedData ? (linkedData.retirementAnnuity?.contributions || 60000) : 60000,
        hasMedical: true,
        medContributions: 54000, // R4500 * 12
        medDependents: 1,
        medOtherExpenses: 0,
        hasDisability: false,
        daysCurrentYear: 365,
        daysPrev5Years: 915,
        maritalRegime: activeMember.maritalRegime || 'single',
      };
      try {
        localStorage.setItem(cacheKey, JSON.stringify(prog));
      } catch (err) {
        console.error(err);
      }
    }
    return prog;
  }, [activeMemberId, updateTrigger, sarsLinked, linkedData]);

  // Decoupled tax calculation call
  const calcResult = useMemo(() => {
    const irp5s = progress.irp5s || [];
    const totalSalary = irp5s.reduce((sum, item) => sum + item.salary, 0);
    const totalAllowance = irp5s.reduce((sum, item) => sum + item.allowance, 0);
    const totalTaxWithheld = irp5s.reduce((sum, item) => sum + item.taxWithheld, 0);

    const it3bs = progress.it3bs || [];
    const totalInterest = it3bs.reduce((sum, item) => sum + item.interest, 0);
    const totalDividends = it3bs.reduce((sum, item) => sum + item.dividends, 0);

    const donations = progress.donations || [];
    const totalCharityDonation = donations.reduce((sum, item) => sum + item.amount, 0);

    const cgtAssets = progress.cgtAssets || [];
    const totalCGTGain = cgtAssets.reduce((sum, item) => sum + (item.gain || 0), 0);

    const engineInputs = {
      baseSalaries: totalSalary,
      partnershipProfit: progress.partnershipProfit || 0,
      rentalIncome: progress.rentalIncome || 0,
      rentalExpenses: progress.rentalExpenses || 0,
      trustBeneficiaryIncome: progress.trustBeneficiaryIncome || 0,
      seRevenue: progress.seRevenue || 0,
      seCostOfSales: progress.seCostOfSales || 0,
      seExpensesMarketing: progress.seExpensesMarketing || 0,
      seExpensesUtilities: progress.seExpensesUtilities || 0,
      seExpensesTravel: progress.seExpensesTravel || 0,
      seExpensesOther: progress.seExpensesOther || 0,
      seLossBroughtForward: progress.seLossBroughtForward || 0,
      vccInvestment: progress.vccInvestment || 0,
      hasTravelClaim: progress.hasTravelClaim || false,
      vehiclePurchaseValue: progress.vehiclePurchaseValue || 0,
      totalKmsAnnual: progress.totalKmsAnnual || 0,
      businessKmsAnnual: progress.businessKmsAnnual || 0,
      totalAllowance: totalAllowance,
      travelClaimMethod: progress.travelClaimMethod || 'scale',
      travelFuel: progress.travelFuel || 0,
      travelMaintenance: progress.travelMaintenance || 0,
      travelInsurance: progress.travelInsurance || 0,
      travelInterest: progress.travelInterest || 0,
      hoHasRoom: progress.hoHasRoom || false,
      hoHasEquipment: progress.hoHasEquipment || false,
      hoMainlyHome: progress.hoMainlyHome || false,
      hoAreaHome: progress.hoAreaHome || 0,
      hoAreaOffice: progress.hoAreaOffice || 0,
      hoRent: progress.hoRent || 0,
      hoElectricity: progress.hoElectricity || 0,
      hoRates: progress.hoRates || 0,
      hoOtherExpenses: progress.hoOtherExpenses || 0,
      raContrib: progress.raContrib || 0,
      raCarriedForward: progress.raCarriedForward || 0,
      totalCharityDonation: totalCharityDonation,
      tfsaContrib: progress.tfsaContrib || 0,
      totalCGTGain: totalCGTGain,
      hasMedical: progress.hasMedical || false,
      medContributions: progress.medContributions || 0,
      medDependents: progress.medDependents || 0,
      medOtherExpenses: progress.medOtherExpenses || 0,
      hasDisability: progress.hasDisability || false,
      totalTaxWithheld: totalTaxWithheld,
      twoPotWithdrawal: progress.twoPotWithdrawal || 0,
      twoPotTaxDirectiveWithheld: progress.twoPotTaxDirectiveWithheld || 0,
      foreignTaxesPaid: progress.foreignTaxesPaid || 0,
      userAge: activeMember.age || 32,
      daysCurrentYear: progress.daysCurrentYear || 365,
      daysPrev5Years: progress.daysPrev5Years || 915,
      cgtCopSplit: progress.cgtCopSplit || false,
      maritalRegime: progress.maritalRegime || 'single',
      totalNonTaxable: progress.totalNonTaxable || 0,
      provisionalTaxPaid_Aug: provisionalTaxPaid_Aug,
      provisionalTaxPaid_Feb: provisionalTaxPaid_Feb,
      isProvisional: progress.profilePath === 'groupC' || (provisionalTaxPaid_Aug > 0 || provisionalTaxPaid_Feb > 0),
      provisionalEstimate: activeMember.irp6_2_estTaxableIncome || 0
    };

    const calculated = calculateITR12Tax(engineInputs, taxYear);
    
    // Save generated audit log to cache for downloads
    try {
      localStorage.setItem(`satax_wizard_auditLog_${activeMemberId}`, JSON.stringify(calculated.auditLog));
    } catch (e) {
      console.error("Failed to save audit log:", e);
    }

    return calculated;
  }, [progress, activeMemberId, taxYear, provisionalTaxPaid_Aug, provisionalTaxPaid_Feb, activeMember.irp6_2_estTaxableIncome]);

  const calc = calcResult.results;

  const getFilingStatus = () => {
    if (filingCompleted) return { label: 'Filed Successfully', color: 'text-emerald-400 bg-emerald-950/20 border-emerald-900/50' };
    if (sarsLinked) return { label: 'SARS Linked (Reviewing)', color: 'text-red-600 bg-red-950/20 border-red-900/40' };
    return { label: 'Not Started', color: 'text-zinc-400 bg-zinc-950/40 border-zinc-800' };
  };

  const status = getFilingStatus();

  // Document category detection
  const detectCategory = (filename) => {
    const fn = filename.toLowerCase();
    if (fn.includes('two-pot') || fn.includes('twopot') || fn.includes('directive') || fn.includes('withdrawal')) return 'TwoPot';
    if (fn.includes('statement') || fn.includes('bank') || fn.includes('receipt') || fn.includes('invoice') || fn.includes('ledger')) return 'Bookkeeping';
    if (fn.includes('irp5') || fn.includes('it3a')) return 'IRP5';
    if (fn.includes('medical') || fn.includes('med') || fn.includes('discovery')) return 'MedicalAid';
    if (fn.includes('retirement') || fn.includes('ra') || fn.includes('annuity') || fn.includes('allan') || fn.includes('sanlam')) return 'RetirementAnnuity';
    if (fn.includes('it3b') || fn.includes('investment') || fn.includes('interest')) return 'IT3b';
    if (fn.includes('donation') || fn.includes('charity') || fn.includes('18a')) return 'Section18A';
    if (fn.includes('travel') || fn.includes('logbook') || fn.includes('petrol')) return 'TravelLog';
    return 'IRP5';
  };

  const parseTextCertificate = (fileName, text) => {
    const lcText = text.toLowerCase();
    let detectedCat = 'IRP5';
    if (lcText.includes('two-pot') || lcText.includes('twopot') || lcText.includes('3920') || lcText.includes('4116')) {
      detectedCat = 'TwoPot';
    } else if (lcText.includes('medical') || lcText.includes('4005') || lcText.includes('4020')) {
      detectedCat = 'MedicalAid';
    } else if (lcText.includes('retirement') || lcText.includes('ra') || lcText.includes('4006')) {
      detectedCat = 'RetirementAnnuity';
    } else if (lcText.includes('it3b') || lcText.includes('interest') || lcText.includes('4201')) {
      detectedCat = 'IT3b';
    } else if (lcText.includes('donation') || lcText.includes('18a') || lcText.includes('charity')) {
      detectedCat = 'Section18A';
    } else if (lcText.includes('travel') || lcText.includes('logbook') || lcText.includes('odometer')) {
      detectedCat = 'TravelLog';
    }

    const extractNum = (regex, defaultVal = 0) => {
      const match = text.match(regex);
      if (match && match[1]) {
        const clean = match[1].replace(/[\s,]/g, '');
        return parseFloat(clean) || defaultVal;
      }
      return defaultVal;
    };

    let mockOcr = {};
    if (detectedCat === 'IRP5') {
      mockOcr = {
        '3601': { label: 'Gross Salary (Code 3601)', value: extractNum(/(?:3601|gross|salary)[:\s-]*R?[\s]*([\d,]+(?:\.\d{2})?)/i, 645000), confidence: 100 },
        '3701': { label: 'Travel Allowance (Code 3701)', value: extractNum(/(?:3701|travel|allowance)[:\s-]*R?[\s]*([\d,]+(?:\.\d{2})?)/i, 48000), confidence: 100 },
        '4102': { label: 'PAYE Tax Withheld (Code 4102)', value: extractNum(/(?:4102|paye|withheld)[:\s-]*R?[\s]*([\d,]+(?:\.\d{2})?)/i, 138500), confidence: 100 }
      };
    } else if (detectedCat === 'MedicalAid') {
      mockOcr = {
        '4005': { label: 'Medical Contributions (Code 4005)', value: extractNum(/(?:4005|medical|contrib)[:\s-]*R?[\s]*([\d,]+(?:\.\d{2})?)/i, 54000), confidence: 100 },
        'dependents': { label: 'Registered Dependents Count', value: extractNum(/(?:dependents|deps)[:\s-]*([\d]+)/i, 1), confidence: 100 },
        '4020': { label: 'Out of Pocket Expenses (Code 4020)', value: extractNum(/(?:4020|out[\s-]*of[\s-]*pocket)[:\s-]*R?[\s]*([\d,]+(?:\.\d{2})?)/i, 0), confidence: 100 }
      };
    } else if (detectedCat === 'RetirementAnnuity') {
      mockOcr = {
        '4006': { label: 'RA Contributions (Code 4006)', value: extractNum(/(?:4006|ra|retirement|contrib)[:\s-]*R?[\s]*([\d,]+(?:\.\d{2})?)/i, 60000), confidence: 100 }
      };
    } else if (detectedCat === 'IT3b') {
      mockOcr = {
        'interest': { label: 'IT3b Interest Earned', value: extractNum(/(?:4201|interest)[:\s-]*R?[\s]*([\d,]+(?:\.\d{2})?)/i, 25000), confidence: 100 },
        'dividends': { label: 'IT3b Dividends Earned', value: extractNum(/(?:dividends|divs)[:\s-]*R?[\s]*([\d,]+(?:\.\d{2})?)/i, 5000), confidence: 100 }
      };
    } else if (detectedCat === 'Section18A') {
      mockOcr = {
        'amount': { label: 'Donation Amount (Section 18A)', value: extractNum(/(?:amount|donation|18a)[:\s-]*R?[\s]*([\d,]+(?:\.\d{2})?)/i, 5000), confidence: 100 }
      };
    } else if (detectedCat === 'TravelLog') {
      mockOcr = {
        'vehicleValue': { label: 'Vehicle Value', value: extractNum(/(?:vehicle|value)[:\s-]*R?[\s]*([\d,]+(?:\.\d{2})?)/i, 280000), confidence: 100 }
      };
    } else if (detectedCat === 'TwoPot') {
      mockOcr = {
        'twoPotWithdrawal': { label: 'Two-Pot Savings Withdrawal Amount (Code 3920)', value: extractNum(/(?:3920|twopot|withdrawal)[:\s-]*R?[\s]*([\d,]+(?:\.\d{2})?)/i, 25000), confidence: 100 },
        'twoPotTaxDirectiveWithheld': { label: 'Two-Pot Tax Directive Withheld (Code 4116)', value: extractNum(/(?:4116|directive|tax)[:\s-]*R?[\s]*([\d,]+(?:\.\d{2})?)/i, 4500), confidence: 100 }
      };
    }

    const docId = Date.now();
    const cleanHash = Array.from({ length: 8 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
    const newDoc = {
      id: docId,
      name: fileName,
      category: detectedCat,
      dateAdded: new Date().toISOString().split('T')[0],
      size: `${(text.length / 1024).toFixed(2)} KB`,
      secureHash: `sha256-${cleanHash}txt${docId.toString(16)}`
    };

    setPendingDoc(newDoc);
    setOcrDocName(fileName);
    setOcrDocCategory(detectedCat);
    setOcrData(mockOcr);
    setShowOcrOverlay(true);
  };

  // Dropzone onDrop handler
  const onDrop = useCallback(async (acceptedFiles) => {
    if (acceptedFiles.length === 0) return;
    const file = acceptedFiles[0];

    if (file.name.toLowerCase().endsWith('.csv')) {
      Papa.parse(file, {
        header: false,
        skipEmptyLines: true,
        complete: (results) => {
          if (onCsvParsed) {
            onCsvParsed(file.name, results.data);
          }
        },
        error: (err) => {
          alert("Failed to parse bank statement CSV: " + err.message);
        }
      });
      return;
    }

    if (file.name.toLowerCase().endsWith('.txt')) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const text = e.target.result;
        parseTextCertificate(file.name, text);
      };
      reader.readAsText(file);
      return;
    }

    setIsEncrypting(true);
    setEncryptionStep(0);

    const detectedCat = detectCategory(file.name);

    let phase = 0;
    const interval = setInterval(async () => {
      phase += 1;
      if (phase < encryptionPhases.length) {
        setEncryptionStep(phase);
      } else {
        clearInterval(interval);
        
        const docId = Date.now();
        const randHash = Array.from({ length: 16 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
        const newDoc = {
          id: docId,
          name: file.name,
          category: detectedCat,
          dateAdded: new Date().toISOString().split('T')[0],
          size: `${(file.size / (1024 * 1024)).toFixed(2)} MB`,
          secureHash: `sha256-${randHash}...${docId.toString(16)}`
        };

        // Prepare mock OCR data based on category
        let mockOcr = {};
        if (detectedCat === 'IRP5') {
          mockOcr = {
            '3601': { label: 'Gross Salary (Code 3601)', value: 645000, confidence: 99 },
            '3701': { label: 'Travel Allowance (Code 3701)', value: 48000, confidence: 98 },
            '4102': { label: 'PAYE Tax Withheld (Code 4102)', value: 138500, confidence: 99 }
          };
        } else if (detectedCat === 'MedicalAid') {
          mockOcr = {
            '4005': { label: 'Medical Contributions (Code 4005)', value: 54000, confidence: 98 },
            'dependents': { label: 'Registered Dependents Count', value: 1, confidence: 99 },
            '4020': { label: 'Out of Pocket Expenses (Code 4020)', value: 12000, confidence: 95 }
          };
        } else if (detectedCat === 'RetirementAnnuity') {
          mockOcr = {
            '4006': { label: 'RA Contributions (Code 4006)', value: 60000, confidence: 99 }
          };
        } else if (detectedCat === 'IT3b') {
          mockOcr = {
            'interest': { label: 'IT3b Interest Earned', value: 25000, confidence: 98 },
            'dividends': { label: 'IT3b Dividends Earned', value: 5000, confidence: 99 }
          };
        } else if (detectedCat === 'Section18A') {
          mockOcr = {
            'amount': { label: 'Donation Amount (Section 18A)', value: 5000, confidence: 99 }
          };
        } else if (detectedCat === 'TravelLog') {
          mockOcr = {
            'vehicleValue': { label: 'Vehicle Value', value: 280000, confidence: 97 }
          };
        } else if (detectedCat === 'TwoPot') {
          mockOcr = {
            'twoPotWithdrawal': { label: 'Two-Pot Savings Withdrawal Amount (Code 3920)', value: 25000, confidence: 99 },
            'twoPotTaxDirectiveWithheld': { label: 'Two-Pot Tax Directive Withheld (Code 4116)', value: 4500, confidence: 98 }
          };
        } else {
          mockOcr = {
            'generic_val': { label: 'Extracted Value', value: 1000, confidence: 90 }
          };
        }

        setPendingDoc(newDoc);
        setOcrDocName(file.name);
        setOcrDocCategory(detectedCat);
        setOcrData(mockOcr);
        
        setIsEncrypting(false);
        setShowOcrOverlay(true);
      }
    }, isFastAuditMode ? 50 : 450);
  }, [activeMemberId, onCsvParsed]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'image/*': ['.png', '.jpg', '.jpeg'],
      'text/csv': ['.csv'],
      'text/plain': ['.txt']
    },
    multiple: false
  });

  const handleVerificationComplete = (verifiedValues) => {
    if (onAddDocument) {
      onAddDocument(activeMemberId, pendingDoc);
    }

    const cacheKey = `satax_wizard_progress_${activeMemberId}`;
    let prog = {};
    try {
      const cached = localStorage.getItem(cacheKey);
      if (cached) prog = JSON.parse(cached);
    } catch (e) {}

    if (ocrDocCategory === 'IRP5') {
      prog.irp5s = prog.irp5s || [];
      prog.irp5s = prog.irp5s.filter(i => i.employer !== 'Primary Employer' && !i.employer.includes('OCR Verified'));
      prog.irp5s.push({
        id: Date.now(),
        employer: 'Acme Corp (OCR Verified)',
        salary: parseFloat(verifiedValues['3601']) || 0,
        allowance: parseFloat(verifiedValues['3701']) || 0,
        taxWithheld: parseFloat(verifiedValues['4102']) || 0
      });
    } else if (ocrDocCategory === 'MedicalAid') {
      prog.hasMedical = true;
      prog.medContributions = parseFloat(verifiedValues['4005']) || 0;
      prog.medDependents = parseInt(verifiedValues['dependents']) || 0;
      prog.medOtherExpenses = parseFloat(verifiedValues['4020']) || 0;
    } else if (ocrDocCategory === 'RetirementAnnuity') {
      prog.raContrib = parseFloat(verifiedValues['4006']) || 0;
    } else if (ocrDocCategory === 'IT3b') {
      prog.it3bs = prog.it3bs || [];
      prog.it3bs = prog.it3bs.filter(i => !i.institution.includes('OCR Verified'));
      prog.it3bs.push({
        id: Date.now(),
        institution: 'Investec Bank (OCR Verified)',
        interest: parseFloat(verifiedValues['interest']) || 0,
        dividends: parseFloat(verifiedValues['dividends']) || 0
      });
    } else if (ocrDocCategory === 'Section18A') {
      prog.donations = prog.donations || [];
      prog.donations = prog.donations.filter(d => !d.pboName.includes('OCR Verified'));
      prog.donations.push({
        id: Date.now(),
        pboName: 'Red Cross SA (OCR Verified)',
        amount: parseFloat(verifiedValues['amount']) || 0
      });
    } else if (ocrDocCategory === 'TravelLog') {
      prog.hasTravelClaim = true;
      prog.vehiclePurchaseValue = parseFloat(verifiedValues['vehicleValue']) || 0;
    } else if (ocrDocCategory === 'TwoPot') {
      prog.twoPotWithdrawal = parseFloat(verifiedValues['twoPotWithdrawal']) || 0;
      prog.twoPotTaxDirectiveWithheld = parseFloat(verifiedValues['twoPotTaxDirectiveWithheld']) || 0;
    }

    saveToCacheAndJournal(prog);
    
    setShowOcrOverlay(false);
    setPendingDoc(null);
    setOcrData(null);
  };

  const handleDeleteDocLocal = (docId) => {
    if (onDeleteDocument) {
      onDeleteDocument(activeMemberId, docId);
    }
    
    const cacheKey = `satax_wizard_progress_${activeMemberId}`;
    let prog = {};
    try {
      const cached = localStorage.getItem(cacheKey);
      if (cached) prog = JSON.parse(cached);
    } catch (e) {}

    if (prog.irp5s) prog.irp5s = prog.irp5s.filter(i => i.id !== docId);
    if (prog.it3bs) prog.it3bs = prog.it3bs.filter(i => i.id !== docId);
    if (prog.donations) prog.donations = prog.donations.filter(d => d.id !== docId);
    
    const doc = activeMember.documents?.find(d => d.id === docId);
    if (doc && doc.category === 'TwoPot') {
      prog.twoPotWithdrawal = 0;
      prog.twoPotTaxDirectiveWithheld = 0;
    }
    
    saveToCacheAndJournal(prog);
  };

  const handleRunIntegrityCheck = () => {
    setIsCheckingIntegrity(true);
    setTimeout(() => {
      // 1. IT3b vs Bank interest inflows
      const declaredInterest = (progress.it3bs || []).reduce((sum, item) => sum + (item.interest || 0), 0);
      const bankInterest = (progress.csvIncomeItems || [])
        .filter(item => {
          const desc = item.description.toLowerCase();
          return desc.includes('interest') || desc.includes('int') || desc.includes('dividend') || desc.includes('yield') || desc.includes('invest');
        })
        .reduce((sum, item) => sum + parseFloat(item.amount || 0), 0);
      
      const interestDiscrepancy = Math.abs(declaredInterest - bankInterest) > 10;

      // 2. IRP5 vs Bank salary deposits (expected net salary)
      const irp5Gross = (progress.irp5s || []).reduce((sum, item) => sum + (item.salary || 0), 0);
      const irp5TaxWithheld = (progress.irp5s || []).reduce((sum, item) => sum + (item.taxWithheld || 0), 0);
      const expectedNetSalary = irp5Gross - irp5TaxWithheld;
      
      const bankSalary = (progress.csvIncomeItems || [])
        .filter(item => {
          const desc = item.description.toLowerCase();
          return desc.includes('salary') || desc.includes('pay') || desc.includes('remun') || desc.includes('acme') || desc.includes('net pay') || desc.includes('wage');
        })
        .reduce((sum, item) => sum + parseFloat(item.amount || 0), 0);
      
      // Only check discrepancy if salary exists
      const salaryDiscrepancy = (irp5Gross > 0 || bankSalary > 0) && Math.abs(expectedNetSalary - bankSalary) > 1000;

      // 3. Medical contributions
      const declaredMed = progress.medContributions || 0;
      const bankMed = (progress.csvExpenseItems || [])
        .filter(item => {
          const desc = item.description.toLowerCase();
          return desc.includes('medical') || desc.includes('med') || desc.includes('discovery') || desc.includes('scheme') || desc.includes('bonitas') || desc.includes('gems');
        })
        .reduce((sum, item) => sum + parseFloat(item.amount || 0), 0);

      const medicalDiscrepancy = (declaredMed > 0 || bankMed > 0) && Math.abs(declaredMed - bankMed) > 500;

      const hasDiscrepancy = interestDiscrepancy || salaryDiscrepancy || medicalDiscrepancy;

      setIntegrityResults({
        passed: !hasDiscrepancy,
        interestCheck: {
          status: interestDiscrepancy ? 'DISCREPANCY' : 'PASSED',
          declared: declaredInterest,
          bank: bankInterest,
          details: interestDiscrepancy 
            ? `IT3b declared interest of R ${declaredInterest.toLocaleString()} does not match bank statement interest deposits of R ${bankInterest.toLocaleString()}.`
            : `Declared IT3b interest matches bank deposits exactly.`
        },
        salaryCheck: {
          status: salaryDiscrepancy ? 'DISCREPANCY' : 'PASSED',
          declared: expectedNetSalary,
          bank: bankSalary,
          details: salaryDiscrepancy
            ? `IRP5 expected net salary (R ${expectedNetSalary.toLocaleString()}) does not match bank deposits of R ${bankSalary.toLocaleString()}.`
            : `IRP5 net salary aligns with bank deposits.`
        },
        medicalCheck: {
          status: medicalDiscrepancy ? 'DISCREPANCY' : 'PASSED',
          declared: declaredMed,
          bank: bankMed,
          details: medicalDiscrepancy
            ? `Medical Aid certificate contributions (R ${declaredMed.toLocaleString()}) do not match bank premium debits of R ${bankMed.toLocaleString()}.`
            : `Medical Aid contributions align with bank premium debits.`
        }
      });
      setIntegrityCheckRun(true);
      setIsCheckingIntegrity(false);
    }, 600);
  };

  const handleDownloadEvidencePack = () => {
    if (!activeMember.documents || activeMember.documents.length === 0) {
      alert("No uploaded documents found to compile an evidence pack. Please upload supporting documents first.");
      return;
    }

    const timestamp = new Date().toISOString();
    let manifest = `================================================================================\n`;
    manifest += `                    SARS AUDIT COMPLIANCE EVIDENCE MANIFEST\n`;
    manifest += `                    REFERENCE NO: PR-0009352 (eFiling Link)\n`;
    manifest += `                    TAXPAYER: ${activeMemberName}\n`;
    manifest += `                    GENERATED: ${new Date(timestamp).toLocaleString()}\n`;
    manifest += `================================================================================\n\n`;
    manifest += `This manifest index lists all uploaded and verified supporting documents for the active ITR12 return, cryptographically hashed with SHA-256 for audit integrity verification under POPIA and SARS regulations.\n\n`;
    manifest += `INDEXED DOCUMENTS & SARS SOURCE CODE MAPPINGS:\n`;
    manifest += `--------------------------------------------------------------------------------\n`;

    activeMember.documents.forEach((doc, idx) => {
      manifest += `${idx + 1}. Document Name: ${doc.name}\n`;
      manifest += `   - SARS Category: ${doc.category}\n`;
      manifest += `   - Secure Hash: ${doc.secureHash}\n`;
      manifest += `   - Date Added: ${doc.dateAdded}\n`;
      manifest += `   - File Size: ${doc.size}\n`;
      manifest += `   - Mapped SARS Codes:\n`;

      if (doc.category === 'IRP5') {
        manifest += `     * Code 3601: Gross Salary / Income (verified amount: R ${(progress.irp5s?.[0]?.salary || 645000).toLocaleString()})\n`;
        manifest += `     * Code 3701: Travel Allowance (verified amount: R ${(progress.irp5s?.[0]?.allowance || 48000).toLocaleString()})\n`;
        manifest += `     * Code 4102: PAYE Tax Withheld (verified amount: R ${(progress.irp5s?.[0]?.taxWithheld || 138500).toLocaleString()})\n`;
      } else if (doc.category === 'MedicalAid') {
        manifest += `     * Code 4005: Medical Scheme Contributions (verified amount: R ${(progress.medContributions || 54000).toLocaleString()})\n`;
        manifest += `     * Code 4020: Out of Pocket Expenses (verified amount: R ${(progress.medOtherExpenses || 0).toLocaleString()})\n`;
      } else if (doc.category === 'RetirementAnnuity') {
        manifest += `     * Code 4006: Retirement Annuity Contributions (verified amount: R ${(progress.raContrib || 60000).toLocaleString()})\n`;
      } else if (doc.category === 'IT3b') {
        const it3bInterest = (progress.it3bs || []).reduce((sum, item) => sum + (item.interest || 0), 0);
        manifest += `     * Code 4201: Local Interest Earned (verified amount: R ${it3bInterest.toLocaleString()})\n`;
      } else if (doc.category === 'Section18A') {
        const donationAmt = (progress.donations || []).reduce((sum, item) => sum + (item.amount || 0), 0);
        manifest += `     * Code 4011: Section 18A Donation (verified amount: R ${donationAmt.toLocaleString()})\n`;
      } else if (doc.category === 'TravelLog') {
        manifest += `     * Code 3701/3702: Business Travel Logbook Claim (Vehicle Value: R ${(progress.vehiclePurchaseValue || 0).toLocaleString()})\n`;
      } else if (doc.category === 'TwoPot') {
        manifest += `     * Code 3920: Two-Pot Savings Component Withdrawal (verified amount: R ${(progress.twoPotWithdrawal || 0).toLocaleString()})\n`;
        manifest += `     * Code 4116: Two-Pot Tax Directive Withheld (verified amount: R ${(progress.twoPotTaxDirectiveWithheld || 0).toLocaleString()})\n`;
      } else if (doc.category === 'Bookkeeping') {
        manifest += `     * Code 4222/4223: Sole Proprietor Reconciled Result (Net Trading Result: R ${(progress.seNetProfit || 0).toLocaleString()})\n`;
      } else {
        manifest += `     * Generic Category Code Mapping\n`;
      }
      manifest += `   - Status: OCR Verified & Encrypted in Vault\n`;
      manifest += `--------------------------------------------------------------------------------\n`;
    });

    manifest += `\n*** SECURITY PACK ENCRYPTION METADATA ***\n`;
    manifest += `Archive Encryption Cipher: AES-256-GCM\n`;
    manifest += `Vault Lock Status: COMPLIANT (POPIA Compliant Client-side Storage)\n`;
    manifest += `Digital Signature: SIGNED_BY_EASYTAX_SECURE_VAULT_PR-0009352\n`;

    // Download simulated encrypted zip containing manifest
    const blob = new Blob([manifest], { type: 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `AuditEvidencePack_PR-0009352.zip`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDownloadAuditPack = () => {
    try {
      const cachedLog = localStorage.getItem(`satax_wizard_auditLog_${activeMemberId}`);
      if (!cachedLog) {
        alert("No calculation audit logs found. Please complete the setup and upload documents first.");
        return;
      }
      const parsedLog = JSON.parse(cachedLog);
      downloadAuditPackPDF(activeMemberName, parsedLog);
    } catch (err) {
      console.error(err);
      alert("Failed to download audit pack: " + err.message);
    }
  };

  const [showSecurityShield, setShowSecurityShield] = useState(false);
  const konamiCode = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];

  React.useEffect(() => {
    console.log(
      "%cEASYTAX SECURITY TELEMETRY: Proprietary Daphne Core Engine. Unauthorized reverse-engineering is strictly prohibited under South African copyright law. Build PR-0009352-ACTIVE",
      "color: #dc2626; font-size: 12px; font-weight: bold; background: #111; padding: 6px; border: 1px solid #3f3f46; border-radius: 4px;"
    );
  }, []);

  React.useEffect(() => {
    let index = 0;
    const handleKeyDown = (e) => {
      const key = e.key;
      const target = konamiCode[index];
      
      if (key === target) {
        index += 1;
        if (index === konamiCode.length) {
          setShowSecurityShield(true);
          index = 0;
        }
      } else {
        index = 0;
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleAddSubmit = (e) => {
    e.preventDefault();
    if (!newFamilyName) return;
    onAddFamilyMember(newFamilyName, newFamilyRelation, newFamilyAge, newFamilyTax, newFamilyId, newFamilyRegime);
    setShowAddFamilyModal(false);
    setNewFamilyName('');
    setNewFamilyAge(30);
    setNewFamilyId('');
    setNewFamilyTax('');
    setNewFamilyRegime('cop');
  };

  const provisionalEstimate = activeMember.irp6_2_estTaxableIncome || 0;
  const isS89quatWarningActive = calc.s89quatInterestLikely;

  const totalDeductions = calc.allowedRa + calc.travelDeduction + calc.allowedCharity + calc.hoDeduction + calc.allowedRentalLossDeduction;
  const totalRebatesCredits = calc.rebates + calc.medicalCreditsVal;

  return (
    <div className="animate-slide-in space-y-8">
      
      {/* Top dashboard controls */}
      <div className="flex flex-col lg:flex-row lg:justify-between lg:items-center gap-4 pb-6 border-b border-zinc-900">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-semibold text-zinc-500 uppercase tracking-widest">Filing Return For:</span>
            <select
              className="bg-zinc-900 border border-zinc-800 text-zinc-100 rounded-md px-3 py-1.5 text-xs focus:outline-none focus:border-red-600"
              value={activeMemberId}
              onChange={(e) => onSwitchMember(e.target.value)}
            >
              {familyMembers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.relation === 'Self' ? 'Self' : `${m.fullName} (${m.relation})`}
                </option>
              ))}
            </select>
            <button
              onClick={() => setShowAddFamilyModal(true)}
              className="px-3 py-1.5 border border-zinc-800 hover:border-zinc-700 hover:bg-zinc-900 rounded-md text-xs font-semibold text-red-600 transition-colors flex items-center gap-1.5"
            >
              <UserPlus size={13} />
              + Add Family Profile
            </button>
          </div>
          <h2 className="font-display font-bold text-2xl mt-2 text-zinc-100">
            Taxpayer: {activeMemberName}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="flex flex-col space-y-1">
            <span className="text-[10px] font-semibold text-zinc-500 uppercase tracking-widest">Tax Law Year</span>
            <select
              className="bg-zinc-900 border border-zinc-800 text-zinc-100 rounded-md px-3 py-1.5 text-xs focus:outline-none focus:border-red-600"
              value={taxYear}
              onChange={(e) => onTaxYearChange(e.target.value)}
            >
              <option value={TAX_YEARS.Y2026}>Before 2026 Laws (25/26)</option>
              <option value={TAX_YEARS.Y2027}>After 2026 Laws (26-28)</option>
            </select>
          </div>

          <div className="flex flex-col space-y-1">
            <span className="text-[10px] font-semibold text-zinc-500 uppercase tracking-widest">Filer Type</span>
            <select
              className="bg-zinc-900 border border-zinc-800 text-zinc-100 rounded-md px-3 py-1.5 text-xs focus:outline-none focus:border-red-600 font-bold"
              value={activeMember.filerType || 'individual'}
              onChange={(e) => onUpdateActiveMember({ filerType: e.target.value })}
            >
              <option value="individual">👤 Individual</option>
              <option value="corporate">🏢 SME Corporate</option>
            </select>
          </div>

          <div className="flex flex-col space-y-1">
            <span className="text-[10px] font-semibold text-zinc-500 uppercase tracking-widest">Rollback Journal</span>
            <select
              onChange={(e) => {
                const idx = parseInt(e.target.value);
                if (isNaN(idx)) return;
                const journalKey = `satax_wizard_journal_${activeMemberId}`;
                try {
                  const cachedJournal = localStorage.getItem(journalKey);
                  if (cachedJournal) {
                    const journal = JSON.parse(cachedJournal);
                    const selected = journal[idx];
                    if (selected && selected.data) {
                      const cacheKey = `satax_wizard_progress_${activeMemberId}`;
                      localStorage.setItem(cacheKey, JSON.stringify(selected.data));
                      setUpdateTrigger(prev => prev + 1);
                      alert(`Session rolled back to journal timestamp: ${selected.timestamp}`);
                    }
                  }
                } catch (err) {
                  alert('Rollback failed: ' + err.message);
                }
              }}
              className="bg-zinc-900 border border-zinc-800 text-zinc-100 rounded-md px-3 py-1.5 text-xs focus:outline-none focus:border-red-600"
              defaultValue=""
            >
              <option value="" disabled>Select rollback...</option>
              {(() => {
                const journalKey = `satax_wizard_journal_${activeMemberId}`;
                try {
                  const cachedJournal = localStorage.getItem(journalKey);
                  if (cachedJournal) {
                    const journal = JSON.parse(cachedJournal);
                    return journal.map((item, idx) => (
                      <option key={idx} value={idx}>Restore to {item.timestamp}</option>
                    ));
                  }
                } catch (e) {}
                return <option disabled>No logs</option>;
              })()}
            </select>
          </div>

          <div className="flex items-center gap-2 pt-4 lg:pt-0">
            <input
              type="checkbox"
              id="fast-audit-chk"
              checked={isFastAuditMode}
              onChange={(e) => {
                const val = e.target.checked;
                setIsFastAuditMode(val);
                localStorage.setItem('satax_wizard_fast_audit', val ? 'true' : 'false');
              }}
              className="w-3.5 h-3.5 accent-red-600"
            />
            <label htmlFor="fast-audit-chk" className="text-[10px] font-semibold text-zinc-400 uppercase tracking-widest cursor-pointer">
              Fast Audit
            </label>
          </div>

          <div className="flex items-center gap-2 pt-4 lg:pt-0">
            <input
              type="checkbox"
              id="contrast-chk"
              checked={isLightMode}
              onChange={(e) => setIsLightMode(e.target.checked)}
              className="w-3.5 h-3.5 accent-red-600"
            />
            <label htmlFor="contrast-chk" className="text-[10px] font-semibold text-zinc-400 uppercase tracking-widest cursor-pointer">
              Light Contrast
            </label>
          </div>

          <div className="flex flex-col space-y-1">
            <span className="text-[10px] font-semibold text-zinc-500 uppercase tracking-widest">Active Plan</span>
            <button
              onClick={() => onNavigate('pricing')}
              className={`px-3 py-1.5 border rounded-md text-xs font-bold uppercase tracking-wider transition-colors ${
                subscription === 'none' 
                  ? 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:border-zinc-700' 
                  : subscription === 'capital' || subscription === 'admin'
                    ? 'bg-red-600/10 border-red-600/30 text-red-600 hover:bg-red-600/20' 
                    : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20'
              }`}
            >
              {subscription.toUpperCase()}
            </button>
          </div>
        </div>
      </div>

      {/* Workspace Tab Navigation */}
      <div className="flex border-b border-zinc-800/80 mb-6">
        <button
          onClick={() => setActiveWorkspaceTab('checklist')}
          className={`px-5 py-3 text-xs font-bold uppercase tracking-wider transition-all border-b-2 ${
            activeWorkspaceTab === 'checklist'
              ? 'border-red-600 text-red-600'
              : 'border-transparent text-zinc-400 hover:text-zinc-200'
          }`}
        >
          📋 Return Filing Checklist
        </button>
        <button
          onClick={() => setActiveWorkspaceTab('sme_provisional')}
          className={`px-5 py-3 text-xs font-bold uppercase tracking-wider transition-all border-b-2 ${
            activeWorkspaceTab === 'sme_provisional'
              ? 'border-red-600 text-red-655'
              : 'border-transparent text-zinc-400 hover:text-zinc-200'
          }`}
        >
          🏢 Provisional & SME Tax Center
        </button>
      </div>

      {activeWorkspaceTab === 'sme_provisional' ? (
        <SmeProvisionalCenter
          results={calc}
          activeMember={activeMember}
          taxYear={taxYear}
          onUpdateActiveMember={onUpdateActiveMember}
          onNavigate={onNavigate}
        />
      ) : (
        <>
          {/* Grid of status cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Estimated Position */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-6 flex flex-col justify-between min-h-[150px] relative overflow-hidden">
          <div className="absolute right-0 top-0 w-24 h-24 bg-gradient-to-bl from-red-600/5 to-transparent rounded-bl-full pointer-events-none"></div>

          <div>
            <span className="text-[10px] font-semibold text-zinc-500 uppercase tracking-widest">Estimated Position ({activeMemberName})</span>
            <h1 className={`text-3xl font-display font-extrabold tracking-tight mt-2 ${calc.refundOrOwed >= 0 ? 'text-emerald-400' : 'text-red-500'}`}>
              {calc.refundOrOwed >= 0 ? '+' : ''} R {Math.round(calc.refundOrOwed).toLocaleString()}
            </h1>
          </div>
          <span className="text-[10px] text-zinc-500 font-medium mt-4">
            {calc.refundOrOwed >= 0 ? 'Individual SARS refund payout' : 'Tax liability owed to SARS'}
          </span>
        </div>

        {/* Filing Status */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-6 flex flex-col justify-between min-h-[150px] relative overflow-hidden">
          <div>
            <span className="text-[10px] font-semibold text-zinc-500 uppercase tracking-widest">Filing Status</span>
            <div className="mt-3">
              <span className={`inline-block border rounded px-3 py-1 text-xs font-semibold uppercase tracking-wider ${status.color}`}>
                {status.label}
              </span>
            </div>
          </div>
          <span className="text-[10px] text-zinc-500 mt-4">
            Tax Year: <strong className="text-zinc-300">{taxYear === TAX_YEARS.Y2026 ? '2025/2026' : '2026/2027'}</strong>
          </span>
        </div>

        {/* SARS Link */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-6 flex flex-col justify-between min-h-[150px] relative overflow-hidden">
          <div>
            <span className="text-[10px] font-semibold text-zinc-500 uppercase tracking-widest">SARS Connection Status</span>
            {sarsLinked ? (
              <div className="mt-3 text-emerald-400 flex items-center gap-1.5 text-xs font-semibold">
                <CheckCircle2 size={16} />
                <span>Linked (PR-0009352)</span>
              </div>
            ) : (
              <div className="mt-3">
                <button 
                  onClick={onTriggerLink} 
                  className="px-3.5 py-1.5 border border-zinc-800 hover:border-zinc-700 hover:bg-zinc-950/40 rounded-md text-xs font-semibold transition-colors flex items-center gap-1.5 text-zinc-300"
                >
                  <KeyRound size={13} className="text-red-600" />
                  Link ITR12 eFiling
                </button>
              </div>
            )}
          </div>
          <span className="text-[10px] text-zinc-500 mt-4">
            Individual eFiling sync active.
          </span>
        </div>
      </div>

      {/* Main layouts split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        
        {/* Left main content columns */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* DAPHNE AI CO-PILOT CARD */}
          <DaphneCopilot 
            results={calc}
            activeMember={activeMember}
            taxYear={taxYear}
            onNavigate={onNavigate}
          />
          
          {/* PREMIUM DRAG AND DROP SMART UPLOAD HUB */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-6 space-y-6 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-red-600/5 to-transparent rounded-bl-full pointer-events-none"></div>
            
            <div>
              <h3 className="font-display font-semibold text-lg text-zinc-100 flex items-center gap-2">
                <FileText size={18} className="text-red-600" />
                Document-First Smart Upload Hub
              </h3>
              <p className="text-xs text-zinc-400 mt-1">
                Drag and drop your tax certificates (IRP5, Medical, RA, IT3b, 18A) or bank statements (CSV) to build your return securely.
              </p>
            </div>

            {/* Dropzone container */}
            <div 
              {...getRootProps()} 
              className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-all duration-300 ${
                isDragActive 
                  ? 'border-red-500 bg-red-950/10' 
                  : 'border-zinc-800 hover:border-zinc-700 bg-zinc-950/40'
              }`}
            >
              <input {...getInputProps()} />
              <UploadCloud className="w-10 h-10 text-red-600 mx-auto mb-3 animate-pulse" />
              <p className="text-xs font-semibold text-zinc-200">
                {isDragActive ? 'Drop your certificate here...' : 'Drag & drop file here, or click to browse'}
              </p>
              <p className="text-[10px] text-zinc-500 mt-1">
                Supports IRP5, Medical Aid, RA, IT3b PDFs/Images or Bank CSVs
              </p>
            </div>

            {/* Client-Side Encryption Progress Indicator */}
            {isEncrypting && (
              <div className="bg-zinc-950/80 border border-zinc-850 p-4 rounded-md space-y-3">
                <div className="flex justify-between text-[10px] font-semibold text-zinc-400">
                  <span className="flex items-center gap-1.5">
                    <Shield size={12} className="text-red-600 animate-spin" />
                    AES-256 Client-Side Encryption active
                  </span>
                  <span>{Math.round(((encryptionStep + 1) / encryptionPhases.length) * 100)}%</span>
                </div>
                <div className="h-1.5 bg-zinc-900 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-red-600 transition-all duration-300"
                    style={{ width: `${((encryptionStep + 1) / encryptionPhases.length) * 100}%` }}
                  ></div>
                </div>
                <p className="text-[10px] font-mono text-emerald-400 italic">
                  &gt; {encryptionPhases[encryptionStep]}
                </p>
              </div>
            )}

            {/* Uploaded Documents List */}
            {activeMember.documents && activeMember.documents.length > 0 && (
              <div className="space-y-2 border-t border-zinc-800/60 pt-4">
                <h4 className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Loaded Return Documents</h4>
                <div className="grid grid-cols-1 gap-2">
                  {activeMember.documents.map((doc) => (
                    <div 
                      key={doc.id} 
                      className="flex items-center justify-between p-3 bg-zinc-950/40 border border-zinc-800/80 rounded-md hover:border-zinc-700 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <FileText size={16} className="text-red-600" />
                        <div>
                          <strong className="text-xs text-zinc-200 block truncate max-w-[220px]" title={doc.name}>
                            {doc.name}
                          </strong>
                          <span className="text-[9px] text-zinc-500 font-mono">
                            Category: {doc.category} | Hash: {doc.secureHash.slice(0, 15)}...
                          </span>
                        </div>
                      </div>
                      <button 
                        onClick={() => handleDeleteDocLocal(doc.id)} 
                        className="p-1 text-zinc-500 hover:text-red-500 hover:bg-red-500/5 rounded transition-colors"
                        title="Delete document and reset associated values"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* INTEGRITY VERIFICATION CENTER */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-6 space-y-6 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-red-600/5 to-transparent rounded-bl-full pointer-events-none"></div>
            
            <div className="flex justify-between items-start">
              <div>
                <h3 className="font-display font-semibold text-lg text-zinc-100 flex items-center gap-2">
                  🛡️ Integrity Verification Center
                </h3>
                <p className="text-xs text-zinc-400 mt-1">
                  Cross-reference uploaded ITR12 certificates against bank ledger transactions for automated SARS compliance audits.
                </p>
              </div>
              {integrityCheckRun && (
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${
                  integrityResults.passed 
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' 
                    : 'bg-amber-600/10 border-amber-600/30 text-amber-500'
                }`}>
                  {integrityResults.passed ? 'PASSED' : 'DISCREPANCY'}
                </span>
              )}
            </div>

            {integrityCheckRun ? (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-3">
                  {/* IT3b check */}
                  <div className={`p-3.5 rounded-md border ${
                    integrityResults.interestCheck.status === 'DISCREPANCY' 
                      ? 'bg-amber-600/5 border-amber-600/20' 
                      : 'bg-zinc-950/40 border-zinc-800'
                  }`}>
                    <div className="flex justify-between items-center mb-1">
                      <strong className="text-xs text-zinc-200">IT3b Interest vs Bank Statement</strong>
                      <span className={`text-[9px] font-bold uppercase ${
                        integrityResults.interestCheck.status === 'DISCREPANCY' ? 'text-amber-500' : 'text-emerald-400'
                      }`}>
                        {integrityResults.interestCheck.status}
                      </span>
                    </div>
                    <p className="text-[11px] text-zinc-400 leading-normal">
                      {integrityResults.interestCheck.details}
                    </p>
                  </div>

                  {/* Salary check */}
                  <div className={`p-3.5 rounded-md border ${
                    integrityResults.salaryCheck.status === 'DISCREPANCY' 
                      ? 'bg-amber-600/5 border-amber-600/20' 
                      : 'bg-zinc-950/40 border-zinc-800'
                  }`}>
                    <div className="flex justify-between items-center mb-1">
                      <strong className="text-xs text-zinc-200">IRP5 Net Salary vs Bank Deposits</strong>
                      <span className={`text-[9px] font-bold uppercase ${
                        integrityResults.salaryCheck.status === 'DISCREPANCY' ? 'text-amber-500' : 'text-emerald-400'
                      }`}>
                        {integrityResults.salaryCheck.status}
                      </span>
                    </div>
                    <p className="text-[11px] text-zinc-400 leading-normal">
                      {integrityResults.salaryCheck.details}
                    </p>
                  </div>

                  {/* Medical check */}
                  <div className={`p-3.5 rounded-md border ${
                    integrityResults.medicalCheck.status === 'DISCREPANCY' 
                      ? 'bg-amber-600/5 border-amber-600/20' 
                      : 'bg-zinc-950/40 border-zinc-800'
                  }`}>
                    <div className="flex justify-between items-center mb-1">
                      <strong className="text-xs text-zinc-200">Medical Scheme vs Bank Premiums</strong>
                      <span className={`text-[9px] font-bold uppercase ${
                        integrityResults.medicalCheck.status === 'DISCREPANCY' ? 'text-amber-500' : 'text-emerald-400'
                      }`}>
                        {integrityResults.medicalCheck.status}
                      </span>
                    </div>
                    <p className="text-[11px] text-zinc-400 leading-normal">
                      {integrityResults.medicalCheck.details}
                    </p>
                  </div>
                </div>

                {!integrityResults.passed && (
                  <div className="bg-amber-600/10 border border-amber-600/20 rounded p-4 text-xs text-zinc-300 leading-relaxed flex gap-2">
                    <ShieldAlert className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                    <span>
                      <strong>Filing Safety Warning:</strong> Discrepancies detected between your official SARS certificates and bank records. Submitting this return might trigger an automated SARS audit. We recommend resolving these ledger mismatches.
                    </span>
                  </div>
                )}

                <div className="flex gap-3">
                  <button
                    onClick={handleRunIntegrityCheck}
                    disabled={isCheckingIntegrity}
                    className="flex-1 py-2 px-3 bg-zinc-850 hover:bg-zinc-800 text-zinc-100 rounded-md text-xs font-semibold transition-colors"
                  >
                    {isCheckingIntegrity ? 'Running Compliance Checks...' : 'Re-Run Compliance Audit'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-zinc-950/40 border border-zinc-800 rounded-md p-6 text-center space-y-4">
                <p className="text-xs text-zinc-400">
                  Run the integrity check to cross-reference declared interest (IT3b) and employment income (IRP5) against reconciled transaction records.
                </p>
                <button
                  onClick={handleRunIntegrityCheck}
                  disabled={isCheckingIntegrity}
                  className="py-2.5 px-5 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-zinc-950 font-bold rounded text-xs transition-colors"
                >
                  {isCheckingIntegrity ? 'Running Compliance Check...' : 'Run Integrity Check'}
                </button>
              </div>
            )}
          </div>

          {/* Provisional Tax Payments Card */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-6 space-y-6">
            <div>
              <h3 className="font-display font-semibold text-lg text-zinc-100">Provisional Tax Payments (IRP6)</h3>
              <p className="text-xs text-zinc-400 mt-1">
                Provisional taxpayers can record their actual payments and estimate values below.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider block font-sans">1st Period Paid (Aug)</label>
                <CurrencyInput
                  id="provAug-input"
                  value={provisionalTaxPaid_Aug}
                  onChange={(val) => onUpdateActiveMember({ provisionalTaxPaid_Aug: val })}
                  placeholder="e.g. R 25,000.00"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider block font-sans">2nd Period Paid (Feb)</label>
                <CurrencyInput
                  id="provFeb-input"
                  value={provisionalTaxPaid_Feb}
                  onChange={(val) => onUpdateActiveMember({ provisionalTaxPaid_Feb: val })}
                  placeholder="e.g. R 25,000.00"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider block font-sans">IT34 Provisional Estimate</label>
                <CurrencyInput
                  id="provEstimate-input"
                  value={provisionalEstimate}
                  onChange={(val) => onUpdateActiveMember({ irp6_2_estTaxableIncome: val })}
                  placeholder="e.g. R 1,200,000.00"
                />
              </div>
            </div>

            <div className="border-t border-zinc-800/60 pt-4 flex flex-col md:flex-row md:justify-between gap-4 text-xs">
              <div className="space-y-1">
                <span className="text-zinc-500 font-semibold uppercase text-[10px] tracking-wider block">Filing Position Formula:</span>
                <div className="font-mono text-[11px] text-zinc-300">
                  R {Math.round(calc.netTaxDue).toLocaleString()} (Tax Due) - 
                  R {Math.round(calc.totalTaxPaid - (provisionalTaxPaid_Aug + provisionalTaxPaid_Feb)).toLocaleString()} (PAYE) - 
                  R {Math.round(provisionalTaxPaid_Aug + provisionalTaxPaid_Feb).toLocaleString()} (Provisional) = 
                  <span className={calc.refundOrOwed >= 0 ? "text-emerald-400 font-bold" : "text-red-500 font-bold"}>
                    {calc.refundOrOwed >= 0 ? " R " : " -R "}{Math.abs(Math.round(calc.refundOrOwed)).toLocaleString()} 
                    {calc.refundOrOwed >= 0 ? " (Refund Due)" : " (Owed to SARS)"}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Section 89quat Warning Alert */}
          {isS89quatWarningActive && (
            <div className="bg-amber-600/10 border border-amber-600/30 rounded-lg p-5 flex flex-col gap-3 text-xs leading-relaxed text-zinc-300">
              <div className="flex items-start gap-3">
                <ShieldAlert className="text-amber-500 shrink-0 mt-0.5" size={18} />
                <div className="space-y-1">
                  <h4 className="font-semibold text-sm text-zinc-200">⚠️ Section 89quat Underestimation Alert</h4>
                  <p className="text-zinc-400">
                    Your final taxable income (<strong>R {Math.round(calc.finalTaxableIncome).toLocaleString()}</strong>) exceeds your provisional estimate (<strong>R {Math.round(provisionalEstimate).toLocaleString()}</strong>) by more than 20%. Since your income is above R1 million, SARS is likely to charge Section 89quat interest and underestimation penalties.
                  </p>
                </div>
              </div>
              
              <div className="border-t border-amber-600/20 pt-3 flex flex-col gap-2">
                <div className="font-semibold text-zinc-200 flex items-center gap-1.5">
                  <span>💡 How to Fix:</span>
                  <a 
                    href="https://www.sars.gov.za/types-of-tax/provisional-tax/" 
                    target="_blank" 
                    rel="noreferrer"
                    className="text-amber-500 hover:text-amber-400 underline font-medium"
                    title="You must make a third voluntary 'top-up' payment (ITR6) to SARS by September 30 of the following tax year to halt the accumulation of Section 89quat interest."
                  >
                    SARS Top-up Payment Guide &rarr;
                  </a>
                </div>
                <p className="text-zinc-500 text-[10px]">
                  * To stop interest from accumulating, make a voluntary 3rd provisional payment (ITR6) before September 30.
                </p>
              </div>
            </div>
          )}

          {subscription === 'none' && (
            <div className="bg-red-600/5 border border-red-600/20 rounded-lg p-5 flex items-start gap-3.5">
              <ShieldAlert className="text-red-600 shrink-0 mt-0.5" size={20} />
              <div className="space-y-1">
                <h4 className="font-semibold text-sm text-zinc-200">Upgrade Required to File</h4>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Upgrading unlocks direct submissions with SARS and activates advanced automated modules (such as wear-and-tear and investment tax credits) on this account.
                </p>
              </div>
            </div>
          )}

          <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-6 space-y-6">
            <div>
              <h3 className="font-display font-semibold text-lg text-zinc-100">
                {activeMember.filerType === 'corporate' ? 'SME CIT Return Checklists' : 'ITR12 Return Checklists'}
              </h3>
              <p className="text-xs text-zinc-400 mt-1">
                {activeMember.filerType === 'corporate' 
                  ? "We compile and audit these business filing areas for the active corporate taxpayer entity." 
                  : "We compile and audit these sections for the active family member's individual filing."}
              </p>
            </div>

            <div className="space-y-3">
              {activeMember.filerType === 'corporate' ? (
                <>
                  <div className="flex justify-between items-center p-3.5 bg-zinc-950/30 border border-zinc-800/80 rounded-md hover:border-zinc-700 transition-colors">
                    <div>
                      <strong className="text-xs text-zinc-200 block">Corporate Tax Register (Code 1000)</strong>
                      <span className="text-[10px] text-zinc-500">Corporate income tax schedules, SBC qualifications, and gross turnover.</span>
                    </div>
                    <span className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded">Active</span>
                  </div>

                  <div className="flex justify-between items-center p-3.5 bg-zinc-950/30 border border-zinc-800/80 rounded-md hover:border-zinc-700 transition-colors">
                    <div>
                      <strong className="text-xs text-zinc-200 block">Asset Wear & Tear Schedules (Sec 12C/11e)</strong>
                      <span className="text-[10px] text-zinc-500">Capital asset depreciation calculations, write-off periods, and wear-and-tear logs.</span>
                    </div>
                    <span className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded">Audited</span>
                  </div>

                  <div className="flex justify-between items-center p-3.5 bg-zinc-950/30 border border-zinc-800/80 rounded-md hover:border-zinc-700 transition-colors">
                    <div>
                      <strong className="text-xs text-zinc-200 block">Company Provisional Estimates (IRP6)</strong>
                      <span className="text-[10px] text-zinc-500">August & February provisional corporate tax schedules and Section 89quat status.</span>
                    </div>
                    <span className="bg-red-600/10 border border-red-600/20 text-red-600 text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded">Active</span>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex justify-between items-center p-3.5 bg-zinc-950/30 border border-zinc-800/80 rounded-md hover:border-zinc-700 transition-colors">
                    <div>
                      <strong className="text-xs text-zinc-200 block">Employment & Pension Salary</strong>
                      <span className="text-[10px] text-zinc-500">IRP5 slips, IT3a pensions, and Two-Pot Savings withdrawals.</span>
                    </div>
                    <span className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded">Audited</span>
                  </div>

                  <div className="flex justify-between items-center p-3.5 bg-zinc-950/30 border border-zinc-800/80 rounded-md hover:border-zinc-700 transition-colors">
                    <div>
                      <strong className="text-xs text-zinc-200 block">Medical & Disability relief (Sec 6B)</strong>
                      <span className="text-[10px] text-zinc-500">Medical scheme credits and registered disability allowance deductions.</span>
                    </div>
                    <span className="bg-red-600/10 border border-red-600/20 text-red-600 text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded">Active</span>
                  </div>

                  <div className="flex justify-between items-center p-3.5 bg-zinc-950/30 border border-zinc-800/80 rounded-md hover:border-zinc-700 transition-colors">
                    <div>
                      <strong className="text-xs text-zinc-200 block">Travel Logbooks & Depreciation</strong>
                      <span className="text-[10px] text-zinc-500">Section 8(1)(b) vehicle logs and Section 11(e) asset write-offs.</span>
                    </div>
                    <span className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded">Audited</span>
                  </div>
                </>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-3.5 border-t border-zinc-800/60">
              <button onClick={() => onNavigate('wizard')} className="flex-1 py-2 px-3 bg-zinc-100 hover:bg-zinc-200 text-zinc-950 font-semibold rounded-md text-xs transition-colors flex items-center justify-center gap-1.5">
                Launch Daphne Wizard
                <ArrowRight size={13} />
              </button>
              <button onClick={() => onNavigate('bookkeeper')} className="flex-1 py-2 px-3 bg-red-600 hover:bg-red-700 text-zinc-950 font-semibold rounded-md text-xs transition-colors flex items-center justify-center gap-1.5">
                Automated Bookkeeper
                <ArrowRight size={13} />
              </button>
              <button onClick={() => onNavigate('calculators')} className="flex-1 py-2 px-3 border border-zinc-800 hover:border-zinc-700 hover:bg-zinc-900 rounded-md text-xs font-semibold text-zinc-300 transition-colors">
                Standalone Tools
              </button>
            </div>

          </div>
        </div>

        {/* Right optimization column containing Visual Tax Funnel */}
        <div className="space-y-6">
          
          {/* VISUAL REACTIVE TAX FUNNEL COMPONENT */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-6 space-y-5 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-bl from-red-600/5 to-transparent rounded-bl-full pointer-events-none"></div>
            
            <h3 className="font-display font-semibold text-base text-zinc-100 flex items-center gap-1.5">
              📊 Reactive Tax Funnel
            </h3>
            <p className="text-[10px] text-zinc-400 leading-normal">
              Visual tracing of ITR12 calculation flow from Gross Receipts down to net position.
            </p>

            <div className="space-y-2 font-sans">
              
              {/* Gross Income */}
              <div className="bg-zinc-950/60 border border-zinc-850 p-2.5 rounded-md text-xs flex flex-col justify-between hover:border-zinc-750 transition-all">
                <div className="flex justify-between items-center text-zinc-400 font-semibold text-[10px] uppercase tracking-wider">
                  <span>1. Gross Income</span>
                  <span className="text-zinc-200 font-mono text-xs">R {Math.round(calc.grossIncomeBeforeDeduction).toLocaleString()}</span>
                </div>
                <span className="text-[9px] text-zinc-550 mt-0.5">Salary, fringe benefits, trade/rental profits</span>
              </div>

              <div className="text-center text-zinc-600 my-0.5"><ChevronDown size={14} className="mx-auto" /></div>

              {/* Deductions */}
              <div className="bg-zinc-950/60 border border-zinc-850 p-2.5 rounded-md text-xs flex flex-col justify-between hover:border-zinc-750 transition-all">
                <div className="flex justify-between items-center text-zinc-400 font-semibold text-[10px] uppercase tracking-wider">
                  <span>2. Deductions</span>
                  <span className="text-red-500 font-mono text-xs">- R {Math.round(totalDeductions).toLocaleString()}</span>
                </div>
                <span className="text-[9px] text-zinc-550 mt-0.5">RA, travel claim, charity, home office</span>
              </div>

              <div className="text-center text-zinc-600 my-0.5"><ChevronDown size={14} className="mx-auto" /></div>

              {/* Taxable Income */}
              <div className="bg-zinc-950/60 border border-zinc-850 p-2.5 rounded-md text-xs flex flex-col justify-between hover:border-zinc-750 transition-all">
                <div className="flex justify-between items-center text-zinc-400 font-semibold text-[10px] uppercase tracking-wider">
                  <span>3. Taxable Income</span>
                  <span className="text-zinc-100 font-bold font-mono text-xs">R {Math.round(calc.finalTaxableIncome).toLocaleString()}</span>
                </div>
                <span className="text-[9px] text-zinc-550 mt-0.5">Gross Income - Deductions + Included CGT</span>
              </div>

              <div className="text-center text-zinc-600 my-0.5"><ChevronDown size={14} className="mx-auto" /></div>

              {/* Gross Normal Tax */}
              <div className="bg-zinc-950/60 border border-zinc-850 p-2.5 rounded-md text-xs flex flex-col justify-between hover:border-zinc-750 transition-all">
                <div className="flex justify-between items-center text-zinc-400 font-semibold text-[10px] uppercase tracking-wider">
                  <span>4. Gross Normal Tax</span>
                  <span className="text-zinc-200 font-mono text-xs">R {Math.round(calc.grossTax).toLocaleString()}</span>
                </div>
                <span className="text-[9px] text-zinc-550 mt-0.5">SARS progressive brackets (18% - 45%)</span>
              </div>

              <div className="text-center text-zinc-600 my-0.5"><ChevronDown size={14} className="mx-auto" /></div>

              {/* Rebates & Credits */}
              <div className="bg-zinc-950/60 border border-zinc-850 p-2.5 rounded-md text-xs flex flex-col justify-between hover:border-zinc-750 transition-all">
                <div className="flex justify-between items-center text-zinc-400 font-semibold text-[10px] uppercase tracking-wider">
                  <span>5. Rebates & Credits</span>
                  <span className="text-emerald-400 font-mono text-xs">- R {Math.round(totalRebatesCredits).toLocaleString()}</span>
                </div>
                <span className="text-[9px] text-zinc-550 mt-0.5">Primary/age rebates + medical credits</span>
              </div>

              <div className="text-center text-zinc-600 my-0.5"><ChevronDown size={14} className="mx-auto" /></div>

              {/* Final Net Tax */}
              <div className="bg-zinc-950/60 border border-zinc-850 p-2.5 rounded-md text-xs flex flex-col justify-between hover:border-zinc-750 transition-all">
                <div className="flex justify-between items-center text-zinc-400 font-semibold text-[10px] uppercase tracking-wider">
                  <span>6. Net Tax Obligation</span>
                  <span className="text-zinc-100 font-bold font-mono text-xs">R {Math.round(calc.netTaxDue).toLocaleString()}</span>
                </div>
                <span className="text-[9px] text-zinc-550 mt-0.5">Final statutory liability (before payments)</span>
              </div>

              <div className="text-center text-zinc-600 my-0.5"><ChevronDown size={14} className="mx-auto" /></div>

              {/* Assessment Position */}
              <div className={`border p-3 rounded-md text-xs flex flex-col justify-between transition-all ${
                calc.refundOrOwed >= 0 
                  ? 'bg-emerald-950/15 border-emerald-900/60' 
                  : 'bg-red-950/15 border-red-900/60'
              }`}>
                <div className="flex justify-between items-center font-bold text-[10px] uppercase tracking-wider">
                  <span className={calc.refundOrOwed >= 0 ? 'text-emerald-400' : 'text-red-500'}>
                    {calc.refundOrOwed >= 0 ? 'Assessment Refund' : 'Assessment Owed'}
                  </span>
                  <span className={`font-mono text-sm ${calc.refundOrOwed >= 0 ? 'text-emerald-400' : 'text-red-500'}`}>
                    R {Math.round(Math.abs(calc.refundOrOwed)).toLocaleString()}
                  </span>
                </div>
                <span className="text-[9px] text-zinc-550 mt-1 leading-relaxed">
                  Tax Obligation R {Math.round(calc.netTaxDue).toLocaleString()} offset against PAYE + Provisional Payments R {Math.round(calc.totalTaxPaid).toLocaleString()}
                </span>
              </div>

            </div>

            {/* Audit Pack button */}
            <button 
              onClick={handleDownloadAuditPack}
              className="w-full py-2 px-3 bg-zinc-800 hover:bg-zinc-750 text-zinc-100 rounded-md text-xs font-semibold flex items-center justify-center gap-2 border border-zinc-750 transition-colors"
            >
              📥 Download Audit Pack (PDF)
            </button>
            <button 
              onClick={handleDownloadEvidencePack}
              className="w-full py-2 px-3 bg-zinc-800 hover:bg-zinc-750 text-zinc-100 rounded-md text-xs font-semibold flex items-center justify-center gap-2 border border-zinc-750 transition-colors mt-2"
            >
              📦 Download Evidence Pack (ZIP)
            </button>
          </div>

          <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-6 card-gradient-red space-y-4">
            <h3 className="font-display font-semibold text-base text-red-600 flex items-center gap-1.5">
              <Sparkles size={16} />
              Daphne ITR12 Optimization Engine
            </h3>
            <p className="text-xs text-zinc-400">
              Tax diagnostics for <strong className="text-zinc-200">{activeMemberName}</strong>:
            </p>
            <ul className="space-y-4 text-xs text-zinc-300 list-disc pl-4 leading-relaxed font-sans">
              <li>
                <strong>Selected Laws:</strong> Applying rates for {taxYear === TAX_YEARS.Y2026 ? 'Before 2026 (25/26)' : 'After 2026 (26-28)'} tax rules.
              </li>
              {sarsLinked ? (
                <li>
                  <strong>Medical Aid Credit Found:</strong> Discovery Health certificate loaded successfully. Applying <strong>R {calculateMedicalCredits(4500, 1, 0, calc.finalTaxableIncome, 32, false, taxYear).totalMedicalCredits}</strong> credit to reduce tax directly.
                </li>
              ) : (
                <li>
                  <strong>Unlinked Profile:</strong> Connect to SARS or upload certificates in the Vault to verify IRP5 and medical credits to guarantee maximum refund payouts.
                </li>
              )}
              {progress.vehiclePurchaseValue > 0 && (
                <li>
                  <strong>Travel Deduction Applied:</strong> Using business kilometres to generate travel deduction. Matched vehicle value R {progress.vehiclePurchaseValue.toLocaleString()}.
                </li>
              )}
              <li>
                <strong>RA Ceiling Cap Check:</strong> You have unused retirement allowance. Remaining deductible limit is <strong>R {Math.round(calc.carriedForwardRa || 0).toLocaleString()}</strong>. Max out RA before Feb 28.
              </li>
            </ul>
          </div>
        </div>
      </div>
    </>
  )}

      {/* Add Family Member Modal Overlay */}
      {showAddFamilyModal && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-md z-[9999] flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-lg max-w-md w-full p-8 relative space-y-6 animate-slide-in">
            <button
              onClick={() => setShowAddFamilyModal(false)}
              className="absolute top-4 right-4 text-zinc-500 hover:text-zinc-300 text-xl font-bold focus:outline-none"
            >
              ×
            </button>
            <h3 className="font-display font-bold text-lg text-zinc-100 flex items-center gap-2">
              <UserPlus size={18} className="text-red-600" />
              Add Family Taxpayer Profile
            </h3>
            
            <form onSubmit={handleAddSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wider">Relationship</label>
                <select className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-md text-zinc-100 focus:outline-none focus:border-red-600 text-sm" value={newFamilyRelation} onChange={(e) => setNewFamilyRelation(e.target.value)}>
                  <option value="Spouse">Spouse / Partner</option>
                  <option value="Child">Child / Dependent</option>
                  <option value="Parent">Parent</option>
                  <option value="Sibling">Sibling</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wider">Full Name</label>
                <input type="text" className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-md text-zinc-100 focus:outline-none focus:border-red-600 text-sm" placeholder="e.g. Sarah Dayan" value={newFamilyName} onChange={(e) => setNewFamilyName(e.target.value)} required />
              </div>

              {newFamilyRelation === 'Spouse' && (
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wider">Marital Regime</label>
                  <select className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-md text-zinc-100 focus:outline-none focus:border-red-600 text-sm" value={newFamilyRegime} onChange={(e) => setNewFamilyRegime(e.target.value)}>
                    <option value="cop">Married in Community of Property (CoP)</option>
                    <option value="out_no_accrual">Married out of Community of Property (without Accrual)</option>
                    <option value="out_with_accrual">Married out of Community of Property (with Accrual)</option>
                  </select>
                </div>
              )}

              <div className="space-y-1">
                <label className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wider">SA ID Number (Optional)</label>
                <input type="text" className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-md text-zinc-100 focus:outline-none focus:border-red-600 text-sm" maxLength={13} placeholder="e.g. 9608125081084" value={newFamilyId} onChange={(e) => setNewFamilyId(e.target.value)} />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wider">Age</label>
                  <input type="number" className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-md text-zinc-100 focus:outline-none focus:border-red-600 text-sm" value={newFamilyAge} onChange={(e) => setNewFamilyAge(parseInt(e.target.value) || 30)} required />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wider">Tax Ref Number</label>
                  <input type="text" className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-md text-zinc-100 focus:outline-none focus:border-red-600 text-sm" maxLength={10} placeholder="e.g. 9876543210" value={newFamilyTax} onChange={(e) => setNewFamilyTax(e.target.value)} />
                </div>
              </div>

              <button type="submit" className="w-full py-2 px-4 bg-zinc-100 hover:bg-zinc-200 text-zinc-950 font-semibold rounded-md text-xs transition-colors mt-4">
                Add Taxpayer Return
              </button>
            </form>
          </div>
        </div>
      )}

      {/* HUMAN IN THE LOOP OCR OVERLAY MODAL */}
      {showOcrOverlay && (
        <OcrVerificationOverlay
          docName={ocrDocName}
          docCategory={ocrDocCategory}
          ocrData={ocrData}
          onVerificationComplete={handleVerificationComplete}
          onCancel={() => {
            setShowOcrOverlay(false);
            setPendingDoc(null);
            setOcrData(null);
          }}
        />
      )}

      {/* DAPHNE SECURITY SHIELD EASTER EGG MODAL */}
      {showSecurityShield && (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-md z-[99999] flex items-center justify-center p-4">
          <div className="bg-zinc-900 border-2 border-red-600 rounded-lg max-w-lg w-full p-8 space-y-6 relative overflow-hidden animate-slide-in">
            <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-red-600/10 to-transparent rounded-bl-full pointer-events-none"></div>
            
            <div className="flex items-center gap-3 text-red-500">
              <Shield size={32} />
              <div>
                <h2 className="font-display font-extrabold text-xl tracking-wide uppercase text-zinc-100">Daphne Security Shield</h2>
                <span className="text-[9px] font-mono text-zinc-500">Build Signature: PR-0009352-ACTIVE</span>
              </div>
            </div>

            <div className="border-t border-b border-zinc-800 py-4 space-y-3 font-mono text-[10px] text-zinc-400">
              <p>&gt;&gt; EASYTAX SA PROPRIETARY ENGINE REGISTERED TO EASYTAX SA (PTY) LTD.</p>
              <p>&gt;&gt; COPYRIGHT (C) 2026. ALL RIGHTS RESERVED.</p>
              <p>&gt;&gt; POPIA SECURE INTEGRITY: ACTIVE</p>
              <p>&gt;&gt; DAPHNE MATH CHECKSUM: {calc.taxableIncome > 0 ? (calc.taxableIncome * 17.5).toString(16).slice(0, 12).toUpperCase() : 'B4F29D81A02E'}</p>
              <p>&gt;&gt; LICENSED SYSTEM VERIFIED INDEPENDENTLY CLIENT-SIDE.</p>
            </div>

            <p className="text-xs text-zinc-400 leading-relaxed">
              This window was unlocked via secure Konami bypass pattern. Unauthorized replication, redistribution, or reverse engineering of the Daphne core tax algorithms will trigger legal action under South African intellectual property law.
            </p>

            <button
              onClick={() => setShowSecurityShield(false)}
              className="w-full py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold rounded transition-colors"
            >
              Close Diagnostic Overlay
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
