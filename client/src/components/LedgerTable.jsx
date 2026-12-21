import { formatDate } from '../utils/format';
import { formatINR } from '../utils/money';

/**
 * Shared 5-column ledger table for Customer Khata and Supplier Statement pages.
 */
export default function LedgerTable({ detailsHeader, balanceHeader, rows }) {
    return (
        <table className="glass-table">
            <thead>
                <tr>
                    <th>Date</th>
                    <th>Type</th>
                    <th>{detailsHeader}</th>
                    <th className="text-right">Amount</th>
                    <th className="text-right">{balanceHeader}</th>
                </tr>
            </thead>
            <tbody>
                {rows.map((row) => (
                    <tr key={row.key}>
                        <td className="text-gray-500">{formatDate(row.date)}</td>
                        <td>
                            <span className={`badge ${row.badgeClass}`}>{row.badgeLabel}</span>
                        </td>
                        <td className="text-gray-500">{row.details}</td>
                        <td className={`text-right font-semibold ${row.amountClass}`}>
                            {row.amountText}
                        </td>
                        <td className="text-right font-semibold">{formatINR(row.running)}</td>
                    </tr>
                ))}
            </tbody>
        </table>
    );
}
