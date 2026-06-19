import React, { useState } from 'react';
import { calculatePIT, calculateMedicalCredits, calculateRADeduction, calculateTravelDeduction, TAX_YEARS } from '../utils/taxCalculator';
import { ArrowRight, UserPlus, CheckCircle2, ShieldAlert, KeyRound, Sparkles, LogOut, FileText, Settings } from 'lucide-react';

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
  activeMemberName
}) {
  const [showAddFamilyModal, setShowAddFamilyModal] = useState(false);
  const [newFamilyName, setNewFamilyName] = useState('');
  const [newFamilyRelation, setNewFamilyRelation] = useState('Spouse');
  const [newFamilyAge, setNewFamilyAge] = useState(30);
  const [newFamilyId, setNewFamilyId] = useState('');
  const [newFamilyTax, setNewFamilyTax] = useState('');
  const [newFamilyRegime, setNewFamilyRegime] = useState('cop');

  const getFilingStatus = () => {
    if (filingCompleted) return { label: 'Filed Successfully', color: 'text-emerald-400 bg-emerald-950/20 border-emerald-900/50' };
    if (sarsLinked) return { label: 'SARS Linked (Reviewing)', color: 'text-red-600 bg-red-950/20 border-red-900/40' };
    return { label: 'Not Started', color: 'text-zinc-400 bg-zinc-950/40 border-zinc-800' };
  };

  const status = getFilingStatus();
  
  // Real calculations for preview
  const demoSalary = sarsLinked ? linkedData.irp5.grossSalary : 645000;
  const demoTravelAllowance = sarsLinked ? linkedData.irp5.travelAllowance : 48000;
  const demoTaxPaid = sarsLinked ? linkedData.irp5.taxWithheld : 138500;
  const demoRa = sarsLinked ? linkedData.retirementAnnuity.contributions : 60000;

  const baseIncome = demoSalary + demoTravelAllowance;
  const raDeduction = calculateRADeduction(demoRa, baseIncome, baseIncome, taxYear);
  const businessKms = logbookData?.trips?.reduce((acc, t) => acc + t.businessKms, 0) || 3200;
  const travelDeduction = calculateTravelDeduction(
    logbookData?.vehicleValue || 280000,
    15000,
    businessKms,
    demoTravelAllowance,
    'scale',
    taxYear
  );

  const taxableIncome = baseIncome - raDeduction.allowed - travelDeduction;
  const pitResult = calculatePIT(taxableIncome, 32, taxYear);
  const medResult = calculateMedicalCredits(
    4500,
    1,
    0,
    taxableIncome,
    32,
    false,
    taxYear
  );

  const netTaxDue = Math.max(0, pitResult.taxDue - medResult.totalMedicalCredits);
  const calculatedRefund = demoTaxPaid - netTaxDue;
  const estimatedRefund = filingResults?.refundOrOwed !== undefined ? filingResults.refundOrOwed : (sarsLinked ? calculatedRefund : 0);
  const totalBusinessKms = logbookData?.trips?.reduce((acc, t) => acc + t.businessKms, 0) || 0;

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

      {/* Grid of status cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Estimated Position */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-6 flex flex-col justify-between min-h-[150px] relative overflow-hidden">
          <div className="absolute right-0 top-0 w-24 h-24 bg-gradient-to-bl from-red-600/5 to-transparent rounded-bl-full pointer-events-none"></div>

          <div>
            <span className="text-[10px] font-semibold text-zinc-500 uppercase tracking-widest">Estimated Position ({activeMemberName})</span>
            <h1 className={`text-3xl font-display font-extrabold tracking-tight mt-2 ${estimatedRefund >= 0 ? 'text-emerald-400' : 'text-red-500'}`}>
              {estimatedRefund >= 0 ? '+' : ''} R {Math.round(estimatedRefund).toLocaleString()}
            </h1>
          </div>
          <span className="text-[10px] text-zinc-500 font-medium mt-4">
            {estimatedRefund >= 0 ? 'Individual SARS refund payout' : 'Tax liability owed to SARS'}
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
        
        {/* Checklist */}
        <div className="lg:col-span-2 space-y-6">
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
              <h3 className="font-display font-semibold text-lg text-zinc-100">ITR12 Return Checklists</h3>
              <p className="text-xs text-zinc-400 mt-1">
                We compile and audit these sections for the active family member's individual filing.
              </p>
            </div>

            <div className="space-y-3">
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

        {/* Optimization Box */}
        <div className="space-y-6">
          <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-6 card-gradient-red space-y-4">
            <h3 className="font-display font-semibold text-base text-red-600 flex items-center gap-1.5">
              <Sparkles size={16} />
              Daphne ITR12 Optimization Engine
            </h3>
            <p className="text-xs text-zinc-400">
              Tax diagnostics for <strong className="text-zinc-200">{activeMemberName}</strong>:
            </p>
            <ul className="space-y-4 text-xs text-zinc-300 list-disc pl-4 leading-relaxed">
              <li>
                <strong>Selected Laws:</strong> Applying rates for {taxYear === TAX_YEARS.Y2026 ? 'Before 2026 (25/26)' : 'After 2026 (26-28)'} tax rules.
              </li>
              {sarsLinked ? (
                <li>
                  <strong>Medical Aid Credit Found:</strong> Discovery Health certificate loaded successfully. Applying <strong>R {calculateMedicalCredits(4500, 1, 0, taxableIncome, 32, false, taxYear).totalMedicalCredits}</strong> credit to reduce tax directly.
                </li>
              ) : (
                <li>
                  <strong>Unlinked Profile:</strong> Connect to SARS or upload certificates in the Vault to verify IRP5 and medical credits to guarantee maximum refund payouts.
                </li>
              )}
              {totalBusinessKms > 0 && (
                <li>
                  <strong>Travel Deduction Applied:</strong> Using business kilometres ({totalBusinessKms} km) to generate travel deduction. Matched vehicle value R {logbookData?.vehicleValue?.toLocaleString() || '280,000'}.
                </li>
              )}
              <li>
                <strong>RA Ceiling Cap Check:</strong> You have unused retirement allowance. Remaining deductible limit is <strong>R {Math.round(raDeduction.carriedForward).toLocaleString()}</strong>. Max out RA before Feb 28.
              </li>
            </ul>
          </div>
        </div>
      </div>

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
    </div>
  );
}
