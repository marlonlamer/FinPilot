import { api } from "../../../services/api";

export const debtBillsService = {
  getDebts: () => api.get("/debts"),
  getDebtSummary: () => api.get("/debts/summary"),
  createDebt: (data) => api.post("/debts", data),
  updateDebt: (id, data) => api.put(`/debts/${id}`, data),
  deleteDebt: (id) => api.delete(`/debts/${id}`),
  payDebt: (id, data) => api.post(`/debts/${id}/pay`, data),
  getBills: () => api.get("/bills"),
  getBillSummary: () => api.get("/bills/summary"),
  createBill: (data) => api.post("/bills", data),
  updateBill: (id, data) => api.put(`/bills/${id}`, data),
  deleteBill: (id) => api.delete(`/bills/${id}`),
  payBill: (id, data) => api.post(`/bills/${id}/pay`, data),
};
