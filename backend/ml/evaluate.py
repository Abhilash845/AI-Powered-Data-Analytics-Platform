import numpy as np
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score, f1_score,
    mean_squared_error, mean_absolute_error, r2_score,
    confusion_matrix, classification_report
)

def evaluate_classification(model, X_test, y_test):
    """Evaluate classification model"""
    y_pred = model.predict(X_test)
    
    # Handle multi-class vs binary
    n_classes = len(np.unique(y_test))
    average = 'binary' if n_classes == 2 else 'weighted'
    
    metrics = {
        'accuracy': float(accuracy_score(y_test, y_pred)),
        'precision': float(precision_score(y_test, y_pred, average=average, zero_division=0)),
        'recall': float(recall_score(y_test, y_pred, average=average, zero_division=0)),
        'f1_score': float(f1_score(y_test, y_pred, average=average, zero_division=0))
    }
    
    # Confusion matrix
    cm = confusion_matrix(y_test, y_pred)
    metrics['confusion_matrix'] = cm.tolist()
    
    # Classification report
    report = classification_report(y_test, y_pred, output_dict=True, zero_division=0)
    metrics['classification_report'] = report
    
    return metrics

def evaluate_regression(model, X_test, y_test):
    """Evaluate regression model"""
    y_pred = model.predict(X_test)
    
    mse = mean_squared_error(y_test, y_pred)
    
    metrics = {
        'rmse': float(np.sqrt(mse)),
        'mse': float(mse),
        'mae': float(mean_absolute_error(y_test, y_pred)),
        'r2_score': float(r2_score(y_test, y_pred))
    }
    
    # Additional metrics
    metrics['mape'] = float(np.mean(np.abs((y_test - y_pred) / y_test)) * 100) if not np.any(y_test == 0) else None
    
    return metrics

def evaluate_model(model, X_test, y_test, problem_type):
    """Evaluate model based on problem type"""
    if problem_type == 'classification':
        return evaluate_classification(model, X_test, y_test)
    else:
        return evaluate_regression(model, X_test, y_test)

def get_feature_importance(model, feature_names):
    """Get feature importance from model"""
    importance_dict = {}
    
    # Check if model has feature_importances_ (tree-based models)
    if hasattr(model, 'feature_importances_'):
        importances = model.feature_importances_
        importance_dict = {
            feature: float(importance)
            for feature, importance in zip(feature_names, importances)
        }
    
    # Check if model has coef_ (linear models)
    elif hasattr(model, 'coef_'):
        if len(model.coef_.shape) == 1:
            coefficients = model.coef_
        else:
            # Multi-class: take mean of absolute values
            coefficients = np.mean(np.abs(model.coef_), axis=0)
        
        importance_dict = {
            feature: float(abs(coef))
            for feature, coef in zip(feature_names, coefficients)
        }
    
    # Sort by importance
    sorted_importance = sorted(
        importance_dict.items(),
        key=lambda x: x[1],
        reverse=True
    )
    
    return {
        'importances': dict(sorted_importance),
        'top_features': [item[0] for item in sorted_importance[:10]]
    }

def cross_validate_model(model, X, y, cv=5, problem_type='classification'):
    """Perform cross-validation"""
    from sklearn.model_selection import cross_val_score
    
    if problem_type == 'classification':
        scoring = 'accuracy'
    else:
        scoring = 'neg_mean_squared_error'
    
    scores = cross_val_score(model, X, y, cv=cv, scoring=scoring)
    
    if problem_type == 'regression':
        # Convert negative MSE to RMSE
        scores = np.sqrt(-scores)
        metric_name = 'rmse'
    else:
        metric_name = 'accuracy'
    
    return {
        'scores': scores.tolist(),
        'mean': float(scores.mean()),
        'std': float(scores.std()),
        'metric': metric_name
    }

def generate_model_report(model, X_train, X_test, y_train, y_test, problem_type, feature_names, algorithm):
    """Generate comprehensive model evaluation report"""
    # Training metrics
    y_train_pred = model.predict(X_train)
    if problem_type == 'classification':
        train_score = accuracy_score(y_train, y_train_pred)
    else:
        train_score = r2_score(y_train, y_train_pred)
    
    # Test metrics
    test_metrics = evaluate_model(model, X_test, y_test, problem_type)
    
    # Feature importance
    feature_importance = get_feature_importance(model, feature_names)
    
    # Cross-validation
    from sklearn.model_selection import cross_val_score
    cv_results = cross_validate_model(model, X_train, y_train, cv=5, problem_type=problem_type)
    
    report = {
        'algorithm': algorithm,
        'problem_type': problem_type,
        'train_score': float(train_score),
        'test_metrics': test_metrics,
        'feature_importance': feature_importance,
        'cross_validation': cv_results,
        'data_info': {
            'train_samples': len(X_train),
            'test_samples': len(X_test),
            'n_features': len(feature_names),
            'feature_names': feature_names
        }
    }
    
    return report
