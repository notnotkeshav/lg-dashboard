import React, { useState, useMemo, useEffect } from 'react';
import { ChevronRight, ChevronDown, ExternalLink } from 'lucide-react';
import { COLORS } from '../../constants/theme';
import { formatReportValue, isNumericType } from './reportFormat';

/**
 * Generic table for Frappe Script Report results.
 * Rows carrying `indent` are rendered as a collapsible tree (e.g. Net Revenue's
 * Month → Case → Contract); `initialDepth` levels are expanded on load.
 */
export default function ReportTable({ title, columns, rows, totalRow, initialDepth = 0, cellRenderer, rowClassName }) {
    const isTree = rows.some(r => r.indent != null);

    // Each row's parent index, so collapsing a node hides all of its descendants
    const parents = useMemo(() => {
        const stack = [];
        return rows.map((row, i) => {
            const indent = row.indent ?? 0;
            while (stack.length && (rows[stack[stack.length - 1]].indent ?? 0) >= indent) stack.pop();
            const parent = stack.length ? stack[stack.length - 1] : null;
            stack.push(i);
            return parent;
        });
    }, [rows]);

    const hasChildren = useMemo(() => {
        const set = new Set();
        parents.forEach(p => p != null && set.add(p));
        return set;
    }, [parents]);

    const defaultCollapsed = () => new Set(
        rows.map((r, i) => i).filter(i => hasChildren.has(i) && (rows[i].indent ?? 0) >= initialDepth)
    );
    const [collapsed, setCollapsed] = useState(defaultCollapsed);
    // Reset expansion when new data arrives
    // eslint-disable-next-line react-hooks/exhaustive-deps
    useEffect(() => setCollapsed(defaultCollapsed()), [rows, hasChildren, initialDepth]);

    const isVisible = (i) => {
        for (let p = parents[i]; p != null; p = parents[p]) {
            if (collapsed.has(p)) return false;
        }
        return true;
    };

    const toggle = (i) => setCollapsed(prev => {
        const next = new Set(prev);
        next.has(i) ? next.delete(i) : next.add(i);
        return next;
    });

    const setAll = (expand) => setCollapsed(expand ? new Set() : new Set(hasChildren));

    const renderCell = (col, row) => {
        const value = row[col.fieldname];
        const formatted = formatReportValue(value, col.fieldtype);
        // Report-specific styling; return undefined to fall back to the default rendering
        const custom = cellRenderer?.(col, row, formatted);
        if (custom !== undefined) return custom;

        if (col.fieldtype === 'Link' && value && col.options === 'CRM Contract') {
            return (
                <a
                    href={`/app/crm-contract/${encodeURIComponent(value)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 hover:underline"
                    style={{ color: COLORS.solutek.blue }}
                    onClick={e => e.stopPropagation()}
                >
                    {value}
                    <ExternalLink className="w-3 h-3 opacity-60" />
                </a>
            );
        }
        return formatted;
    };

    return (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between gap-4">
                <h3 className="text-lg font-semibold text-gray-800">{title}</h3>
                <div className="flex items-center gap-3 text-sm">
                    {isTree && hasChildren.size > 0 && (
                        <>
                            <button onClick={() => setAll(true)} className="text-gray-600 hover:text-gray-900">Expand all</button>
                            <span className="text-gray-300">|</span>
                            <button onClick={() => setAll(false)} className="text-gray-600 hover:text-gray-900">Collapse all</button>
                        </>
                    )}
                    <span className="text-gray-500">{rows.length.toLocaleString()} rows</span>
                </div>
            </div>

            <div className="overflow-auto max-h-[70vh]">
                <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50 sticky top-0 z-10">
                        <tr>
                            {columns.map(col => (
                                <th
                                    key={col.fieldname}
                                    className={`px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap ${isNumericType(col.fieldtype) ? 'text-right' : 'text-left'}`}
                                >
                                    {col.label}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-100">
                        {rows.map((row, i) => {
                            if (isTree && !isVisible(i)) return null;
                            const indent = row.indent ?? 0;
                            return (
                                <tr key={i} className={`hover:bg-gray-50 transition ${rowClassName?.(row) || ''}`}>
                                    {columns.map((col, c) => (
                                        <td
                                            key={col.fieldname}
                                            className={`px-4 py-2.5 whitespace-nowrap text-sm text-gray-700 ${isNumericType(col.fieldtype) ? 'text-right tabular-nums' : 'text-left'}`}
                                        >
                                            {c === 0 && isTree ? (
                                                <div className="flex items-center gap-1" style={{ paddingLeft: indent * 20 }}>
                                                    {hasChildren.has(i) ? (
                                                        <button onClick={() => toggle(i)} className="p-0.5 hover:bg-gray-200 rounded">
                                                            {collapsed.has(i)
                                                                ? <ChevronRight className="w-4 h-4" style={{ color: COLORS.primary }} />
                                                                : <ChevronDown className="w-4 h-4" style={{ color: COLORS.primary }} />}
                                                        </button>
                                                    ) : <span className="w-5" />}
                                                    {renderCell(col, row)}
                                                </div>
                                            ) : renderCell(col, row)}
                                        </td>
                                    ))}
                                </tr>
                            );
                        })}
                    </tbody>
                    {totalRow && (
                        <tfoot className="bg-gray-100 sticky bottom-0">
                            <tr>
                                {columns.map((col, c) => (
                                    <td
                                        key={col.fieldname}
                                        className={`px-4 py-3 whitespace-nowrap text-sm font-bold text-gray-900 ${isNumericType(col.fieldtype) ? 'text-right tabular-nums' : 'text-left'}`}
                                    >
                                        {c === 0 ? 'Total' : isNumericType(col.fieldtype) ? formatReportValue(totalRow[col.fieldname], col.fieldtype) : ''}
                                    </td>
                                ))}
                            </tr>
                        </tfoot>
                    )}
                </table>
                {rows.length === 0 && (
                    <div className="py-12 text-center text-gray-500 text-sm">No records match the selected filters.</div>
                )}
            </div>
        </div>
    );
}
