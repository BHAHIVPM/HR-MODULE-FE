import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { NotificationProvider } from '../../context/NotificationContext';
import { MODULE_REGISTRATIONS, REGISTRATION_ROUTES, resolveAddPath } from '../registration/config/moduleRegistrationConfig';
import ExpenseManagementPage from './pages/ExpenseManagementPage';
import employeeService from '../employee/services/employeeService';
import expenseService from './services/expenseService';

jest.mock('../employee/services/employeeService', () => ({
  __esModule: true,
  default: { findAll: jest.fn() },
}));

jest.mock('./services/expenseService', () => ({
  __esModule: true,
  default: { submit: jest.fn(), findById: jest.fn(), findByEmployeeId: jest.fn(), updateStatus: jest.fn() },
}));

test('registers and renders Expense Claims module', async () => {
  expect(MODULE_REGISTRATIONS['expense-claim']).toBeDefined();
  expect(REGISTRATION_ROUTES['expense-claim']).toBe('/registrations/expense-claim');
  expect(resolveAddPath('/expenses')).toBe('/registrations/expense-claim');

  employeeService.findAll.mockResolvedValue({ data: { responseOutput: [{ employeeId: 1, firstName: 'Jane', lastName: 'Doe' }] } });
  expenseService.findByEmployeeId.mockResolvedValue({
    data: {
      statusCode: 200,
      responseOutput: [{ claimId: 5, employeeId: 1, expenseType: 'TRAVEL', amount: 120.5, currency: 'USD', status: 'PENDING' }],
    },
  });

  render(
    <MemoryRouter>
      <NotificationProvider>
        <ExpenseManagementPage />
      </NotificationProvider>
    </MemoryRouter>
  );

  expect(screen.getByText(/Expense Claims & Reimbursements/i)).toBeInTheDocument();
  await waitFor(() => expect(screen.getByText(/USD 120.50/i)).toBeInTheDocument());
});
