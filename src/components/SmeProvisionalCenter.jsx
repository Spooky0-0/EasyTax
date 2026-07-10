/*
 * EasyTax SA - Provisional & SME Tax Center
 * Copyright (c) 2026 EasyTax SA (Pty) Ltd. All rights reserved.
 * PROPRIETARY LICENSE PROTECTED. Unauthorized reverse-engineering is strictly prohibited.
 */

import React, { useState, useEffect } from 'react';
import { ShieldAlert, BarChart3, Calculator, TrendingUp, Settings, AlertTriangle } from 'lucide-react';
import CurrencyInput from './CurrencyInput';

export default function SmeProvisionalCenter({ results, activeMember, taxYear, onUpdateActiveMember, onNavigate }) {
  const [estIncome, setEstIncome] = useState(results?.finalTaxableIncome || 645000);
  const [estPaye, setEstPaye] = useState(Math.max(0, (results?.totalTaxPaid || 138500) - (results?.totalProvisionalTaxPaid || 0)));
  const [smeProfit, setSmeProfit] = useState(results?.seNetProfit || 280000);
  const [smeTurnover, setSmeTurnover] = useState(results?.seRevenue || 400000);

  // Sync inputs with main return results when they load
  useEffect(() => {
    if (results) {
      if (results.finalTaxableIncome > 0) setEstIncome(results.finalTaxableIncome);
      const paye = Math.max(0, results.totalTaxPaid - results.totalProvisionalTaxPaid);
      if (paye > 0) setEstPaye(paye);
      if (results.seNetProfit > 0) setSmeProfit(results.seNetProfit);
    }
  }, [results]);

  // Simplified tax models to keep calculations decoupled & standalone
  const calculatePITSimple = (income) => {
    const brackets = [
      { limit: 237100, rate: 0.18, base: 0 },
      { limit: 370500, rate: 0.26, base: 42678 },
      { limit: 512800, rate: 0.31, base: 77362 },
      { limit: 673000, rate: 0.36, base: 121475 },
      { limit: 857900, rate: 0.39, base: 179147 },
      { limit: 1817000, rate: 0.41, base: 251258 },
      { limit: Infinity, rate: 0.45, base: 644489 }
    ];
    
    let bracket = brackets[0];
    let prevLimit = 0;
    for (let i = 0; i < brackets.length; i++) {
      if (income <= brackets[i].limit) {
        bracket = brackets[i];
        prevLimit = i > 0 ? brackets[i-1].limit : 0;
        break;
      }
    }
    const grossTax = bracket.base + (income - prevLimit) * bracket.rate;
    const rebate = activeMember.age >= 75 ? 30024 : activeMember.age >= 65 ? 26679 : 17235;
    return Math.max(0, grossTax - rebate);
  };

  const calculateSbcTax = (profit) => {
    const isY2027 = taxYear.includes('2027');
    const threshold0 = isY2027 ? 101000 : 95000;
    const threshold1 = 365000;
    const threshold2 = 550000;
    
    if (profit <= threshold0) return 0;
    if (profit <= threshold1) {
      return (profit - threshold0) * 0.07;
    }
    if (profit <= threshold2) {
      return ((threshold1 - threshold0) * 0.07) + (profit - threshold1) * 0.21;
    }
    return ((threshold1 - threshold0) * 0.07) + ((threshold2 - threshold1) * 0.21) + (profit - threshold2) * 0.27;
  };

  const calculateTurnoverTax = (turnover) => {
    if (turnover <= 150000) return 0;
    if (turnover <= 300000) return (turnover - 150000) * 0.01;
    if (turnover <= 500000) return 1500 + (turnover - 300000) * 0.02;
    if (turnover <= 750000) return 5500 + (turnover - 500000) * 0.03;
    return 13000 + (turnover - 750000) * 0.03;
  };

  // Run calculations
  const totalEstimatedTax = calculatePITSimple(estIncome);
  const firstPeriodAug = Math.max(0, (totalEstimatedTax * 0.5) - (estPaye * 0.5));
  const secondPeriodFeb = Math.max(0, totalEstimatedTax - estPaye - firstPeriodAug);

  const solePropSmeTax = calculatePITSimple(smeProfit);
  const sbcSmeTax = calculateSbcTax(smeProfit);
  const sbcSavings = Math.max(0, solePropSmeTax - sbcSmeTax);

  const turnoverTax = calculateTurnoverTax(smeTurnover);
  const sbcOnTurnover = calculateSbcTax(smeTurnover * 0.65); // Assume 35% standard profit margin for SBC comparison

  // Underestimation Check
  const provisionalEstimate = activeMember.irp6_2_estTaxableIncome || 0;
  const isUnderestimated = results?.finalTaxableIncome > 1000000 && provisionalEstimate > 0 && results?.finalTaxableIncome > (provisionalEstimate * 1.20);

  return (
    <div className="animate-slide-in space-y-8">
      
      {/* Overview stats header */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-6 relative overflow-hidden flex flex-col justify-between">
          <div className="absolute right-0 top-0 w-24 h-24 bg-gradient-to-bl from-red-600/5 to-transparent rounded-bl-full pointer-events-none"></div>
          <div>
            <span className="text-[10px] font-semibold text-zinc-500 uppercase tracking-widest">Estimated 1st Provisional Due (August)</span>
            <h1 className="text-3xl font-display font-extrabold text-zinc-100 mt-2">
              R {Math.round(firstPeriodAug).toLocaleString()}
            </h1>
          </div>
          <p className="text-[10px] text-zinc-500 mt-4 leading-normal">
            Calculated as: (50% of Estimated Annual Tax R {Math.round(totalEstimatedTax).toLocaleString()}) - (50% of PAYE Withheld R {Math.round(estPaye).toLocaleString()})
          </p>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-6 relative overflow-hidden flex flex-col justify-between">
          <div className="absolute right-0 top-0 w-24 h-24 bg-gradient-to-bl from-red-600/5 to-transparent rounded-bl-full pointer-events-none"></div>
          <div>
            <span className="text-[10px] font-semibold text-zinc-500 uppercase tracking-widest">Estimated 2nd Provisional Due (February)</span>
            <h1 className="text-3xl font-display font-extrabold text-zinc-100 mt-2">
              R {Math.round(secondPeriodFeb).toLocaleString()}
            </h1>
          </div>
          <p className="text-[10px] text-zinc-500 mt-4 leading-normal">
            Calculated as: (100% of Estimated Annual Tax) - (PAYE) - (August Payment R {Math.round(firstPeriodAug).toLocaleString()})
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        
        {/* Left Column - Provisional Planning Workspace */}
        <div className="lg:col-span-2 space-y-6">
          
          <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-6 space-y-6">
            <h3 className="font-display font-semibold text-base text-zinc-100 flex items-center gap-2 border-b border-zinc-850 pb-3">
              <Calculator size={18} className="text-red-600" />
              IRP6 Provisional Tax Planner
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider block">Estimated Taxable Income (Annual)</label>
                <CurrencyInput
                  id="est-income-inp"
                  value={estIncome}
                  onChange={(val) => setEstIncome(val)}
                />
                <span className="text-[9px] text-zinc-500">Tuned estimate for current assessment year.</span>
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider block">Estimated PAYE Withheld (Annual)</label>
                <CurrencyInput
                  id="est-paye-inp"
                  value={estPaye}
                  onChange={(val) => setEstPaye(val)}
                />
                <span className="text-[9px] text-zinc-550">Employment tax offsets.</span>
              </div>
            </div>

            {isUnderestimated && (
              <div className="bg-amber-600/10 border border-amber-600/30 rounded-lg p-4 flex gap-3 text-xs leading-relaxed text-zinc-300">
                <AlertTriangle className="text-amber-500 shrink-0 mt-0.5" size={18} />
                <div className="space-y-1.5">
                  <strong className="text-zinc-200">SARS Underestimation Penalty Warning</strong>
                  <p className="text-zinc-400 text-[11px]">
                    Your actual taxable income exceeds your provisional estimate (<strong>R {Math.round(provisionalEstimate).toLocaleString()}</strong>) by more than 20%. Since your income is above R1m, you face Section 89quat interest charges and underestimation penalties.
                  </p>
                  <div className="text-[11px] font-semibold text-zinc-200">
                    💡 Action Checklist: Make a voluntary **3rd Top-Up Payment** by **September 30** of the next tax year to freeze all SARS interest accumulations.
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* SME Tax Optimizer Card */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-6 space-y-6">
            <h3 className="font-display font-semibold text-base text-zinc-100 flex items-center gap-2 border-b border-zinc-850 pb-3">
              <TrendingUp size={18} className="text-red-600" />
              SBC Corporate Tax Optimizer (Section 12E)
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
              <div className="space-y-1.5 md:col-span-1">
                <label className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider block">SME Business Net Profit</label>
                <CurrencyInput
                  id="sme-profit-inp"
                  value={smeProfit}
                  onChange={(val) => setSmeProfit(val)}
                />
                <span className="text-[9px] text-zinc-550">Revenue minus allowable expenses.</span>
              </div>

              <div className="md:col-span-2 grid grid-cols-2 gap-4">
                <div className="bg-zinc-950/60 border border-zinc-850 p-3 rounded-md text-xs">
                  <span className="text-[10px] text-zinc-500 uppercase tracking-wider font-semibold block">Sole Prop PIT Tax</span>
                  <strong className="text-sm font-mono text-zinc-200 block mt-1">R {Math.round(solePropSmeTax).toLocaleString()}</strong>
                  <span className="text-[8px] text-zinc-500">Taxed at individual bracket rates</span>
                </div>
                <div className="bg-zinc-950/60 border border-zinc-850 p-3 rounded-md text-xs">
                  <span className="text-[10px] text-zinc-500 uppercase tracking-wider font-semibold block">SBC Corporate Tax</span>
                  <strong className="text-sm font-mono text-emerald-400 block mt-1">R {Math.round(sbcSmeTax).toLocaleString()}</strong>
                  <span className="text-[8px] text-zinc-500">Section 12E corporate scaling</span>
                </div>
              </div>
            </div>

            {sbcSavings > 0 && (
              <div className="bg-emerald-950/20 border border-emerald-900/60 p-4 rounded-md text-xs flex justify-between items-center">
                <div>
                  <strong className="text-emerald-400 block font-semibold">SBC Tax Benefit Opportunity</strong>
                  <span className="text-zinc-400 text-[11px] mt-0.5">By registering your trade as a Small Business Corporation (SBC), you save tax.</span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-zinc-500 uppercase tracking-wider block">Estimated Annual Savings</span>
                  <strong className="text-base font-extrabold text-emerald-400 font-mono">R {Math.round(sbcSavings).toLocaleString()}</strong>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column - Micro-SME Turnover Tax comparison */}
        <div className="space-y-6">
          <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-6 space-y-5 relative overflow-hidden">
            <h3 className="font-display font-semibold text-base text-zinc-100 flex items-center gap-1.5 border-b border-zinc-850 pb-3">
              <BarChart3 size={18} className="text-red-600" />
              Micro-SME Turnover Tax Advisor
            </h3>

            <div className="space-y-1.5">
              <label className="text-[10px] font-semibold text-zinc-400 uppercase tracking-wider block">Annual Gross Turnover</label>
              <CurrencyInput
                id="sme-turnover-inp"
                value={smeTurnover}
                onChange={(val) => setSmeTurnover(val)}
              />
              <span className="text-[9px] text-zinc-550">Total receipts (Max R1 million limit).</span>
            </div>

            <div className="space-y-3.5 border-t border-zinc-800/60 pt-4 font-sans text-xs">
              <div className="flex justify-between items-center p-2.5 bg-zinc-950/40 border border-zinc-850 rounded-md">
                <div>
                  <strong className="text-xs text-zinc-200 block">Turnover Tax Option</strong>
                  <span className="text-[9px] text-zinc-500">Excludes standard cost deductions.</span>
                </div>
                <strong className="font-mono text-zinc-200">R {Math.round(turnoverTax).toLocaleString()}</strong>
              </div>

              <div className="flex justify-between items-center p-2.5 bg-zinc-950/40 border border-zinc-850 rounded-md">
                <div>
                  <strong className="text-xs text-zinc-200 block">SBC Tax Option (Estimated)</strong>
                  <span className="text-[9px] text-zinc-500">Assuming 35% margin net profit.</span>
                </div>
                <strong className="font-mono text-zinc-200">R {Math.round(sbcOnTurnover).toLocaleString()}</strong>
              </div>

              {smeTurnover > 1000000 ? (
                <div className="p-3 bg-red-950/15 border border-red-900/60 rounded text-[10px] text-red-400 leading-normal">
                  ⚠️ <strong>Turnover Tax Ineligible:</strong> Annual gross turnover exceeds the R1,000,000 statutory limit. You must file as a standard Sole Prop or Corporate entity.
                </div>
              ) : (
                <div className="p-3 bg-zinc-950/40 border border-zinc-850 rounded text-[10.5px] text-zinc-400 leading-normal">
                  🚀 <strong>Recommendation:</strong> {turnoverTax < sbcOnTurnover ? (
                    <span><strong>Turnover Tax</strong> is estimated to be more tax-efficient by <strong>R {Math.round(sbcOnTurnover - turnoverTax).toLocaleString()}</strong>. Standardize accounting to verify.</span>
                  ) : (
                    <span><strong>SBC Corporate structure</strong> is estimated to be more tax-efficient by <strong>R {Math.round(turnoverTax - sbcOnTurnover).toLocaleString()}</strong>. Check deductible costs.</span>
                  )}
                </div>
              )}
            </div>

            <button 
              onClick={() => onNavigate('calculators')}
              className="w-full py-2 px-3 border border-zinc-800 hover:border-zinc-700 hover:bg-zinc-900 rounded-md text-xs font-semibold text-zinc-300 transition-colors text-center"
            >
              Expose Standalone SME Tools
            </button>
          </div>
        </div>
        
      </div>
    </div>
  );
}
