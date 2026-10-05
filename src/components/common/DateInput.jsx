import React, { useState, useRef, useEffect } from "react";
import { Calendar as CalendarIcon } from "lucide-react";
import { Calendar } from "react-date-range";
import { COLORS } from "../../constants/theme";

import "react-date-range/dist/styles.css";
import "react-date-range/dist/theme/default.css";

// Helper function to format date as YYYY-MM-DD without timezone issues
function formatDateToISO(date) {
    if (!date) return "";
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

// Helper function to parse ISO date string to Date object
function parseISODate(dateStr) {
    if (!dateStr) return new Date();
    const [year, month, day] = dateStr.split('-').map(Number);
    return new Date(year, month - 1, day);
}

/**
 * Single date picker, styled to match DateRangeInput.
 */
export default function DateInput({ value, onChange, label = "Date" }) {
    const [isOpen, setIsOpen] = useState(false);
    const containerRef = useRef(null);

    useEffect(() => {
        function handleClickOutside(event) {
            if (containerRef.current && !containerRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        }

        if (isOpen) {
            document.addEventListener("mousedown", handleClickOutside);
        }

        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, [isOpen]);

    const handleSelect = (date) => {
        onChange(formatDateToISO(date));
        setIsOpen(false);
    };

    return (
        <div className="relative" ref={containerRef}>
            <label
                className="text-sm font-medium mb-2 block"
                style={{ color: "#000" }}
            >
                {label}
            </label>

            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className="w-full px-3 py-2 border rounded-md text-sm text-left flex items-center justify-between hover:bg-gray-50 transition-colors"
                style={{ borderColor: COLORS.border }}
            >
                <span className={!value ? "text-gray-400" : ""}>
                    {value ? parseISODate(value).toLocaleDateString() : "Select date"}
                </span>
                <CalendarIcon
                    className="h-4 w-4"
                    style={{ color: COLORS.text.secondary }}
                />
            </button>

            {isOpen && (
                <div
                    className="absolute z-50 mt-2 bg-white border rounded-xl shadow-xl p-2"
                    style={{ borderColor: COLORS.border }}
                >
                    <Calendar
                        date={parseISODate(value)}
                        onChange={handleSelect}
                        color={COLORS.primary}
                    />
                </div>
            )}
        </div>
    );
}
