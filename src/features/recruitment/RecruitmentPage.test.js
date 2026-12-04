import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { NotificationProvider } from '../../context/NotificationContext';
import { MODULE_REGISTRATIONS, REGISTRATION_ROUTES, resolveAddPath } from '../registration/config/moduleRegistrationConfig';
import RecruitmentPage from './pages/RecruitmentPage';
import jobRequisitionService from './services/jobRequisitionService';

jest.mock('./services/jobRequisitionService', () => ({
  __esModule: true,
  default: { findAll: jest.fn(), findByStatus: jest.fn(), save: jest.fn(), update: jest.fn(), delete: jest.fn() },
}));

jest.mock('./services/candidateService', () => ({
  __esModule: true,
  default: { findByJobId: jest.fn(), findById: jest.fn(), save: jest.fn(), updateStage: jest.fn() },
}));

test('registers and renders Recruitment module', async () => {
  expect(MODULE_REGISTRATIONS['job-requisition']).toBeDefined();
  expect(MODULE_REGISTRATIONS.candidate).toBeDefined();
  expect(REGISTRATION_ROUTES['job-requisition']).toBe('/registrations/job-requisition');
  expect(resolveAddPath('/recruitment')).toBe('/registrations/job-requisition');

  jobRequisitionService.findAll.mockResolvedValue({
    data: {
      statusCode: 200,
      responseOutput: [
        { jobId: 10, jobTitle: 'Backend Engineer', department: 'Engineering', status: 'OPEN', createdBy: 'hr@company.com', createdAt: '2026-11-20' },
      ],
    },
  });

  render(
    <MemoryRouter>
      <NotificationProvider>
        <RecruitmentPage />
      </NotificationProvider>
    </MemoryRouter>
  );

  expect(screen.getByText(/Recruitment & Talent Pipeline/i)).toBeInTheDocument();
  await waitFor(() => expect(screen.getByText('Backend Engineer')).toBeInTheDocument());
});
