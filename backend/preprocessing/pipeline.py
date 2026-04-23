import pandas as pd
import numpy as np
from preprocessing.cleaning import (
    handle_missing_values, 
    remove_duplicates, 
    handle_outliers,
    get_cleaning_summary
)
from preprocessing.transformation import (
    normalize_data,
    encode_categorical
)

def auto_preprocess_pipeline(df, target_column=None):
    """
    Automated preprocessing pipeline that applies common transformations
    Returns cleaned dataframe and preprocessing report
    """
    df_original = df.copy()
    preprocessing_steps = []
    
    # Step 1: Remove duplicates
    df_processed = remove_duplicates(df)
    duplicates_removed = len(df) - len(df_processed)
    if duplicates_removed > 0:
        preprocessing_steps.append(f"Removed {duplicates_removed} duplicate rows")
    
    # Step 2: Handle missing values
    missing_before = df_processed.isnull().sum().sum()
    if missing_before > 0:
        # Use mean for numeric, mode for categorical
        numeric_cols = df_processed.select_dtypes(include=[np.number]).columns
        categorical_cols = df_processed.select_dtypes(include=['object', 'category']).columns
        
        if len(numeric_cols) > 0:
            df_processed = handle_missing_values(df_processed, strategy='fill_median')
        if len(categorical_cols) > 0:
            df_processed = handle_missing_values(df_processed, strategy='fill_mode')
        
        missing_after = df_processed.isnull().sum().sum()
        preprocessing_steps.append(f"Handled {missing_before - missing_after} missing values")
    
    # Step 3: Handle outliers in numeric columns
    numeric_cols = df_processed.select_dtypes(include=[np.number]).columns.tolist()
    if target_column and target_column in numeric_cols:
        numeric_cols.remove(target_column)
    
    if len(numeric_cols) > 0:
        df_processed, outliers_info = handle_outliers(df_processed, method='iqr', threshold=1.5)
        total_outliers = sum(outliers_info.values())
        if total_outliers > 0:
            preprocessing_steps.append(f"Handled {total_outliers} outliers using IQR method")
    
    # Step 4: Encode categorical variables
    categorical_cols = df_processed.select_dtypes(include=['object', 'category']).columns.tolist()
    if target_column and target_column in categorical_cols:
        categorical_cols.remove(target_column)
    
    encoders = {}
    if len(categorical_cols) > 0:
        df_processed, encoders = encode_categorical(df_processed, columns=categorical_cols, method='label')
        preprocessing_steps.append(f"Encoded {len(categorical_cols)} categorical columns")
    
    # Step 5: Normalize numeric features
    numeric_cols = df_processed.select_dtypes(include=[np.number]).columns.tolist()
    if target_column and target_column in numeric_cols:
        numeric_cols.remove(target_column)
    
    scaler = None
    if len(numeric_cols) > 0:
        df_processed, scaler = normalize_data(df_processed, columns=numeric_cols, method='standard')
        preprocessing_steps.append(f"Normalized {len(numeric_cols)} numeric columns")
    
    # Generate summary
    summary = get_cleaning_summary(df_original, df_processed)
    summary['steps'] = preprocessing_steps
    summary['encoders'] = {col: type(enc).__name__ for col, enc in encoders.items()}
    summary['scaler'] = type(scaler).__name__ if scaler else None
    
    return df_processed, summary

def manual_preprocess_pipeline(df, config):
    """
    Apply manual preprocessing based on configuration
    
    config structure:
    {
        'remove_duplicates': bool,
        'missing_values': {'strategy': str, 'fill_value': any},
        'outliers': {'method': str, 'threshold': float, 'columns': list},
        'encoding': {'columns': list, 'method': str},
        'normalization': {'columns': list, 'method': str},
        'remove_columns': list
    }
    """
    df_processed = df.copy()
    steps = []
    
    # Remove duplicates
    if config.get('remove_duplicates', False):
        original_len = len(df_processed)
        df_processed = remove_duplicates(df_processed)
        steps.append(f"Removed {original_len - len(df_processed)} duplicates")
    
    # Handle missing values
    if 'missing_values' in config:
        missing_config = config['missing_values']
        df_processed = handle_missing_values(
            df_processed,
            strategy=missing_config.get('strategy', 'drop'),
            fill_value=missing_config.get('fill_value')
        )
        steps.append(f"Applied missing value strategy: {missing_config.get('strategy')}")
    
    # Handle outliers
    if 'outliers' in config:
        outlier_config = config['outliers']
        columns = outlier_config.get('columns', None)
        if columns:
            df_subset = df_processed[columns]
            df_subset_clean, outliers_info = handle_outliers(
                df_subset,
                method=outlier_config.get('method', 'iqr'),
                threshold=outlier_config.get('threshold', 1.5)
            )
            df_processed[columns] = df_subset_clean
            steps.append(f"Handled outliers in {len(columns)} columns")
    
    # Encode categorical
    if 'encoding' in config:
        encoding_config = config['encoding']
        df_processed, encoders = encode_categorical(
            df_processed,
            columns=encoding_config.get('columns'),
            method=encoding_config.get('method', 'label')
        )
        steps.append(f"Encoded {len(encoding_config.get('columns', []))} columns")
    
    # Normalize
    if 'normalization' in config:
        norm_config = config['normalization']
        df_processed, scaler = normalize_data(
            df_processed,
            columns=norm_config.get('columns'),
            method=norm_config.get('method', 'standard')
        )
        steps.append(f"Normalized {len(norm_config.get('columns', []))} columns")
    
    # Remove columns
    if 'remove_columns' in config and config['remove_columns']:
        from preprocessing.cleaning import remove_columns
        df_processed = remove_columns(df_processed, config['remove_columns'])
        steps.append(f"Removed {len(config['remove_columns'])} columns")
    
    summary = {
        'original_rows': len(df),
        'processed_rows': len(df_processed),
        'steps': steps
    }
    
    return df_processed, summary

def get_preprocessing_suggestions(df):
    """Analyze dataset and provide preprocessing suggestions"""
    suggestions = []
    
    # Check for duplicates
    duplicates = df.duplicated().sum()
    if duplicates > 0:
        suggestions.append({
            'type': 'duplicates',
            'message': f"Found {duplicates} duplicate rows",
            'action': 'remove_duplicates'
        })
    
    # Check for missing values
    missing = df.isnull().sum()
    if missing.sum() > 0:
        suggestions.append({
            'type': 'missing_values',
            'message': f"Found {missing.sum()} missing values across {(missing > 0).sum()} columns",
            'columns': missing[missing > 0].to_dict(),
            'action': 'handle_missing_values'
        })
    
    # Check for potential outliers
    numeric_cols = df.select_dtypes(include=[np.number]).columns
    outlier_columns = []
    for col in numeric_cols:
        Q1 = df[col].quantile(0.25)
        Q3 = df[col].quantile(0.75)
        IQR = Q3 - Q1
        outliers = ((df[col] < (Q1 - 1.5 * IQR)) | (df[col] > (Q3 + 1.5 * IQR))).sum()
        if outliers > 0:
            outlier_columns.append({'column': col, 'count': int(outliers)})
    
    if outlier_columns:
        suggestions.append({
            'type': 'outliers',
            'message': f"Potential outliers detected in {len(outlier_columns)} numeric columns",
            'columns': outlier_columns,
            'action': 'handle_outliers'
        })
    
    # Check for categorical columns
    categorical_cols = df.select_dtypes(include=['object', 'category']).columns
    if len(categorical_cols) > 0:
        suggestions.append({
            'type': 'categorical',
            'message': f"Found {len(categorical_cols)} categorical columns that may need encoding",
            'columns': categorical_cols.tolist(),
            'action': 'encode_categorical'
        })
    
    # Check for high cardinality
    for col in categorical_cols:
        unique_count = df[col].nunique()
        if unique_count > 50:
            suggestions.append({
                'type': 'high_cardinality',
                'message': f"Column '{col}' has {unique_count} unique values (high cardinality)",
                'column': col,
                'action': 'consider_removal_or_grouping'
            })
    
    return suggestions
