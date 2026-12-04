import axiosClient from '../../../api/axiosClient';

const announcementService = {
  broadcast: (announcement) => axiosClient.post('/culture/announcements', announcement),
  findAll: () => axiosClient.get('/culture/announcements/all'),
};

export default announcementService;
