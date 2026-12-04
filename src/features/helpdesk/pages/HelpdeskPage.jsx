import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import helpdeskService from '../services/helpdeskService';
import useEmployeeDirectoryLookup from '../../../hooks/useEmployeeDirectoryLookup';
import EmployeeLookupBar from '../../../components/common/EmployeeLookupBar/EmployeeLookupBar';
import { REGISTRATION_ROUTES } from '../../registration/config/moduleRegistrationConfig';
import { useNotification } from '../../../context/NotificationContext';
import './HelpdeskPage.css';

const CATEGORIES = ['ALL', 'PAYROLL', 'IT_SUPPORT', 'HR_POLICY', 'FACILITIES', 'GENERAL'];
const PRIORITIES = ['ALL', 'LOW', 'MEDIUM', 'HIGH', 'URGENT'];
const STATUSES = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'];

const extractList = (res) => {
  const output = res?.data?.responseOutput ?? res?.data ?? [];
  return Array.isArray(output) ? output : [];
};

function HelpdeskPage() {
  const { showSuccess, showErrorPopup } = useNotification();
  const navigate = useNavigate();
  const { employees } = useEmployeeDirectoryLookup();

  const [employeeId, setEmployeeId] = useState('');
  const [ticketIdLookup, setTicketIdLookup] = useState('');
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(false);

  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  const loadTicketsByEmployee = useCallback(
    async (empId) => {
      if (!empId) return;
      setLoading(true);
      try {
        const res = await helpdeskService.findByEmployeeId(empId);
        setTickets(extractList(res));
      } catch (err) {
        showErrorPopup(err);
      } finally {
        setLoading(false);
      }
    },
    [showErrorPopup]
  );

  useEffect(() => {
    if (!employeeId && employees.length > 0 && employees[0]?.employeeId) {
      const firstId = String(employees[0].employeeId);
      setEmployeeId(firstId);
      loadTicketsByEmployee(firstId);
    }
  }, [employees, employeeId, loadTicketsByEmployee]);

  const handleLookupByTicketId = async (e) => {
    e.preventDefault();
    if (!ticketIdLookup.trim()) return;
    setLoading(true);
    try {
      const res = await helpdeskService.findById(ticketIdLookup.trim());
      const item = res?.data?.responseOutput ?? res?.data ?? null;
      setTickets(item ? (Array.isArray(item) ? item : [item]) : []);
    } catch (err) {
      showErrorPopup(err);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (ticketId, nextStatus) => {
    try {
      const res = await helpdeskService.updateStatus(ticketId, nextStatus);
      showSuccess(
        res?.data?.message || `Ticket #${ticketId} updated to ${nextStatus}.`,
        res?.data?.header || 'Success'
      );
      setTickets((prev) =>
        prev.map((t) => (t.ticketId === ticketId ? { ...t, status: nextStatus } : t))
      );
    } catch (err) {
      showErrorPopup(err);
    }
  };

  const filteredTickets = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return tickets.filter((t) => {
      if (categoryFilter !== 'ALL' && t.category !== categoryFilter) return false;
      if (priorityFilter !== 'ALL' && t.priority !== priorityFilter) return false;
      if (statusFilter !== 'ALL' && t.status !== statusFilter) return false;
      if (!q) return true;
      return (
        t.subject?.toLowerCase().includes(q) ||
        t.description?.toLowerCase().includes(q) ||
        t.creatorEmail?.toLowerCase().includes(q) ||
        String(t.ticketId).includes(q)
      );
    });
  }, [tickets, categoryFilter, priorityFilter, statusFilter, searchTerm]);

  return (
    <div className="helpdesk-page">
      <div className="helpdesk-header">
        <div>
          <h1>HR Helpdesk & Support</h1>
          <p className="helpdesk-subtitle">Track employee support tickets across Payroll, IT, Facilities, and HR Policy.</p>
        </div>
        <button
          className="btn-primary-action"
          onClick={() => navigate(REGISTRATION_ROUTES['helpdesk-ticket'])}
        >
          + Raise Support Ticket
        </button>
      </div>

      <div className="helpdesk-toolbar">
        <div className="helpdesk-toolbar-row">
          <EmployeeLookupBar
            employeeId={employeeId}
            onEmployeeIdChange={setEmployeeId}
            onSearch={loadTicketsByEmployee}
            employees={employees}
            loading={loading}
            buttonLabel="Load Tickets"
          />

          <form className="inline-lookup-form" onSubmit={handleLookupByTicketId}>
            <input
              type="number"
              min="1"
              className="helpdesk-number-input"
              placeholder="Ticket ID"
              value={ticketIdLookup}
              onChange={(e) => setTicketIdLookup(e.target.value)}
            />
            <button type="submit" className="btn-secondary">
              Find Ticket
            </button>
          </form>
        </div>

        <div className="helpdesk-toolbar-row">
          <input
            type="text"
            className="org-search-input"
            placeholder="Search subject, description, email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <div className="helpdesk-filter-group">
            <select
              className="helpdesk-select"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by category"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  Category: {cat.replace(/_/g, ' ')}
                </option>
              ))}
            </select>
            <select
              className="helpdesk-select"
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              aria-label="Filter by priority"
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  Priority: {p}
                </option>
              ))}
            </select>
            <select
              className="helpdesk-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by status"
            >
              <option value="ALL">Status: ALL</option>
              {STATUSES.map((st) => (
                <option key={st} value={st}>
                  Status: {st.replace(/_/g, ' ')}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {loading ? (
        <p className="helpdesk-loading">Loading support tickets…</p>
      ) : (
        <div className="data-table-container">
          <table className="custom-table">
            <thead>
              <tr>
                <th>Ticket ID</th>
                <th>Employee ID</th>
                <th>Category</th>
                <th>Subject & Details</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Created</th>
                <th>Update Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredTickets.length === 0 ? (
                <tr>
                  <td colSpan="8" className="helpdesk-empty-cell">
                    {employeeId || ticketIdLookup
                      ? 'No support tickets match the selected filters.'
                      : 'Enter an Employee ID or Ticket ID to view support tickets.'}
                  </td>
                </tr>
              ) : (
                filteredTickets.map((t) => (
                  <tr key={t.ticketId}>
                    <td>#{t.ticketId}</td>
                    <td>
                      <div>#{t.employeeId}</div>
                      {t.creatorEmail && <div className="cell-subtext">{t.creatorEmail}</div>}
                    </td>
                    <td>
                      <span className="badge badge-info">{t.category?.replace(/_/g, ' ')}</span>
                    </td>
                    <td>
                      <strong>{t.subject}</strong>
                      {t.description && <div className="cell-subtext">{t.description}</div>}
                    </td>
                    <td>
                      <span className={`badge badge-priority-${t.priority}`}>{t.priority}</span>
                    </td>
                    <td>
                      <span className={`badge badge-ticket-${t.status}`}>
                        {t.status?.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td>{t.createdAt || '—'}</td>
                    <td>
                      <select
                        className="helpdesk-select"
                        value={t.status}
                        onChange={(e) => handleStatusChange(t.ticketId, e.target.value)}
                        aria-label={`Update status for ticket ${t.ticketId}`}
                      >
                        {STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default HelpdeskPage;
