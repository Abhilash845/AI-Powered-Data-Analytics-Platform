import pandas as pd
import numpy as np
from scipy import stats

def handle_missing_values(df, strategy='drop', fill_value=None):
    """Handle missing values in DataFrame"""
    df_clean = df.copy()
    
    if strategy == 'drop':
        df_clean = df_clean.dropna()
    elif strategy == 'fill_mean':
        numeric_cols = df_clean.select_dtypes(include=[np.number]).columns
        df_clean[numeric_cols] = df_clean[numeric_cols].fillna(df_clean[numeric_cols].mean())
    elif strategy == 'fill_median':
        numeric_cols = df_clean.select_dtypes(include=[np.number]).columns
        df_clean[numeric_cols] = df_clean[numeric_cols].fillna(df_clean[numeric_cols].median())
    elif strategy == 'fill_mode':
        for col in df_clean.columns:
            if df_clean[col].isnull().any():
                mode_val = df_clean[col].mode()
                if len(mode_val) > 0:
                    df_clean[col] = df_clean[col].fillna(mode_val[0])
    elif strategy == 'fill_constant':
        df_clean = df_clean.fillna(fill_value if fill_value is not None else 0)
    elif strategy == 'forward_fill':
        df_clean = df_clean.fillna(method='ffill')
    elif strategy == 'backward_fill':
        df_clean = df_clean.fillna(method='bfill')
    
    return df_clean

def remove_duplicates(df, subset=None):
    """Remove duplicate rows from DataFrame"""
    return df.drop_duplicates(subset=subset, keep='first')

def handle_outliers(df, method='iqr', threshold=1.5):
    """Detect and handle outliers in numeric columns"""
    df_clean = df.copy()
    numeric_cols = df_clean.select_dtypes(include=[np.number]).columns
    
    outliers_info = {}
    
    for col in numeric_cols:
        if method == 'iqr':
            Q1 = df_clean[col].quantile(0.25)
            Q3 = df_clean[col].quantile(0.75)
            IQR = Q3 - Q1
            lower_bound = Q1 - threshold * IQR
            upper_bound = Q3 + threshold * IQR
            
            outliers_mask = (df_clean[col] < lower_bound) | (df_clean[col] > upper_bound)
            outliers_count = outliers_mask.sum()
            
            # Cap outliers at bounds
            df_clean[col] = df_clean[col].clip(lower=lower_bound, upper=upper_bound)
            
        elif method == 'zscore':
            z_scores = np.abs(stats.zscore(df_clean[col].dropna()))
            outliers_mask = z_scores > threshold
            outliers_count = outliers_mask.sum()
            
            # Replace outliers with median
            median_val = df_clean[col].median()
            df_clean.loc[df_clean[col].notna(), col] = np.where(
                z_scores > threshold,
                median_val,
                df_clean.loc[df_clean[col].notna(), col]
            )
        
        outliers_info[col] = int(outliers_count)
    
    return df_clean, outliers_info

def convert_data_types(df, type_map):
    """Convert column data types"""
    df_converted = df.copy()
    
    for col, dtype in type_map.items():
        if col in df_converted.columns:
            try:
                if dtype == 'numeric':
                    df_converted[col] = pd.to_numeric(df_converted[col], errors='coerce')
                elif dtype == 'datetime':
                    df_converted[col] = pd.to_datetime(df_converted[col], errors='coerce')
                elif dtype == 'category':
                    df_converted[col] = df_converted[col].astype('category')
                elif dtype == 'string':
                    df_converted[col] = df_converted[col].astype(str)
            except Exception as e:
                print(f"Warning: Could not convert {col} to {dtype}: {str(e)}")
    
    return df_converted

def remove_columns(df, columns):
    """Remove specified columns from DataFrame"""
    cols_to_remove = [col for col in columns if col in df.columns]
    return df.drop(columns=cols_to_remove)

def get_cleaning_summary(df_original, df_cleaned):
    """Generate summary of cleaning operations"""
    return {
        'original_rows': len(df_original),
        'cleaned_rows': len(df_cleaned),
        'rows_removed': len(df_original) - len(df_cleaned),
        'original_missing': df_original.isnull().sum().sum(),
        'cleaned_missing': df_cleaned.isnull().sum().sum(),
        'missing_removed': df_original.isnull().sum().sum() - df_cleaned.isnull().sum().sum()
    }
