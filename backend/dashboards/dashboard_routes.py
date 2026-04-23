from flask import Blueprint, request, jsonify
import pandas as pd
from eda.statistics import (
    calculate_descriptive_stats,
    get_distribution_data,
    generate_data_profile
)
from eda.correlation import (
    calculate_correlation_matrix,
    generate_correlation_heatmap_data
)

dashboard_bp = Blueprint('dashboard', __name__)

def get_chart_data_bar(df, column, limit=20):
    """Generate bar chart data"""
    if column not in df.columns:
        return None
    
    value_counts = df[column].value_counts().head(limit)
    
    return {
        'type': 'bar',
        'labels': value_counts.index.tolist(),
        'values': value_counts.values.tolist(),
        'title': f'Distribution of {column}'
    }

def get_chart_data_line(df, x_column, y_column):
    """Generate line chart data"""
    if x_column not in df.columns or y_column not in df.columns:
        return None
    
    # Sort by x column
    df_sorted = df[[x_column, y_column]].sort_values(by=x_column)
    
    return {
        'type': 'line',
        'x': df_sorted[x_column].tolist(),
        'y': df_sorted[y_column].tolist(),
        'x_label': x_column,
        'y_label': y_column,
        'title': f'{y_column} vs {x_column}'
    }

def get_chart_data_pie(df, column, limit=10):
    """Generate pie chart data"""
    if column not in df.columns:
        return None
    
    value_counts = df[column].value_counts().head(limit)
    
    return {
        'type': 'pie',
        'labels': value_counts.index.tolist(),
        'values': value_counts.values.tolist(),
        'title': f'Distribution of {column}'
    }

def get_chart_data_scatter(df, x_column, y_column, sample_size=1000):
    """Generate scatter plot data"""
    if x_column not in df.columns or y_column not in df.columns:
        return None
    
    # Sample if dataset is large
    if len(df) > sample_size:
        df_sample = df.sample(n=sample_size, random_state=42)
    else:
        df_sample = df
    
    return {
        'type': 'scatter',
        'x': df_sample[x_column].tolist(),
        'y': df_sample[y_column].tolist(),
        'x_label': x_column,
        'y_label': y_column,
        'title': f'{y_column} vs {x_column}'
    }

def get_chart_data_histogram(df, column, bins=30):
    """Generate histogram data"""
    if column not in df.columns:
        return None
    
    distribution = get_distribution_data(df, column, bins)
    
    if distribution['type'] == 'histogram':
        return {
            'type': 'histogram',
            'bins': distribution['bins'],
            'counts': distribution['counts'],
            'title': f'Distribution of {column}'
        }
    else:
        return get_chart_data_bar(df, column)

def get_chart_data_heatmap(df):
    """Generate heatmap data for correlation matrix"""
    heatmap_data = generate_correlation_heatmap_data(df)
    
    if not heatmap_data:
        return None
    
    return {
        'type': 'heatmap',
        'data': heatmap_data['data'],
        'columns': heatmap_data['columns'],
        'title': 'Correlation Heatmap'
    }

def get_chart_data_box(df, column):
    """Generate box plot data"""
    import numpy as np
    
    if column not in df.columns:
        return None
    
    col_data = df[column].dropna()
    
    return {
        'type': 'box',
        'min': float(col_data.min()),
        'q1': float(col_data.quantile(0.25)),
        'median': float(col_data.median()),
        'q3': float(col_data.quantile(0.75)),
        'max': float(col_data.max()),
        'outliers': [],
        'title': f'Box Plot of {column}'
    }

def generate_dashboard_summary(df):
    """Generate summary statistics for dashboard"""
    profile = generate_data_profile(df)
    
    # Add quick stats
    numeric_cols = df.select_dtypes(include=['number']).columns
    summary = {
        'total_rows': len(df),
        'total_columns': len(df.columns),
        'numeric_columns': len(numeric_cols),
        'categorical_columns': len(df.columns) - len(numeric_cols),
        'missing_cells': int(df.isnull().sum().sum()),
        'duplicate_rows': int(df.duplicated().sum()),
        'memory_usage_mb': float(df.memory_usage(deep=True).sum() / (1024 * 1024))
    }
    
    return {
        'summary': summary,
        'profile': profile
    }

def get_multi_chart_dashboard(df, chart_configs):
    """Generate multiple charts for dashboard"""
    charts = []
    
    for config in chart_configs:
        chart_type = config.get('type')
        
        try:
            if chart_type == 'bar':
                chart_data = get_chart_data_bar(df, config['column'], config.get('limit', 20))
            elif chart_type == 'line':
                chart_data = get_chart_data_line(df, config['x_column'], config['y_column'])
            elif chart_type == 'pie':
                chart_data = get_chart_data_pie(df, config['column'], config.get('limit', 10))
            elif chart_type == 'scatter':
                chart_data = get_chart_data_scatter(df, config['x_column'], config['y_column'])
            elif chart_type == 'histogram':
                chart_data = get_chart_data_histogram(df, config['column'], config.get('bins', 30))
            elif chart_type == 'heatmap':
                chart_data = get_chart_data_heatmap(df)
            elif chart_type == 'box':
                chart_data = get_chart_data_box(df, config['column'])
            else:
                continue
            
            if chart_data:
                charts.append(chart_data)
        except Exception as e:
            print(f"Error generating chart: {str(e)}")
            continue
    
    return charts
