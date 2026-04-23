import axios from 'axios';
import { auth } from './firebase';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
// console.log('API Base URL:', API_BASE_URL);

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000, // 30 second timeout
});

// Add auth token to requests
apiClient.interceptors.request.use(
  async (config) => {
    // console.log(`API Request: ${config.method?.toUpperCase()} ${config.url}`);
    const user = auth.currentUser;
    if (user) {
      const token = await user.getIdToken();
      config.headers.Authorization = `Bearer ${token}`;
    } else {
      // console.warn('No user logged in, request may fail authentication');
    }
    return config;
  },
  (error) => {
    console.error('Request interceptor error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor for debugging
apiClient.interceptors.response.use(
  (response) => {
    // console.log(`API Response: ${response.status} from ${response.config.url}`);
    return response;
  },
  (error) => {
    console.error('API Error:', error.response?.status, error.response?.data || error.message);
    return Promise.reject(error);
  }
);

// Auth endpoints
export const getUserStats = async () => {
  const response = await apiClient.get('/user/stats');
  return response.data;
};

export const registerUser = async (uid, name, email, authProvider) => {
  const response = await apiClient.post('/auth/register', {
    uid,
    name,
    email,
    auth_provider: authProvider,
  });
  return response.data;
};

export const getUserProfile = async () => {
  const response = await apiClient.get('/auth/profile');
  return response.data;
};

export const updateUserProfile = async (data) => {
  const response = await apiClient.put('/auth/profile', data);
  return response.data;
};

// Dataset endpoints
export const uploadDataset = async (file) => {
  const formData = new FormData();
  formData.append('file', file);

  // Don't set Content-Type manually for FormData - let Axios set it with the boundary
  const response = await apiClient.post('/datasets/upload', formData, {
    headers: {
      'Content-Type': undefined, // This forces axios to set it correctly for multipart
    },
  });
  return response.data;
};

export const getDatasetInfo = async (datasetId) => {
  const response = await apiClient.get(`/datasets/${datasetId}`);
  return response.data;
};

export const getDatasetPreview = async (datasetId, pageSize = 50, page = 1) => {
  const response = await apiClient.get(`/datasets/${datasetId}/preview?page=${page}&page_size=${pageSize}`);
  return response.data;
};

export const listUserDatasets = async () => {
  const response = await apiClient.get('/datasets');
  return response.data;
};

export const deleteDataset = async (datasetId, cascade = false) => {
  const response = await apiClient.delete(`/datasets/${datasetId}?cascade=${cascade}`);
  return response.data;
};

export const renameDataset = async (datasetId, newName) => {
  const response = await apiClient.put(`/datasets/${datasetId}/rename`, { filename: newName });
  return response.data;
};

// Get complete dataset details including preview, statistics, correlation
export const getDatasetDetails = async (datasetId) => {
  try {
    // First get the dataset info
    const infoRes = await apiClient.get(`/datasets/${datasetId}`);
    // console.log('Dataset info loaded:', infoRes.data);

    // Then get preview (this loads dataset into memory on backend)
    let preview = [];
    try {
      const previewRes = await apiClient.get(`/datasets/${datasetId}/preview?page=1&page_size=500`);
      // console.log('Preview response type:', typeof previewRes.data);

      // Handle both string and object responses
      let previewData = previewRes.data;
      if (typeof previewData === 'string') {
        previewData = JSON.parse(previewData);
      }

      // console.log('Preview data:', previewData);
      // console.log('Preview shape:', previewData.shape);
      preview = previewData.data || [];
      // console.log('Preview loaded:', preview.length, 'rows');
    } catch (e) {
      console.error('Preview load error:', e);
    }

    // Now try to get statistics and correlation (dataset should be in memory now)
    let statistics = {};
    let correlation = {};

    try {
      const statsRes = await apiClient.post('/eda/statistics', { dataset_id: datasetId });
      statistics = statsRes.data.statistics || {};
      // console.log('Statistics loaded');
    } catch (e) {
      console.error('Statistics load error:', e);
    }

    try {
      const correlationRes = await apiClient.post('/eda/correlation', { dataset_id: datasetId });
      correlation = correlationRes.data.correlation || {};
      // console.log('Correlation loaded');
    } catch (e) {
      console.error('Correlation load error:', e);
    }

    return {
      ...infoRes.data,
      preview,
      statistics,
      correlation
    };
  } catch (error) {
    console.error('Error loading dataset details:', error);
    throw error;
  }
};

// Preprocessing endpoints
export const getPreprocessingSuggestions = async (datasetId) => {
  const response = await apiClient.post('/preprocessing/suggestions', { dataset_id: datasetId });
  return response.data;
};

export const autoPreprocess = async (datasetId, targetColumn = null) => {
  const response = await apiClient.post('/preprocessing/auto', {
    dataset_id: datasetId,
    target_column: targetColumn,
  });
  return response.data;
};

export const manualPreprocess = async (datasetId, config) => {
  const response = await apiClient.post('/preprocessing/manual', {
    dataset_id: datasetId,
    config,
  });
  return response.data;
};

// EDA endpoints
export const getStatistics = async (datasetId) => {
  const response = await apiClient.post('/eda/statistics', { dataset_id: datasetId });
  return response.data;
};

export const getDataProfile = async (datasetId) => {
  const response = await apiClient.post('/eda/profile', { dataset_id: datasetId });
  return response.data;
};

export const getCorrelation = async (datasetId, method = 'pearson') => {
  const response = await apiClient.post('/eda/correlation', {
    dataset_id: datasetId,
    method,
  });
  return response.data;
};

// ML endpoints
export const trainModel = async (datasetId, targetColumn, algorithm = 'auto', testSize = 0.2) => {
  const response = await apiClient.post('/ml/train', {
    dataset_id: datasetId,
    target_column: targetColumn,
    algorithm,
    test_size: testSize,
  }, {
    timeout: 300000 // 5 minutes for training
  });
  return response.data;
};

export const autoMLTrain = async (datasetId, targetColumn, testSize = 0.2) => {
  const response = await apiClient.post('/ml/automl', {
    dataset_id: datasetId,
    target_column: targetColumn,
    test_size: testSize,
  }, {
    timeout: 300000 // 5 minutes for AutoML
  });
  return response.data;
};

// Alias for consistency
export const trainAutoML = autoMLTrain;

export const makePrediction = async (modelId, inputData) => {
  const response = await apiClient.post('/ml/predict', {
    model_id: modelId,
    input_data: inputData,
  });
  return response.data;
};

export const getUserModels = async () => {
  const response = await apiClient.get('/models');
  return response.data;
};

export const getModelDetails = async (modelId) => {
  const response = await apiClient.get(`/models/${modelId}`);
  return response.data;
};

export const downloadModel = async (modelId) => {
  const response = await apiClient.get(`/models/${modelId}/download`, {
    responseType: 'blob', // Important for file download
  });
  return response.data;
};

export const deleteModel = async (modelId) => {
  const response = await apiClient.delete(`/models/${modelId}`);
  return response.data;
};

// Dashboard endpoints
export const getDashboardSummary = async (datasetId) => {
  const response = await apiClient.post('/dashboard/summary', { dataset_id: datasetId });
  return response.data;
};

export const getChartData = async (datasetId, chartType, config) => {
  const response = await apiClient.post('/dashboard/chart', {
    dataset_id: datasetId,
    chart_type: chartType,
    config,
  });
  return response.data;
};

// NLQ endpoints
export const processNLQuery = async (datasetId, query) => {
  const response = await apiClient.post('/nlq/query', {
    dataset_id: datasetId,
    query,
  });
  return response.data;
};

// Report endpoints
export const generateReport = async (datasetId, datasetName, includeModel = false, modelId = null) => {
  const response = await apiClient.post('/reports/generate', {
    dataset_id: datasetId,
    dataset_name: datasetName,
    include_model: includeModel,
    model_id: modelId,
  }, {
    timeout: 300000 // 5 minutes for report generation
  });
  return response.data;
};

export const exportReport = async (reportData) => {
  const response = await apiClient.post('/reports/export', { report_data: reportData });
  return response.data;
};

export default apiClient;
