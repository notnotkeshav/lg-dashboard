// src/contexts/FilterContext.jsx
import React, { createContext, useContext, useState, useEffect } from 'react';

const STORAGE_KEY = 'crm_dashboard_filters';

const DEFAULT_FILTERS = {
    contractStatus: 'Active',
};

function loadFilters() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return DEFAULT_FILTERS;
        return { ...DEFAULT_FILTERS, ...JSON.parse(raw) };
    } catch {
        return DEFAULT_FILTERS;
    }
}

const FilterContext = createContext();

export function FilterProvider({ children }) {
    const [globalFilters, setGlobalFilters] = useState(loadFilters);

    // Persist every change automatically — no manual save needed
    useEffect(() => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(globalFilters));
        } catch {
            // private browsing / quota — silently ignore
        }
    }, [globalFilters]);

    const updateFilters = (newFilters) => {
        setGlobalFilters(prev => ({ ...prev, ...newFilters }));
    };

    const resetFilters = () => {
        setGlobalFilters(DEFAULT_FILTERS);
    };

    return (
        <FilterContext.Provider value={{ globalFilters, updateFilters, resetFilters }}>
            {children}
        </FilterContext.Provider>
    );
}

export function useFilters() {
    const context = useContext(FilterContext);
    if (!context) throw new Error('useFilters must be used within FilterProvider');
    return context;
}