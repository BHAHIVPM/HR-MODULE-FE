import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import expenseService from '../services/expenseService';
import useEmployeeDirectoryLookup from '../../../hooks/useEmployeeDirectoryLookup';
import EmployeeLookupBar from '../../../components/common/EmployeeLookupBar/EmployeeLookupBar';
import { REGISTRATION_ROUTES } from '../../registration/config/moduleRegistrationConfig';
import { useNotification } from '../../../context/NotificationContext';
import './ExpenseManagementPage.css';

const CLAIM_STATUSES = ['ALL', 'PENDING', 'APPROVED', 'REJECTED', 'REIMBURSED'];
const EXPENSE_TYPES = ['ALL', 'TRAVEL', 'MEAL', 'EQUIPMENT', 'TRANSPORT', 'OTHER'];

const extractList = (res) => {
  const output = res?.data?.responseOutput ?? res?.data ?? [];
  return Array.isArray(output) ? output : [];
};

function ExpenseManagementPage() {
  const { showSuccess, showErrorPopup } = useNotification();
  const navigate = useNavigate();
  const { employees } = useEmployeeDirectoryLookup();

  const [employeeId, setEmployeeId] = useState('');
  const [claimIdLookup, setClaimIdLookup] = useState('');
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(false);

  const [statusFilter, setStatusFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  const loadClaimsByEmployee = useCallback(
    async (empId) => {
      if (!empId) return;
      setLoading(true);
      try {
        const res = await expenseService.findByEmployeeId(empId);
        setClaims(extractList(res));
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
      loadClaimsByEmployee(firstId);
    }
  }, [employees, employeeId, loadClaimsByEmployee]);

  const handleLookupClaimById = async (e) => {
    e.preventDefault();
    if (!claimIdLookup.trim()) return;
    setLoading(true);
    try {
      const res = await expenseService.findById(claimIdLookup.trim());
      const item = res?.data?.responseOutput ?? res?.data ?? null;
      setClaims(item ? (Array.isArray(item) ? item : [item]) : []);
    } catch (err) {
      showErrorPopup(err);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (claimId, nextStatus) => {
    try {
      const res = await expenseService.updateStatus(claimId, nextStatus);
      showSuccess(
        res?.data?.message || `Claim #${claimId} marked ${nextStatus}.`,
        res?.data?.header || 'Success'
      );
      setClaims((prev) =>
        prev.map((c) => (c.claimId === claimId ? { ...c, status: nextStatus } : c))
      );
    } catch (err) {
      showErrorPopup(err);
    }
  };

  const filteredClaims = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return claims.filter((c) => {
      if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
      if (typeFilter !== 'ALL' && c.expenseType !== typeFilter) return false;
      if (!q) return true;
      return (
        c.description?.toLowerCase().includes(q) ||
        c.managerEmail?.toLowerCase().includes(q) ||
        c.expenseType?.toLowerCase().includes(q) ||
        String(c.claimId).includes(q)
      );
    });
  }, [claims, statusFilter, typeFilter, searchTerm]);

  const summary = useMemo(() => {
    const totalAmount = filteredClaims.reduce((sum, c) => sum + Number(c.amount || 0), 0);
    const pendingCount = filteredClaims.filter((c) => c.status === 'PENDING').length;
    return {
      count: filteredClaims.length,
      pendingCount,
      totalAmount: totalAmount.toFixed(2),
    };
  }, [filteredClaims]);

  return (
    <div className="expense-page">
      <div className="expense-header">
        <div>
          <h1>Expense Claims & Reimbursements</h1>
          <p className="expense-subtitle">Review employee expense claims, verify receipts, and update payout status.</p>
        </div>
        <button
          className="btn-primary-action"
          onClick={() => navigate(REGISTRATION_ROUTES['expense-claim'])}
        >
          + Submit Expense Claim
        </button>
      </div>

      <div className="expense-summary-grid">
        <div className="expense-stat-card">
          <span className="expense-stat-label">Claims Shown</span>
          <strong className="expense-stat-value">{summary.count}</strong>
        </div>
        <div className="expense-stat-card">
          <span className="expense-stat-label">Pending Review</span>
          <strong className="expense-stat-value">{summary.pendingCount}</strong>
        </div>
        <div className="expense-stat-card">
          <span className="expense-stat-label">Total Claimed</span>
          <strong className="expense-stat-value">{summary.totalAmount}</strong>
        </div>
      </div>

      <div className="expense-toolbar">
        <div className="expense-toolbar-row">
          <EmployeeLookupBar
            employeeId={employeeId}
            onEmployeeIdChange={setEmployeeId}
            onSearch={loadClaimsByEmployee}
            employees={employees}
            loading={loading}
            buttonLabel="Load Claims"
          />

          <form className="inline-lookup-form" onSubmit={handleLookupClaimById}>
            <input
              type="number"
              min="1"
              className="expense-number-input"
              placeholder="Claim ID"
              value={claimIdLookup}
              onChange={(e) => setClaimIdLookup(e.target.value)}
            />
            <button type="submit" className="btn-secondary">
              Find Claim
            </button>
          </form>
        </div>

        <div className="expense-toolbar-row">
          <input
            type="text"
            className="org-search-input"
            placeholder="Search description, manager email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <select
            className="expense-select"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            aria-label="Filter by expense type"
          >
            {EXPENSE_TYPES.map((t) => (
              <option key={t} value={t}>
                Type: {t}
              </option>
            ))}
          </select>
          <select
            className="expense-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
          >
            {CLAIM_STATUSES.map((s) => (
              <option key={s} value={s}>
                Status: {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <p className="expense-loading">Loading expense claims…</p>
      ) : (
        <div className="data-table-container">
          <table className="custom-table">
            <thead>
              <tr>
                <th>Claim ID</th>
                <th>Employee ID</th>
                <th>Type</th>
                <th>Amount</th>
                <th>Description</th>
                <th>Receipt</th>
                <th>Manager Email</th>
                <th>Submitted</th>
                <th>Status</th>
                <th>Update Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredClaims.length === 0 ? (
                <tr>
                  <td colSpan="10" className="expense-empty-cell">
                    {employeeId || claimIdLookup
                      ? 'No expense claims found for the selected criteria.'
                      : 'Enter an Employee ID or Claim ID to view expense claims.'}
                  </td>
                </tr>
              ) : (
                filteredClaims.map((claim) => (
                  <tr key={claim.claimId}>
                    <td>#{claim.claimId}</td>
                    <td>#{claim.employeeId}</td>
                    <td>
                      <span className="badge badge-info">{claim.expenseType}</span>
                    </td>
                    <td>
                      <strong>
                        {claim.currency || 'USD'} {Number(claim.amount || 0).toFixed(2)}
                      </strong>
                    </td>
                    <td>{claim.description || '—'}</td>
                    <td>
                      {claim.receiptUrl ? (
                        <a href={claim.receiptUrl} target="_blank" rel="noreferrer" className="table-link">
                          Receipt
                        </a>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td>{claim.managerEmail || '—'}</td>
                    <td>{claim.submittedAt || '—'}</td>
                    <td>
                      <span className={`badge badge-claim-${claim.status}`}>{claim.status}</span>
                    </td>
                    <td>
                      <select
                        className="expense-select"
                        value={claim.status}
                        onChange={(e) => handleStatusChange(claim.claimId, e.target.value)}
                        aria-label={`Update status for claim ${claim.claimId}`}
                      >
                        <option value="PENDING">PENDING</option>
                        <option value="APPROVED">APPROVED</option>
                        <option value="REJECTED">REJECTED</option>
                        <option value="REIMBURSED">REIMBURSED</option>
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

export default ExpenseManagementPage;
