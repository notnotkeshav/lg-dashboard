// src/hooks/useReport.js
import { useMemo } from 'react';
import { useFrappeGetCall } from 'frappe-react-sdk';

/**
 * Run a Frappe Script Report (same endpoint the desk report view uses) and
 * normalise the result for the dashboard.
 *
 * Returns { columns, rows, totalRow, message, chart, summary } in `data`.
 */
export function useReport(reportName, filters = {}) {
    // Drop empty values so the report's own defaults apply
    const cleanFilters = useMemo(
        () => Object.fromEntries(Object.entries(filters).filter(([, v]) =>
            v !== '' && v != null && !(Array.isArray(v) && v.length === 0))),
        [filters]
    );
    const filtersJson = JSON.stringify(cleanFilters);

    const { data, isLoading, isValidating, error, mutate } = useFrappeGetCall(
        'frappe.desk.query_report.run',
        { report_name: reportName, filters: filtersJson, ignore_prepared_report: 1, are_default_filters: 0 },
        `report:${reportName}:${filtersJson}`,
        { revalidateOnFocus: false }
    );

    const normalised = useMemo(() => {
        const res = data?.message;
        if (!res) return null;

        const columns = (res.columns || []).map(col =>
            typeof col === 'string' ? parseColumnString(col) : col
        );

        let rows = res.result || [];
        let totalRow = null;
        // Frappe appends the "add_total_row" total as a positional list
        if (res.add_total_row && rows.length && Array.isArray(rows[rows.length - 1])) {
            const last = rows[rows.length - 1];
            totalRow = {};
            columns.forEach((col, i) => {
                totalRow[col.fieldname] = col.disable_total ? null : last[i];
            });
            rows = rows.slice(0, -1);
        }
        rows = rows.map(row =>
            Array.isArray(row) ? Object.fromEntries(columns.map((c, i) => [c.fieldname, row[i]])) : row
        );

        return {
            columns,
            rows,
            totalRow,
            message: res.message || null,
            chart: res.chart || null,
            summary: res.report_summary || [],
        };
    }, [data]);

    return { data: normalised, isLoading, isValidating, error, refresh: mutate };
}

// "Label:Fieldtype/Options:Width" style column definitions
function parseColumnString(str) {
    const [label, type = 'Data', width] = str.split(':');
    const [fieldtype, options] = type.split('/');
    return { label, fieldname: label, fieldtype: fieldtype || 'Data', options, width: parseInt(width) || 120 };
}
