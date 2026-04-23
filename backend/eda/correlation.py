import pandas as pd
import numpy as np

def calculate_correlation_matrix(df, method='pearson'):
    """Calculate correlation matrix for numeric columns"""
    numeric_df = df.select_dtypes(include=[np.number])
    
    if numeric_df.empty:
        return None
    
    corr_matrix = numeric_df.corr(method=method)
    
    # Convert to serializable format
    return {
        'columns': corr_matrix.columns.tolist(),
        'values': corr_matrix.values.tolist(),
        'method': method
    }

def find_highly_correlated_features(df, threshold=0.8):
    """Find pairs of highly correlated features"""
    numeric_df = df.select_dtypes(include=[np.number])
    
    if numeric_df.empty:
        return []
    
    corr_matrix = numeric_df.corr().abs()
    
    # Get upper triangle of correlation matrix
    upper_triangle = corr_matrix.where(
        np.triu(np.ones(corr_matrix.shape), k=1).astype(bool)
    )
    
    # Find features with correlation greater than threshold
    highly_correlated = []
    for column in upper_triangle.columns:
        for index in upper_triangle.index:
            if upper_triangle.loc[index, column] > threshold:
                highly_correlated.append({
                    'feature1': index,
                    'feature2': column,
                    'correlation': float(upper_triangle.loc[index, column])
                })
    
    return highly_correlated

def calculate_feature_target_correlation(df, target_column):
    """Calculate correlation between features and target variable"""
    if target_column not in df.columns:
        raise ValueError(f"Target column {target_column} not found")
    
    numeric_df = df.select_dtypes(include=[np.number])
    
    if target_column not in numeric_df.columns:
        raise ValueError(f"Target column {target_column} must be numeric")
    
    correlations = numeric_df.corr()[target_column].drop(target_column)
    
    # Sort by absolute correlation
    correlations_abs = correlations.abs().sort_values(ascending=False)
    
    return {
        'correlations': correlations.to_dict(),
        'sorted_features': [
            {
                'feature': feat,
                'correlation': float(correlations[feat]),
                'abs_correlation': float(correlations_abs[feat])
            }
            for feat in correlations_abs.index
        ]
    }

def analyze_categorical_relationships(df, cat_col1, cat_col2):
    """Analyze relationship between two categorical variables using contingency table"""
    if cat_col1 not in df.columns or cat_col2 not in df.columns:
        raise ValueError("One or both columns not found")
    
    # Create contingency table
    contingency = pd.crosstab(df[cat_col1], df[cat_col2])
    
    # Chi-square test
    from scipy.stats import chi2_contingency
    chi2, p_value, dof, expected = chi2_contingency(contingency)
    
    return {
        'contingency_table': contingency.to_dict(),
        'chi2_statistic': float(chi2),
        'p_value': float(p_value),
        'degrees_of_freedom': int(dof),
        'significant': p_value < 0.05
    }

def get_feature_importance_correlation(df, target_column):
    """Get feature importance based on correlation with target"""
    correlations = calculate_feature_target_correlation(df, target_column)
    
    # Categorize by strength
    strong = []
    moderate = []
    weak = []
    
    for feat_data in correlations['sorted_features']:
        abs_corr = feat_data['abs_correlation']
        if abs_corr >= 0.7:
            strong.append(feat_data)
        elif abs_corr >= 0.4:
            moderate.append(feat_data)
        else:
            weak.append(feat_data)
    
    return {
        'strong_correlation': strong,
        'moderate_correlation': moderate,
        'weak_correlation': weak,
        'total_features': len(correlations['sorted_features'])
    }

def generate_correlation_heatmap_data(df):
    """Generate data for correlation heatmap visualization"""
    corr_data = calculate_correlation_matrix(df)
    
    if not corr_data:
        return None
    
    # Format for heatmap
    heatmap_data = []
    columns = corr_data['columns']
    values = corr_data['values']
    
    for i, row in enumerate(values):
        for j, val in enumerate(row):
            heatmap_data.append({
                'x': columns[j],
                'y': columns[i],
                'value': float(val)
            })
    
    return {
        'data': heatmap_data,
        'columns': columns
    }

def analyze_variance(df):
    """Analyze variance across numeric features"""
    numeric_df = df.select_dtypes(include=[np.number])
    
    variance_analysis = []
    for col in numeric_df.columns:
        variance = numeric_df[col].var()
        std = numeric_df[col].std()
        cv = (std / numeric_df[col].mean() * 100) if numeric_df[col].mean() != 0 else 0
        
        variance_analysis.append({
            'feature': col,
            'variance': float(variance),
            'std': float(std),
            'coefficient_of_variation': float(cv)
        })
    
    # Sort by variance
    variance_analysis.sort(key=lambda x: x['variance'], reverse=True)
    
    return variance_analysis
