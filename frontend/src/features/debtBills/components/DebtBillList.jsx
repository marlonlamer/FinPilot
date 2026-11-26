import DebtBillItem from "./DebtBillItem";

export default function DebtBillList({ items, formatCurrency, formatDate, onPay, onEdit, onDelete }) {
  return (
    <div className="debt-bill-list">
      {items.map((debt) => (
        <DebtBillItem
          key={debt.id}
          debt={debt}
          formatCurrency={formatCurrency}
          formatDate={formatDate}
          onPay={() => onPay(debt)}
          onEdit={() => onEdit(debt)}
          onDelete={() => onDelete(debt)}
        />
      ))}
    </div>
  );
}
