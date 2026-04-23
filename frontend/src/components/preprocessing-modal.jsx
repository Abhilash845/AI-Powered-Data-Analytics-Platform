import { useState } from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "./ui/dialog";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "./ui/select"
import { Checkbox } from "./ui/checkbox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { Loader2, Wand2 } from 'lucide-react';
import { motion } from 'framer-motion';

export function PreprocessingModal({ isOpen, onClose, onApply, columns, numericColumns, categoricalColumns, processing }) {
    const [activeTab, setActiveTab] = useState("cleaning");
    const [config, setConfig] = useState({
        remove_duplicates: false,
        missing_values: { strategy: 'drop', fill_value: 0 },
        outliers: { method: 'iqr', threshold: 1.5, columns: [] },
        normalization: { method: 'minmax', columns: [] },
        encoding: { method: 'label', columns: [] }
    });

    const handleConfigChange = (section, key, value) => {
        setConfig(prev => ({
            ...prev,
            [section]: {
                ...prev[section],
                [key]: value
            }
        }));
    };

    const toggleColumn = (section, column) => {
        setConfig(prev => {
            const currentCols = prev[section].columns || [];
            const newCols = currentCols.includes(column)
                ? currentCols.filter(c => c !== column)
                : [...currentCols, column];

            return {
                ...prev,
                [section]: {
                    ...prev[section],
                    columns: newCols
                }
            };
        });
    };

    const handleApply = () => {
        // Filter out sections that haven't been configured/enabled
        const cleanConfig = {};
        if (config.remove_duplicates) cleanConfig.remove_duplicates = true;

        // Only include missing values if selected (we'll just assume drop isn't default unless explicit)
        // Actually simplicity: Pass everything, backend handles logic.
        // But let's be smart:
        cleanConfig.missing_values = config.missing_values;

        if (config.outliers.columns.length > 0) cleanConfig.outliers = config.outliers;
        if (config.normalization.columns.length > 0) cleanConfig.normalization = config.normalization;
        if (config.encoding.columns.length > 0) cleanConfig.encoding = config.encoding;

        onApply(cleanConfig);
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[700px] max-h-[85vh] overflow-y-auto custom-scrollbar">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Wand2 className="h-5 w-5 text-primary" />
                        Data Preprocessing
                    </DialogTitle>
                    <DialogDescription>
                        Clean and transform your dataset to prepare it for analysis and machine learning.
                    </DialogDescription>
                </DialogHeader>

                <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full mt-4">
                    <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="cleaning">Cleaning</TabsTrigger>
                        <TabsTrigger value="transformation">Transformation</TabsTrigger>
                    </TabsList>

                    <div className="mt-4 space-y-4 min-h-[300px]">
                        <TabsContent value="cleaning" className="space-y-6">
                            {/* Duplicates */}
                            <div className="space-y-3 p-4 border rounded-lg bg-muted/20">
                                <div className="flex items-center space-x-2">
                                    <Checkbox
                                        id="remove_duplicates"
                                        checked={config.remove_duplicates}
                                        onCheckedChange={(checked) => setConfig(prev => ({ ...prev, remove_duplicates: checked }))}
                                    />
                                    <Label htmlFor="remove_duplicates" className="font-semibold">Remove Duplicate Rows</Label>
                                </div>
                                <p className="text-sm text-muted-foreground ml-6">
                                    Automatically detect and remove identical rows from the dataset.
                                </p>
                            </div>

                            {/* Missing Values */}
                            <div className="space-y-3 p-4 border rounded-lg bg-muted/20">
                                <Label className="font-semibold">Missing Values Strategy</Label>
                                <Select
                                    value={config.missing_values.strategy}
                                    onValueChange={(val) => handleConfigChange('missing_values', 'strategy', val)}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select strategy" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="drop">Drop Rows</SelectItem>
                                        <SelectItem value="fill_mean">Fill with Mean (Numeric)</SelectItem>
                                        <SelectItem value="fill_median">Fill with Median (Numeric)</SelectItem>
                                        <SelectItem value="fill_mode">Fill with Mode (Most Frequent)</SelectItem>
                                        <SelectItem value="fill_constant">Fill with Zero/Constant</SelectItem>
                                        <SelectItem value="forward_fill">Forward Fill</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            {/* Outliers */}
                            <div className="space-y-3 p-4 border rounded-lg bg-muted/20">
                                <div className="flex justify-between items-center">
                                    <Label className="font-semibold">Handle Outliers</Label>
                                    <div className="flex items-center gap-2">
                                        <span className="text-xs text-muted-foreground">Method:</span>
                                        <Select
                                            value={config.outliers.method}
                                            onValueChange={(val) => handleConfigChange('outliers', 'method', val)}
                                        >
                                            <SelectTrigger className="h-7 w-24 text-xs">
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="iqr">IQR</SelectItem>
                                                <SelectItem value="zscore">Z-Score</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mt-2">
                                    {numericColumns.map(col => (
                                        <div key={col} className="flex items-center space-x-2">
                                            <Checkbox
                                                id={`outlier-${col}`}
                                                checked={config.outliers.columns.includes(col)}
                                                onCheckedChange={() => toggleColumn('outliers', col)}
                                            />
                                            <Label htmlFor={`outlier-${col}`} className="text-xs truncate" title={col}>{col}</Label>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </TabsContent>

                        <TabsContent value="transformation" className="space-y-6">
                            {/* Normalization */}
                            <div className="space-y-3 p-4 border rounded-lg bg-muted/20">
                                <div className="flex justify-between items-center">
                                    <Label className="font-semibold">Normalization / Scaling</Label>
                                    <Select
                                        value={config.normalization.method}
                                        onValueChange={(val) => handleConfigChange('normalization', 'method', val)}
                                    >
                                        <SelectTrigger className="h-7 w-32 text-xs">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="minmax">Min-Max Scaling</SelectItem>
                                            <SelectItem value="standard">Standard Scaling</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <p className="text-xs text-muted-foreground mb-2">Select numeric columns to scale:</p>
                                <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mt-2 max-h-32 overflow-y-auto">
                                    {numericColumns.map(col => (
                                        <div key={col} className="flex items-center space-x-2">
                                            <Checkbox
                                                id={`norm-${col}`}
                                                checked={config.normalization.columns.includes(col)}
                                                onCheckedChange={() => toggleColumn('normalization', col)}
                                            />
                                            <Label htmlFor={`norm-${col}`} className="text-xs truncate" title={col}>{col}</Label>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Encoding */}
                            <div className="space-y-3 p-4 border rounded-lg bg-muted/20">
                                <div className="flex justify-between items-center">
                                    <Label className="font-semibold">Categorical Encoding</Label>
                                    <Select
                                        value={config.encoding.method}
                                        onValueChange={(val) => handleConfigChange('encoding', 'method', val)}
                                    >
                                        <SelectTrigger className="h-7 w-32 text-xs">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="label">Label Encoding</SelectItem>
                                            <SelectItem value="onehot">One-Hot Encoding</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <p className="text-xs text-muted-foreground mb-2">Select categorical columns to encode:</p>
                                <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mt-2 max-h-32 overflow-y-auto">
                                    {categoricalColumns.map(col => (
                                        <div key={col} className="flex items-center space-x-2">
                                            <Checkbox
                                                id={`enc-${col}`}
                                                checked={config.encoding.columns.includes(col)}
                                                onCheckedChange={() => toggleColumn('encoding', col)}
                                            />
                                            <Label htmlFor={`enc-${col}`} className="text-xs truncate" title={col}>{col}</Label>
                                        </div>
                                    ))}
                                    {categoricalColumns.length === 0 && (
                                        <p className="text-xs text-muted-foreground col-span-3">No categorical columns found.</p>
                                    )}
                                </div>
                            </div>
                        </TabsContent>
                    </div>
                </Tabs>

                <DialogFooter className="gap-2 sm:gap-0">
                    <Button variant="outline" onClick={onClose} disabled={processing}>Cancel</Button>
                    <Button onClick={handleApply} disabled={processing} className="bg-gradient-to-r from-primary to-secondary">
                        {processing ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Processing...
                            </>
                        ) : (
                            <>Apply Changes</>
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
