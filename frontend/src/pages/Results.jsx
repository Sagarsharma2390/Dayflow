import React, { useState, useEffect, useCallback } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  X,
  BarChart3,
  AlertCircle,
  Trophy,
  TrendingDown,
  Award,
  BookOpen,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';

import { API_BASE_URL as API } from '../config/api';

const emptyResult = {
  academicYear: '',
  semester: '',
  subjectName: '',
  maximumMarks: '',
  marksObtained: '',
  examinationDate: '',
};

const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

const formatDate = (d) => (d ? new Date(d).toLocaleDateString() : '—');

const getGrade = (pct) => {
  if (pct >= 90) return { label: 'A+', style: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' };
  if (pct >= 80) return { label: 'A', style: 'bg-blue-50 text-blue-700 ring-1 ring-blue-200' };
  if (pct >= 70) return { label: 'B+', style: 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200' };
  if (pct >= 60) return { label: 'B', style: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200' };
  return { label: 'C', style: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200' };
};

const Results = () => {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingResult, setEditingResult] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState(emptyResult);
  const [saving, setSaving] = useState(false);

  const fetchResults = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API}/results`, { headers: getAuthHeaders() });
      if (!res.ok) throw new Error('Failed to fetch results');
      setResults(await res.json());
    } catch (err) {
      setError(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchResults();
  }, [fetchResults]);

  const notify = (message) => {
    setSuccess(message);
    setTimeout(() => setSuccess(''), 3000);
  };

  const openCreateModal = () => {
    setEditingResult(null);
    setForm(emptyResult);
    setError('');
    setShowModal(true);
  };

  const openEditModal = (result) => {
    setEditingResult(result);
    setForm({
      academicYear: result.academicYear,
      semester: result.semester,
      subjectName: result.subjectName,
      maximumMarks: result.maximumMarks,
      marksObtained: result.marksObtained,
      examinationDate: result.examinationDate ? result.examinationDate.slice(0, 10) : '',
    });
    setError('');
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');

    if (Number(form.marksObtained) > Number(form.maximumMarks)) {
      setError('Marks obtained cannot exceed maximum marks');
      setSaving(false);
      return;
    }

    try {
      const url = editingResult ? `${API}/results/${editingResult._id}` : `${API}/results`;
      const method = editingResult ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: getAuthHeaders(),
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error(editingResult ? 'Failed to update result' : 'Failed to create result');
      setShowModal(false);
      setEditingResult(null);
      setForm(emptyResult);
      notify(editingResult ? 'Result updated successfully' : 'Result added successfully');
      await fetchResults();
    } catch (err) {
      setError(err.message || 'Something went wrong');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      const res = await fetch(`${API}/results/${deleteTarget._id}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      if (!res.ok) throw new Error('Failed to delete result');
      setDeleteTarget(null);
      notify('Result deleted successfully');
      await fetchResults();
    } catch (err) {
      setError(err.message);
      setDeleteTarget(null);
    }
  };

  const stats = {
    totalSubjects: results.length,
    totalMarksObtained: results.reduce((sum, r) => sum + (r.marksObtained || 0), 0),
    totalMaxMarks: results.reduce((sum, r) => sum + (r.maximumMarks || 0), 0),
  };

  const overallPercentage =
    stats.totalMaxMarks > 0
      ? ((stats.totalMarksObtained / stats.totalMaxMarks) * 100).toFixed(1)
      : '0.0';

  const bestResult = results.reduce((best, r) => {
    const pct = (r.marksObtained / r.maximumMarks) * 100;
    if (!best || pct > best.pct) return { ...r, pct };
    return best;
  }, null);

  const worstResult = results.reduce((worst, r) => {
    const pct = (r.marksObtained / r.maximumMarks) * 100;
    if (!worst || pct < worst.pct) return { ...r, pct };
    return worst;
  }, null);

  const chartData = results.map((r) => ({
    subject: r.subjectName,
    pct: r.maximumMarks > 0 ? Number(((r.marksObtained / r.maximumMarks) * 100).toFixed(1)) : 0,
  }));

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 p-6 sm:p-7 text-white shadow-lg shadow-amber-500/15">
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Result Analyzer</h2>
          <p className="text-amber-50 text-sm mt-1">
            Track exam scores, spot your strongest subjects, and boost your GPA.
          </p>
        </div>
        <button
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 bg-white text-orange-600 hover:bg-amber-50 px-5 py-3 rounded-xl font-semibold text-sm shadow-md transition shrink-0"
        >
          <Plus className="w-4 h-4" /> Add Result
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Subjects', value: stats.totalSubjects, icon: BookOpen, bg: 'bg-blue-50 text-blue-600' },
          { label: 'Overall %', value: `${overallPercentage}%`, icon: Award, bg: 'bg-amber-50 text-amber-600' },
          { label: 'Marks Obtained', value: stats.totalMarksObtained, icon: Trophy, bg: 'bg-emerald-50 text-emerald-600' },
          { label: 'Max Marks', value: stats.totalMaxMarks, icon: BarChart3, bg: 'bg-slate-100 text-slate-600' },
        ].map((card) => (
          <div key={card.label} className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{card.label}</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1">{card.value}</p>
            </div>
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${card.bg}`}>
              <card.icon className="w-5 h-5" />
            </div>
          </div>
        ))}
      </div>

      {/* Best & Lowest Highlights */}
      {bestResult && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-200/80 p-5 rounded-2xl flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500 text-white flex items-center justify-center shadow-md shrink-0">
              <Trophy className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">Top Subject</p>
              <h3 className="text-lg font-extrabold text-slate-900">{bestResult.subjectName}</h3>
              <p className="text-sm font-semibold text-emerald-700">
                {bestResult.marksObtained}/{bestResult.maximumMarks} ({bestResult.pct.toFixed(1)}%)
              </p>
            </div>
          </div>
          <div className="bg-gradient-to-br from-rose-50 to-orange-50 border border-rose-200/80 p-5 rounded-2xl flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-500 text-white flex items-center justify-center shadow-md shrink-0">
              <TrendingDown className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-rose-700">Needs Focus</p>
              <h3 className="text-lg font-extrabold text-slate-900">{worstResult.subjectName}</h3>
              <p className="text-sm font-semibold text-rose-700">
                {worstResult.marksObtained}/{worstResult.maximumMarks} ({worstResult.pct.toFixed(1)}%)
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Score Comparison Chart */}
      {chartData.length > 0 && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm">
          <h3 className="text-base font-bold text-slate-900">Subject Comparison</h3>
          <p className="text-xs text-slate-500 mb-4">Percentage score across recorded subjects</p>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="subject" tick={{ fill: '#64748b', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(v) => `${v}%`} />
                <Bar dataKey="pct" name="Score %" fill="#f59e0b" radius={[8, 8, 0, 0]} maxBarSize={44} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-2xl">{error}</div>
      )}
      {success && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm rounded-2xl">{success}</div>
      )}

      {/* Results List */}
      {loading ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-slate-200/80">
          <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-amber-500 mx-auto" />
          <p className="mt-4 text-sm text-slate-500">Loading results...</p>
        </div>
      ) : results.length === 0 ? (
        <div className="bg-white p-14 rounded-2xl border border-slate-200/80 shadow-sm text-center">
          <div className="w-16 h-16 rounded-2xl bg-amber-50 text-amber-500 flex items-center justify-center mx-auto mb-4">
            <BarChart3 className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 mb-1">No results yet</h3>
          <p className="text-sm text-slate-500 mb-6">Add your exam marks to generate insights and charts.</p>
          <button
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 bg-gradient-to-r from-amber-500 to-orange-500 text-white px-5 py-2.5 rounded-xl text-sm font-semibold shadow-md transition"
          >
            <Plus className="w-4 h-4" /> Add Result
          </button>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden divide-y divide-slate-100">
          {results.map((result) => {
            const pctNum = (result.marksObtained / result.maximumMarks) * 100;
            const percentage = pctNum.toFixed(1);
            const grade = getGrade(pctNum);
            return (
              <div key={result._id} className="p-5 flex items-center gap-4 hover:bg-slate-50/70 transition">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-extrabold text-sm shrink-0 ${grade.style}`}>
                  {grade.label}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-bold text-slate-900 text-sm">{result.subjectName}</h3>
                    <span className="text-xs font-bold text-slate-700">
                      {result.marksObtained}/{result.maximumMarks} ({percentage}%)
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {result.academicYear} · {result.semester} · {formatDate(result.examinationDate)}
                  </p>
                  <div className="w-full bg-slate-100 rounded-full h-2 mt-2.5 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        pctNum >= 80
                          ? 'bg-gradient-to-r from-emerald-500 to-teal-500'
                          : pctNum >= 60
                          ? 'bg-gradient-to-r from-blue-500 to-indigo-500'
                          : 'bg-gradient-to-r from-amber-500 to-rose-500'
                      }`}
                      style={{ width: `${Math.min(100, pctNum)}%` }}
                    />
                  </div>
                </div>
                <div className="flex gap-1 shrink-0">
                  <button
                    onClick={() => openEditModal(result)}
                    className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"
                    title="Edit result"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setDeleteTarget(result)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                    title="Delete result"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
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
                {editingResult ? 'Edit Result' : 'New Academic Result'}
              </h2>
              <button onClick={() => setShowModal(false)} className="p-2 hover:bg-slate-100 rounded-xl transition">
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {error && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-xl">{error}</div>
              )}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Academic Year *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 2025-26"
                    value={form.academicYear}
                    onChange={(e) => setForm({ ...form, academicYear: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Semester *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Semester 1"
                    value={form.semester}
                    onChange={(e) => setForm({ ...form, semester: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Subject Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Mathematics"
                  value={form.subjectName}
                  onChange={(e) => setForm({ ...form, subjectName: e.target.value })}
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Maximum Marks *</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={form.maximumMarks}
                    onChange={(e) => setForm({ ...form, maximumMarks: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Marks Obtained *</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={form.marksObtained}
                    onChange={(e) => setForm({ ...form, marksObtained: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Examination Date *</label>
                <input
                  type="date"
                  required
                  value={form.examinationDate}
                  onChange={(e) => setForm({ ...form, examinationDate: e.target.value })}
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 outline-none"
                />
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
                  className="px-5 py-2.5 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-white text-sm font-semibold rounded-xl shadow-md transition disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editingResult ? 'Update Result' : 'Add Result'}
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
                <AlertCircle className="w-5 h-5 text-rose-600" />
              </div>
              <div className="flex-1">
                <h3 className="text-base font-bold text-slate-900 mb-1">Delete Result</h3>
                <p className="text-slate-600 text-sm mb-5">
                  Are you sure you want to delete the result for &quot;{deleteTarget.subjectName}&quot;?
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

export default Results;
