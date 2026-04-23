from datetime import datetime
import json

def generate_dataset_summary(df, dataset_name):
    """Generate dataset summary section"""
    numeric_cols = df.select_dtypes(include=['number']).columns
    categorical_cols = df.select_dtypes(include=['object', 'category']).columns
    
    summary = {
        'dataset_name': dataset_name,
        'rows': len(df),
        'columns': len(df.columns),
        'numeric_columns': len(numeric_cols),
        'categorical_columns': len(categorical_cols),
        'memory_usage_mb': float(df.memory_usage(deep=True).sum() / (1024 * 1024)),
        'missing_values': int(df.isnull().sum().sum()),
        'duplicate_rows': int(df.duplicated().sum())
    }
    
    return summary

def generate_preprocessing_section(preprocessing_summary):
    """Generate preprocessing section"""
    if not preprocessing_summary:
        return {
            'preprocessing_applied': False,
            'steps': [],
            'rows_before': 0,
            'rows_after': 0,
            'rows_removed': 0
        }
    
    return {
        'preprocessing_applied': True,
        'steps': preprocessing_summary.get('steps', []),
        'rows_before': preprocessing_summary.get('original_rows', 0),
        'rows_after': preprocessing_summary.get('processed_rows', 0),
        'rows_removed': preprocessing_summary.get('rows_removed', 0)
    }

def generate_eda_section(stats, correlation_data=None):
    """Generate EDA section"""
    eda_report = {
        'statistics': stats,
        'correlation': correlation_data
    }
    
    # Summary of key findings
    numeric_stats = {k: v for k, v in stats.items() if v.get('type') == 'numeric'}
    
    key_findings = []
    
    # Find columns with high missing values
    for col, stat in stats.items():
        if stat.get('missing', 0) > 0:
            missing_pct = (stat['missing'] / stat['count']) * 100
            if missing_pct > 20:
                key_findings.append(f"{col} has {missing_pct:.1f}% missing values")
    
    # Find highly skewed columns
    for col, stat in numeric_stats.items():
        if stat.get('skewness') and abs(stat['skewness']) > 1:
            key_findings.append(f"{col} is highly skewed (skewness: {stat['skewness']:.2f})")
    
    eda_report['key_findings'] = key_findings
    
    return eda_report

def generate_model_section(model_report):
    """Generate ML model section"""
    if not model_report:
        return None
    
    return {
        'algorithm': model_report.get('algorithm'),
        'problem_type': model_report.get('problem_type'),
        'metrics': model_report.get('metrics') or model_report.get('test_metrics'),
        'feature_importance': model_report.get('feature_importance', {}).get('top_features', [])[:10],
        'cross_validation': model_report.get('cross_validation'),
        'data_split': {
            'train_samples': model_report.get('data_info', {}).get('train_samples'),
            'test_samples': model_report.get('data_info', {}).get('test_samples')
        }
    }

def generate_recommendations(df, preprocessing_summary, model_report):
    """Generate recommendations based on analysis"""
    recommendations = []
    
    # Data quality recommendations
    missing_total = df.isnull().sum().sum()
    if missing_total > 0:
        recommendations.append({
            'category': 'data_quality',
            'priority': 'high',
            'message': f'Dataset has {missing_total} missing values. Consider imputation strategies.'
        })
    
    duplicates = df.duplicated().sum()
    if duplicates > 0:
        recommendations.append({
            'category': 'data_quality',
            'priority': 'medium',
            'message': f'Found {duplicates} duplicate rows. Consider removing them.'
        })
    
    # Feature engineering recommendations
    numeric_cols = df.select_dtypes(include=['number']).columns
    for col in numeric_cols:
        skewness = df[col].skew()
        if abs(skewness) > 1:
            recommendations.append({
                'category': 'feature_engineering',
                'priority': 'low',
                'message': f'Column {col} is highly skewed. Consider log transformation.'
            })
    
    # Model recommendations
    if model_report:
        problem_type = model_report.get('problem_type')
        metrics = model_report.get('metrics') or model_report.get('test_metrics') or {}
        
        if problem_type == 'classification':
            accuracy = metrics.get('accuracy', 0)
            if accuracy < 0.7:
                recommendations.append({
                    'category': 'model_performance',
                    'priority': 'high',
                    'message': f'Model accuracy is {accuracy:.2%}. Consider feature engineering or trying different algorithms.'
                })
        else:
            r2 = metrics.get('r2_score', 0)
            if r2 < 0.6:
                recommendations.append({
                    'category': 'model_performance',
                    'priority': 'high',
                    'message': f'Model R² score is {r2:.2f}. Consider adding more relevant features.'
                })
    
    return recommendations

def generate_full_report(df, dataset_name, preprocessing_summary=None, 
                        stats=None, correlation_data=None, model_report=None):
    """Generate comprehensive analytical report"""
    
    report = {
        'report_metadata': {
            'generated_at': datetime.now().isoformat(),
            'dataset_name': dataset_name,
            'report_version': '1.0'
        },
        'dataset_summary': generate_dataset_summary(df, dataset_name),
        'preprocessing': generate_preprocessing_section(preprocessing_summary),
        'eda': generate_eda_section(stats, correlation_data) if stats else None,
        'model': generate_model_section(model_report) if model_report else None,
        'recommendations': generate_recommendations(df, preprocessing_summary, model_report)
    }
    
    return report

def generate_report_text(report_data):
    """Generate human-readable text report from report data"""
    lines = []
    
    # Title
    lines.append("=" * 80)
    lines.append(f"ANALYTICAL REPORT: {report_data['report_metadata']['dataset_name']}")
    lines.append(f"Generated: {report_data['report_metadata']['generated_at']}")
    lines.append("=" * 80)
    lines.append("")
    
    # Dataset Summary
    lines.append("1. DATASET SUMMARY")
    lines.append("-" * 40)
    summary = report_data['dataset_summary']
    lines.append(f"Total Rows: {summary['rows']}")
    lines.append(f"Total Columns: {summary['columns']}")
    lines.append(f"Numeric Columns: {summary['numeric_columns']}")
    lines.append(f"Categorical Columns: {summary['categorical_columns']}")
    lines.append(f"Missing Values: {summary['missing_values']}")
    lines.append(f"Duplicate Rows: {summary['duplicate_rows']}")
    lines.append(f"Memory Usage: {summary['memory_usage_mb']:.2f} MB")
    lines.append("")
    
    # Preprocessing
    if report_data['preprocessing']['preprocessing_applied']:
        lines.append("2. PREPROCESSING")
        lines.append("-" * 40)
        prep = report_data['preprocessing']
        lines.append(f"Rows Before: {prep['rows_before']}")
        lines.append(f"Rows After: {prep['rows_after']}")
        lines.append(f"Rows Removed: {prep['rows_removed']}")
        lines.append("Steps Applied:")
        for step in prep['steps']:
            lines.append(f"  - {step}")
        lines.append("")
    
    # EDA
    if report_data.get('eda'):
        lines.append("3. EXPLORATORY DATA ANALYSIS")
        lines.append("-" * 40)
        if report_data['eda'].get('key_findings'):
            lines.append("Key Findings:")
            for finding in report_data['eda']['key_findings']:
                lines.append(f"  - {finding}")
        lines.append("")
    
    # Model
    if report_data.get('model'):
        lines.append("4. MACHINE LEARNING MODEL")
        lines.append("-" * 40)
        model = report_data['model']
        lines.append(f"Algorithm: {model['algorithm']}")
        lines.append(f"Problem Type: {model['problem_type']}")
        lines.append("Metrics:")
        for metric, value in model['metrics'].items():
            if isinstance(value, (int, float)):
                lines.append(f"  {metric}: {value:.4f}")
        lines.append("")
    
    # Recommendations
    if report_data.get('recommendations'):
        lines.append("5. RECOMMENDATIONS")
        lines.append("-" * 40)
        for rec in report_data['recommendations']:
            lines.append(f"[{rec['priority'].upper()}] {rec['message']}")
        lines.append("")
    
    lines.append("=" * 80)
    
    return "\n".join(lines)

def export_report_json(report_data, filepath):
    """Export report as JSON"""
    with open(filepath, 'w') as f:
        json.dump(report_data, f, indent=2)

def export_report_text(report_data, filepath):
    """Export report as text file"""
    report_text = generate_report_text(report_data)
    with open(filepath, 'w') as f:
        f.write(report_text)
