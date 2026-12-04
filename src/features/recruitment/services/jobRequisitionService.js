import axiosClient from '../../../api/axiosClient';

const jobRequisitionService = {
  save: (requisition) => axiosClient.post('/recruitment/jobs/save', requisition),
  findById: (jobId) => axiosClient.get(`/recruitment/jobs/${jobId}`),
  findAll: () => axiosClient.get('/recruitment/jobs/all'),
  findByStatus: (status) => axiosClient.get(`/recruitment/jobs/status/${status}`),
  update: (jobId, updates) => axiosClient.put(`/recruitment/jobs/update/${jobId}`, updates),
  delete: (jobId) => axiosClient.delete(`/recruitment/jobs/${jobId}`),
};

export default jobRequisitionService;
