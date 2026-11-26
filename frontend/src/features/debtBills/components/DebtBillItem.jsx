import { useState } from "react";
import DebtStatusBadge from "./DebtStatusBadge";

export default function DebtBillItem({
  debt,
  formatCurrency,
  formatDate,
  onPay,
  onEdit,
  onDelete,
}) {
  const [detailsOpen, setDetailsOpen] = useState(false);
  const {
    name,
    debtType,
    minimumPayment,
    remainingBalance,
    dueDate,
    status,
    repaymentPercentage,
    originalAmount,
    paymentFrequency,
    account,
    notes,
  } = debt;

  return (
    <div className="debt-bill-item-card">
      <div className="debt-bill-item-row">
        <div>
          <div className="debt-bill-item-title">{name}</div>
          <div className="debt-bill-item-subtitle">{debtType}</div>
        </div>
        <div className="debt-bill-item-amount">{minimumPayment != null ? formatCurrency(minimumPayment) : "—"}</div>
      </div>

      <div className="debt-bill-item-details">
        <span>Remaining {formatCurrency(remainingBalance)}</span>
        <span>Due {formatDate(dueDate)}</span>
      </div>

      <div className="debt-bill-item-footer">
        <DebtStatusBadge status={status} />
        <div className="debt-bill-progress">
          <div className="debt-bill-progress-bar">
            <div className="debt-bill-progress-fill" style={{ width: repaymentPercentage }} />
          </div>
          <span>{repaymentPercentage} repaid</span>
        </div>
      </div>

      <div className="debt-bill-item-actions">
        <button type="button" className="debt-action-button" onClick={onPay} disabled={remainingBalance <= 0}>Pay</button>
        <button type="button" className="debt-action-button" onClick={onEdit}>Edit</button>
        <button type="button" className="debt-action-button" onClick={() => setDetailsOpen((open) => !open)} aria-expanded={detailsOpen}>Details</button>
        <button type="button" className="debt-action-button debt-action-danger" onClick={onDelete}>Delete</button>
      </div>
      {detailsOpen ? (
        <div className="debt-bill-extra-details">
          <span>Original amount: {formatCurrency(originalAmount)}</span>
          <span>Minimum payment: {minimumPayment != null ? formatCurrency(minimumPayment) : "—"}</span>
          <span>Frequency: {paymentFrequency || "—"}</span>
          <span>Account: {account || "—"}</span>
          {notes ? <span>Notes: {notes}</span> : null}
        </div>
      ) : null}
    </div>
  );
}
