import axiosClient from '../../../api/axiosClient';

const candidateService = {
  save: (candidate) => axiosClient.post('/recruitment/candidates/save', candidate),
  findById: (candidateId) => axiosClient.get(`/recruitment/candidates/${candidateId}`),
  findByJobId: (jobId) => axiosClient.get(`/recruitment/candidates/job/${jobId}`),
  updateStage: (candidateId, stage) =>
    axiosClient.put(`/recruitment/candidates/${candidateId}/stage`, null, {
      params: { stage },
    }),
};

export default candidateService;
