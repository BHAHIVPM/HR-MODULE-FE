import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { NotificationProvider } from '../../context/NotificationContext';
import { MODULE_REGISTRATIONS, REGISTRATION_ROUTES, resolveAddPath } from '../registration/config/moduleRegistrationConfig';
import TrainingPage from './pages/TrainingPage';
import employeeService from '../employee/services/employeeService';
import trainingService from './services/trainingService';

jest.mock('../employee/services/employeeService', () => ({
  __esModule: true,
  default: { findAll: jest.fn() },
}));

jest.mock('./services/trainingService', () => ({
  __esModule: true,
  default: { saveCourse: jest.fn(), findAllCourses: jest.fn(), assignCourse: jest.fn(), findEnrollmentsByEmployee: jest.fn() },
}));

test('registers and renders Training LMS module', async () => {
  expect(MODULE_REGISTRATIONS['training-course']).toBeDefined();
  expect(MODULE_REGISTRATIONS['course-enrollment']).toBeDefined();
  expect(REGISTRATION_ROUTES['training-course']).toBe('/registrations/training-course');
  expect(resolveAddPath('/training')).toBe('/registrations/training-course');

  employeeService.findAll.mockResolvedValue({ data: { responseOutput: [] } });
  trainingService.findAllCourses.mockResolvedValue({
    data: { statusCode: 200, responseOutput: [{ courseId: 3, courseName: 'Security 101', instructor: 'Alex', durationHours: 4 }] },
  });

  render(
    <MemoryRouter>
      <NotificationProvider>
        <TrainingPage />
      </NotificationProvider>
    </MemoryRouter>
  );

  expect(screen.getByText(/Training & Learning \(LMS\)/i)).toBeInTheDocument();
  await waitFor(() => expect(screen.getByText('Security 101')).toBeInTheDocument());
});
