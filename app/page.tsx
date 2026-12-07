'use client';

import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowUpDown,
  CalendarDays,
  CheckCircle2,
  Download,
  IndianRupee,
  Leaf,
  MapPin,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';

interface Booking {
  event_date: string;
  party_name: string;
  purpose: string;
  address: string;
  amount: string;
}

type SortOption = 'date-asc' | 'date-desc' | 'amount-desc' | 'amount-asc';

const emptyForm = {
  party_name: '',
  event_date: '',
  purpose: '',
  address: '',
  amount: '',
};

const fieldClass =
  'w-full min-h-14 rounded-2xl border-2 border-emerald-950/15 bg-white px-4 text-lg text-emerald-950 shadow-sm outline-none transition placeholder:text-emerald-900/35 focus:border-[#c4a35a] focus:ring-4 focus:ring-[#c4a35a]/30';

function eventDate(dateString: string) {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return null;
  return date;
}

function formatDate(dateString: string) {
  const date = eventDate(dateString);
  if (!date) return String(dateString);
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function csvDate(dateString: string) {
  const date = eventDate(dateString);
  if (!date) return String(dateString).split('T')[0];
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function formatAmount(amount: string | number) {
  const value = Number(amount);
  if (Number.isNaN(value)) return `₹${amount}`;
  const whole = Number.isInteger(value);
  return `₹${value.toLocaleString('en-IN', {
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: whole ? 0 : 2,
  })}`;
}

export default function Home() {
  const [activeTab, setActiveTab] = useState<'add' | 'view'>('add');
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('date-asc');
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const [formData, setFormData] = useState(emptyForm);

  const [editingOriginalDate, setEditingOriginalDate] = useState<string | null>(null);
  const [editFormData, setEditFormData] = useState(emptyForm);
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [deletingDate, setDeletingDate] = useState<string | null>(null);

  const fetchBookings = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/bookings');
      if (res.ok) {
        const data = await res.json();
        setBookings(Array.isArray(data) ? data : []);
      }
    } catch {
      console.error('Failed to fetch bookings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'view') {
      fetchBookings();
    }
  }, [activeTab]);

  const visibleBookings = useMemo(() => {
    const query = search.trim().toLowerCase();
    const sorted = [...bookings].sort((a, b) => {
      if (sortBy === 'date-asc') {
        return (eventDate(a.event_date)?.getTime() ?? 0) - (eventDate(b.event_date)?.getTime() ?? 0);
      }
      if (sortBy === 'date-desc') {
        return (eventDate(b.event_date)?.getTime() ?? 0) - (eventDate(a.event_date)?.getTime() ?? 0);
      }
      if (sortBy === 'amount-desc') {
        return Number(b.amount) - Number(a.amount);
      }
      return Number(a.amount) - Number(b.amount);
    });

    return sorted.filter((booking) => {
      if (selectedDate && csvDate(booking.event_date) !== selectedDate) {
        return false;
      }
      if (!query) return true;
      const party = String(booking.party_name).toLowerCase();
      const purpose = String(booking.purpose).toLowerCase();
      return party.includes(query) || purpose.includes(query);
    });
  }, [bookings, search, selectedDate, sortBy]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setStatusMessage(null);

    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      const data = await res.json();

      if (!res.ok) {
        setStatusMessage({
          type: 'error',
          text: data.error || 'Something went wrong.',
        });
      } else {
        setStatusMessage({ type: 'success', text: 'Booking saved successfully.' });
        setFormData(emptyForm);
      }
    } catch {
      setStatusMessage({ type: 'error', text: 'Network error. Please try again.' });
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = (booking: Booking) => {
    const formattedDate = csvDate(booking.event_date);
    setEditingOriginalDate(formattedDate);
    setEditFormData({
      party_name: booking.party_name,
      event_date: formattedDate,
      purpose: booking.purpose,
      address: booking.address,
      amount: String(booking.amount),
    });
    setEditError(null);
  };

  const closeEditModal = () => {
    setEditingOriginalDate(null);
    setEditError(null);
  };

  const handleEditSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingOriginalDate) return;
    setEditSubmitting(true);
    setEditError(null);

    try {
      const res = await fetch('/api/bookings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          original_date: editingOriginalDate,
          ...editFormData,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setEditError(data.error || 'Could not update booking.');
      } else {
        closeEditModal();
        fetchBookings();
      }
    } catch {
      setEditError('Network error. Please try again.');
    } finally {
      setEditSubmitting(false);
    }
  };

  const handleDelete = async (booking: Booking) => {
    const dateKey = csvDate(booking.event_date);
    const confirmed = window.confirm(
      `Delete booking for "${booking.party_name}" on ${formatDate(booking.event_date)}?`
    );
    if (!confirmed) return;

    setDeletingDate(dateKey);
    try {
      const res = await fetch(`/api/bookings?date=${encodeURIComponent(dateKey)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setBookings((prev) => prev.filter((b) => csvDate(b.event_date) !== dateKey));
      } else {
        const data = await res.json();
        alert(data.error || 'Could not delete booking.');
      }
    } catch {
      alert('Network error. Please try again.');
    } finally {
      setDeletingDate(null);
    }
  };

  const downloadExcel = () => {
    if (visibleBookings.length === 0) return;

    const headers = ['Date of Function', 'Party Name', 'Purpose', 'Address', 'Amount'];
    const rows = visibleBookings.map((booking) => [
      csvDate(booking.event_date),
      `"${String(booking.party_name).replace(/"/g, '""')}"`,
      `"${String(booking.purpose).replace(/"/g, '""')}"`,
      `"${String(booking.address).replace(/"/g, '""')}"`,
      booking.amount,
    ]);

    const csv = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'Ashiyana_Garden_Bookings.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const renderStatusBanner = () => {
    if (!statusMessage) return null;
    return (
      <div
        role="alert"
        className={`flex items-start gap-3 rounded-2xl border-2 p-4 text-base font-semibold md:text-lg ${
          statusMessage.type === 'success'
            ? 'border-emerald-600 bg-emerald-100 text-emerald-900'
            : 'border-red-600 bg-red-50 text-red-800'
        }`}
      >
        {statusMessage.type === 'success' ? (
          <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0" aria-hidden="true" />
        ) : (
          <AlertCircle className="mt-0.5 h-6 w-6 shrink-0" aria-hidden="true" />
        )}
        <span>{statusMessage.text}</span>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#f6f1e7] text-[#1a2e24]">
      <div className="px-4 pt-4 md:px-0 md:pt-8">
        <section className="relative mx-auto min-h-[240px] w-full overflow-hidden rounded-3xl shadow-xl md:min-h-[300px] md:w-3/4">
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: "url('/garden.jpg')" }}
            role="img"
            aria-label="Ashiyana Garden"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#041910]/88 via-[#0f3d2e]/72 to-[#041910]/35" />
          <div className="relative flex h-full min-h-[240px] flex-col justify-end px-6 py-8 md:min-h-[300px] md:px-12 md:py-10">
            <p className="mb-3 inline-flex w-fit items-center gap-2 rounded-full border border-[#c4a35a]/70 bg-black/25 px-3 py-1 text-sm font-medium tracking-wide text-[#f3e2b3]">
              <Leaf className="h-4 w-4" aria-hidden="true" />
              Staff Booking Portal
            </p>
            <h1 className="text-4xl font-bold tracking-tight text-white drop-shadow-md md:text-6xl">
              Ashiyana Garden
            </h1>
            <p className="mt-2 text-lg font-medium text-[#f6f1e7] md:text-2xl">
              Event &amp; Booking Manager
            </p>
          </div>
        </section>
      </div>

      <main className="mx-auto w-full px-4 py-6 md:w-3/4 md:px-0 md:py-8">
        <div className="sticky top-3 z-20 mb-6 grid grid-cols-2 gap-2 rounded-2xl border border-emerald-950/10 bg-[#fffdf8]/95 p-2 shadow-md backdrop-blur md:static">
          <button
            type="button"
            onClick={() => {
              setActiveTab('add');
              setStatusMessage(null);
            }}
            className={`flex min-h-14 items-center justify-center gap-2 rounded-xl text-base font-semibold transition md:text-lg ${
              activeTab === 'add'
                ? 'bg-[#0f3d2e] text-white shadow-sm'
                : 'text-emerald-900 hover:bg-emerald-950/5'
            }`}
          >
            <Plus className="h-5 w-5" aria-hidden="true" />
            New Booking
          </button>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              setActiveTab('view');
            }}
            className={`flex min-h-14 items-center justify-center gap-2 rounded-xl text-base font-semibold transition md:text-lg ${
              activeTab === 'view'
                ? 'bg-[#0f3d2e] text-white shadow-sm'
                : 'text-emerald-900 hover:bg-emerald-950/5'
            }`}
          >
            <CalendarDays className="h-5 w-5" aria-hidden="true" />
            All Bookings
          </button>
        </div>

        {activeTab === 'add' && (
          <section className="rounded-3xl border border-[#c4a35a]/35 bg-[#fffdf8] p-5 shadow-lg md:p-8">
            <h2 className="text-2xl font-bold text-[#0f3d2e]">New Booking</h2>
            <p className="mt-1 text-base text-emerald-900/70">
              Fill in the details and save.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              <div>
                <label htmlFor="party_name" className="mb-2 block text-base font-semibold">
                  Party Name
                </label>
                <input
                  id="party_name"
                  type="text"
                  required
                  value={formData.party_name}
                  onChange={(e) => setFormData({ ...formData, party_name: e.target.value })}
                  placeholder="Enter party name"
                  className={fieldClass}
                />
              </div>

              <div>
                <label htmlFor="event_date" className="mb-2 block text-base font-semibold">
                  Date of Function
                </label>
                <input
                  id="event_date"
                  type="date"
                  required
                  value={formData.event_date}
                  onChange={(e) => setFormData({ ...formData, event_date: e.target.value })}
                  className={fieldClass}
                />
              </div>

              <div>
                <label htmlFor="purpose" className="mb-2 block text-base font-semibold">
                  Purpose
                </label>
                <input
                  id="purpose"
                  type="text"
                  required
                  value={formData.purpose}
                  onChange={(e) => setFormData({ ...formData, purpose: e.target.value })}
                  placeholder="Wedding, reception, birthday"
                  className={fieldClass}
                />
              </div>

              <div>
                <label htmlFor="address" className="mb-2 block text-base font-semibold">
                  Address
                </label>
                <textarea
                  id="address"
                  required
                  rows={3}
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="Enter full address"
                  className={`${fieldClass} min-h-28 py-3`}
                />
              </div>

              <div>
                <label htmlFor="amount" className="mb-2 block text-base font-semibold">
                  Amount (₹)
                </label>
                <input
                  id="amount"
                  type="number"
                  required
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                  placeholder="Enter amount"
                  className={fieldClass}
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex min-h-16 w-full items-center justify-center gap-2 rounded-2xl bg-[#0f3d2e] text-lg font-bold text-white shadow-md transition hover:bg-[#0a2e22] disabled:opacity-60"
              >
                {submitting ? 'Saving...' : 'Save Booking'}
              </button>

              {statusMessage && <div className="pt-1">{renderStatusBanner()}</div>}
            </form>
          </section>
        )}

        {activeTab === 'view' && (
          <section className="rounded-3xl border border-[#c4a35a]/35 bg-[#fffdf8] shadow-lg">
            <div className="flex flex-col gap-4 border-b border-emerald-950/10 p-5 md:flex-row md:items-end md:justify-between md:p-6">
              <div>
                <h2 className="text-2xl font-bold text-[#0f3d2e]">All Bookings</h2>
                <p className="mt-1 text-base text-emerald-900/70">
                  {loading ? 'Loading bookings...' : `${visibleBookings.length} shown`}
                </p>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="relative">
                  <ArrowUpDown
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-emerald-900/60"
                    aria-hidden="true"
                  />
                  <select
                    aria-label="Sort bookings"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortOption)}
                    className="min-h-14 w-full appearance-none rounded-2xl border-2 border-emerald-950/15 bg-white py-2 pr-8 pl-10 text-base font-semibold text-emerald-950 shadow-sm outline-none transition focus:border-[#c4a35a] sm:w-auto"
                  >
                    <option value="date-asc">Date: Earliest first</option>
                    <option value="date-desc">Date: Latest first</option>
                    <option value="amount-desc">Amount: High to Low</option>
                    <option value="amount-asc">Amount: Low to High</option>
                  </select>
                </div>
                <button
                  type="button"
                  onClick={downloadExcel}
                  disabled={visibleBookings.length === 0}
                  className="flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-[#c4a35a] px-5 text-base font-bold text-[#1a2e24] shadow-md transition hover:bg-[#b8923f] disabled:opacity-40"
                >
                  <Download className="h-5 w-5" aria-hidden="true" />
                  Download Excel
                </button>
              </div>
            </div>

            <div className="grid gap-4 p-5 md:grid-cols-[1fr_260px] md:px-6">
              <div>
                <label htmlFor="booking-search" className="mb-2 block text-base font-semibold">
                  Search
                </label>
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-emerald-900/45"
                    aria-hidden="true"
                  />
                  <input
                    id="booking-search"
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search by party name or purpose"
                    className={`${fieldClass} pl-12`}
                  />
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label htmlFor="booking-date-filter" className="block text-base font-semibold">
                    Check Date
                  </label>
                  {selectedDate && (
                    <button
                      type="button"
                      onClick={() => setSelectedDate('')}
                      className="text-sm font-semibold text-emerald-800 underline hover:text-emerald-950"
                    >
                      Clear
                    </button>
                  )}
                </div>
                <input
                  id="booking-date-filter"
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className={fieldClass}
                />
              </div>
            </div>

            {loading ? (
              <p className="px-5 pb-8 text-center text-lg text-emerald-900/70 md:px-6">
                Loading bookings...
              </p>
            ) : bookings.length === 0 ? (
              <p className="px-5 pb-8 text-center text-lg text-emerald-900/70 md:px-6">
                No bookings found yet.
              </p>
            ) : visibleBookings.length === 0 ? (
              <p className="px-5 pb-8 text-center text-lg text-emerald-900/70 md:px-6">
                {selectedDate
                  ? `No booking on ${formatDate(selectedDate)}.`
                  : 'No bookings match your search.'}
              </p>
            ) : (
              <>
                <ul className="space-y-3 px-5 pb-5 md:hidden">
                  {visibleBookings.map((booking) => {
                    const dateKey = csvDate(booking.event_date);
                    return (
                      <li
                        key={booking.event_date}
                        className="rounded-2xl border border-emerald-950/10 bg-white p-4 shadow-sm"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <p className="text-lg font-bold text-[#0f3d2e]">
                            {booking.party_name}
                          </p>
                          <p className="shrink-0 text-lg font-bold text-[#8c6b2f]">
                            {formatAmount(booking.amount)}
                          </p>
                        </div>
                        <p className="mt-2 flex items-center gap-2 text-base font-medium">
                          <CalendarDays className="h-4 w-4 text-[#c4a35a]" aria-hidden="true" />
                          {formatDate(booking.event_date)}
                        </p>
                        <p className="mt-1 flex items-center gap-2 text-base">
                          <Users className="h-4 w-4 text-[#c4a35a]" aria-hidden="true" />
                          {booking.purpose}
                        </p>
                        <p className="mt-1 flex items-start gap-2 text-base text-emerald-950/80">
                          <MapPin className="mt-1 h-4 w-4 shrink-0 text-[#c4a35a]" aria-hidden="true" />
                          {booking.address}
                        </p>
                        <div className="mt-4 flex gap-2 border-t border-emerald-950/10 pt-3">
                          <button
                            type="button"
                            onClick={() => openEditModal(booking)}
                            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-emerald-900/20 bg-emerald-50 py-2.5 text-sm font-semibold text-emerald-900 transition hover:bg-emerald-100"
                          >
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(booking)}
                            disabled={deletingDate === dateKey}
                            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-50"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                            {deletingDate === dateKey ? 'Deleting...' : 'Delete'}
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>

                <div className="hidden overflow-x-auto px-2 pb-4 md:block">
                  <table className="w-full border-collapse text-left">
                    <thead>
                      <tr className="border-y border-emerald-950/10 text-sm uppercase tracking-wide text-emerald-900/70">
                        <th className="px-4 py-3 font-semibold">Date</th>
                        <th className="px-4 py-3 font-semibold">Party Name</th>
                        <th className="px-4 py-3 font-semibold">Purpose</th>
                        <th className="px-4 py-3 font-semibold">Address</th>
                        <th className="px-4 py-3 text-right font-semibold">
                          <span className="inline-flex items-center gap-1">
                            <IndianRupee className="h-4 w-4" aria-hidden="true" />
                            Amount
                          </span>
                        </th>
                        <th className="px-4 py-3 text-right font-semibold">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="text-base">
                      {visibleBookings.map((booking) => {
                        const dateKey = csvDate(booking.event_date);
                        return (
                          <tr
                            key={booking.event_date}
                            className="border-b border-emerald-950/10 last:border-0 hover:bg-[#f6f1e7]/80"
                          >
                            <td className="px-4 py-4 font-semibold whitespace-nowrap">
                              {formatDate(booking.event_date)}
                            </td>
                            <td className="px-4 py-4">{booking.party_name}</td>
                            <td className="px-4 py-4">{booking.purpose}</td>
                            <td className="px-4 py-4">{booking.address}</td>
                            <td className="px-4 py-4 text-right font-bold whitespace-nowrap text-[#8c6b2f]">
                              {formatAmount(booking.amount)}
                            </td>
                            <td className="px-4 py-4 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => openEditModal(booking)}
                                  className="inline-flex items-center gap-1 rounded-xl border border-emerald-900/20 bg-emerald-50 px-3 py-1.5 text-sm font-semibold text-emerald-900 transition hover:bg-emerald-100"
                                >
                                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDelete(booking)}
                                  disabled={deletingDate === dateKey}
                                  className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3 py-1.5 text-sm font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-50"
                                >
                                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                  Delete
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </section>
        )}
      </main>

      {editingOriginalDate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-[#c4a35a]/40 bg-[#fffdf8] p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold text-[#0f3d2e]">Edit Booking</h3>
              <button
                type="button"
                onClick={closeEditModal}
                aria-label="Close modal"
                className="rounded-xl p-2 text-emerald-900/60 transition hover:bg-emerald-950/5 hover:text-emerald-950"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {editError && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2.5 rounded-2xl border-2 border-red-600 bg-red-50 p-3.5 text-sm font-semibold text-red-800"
              >
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                <span>{editError}</span>
              </div>
            )}

            <form onSubmit={handleEditSubmit} className="mt-5 space-y-4">
              <div>
                <label htmlFor="edit_party_name" className="mb-1.5 block text-sm font-semibold">
                  Party Name
                </label>
                <input
                  id="edit_party_name"
                  type="text"
                  required
                  value={editFormData.party_name}
                  onChange={(e) => setEditFormData({ ...editFormData, party_name: e.target.value })}
                  className={fieldClass}
                />
              </div>

              <div>
                <label htmlFor="edit_event_date" className="mb-1.5 block text-sm font-semibold">
                  Date of Function
                </label>
                <input
                  id="edit_event_date"
                  type="date"
                  required
                  value={editFormData.event_date}
                  onChange={(e) => setEditFormData({ ...editFormData, event_date: e.target.value })}
                  className={fieldClass}
                />
              </div>

              <div>
                <label htmlFor="edit_purpose" className="mb-1.5 block text-sm font-semibold">
                  Purpose
                </label>
                <input
                  id="edit_purpose"
                  type="text"
                  required
                  value={editFormData.purpose}
                  onChange={(e) => setEditFormData({ ...editFormData, purpose: e.target.value })}
                  className={fieldClass}
                />
              </div>

              <div>
                <label htmlFor="edit_address" className="mb-1.5 block text-sm font-semibold">
                  Address
                </label>
                <textarea
                  id="edit_address"
                  required
                  rows={2}
                  value={editFormData.address}
                  onChange={(e) => setEditFormData({ ...editFormData, address: e.target.value })}
                  className={`${fieldClass} min-h-24 py-3`}
                />
              </div>

              <div>
                <label htmlFor="edit_amount" className="mb-1.5 block text-sm font-semibold">
                  Amount (₹)
                </label>
                <input
                  id="edit_amount"
                  type="number"
                  required
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  value={editFormData.amount}
                  onChange={(e) => setEditFormData({ ...editFormData, amount: e.target.value })}
                  className={fieldClass}
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeEditModal}
                  className="min-h-14 flex-1 rounded-2xl border-2 border-emerald-950/15 bg-white text-base font-bold text-emerald-950 transition hover:bg-emerald-950/5"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editSubmitting}
                  className="min-h-14 flex-1 rounded-2xl bg-[#0f3d2e] text-base font-bold text-white shadow-md transition hover:bg-[#0a2e22] disabled:opacity-60"
                >
                  {editSubmitting ? 'Updating...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}