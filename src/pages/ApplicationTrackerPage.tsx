/**
 * AbroadPath AI - Comprehensive Interactive Application Tracker Page
 * File: src/pages/ApplicationTrackerPage.tsx
 * Authoritative Reference: ORIGINAL_REQUEST.md (Screens #5, #6, Acceptance Criteria) & PROJECT.md
 */

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCatalog } from '../hooks/useCatalog';
import { useNotifications } from '../hooks/useNotifications';
import { loadApplications, saveApplication, withStatus } from '../services/applicationStore';
import { Application, ApplicationStatus } from '../types';
import {
  CalendarClock,
  Clock,
  CheckCircle,
  XCircle,
  ExternalLink,
  Plus,
  ArrowRight,
  TrendingUp,
  FileText,
} from 'lucide-react';

const COUNTRY_NAMES: Record<string, string> = {
  germany: 'Germany', ireland: 'Ireland', uk: 'United Kingdom', usa: 'United States', canada: 'Canada', australia: 'Australia',
};

export const ApplicationTrackerPage: React.FC = () => {
  const { user } = useAuth();
  const { universities } = useCatalog();
  const { refresh: refreshNotifications } = useNotifications();

  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [showAddModal, setShowAddModal] = useState<boolean>(false);
  const [selectedUnivToAdd, setSelectedUnivToAdd] = useState<string>('');
  const [editingNotesId, setEditingNotesId] = useState<string | null>(null);
  const [notesInput, setNotesInput] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fetchApps = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      setApplications(await loadApplications(user));
      setErrorMessage(null);
    } catch (err) {
      console.error('[Tracker] Failed to fetch applications:', err);
      setErrorMessage('Could not load your applications. Check your connection and refresh the page.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchApps();
  }, [fetchApps]);

  // Shows the change immediately, and undoes it if it could not be saved
  const updateApplication = async (next: Application): Promise<boolean> => {
    if (!user) return false;
    const previous = applications.find((a) => a.id === next.id);
    const replaceWith = (value: Application | undefined) =>
      setApplications((prev) => {
        if (!value) return prev.filter((a) => a.id !== next.id);
        return prev.some((a) => a.id === value.id)
          ? prev.map((a) => (a.id === value.id ? value : a))
          : [...prev, value];
      });

    replaceWith(next);
    try {
      await saveApplication(user, next);
      setErrorMessage(null);
      return true;
    } catch (err) {
      console.error('[Tracker] Failed to save application:', err);
      replaceWith(previous);
      setErrorMessage('Your change was not saved. Check your connection and try again.');
      return false;
    }
  };

  const handleStatusChange = async (app: Application, status: ApplicationStatus) => {
    const saved = await updateApplication(withStatus(app, app.universityId, status));
    if (saved && status === 'applied') refreshNotifications();
  };

  const handleAddApplication = async (status: ApplicationStatus = 'planned') => {
    if (!selectedUnivToAdd) return;
    const saved = await updateApplication(withStatus(undefined, selectedUnivToAdd, status));
    setShowAddModal(false);
    setSelectedUnivToAdd('');
    if (saved && status === 'applied') refreshNotifications();
  };

  const handleSaveNotes = async (app: Application) => {
    const saved = await updateApplication({
      ...app,
      notes: notesInput.slice(0, 500),
      updatedAt: new Date().toISOString(),
    });
    if (saved) setEditingNotesId(null);
  };

  // Metrics
  const counts = useMemo(() => {
    return {
      all: applications.length,
      planned: applications.filter((a) => a.status === 'planned').length,
      applied: applications.filter((a) => a.status === 'applied').length,
      accepted: applications.filter((a) => a.status === 'accepted').length,
      rejected: applications.filter((a) => a.status === 'rejected').length,
    };
  }, [applications]);

  const filteredApps = useMemo(() => {
    if (statusFilter === 'all') return applications;
    return applications.filter((a) => a.status === statusFilter);
  }, [applications, statusFilter]);

  const untrackedUniversities = useMemo(() => {
    const tracked = new Set(applications.map((a) => a.universityId));
    return universities.filter((u) => !tracked.has(u.id));
  }, [applications, universities]);

  // Compute elapsed days helper
  const getElapsedDays = (appliedAt: string | null): number => {
    if (!appliedAt) return 0;
    const appliedTime = new Date(appliedAt).getTime();
    if (isNaN(appliedTime)) return 0;
    return Math.floor((Date.now() - appliedTime) / (1000 * 60 * 60 * 24));
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-ink">
            Applications
          </h1>
          <p className="text-muted text-sm mt-1">
            Keep every application in one place. We remind you to check in 1, 3 and 7 days after you apply.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-tint hover:bg-tint-dark text-white rounded-xl text-xs font-semibold shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4 text-white" />
            <span>Add university</span>
          </button>
          <Link
            to="/matches"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-white hover:bg-fill text-tint border border-line rounded-xl text-xs font-semibold transition-colors"
          >
            <span>Browse Matches</span>
            <ArrowRight className="w-3.5 h-3.5 text-tint" />
          </Link>
        </div>
      </div>

      {errorMessage && (
        <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900">
          {errorMessage}
        </p>
      )}

      {/* Filter Tabs */}
      <div className="segmented" role="group" aria-label="Status">
        {[
          { id: 'all', label: 'All', count: counts.all },
          { id: 'planned', label: 'Planned', count: counts.planned },
          { id: 'applied', label: 'Applied', count: counts.applied },
          { id: 'accepted', label: 'Accepted', count: counts.accepted },
          { id: 'rejected', label: 'Rejected', count: counts.rejected },
        ].map((tab) => {
          const isActive = statusFilter === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id)}
              aria-pressed={isActive}
            >
              {tab.label} <span className="font-normal text-muted">{tab.count}</span>
            </button>
          );
        })}
      </div>

      {/* Applications List */}
      {loading ? (
        <div className="text-center py-12 text-slate-500 text-sm">
          Loading admission records...
        </div>
      ) : filteredApps.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-8 text-center space-y-4 shadow-sm">
          <CalendarClock className="w-12 h-12 text-tint mx-auto" />
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-ink">
              {statusFilter === 'all'
                ? 'No applications tracked yet'
                : `No applications with status "${statusFilter}"`}
            </h2>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Add programs directly or browse verified university matches and click "I’ve applied" to initiate check-in reminders.
            </p>
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-tint hover:bg-tint-dark text-white rounded-xl text-xs font-semibold shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add a university</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filteredApps.map((app) => {
            const univ = universities.find((u) => u.id === app.universityId);
            const elapsedDays = getElapsedDays(app.appliedAt);

            return (
              <div
                key={app.id}
                className="surface p-6 space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  {/* Card Header: Country & Status Pill */}
                  <div className="flex items-center justify-between">
                    <span className="text-2xs font-bold px-2.5 py-1 rounded-full bg-fill text-muted">
                      {COUNTRY_NAMES[univ?.countryId ?? ''] ?? 'University'}
                    </span>
                    <span
                      className={`px-2.5 py-1 rounded-full text-2xs font-bold ${
                        app.status === 'applied'
                          ? 'bg-blue-100 text-blue-900 border border-blue-200'
                          : app.status === 'accepted'
                          ? 'bg-emerald-100 text-emerald-900 border border-emerald-200'
                          : app.status === 'rejected'
                          ? 'bg-rose-100 text-rose-900 border border-rose-200'
                          : 'bg-amber-100 text-amber-900 border border-amber-200'
                      }`}
                    >
                      {app.status.charAt(0).toUpperCase() + app.status.slice(1)}
                    </span>
                  </div>

                  {/* Institution & Program */}
                  <div>
                    <h2 className="font-bold text-ink text-lg leading-snug">
                      {univ?.name || app.universityId}
                    </h2>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {univ?.program || 'Graduate Degree Program'}
                    </p>
                  </div>

                  {/* Deadline & Tuition Grid */}
                  <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <div>
                      <span className="text-slate-500 block">Application Deadline</span>
                      <span className="font-bold text-ink">
                        {univ?.requirements.application_deadline || 'Not confirmed'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Tuition Fee</span>
                      <span className="font-bold text-ink">
                        {univ?.tuition || 'Not confirmed'}
                      </span>
                    </div>
                  </div>

                  {/* Submission Timestamp & Milestone Progress */}
                  {app.status === 'applied' && (
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2 text-xs">
                      <div className="flex items-center justify-between text-ink font-semibold">
                        <span className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-tint" />
                          <span>
                            Applied: {app.appliedAt ? new Date(app.appliedAt).toLocaleDateString() : 'date not recorded'}
                          </span>
                        </span>
                        <span className="text-2xs text-slate-600 font-bold">
                          {elapsedDays === 0 ? 'Today' : `${elapsedDays}d ago`}
                        </span>
                      </div>

                      {/* Milestone Progress Steps */}
                      <div className="grid grid-cols-3 gap-1.5 pt-1">
                        <div
                          className={`p-1.5 rounded-lg text-center text-2xs font-semibold border ${
                            elapsedDays >= 1
                              ? 'bg-tint text-white border-tint shadow-xs'
                              : 'bg-white text-slate-500 border-slate-200'
                          }`}
                        >
                          Day +1 {elapsedDays >= 1 ? '✓' : 'Pending'}
                        </div>
                        <div
                          className={`p-1.5 rounded-lg text-center text-2xs font-semibold border ${
                            elapsedDays >= 3
                              ? 'bg-tint text-white border-tint shadow-xs'
                              : 'bg-white text-slate-500 border-slate-200'
                          }`}
                        >
                          Day +3 {elapsedDays >= 3 ? '✓' : 'Pending'}
                        </div>
                        <div
                          className={`p-1.5 rounded-lg text-center text-2xs font-semibold border ${
                            elapsedDays >= 7
                              ? 'bg-tint text-white border-tint shadow-xs'
                              : 'bg-white text-slate-500 border-slate-200'
                          }`}
                        >
                          Day +7 {elapsedDays >= 7 ? '✓' : 'Pending'}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Student Notes Section (500 Char Cap) */}
                  <div className="text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-700 flex items-center gap-1">
                        <FileText className="w-3.5 h-3.5 text-tint" />
                        <span>Application Notes:</span>
                      </span>
                      {editingNotesId !== app.id && (
                        <button
                          onClick={() => {
                            setEditingNotesId(app.id);
                            setNotesInput(app.notes || '');
                          }}
                          className="text-tint hover:text-tint-dark font-semibold text-2xs"
                        >
                          {app.notes ? 'Edit' : '+ Add Note'}
                        </button>
                      )}
                    </div>

                    {editingNotesId === app.id ? (
                      <div className="space-y-1.5 pt-1">
                        <textarea
                          maxLength={500}
                          value={notesInput}
                          onChange={(e) => setNotesInput(e.target.value.slice(0, 500))}
                          placeholder="Save portal application ID, reference numbers, or interview dates..."
                          className="w-full p-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 focus:ring-2 focus:ring-tint"
                          rows={2}
                        />
                        <div className="flex items-center justify-between">
                          <span className="text-2xs text-slate-400 font-mono">
                            {notesInput.length} / 500
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => setEditingNotesId(null)}
                              className="px-2.5 py-1 text-2xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                            >
                              Cancel
                            </button>
                            <button
                              onClick={() => handleSaveNotes(app)}
                              className="px-3.5 py-1 text-2xs font-semibold text-white bg-tint hover:bg-tint-dark rounded-xl shadow-sm"
                            >
                              Save
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : app.notes ? (
                      <p className="text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-100 italic">
                        "{app.notes}"
                      </p>
                    ) : (
                      <p className="text-slate-400 italic">No notes added.</p>
                    )}
                  </div>
                </div>

                {/* Card Footer Actions */}
                <div className="pt-4 border-t border-slate-100 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    {/* Official Portal Button */}
                    {univ?.portalUrl && (
                      <a
                        href={univ.portalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-slate-600 hover:text-tint text-xs font-semibold"
                      >
                        <span>Official Portal</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}

                    {/* Primary Lifecycle Action Buttons */}
                    <div className="flex items-center gap-1.5 ml-auto">
                      {/* PLANNED: "I’ve applied" */}
                      {app.status === 'planned' && (
                        <button
                          onClick={() => handleStatusChange(app, 'applied')}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-tint hover:bg-tint-dark text-white rounded-xl text-xs font-semibold shadow-sm transition-colors"
                        >
                          <CheckCircle className="w-3.5 h-3.5" />
                          <span>I’ve applied</span>
                        </button>
                      )}

                      {/* APPLIED: Mark Accepted / Mark Rejected */}
                      {app.status === 'applied' && (
                        <>
                          <button
                            onClick={() => handleStatusChange(app, 'accepted')}
                            className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded-xl text-xs font-semibold transition-colors border border-emerald-200"
                          >
                            <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Accepted</span>
                          </button>
                          <button
                            onClick={() => handleStatusChange(app, 'rejected')}
                            className="inline-flex items-center gap-1 px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-800 rounded-xl text-xs font-semibold transition-colors border border-rose-200"
                          >
                            <XCircle className="w-3.5 h-3.5 text-rose-600" />
                            <span>Rejected</span>
                          </button>
                        </>
                      )}

                      {/* REJECTED: Direct Rejection Roadmap Link */}
                      {app.status === 'rejected' && (
                        <Link
                          to={`/roadmap/${app.id}`}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-tint hover:bg-tint-dark text-white rounded-xl text-xs font-semibold shadow-xs transition-colors"
                        >
                          <TrendingUp className="w-3.5 h-3.5 text-gold" />
                          <span>View Rejection Roadmap</span>
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add university Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 sm:p-7 space-y-4 border border-line">
            <h2 className="text-lg font-bold text-ink">
              Add a university
            </h2>
            <p className="text-xs text-muted">
              Choose a programme to follow its deadline and get reminders after you apply.
            </p>

            <select
              value={selectedUnivToAdd}
              onChange={(e) => setSelectedUnivToAdd(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-line text-xs text-ink focus:ring-2 focus:ring-tint bg-white"
            >
              <option value="">-- Choose University --</option>
              {untrackedUniversities.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} — {u.program} ({u.countryId.toUpperCase()})
                </option>
              ))}
            </select>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 text-xs font-semibold text-muted hover:bg-fill rounded-xl"
              >
                Cancel
              </button>
              <button
                disabled={!selectedUnivToAdd}
                onClick={() => handleAddApplication('planned')}
                className="px-4 py-2 text-xs font-semibold text-tint border border-line bg-white hover:bg-fill rounded-xl disabled:opacity-50"
              >
                Add as Planned
              </button>
              <button
                disabled={!selectedUnivToAdd}
                onClick={() => handleAddApplication('applied')}
                className="px-4 py-2 text-xs font-semibold text-white bg-tint hover:bg-tint-dark rounded-xl shadow-xs disabled:opacity-50"
              >
                I’ve applied
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ApplicationTrackerPage;
