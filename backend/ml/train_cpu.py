import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.linear_model import LinearRegression, LogisticRegression
from sklearn.tree import DecisionTreeClassifier, DecisionTreeRegressor
from sklearn.ensemble import RandomForestClassifier, RandomForestRegressor
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score, f1_score,
    mean_squared_error, mean_absolute_error, r2_score
)
import json
import pickle

def determine_problem_type(df, target_column):
    """Determine if problem is classification or regression"""
    if target_column not in df.columns:
        raise ValueError(f"Target column {target_column} not found")
    
    target = df[target_column]
    unique_values = target.nunique()
    
    # If numeric and more than 20 unique values, likely regression
    # If less unique values or categorical, classification
    if target.dtype in [np.number, 'int64', 'float64']:
        if unique_values > 20:
            return 'regression'
        else:
            return 'classification'
    else:
        return 'classification'

def prepare_train_test_data(df, target_column, test_size=0.2, random_state=42):
    """Prepare train-test split"""
    if target_column not in df.columns:
        raise ValueError(f"Target column {target_column} not found")
    
    X = df.drop(columns=[target_column])
    y = df[target_column]
    
    # Ensure all features are numeric
    X = X.select_dtypes(include=[np.number])
    
    if X.empty:
        raise ValueError("No numeric features found for training")
    
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=test_size, random_state=random_state
    )
    
    return X_train, X_test, y_train, y_test

def train_linear_regression(X_train, y_train):
    """Train Linear Regression model"""
    model = LinearRegression()
    model.fit(X_train, y_train)
    return model

def train_logistic_regression(X_train, y_train):
    """Train Logistic Regression model"""
    model = LogisticRegression(max_iter=1000, random_state=42)
    model.fit(X_train, y_train)
    return model

def train_decision_tree(X_train, y_train, problem_type='classification'):
    """Train Decision Tree model"""
    if problem_type == 'classification':
        model = DecisionTreeClassifier(random_state=42, max_depth=10)
    else:
        model = DecisionTreeRegressor(random_state=42, max_depth=10)
    
    model.fit(X_train, y_train)
    return model

def train_random_forest(X_train, y_train, problem_type='classification'):
    """Train Random Forest model"""
    if problem_type == 'classification':
        model = RandomForestClassifier(n_estimators=100, random_state=42, max_depth=10)
    else:
        model = RandomForestRegressor(n_estimators=100, random_state=42, max_depth=10)
    
    model.fit(X_train, y_train)
    return model

def train_model(df, target_column, algorithm='auto', test_size=0.2):
    """
    Train ML model based on algorithm selection
    
    Supported algorithms:
    - linear_regression
    - logistic_regression
    - decision_tree
    - random_forest
    - auto (selects based on problem type)
    """
    # Determine problem type
    problem_type = determine_problem_type(df, target_column)
    
    # Prepare data
    X_train, X_test, y_train, y_test = prepare_train_test_data(
        df, target_column, test_size
    )
    
    # Select and train model
    if algorithm == 'auto':
        if problem_type == 'classification':
            algorithm = 'decision_tree'
        else:
            algorithm = 'linear_regression'
    
    model = None
    if algorithm == 'linear_regression':
        if problem_type != 'regression':
            raise ValueError("Linear regression requires numeric target variable")
        model = train_linear_regression(X_train, y_train)
    
    elif algorithm == 'logistic_regression':
        if problem_type != 'classification':
            raise ValueError("Logistic regression requires categorical target")
        model = train_logistic_regression(X_train, y_train)
    
    elif algorithm == 'decision_tree':
        model = train_decision_tree(X_train, y_train, problem_type)
    
    elif algorithm == 'random_forest':
        model = train_random_forest(X_train, y_train, problem_type)
    
    else:
        raise ValueError(f"Unknown algorithm: {algorithm}")
    
    return {
        'model': model,
        'X_train': X_train,
        'X_test': X_test,
        'y_train': y_train,
        'y_test': y_test,
        'feature_names': X_train.columns.tolist(),
        'algorithm': algorithm,
        'problem_type': problem_type
    }

def automl_train(df, target_column, test_size=0.2):
    """
    AutoML: Train multiple models and select best one
    """
    problem_type = determine_problem_type(df, target_column)
    X_train, X_test, y_train, y_test = prepare_train_test_data(
        df, target_column, test_size
    )
    
    models_to_try = []
    
    if problem_type == 'classification':
        models_to_try = [
            ('logistic_regression', train_logistic_regression),
            ('decision_tree', train_decision_tree),
            ('random_forest', train_random_forest)
        ]
    else:
        models_to_try = [
            ('linear_regression', train_linear_regression),
            ('decision_tree', lambda X, y: train_decision_tree(X, y, 'regression')),
            ('random_forest', lambda X, y: train_random_forest(X, y, 'regression'))
        ]
    
    results = []
    
    for model_name, train_func in models_to_try:
        try:
            model = train_func(X_train, y_train)
            
            from ml.evaluate import evaluate_model
            metrics = evaluate_model(model, X_test, y_test, problem_type)
            
            results.append({
                'algorithm': model_name,
                'model': model,
                'metrics': metrics
            })
        except Exception as e:
            print(f"Error training {model_name}: {str(e)}")
            continue
    
    # Select best model based on primary metric
    if problem_type == 'classification':
        best_model = max(results, key=lambda x: x['metrics'].get('accuracy', 0))
    else:
        best_model = min(results, key=lambda x: x['metrics'].get('rmse', float('inf')))
    
    return {
        'best_model': best_model['model'],
        'best_algorithm': best_model['algorithm'],
        'best_metrics': best_model['metrics'],
        'all_results': [
            {'algorithm': r['algorithm'], 'metrics': r['metrics']}
            for r in results
        ],
        'X_train': X_train,
        'X_test': X_test,
        'y_train': y_train,
        'y_test': y_test,
        'feature_names': X_train.columns.tolist(),
        'problem_type': problem_type
    }

def save_model(model, filepath):
    """Save trained model to disk"""
    with open(filepath, 'wb') as f:
        pickle.dump(model, f)

def load_model(filepath):
    """Load trained model from disk"""
    with open(filepath, 'rb') as f:
        model = pickle.load(f)
    return model
