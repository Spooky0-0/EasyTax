/*
 * EasyTax SA - Daphne AI Tax Optimization Co-Pilot
 * Copyright (c) 2026 EasyTax SA (Pty) Ltd. All rights reserved.
 * Protected under Proprietary License.
 */

import React, { useState, useEffect, useRef } from 'react';
import { Sparkles, Send, ShieldCheck, ChevronRight, HelpCircle } from 'lucide-react';

export default function DaphneCopilot({ results, activeMember, taxYear, onNavigate }) {
  const [messages, setMessages] = useState([
    {
      id: 1,
      sender: 'daphne',
      text: `Hello ${activeMember.fullName || 'Taxpayer'}! I am Daphne, your compliance co-pilot. I have analyzed your ITR12 draft for the ${taxYear} tax year. Ask me any tax questions or check the optimization diagnostics below!`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const [input, setInput] = useState('');
  const [insights, setInsights] = useState([]);
  const chatEndRef = useRef(null);

  // Auto-scroll chat to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Compute live optimization diagnostics
  useEffect(() => {
    if (!results) return;

    const list = [];
    const salary = results.grossIncomeBeforeDeduction || 0;

    // 1. Retirement Annuity Optimization
    if (salary > 0) {
      const allowedRa = results.allowedRa || 0;
      const currentRa = results.carriedForwardRa + allowedRa; // total input
      const raCap27_5 = salary * 0.275;
      const annualCap = taxYear.includes('2027') ? 430000 : 350000;
      const effectiveCap = Math.min(raCap27_5, annualCap);
      const remainingRoom = Math.max(0, effectiveCap - currentRa);

      if (remainingRoom > 100) {
        const potentialTaxSaved = remainingRoom * 0.31; // conservative marginal tax estimation
        list.push({
          id: 'ra-optimize',
          type: 'opportunity',
          title: 'Retirement Annuity Room Available',
          description: `You can contribute up to R ${Math.round(remainingRoom).toLocaleString()} more to your RA this year, potentially saving R ${Math.round(potentialTaxSaved).toLocaleString()} in tax.`,
          actionLabel: 'Adjust RA Contributions',
          actionView: 'calculators'
        });
      }
    }

    // 2. TFSA Penalty Check
    if (results.tfsaPenaltyVal > 0) {
      list.push({
        id: 'tfsa-penalty',
        type: 'warning',
        title: 'TFSA Excess Contribution Penalty',
        description: `Your Tax-Free Savings Account contributions exceed the statutory limit. SARS has charged a 40% underpayment penalty of R ${Math.round(results.tfsaPenaltyVal).toLocaleString()} on the excess.`,
        actionLabel: 'Review Standalone Tools',
        actionView: 'calculators'
      });
    }

    // 3. Section 89quat Interest Penalty Check
    if (results.s89quatInterestLikely) {
      list.push({
        id: 's89quat-warning',
        type: 'warning',
        title: 'Section 89quat Underestimation Risk',
        description: `Your final taxable income exceeds your provisional estimate by more than 20% (income > R1m). You face Section 89quat interest and potential penalties.`,
        actionLabel: 'View SARS Top-up Guide',
        actionHref: 'https://www.sars.gov.za/types-of-tax/provisional-tax/'
      });
    }

    // 4. Assessed Loss Ring-Fencing
    if (results.carriedForwardRentalLoss > 0 && results.allowedRentalLossDeduction === 0 && results.grossIncomeBeforeDeduction > 1800000) {
      list.push({
        id: 's20a-ringfenced',
        type: 'audit',
        title: 'Rental Trade Loss Ring-Fenced',
        description: `Your rental losses of R ${Math.round(results.carriedForwardRentalLoss).toLocaleString()} have been ring-fenced under Section 20A because you are in the maximum marginal tax bracket.`,
        actionLabel: 'Check Ring-Fencing Rules',
        actionView: 'calculators'
      });
    }

    // Default insight if return is clean
    if (list.length === 0) {
      list.push({
        id: 'tax-perfect',
        type: 'success',
        title: 'Compliance Verification Passed',
        description: 'No active penalty risks or obvious deduction optimization rooms detected. Your filing position appears compliant.',
        actionLabel: 'Download Audit Evidence Kit'
      });
    }

    setInsights(list);
  }, [results, taxYear]);

  // Conversational response engine
  const handleSend = (e) => {
    e.preventDefault();
    if (!input.trim()) return;

    const userMsg = {
      id: Date.now(),
      sender: 'user',
      text: input,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');

    // Simulate thinking delay
    setTimeout(() => {
      let responseText = '';
      const txt = input.toLowerCase();

      if (txt.includes('ra') || txt.includes('retirement') || txt.includes('annuity') || txt.includes('save tax') || txt.includes('reduce tax')) {
        const salary = results.grossIncomeBeforeDeduction || 0;
        const currentRa = results.allowedRa || 0;
        const raCap27_5 = salary * 0.275;
        const annualCap = taxYear.includes('2027') ? 430000 : 350000;
        const limit = Math.min(raCap27_5, annualCap);
        const diff = Math.max(0, limit - currentRa);

        if (diff > 100) {
          responseText = `Based on your gross income of R ${Math.round(salary).toLocaleString()}, you can increase your RA contributions by R ${Math.round(diff).toLocaleString()} to max out your Section 11F deduction. Doing so could lower your net tax obligation significantly.`;
        } else {
          responseText = `You have already maxed out your Section 11F Retirement Annuity deduction room. Any further contributions will carry forward to the next tax year.`;
        }
      } else if (txt.includes('two-pot') || txt.includes('twopot') || txt.includes('withdrawal') || txt.includes('3920')) {
        const tpWithdrawal = results.twoPotWithdrawal || 0;
        const tpTax = results.twoPotTaxDirectiveWithheld || 0;
        if (tpWithdrawal > 0) {
          responseText = `I see you have a registered Two-Pot Savings Component withdrawal of R ${tpWithdrawal.toLocaleString()} (Code 3920). It has been added to your gross income and taxed at your marginal rate. The directive tax withheld of R ${tpTax.toLocaleString()} (Code 4116) has been subtracted from your final Net position.`;
        } else {
          responseText = `The Two-Pot retirement system allows you to withdraw up to 1/3 of your retirement savings component prior to retirement. Note that this withdrawal is treated as normal taxable income and taxed at your marginal tax rates.`;
        }
      } else if (txt.includes('ring-fenced') || txt.includes('ringfenced') || txt.includes('loss') || txt.includes('rental') || txt.includes('20a')) {
        const rentalCF = results.carriedForwardRentalLoss || 0;
        if (rentalCF > 0) {
          responseText = `Your rental loss of R ${rentalCF.toLocaleString()} is ring-fenced under Section 20A because your income exceeds the statutory max-bracket threshold (R1.8m+). This loss cannot offset salary income, but carries forward to offset future rental profits.`;
        } else {
          responseText = `Under Section 20A, trade losses (like rental or hobby activities) are ring-fenced if you fall into the highest tax bracket and carry on a suspect trade or have consecutive losses. This protects SARS from subsidizing hobbies.`;
        }
      } else if (txt.includes('interest') || txt.includes('it3b') || txt.includes('discrepancy') || txt.includes('integrity')) {
        const it3bInterest = results.interestCheck?.declared || 0;
        responseText = `The Integrity Verification Engine validates your declared IT3b interest certificates against your bank statement records. Remember that individuals under 65 receive a Section 10(1)(i) interest exemption of R23,800 annually.`;
      } else if (txt.includes('subsistence') || txt.includes('allowance') || txt.includes('8(1)(b)')) {
        responseText = `Subsistence allowances (Section 8(1)(c)) are tax-exempt up to the daily deemed rates (Y2026: R548/day meals & incidentals, R169/day incidentals). Travel claims (Section 8(1)(b)) require a logbook showing business kilometres.`;
      } else {
        responseText = `I'm here to help with SARS compliance questions. You can ask me about: Retirement Annuities (Section 11F), Two-Pot Savings withdrawals (Code 3920), Section 89quat provisional underestimations, or Section 20A assessed losses.`;
      }

      const daphneMsg = {
        id: Date.now() + 1,
        sender: 'daphne',
        text: responseText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => [...prev, daphneMsg]);
    }, 850);
  };

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-6 space-y-6 relative overflow-hidden flex flex-col lg:flex-row gap-6">
      
      {/* Dynamic Insights list (Left column on large screens) */}
      <div className="flex-1 space-y-4">
        <div className="space-y-1">
          <h3 className="font-display font-semibold text-base text-zinc-100 flex items-center gap-1.5">
            <Sparkles size={16} className="text-red-500" />
            Daphne Compliance Co-Pilot
          </h3>
          <p className="text-[10px] text-zinc-400">
            Real-time compliance diagnostics and statutory optimization for {activeMember.fullName}.
          </p>
        </div>

        <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1">
          {insights.map((insight) => (
            <div 
              key={insight.id} 
              className={`p-3.5 border rounded-md text-xs space-y-2.5 transition-all ${
                insight.type === 'warning' 
                  ? 'bg-amber-600/5 border-amber-600/20' 
                  : insight.type === 'success' 
                    ? 'bg-emerald-500/5 border-emerald-500/20' 
                    : 'bg-zinc-950/40 border-zinc-850 hover:border-zinc-750'
              }`}
            >
              <div className="flex justify-between items-center">
                <strong className={`font-semibold ${
                  insight.type === 'warning' 
                    ? 'text-amber-500' 
                    : insight.type === 'success' 
                      ? 'text-emerald-400' 
                      : 'text-zinc-200'
                }`}>
                  {insight.title}
                </strong>
                <span className={`text-[9px] font-bold uppercase ${
                  insight.type === 'warning' 
                    ? 'text-amber-600' 
                    : insight.type === 'success' 
                      ? 'text-emerald-500' 
                      : 'text-zinc-500'
                }`}>
                  {insight.type || 'Optimization'}
                </span>
              </div>
              <p className="text-[11px] text-zinc-400 leading-normal">
                {insight.description}
              </p>
              {insight.actionLabel && (
                <div>
                  {insight.actionView ? (
                    <button
                      onClick={() => onNavigate(insight.actionView)}
                      className="px-2.5 py-1 border border-zinc-850 hover:border-zinc-700 bg-zinc-900 rounded text-[10px] font-bold text-zinc-300 transition-colors inline-flex items-center gap-1"
                    >
                      {insight.actionLabel}
                      <ChevronRight size={10} />
                    </button>
                  ) : insight.actionHref ? (
                    <a
                      href={insight.actionHref}
                      target="_blank"
                      rel="noreferrer"
                      className="px-2.5 py-1 border border-amber-600/20 hover:border-amber-600/40 bg-amber-600/5 rounded text-[10px] font-bold text-amber-500 transition-colors inline-flex items-center gap-1"
                    >
                      {insight.actionLabel}
                      <ChevronRight size={10} />
                    </a>
                  ) : null}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Vertical divider on desktop */}
      <div className="hidden lg:block w-[1px] bg-zinc-800 self-stretch"></div>

      {/* Interactive Chat Widget (Right column on large screens) */}
      <div className="w-full lg:w-[350px] flex flex-col h-[400px] border border-zinc-850 bg-zinc-950/40 rounded-lg overflow-hidden">
        {/* Chat header */}
        <div className="bg-zinc-950/80 px-4 py-3 border-b border-zinc-850 flex justify-between items-center shrink-0">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="text-xs font-bold text-zinc-200">Daphne Interactive Chat</span>
          </div>
          <span className="text-[10px] font-mono text-zinc-500">PR-0009352 Shield</span>
        </div>

        {/* Chat messages viewport */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3.5 scrollbar-thin">
          {messages.map((msg) => (
            <div 
              key={msg.id} 
              className={`flex flex-col max-w-[85%] ${
                msg.sender === 'user' ? 'ml-auto items-end' : 'mr-auto items-start'
              }`}
            >
              <div 
                className={`p-2.5 rounded-lg text-xs leading-normal ${
                  msg.sender === 'user' 
                    ? 'bg-red-600 text-white rounded-br-none' 
                    : 'bg-zinc-900 border border-zinc-800 text-zinc-300 rounded-bl-none'
                }`}
              >
                {msg.text}
              </div>
              <span className="text-[9px] text-zinc-500 mt-1 font-mono">{msg.timestamp}</span>
            </div>
          ))}
          <div ref={chatEndRef}></div>
        </div>

        {/* Chat input form */}
        <form onSubmit={handleSend} className="bg-zinc-950/80 p-2.5 border-t border-zinc-850 flex gap-2 shrink-0">
          <input
            type="text"
            className="flex-1 bg-zinc-900 border border-zinc-800 text-xs rounded px-3 py-2 text-zinc-200 focus:outline-none focus:border-red-600 placeholder-zinc-600"
            placeholder="Ask Daphne (e.g. 'how can I save tax?')..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
          <button
            type="submit"
            className="p-2 bg-red-600 hover:bg-red-700 text-white rounded transition-colors"
          >
            <Send size={14} />
          </button>
        </form>
      </div>

    </div>
  );
}
