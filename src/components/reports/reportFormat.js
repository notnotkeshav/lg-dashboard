// Formatting helpers for Frappe report fieldtypes

const NUMERIC_TYPES = new Set(['Currency', 'Int', 'Float', 'Percent']);

export const isNumericType = (fieldtype) => NUMERIC_TYPES.has(fieldtype);

const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 });
const num = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });

export function formatReportValue(value, fieldtype) {
    if (value === null || value === undefined || value === '') return '';
    switch (fieldtype) {
        case 'Currency':
            return inr.format(Number(value) || 0);
        case 'Int':
            return Math.round(Number(value) || 0).toLocaleString('en-IN');
        case 'Float':
            return num.format(Number(value) || 0);
        case 'Percent':
            return `${num.format(Number(value) || 0)}%`;
        case 'Date': {
            const d = new Date(value);
            return isNaN(d) ? String(value) : d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
        }
        default:
            return String(value);
    }
}

// Frappe indicator names → dashboard colours
export const INDICATOR_COLORS = {
    Red: '#EF4444',
    Orange: '#F59E0B',
    Yellow: '#EAB308',
    Green: '#10B981',
    Blue: '#3B82F6',
    Grey: '#6B7280',
    Gray: '#6B7280',
};
