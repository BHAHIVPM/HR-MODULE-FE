import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import exitService from '../services/exitService';
import useEmployeeDirectoryLookup from '../../../hooks/useEmployeeDirectoryLookup';
import EmployeeLookupBar from '../../../components/common/EmployeeLookupBar/EmployeeLookupBar';
import { REGISTRATION_ROUTES } from '../../registration/config/moduleRegistrationConfig';
import { useNotification } from '../../../context/NotificationContext';
import './ExitManagementPage.css';

const EXIT_STEPS = [
  { key: 'SUBMITTED', label: 'Resignation Submitted' },
  { key: 'CLEARANCE_IN_PROGRESS', label: 'Clearance In Progress' },
  { key: 'SETTLEMENT_PENDING', label: 'Settlement Pending' },
  { key: 'COMPLETED', label: 'Offboarding Completed' },
];

function ExitManagementPage() {
  const { showErrorPopup } = useNotification();
  const navigate = useNavigate();
  const { employees } = useEmployeeDirectoryLookup();

  const [employeeId, setEmployeeId] = useState('');
  const [exitRecord, setExitRecord] = useState(null);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  const loadExitRecord = useCallback(
    async (empId) => {
      if (!empId) return;
      setLoading(true);
      setHasSearched(true);
      try {
        const res = await exitService.findByEmployeeId(empId);
        const output = res?.data?.responseOutput ?? res?.data ?? null;
        if (Array.isArray(output)) {
          setExitRecord(output[0] || null);
        } else {
          setExitRecord(output && typeof output === 'object' ? output : null);
        }
      } catch (err) {
        setExitRecord(null);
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
      loadExitRecord(firstId);
    }
  }, [employees, employeeId, loadExitRecord]);

  const activeStepIndex = EXIT_STEPS.findIndex((s) => s.key === exitRecord?.status);

  return (
    <div className="exit-page">
      <div className="exit-header">
        <div>
          <h1>Exit & Offboarding</h1>
          <p className="exit-subtitle">Track employee resignations, clearance status, and final settlement progress.</p>
        </div>
        <button
          className="btn-primary-action"
          onClick={() => navigate(REGISTRATION_ROUTES['exit-record'])}
        >
          + Submit Resignation
        </button>
      </div>

      <div className="exit-toolbar">
        <EmployeeLookupBar
          employeeId={employeeId}
          onEmployeeIdChange={setEmployeeId}
          onSearch={loadExitRecord}
          employees={employees}
          loading={loading}
          buttonLabel="Check Exit Record"
        />
      </div>

      {loading ? (
        <p className="exit-loading">Loading exit record…</p>
      ) : exitRecord ? (
        <div className="exit-record-card">
          <div className="exit-card-top">
            <div>
              <span className="exit-card-id">Exit Record #{exitRecord.exitId}</span>
              <h2>Employee #{exitRecord.employeeId}</h2>
              {exitRecord.employeeEmail && <p className="exit-email">{exitRecord.employeeEmail}</p>}
            </div>
            <span className={`badge badge-exit-${exitRecord.status}`}>
              {exitRecord.status?.replace(/_/g, ' ')}
            </span>
          </div>

          <div className="exit-stepper" aria-label="Offboarding progress">
            {EXIT_STEPS.map((step, idx) => {
              const isCompleted = activeStepIndex >= idx;
              const isCurrent = activeStepIndex === idx;
              return (
                <div
                  key={step.key}
                  className={`exit-step ${isCompleted ? 'completed' : ''} ${isCurrent ? 'current' : ''}`}
                >
                  <div className="exit-step-dot">{idx + 1}</div>
                  <span className="exit-step-label">{step.label}</span>
                </div>
              );
            })}
          </div>

          <div className="exit-details-grid">
            <div className="exit-detail-item">
              <span className="exit-detail-label">Resignation Date</span>
              <strong>{exitRecord.resignationDate || '—'}</strong>
            </div>
            <div className="exit-detail-item">
              <span className="exit-detail-label">Last Working Day</span>
              <strong>{exitRecord.lastWorkingDay || '—'}</strong>
            </div>
            <div className="exit-detail-item">
              <span className="exit-detail-label">Clearance Department</span>
              <strong>{exitRecord.clearanceDepartment || 'ALL'}</strong>
            </div>
            <div className="exit-detail-item exit-detail-wide">
              <span className="exit-detail-label">Reason for Resignation</span>
              <p>{exitRecord.reason || 'No reason provided.'}</p>
            </div>
          </div>
        </div>
      ) : (
        <div className="exit-empty-card">
          {hasSearched
            ? `No exit record found for Employee #${employeeId}.`
            : 'Select or enter an Employee ID to inspect offboarding status, or submit a new resignation.'}
        </div>
      )}
    </div>
  );
}

export default ExitManagementPage;
