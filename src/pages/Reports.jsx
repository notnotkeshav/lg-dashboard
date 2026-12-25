// src/pages/Reports.jsx
import React, { useState, useMemo } from 'react';
import { useParams, NavLink, Navigate } from 'react-router-dom';
import { useFrappeGetDocList } from 'frappe-react-sdk';
import { Filter, RefreshCw, X, Info } from 'lucide-react';
import { COLORS } from '../constants/theme';
import { useReport } from '../hooks/useReport';
import Breadcrumb from '@/components/common/BreadCrumb';
import DateInput from '../components/common/DateInput';
import DateRangeInput from '../components/common/DateRangeInput';
import MultiSelect from '../components/common/MultiSelect';
import ReportChart from '../components/reports/ReportChart';
import ReportTable from '../components/reports/ReportTable';
import { formatReportValue, INDICATOR_COLORS } from '../components/reports/reportFormat';

// ─── helpers ──────────────────────────────────────────────────────────────────

const toISO = (d) => {
    const pad = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const today = () => toISO(new Date());
const monthStart = () => { const d = new Date(); return toISO(new Date(d.getFullYear(), d.getMonth(), 1)); };
const monthEnd = () => { const d = new Date(); return toISO(new Date(d.getFullYear(), d.getMonth() + 1, 0)); };

const Pill = ({ color, children }) => (
    <span
        className="inline-block px-2 py-0.5 rounded-full text-xs font-semibold"
        style={{ backgroundColor: `${color}1A`, color }}
    >
        {children}
    </span>
);

const ageingColor = (days) =>
    days > 90 ? INDICATOR_COLORS.Red
        : days > 60 ? INDICATOR_COLORS.Orange
            : days > 30 ? INDICATOR_COLORS.Yellow
                : days > 0 ? INDICATOR_COLORS.Blue
                    : INDICATOR_COLORS.Green;

const CASE_COLORS = { Revenue: INDICATOR_COLORS.Green, Billed: INDICATOR_COLORS.Orange, 'Non-Billed': INDICATOR_COLORS.Blue };
const CASE_ROW_TINT = { Revenue: 'bg-emerald-50/60', Billed: 'bg-amber-50/60', 'Non-Billed': 'bg-blue-50/60' };

// ─── report definitions (mirror the filters in lg/lg/report/*/*.js) ───────────

const REPORTS = {
    'gross-revenue': {
        name: 'Gross Revenue',
        description: 'Amount billed before tax, or the billed amount still pending',
        filters: [
            { fieldname: 'view', label: 'Show', type: 'single', options: ['Billed Amount', 'Pending Amount'], default: () => 'Billed Amount' },
            { fieldname: 'period', from: 'from_date', to: 'to_date', label: 'Period', type: 'daterange', default: () => [monthStart(), monthEnd()], showIf: f => f.view !== 'Pending Amount' },
            { fieldname: 'as_on_date', label: 'As On Date', type: 'date', default: today, showIf: f => f.view === 'Pending Amount' },
            { fieldname: 'category', label: 'Category', type: 'multi', options: ['Due This Month', 'Overdue', 'Partially Paid'], showIf: f => f.view === 'Pending Amount' },
            { fieldname: 'chart_by', label: 'Chart By', type: 'single', options: ['Overdue Period', 'Category', 'Customer', 'Region', 'Branch', 'Due Month'], default: () => 'Overdue Period', showIf: f => f.view === 'Pending Amount' },
            { fieldname: 'region', label: 'Region', type: 'region' },
            { fieldname: 'branch', label: 'Branch', type: 'branch' },
        ],
        chartTitle: (filters) => filters.view === 'Pending Amount'
            ? `Pending Amount by ${filters.chart_by || 'Overdue Period'}`
            : 'Billed Amount by Region',
        cellRenderer: (col, row, formatted) => {
            switch (col.fieldname) {
                case 'category': {
                    const color = { Overdue: INDICATOR_COLORS.Red, 'Partially Paid': INDICATOR_COLORS.Orange, 'Due This Month': INDICATOR_COLORS.Blue }[row.category];
                    return color ? <Pill color={color}>{formatted}</Pill> : undefined;
                }
                case 'ageing':
                case 'days_overdue':
                    return <span className="font-semibold" style={{ color: ageingColor(row.days_overdue || 0) }}>{formatted}</span>;
                case 'outstanding':
                    return row.outstanding > 0 ? <span className="font-semibold" style={{ color: INDICATOR_COLORS.Red }}>{formatted}</span> : undefined;
                case 'amount_received':
                    return row.amount_received > 0 ? <span style={{ color: INDICATOR_COLORS.Green }}>{formatted}</span> : undefined;
                default:
                    return undefined;
            }
        },
    },
    'net-revenue': {
        name: 'Net Revenue',
        description: 'Revenue for each month, and the amount still pending',
        filters: [
            { fieldname: 'period', from: 'from_date', to: 'to_date', label: 'Period', type: 'daterange', default: () => [monthStart(), monthEnd()] },
            { fieldname: 'case', label: 'Type', type: 'multi', options: ['Revenue', 'Billed', 'Non-Billed'] },
            { fieldname: 'region', label: 'Region', type: 'region' },
            { fieldname: 'branch', label: 'Branch', type: 'branch' },
        ],
        chartTitle: () => 'Revenue and Pending Amount by Month',
        initialDepth: 1,
        rowClassName: (row) =>
            row.is_total ? 'bg-gray-100 font-bold'
                : row.indent === 0 ? 'bg-gray-50 font-semibold'
                    : row.indent === 1 ? `${CASE_ROW_TINT[row.label] || ''} font-semibold`
                        : '',
        cellRenderer: (col, row, formatted) => {
            if (row.is_total || row.indent === 0) return undefined;
            if (row.indent === 1) {
                if (col.fieldname !== 'label') return undefined;
                return <Pill color={CASE_COLORS[row.label] || INDICATOR_COLORS.Blue}>{formatted}</Pill>;
            }
            if (row.case === 'Revenue') {
                return col.fieldname === 'revenue' && row.revenue > 0
                    ? <span className="font-semibold" style={{ color: INDICATOR_COLORS.Green }}>{formatted}</span>
                    : undefined;
            }
            switch (col.fieldname) {
                case 'pending_terms':
                    return row.pending_terms > 1 ? <Pill color={INDICATOR_COLORS.Red}>{formatted}</Pill> : undefined;
                case 'days_overdue':
                    return <Pill color={ageingColor(row.days_overdue || 0)}>{row.days_overdue || 0}</Pill>;
                case 'collected_pct': {
                    if (row.case !== 'Billed') return undefined;
                    const pct = Math.min(Math.max(row.collected_pct || 0, 0), 100);
                    const color = pct >= 90 ? INDICATOR_COLORS.Green : pct >= 50 ? INDICATOR_COLORS.Orange : INDICATOR_COLORS.Red;
                    return (
                        <div className="flex items-center gap-2 justify-end">
                            <div className="w-11 h-1.5 rounded bg-gray-200 overflow-hidden">
                                <div className="h-full rounded" style={{ width: `${pct}%`, backgroundColor: color }} />
                            </div>
                            <span className="font-semibold" style={{ color }}>{formatted}</span>
                        </div>
                    );
                }
                case 'received':
                    return row.received > 0 ? <span style={{ color: INDICATOR_COLORS.Green }}>{formatted}</span> : undefined;
                case 'to_collect':
                    return row.to_collect > 0 ? <span className="font-semibold" style={{ color: INDICATOR_COLORS.Red }}>{formatted}</span> : undefined;
                default:
                    return undefined;
            }
        },
    },
};

const defaultFilters = (report) => {
    const filters = {};
    report.filters.filter(f => f.default).forEach(f => {
        if (f.type === 'daterange') [filters[f.from], filters[f.to]] = f.default();
        else filters[f.fieldname] = f.default();
    });
    return filters;
};

const toOptions = (values) => (values || []).map(v => ({ value: v, label: v }));
const asArray = (v) => (!v ? [] : Array.isArray(v) ? v : [v]);

// ─── page ─────────────────────────────────────────────────────────────────────

export default function Reports() {
    const { reportId } = useParams();
    const report = REPORTS[reportId];
    if (!report) return <Navigate to="/reports/gross-revenue" replace />;
    // Keyed so filters reset when switching between reports
    return <ReportView key={reportId} report={report} />;
}

function ReportView({ report }) {
    const [filters, setFilters] = useState(() => defaultFilters(report));
    const { data, isLoading, isValidating, error, refresh } = useReport(report.name, filters);

    // Contracts carry leaf regions (e.g. NORTH-1), so group regions would match nothing
    const { data: regions } = useFrappeGetDocList('Region Master', {
        fields: ['name'], filters: [['is_group', '=', 0]], limit: 0, orderBy: { field: 'name', order: 'asc' },
    });
    const { data: branches } = useFrappeGetDocList('Region Branches', {
        fields: ['name', 'region'], limit: 0, orderBy: { field: 'name', order: 'asc' },
    });

    const branchesOf = (selectedRegions) =>
        (branches || []).filter(b => !selectedRegions.length || selectedRegions.includes(b.region)).map(b => b.name);

    const setFilter = (fieldname, value) => setFilters(prev => {
        const next = { ...prev, [fieldname]: value };
        // Branches outside the selected regions would return nothing
        if (fieldname === 'region' && value.length && asArray(prev.branch).length) {
            const allowed = branchesOf(value);
            next.branch = asArray(prev.branch).filter(b => allowed.includes(b));
        }
        return next;
    });

    const optionsFor = (f) => toOptions(
        f.type === 'region' ? (regions || []).map(r => r.name)
            : f.type === 'branch' ? branchesOf(asArray(filters.region))
                : f.options
    );

    const activeCount = report.filters.filter(f => f.type === 'multi' || f.type === 'region' || f.type === 'branch')
        .filter(f => asArray(filters[f.fieldname]).length > 0).length;

    return (
        <div className="min-h-screen" style={{ backgroundColor: COLORS.background }}>
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
                <div className="mb-6">
                    <Breadcrumb items={[{ label: 'Reports' }, { label: report.name }]} />
                    <div className="flex flex-wrap items-end justify-between gap-4">
                        <div>
                            <h1 className="text-3xl font-bold" style={{ color: COLORS.text.primary }}>
                                {report.name}
                            </h1>
                            <p className="text-gray-600 mt-1">{report.description}</p>
                        </div>
                        <div className="flex rounded-lg border bg-white p-1" style={{ borderColor: COLORS.border }}>
                            {Object.entries(REPORTS).map(([id, r]) => (
                                <NavLink
                                    key={id}
                                    to={`/reports/${id}`}
                                    className="px-4 py-1.5 text-sm font-medium rounded-md transition"
                                    style={({ isActive }) => isActive
                                        ? { backgroundColor: COLORS.primary, color: 'white' }
                                        : { color: COLORS.text.secondary }}
                                >
                                    {r.name}
                                </NavLink>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Filters */}
                <div className="bg-white rounded-lg shadow-md p-6 mb-6">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                            <Filter className="h-5 w-5" style={{ color: COLORS.primary }} />
                            <h3 className="text-lg font-semibold">Filters</h3>
                            {activeCount > 0 && (
                                <span className="text-xs px-2 py-0.5 rounded-full font-medium"
                                      style={{ backgroundColor: COLORS.primary, color: 'white' }}>
                                    {activeCount} active
                                </span>
                            )}
                        </div>
                        <div className="flex items-center gap-2">
                            <button onClick={() => refresh()}
                                    className="flex items-center gap-2 px-3 py-1.5 text-sm rounded-md border hover:bg-gray-50"
                                    style={{ borderColor: COLORS.border }}>
                                <RefreshCw className={`h-4 w-4 ${isValidating ? 'animate-spin' : ''}`} />
                                Refresh
                            </button>
                            <button onClick={() => setFilters(defaultFilters(report))}
                                    className="flex items-center gap-2 px-3 py-1.5 text-sm rounded-md border hover:bg-gray-50"
                                    style={{ borderColor: COLORS.border }}>
                                <X className="h-4 w-4" />
                                Reset
                            </button>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                        {report.filters.filter(f => !f.showIf || f.showIf(filters)).map(f => {
                            if (f.type === 'date') {
                                return (
                                    <DateInput
                                        key={f.fieldname}
                                        label={f.label}
                                        value={filters[f.fieldname]}
                                        onChange={v => setFilter(f.fieldname, v)}
                                    />
                                );
                            }
                            if (f.type === 'daterange') {
                                return (
                                    <DateRangeInput
                                        key={f.fieldname}
                                        label={f.label}
                                        clearable={false}
                                        startDate={filters[f.from]}
                                        endDate={filters[f.to]}
                                        onChange={({ startDate, endDate }) =>
                                            setFilters(prev => ({ ...prev, [f.from]: startDate, [f.to]: endDate }))}
                                    />
                                );
                            }
                            const plural = `All ${f.label === 'Branch' ? 'Branches' : f.label === 'Category' ? 'Categories' : `${f.label}s`}`;
                            return (
                                <div key={f.fieldname}>
                                    <label className="text-sm font-medium mb-2 block">{f.label}</label>
                                    {f.type === 'single' ? (
                                        <MultiSelect
                                            options={optionsFor(f)}
                                            value={asArray(filters[f.fieldname])}
                                            // Required: clicking the selected option keeps it selected
                                            onChange={v => v.length && setFilter(f.fieldname, v[0])}
                                            singleSelect
                                        />
                                    ) : (
                                        <MultiSelect
                                            options={optionsFor(f)}
                                            value={asArray(filters[f.fieldname])}
                                            onChange={v => setFilter(f.fieldname, v)}
                                            placeholder={plural}
                                            allLabel={plural}
                                        />
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>

                {error ? (
                    <div className="bg-white rounded-lg shadow-md p-6 border border-red-200">
                        <h3 className="text-lg font-semibold text-red-600 mb-2">Error loading {report.name}</h3>
                        <p className="text-gray-600 text-sm">{error.message || error.exception || 'Report could not be run.'}</p>
                    </div>
                ) : isLoading || !data ? (
                    <div className="flex items-center justify-center py-24">
                        <div className="text-xl font-semibold" style={{ color: COLORS.text.secondary }}>
                            Loading report...
                        </div>
                    </div>
                ) : (
                    <div className={`transition-opacity ${isValidating ? 'opacity-60' : ''}`}>
                        {data.summary.length > 0 && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                                {data.summary.map(s => (
                                    <div
                                        key={s.label}
                                        className="bg-white p-5 rounded-lg shadow-sm border border-gray-100 border-l-4"
                                        style={{ borderLeftColor: INDICATOR_COLORS[s.indicator] || COLORS.border }}
                                    >
                                        <p className="text-sm font-medium text-gray-500 mb-1">{s.label}</p>
                                        <p className="text-2xl font-bold text-gray-900">
                                            {formatReportValue(s.value, s.datatype)}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        )}

                        {data.message && (
                            <div className="flex items-start gap-2 bg-white rounded-lg border border-gray-200 px-4 py-3 mb-6 text-sm text-gray-600">
                                <Info className="w-4 h-4 mt-0.5 shrink-0" style={{ color: COLORS.solutek.blue }} />
                                {/* Message is authored server-side in the report module */}
                                <span dangerouslySetInnerHTML={{ __html: data.message }} />
                            </div>
                        )}

                        {data.chart && (
                            <div className="mb-6">
                                <ReportChart chart={data.chart} title={report.chartTitle(filters)} />
                            </div>
                        )}

                        <ReportTable
                            title={`${report.name} Details`}
                            columns={data.columns}
                            rows={data.rows}
                            totalRow={data.totalRow}
                            initialDepth={report.initialDepth}
                            cellRenderer={report.cellRenderer}
                            rowClassName={report.rowClassName}
                        />
                    </div>
                )}
            </div>
        </div>
    );
}
