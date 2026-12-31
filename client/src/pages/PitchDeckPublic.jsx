import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { publicApi } from '../api/endpoints';
import {
  Presentation,
  MessageSquare,
  Calendar,
  IndianRupee,
  ArrowRight,
  Search,
  Sparkles,
} from 'lucide-react';

const STAGE_LABELS = {
  idea: 'Idea',
  mvp: 'MVP',
  'early-revenue': 'Early Revenue',
  growth: 'Growth',
};

const STATUS_BADGE = {
  open: 'badge-success',
  funded: 'badge-warning',
  closed: 'badge-neutral',
};

function formatINR(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount || 0);
}

export default function PitchDeckPublic() {
  const [pitches, setPitches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    publicApi
      .listPitches(stageFilter ? { stage: stageFilter } : undefined)
      .then((data) => {
        if (active) setPitches(data.pitches || []);
      })
      .catch(() => {
        if (active) setError('Could not load pitches right now.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [stageFilter]);

  const filtered = pitches.filter((p) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      p.title?.toLowerCase().includes(q) ||
      p.tagline?.toLowerCase().includes(q) ||
      p.businessName?.toLowerCase().includes(q) ||
      p.authorName?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-24">
      <div className="glass mb-8 p-6 sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="badge badge-warning mb-2">
              <Sparkles size={13} /> Open Pitch Deck
            </span>
            <h1 className="text-3xl font-bold text-primary">Startup &amp; Business Pitches</h1>
            <p className="mt-1 text-sm text-gray-600">
              Explore live pitches from businesses, ask questions, book a meeting, or pledge funding.
            </p>
          </div>
          <Link to="/my-pitches" className="btn-primary shrink-0">
            <Presentation size={18} />
            Write Your Pitch
          </Link>
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search size={17} className="pointer-events-none absolute left-3.5 top-3 text-gray-400" />
            <input
              type="text"
              placeholder="Search pitches by title, business, or founder..."
              className="glass-input pl-10"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            aria-label="Filter by stage"
            className="glass-input sm:w-48"
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value)}
          >
            <option value="">All stages</option>
            <option value="idea">Idea</option>
            <option value="mvp">MVP</option>
            <option value="early-revenue">Early Revenue</option>
            <option value="growth">Growth</option>
          </select>
        </div>
      </div>

      {error && (
        <div role="alert" className="glass mb-6 border-red-200 bg-red-50/80 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="glass p-6">
              <div className="skeleton h-6 w-3/4" />
              <div className="skeleton mt-3 h-4 w-full" />
              <div className="skeleton mt-2 h-4 w-2/3" />
              <div className="skeleton mt-6 h-9 w-full" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass p-10 text-center">
          <Presentation size={36} className="mx-auto text-accent" />
          <h2 className="mt-3 text-lg font-semibold text-gray-800">No pitches found</h2>
          <p className="mt-1 text-sm text-gray-600">
            Be the first to publish a pitch for investors and collaborators.
          </p>
          <Link to="/my-pitches" className="btn-primary mt-5">
            Create a Pitch
          </Link>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((pitch) => (
            <Link
              key={pitch._id}
              to={`/pitches/${pitch._id}`}
              className="glass-card flex flex-col justify-between p-6"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="badge badge-neutral">{STAGE_LABELS[pitch.stage] || pitch.stage}</span>
                  <span className={`badge ${STATUS_BADGE[pitch.status] || 'badge-neutral'}`}>
                    {pitch.status}
                  </span>
                </div>
                <h2 className="mt-3 text-lg font-bold text-primary line-clamp-2">{pitch.title}</h2>
                <p className="mt-1 text-xs font-medium text-gray-500">
                  {pitch.businessName} · by {pitch.authorName}
                </p>
                {pitch.tagline && (
                  <p className="mt-2 text-sm text-gray-700 line-clamp-3">{pitch.tagline}</p>
                )}
              </div>

              <div className="mt-5 border-t border-white/60 pt-4">
                <div className="flex items-baseline justify-between text-sm">
                  <span className="text-gray-600">Asking</span>
                  <span className="font-bold text-primary">
                    {pitch.askAmount > 0 ? formatINR(pitch.askAmount) : 'Open / Flexible'}
                    {pitch.equityOffered ? ` · ${pitch.equityOffered}` : ''}
                  </span>
                </div>
                <div className="mt-3 flex items-center justify-between text-xs text-gray-600">
                  <span className="inline-flex items-center gap-1">
                    <MessageSquare size={14} /> {pitch.repliesCount}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar size={14} /> {pitch.meetingsCount}
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-green-700">
                    <IndianRupee size={14} /> {formatINR(pitch.totalPledged)} pledged
                  </span>
                </div>
                <div className="mt-4 flex items-center justify-end text-xs font-semibold text-accent">
                  View Pitch &amp; Respond <ArrowRight size={14} className="ml-1" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
