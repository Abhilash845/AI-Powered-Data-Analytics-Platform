import pandas as pd
import numpy as np

def predict_single(model, feature_values, feature_names):
    """Make prediction for a single sample"""
    # Create DataFrame with correct feature order
    input_df = pd.DataFrame([feature_values], columns=feature_names)
    
    # Make prediction
    prediction = model.predict(input_df)
    
    # Get probability if available (classification)
    probability = None
    if hasattr(model, 'predict_proba'):
        probability = model.predict_proba(input_df)[0].tolist()
    
    return {
        'prediction': float(prediction[0]) if len(prediction) == 1 else prediction[0],
        'probability': probability
    }

def predict_batch(model, df, feature_names):
    """Make predictions for multiple samples"""
    # Ensure columns match training features
    missing_features = set(feature_names) - set(df.columns)
    if missing_features:
        raise ValueError(f"Missing features in input data: {missing_features}")
    
    # Select and order features
    X = df[feature_names]
    
    # Make predictions
    predictions = model.predict(X)
    
    # Get probabilities if available
    probabilities = None
    if hasattr(model, 'predict_proba'):
        probabilities = model.predict_proba(X).tolist()
    
    results = []
    for i, pred in enumerate(predictions):
        result = {
            'index': i,
            'prediction': float(pred) if isinstance(pred, (np.integer, np.floating)) else pred
        }
        if probabilities:
            result['probability'] = probabilities[i]
        results.append(result)
    
    return results

def predict_with_explanation(model, feature_values, feature_names):
    """Make prediction with feature contribution explanation"""
    prediction_result = predict_single(model, feature_values, feature_names)
    
    # Get feature importance
    from ml.evaluate import get_feature_importance
    importance = get_feature_importance(model, feature_names)
    
    # Combine prediction with top contributing features
    explanation = {
        'prediction': prediction_result,
        'top_contributing_features': [
            {
                'feature': feat,
                'value': feature_values[i],
                'importance': importance['importances'].get(feat, 0)
            }
            for i, feat in enumerate(importance['top_features'][:5])
            if i < len(feature_values)
        ]
    }
    
    return explanation

def validate_input_features(input_data, expected_features):
    """Validate input data has all required features"""
    if isinstance(input_data, dict):
        input_features = set(input_data.keys())
    elif isinstance(input_data, pd.DataFrame):
        input_features = set(input_data.columns)
    else:
        raise ValueError("Input must be dict or DataFrame")
    
    expected = set(expected_features)
    missing = expected - input_features
    extra = input_features - expected
    
    if missing:
        return False, f"Missing features: {missing}"
    
    if extra:
        # Extra features are okay, we'll just ignore them
        pass
    
    return True, "Valid"

def prepare_prediction_input(input_data, feature_names):
    """Prepare input data for prediction"""
    if isinstance(input_data, dict):
        # Single prediction
        is_valid, message = validate_input_features(input_data, feature_names)
        if not is_valid:
            raise ValueError(message)
        
        # Extract values in correct order
        feature_values = [input_data[feat] for feat in feature_names]
        return feature_values, 'single'
    
    elif isinstance(input_data, pd.DataFrame):
        # Batch prediction
        is_valid, message = validate_input_features(input_data, feature_names)
        if not is_valid:
            raise ValueError(message)
        
        return input_data[feature_names], 'batch'
    
    else:
        raise ValueError("Input must be dict (single) or DataFrame (batch)")
