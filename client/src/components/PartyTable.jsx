import { Link } from 'react-router-dom';
import { formatINR } from '../utils/money';

/**
 * Shared table for customer and supplier lists (Name, Phone, Balance/Payable, Actions).
 */
export default function PartyTable({
    items,
    balanceHeader,
    detailPathPrefix,
    detailLabel,
    isOwner,
    onDelete,
    getBalanceClass,
}) {
    return (
        <table className="glass-table">
            <thead>
                <tr>
                    <th>Name</th>
                    <th>Phone</th>
                    <th>{balanceHeader}</th>
                    <th>Actions</th>
                </tr>
            </thead>
            <tbody>
                {items.map((item) => (
                    <tr key={item.id}>
                        <td className="font-medium">{item.name}</td>
                        <td className="text-gray-500">{item.phone || '—'}</td>
                        <td className={`font-semibold ${getBalanceClass(item)}`}>
                            {formatINR(item.balance)}
                        </td>
                        <td>
                            <div className="flex gap-2">
                                <Link
                                    to={`${detailPathPrefix}/${item.id}`}
                                    className="btn-ghost px-3 py-1.5 text-xs"
                                >
                                    {detailLabel}
                                </Link>
                                {isOwner && (
                                    <button
                                        onClick={() => onDelete(item.id)}
                                        className="btn-danger px-3 py-1.5 text-xs"
                                    >
                                        Delete
                                    </button>
                                )}
                            </div>
                        </td>
                    </tr>
                ))}
            </tbody>
        </table>
    );
}
