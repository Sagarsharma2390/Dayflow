import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import {
  Plus,
  Pencil,
  Trash2,
  X,
  Wallet,
  AlertCircle,
  CreditCard,
  Receipt,
  Calendar,
} from 'lucide-react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';

import { API_BASE_URL as API } from '../config/api';

const CATEGORY_OPTIONS = [
  'Food',
  'Transportation',
  'Education',
  'Shopping',
  'Entertainment',
  'Accommodation',
  'Other',
];
const PAYMENT_METHODS = ['Cash', 'Credit Card', 'Debit Card', 'UPI', 'Net Banking', 'Other'];

const categoryColors = {
  Food: 'bg-blue-50 text-blue-700 ring-1 ring-blue-200/70',
  Transportation: 'bg-violet-50 text-violet-700 ring-1 ring-violet-200/70',
  Education: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70',
  Shopping: 'bg-pink-50 text-pink-700 ring-1 ring-pink-200/70',
  Entertainment: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200/70',
  Accommodation: 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200/70',
  Other: 'bg-slate-100 text-slate-700 ring-1 ring-slate-200/70',
};

const piePalette = ['#3b82f6', '#8b5cf6', '#10b981', '#ec4899', '#f59e0b', '#6366f1', '#64748b'];

const emptyExpense = {
  title: '',
  amount: '',
  category: 'Food',
  date: '',
  paymentMethod: 'UPI',
  description: '',
};

const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

const formatDate = (d) => (d ? new Date(d).toLocaleDateString() : '—');

const Expenses = () => {
  const { user } = useAuth();
  const { refreshUnreadCount } = useNotifications();
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [form, setForm] = useState(emptyExpense);
  const [saving, setSaving] = useState(false);
  const [filterCategory, setFilterCategory] = useState('All');

  const fetchExpenses = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API}/expenses`, { headers: getAuthHeaders() });
      if (!res.ok) throw new Error('Failed to fetch expenses');
      setExpenses(await res.json());
    } catch (err) {
      setError(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchExpenses();
  }, [fetchExpenses]);

  const notify = (message) => {
    setSuccess(message);
    setTimeout(() => setSuccess(''), 3000);
  };

  const openCreateModal = () => {
    setEditingExpense(null);
    setForm(emptyExpense);
    setError('');
    setShowModal(true);
  };

  const openEditModal = (expense) => {
    setEditingExpense(expense);
    setForm({
      title: expense.title,
      amount: expense.amount,
      category: expense.category,
      date: expense.date ? expense.date.slice(0, 10) : '',
      paymentMethod: expense.paymentMethod || 'UPI',
      description: expense.description || '',
    });
    setError('');
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const url = editingExpense ? `${API}/expenses/${editingExpense._id}` : `${API}/expenses`;
      const method = editingExpense ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: getAuthHeaders(),
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error(editingExpense ? 'Failed to update expense' : 'Failed to create expense');
      setShowModal(false);
      setEditingExpense(null);
      setForm(emptyExpense);
      notify(editingExpense ? 'Expense updated successfully' : 'Expense added successfully');
      await fetchExpenses();
      refreshUnreadCount();
    } catch (err) {
      setError(err.message || 'Something went wrong');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      const res = await fetch(`${API}/expenses/${deleteTarget._id}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      if (!res.ok) throw new Error('Failed to delete expense');
      setDeleteTarget(null);
      notify('Expense deleted successfully');
      await fetchExpenses();
    } catch (err) {
      setError(err.message);
      setDeleteTarget(null);
    }
  };

  const total = expenses.reduce((sum, e) => sum + (e.amount || 0), 0);
  const now = new Date();
  const monthTotal = expenses
    .filter((e) => {
      const d = new Date(e.date);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    })
    .reduce((sum, e) => sum + (e.amount || 0), 0);
  const monthlyBudget = Number(user?.monthlyBudget) || 0;
  const budgetPct = monthlyBudget > 0 ? Math.min(100, Math.round((monthTotal / monthlyBudget) * 100)) : 0;
  const remaining = monthlyBudget - monthTotal;
  const today = now.toDateString();
  const todayTotal = expenses
    .filter((e) => new Date(e.date).toDateString() === today)
    .reduce((sum, e) => sum + (e.amount || 0), 0);

  const filteredExpenses = expenses.filter((e) =>
    filterCategory === 'All' ? true : e.category === filterCategory
  );

  const chartData = Object.entries(
    expenses.reduce((acc, e) => {
      acc[e.category] = (acc[e.category] || 0) + (e.amount || 0);
      return acc;
    }, {})
  ).map(([name, value]) => ({ name, value: Number(value.toFixed(2)) }));

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 p-6 sm:p-7 text-white shadow-lg shadow-emerald-500/15">
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Expense Tracker</h2>
          <p className="text-emerald-100 text-sm mt-1">
            Monitor daily student spending and keep your monthly budget on track.
          </p>
        </div>
        <button
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 bg-white text-emerald-700 hover:bg-emerald-50 px-5 py-3 rounded-xl font-semibold text-sm shadow-md transition shrink-0"
        >
          <Plus className="w-4 h-4" /> Add Expense
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Total Spent</p>
            <p className="text-3xl font-extrabold text-slate-900 mt-1">${total.toFixed(2)}</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Wallet className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Today&apos;s Spending</p>
            <p className="text-3xl font-extrabold text-blue-600 mt-1">${todayTotal.toFixed(2)}</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Calendar className="w-5 h-5" />
          </div>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Entries Logged</p>
            <p className="text-3xl font-extrabold text-teal-600 mt-1">{expenses.length}</p>
          </div>
          <div className="w-11 h-11 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
            <Receipt className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Monthly Budget Progress Card */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Monthly Budget ({now.toLocaleDateString('en-US', { month: 'long' })})
            </p>
            <p className="text-sm font-bold text-slate-900 mt-0.5">
              {monthlyBudget > 0
                ? `$${monthTotal.toFixed(2)} of $${monthlyBudget.toFixed(2)} spent`
                : 'No monthly budget set yet'}
            </p>
          </div>
          {monthlyBudget > 0 ? (
            <span
              className={`text-xs font-bold px-3 py-1 rounded-full ${
                budgetPct >= 100
                  ? 'bg-rose-100 text-rose-700'
                  : budgetPct >= 80
                  ? 'bg-amber-100 text-amber-700'
                  : 'bg-emerald-100 text-emerald-700'
              }`}
            >
              {remaining >= 0 ? `$${remaining.toFixed(2)} left` : `$${Math.abs(remaining).toFixed(2)} over`} ({budgetPct}%)
            </span>
          ) : (
            <Link to="/profile" className="text-xs font-semibold text-blue-600 hover:underline">
              Set budget in Profile →
            </Link>
          )}
        </div>
        {monthlyBudget > 0 && (
          <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                budgetPct >= 100
                  ? 'bg-rose-500'
                  : budgetPct >= 80
                  ? 'bg-amber-500'
                  : 'bg-emerald-500'
              }`}
              style={{ width: `${budgetPct}%` }}
            />
          </div>
        )}
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {['All', ...CATEGORY_OPTIONS].map((cat) => (
          <button
            key={cat}
            onClick={() => setFilterCategory(cat)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
              filterCategory === cat
                ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-2xl">{error}</div>
      )}
      {success && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm rounded-2xl">{success}</div>
      )}

      {/* Main Content Grid */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Expense List */}
        <div className="lg:col-span-8">
          {loading ? (
            <div className="text-center py-20 bg-white rounded-2xl border border-slate-200/80">
              <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-emerald-500 mx-auto" />
              <p className="mt-4 text-sm text-slate-500">Loading expenses...</p>
            </div>
          ) : filteredExpenses.length === 0 ? (
            <div className="bg-white p-14 rounded-2xl border border-slate-200/80 shadow-sm text-center">
              <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-500 flex items-center justify-center mx-auto mb-4">
                <CreditCard className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-1">No expenses recorded</h3>
              <p className="text-sm text-slate-500 mb-6">Add your first expense to start analyzing spending.</p>
              <button
                onClick={openCreateModal}
                className="inline-flex items-center gap-2 bg-gradient-to-r from-emerald-500 to-teal-600 text-white px-5 py-2.5 rounded-xl text-sm font-semibold shadow-md transition"
              >
                <Plus className="w-4 h-4" /> Add Expense
              </button>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden divide-y divide-slate-100">
              {filteredExpenses.map((expense) => (
                <div key={expense._id} className="p-5 flex items-center justify-between gap-4 hover:bg-slate-50/70 transition">
                  <div className="flex items-center gap-4 min-w-0 flex-1">
                    <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                      <Receipt className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-bold text-slate-900 text-sm truncate">{expense.title}</h3>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-1">
                        <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${categoryColors[expense.category] || categoryColors.Other}`}>
                          {expense.category}
                        </span>
                        <span>{formatDate(expense.date)}</span>
                        <span>· {expense.paymentMethod}</span>
                      </div>
                      {expense.description && (
                        <p className="text-xs text-slate-400 mt-1 line-clamp-1">{expense.description}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <p className="text-base font-extrabold text-slate-900">
                      ${Number(expense.amount || 0).toFixed(2)}
                    </p>
                    <div className="flex gap-1">
                      <button
                        onClick={() => openEditModal(expense)}
                        className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"
                        title="Edit expense"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setDeleteTarget(expense)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                        title="Delete expense"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Category Chart */}
        <div className="lg:col-span-4">
          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm sticky top-24">
            <h3 className="text-sm font-bold text-slate-900">Spending Breakdown</h3>
            <p className="text-xs text-slate-500 mt-0.5 mb-4">Share of total spend by category</p>
            {chartData.length === 0 ? (
              <div className="h-52 flex items-center justify-center text-sm text-slate-400">
                Add expenses to see chart
              </div>
            ) : (
              <>
                <div className="h-52">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={chartData} dataKey="value" nameKey="name" innerRadius={48} outerRadius={78} paddingAngle={4}>
                        {chartData.map((_, i) => (
                          <Cell key={i} fill={piePalette[i % piePalette.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(v) => `$${v}`} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-2 mt-4">
                  {chartData.map((item, i) => (
                    <div key={item.name} className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-2 text-slate-600">
                        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: piePalette[i % piePalette.length] }} />
                        {item.name}
                      </span>
                      <span className="font-bold text-slate-900">${item.value.toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={() => setShowModal(false)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto border border-slate-200">
            <div className="flex justify-between items-center px-6 py-5 border-b border-slate-100">
              <h2 className="text-lg font-bold text-slate-900">
                {editingExpense ? 'Edit Expense' : 'New Expense'}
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
                  placeholder="e.g. Lunch at cafeteria"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Amount *</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={form.amount}
                    onChange={(e) => setForm({ ...form, amount: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Category</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none"
                  >
                    {CATEGORY_OPTIONS.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Date *</label>
                  <input
                    type="date"
                    required
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Payment Method</label>
                  <select
                    value={form.paymentMethod}
                    onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm bg-white focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none"
                  >
                    {PAYMENT_METHODS.map((m) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Description</label>
                <textarea
                  rows="3"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 outline-none"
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
                  className="px-5 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white text-sm font-semibold rounded-xl shadow-md transition disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editingExpense ? 'Update Expense' : 'Add Expense'}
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
                <h3 className="text-base font-bold text-slate-900 mb-1">Delete Expense</h3>
                <p className="text-slate-600 text-sm mb-5">
                  Are you sure you want to delete &quot;{deleteTarget.title}&quot;? This action cannot be undone.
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

export default Expenses;
