import axiosClient from '../../../api/axiosClient';

const benefitService = {
  enroll: (benefit) => axiosClient.post('/benefits/enroll', benefit),
  findByEmployeeId: (employeeId) => axiosClient.get(`/benefits/employee/${employeeId}`),
};

export default benefitService;
