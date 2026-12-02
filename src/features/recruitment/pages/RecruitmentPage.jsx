import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import jobRequisitionService from '../services/jobRequisitionService';
import candidateService from '../services/candidateService';
import { REGISTRATION_ROUTES } from '../../registration/config/moduleRegistrationConfig';
import { useNotification } from '../../../context/NotificationContext';
import './RecruitmentPage.css';

const JOB_STATUSES = ['ALL', 'OPEN', 'CLOSED', 'ON_HOLD'];
const CANDIDATE_STAGES = ['APPLIED', 'SHORTLISTED', 'INTERVIEW', 'OFFERED', 'HIRED', 'REJECTED'];

const extractList = (res) => {
  const output = res?.data?.responseOutput ?? res?.data ?? [];
  return Array.isArray(output) ? output : [];
};

function RecruitmentPage() {
  const { showSuccess, showErrorPopup } = useNotification();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState(searchParams.get('tab') || 'jobs');

  // Job Requisitions state
  const [jobs, setJobs] = useState([]);
  const [jobsLoading, setJobsLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [jobSearch, setJobSearch] = useState('');

  // Edit Job Modal state
  const [showJobModal, setShowJobModal] = useState(false);
  const [editingJob, setEditingJob] = useState(null);
  const [jobForm, setJobForm] = useState({
    jobTitle: '',
    department: '',
    description: '',
    requirements: '',
    status: 'OPEN',
    createdBy: '',
  });

  // Candidate Pipeline state
  const [selectedJobId, setSelectedJobId] = useState('');
  const [lookupCandidateId, setLookupCandidateId] = useState('');
  const [candidates, setCandidates] = useState([]);
  const [candidatesLoading, setCandidatesLoading] = useState(false);
  const [candidateSearch, setCandidateSearch] = useState('');

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam === 'jobs' || tabParam === 'candidates') {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  const switchTab = (tab) => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  const loadJobs = useCallback(async () => {
    setJobsLoading(true);
    try {
      const res =
        statusFilter === 'ALL'
          ? await jobRequisitionService.findAll()
          : await jobRequisitionService.findByStatus(statusFilter);
      const list = extractList(res);
      setJobs(list);
      setSelectedJobId((prev) => prev || (list[0]?.jobId ? String(list[0].jobId) : ''));
    } catch (err) {
      showErrorPopup(err);
    } finally {
      setJobsLoading(false);
    }
  }, [statusFilter, showErrorPopup]);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  const loadCandidatesByJob = useCallback(
    async (jobId) => {
      if (!jobId) {
        setCandidates([]);
        return;
      }
      setCandidatesLoading(true);
      try {
        const res = await candidateService.findByJobId(jobId);
        setCandidates(extractList(res));
      } catch (err) {
        showErrorPopup(err);
      } finally {
        setCandidatesLoading(false);
      }
    },
    [showErrorPopup]
  );

  useEffect(() => {
    if (activeTab === 'candidates' && selectedJobId) {
      loadCandidatesByJob(selectedJobId);
    }
  }, [activeTab, selectedJobId, loadCandidatesByJob]);

  const handleCandidateIdLookup = async (e) => {
    e.preventDefault();
    if (!lookupCandidateId.trim()) return;
    setCandidatesLoading(true);
    try {
      const res = await candidateService.findById(lookupCandidateId.trim());
      const item = res?.data?.responseOutput ?? res?.data ?? null;
      setCandidates(item ? (Array.isArray(item) ? item : [item]) : []);
    } catch (err) {
      showErrorPopup(err);
    } finally {
      setCandidatesLoading(false);
    }
  };

  const handleOpenEditJob = (job) => {
    setEditingJob(job);
    setJobForm({
      jobTitle: job.jobTitle || '',
      department: job.department || '',
      description: job.description || '',
      requirements: job.requirements || '',
      status: job.status || 'OPEN',
      createdBy: job.createdBy || '',
    });
    setShowJobModal(true);
  };

  const handleSaveJob = async (e) => {
    e.preventDefault();
    if (!editingJob) return;
    try {
      const res = await jobRequisitionService.update(editingJob.jobId, jobForm);
      showSuccess(res?.data?.message || 'Job requisition updated.', res?.data?.header || 'Success');
      setShowJobModal(false);
      loadJobs();
    } catch (err) {
      showErrorPopup(err);
    }
  };

  const handleDeleteJob = async (jobId, jobTitle) => {
    if (!window.confirm(`Delete job requisition "${jobTitle}" (#${jobId})?`)) return;
    try {
      const res = await jobRequisitionService.delete(jobId);
      showSuccess(res?.data?.message || 'Job requisition deleted.', res?.data?.header || 'Success');
      loadJobs();
    } catch (err) {
      showErrorPopup(err);
    }
  };

  const handleStageChange = async (candidateId, stage) => {
    try {
      const res = await candidateService.updateStage(candidateId, stage);
      showSuccess(res?.data?.message || `Candidate #${candidateId} moved to ${stage}.`, res?.data?.header || 'Success');
      if (selectedJobId) {
        loadCandidatesByJob(selectedJobId);
      } else {
        setCandidates((prev) =>
          prev.map((c) => (c.candidateId === candidateId ? { ...c, stage } : c))
        );
      }
    } catch (err) {
      showErrorPopup(err);
    }
  };

  const handleViewJobCandidates = (jobId) => {
    setSelectedJobId(String(jobId));
    switchTab('candidates');
  };

  const filteredJobs = jobs.filter((j) => {
    const q = jobSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      j.jobTitle?.toLowerCase().includes(q) ||
      j.department?.toLowerCase().includes(q) ||
      j.createdBy?.toLowerCase().includes(q) ||
      String(j.jobId).includes(q)
    );
  });

  const filteredCandidates = candidates.filter((c) => {
    const q = candidateSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      c.fullName?.toLowerCase().includes(q) ||
      c.email?.toLowerCase().includes(q) ||
      c.stage?.toLowerCase().includes(q) ||
      String(c.candidateId).includes(q)
    );
  });

  return (
    <div className="module-page">
      <div className="module-header">
        <div>
          <h1>Recruitment & Talent Pipeline</h1>
          <p className="module-subtitle">Manage open job requisitions and track candidate interview stages.</p>
        </div>
        <div className="module-header-actions">
          {activeTab === 'jobs' ? (
            <button
              className="btn-primary-action"
              onClick={() => navigate(REGISTRATION_ROUTES['job-requisition'])}
            >
              + Create Job Requisition
            </button>
          ) : (
            <button
              className="btn-primary-action"
              onClick={() => navigate(REGISTRATION_ROUTES.candidate)}
            >
              + Add Candidate
            </button>
          )}
        </div>
      </div>

      <div className="module-tabs">
        <button
          type="button"
          className={`module-tab-btn ${activeTab === 'jobs' ? 'active' : ''}`}
          onClick={() => switchTab('jobs')}
        >
          Job Requisitions ({jobs.length})
        </button>
        <button
          type="button"
          className={`module-tab-btn ${activeTab === 'candidates' ? 'active' : ''}`}
          onClick={() => switchTab('candidates')}
        >
          Candidate Pipeline
        </button>
      </div>

      {activeTab === 'jobs' && (
        <>
          <div className="module-toolbar">
            <input
              type="text"
              className="org-search-input"
              placeholder="Search job title, department, creator..."
              value={jobSearch}
              onChange={(e) => setJobSearch(e.target.value)}
            />
            <div className="module-filter-pills">
              {JOB_STATUSES.map((status) => (
                <button
                  key={status}
                  type="button"
                  className={`btn-secondary filter-pill ${statusFilter === status ? 'active' : ''}`}
                  onClick={() => setStatusFilter(status)}
                >
                  {status.replace('_', ' ')}
                </button>
              ))}
            </div>
          </div>

          {jobsLoading ? (
            <p className="module-loading">Loading job requisitions…</p>
          ) : (
            <div className="data-table-container">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Job Title</th>
                    <th>Department</th>
                    <th>Description / Requirements</th>
                    <th>Status</th>
                    <th>Created By</th>
                    <th>Created Date</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredJobs.length === 0 ? (
                    <tr>
                      <td colSpan="8" className="table-empty-cell">
                        No job requisitions found.
                      </td>
                    </tr>
                  ) : (
                    filteredJobs.map((job) => (
                      <tr key={job.jobId}>
                        <td>#{job.jobId}</td>
                        <td><strong>{job.jobTitle}</strong></td>
                        <td>{job.department}</td>
                        <td className="text-truncate-cell" title={job.requirements || job.description || ''}>
                          {job.description || job.requirements || '—'}
                        </td>
                        <td>
                          <span className={`badge badge-job-${job.status}`}>{job.status}</span>
                        </td>
                        <td>{job.createdBy || '—'}</td>
                        <td>{job.createdAt || '—'}</td>
                        <td>
                          <div className="action-btns">
                            <button
                              type="button"
                              className="btn-view-link"
                              onClick={() => handleViewJobCandidates(job.jobId)}
                            >
                              Candidates
                            </button>
                            <button
                              type="button"
                              className="btn-edit"
                              onClick={() => handleOpenEditJob(job)}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="btn-delete"
                              onClick={() => handleDeleteJob(job.jobId, job.jobTitle)}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {activeTab === 'candidates' && (
        <>
          <div className="module-toolbar">
            <div className="toolbar-group">
              <select
                className="module-select"
                value={selectedJobId}
                onChange={(e) => setSelectedJobId(e.target.value)}
                aria-label="Filter candidates by job requisition"
              >
                <option value="">Select Job Requisition…</option>
                {jobs.map((job) => (
                  <option key={job.jobId} value={String(job.jobId)}>
                    #{job.jobId} — {job.jobTitle} ({job.department})
                  </option>
                ))}
              </select>

              <form className="inline-lookup-form" onSubmit={handleCandidateIdLookup}>
                <input
                  type="number"
                  min="1"
                  className="module-number-input"
                  placeholder="Candidate ID"
                  value={lookupCandidateId}
                  onChange={(e) => setLookupCandidateId(e.target.value)}
                />
                <button type="submit" className="btn-secondary">
                  Find ID
                </button>
              </form>
            </div>

            <input
              type="text"
              className="org-search-input"
              placeholder="Filter candidate name, email, stage..."
              value={candidateSearch}
              onChange={(e) => setCandidateSearch(e.target.value)}
            />
          </div>

          {candidatesLoading ? (
            <p className="module-loading">Loading candidate pipeline…</p>
          ) : (
            <div className="data-table-container">
              <table className="custom-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Job ID</th>
                    <th>Candidate</th>
                    <th>Contact</th>
                    <th>Resume</th>
                    <th>Stage</th>
                    <th>Interview Date</th>
                    <th>Applied</th>
                    <th>Move Stage</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCandidates.length === 0 ? (
                    <tr>
                      <td colSpan="9" className="table-empty-cell">
                        {selectedJobId
                          ? 'No candidates found for this requisition.'
                          : 'Select a job requisition or search by Candidate ID.'}
                      </td>
                    </tr>
                  ) : (
                    filteredCandidates.map((c) => (
                      <tr key={c.candidateId}>
                        <td>#{c.candidateId}</td>
                        <td>#{c.jobId}</td>
                        <td>
                          <strong>{c.fullName}</strong>
                          {c.notes && <div className="cell-subtext">{c.notes}</div>}
                        </td>
                        <td>
                          <div>{c.email}</div>
                          {c.phone && <div className="cell-subtext">{c.phone}</div>}
                        </td>
                        <td>
                          {c.resumeUrl ? (
                            <a href={c.resumeUrl} target="_blank" rel="noreferrer" className="table-link">
                              View Resume
                            </a>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td>
                          <span className={`badge badge-stage-${c.stage}`}>{c.stage}</span>
                        </td>
                        <td>{c.interviewDate ? c.interviewDate.replace('T', ' ').slice(0, 16) : '—'}</td>
                        <td>{c.appliedAt || '—'}</td>
                        <td>
                          <select
                            className="stage-select"
                            value={c.stage}
                            onChange={(e) => handleStageChange(c.candidateId, e.target.value)}
                            aria-label={`Update stage for ${c.fullName}`}
                          >
                            {CANDIDATE_STAGES.map((st) => (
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
        </>
      )}

      {showJobModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h2>Edit Job Requisition #{editingJob?.jobId}</h2>
              <button type="button" className="close-btn" onClick={() => setShowJobModal(false)}>
                &times;
              </button>
            </div>
            <form onSubmit={handleSaveJob}>
              <div className="form-group">
                <label>Job Title *</label>
                <input
                  type="text"
                  required
                  value={jobForm.jobTitle}
                  onChange={(e) => setJobForm({ ...jobForm, jobTitle: e.target.value })}
                />
              </div>
              <div className="modal-two-col">
                <div className="form-group">
                  <label>Department *</label>
                  <input
                    type="text"
                    required
                    value={jobForm.department}
                    onChange={(e) => setJobForm({ ...jobForm, department: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label>Status *</label>
                  <select
                    value={jobForm.status}
                    onChange={(e) => setJobForm({ ...jobForm, status: e.target.value })}
                  >
                    <option value="OPEN">OPEN</option>
                    <option value="CLOSED">CLOSED</option>
                    <option value="ON_HOLD">ON_HOLD</option>
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label>Created By</label>
                <input
                  type="text"
                  value={jobForm.createdBy}
                  onChange={(e) => setJobForm({ ...jobForm, createdBy: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea
                  rows="3"
                  value={jobForm.description}
                  onChange={(e) => setJobForm({ ...jobForm, description: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Requirements</label>
                <textarea
                  rows="3"
                  value={jobForm.requirements}
                  onChange={(e) => setJobForm({ ...jobForm, requirements: e.target.value })}
                />
              </div>
              <div className="form-actions">
                <button type="button" className="btn-secondary" onClick={() => setShowJobModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary-action">
                  Update Requisition
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default RecruitmentPage;
