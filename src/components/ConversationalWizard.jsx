import React, { useState } from 'react';
import {
  calculateWearAndTear,
  calculatePIT,
  calculateMedicalCredits,
  calculateRADeduction,
  calculateTravelDeduction,
  calculateVehicleFringeBenefit,
  calculateLoanFringeBenefit,
  calculateCGT,
  calculateForeignIncomeExemption,
  calculateSection7C,
  calculateTFSAPenalty,
  calculateResidencyTest,
  calculateFinancialWellnessScore,
  calculateEstatePlanning,
  calculateITR12Tax,
  TAX_YEARS,
  TAX_SETTINGS
} from '../utils/taxCalculator';
import CurrencyInput from './CurrencyInput';
import AnimatedCounter from './AnimatedCounter';
import { downloadAuditPackPDF } from '../utils/auditPackService';
import { ShieldAlert } from 'lucide-react';

export default function ConversationalWizard({
  activeMemberId,
  sarsLinked,
  linkedData,
  logbookData,
  onFilingCompleted,
  taxYear,
  subscription,
  onNavigatePricing,
  userAge = 32,
  memberName,
  initialMaritalRegime = 'single',
  onUpdateActiveMember,
  onNavigate,
  onAddDocument,
  onCsvParsed
}) {
  const [currentStep, setCurrentStep] = useState(0);
  const [profilePath, setProfilePath] = useState('groupA'); // groupA: Salary, groupB: Self-Employed, groupC: Expat/Complex

  // Form Fields
  // IRP5
  const [irp5s, setIrp5s] = useState([
    { id: 1, employer: 'Primary Employer', salary: 645000, allowance: 48000, taxWithheld: 138500 }
  ]);
  const [newEmployer, setNewEmployer] = useState('');
  const [newSalary, setNewSalary] = useState('');
  const [newAllowance, setNewAllowance] = useState('');
  const [newTaxWithheld, setNewTaxWithheld] = useState('');

  // Deductions & Social
  const [raContrib, setRaContrib] = useState(0);
  const [hasMedical, setHasMedical] = useState(false);
  const [medContributions, setMedContributions] = useState(0);
  const [medDependents, setMedDependents] = useState(0);
  const [medOtherExpenses, setMedOtherExpenses] = useState(0);
  const [hasDisability, setHasDisability] = useState(false);
  // TFSA
  const [tfsaContrib, setTfsaContrib] = useState(0);

  // IT3b Investments
  const [it3bs, setIt3bs] = useState([
    { id: 1, institution: 'Investec Bank', interest: 25000, dividends: 5000 }
  ]);
  const [newInstitution, setNewInstitution] = useState('');
  const [newInterest, setNewInterest] = useState('');
  const [newDividends, setNewDividends] = useState('');

  // Charity (18A)
  const [donations, setDonations] = useState([
    { id: 1, pboName: 'Red Cross SA', amount: 5000 }
  ]);
  const [newPboName, setNewPboName] = useState('');
  const [newDonationAmount, setNewDonationAmount] = useState('');

  // Travel Allowance
  const [hasTravelClaim, setHasTravelClaim] = useState(false);
  const [travelClaimMethod, setTravelClaimMethod] = useState('scale');
  const [vehiclePurchaseValue, setVehiclePurchaseValue] = useState(250000);
  const [totalKmsAnnual, setTotalKmsAnnual] = useState(20000);
  const [businessKmsAnnual, setBusinessKmsAnnual] = useState(5000);
  // Wear & Tear
  const [businessAssets, setBusinessAssets] = useState([
    { id: 1, type: 'COMPUTERS', cost: 15000, months: 12, label: 'Laptops' }
  ]);
  const [newAssetType, setNewAssetType] = useState('COMPUTERS');
  const [newAssetCost, setNewAssetCost] = useState('');
  const [newAssetMonths, setNewAssetMonths] = useState(12);
  const [newAssetLabel, setNewAssetLabel] = useState('');

  // CGT
  const [cgtAssets, setCgtAssets] = useState([
    { id: 1, assetName: 'Shares Portfolio', gain: 30000, isPrimaryResidence: false }
  ]);
  const [newAssetName, setNewAssetName] = useState('');
  const [newCgtGain, setNewCgtGain] = useState('');
  const [newCgtPrimary, setNewCgtPrimary] = useState(false);
  // Foreign
  const [foreignIncome, setForeignIncome] = useState(0);
  const [daysAbroad, setDaysAbroad] = useState(0);
  const [consecutiveDaysAbroad, setConsecutiveDaysAbroad] = useState(0);
  const [foreignTaxesPaid, setForeignTaxesPaid] = useState(0);
  // Section 7C Trust Loans
  const [trustLoanAmount, setTrustLoanAmount] = useState(0);
  const [trustLoanRate, setTrustLoanRate] = useState(0);
  // Two Pot
  const [twoPotWithdrawal, setTwoPotWithdrawal] = useState(0);
  const [twoPotTaxDirectiveWithheld, setTwoPotTaxDirectiveWithheld] = useState(0);
  // Marriage CoP & Regime
  const [maritalRegime, setMaritalRegime] = useState(initialMaritalRegime);
  const [marriageCoP, setMarriageCoP] = useState(initialMaritalRegime === 'cop');
  const handleRegimeChange = (val) => {
    setMaritalRegime(val);
    setMarriageCoP(val === 'cop');
  };
  // Employer Vehicle Fringe Benefit
  const [hasCompanyCar, setHasCompanyCar] = useState(false);
  const [carValue, setCarValue] = useState(250000);
  const [carMaintenance, setCarMaintenance] = useState(false);
  // Unemployed
  const [unemployedMonths, setUnemployedMonths] = useState(0);
  const [monthlyIncomeWhenEmployed, setMonthlyIncomeWhenEmployed] = useState(0);
  // Trust Beneficiary
  const [trustBeneficiaryIncome, setTrustBeneficiaryIncome] = useState(0);
  // Residency days check
  const [daysCurrentYear, setDaysCurrentYear] = useState(365);
  const [daysPrev5Years, setDaysPrev5Years] = useState(915); // total over 5 preceding years
  // Assets & Liabilities disclosure
  const [assetsDisclosure, setAssetsDisclosure] = useState(500000);
  const [liabilitiesDisclosure, setLiabilitiesDisclosure] = useState(100000);
  // Section 12J VCC
  const [vccInvestment, setVccInvestment] = useState(0);
  // Partnership Profits
  const [partnershipProfit, setPartnershipProfit] = useState(0);
  // Rental Income
  const [rentalIncome, setRentalIncome] = useState(0);
  const [rentalExpenses, setRentalExpenses] = useState(0);

  // Non-taxable amounts options
  const [nonTaxableInheritance, setNonTaxableInheritance] = useState(0);
  const [nonTaxableLifeInsurance, setNonTaxableLifeInsurance] = useState(0);
  const [nonTaxableTFSA, setNonTaxableTFSA] = useState(0);
  const [nonTaxableLottery, setNonTaxableLottery] = useState(0);
  const [nonTaxableForeignPension, setNonTaxableForeignPension] = useState(0);
  const [nonTaxableCompensation, setNonTaxableCompensation] = useState(0);
  const [nonTaxableDonations, setNonTaxableDonations] = useState(0);

  const [activeNonTaxableOptions, setActiveNonTaxableOptions] = useState({
    inheritance: false,
    lifeInsurance: false,
    tfsa: false,
    lottery: false,
    foreignPension: false,
    compensation: false,
    donations: false
  });

  // RA carried forward
  const [raCarriedForward, setRaCarriedForward] = useState(0);

  // Travel actual expenses details
  const [travelFuel, setTravelFuel] = useState(0);
  const [travelMaintenance, setTravelMaintenance] = useState(0);
  const [travelInsurance, setTravelInsurance] = useState(0);
  const [travelInterest, setTravelInterest] = useState(0);

  // Home office states
  const [hoHasRoom, setHoHasRoom] = useState(false);
  const [hoHasEquipment, setHoHasEquipment] = useState(false);
  const [hoMainlyHome, setHoMainlyHome] = useState(false);
  const [hoAreaOffice, setHoAreaOffice] = useState(0);
  const [hoAreaHome, setHoAreaHome] = useState(0);
  const [hoRent, setHoRent] = useState(0);
  const [hoElectricity, setHoElectricity] = useState(0);
  const [hoRates, setHoRates] = useState(0);
  const [hoOtherExpenses, setHoOtherExpenses] = useState(0);

  // Self-Employed States
  const [seTradeName, setSeTradeName] = useState('');
  const [seRevenue, setSeRevenue] = useState(0);
  const [seCostOfSales, setSeCostOfSales] = useState(0);
  const [seExpensesMarketing, setSeExpensesMarketing] = useState(0);
  const [seExpensesUtilities, setSeExpensesUtilities] = useState(0);
  const [seExpensesTravel, setSeExpensesTravel] = useState(0);
  const [seExpensesOther, setSeExpensesOther] = useState(0);
  const [seLossBroughtForward, setSeLossBroughtForward] = useState(0);

  // SARS eFiling Gateway Handshake Simulator States
  const [submittingToSars, setSubmittingToSars] = useState(false);
  const [submissionStep, setSubmissionStep] = useState(0);
  const [submissionLogs, setSubmissionLogs] = useState([]);

  // IRP6 Provisional Tax States (August and February Estimations)
  const [irp6_1_estTaxableIncome, setIrp6_1_estTaxableIncome] = useState(0);
  const [irp6_1_estDeductions, setIrp6_1_estDeductions] = useState(0);
  const [irp6_1_payePaid, setIrp6_1_payePaid] = useState(0);

  const [irp6_2_estTaxableIncome, setIrp6_2_estTaxableIncome] = useState(0);
  const [irp6_2_estDeductions, setIrp6_2_estDeductions] = useState(0);
  const [irp6_2_payePaid, setIrp6_2_payePaid] = useState(0);
  const [irp6_2_priorPaid, setIrp6_2_priorPaid] = useState(0);

  const [csvIncomeItems, setCsvIncomeItems] = useState([]);
  const [csvExpenseItems, setCsvExpenseItems] = useState([]);
  const [csvFileName, setCsvFileName] = useState('');
  const [showTraceability, setShowTraceability] = useState(false);

  const isLoadedRef = React.useRef(false);

  // Load from localStorage on mount or when activeMemberId changes
  React.useEffect(() => {
    isLoadedRef.current = false;
    const cacheKey = `satax_wizard_progress_${activeMemberId}`;
    try {
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        const progress = JSON.parse(cached);
        
        // Restore each field if defined in the progress object
        if (progress.currentStep !== undefined) setCurrentStep(progress.currentStep);
        if (progress.profilePath !== undefined) setProfilePath(progress.profilePath);
        if (progress.irp5s !== undefined) setIrp5s(progress.irp5s);
        if (progress.raContrib !== undefined) setRaContrib(progress.raContrib);
        if (progress.hasMedical !== undefined) setHasMedical(progress.hasMedical);
        if (progress.medContributions !== undefined) setMedContributions(progress.medContributions);
        if (progress.medDependents !== undefined) setMedDependents(progress.medDependents);
        if (progress.medOtherExpenses !== undefined) setMedOtherExpenses(progress.medOtherExpenses);
        if (progress.hasDisability !== undefined) setHasDisability(progress.hasDisability);
        if (progress.tfsaContrib !== undefined) setTfsaContrib(progress.tfsaContrib);
        if (progress.it3bs !== undefined) setIt3bs(progress.it3bs);
        if (progress.donations !== undefined) setDonations(progress.donations);
        if (progress.hasTravelClaim !== undefined) setHasTravelClaim(progress.hasTravelClaim);
        if (progress.travelClaimMethod !== undefined) setTravelClaimMethod(progress.travelClaimMethod);
        if (progress.vehiclePurchaseValue !== undefined) setVehiclePurchaseValue(progress.vehiclePurchaseValue);
        if (progress.totalKmsAnnual !== undefined) setTotalKmsAnnual(progress.totalKmsAnnual);
        if (progress.businessKmsAnnual !== undefined) setBusinessKmsAnnual(progress.businessKmsAnnual);
        if (progress.businessAssets !== undefined) setBusinessAssets(progress.businessAssets);
        if (progress.cgtAssets !== undefined) setCgtAssets(progress.cgtAssets);
        if (progress.foreignIncome !== undefined) setForeignIncome(progress.foreignIncome);
        if (progress.daysAbroad !== undefined) setDaysAbroad(progress.daysAbroad);
        if (progress.consecutiveDaysAbroad !== undefined) setConsecutiveDaysAbroad(progress.consecutiveDaysAbroad);
        if (progress.foreignTaxesPaid !== undefined) setForeignTaxesPaid(progress.foreignTaxesPaid);
        if (progress.trustLoanAmount !== undefined) setTrustLoanAmount(progress.trustLoanAmount);
        if (progress.trustLoanRate !== undefined) setTrustLoanRate(progress.trustLoanRate);
        if (progress.twoPotWithdrawal !== undefined) setTwoPotWithdrawal(progress.twoPotWithdrawal);
        if (progress.twoPotTaxDirectiveWithheld !== undefined) setTwoPotTaxDirectiveWithheld(progress.twoPotTaxDirectiveWithheld);
        if (progress.maritalRegime !== undefined) setMaritalRegime(progress.maritalRegime);
        if (progress.marriageCoP !== undefined) setMarriageCoP(progress.marriageCoP);
        if (progress.hasCompanyCar !== undefined) setHasCompanyCar(progress.hasCompanyCar);
        if (progress.carValue !== undefined) setCarValue(progress.carValue);
        if (progress.carMaintenance !== undefined) setCarMaintenance(progress.carMaintenance);
        if (progress.unemployedMonths !== undefined) setUnemployedMonths(progress.unemployedMonths);
        if (progress.monthlyIncomeWhenEmployed !== undefined) setMonthlyIncomeWhenEmployed(progress.monthlyIncomeWhenEmployed);
        if (progress.trustBeneficiaryIncome !== undefined) setTrustBeneficiaryIncome(progress.trustBeneficiaryIncome);
        if (progress.daysCurrentYear !== undefined) setDaysCurrentYear(progress.daysCurrentYear);
        if (progress.daysPrev5Years !== undefined) setDaysPrev5Years(progress.daysPrev5Years);
        if (progress.assetsDisclosure !== undefined) setAssetsDisclosure(progress.assetsDisclosure);
        if (progress.liabilitiesDisclosure !== undefined) setLiabilitiesDisclosure(progress.liabilitiesDisclosure);
        if (progress.vccInvestment !== undefined) setVccInvestment(progress.vccInvestment);
        if (progress.partnershipProfit !== undefined) setPartnershipProfit(progress.partnershipProfit);
        if (progress.rentalIncome !== undefined) setRentalIncome(progress.rentalIncome);
        if (progress.rentalExpenses !== undefined) setRentalExpenses(progress.rentalExpenses);
        if (progress.nonTaxableInheritance !== undefined) setNonTaxableInheritance(progress.nonTaxableInheritance);
        if (progress.nonTaxableLifeInsurance !== undefined) setNonTaxableLifeInsurance(progress.nonTaxableLifeInsurance);
        if (progress.nonTaxableTFSA !== undefined) setNonTaxableTFSA(progress.nonTaxableTFSA);
        if (progress.nonTaxableLottery !== undefined) setNonTaxableLottery(progress.nonTaxableLottery);
        if (progress.nonTaxableForeignPension !== undefined) setNonTaxableForeignPension(progress.nonTaxableForeignPension);
        if (progress.nonTaxableCompensation !== undefined) setNonTaxableCompensation(progress.nonTaxableCompensation);
        if (progress.nonTaxableDonations !== undefined) setNonTaxableDonations(progress.nonTaxableDonations);
        if (progress.activeNonTaxableOptions !== undefined) setActiveNonTaxableOptions(progress.activeNonTaxableOptions);
        if (progress.raCarriedForward !== undefined) setRaCarriedForward(progress.raCarriedForward);
        if (progress.travelFuel !== undefined) setTravelFuel(progress.travelFuel);
        if (progress.travelMaintenance !== undefined) setTravelMaintenance(progress.travelMaintenance);
        if (progress.travelInsurance !== undefined) setTravelInsurance(progress.travelInsurance);
        if (progress.travelInterest !== undefined) setTravelInterest(progress.travelInterest);
        if (progress.hoHasRoom !== undefined) setHoHasRoom(progress.hoHasRoom);
        if (progress.hoHasEquipment !== undefined) setHoHasEquipment(progress.hoHasEquipment);
        if (progress.hoMainlyHome !== undefined) setHoMainlyHome(progress.hoMainlyHome);
        if (progress.hoAreaOffice !== undefined) setHoAreaOffice(progress.hoAreaOffice);
        if (progress.hoAreaHome !== undefined) setHoAreaHome(progress.hoAreaHome);
        if (progress.hoRent !== undefined) setHoRent(progress.hoRent);
        if (progress.hoElectricity !== undefined) setHoElectricity(progress.hoElectricity);
        if (progress.hoRates !== undefined) setHoRates(progress.hoRates);
        if (progress.hoOtherExpenses !== undefined) setHoOtherExpenses(progress.hoOtherExpenses);
        if (progress.seTradeName !== undefined) setSeTradeName(progress.seTradeName);
        if (progress.seRevenue !== undefined) setSeRevenue(progress.seRevenue);
        if (progress.seCostOfSales !== undefined) setSeCostOfSales(progress.seCostOfSales);
        if (progress.seExpensesMarketing !== undefined) setSeExpensesMarketing(progress.seExpensesMarketing);
        if (progress.seExpensesUtilities !== undefined) setSeExpensesUtilities(progress.seExpensesUtilities);
        if (progress.seExpensesTravel !== undefined) setSeExpensesTravel(progress.seExpensesTravel);
        if (progress.seExpensesOther !== undefined) setSeExpensesOther(progress.seExpensesOther);
        if (progress.seLossBroughtForward !== undefined) setSeLossBroughtForward(progress.seLossBroughtForward);
        if (progress.irp6_1_estTaxableIncome !== undefined) setIrp6_1_estTaxableIncome(progress.irp6_1_estTaxableIncome);
        if (progress.irp6_1_estDeductions !== undefined) setIrp6_1_estDeductions(progress.irp6_1_estDeductions);
        if (progress.irp6_1_payePaid !== undefined) setIrp6_1_payePaid(progress.irp6_1_payePaid);
        if (progress.irp6_2_estTaxableIncome !== undefined) setIrp6_2_estTaxableIncome(progress.irp6_2_estTaxableIncome);
        if (progress.irp6_2_estDeductions !== undefined) setIrp6_2_estDeductions(progress.irp6_2_estDeductions);
        if (progress.irp6_2_payePaid !== undefined) setIrp6_2_payePaid(progress.irp6_2_payePaid);
        if (progress.irp6_2_priorPaid !== undefined) setIrp6_2_priorPaid(progress.irp6_2_priorPaid);
        if (progress.csvIncomeItems !== undefined) setCsvIncomeItems(progress.csvIncomeItems);
        if (progress.csvExpenseItems !== undefined) setCsvExpenseItems(progress.csvExpenseItems);
        if (progress.csvFileName !== undefined) setCsvFileName(progress.csvFileName);
      } else {
        // Reset to default states if no cache found (so switching members resets correctly)
        setCurrentStep(0);
        setProfilePath('groupA');
        setCsvIncomeItems([]);
        setCsvExpenseItems([]);
        setCsvFileName('');
        setShowTraceability(false);
        setIrp5s([{ id: 1, employer: 'Primary Employer', salary: 645000, allowance: 48000, taxWithheld: 138500 }]);
        setRaContrib(0);
        setHasMedical(false);
        setMedContributions(0);
        setMedDependents(0);
        setMedOtherExpenses(0);
        setHasDisability(false);
        setTfsaContrib(0);
        setIt3bs([{ id: 1, institution: 'Investec Bank', interest: 25000, dividends: 5000 }]);
        setDonations([{ id: 1, pboName: 'Red Cross SA', amount: 5000 }]);
        setHasTravelClaim(false);
        setTravelClaimMethod('scale');
        setVehiclePurchaseValue(250000);
        setTotalKmsAnnual(20000);
        setBusinessKmsAnnual(5000);
        setBusinessAssets([{ id: 1, type: 'COMPUTERS', cost: 15000, months: 12, label: 'Laptops' }]);
        setCgtAssets([{ id: 1, assetName: 'Shares Portfolio', gain: 30000, isPrimaryResidence: false }]);
        setForeignIncome(0);
        setDaysAbroad(0);
        setConsecutiveDaysAbroad(0);
        setForeignTaxesPaid(0);
        setTrustLoanAmount(0);
        setTrustLoanRate(0);
        setTwoPotWithdrawal(0);
        setTwoPotTaxDirectiveWithheld(0);
        setMaritalRegime(initialMaritalRegime);
        setMarriageCoP(initialMaritalRegime === 'cop');
        setHasCompanyCar(false);
        setCarValue(250000);
        setCarMaintenance(false);
        setUnemployedMonths(0);
        setMonthlyIncomeWhenEmployed(0);
        setTrustBeneficiaryIncome(0);
        setDaysCurrentYear(365);
        setDaysPrev5Years(915);
        setAssetsDisclosure(500000);
        setLiabilitiesDisclosure(100000);
        setVccInvestment(0);
        setPartnershipProfit(0);
        setRentalIncome(0);
        setRentalExpenses(0);
        setNonTaxableInheritance(0);
        setNonTaxableLifeInsurance(0);
        setNonTaxableTFSA(0);
        setNonTaxableLottery(0);
        setNonTaxableForeignPension(0);
        setNonTaxableCompensation(0);
        setNonTaxableDonations(0);
        setActiveNonTaxableOptions({
          inheritance: false,
          lifeInsurance: false,
          tfsa: false,
          lottery: false,
          foreignPension: false,
          compensation: false,
          donations: false
        });
        setRaCarriedForward(0);
        setTravelFuel(0);
        setTravelMaintenance(0);
        setTravelInsurance(0);
        setTravelInterest(0);
        setHoHasRoom(false);
        setHoHasEquipment(false);
        setHoMainlyHome(false);
        setHoAreaOffice(0);
        setHoAreaHome(0);
        setHoRent(0);
        setHoElectricity(0);
        setHoRates(0);
        setHoOtherExpenses(0);
        setSeTradeName('');
        setSeRevenue(0);
        setSeCostOfSales(0);
        setSeExpensesMarketing(0);
        setSeExpensesUtilities(0);
        setSeExpensesTravel(0);
        setSeExpensesOther(0);
        setSeLossBroughtForward(0);
        setIrp6_1_estTaxableIncome(0);
        setIrp6_1_estDeductions(0);
        setIrp6_1_payePaid(0);
        setIrp6_2_estTaxableIncome(0);
        setIrp6_2_estDeductions(0);
        setIrp6_2_payePaid(0);
        setIrp6_2_priorPaid(0);
      }
    } catch (err) {
      console.error("Failed to parse cached progress:", err);
    }
    isLoadedRef.current = true;
  }, [activeMemberId]);

  // Save to localStorage when any state changes
  React.useEffect(() => {
    if (!isLoadedRef.current) return;
    const cacheKey = `satax_wizard_progress_${activeMemberId}`;
    const progress = {
      currentStep,
      profilePath,
      irp5s,
      raContrib,
      hasMedical,
      medContributions,
      medDependents,
      medOtherExpenses,
      hasDisability,
      tfsaContrib,
      it3bs,
      donations,
      hasTravelClaim,
      travelClaimMethod,
      vehiclePurchaseValue,
      totalKmsAnnual,
      businessKmsAnnual,
      businessAssets,
      cgtAssets,
      foreignIncome,
      daysAbroad,
      consecutiveDaysAbroad,
      foreignTaxesPaid,
      trustLoanAmount,
      trustLoanRate,
      twoPotWithdrawal,
      twoPotTaxDirectiveWithheld,
      maritalRegime,
      marriageCoP,
      hasCompanyCar,
      carValue,
      carMaintenance,
      unemployedMonths,
      monthlyIncomeWhenEmployed,
      trustBeneficiaryIncome,
      daysCurrentYear,
      daysPrev5Years,
      assetsDisclosure,
      liabilitiesDisclosure,
      vccInvestment,
      partnershipProfit,
      rentalIncome,
      rentalExpenses,
      nonTaxableInheritance,
      nonTaxableLifeInsurance,
      nonTaxableTFSA,
      nonTaxableLottery,
      nonTaxableForeignPension,
      nonTaxableCompensation,
      nonTaxableDonations,
      activeNonTaxableOptions,
      raCarriedForward,
      travelFuel,
      travelMaintenance,
      travelInsurance,
      travelInterest,
      hoHasRoom,
      hoHasEquipment,
      hoMainlyHome,
      hoAreaOffice,
      hoAreaHome,
      hoRent,
      hoElectricity,
      hoRates,
      hoOtherExpenses,
      seTradeName,
      seRevenue,
      seCostOfSales,
      seExpensesMarketing,
      seExpensesUtilities,
      seExpensesTravel,
      seExpensesOther,
      seLossBroughtForward,
      irp6_1_estTaxableIncome,
      irp6_1_estDeductions,
      irp6_1_payePaid,
      irp6_2_estTaxableIncome,
      irp6_2_estDeductions,
      irp6_2_payePaid,
      irp6_2_priorPaid,
      csvIncomeItems,
      csvExpenseItems,
      csvFileName
    };
    try {
      localStorage.setItem(cacheKey, JSON.stringify(progress));
    } catch (err) {
      console.error("Failed to save progress cache:", err);
    }
  }, [
    activeMemberId,
    currentStep,
    profilePath,
    irp5s,
    raContrib,
    hasMedical,
    medContributions,
    medDependents,
    medOtherExpenses,
    hasDisability,
    tfsaContrib,
    it3bs,
    donations,
    hasTravelClaim,
    travelClaimMethod,
    vehiclePurchaseValue,
    totalKmsAnnual,
    businessKmsAnnual,
    businessAssets,
    cgtAssets,
    foreignIncome,
    daysAbroad,
    consecutiveDaysAbroad,
    foreignTaxesPaid,
    trustLoanAmount,
    trustLoanRate,
    twoPotWithdrawal,
    twoPotTaxDirectiveWithheld,
    maritalRegime,
    marriageCoP,
    hasCompanyCar,
    carValue,
    carMaintenance,
    unemployedMonths,
    monthlyIncomeWhenEmployed,
    trustBeneficiaryIncome,
    daysCurrentYear,
    daysPrev5Years,
    assetsDisclosure,
    liabilitiesDisclosure,
    vccInvestment,
    partnershipProfit,
    rentalIncome,
    rentalExpenses,
    nonTaxableInheritance,
    nonTaxableLifeInsurance,
    nonTaxableTFSA,
    nonTaxableLottery,
    nonTaxableForeignPension,
    nonTaxableCompensation,
    nonTaxableDonations,
    activeNonTaxableOptions,
    raCarriedForward,
    travelFuel,
    travelMaintenance,
    travelInsurance,
    travelInterest,
    hoHasRoom,
    hoHasEquipment,
    hoMainlyHome,
    hoAreaOffice,
    hoAreaHome,
    hoRent,
    hoElectricity,
    hoRates,
    hoOtherExpenses,
    seTradeName,
    seRevenue,
    seCostOfSales,
    seExpensesMarketing,
    seExpensesUtilities,
    seExpensesTravel,
    seExpensesOther,
    seLossBroughtForward,
    irp6_1_estTaxableIncome,
    irp6_1_estDeductions,
    irp6_1_payePaid,
    irp6_2_estTaxableIncome,
    irp6_2_estDeductions,
    irp6_2_payePaid,
    irp6_2_priorPaid,
    csvIncomeItems,
    csvExpenseItems,
    csvFileName
  ]);

  const getSteps = () => {
    return [
      { id: 'welcome', title: "Let's Get Started" },
      { id: 'profile_select', title: 'Choose ITR12 Pathway' },
      { id: 'taxpayer_details', title: 'Taxpayer Details' },
      { id: 'residency', title: 'Residency Check' }
    ];
  };

  const steps = getSteps();

  // Add asset
  const addAsset = (e) => {
    e.preventDefault();
    if (!newAssetCost || !newAssetLabel) return;
    const newAsset = {
      id: Date.now(),
      type: newAssetType,
      cost: parseFloat(newAssetCost),
      months: parseInt(newAssetMonths),
      label: newAssetLabel
    };
    setBusinessAssets([...businessAssets, newAsset]);
    setNewAssetCost('');
    setNewAssetLabel('');
  };

  const deleteAsset = (id) => {
    setBusinessAssets(businessAssets.filter(a => a.id !== id));
  };

  // Tax calculations coordinating ITR12 details
  const getCalculatedTax = () => {
    // Spousal splits for CoP
    const copFactor = marriageCoP ? 0.5 : 1.0;

    // Sums from lists
    const totalSalary = irp5s.reduce((sum, item) => sum + item.salary, 0);
    const totalAllowance = irp5s.reduce((sum, item) => sum + item.allowance, 0);
    const totalTaxWithheld = irp5s.reduce((sum, item) => sum + item.taxWithheld, 0);

    const totalInterestRaw = it3bs.reduce((sum, item) => sum + item.interest, 0) * copFactor;
    const interestExemption = userAge >= 65 ? 34500 : 23800;
    const taxableInterest = Math.max(0, totalInterestRaw - interestExemption);

    const totalCGTGain = cgtAssets.reduce((sum, item) => {
      const splitGain = item.gain * copFactor;
      if (item.isPrimaryResidence) {
        return sum + Math.max(0, splitGain - 2000000);
      }
      return sum + splitGain;
    }, 0);

    const totalCharityDonation = donations.reduce((sum, item) => sum + item.amount, 0);

    // 1. Fringe vehicle and loan benefits
    let annualFringeVehicle = 0;
    if (profilePath !== 'groupA' && hasCompanyCar) {
      annualFringeVehicle = calculateVehicleFringeBenefit(carValue, carMaintenance, false);
    }

    // 2. Foreign Income Exemption
    let exemptForeignIncome = 0;
    let taxableForeignIncome = 0;
    if (profilePath === 'groupC' && foreignIncome > 0) {
      const foreignEx = calculateForeignIncomeExemption(foreignIncome, daysAbroad, consecutiveDaysAbroad);
      exemptForeignIncome = foreignEx.exemptAmount;
      taxableForeignIncome = foreignEx.taxableAmount;
    }

    // 3. Two Pot
    const taxableTwoPot = twoPotWithdrawal;

    // 4. Wear and Tear
    let totalWearAndTear = 0;
    if (profilePath !== 'groupA') {
      totalWearAndTear = businessAssets.reduce((acc, a) => acc + calculateWearAndTear(a.cost, a.type, a.months), 0);
    }

    // Gross salary + allowances + taxable interest
    const baseSalaries = totalSalary + totalAllowance + annualFringeVehicle + taxableForeignIncome + taxableTwoPot + taxableInterest;

    // Self-Employed net business income worksheet calculation
    const seNetProfit = seRevenue - seCostOfSales - seExpensesMarketing - seExpensesUtilities - seExpensesTravel - seExpensesOther;
    const taxableBusinessProfit = seNetProfit > 0 ? Math.max(0, seNetProfit - seLossBroughtForward) : 0;
    const carriedForwardBusinessLoss = seNetProfit < 0 ? (seLossBroughtForward + Math.abs(seNetProfit)) : Math.max(0, seLossBroughtForward - seNetProfit);

    // Business income / partnerships / rental
    const netRentalProfit = Math.max(0, rentalIncome - rentalExpenses) * copFactor;
    const partnerProfits = partnershipProfit;

    // VCC 12J deduction
    const vccDeduction = profilePath === 'groupC' ? vccInvestment : 0;

    // Total gross income before deductions (including taxable business profit for sole proprietors)
    const grossIncomeBeforeDeduction = baseSalaries + netRentalProfit + partnerProfits + trustBeneficiaryIncome + taxableBusinessProfit;

    // 6. Travel claims
    let travelDeduction = 0;
    if (hasTravelClaim && (totalAllowance > 0 || travelClaimMethod === 'simplified')) {
      travelDeduction = calculateTravelDeduction(
        vehiclePurchaseValue,
        totalKmsAnnual,
        businessKmsAnnual,
        totalAllowance,
        travelClaimMethod,
        taxYear,
        {
          fuel: travelFuel,
          maintenance: travelMaintenance,
          insurance: travelInsurance,
          interest: travelInterest
        }
      );
    }

    // Home Office Deduction Apportionment
    let hoDeduction = 0;
    if (hoHasRoom && hoHasEquipment && hoMainlyHome && hoAreaHome > 0 && hoAreaOffice > 0) {
      const hoRatio = hoAreaOffice / hoAreaHome;
      const totalSharedExpenses = hoRent + hoElectricity + hoRates + hoOtherExpenses;
      hoDeduction = totalSharedExpenses * hoRatio;
    }

    // 7. CGT inclusion
    let includedCGT = 0;
    let estimatedCGT = 0;
    if (totalCGTGain > 0) {
      const cgtRes = calculateCGT(totalCGTGain, 'individual', 0, taxYear);
      includedCGT = cgtRes.includedAmount;
      estimatedCGT = cgtRes.taxEstimated;
    }

    // 5. RA Deduction (depends on other deductions to cap allowed RA and prevent assessed loss)
    let allowedRa = 0;
    let carriedForwardRa = 0;
    if (raContrib > 0 || raCarriedForward > 0) {
      const taxableIncomeBeforeRA = grossIncomeBeforeDeduction - travelDeduction - totalWearAndTear - vccDeduction - hoDeduction + includedCGT;
      const raResult = calculateRADeduction(
        raContrib,
        grossIncomeBeforeDeduction,
        taxableIncomeBeforeRA,
        taxYear,
        raCarriedForward
      );
      allowedRa = raResult.allowed;
      carriedForwardRa = raResult.carriedForward;
    }

    // 8. Charity donations (Section 18A)
    let allowedCharity = 0;
    if (profilePath !== 'groupA' && totalCharityDonation > 0) {
      const preCharityIncome = Math.max(0, grossIncomeBeforeDeduction - allowedRa - travelDeduction - totalWearAndTear - vccDeduction - hoDeduction + includedCGT);
      const cap10 = preCharityIncome * 0.10;
      allowedCharity = Math.min(totalCharityDonation, cap10);
    }

    // 9. Total Taxable Income
    const finalTaxableIncome = Math.max(
      0,
      grossIncomeBeforeDeduction - allowedRa - travelDeduction - totalWearAndTear - vccDeduction - allowedCharity - hoDeduction + includedCGT
    );

    const basePIT = calculatePIT(finalTaxableIncome, userAge, taxYear);

    // 10. Medical scheme credits (including disability flag under Section 6B)
    let medicalCreditsVal = 0;
    let section6AVal = 0;
    let section6BVal = 0;
    if (hasMedical && medContributions > 0) {
      const medCredits = calculateMedicalCredits(
        medContributions / 12,
        medDependents,
        medOtherExpenses,
        finalTaxableIncome,
        userAge,
        hasDisability,
        taxYear
      );
      medicalCreditsVal = medCredits.totalMedicalCredits;
      section6AVal = medCredits.section6A;
      section6BVal = medCredits.section6B;
    }

    // 11. TFSA Penalty
    let tfsaPenaltyVal = 0;
    if (profilePath !== 'groupA' && tfsaContrib > 0) {
      tfsaPenaltyVal = calculateTFSAPenalty(tfsaContrib, taxYear).penaltyTax;
    }

    // Net tax liability to SARS
    // Tax due from brackets minus medical credits plus TFSA penalty
    const netTaxDue = Math.max(0, basePIT.taxDue - medicalCreditsVal) + tfsaPenaltyVal;

    // Total tax paid during the year
    const totalTaxPaid = totalTaxWithheld + twoPotTaxDirectiveWithheld + foreignTaxesPaid;
    const refundOrOwed = totalTaxPaid - netTaxDue;

    // Residency
    const isResident = calculateResidencyTest(daysCurrentYear, [daysPrev5Years / 5, daysPrev5Years / 5, daysPrev5Years / 5, daysPrev5Years / 5, daysPrev5Years / 5]);

    // Financial Wellness
    const isPost2026 = taxYear === TAX_YEARS.Y2027;
    const tfsaCap = isPost2026 ? TAX_SETTINGS.tfsaCapY2027 : TAX_SETTINGS.tfsaCapY2026;
    const wellnessScore = calculateFinancialWellnessScore({
      raUsed: raContrib,
      raLimit: isPost2026 ? TAX_SETTINGS.raLimitY2027 : TAX_SETTINGS.raLimitY2026,
      tfsaUsed: tfsaContrib,
      tfsaCap,
      tfsaPenalty: tfsaPenaltyVal,
      hasMedical,
      hasTravelLog: logbookData?.trips?.length > 0
    });

    const totalNonTaxable = 
      (activeNonTaxableOptions.inheritance ? nonTaxableInheritance : 0) +
      (activeNonTaxableOptions.lifeInsurance ? nonTaxableLifeInsurance : 0) +
      (activeNonTaxableOptions.tfsa ? nonTaxableTFSA : 0) +
      (activeNonTaxableOptions.lottery ? nonTaxableLottery : 0) +
      (activeNonTaxableOptions.foreignPension ? nonTaxableForeignPension : 0) +
      (activeNonTaxableOptions.compensation ? nonTaxableCompensation : 0) +
      (activeNonTaxableOptions.donations ? nonTaxableDonations : 0);

    // Call the master orchestrator to construct the AuditLogObject
    const fullCalc = calculateITR12Tax({
      baseSalaries,
      partnershipProfit,
      rentalIncome,
      rentalExpenses,
      trustBeneficiaryIncome,
      seRevenue,
      seCostOfSales,
      seExpensesMarketing,
      seExpensesUtilities,
      seExpensesTravel,
      seExpensesOther,
      seLossBroughtForward,
      vccInvestment,
      hasTravelClaim,
      vehiclePurchaseValue,
      totalKmsAnnual,
      businessKmsAnnual,
      totalAllowance,
      travelClaimMethod,
      travelFuel,
      travelMaintenance,
      travelInsurance,
      travelInterest,
      hoHasRoom,
      hoHasEquipment,
      hoMainlyHome,
      hoAreaHome,
      hoAreaOffice,
      hoRent,
      hoElectricity,
      hoRates,
      hoOtherExpenses,
      raContrib,
      raCarriedForward,
      totalCharityDonation,
      tfsaContrib,
      totalCGTGain,
      hasMedical,
      medContributions,
      medDependents,
      medOtherExpenses,
      hasDisability,
      totalTaxWithheld,
      twoPotTaxDirectiveWithheld,
      foreignTaxesPaid,
      userAge,
      daysCurrentYear,
      daysPrev5Years,
      cgtCopSplit: false,
      maritalRegime,
      totalNonTaxable,
      provisionalTaxPaid_Aug: irp6_2_priorPaid,
      provisionalTaxPaid_Feb: irp6_2_payePaid,
      isProvisional: profilePath === 'groupC' || (irp6_2_priorPaid > 0 || irp6_2_payePaid > 0),
      provisionalEstimate: irp6_2_estTaxableIncome
    }, taxYear);

    // Cache the AuditLogObject securely in localStorage for Vault export
    localStorage.setItem(`satax_wizard_auditLog_${activeMemberId}`, JSON.stringify(fullCalc.auditLog));

    return {
      ...fullCalc.results,
      totalWearAndTear,
      wellnessScore
    };
  };

  const calc = getCalculatedTax();

  // Feature locking based on subscriptions (Core, Wealth, Capital Tiers)
  const isStepLocked = (stepId) => {
    if (['welcome', 'profile_select', 'taxpayer_details', 'residency'].includes(stepId)) return false;
    if (subscription === 'capital' || subscription === 'admin') return false;
    
    if (subscription === 'none') {
      return [
        'income_salary', 'ra_contributions', 'investments_it3b', 'cgt_losses', 
        'travel_logbook', 'deductions_home', 'non_taxable', 'unemployed', 
        'trust_beneficiary', 'assets_liabilities', 'residency', 'medical_scheme', 
        'fringe_benefits', 'tfsa', 'charity_donations', 'marriage_cop', 
        'self_employed', 'foreign_expat', 'partnership', 'foreign_tax_credit', 
        'rental_income', 'vcc_investment', 'irp6_provisional', 'summary'
      ].includes(stepId);
    }
    
    if (subscription === 'core') {
      return [
        'ra_contributions', 'investments_it3b', 'cgt_losses', 'travel_logbook', 
        'deductions_home', 'non_taxable', 'unemployed', 'trust_beneficiary', 
        'assets_liabilities', 'residency', 'medical_scheme', 'fringe_benefits', 
        'tfsa', 'charity_donations', 'marriage_cop', 'self_employed', 
        'foreign_expat', 'partnership', 'foreign_tax_credit', 'rental_income', 
        'vcc_investment', 'irp6_provisional'
      ].includes(stepId);
    }
    
    if (subscription === 'wealth') {
      return [
        'cgt_losses', 'travel_logbook', 'deductions_home', 'trust_beneficiary',
        'self_employed', 'foreign_expat', 'partnership', 'foreign_tax_credit', 
        'rental_income', 'vcc_investment', 'irp6_provisional'
      ].includes(stepId);
    }
    
    return false;
  };

  const currentStepData = steps[currentStep] || { id: '', title: '' };
  const locked = isStepLocked(currentStepData.id);

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const [submissionIntervalId, setSubmissionIntervalId] = useState(null);

  const startSarsSubmission = () => {
    setSubmittingToSars(true);
    setSubmissionStep(0);
    setSubmissionLogs([]);
    
    const logs = [
      "🚧 [GATEWAY STATUS: UNDER CONSTRUCTION - SECURE SANDBOX SIMULATOR]",
      "📡 CONNECTING TO GATEWAY.SARSEFILING.CO.ZA (Practitioner Port v4.2)...",
      "🔑 VERIFYING TAX PRACTITIONER CREDENTIALS: Marc David Sevitz (PR-0009352)...",
      "🛡️ ESTABLISHING SECURE TUNNEL USING AES-256 ROTATING ENDPOINT KEYS...",
      "📄 RETRIEVING ITR12 ENCRYPTED XML DATA PAYLOAD...",
      "🔍 RUNNING POPIA COMPLIANCE CHECKS & CRYPTOGRAPHIC VERIFICATION...",
      "📝 SIGNING TRANSMISSION PAYLOAD WITH SHA-256 PRACTITIONER SIGNATURE...",
      "📦 UPLOADING ITR12 RETURN AND ASSOCIATED SECURE VAULT ATTACHMENTS...",
      "📨 SARS GATEWAY CONFIRMATION RECEIVED. STATUS: RECEIVED BY SARS.",
      "🧾 SARS RECEIPT GENERATED: ITR12-82749208-REC",
      "🎉 ITA34 AUTO-ASSESSMENT ISSUED - STATUS: ACCEPTED BY SARS."
    ];

    let currentLogIndex = 0;
    const id = setInterval(() => {
      if (currentLogIndex < logs.length) {
        setSubmissionLogs(prev => [...prev, logs[currentLogIndex]]);
        setSubmissionStep(currentLogIndex);
        currentLogIndex++;
      } else {
        clearInterval(id);
      }
    }, 700);
    setSubmissionIntervalId(id);
  };

  const abortSarsSubmission = () => {
    if (submissionIntervalId) {
      clearInterval(submissionIntervalId);
    }
    setSubmittingToSars(false);
    setSubmissionStep(0);
    setSubmissionLogs([]);
  };

  const handleCompleteFiling = () => {
    onFilingCompleted(calc);
  };

  const handleCompleteSetup = () => {
    if (onUpdateActiveMember) {
      onUpdateActiveMember({
        profilePath,
        age: userAge,
        daysCurrentYear,
        daysPrev5Years,
        isResident: calc.isResident
      });
    }

    const cacheKey = `satax_wizard_progress_${activeMemberId}`;
    let progress = {};
    try {
      const cached = localStorage.getItem(cacheKey);
      if (cached) progress = JSON.parse(cached);
    } catch (e) {}

    progress.profilePath = profilePath;
    progress.daysCurrentYear = daysCurrentYear;
    progress.daysPrev5Years = daysPrev5Years;
    progress.isResident = calc.isResident;

    localStorage.setItem(cacheKey, JSON.stringify(progress));

    if (onNavigate) {
      onNavigate('dashboard');
    }
  };

  return (
    <div className="card animate-slide-in" style={{ maxWidth: '800px', margin: '30px auto' }}>
      
      {/* Mascot Daphne & Scooby dog emblem SVG */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '15px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {/* Detailed premium Scooby outline SVG */}
          <svg width="40" height="40" viewBox="0 0 100 100" fill="none">
            <circle cx="50" cy="50" r="48" fill="rgba(251, 191, 36, 0.15)" stroke="hsl(var(--accent-red))" strokeWidth="2" />
            {/* Scooby Collar */}
            <rect x="35" y="70" width="30" height="8" rx="2" fill="hsl(var(--accent-green))" />
            <circle cx="50" cy="74" r="6" fill="hsl(var(--accent-red))" />
            {/* Scooby Ears */}
            <path d="M30 45 L20 25 C25 20, 35 25, 38 35 Z" fill="#b45309" />
            <path d="M70 45 L80 25 C75 20, 65 25, 62 35 Z" fill="#b45309" />
            {/* Scooby Head */}
            <path d="M35 35 Q50 30 65 35 Q70 50 65 65 Q50 75 35 65 Q30 50 35 35 Z" fill="#d97706" />
            {/* Scooby Snout */}
            <path d="M40 52 Q50 48 60 52 Q62 60 50 65 Q38 60 40 52 Z" fill="#78350f" />
            <path d="M47 50 L53 50 L50 54 Z" fill="black" />
            {/* Scooby Eyes */}
            <ellipse cx="43" cy="42" rx="4" ry="6" fill="white" />
            <circle cx="43" cy="42" r="2" fill="black" />
            <ellipse cx="57" cy="42" rx="4" ry="6" fill="white" />
            <circle cx="57" cy="42" r="2" fill="black" />
          </svg>
          <div>
            <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', color: 'hsl(var(--accent-red))' }}>Daphne ITR12 Wizard</h3>
            <p style={{ margin: 0, fontSize: '0.75rem', color: 'hsl(var(--text-secondary))' }}>SARS Taxpayer Assistant Mascot</p>
          </div>
        </div>
        <div style={{ fontSize: '0.85rem', color: 'hsl(var(--text-secondary))' }}>
          Step {currentStep + 1} of {steps.length}: <strong>{currentStepData.title}</strong>
        </div>
      </div>

      <div style={{ height: '4px', backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: '2px', marginBottom: '30px', overflow: 'hidden' }}>
        <div style={{
          height: '100%',
          width: `${((currentStep + 1) / steps.length) * 100}%`,
          backgroundColor: 'hsl(var(--accent-green))',
          transition: 'width 0.3s ease'
        }}></div>
      </div>

      {locked ? (
        <div style={{ textAlign: 'center', padding: '40px 20px' }}>
          <div style={{ fontSize: '3rem', marginBottom: '15px' }}>🔒</div>
          <h3 style={{ marginBottom: '10px' }}>Filing Module Locked</h3>
          <p style={{ color: 'hsl(var(--text-secondary))', marginBottom: '25px', fontSize: '0.95rem', maxWidth: '500px', margin: '0 auto 25px auto' }}>
            The <strong>{currentStepData.title}</strong> module is locked under your {subscription.toUpperCase()} plan. 
            Upgrading your plan unlocks direct individual filing worksheets.
          </p>
          <button onClick={onNavigatePricing} className="btn btn-secondary">
            Upgrade Plan to Unlock
          </button>
        </div>
      ) : (
        <div style={{ minHeight: '320px', marginBottom: '30px' }}>
          
          {currentStepData.id === 'welcome' && (
            <div>
              <h2>Hello! I'm Daphne, your SARS eFiling Guide.</h2>
              <p style={{ color: 'hsl(var(--text-secondary))', marginTop: '10px', marginBottom: '20px' }}>
                I will help you prepare and file your Individual Income Tax return (**ITR12**) with 100% precision. Let's get started, {memberName}!
              </p>
            </div>
          )}

          {currentStepData.id === 'profile_select' && (
            <div>
              <h3 style={{ marginBottom: '15px' }}>Select ITR12 filing profile path</h3>
              <p style={{ color: 'hsl(var(--text-secondary))', marginBottom: '20px' }}>
                Choosing a profile customizes the questionnaire to match your earnings.
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                <label className="card" style={{ display: 'flex', alignItems: 'center', gap: '15px', padding: '16px', cursor: 'pointer', backgroundColor: profilePath === 'groupA' ? 'rgba(74,222,128,0.03)' : '' }}>
                  <input type="radio" name="profile" checked={profilePath === 'groupA'} onChange={() => setProfilePath('groupA')} style={{ width: '20px', height: '20px' }} />
                  <div>
                    <strong>Group A: Salary Earner / Pensioner ITR12</strong>
                    <p style={{ fontSize: '0.85rem', color: 'hsl(var(--text-secondary))' }}>Best for employees earning salary with basic RA, interest, or travel allowances.</p>
                  </div>
                </label>

                <label className="card" style={{ display: 'flex', alignItems: 'center', gap: '15px', padding: '16px', cursor: 'pointer', backgroundColor: profilePath === 'groupB' ? 'rgba(74,222,128,0.03)' : '' }}>
                  <input type="radio" name="profile" checked={profilePath === 'groupB'} onChange={() => setProfilePath('groupB')} style={{ width: '20px', height: '20px' }} />
                  <div>
                    <strong>Group B: Self Employed / Freelancer ITR12</strong>
                    <p style={{ fontSize: '0.85rem', color: 'hsl(var(--text-secondary))' }}>Best for freelancers, sole proprietors, or individuals with vehicle benefits.</p>
                  </div>
                </label>

                <label className="card" style={{ display: 'flex', alignItems: 'center', gap: '15px', padding: '16px', cursor: 'pointer', backgroundColor: profilePath === 'groupC' ? 'rgba(74,222,128,0.03)' : '' }}>
                  <input type="radio" name="profile" checked={profilePath === 'groupC'} onChange={() => setProfilePath('groupC')} style={{ width: '20px', height: '20px' }} />
                  <div>
                    <strong>Group C: Expat / Partnership / Rental / Complex ITR12</strong>
                    <p style={{ fontSize: '0.85rem', color: 'hsl(var(--text-secondary))' }}>Best for individuals earning expat salary, partnership shares, or rental income.</p>
                  </div>
                </label>
              </div>
            </div>
          )}

          {currentStepData.id === 'taxpayer_details' && (
            <div>
              <h3 style={{ marginBottom: '15px' }}>Taxpayer personal verification</h3>
              <div className="form-group">
                <label className="form-label">Taxpayer Full Name</label>
                <input type="text" className="form-input" value={memberName} readOnly style={{ backgroundColor: 'rgba(255,255,255,0.02)' }} />
              </div>
              <div className="form-group">
                <label className="form-label">Age (for rebates verification)</label>
                <input type="number" className="form-input" value={userAge} readOnly style={{ backgroundColor: 'rgba(255,255,255,0.02)' }} />
              </div>
            </div>
          )}

          {currentStepData.id === 'income_salary' && (
            <div>
              <h3 style={{ marginBottom: '15px' }}>Salary, Pension & Two-Pot withdrawals</h3>
              
              {/* List of active IRP5s */}
              <div style={{ marginBottom: '20px' }}>
                <h4 style={{ color: 'hsl(var(--accent-green))', marginBottom: '10px' }}>IRP5 Certificates</h4>
                {irp5s.length === 0 ? (
                  <p style={{ color: 'hsl(var(--text-muted))', fontSize: '0.85rem' }}>No certificates added yet.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {irp5s.map((item) => (
                      <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', backgroundColor: 'rgba(255,255,255,0.02)', borderRadius: '6px', border: '1px solid rgba(255,255,255,0.04)' }}>
                        <div>
                          <strong>{item.employer}</strong>
                          <div style={{ fontSize: '0.8rem', color: 'hsl(var(--text-secondary))' }}>
                            Salary: R {item.salary.toLocaleString()} | Allowance: R {item.allowance.toLocaleString()} | PAYE: R {item.taxWithheld.toLocaleString()}
                          </div>
                        </div>
                        <button onClick={() => setIrp5s(irp5s.filter(i => i.id !== item.id))} style={{ background: 'none', border: 'none', color: '#ff4a5a', fontSize: '1.2rem', cursor: 'pointer', padding: '0 5px' }}>×</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Form to add IRP5 */}
              <div className="card" style={{ padding: '15px', backgroundColor: 'rgba(255,255,255,0.01)', marginBottom: '20px' }}>
                <h4 style={{ fontSize: '0.95rem', color: 'hsl(var(--accent-red))', marginBottom: '10px' }}>+ Add IRP5 Certificate</h4>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label" style={{ fontSize: '0.75rem' }}>Employer Name</label>
                    <input type="text" className="form-input" style={{ padding: '6px' }} value={newEmployer} onChange={(e) => setNewEmployer(e.target.value)} placeholder="e.g. Acme Corp" />
                  </div>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label" style={{ fontSize: '0.75rem' }}>Annual Salary (3601)</label>
                    <input type="number" className="form-input" style={{ padding: '6px' }} value={newSalary} onChange={(e) => setNewSalary(e.target.value)} />
                  </div>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label" style={{ fontSize: '0.75rem' }}>Travel Allowance (3701)</label>
                    <input type="number" className="form-input" style={{ padding: '6px' }} value={newAllowance} onChange={(e) => setNewAllowance(e.target.value)} />
                  </div>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label" style={{ fontSize: '0.75rem' }}>PAYE Tax Withheld (4102)</label>
                    <input type="number" className="form-input" style={{ padding: '6px' }} value={newTaxWithheld} onChange={(e) => setNewTaxWithheld(e.target.value)} />
                  </div>
                </div>
                <button type="button" onClick={(e) => {
                  e.preventDefault();
                  if (!newEmployer || !newSalary) return;
                  setIrp5s([...irp5s, { id: Date.now(), employer: newEmployer, salary: parseFloat(newSalary) || 0, allowance: parseFloat(newAllowance) || 0, taxWithheld: parseFloat(newTaxWithheld) || 0 }]);
                  setNewEmployer(''); setNewSalary(''); setNewAllowance(''); setNewTaxWithheld('');
                }} className="btn btn-outline" style={{ marginTop: '12px', padding: '6px 12px', fontSize: '0.8rem', width: '100%', borderColor: 'hsl(var(--accent-red))', color: 'hsl(var(--accent-red))' }}>Add Certificate Record</button>
              </div>

              <hr style={{ margin: '15px 0', borderColor: 'rgba(255,255,255,0.06)' }} />
              <div className="form-group">
                <label className="form-label">Two-Pot Savings Pot Withdrawal Amount</label>
                <input type="number" className="form-input" value={twoPotWithdrawal === 0 ? '' : twoPotWithdrawal} onChange={(e) => setTwoPotWithdrawal(e.target.value === '' ? 0 : (parseFloat(e.target.value) || 0))} />
              </div>
              <div className="form-group">
                <label className="form-label">Two-Pot Tax Directive Withheld</label>
                <input type="number" className="form-input" value={twoPotTaxDirectiveWithheld === 0 ? '' : twoPotTaxDirectiveWithheld} onChange={(e) => setTwoPotTaxDirectiveWithheld(e.target.value === '' ? 0 : (parseFloat(e.target.value) || 0))} />
              </div>
            </div>
          )}

          {currentStepData.id === 'ra_contributions' && (
            <div>
              <h3 style={{ marginBottom: '15px' }}>Retirement Annuity (Sec 11F)</h3>
              <p style={{ color: 'hsl(var(--text-secondary))', marginBottom: '15px', fontSize: '0.9rem' }}>
                Contributions paid to a retirement annuity, pension, or provident fund are deductible up to 27.5% of your income, capped at R350,000 (pre-2026) or R430,000 (post-2026).
              </p>
              <div className="form-group">
                <label className="form-label">Current Year Contributions (SARS Code 4006)</label>
                <input type="number" className="form-input" value={raContrib === 0 ? '' : raContrib} onChange={(e) => setRaContrib(e.target.value === '' ? 0 : (parseFloat(e.target.value) || 0))} placeholder="e.g. 50000" />
              </div>
              <div className="form-group">
                <label className="form-label">Prior Year Carried Forward Contributions (SARS Code 4029)</label>
                <input type="number" className="form-input" value={raCarriedForward === 0 ? '' : raCarriedForward} onChange={(e) => setRaCarriedForward(e.target.value === '' ? 0 : (parseFloat(e.target.value) || 0))} placeholder="e.g. 15000" />
              </div>

              {(raContrib > 0 || raCarriedForward > 0) && (
                <div className="card" style={{ backgroundColor: 'rgba(74,222,128,0.04)', borderColor: 'rgba(74,222,128,0.15)', marginTop: '15px' }}>
                  <h4 style={{ fontSize: '0.9rem', color: 'hsl(var(--accent-green))', marginBottom: '8px' }}>Section 11F Deduction Preview</h4>
                  <ul style={{ fontSize: '0.82rem', color: 'hsl(var(--text-secondary))', paddingLeft: '15px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <li>Total RA Pool: <strong>R {(raContrib + raCarriedForward).toLocaleString()}</strong></li>
                    <li>Allowed Deduction This Year: <strong>R {calc.allowedRa.toLocaleString()}</strong></li>
                    <li>Excess Carried Forward to Next Year: <strong>R {calc.carriedForwardRa.toLocaleString()}</strong></li>
                  </ul>
                </div>
              )}
            </div>
          )}

          {currentStepData.id === 'investments_it3b' && (
            <div>
              <h3 style={{ marginBottom: '15px' }}>Interest & Investment Income (IT3b)</h3>

              {/* List of active IT3bs */}
              <div style={{ marginBottom: '20px' }}>
                <h4 style={{ color: 'hsl(var(--accent-green))', marginBottom: '10px' }}>IT3b Certificates</h4>
                {it3bs.length === 0 ? (
                  <p style={{ color: 'hsl(var(--text-muted))', fontSize: '0.85rem' }}>No certificates added yet.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {it3bs.map((item) => (
                      <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', backgroundColor: 'rgba(255,255,255,0.02)', borderRadius: '6px', border: '1px solid rgba(255,255,255,0.04)' }}>
                        <div>
                          <strong>{item.institution}</strong>
                          <div style={{ fontSize: '0.8rem', color: 'hsl(var(--text-secondary))' }}>
                            Interest: R {item.interest.toLocaleString()} | Dividends: R {item.dividends.toLocaleString()}
                          </div>
                        </div>
                        <button onClick={() => setIt3bs(it3bs.filter(i => i.id !== item.id))} style={{ background: 'none', border: 'none', color: '#ff4a5a', fontSize: '1.2rem', cursor: 'pointer', padding: '0 5px' }}>×</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Form to add IT3b */}
              <div className="card" style={{ padding: '15px', backgroundColor: 'rgba(255,255,255,0.01)', marginBottom: '20px' }}>
                <h4 style={{ fontSize: '0.95rem', color: 'hsl(var(--accent-red))', marginBottom: '10px' }}>+ Add IT3b Certificate</h4>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label" style={{ fontSize: '0.75rem' }}>Financial Institution</label>
                    <input type="text" className="form-input" style={{ padding: '6px' }} value={newInstitution} onChange={(e) => setNewInstitution(e.target.value)} placeholder="e.g. Nedbank" />
                  </div>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label" style={{ fontSize: '0.75rem' }}>Local Interest Earned</label>
                    <input type="number" className="form-input" style={{ padding: '6px' }} value={newInterest} onChange={(e) => setNewInterest(e.target.value)} />
                  </div>
                  <div className="form-group" style={{ margin: 0, gridColumn: 'span 2' }}>
                    <label className="form-label" style={{ fontSize: '0.75rem' }}>Local Dividends Earned</label>
                    <input type="number" className="form-input" style={{ padding: '6px' }} value={newDividends} onChange={(e) => setNewDividends(e.target.value)} />
                  </div>
                </div>
                <button type="button" onClick={(e) => {
                  e.preventDefault();
                  if (!newInstitution || !newInterest) return;
                  setIt3bs([...it3bs, { id: Date.now(), institution: newInstitution, interest: parseFloat(newInterest) || 0, dividends: parseFloat(newDividends) || 0 }]);
                  setNewInstitution(''); setNewInterest(''); setNewDividends('');
                }} className="btn btn-outline" style={{ marginTop: '12px', padding: '6px 12px', fontSize: '0.8rem', width: '100%', borderColor: 'hsl(var(--accent-red))', color: 'hsl(var(--accent-red))' }}>Add IT3b Record</button>
              </div>

              <span style={{ fontSize: '0.8rem', color: 'hsl(var(--text-muted))' }}>
                Note: Local interest carries standard SARS exemptions of R23,800 (under 65) or R34,500 (65+). Splitting 50/50 if married in Community of Property.
              </span>
            </div>
          )}

          {currentStepData.id === 'cgt_losses' && (
            <div>
              <h3 style={{ marginBottom: '15px' }}>Capital Gains & Losses</h3>

              {/* List of CGT Assets */}
              <div style={{ marginBottom: '20px' }}>
                <h4 style={{ color: 'hsl(var(--accent-green))', marginBottom: '10px' }}>Assets Disposed</h4>
                {cgtAssets.length === 0 ? (
                  <p style={{ color: 'hsl(var(--text-muted))', fontSize: '0.85rem' }}>No assets added yet.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {cgtAssets.map((item) => (
                      <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', backgroundColor: 'rgba(255,255,255,0.02)', borderRadius: '6px', border: '1px solid rgba(255,255,255,0.04)' }}>
                        <div>
                          <strong>{item.assetName}</strong>
                          <div style={{ fontSize: '0.8rem', color: 'hsl(var(--text-secondary))' }}>
                            Gain/Loss: R {item.gain.toLocaleString()} {item.isPrimaryResidence ? ' (Primary Residence)' : ''}
                          </div>
                        </div>
                        <button onClick={() => setCgtAssets(cgtAssets.filter(i => i.id !== item.id))} style={{ background: 'none', border: 'none', color: '#ff4a5a', fontSize: '1.2rem', cursor: 'pointer', padding: '0 5px' }}>×</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Form to add CGT asset */}
              <div className="card" style={{ padding: '15px', backgroundColor: 'rgba(255,255,255,0.01)', marginBottom: '20px' }}>
                <h4 style={{ fontSize: '0.95rem', color: 'hsl(var(--accent-red))', marginBottom: '10px' }}>+ Add Disposed Asset</h4>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label" style={{ fontSize: '0.75rem' }}>Asset Name / Description</label>
                    <input type="text" className="form-input" style={{ padding: '6px' }} value={newAssetName} onChange={(e) => setNewAssetName(e.target.value)} placeholder="e.g. Tech Shares" />
                  </div>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label" style={{ fontSize: '0.75rem' }}>Capital Gain / Loss (ZAR)</label>
                    <input type="number" className="form-input" style={{ padding: '6px' }} value={newCgtGain} onChange={(e) => setNewCgtGain(e.target.value)} placeholder="Negative for losses" />
                  </div>
                </div>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', marginTop: '10px' }}>
                  <input type="checkbox" checked={newCgtPrimary} onChange={() => setNewCgtPrimary(!newCgtPrimary)} />
                  Is this asset a Primary Residence?
                </label>
                <button type="button" onClick={(e) => {
                  e.preventDefault();
                  if (!newAssetName || !newCgtGain) return;
                  setCgtAssets([...cgtAssets, { id: Date.now(), assetName: newAssetName, gain: parseFloat(newCgtGain) || 0, isPrimaryResidence: newCgtPrimary }]);
                  setNewAssetName(''); setNewCgtGain(''); setNewCgtPrimary(false);
                }} className="btn btn-outline" style={{ marginTop: '12px', padding: '6px 12px', fontSize: '0.8rem', width: '100%', borderColor: 'hsl(var(--accent-red))', color: 'hsl(var(--accent-red))' }}>Add Asset Record</button>
              </div>
            </div>
          )}

          {currentStepData.id === 'travel_logbook' && (
            <div>
              <h3 style={{ marginBottom: '15px' }}>Travel Logbook claims (Section 8(1)(b))</h3>
              
              <div className="card" style={{ marginBottom: '20px', padding: '16px', display: 'flex', alignItems: 'center', gap: '10px', backgroundColor: 'rgba(251,191,36,0.03)', borderColor: 'rgba(251,191,36,0.15)' }}>
                <span style={{ fontSize: '1.2rem' }}>⚠️</span>
                <span style={{ fontSize: '0.8rem', color: 'hsl(var(--text-secondary))' }}>
                  <strong>SARS Audit Rule:</strong> You MUST have a valid logbook showing daily business kilometres, opening/closing odometer, destination, and purpose to claim.
                </span>
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', marginBottom: '20px' }}>
                <input type="checkbox" checked={hasTravelClaim} onChange={() => setHasTravelClaim(!hasTravelClaim)} />
                <strong>Claim travel allowance deduction?</strong>
              </label>
              
              {hasTravelClaim && (
                <div className="animate-slide-in" style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                  <div className="form-group">
                    <label className="form-label">Deduction Method</label>
                    <select 
                      className="form-select" 
                      value={travelClaimMethod} 
                      onChange={(e) => setTravelClaimMethod(e.target.value)}
                    >
                      <option value="scale">SARS Cost Scale (Standard rate per km)</option>
                      <option value="actual">Actual Expenses (Fuel, lease, maintenance)</option>
                      <option value="simplified">Simplified SARS Rate (Capped at 8,000 km)</option>
                    </select>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                    <div className="form-group">
                      <label className="form-label">Total Annual Kms Driven</label>
                      <input type="number" className="form-input" value={totalKmsAnnual === 0 ? '' : totalKmsAnnual} onChange={(e) => setTotalKmsAnnual(e.target.value === '' ? 0 : (parseFloat(e.target.value) || 0))} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Business Kms Logged</label>
                      <input type="number" className="form-input" value={businessKmsAnnual === 0 ? '' : businessKmsAnnual} onChange={(e) => setBusinessKmsAnnual(e.target.value === '' ? 0 : (parseFloat(e.target.value) || 0))} />
                    </div>
                  </div>

                  {travelClaimMethod !== 'simplified' && (
                    <div className="form-group">
                      <label className="form-label">Vehicle Purchase Value (ZAR, incl. VAT)</label>
                      <input type="number" className="form-input" value={vehiclePurchaseValue === 0 ? '' : vehiclePurchaseValue} onChange={(e) => setVehiclePurchaseValue(e.target.value === '' ? 0 : (parseFloat(e.target.value) || 0))} />
                    </div>
                  )}

                  {travelClaimMethod === 'actual' && (
                    <div className="card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px', border: '1px solid rgba(255,255,255,0.06)' }}>
                      <h4 style={{ fontSize: '0.9rem', color: 'hsl(var(--accent-red))' }}>Actual Annual Expenses</h4>
                      
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                        <div className="form-group" style={{ margin: 0 }}>
                          <label className="form-label" style={{ fontSize: '0.72rem' }}>Fuel Cost (ZAR)</label>
                          <input type="number" className="form-input" value={travelFuel === 0 ? '' : travelFuel} onChange={(e) => setTravelFuel(e.target.value === '' ? 0 : (parseFloat(e.target.value) || 0))} />
                        </div>
                        <div className="form-group" style={{ margin: 0 }}>
                          <label className="form-label" style={{ fontSize: '0.72rem' }}>Maintenance & Repairs (ZAR)</label>
                          <input type="number" className="form-input" value={travelMaintenance === 0 ? '' : travelMaintenance} onChange={(e) => setTravelMaintenance(e.target.value === '' ? 0 : (parseFloat(e.target.value) || 0))} />
                        </div>
                        <div className="form-group" style={{ margin: 0 }}>
                          <label className="form-label" style={{ fontSize: '0.72rem' }}>Insurance & License (ZAR)</label>
                          <input type="number" className="form-input" value={travelInsurance === 0 ? '' : travelInsurance} onChange={(e) => setTravelInsurance(e.target.value === '' ? 0 : (parseFloat(e.target.value) || 0))} />
                        </div>
                        <div className="form-group" style={{ margin: 0 }}>
                          <label className="form-label" style={{ fontSize: '0.72rem' }}>Lease Interest (ZAR)</label>
                          <input type="number" className="form-input" value={travelInterest === 0 ? '' : travelInterest} onChange={(e) => setTravelInterest(e.target.value === '' ? 0 : (parseFloat(e.target.value) || 0))} />
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="card" style={{ backgroundColor: 'rgba(74,222,128,0.04)', borderColor: 'rgba(74,222,128,0.15)' }}>
                    <span style={{ fontSize: '0.85rem' }}>
                      Calculated Travel Deduction: <strong>R {calc.travelDeduction.toLocaleString()}</strong>
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}

          {currentStepData.id === 'deductions_home' && (
            <div>
              <h3 style={{ marginBottom: '15px' }}>Home Office Expenses (Apportionment)</h3>
              <p style={{ color: 'hsl(var(--text-secondary))', marginBottom: '20px', fontSize: '0.9rem' }}>
                SARS requires strict compliance for claiming home office expenses. Complete the criteria check below to verify if you qualify.
              </p>

              {/* Qualification checklist */}
              <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '10px', padding: '16px', marginBottom: '20px', border: '1px solid rgba(255,255,255,0.06)' }}>
                <h4 style={{ fontSize: '0.9rem', color: 'hsl(var(--accent-red))' }}>SARS Qualification Audit</h4>
                
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.82rem' }}>
                  <input type="checkbox" checked={hoHasRoom} onChange={() => setHoHasRoom(!hoHasRoom)} />
                  Do you have a dedicated room/study used exclusively for work?
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.82rem' }}>
                  <input type="checkbox" checked={hoHasEquipment} onChange={() => setHoHasEquipment(!hoHasEquipment)} />
                  Is the study specifically equipped with tools of your trade (PC, desk, etc.)?
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.82rem' }}>
                  <input type="checkbox" checked={hoMainlyHome} onChange={() => setHoMainlyHome(!hoMainlyHome)} />
                  Do you work mainly (&gt;50%) from home (or are you self-employed)?
                </label>
              </div>

              {!(hoHasRoom && hoHasEquipment && hoMainlyHome) ? (
                <div className="card" style={{ backgroundColor: 'rgba(255, 74, 90, 0.04)', borderColor: 'rgba(255, 74, 90, 0.15)' }}>
                  <p style={{ color: '#ff4a5a', fontSize: '0.82rem', margin: 0 }}>
                    ✗ Under current SARS guidelines, you do not qualify to claim a home office deduction. All three criteria above must be met.
                  </p>
                </div>
              ) : (
                <div className="animate-slide-in" style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                  <div className="card" style={{ backgroundColor: 'rgba(74,222,128,0.04)', borderColor: 'rgba(74,222,128,0.15)' }}>
                    <p style={{ color: '#4ade80', fontSize: '0.82rem', margin: 0 }}>
                      ✓ Qualification verified! Complete the square footage apportionment and expenses below to compute your deduction.
                    </p>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                    <div className="form-group">
                      <label className="form-label">Study / Office Area (sqm)</label>
                      <input type="number" className="form-input" value={hoAreaOffice === 0 ? '' : hoAreaOffice} onChange={(e) => setHoAreaOffice(e.target.value === '' ? 0 : (parseFloat(e.target.value) || 0))} placeholder="e.g. 15" />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Total Home Area (sqm)</label>
                      <input type="number" className="form-input" value={hoAreaHome === 0 ? '' : hoAreaHome} onChange={(e) => setHoAreaHome(e.target.value === '' ? 0 : (parseFloat(e.target.value) || 0))} placeholder="e.g. 150" />
                    </div>
                  </div>

                  <div className="card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px', border: '1px solid rgba(255,255,255,0.06)' }}>
                    <h4 style={{ fontSize: '0.9rem', color: 'hsl(var(--accent-red))' }}>Shared Annual Home Costs</h4>
                    
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                      <div className="form-group" style={{ margin: 0 }}>
                        <label className="form-label" style={{ fontSize: '0.72rem' }}>Rent / Bond Interest</label>
                        <input type="number" className="form-input" value={hoRent === 0 ? '' : hoRent} onChange={(e) => setHoRent(e.target.value === '' ? 0 : (parseFloat(e.target.value) || 0))} />
                      </div>
                      <div className="form-group" style={{ margin: 0 }}>
                        <label className="form-label" style={{ fontSize: '0.72rem' }}>Electricity & Gas</label>
                        <input type="number" className="form-input" value={hoElectricity === 0 ? '' : hoElectricity} onChange={(e) => setHoElectricity(e.target.value === '' ? 0 : (parseFloat(e.target.value) || 0))} />
                      </div>
                      <div className="form-group" style={{ margin: 0 }}>
                        <label className="form-label" style={{ fontSize: '0.72rem' }}>Rates & Taxes / Levies</label>
                        <input type="number" className="form-input" value={hoRates === 0 ? '' : hoRates} onChange={(e) => setHoRates(e.target.value === '' ? 0 : (parseFloat(e.target.value) || 0))} />
                      </div>
                      <div className="form-group" style={{ margin: 0 }}>
                        <label className="form-label" style={{ fontSize: '0.72rem' }}>Other Utilities & Cleaner</label>
                        <input type="number" className="form-input" value={hoOtherExpenses === 0 ? '' : hoOtherExpenses} onChange={(e) => setHoOtherExpenses(e.target.value === '' ? 0 : (parseFloat(e.target.value) || 0))} />
                      </div>
                    </div>
                  </div>

                  {hoAreaHome > 0 && hoAreaOffice > 0 && (
                    <div className="card" style={{ backgroundColor: 'rgba(74,222,128,0.04)', borderColor: 'rgba(74,222,128,0.15)' }}>
                      <ul style={{ fontSize: '0.82rem', paddingLeft: '15px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        <li>Apportionment Ratio: <strong>{((hoAreaOffice / hoAreaHome) * 100).toFixed(2)}%</strong></li>
                        <li>Total Deduction Allowed: <strong>R {calc.hoDeduction.toLocaleString()}</strong></li>
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {currentStepData.id === 'non_taxable' && (
            <div>
              <h3 style={{ marginBottom: '15px' }}>Amounts Non-Taxable (Disclosures)</h3>
              <p style={{ color: 'hsl(var(--text-secondary))', marginBottom: '20px', fontSize: '0.9rem' }}>
                Select any tax-exempt receipts or capital payouts you received during the tax year. Click on an option to activate and enter its value. Disclosing these explains asset growth to SARS without increasing your tax liability.
              </p>

              {/* Grid of options to select */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '12px', marginBottom: '25px' }}>
                {[
                  { key: 'inheritance', label: '🎁 Inheritance', desc: 'Family bequests' },
                  { key: 'lifeInsurance', label: '💼 Life Insurance', desc: 'Policy payouts' },
                  { key: 'tfsa', label: '💰 TFSA Payout', desc: 'Tax-free account cash' },
                  { key: 'lottery', label: '🎰 Lottery & Gambling', desc: 'South African winnings' },
                  { key: 'foreignPension', label: '🌍 Foreign Pension', desc: 'Exempt under Sec 10(1)(gC)' },
                  { key: 'compensation', label: '🛡️ Compensation', desc: 'RAF or COIDA payouts' },
                  { key: 'donations', label: '🤝 Donations Received', desc: 'Capital gifts' }
                ].map((opt) => {
                  const isActive = activeNonTaxableOptions[opt.key];
                  return (
                    <div 
                      key={opt.key}
                      onClick={() => setActiveNonTaxableOptions({
                        ...activeNonTaxableOptions,
                        [opt.key]: !isActive
                      })}
                      style={{
                        padding: '12px',
                        borderRadius: '8px',
                        border: `1px solid ${isActive ? 'hsl(var(--accent-red))' : 'rgba(255,255,255,0.06)'}`,
                        backgroundColor: isActive ? 'rgba(251, 191, 36, 0.05)' : 'rgba(255,255,255,0.01)',
                        cursor: 'pointer',
                        transition: 'all 0.2s ease',
                        textAlign: 'center'
                      }}
                    >
                      <strong style={{ display: 'block', fontSize: '0.9rem', color: isActive ? 'hsl(var(--accent-red))' : 'white' }}>{opt.label}</strong>
                      <span style={{ fontSize: '0.72rem', color: 'hsl(var(--text-muted))' }}>{opt.desc}</span>
                    </div>
                  );
                })}
              </div>

              {/* Dynamic Inputs for selected options */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }} className="animate-slide-in">
                {activeNonTaxableOptions.inheritance && (
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label" style={{ fontSize: '0.8rem', color: 'hsl(var(--accent-red))' }}>Inheritance Value (ZAR)</label>
                    <input 
                      type="number" 
                      className="form-input" 
                      value={nonTaxableInheritance === 0 ? '' : nonTaxableInheritance} 
                      onChange={(e) => setNonTaxableInheritance(e.target.value === '' ? 0 : (parseFloat(e.target.value) || 0))} 
                      placeholder="e.g. 500000"
                    />
                  </div>
                )}
                {activeNonTaxableOptions.lifeInsurance && (
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label" style={{ fontSize: '0.8rem', color: 'hsl(var(--accent-red))' }}>Life Insurance Payout (ZAR)</label>
                    <input 
                      type="number" 
                      className="form-input" 
                      value={nonTaxableLifeInsurance === 0 ? '' : nonTaxableLifeInsurance} 
                      onChange={(e) => setNonTaxableLifeInsurance(e.target.value === '' ? 0 : (parseFloat(e.target.value) || 0))} 
                      placeholder="e.g. 1500000"
                    />
                  </div>
                )}
                {activeNonTaxableOptions.tfsa && (
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label" style={{ fontSize: '0.8rem', color: 'hsl(var(--accent-red))' }}>TFSA Withdrawal / Payout (ZAR)</label>
                    <input 
                      type="number" 
                      className="form-input" 
                      value={nonTaxableTFSA === 0 ? '' : nonTaxableTFSA} 
                      onChange={(e) => setNonTaxableTFSA(e.target.value === '' ? 0 : (parseFloat(e.target.value) || 0))} 
                      placeholder="e.g. 45000"
                    />
                  </div>
                )}
                {activeNonTaxableOptions.lottery && (
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label" style={{ fontSize: '0.8rem', color: 'hsl(var(--accent-red))' }}>Lottery & Gambling Winnings (ZAR)</label>
                    <input 
                      type="number" 
                      className="form-input" 
                      value={nonTaxableLottery === 0 ? '' : nonTaxableLottery} 
                      onChange={(e) => setNonTaxableLottery(e.target.value === '' ? 0 : (parseFloat(e.target.value) || 0))} 
                      placeholder="e.g. 10000"
                    />
                  </div>
                )}
                {activeNonTaxableOptions.foreignPension && (
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label" style={{ fontSize: '0.8rem', color: 'hsl(var(--accent-red))' }}>Exempt Foreign Pension Receipts (ZAR)</label>
                    <input 
                      type="number" 
                      className="form-input" 
                      value={nonTaxableForeignPension === 0 ? '' : nonTaxableForeignPension} 
                      onChange={(e) => setNonTaxableForeignPension(e.target.value === '' ? 0 : (parseFloat(e.target.value) || 0))} 
                      placeholder="e.g. 75000"
                    />
                  </div>
                )}
                {activeNonTaxableOptions.compensation && (
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label" style={{ fontSize: '0.8rem', color: 'hsl(var(--accent-red))' }}>Compensation / RAF / COIDA Payout (ZAR)</label>
                    <input 
                      type="number" 
                      className="form-input" 
                      value={nonTaxableCompensation === 0 ? '' : nonTaxableCompensation} 
                      onChange={(e) => setNonTaxableCompensation(e.target.value === '' ? 0 : (parseFloat(e.target.value) || 0))} 
                      placeholder="e.g. 250000"
                    />
                  </div>
                )}
                {activeNonTaxableOptions.donations && (
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label" style={{ fontSize: '0.8rem', color: 'hsl(var(--accent-red))' }}>Donations / Capital Gifts Received (ZAR)</label>
                    <input 
                      type="number" 
                      className="form-input" 
                      value={nonTaxableDonations === 0 ? '' : nonTaxableDonations} 
                      onChange={(e) => setNonTaxableDonations(e.target.value === '' ? 0 : (parseFloat(e.target.value) || 0))} 
                      placeholder="e.g. 100000"
                    />
                  </div>
                )}
              </div>

              {calc.totalNonTaxable > 0 && (
                <div className="card" style={{ marginTop: '20px', backgroundColor: 'rgba(74,222,128,0.04)', borderColor: 'rgba(74,222,128,0.15)' }}>
                  <span style={{ fontSize: '0.85rem', color: 'hsl(var(--text-secondary))' }}>
                    Total Non-Taxable Capital Receipts Declared: <strong>R {calc.totalNonTaxable.toLocaleString()}</strong>
                  </span>
                </div>
              )}
            </div>
          )}

          {currentStepData.id === 'unemployed' && (
            <div>
              <h3 style={{ marginBottom: '15px' }}>Unemployed Periods</h3>
              <div className="form-group">
                <label className="form-label">Number of months unemployed this tax year</label>
                <input type="number" className="form-input" min={0} max={11} value={unemployedMonths === 0 ? '' : unemployedMonths} onChange={(e) => setUnemployedMonths(e.target.value === '' ? 0 : (parseInt(e.target.value) || 0))} />
              </div>
              {unemployedMonths > 0 && (
                <div className="card" style={{ backgroundColor: 'rgba(74,222,128,0.05)', borderColor: 'rgba(74,222,128,0.2)' }}>
                  <p style={{ color: '#4ade80', fontSize: '0.85rem' }}>
                    💡 Being unemployed for {unemployedMonths} months means your monthly PAYE was over-withheld (it assumed 12 full salary months). You are highly likely due an extra refund from SARS!
                  </p>
                </div>
              )}
            </div>
          )}

          {currentStepData.id === 'trust_beneficiary' && (
            <div>
              <h3 style={{ marginBottom: '15px' }}>Trust Beneficiary Income</h3>
              <div className="form-group">
                <label className="form-label">Vested income distributed to you from a Trust</label>
                <input type="number" className="form-input" value={trustBeneficiaryIncome === 0 ? '' : trustBeneficiaryIncome} onChange={(e) => setTrustBeneficiaryIncome(e.target.value === '' ? 0 : (parseFloat(e.target.value) || 0))} />
              </div>
            </div>
          )}

          {currentStepData.id === 'assets_liabilities' && (
            <div>
              <h3 style={{ marginBottom: '15px' }}>Assets & Liabilities Disclosure</h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div className="form-group">
                  <label className="form-label">Total Assets cost price (ZAR)</label>
                  <input type="number" className="form-input" value={assetsDisclosure === 0 ? '' : assetsDisclosure} onChange={(e) => setAssetsDisclosure(e.target.value === '' ? 0 : (parseFloat(e.target.value) || 0))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Total Liabilities (ZAR)</label>
                  <input type="number" className="form-input" value={liabilitiesDisclosure === 0 ? '' : liabilitiesDisclosure} onChange={(e) => setLiabilitiesDisclosure(e.target.value === '' ? 0 : (parseFloat(e.target.value) || 0))} />
                </div>
              </div>
            </div>
          )}

          {currentStepData.id === 'residency' && (
            <div>
              <h3 style={{ marginBottom: '15px' }}>Residency check (Physical Presence Test)</h3>
              <p style={{ color: 'hsl(var(--text-secondary))', marginBottom: '15px', fontSize: '0.9rem' }}>
                SARS determines your tax residency status using the Physical Presence Test. Modify the days below to see your tax status update dynamically.
              </p>
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '20px' }}>
                <div className="form-group">
                  <label className="form-label">Days present in SA (current tax year)</label>
                  <input type="number" className="form-input" value={daysCurrentYear === 0 ? '' : daysCurrentYear} onChange={(e) => setDaysCurrentYear(e.target.value === '' ? 0 : (parseInt(e.target.value) || 0))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Total days in SA (preceding 5 years)</label>
                  <input type="number" className="form-input" value={daysPrev5Years === 0 ? '' : daysPrev5Years} onChange={(e) => setDaysPrev5Years(e.target.value === '' ? 0 : (parseInt(e.target.value) || 0))} />
                </div>
              </div>

              <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '12px', padding: '16px', border: '1px solid rgba(255,255,255,0.06)' }}>
                <h4 style={{ fontSize: '0.95rem', color: 'hsl(var(--accent-red))', marginBottom: '4px' }}>SARS Physical Presence Criteria</h4>
                
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.88rem', borderBottom: '1px solid rgba(255,255,255,0.04)', paddingBottom: '6px' }}>
                  <span>1. Current Year Presence &gt; 91 Days</span>
                  <span style={{ fontWeight: 'bold', color: daysCurrentYear > 91 ? '#4ade80' : '#ff4a5a' }}>
                    {daysCurrentYear > 91 ? '✓ Passed' : '✗ Failed'} ({daysCurrentYear} days)
                  </span>
                </div>
                
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.88rem', borderBottom: '1px solid rgba(255,255,255,0.04)', paddingBottom: '6px' }}>
                  <span>2. Total Preceding 5 Years &gt; 915 Days</span>
                  <span style={{ fontWeight: 'bold', color: daysPrev5Years > 915 ? '#4ade80' : '#ff4a5a' }}>
                    {daysPrev5Years > 915 ? '✓ Passed' : '✗ Failed'} ({daysPrev5Years} days)
                  </span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.88rem', paddingBottom: '6px' }}>
                  <span>3. Continuous Presence Average &gt; 91 Days/Year</span>
                  <span style={{ fontWeight: 'bold', color: (daysPrev5Years / 5) > 91 ? '#4ade80' : '#ff4a5a' }}>
                    {(daysPrev5Years / 5) > 91 ? '✓ Passed' : '✗ Failed'} ({Math.round(daysPrev5Years / 5)} days/year)
                  </span>
                </div>
              </div>

              <div className="card" style={{ marginTop: '15px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: calc.isResident ? 'rgba(74,222,128,0.05)' : 'rgba(255,74,90,0.05)', borderColor: calc.isResident ? 'rgba(74,222,128,0.2)' : 'rgba(255,74,90,0.2)' }}>
                <strong>Determined Residency Status:</strong>
                <span className="badge" style={{ backgroundColor: calc.isResident ? 'rgba(74,222,128,0.15)' : 'rgba(255,74,90,0.15)', color: calc.isResident ? '#4ade80' : '#ff4a5a', padding: '6px 12px' }}>
                  {calc.isResident ? 'SA Tax Resident' : 'Non-Resident (Exempt from SA tax on foreign passive earnings)'}
                </span>
              </div>
            </div>
          )}

          {currentStepData.id === 'medical_scheme' && (
            <div>
              <h3 style={{ marginBottom: '15px' }}>Medical Aid Scheme Credits</h3>
              <div className="form-group">
                <label className="form-label">Annual Medical contributions</label>
                <input type="number" className="form-input" value={medContributions === 0 ? '' : medContributions} onChange={(e) => setMedContributions(e.target.value === '' ? 0 : (parseFloat(e.target.value) || 0))} />
              </div>
              <div className="form-group">
                <label className="form-label">Dependents on Medical Aid (excluding yourself)</label>
                <input type="number" className="form-input" min={0} value={medDependents === 0 ? '' : medDependents} onChange={(e) => setMedDependents(e.target.value === '' ? 0 : (parseInt(e.target.value) || 0))} />
              </div>
              <div className="form-group">
                <label className="form-label">Out of pocket medical expenses</label>
                <input type="number" className="form-input" value={medOtherExpenses === 0 ? '' : medOtherExpenses} onChange={(e) => setMedOtherExpenses(e.target.value === '' ? 0 : (parseFloat(e.target.value) || 0))} />
              </div>
              
              <div className="card" style={{ marginTop: '15px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                  <input type="checkbox" checked={hasDisability} onChange={() => setHasDisability(!hasDisability)} />
                  <strong>Does the taxpayer, spouse, or child have a registered disability? (SARS Section 6B Relief)</strong>
                </label>
                {hasDisability && (
                  <div style={{ marginTop: '10px', fontSize: '0.8rem', color: '#4ade80' }}>
                    ✓ SARS Disability relief activated. The 7.5% income threshold is removed, and a flat 33.3% credit applies to medical expenses.
                  </div>
                )}
              </div>
            </div>
          )}

          {currentStepData.id === 'fringe_benefits' && (
            <div>
              <h3 style={{ marginBottom: '15px' }}>Employer-Provided Vehicle</h3>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', marginBottom: '15px' }}>
                <input type="checkbox" checked={hasCompanyCar} onChange={() => setHasCompanyCar(!hasCompanyCar)} />
                <strong>Private use of employer vehicle?</strong>
              </label>
              {hasCompanyCar && (
                <div className="animate-slide-in">
                  <div className="form-group">
                    <label className="form-label">Determined Value of Vehicle</label>
                    <input type="number" className="form-input" value={carValue === 0 ? '' : carValue} onChange={(e) => setCarValue(e.target.value === '' ? 0 : (parseFloat(e.target.value) || 0))} />
                  </div>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                    <input type="checkbox" checked={carMaintenance} onChange={() => setCarMaintenance(!carMaintenance)} />
                    Vehicle has maintenance plan?
                  </label>
                </div>
              )}
            </div>
          )}

          {currentStepData.id === 'tfsa' && (
            <div>
              <h3 style={{ marginBottom: '15px' }}>Tax Free Savings Account (TFSA)</h3>
              <div className="form-group">
                <label className="form-label">Total Annual contribution to TFSAs (ZAR)</label>
                <input type="number" className="form-input" value={tfsaContrib === 0 ? '' : tfsaContrib} onChange={(e) => setTfsaContrib(e.target.value === '' ? 0 : (parseFloat(e.target.value) || 0))} />
                <span style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))' }}>
                  Annual cap: R {(taxYear === TAX_YEARS.Y2026 ? TAX_SETTINGS.tfsaCapY2026 : TAX_SETTINGS.tfsaCapY2027).toLocaleString()}.
                </span>
              </div>
              {calc.tfsaPenaltyVal > 0 && (
                <div className="card" style={{ backgroundColor: 'rgba(255, 74, 90, 0.05)', borderColor: 'rgba(255, 74, 90, 0.2)' }}>
                  <p style={{ color: '#ff4a5a', fontSize: '0.85rem' }}>
                    ⚠️ Excess contribution detected! You exceeded the cap. SARS will levy a <strong>40% penalty tax (R {calc.tfsaPenaltyVal.toLocaleString()})</strong> on the excess amount.
                  </p>
                </div>
              )}
            </div>
          )}

          {currentStepData.id === 'charity_donations' && (
            <div>
              <h3 style={{ marginBottom: '15px' }}>Donations to Charity (Sec 18A)</h3>

              {/* List of Donations */}
              <div style={{ marginBottom: '20px' }}>
                <h4 style={{ color: 'hsl(var(--accent-green))', marginBottom: '10px' }}>Section 18A Donations</h4>
                {donations.length === 0 ? (
                  <p style={{ color: 'hsl(var(--text-muted))', fontSize: '0.85rem' }}>No donations added yet.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {donations.map((item) => (
                      <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', backgroundColor: 'rgba(255,255,255,0.02)', borderRadius: '6px', border: '1px solid rgba(255,255,255,0.04)' }}>
                        <div>
                          <strong>{item.pboName}</strong>
                          <div style={{ fontSize: '0.8rem', color: 'hsl(var(--text-secondary))' }}>
                            Amount: R {item.amount.toLocaleString()}
                          </div>
                        </div>
                        <button onClick={() => setDonations(donations.filter(d => d.id !== item.id))} style={{ background: 'none', border: 'none', color: '#ff4a5a', fontSize: '1.2rem', cursor: 'pointer', padding: '0 5px' }}>×</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Form to add Donation */}
              <div className="card" style={{ padding: '15px', backgroundColor: 'rgba(255,255,255,0.01)', marginBottom: '20px' }}>
                <h4 style={{ fontSize: '0.95rem', color: 'hsl(var(--accent-red))', marginBottom: '10px' }}>+ Add Charity Donation</h4>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label" style={{ fontSize: '0.75rem' }}>Registered PBO Name</label>
                    <input type="text" className="form-input" style={{ padding: '6px' }} value={newPboName} onChange={(e) => setNewPboName(e.target.value)} placeholder="e.g. SPCA" />
                  </div>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label" style={{ fontSize: '0.75rem' }}>Donated Amount (ZAR)</label>
                    <input type="number" className="form-input" style={{ padding: '6px' }} value={newDonationAmount} onChange={(e) => setNewDonationAmount(e.target.value)} />
                  </div>
                </div>
                <button type="button" onClick={(e) => {
                  e.preventDefault();
                  if (!newPboName || !newDonationAmount) return;
                  setDonations([...donations, { id: Date.now(), pboName: newPboName, amount: parseFloat(newDonationAmount) || 0 }]);
                  setNewPboName(''); setNewDonationAmount('');
                }} className="btn btn-outline" style={{ marginTop: '12px', padding: '6px 12px', fontSize: '0.8rem', width: '100%', borderColor: 'hsl(var(--accent-red))', color: 'hsl(var(--accent-red))' }}>Add Donation Record</button>
              </div>

              <span style={{ fontSize: '0.85rem', color: 'hsl(var(--text-muted))' }}>
                Deductible up to 10% of taxable income. Receipts must state the PBO Section 18A registration number.
              </span>
            </div>
          )}

          {currentStepData.id === 'marriage_cop' && (
            <div>
              <h3 style={{ marginBottom: '15px' }}>Marital Status & Regime</h3>
              <p style={{ color: 'hsl(var(--text-secondary))', marginBottom: '15px' }}>
                Under South African tax law, your marital regime determines if your investment and passive income must be split for tax purposes.
              </p>
              
              <div className="form-group">
                <label className="form-label">Select Marital Regime</label>
                <select 
                  className="form-select" 
                  value={maritalRegime} 
                  onChange={(e) => handleRegimeChange(e.target.value)}
                >
                  <option value="single">Single / Divorced / Widowed</option>
                  <option value="cop">Married in Community of Property (CoP)</option>
                  <option value="out_with_accrual">Married Out of Community of Property (with Accrual)</option>
                  <option value="out_no_accrual">Married Out of Community of Property (without Accrual)</option>
                </select>
              </div>

              {maritalRegime === 'cop' && (
                <div className="card" style={{ backgroundColor: 'rgba(74,222,128,0.05)', borderColor: 'rgba(74,222,128,0.2)' }}>
                  <p style={{ color: '#4ade80', fontSize: '0.85rem' }}>
                    ✓ Splitting joint interest, dividends, rentals, and capital gains 50/50 with your spouse under individual SARS filing guidelines (Section 7(2A) of the Income Tax Act).
                  </p>
                </div>
              )}
              {maritalRegime === 'out_with_accrual' && (
                <div className="card" style={{ backgroundColor: 'rgba(251,191,36,0.05)', borderColor: 'rgba(251,191,36,0.2)' }}>
                  <p style={{ color: '#dc2626', fontSize: '0.85rem' }}>
                    ✓ Out of Community of Property with Accrual. Under South African tax law, your estates are separate during the marriage. Passive income and gains are taxed solely in the hands of the individual who received them; no 50/50 split applies on your annual ITR12 return.
                  </p>
                </div>
              )}
              {maritalRegime === 'out_no_accrual' && (
                <div className="card" style={{ backgroundColor: 'rgba(251,191,36,0.05)', borderColor: 'rgba(251,191,36,0.2)' }}>
                  <p style={{ color: '#dc2626', fontSize: '0.85rem' }}>
                    ✓ Out of Community of Property without Accrual. Your estates are completely separate. All income and gains are taxed solely in the hands of the individual who received them; no 50/50 split applies.
                  </p>
                </div>
              )}
            </div>
          )}

          {currentStepData.id === 'self_employed' && (
            <div>
              <h3 style={{ marginBottom: '15px' }}>Self-Employed Details (Sole Proprietor Worksheet)</h3>
              <p style={{ color: 'hsl(var(--text-secondary))', marginBottom: '20px', fontSize: '0.9rem' }}>
                For independent contractors, freelancers, or sole proprietors. Net trade profits are taxable under individual SARS rates. Keep clear, auditable records of all expenses.
              </p>
              
              <div className="form-group">
                <label className="form-label">Business / Registered Trade Name (SARS Code 2035)</label>
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="e.g. Dayan Freelance Consulting" 
                  value={seTradeName} 
                  onChange={(e) => setSeTradeName(e.target.value)} 
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '20px' }}>
                <div className="form-group">
                  <label className="form-label">Gross Revenue / Turnover (SARS Code 1800)</label>
                  <CurrencyInput 
                    id="seRevenue-input"
                    value={seRevenue} 
                    onChange={setSeRevenue} 
                    placeholder="e.g. R 500,000.00"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Cost of Sales (SARS Code 2000)</label>
                  <CurrencyInput 
                    id="seCostOfSales-input"
                    value={seCostOfSales} 
                    onChange={setSeCostOfSales} 
                    placeholder="e.g. R 100,000.00"
                  />
                </div>
              </div>

              <div className="card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px', border: '1px solid rgba(255,255,255,0.06)', marginBottom: '20px' }}>
                <h4 style={{ fontSize: '0.9rem', color: 'hsl(var(--accent-red))' }}>Allowable Trade Operating Expenses</h4>
                
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label" style={{ fontSize: '0.72rem' }}>Marketing & Advertising</label>
                    <CurrencyInput 
                      id="seExpensesMarketing-input"
                      value={seExpensesMarketing} 
                      onChange={setSeExpensesMarketing} 
                    />
                  </div>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label" style={{ fontSize: '0.72rem' }}>Utilities, Phone & Internet</label>
                    <CurrencyInput 
                      id="seExpensesUtilities-input"
                      value={seExpensesUtilities} 
                      onChange={setSeExpensesUtilities} 
                    />
                  </div>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label" style={{ fontSize: '0.72rem' }}>Business Travel & Motor Expenses</label>
                    <CurrencyInput 
                      id="seExpensesTravel-input"
                      value={seExpensesTravel} 
                      onChange={setSeExpensesTravel} 
                    />
                  </div>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label" style={{ fontSize: '0.72rem' }}>Other Expenses (Office, Rent, Fees)</label>
                    <CurrencyInput 
                      id="seExpensesOther-input"
                      value={seExpensesOther} 
                      onChange={setSeExpensesOther} 
                    />
                  </div>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Prior Year Assessed Business Loss (SARS Code 4028)</label>
                <CurrencyInput 
                  id="seLossBroughtForward-input"
                  value={seLossBroughtForward} 
                  onChange={setSeLossBroughtForward} 
                  placeholder="e.g. R 20,000.00"
                />
              </div>

              <div className="card" style={{ backgroundColor: 'rgba(74,222,128,0.04)', borderColor: 'rgba(74,222,128,0.15)', marginTop: '20px' }}>
                <h4 style={{ fontSize: '0.9rem', color: 'hsl(var(--accent-green))', marginBottom: '8px' }}>Worksheet Profit Summary</h4>
                <ul style={{ fontSize: '0.82rem', color: 'hsl(var(--text-secondary))', paddingLeft: '15px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <li>Gross Profit (Turnover - Cost of Sales): <strong>R {((seRevenue - seCostOfSales) || 0).toLocaleString()}</strong></li>
                  <li>Total Operating Expenses: <strong>R {((seExpensesMarketing + seExpensesUtilities + seExpensesTravel + seExpensesOther) || 0).toLocaleString()}</strong></li>
                  <li>Net Business Income (Profit / Loss): <strong style={{ color: (calc.seNetProfit || 0) >= 0 ? '#4ade80' : '#ff4a5a' }}>R {(calc.seNetProfit || 0).toLocaleString()}</strong></li>
                  <li>SARS ITR12 Code Mapping: <strong className="text-red-500">Code {(calc.seNetProfit || 0) >= 0 ? '4222 (Profit)' : '4223 (Loss)'}</strong></li>
                  {(calc.seNetProfit || 0) > 0 ? (

                    <>
                      <li>Assessed Loss Offset Applied: <strong>R {Math.min(calc.seNetProfit, seLossBroughtForward).toLocaleString()}</strong></li>
                      <li>Taxable Business Profit Added to Income: <strong>R {calc.taxableBusinessProfit.toLocaleString()}</strong></li>
                    </>
                  ) : (
                    <li>Assessed Loss Carried Forward to Next Year: <strong>R {calc.carriedForwardBusinessLoss.toLocaleString()}</strong></li>
                  )}
                </ul>
              </div>
            </div>
          )}

          {currentStepData.id === 'foreign_expat' && (
            <div>
              <h3 style={{ marginBottom: '15px' }}>Foreign Employment / Expat Exemption</h3>
              <div className="form-group">
                <label className="form-label">Total Foreign earnings (ZAR)</label>
                <input type="number" className="form-input" value={foreignIncome === 0 ? '' : foreignIncome} onChange={(e) => setForeignIncome(e.target.value === '' ? 0 : (parseFloat(e.target.value) || 0))} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div className="form-group">
                  <label className="form-label">Days spent abroad</label>
                  <input type="number" className="form-input" value={daysAbroad === 0 ? '' : daysAbroad} onChange={(e) => setDaysAbroad(e.target.value === '' ? 0 : (parseInt(e.target.value) || 0))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Consecutive days</label>
                  <input type="number" className="form-input" value={consecutiveDaysAbroad === 0 ? '' : consecutiveDaysAbroad} onChange={(e) => setConsecutiveDaysAbroad(e.target.value === '' ? 0 : (parseInt(e.target.value) || 0))} />
                </div>
              </div>
            </div>
          )}

          {currentStepData.id === 'foreign_tax_credit' && (
            <div>
              <h3 style={{ marginBottom: '15px' }}>Foreign Taxes Paid (Section 6quad)</h3>
              <div className="form-group">
                <label className="form-label">Foreign tax paid to overseas governments (ZAR equivalent)</label>
                <input type="number" className="form-input" value={foreignTaxesPaid === 0 ? '' : foreignTaxesPaid} onChange={(e) => setForeignTaxesPaid(e.target.value === '' ? 0 : (parseFloat(e.target.value) || 0))} />
              </div>
            </div>
          )}

          {currentStepData.id === 'partnership' && (
            <div>
              <h3 style={{ marginBottom: '15px' }}>Partnership profits</h3>
              <div className="form-group">
                <label className="form-label">Your shared profit from a registered Partnership</label>
                <input type="number" className="form-input" value={partnershipProfit === 0 ? '' : partnershipProfit} onChange={(e) => setPartnershipProfit(e.target.value === '' ? 0 : (parseFloat(e.target.value) || 0))} />
              </div>
            </div>
          )}

          {currentStepData.id === 'rental_income' && (
            <div>
              <h3 style={{ marginBottom: '15px' }}>Rental Income & Properties</h3>
              <div className="form-group">
                <label className="form-label">Gross Rental earnings</label>
                <input type="number" className="form-input" value={rentalIncome === 0 ? '' : rentalIncome} onChange={(e) => setRentalIncome(e.target.value === '' ? 0 : (parseFloat(e.target.value) || 0))} />
              </div>
              <div className="form-group">
                <label className="form-label">Allowable expenses (repairs, rates, bond interest)</label>
                <input type="number" className="form-input" value={rentalExpenses === 0 ? '' : rentalExpenses} onChange={(e) => setRentalExpenses(e.target.value === '' ? 0 : (parseFloat(e.target.value) || 0))} />
              </div>
            </div>
          )}

          {currentStepData.id === 'vcc_investment' && (
            <div>
              <h3 style={{ marginBottom: '15px' }}>Venture Capital Companies (Section 12J)</h3>
              <div className="form-group">
                <label className="form-label">Investment deductions or recoupments under Section 12J</label>
                <input type="number" className="form-input" value={vccInvestment === 0 ? '' : vccInvestment} onChange={(e) => setVccInvestment(e.target.value === '' ? 0 : (parseFloat(e.target.value) || 0))} />
              </div>
            </div>
          )}

          {currentStepData.id === 'irp6_provisional' && (
            <div>
              <h3 style={{ marginBottom: '15px' }}>IRP6 Provisional Tax Estimator (Biannual)</h3>
              <p style={{ color: 'hsl(var(--text-secondary))', marginBottom: '20px', fontSize: '0.9rem' }}>
                Provisional taxpayers (sole proprietors, freelancers, and passive income earners) must submit two tax estimations and payments per year to avoid SARS penalties.
              </p>

              <div className="grid-2" style={{ gap: '24px' }}>
                {/* August: 1st Period */}
                <div className="card" style={{ borderColor: 'rgba(255,255,255,0.06)', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <h4 style={{ color: 'hsl(var(--accent-red))', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '8px' }}>
                    1st Period (August) Estimation
                  </h4>
                  
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label" style={{ fontSize: '0.8rem' }}>Estimated Annual Taxable Receipts</label>
                    <input 
                      type="number" 
                      className="form-input" 
                      value={irp6_1_estTaxableIncome === 0 ? '' : irp6_1_estTaxableIncome} 
                      onChange={(e) => setIrp6_1_estTaxableIncome(e.target.value === '' ? 0 : (parseFloat(e.target.value) || 0))} 
                      placeholder="e.g. 600000"
                    />
                  </div>
                  
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label" style={{ fontSize: '0.8rem' }}>Estimated Annual Deductions (RA, etc.)</label>
                    <input 
                      type="number" 
                      className="form-input" 
                      value={irp6_1_estDeductions === 0 ? '' : irp6_1_estDeductions} 
                      onChange={(e) => setIrp6_1_estDeductions(e.target.value === '' ? 0 : (parseFloat(e.target.value) || 0))} 
                      placeholder="e.g. 50000"
                    />
                  </div>

                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label" style={{ fontSize: '0.8rem' }}>PAYE Deducted (March - August)</label>
                    <input 
                      type="number" 
                      className="form-input" 
                      value={irp6_1_payePaid === 0 ? '' : irp6_1_payePaid} 
                      onChange={(e) => setIrp6_1_payePaid(e.target.value === '' ? 0 : (parseFloat(e.target.value) || 0))} 
                      placeholder="e.g. 30000"
                    />
                  </div>

                  <div style={{
                    backgroundColor: 'rgba(255,255,255,0.02)',
                    padding: '12px',
                    borderRadius: '6px',
                    marginTop: '10px',
                    fontSize: '0.82rem',
                    color: 'hsl(var(--text-secondary))',
                    border: '1px solid rgba(255,255,255,0.04)'
                  }}>
                    {(() => {
                      const netInc = Math.max(0, irp6_1_estTaxableIncome - irp6_1_estDeductions);
                      const pit = calculatePIT(netInc, userAge, taxYear).taxDue;
                      const periodLiab = pit / 2;
                      const payable = Math.max(0, periodLiab - irp6_1_payePaid);
                      return (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                          <div>Est. Annual Normal Tax: <strong>R {Math.round(pit).toLocaleString()}</strong></div>
                          <div>50% Period Portion: <strong>R {Math.round(periodLiab).toLocaleString()}</strong></div>
                          <div style={{ borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '4px', marginTop: '4px', color: 'white', fontWeight: 'bold' }}>
                            August Payment Due: <span style={{ color: payable > 0 ? 'hsl(var(--accent-red))' : '#4ade80' }}>R {Math.round(payable).toLocaleString()}</span>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </div>

                {/* February: 2nd Period */}
                <div className="card" style={{ borderColor: 'rgba(255,255,255,0.06)', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <h4 style={{ color: 'hsl(var(--accent-red))', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '8px' }}>
                    2nd Period (February) Estimation
                  </h4>
                  
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label" style={{ fontSize: '0.8rem' }}>Final Annual Taxable Income (Est.)</label>
                    <input 
                      type="number" 
                      className="form-input" 
                      value={irp6_2_estTaxableIncome === 0 ? '' : irp6_2_estTaxableIncome} 
                      onChange={(e) => setIrp6_2_estTaxableIncome(e.target.value === '' ? 0 : (parseFloat(e.target.value) || 0))} 
                      placeholder="e.g. 620000"
                    />
                  </div>
                  
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label" style={{ fontSize: '0.8rem' }}>Final Annual Deductions (Est.)</label>
                    <input 
                      type="number" 
                      className="form-input" 
                      value={irp6_2_estDeductions === 0 ? '' : irp6_2_estDeductions} 
                      onChange={(e) => setIrp6_2_estDeductions(e.target.value === '' ? 0 : (parseFloat(e.target.value) || 0))} 
                      placeholder="e.g. 55000"
                    />
                  </div>

                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label" style={{ fontSize: '0.8rem' }}>Total PAYE Deducted (Full Year)</label>
                    <input 
                      type="number" 
                      className="form-input" 
                      value={irp6_2_payePaid === 0 ? '' : irp6_2_payePaid} 
                      onChange={(e) => setIrp6_2_payePaid(e.target.value === '' ? 0 : (parseFloat(e.target.value) || 0))} 
                      placeholder="e.g. 60000"
                    />
                  </div>

                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label" style={{ fontSize: '0.8rem' }}>Amount Paid for 1st Period (August)</label>
                    <input 
                      type="number" 
                      className="form-input" 
                      value={irp6_2_priorPaid === 0 ? '' : irp6_2_priorPaid} 
                      onChange={(e) => setIrp6_2_priorPaid(e.target.value === '' ? 0 : (parseFloat(e.target.value) || 0))} 
                      placeholder="e.g. 15000"
                    />
                  </div>

                  <div style={{
                    backgroundColor: 'rgba(255,255,255,0.02)',
                    padding: '12px',
                    borderRadius: '6px',
                    marginTop: '10px',
                    fontSize: '0.82rem',
                    color: 'hsl(var(--text-secondary))',
                    border: '1px solid rgba(255,255,255,0.04)'
                  }}>
                    {(() => {
                      const netInc = Math.max(0, irp6_2_estTaxableIncome - irp6_2_estDeductions);
                      const pit = calculatePIT(netInc, userAge, taxYear).taxDue;
                      const payable = Math.max(0, pit - irp6_2_priorPaid - irp6_2_payePaid);
                      return (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                          <div>Est. Annual Normal Tax: <strong>R {Math.round(pit).toLocaleString()}</strong></div>
                          <div>Less Paid (Aug + PAYE): <strong>R {Math.round(irp6_2_priorPaid + irp6_2_payePaid).toLocaleString()}</strong></div>
                          <div style={{ borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '4px', marginTop: '4px', color: 'white', fontWeight: 'bold' }}>
                            February Payment Due: <span style={{ color: payable > 0 ? 'hsl(var(--accent-red))' : '#4ade80' }}>R {Math.round(payable).toLocaleString()}</span>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </div>
              </div>
            </div>
          )}

          {currentStepData.id === 'summary' && (
            <div className="grid-2" style={{ gap: '30px', alignItems: 'start' }}>
              <div>
                <h3 style={{ marginBottom: '15px' }}>Filing Position & Financial Wellness</h3>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', marginBottom: '24px' }}>
                  <div 
                    className="card hover:border-zinc-700 transition-colors cursor-pointer"
                    style={{ textAlign: 'center', borderColor: calc.refundOrOwed >= 0 ? 'rgba(74,222,128,0.3)' : 'rgba(255,74,90,0.3)' }}
                    onClick={() => setShowTraceability(!showTraceability)}
                  >
                    <span style={{ fontSize: '0.85rem', color: 'hsl(var(--text-secondary))', textTransform: 'uppercase', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                      {calc.refundOrOwed >= 0 ? 'Estimated SARS Refund' : 'Estimated Owed to SARS'}
                      <span className="text-[9px] bg-zinc-800 text-zinc-400 px-1.5 py-0.5 rounded border border-zinc-700 font-semibold font-sans">
                        {showTraceability ? 'Hide CSV Mappings' : 'Click to Trace CSV'}
                      </span>
                    </span>
                    <h1 style={{ fontSize: '2rem', marginTop: '10px' }}>
                      <AnimatedCounter value={calc.refundOrOwed} isRefund={calc.refundOrOwed >= 0} />
                    </h1>
                  </div>

                  {showTraceability && (
                    <div className="card animate-slide-in bg-zinc-950/40 border border-zinc-850 p-4 space-y-4 text-left">
                      <div className="border-b border-zinc-800 pb-2 flex justify-between items-center">
                        <h4 className="text-xs font-bold text-zinc-300 uppercase tracking-wider">Calculation Traceability Ledger</h4>
                        <span className="text-[10px] text-zinc-550 font-mono">Source: {csvFileName || 'No statement loaded'}</span>
                      </div>
                      
                      {csvIncomeItems.length === 0 && csvExpenseItems.length === 0 ? (
                        <p className="text-[11px] text-zinc-500 text-center py-2">
                          No CSV transactions have been reconciled into self-employed revenue or expenses yet.
                        </p>
                      ) : (
                        <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                          {csvIncomeItems.length > 0 && (
                            <div>
                              <h5 className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest mb-1.5">Taxable Income Additions</h5>
                              <table className="w-full text-left text-[10px] border border-zinc-850/50 rounded overflow-hidden">
                                <thead>
                                  <tr className="bg-zinc-950/80 text-zinc-500 border-b border-zinc-900">
                                    <th className="py-1.5 px-2">Date</th>
                                    <th className="py-1.5 px-2">Description</th>
                                    <th className="py-1.5 px-2 text-right">Amount</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-zinc-900">
                                  {csvIncomeItems.map((item, idx) => (
                                    <tr key={idx} className="hover:bg-zinc-900/40">
                                      <td className="py-1.5 px-2 text-zinc-500 font-mono">{item.date}</td>
                                      <td className="py-1.5 px-2 text-zinc-300 truncate max-w-[150px]">{item.description}</td>
                                      <td className="py-1.5 px-2 text-right text-emerald-400 font-mono">+R {parseFloat(item.amount).toLocaleString(undefined, {minimumFractionDigits: 2})}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}

                          {csvExpenseItems.length > 0 && (
                            <div className="pt-2 border-t border-zinc-900">
                              <h5 className="text-[10px] font-bold text-red-500 uppercase tracking-widest mb-1.5">Deductible Operating Expenses</h5>
                              <table className="w-full text-left text-[10px] border border-zinc-850/50 rounded overflow-hidden">
                                <thead>
                                  <tr className="bg-zinc-950/80 text-zinc-500 border-b border-zinc-900">
                                    <th className="py-1.5 px-2">Date</th>
                                    <th className="py-1.5 px-2">Description</th>
                                    <th className="py-1.5 px-2 text-right">Amount</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-zinc-900">
                                  {csvExpenseItems.map((item, idx) => (
                                    <tr key={idx} className="hover:bg-zinc-900/40">
                                      <td className="py-1.5 px-2 text-zinc-500 font-mono">{item.date}</td>
                                      <td className="py-1.5 px-2 text-zinc-300 truncate max-w-[150px]">{item.description}</td>
                                      <td className="py-1.5 px-2 text-right text-zinc-300 font-mono">(R {parseFloat(item.amount).toLocaleString(undefined, {minimumFractionDigits: 2})})</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="card" style={{ textAlign: 'center', borderColor: 'hsl(var(--accent-red))' }}>
                    <span style={{ fontSize: '0.85rem', color: 'hsl(var(--text-secondary))', textTransform: 'uppercase' }}>
                      Taxpayer Wellness Index
                    </span>
                    <h1 style={{ fontSize: '2rem', color: 'hsl(var(--accent-red))', marginTop: '10px' }}>
                      {calc.wellnessScore} / 100
                    </h1>
                  </div>

                  {calc.finalTaxableIncome > 1000000 && irp6_2_estTaxableIncome > 0 && calc.finalTaxableIncome > (irp6_2_estTaxableIncome * 1.20) && (
                    <div className="bg-amber-600/10 border border-amber-600/30 rounded-lg p-5 flex flex-col gap-3 text-xs leading-relaxed text-zinc-300" style={{ borderStyle: 'solid', borderWidth: '1px', textAlign: 'left' }}>
                      <div style={{ display: 'flex', alignItems: 'start', gap: '12px' }}>
                        <ShieldAlert className="text-amber-500 shrink-0" size={18} style={{ marginTop: '2px' }} />
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                          <h4 style={{ fontWeight: 'bold', fontSize: '0.85rem', color: 'hsl(var(--text-primary))', margin: 0 }}>⚠️ Section 89quat Underestimation Alert</h4>
                          <p style={{ color: 'hsl(var(--text-secondary))', margin: 0 }}>
                            Your final taxable income (<strong>R {Math.round(calc.finalTaxableIncome).toLocaleString()}</strong>) exceeds your provisional estimate (<strong>R {Math.round(irp6_2_estTaxableIncome).toLocaleString()}</strong>) by more than 20%. Since your income is above R1 million, SARS is likely to charge Section 89quat interest and underestimation penalties.
                          </p>
                        </div>
                      </div>
                      
                      <div style={{ borderTop: '1px solid rgba(245, 158, 11, 0.2)', paddingTop: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        <div style={{ fontWeight: 'bold', color: 'hsl(var(--text-primary))', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span>💡 How to Fix:</span>
                          <a 
                            href="https://www.sars.gov.za/businesses-and-employers/provisional-tax/" 
                            target="_blank" 
                            rel="noreferrer"
                            style={{ color: '#f59e0b', textDecoration: 'underline', fontWeight: '500' }}
                            title="You must make a voluntary third 'top-up' payment (ITR6) to SARS by September 30 of the following tax year to stop the accumulation of Section 89quat interest."
                          >
                            SARS Top-up Payment Guide &rarr;
                          </a>
                        </div>
                        <p style={{ color: 'hsl(var(--text-muted))', fontSize: '0.7rem', margin: 0 }}>
                          * To stop interest from accumulating, make a voluntary 3rd provisional payment (ITR6) before September 30.
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="card">
                  <h4>Filing Audit Checklist</h4>
                  <ul style={{ fontSize: '0.85rem', color: 'hsl(var(--text-secondary))', paddingLeft: '20px', marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <li>Residency verified: <strong style={{ color: calc.isResident ? '#4ade80' : '#dc2626' }}>{calc.isResident ? 'SA Resident' : 'Non-Resident'}</strong></li>
                    <li>Disability Relief (Sec 6B): <strong>{hasDisability ? 'Yes (Activated)' : 'No'}</strong></li>
                    <li>Community of Property: <strong>{marriageCoP ? 'Yes (50/50 Split)' : 'No'}</strong></li>
                  </ul>
                </div>
              </div>

              <div>
                <div className="card" style={{ borderColor: 'hsl(var(--accent-red))' }}>
                  <h3 style={{ color: 'hsl(var(--accent-red))', marginBottom: '15px' }}>🇿🇦 SARS IT34 Assessment Summary</h3>
                  <p style={{ fontSize: '0.8rem', color: 'hsl(var(--text-muted))', marginBottom: '20px' }}>
                    Official structured tax computation details for the active filing return:
                  </p>

                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                    <thead>
                      <tr style={{ borderBottom: '2px solid rgba(255,255,255,0.15)', color: 'hsl(var(--accent-red))', fontWeight: 'bold' }}>
                        <th style={{ textAlign: 'left', padding: '10px 8px' }}>Description</th>
                        <th style={{ textAlign: 'right', padding: '10px 8px' }}>Amount (ZAR)</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                        <td style={{ padding: '8px' }}>Gross Income</td>
                        <td style={{ textAlign: 'right', padding: '8px', fontWeight: 'bold' }}>R {calc.grossIncomeBeforeDeduction.toLocaleString()}</td>
                      </tr>
                      <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                        <td style={{ padding: '8px' }}>Allowable Deductions</td>
                        <td style={{ textAlign: 'right', padding: '8px' }}>R {(calc.allowedRa + calc.travelDeduction + calc.totalWearAndTear + calc.allowedCharity + calc.hoDeduction).toLocaleString()}</td>
                      </tr>
                      <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)', backgroundColor: 'rgba(255,255,255,0.02)' }}>
                        <td style={{ padding: '8px', fontWeight: 'bold' }}>Taxable Income</td>
                        <td style={{ textAlign: 'right', padding: '8px', fontWeight: 'bold' }}>R {calc.finalTaxableIncome.toLocaleString()}</td>
                      </tr>
                      <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                        <td style={{ padding: '8px' }}>Exempt Income / Capital Receipts Disclosed</td>
                        <td style={{ textAlign: 'right', padding: '8px' }}>R {calc.totalNonTaxable.toLocaleString()}</td>
                      </tr>
                      <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                        <td style={{ padding: '8px' }}>Gross Normal Tax (before Rebates)</td>
                        <td style={{ textAlign: 'right', padding: '8px' }}>R {calc.grossTax.toLocaleString()}</td>
                      </tr>
                      <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                        <td style={{ padding: '8px' }}>Tax Rebates</td>
                        <td style={{ textAlign: 'right', padding: '8px' }}>R {calc.rebates.toLocaleString()}</td>
                      </tr>
                      <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                        <td style={{ padding: '8px' }}>Tax Credits (Medical Scheme Credit Sec 6A & 6B)</td>
                        <td style={{ textAlign: 'right', padding: '8px' }}>R {calc.medicalCreditsVal.toLocaleString()}</td>
                      </tr>
                      <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                        <td style={{ padding: '8px' }}>Additional Taxes & Penalties (TFSA, etc.)</td>
                        <td style={{ textAlign: 'right', padding: '8px' }}>R {calc.tfsaPenaltyVal.toLocaleString()}</td>
                      </tr>
                      <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)', backgroundColor: 'rgba(255,255,255,0.02)' }}>
                        <td style={{ padding: '8px', fontWeight: 'bold' }}>Net Normal Tax Due</td>
                        <td style={{ textAlign: 'right', padding: '8px', fontWeight: 'bold' }}>R {calc.netTaxDue.toLocaleString()}</td>
                      </tr>
                      <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                        <td style={{ padding: '8px' }}>Employees Tax Deducted (PAYE)</td>
                        <td style={{ textAlign: 'right', padding: '8px' }}>R {calc.totalTaxPaid.toLocaleString()}</td>
                      </tr>
                      <tr style={{ backgroundColor: calc.refundOrOwed >= 0 ? 'rgba(74,222,128,0.08)' : 'rgba(255,74,90,0.08)', fontSize: '1rem', fontWeight: 'bold' }}>
                        <td style={{ padding: '12px 8px', color: calc.refundOrOwed >= 0 ? '#4ade80' : '#ff4a5a' }}>
                          {calc.refundOrOwed >= 0 ? 'Assessment Position (Refund Due)' : 'Assessment Position (Owed to SARS)'}
                        </td>
                        <td style={{ textAlign: 'right', padding: '12px 8px', color: calc.refundOrOwed >= 0 ? '#4ade80' : '#ff4a5a' }}>
                          <AnimatedCounter value={calc.refundOrOwed} isRefund={calc.refundOrOwed >= 0} />
                        </td>
                      </tr>
                    </tbody>
                  </table>
                  <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'center' }}>
                    <button
                      onClick={() => {
                        try {
                          const cachedLog = localStorage.getItem(`satax_wizard_auditLog_${activeMemberId}`);
                          if (!cachedLog) {
                            alert("No calculation audit logs found. Please complete the wizard steps or use the calculators to run a calculation first.");
                            return;
                          }
                          const auditLog = JSON.parse(cachedLog);
                          downloadAuditPackPDF(memberName, auditLog);
                        } catch (err) {
                          console.error("Error downloading audit pack:", err);
                          alert("Failed to download audit pack: " + err.message);
                        }
                      }}
                      className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-md flex items-center justify-center gap-2 transition-colors w-full"
                      style={{ border: 'none', cursor: 'pointer' }}
                    >
                      📥 Download Audit Pack (PDF)
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

        </div>
      )}

      {/* Footer controls */}
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <button onClick={handleBack} className="btn btn-outline" disabled={currentStep === 0}>
          Back
        </button>
        {currentStep === steps.length - 1 ? (
          <button onClick={handleCompleteSetup} className="btn btn-primary">
            Complete Setup & Go to Dashboard &rarr;
          </button>
        ) : (
          <button onClick={handleNext} className="btn btn-primary">
            Continue &rarr;
          </button>
        )}
      </div>

      {/* Fullscreen Secure Submission Handshake Overlay */}
      {submittingToSars && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100vw',
          height: '100vh',
          backgroundColor: 'rgba(5, 5, 8, 0.98)',
          zIndex: 10000,
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          backdropFilter: 'blur(12px)',
          fontFamily: 'monospace',
          color: '#39ff14', // Matrix green
          padding: '20px'
        }}>
          <div className="card" style={{
            width: '100%',
            maxWidth: '650px',
            backgroundColor: '#0c0e12',
            borderColor: '#22c55e',
            borderWidth: '1px',
            borderStyle: 'solid',
            boxShadow: '0 0 25px rgba(34, 197, 94, 0.15)',
            fontFamily: 'monospace',
            textAlign: 'left'
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderBottom: '1px solid rgba(34, 197, 94, 0.3)',
              paddingBottom: '12px',
              marginBottom: '15px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ width: '10px', height: '10px', borderRadius: '50%', backgroundColor: '#22c55e', display: 'inline-block' }}></span>
                <span style={{ fontWeight: 'bold', letterSpacing: '1px', fontSize: '0.9rem', color: '#22c55e' }}>SARS EFILING SECURE BRIDGE</span>
              </div>
              <span style={{ fontSize: '0.75rem', color: '#888' }}>SECURE-PORT: 443</span>
            </div>

            <div style={{
              backgroundColor: '#06070a',
              borderRadius: '6px',
              padding: '16px',
              height: '300px',
              overflowY: 'auto',
              border: '1px solid rgba(255,255,255,0.04)',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
              fontSize: '0.82rem',
              lineHeight: '1.4'
            }}>
              {submissionLogs.map((log, index) => (
                <div key={index} style={{ color: log.startsWith('🚧') ? '#dc2626' : (log.startsWith('🎉') ? '#4ade80' : '#39ff14') }}>
                  {log}
                </div>
              ))}
              {submissionStep < 10 && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#888' }}>
                  <span style={{ display: 'inline-block', width: '6px', height: '12px', backgroundColor: '#39ff14' }}></span>
                  <span>Executing next transmission block...</span>
                </div>
              )}
            </div>

            <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
              {submissionStep === 10 ? (
                <button 
                  onClick={() => {
                    setSubmittingToSars(false);
                    handleCompleteFiling();
                  }}
                  className="btn btn-primary"
                  style={{
                    backgroundColor: '#22c55e',
                    borderColor: '#22c55e',
                    color: 'black',
                    fontWeight: 'bold'
                  }}
                >
                  ✓ Complete Filing & Print ITA34
                </button>
              ) : (
                <button 
                  onClick={abortSarsSubmission}
                  className="btn btn-outline"
                  style={{
                    borderColor: 'rgba(239, 68, 68, 0.4)',
                    color: '#ef4444'
                  }}
                >
                  Abort Connection
                </button>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
