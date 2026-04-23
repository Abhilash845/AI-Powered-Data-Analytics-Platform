import { useState, useEffect } from 'react';
import { getUserModels, downloadModel, makePrediction, listUserDatasets, deleteModel, trainModel } from '../services/api';
import { useNavigate } from 'react-router-dom';
import { Link } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Skeleton } from '../components/ui/skeleton';
import {
  Brain,
  Trophy,
  Clock,
  Database,
  ArrowRight,
  CheckCircle2,
  TrendingUp,
  BarChart3,
  Sparkles,
  Download,
  Play,
  X,
  Loader2,
  Trash2,
  RefreshCw,
  Filter
} from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { motion, AnimatePresence } from 'framer-motion';

const TestModelModal = ({ model, isOpen, onClose }) => {
  const [inputs, setInputs] = useState({});
  const [result, setResult] = useState(null);
  const [predicting, setPredicting] = useState(false);

  useEffect(() => {
    if (model?.feature_names) {
      const initialInputs = {};
      model.feature_names.forEach(feature => {
        initialInputs[feature] = '';
      });
      setInputs(initialInputs);
      setResult(null);
    }
  }, [model]);

  const handleInputChange = (feature, value) => {
    setInputs(prev => ({ ...prev, [feature]: value }));
  };

  const handlePredict = async (e) => {
    e.preventDefault();
    setPredicting(true);
    setResult(null);

    try {
      // Convert inputs to numbers where possible
      const processedInputs = {};
      Object.entries(inputs).forEach(([key, value]) => {
        const num = parseFloat(value);
        processedInputs[key] = isNaN(num) ? value : num;
      });

      const response = await makePrediction(model.id, processedInputs);
      setResult(response.prediction);
    } catch (error) {
      console.error('Prediction error:', error);
      alert('Prediction failed: ' + error.message);
    } finally {
      setPredicting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-card w-full max-w-2xl rounded-2xl border border-border/50 shadow-xl overflow-hidden max-h-[90vh] flex flex-col"
          >
            <div className="p-6 border-b border-border/50 flex items-center justify-between">
              <h3 className="text-xl font-semibold text-foreground flex items-center gap-2">
                <Play className="h-5 w-5 text-primary" />
                Test Model: {model?.algorithm?.replace('_', ' ').toUpperCase()}
              </h3>
              <button onClick={onClose} className="text-muted-foreground hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto custom-scrollbar">
              <form onSubmit={handlePredict} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {model?.feature_names?.map(feature => (
                    <div key={feature} className="space-y-2">
                      <label className="text-xs font-medium text-muted-foreground uppercase">
                        {feature}
                      </label>
                      <Input
                        value={inputs[feature] || ''}
                        onChange={(e) => handleInputChange(feature, e.target.value)}
                        placeholder={`Enter ${feature}`}
                        required
                        className="bg-muted/30"
                      />
                    </div>
                  ))}
                </div>

                <div className="flex justify-end pt-4">
                  <Button
                    type="submit"
                    disabled={predicting}
                    className="bg-gradient-to-r from-primary to-secondary hover:opacity-90"
                  >
                    {predicting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Running Prediction...
                      </>
                    ) : (
                      <>
                        <Play className="mr-2 h-4 w-4" />
                        Run Prediction
                      </>
                    )}
                  </Button>
                </div>
              </form>

              {result !== null && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-8 p-6 rounded-xl bg-primary/10 border border-primary/20 text-center"
                >
                  <p className="text-sm text-muted-foreground mb-2">
                    Predicted {model?.target_column || 'Value'}
                  </p>
                  <p className="text-3xl font-bold text-foreground">
                    {result && typeof result === 'object' && result.prediction !== undefined
                      ? (typeof result.prediction === 'number' ? result.prediction.toFixed(4) : result.prediction)
                      : (typeof result === 'number' ? result.toFixed(4) : String(result))
                    }
                  </p>
                  {result && typeof result === 'object' && result.probability && (
                    <p className="text-sm text-muted-foreground mt-2">
                      Confidence: {(Math.max(...result.probability) * 100).toFixed(1)}%
                    </p>
                  )}
                </motion.div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

const ConfirmationModal = ({ isOpen, onClose, onConfirm, title, message, confirmText, isDestructive = false, isLoading = false }) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-card w-full max-w-md rounded-2xl border border-border/50 shadow-xl overflow-hidden"
          >
            <div className="p-6">
              <h3 className="text-xl font-bold text-foreground mb-2">
                {title}
              </h3>
              <p className="text-muted-foreground">
                {message}
              </p>
            </div>
            <div className="p-6 pt-0 flex justify-end gap-3">
              <Button variant="outline" onClick={onClose} disabled={isLoading}>
                Cancel
              </Button>
              <Button
                onClick={onConfirm}
                disabled={isLoading}
                variant={isDestructive ? "destructive" : "default"}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Processing...
                  </>
                ) : (
                  confirmText
                )}
              </Button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default function Models() {
  const [models, setModels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedModel, setSelectedModel] = useState(null);
  const [isTestModalOpen, setIsTestModalOpen] = useState(false);
  const [datasets, setDatasets] = useState([]);
  const [selectedDatasetId, setSelectedDatasetId] = useState("all");
  const [deleting, setDeleting] = useState(null);
  const [retraining, setRetraining] = useState(null);

  // Modal states
  const [deleteModal, setDeleteModal] = useState({ isOpen: false, modelId: null });
  const [retrainModal, setRetrainModal] = useState({ isOpen: false, model: null });
  const [errorModal, setErrorModal] = useState({ isOpen: false, title: '', message: '' });

  const navigate = useNavigate();

  useEffect(() => {
    loadModels();
    loadDatasets();
  }, []);

  const loadDatasets = async () => {
    try {
      const data = await listUserDatasets();
      setDatasets(data.datasets || []);
    } catch (error) {
      console.error('Error loading datasets:', error);
    }
  };

  const loadModels = async () => {
    try {
      const data = await getUserModels();
      setModels(data.models || []);
    } catch (error) {
      console.error('Error loading models:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async (model) => {
    try {
      const blob = await downloadModel(model.id);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${model.algorithm}_${model.id}.pkl`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Download error:', error);
      alert('Failed to download model. Model might not be active in memory.');
    }
  };

  const handleTest = (model) => {
    setSelectedModel(model);
    setIsTestModalOpen(true);
  };

  const getAlgorithmColor = (algorithm) => {
    const colors = {
      'linear_regression': 'from-blue-500 to-cyan-500',
      'logistic_regression': 'from-purple-500 to-pink-500',
      'decision_tree': 'from-green-500 to-emerald-500',
      'random_forest': 'from-amber-500 to-orange-500',
    };
    return colors[algorithm] || 'from-primary to-secondary';
  };

  const formatAlgorithmName = (algorithm) => {
    return algorithm?.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase()) || 'Unknown';
  };

  const getDatasetName = (id) => {
    const ds = datasets.find(d => d.id === id);
    return ds ? ds.filename : id;
  };

  const confirmDelete = (modelId) => {
    setDeleteModal({ isOpen: true, modelId });
  };

  const handleDelete = async () => {
    const modelId = deleteModal.modelId;
    if (!modelId) return;

    setDeleting(modelId);
    try {
      await deleteModel(modelId);
      setModels(prev => prev.filter(m => m.id !== modelId));
      setDeleteModal({ isOpen: false, modelId: null });
    } catch (error) {
      console.error("Delete failed:", error);
      setErrorModal({
        isOpen: true,
        title: "Delete Failed",
        message: "Could not delete the model. Please try again."
      });
    } finally {
      setDeleting(null);
    }
  };

  const confirmRetrain = (model) => {
    if (!model.dataset_id || !model.target_column) {
      setErrorModal({
        isOpen: true,
        title: "Legacy Model Detected",
        message: "This model was trained with an older version of the platform and is missing necessary metadata (target column). Please delete this model and train a new one."
      });
      return;
    }
    setRetrainModal({ isOpen: true, model });
  };

  const handleRetrain = async () => {
    const model = retrainModal.model;
    if (!model) return;

    setRetraining(model.id);
    try {
      await trainModel(model.dataset_id, model.target_column, model.algorithm);
      setRetrainModal({ isOpen: false, model: null });
      // Show success message or toast here if available, for now just refresh
      loadModels();
    } catch (error) {
      console.error("Retrain failed:", error);
      setErrorModal({
        isOpen: true,
        title: "Training Failed",
        message: "Failed to restart training: " + error.message
      });
    } finally {
      setRetraining(null);
    }
  };

  const filteredModels = selectedDatasetId === "all"
    ? models
    : models.filter(m => m.dataset_id === selectedDatasetId);

  // Skeleton Loading State
  if (loading) {
    return (
      <div className="min-h-screen bg-background relative">
        <div className="absolute inset-0 grid-pattern opacity-30" />
        <div className="relative max-w-8xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Header Skeleton */}
          <div className="mb-8">
            <Skeleton className="h-10 w-64 mb-2" />
            <Skeleton className="h-5 w-80" />
          </div>

          {/* Model Cards Skeleton */}
          <div className="grid gap-6">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="bg-card rounded-2xl border border-border/50 overflow-hidden"
              >
                {/* Model Header */}
                <div className="p-6 border-b border-border/50">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <Skeleton className="h-12 w-12 rounded-xl" />
                      <div>
                        <Skeleton className="h-6 w-48 mb-2" />
                        <div className="flex gap-4">
                          <Skeleton className="h-4 w-24" />
                          <Skeleton className="h-4 w-20" />
                          <Skeleton className="h-4 w-28" />
                        </div>
                      </div>
                    </div>
                    <Skeleton className="h-8 w-24 rounded-full" />
                  </div>
                </div>

                {/* Metrics Skeleton */}
                <div className="p-6 bg-muted/20">
                  <Skeleton className="h-5 w-40 mb-4" />
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {[1, 2, 3, 4].map((j) => (
                      <div key={j} className="bg-card rounded-xl p-4 border border-border/50">
                        <Skeleton className="h-3 w-16 mb-2" />
                        <Skeleton className="h-8 w-20" />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background relative">
      <TestModelModal
        model={selectedModel}
        isOpen={isTestModalOpen}
        onClose={() => setIsTestModalOpen(false)}
      />

      {/* Confirmation Modals */}
      <ConfirmationModal
        isOpen={deleteModal.isOpen}
        onClose={() => setDeleteModal({ isOpen: false, modelId: null })}
        onConfirm={handleDelete}
        title="Delete Model"
        message="Are you sure you want to delete this model? This action cannot be undone."
        confirmText="Delete"
        isDestructive={true}
        isLoading={deleting !== null}
      />

      <ConfirmationModal
        isOpen={retrainModal.isOpen}
        onClose={() => setRetrainModal({ isOpen: false, model: null })}
        onConfirm={handleRetrain}
        title="Retrain Model"
        message={`Are you sure you want to retrain this ${formatAlgorithmName(retrainModal.model?.algorithm)} model on ${getDatasetName(retrainModal.model?.dataset_id)}? This will create a new model version.`}
        confirmText="Start Training"
        isLoading={retraining !== null}
      />

      {/* Error Modal */}
      <ConfirmationModal
        isOpen={errorModal.isOpen}
        onClose={() => setErrorModal({ isOpen: false, title: '', message: '' })}
        onConfirm={() => setErrorModal({ isOpen: false, title: '', message: '' })}
        title={errorModal.title}
        message={errorModal.message}
        confirmText="Close"
      />

      {/* Background Pattern */}
      <div className="absolute inset-0 grid-pattern opacity-30" />
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-gradient-radial from-secondary/10 via-transparent to-transparent blur-3xl" />

      <div className="relative max-w-8xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4"
        >
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-foreground flex items-center gap-3">
              <Brain className="h-8 w-8 text-primary" />
              Trained Models
            </h1>
            <p className="text-muted-foreground mt-2">
              View, download and test your machine learning models
            </p>
          </div>

          <div className="flex items-center gap-2 bg-card p-1 rounded-lg border border-border/50">
            <Filter className="h-4 w-4 text-muted-foreground ml-2" />
            <Select value={selectedDatasetId} onValueChange={setSelectedDatasetId}>
              <SelectTrigger className="w-[200px] border-none shadow-none focus:ring-0">
                <SelectValue placeholder="Filter by Dataset" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Datasets</SelectItem>
                {datasets.map(ds => (
                  <SelectItem key={ds.id} value={ds.id}>{ds.filename}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </motion.div>

        {filteredModels.length === 0 ? (
          /* Empty State */
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="bg-card rounded-2xl border border-border/50 p-12 text-center"
          >
            <div className="flex flex-col items-center">
              <div className="p-4 rounded-2xl bg-primary/10 mb-6">
                <Sparkles className="h-12 w-12 text-primary" />
              </div>
              <h3 className="text-xl font-semibold text-foreground mb-2">
                {models.length === 0 ? "No models trained yet" : "No models found for this dataset"}
              </h3>
              <p className="text-muted-foreground mb-6 max-w-md">
                {models.length === 0
                  ? "Train your first model by uploading a dataset and using our AutoML feature."
                  : "Try selecting a different dataset or train a new model."}
              </p>
              <Button onClick={() => navigate('/datasets')} className="bg-gradient-to-r from-primary to-secondary hover:opacity-90">
                Go to Datasets <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          </motion.div>
        ) : (
          /* Models Grid */
          <div className="grid gap-6">
            {filteredModels.map((model, index) => (
              <motion.div
                key={model.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.1 + index * 0.1 }}
                className="bg-card rounded-2xl border border-border/50 overflow-hidden hover:border-primary/30 transition-all duration-300"
              >
                {/* Model Header */}
                <div className="p-6 border-b border-border/50">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <div className={`p-3 rounded-xl bg-gradient-to-br ${getAlgorithmColor(model.algorithm)}`}>
                        <Brain className="h-6 w-6 text-white" />
                      </div>
                      <div>
                        <h3 className="text-xl font-semibold text-foreground">
                          {formatAlgorithmName(model.algorithm)}
                        </h3>
                        <div className="flex flex-wrap items-center gap-4 mt-2 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1.5">
                            <Database className="h-4 w-4" />
                            {getDatasetName(model.dataset_id)}
                          </span>
                          <span className="flex items-center gap-1.5">
                            <BarChart3 className="h-4 w-4" />
                            {model.problem_type}
                          </span>
                          <span className="flex items-center gap-1.5">
                            <Clock className="h-4 w-4" />
                            {new Date(model.created_at).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => confirmDelete(model.id)}
                        disabled={deleting === model.id}
                        className="text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                        title="Delete Model"
                      >
                        {deleting === model.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                      </Button>

                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => confirmRetrain(model)}
                        disabled={retraining === model.id}
                        className="text-muted-foreground hover:text-primary hover:bg-primary/10 mr-2"
                        title="Retrain Model"
                      >
                        {retraining === model.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                      </Button>

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDownload(model)}
                        className="gap-2"
                      >
                        <Download className="h-4 w-4" />
                        Download
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => handleTest(model)}
                        className="bg-green-600 hover:bg-green-700 text-white gap-2"
                      >
                        <Play className="h-4 w-4" />
                        Test Model
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Performance Metrics */}
                <div className="p-6 bg-muted/20">
                  <h4 className="text-sm font-semibold text-foreground mb-4 flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-primary" />
                    Performance Metrics
                  </h4>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {Object.entries(model.metrics || {}).map(([key, value]) => (
                      <div key={key} className="bg-card rounded-xl p-4 border border-border/50">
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

                {/* All Results (if AutoML) */}
                {model.all_results && model.all_results.length > 0 && (
                  <div className="p-6 border-t border-border/50">
                    <h4 className="text-sm font-semibold text-foreground mb-4 flex items-center gap-2">
                      <Trophy className="h-4 w-4 text-amber-500" />
                      All Algorithms Tested
                    </h4>
                    <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-3">
                      {model.all_results.map((result, idx) => (
                        <div
                          key={idx}
                          className={`flex items-center justify-between p-3 rounded-xl border transition-all ${result.algorithm === model.algorithm
                            ? 'bg-primary/10 border-primary/30'
                            : 'bg-muted/30 border-border/50'
                            }`}
                        >
                          <span className={`text-sm font-medium ${result.algorithm === model.algorithm ? 'text-primary' : 'text-foreground'
                            }`}>
                            {formatAlgorithmName(result.algorithm)}
                          </span>
                          <span className="text-sm text-muted-foreground">
                            {result.metrics?.score?.toFixed(4) || 'N/A'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
