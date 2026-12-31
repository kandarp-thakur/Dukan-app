import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { publicApi } from '../api/endpoints';
import { useAuth } from '../context/AuthContext';
import {
  ArrowLeft,
  MessageSquare,
  Calendar,
  IndianRupee,
  Send,
  CheckCircle2,
  Building2,
} from 'lucide-react';

const STAGE_LABELS = {
  idea: 'Idea',
  mvp: 'MVP',
  'early-revenue': 'Early Revenue',
  growth: 'Growth',
};

function formatINR(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount || 0);
}

export default function PitchDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [pitch, setPitch] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('reply');
  const [feedback, setFeedback] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [replyForm, setReplyForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    message: '',
  });
  const [meetingForm, setMeetingForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    proposedDate: '',
    note: '',
  });
  const [fundingForm, setFundingForm] = useState({
    investorName: user?.name || '',
    investorEmail: user?.email || '',
    amount: '',
    equityRequested: '',
    note: '',
  });

  useEffect(() => {
    let active = true;
    setLoading(true);
    publicApi
      .getPitch(id)
      .then((data) => {
        if (active) setPitch(data.pitch);
      })
      .catch(() => {
        if (active) setError('Pitch not found.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const handleReply = async (e) => {
    e.preventDefault();
    setFeedback('');
    setError('');
    setSubmitting(true);
    try {
      const data = await publicApi.replyToPitch(id, replyForm);
      setPitch(data.pitch);
      setReplyForm((prev) => ({ ...prev, message: '' }));
      setFeedback('Your reply has been posted.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to post reply.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleMeeting = async (e) => {
    e.preventDefault();
    setFeedback('');
    setError('');
    setSubmitting(true);
    try {
      const data = await publicApi.requestMeeting(id, meetingForm);
      setPitch(data.pitch);
      setMeetingForm((prev) => ({ ...prev, proposedDate: '', note: '' }));
      setFeedback('Meeting request sent to the founder.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit meeting request.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleFunding = async (e) => {
    e.preventDefault();
    setFeedback('');
    setError('');
    setSubmitting(true);
    try {
      const data = await publicApi.pledgeFunding(id, {
        ...fundingForm,
        amount: Number(fundingForm.amount),
      });
      setPitch(data.pitch);
      setFundingForm((prev) => ({ ...prev, amount: '', equityRequested: '', note: '' }));
      setFeedback('Funding pledge submitted! The founder can review it in their Pitch Deck.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit funding pledge.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 pb-16 pt-24">
        <div className="glass p-8">
          <div className="skeleton h-8 w-2/3" />
          <div className="skeleton mt-4 h-4 w-full" />
          <div className="skeleton mt-2 h-4 w-5/6" />
        </div>
      </div>
    );
  }

  if (!pitch) {
    return (
      <div className="mx-auto max-w-4xl px-4 pb-16 pt-24">
        <div className="glass p-8 text-center">
          <p className="text-lg font-semibold text-gray-800">{error || 'Pitch not found.'}</p>
          <Link to="/pitches" className="btn-primary mt-4">
            Back to Pitch Deck
          </Link>
        </div>
      </div>
    );
  }

  const progressPct =
    pitch.askAmount > 0 ? Math.min(100, Math.round((pitch.totalPledged / pitch.askAmount) * 100)) : 0;

  return (
    <div className="mx-auto max-w-4xl px-4 pb-16 pt-24">
      <Link to="/pitches" className="btn-ghost mb-4 inline-flex">
        <ArrowLeft size={16} /> All Pitches
      </Link>

      <div className="glass p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-2">
          <span className="badge badge-neutral">{STAGE_LABELS[pitch.stage] || pitch.stage}</span>
          <span className={`badge ${pitch.status === 'open' ? 'badge-success' : 'badge-warning'}`}>
            {pitch.status}
          </span>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-gray-600">
            <Building2 size={14} /> {pitch.businessName} · {pitch.authorName}
          </span>
        </div>

        <h1 className="mt-3 text-3xl font-bold text-primary">{pitch.title}</h1>
        {pitch.tagline && <p className="mt-2 text-base text-gray-700">{pitch.tagline}</p>}

        <div className="mt-6 grid gap-4 rounded-2xl border border-white/60 bg-white/50 p-4 sm:grid-cols-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-gray-500">Funding Ask</p>
            <p className="mt-1 text-xl font-bold text-primary">
              {pitch.askAmount > 0 ? formatINR(pitch.askAmount) : 'Flexible'}
            </p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-gray-500">Equity Offered</p>
            <p className="mt-1 text-xl font-bold text-gray-800">{pitch.equityOffered || 'Negotiable'}</p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-gray-500">Pledged So Far</p>
            <p className="mt-1 text-xl font-bold text-green-700">{formatINR(pitch.totalPledged)}</p>
          </div>
        </div>

        {pitch.askAmount > 0 && (
          <div className="mt-4">
            <div className="flex justify-between text-xs font-medium text-gray-600">
              <span>Funding progress</span>
              <span>{progressPct}%</span>
            </div>
            <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-white/70">
              <div
                className="h-full rounded-full bg-gradient-to-r from-primary to-accent transition-all"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}

        {(pitch.problem || pitch.solution) && (
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            {pitch.problem && (
              <div className="rounded-2xl border border-white/60 bg-white/40 p-4">
                <h2 className="text-sm font-bold uppercase tracking-wide text-primary">The Problem</h2>
                <p className="mt-2 whitespace-pre-line text-sm text-gray-700">{pitch.problem}</p>
              </div>
            )}
            {pitch.solution && (
              <div className="rounded-2xl border border-white/60 bg-white/40 p-4">
                <h2 className="text-sm font-bold uppercase tracking-wide text-primary">Our Solution</h2>
                <p className="mt-2 whitespace-pre-line text-sm text-gray-700">{pitch.solution}</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Interactive Actions: Reply, Set Meeting, Provide Funding */}
      <div className="glass mt-6 p-6 sm:p-8">
        <div className="flex flex-wrap gap-2 border-b border-white/60 pb-4">
          <button
            type="button"
            onClick={() => {
              setActiveTab('reply');
              setFeedback('');
              setError('');
            }}
            className={activeTab === 'reply' ? 'btn-primary' : 'btn-ghost'}
          >
            <MessageSquare size={16} /> Reply ({pitch.repliesCount})
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('meeting');
              setFeedback('');
              setError('');
            }}
            className={activeTab === 'meeting' ? 'btn-primary' : 'btn-ghost'}
          >
            <Calendar size={16} /> Set Meeting ({pitch.meetingsCount})
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('funding');
              setFeedback('');
              setError('');
            }}
            className={activeTab === 'funding' ? 'btn-primary' : 'btn-ghost'}
          >
            <IndianRupee size={16} /> Provide Funding ({pitch.fundingsCount})
          </button>
        </div>

        {feedback && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 px-4 py-2.5 text-sm text-green-700">
            <CheckCircle2 size={16} /> {feedback}
          </div>
        )}
        {error && (
          <div role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
            {error}
          </div>
        )}

        {activeTab === 'reply' && (
          <div className="mt-6 space-y-6">
            <form onSubmit={handleReply} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="reply-name" className="text-sm font-medium text-gray-700">
                    Your Name
                  </label>
                  <input
                    id="reply-name"
                    type="text"
                    required
                    className="glass-input mt-1"
                    value={replyForm.name}
                    onChange={(e) => setReplyForm({ ...replyForm, name: e.target.value })}
                  />
                </div>
                <div>
                  <label htmlFor="reply-email" className="text-sm font-medium text-gray-700">
                    Email (optional)
                  </label>
                  <input
                    id="reply-email"
                    type="email"
                    className="glass-input mt-1"
                    value={replyForm.email}
                    onChange={(e) => setReplyForm({ ...replyForm, email: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <label htmlFor="reply-message" className="text-sm font-medium text-gray-700">
                  Reply / Question
                </label>
                <textarea
                  id="reply-message"
                  rows={3}
                  required
                  className="glass-input mt-1"
                  placeholder="Share feedback, ask a question, or express interest..."
                  value={replyForm.message}
                  onChange={(e) => setReplyForm({ ...replyForm, message: e.target.value })}
                />
              </div>
              <button type="submit" disabled={submitting} className="btn-primary">
                <Send size={16} /> {submitting ? 'Posting...' : 'Post Reply'}
              </button>
            </form>

            <div className="space-y-3 border-t border-white/60 pt-5">
              <h3 className="text-sm font-bold text-gray-700">
                Replies ({pitch.replies?.length || 0})
              </h3>
              {(!pitch.replies || pitch.replies.length === 0) ? (
                <p className="text-sm text-gray-500">No replies yet. Start the conversation!</p>
              ) : (
                pitch.replies.map((r) => (
                  <div key={r._id} className="rounded-xl border border-white/60 bg-white/50 p-4">
                    <div className="flex items-center justify-between text-xs text-gray-500">
                      <span className="font-semibold text-gray-800">{r.name}</span>
                      <span>{new Date(r.createdAt).toLocaleString()}</span>
                    </div>
                    <p className="mt-1.5 whitespace-pre-line text-sm text-gray-700">{r.message}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {activeTab === 'meeting' && (
          <form onSubmit={handleMeeting} className="mt-6 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="meeting-name" className="text-sm font-medium text-gray-700">
                  Your Name
                </label>
                <input
                  id="meeting-name"
                  type="text"
                  required
                  className="glass-input mt-1"
                  value={meetingForm.name}
                  onChange={(e) => setMeetingForm({ ...meetingForm, name: e.target.value })}
                />
              </div>
              <div>
                <label htmlFor="meeting-email" className="text-sm font-medium text-gray-700">
                  Your Email
                </label>
                <input
                  id="meeting-email"
                  type="email"
                  required
                  className="glass-input mt-1"
                  value={meetingForm.email}
                  onChange={(e) => setMeetingForm({ ...meetingForm, email: e.target.value })}
                />
              </div>
            </div>
            <div>
              <label htmlFor="meeting-date" className="text-sm font-medium text-gray-700">
                Proposed Date &amp; Time
              </label>
              <input
                id="meeting-date"
                type="datetime-local"
                required
                className="glass-input mt-1"
                value={meetingForm.proposedDate}
                onChange={(e) => setMeetingForm({ ...meetingForm, proposedDate: e.target.value })}
              />
            </div>
            <div>
              <label htmlFor="meeting-note" className="text-sm font-medium text-gray-700">
                Agenda / Note
              </label>
              <textarea
                id="meeting-note"
                rows={3}
                className="glass-input mt-1"
                placeholder="Share what you'd like to discuss or a preferred video call link..."
                value={meetingForm.note}
                onChange={(e) => setMeetingForm({ ...meetingForm, note: e.target.value })}
              />
            </div>
            <button type="submit" disabled={submitting || pitch.status === 'closed'} className="btn-primary">
              <Calendar size={16} /> {submitting ? 'Sending...' : 'Request Meeting'}
            </button>
          </form>
        )}

        {activeTab === 'funding' && (
          <form onSubmit={handleFunding} className="mt-6 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="funding-name" className="text-sm font-medium text-gray-700">
                  Investor / Organization Name
                </label>
                <input
                  id="funding-name"
                  type="text"
                  required
                  className="glass-input mt-1"
                  value={fundingForm.investorName}
                  onChange={(e) => setFundingForm({ ...fundingForm, investorName: e.target.value })}
                />
              </div>
              <div>
                <label htmlFor="funding-email" className="text-sm font-medium text-gray-700">
                  Contact Email
                </label>
                <input
                  id="funding-email"
                  type="email"
                  required
                  className="glass-input mt-1"
                  value={fundingForm.investorEmail}
                  onChange={(e) => setFundingForm({ ...fundingForm, investorEmail: e.target.value })}
                />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="funding-amount" className="text-sm font-medium text-gray-700">
                  Funding Amount (INR)
                </label>
                <input
                  id="funding-amount"
                  type="number"
                  min={1}
                  required
                  className="glass-input mt-1"
                  placeholder="e.g. 500000"
                  value={fundingForm.amount}
                  onChange={(e) => setFundingForm({ ...fundingForm, amount: e.target.value })}
                />
              </div>
              <div>
                <label htmlFor="funding-equity" className="text-sm font-medium text-gray-700">
                  Equity / Terms Requested (optional)
                </label>
                <input
                  id="funding-equity"
                  type="text"
                  className="glass-input mt-1"
                  placeholder="e.g. 10% equity or debt note"
                  value={fundingForm.equityRequested}
                  onChange={(e) =>
                    setFundingForm({ ...fundingForm, equityRequested: e.target.value })
                  }
                />
              </div>
            </div>
            <div>
              <label htmlFor="funding-note" className="text-sm font-medium text-gray-700">
                Terms / Message
              </label>
              <textarea
                id="funding-note"
                rows={3}
                className="glass-input mt-1"
                placeholder="Any conditions, timeline, or next steps..."
                value={fundingForm.note}
                onChange={(e) => setFundingForm({ ...fundingForm, note: e.target.value })}
              />
            </div>
            <button type="submit" disabled={submitting || pitch.status === 'closed'} className="btn-primary">
              <IndianRupee size={16} /> {submitting ? 'Submitting...' : 'Submit Funding Pledge'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
