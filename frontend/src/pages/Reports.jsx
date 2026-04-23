import { useState, useEffect } from 'react';
import { listUserDatasets, getUserModels, generateReport } from '../services/api';
import { auth } from '../services/firebase';
import { Button } from '../components/ui/button';
import { Select } from '../components/ui/custom-select';
import { Skeleton } from '../components/ui/skeleton';
import axios from 'axios';
import {
  FileText,
  Database,
  Brain,
  Download,
  Loader2,
  CheckCircle2,
  AlertCircle,
  BarChart3,
  Activity,
  HardDrive,
  AlertTriangle,
  Sparkles
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { ActionModal } from '../components/ui/action-modal';
import { ToastSave } from '../components/ui/toast-save';

export default function Reports() {
  const [datasets, setDatasets] = useState([]);
  const [models, setModels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDataset, setSelectedDataset] = useState('');
  const [selectedModel, setSelectedModel] = useState('');
  const [includeModel, setIncludeModel] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [report, setReport] = useState(null);

  const [modal, setModal] = useState({ open: false, type: 'error', title: '', description: '' });
  const [saveState, setSaveState] = useState("initial");

  useEffect(() => {
    if (saveState === 'success') {
      const timer = setTimeout(() => {
        setSaveState('initial');
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [saveState]);

  useEffect(() => {
    if (saveState !== 'loading') {
      setSaveState('initial');
    }
  }, [selectedDataset, selectedModel, includeModel]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [datasetsData, modelsData] = await Promise.all([
        listUserDatasets(),
        getUserModels()
      ]);
      setDatasets(datasetsData.datasets || []);
      setModels(modelsData.models || []);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateReport = async () => {
    if (!selectedDataset) return;

    setGenerating(true);
    setSaveState('loading');
    setReport(null);

    try {
      const datasetName = datasets.find(d => d.id === selectedDataset)?.filename || 'Dataset';
      const data = await generateReport(selectedDataset, datasetName, includeModel, selectedModel || null);
      setReport(data);
      setSaveState('success');
    } catch (error) {
      console.error('Error generating report:', error);
      setModal({
        open: true,
        type: 'error',
        title: 'Report Generation Failed',
        description: error.message || 'An error occurred while generating the report.'
      });
      setSaveState('initial');
    } finally {
      setGenerating(false);
      if (!report && saveState !== 'initial') {
        // If we reached here without report (error case handled above, but just in case)
        // Actually if success, we set it below.
      }
    }
  };



  const scrollToSection = (id) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high': return 'text-red-500 bg-red-500/10 border-red-500/30';
      case 'medium': return 'text-amber-500 bg-amber-500/10 border-amber-500/30';
      case 'low': return 'text-blue-500 bg-blue-500/10 border-blue-500/30';
      default: return 'text-muted-foreground bg-muted/50 border-border/50';
    }
  };

  const getPriorityIcon = (priority) => {
    switch (priority) {
      case 'high': return AlertTriangle;
      case 'medium': return AlertCircle;
      default: return CheckCircle2;
    }
  };

  // Skeleton Loading State
  if (loading) {
    return (
      <div className="min-h-screen bg-background relative">
        <div className="absolute inset-0 grid-pattern opacity-30" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Header Skeleton */}
          <div className="mb-8">
            <Skeleton className="h-10 w-48 mb-2" />
            <Skeleton className="h-5 w-96" />
          </div>

          {/* Form Card Skeleton */}
          <div className="bg-card rounded-2xl border border-border/50 p-6 mb-8">
            <Skeleton className="h-6 w-56 mb-6" />
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <Skeleton className="h-4 w-28 mb-2" />
                <Skeleton className="h-12 w-full rounded-xl" />
              </div>
              <div>
                <Skeleton className="h-6 w-64 mb-4" />
                <Skeleton className="h-12 w-full rounded-xl" />
              </div>
            </div>
            <Skeleton className="h-12 w-48 mt-6" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background relative">
      {/* Background Pattern */}
      <div className="absolute inset-0 grid-pattern opacity-30" />
      <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-gradient-radial from-primary/10 via-transparent to-transparent blur-3xl" />

      <div className="relative max-w-8xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-8"
        >
          <h1 className="text-3xl md:text-4xl font-bold text-foreground flex items-center gap-3">
            <FileText className="h-8 w-8 text-primary" />
            Reports
          </h1>
          <p className="text-muted-foreground mt-2">
            Generate comprehensive analytical reports with AI-powered insights
          </p>
        </motion.div>

        {/* Generate Report Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="bg-card rounded-2xl border border-border/50 p-6 mb-8"
        >
          <h2 className="text-xl font-semibold text-foreground mb-6 flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            Generate Analytical Report
          </h2>

          <div className="grid md:grid-cols-2 gap-6">
            {/* Dataset Selection */}
            <div>
              <label className="text-sm font-medium text-foreground mb-2 block">
                Select Dataset *
              </label>
              <Select
                value={selectedDataset}
                onChange={(val) => setSelectedDataset(val)}
                options={datasets.map(d => ({
                  value: d.id,
                  label: `${d.filename} (${d.rows} rows × ${d.columns} cols)`
                }))}
                placeholder="-- Choose a dataset --"
              />
            </div>

            {/* Model Selection */}
            <div>
              <label className="flex items-center gap-3 cursor-pointer mb-4">
                <div className="relative">
                  <input
                    type="checkbox"
                    checked={includeModel}
                    onChange={(e) => setIncludeModel(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-10 h-6 bg-muted rounded-full peer-checked:bg-primary transition-colors"></div>
                  <div className="absolute left-1 top-1 w-4 h-4 bg-white rounded-full transition-transform peer-checked:translate-x-4"></div>
                </div>
                <span className="text-sm font-medium text-foreground">Include model performance metrics</span>
              </label>

              {includeModel && (
                <Select
                  value={selectedModel}
                  onChange={(val) => setSelectedModel(val)}
                  options={models.map(m => ({
                    value: m.id,
                    label: `${m.algorithm?.replace('_', ' ').toUpperCase()} - ${new Date(m.created_at).toLocaleDateString()}`
                  }))}
                  placeholder="-- Choose a model (optional) --"
                />
              )}
            </div>
          </div>

          <div className="flex justify-start mt-6">
            <ToastSave
              state={saveState}
              onSave={handleGenerateReport}
              onReset={() => {
                setSelectedDataset('');
                setSelectedModel('');
                setIncludeModel(false);
                setReport(null);
                setSaveState('initial');
              }}
              saveDisabled={!selectedDataset || generating}
              initialText="Ready to generate"
              loadingText="Generating Report..."
              successText="Report Generated"
              saveText="Generate Report"
              resetText="Reset Form"
            />
          </div>
        </motion.div>

        {/* Generated Report */}
        <AnimatePresence>
          {report && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="bg-card rounded-2xl border border-border/50 overflow-hidden"
            >
              {/* Report Header */}
              <div className="p-6 border-b border-border/50 bg-gradient-to-r from-primary/5 to-secondary/5">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-2xl font-bold text-foreground">
                      {report.report_metadata?.dataset_name || report.dataset_name}
                    </h2>
                    <p className="text-sm text-muted-foreground mt-1">
                      Generated: {new Date(report.report_metadata?.generated_at || report.generated_at).toLocaleString()}
                    </p>
                  </div>
                  <Button variant="outline" className="gap-2">
                    <Download className="h-4 w-4" />
                    Export
                  </Button>
                </div>
              </div>

              <div className="flex gap-6 p-6">
                {/* Quick Nav Sidebar */}
                <div className="hidden lg:block w-64 flex-shrink-0 sticky top-6 h-fit">
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-muted-foreground px-3 mb-2">ON THIS PAGE</p>
                    <button onClick={() => scrollToSection('overview')} className="w-full text-left px-3 py-2 text-sm rounded-lg hover:bg-muted/50 text-foreground transition-colors flex items-center gap-2">
                      <Database className="h-4 w-4" /> Overview
                    </button>
                    {report.eda?.statistics && (
                      <button onClick={() => scrollToSection('statistics')} className="w-full text-left px-3 py-2 text-sm rounded-lg hover:bg-muted/50 text-foreground transition-colors flex items-center gap-2">
                        <BarChart3 className="h-4 w-4" /> Statistics
                      </button>
                    )}
                    {report.model && (
                      <button onClick={() => scrollToSection('model')} className="w-full text-left px-3 py-2 text-sm rounded-lg hover:bg-muted/50 text-foreground transition-colors flex items-center gap-2">
                        <Brain className="h-4 w-4" /> Model Performance
                      </button>
                    )}
                    {report.recommendations && report.recommendations.length > 0 && (
                      <button onClick={() => scrollToSection('recommendations')} className="w-full text-left px-3 py-2 text-sm rounded-lg hover:bg-muted/50 text-foreground transition-colors flex items-center gap-2">
                        <Sparkles className="h-4 w-4" /> Recommendations
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex-1 space-y-12">
                  {/* Dataset Overview */}
                  <div id="overview" className="scroll-mt-6">
                    <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                      <Database className="h-5 w-5 text-primary" />
                      Dataset Overview
                    </h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      {[
                        { label: 'Rows', value: report.dataset_summary?.rows || 0, icon: BarChart3 },
                        { label: 'Columns', value: report.dataset_summary?.columns || 0, icon: Activity },
                        { label: 'Memory (MB)', value: report.dataset_summary?.memory_usage_mb?.toFixed(2) || 'N/A', icon: HardDrive },
                        { label: 'Missing Values', value: report.dataset_summary?.missing_values || 0, icon: AlertCircle },
                      ].map((stat) => (
                        <div key={stat.label} className="bg-muted/30 rounded-xl p-4 border border-border/50">
                          <div className="flex items-center gap-2 mb-2">
                            <stat.icon className="h-4 w-4 text-muted-foreground" />
                            <span className="text-xs text-muted-foreground uppercase tracking-wide">{stat.label}</span>
                          </div>
                          <p className="text-2xl font-bold text-foreground">{stat.value?.toLocaleString?.() || stat.value}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Statistics Summary */}
                  {report.eda?.statistics && (
                    <div id="statistics" className="scroll-mt-6">
                      <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                        <BarChart3 className="h-5 w-5 text-primary" />
                        Statistical Summary
                      </h3>
                      <div className="bg-muted/30 rounded-xl border border-border/50 p-4 overflow-x-auto">
                        <pre className="text-sm text-foreground font-mono whitespace-pre-wrap">
                          {JSON.stringify(report.eda.statistics, null, 2)}
                        </pre>
                      </div>
                    </div>
                  )}

                  {/* Model Performance */}
                  {report.model && (
                    <div id="model" className="scroll-mt-6">
                      <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                        <Brain className="h-5 w-5 text-primary" />
                        Model Performance
                      </h3>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {Object.entries(report.model.metrics || {}).map(([key, value]) => (
                          <div key={key} className="bg-primary/5 rounded-xl p-4 border border-primary/20">
                            <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">
                              {key.replace('_', ' ')}
                            </p>
                            <p className="text-2xl font-bold text-gradient">
                              {typeof value === 'number' ? value.toFixed(4) : value}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Recommendations */}
                  {report.recommendations && report.recommendations.length > 0 && (
                    <div id="recommendations" className="scroll-mt-6">
                      <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                        <Sparkles className="h-5 w-5 text-primary" />
                        Recommendations
                      </h3>
                      <div className="space-y-3">
                        {report.recommendations.map((rec, idx) => {
                          const PriorityIcon = getPriorityIcon(rec.priority);
                          return (
                            <div
                              key={idx}
                              className={`flex items-start gap-3 p-4 rounded-xl border ${getPriorityColor(rec.priority)}`}
                            >
                              <PriorityIcon className="h-5 w-5 flex-shrink-0 mt-0.5" />
                              <div>
                                <span className="text-xs font-semibold uppercase tracking-wide opacity-70">
                                  {rec.priority}
                                </span>
                                <p className="text-foreground mt-1">{rec.message}</p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <ActionModal
          isOpen={modal.open}
          onClose={() => setModal({ ...modal, open: false })}
          type={modal.type}
          title={modal.title}
          description={modal.description}
          confirmText="Close"
        />
      </div>
    </div>
  );
}
