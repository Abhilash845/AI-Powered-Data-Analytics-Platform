import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, AlertTriangle, CheckCircle, Info } from 'lucide-react';
import { Button } from './button';

export function ActionModal({
    isOpen,
    onClose,
    type = 'confirmation', // 'confirmation', 'success', 'error', 'info'
    title,
    description,
    onConfirm,
    confirmText = 'Confirm',
    cancelText = 'Cancel',
    icon: CustomIcon
}) {
    if (!isOpen) return null;

    const getIcon = () => {
        if (CustomIcon) return CustomIcon;
        switch (type) {
            case 'confirmation': return AlertTriangle;
            case 'error': return AlertTriangle;
            case 'success': return CheckCircle;
            default: return Info;
        }
    };

    const Icon = getIcon();

    const getIconColor = () => {
        switch (type) {
            case 'confirmation': return 'text-amber-500 bg-amber-500/10';
            case 'error': return 'text-destructive bg-destructive/10';
            case 'success': return 'text-green-500 bg-green-500/10';
            default: return 'text-primary bg-primary/10';
        }
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <>
                    {/* Backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
                    >
                        {/* Modal */}
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 20 }}
                            onClick={(e) => e.stopPropagation()}
                            className="bg-card border border-border/50 rounded-2xl shadow-xl w-full max-w-md overflow-hidden"
                        >
                            <div className="p-6">
                                <div className="flex items-start gap-4">
                                    <div className={`p-3 rounded-full ${getIconColor()}`}>
                                        <Icon className="h-6 w-6" />
                                    </div>
                                    <div className="flex-1">
                                        <h3 className="text-lg font-semibold text-foreground mb-2">
                                            {title}
                                        </h3>
                                        <p className="text-muted-foreground text-sm leading-relaxed">
                                            {description}
                                        </p>
                                    </div>
                                    <button
                                        onClick={onClose}
                                        className="p-1 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                                    >
                                        <X className="h-5 w-5" />
                                    </button>
                                </div>

                                <div className="flex justify-end gap-3 mt-6">
                                    {type === 'confirmation' ? (
                                        <>
                                            <Button variant="outline" onClick={onClose}>
                                                {cancelText}
                                            </Button>
                                            <Button
                                                onClick={() => {
                                                    if (onConfirm) onConfirm();
                                                    onClose();
                                                }}
                                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                            >
                                                {confirmText}
                                            </Button>
                                        </>
                                    ) : (
                                        <Button
                                            onClick={() => {
                                                if (onConfirm) onConfirm();
                                                onClose();
                                            }}
                                            className="bg-primary text-primary-foreground hover:bg-primary/90"
                                        >
                                            {confirmText || 'Close'}
                                        </Button>
                                    )}
                                </div>
                            </div>
                        </motion.div>
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    );
}
