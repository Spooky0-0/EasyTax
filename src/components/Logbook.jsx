import React, { useState } from 'react';

export default function Logbook({ onUpdateLogbook, logbookData }) {
  const [vehicleValue, setVehicleValue] = useState(logbookData?.vehicleValue || 250000);
  const [trips, setTrips] = useState(logbookData?.trips || [
    { id: 1, date: '2025-10-12', openOdo: 45000, closeOdo: 45120, businessKms: 85, purpose: 'Client Meeting - Sandton' },
    { id: 2, date: '2025-11-05', openOdo: 45120, closeOdo: 45350, businessKms: 120, purpose: 'Site Visit - Pretoria' },
    { id: 3, date: '2025-12-01', openOdo: 45350, closeOdo: 45600, businessKms: 45, purpose: 'Supplier Audit - Midrand' }
  ]);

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
