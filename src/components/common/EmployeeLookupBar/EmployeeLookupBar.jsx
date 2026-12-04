import React from 'react';
import './EmployeeLookupBar.css';

/**
 * Shared toolbar control for endpoints that query records by employeeId.
 * Supports both picking from the loaded employee directory and entering an
 * employeeId directly.
 */
function EmployeeLookupBar({
  employeeId,
  onEmployeeIdChange,
  onSearch,
  employees = [],
  loading = false,
  placeholder = 'Employee ID',
  buttonLabel = 'Load Records',
}) {
  const handleSubmit = (e) => {
    e.preventDefault();
    if (employeeId !== '' && employeeId !== null && employeeId !== undefined) {
      onSearch(String(employeeId).trim());
    }
  };

  return (
    <form className="emp-lookup-bar" onSubmit={handleSubmit}>
      {employees.length > 0 && (
        <select
          className="emp-lookup-select"
          value={employees.some((emp) => String(emp.employeeId) === String(employeeId)) ? String(employeeId) : ''}
          onChange={(e) => {
            const val = e.target.value;
            onEmployeeIdChange(val);
            if (val) onSearch(val);
          }}
          aria-label="Select employee"
        >
          <option value="">Select Employee…</option>
          {employees.map((emp) => (
            <option key={emp.employeeId} value={String(emp.employeeId)}>
              #{emp.employeeId} — {[emp.firstName, emp.lastName].filter(Boolean).join(' ') || emp.email || emp.employeeCode}
            </option>
          ))}
        </select>
      )}
      <input
        type="number"
        min="1"
        className="emp-lookup-input"
        placeholder={placeholder}
        value={employeeId}
        onChange={(e) => onEmployeeIdChange(e.target.value)}
        aria-label={placeholder}
      />
      <button
        type="submit"
        className="btn-secondary emp-lookup-btn"
        disabled={loading || !String(employeeId || '').trim()}
      >
        {loading ? 'Loading…' : buttonLabel}
      </button>
    </form>
  );
}

export default EmployeeLookupBar;
