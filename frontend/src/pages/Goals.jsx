import React, { useState, useEffect, useCallback } from 'react';
import {
  Target,
  Plus,
  Pencil,
  Trash2,
  X,
  AlertTriangle,
  CheckCircle2,
  Flame,
  Calendar,
} from 'lucide-react';

import { API_BASE_URL as API } from '../config/api';

const DURATION_OPTIONS = ['1 month', '2 months', '3 months', '6 months', '1 year', 'Custom'];
const CATEGORY_OPTIONS = ['Academic', 'Personal', 'Skill', 'Health', 'Other'];
const PRIORITY_OPTIONS = ['Low', 'Medium', 'High'];
const STATUS_OPTIONS = ['Pending', 'In Progress', 'Completed', 'Abandoned'];

const priorityStyles = {
  High: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200/80',
  Medium: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200/80',
  Low: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80',
};

const statusStyles = {
  Pending: 'bg-slate-100 text-slate-600',
  'In Progress': 'bg-blue-50 text-blue-700 ring-1 ring-blue-200/70',
  Completed: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70',
  Abandoned: 'bg-slate-200/80 text-slate-500',
};

const categoryAccents = {
  Academic: 'from-blue-500 to-indigo-500',
  Personal: 'from-violet-500 to-purple-500',
  Skill: 'from-cyan-500 to-blue-500',
  Health: 'from-emerald-500 to-teal-500',
  Other: 'from-slate-400 to-slate-500',
};

const emptyGoal = {
  title: '',
  description: '',
  category: 'Academic',
  startDate: '',
  targetDate: '',
  duration: '1 month',
  priority: 'Medium',
  status: 'Pending',
};

const formatDate = (d) => (d ? new Date(d).toLocaleDateString() : '—');

const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

const Goals = () => {
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingGoal, setEditingGoal] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState(emptyGoal);
  const [saving, setSaving] = useState(false);
  const [filterTab, setFilterTab] = useState('all');

  const fetchGoals = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await fetch(`${API}/goals`, { headers: getAuthHeaders() });
      if (!res.ok) throw new Error('Failed to fetch goals');
      setGoals(await res.json());
    } catch (err) {
      setError(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchGoals();
  }, [fetchGoals]);

  const notify = (message) => {
    setSuccess(message);
    setTimeout(() => setSuccess(''), 3000);
  };

  const openCreateModal = () => {
    setEditingGoal(null);
    setForm(emptyGoal);
    setError('');
    setShowModal(true);
  };

  const openEditModal = (goal) => {
    setEditingGoal(goal);
    setForm({
      title: goal.title,
      description: goal.description || '',
      category: goal.category,
      startDate: goal.startDate ? goal.startDate.slice(0, 10) : '',
      targetDate: goal.targetDate ? goal.targetDate.slice(0, 10) : '',
      duration: goal.duration || 'Custom',
      priority: goal.priority,
      status: goal.status,
    });
    setError('');
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const url = editingGoal ? `${API}/goals/${editingGoal._id}` : `${API}/goals`;
      const method = editingGoal ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: getAuthHeaders(),
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error(editingGoal ? 'Failed to update goal' : 'Failed to create goal');
      setShowModal(false);
      setEditingGoal(null);
      setForm(emptyGoal);
      notify(editingGoal ? 'Goal updated successfully' : 'Goal created successfully');
      await fetchGoals();
    } catch (err) {
      setError(err.message || 'Something went wrong');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      const res = await fetch(`${API}/goals/${deleteTarget._id}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      if (!res.ok) throw new Error('Failed to delete goal');
      setDeleteTarget(null);
      notify('Goal deleted successfully');
      await fetchGoals();
    } catch (err) {
      setError(err.message);
      setDeleteTarget(null);
    }
  };

  const activeCount = goals.filter((g) => g.status !== 'Completed' && g.status !== 'Abandoned').length;
  const completedCount = goals.filter((g) => g.status === 'Completed').length;
  const filteredGoals = goals.filter((g) => {
    if (filterTab === 'active') return g.status !== 'Completed' && g.status !== 'Abandoned';
    if (filterTab === 'completed') return g.status === 'Completed';
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 p-6 sm:p-7 text-white shadow-lg shadow-blue-600/15">
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">My Goals</h2>
          <p className="text-blue-100 text-sm mt-1">
            Set ambitious milestones and watch progress update automatically from your tasks.
          </p>
        </div>
        <button
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 bg-white text-blue-700 hover:bg-blue-50 px-5 py-3 rounded-xl font-semibold text-sm shadow-md transition shrink-0"
        >
          <Plus className="w-4 h-4" /> New Goal
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Active Goals</p>
            <p className="text-3xl font-extrabold text-slate-900 mt-1">{activeCount}</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Flame className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Completed</p>
            <p className="text-3xl font-extrabold text-emerald-600 mt-1">{completedCount}</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Total Goals</p>
            <p className="text-3xl font-extrabold text-slate-900 mt-1">{goals.length}</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Target className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 bg-white p-1.5 rounded-xl border border-slate-200/80 w-fit shadow-sm">
        {[
          { key: 'all', label: `All (${goals.length})` },
          { key: 'active', label: `Active (${activeCount})` },
          { key: 'completed', label: `Completed (${completedCount})` },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setFilterTab(tab.key)}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition ${
              filterTab === tab.key
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-2xl">{error}</div>
      )}
      {success && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm rounded-2xl">{success}</div>
      )}

      {loading ? (
        <div className="text-center py-20">
          <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-blue-500 mx-auto" />
          <p className="mt-4 text-sm text-slate-500">Loading goals...</p>
        </div>
      ) : filteredGoals.length === 0 ? (
        <div className="bg-white p-14 rounded-2xl border border-slate-200/80 shadow-sm text-center">
          <div className="w-16 h-16 rounded-2xl bg-blue-50 text-blue-500 flex items-center justify-center mx-auto mb-4">
            <Target className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 mb-1">No goals here yet</h3>
          <p className="text-sm text-slate-500 mb-6">Create your first goal to start tracking progress.</p>
          <button
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white px-5 py-2.5 rounded-xl text-sm font-semibold shadow-md transition"
          >
            <Plus className="w-4 h-4" /> Create Goal
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredGoals.map((goal) => {
            const pct = Math.min(100, Math.round(goal.progress || 0));
            return (
              <div
                key={goal._id}
                className="group relative overflow-hidden bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all flex flex-col"
              >
                <div
                  className={`h-1.5 w-full absolute top-0 left-0 bg-gradient-to-r ${
                    categoryAccents[goal.category] || categoryAccents.Other
                  }`}
                />
                <div className="flex justify-between items-start gap-2 mb-3">
                  <h3 className="text-base font-bold text-slate-900 leading-snug">{goal.title}</h3>
                  <div className="flex gap-1 shrink-0">
                    <button
                      onClick={() => openEditModal(goal)}
                      className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"
                      title="Edit goal"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setDeleteTarget(goal)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                      title="Delete goal"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <p className="text-sm text-slate-500 mb-4 line-clamp-2 min-h-[2.5rem]">
                  {goal.description || 'No description provided'}
                </p>

                <div className="flex flex-wrap gap-1.5 mb-4">
                  <span className="px-2.5 py-0.5 text-[11px] font-semibold rounded-full bg-indigo-50 text-indigo-700">
                    {goal.category}
                  </span>
                  <span className={`px-2.5 py-0.5 text-[11px] font-semibold rounded-full ${priorityStyles[goal.priority] || ''}`}>
                    {goal.priority}
                  </span>
                  <span className={`px-2.5 py-0.5 text-[11px] font-semibold rounded-full ${statusStyles[goal.status] || ''}`}>
                    {goal.status}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-500 mb-4 pt-3 border-t border-slate-100">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    {formatDate(goal.targetDate)}
                  </span>
                  <span className="font-medium text-slate-700">
                    {goal.completedTaskCount ?? 0}/{goal.taskCount ?? 0} tasks
                  </span>
                </div>

                <div className="mt-auto">
                  <div className="flex justify-between items-center mb-1.5">
                    <span className="text-xs font-medium text-slate-500">Progress · {goal.duration}</span>
                    <span className="text-xs font-extrabold text-slate-900">{pct}%</span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 bg-gradient-to-r ${
                        pct >= 100
                          ? 'from-emerald-500 to-teal-500'
                          : categoryAccents[goal.category] || 'from-blue-500 to-indigo-500'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={() => setShowModal(false)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto border border-slate-200">
            <div className="flex justify-between items-center px-6 py-5 border-b border-slate-100">
              <h2 className="text-lg font-bold text-slate-900">
                {editingGoal ? 'Edit Goal' : 'Create New Goal'}
              </h2>
              <button onClick={() => setShowModal(false)} className="p-2 hover:bg-slate-100 rounded-xl transition">
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {error && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-xl">{error}</div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Master Data Structures"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Description</label>
                <textarea
                  placeholder="What do you want to achieve?"
                  rows="3"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Category *</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none"
                  >
                    {CATEGORY_OPTIONS.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Duration</label>
                  <select
                    value={form.duration}
                    onChange={(e) => setForm({ ...form, duration: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none"
                  >
                    {DURATION_OPTIONS.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Start Date *</label>
                  <input
                    type="date"
                    required
                    value={form.startDate}
                    onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Target Date *</label>
                  <input
                    type="date"
                    required
                    value={form.targetDate}
                    onChange={(e) => setForm({ ...form, targetDate: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Priority</label>
                  <select
                    value={form.priority}
                    onChange={(e) => setForm({ ...form, priority: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none"
                  >
                    {PRIORITY_OPTIONS.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none"
                  >
                    {STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2.5 border border-slate-300 rounded-xl text-slate-700 text-sm font-medium hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-sm font-semibold rounded-xl shadow-md transition disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editingGoal ? 'Update Goal' : 'Create Goal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Dialog */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={() => setDeleteTarget(null)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 border border-slate-200">
            <div className="flex items-start gap-4">
              <div className="w-11 h-11 bg-rose-100 rounded-xl flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-rose-600" />
              </div>
              <div className="flex-1">
                <h3 className="text-base font-bold text-slate-900 mb-1">Delete Goal</h3>
                <p className="text-slate-600 text-sm mb-5">
                  Are you sure you want to delete &quot;{deleteTarget.title}&quot;? Linked tasks will also be removed.
                </p>
                <div className="flex justify-end gap-2.5">
                  <button
                    onClick={() => setDeleteTarget(null)}
                    className="px-4 py-2 border border-slate-300 rounded-xl text-slate-700 text-sm font-medium hover:bg-slate-50 transition"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleDelete}
                    className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold rounded-xl transition"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Goals;
