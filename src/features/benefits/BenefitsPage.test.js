import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { NotificationProvider } from '../../context/NotificationContext';
import { MODULE_REGISTRATIONS, REGISTRATION_ROUTES, resolveAddPath } from '../registration/config/moduleRegistrationConfig';
import BenefitsPage from './pages/BenefitsPage';
import employeeService from '../employee/services/employeeService';
import benefitService from './services/benefitService';

jest.mock('../employee/services/employeeService', () => ({
  __esModule: true,
  default: { findAll: jest.fn() },
}));

jest.mock('./services/benefitService', () => ({
  __esModule: true,
  default: { enroll: jest.fn(), findByEmployeeId: jest.fn() },
}));

test('registers and renders Employee Benefits module', async () => {
  expect(MODULE_REGISTRATIONS.benefit).toBeDefined();
  expect(REGISTRATION_ROUTES.benefit).toBe('/registrations/benefit');
  expect(resolveAddPath('/benefits')).toBe('/registrations/benefit');

  employeeService.findAll.mockResolvedValue({ data: { responseOutput: [{ employeeId: 2, firstName: 'Sam', lastName: 'Lee' }] } });
  benefitService.findByEmployeeId.mockResolvedValue({
    data: { statusCode: 200, responseOutput: [{ enrollmentId: 8, employeeId: 2, planType: 'HEALTH_INSURANCE', planName: 'Gold Cover', status: 'ACTIVE' }] },
  });

  render(
    <MemoryRouter>
      <NotificationProvider>
        <BenefitsPage />
      </NotificationProvider>
    </MemoryRouter>
  );

  expect(screen.getByText(/Employee Benefits & Perks/i)).toBeInTheDocument();
  await waitFor(() => expect(screen.getByText('Gold Cover')).toBeInTheDocument());
});
