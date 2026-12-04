import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { NotificationProvider } from '../../context/NotificationContext';
import { MODULE_REGISTRATIONS, REGISTRATION_ROUTES, resolveAddPath } from '../registration/config/moduleRegistrationConfig';
import HelpdeskPage from './pages/HelpdeskPage';
import employeeService from '../employee/services/employeeService';
import helpdeskService from './services/helpdeskService';

jest.mock('../employee/services/employeeService', () => ({
  __esModule: true,
  default: { findAll: jest.fn() },
}));

jest.mock('./services/helpdeskService', () => ({
  __esModule: true,
  default: { createTicket: jest.fn(), findById: jest.fn(), findByEmployeeId: jest.fn(), updateStatus: jest.fn() },
}));

test('registers and renders Helpdesk module', async () => {
  expect(MODULE_REGISTRATIONS['helpdesk-ticket']).toBeDefined();
  expect(REGISTRATION_ROUTES['helpdesk-ticket']).toBe('/registrations/helpdesk-ticket');
  expect(resolveAddPath('/helpdesk')).toBe('/registrations/helpdesk-ticket');

  employeeService.findAll.mockResolvedValue({ data: { responseOutput: [{ employeeId: 7, firstName: 'Ali', lastName: 'Raza' }] } });
  helpdeskService.findByEmployeeId.mockResolvedValue({
    data: { statusCode: 200, responseOutput: [{ ticketId: 99, employeeId: 7, category: 'IT_SUPPORT', subject: 'VPN Access', priority: 'HIGH', status: 'OPEN' }] },
  });

  render(
    <MemoryRouter>
      <NotificationProvider>
        <HelpdeskPage />
      </NotificationProvider>
    </MemoryRouter>
  );

  expect(screen.getByText(/HR Helpdesk & Support/i)).toBeInTheDocument();
  await waitFor(() => expect(screen.getByText('VPN Access')).toBeInTheDocument());
});
