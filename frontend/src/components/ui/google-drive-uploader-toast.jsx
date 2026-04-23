"use client";

import React, { useState, useRef, useCallback } from "react";
import { ChevronDown, ChevronUp, X } from "lucide-react";

import {
    FileImage,
    FileVideo,
    FileAudio,
    FileCode,
    File,
    XCircle,
} from "lucide-react";

const CheckCircle = () => {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            width="20"
            height="20"
            className="text-green-500 dark:text-green-400"
            fill="currentColor"
            viewBox="0 0 256 256"
        >
            <path d="M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm45.66,85.66-56,56a8,8,0,0,1-11.32,0l-24-24a8,8,0,0,1,11.32-11.32L112,148.69l50.34-50.35a8,8,0,0,1,11.32,11.32Z"></path>
        </svg>
    );
};

// Hooks
export const useUploadStore = () => {
    const [items, setItems] = useState([]);

    const addItem = useCallback((fileName, fileType) => {
        const id = Math.random().toString(36).substr(2, 9);
        const newItem = {
            id,
            fileName,
            fileType,
            status: "UPLOADING",
            progress: 0,
        };
        setItems((prev) => [...prev, newItem]);
        return id;
    }, []);

    const updateItem = useCallback((id, updates) => {
        setItems((prev) =>
            prev.map((item) => (item.id === id ? { ...item, ...updates } : item))
        );
    }, []);

    const removeItem = useCallback((id) => {
        setItems((prev) => prev.filter((item) => item.id !== id));
    }, []);

    const clearAll = useCallback(() => setItems([]), []);

    return { items, addItem, updateItem, removeItem, clearAll };
};

// Components
const CircleProgress = ({ progress }) => {
    const normalizedProgress = Math.min(Math.max(0, progress), 100);
    const circumference = 2 * Math.PI * 10;
    const offset = circumference - (normalizedProgress / 100) * circumference;

    return (
        <div className="relative h-5 w-5">
            <svg className="h-5 w-5 -rotate-90" viewBox="0 0 24 24">
                <circle
                    className="stroke-gray-200 dark:stroke-gray-600"
                    strokeWidth="3"
                    fill="none"
                    r="10"
                    cx="12"
                    cy="12"
                />
                <circle
                    className="stroke-blue-600 dark:stroke-blue-400 transition-all duration-300"
                    strokeWidth="3"
                    strokeLinecap="round"
                    fill="none"
                    r="10"
                    cx="12"
                    cy="12"
                    strokeDasharray={circumference}
                    strokeDashoffset={offset}
                />
            </svg>
        </div>
    );
};

const FileIcon = ({
    fileType,
    className = "",
}) => {
    // Simple mapping, can be expanded
    const FILE_TYPES = {
        csv: { icon: File, color: "text-green-500" },
        xlsx: { icon: File, color: "text-green-600" },
        xls: { icon: File, color: "text-green-600" },
        json: { icon: FileCode, color: "text-yellow-500" },
        default: { icon: File, color: "text-gray-400" }
    };

    const config = FILE_TYPES[fileType.toLowerCase()] || FILE_TYPES.default;
    const IconComponent = config.icon;
    const colorClass = config.color;

    return <IconComponent size={20} className={`${colorClass} ${className}`} />;
};

const StatusIcon = ({ status }) => {
    if (status === "SUCCESS") return <CheckCircle />;
    if (status === "ERROR")
        return <XCircle size={20} className="text-red-500 dark:text-red-400" />;
    return null;
};

const UploadItemRow = ({
    item,
    onRemove,
}) => (
    <div className="flex max-w-[280px] items-center justify-between py-2">
        <div className="flex items-center gap-2 min-w-0 flex-1">
            <FileIcon
                fileType={item.fileType}
                className={
                    item.status === "UPLOADING" ? "opacity-50 p-0.5 pl-0" : "p-0.5 pl-0"
                }
            />
            <span
                className="truncate capitalize text-sm text-gray-700 dark:text-gray-300 cursor-default"
                title={item.fileName}
            >
                {item.fileName}
            </span>
        </div>

        <div className="flex items-center gap-1 ml-2">
            {item.status === "UPLOADING" ? (
                <div className="relative group">
                    <CircleProgress progress={item.progress} />
                    <button
                        onClick={() => onRemove(item.id)}
                        className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full"
                    >
                        <X className="h-3 w-3 text-gray-400 dark:text-gray-500" />
                    </button>
                </div>
            ) : (
                <>
                    <StatusIcon status={item.status} />
                    <button
                        onClick={() => onRemove(item.id)}
                        className="flex items-center justify-center hover:bg-black hover:text-white dark:hover:bg-gray-600 dark:hover:text-gray-200 size-5 rounded-full cursor-pointer transition-colors"
                    >
                        <X className="h-3 w-3" />
                    </button>
                </>
            )}
        </div>
    </div>
);

export const DriveUploadToast = ({
    items,
    onRemoveItem,
    onClearAll,
    className = "fixed bottom-0 right-4 z-[100] w-[320px]",
}) => {
    const [isExpanded, setIsExpanded] = useState(true);
    const uploadingCount = items.filter(
        (item) => item.status === "UPLOADING"
    ).length;

    if (items.length === 0) return null;

    return (
        <div className={className}>
            <div className="bg-white dark:bg-card rounded-[20px] rounded-b-none shadow-2xl border border-blue-300 dark:border-primary/20">
                <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-border/50">
                    <span className="text-md font-semibold text-gray-900 dark:text-foreground">
                        {uploadingCount > 0
                            ? `Uploading ${uploadingCount} item${uploadingCount > 1 ? "s" : ""
                            }`
                            : "Upload complete"}
                    </span>
                    <div className="flex items-center gap-1">
                        <button
                            onClick={() => setIsExpanded(!isExpanded)}
                            className="p-1 rounded transition-colors hover:bg-gray-100 dark:hover:bg-muted"
                            title={isExpanded ? "Collapse" : "Expand"}
                        >
                            {isExpanded ? (
                                <ChevronDown
                                    strokeWidth={2}
                                    className="h-4 w-4 text-gray-800 dark:text-foreground"
                                />
                            ) : (
                                <ChevronUp
                                    strokeWidth={2}
                                    className="h-4 w-4 text-gray-800 dark:text-foreground"
                                />
                            )}
                        </button>
                        <button
                            onClick={onClearAll}
                            className="p-1 hover:bg-gray-100 dark:hover:bg-muted rounded transition-colors"
                            title="Clear all"
                        >
                            <X className="h-4 w-4 text-gray-800 dark:text-foreground" />
                        </button>
                    </div>
                </div>
                {isExpanded && (
                    <div className="max-h-64 overflow-y-auto custom-scrollbar">
                        {items.map((item) => (
                            <div
                                key={item.id}
                                className="group px-4 hover:bg-gray-50 dark:hover:bg-muted/50 transition-colors"
                            >
                                <UploadItemRow item={item} onRemove={onRemoveItem} />
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};
