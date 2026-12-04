import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { NotificationProvider } from '../../context/NotificationContext';
import { MODULE_REGISTRATIONS, REGISTRATION_ROUTES, resolveAddPath } from '../registration/config/moduleRegistrationConfig';
import AnnouncementsPage from './pages/AnnouncementsPage';
import announcementService from './services/announcementService';

jest.mock('./services/announcementService', () => ({
  __esModule: true,
  default: { findAll: jest.fn(), broadcast: jest.fn() },
}));

test('registers and renders Culture & Announcements module', async () => {
  expect(MODULE_REGISTRATIONS.announcement).toBeDefined();
  expect(REGISTRATION_ROUTES.announcement).toBe('/registrations/announcement');
  expect(resolveAddPath('/announcements')).toBe('/registrations/announcement');

  announcementService.findAll.mockResolvedValue({
    data: {
      statusCode: 200,
      responseOutput: [
        { announcementId: 1, title: 'Annual Town Hall', content: 'Join us Friday.', targetDepartment: 'ALL', messageType: 'EVENT_CELEBRATION', authorEmail: 'hr@company.com', broadcastDate: '2026-11-25' },
      ],
    },
  });

  render(
    <MemoryRouter>
      <NotificationProvider>
        <AnnouncementsPage />
      </NotificationProvider>
    </MemoryRouter>
  );

  expect(screen.getByText(/Culture & Company Announcements/i)).toBeInTheDocument();
  await waitFor(() => expect(screen.getByText('Annual Town Hall')).toBeInTheDocument());
});
