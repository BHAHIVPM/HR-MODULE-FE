import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import trainingService from '../services/trainingService';
import useEmployeeDirectoryLookup from '../../../hooks/useEmployeeDirectoryLookup';
import EmployeeLookupBar from '../../../components/common/EmployeeLookupBar/EmployeeLookupBar';
import { REGISTRATION_ROUTES } from '../../registration/config/moduleRegistrationConfig';
import { useNotification } from '../../../context/NotificationContext';
import './TrainingPage.css';

const extractList = (res) => {
  const output = res?.data?.responseOutput ?? res?.data ?? [];
  return Array.isArray(output) ? output : [];
};

function TrainingPage() {
  const { showSuccess, showErrorPopup } = useNotification();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState(searchParams.get('tab') || 'courses');
  const { employees } = useEmployeeDirectoryLookup();

  // Courses state
  const [courses, setCourses] = useState([]);
  const [coursesLoading, setCoursesLoading] = useState(false);
  const [courseSearch, setCourseSearch] = useState('');

  // Enrollments state
  const [employeeId, setEmployeeId] = useState('');
  const [enrollments, setEnrollments] = useState([]);
  const [enrollmentsLoading, setEnrollmentsLoading] = useState(false);

  // Quick Assign Modal
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [assignForm, setAssignForm] = useState({
    courseId: '',
    employeeId: '',
    employeeEmail: '',
    dueDate: '',
    status: 'ASSIGNED',
  });

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam === 'courses' || tabParam === 'enrollments') {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  const switchTab = (tab) => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  const loadCourses = useCallback(async () => {
    setCoursesLoading(true);
    try {
      const res = await trainingService.findAllCourses();
      setCourses(extractList(res));
    } catch (err) {
      showErrorPopup(err);
    } finally {
      setCoursesLoading(false);
    }
  }, [showErrorPopup]);

  useEffect(() => {
    loadCourses();
  }, [loadCourses]);

  const loadEnrollments = useCallback(
    async (empId) => {
      if (!empId) return;
      setEnrollmentsLoading(true);
      try {
        const res = await trainingService.findEnrollmentsByEmployee(empId);
        setEnrollments(extractList(res));
      } catch (err) {
        showErrorPopup(err);
      } finally {
        setEnrollmentsLoading(false);
      }
    },
    [showErrorPopup]
  );

  useEffect(() => {
    if (activeTab === 'enrollments' && !employeeId && employees.length > 0 && employees[0]?.employeeId) {
      const firstId = String(employees[0].employeeId);
      setEmployeeId(firstId);
      loadEnrollments(firstId);
    }
  }, [activeTab, employees, employeeId, loadEnrollments]);

  const courseMap = useMemo(() => {
    return courses.reduce((acc, course) => {
      acc[course.courseId] = course;
      return acc;
    }, {});
  }, [courses]);

  const filteredCourses = courses.filter((c) => {
    const q = courseSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      c.courseName?.toLowerCase().includes(q) ||
      c.instructor?.toLowerCase().includes(q) ||
      c.description?.toLowerCase().includes(q)
    );
  });

  const openQuickAssign = (courseId) => {
    setAssignForm({
      courseId: String(courseId),
      employeeId: employeeId || '',
      employeeEmail: '',
      dueDate: '',
      status: 'ASSIGNED',
    });
    setShowAssignModal(true);
  };

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...assignForm,
        courseId: parseInt(assignForm.courseId, 10),
        employeeId: parseInt(assignForm.employeeId, 10),
        dueDate: assignForm.dueDate || null,
      };
      const res = await trainingService.assignCourse(payload);
      showSuccess(res?.data?.message || 'Course assigned to employee.', res?.data?.header || 'Success');
      setShowAssignModal(false);
      if (String(payload.employeeId) === String(employeeId)) {
        loadEnrollments(employeeId);
      }
    } catch (err) {
      showErrorPopup(err);
    }
  };

  return (
    <div className="training-page">
      <div className="training-header">
        <div>
          <h1>Training & Learning (LMS)</h1>
          <p className="training-subtitle">Manage the corporate training catalog and track employee course enrollments.</p>
        </div>
        <div className="training-header-actions">
          {activeTab === 'courses' ? (
            <button
              className="btn-primary-action"
              onClick={() => navigate(REGISTRATION_ROUTES['training-course'])}
            >
              + Add Training Course
            </button>
          ) : (
            <button
              className="btn-primary-action"
              onClick={() => navigate(REGISTRATION_ROUTES['course-enrollment'])}
            >
              + Assign Course
            </button>
          )}
        </div>
      </div>

      <div className="training-tabs">
        <button
          type="button"
          className={`training-tab-btn ${activeTab === 'courses' ? 'active' : ''}`}
          onClick={() => switchTab('courses')}
        >
          Course Catalog ({courses.length})
        </button>
        <button
          type="button"
          className={`training-tab-btn ${activeTab === 'enrollments' ? 'active' : ''}`}
          onClick={() => switchTab('enrollments')}
        >
          Employee Enrollments
        </button>
      </div>

      {activeTab === 'courses' && (
        <>
          <div className="training-toolbar">
            <input
              type="text"
              className="org-search-input"
              placeholder="Search course name, instructor..."
              value={courseSearch}
              onChange={(e) => setCourseSearch(e.target.value)}
            />
          </div>

          {coursesLoading ? (
            <p className="training-loading">Loading training courses…</p>
          ) : (
            <div className="data-table-container">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Course Name</th>
                    <th>Instructor</th>
                    <th>Duration (Hrs)</th>
                    <th>Description</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCourses.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="training-empty-cell">
                        No training courses available.
                      </td>
                    </tr>
                  ) : (
                    filteredCourses.map((course) => (
                      <tr key={course.courseId}>
                        <td>#{course.courseId}</td>
                        <td><strong>{course.courseName}</strong></td>
                        <td>{course.instructor || '—'}</td>
                        <td>{course.durationHours ? `${course.durationHours} hrs` : '—'}</td>
                        <td>{course.description || '—'}</td>
                        <td>
                          <button
                            type="button"
                            className="btn-assign-course"
                            onClick={() => openQuickAssign(course.courseId)}
                          >
                            Assign Employee
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {activeTab === 'enrollments' && (
        <>
          <div className="training-toolbar">
            <EmployeeLookupBar
              employeeId={employeeId}
              onEmployeeIdChange={setEmployeeId}
              onSearch={loadEnrollments}
              employees={employees}
              loading={enrollmentsLoading}
              buttonLabel="Load Enrollments"
            />
          </div>

          {enrollmentsLoading ? (
            <p className="training-loading">Loading employee enrollments…</p>
          ) : (
            <div className="data-table-container">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>Enrollment ID</th>
                    <th>Course</th>
                    <th>Employee ID</th>
                    <th>Employee Email</th>
                    <th>Enrolled Date</th>
                    <th>Due Date</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {enrollments.length === 0 ? (
                    <tr>
                      <td colSpan="7" className="training-empty-cell">
                        {employeeId
                          ? 'No course enrollments found for this employee.'
                          : 'Select or enter an Employee ID to view enrollments.'}
                      </td>
                    </tr>
                  ) : (
                    enrollments.map((en) => {
                      const course = courseMap[en.courseId];
                      return (
                        <tr key={en.enrollmentId}>
                          <td>#{en.enrollmentId}</td>
                          <td>
                            <strong>{course ? course.courseName : `Course #${en.courseId}`}</strong>
                          </td>
                          <td>#{en.employeeId}</td>
                          <td>{en.employeeEmail || '—'}</td>
                          <td>{en.enrolledAt || '—'}</td>
                          <td>{en.dueDate || '—'}</td>
                          <td>
                            <span className={`badge badge-lms-${en.status}`}>{en.status}</span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {showAssignModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2>Assign Training Course</h2>
              <button type="button" className="close-btn" onClick={() => setShowAssignModal(false)}>
                &times;
              </button>
            </div>
            <form onSubmit={handleAssignSubmit}>
              <div className="form-group">
                <label>Course *</label>
                <select
                  required
                  value={assignForm.courseId}
                  onChange={(e) => setAssignForm({ ...assignForm, courseId: e.target.value })}
                >
                  <option value="">Select Course…</option>
                  {courses.map((c) => (
                    <option key={c.courseId} value={String(c.courseId)}>
                      {c.courseName}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Employee ID *</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={assignForm.employeeId}
                  onChange={(e) => setAssignForm({ ...assignForm, employeeId: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Employee Email</label>
                <input
                  type="email"
                  value={assignForm.employeeEmail}
                  onChange={(e) => setAssignForm({ ...assignForm, employeeEmail: e.target.value })}
                  placeholder="employee@company.com"
                />
              </div>
              <div className="modal-two-col">
                <div className="form-group">
                  <label>Due Date</label>
                  <input
                    type="date"
                    value={assignForm.dueDate}
                    onChange={(e) => setAssignForm({ ...assignForm, dueDate: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Status *</label>
                  <select
                    value={assignForm.status}
                    onChange={(e) => setAssignForm({ ...assignForm, status: e.target.value })}
                  >
                    <option value="ASSIGNED">ASSIGNED</option>
                    <option value="IN_PROGRESS">IN_PROGRESS</option>
                    <option value="COMPLETED">COMPLETED</option>
                    <option value="OVERDUE">OVERDUE</option>
                  </select>
                </div>
              </div>
              <div className="form-actions">
                <button type="button" className="btn-secondary" onClick={() => setShowAssignModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary-action">
                  Assign Course
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default TrainingPage;
