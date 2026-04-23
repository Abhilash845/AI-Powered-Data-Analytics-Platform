import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, Check } from 'lucide-react';
import { cn } from '@/lib/utils';

export function Select({ options, value, onChange, placeholder = "Select...", className }) {
    const [isOpen, setIsOpen] = useState(false);
    const containerRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (containerRef.current && !containerRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Handle both simple arrow of strings or array of objects {value, label}
    const getLabel = (val) => {
        if (val === '' || val === null || val === undefined) return null;
        const option = options.find(opt => (opt.value || opt) === val);
        return option ? (option.label || option.value || option) : val;
    };

    const selectedLabel = getLabel(value) || placeholder;
    const isSelectedValid = value !== '' && value !== null && value !== undefined;

    return (
        <div className={cn("relative w-full", className)} ref={containerRef}>
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className={cn(
                    "w-full flex items-center justify-between px-4 py-3 text-sm rounded-xl transition-all duration-200 border outline-none",
                    isOpen
                        ? "bg-primary/5 border-primary ring-2 ring-primary/20 text-foreground"
                        : "bg-background/50 border-border/50 hover:border-primary/50 hover:bg-muted/30 text-foreground",
                    !isSelectedValid && "text-muted-foreground"
                )}
            >
                <span className="truncate">{selectedLabel}</span>
                <ChevronDown
                    className={cn(
                        "h-4 w-4 text-muted-foreground transition-transform duration-200",
                        isOpen && "rotate-180 text-primary"
                    )}
                />
            </button>

            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: 8, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 8, scale: 0.95 }}
                        transition={{ duration: 0.2, ease: "easeOut" }}
                        className="absolute z-[60] w-full mt-2 overflow-hidden bg-card/95 backdrop-blur-xl border border-border/50 rounded-xl shadow-2xl ring-1 ring-black/5"
                    >
                        <div className="max-h-60 overflow-y-auto py-1 scrollbar-thin scrollbar-thumb-primary/10 hover:scrollbar-thumb-primary/20 scrollbar-track-transparent">
                            {options.map((option, idx) => {
                                const optValue = typeof option === 'object' ? option.value : option;
                                const optLabel = typeof option === 'object' ? option.label : option;
                                // If it's a simple string, option itself is value and label
                                const isSelected = value === optValue;

                                return (
                                    <button
                                        key={`${optValue}-${idx}`}
                                        type="button"
                                        onClick={() => {
                                            onChange(optValue);
                                            setIsOpen(false);
                                        }}
                                        className={cn(
                                            "w-full flex items-center justify-between px-4 py-2.5 text-sm transition-colors text-left",
                                            isSelected
                                                ? "bg-primary/10 text-primary font-medium"
                                                : "text-foreground hover:bg-muted/50 hover:text-primary"
                                        )}
                                    >
                                        <span className="truncate">{optLabel}</span>
                                        {isSelected && <Check className="h-4 w-4" />}
                                    </button>
                                );
                            })}
                            {options.length === 0 && (
                                <div className="px-4 py-8 text-sm text-muted-foreground/50 text-center flex flex-col items-center gap-2">
                                    <span className="text-xs">No options available</span>
                                </div>
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
