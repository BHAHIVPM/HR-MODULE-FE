import axiosClient from '../../../api/axiosClient';

const trainingService = {
  saveCourse: (course) => axiosClient.post('/lms/courses/save', course),
  findAllCourses: () => axiosClient.get('/lms/courses/all'),
  assignCourse: (enrollment) => axiosClient.post('/lms/enrollments/assign', enrollment),
  findEnrollmentsByEmployee: (employeeId) =>
    axiosClient.get(`/lms/enrollments/employee/${employeeId}`),
};

export default trainingService;
