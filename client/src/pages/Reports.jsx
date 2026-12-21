import { useEffect, useState } from 'react';
import { reportsApi } from '../api/endpoints';
import { formatINR } from '../utils/money';
import {
    BarChart3,
    TrendingUp,
    TrendingDown,
    PiggyBank,
    BookOpen,
    Landmark,
} from 'lucide-react';

const TABS = [
    { key: 'daily', label: 'Daily' },
    { key: 'monthly', label: 'Monthly' },
    { key: 'outstanding', label: 'Outstanding' },
];

const todayStr = () => new Date().toISOString().slice(0, 10);
const monthStr = () => new Date().toISOString().slice(0, 7);

function PeriodReportSection({ title, inputId, inputLabel, inputType, value, onChange, onRun, report }) {
    const metrics = [
        { label: 'Sales', value: report.salesTotal, color: 'text-green-600', Icon: TrendingUp },
        { label: 'Expenses', value: report.expensesTotal, color: 'text-red-600', Icon: TrendingDown },
        { label: 'Profit', value: report.profit, color: 'text-primary', Icon: PiggyBank },
    ];
    return (
        <section className="glass p-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
                <h2 className="text-lg font-semibold text-gray-800">{title}</h2>
                <div className="flex items-end gap-2">
                    <div>
                        <label htmlFor={inputId} className="block text-xs font-semibold text-gray-500">
                            {inputLabel}
                        </label>
                        <input
                            id={inputId}
                            type={inputType}
                            value={value}
                            onChange={onChange}
                            className="glass-input mt-1"
                        />
                    </div>
                    <button type="button" onClick={onRun} className="btn-primary">
                        Run report
                    </button>
                </div>
            </div>
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
                {metrics.map(({ label, value: metricValue, color, Icon }) => (
                    <div key={label} className="glass-card p-5">
                        <div className="flex items-start justify-between gap-3">
                            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">{label}</p>
                            <span className="rounded-xl bg-white/60 p-2">
                                <Icon size={20} className={color} />
                            </span>
                        </div>
                        <p className={`mt-2 text-2xl font-bold ${color}`}>{formatINR(metricValue)}</p>
                    </div>
                ))}
            </div>
        </section>
    );
}

function OutstandingTable({ title, rows, emptyText, amountClass }) {
    return (
        <div>
            <h3 className="text-sm font-semibold uppercase tracking-wide text-gray-500">{title}</h3>
            <table className="glass-table mt-2">
                <thead>
                    <tr>
                        <th>Name</th>
                        <th>Phone</th>
                        <th className="text-right">Balance</th>
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row) => (
                        <tr key={row.id}>
                            <td className="font-medium text-gray-800">{row.name}</td>
                            <td className="text-gray-500">{row.phone || '—'}</td>
                            <td className={`text-right font-semibold ${amountClass}`}>
                                {formatINR(row.balance)}
                            </td>
                        </tr>
                    ))}
                    {rows.length === 0 && (
                        <tr>
                            <td colSpan={3} className="text-center text-gray-400">
                                {emptyText}
                            </td>
                        </tr>
                    )}
                </tbody>
            </table>
        </div>
    );
}

export default function Reports() {
    const [tab, setTab] = useState('daily');
    const [date, setDate] = useState(todayStr());
    const [month, setMonth] = useState(monthStr());
    const [report, setReport] = useState(null);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(true);
    const [reloadKey, setReloadKey] = useState(0);

    useEffect(() => {
        let cancelled = false;
        const load = async () => {
            setLoading(true);
            setError('');
            try {
                let data;
                if (tab === 'daily') data = await reportsApi.daily(date);
                else if (tab === 'monthly') data = await reportsApi.monthly(month);
                else data = await reportsApi.outstanding();
                if (!cancelled) setReport(data.report);
            } catch (err) {
                if (!cancelled) setError(err.response?.data?.message || 'Failed to load report');
            } finally {
                if (!cancelled) setLoading(false);
            }
        };
        load();
        return () => {
            cancelled = true;
        };
        // Fetch on tab switch or explicit re-run; date/month are read at fetch time.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [tab, reloadKey]);

    const handleTab = (key) => {
        setReport(null);
        setError('');
        setTab(key);
    };

    const runReport = () => setReloadKey((k) => k + 1);

    return (
        <div className="space-y-6">
            <h1 className="flex items-center gap-3 text-2xl font-bold text-primary">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/60">
                    <BarChart3 size={24} className="text-primary" />
                </span>
                Reports
            </h1>

            <div className="glass flex flex-wrap gap-2 p-1">
                {TABS.map(({ key, label }) => (
                    <button
                        key={key}
                        type="button"
                        onClick={() => handleTab(key)}
                        className={`rounded-lg px-4 py-1.5 text-sm font-semibold transition ${tab === key
                                ? 'bg-gradient-to-r from-primary to-accent text-white shadow-btn-glow'
                                : 'text-primary hover:bg-white/50'
                            }`}
                    >
                        {label}
                    </button>
                ))}
            </div>

            {error && <div className="glass border border-red-200 p-4 text-sm text-red-600">{error}</div>}
            {loading && (
                <div className="glass p-6">
                    <div className="skeleton h-8 w-40" />
                    <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <div className="skeleton h-24" />
                        <div className="skeleton h-24" />
                        <div className="skeleton h-24" />
                    </div>
                </div>
            )}

            {report && !loading && tab === 'daily' && (
                <PeriodReportSection
                    title="Daily report"
                    inputId="report-date"
                    inputLabel="Date"
                    inputType="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    onRun={runReport}
                    report={report}
                />
            )}

            {report && !loading && tab === 'monthly' && (
                <PeriodReportSection
                    title="Monthly report"
                    inputId="report-month"
                    inputLabel="Month"
                    inputType="month"
                    value={month}
                    onChange={(e) => setMonth(e.target.value)}
                    onRun={runReport}
                    report={report}
                />
            )}

            {report && !loading && tab === 'outstanding' && (
                <section className="glass p-6">
                    <h2 className="text-lg font-semibold text-gray-800">Outstanding report</h2>
                    <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="glass-card p-5">
                            <div className="flex items-start justify-between gap-3">
                                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                                    Receivable (khata)
                                </p>
                                <span className="rounded-xl bg-white/60 p-2">
                                    <BookOpen size={20} className="text-orange-600" />
                                </span>
                            </div>
                            <p className="mt-2 text-2xl font-bold text-orange-600">
                                {formatINR(report.receivableTotal)}
                            </p>
                        </div>
                        <div className="glass-card p-5">
                            <div className="flex items-start justify-between gap-3">
                                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                                    Payable (suppliers)
                                </p>
                                <span className="rounded-xl bg-white/60 p-2">
                                    <Landmark size={20} className="text-red-700" />
                                </span>
                            </div>
                            <p className="mt-2 text-2xl font-bold text-red-700">{formatINR(report.payableTotal)}</p>
                        </div>
                    </div>
                    <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
                        <OutstandingTable
                            title="Customers who owe you"
                            rows={report.receivables}
                            emptyText="No outstanding khata"
                            amountClass="text-orange-600"
                        />
                        <OutstandingTable
                            title="Suppliers you owe"
                            rows={report.payables}
                            emptyText="No outstanding payables"
                            amountClass="text-red-700"
                        />
                    </div>
                </section>
            )}
        </div>
    );
}
