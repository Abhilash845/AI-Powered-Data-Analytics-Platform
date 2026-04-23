import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getDatasetDetails, trainAutoML, getChartData, manualPreprocess } from '../services/api';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Select } from '../components/ui/custom-select';
import { Skeleton } from '../components/ui/skeleton';
import {
  ArrowLeft,
  Database,
  BarChart3,
  Table2,
  Brain,
  ChevronLeft,
  ChevronRight,
  X,
  Loader2,
  CheckCircle2,
  Activity,
  TrendingUp,
  Search,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Filter,
  PieChart,
  LineChart,
  ScatterChart,
  Grid3X3
} from 'lucide-react';
import { ToastSave } from '../components/ui/toast-save';
import { PreprocessingModal } from '../components/preprocessing-modal';
import { motion, AnimatePresence } from 'framer-motion';

export default function DatasetDetail() {
  const { datasetId } = useParams();
  const navigate = useNavigate();
  const [dataset, setDataset] = useState(null);
  const [preview, setPreview] = useState([]);
  const [stats, setStats] = useState(null);
  const [correlation, setCorrelation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('preview');
  const [page, setPage] = useState(1);

  const [showTrainModal, setShowTrainModal] = useState(false);
  const [showPreprocessingModal, setShowPreprocessingModal] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [targetColumn, setTargetColumn] = useState('');
  const [training, setTraining] = useState(false);
  const [trainResult, setTrainResult] = useState(null);
  const [saveState, setSaveState] = useState("initial");

  useEffect(() => {
    if (saveState === 'success' || saveState === 'loading') {
      // We handle state manually
    }
    if (saveState === 'success') {
      // Keep success state until modal is closed or user navigates
    }
  }, [saveState]);

  // Filter, Sort, Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [sortColumn, setSortColumn] = useState(null);
  const [sortDirection, setSortDirection] = useState('asc');
  const [columnFilters, setColumnFilters] = useState({});
  const [showFilters, setShowFilters] = useState(false);
  const [selectedColumns, setSelectedColumns] = useState([]);

  // Chart State
  const [chartType, setChartType] = useState('bar');
  const [chartColumn, setChartColumn] = useState('');
  const [chartData, setChartData] = useState(null);
  const [loadingChart, setLoadingChart] = useState(false);

  const rowsPerPage = 50;

  useEffect(() => {
    loadDataset();
  }, [datasetId]);

  const loadDataset = async () => {
    try {
      const data = await getDatasetDetails(datasetId);
      setDataset(data);
      setPreview(data.preview || []);
      setStats(data.statistics);
      setCorrelation(data.correlation);

      // Initialize selected columns with all columns
      if (data.preview && data.preview.length > 0) {
        setSelectedColumns(Object.keys(data.preview[0]));
      }
    } catch (error) {
      console.error('Error loading dataset:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePreprocessing = async (config) => {
    setProcessing(true);
    try {
      const result = await manualPreprocess(datasetId, config);
      setShowPreprocessingModal(false);

      // Update the dataset ID in the URL to the processed one
      // The backend creates a new ID: {dataset_id}_processed
      // Ideally we should navigate to the new dataset or reload
      // For simplicity, let's navigate to the new dataset if it's different
      if (result.processed_dataset_id) {
        // Force reload or navigation
        // Since we can't easily change the ID of the current page without re-rendering everything,
        // let's navigate to the new dataset
        navigate(`/dataset/${result.processed_dataset_id}`);
      } else {
        loadDataset(); // Fallback
      }

      // Show success toast (optional)
      alert("Preprocessing completed successfully!");

    } catch (error) {
      console.error('Preprocessing error:', error);
      alert('Preprocessing failed: ' + error.message);
    } finally {
      setProcessing(false);
    }
  };

  const handleTrainAutoML = async () => {
    if (!targetColumn) return;

    setTraining(true);
    setSaveState('loading');
    try {
      const result = await trainAutoML(datasetId, targetColumn);
      setTrainResult(result);
      setSaveState('success');
    } catch (error) {
      console.error('Error training model:', error);
      alert('Training failed: ' + error.message);
      setSaveState('initial');
    } finally {
      setTraining(false);
    }
  };

  const loadChartData = async () => {
    if (!chartColumn) return;

    setLoadingChart(true);
    try {
      const data = await getChartData(datasetId, chartType, { column: chartColumn });
      setChartData(data);
    } catch (error) {
      console.error('Error loading chart data:', error);
    } finally {
      setLoadingChart(false);
    }
  };

  useEffect(() => {
    if (chartColumn && activeTab === 'visualize') {
      loadChartData();
    }
  }, [chartColumn, chartType]);

  const columns = preview.length > 0 ? Object.keys(preview[0]) : [];
  const numericColumns = useMemo(() => {
    if (preview.length === 0) return [];
    return columns.filter(col => {
      const val = preview[0][col];
      return typeof val === 'number' || !isNaN(parseFloat(val));
    });
  }, [preview, columns]);

  const categoricalColumns = useMemo(() => {
    if (preview.length === 0) return [];
    return columns.filter(col => !numericColumns.includes(col));
  }, [preview, columns, numericColumns]);

  // Filtered, Sorted, and Searched Data
  const processedData = useMemo(() => {
    let data = [...preview];

    // Apply search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      data = data.filter(row =>
        Object.values(row).some(val =>
          String(val).toLowerCase().includes(query)
        )
      );
    }

    // Apply column filters
    Object.entries(columnFilters).forEach(([col, filterValue]) => {
      if (filterValue) {
        data = data.filter(row =>
          String(row[col]).toLowerCase().includes(filterValue.toLowerCase())
        );
      }
    });

    // Apply sorting
    if (sortColumn) {
      data.sort((a, b) => {
        const aVal = a[sortColumn];
        const bVal = b[sortColumn];

        // Handle numeric sorting
        if (!isNaN(parseFloat(aVal)) && !isNaN(parseFloat(bVal))) {
          return sortDirection === 'asc'
            ? parseFloat(aVal) - parseFloat(bVal)
            : parseFloat(bVal) - parseFloat(aVal);
        }

        // String sorting
        const aStr = String(aVal || '').toLowerCase();
        const bStr = String(bVal || '').toLowerCase();
        return sortDirection === 'asc'
          ? aStr.localeCompare(bStr)
          : bStr.localeCompare(aStr);
      });
    }

    return data;
  }, [preview, searchQuery, columnFilters, sortColumn, sortDirection]);

  const totalPages = Math.ceil(processedData.length / rowsPerPage);
  const paginatedData = processedData.slice((page - 1) * rowsPerPage, page * rowsPerPage);

  const handleSort = (column) => {
    if (sortColumn === column) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortColumn(column);
      setSortDirection('asc');
    }
  };

  const handleColumnFilter = (column, value) => {
    setColumnFilters(prev => ({
      ...prev,
      [column]: value
    }));
    setPage(1);
  };

  const clearFilters = () => {
    setSearchQuery('');
    setColumnFilters({});
    setSortColumn(null);
    setSortDirection('asc');
    setPage(1);
  };

  const toggleColumnVisibility = (column) => {
    setSelectedColumns(prev =>
      prev.includes(column)
        ? prev.filter(c => c !== column)
        : [...prev, column]
    );
  };

  const visibleColumns = columns.filter(col => selectedColumns.includes(col));

  const tabs = [
    { id: 'preview', label: 'Data Preview', icon: Table2 },
    { id: 'statistics', label: 'Statistics', icon: BarChart3 },
    { id: 'correlation', label: 'Correlation', icon: Activity },
    { id: 'visualize', label: 'Visualizations', icon: PieChart },
  ];

  // Simple bar chart renderer
  const renderChart = () => {
    if (!chartData || !chartData.data) return null;

    const maxValue = Math.max(...chartData.data.map(d => d.value));

    if (chartType === 'bar') {
      return (
        <div className="space-y-3">
          {chartData.data.slice(0, 15).map((item, idx) => (
            <div key={idx} className="flex items-center gap-4">
              <span className="text-sm text-muted-foreground w-32 truncate">
                {item.label}
              </span>
              <div className="flex-1 h-8 bg-muted/30 rounded-lg overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${(item.value / maxValue) * 100}%` }}
                  transition={{ duration: 0.5, delay: idx * 0.05 }}
                  className="h-full bg-gradient-to-r from-primary to-secondary rounded-lg flex items-center justify-end px-2"
                >
                  <span className="text-xs text-white font-medium">
                    {item.value.toLocaleString()}
                  </span>
                </motion.div>
              </div>
            </div>
          ))}
        </div>
      );
    }

    if (chartType === 'pie') {
      const total = chartData.data.reduce((sum, d) => sum + d.value, 0);
      const colors = ['#6366f1', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#ec4899'];

      return (
        <div className="flex flex-col md:flex-row items-center gap-8">
          <div className="relative w-64 h-64">
            <svg viewBox="0 0 100 100" className="w-full h-full transform -rotate-90">
              {(() => {
                let accumulated = 0;
                return chartData.data.slice(0, 7).map((item, idx) => {
                  const percentage = (item.value / total) * 100;
                  const dashArray = `${percentage} ${100 - percentage}`;
                  const dashOffset = -accumulated;
                  accumulated += percentage;

                  return (
                    <circle
                      key={idx}
                      cx="50"
                      cy="50"
                      r="40"
                      fill="transparent"
                      stroke={colors[idx % colors.length]}
                      strokeWidth="20"
                      strokeDasharray={dashArray}
                      strokeDashoffset={dashOffset}
                      className="transition-all duration-500"
                    />
                  );
                });
              })()}
            </svg>
          </div>
          <div className="space-y-2">
            {chartData.data.slice(0, 7).map((item, idx) => (
              <div key={idx} className="flex items-center gap-3">
                <div
                  className="w-4 h-4 rounded-full"
                  style={{ backgroundColor: colors[idx % colors.length] }}
                />
                <span className="text-sm text-foreground">{item.label}</span>
                <span className="text-sm text-muted-foreground">
                  ({((item.value / total) * 100).toFixed(1)}%)
                </span>
              </div>
            ))}
          </div>
        </div>
      );
    }

    if (chartType === 'line') {
      const points = chartData.data.slice(0, 20).map((d, i) => ({
        x: (i / (chartData.data.length - 1)) * 100,
        y: 100 - ((d.value / maxValue) * 80)
      }));
      const pathData = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');

      return (
        <div className="w-full">
          <svg viewBox="0 0 100 100" className="w-full h-64">
            {/* Grid lines */}
            {[0, 25, 50, 75, 100].map(y => (
              <line key={y} x1="0" y1={y} x2="100" y2={y} stroke="currentColor" strokeOpacity="0.1" />
            ))}
            {/* Line path */}
            <motion.path
              d={pathData}
              fill="none"
              stroke="url(#lineGradient)"
              strokeWidth="2"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 1 }}
            />
            {/* Area under line */}
            <motion.path
              d={`${pathData} L 100 100 L 0 100 Z`}
              fill="url(#areaGradient)"
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.3 }}
              transition={{ delay: 0.5 }}
            />
            {/* Points */}
            {points.map((p, i) => (
              <motion.circle
                key={i}
                cx={p.x}
                cy={p.y}
                r="2"
                fill="#6366f1"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.5 + i * 0.05 }}
              />
            ))}
            <defs>
              <linearGradient id="lineGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#6366f1" />
                <stop offset="100%" stopColor="#8b5cf6" />
              </linearGradient>
              <linearGradient id="areaGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#6366f1" />
                <stop offset="100%" stopColor="transparent" />
              </linearGradient>
            </defs>
          </svg>
          <div className="flex justify-between mt-2 text-xs text-muted-foreground">
            {chartData.data.slice(0, 5).map((d, i) => (
              <span key={i} className="truncate max-w-16">{d.label}</span>
            ))}
          </div>
        </div>
      );
    }

    if (chartType === 'scatter') {
      return (
        <div className="w-full">
          <svg viewBox="0 0 100 100" className="w-full h-64">
            {/* Grid */}
            {[0, 25, 50, 75, 100].map(v => (
              <g key={v}>
                <line x1="0" y1={v} x2="100" y2={v} stroke="currentColor" strokeOpacity="0.1" />
                <line x1={v} y1="0" x2={v} y2="100" stroke="currentColor" strokeOpacity="0.1" />
              </g>
            ))}
            {/* Scatter points */}
            {chartData.data.slice(0, 50).map((d, i) => (
              <motion.circle
                key={i}
                cx={(i / 50) * 90 + 5}
                cy={100 - ((d.value / maxValue) * 80) - 10}
                r="3"
                fill="#6366f1"
                fillOpacity="0.7"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: i * 0.02 }}
              />
            ))}
          </svg>
        </div>
      );
    }

    if (chartType === 'heatmap' && correlation) {
      // Check if correlation matches backend format { columns, values }
      let corrKeys = [];
      let corrData = correlation;

      if (correlation.columns && correlation.values) {
        // Backend format
        corrKeys = correlation.columns;
        // Convert to map for easier access or just use indices
        // Actually, let's keep it simple and use indices
      } else {
        // Fallback or object map format
        corrKeys = Object.keys(correlation);
      }

      const cellSize = 100 / corrKeys.length;

      return (
        <div className="w-full">
          <div className="overflow-x-auto">
            <div className="min-w-[400px]">
              {/* Column Headers */}
              <div className="flex mb-2 pl-20">
                {corrKeys.map((col) => (
                  <div
                    key={col}
                    className="flex-1 text-xs text-center text-muted-foreground truncate px-1"
                    style={{ minWidth: '50px' }}
                  >
                    {col}
                  </div>
                ))}
              </div>
              {/* Heatmap Grid */}
              {corrKeys.map((row, rowIdx) => (
                <div key={row} className="flex items-center">
                  <div className="w-20 text-xs text-muted-foreground truncate pr-2 text-right">
                    {row}
                  </div>
                  <div className="flex flex-1">
                    {corrKeys.map((col, colIdx) => {
                      let val = 0;
                      if (correlation.values && Array.isArray(correlation.values)) {
                        // Backend format: values[rowIdx][colIdx]
                        val = correlation.values[rowIdx]?.[colIdx] || 0;
                      } else {
                        // Object format
                        val = correlation[row]?.[col] || 0;
                      }

                      const absVal = Math.abs(val);
                      const bgColor = val >= 0
                        ? `rgba(34, 197, 94, ${absVal * 0.8})`
                        : `rgba(239, 68, 68, ${absVal * 0.8})`;

                      return (
                        <motion.div
                          key={`${row}-${col}`}
                          initial={{ opacity: 0, scale: 0.8 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ delay: (rowIdx * corrKeys.length + colIdx) * 0.01 }}
                          className="aspect-square flex items-center justify-center text-xs font-medium rounded-sm m-0.5 cursor-pointer hover:ring-2 hover:ring-primary transition-all"
                          style={{
                            backgroundColor: bgColor,
                            color: absVal > 0.4 ? 'white' : 'inherit',
                            minWidth: '40px',
                            flex: 1
                          }}
                          title={`${row} vs ${col}: ${val.toFixed(3)}`}
                        >
                          {val.toFixed(1)}
                        </motion.div>
                      );
                    })}
                  </div>
                </div>
              ))}
              {/* Legend */}
              <div className="flex items-center justify-center gap-6 mt-6">
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded bg-red-500/80" />
                  <span className="text-xs text-muted-foreground">Negative (-1)</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded bg-gray-300" />
                  <span className="text-xs text-muted-foreground">No correlation (0)</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded bg-green-500/80" />
                  <span className="text-xs text-muted-foreground">Positive (+1)</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return null;
  };

  // Skeleton Loading State
  if (loading) {
    return (
      <div className="min-h-screen bg-background relative">
        <div className="absolute inset-0 grid-pattern opacity-30" />
        <div className="relative max-w-8xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-8">
            <Skeleton className="h-5 w-24 mb-4" />
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <Skeleton className="h-10 w-80 mb-2" />
                <div className="flex gap-4">
                  <Skeleton className="h-5 w-24" />
                  <Skeleton className="h-5 w-20" />
                </div>
              </div>
              <Skeleton className="h-12 w-48" />
            </div>
          </div>
          <div className="flex gap-2 mb-6">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-10 w-32 rounded-lg" />
            ))}
          </div>
          <div className="bg-card rounded-2xl border border-border/50 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border/50">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <th key={i} className="px-4 py-4">
                        <Skeleton className="h-5 w-24" />
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((row) => (
                    <tr key={row} className="border-b border-border/30">
                      {[1, 2, 3, 4, 5].map((col) => (
                        <td key={col} className="px-4 py-3">
                          <Skeleton className="h-4 w-20" />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background relative">
      <div className="absolute inset-0 grid-pattern opacity-30" />
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-gradient-radial from-primary/10 via-transparent to-transparent blur-3xl" />

      <div className="relative max-w-8xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-8"
        >
          <PreprocessingModal
            isOpen={showPreprocessingModal}
            onClose={() => setShowPreprocessingModal(false)}
            onApply={handlePreprocessing}
            columns={columns}
            numericColumns={numericColumns}
            categoricalColumns={categoricalColumns}
            processing={processing}
          />

          <button
            onClick={() => navigate('/datasets')}
            className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-4"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Datasets
          </button>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl md:text-4xl font-bold text-foreground flex items-center gap-3">
                <Database className="h-8 w-8 text-primary" />
                {dataset?.filename}
              </h1>
              <div className="flex items-center gap-4 mt-2 text-muted-foreground">
                <span>{dataset?.rows?.toLocaleString()} rows</span>
                <span>•</span>
                <span>{dataset?.columns} columns</span>
              </div>
            </div>

            <div className="flex gap-3">
              <Button
                onClick={() => setShowPreprocessingModal(true)}
                size="lg"
                variant="outline"
                className="gap-2"
              >
                <Table2 className="h-5 w-5" />
                Preprocess Data
              </Button>
              <Button
                onClick={() => setShowTrainModal(true)}
                size="lg"
                className="bg-gradient-to-r from-primary to-secondary hover:opacity-90"
              >
                <Brain className="mr-2 h-5 w-5" />
                Train with AutoML
              </Button>
            </div>
          </div>
        </motion.div>

        {/* Tabs */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="flex gap-2 mb-6 overflow-x-auto pb-2"
        >
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${activeTab === tab.id
                ? 'bg-primary text-primary-foreground'
                : 'bg-card text-muted-foreground hover:text-foreground border border-border/50'
                }`}
            >
              <tab.icon className="h-4 w-4" />
              {tab.label}
            </button>
          ))}
        </motion.div>

        {/* Tab Content */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          {activeTab === 'preview' && (
            <div className="space-y-4">
              {/* Search and Filter Controls */}
              <div className="bg-card rounded-xl border border-border/50 p-4">
                <div className="flex flex-col lg:flex-row gap-4">
                  {/* Search */}
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search across all columns..."
                      value={searchQuery}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setPage(1);
                      }}
                      className="pl-10 bg-background/50"
                    />
                  </div>

                  {/* Filter Toggle */}
                  <Button
                    variant={showFilters ? 'default' : 'outline'}
                    onClick={() => setShowFilters(!showFilters)}
                    className="gap-2"
                  >
                    <Filter className="h-4 w-4" />
                    Filters
                    {Object.values(columnFilters).filter(Boolean).length > 0 && (
                      <span className="ml-1 px-1.5 py-0.5 text-xs rounded-full bg-primary/20">
                        {Object.values(columnFilters).filter(Boolean).length}
                      </span>
                    )}
                  </Button>

                  {/* Clear Filters */}
                  {(searchQuery || Object.values(columnFilters).some(Boolean) || sortColumn) && (
                    <Button variant="ghost" onClick={clearFilters} className="gap-2 text-muted-foreground">
                      <X className="h-4 w-4" />
                      Clear All
                    </Button>
                  )}
                </div>

                {/* Column Filters */}
                <AnimatePresence>
                  {showFilters && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="pt-4 border-t border-border/50 mt-4">
                        <p className="text-sm font-medium text-foreground mb-3">Filter by Column</p>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                          {visibleColumns.slice(0, 8).map((col) => (
                            <div key={col}>
                              <label className="text-xs text-muted-foreground mb-1 block">{col}</label>
                              <Input
                                placeholder={`Filter ${col}...`}
                                value={columnFilters[col] || ''}
                                onChange={(e) => handleColumnFilter(col, e.target.value)}
                                className="h-8 text-sm bg-background/50"
                              />
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Column Visibility */}
                      <div className="pt-4 border-t border-border/50 mt-4">
                        <p className="text-sm font-medium text-foreground mb-3">Show/Hide Columns</p>
                        <div className="flex flex-wrap gap-2">
                          {columns.map((col) => (
                            <button
                              key={col}
                              onClick={() => toggleColumnVisibility(col)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${selectedColumns.includes(col)
                                ? 'bg-primary/10 text-primary border border-primary/30'
                                : 'bg-muted/30 text-muted-foreground border border-border/50'
                                }`}
                            >
                              {col}
                            </button>
                          ))}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Data Table */}
              <div className="bg-card rounded-2xl border border-border/50 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-border/50 bg-muted/30">
                        {visibleColumns.map((col) => (
                          <th
                            key={col}
                            className="px-4 py-4 text-left text-sm font-semibold text-foreground whitespace-nowrap cursor-pointer hover:bg-muted/50 transition-colors"
                            onClick={() => handleSort(col)}
                          >
                            <div className="flex items-center gap-2">
                              {col}
                              {sortColumn === col ? (
                                sortDirection === 'asc' ? (
                                  <ArrowUp className="h-4 w-4 text-primary" />
                                ) : (
                                  <ArrowDown className="h-4 w-4 text-primary" />
                                )
                              ) : (
                                <ArrowUpDown className="h-4 w-4 text-muted-foreground opacity-50" />
                              )}
                            </div>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {paginatedData.map((row, idx) => (
                        <tr
                          key={idx}
                          className="border-b border-border/30 hover:bg-muted/20 transition-colors"
                        >
                          {visibleColumns.map((col) => (
                            <td
                              key={col}
                              className="px-4 py-3 text-sm text-muted-foreground whitespace-nowrap"
                            >
                              {row[col]?.toString() || '-'}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                <div className="p-4 border-t border-border/50 flex flex-col sm:flex-row items-center justify-between gap-4 bg-muted/10">
                  <span className="text-sm text-muted-foreground">
                    Showing {(page - 1) * rowsPerPage + 1} to {Math.min(page * rowsPerPage, processedData.length)} of {processedData.length} rows
                    {processedData.length !== preview.length && (
                      <span className="text-primary ml-1">(filtered from {preview.length})</span>
                    )}
                  </span>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => setPage(p => Math.max(1, p - 1))}
                      disabled={page === 1}
                      className="h-9 w-9"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <span className="text-sm text-foreground px-3">
                      Page {page} of {totalPages || 1}
                    </span>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                      disabled={page === totalPages || totalPages === 0}
                      className="h-9 w-9"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'statistics' && stats && (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {Object.entries(stats).map(([col, data]) => (
                <div
                  key={col}
                  className="bg-card rounded-xl border border-border/50 p-5 hover:border-primary/30 transition-colors"
                >
                  <h4 className="text-sm font-semibold text-foreground mb-4 flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-primary" />
                    {col}
                  </h4>
                  <div className="space-y-2">
                    {Object.entries(data || {}).map(([stat, value]) => (
                      <div key={stat} className="flex justify-between text-sm">
                        <span className="text-muted-foreground capitalize">{stat}</span>
                        <div className="text-foreground font-medium text-right">
                          {typeof value === 'object' && value !== null ? (
                            <div className="text-xs space-y-1">
                              {Object.entries(value).slice(0, 5).map(([k, v]) => (
                                <div key={k} className="flex gap-2 justify-end">
                                  <span className="opacity-70">{k}:</span>
                                  <span>{typeof v === 'number' ? v : JSON.stringify(v)}</span>
                                </div>
                              ))}
                              {Object.keys(value).length > 5 && (
                                <div className="text-muted-foreground italic">...</div>
                              )}
                            </div>
                          ) : (
                            typeof value === 'number' ? value.toFixed(2) : String(value)
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'correlation' && correlation && (
            <div className="bg-card rounded-2xl border border-border/50 p-6 overflow-x-auto">
              <h3 className="text-lg font-semibold text-foreground mb-4">Correlation Matrix</h3>
              <table className="w-full">
                {(() => {
                  let corrKeys = [];
                  if (correlation.columns && correlation.values) {
                    corrKeys = correlation.columns;
                  } else {
                    corrKeys = Object.keys(correlation);
                  }

                  return (
                    <>
                      <thead>
                        <tr>
                          <th className="px-3 py-2"></th>
                          {corrKeys.map((col) => (
                            <th key={col} className="px-3 py-2 text-xs text-muted-foreground font-medium">
                              {col}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {corrKeys.map((row, rowIdx) => (
                          <tr key={row}>
                            <td className="px-3 py-2 text-xs text-muted-foreground font-medium">{row}</td>
                            {corrKeys.map((col, colIdx) => {
                              let val = 0;
                              if (correlation.values && Array.isArray(correlation.values)) {
                                val = correlation.values[rowIdx]?.[colIdx] || 0;
                              } else {
                                val = correlation[row]?.[col] || 0;
                              }
                              return (
                                <td
                                  key={colIdx}
                                  className="px-3 py-2 text-center text-xs"
                                  style={{
                                    backgroundColor: `rgba(99, 102, 241, ${Math.abs(val) * 0.5})`,
                                    color: Math.abs(val) > 0.5 ? 'white' : 'inherit'
                                  }}
                                >
                                  {val.toFixed(2)}
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </>
                  );
                })()}
              </table>
            </div>
          )}

          {activeTab === 'visualize' && (
            <div className="space-y-6">
              {/* Chart Controls */}
              <div className="bg-card rounded-xl border border-border/50 p-4">
                <div className="flex flex-col md:flex-row gap-4">
                  <div className="flex-1">
                    <label className="text-sm font-medium text-foreground mb-2 block">Chart Type</label>
                    <div className="flex gap-2">
                      {[
                        { type: 'bar', icon: BarChart3, label: 'Bar' },
                        { type: 'line', icon: LineChart, label: 'Line' },
                        { type: 'pie', icon: PieChart, label: 'Pie' },
                        { type: 'scatter', icon: ScatterChart, label: 'Scatter' },
                        { type: 'heatmap', icon: Grid3X3, label: 'Heatmap' },
                      ].map((chart) => (
                        <button
                          key={chart.type}
                          onClick={() => setChartType(chart.type)}
                          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${chartType === chart.type
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-muted/30 text-muted-foreground hover:text-foreground border border-border/50'
                            }`}
                        >
                          <chart.icon className="h-4 w-4" />
                          {chart.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex-1">
                    <label className="text-sm font-medium text-foreground mb-2 block">Select Column</label>
                    <Select
                      value={chartColumn}
                      onChange={(val) => setChartColumn(val)}
                      options={columns.map(c => ({ value: c, label: c }))}
                      placeholder="Choose a column..."
                    />
                  </div>
                </div>
              </div>

              {/* Chart Display */}
              <div className="bg-card rounded-2xl border border-border/50 p-6">
                <h3 className="text-lg font-semibold text-foreground mb-6 flex items-center gap-2">
                  {chartType === 'bar' && <BarChart3 className="h-5 w-5 text-primary" />}
                  {chartType === 'line' && <LineChart className="h-5 w-5 text-primary" />}
                  {chartType === 'pie' && <PieChart className="h-5 w-5 text-primary" />}
                  {chartType === 'scatter' && <ScatterChart className="h-5 w-5 text-primary" />}
                  {chartType === 'heatmap' && <Grid3X3 className="h-5 w-5 text-primary" />}
                  {chartType === 'heatmap'
                    ? 'Correlation Heatmap'
                    : (chartColumn ? `${chartColumn} Distribution` : 'Select a column to visualize')}
                </h3>

                {chartType === 'heatmap' ? (
                  correlation ? (
                    renderChart()
                  ) : (
                    <div className="h-64 flex items-center justify-center text-muted-foreground">
                      <p>No correlation data available</p>
                    </div>
                  )
                ) : loadingChart ? (
                  <div className="h-64 flex items-center justify-center">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  </div>
                ) : chartData ? (
                  renderChart()
                ) : (
                  <div className="h-64 flex items-center justify-center text-muted-foreground">
                    <div className="text-center">
                      <BarChart3 className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>Select a column to generate visualization</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Heatmap */}
              {correlation && (
                <div className="bg-card rounded-2xl border border-border/50 p-6">
                  <h3 className="text-lg font-semibold text-foreground mb-6 flex items-center gap-2">
                    <Activity className="h-5 w-5 text-primary" />
                    Correlation Heatmap
                  </h3>
                  {(() => {
                    let corrKeys = [];
                    // Check if correlation matches backend format { columns, values }
                    if (correlation.columns && correlation.values) {
                      corrKeys = correlation.columns;
                    } else {
                      corrKeys = Object.keys(correlation);
                    }

                    return (
                      <div className="overflow-x-auto">
                        <div className="min-w-[400px]">
                          {/* Column Headers */}
                          <div className="flex mb-2 pl-20">
                            {corrKeys.map((col) => (
                              <div key={col} className="flex-1 text-xs text-center text-muted-foreground truncate px-1" style={{ minWidth: '50px' }}>
                                {col}
                              </div>
                            ))}
                          </div>
                          {/* Heatmap Grid */}
                          {corrKeys.map((row, rowIdx) => (
                            <div key={row} className="flex items-center">
                              <div className="w-20 text-xs text-muted-foreground truncate pr-2 text-right">
                                {row}
                              </div>
                              <div className="flex flex-1">
                                {corrKeys.map((col, colIdx) => {
                                  let val = 0;
                                  if (correlation.values && Array.isArray(correlation.values)) {
                                    val = correlation.values[rowIdx]?.[colIdx] || 0;
                                  } else {
                                    val = correlation[row]?.[col] || 0;
                                  }

                                  const absVal = Math.abs(val);
                                  const bgColor = val >= 0
                                    ? `rgba(34, 197, 94, ${absVal * 0.8})`
                                    : `rgba(239, 68, 68, ${absVal * 0.8})`;

                                  return (
                                    <div
                                      key={`${row}-${col}`}
                                      className="aspect-square flex items-center justify-center text-xs font-medium rounded-sm m-0.5"
                                      style={{
                                        backgroundColor: bgColor,
                                        color: absVal > 0.4 ? 'white' : 'inherit',
                                        minWidth: '40px',
                                        flex: 1
                                      }}
                                      title={`${row} vs ${col}: ${val.toFixed(3)}`}
                                    >
                                      {val.toFixed(1)}
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })()}
                  <div className="flex items-center justify-center gap-4 mt-4">
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 rounded bg-red-500/80" />
                      <span className="text-xs text-muted-foreground">Negative</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 rounded bg-gray-300" />
                      <span className="text-xs text-muted-foreground">No correlation</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 rounded bg-green-500/80" />
                      <span className="text-xs text-muted-foreground">Positive</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </motion.div>

        {/* Train Modal */}
        <AnimatePresence>
          {showTrainModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
              onClick={() => setShowTrainModal(false)}
            >
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="bg-card rounded-2xl border border-border/50 p-6 max-w-md w-full shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
                    <Brain className="h-5 w-5 text-primary" />
                    AutoML Training
                  </h2>
                  <button
                    onClick={() => setShowTrainModal(false)}
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                {!trainResult ? (
                  <>
                    <p className="text-muted-foreground mb-6">
                      Select the target column you want to predict. AutoML will automatically
                      find the best algorithm for your data.
                    </p>

                    <div className="mb-6">
                      <label className="text-sm font-medium text-foreground mb-2 block">
                        Target Column
                      </label>
                      <Select
                        value={targetColumn}
                        onChange={(val) => setTargetColumn(val)}
                        options={columns.map(c => ({ value: c, label: c }))}
                        placeholder="Select target column..."
                      />
                    </div>

                    <div className="flex justify-between items-center gap-3">
                      <Button
                        variant="outline"
                        onClick={() => setShowTrainModal(false)}
                        className="flex-1"
                        disabled={training}
                      >
                        Cancel
                      </Button>
                      <ToastSave
                        state={saveState}
                        onSave={handleTrainAutoML}
                        saveDisabled={!targetColumn || training}
                        initialText={null}
                        loadingText="Training Model..."
                        successText="Training Complete"
                        saveText="Start Training"
                        resetText="Reset Options"
                        onReset={() => {
                          setTargetColumn('');
                          setSaveState('initial');
                        }}
                      />
                    </div>
                  </>
                ) : (
                  <div className="text-center">
                    <div className="p-4 rounded-full bg-green-500/10 w-fit mx-auto mb-4">
                      <CheckCircle2 className="h-12 w-12 text-green-500" />
                    </div>
                    <h3 className="text-lg font-semibold text-foreground mb-2">
                      Training Complete!
                    </h3>
                    <p className="text-muted-foreground mb-4">
                      Best algorithm: <span className="text-primary font-medium">
                        {trainResult.best_algorithm?.replace('_', ' ').toUpperCase()}
                      </span>
                    </p>
                    <div className="flex gap-3">
                      <Button
                        variant="outline"
                        onClick={() => {
                          setShowTrainModal(false);
                          setTrainResult(null);
                        }}
                        className="flex-1"
                      >
                        Close
                      </Button>
                      <Button
                        onClick={() => navigate('/models')}
                        className="flex-1 bg-gradient-to-r from-primary to-secondary hover:opacity-90"
                      >
                        View Models
                      </Button>
                    </div>
                  </div>
                )}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
