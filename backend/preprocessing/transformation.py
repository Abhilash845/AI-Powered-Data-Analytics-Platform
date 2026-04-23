import pandas as pd
import numpy as np
from sklearn.preprocessing import StandardScaler, MinMaxScaler, LabelEncoder, OneHotEncoder

def normalize_data(df, columns=None, method='minmax'):
    """Normalize numeric columns"""
    df_normalized = df.copy()
    
    if columns is None:
        columns = df_normalized.select_dtypes(include=[np.number]).columns.tolist()
    
    if method == 'minmax':
        scaler = MinMaxScaler()
    elif method == 'standard':
        scaler = StandardScaler()
    else:
        raise ValueError(f"Unknown normalization method: {method}")
    
    df_normalized[columns] = scaler.fit_transform(df_normalized[columns])
    
    return df_normalized, scaler

def encode_categorical(df, columns=None, method='label'):
    """Encode categorical variables"""
    df_encoded = df.copy()
    encoders = {}
    
    if columns is None:
        columns = df_encoded.select_dtypes(include=['object', 'category']).columns.tolist()
    
    if method == 'label':
        for col in columns:
            if col in df_encoded.columns:
                le = LabelEncoder()
                df_encoded[col] = le.fit_transform(df_encoded[col].astype(str))
                encoders[col] = le
    
    elif method == 'onehot':
        # Use pandas get_dummies for simplicity
        df_encoded = pd.get_dummies(df_encoded, columns=columns, prefix=columns)
    
    return df_encoded, encoders

def create_bins(df, column, bins, labels=None):
    """Create binned categories from continuous variables"""
    df_binned = df.copy()
    
    if labels is None:
        labels = [f"bin_{i}" for i in range(len(bins)-1)]
    
    df_binned[f"{column}_binned"] = pd.cut(df_binned[column], bins=bins, labels=labels)
    
    return df_binned

def handle_datetime_features(df, column):
    """Extract features from datetime columns"""
    df_dt = df.copy()
    
    if df_dt[column].dtype != 'datetime64[ns]':
        df_dt[column] = pd.to_datetime(df_dt[column], errors='coerce')
    
    df_dt[f"{column}_year"] = df_dt[column].dt.year
    df_dt[f"{column}_month"] = df_dt[column].dt.month
    df_dt[f"{column}_day"] = df_dt[column].dt.day
    df_dt[f"{column}_dayofweek"] = df_dt[column].dt.dayofweek
    df_dt[f"{column}_hour"] = df_dt[column].dt.hour
    
    return df_dt

def create_interaction_features(df, col1, col2):
    """Create interaction features between two columns"""
    df_interaction = df.copy()
    df_interaction[f"{col1}_x_{col2}"] = df_interaction[col1] * df_interaction[col2]
    return df_interaction

def apply_log_transform(df, columns):
    """Apply log transformation to skewed features"""
    df_log = df.copy()
    
    for col in columns:
        if col in df_log.columns:
            # Add small constant to avoid log(0)
            df_log[f"{col}_log"] = np.log1p(df_log[col])
    
    return df_log

def feature_selection_correlation(df, target_column, threshold=0.1):
    """Select features based on correlation with target"""
    numeric_df = df.select_dtypes(include=[np.number])
    
    if target_column not in numeric_df.columns:
        raise ValueError(f"Target column {target_column} must be numeric")
    
    correlations = numeric_df.corr()[target_column].abs()
    selected_features = correlations[correlations > threshold].index.tolist()
    selected_features.remove(target_column)
    
    return selected_features, correlations.to_dict()
