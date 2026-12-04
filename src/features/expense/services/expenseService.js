import axiosClient from '../../../api/axiosClient';

const expenseService = {
  submit: (claim) => axiosClient.post('/expense/claims/submit', claim),
  findById: (claimId) => axiosClient.get(`/expense/claims/${claimId}`),
  findByEmployeeId: (employeeId) => axiosClient.get(`/expense/claims/employee/${employeeId}`),
  updateStatus: (claimId, status) =>
    axiosClient.put(`/expense/claims/${claimId}/status`, null, {
      params: { status },
    }),
};

export default expenseService;
