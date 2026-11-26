import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import toast from "react-hot-toast";
import ConfirmModal from "../../../components/ConfirmModal/ConfirmModal";
import DebtBillRecordModal from "../components/DebtBillRecordModal";
import DebtBillsHeader from "../components/DebtBillsHeader";
import DebtBillsSummary from "../components/DebtBillsSummary";
import DebtBillList from "../components/DebtBillList";
import BillCard from "../components/BillCard";
import DebtBillSearchFilters from "../components/DebtBillSearchFilters";
import useDebtFilters from "../hooks/useDebtFilters";
import { normalizeBillItems, normalizeDebtItems } from "../utils/debtBillsUtils";
import { debtBillsService } from "../services/debtBillsService";
import "../styles/DebtBillsModule.css";

const debtFields = [
  { name: "name", label: "Debt name", required: true },
  { name: "debtType", label: "Debt type", required: true },
  { name: "originalAmount", label: "Original amount", type: "number", min: "0", step: "0.01", required: true },
  { name: "remainingBalance", label: "Remaining balance", type: "number", min: "0", step: "0.01" },
  { name: "minimumPayment", label: "Minimum payment", type: "number", min: "0", step: "0.01" },
  { name: "dueDate", label: "Next payment due", type: "date" },
  { name: "paymentFrequency", label: "Payment frequency", type: "select", options: [
    { value: "monthly", label: "Monthly" },
    { value: "weekly", label: "Weekly" },
    { value: "biweekly", label: "Biweekly" },
    { value: "quarterly", label: "Quarterly" },
    { value: "yearly", label: "Yearly" },
  ] },
  { name: "status", label: "Status", type: "select", options: [
    { value: "active", label: "Active" },
    { value: "paid", label: "Paid" },
    { value: "paused", label: "Paused" },
  ] },
  { name: "account", label: "Account" },
  { name: "notes", label: "Notes", type: "textarea" },
];

const billFields = [
  { name: "name", label: "Bill or subscription name", required: true },
  { name: "category", label: "Category", required: true },
  { name: "amount", label: "Amount", type: "number", min: "0", step: "0.01", required: true },
  { name: "billingFrequency", label: "Billing frequency", type: "select", options: [
    { value: "weekly", label: "Weekly" },
    { value: "monthly", label: "Monthly" },
    { value: "quarterly", label: "Quarterly" },
    { value: "yearly", label: "Yearly" },
  ] },
  { name: "nextBillingDate", label: "Next billing date", type: "date" },
  { name: "paymentMethod", label: "Payment method" },
  { name: "account", label: "Account" },
  { name: "autoPay", label: "Auto-pay", type: "checkbox" },
  { name: "status", label: "Status", type: "select", options: [
    { value: "active", label: "Active" },
    { value: "paused", label: "Paused" },
    { value: "cancelled", label: "Cancelled" },
    { value: "inactive", label: "Inactive" },
  ] },
  { name: "notes", label: "Notes", type: "textarea" },
];

const paymentFields = [
  { name: "amount", label: "Payment amount", type: "number", min: "0.01", step: "0.01", required: true },
  { name: "date", label: "Payment date", type: "date", required: true },
  { name: "notes", label: "Notes", type: "textarea" },
];

const emptyDebt = {
  name: "",
  debtType: "",
  originalAmount: "",
  remainingBalance: "",
  minimumPayment: "",
  dueDate: "",
  paymentFrequency: "monthly",
  status: "active",
  account: "",
  notes: "",
};

const emptyBill = {
  name: "",
  category: "",
  amount: "",
  billingFrequency: "monthly",
  nextBillingDate: "",
  paymentMethod: "",
  autoPay: false,
  status: "active",
  account: "",
  notes: "",
};

const today = () => new Date().toISOString().slice(0, 10);
const dateInputValue = (value) => {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
};

const getApiError = (error, fallback) => error?.response?.data?.error || error?.message || fallback;

const uniqueValues = (items, key) => Array.from(new Set(items
  .map((item) => item[key])
  .filter((value) => value != null && String(value).trim() !== "")
  .map((value) => String(value))));

const toDebtFormValues = (debt) => debt ? {
  name: debt.name || "",
  debtType: debt.debtType || "",
  originalAmount: debt.originalAmount ?? "",
  remainingBalance: debt.remainingBalance ?? "",
  minimumPayment: debt.minimumPayment ?? "",
  dueDate: dateInputValue(debt.dueDate),
  paymentFrequency: debt.paymentFrequency || "monthly",
  status: debt.status || "active",
  account: debt.account || "",
  notes: debt.notes || "",
} : { ...emptyDebt };

const toBillFormValues = (bill) => bill ? {
  name: bill.name || "",
  category: bill.category || "",
  amount: bill.amount ?? "",
  billingFrequency: bill.billingFrequency || "monthly",
  nextBillingDate: dateInputValue(bill.nextBillingDate),
  paymentMethod: bill.paymentMethod || "",
  autoPay: Boolean(bill.autoPay),
  status: bill.status || "active",
  account: bill.account || "",
  notes: bill.notes || "",
} : { ...emptyBill };

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString();
};

export default function DebtBillsPage({
  currencySymbol = "₱",
  formatCurrency = (value) => `${currencySymbol}${Number(value || 0).toFixed(2)}`,
  onFinancialDataUpdated,
}) {
  const [debts, setDebts] = useState([]);
  const [bills, setBills] = useState([]);
  const [debtSummary, setDebtSummary] = useState(null);
  const [billSummary, setBillSummary] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [debtSearch, setDebtSearch] = useState("");
  const [billSearch, setBillSearch] = useState("");
  const [debtFilters, setDebtFilters] = useState({ status: "All", debtType: "All", timeframe: "All" });
  const [billFilters, setBillFilters] = useState({ status: "All", category: "All", billingFrequency: "All" });
  const [debtSortBy, setDebtSortBy] = useState("Due date");
  const [billSortBy, setBillSortBy] = useState("Due date");
  const [activeModal, setActiveModal] = useState(null);
  const [formError, setFormError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submittingRef = useRef(false);

  const loadData = useCallback(async (showLoading = false) => {
    if (showLoading) setIsLoading(true);
    setLoadError("");
    try {
      const [debtList, debtTotals, billList, billTotals] = await Promise.all([
        debtBillsService.getDebts(),
        debtBillsService.getDebtSummary(),
        debtBillsService.getBills(),
        debtBillsService.getBillSummary(),
      ]);
      if (!Array.isArray(debtList) || !Array.isArray(billList)) {
        throw new Error("The Debt & Bills API returned an unexpected response.");
      }
      setDebts(debtList);
      setBills(billList);
      setDebtSummary(debtTotals || {});
      setBillSummary(billTotals || {});
      return true;
    } catch (error) {
      const message = getApiError(error, "Unable to load debts and bills.");
      setLoadError(message);
      if (showLoading) {
        setDebts([]);
        setBills([]);
      }
      return false;
    } finally {
      if (showLoading) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData(true);
  }, [loadData]);

  const normalizedDebts = useMemo(() => normalizeDebtItems(debts), [debts]);
  const normalizedBills = useMemo(() => normalizeBillItems(bills), [bills]);

  const filteredDebts = useDebtFilters(normalizedDebts, {
    searchQuery: debtSearch,
    filters: debtFilters,
    sortBy: debtSortBy,
    section: "debt",
  });

  const filteredBills = useDebtFilters(normalizedBills, {
    searchQuery: billSearch,
    filters: billFilters,
    sortBy: billSortBy,
    section: "bills",
  });

  const updateDebtFilter = (field, value) => {
    setDebtFilters((previous) => ({ ...previous, [field]: value }));
  };

  const updateBillFilter = (field, value) => {
    setBillFilters((previous) => ({ ...previous, [field]: value }));
  };

  const openModal = (kind, record = null) => {
    const isDebt = kind.startsWith("debt");
    const isPayment = kind.endsWith("Payment");
    const initialValues = isPayment
      ? { amount: String(kind === "debtPayment" ? record.minimumPayment || record.remainingBalance : record.amount), date: today(), notes: "" }
      : isDebt ? toDebtFormValues(record) : toBillFormValues(record);
    setFormError("");
    setActiveModal({ kind, record, initialValues });
  };

  const closeModal = () => {
    if (submittingRef.current) return;
    setActiveModal(null);
    setFormError("");
  };

  const updateList = (type, record, action) => {
    const setter = type === "debt" ? setDebts : setBills;
    setter((items) => {
      if (action === "delete") return items.filter((item) => item.id !== record.id);
      const index = items.findIndex((item) => item.id === record.id);
      if (index < 0) return [record, ...items];
      return items.map((item) => item.id === record.id ? record : item);
    });
  };

  const refreshRelatedFinancialData = async () => {
    if (typeof onFinancialDataUpdated !== "function") return;
    try {
      await onFinancialDataUpdated();
    } catch (error) {
      console.error("Failed to refresh related financial data", error);
      toast.error("Saved, but related financial data could not be refreshed.");
    }
  };

  const refreshAfterMutation = async () => {
    const refreshed = await loadData();
    if (!refreshed) toast.error("Saved, but the latest Debt & Bills data could not be refreshed. Retry to reload.");
  };

  const submitForm = async (values) => {
    if (!activeModal || submittingRef.current) return;
    submittingRef.current = true;
    setIsSubmitting(true);
    setFormError("");
    try {
      const { kind, record } = activeModal;
      let updatedRecord;
      let listType;

      if (kind === "debt" || kind === "debtEdit") {
        listType = "debt";
        const payload = {
          ...values,
          originalAmount: Number(values.originalAmount),
          minimumPayment: values.minimumPayment === "" ? "" : Number(values.minimumPayment),
        };
        if (values.remainingBalance === "" && !record) {
          delete payload.remainingBalance;
        } else {
          payload.remainingBalance = Number(values.remainingBalance);
        }
        updatedRecord = record
          ? await debtBillsService.updateDebt(record.id, payload)
          : await debtBillsService.createDebt(payload);
      } else if (kind === "bill" || kind === "billEdit") {
        listType = "bill";
        const payload = { ...values, amount: Number(values.amount) };
        updatedRecord = record
          ? await debtBillsService.updateBill(record.id, payload)
          : await debtBillsService.createBill(payload);
      } else if (kind === "debtPayment") {
        listType = "debt";
        const amount = Number(values.amount);
        if (!Number.isFinite(amount) || amount <= 0 || amount > Number(record.remainingBalance)) {
          throw new Error("Enter a positive payment no greater than the remaining balance.");
        }
        const result = await debtBillsService.payDebt(record.id, {
          amount,
          date: values.date,
          notes: values.notes,
        });
        updatedRecord = result.debt;
      } else {
        listType = "bill";
        const amount = Number(values.amount);
        if (!Number.isFinite(amount) || amount <= 0) {
          throw new Error("Enter a valid payment amount greater than zero.");
        }
        const result = await debtBillsService.payBill(record.id, {
          amount,
          date: values.date,
          notes: values.notes,
        });
        updatedRecord = result.bill;
      }

      updateList(listType, updatedRecord, "save");
      setActiveModal(null);
      toast.success(
        kind.endsWith("Payment") ? "Payment recorded successfully." :
          record ? "Record updated successfully." : "Record added successfully."
      );
      await refreshAfterMutation();
      if (kind === "debt" || kind === "debtEdit" || kind === "debtPayment" || kind === "billPayment") {
        await refreshRelatedFinancialData();
      }
    } catch (error) {
      const message = getApiError(error, "Unable to save this record.");
      setFormError(message);
      toast.error(message);
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    try {
      if (target.type === "debt") {
        await debtBillsService.deleteDebt(target.record.id);
        updateList("debt", target.record, "delete");
      } else {
        await debtBillsService.deleteBill(target.record.id);
        updateList("bill", target.record, "delete");
      }
      setDeleteTarget(null);
      toast.success(`${target.type === "debt" ? "Debt" : "Bill"} deleted successfully.`);
      await refreshAfterMutation();
      if (target.type === "debt") await refreshRelatedFinancialData();
    } catch (error) {
      const message = getApiError(error, "Unable to delete this record.");
      toast.error(message);
      throw error;
    }
  };

  const debtSummaryCards = [
    { label: "Total debt", value: formatCurrency(debtSummary?.totalOriginalAmount || 0), note: `${debtSummary?.totalDebtsCount || 0} records` },
    { label: "Remaining debt", value: formatCurrency(debtSummary?.totalRemainingBalance || 0), note: `${debtSummary?.activeDebtsCount || 0} active` },
    { label: "Paid to date", value: formatCurrency(Math.max(0, Number(debtSummary?.totalOriginalAmount || 0) - Number(debtSummary?.totalRemainingBalance || 0))), note: `${debtSummary?.paidDebtsCount || 0} debts paid` },
    { label: "Minimum payments", value: formatCurrency(debtSummary?.totalMinimumPayment || 0), note: "Across unpaid debts" },
  ];

  const billSummaryCards = [
    { label: "Monthly recurring", value: formatCurrency(billSummary?.totalMonthlyCommitment || 0), note: `${billSummary?.totalBillsCount || 0} bills tracked` },
    { label: "Active bills", value: `${normalizedBills.filter((bill) => !["Paused", "Cancelled", "Inactive"].includes(bill.status)).length}`, note: "Scheduled, not paused or cancelled" },
    { label: "Due in 7 days", value: formatCurrency(billSummary?.totalUpcoming7DaysAmount || 0), note: `${billSummary?.upcomingBills7Days?.length || 0} bills scheduled` },
    { label: "Due in 30 days", value: formatCurrency(billSummary?.totalUpcoming30DaysAmount || 0), note: `${billSummary?.upcomingBills30Days?.length || 0} bills scheduled` },
    { label: "Auto-pay enabled", value: `${billSummary?.autoPayCount || 0}`, note: "Enabled recurring bills" },
  ];

  const currentFields = activeModal
    ? activeModal.kind === "debt" || activeModal.kind === "debtEdit" ? debtFields
      : activeModal.kind === "bill" || activeModal.kind === "billEdit" ? billFields
        : paymentFields
    : [];
  const currentTitle = activeModal
    ? activeModal.kind === "debt" ? "Add Debt"
      : activeModal.kind === "debtEdit" ? "Edit Debt"
        : activeModal.kind === "bill" ? "Add Bill"
          : activeModal.kind === "billEdit" ? "Edit Bill"
            : activeModal.kind === "debtPayment" ? "Record Debt Payment"
              : "Record Bill Payment"
    : "";

  const statusOptions = ["Active", "Paid", "Overdue", "Due Soon", "Upcoming", "On Track", "Paused", "Cancelled", "Inactive"];
  const typeOptions = uniqueValues(normalizedDebts, "debtType");
  const categoryOptions = uniqueValues(normalizedBills, "category");
  const frequencyOptions = uniqueValues(normalizedBills, "billingCycle");

  return (
    <div className="debt-bills-root">
      <DebtBillsHeader
        title="Debt & Bills"
        subtitle="Track loans, credit cards, and recurring payments in one place."
        onAddDebt={() => openModal("debt")}
        onAddBill={() => openModal("bill")}
        disabled={isLoading}
      />

      {loadError ? (
        <div className="debt-load-error" role="alert">
          <span>{loadError}</span>
          <button type="button" className="dbb-btn dbb-btn-secondary" onClick={() => loadData(true)}>Retry</button>
        </div>
      ) : null}

      {!isLoading && !loadError ? (
        <>
          <DebtBillsSummary cards={debtSummaryCards} />
          <DebtBillsSummary cards={billSummaryCards} />
        </>
      ) : null}

      {isLoading ? <div className="debt-empty-state" role="status">Loading debts and bills…</div> : null}

      {!isLoading ? (
        <>
          <section className="debt-section">
            <h2>Debt Tracker</h2>
            <DebtBillSearchFilters
              section="debt"
              searchQuery={debtSearch}
              onSearchChange={setDebtSearch}
              filters={debtFilters}
              onFilterChange={updateDebtFilter}
              sortBy={debtSortBy}
              onSortChange={setDebtSortBy}
              statusOptions={statusOptions}
              typeOptions={typeOptions}
            />

            {loadError ? null : filteredDebts.length === 0 ? (
              <div className="debt-empty-state">
                {debts.length === 0 ? "No debts yet. Add a debt to get started." : "No matching debt tracker items found."}
              </div>
            ) : (
              <DebtBillList
                items={filteredDebts}
                formatCurrency={formatCurrency}
                formatDate={formatDate}
                onPay={(debt) => openModal("debtPayment", debt)}
                onEdit={(debt) => openModal("debtEdit", debt)}
                onDelete={(debt) => setDeleteTarget({ type: "debt", record: debt })}
              />
            )}
          </section>

          <section className="debt-section">
            <h2>Bills &amp; Subscriptions</h2>
            <DebtBillSearchFilters
              section="bills"
              searchQuery={billSearch}
              onSearchChange={setBillSearch}
              filters={billFilters}
              onFilterChange={updateBillFilter}
              sortBy={billSortBy}
              onSortChange={setBillSortBy}
              statusOptions={statusOptions}
              categoryOptions={categoryOptions}
              frequencyOptions={frequencyOptions}
            />

            {loadError ? null : filteredBills.length === 0 ? (
              <div className="debt-empty-state">
                {bills.length === 0 ? "No bills yet. Add a bill or subscription to get started." : "No matching bills or subscriptions found."}
              </div>
            ) : (
              <div className="debt-bill-list">
                {filteredBills.map((bill) => (
                  <BillCard
                    key={bill.id}
                    bill={bill}
                    formatCurrency={formatCurrency}
                    formatDate={formatDate}
                    onPay={() => openModal("billPayment", bill)}
                    onEdit={() => openModal("billEdit", bill)}
                    onDelete={() => setDeleteTarget({ type: "bill", record: bill })}
                  />
                ))}
              </div>
            )}
          </section>
        </>
      ) : null}

      {activeModal ? (
        <DebtBillRecordModal
          key={`${activeModal.kind}:${activeModal.record?.id ?? "new"}`}
          title={currentTitle}
          fields={currentFields}
          initialValues={activeModal.initialValues}
          onCancel={closeModal}
          onSubmit={submitForm}
          submitting={isSubmitting}
          error={formError}
          submitLabel={activeModal.kind.endsWith("Payment") ? "Record payment" : "Save"}
        />
      ) : null}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        message={deleteTarget ? `Delete "${deleteTarget.record.name}"? This action cannot be undone.` : ""}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
