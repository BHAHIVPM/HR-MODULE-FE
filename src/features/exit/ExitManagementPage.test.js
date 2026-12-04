import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { NotificationProvider } from '../../context/NotificationContext';
import { MODULE_REGISTRATIONS, REGISTRATION_ROUTES, resolveAddPath } from '../registration/config/moduleRegistrationConfig';
import ExitManagementPage from './pages/ExitManagementPage';
import employeeService from '../employee/services/employeeService';
import exitService from './services/exitService';

jest.mock('../employee/services/employeeService', () => ({
  __esModule: true,
  default: { findAll: jest.fn() },
}));

jest.mock('./services/exitService', () => ({
  __esModule: true,
  default: { submitResignation: jest.fn(), findByEmployeeId: jest.fn() },
}));

test('registers and renders Exit Management module', async () => {
  expect(MODULE_REGISTRATIONS['exit-record']).toBeDefined();
  expect(REGISTRATION_ROUTES['exit-record']).toBe('/registrations/exit-record');
  expect(resolveAddPath('/exit')).toBe('/registrations/exit-record');

  employeeService.findAll.mockResolvedValue({ data: { responseOutput: [{ employeeId: 4, firstName: 'Pat', lastName: 'Kim' }] } });
  exitService.findByEmployeeId.mockResolvedValue({
    data: { statusCode: 200, responseOutput: { exitId: 12, employeeId: 4, status: 'CLEARANCE_IN_PROGRESS', clearanceDepartment: 'ALL' } },
  });

  render(
    <MemoryRouter>
      <NotificationProvider>
        <ExitManagementPage />
      </NotificationProvider>
    </MemoryRouter>
  );

  expect(screen.getByText(/Exit & Offboarding/i)).toBeInTheDocument();
  await waitFor(() => expect(screen.getByText(/Exit Record #12/i)).toBeInTheDocument());
});
