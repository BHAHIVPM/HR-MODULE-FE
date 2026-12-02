import { useState, useEffect } from 'react';
import employeeService from '../features/employee/services/employeeService';

/**
 * Loads the employee directory silently (suppressing global error modals when
 * the current role does not have access to /employee/all) so employee-scoped
 * screens can offer a quick employee selector alongside manual ID entry.
 */
export default function useEmployeeDirectoryLookup() {
  const [employees, setEmployees] = useState([]);
  const [loadingEmployees, setLoadingEmployees] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoadingEmployees(true);
    employeeService
      .findAll({ _suppressGenericError: true })
      .then((res) => {
        if (cancelled) return;
        const list = res?.data?.responseOutput ?? res?.data ?? [];
        setEmployees(Array.isArray(list) ? list : []);
      })
      .catch(() => {
        if (!cancelled) setEmployees([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingEmployees(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return { employees, loadingEmployees };
}
