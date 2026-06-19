import React, { useState } from 'react';
import CurrencyInput from './CurrencyInput';
import {
  calculatePIT,
  calculateMedicalCredits,
  calculateRADeduction,
  calculateCIT,
  calculateSBC,
  calculateTrustTax,
  calculateTurnoverTax,
  calculateCGT,
  calculateDividendsTax,
  calculateVAT,
  calculateUIF,
  calculateEstateDuty,
  calculateDonationsTax,
  calculateSection7C,
  calculateTransferDuty,
  calculateWearAndTear,
  WEAR_AND_TEAR_ASSETS,
  calculateTFSAPenalty,
  calculateEstatePlanning,
  calculateVehicleFringeBenefit,
  calculateLoanFringeBenefit,
  calculateRightOfUseAssetBenefit,
  calculateAccommodationFringeBenefit,
  calculateRetirementFundContributionsFringeBenefit,
  calculateSubsistenceAllowance,
  calculateAssessedLossAndRingFencing,
  SUSPECT_TRADES,
  TAX_YEARS
} from '../utils/taxCalculator';

export default function Calculators() {
  const [activeTab, setActiveTab] = useState('pit'); // pit, cgt, weartear, wealth, estate, consumption
  const [calcYear, setCalcYear] = useState(TAX_YEARS.Y2026);

  // 1. PIT State
  const [pitSalary, setPitSalary] = useState(45000); // monthly
  const [pitAge, setPitAge] = useState(30);
  const [pitRa, setPitRa] = useState(3000); // monthly
  const [pitMedMembers, setPitMedMembers] = useState(2);
  const [pitOtherMedical, setPitOtherMedical] = useState(0);
  const [pitDisability, setPitDisability] = useState(false);

  // 2. CGT State
  const [cgtProceeds, setCgtProceeds] = useState(500000);
  const [cgtBaseCost, setCgtBaseCost] = useState(300000);
  const [cgtEntity, setCgtEntity] = useState('individual');
  const [cgtPrimaryResidence, setCgtPrimaryResidence] = useState(false);
  const [cgtCopSplit, setCgtCopSplit] = useState(false);

  // 3. Wear & Tear State
  const [wtCost, setWtCost] = useState(25000);
  const [wtType, setWtType] = useState('COMPUTERS');
  const [wtMonths, setWtMonths] = useState(12);

  // 4. Wealth / Property / Section 7C / TFSA State
  const [wealthSubTab, setWealthSubTab] = useState('transfer');
  const [propertyValue, setPropertyValue] = useState(1500000);
  const [donationValue, setDonationValue] = useState(250000);
  const [loanAmount, setLoanAmount] = useState(2000000);
  const [loanRate, setLoanRate] = useState(0);
  const [tfsaContribInput, setTfsaContribInput] = useState(60000);

  // 5. Estate Planner State
  const [estateAssets, setEstateAssets] = useState(8500000);
  const [estateDebts, setEstateDebts] = useState(500000);
  const [estateSpousalBequest, setEstateSpousalBequest] = useState(3000000);
  const [estateSpouseAbatement, setEstateSpouseAbatement] = useState(1500000); // portable unused

  // 6. VAT State
  const [vatAmount, setVatAmount] = useState(11500);
  const [vatExtract, setVatExtract] = useState(false);

  // 7. Fringe Benefits State
  const [fbVehicleVal, setFbVehicleVal] = useState(350000);
  const [fbVehicleMaint, setFbVehicleMaint] = useState(false);
  const [fbVehicleFuel, setFbVehicleFuel] = useState(false);
  const [fbVehicleClaimedVat, setFbVehicleClaimedVat] = useState(false);
  const [fbAssetClaimedVat, setFbAssetClaimedVat] = useState(false);
  const [fbLoanAmount, setFbLoanAmount] = useState(150000);
  const [fbLoanEmpRate, setFbLoanEmpRate] = useState(4.5);
  const [fbAssetVal, setFbAssetVal] = useState(40000);
  const [fbAssetLeased, setFbAssetLeased] = useState(false);
  const [fbAssetLeaseCost, setFbAssetLeaseCost] = useState(1500);
  const [fbRemuneration, setFbRemuneration] = useState(480000);
  const [fbAccomFourRooms, setFbAccomFourRooms] = useState(false);
  const [fbAccomEmpContrib, setFbAccomEmpContrib] = useState(500);
  const [fbAccomMonths, setFbAccomMonths] = useState(12);
  const [fbRetireEmployerContrib, setFbRetireEmployerContrib] = useState(2500);
  const [subAllowancePaid, setSubAllowancePaid] = useState(4500);
  const [subDaysTravelled, setSubDaysTravelled] = useState(7);
  const [subAllowanceType, setSubAllowanceType] = useState('meals_incidentals');

  // 8. Assessed Losses State
  const [lossTradeIncome, setLossTradeIncome] = useState(120000);
  const [lossTradeDeductions, setLossTradeDeductions] = useState(250000);
  const [lossPriorAssessed, setLossPriorAssessed] = useState(40000);
  const [lossOtherTaxable, setLossOtherTaxable] = useState(1950000);
  const [lossTradeType, setLossTradeType] = useState('RENTAL_RESIDENTIAL');
  const [lossPastLossYears, setLossPastLossYears] = useState(3);
  const [lossEscapeApplied, setLossEscapeApplied] = useState(false);

  // Calculations
  const annualSalary = pitSalary * 12;
  const annualRa = pitRa * 12;
  const raDeduction = calculateRADeduction(annualRa, annualSalary, annualSalary, calcYear);
  const taxableIncome = annualSalary - raDeduction.allowed;

  const pitResult = calculatePIT(taxableIncome, pitAge, calcYear);
  const medResult = calculateMedicalCredits(
    4000,
    pitMedMembers - 1,
    pitOtherMedical,
    taxableIncome,
    pitAge,
    pitDisability,
    calcYear
  );

  const finalPitTax = Math.max(0, pitResult.taxDue - medResult.totalMedicalCredits);
  const uifResults = calculateUIF(pitSalary);
  const monthlyTakeHome = pitSalary - (finalPitTax / 12) - (annualRa / 12) - uifResults.employee;

  const copFactor = cgtCopSplit ? 0.5 : 1.0;
  const rawCapitalGain = Math.max(0, cgtProceeds - cgtBaseCost) * copFactor;
  const isPost2026 = calcYear === TAX_YEARS.Y2027;
  const cgtResExclusion = isPost2026 ? 3000000 : 2000000;
  const cgtAdjustedGain = cgtPrimaryResidence ? Math.max(0, rawCapitalGain - cgtResExclusion) : rawCapitalGain;
  const cgtResults = calculateCGT(cgtAdjustedGain, cgtEntity, 0, calcYear);

  const wtDeduction = calculateWearAndTear(wtCost, wtType, wtMonths);

  const transferDuty = calculateTransferDuty(propertyValue);
  const donationResults = calculateDonationsTax(donationValue, true, 0, calcYear);
  const sec7CResults = calculateSection7C(loanAmount, loanRate, 7.75, calcYear);
  const tfsaResults = calculateTFSAPenalty(tfsaContribInput, calcYear);

  // Estate Planner
  const estatePlanner = calculateEstatePlanning(
    estateAssets,
    estateDebts,
    estateSpousalBequest,
    estateSpouseAbatement,
    calcYear
  );

  const vatResults = calculateVAT(vatAmount, vatExtract);

  // Fringe Benefits Calculations
  const officialInterestRate = calcYear === TAX_YEARS.Y2027 ? 8.25 : 7.75;
  const vehicleBenefit = calculateVehicleFringeBenefit(fbVehicleVal, fbVehicleMaint, fbVehicleFuel, fbVehicleClaimedVat);
  const loanBenefit = calculateLoanFringeBenefit(fbLoanAmount, fbLoanEmpRate, officialInterestRate);
  const assetBenefit = calculateRightOfUseAssetBenefit(fbAssetVal, fbAssetLeased, fbAssetLeaseCost, fbAssetClaimedVat);
  const accommodationBenefit = calculateAccommodationFringeBenefit(fbRemuneration, fbAccomFourRooms, fbAccomEmpContrib, fbAccomMonths, calcYear);
  const retireEmployerBenefit = calculateRetirementFundContributionsFringeBenefit(fbRetireEmployerContrib * 12);
  const totalFringeBenefits = vehicleBenefit + loanBenefit + assetBenefit + accommodationBenefit + retireEmployerBenefit;

  const subsistenceResult = calculateSubsistenceAllowance(subAllowancePaid, subDaysTravelled, subAllowanceType, calcYear);

  // Assessed Losses Calculations
  const lossResult = calculateAssessedLossAndRingFencing({
    tradeIncome: lossTradeIncome,
    tradeDeductions: lossTradeDeductions,
    priorAssessedLoss: lossPriorAssessed,
    otherTaxableIncome: lossOtherTaxable,
    tradeType: lossTradeType,
    lossesInPast5Years: lossPastLossYears,
    escapeClauseApplied: lossEscapeApplied,
    year: calcYear
  });

  return (
    <div className="animate-slide-in" style={{ padding: '20px 0' }}>
      
      {/* Tab Controller */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '15px' }}>
        <h2 style={{ fontFamily: 'var(--font-display)' }}>SARS Individual ITR12 Calculators</h2>
        <div className="form-group" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span className="form-label" style={{ margin: 0 }}>Active Year:</span>
          <select className="form-select" value={calcYear} onChange={(e) => setCalcYear(e.target.value)} style={{ padding: '6px 12px', fontSize: '0.85rem', width: '200px' }}>
            <option value={TAX_YEARS.Y2026}>Before 2026 (25/26)</option>
            <option value={TAX_YEARS.Y2027}>After 2026 (26/27)</option>
          </select>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '24px', flexWrap: 'wrap' }}>
        <button className={`btn ${activeTab === 'pit' ? 'btn-secondary' : 'btn-outline'}`} onClick={() => setActiveTab('pit')}>
          Individual Tax (PIT)
        </button>
        <button className={`btn ${activeTab === 'cgt' ? 'btn-secondary' : 'btn-outline'}`} onClick={() => setActiveTab('cgt')}>
          Capital Gains
        </button>
        <button className={`btn ${activeTab === 'weartear' ? 'btn-secondary' : 'btn-outline'}`} onClick={() => setActiveTab('weartear')}>
          Asset Wear & Tear
        </button>
        <button className={`btn ${activeTab === 'fringe' ? 'btn-secondary' : 'btn-outline'}`} onClick={() => setActiveTab('fringe')}>
          Fringe Benefits & s8(1)
        </button>
        <button className={`btn ${activeTab === 'losses' ? 'btn-secondary' : 'btn-outline'}`} onClick={() => setActiveTab('losses')}>
          Assessed Losses & s20A
        </button>
        <button className={`btn ${activeTab === 'estate' ? 'btn-secondary' : 'btn-outline'}`} onClick={() => setActiveTab('estate')}>
          Estate Planning
        </button>
        <button className={`btn ${activeTab === 'wealth' ? 'btn-secondary' : 'btn-outline'}`} onClick={() => setActiveTab('wealth')}>
          Donations & TFSA
        </button>
        <button className={`btn ${activeTab === 'consumption' ? 'btn-secondary' : 'btn-outline'}`} onClick={() => setActiveTab('consumption')}>
          VAT & Payroll
        </button>
      </div>

      <div className="grid-2" style={{ gap: '30px', alignItems: 'start' }}>
        
        {/* Left Inputs */}
        <div className="card">
          {activeTab === 'pit' && (
            <div>
              <h3 style={{ marginBottom: '15px' }}>Individual ITR12 Parameters</h3>
              <div className="form-group">
                <label className="form-label">Gross Monthly Salary (ZAR)</label>
                <CurrencyInput id="pitSalary" value={pitSalary} onChange={setPitSalary} />
              </div>
              <div className="form-group">
                <label className="form-label">Taxpayer Age</label>
                <input type="number" className="form-input" value={pitAge} onChange={(e) => setPitAge(parseInt(e.target.value) || 0)} />
              </div>
              <div className="form-group">
                <label className="form-label">Monthly RA Contribution</label>
                <CurrencyInput id="pitRa" value={pitRa} onChange={setPitRa} />
              </div>
              <div className="form-group">
                <label className="form-label">Medical Aid Dependents</label>
                <input type="number" className="form-input" min={0} value={pitMedMembers} onChange={(e) => setPitMedMembers(parseInt(e.target.value) || 0)} />
              </div>
              <div className="form-group">
                <label className="form-label">Annual Out-of-pocket Medical Expenses</label>
                <CurrencyInput id="pitOtherMedical" value={pitOtherMedical} onChange={setPitOtherMedical} />
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', marginTop: '15px' }}>
                <input type="checkbox" checked={pitDisability} onChange={() => setPitDisability(!pitDisability)} />
                <strong>Registered Disability (Section 6B Relief)</strong>
              </label>
            </div>
          )}

          {activeTab === 'cgt' && (
            <div>
              <h3 style={{ marginBottom: '15px' }}>Capital Gains Parameters</h3>
              <div className="form-group">
                <label className="form-label">Asset Disposed Value (Proceeds)</label>
                <CurrencyInput id="cgtProceeds" value={cgtProceeds} onChange={setCgtProceeds} />
              </div>
              <div className="form-group">
                <label className="form-label">Original Asset Cost (Base Cost)</label>
                <CurrencyInput id="cgtBaseCost" value={cgtBaseCost} onChange={setCgtBaseCost} />
              </div>
              <div className="form-group">
                <label className="form-label">Entity Type</label>
                <select className="form-select" value={cgtEntity} onChange={(e) => setCgtEntity(e.target.value)}>
                  <option value="individual">Individual</option>
                  <option value="company">Company</option>
                  <option value="trust">Standard Trust</option>
                </select>
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', marginTop: '15px' }}>
                <input type="checkbox" checked={cgtPrimaryResidence} onChange={() => setCgtPrimaryResidence(!cgtPrimaryResidence)} />
                Is this asset a Primary Residence?
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', marginTop: '12px' }}>
                <input type="checkbox" checked={cgtCopSplit} onChange={() => setCgtCopSplit(!cgtCopSplit)} />
                Married in Community of Property? (50/50 Split)
              </label>
            </div>
          )}

          {activeTab === 'weartear' && (
            <div>
              <h3 style={{ marginBottom: '15px' }}>Asset Wear & Tear write-offs</h3>
              <div className="form-group">
                <label className="form-label">Asset Category</label>
                <select className="form-select" value={wtType} onChange={(e) => setWtType(e.target.value)}>
                  {Object.entries(WEAR_AND_TEAR_ASSETS).map(([key, val]) => (
                    <option key={key} value={key}>{val.label} ({val.lifeYears} years)</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Original Asset Cost (ZAR incl. VAT)</label>
                <CurrencyInput id="wtCost" value={wtCost} onChange={setWtCost} />
              </div>
              <div className="form-group">
                <label className="form-label">Months in Use (this tax year)</label>
                <input type="number" className="form-input" min={1} max={12} value={wtMonths} onChange={(e) => setWtMonths(parseInt(e.target.value) || 12)} />
              </div>
            </div>
          )}

          {activeTab === 'estate' && (
            <div>
              <h3 style={{ marginBottom: '15px' }}>Estate Planning Estimates</h3>
              <div className="form-group">
                <label className="form-label">Total Estimated Value of Assets (ZAR)</label>
                <CurrencyInput id="estateAssets" value={estateAssets} onChange={setEstateAssets} />
              </div>
              <div className="form-group">
                <label className="form-label">Total Outstanding Debts (ZAR)</label>
                <CurrencyInput id="estateDebts" value={estateDebts} onChange={setEstateDebts} />
              </div>
              <div className="form-group">
                <label className="form-label">Assets Bequeathed to Surviving Spouse (Sec 4(q))</label>
                <CurrencyInput id="estateSpousalBequest" value={estateSpousalBequest} onChange={setEstateSpousalBequest} />
              </div>
              <div className="form-group">
                <label className="form-label">Deceased Spouse unused abatement roll-over (Sec 4A)</label>
                <CurrencyInput id="estateSpouseAbatement" value={estateSpouseAbatement} onChange={setEstateSpouseAbatement} />
              </div>
            </div>
          )}

          {activeTab === 'wealth' && (
            <div>
              <div style={{ display: 'flex', gap: '6px', marginBottom: '20px', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '10px' }}>
                <span className={`nav-link ${wealthSubTab === 'transfer' ? 'active' : ''}`} onClick={() => setWealthSubTab('transfer')}>Transfer Duty</span>
                <span className={`nav-link ${wealthSubTab === 'donation' ? 'active' : ''}`} onClick={() => setWealthSubTab('donation')}>Donations Tax</span>
                <span className={`nav-link ${wealthSubTab === 'sec7c' ? 'active' : ''}`} onClick={() => setWealthSubTab('sec7c')}>Section 7C Loan</span>
                <span className={`nav-link ${wealthSubTab === 'tfsa' ? 'active' : ''}`} onClick={() => setWealthSubTab('tfsa')}>TFSA Penalty</span>
              </div>

              {wealthSubTab === 'transfer' && (
                <div>
                  <h3 style={{ marginBottom: '15px' }}>Property Purchase Duty</h3>
                  <div className="form-group">
                    <label className="form-label">Property Value (ZAR)</label>
                    <CurrencyInput id="propertyValue" value={propertyValue} onChange={setPropertyValue} />
                  </div>
                </div>
              )}

              {wealthSubTab === 'donation' && (
                <div>
                  <h3 style={{ marginBottom: '15px' }}>Donations Tax</h3>
                  <div className="form-group">
                    <label className="form-label">Donation Value (ZAR)</label>
                    <CurrencyInput id="donationValue" value={donationValue} onChange={setDonationValue} />
                  </div>
                </div>
              )}

              {wealthSubTab === 'sec7c' && (
                <div>
                  <h3 style={{ marginBottom: '15px' }}>Section 7C Trust Loan</h3>
                  <div className="form-group">
                    <label className="form-label">Outstanding Loan to Trust (ZAR)</label>
                    <CurrencyInput id="loanAmount" value={loanAmount} onChange={setLoanAmount} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Interest Rate Charged (%)</label>
                    <input type="number" className="form-input" value={loanRate} onChange={(e) => setLoanRate(parseFloat(e.target.value) || 0)} />
                  </div>
                </div>
              )}

              {wealthSubTab === 'tfsa' && (
                <div>
                  <h3 style={{ marginBottom: '15px' }}>TFSA Contribution Penalty Check</h3>
                  <div className="form-group">
                    <label className="form-label">Total investment in TFSA (ZAR)</label>
                    <CurrencyInput id="tfsaContribInput" value={tfsaContribInput} onChange={setTfsaContribInput} />
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'consumption' && (
            <div>
              <h3 style={{ marginBottom: '15px' }}>VAT Calculator</h3>
              <div className="form-group">
                <label className="form-label">Amount (ZAR)</label>
                <CurrencyInput id="vatAmount" value={vatAmount} onChange={setVatAmount} />
              </div>
              <div style={{ display: 'flex', gap: '15px', marginBottom: '20px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                  <input type="checkbox" checked={!vatExtract} onChange={() => setVatExtract(false)} /> Add 15% VAT
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                  <input type="checkbox" checked={vatExtract} onChange={() => setVatExtract(true)} /> Extract 15% VAT
                </label>
              </div>
            </div>
          )}

          {activeTab === 'fringe' && (
            <div>
              <h3 style={{ marginBottom: '15px' }}>7th Schedule & s8(1) Parameters</h3>
              
              <div style={{ borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '12px', marginBottom: '15px' }}>
                <h4 style={{ color: 'hsl(var(--accent-red))', fontSize: '0.9rem', marginBottom: '8px' }}>🚗 Motor Vehicle Fringe Benefit (Par 7)</h4>
                <div className="form-group">
                  <label className="form-label">Determined Value of Vehicle (Retail Price)</label>
                  <CurrencyInput id="fbVehicleVal" value={fbVehicleVal} onChange={setFbVehicleVal} />
                </div>
                <div style={{ display: 'flex', gap: '15px', marginBottom: '10px', flexDirection: 'column' }}>
                  <div style={{ display: 'flex', gap: '15px' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontSize: '0.8rem' }}>
                      <input type="checkbox" checked={fbVehicleMaint} onChange={() => setFbVehicleMaint(!fbVehicleMaint)} /> Has Maintenance Plan (-0.25% benefit rate)
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontSize: '0.8rem' }}>
                      <input type="checkbox" checked={fbVehicleFuel} onChange={() => setFbVehicleFuel(!fbVehicleFuel)} /> Fuel paid by employer (+0.25% benefit rate)
                    </label>
                  </div>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontSize: '0.8rem' }}>
                    <input type="checkbox" checked={fbVehicleClaimedVat} onChange={() => setFbVehicleClaimedVat(!fbVehicleClaimedVat)} /> <strong>Employer claimed input VAT</strong> (programmatically inflates determined value by 15% VAT)
                  </label>
                </div>
              </div>

              <div style={{ borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '12px', marginBottom: '15px' }}>
                <h4 style={{ color: 'hsl(var(--accent-red))', fontSize: '0.9rem', marginBottom: '8px' }}>💰 Low Interest Loan Benefit (Par 11)</h4>
                <div className="form-group">
                  <label className="form-label">Outstanding Loan Amount</label>
                  <CurrencyInput id="fbLoanAmount" value={fbLoanAmount} onChange={setFbLoanAmount} />
                </div>
                <div className="form-group">
                  <label className="form-label">Interest Rate Charged to Employee (%)</label>
                  <input type="number" step="0.01" className="form-input" value={fbLoanEmpRate} onChange={(e) => setFbLoanEmpRate(parseFloat(e.target.value) || 0)} />
                </div>
              </div>

              <div style={{ borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '12px', marginBottom: '15px' }}>
                <h4 style={{ color: 'hsl(var(--accent-red))', fontSize: '0.9rem', marginBottom: '8px' }}>🏠 Residential Accommodation Benefit (Par 9)</h4>
                <div className="form-group">
                  <label className="form-label">Employee Remuneration (excl. taxable benefits)</label>
                  <CurrencyInput id="fbRemuneration" value={fbRemuneration} onChange={setFbRemuneration} />
                </div>
                <div className="form-group">
                  <label className="form-label">Employee Monthly Contribution</label>
                  <CurrencyInput id="fbAccomEmpContrib" value={fbAccomEmpContrib} onChange={setFbAccomEmpContrib} />
                </div>
                <div style={{ display: 'flex', gap: '15px', marginBottom: '10px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontSize: '0.8rem' }}>
                    <input type="checkbox" checked={fbAccomFourRooms} onChange={() => setFbAccomFourRooms(!fbAccomFourRooms)} /> Accommodation is furnished or has 4+ rooms
                  </label>
                </div>
              </div>

              <div style={{ borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '12px', marginBottom: '15px' }}>
                <h4 style={{ color: 'hsl(var(--accent-red))', fontSize: '0.9rem', marginBottom: '8px' }}>📦 Other Benefits & Subsistence Allowance</h4>
                <div className="form-group">
                  <label className="form-label">Employer Pension/Retirement Fund Contribution (Par 12D)</label>
                  <CurrencyInput id="fbRetireEmployerContrib" value={fbRetireEmployerContrib} onChange={setFbRetireEmployerContrib} />
                </div>
                <div className="form-group">
                  <label className="form-label">Use of Asset Value (Par 6)</label>
                  <CurrencyInput id="fbAssetVal" value={fbAssetVal} onChange={setFbAssetVal} />
                </div>
                <div style={{ marginBottom: '15px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontSize: '0.8rem' }}>
                    <input type="checkbox" checked={fbAssetClaimedVat} onChange={() => setFbAssetClaimedVat(!fbAssetClaimedVat)} /> <strong>Employer claimed input VAT on asset</strong> (programmatically inflates determined value by 15% VAT)
                  </label>
                </div>
                <div className="form-group">
                  <label className="form-label">Subsistence Allowance Paid</label>
                  <CurrencyInput id="subAllowancePaid" value={subAllowancePaid} onChange={setSubAllowancePaid} />
                </div>
                <div className="form-group">
                  <label className="form-label">Days Travelled (Subsistence)</label>
                  <input type="number" className="form-input" value={subDaysTravelled} onChange={(e) => setSubDaysTravelled(parseInt(e.target.value) || 0)} />
                </div>
                <div className="form-group">
                  <label className="form-label">Allowance Type</label>
                  <select className="form-select" value={subAllowanceType} onChange={(e) => setSubAllowanceType(e.target.value)}>
                    <option value="meals_incidentals">Meals & Incidentals</option>
                    <option value="incidentals_only">Incidental Costs Only</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'losses' && (
            <div>
              <h3 style={{ marginBottom: '15px' }}>Section 20 & 20A Assessed Losses</h3>
              
              <div className="form-group">
                <label className="form-label">Sole Proprietorship / Trade Type</label>
                <select className="form-select" value={lossTradeType} onChange={(e) => setLossTradeType(e.target.value)}>
                  <option value="standard">Standard Commercial Trade (General Business)</option>
                  {Object.entries(SUSPECT_TRADES).map(([key, val]) => (
                    <option key={key} value={key}>{val.label}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Current Year Trade Income (Gross)</label>
                <CurrencyInput id="lossTradeIncome" value={lossTradeIncome} onChange={setLossTradeIncome} />
              </div>

              <div className="form-group">
                <label className="form-label">Current Year Trade Deductions (Section 11)</label>
                <CurrencyInput id="lossTradeDeductions" value={lossTradeDeductions} onChange={setLossTradeDeductions} />
              </div>

              <div className="form-group">
                <label className="form-label">Prior Trade Assessed Loss Carried Forward (s20)</label>
                <CurrencyInput id="lossPriorAssessed" value={lossPriorAssessed} onChange={setLossPriorAssessed} />
              </div>

              <div className="form-group">
                <label className="form-label">Other Taxable Income (Salary, Interest, etc.)</label>
                <CurrencyInput id="lossOtherTaxable" value={lossOtherTaxable} onChange={setLossOtherTaxable} />
                <span className="text-[10px] text-zinc-500 block mt-1">
                  Used to check if marginal rate is 45% (required for Section 20A ring-fencing).
                </span>
              </div>

              <div className="form-group">
                <label className="form-label">Years of Loss in Last 5 Years of Assessment</label>
                <input type="number" min={0} max={5} className="form-input" value={lossPastLossYears} onChange={(e) => setLossPastLossYears(parseInt(e.target.value) || 0)} />
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', marginTop: '15px' }}>
                <input type="checkbox" checked={lossEscapeApplied} onChange={() => setLossEscapeApplied(!lossEscapeApplied)} />
                <strong>Bypass via s20A(3) escape clause (Commercial prospect of profit)</strong>
              </label>
            </div>
          )}
        </div>

        {/* Right Outputs */}
        <div className="card card-gradient-red">
          <h3 style={{ marginBottom: '15px' }}>Calculated Results</h3>

          {activeTab === 'pit' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                <span>Gross Annual Salary:</span>
                <strong>R {annualSalary.toLocaleString()}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                <span>Allowed RA Deduction:</span>
                <strong style={{ color: 'hsl(var(--accent-green))' }}>- R {raDeduction.allowed.toLocaleString()}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                <span>Taxable Income:</span>
                <strong>R {taxableIncome.toLocaleString()}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                <span>Age Rebates Deducted:</span>
                <strong style={{ color: 'hsl(var(--accent-green))' }}>- R {pitResult.rebateApplied.toLocaleString()}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                <span>Medical Scheme Credits (Sec 6A/6B):</span>
                <strong style={{ color: 'hsl(var(--accent-green))' }}>- R {medResult.totalMedicalCredits.toLocaleString()}</strong>
              </div>
              
              {pitDisability && (
                <div style={{ padding: '8px 12px', backgroundColor: 'rgba(74, 222, 128, 0.05)', borderRadius: '6px', fontSize: '0.8rem', color: '#4ade80' }}>
                  ✓ Section 6B disability credit active. (No 7.5% income threshold applied).
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                <span>Estimated PAYE Due:</span>
                <strong style={{ color: finalPitTax > 0 ? 'hsl(var(--accent-red))' : 'white' }}>R {finalPitTax.toLocaleString()}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', marginTop: '10px', backgroundColor: 'rgba(255,255,255,0.02)', borderRadius: '8px', paddingLeft: '10px', paddingRight: '10px' }}>
                <span style={{ fontWeight: 600, color: 'hsl(var(--accent-red))' }}>Monthly Net Pay:</span>
                <strong style={{ fontSize: '1.2rem', color: 'hsl(var(--accent-red))' }}>R {Math.round(monthlyTakeHome).toLocaleString()}</strong>
              </div>
            </div>
          )}

          {activeTab === 'cgt' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                <span>Capital Gain Profit:</span>
                <strong>R {rawCapitalGain.toLocaleString()} {cgtCopSplit && '(Apportioned 50/50)'}</strong>
              </div>
              {cgtPrimaryResidence && (
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                  <span>Primary Residence Exemption:</span>
                  <span style={{ color: 'hsl(var(--accent-green))' }}>- R {Math.min(rawCapitalGain, cgtResExclusion).toLocaleString()}</span>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                <span>Annual CGT Exclusion:</span>
                <span style={{ color: 'hsl(var(--accent-green))' }}>- R {cgtResults.exclusionApplied.toLocaleString()}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                <span>Inclusion portion ({cgtEntity === 'individual' ? '40%' : '80%'}):</span>
                <strong>R {cgtResults.includedAmount.toLocaleString()}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', marginTop: '10px', backgroundColor: 'rgba(255,255,255,0.02)', borderRadius: '8px', paddingLeft: '10px', paddingRight: '10px' }}>
                <span style={{ color: 'hsl(var(--accent-red))' }}>Est. CGT Tax Due:</span>
                <strong style={{ fontSize: '1.2rem', color: 'hsl(var(--accent-red))' }}>R {cgtResults.taxEstimated.toLocaleString()}</strong>
              </div>
            </div>
          )}

          {activeTab === 'weartear' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                <span>Asset Purchase Price:</span>
                <strong>R {wtCost.toLocaleString()}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                <span>Asset Class standard lifespan:</span>
                <strong>{WEAR_AND_TEAR_ASSETS[wtType]?.lifeYears} years</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                <span>Straight-line write-off Rate:</span>
                <strong>{Math.round((1 / (WEAR_AND_TEAR_ASSETS[wtType]?.lifeYears || 5)) * 100)} % per year</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                <span>Months used this year:</span>
                <span>{wtMonths} / 12 months</span>
              </div>
              {wtCost <= 7000 && (
                <div style={{ padding: '8px 12px', backgroundColor: 'rgba(74, 222, 128, 0.05)', borderRadius: '6px', fontSize: '0.8rem', color: '#4ade80', marginBottom: '10px' }}>
                  💡 Cost is R7,000 or less. Section 11(e) allows a <strong>100% full write-off</strong> in year one.
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', marginTop: '10px', backgroundColor: 'rgba(255,255,255,0.02)', borderRadius: '8px', paddingLeft: '10px', paddingRight: '10px' }}>
                <span style={{ color: 'hsl(var(--accent-red))' }}>Allowable Wear & Tear Deduction:</span>
                <strong style={{ fontSize: '1.2rem', color: 'hsl(var(--accent-green))' }}>R {wtDeduction.toLocaleString()}</strong>
              </div>
            </div>
          )}

          {activeTab === 'estate' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                <span>Gross Estate Value:</span>
                <strong>R {estateAssets.toLocaleString()}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                <span>Less Outstanding Debts:</span>
                <span style={{ color: '#ff4a5a' }}>- R {estateDebts.toLocaleString()}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                <span>Net Estate Value:</span>
                <strong>R {estatePlanner.netEstateValue.toLocaleString()}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                <span>Less Spousal Bequest (Sec 4(q)):</span>
                <span style={{ color: 'hsl(var(--accent-green))' }}>- R {estatePlanner.spousalDeduction.toLocaleString()}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                <span>Abatement applied (Sec 4A):</span>
                <span style={{ color: 'hsl(var(--accent-green))' }}>- R {estatePlanner.abatementApplied.toLocaleString()}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                <span>Dutiable Estate Balance:</span>
                <strong>R {estatePlanner.dutiableEstateFinal.toLocaleString()}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', marginTop: '10px', backgroundColor: 'rgba(255,255,255,0.02)', borderRadius: '8px', paddingLeft: '10px', paddingRight: '10px' }}>
                <span style={{ color: 'hsl(var(--accent-red))' }}>Estate Duty Due (20%/25%):</span>
                <strong style={{ fontSize: '1.2rem', color: 'hsl(var(--accent-red))' }}>R {estatePlanner.estateDuty.toLocaleString()}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0' }}>
                <span>Deemed Death CGT estimate:</span>
                <span style={{ color: 'hsl(var(--accent-red))' }}>R {estatePlanner.deemedDeathCGT.toLocaleString()}</span>
              </div>
            </div>
          )}

          {activeTab === 'wealth' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {wealthSubTab === 'transfer' && (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0' }}>
                    <span>Property Value:</span>
                    <strong>R {propertyValue.toLocaleString()}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', marginTop: '10px', backgroundColor: 'rgba(255,255,255,0.02)', borderRadius: '8px', paddingLeft: '10px', paddingRight: '10px' }}>
                    <span style={{ color: 'hsl(var(--accent-red))' }}>Transfer Duty Due:</span>
                    <strong style={{ fontSize: '1.2rem', color: 'hsl(var(--accent-red))' }}>R {transferDuty.toLocaleString()}</strong>
                  </div>
                </>
              )}

              {wealthSubTab === 'donation' && (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                    <span>Donation Value:</span>
                    <strong>R {donationValue.toLocaleString()}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                    <span>Annual Exemption:</span>
                    <span style={{ color: 'hsl(var(--accent-green))' }}>- R {donationResults.exemptionApplied.toLocaleString()}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', marginTop: '10px', backgroundColor: 'rgba(255,255,255,0.02)', borderRadius: '8px', paddingLeft: '10px', paddingRight: '10px' }}>
                    <span style={{ color: 'hsl(var(--accent-red))' }}>Donations Tax Due:</span>
                    <strong style={{ fontSize: '1.2rem', color: 'hsl(var(--accent-red))' }}>R {donationResults.taxDue.toLocaleString()}</strong>
                  </div>
                </>
              )}

              {wealthSubTab === 'sec7c' && (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                    <span>Outstanding Trust Loan:</span>
                    <strong>R {loanAmount.toLocaleString()}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                    <span>Deemed Donation (Repo+1% Benchmark):</span>
                    <strong>R {sec7CResults.deemedDonation.toLocaleString()}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', marginTop: '10px', backgroundColor: 'rgba(255,255,255,0.02)', borderRadius: '8px', paddingLeft: '10px', paddingRight: '10px' }}>
                    <span style={{ color: 'hsl(var(--accent-red))' }}>Section 7C Donations Tax:</span>
                    <strong style={{ fontSize: '1.2rem', color: 'hsl(var(--accent-red))' }}>R {sec7CResults.donationsTax.toLocaleString()}</strong>
                  </div>
                </>
              )}

              {wealthSubTab === 'tfsa' && (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                    <span>TFSA Contribution:</span>
                    <strong>R {tfsaContribInput.toLocaleString()}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                    <span>Exclusion Cap Limit:</span>
                    <strong>R {calcYear === TAX_YEARS.Y2026 ? '36,000' : '46,000'}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                    <span>Excess Amount:</span>
                    <strong>R {tfsaResults.excessAmount.toLocaleString()}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', marginTop: '10px', backgroundColor: 'rgba(255,255,255,0.02)', borderRadius: '8px', paddingLeft: '10px', paddingRight: '10px' }}>
                    <span style={{ color: 'hsl(var(--accent-red))' }}>SARS TFSA Penalty Tax (40%):</span>
                    <strong style={{ fontSize: '1.2rem', color: 'hsl(var(--accent-red))' }}>R {tfsaResults.penaltyTax.toLocaleString()}</strong>
                  </div>
                </>
              )}
            </div>
          )}

          {activeTab === 'consumption' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                <span>Input Amount:</span>
                <strong>R {vatAmount.toLocaleString()}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                <span>VAT Portion (15%):</span>
                <strong>R {vatResults.vat.toLocaleString()}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', marginTop: '10px', backgroundColor: 'rgba(255,255,255,0.02)', borderRadius: '8px', paddingLeft: '10px', paddingRight: '10px' }}>
                <span style={{ color: 'hsl(var(--accent-red))' }}>{vatExtract ? 'Net Excl. VAT:' : 'Total Incl. VAT:'}</span>
                <strong style={{ fontSize: '1.2rem', color: 'hsl(var(--accent-red))' }}>
                  R {vatExtract ? vatResults.net.toLocaleString() : vatResults.total.toLocaleString()}
                </strong>
              </div>
            </div>
          )}

          {activeTab === 'fringe' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <h4 className="text-zinc-400 text-[11px] uppercase tracking-wider mb-2">Statutory Fringe Benefits (7th Schedule)</h4>
              
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                <span>🚗 Motor Vehicle benefit (annual):</span>
                <strong>R {vehicleBenefit.toLocaleString()}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                <span>💰 Interest-free/low-interest Loan benefit:</span>
                <strong>R {loanBenefit.toLocaleString()}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                <span>🏠 Residential Accommodation benefit:</span>
                <strong>R {accommodationBenefit.toLocaleString()}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                <span>📦 Use of other Assets benefit:</span>
                <strong>R {assetBenefit.toLocaleString()}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                <span>💼 Employer retirement contributions:</span>
                <strong>R {retireEmployerBenefit.toLocaleString()}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', marginTop: '5px', backgroundColor: 'rgba(255,255,255,0.02)', borderRadius: '8px', paddingLeft: '10px', paddingRight: '10px' }}>
                <span style={{ fontWeight: 600 }}>Total Taxable Fringe Benefits:</span>
                <strong style={{ color: 'hsl(var(--accent-red))' }}>R {totalFringeBenefits.toLocaleString()}</strong>
              </div>

              <h4 className="text-zinc-400 text-[11px] uppercase tracking-wider mt-4 mb-2">Subsistence Allowance (Section 8(1)(c))</h4>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                <span>Subsistence Allowance Paid:</span>
                <span>R {subAllowancePaid.toLocaleString()}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                <span>SARS Deemed Limit (R {subsistenceResult.deemedRateUsed}/day):</span>
                <span style={{ color: 'hsl(var(--accent-green))' }}>R {subsistenceResult.exemptAmount.toLocaleString()}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 10px', marginTop: '5px', backgroundColor: 'rgba(239, 68, 68, 0.05)', borderRadius: '8px' }}>
                <span style={{ color: 'hsl(var(--accent-red))', fontWeight: 600 }}>Taxable Portion (Drawn to PAYE):</span>
                <strong style={{ color: 'hsl(var(--accent-red))' }}>R {subsistenceResult.taxableAmount.toLocaleString()}</strong>
              </div>
            </div>
          )}

          {activeTab === 'losses' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <h4 className="text-zinc-400 text-[11px] uppercase tracking-wider mb-2">Trade & Assessed Loss Ledger</h4>
              
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                <span>Current Trade Result (Income - Deductions):</span>
                <strong style={{ color: lossResult.currentTradeResult >= 0 ? 'hsl(var(--accent-green))' : 'hsl(var(--accent-red))' }}>
                  {lossResult.currentTradeResult >= 0 ? '+' : ''} R {lossResult.currentTradeResult.toLocaleString()}
                </strong>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                <span>Other Non-Trade Income:</span>
                <strong>R {lossOtherTaxable.toLocaleString()}</strong>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                <span>Marginal Tax Bracket (s20A Check):</span>
                <span style={{ color: lossResult.isInMaxBracket ? 'hsl(var(--accent-red))' : 'hsl(var(--accent-green))', fontWeight: 600 }}>
                  {lossResult.isInMaxBracket ? '45% Bracket (Active)' : 'Below 45% Bracket'}
                </span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                <span>Suspect Trade Category:</span>
                <span>{lossResult.isSuspectTrade ? 'Yes (s20A Suspect)' : 'No (Standard Trade)'}</span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                <span>Loss Frequency Test (3+ of 5 years):</span>
                <span style={{ fontWeight: 600 }}>
                  {lossPastLossYears} / 5 years {lossResult.hasThreeLossYears && ' (Triggers s20A)'}
                </span>
              </div>

              {lossResult.s20AApplies && (
                <div style={{
                  padding: '10px 12px',
                  backgroundColor: lossResult.isRingFenced ? 'rgba(239, 68, 68, 0.05)' : 'rgba(74, 222, 128, 0.05)',
                  border: lossResult.isRingFenced ? '1px solid rgba(239, 68, 68, 0.15)' : '1px solid rgba(74, 222, 128, 0.15)',
                  borderRadius: '8px',
                  fontSize: '0.8rem',
                  color: lossResult.isRingFenced ? 'hsl(var(--accent-red))' : '#4ade80',
                  marginTop: '5px'
                }}>
                  {lossResult.isRingFenced ? (
                    <div>
                      <strong>⚠️ Loss Ring-Fencing Applied (Section 20A)</strong>
                      <p style={{ fontSize: '0.75rem', color: '#a1a1aa', marginTop: '4px' }}>
                        This trade is deemed a suspect trade/hobby and you are in the maximum marginal tax bracket. The loss cannot offset other income.
                      </p>
                    </div>
                  ) : (
                    <div>
                      <strong>✓ s20A Ring-fencing Bypassed</strong>
                      <p style={{ fontSize: '0.75rem', color: '#a1a1aa', marginTop: '4px' }}>
                        Bypassed via Section 20A(3) commercial escape clause (reasonable prospect of taxable income).
                      </p>
                    </div>
                  )}
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', marginTop: '10px', backgroundColor: 'rgba(255,255,255,0.02)', borderRadius: '8px', paddingLeft: '10px', paddingRight: '10px' }}>
                <span>Trade Income/Loss Allowed:</span>
                <strong style={{ fontSize: '1.2rem', color: lossResult.taxableTradeIncome > 0 ? 'hsl(var(--accent-green))' : (lossResult.taxableTradeIncome < 0 ? 'hsl(var(--accent-red))' : 'white') }}>
                  {lossResult.taxableTradeIncome > 0 ? '+' : ''} R {lossResult.taxableTradeIncome.toLocaleString()}
                </strong>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                <span>Carried Forward General Assessed Loss (s20):</span>
                <strong style={{ color: 'hsl(var(--accent-green))' }}>R {lossResult.carryForwardAssessedLoss.toLocaleString()}</strong>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0' }}>
                <span>Carried Forward Ring-Fenced Loss (s20A):</span>
                <strong style={{ color: 'hsl(var(--accent-red))' }}>R {lossResult.carryForwardRingFencedLoss.toLocaleString()}</strong>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
