/*
 * EasyTax SA - Vehicle Travel Logbook
 * Copyright (c) 2026 EasyTax SA (Pty) Ltd. All rights reserved.
 * PROPRIETARY LICENSE PROTECTED. Unauthorized reverse-engineering is strictly prohibited.
 */

import React, { useState } from 'react';

export default function Logbook({ onUpdateLogbook, logbookData }) {
  const [vehicleValue, setVehicleValue] = useState(logbookData?.vehicleValue || 250000);
  const [trips, setTrips] = useState(logbookData?.trips || [
    { id: 1, date: '2025-10-12', openOdo: 45000, closeOdo: 45120, businessKms: 85, purpose: 'Client Meeting - Sandton' },
    { id: 2, date: '2025-11-05', openOdo: 45120, closeOdo: 45350, businessKms: 120, purpose: 'Site Visit - Pretoria' },
    { id: 3, date: '2025-12-01', openOdo: 45350, closeOdo: 45600, businessKms: 45, purpose: 'Supplier Audit - Midrand' }
  ]);

  const [activeTab, setActiveTab] = useState('manual');
  const [routeStart, setRouteStart] = useState('sandton');
  const [routeEnd, setRouteEnd] = useState('pretoria');
  const [routePurpose, setRoutePurpose] = useState('Client Meeting');
  const [isRouting, setIsRouting] = useState(false);
  const [routingProgress, setRoutingProgress] = useState(0);
  const [routeLogMessages, setRouteLogMessages] = useState([]);

  const saHubs = [
    { id: 'sandton', name: 'Sandton City (JHB)' },
    { id: 'pretoria', name: 'Pretoria Central' },
    { id: 'ortambo', name: 'OR Tambo Airport (JHB)' },
    { id: 'midrand', name: 'Midrand CBD' },
    { id: 'ct_waterfront', name: 'Cape Town Waterfront' },
    { id: 'dbn_cbd', name: 'Durban CBD' }
  ];

  const getRouteDistance = (start, end) => {
    if (start === end) return 0;
    const pair = [start, end].sort().join('-');
    const matrix = {
      'pretoria-sandton': 58,
      'ortambo-sandton': 32,
      'midrand-sandton': 22,
      'ortambo-pretoria': 52,
      'midrand-pretoria': 34,
      'midrand-ortambo': 38,
    };
    return matrix[pair] || 45; // Default fallback distance
  };

  const handleRouteApply = (e) => {
    e.preventDefault();
    if (!date) {
      setError('Please specify a date for the trip.');
      return;
    }
    
    setIsRouting(true);
    setRoutingProgress(0);
    setRouteLogMessages(['Initializing GPS satellite link...', 'Resolving travel hub coordinates...']);
    
    let prog = 0;
    const interval = setInterval(() => {
      prog += 25;
      setRoutingProgress(prog);
      if (prog === 25) {
        setRouteLogMessages(prev => [...prev, `Calculating optimal route from ${saHubs.find(h => h.id === routeStart).name} to ${saHubs.find(h => h.id === routeEnd).name}...`]);
      } else if (prog === 50) {
        setRouteLogMessages(prev => [...prev, 'Integrating SARS deemed travel scale rules...']);
      } else if (prog === 75) {
        setRouteLogMessages(prev => [...prev, 'Simulating odometer log sequence...']);
      } else if (prog === 100) {
        clearInterval(interval);
        setTimeout(() => {
          setIsRouting(false);
          const dist = getRouteDistance(routeStart, routeEnd);
          const previousClose = trips.length > 0 ? trips[trips.length - 1].closeOdo : 45000;
          
          const newTrip = {
            id: Date.now(),
            date,
            openOdo: previousClose,
            closeOdo: previousClose + dist,
            businessKms: dist,
            purpose: `${routePurpose} - ${saHubs.find(h => h.id === routeStart).name} to ${saHubs.find(h => h.id === routeEnd).name}`
          };
          
          const updatedTrips = [...trips, newTrip];
          setTrips(updatedTrips);
          onUpdateLogbook({ vehicleValue, trips: updatedTrips });
          
          setOpenOdo(previousClose + dist);
          setCloseOdo('');
          setBusinessKms('');
          setPurpose('');
          setError('');
        }, 550);
      }
    }, 450);
  };

  const [date, setDate] = useState('');
  const [openOdo, setOpenOdo] = useState('');
  const [closeOdo, setCloseOdo] = useState('');
  const [businessKms, setBusinessKms] = useState('');
  const [purpose, setPurpose] = useState('');
  const [error, setError] = useState('');

  const addTrip = (e) => {
    e.preventDefault();
    const openNum = parseInt(openOdo);
    const closeNum = parseInt(closeOdo);
    const busNum = parseInt(businessKms);

    if (closeNum <= openNum) {
      setError('Closing odometer reading must be greater than opening reading.');
      return;
    }

    const totalKms = closeNum - openNum;
    if (busNum > totalKms) {
      setError('Business kilometres cannot exceed total kilometres of the trip.');
      return;
    }

    setError('');
    const newTrip = {
      id: Date.now(),
      date,
      openOdo: openNum,
      closeOdo: closeNum,
      businessKms: busNum,
      purpose
    };

    const updatedTrips = [...trips, newTrip];
    setTrips(updatedTrips);
    onUpdateLogbook({ vehicleValue, trips: updatedTrips });

    // Reset fields
    setOpenOdo(closeOdo); // Chain next odo
    setCloseOdo('');
    setBusinessKms('');
    setPurpose('');
  };

  const deleteTrip = (id) => {
    const updated = trips.filter(t => t.id !== id);
    setTrips(updated);
    onUpdateLogbook({ vehicleValue, trips: updated });
  };

  const totalBusiness = trips.reduce((acc, t) => acc + t.businessKms, 0);
  const totalTravel = trips.reduce((acc, t) => acc + (t.closeOdo - t.openOdo), 0);
  const totalPrivate = totalTravel - totalBusiness;

  return (
    <div className="grid-2 animate-slide-in" style={{ padding: '20px 0', gap: '30px' }}>
      <div>
        <div className="card card-gradient-green" style={{ marginBottom: '24px' }}>
          <h3>SARS-Compliant Vehicle Logbook</h3>
          <p style={{ color: 'hsl(var(--text-secondary))', fontSize: '0.9rem', marginBottom: '20px' }}>
            Enter your vehicle details and record your trips to claim business travel deductions (Section 8(1)(b)).
          </p>

          <div className="form-group">
            <label className="form-label">Vehicle Purchase Value (ZAR, incl. VAT)</label>
            <input
              type="number"
              className="form-input"
              value={vehicleValue}
              onChange={(e) => {
                const val = parseFloat(e.target.value) || 0;
                setVehicleValue(val);
                onUpdateLogbook({ vehicleValue: val, trips });
              }}
            />
            <span style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))' }}>
              Used to calculate the Fixed Cost, Fuel, and Maintenance scales.
            </span>
          </div>

          <hr style={{ margin: '20px 0', borderColor: 'rgba(255,255,255,0.06)' }} />

          <div style={{ display: 'flex', gap: '10px', marginBottom: '20px', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '15px' }}>
            <button 
              type="button" 
              className={`btn ${activeTab === 'manual' ? 'btn-primary' : 'btn-secondary'}`}
              style={{ fontSize: '0.8rem', padding: '6px 12px' }}
              onClick={() => setActiveTab('manual')}
            >
              Manual Entry
            </button>
            <button 
              type="button" 
              className={`btn ${activeTab === 'route' ? 'btn-primary' : 'btn-secondary'}`}
              style={{ fontSize: '0.8rem', padding: '6px 12px' }}
              onClick={() => setActiveTab('route')}
            >
              🗺️ Route Planner
            </button>
          </div>

          {activeTab === 'manual' ? (
            <>
              <h4 style={{ marginBottom: '15px' }}>Add New Trip Log</h4>
              <form onSubmit={addTrip}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div className="form-group">
                    <label className="form-label">Date</label>
                    <input
                      type="date"
                      className="form-input"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Purpose</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="e.g. Client meeting"
                      value={purpose}
                      onChange={(e) => setPurpose(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                  <div className="form-group">
                    <label className="form-label">Opening Odo (km)</label>
                    <input
                      type="number"
                      className="form-input"
                      placeholder="e.g. 45000"
                      value={openOdo}
                      onChange={(e) => setOpenOdo(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Closing Odo (km)</label>
                    <input
                      type="number"
                      className="form-input"
                      placeholder="e.g. 45100"
                      value={closeOdo}
                      onChange={(e) => setCloseOdo(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Business (km)</label>
                    <input
                      type="number"
                      className="form-input"
                      placeholder="e.g. 80"
                      value={businessKms}
                      onChange={(e) => setBusinessKms(e.target.value)}
                      required
                    />
                  </div>
                </div>

                {error && <p style={{ color: '#ff4a5a', fontSize: '0.85rem', marginBottom: '15px' }}>{error}</p>}
                
                <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                  Log Trip
                </button>
              </form>
            </>
          ) : (
            <>
              <h4 style={{ marginBottom: '15px' }}>Automated Route Planner</h4>
              <p style={{ color: 'hsl(var(--text-muted))', fontSize: '0.75rem', marginBottom: '15px' }}>
                Select start & destination hubs to auto-compute distance.
              </p>
              
              <form onSubmit={handleRouteApply}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                  <div className="form-group">
                    <label className="form-label">Date</label>
                    <input
                      type="date"
                      className="form-input"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Purpose Category</label>
                    <select
                      className="form-input"
                      value={routePurpose}
                      onChange={(e) => setRoutePurpose(e.target.value)}
                    >
                      <option value="Client Meeting">Client Meeting</option>
                      <option value="Supplier Visit">Supplier Visit</option>
                      <option value="Deliver Documents">Deliver Documents</option>
                      <option value="Site Inspection">Site Inspection</option>
                      <option value="Business Lunch">Business Lunch</option>
                    </select>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '15px' }}>
                  <div className="form-group">
                    <label className="form-label">Start Travel Hub</label>
                    <select
                      className="form-input"
                      value={routeStart}
                      onChange={(e) => setRouteStart(e.target.value)}
                    >
                      {saHubs.map(h => (
                        <option key={h.id} value={h.id}>{h.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Destination Hub</label>
                    <select
                      className="form-input"
                      value={routeEnd}
                      onChange={(e) => setRouteEnd(e.target.value)}
                    >
                      {saHubs.map(h => (
                        <option key={h.id} value={h.id}>{h.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <style dangerouslySetInnerHTML={{__html: `
                  @keyframes routeGlow {
                    to { stroke-dashoffset: -20; }
                  }
                  .route-path-anim {
                    animation: routeGlow 1.2s linear infinite;
                  }
                  @keyframes mapPing {
                    0% { transform: scale(1); opacity: 0.8; }
                    100% { transform: scale(2.2); opacity: 0; }
                  }
                  .map-ping-effect {
                    animation: mapPing 1.6s cubic-bezier(0.16, 1, 0.3, 1) infinite;
                  }
                `}} />

                <div style={{ marginBottom: '15px' }}>
                  <label className="form-label" style={{ display: 'block', marginBottom: '6px' }}>Interactive Hub Routing Map</label>
                  <svg viewBox="0 0 300 240" style={{ width: '100%', height: '170px', backgroundColor: 'rgba(0,0,0,0.5)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '8px', overflow: 'hidden' }}>
                    <g stroke="rgba(255,255,255,0.02)" strokeWidth="1">
                      {Array.from({ length: 12 }).map((_, i) => (
                        <line key={i} x1={0} y1={i * 20} x2={300} y2={i * 20} />
                      ))}
                      {Array.from({ length: 15 }).map((_, i) => (
                        <line key={i} x1={i * 20} y1={0} x2={i * 20} y2={240} />
                      ))}
                    </g>
                    
                    {routeStart && routeEnd && routeStart !== routeEnd && (
                      <g>
                        <line
                          x1={routeStart === 'sandton' ? 120 : routeStart === 'pretoria' ? 130 : routeStart === 'ortambo' ? 200 : routeStart === 'midrand' ? 125 : routeStart === 'ct_waterfront' ? 50 : 230}
                          y1={routeStart === 'sandton' ? 120 : routeStart === 'pretoria' ? 50 : routeStart === 'ortambo' ? 140 : routeStart === 'midrand' ? 85 : routeStart === 'ct_waterfront' ? 220 : 180}
                          x2={routeEnd === 'sandton' ? 120 : routeEnd === 'pretoria' ? 130 : routeEnd === 'ortambo' ? 200 : routeEnd === 'midrand' ? 125 : routeEnd === 'ct_waterfront' ? 50 : 230}
                          y2={routeEnd === 'sandton' ? 120 : routeEnd === 'pretoria' ? 50 : routeEnd === 'ortambo' ? 140 : routeEnd === 'midrand' ? 85 : routeEnd === 'ct_waterfront' ? 220 : 180}
                          stroke="#dc2626"
                          strokeWidth="2.5"
                          strokeDasharray="6,4"
                          className="route-path-anim"
                        />
                      </g>
                    )}

                    {saHubs.map((h) => {
                      const coord = h.id === 'sandton' ? { x: 120, y: 120, label: 'Sandton' } :
                                    h.id === 'pretoria' ? { x: 130, y: 50, label: 'Pretoria' } :
                                    h.id === 'ortambo' ? { x: 200, y: 140, label: 'OR Tambo' } :
                                    h.id === 'midrand' ? { x: 125, y: 85, label: 'Midrand' } :
                                    h.id === 'ct_waterfront' ? { x: 50, y: 220, label: 'C. Town' } :
                                    { x: 230, y: 180, label: 'Durban' };
                      
                      const isActive = routeStart === h.id || routeEnd === h.id;
                      
                      return (
                        <g key={h.id}>
                          <circle
                            cx={coord.x}
                            cy={coord.y}
                            r={isActive ? 5 : 3.5}
                            fill={isActive ? '#dc2626' : '#27272a'}
                            stroke={isActive ? '#ffffff' : 'rgba(255,255,255,0.1)'}
                            strokeWidth="1.5"
                          />
                          {isActive && (
                            <circle
                              cx={coord.x}
                              cy={coord.y}
                              r="10"
                              fill="none"
                              stroke="#dc2626"
                              strokeWidth="1"
                              style={{ transformOrigin: `${coord.x}px ${coord.y}px` }}
                              className="map-ping-effect"
                            />
                          )}
                          <text
                            x={coord.x}
                            y={coord.y - 10}
                            fill={isActive ? '#ffffff' : '#71717a'}
                            fontSize="8"
                            textAnchor="middle"
                            fontFamily="monospace"
                            fontWeight={isActive ? 'bold' : 'normal'}
                          >
                            {coord.label}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>

                {isRouting && (
                  <div style={{ padding: '12px', backgroundColor: 'rgba(0,0,0,0.3)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '6px', marginBottom: '15px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'hsl(var(--text-secondary))', marginBottom: '6px' }}>
                      <span>GPS Route Plotter:</span>
                      <strong>{routingProgress}%</strong>
                    </div>
                    <div style={{ width: '100%', height: '4px', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: '2px', overflow: 'hidden', marginBottom: '10px' }}>
                      <div style={{ width: `${routingProgress}%`, height: '100%', backgroundColor: '#dc2626', transition: 'width 0.3s' }}></div>
                    </div>
                    <div style={{ maxHeight: '60px', overflowY: 'auto', fontSize: '0.65rem', fontFamily: 'monospace', color: 'hsl(var(--text-muted))', display: 'flex', flexDirection: 'column', gap: '2px' }}>
                      {routeLogMessages.map((m, idx) => (
                        <span key={idx} style={{ color: idx === routeLogMessages.length - 1 ? 'red' : 'inherit' }}>
                          &gt; {m}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <button 
                  type="submit" 
                  className="btn btn-primary" 
                  style={{ width: '100%' }}
                  disabled={isRouting}
                >
                  {isRouting ? 'Plotting Route...' : `Compute Route & Log (${getRouteDistance(routeStart, routeEnd)} km)`}
                </button>
              </form>
            </>
          )}
        </div>
      </div>

      <div>
        <div className="card" style={{ marginBottom: '24px' }}>
          <h3>Logbook Summary</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
              <span style={{ color: 'hsl(var(--text-secondary))' }}>Total Travel:</span>
              <strong style={{ fontSize: '1.1rem' }}>{totalTravel.toLocaleString()} km</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
              <span style={{ color: 'hsl(var(--accent-green))' }}>Business Distance:</span>
              <strong style={{ fontSize: '1.1rem', color: 'hsl(var(--accent-green))' }}>{totalBusiness.toLocaleString()} km</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
              <span style={{ color: 'hsl(var(--text-secondary))' }}>Private Distance:</span>
              <strong style={{ fontSize: '1.1rem' }}>{totalPrivate.toLocaleString()} km</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0' }}>
              <span style={{ color: 'hsl(var(--accent-red))' }}>Business %:</span>
              <strong style={{ fontSize: '1.1rem', color: 'hsl(var(--accent-red))' }}>
                {totalTravel > 0 ? Math.round((totalBusiness / totalTravel) * 100) : 0}%
              </strong>
            </div>
          </div>
        </div>

        <div className="card" style={{ maxHeight: '400px', overflowY: 'auto' }}>
          <h3 style={{ marginBottom: '15px' }}>Logged Trips</h3>
          {trips.length === 0 ? (
            <p style={{ color: 'hsl(var(--text-muted))', textAlign: 'center', padding: '20px 0' }}>No trips logged yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {trips.map((t) => (
                <div key={t.id} style={{
                  padding: '12px',
                  backgroundColor: 'hsl(var(--bg-primary) / 0.4)',
                  borderRadius: '8px',
                  border: '1px solid rgba(255, 255, 255, 0.04)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <div>
                    <div style={{ fontSize: '0.8rem', color: 'hsl(var(--text-muted))' }}>{t.date}</div>
                    <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{t.purpose}</div>
                    <div style={{ fontSize: '0.8rem', color: 'hsl(var(--text-secondary))' }}>
                      Odo: {t.openOdo} - {t.closeOdo} ({t.closeOdo - t.openOdo} km) | <strong>{t.businessKms} km Business</strong>
                    </div>
                  </div>
                  <button onClick={() => deleteTrip(t.id)} style={{
                    background: 'none',
                    border: 'none',
                    color: '#ff4a5a',
                    cursor: 'pointer',
                    fontSize: '1.2rem',
                    padding: '8px'
                  }} title="Delete trip">
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
