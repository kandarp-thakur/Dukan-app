import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { pitchesApi } from '../api/endpoints';
import { useAuth } from '../context/AuthContext';
import {
  Presentation,
  Plus,
  ExternalLink,
  Copy,
  Check,
  Trash2,
  Calendar,
  IndianRupee,
  MessageSquare,
} from 'lucide-react';

const EMPTY_FORM = {
  title: '',
  tagline: '',
  problem: '',
  solution: '',
  askAmount: '',
  equityOffered: '',
  stage: 'idea',
};

function formatINR(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount || 0);
}

export default function MyPitches() {
  const { user } = useAuth();
  const [pitches, setPitches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [copiedId, setCopiedId] = useState('');

  const loadPitches = async () => {
    setLoading(true);
    try {
      const data = await pitchesApi.mine();
      setPitches(data.pitches || []);
    } catch {
      setError('Failed to load your pitches.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPitches();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        askAmount: form.askAmount ? Number(form.askAmount) : 0,
      };
      const data = await pitchesApi.create(payload);
      setPitches((prev) => [data.pitch, ...prev]);
      setForm(EMPTY_FORM);
      setShowForm(false);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to publish pitch.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await pitchesApi.remove(id);
      setPitches((prev) => prev.filter((p) => p._id !== id));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete pitch.');
    }
  };

  const handleStatusChange = async (id, status) => {
    try {
      const data = await pitchesApi.update(id, { status });
      setPitches((prev) => prev.map((p) => (p._id === id ? data.pitch : p)));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update status.');
    }
  };

  const handleMeetingAction = async (pitchId, meetingId, status) => {
    try {
      const data = await pitchesApi.updateMeeting(pitchId, meetingId, status);
      setPitches((prev) => prev.map((p) => (p._id === pitchId ? data.pitch : p)));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update meeting.');
    }
  };

  const handleFundingAction = async (pitchId, fundingId, status) => {
    try {
      const data = await pitchesApi.updateFunding(pitchId, fundingId, status);
      setPitches((prev) => prev.map((p) => (p._id === pitchId ? data.pitch : p)));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update funding.');
    }
  };

  const copyShareLink = async (id) => {
    const url = `${window.location.origin}/pitches/${id}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      setTimeout(() => setCopiedId(''), 2000);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  return (
    <div className="space-y-6">
      <div className="glass flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-primary">My Pitch Deck</h1>
          <p className="mt-1 text-sm text-gray-600">
            Write and publish pitches for everyone to see, then manage replies, meetings, and funding pledges.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/pitches" className="btn-ghost">
            <ExternalLink size={16} /> Public Pitch Deck
          </Link>
          <button
            type="button"
            onClick={() => setShowForm((prev) => !prev)}
            className="btn-primary"
          >
            <Plus size={16} /> {showForm ? 'Cancel' : 'New Pitch'}
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {showForm && (
        <form onSubmit={handleCreate} className="glass space-y-4 p-6">
          <h2 className="text-lg font-bold text-primary">Write Your Pitch</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="pitch-title" className="text-sm font-medium text-gray-700">
                Pitch Title
              </label>
              <input
                id="pitch-title"
                type="text"
                required
                className="glass-input mt-1"
                placeholder="e.g. Hyperlocal Kirana Supply Network"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>
            <div>
              <label htmlFor="pitch-stage" className="text-sm font-medium text-gray-700">
                Stage
              </label>
              <select
                id="pitch-stage"
                className="glass-input mt-1"
                value={form.stage}
                onChange={(e) => setForm({ ...form, stage: e.target.value })}
              >
                <option value="idea">Idea</option>
                <option value="mvp">MVP</option>
                <option value="early-revenue">Early Revenue</option>
                <option value="growth">Growth</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="pitch-tagline" className="text-sm font-medium text-gray-700">
              One-Line Tagline
            </label>
            <input
              id="pitch-tagline"
              type="text"
              className="glass-input mt-1"
              placeholder="Summarize your vision in one crisp sentence"
              value={form.tagline}
              onChange={(e) => setForm({ ...form, tagline: e.target.value })}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="pitch-problem" className="text-sm font-medium text-gray-700">
                Problem
              </label>
              <textarea
                id="pitch-problem"
                rows={4}
                className="glass-input mt-1"
                placeholder="What problem are you solving?"
                value={form.problem}
                onChange={(e) => setForm({ ...form, problem: e.target.value })}
              />
            </div>
            <div>
              <label htmlFor="pitch-solution" className="text-sm font-medium text-gray-700">
                Solution
              </label>
              <textarea
                id="pitch-solution"
                rows={4}
                className="glass-input mt-1"
                placeholder="How does your business solve it?"
                value={form.solution}
                onChange={(e) => setForm({ ...form, solution: e.target.value })}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="pitch-ask" className="text-sm font-medium text-gray-700">
                Funding Ask (INR)
              </label>
              <input
                id="pitch-ask"
                type="number"
                min={0}
                className="glass-input mt-1"
                placeholder="e.g. 1000000"
                value={form.askAmount}
                onChange={(e) => setForm({ ...form, askAmount: e.target.value })}
              />
            </div>
            <div>
              <label htmlFor="pitch-equity" className="text-sm font-medium text-gray-700">
                Equity Offered
              </label>
              <input
                id="pitch-equity"
                type="text"
                className="glass-input mt-1"
                placeholder="e.g. 10% or Negotiable"
                value={form.equityOffered}
                onChange={(e) => setForm({ ...form, equityOffered: e.target.value })}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button type="submit" disabled={submitting} className="btn-primary">
              <Presentation size={16} /> {submitting ? 'Publishing...' : 'Publish Pitch'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="glass p-6">
          <div className="skeleton h-6 w-48" />
          <div className="skeleton mt-3 h-4 w-full" />
        </div>
      ) : pitches.length === 0 ? (
        <div className="glass p-10 text-center">
          <Presentation size={36} className="mx-auto text-accent" />
          <h2 className="mt-3 text-lg font-semibold text-gray-800">No pitches yet</h2>
          <p className="mt-1 text-sm text-gray-600">
            Click &ldquo;New Pitch&rdquo; to publish your first pitch deck for investors and users.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {pitches.map((pitch) => (
            <div key={pitch._id} className="glass p-6 space-y-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="badge badge-neutral">{pitch.stage}</span>
                    <select
                      aria-label="Pitch status"
                      className="rounded-full border border-white/70 bg-white/70 px-2.5 py-0.5 text-xs font-semibold text-gray-700"
                      value={pitch.status}
                      onChange={(e) => handleStatusChange(pitch._id, e.target.value)}
                    >
                      <option value="open">open</option>
                      <option value="funded">funded</option>
                      <option value="closed">closed</option>
                    </select>
                  </div>
                  <h2 className="mt-2 text-xl font-bold text-primary">{pitch.title}</h2>
                  {pitch.tagline && <p className="mt-1 text-sm text-gray-600">{pitch.tagline}</p>}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => copyShareLink(pitch._id)}
                    className="btn-ghost px-3 py-1.5 text-xs"
                  >
                    {copiedId === pitch._id ? <Check size={14} /> : <Copy size={14} />}
                    {copiedId === pitch._id ? 'Copied' : 'Copy Link'}
                  </button>
                  <Link to={`/pitches/${pitch._id}`} className="btn-ghost px-3 py-1.5 text-xs">
                    <ExternalLink size={14} /> View
                  </Link>
                  {user?.role === 'owner' && (
                    <button
                      type="button"
                      onClick={() => handleDelete(pitch._id)}
                      className="btn-danger px-3 py-1.5 text-xs"
                      aria-label={`Delete ${pitch.title}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-xl border border-white/60 bg-white/50 p-3">
                  <p className="text-xs text-gray-500">Replies</p>
                  <p className="mt-1 flex items-center gap-1.5 text-lg font-bold text-gray-800">
                    <MessageSquare size={16} className="text-accent" /> {pitch.replies?.length || 0}
                  </p>
                </div>
                <div className="rounded-xl border border-white/60 bg-white/50 p-3">
                  <p className="text-xs text-gray-500">Meeting Requests</p>
                  <p className="mt-1 flex items-center gap-1.5 text-lg font-bold text-gray-800">
                    <Calendar size={16} className="text-accent" /> {pitch.meetings?.length || 0}
                  </p>
                </div>
                <div className="rounded-xl border border-white/60 bg-white/50 p-3">
                  <p className="text-xs text-gray-500">Funding Pledges</p>
                  <p className="mt-1 flex items-center gap-1.5 text-lg font-bold text-green-700">
                    <IndianRupee size={16} />
                    {formatINR(
                      (pitch.fundings || [])
                        .filter((f) => f.status !== 'declined')
                        .reduce((s, f) => s + (f.amount || 0), 0)
                    )}
                  </p>
                </div>
              </div>

              {/* Meeting Requests */}
              {pitch.meetings?.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-sm font-bold text-gray-700">Meeting Requests</h3>
                  <div className="space-y-2">
                    {pitch.meetings.map((m) => (
                      <div
                        key={m._id}
                        className="flex flex-col gap-2 rounded-xl border border-white/60 bg-white/50 p-3 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div>
                          <p className="text-sm font-semibold text-gray-800">
                            {m.name} ({m.email})
                          </p>
                          <p className="text-xs text-gray-600">
                            Proposed: {new Date(m.proposedDate).toLocaleString()}
                            {m.note ? ` · "${m.note}"` : ''}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`badge ${
                              m.status === 'confirmed'
                                ? 'badge-success'
                                : m.status === 'declined'
                                  ? 'badge-danger'
                                  : 'badge-warning'
                            }`}
                          >
                            {m.status}
                          </span>
                          {m.status === 'pending' && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleMeetingAction(pitch._id, m._id, 'confirmed')}
                                className="btn-primary px-2.5 py-1 text-xs"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => handleMeetingAction(pitch._id, m._id, 'declined')}
                                className="btn-ghost px-2.5 py-1 text-xs"
                              >
                                Decline
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Funding Pledges */}
              {pitch.fundings?.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-sm font-bold text-gray-700">Funding Pledges</h3>
                  <div className="space-y-2">
                    {pitch.fundings.map((f) => (
                      <div
                        key={f._id}
                        className="flex flex-col gap-2 rounded-xl border border-white/60 bg-white/50 p-3 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div>
                          <p className="text-sm font-semibold text-gray-800">
                            {f.investorName} ({f.investorEmail}) — {formatINR(f.amount)}
                            {f.equityRequested ? ` for ${f.equityRequested}` : ''}
                          </p>
                          {f.note && <p className="text-xs text-gray-600">{f.note}</p>}
                        </div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`badge ${
                              f.status === 'accepted'
                                ? 'badge-success'
                                : f.status === 'declined'
                                  ? 'badge-danger'
                                  : 'badge-warning'
                            }`}
                          >
                            {f.status}
                          </span>
                          {f.status === 'pledged' && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleFundingAction(pitch._id, f._id, 'accepted')}
                                className="btn-primary px-2.5 py-1 text-xs"
                              >
                                Accept
                              </button>
                              <button
                                type="button"
                                onClick={() => handleFundingAction(pitch._id, f._id, 'declined')}
                                className="btn-ghost px-2.5 py-1 text-xs"
                              >
                                Decline
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
