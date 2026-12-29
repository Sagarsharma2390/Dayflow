import React, { useState, useEffect, useMemo } from 'react';
import { Plus, X, Calendar, Clock, Landmark } from 'lucide-react';
import { API_BASE_URL as API } from '../config/api';

const EVENT_CATEGORIES = ['Event', 'Exam', 'Holiday', 'Personal', 'Deadline'];
const MONTHS = [
  'All Months',
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

// Built-in Indian Government / Public Holidays (2025–2027)
const GOVERNMENT_HOLIDAYS = [
  // 2025
  { title: 'New Year Day', date: '2025-01-01', description: 'National Public Holiday' },
  { title: 'Makar Sankranti / Pongal', date: '2025-01-14', description: 'Harvest Festival' },
  { title: 'Republic Day', date: '2025-01-26', description: 'National Holiday — Constitution of India' },
  { title: 'Maha Shivaratri', date: '2025-02-26', description: 'Gazetted / Public Holiday' },
  { title: 'Holi', date: '2025-03-14', description: 'Festival of Colors' },
  { title: 'Eid-ul-Fitr', date: '2025-03-31', description: 'Gazetted Holiday' },
  { title: 'Ram Navami', date: '2025-04-06', description: 'Gazetted Holiday' },
  { title: 'Ambedkar Jayanti', date: '2025-04-14', description: 'Birth Anniversary of Dr. B.R. Ambedkar' },
  { title: 'Good Friday', date: '2025-04-18', description: 'Gazetted Holiday' },
  { title: 'Buddha Purnima', date: '2025-05-12', description: 'Gazetted Holiday' },
  { title: 'Eid-ul-Zuha (Bakrid)', date: '2025-06-07', description: 'Gazetted Holiday' },
  { title: 'Muharram', date: '2025-07-06', description: 'Gazetted Holiday' },
  { title: 'Independence Day', date: '2025-08-15', description: 'National Holiday' },
  { title: 'Janmashtami', date: '2025-08-16', description: 'Gazetted Holiday' },
  { title: 'Milad-un-Nabi', date: '2025-09-05', description: 'Gazetted Holiday' },
  { title: 'Mahatma Gandhi Jayanti', date: '2025-10-02', description: 'National Holiday' },
  { title: 'Dussehra (Vijayadashami)', date: '2025-10-02', description: 'Gazetted Holiday' },
  { title: 'Diwali (Deepavali)', date: '2025-10-20', description: 'Festival of Lights' },
  { title: 'Guru Nanak Jayanti', date: '2025-11-05', description: 'Gazetted Holiday' },
  { title: 'Christmas Day', date: '2025-12-25', description: 'Gazetted Holiday' },

  // 2026
  { title: 'New Year Day', date: '2026-01-01', description: 'Public Holiday' },
  { title: 'Makar Sankranti / Pongal', date: '2026-01-14', description: 'Harvest Festival' },
  { title: 'Republic Day', date: '2026-01-26', description: 'National Holiday — Constitution of India' },
  { title: 'Maha Shivaratri', date: '2026-02-15', description: 'Gazetted / Public Holiday' },
  { title: 'Holi', date: '2026-03-04', description: 'Festival of Colors' },
  { title: 'Ugadi / Gudi Padwa', date: '2026-03-19', description: 'Regional New Year' },
  { title: 'Eid-ul-Fitr', date: '2026-03-21', description: 'Gazetted Holiday' },
  { title: 'Ram Navami', date: '2026-03-26', description: 'Gazetted Holiday' },
  { title: 'Mahavir Jayanti', date: '2026-03-31', description: 'Gazetted Holiday' },
  { title: 'Good Friday', date: '2026-04-03', description: 'Gazetted Holiday' },
  { title: 'Ambedkar Jayanti', date: '2026-04-14', description: 'Birth Anniversary of Dr. B.R. Ambedkar' },
  { title: 'Labour Day (May Day)', date: '2026-05-01', description: 'Public Holiday' },
  { title: 'Buddha Purnima', date: '2026-05-01', description: 'Gazetted Holiday' },
  { title: 'Eid-ul-Zuha (Bakrid)', date: '2026-05-27', description: 'Gazetted Holiday' },
  { title: 'Muharram', date: '2026-06-26', description: 'Gazetted Holiday' },
  { title: 'Independence Day', date: '2026-08-15', description: 'National Holiday' },
  { title: 'Milad-un-Nabi', date: '2026-08-26', description: 'Gazetted Holiday' },
  { title: 'Janmashtami', date: '2026-09-04', description: 'Gazetted Holiday' },
  { title: 'Mahatma Gandhi Jayanti', date: '2026-10-02', description: 'National Holiday' },
  { title: 'Dussehra (Vijayadashami)', date: '2026-10-20', description: 'Gazetted Holiday' },
  { title: 'Diwali (Deepavali)', date: '2026-11-08', description: 'Festival of Lights' },
  { title: 'Guru Nanak Jayanti', date: '2026-11-24', description: 'Gazetted Holiday' },
  { title: 'Christmas Day', date: '2026-12-25', description: 'Gazetted Holiday' },

  // 2027
  { title: 'New Year Day', date: '2027-01-01', description: 'Public Holiday' },
  { title: 'Makar Sankranti / Pongal', date: '2027-01-14', description: 'Harvest Festival' },
  { title: 'Republic Day', date: '2027-01-26', description: 'National Holiday — Constitution of India' },
  { title: 'Maha Shivaratri', date: '2027-03-06', description: 'Gazetted / Public Holiday' },
  { title: 'Eid-ul-Fitr', date: '2027-03-10', description: 'Gazetted Holiday' },
  { title: 'Holi', date: '2027-03-22', description: 'Festival of Colors' },
  { title: 'Good Friday', date: '2027-03-26', description: 'Gazetted Holiday' },
  { title: 'Ambedkar Jayanti', date: '2027-04-14', description: 'Birth Anniversary of Dr. B.R. Ambedkar' },
  { title: 'Ram Navami', date: '2027-04-15', description: 'Gazetted Holiday' },
  { title: 'May Day / Labour Day', date: '2027-05-01', description: 'Public Holiday' },
  { title: 'Eid-ul-Zuha (Bakrid)', date: '2027-05-17', description: 'Gazetted Holiday' },
  { title: 'Buddha Purnima', date: '2027-05-20', description: 'Gazetted Holiday' },
  { title: 'Independence Day', date: '2027-08-15', description: 'National Holiday' },
  { title: 'Janmashtami', date: '2027-08-25', description: 'Gazetted Holiday' },
  { title: 'Mahatma Gandhi Jayanti', date: '2027-10-02', description: 'National Holiday' },
  { title: 'Dussehra (Vijayadashami)', date: '2027-10-09', description: 'Gazetted Holiday' },
  { title: 'Diwali (Deepavali)', date: '2027-10-29', description: 'Festival of Lights' },
  { title: 'Guru Nanak Jayanti', date: '2027-11-14', description: 'Gazetted Holiday' },
  { title: 'Christmas Day', date: '2027-12-25', description: 'Gazetted Holiday' },
];

const categoryStyles = {
  Event: { badge: 'bg-blue-50 text-blue-700 ring-1 ring-blue-200/70', dot: 'bg-blue-500', bar: 'from-blue-500 to-indigo-500' },
  Exam: { badge: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200/70', dot: 'bg-rose-500', bar: 'from-rose-500 to-red-500' },
  Holiday: { badge: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70', dot: 'bg-emerald-500', bar: 'from-emerald-500 to-teal-500' },
  Personal: { badge: 'bg-violet-50 text-violet-700 ring-1 ring-violet-200/70', dot: 'bg-violet-500', bar: 'from-violet-500 to-purple-500' },
  Deadline: { badge: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200/70', dot: 'bg-amber-500', bar: 'from-amber-500 to-orange-500' },
};

const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

const CalendarPage = () => {
  const now = new Date();
  const [events, setEvents] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [error, setError] = useState('');
  const [filterCat, setFilterCat] = useState('All');
  const [selectedYear, setSelectedYear] = useState(String(now.getFullYear()));
  const [selectedMonth, setSelectedMonth] = useState(String(now.getMonth() + 1)); // '0' = all months
  const [showGovHolidays, setShowGovHolidays] = useState(true);
  const [eventForm, setEventForm] = useState({
    title: '',
    description: '',
    startDate: '',
    endDate: '',
    category: 'Event',
    allDay: false,
  });

  const fetchEvents = async () => {
    try {
      setError('');
      const res = await fetch(`${API}/events`, { headers: getAuthHeaders() });
      if (!res.ok) throw new Error('Failed to load events');
      setEvents(await res.json());
    } catch (err) {
      setError(err.message || 'Failed to load events');
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setError('');
      const res = await fetch(`${API}/events`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(eventForm),
      });
      if (!res.ok) throw new Error('Failed to save event');
      setShowModal(false);
      await fetchEvents();
    } catch (err) {
      setError(err.message || 'Failed to save event');
    }
  };

  const openModal = () => {
    setEventForm({
      title: '',
      description: '',
      startDate: '',
      endDate: '',
      category: 'Event',
      allDay: false,
    });
    setShowModal(true);
  };

  const combinedEvents = useMemo(() => {
    const govItems = showGovHolidays
      ? GOVERNMENT_HOLIDAYS.map((h, i) => ({
          _id: `gov-${h.date}-${i}`,
          title: h.title,
          description: h.description,
          startDate: h.date,
          endDate: h.date,
          category: 'Holiday',
          allDay: true,
          isGovHoliday: true,
        }))
      : [];
    return [...events, ...govItems];
  }, [events, showGovHolidays]);

  const filteredEvents = useMemo(() => {
    return combinedEvents
      .filter((ev) => (filterCat === 'All' ? true : ev.category === filterCat))
      .filter((ev) => {
        if (!ev.startDate) return true;
        const [y, m] = ev.startDate.slice(0, 10).split('-');
        if (selectedYear !== 'All' && y !== selectedYear) return false;
        if (selectedMonth !== '0' && Number(m) !== Number(selectedMonth)) return false;
        return true;
      })
      .sort((a, b) => new Date(a.startDate) - new Date(b.startDate));
  }, [combinedEvents, filterCat, selectedYear, selectedMonth]);

  const monthGovCount = useMemo(() => {
    return GOVERNMENT_HOLIDAYS.filter((h) => {
      const [y, m] = h.date.split('-');
      if (selectedYear !== 'All' && y !== selectedYear) return false;
      if (selectedMonth !== '0' && Number(m) !== Number(selectedMonth)) return false;
      return true;
    }).length;
  }, [selectedYear, selectedMonth]);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-rose-500 to-pink-600 p-6 sm:p-7 text-white shadow-lg shadow-rose-500/15">
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Calendar &amp; Holidays</h2>
          <p className="text-rose-100 text-sm mt-1">
            Personal events, exams, deadlines, and government holidays automatically shown by month.
          </p>
        </div>
        <button
          onClick={openModal}
          className="inline-flex items-center justify-center gap-2 bg-white text-rose-600 hover:bg-rose-50 px-5 py-3 rounded-xl font-semibold text-sm shadow-md transition shrink-0"
        >
          <Plus className="w-4 h-4" /> Add Event
        </button>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-2xl">{error}</div>
      )}

      {/* Month / Year / Gov Holidays Controls */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="px-3.5 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 bg-slate-50 outline-none focus:ring-2 focus:ring-rose-500/20"
          >
            {MONTHS.map((label, idx) => (
              <option key={label} value={String(idx)}>
                {label}
              </option>
            ))}
          </select>

          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            className="px-3.5 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 bg-slate-50 outline-none focus:ring-2 focus:ring-rose-500/20"
          >
            <option value="2025">2025</option>
            <option value="2026">2026</option>
            <option value="2027">2027</option>
            <option value="All">All Years</option>
          </select>

          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold">
            <Landmark className="w-3.5 h-3.5" />
            {monthGovCount} Gov Holiday{monthGovCount === 1 ? '' : 's'}
          </span>
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={showGovHolidays}
            onChange={(e) => setShowGovHolidays(e.target.checked)}
            className="w-4 h-4 accent-emerald-600 cursor-pointer"
          />
          Show Government Holidays
        </label>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {['All', ...EVENT_CATEGORIES].map((cat) => (
          <button
            key={cat}
            onClick={() => setFilterCat(cat)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
              filterCat === cat
                ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {cat !== 'All' && (
              <span className={`w-2 h-2 rounded-full ${categoryStyles[cat]?.dot || 'bg-slate-400'}`} />
            )}
            {cat}
          </button>
        ))}
      </div>

      {/* Events Layout */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-4">
          {filteredEvents.length === 0 ? (
            <div className="bg-white p-14 rounded-2xl border border-slate-200/80 shadow-sm text-center">
              <div className="w-16 h-16 rounded-2xl bg-rose-50 text-rose-500 flex items-center justify-center mx-auto mb-4">
                <Calendar className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-1">No events in this month</h3>
              <p className="text-sm text-slate-500 mb-6">
                Pick another month or add your own exam date, deadline, or personal event.
              </p>
              <button
                onClick={openModal}
                className="inline-flex items-center gap-2 bg-gradient-to-r from-rose-500 to-pink-600 text-white px-5 py-2.5 rounded-xl text-sm font-semibold shadow-md transition"
              >
                <Plus className="w-4 h-4" /> Add Event
              </button>
            </div>
          ) : (
            filteredEvents.map((ev) => {
              const style = categoryStyles[ev.category] || categoryStyles.Event;
              const start = ev.startDate ? new Date(`${ev.startDate.slice(0, 10)}T00:00:00`) : null;
              return (
                <div
                  key={ev._id}
                  className={`relative overflow-hidden rounded-2xl border shadow-sm hover:shadow-md transition p-5 flex items-start gap-4 ${
                    ev.isGovHoliday ? 'bg-emerald-50/40 border-emerald-200/80' : 'bg-white border-slate-200/80'
                  }`}
                >
                  <div className={`w-1.5 h-full absolute left-0 top-0 bg-gradient-to-b ${style.bar}`} />
                  {start && (
                    <div
                      className={`w-14 h-14 rounded-xl border flex flex-col items-center justify-center shrink-0 ${
                        ev.isGovHoliday
                          ? 'bg-white border-emerald-200'
                          : 'bg-slate-50 border-slate-200/80'
                      }`}
                    >
                      <span
                        className={`text-[10px] font-bold uppercase ${
                          ev.isGovHoliday ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        {start.toLocaleDateString('en-US', { month: 'short' })}
                      </span>
                      <span className="text-xl font-extrabold text-slate-900 leading-none mt-0.5">
                        {start.getDate()}
                      </span>
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <h3 className="text-base font-bold text-slate-900">{ev.title}</h3>
                      {ev.isGovHoliday ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-bold rounded-full bg-emerald-600 text-white">
                          <Landmark className="w-3 h-3" /> Gov Holiday
                        </span>
                      ) : (
                        <span className={`px-2.5 py-0.5 text-[11px] font-semibold rounded-full ${style.badge}`}>
                          {ev.category}
                        </span>
                      )}
                      {ev.allDay && (
                        <span className="px-2 py-0.5 text-[11px] font-medium rounded-full bg-white border border-slate-200 text-slate-600">
                          All Day
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-slate-500 mb-2">{ev.description || 'No description added.'}</p>
                    <p className="inline-flex items-center gap-1.5 text-xs text-slate-400">
                      <Clock className="w-3.5 h-3.5" />
                      {ev.startDate?.slice(0, 10)}
                      {ev.endDate && ev.endDate.slice(0, 10) !== ev.startDate.slice(0, 10)
                        ? ` → ${ev.endDate.slice(0, 10)}`
                        : ''}
                      {start && ` · ${start.toLocaleDateString('en-US', { weekday: 'long' })}`}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Summary Card */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900 mb-4">
              {selectedMonth === '0' ? 'All Months' : MONTHS[Number(selectedMonth)]}{' '}
              {selectedYear === 'All' ? '' : selectedYear} Summary
            </h3>
            <div className="space-y-3">
              {EVENT_CATEGORIES.map((cat) => {
                const count = filteredEvents.filter((e) => e.category === cat).length;
                return (
                  <div key={cat} className="flex items-center justify-between text-sm">
                    <span className="inline-flex items-center gap-2.5 text-slate-600">
                      <span className={`w-2.5 h-2.5 rounded-full ${categoryStyles[cat].dot}`} />
                      {cat}
                    </span>
                    <span className="font-bold text-slate-900">{count}</span>
                  </div>
                );
              })}
            </div>
            <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-sm">
              <span className="font-medium text-slate-500">Total Shown</span>
              <span className="text-lg font-extrabold text-rose-600">{filteredEvents.length}</span>
            </div>
          </div>

          <div className="bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-200/80 p-5 rounded-2xl text-xs text-emerald-800 leading-relaxed">
            <p className="font-bold flex items-center gap-1.5 mb-1">
              <Landmark className="w-4 h-4" /> Public Holidays Included
            </p>
            National &amp; gazetted Indian government holidays for 2025, 2026, and 2027 are preloaded
            and appear automatically for the selected month.
          </div>
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={() => setShowModal(false)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto border border-slate-200">
            <div className="flex justify-between items-center px-6 py-5 border-b border-slate-100">
              <h2 className="text-lg font-bold text-slate-900">New Personal Event</h2>
              <button onClick={() => setShowModal(false)} className="p-2 hover:bg-slate-100 rounded-xl transition">
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Midterm Exam"
                  value={eventForm.title}
                  onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Description</label>
                <textarea
                  rows="3"
                  placeholder="Location, syllabus, notes..."
                  value={eventForm.description}
                  onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })}
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Start Date *</label>
                  <input
                    type="date"
                    required
                    value={eventForm.startDate}
                    onChange={(e) => setEventForm({ ...eventForm, startDate: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">End Date *</label>
                  <input
                    type="date"
                    required
                    value={eventForm.endDate}
                    onChange={(e) => setEventForm({ ...eventForm, endDate: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Category</label>
                  <select
                    value={eventForm.category}
                    onChange={(e) => setEventForm({ ...eventForm, category: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm bg-white focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 outline-none"
                  >
                    {EVENT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">All Day</label>
                  <select
                    value={eventForm.allDay ? 'yes' : 'no'}
                    onChange={(e) => setEventForm({ ...eventForm, allDay: e.target.value === 'yes' })}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm bg-white focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 outline-none"
                  >
                    <option value="no">No</option>
                    <option value="yes">Yes</option>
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
                  className="px-5 py-2.5 bg-gradient-to-r from-rose-500 to-pink-600 hover:from-rose-400 hover:to-pink-500 text-white text-sm font-semibold rounded-xl shadow-md transition"
                >
                  Save Event
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CalendarPage;
