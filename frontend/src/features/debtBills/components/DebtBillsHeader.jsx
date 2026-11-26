export default function DebtBillsHeader({ title, subtitle, onAddDebt, onAddBill, disabled = false }) {
  return (
    <div className="debt-bills-header">
      <div>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>

      <div className="debt-bills-header-actions">
        <button type="button" className="dbb-btn dbb-btn-secondary" onClick={onAddBill} disabled={disabled}>Add bill</button>
        <button type="button" className="dbb-btn dbb-btn-primary" onClick={onAddDebt} disabled={disabled}>Add debt</button>
      </div>
    </div>
  );
}
