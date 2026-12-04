import axiosClient from '../../../api/axiosClient';

const helpdeskService = {
  createTicket: (ticket) => axiosClient.post('/helpdesk/tickets', ticket),
  findById: (ticketId) => axiosClient.get(`/helpdesk/tickets/${ticketId}`),
  findByEmployeeId: (employeeId) => axiosClient.get(`/helpdesk/tickets/employee/${employeeId}`),
  updateStatus: (ticketId, status) =>
    axiosClient.put(`/helpdesk/tickets/${ticketId}/status`, null, {
      params: { status },
    }),
};

export default helpdeskService;
