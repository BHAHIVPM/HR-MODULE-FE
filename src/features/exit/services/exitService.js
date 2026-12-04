import axiosClient from '../../../api/axiosClient';

const exitService = {
  submitResignation: (record) => axiosClient.post('/exit/resignation', record),
  findByEmployeeId: (employeeId) => axiosClient.get(`/exit/employee/${employeeId}`),
};

export default exitService;
