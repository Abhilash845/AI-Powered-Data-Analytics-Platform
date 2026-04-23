import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { uploadDataset, listUserDatasets } from '../services/api';
import { Button } from '../components/ui/button';
import { Skeleton } from '../components/ui/skeleton';
import {
  Database,
  Upload,
  Calendar,
  Rows3,
  Columns3,
  ArrowRight,
  FolderOpen,
  Loader2,
  AlertCircle,
  Trash2,
  Pencil,
  Check,
  X,
  FileWarning,
  Layers
} from 'lucide-react';
import { motion } from 'framer-motion';
import { DriveUploadToast, useUploadStore } from '../components/ui/google-drive-uploader-toast';
import { ActionModal } from '../components/ui/action-modal';
import { deleteDataset, renameDataset } from '../services/api';
import { Input } from '../components/ui/input';

export default function Datasets() {
  const [datasets, setDatasets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [datasetToDelete, setDatasetToDelete] = useState(null);

  // Delete Options
  const [deleteCascade, setDeleteCascade] = useState(false);
  const [deleteConfirmationName, setDeleteConfirmationName] = useState('');

  // Rename State
  const [renamingId, setRenamingId] = useState(null);
  const [renameValue, setRenameValue] = useState('');

  // Upload Toast Store
  const { items, addItem, updateItem, removeItem, clearAll } = useUploadStore();

  useEffect(() => {
    loadDatasets();
  }, []);

  const loadDatasets = async () => {
    try {
      const response = await listUserDatasets();
      setDatasets(response.datasets || []);
    } catch (error) {
      console.error('Error loading datasets:', error);
      setError('Failed to load datasets');
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (file) => {
    if (!file) return;

    // Validate file type
    const allowedTypes = ['.csv', '.xlsx', '.xls', '.json'];
    const fileExt = '.' + file.name.split('.').pop().toLowerCase();
    if (!allowedTypes.includes(fileExt)) {
      setError(`Invalid file type. Allowed: ${allowedTypes.join(', ')}`);
      return;
    }

    const uploadId = addItem(file.name, fileExt.replace('.', ''));

    // Simulate progress for UX
    let progress = 0;
    const interval = setInterval(() => {
      progress = Math.min(progress + 10, 90);
      updateItem(uploadId, { progress });
    }, 200);

    try {
      console.log('Uploading file:', file.name);
      await uploadDataset(file);

      clearInterval(interval);
      updateItem(uploadId, { progress: 100, status: 'SUCCESS' });

      console.log('Upload successful');
      await loadDatasets();
    } catch (error) {
      clearInterval(interval);
      console.error('Upload error:', error);
      updateItem(uploadId, {
        status: 'ERROR',
        error: error.response?.data?.error || error.message,
        progress: 100
      });
      setError('Failed to upload dataset: ' + (error.response?.data?.error || error.message));
    } finally {
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleDeleteClick = (e, dataset) => {
    e.stopPropagation();
    setDatasetToDelete(dataset);
    setDeleteCascade(false);
    setDeleteConfirmationName('');
    setModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!datasetToDelete) return;

    if (deleteConfirmationName !== datasetToDelete.filename) {
      return; // Early return if validation fails (button should be disabled anyway)
    }

    try {
      await deleteDataset(datasetToDelete.id, deleteCascade);
      setDatasets(prev => prev.filter(d => d.id !== datasetToDelete.id));
    } catch (error) {
      console.error("Delete failed", error);
      setError("Failed to delete dataset");
    }
  };

  const startRename = (e, dataset) => {
    e.stopPropagation();
    setRenamingId(dataset.id);
    setRenameValue(dataset.filename);
  };

  const cancelRename = (e) => {
    e.stopPropagation();
    setRenamingId(null);
    setRenameValue('');
  };

  const saveRename = async (e) => {
    e.stopPropagation();
    if (!renameValue.trim()) return;

    try {
      await renameDataset(renamingId, renameValue);
      setDatasets(prev => prev.map(d =>
        d.id === renamingId ? { ...d, filename: renameValue } : d
      ));
      setRenamingId(null);
    } catch (error) {
      console.error("Rename failed", error);
      setError("Failed to rename dataset");
    }
  };

  const handleInputChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      handleFileUpload(file);
    }
  };

  const handleUploadClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  };

  const handleDatasetClick = (datasetId) => {
    navigate(`/dataset/${datasetId}`);
  };

  const getFileIcon = (filename) => {
    if (filename?.endsWith('.csv')) return '📊';
    if (filename?.endsWith('.xlsx') || filename?.endsWith('.xls')) return '📗';
    if (filename?.endsWith('.json')) return '📋';
    return '📄';
  };

  // Skeleton Loading State
  if (loading) {
    return (
      <div className="min-h-screen bg-background relative">
        <div className="absolute inset-0 grid-pattern opacity-30" />
        <div className="relative max-w-8xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Header Skeleton */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
            <div>
              <Skeleton className="h-10 w-64 mb-2" />
              <Skeleton className="h-5 w-80" />
            </div>
            <Skeleton className="h-10 w-40" />
          </div>

          {/* Dataset Grid Skeleton */}
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div
                key={i}
                className="bg-card rounded-2xl border border-border/50 p-6"
              >
                <div className="flex items-start gap-4">
                  <Skeleton className="h-10 w-10 rounded-lg" />
                  <div className="flex-1">
                    <Skeleton className="h-6 w-3/4 mb-3" />
                    <div className="flex items-center gap-4">
                      <Skeleton className="h-4 w-20" />
                      <Skeleton className="h-4 w-16" />
                    </div>
                    <Skeleton className="h-3 w-24 mt-2" />
                  </div>
                </div>
                <div className="mt-4 pt-4 border-t border-border/50">
                  <Skeleton className="h-4 w-32" />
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
      {/* Background Pattern */}
      <div className="absolute inset-0 grid-pattern opacity-30" />
      <div className="absolute top-0 left-0 w-[500px] h-[500px] bg-gradient-radial from-primary/10 via-transparent to-transparent blur-3xl" />

      <div className="relative max-w-8xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8"
        >
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-foreground flex items-center gap-3">
              <Database className="h-8 w-8 text-primary" />
              My Datasets
            </h1>
            <p className="text-muted-foreground mt-2">
              Upload and manage your data files for analysis
            </p>
          </div>

          <div>
            <Button
              onClick={handleUploadClick}
              className="bg-gradient-to-r from-primary to-secondary hover:opacity-90"
            >
              <Upload className="mr-2 h-4 w-4" />
              Upload Dataset
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.xlsx,.xls,.json"
              onChange={handleInputChange}
              className="hidden"
            />
          </div>
        </motion.div>

        {/* Error Message */}
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-3 bg-destructive/10 border border-destructive/30 text-destructive px-4 py-3 rounded-xl mb-6"
          >
            <AlertCircle className="h-5 w-5 flex-shrink-0" />
            <p className="text-sm">{error}</p>
          </motion.div>
        )}

        {datasets.length === 0 ? (
          /* Empty State with Drag & Drop */
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className={`relative border-2 border-dashed rounded-2xl p-12 text-center transition-all duration-300 ${dragActive
              ? 'border-primary bg-primary/5'
              : 'border-border/50 hover:border-primary/50 bg-card/50'
              }`}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
          >
            <div className="flex flex-col items-center">
              <div className="p-4 rounded-2xl bg-primary/10 mb-6">
                <FolderOpen className="h-12 w-12 text-primary" />
              </div>
              <h3 className="text-xl font-semibold text-foreground mb-2">
                No datasets uploaded yet
              </h3>
              <p className="text-muted-foreground mb-6 max-w-md">
                Drag and drop your files here, or click the button below to upload.
                We support CSV, Excel, and JSON formats.
              </p>
              <label className="cursor-pointer">
                <Button
                  size="lg"
                  className="bg-gradient-to-r from-primary to-secondary hover:opacity-90"
                  disabled={uploading}
                >
                  {uploading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Uploading...
                    </>
                  ) : (
                    <>
                      <Upload className="mr-2 h-4 w-4" />
                      Choose File
                    </>
                  )}
                </Button>
                <input
                  type="file"
                  accept=".csv,.xlsx,.xls,.json"
                  onChange={handleInputChange}
                  disabled={uploading}
                  className="hidden"
                />
              </label>
              <p className="text-xs text-muted-foreground mt-4">
                Maximum file size: 50MB • Maximum rows: 100,000
              </p>
            </div>
          </motion.div>
        ) : (
          /* Dataset Grid */
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {datasets.map((dataset, index) => (
              <motion.div
                key={dataset.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.1 + index * 0.05 }}
                onClick={() => handleDatasetClick(dataset.id)}
                className="group bg-card rounded-2xl border border-border/50 p-6 hover:border-primary/30 cursor-pointer transition-all duration-300 hover:shadow-lg hover:shadow-primary/5 relative"
              >
                <div className="absolute top-4 right-4 z-10">
                  <div className={`flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity ${renamingId === dataset.id ? 'hidden' : ''}`}>
                    <button
                      onClick={(e) => startRename(e, dataset)}
                      className="p-2 rounded-full hover:bg-primary/10 text-muted-foreground hover:text-primary transition-colors"
                      title="Rename dataset"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      onClick={(e) => handleDeleteClick(e, dataset)}
                      className="p-2 rounded-full hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                      title="Delete dataset"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="text-3xl">{getFileIcon(dataset.filename)}</div>
                  <div className="flex-1 min-w-0">
                    {renamingId === dataset.id ? (
                      <div className="flex items-center gap-2 mb-2" onClick={e => e.stopPropagation()}>
                        <Input
                          value={renameValue}
                          onChange={e => setRenameValue(e.target.value)}
                          className="h-8 text-sm flex-1 min-w-0"
                          autoFocus
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') saveRename(e);
                            if (e.key === 'Escape') cancelRename(e);
                          }}
                        />
                        <button
                          onClick={saveRename}
                          className="p-1.5 rounded-md bg-green-500/10 text-green-600 hover:bg-green-500/20 transition-colors flex-shrink-0"
                          title="Save"
                        >
                          <Check className="h-4 w-4" />
                        </button>
                        <button
                          onClick={cancelRename}
                          className="p-1.5 rounded-md bg-red-500/10 text-red-600 hover:bg-red-500/20 transition-colors flex-shrink-0"
                          title="Cancel"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <h3 className="text-lg font-semibold text-foreground truncate group-hover:text-primary transition-colors pr-16">
                        {dataset.filename}
                      </h3>
                    )}
                    <div className="flex items-center gap-4 mt-3 text-sm text-muted-foreground">
                      <span className="flex items-center gap-1.5">
                        <Rows3 className="h-4 w-4" />
                        {dataset.rows?.toLocaleString()} rows
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Columns3 className="h-4 w-4" />
                        {dataset.columns} cols
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 mt-2 text-xs text-muted-foreground">
                      <Calendar className="h-3.5 w-3.5" />
                      {new Date(dataset.uploaded_at).toLocaleDateString()}
                    </div>
                  </div>
                </div>
                <div className="mt-4 pt-4 border-t border-border/50 flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">Click to analyze</span>
                  <ArrowRight className="h-4 w-4 text-primary opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
                </div>
              </motion.div>
            ))}
          </div>
        )}

        <DriveUploadToast
          items={items}
          onRemoveItem={removeItem}
          onClearAll={clearAll}
        />

        <ActionModal
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          type="confirmation"
          title="Delete Dataset"
          description={
            <div className="flex flex-col gap-4 mt-2">
              <p>To confirm deletion, please type <strong>{datasetToDelete?.filename}</strong> below:</p>
              <Input
                value={deleteConfirmationName}
                onChange={(e) => setDeleteConfirmationName(e.target.value)}
                placeholder="Type dataset name"
                className="border-destructive/50 focus-visible:ring-destructive"
              />

              <div className="bg-muted/50 p-3 rounded-lg border border-border/50">
                <label className="flex items-start gap-3 cursor-pointer">
                  <div className="relative mt-1">
                    <input
                      type="checkbox"
                      checked={deleteCascade}
                      onChange={(e) => setDeleteCascade(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-10 h-6 bg-muted rounded-full peer-checked:bg-destructive transition-colors"></div>
                    <div className="absolute left-1 top-1 w-4 h-4 bg-white rounded-full transition-transform peer-checked:translate-x-4"></div>
                  </div>
                  <div className="flex-1">
                    <span className="text-sm font-semibold text-foreground block">Delete everything?</span>
                    <span className="text-xs text-muted-foreground">
                      Also delete all models and reports trained on this dataset. This action is irreversible.
                    </span>
                  </div>
                </label>
              </div>
            </div>
          }
          onConfirm={confirmDelete}
          confirmText="Delete Dataset"
          cancelText="Cancel"
          icon={FileWarning}
        />
      </div>
    </div>
  );
}
