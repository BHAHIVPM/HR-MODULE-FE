import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import announcementService from '../services/announcementService';
import { REGISTRATION_ROUTES } from '../../registration/config/moduleRegistrationConfig';
import { useNotification } from '../../../context/NotificationContext';
import './AnnouncementsPage.css';

const MESSAGE_TYPES = [
  'ALL',
  'GENERAL_NOTICE',
  'POLICY_UPDATE',
  'RECOGNITION',
  'EVENT_CELEBRATION',
];

const extractList = (res) => {
  const output = res?.data?.responseOutput ?? res?.data ?? [];
  return Array.isArray(output) ? output : [];
};

function AnnouncementsPage() {
  const { showErrorPopup } = useNotification();
  const navigate = useNavigate();

  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(false);
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  const loadAnnouncements = useCallback(async () => {
    setLoading(true);
    try {
      const res = await announcementService.findAll();
      setAnnouncements(extractList(res));
    } catch (err) {
      showErrorPopup(err);
    } finally {
      setLoading(false);
    }
  }, [showErrorPopup]);

  useEffect(() => {
    loadAnnouncements();
  }, [loadAnnouncements]);

  const filteredAnnouncements = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return announcements.filter((a) => {
      if (typeFilter !== 'ALL' && a.messageType !== typeFilter) return false;
      if (!q) return true;
      return (
        a.title?.toLowerCase().includes(q) ||
        a.content?.toLowerCase().includes(q) ||
        a.targetDepartment?.toLowerCase().includes(q) ||
        a.authorEmail?.toLowerCase().includes(q)
      );
    });
  }, [announcements, typeFilter, searchTerm]);

  return (
    <div className="culture-page">
      <div className="culture-header">
        <div>
          <h1>Culture & Company Announcements</h1>
          <p className="culture-subtitle">Broadcast company notices, policy updates, recognition, and celebrations.</p>
        </div>
        <button
          className="btn-primary-action"
          onClick={() => navigate(REGISTRATION_ROUTES.announcement)}
        >
          + Broadcast Announcement
        </button>
      </div>

      <div className="culture-toolbar">
        <input
          type="text"
          className="org-search-input"
          placeholder="Search title, department, author..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
        <div className="culture-filter-pills">
          {MESSAGE_TYPES.map((type) => (
            <button
              key={type}
              type="button"
              className={`btn-secondary filter-pill ${typeFilter === type ? 'active' : ''}`}
              onClick={() => setTypeFilter(type)}
            >
              {type.replace(/_/g, ' ')}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <p className="culture-loading">Loading company announcements…</p>
      ) : filteredAnnouncements.length === 0 ? (
        <div className="culture-empty-card">
          No company announcements found.
        </div>
      ) : (
        <div className="culture-feed-grid">
          {filteredAnnouncements.map((item) => (
            <article key={item.announcementId} className="culture-card">
              <div className="culture-card-meta">
                <span className={`badge badge-msg-${item.messageType}`}>
                  {item.messageType?.replace(/_/g, ' ')}
                </span>
                <span className="culture-dept-pill">
                  Target: {item.targetDepartment || 'ALL'}
                </span>
              </div>
              <h2 className="culture-card-title">{item.title}</h2>
              <p className="culture-card-content">{item.content || 'No additional details.'}</p>
              <div className="culture-card-footer">
                <span>{item.authorEmail || 'HR Team'}</span>
                <span>{item.broadcastDate || '—'}</span>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export default AnnouncementsPage;
