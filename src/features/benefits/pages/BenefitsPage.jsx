import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import benefitService from '../services/benefitService';
import useEmployeeDirectoryLookup from '../../../hooks/useEmployeeDirectoryLookup';
import EmployeeLookupBar from '../../../components/common/EmployeeLookupBar/EmployeeLookupBar';
import { REGISTRATION_ROUTES } from '../../registration/config/moduleRegistrationConfig';
import { useNotification } from '../../../context/NotificationContext';
import './BenefitsPage.css';

const PLAN_TYPES = [
  'ALL',
  'HEALTH_INSURANCE',
  'LIFE_INSURANCE',
  'RETIREMENT_PF',
  'GRATUITY',
  'FLEXIBLE_ALLOWANCE',
];
const BENEFIT_STATUSES = ['ALL', 'ACTIVE', 'PENDING', 'CANCELLED'];

const extractList = (res) => {
  const output = res?.data?.responseOutput ?? res?.data ?? [];
  return Array.isArray(output) ? output : [];
};

function BenefitsPage() {
  const { showErrorPopup } = useNotification();
  const navigate = useNavigate();
  const { employees } = useEmployeeDirectoryLookup();

  const [employeeId, setEmployeeId] = useState('');
  const [benefits, setBenefits] = useState([]);
  const [loading, setLoading] = useState(false);

  const [planTypeFilter, setPlanTypeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  const loadBenefits = useCallback(
    async (empId) => {
      if (!empId) return;
      setLoading(true);
      try {
        const res = await benefitService.findByEmployeeId(empId);
        setBenefits(extractList(res));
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
      loadBenefits(firstId);
    }
  }, [employees, employeeId, loadBenefits]);

  const filteredBenefits = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return benefits.filter((b) => {
      if (planTypeFilter !== 'ALL' && b.planType !== planTypeFilter) return false;
      if (statusFilter !== 'ALL' && b.status !== statusFilter) return false;
      if (!q) return true;
      return (
        b.planName?.toLowerCase().includes(q) ||
        b.planType?.toLowerCase().includes(q) ||
        b.employeeEmail?.toLowerCase().includes(q) ||
        String(b.enrollmentId).includes(q)
      );
    });
  }, [benefits, planTypeFilter, statusFilter, searchTerm]);

  return (
    <div className="benefits-page">
      <div className="benefits-header">
        <div>
          <h1>Employee Benefits & Perks</h1>
          <p className="benefits-subtitle">View and manage insurance, retirement, gratuity, and allowance enrollments.</p>
        </div>
        <button
          className="btn-primary-action"
          onClick={() => navigate(REGISTRATION_ROUTES.benefit)}
        >
          + Enroll Employee Benefit
        </button>
      </div>

      <div className="benefits-toolbar">
        <EmployeeLookupBar
          employeeId={employeeId}
          onEmployeeIdChange={setEmployeeId}
          onSearch={loadBenefits}
          employees={employees}
          loading={loading}
          buttonLabel="Load Benefits"
        />

        <div className="benefits-filters">
          <input
            type="text"
            className="org-search-input"
            placeholder="Search plan name or email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <select
            className="benefits-select"
            value={planTypeFilter}
            onChange={(e) => setPlanTypeFilter(e.target.value)}
            aria-label="Filter by plan type"
          >
            {PLAN_TYPES.map((pt) => (
              <option key={pt} value={pt}>
                Plan: {pt.replace(/_/g, ' ')}
              </option>
            ))}
          </select>
          <select
            className="benefits-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
          >
            {BENEFIT_STATUSES.map((st) => (
              <option key={st} value={st}>
                Status: {st}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <p className="benefits-loading">Loading employee benefits…</p>
      ) : (
        <div className="data-table-container">
          <table className="custom-table">
            <thead>
              <tr>
                <th>Enrollment ID</th>
                <th>Employee ID</th>
                <th>Employee Email</th>
                <th>Plan Type</th>
                <th>Plan Name</th>
                <th>Effective Date</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredBenefits.length === 0 ? (
                <tr>
                  <td colSpan="7" className="benefits-empty-cell">
                    {employeeId
                      ? 'No benefit enrollments found for this employee.'
                      : 'Select or enter an Employee ID to view benefit enrollments.'}
                  </td>
                </tr>
              ) : (
                filteredBenefits.map((b) => (
                  <tr key={b.enrollmentId}>
                    <td>#{b.enrollmentId}</td>
                    <td>#{b.employeeId}</td>
                    <td>{b.employeeEmail || '—'}</td>
                    <td>
                      <span className="badge badge-info">{b.planType?.replace(/_/g, ' ')}</span>
                    </td>
                    <td><strong>{b.planName}</strong></td>
                    <td>{b.effectiveDate || '—'}</td>
                    <td>
                      <span className={`badge badge-benefit-${b.status}`}>{b.status}</span>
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

export default BenefitsPage;
