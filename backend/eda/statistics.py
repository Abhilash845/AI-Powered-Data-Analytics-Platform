import pandas as pd
import numpy as np

def calculate_descriptive_stats(df):
    """Calculate descriptive statistics for all columns"""
    stats = {}
    
    # Numeric columns
    numeric_cols = df.select_dtypes(include=[np.number]).columns
    for col in numeric_cols:
        stats[col] = {
            'type': 'numeric',
            'count': int(df[col].count()),
            'mean': float(df[col].mean()) if not pd.isna(df[col].mean()) else None,
            'median': float(df[col].median()) if not pd.isna(df[col].median()) else None,
            'mode': float(df[col].mode()[0]) if len(df[col].mode()) > 0 else None,
            'std': float(df[col].std()) if not pd.isna(df[col].std()) else None,
            'variance': float(df[col].var()) if not pd.isna(df[col].var()) else None,
            'min': float(df[col].min()) if not pd.isna(df[col].min()) else None,
            'max': float(df[col].max()) if not pd.isna(df[col].max()) else None,
            'q1': float(df[col].quantile(0.25)) if not pd.isna(df[col].quantile(0.25)) else None,
            'q3': float(df[col].quantile(0.75)) if not pd.isna(df[col].quantile(0.75)) else None,
            'skewness': float(df[col].skew()) if not pd.isna(df[col].skew()) else None,
            'kurtosis': float(df[col].kurtosis()) if not pd.isna(df[col].kurtosis()) else None,
            'missing': int(df[col].isnull().sum()),
            'unique': int(df[col].nunique())
        }
    
    # Categorical columns
    categorical_cols = df.select_dtypes(include=['object', 'category']).columns
    for col in categorical_cols:
        value_counts = df[col].value_counts()
        stats[col] = {
            'type': 'categorical',
            'count': int(df[col].count()),
            'unique': int(df[col].nunique()),
            'top': str(value_counts.index[0]) if len(value_counts) > 0 else None,
            'freq': int(value_counts.iloc[0]) if len(value_counts) > 0 else None,
            'missing': int(df[col].isnull().sum()),
            'value_counts': value_counts.head(10).to_dict()
        }
    
    return stats

def get_distribution_data(df, column, bins=30):
    """Get distribution data for visualization"""
    if column not in df.columns:
        raise ValueError(f"Column {column} not found in dataset")
    
    col_data = df[column].dropna()
    
    if df[column].dtype in [np.number, 'int64', 'float64']:
        # Numeric distribution
        hist, bin_edges = np.histogram(col_data, bins=bins)
        return {
            'type': 'histogram',
            'bins': bin_edges.tolist(),
            'counts': hist.tolist(),
            'mean': float(col_data.mean()),
            'median': float(col_data.median()),
            'std': float(col_data.std())
        }
    else:
        # Categorical distribution
        value_counts = col_data.value_counts().head(20)
        return {
            'type': 'categorical',
            'labels': value_counts.index.tolist(),
            'counts': value_counts.values.tolist()
        }

def detect_data_quality_issues(df):
    """Detect various data quality issues"""
    issues = []
    
    # Missing values
    missing = df.isnull().sum()
    missing_pct = (missing / len(df)) * 100
    for col in missing[missing > 0].index:
        issues.append({
            'column': col,
            'issue': 'missing_values',
            'count': int(missing[col]),
            'percentage': float(missing_pct[col]),
            'severity': 'high' if missing_pct[col] > 50 else 'medium' if missing_pct[col] > 20 else 'low'
        })
    
    # Duplicate rows
    duplicates = df.duplicated().sum()
    if duplicates > 0:
        issues.append({
            'issue': 'duplicate_rows',
            'count': int(duplicates),
            'percentage': float((duplicates / len(df)) * 100),
            'severity': 'medium'
        })
    
    # Constant columns
    for col in df.columns:
        if df[col].nunique() == 1:
            issues.append({
                'column': col,
                'issue': 'constant_values',
                'message': 'Column has only one unique value',
                'severity': 'low'
            })
    
    # High cardinality in categorical
    categorical_cols = df.select_dtypes(include=['object', 'category']).columns
    for col in categorical_cols:
        unique_pct = (df[col].nunique() / len(df)) * 100
        if unique_pct > 80:
            issues.append({
                'column': col,
                'issue': 'high_cardinality',
                'unique_count': int(df[col].nunique()),
                'percentage': float(unique_pct),
                'severity': 'low'
            })
    
    return issues

def get_column_types_summary(df):
    """Get summary of column types"""
    type_summary = {
        'numeric': [],
        'categorical': [],
        'datetime': [],
        'boolean': []
    }
    
    for col in df.columns:
        dtype = df[col].dtype
        if dtype in [np.number, 'int64', 'float64', 'int32', 'float32']:
            type_summary['numeric'].append(col)
        elif dtype == 'datetime64[ns]':
            type_summary['datetime'].append(col)
        elif dtype == 'bool':
            type_summary['boolean'].append(col)
        else:
            type_summary['categorical'].append(col)
    
    return type_summary

def generate_data_profile(df):
    """Generate comprehensive data profile"""
    return {
        'overview': {
            'rows': len(df),
            'columns': len(df.columns),
            'memory_usage': int(df.memory_usage(deep=True).sum()),
            'duplicates': int(df.duplicated().sum()),
            'missing_cells': int(df.isnull().sum().sum()),
            'missing_percentage': float((df.isnull().sum().sum() / (len(df) * len(df.columns))) * 100)
        },
        'column_types': get_column_types_summary(df),
        'statistics': calculate_descriptive_stats(df),
        'quality_issues': detect_data_quality_issues(df)
    }
