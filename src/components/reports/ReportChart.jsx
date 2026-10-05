import React, { useMemo } from 'react';
import {
    ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import PieChart from '../charts/PieChart';
import { formatCurrencyCompact, formatNumberCompact } from '../charts/StackedBarChart';
import { COLORS } from '../../constants/theme';
import { formatReportValue } from './reportFormat';

/**
 * Renders the Frappe Charts spec returned by a Script Report
 * (bar / axis-mixed / donut / pie) with recharts.
 */
export default function ReportChart({ chart, title, height = 340 }) {
    const fieldtype = chart?.fieldtype || 'Float';
    const format = v => formatReportValue(v, fieldtype);
    const formatAxis = fieldtype === 'Currency' ? formatCurrencyCompact : formatNumberCompact;
    const colors = chart?.colors?.length ? chart.colors : COLORS.chart;

    const { rows, datasets } = useMemo(() => {
        const labels = chart?.data?.labels || [];
        const sets = chart?.data?.datasets || [];
        return {
            datasets: sets.map((d, i) => ({ key: `s${i}`, name: d.name || `Series ${i + 1}`, line: d.chartType === 'line' })),
            rows: labels.map((label, li) => {
                const row = { name: String(label) };
                sets.forEach((d, i) => { row[`s${i}`] = Number(d.values?.[li]) || 0; });
                return row;
            }),
        };
    }, [chart]);

    if (!chart || rows.length === 0) return null;

    if (chart.type === 'donut' || chart.type === 'pie' || chart.type === 'percentage') {
        const pieData = rows.map(r => ({ name: r.name, value: r.s0 })).filter(r => r.value);
        return <PieChart data={pieData} title={title} valueFormatter={format} height={height} />;
    }

    const stacked = !!chart.barOptions?.stacked;
    const bars = datasets.filter(d => !d.line);
    const lastBar = bars[bars.length - 1]?.key;

    return (
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100">
            <h3 className="text-lg font-semibold mb-4 text-gray-800">{title}</h3>
            <ResponsiveContainer width="100%" height={height}>
                <ComposedChart data={rows} margin={{ top: 10, right: 10, left: 10, bottom: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={COLORS.border} />
                    <XAxis dataKey="name" tick={{ fontSize: 12, fill: COLORS.text.secondary }} interval={0} />
                    <YAxis tickFormatter={formatAxis} tick={{ fontSize: 12, fill: COLORS.text.secondary }} width={80} />
                    <Tooltip formatter={(v, name) => [format(v), name]} cursor={{ fill: '#F3F4F6' }} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    {datasets.map((d, i) => d.line ? (
                        <Line
                            key={d.key}
                            dataKey={d.key}
                            name={d.name}
                            type="monotone"
                            stroke={colors[i % colors.length]}
                            strokeWidth={3}
                            dot={{ r: 4 }}
                        />
                    ) : (
                        <Bar
                            key={d.key}
                            dataKey={d.key}
                            name={d.name}
                            stackId={stacked ? 'stack' : undefined}
                            fill={colors[i % colors.length]}
                            radius={stacked && d.key !== lastBar ? 0 : [6, 6, 0, 0]}
                            maxBarSize={56}
                        />
                    ))}
                </ComposedChart>
            </ResponsiveContainer>
        </div>
    );
}
