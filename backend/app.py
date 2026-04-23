from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
import os
import pandas as pd
import numpy as np
from datetime import datetime
import tempfile
from firebase_admin import firestore

import io
import pickle
from firebase_config import db, bucket
from auth.token_verification import verify_token, verify_admin
from ingestion.fetch_from_firebase import (
    upload_dataset_to_storage, 
    download_dataset_from_storage,
    upload_model_to_storage,
    download_model_from_storage
)
from ingestion.data_loader import load_dataset, validate_dataset, get_dataset_info
from preprocessing.pipeline import (
    auto_preprocess_pipeline, 
    manual_preprocess_pipeline,
    get_preprocessing_suggestions
)
from eda.statistics import calculate_descriptive_stats, generate_data_profile
from eda.correlation import calculate_correlation_matrix, get_feature_importance_correlation
from ml.train_cpu import train_model, automl_train, save_model, load_model
from ml.evaluate import generate_model_report
from ml.predict import predict_single, predict_batch, prepare_prediction_input
from dashboards.dashboard_routes import (
    get_chart_data_bar, get_chart_data_line, get_chart_data_scatter,
    get_chart_data_histogram, get_chart_data_heatmap, generate_dashboard_summary
)
from nlq.rule_based_query import process_nlq
from reports.report_generator import generate_full_report, generate_report_text

app = Flask(__name__)
CORS(app)
app.config['SECRET_KEY'] = os.getenv('FLASK_SECRET_KEY', 'dev-secret-key')
app.config['MAX_CONTENT_LENGTH'] = 50 * 1024 * 1024  # 50MB max file size

# Store active datasets and models in memory (in production, use Redis or similar)
active_datasets = {}
active_models = {}

def get_active_dataset(dataset_id):
    """Get dataset from memory or load from Storage if needed"""
    if dataset_id in active_datasets:
        return active_datasets[dataset_id]
        
    print(f"Dataset {dataset_id} not in memory, loading from Storage...")
    dataset_doc = db.collection('datasets').document(dataset_id).get()
    if not dataset_doc.exists:
        # Check if it's a processed dataset that might not be in Firestore
        if dataset_id.endswith('_processed'):
             raise FileNotFoundError(f"Processed dataset {dataset_id} not found. Please re-run preprocessing.")
        raise FileNotFoundError(f"Dataset {dataset_id} not found in Firestore")
    
    dataset_data = dataset_doc.to_dict()
    storage_path = dataset_data.get('storage_path')
    if not storage_path:
        raise ValueError(f"No storage path found for dataset {dataset_id}")
        
    file_obj = download_dataset_from_storage(storage_path)
    file_ext = os.path.splitext(storage_path)[1]
    df = load_dataset(file_obj, file_ext)
    active_datasets[dataset_id] = df
    print(f"Dataset {dataset_id} loaded successfully. Shape: {df.shape}")
    return df

# ============= AUTHENTICATION ENDPOINTS =============

@app.route('/api/auth/register', methods=['POST'])
def register_user():
    """Create user profile in Firestore after Firebase Auth registration"""
    try:
        data = request.json
        uid = data.get('uid')
        
        if not uid:
            return jsonify({'error': 'User ID required'}), 400
        
        user_profile = {
            'uid': uid,
            'name': data.get('name', ''),
            'email': data.get('email', ''),
            'auth_provider': data.get('auth_provider', 'email'),
            'role': 'user',
            'created_at': datetime.now().isoformat(),
            'last_login': datetime.now().isoformat(),
            'dataset_count': 0,
            'model_count': 0
        }
        
        db.collection('users').document(uid).set(user_profile)
        
        return jsonify({'message': 'User profile created', 'profile': user_profile}), 201
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/auth/profile', methods=['GET'])
@verify_token
def get_user_profile():
    """Get user profile"""
    try:
        uid = request.user['uid']
        user_ref = db.collection('users').document(uid)
        user_doc = user_ref.get()
        
        if not user_doc.exists:
            return jsonify({'error': 'User profile not found'}), 404
        
        # Update last login
        user_ref.update({'last_login': datetime.now().isoformat()})
        
        return jsonify(user_doc.to_dict()), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/auth/profile', methods=['PUT'])
@verify_token
def update_user_profile():
    """Update user profile"""
    try:
        uid = request.user['uid']
        data = request.json
        
        allowed_fields = ['name', 'coverUrl']
        update_data = {k: v for k, v in data.items() if k in allowed_fields}
        
        db.collection('users').document(uid).update(update_data)
        
        return jsonify({'message': 'Profile updated'}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/user/stats', methods=['GET'])
@verify_token
def get_user_stats():
    """Get aggregated user statistics, activity and achievements"""
    try:
        uid = request.user['uid']
        
        # Fetch all user data
        datasets_docs = db.collection('datasets').where('user_id', '==', uid).stream()
        models_docs = db.collection('models').where('user_id', '==', uid).stream()
        reports_docs = db.collection('reports').where('user_id', '==', uid).stream()
        
        datasets = [{'id': d.id, **d.to_dict()} for d in datasets_docs]
        models = [{'id': m.id, **m.to_dict()} for m in models_docs]
        reports = [{'id': r.id, **r.to_dict()} for r in reports_docs]
        
        # Calculate Counts
        stats = {
            'datasets': len(datasets),
            'models': len(models),
            'reports': len(reports),
            'accuracy': '0%'
        }
        
        # Calculate Average Accuracy/Score
        accuracies = []
        for m in models:
            metrics = m.get('metrics', {})
            # Prefer accuracy for classification, r2_score for regression
            score = metrics.get('accuracy') or metrics.get('r2_score') or 0
            accuracies.append(float(score))
        
        if accuracies:
            avg_acc = sum(accuracies) / len(accuracies)
            # Format as percentage
            stats['accuracy'] = f"{avg_acc * 100:.1f}%"
        
        # Compile Recent Activity
        activity = []
        
        for d in datasets:
            activity.append({
                'type': 'dataset',
                'action': 'Uploaded dataset',
                'name': d.get('filename', 'Unknown'),
                'time': d.get('uploaded_at'),
                'timestamp': datetime.fromisoformat(d.get('uploaded_at', datetime.min.isoformat())).timestamp()
            })
            
        for m in models:
            activity.append({
                'type': 'model',
                'action': 'Trained model',
                'name': m.get('algorithm', 'Unknown').replace('_', ' ').title(),
                'time': m.get('created_at'),
                'timestamp': datetime.fromisoformat(m.get('created_at', datetime.min.isoformat())).timestamp()
            })
            
        for r in reports:
            activity.append({
                'type': 'report',
                'action': 'Generated report',
                'name': r.get('dataset_name', 'Report'),
                'time': r.get('created_at'),
                'timestamp': datetime.fromisoformat(r.get('created_at', datetime.min.isoformat())).timestamp()
            })
            
        # Sort by timestamp desc and take top 10
        activity.sort(key=lambda x: x['timestamp'], reverse=True)
        recent_activity = activity[:10]
        
        # Process human readable time (simple version, frontend can do relative time)
        # We perform simple relative time here or send ISO string
        
        # Calculate Achievements
        achievements = [
            {
                'id': 'data_explorer',
                'label': 'Data Explorer', 
                'description': 'Uploaded first dataset', 
                'unlocked': stats['datasets'] > 0
            },
            {
                'id': 'ml_pioneer',
                'label': 'ML Pioneer', 
                'description': 'Trained first model', 
                'unlocked': stats['models'] > 0
            },
            {
                'id': 'insight_seeker',
                'label': 'Insight Seeker', 
                'description': 'Generated first report', 
                'unlocked': stats['reports'] > 0
            },
            {
                'id': 'power_user',
                'label': 'Power User', 
                'description': 'Trained 5+ models', 
                'unlocked': stats['models'] >= 5
            }
        ]
        
        return jsonify({
            'stats': stats,
            'recent_activity': recent_activity,
            'achievements': achievements
        }), 200
        
    except Exception as e:
        print(f"Error in get_user_stats: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500

# ============= DATASET ENDPOINTS =============

@app.route('/api/datasets/upload', methods=['POST'])
@verify_token
def upload_dataset():
    """Upload dataset to Firebase Storage"""
    try:
        if 'file' not in request.files:
            return jsonify({'error': 'No file provided'}), 400
        
        file = request.files['file']
        if file.filename == '':
            return jsonify({'error': 'No file selected'}), 400
        
        # Validate file extension
        allowed_extensions = ['.csv', '.xlsx', '.xls', '.json']
        file_ext = os.path.splitext(file.filename)[1].lower()
        if file_ext not in allowed_extensions:
            return jsonify({'error': f'Unsupported file format. Allowed: {allowed_extensions}'}), 400
        
        uid = request.user['uid']
        
        # Upload to Firebase Storage
        print(f"Uploading file: {file.filename} for user: {uid}")
        storage_path = upload_dataset_to_storage(file, uid, file.filename)
        print(f"File uploaded to: {storage_path}")
        
        # Load and validate dataset
        file.seek(0)
        print(f"Loading dataset with extension: {file_ext}")
        df = load_dataset(file, file_ext)
        print(f"Dataset loaded. Shape: {df.shape}")
        validate_dataset(df)
        
        dataset_info = get_dataset_info(df)
        
        # Convert numpy types to Python native types for Firestore
        def convert_to_native(obj):
            if isinstance(obj, dict):
                return {k: convert_to_native(v) for k, v in obj.items()}
            elif isinstance(obj, list):
                return [convert_to_native(item) for item in obj]
            elif hasattr(obj, 'item'):  # numpy types
                return obj.item()
            return obj
        
        # Store metadata in Firestore
        dataset_metadata = {
            'user_id': uid,
            'filename': file.filename,
            'storage_path': storage_path,
            'uploaded_at': datetime.now().isoformat(),
            'rows': int(dataset_info['rows']),
            'columns': int(dataset_info['columns']),
            'column_names': dataset_info['column_names'],
            'dtypes': convert_to_native(dataset_info['dtypes']),
            'file_size': int(dataset_info['memory_usage'])
        }
        
        print("Saving metadata to Firestore...")
        dataset_ref = db.collection('datasets').add(dataset_metadata)
        dataset_id = dataset_ref[1].id
        print(f"Dataset saved with ID: {dataset_id}")
        
        # Update user dataset count
        user_ref = db.collection('users').document(uid)
        user_ref.update({'dataset_count': firestore.Increment(1)})
        
        # Store in memory for quick access
        active_datasets[dataset_id] = df
        
        return jsonify({
            'message': 'Dataset uploaded successfully',
            'dataset_id': dataset_id,
            'info': convert_to_native(dataset_info)
        }), 201
    except Exception as e:
        print(f"ERROR in upload_dataset: {str(e)}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500

@app.route('/api/datasets/<dataset_id>', methods=['DELETE'])
@verify_token
def delete_dataset(dataset_id):
    """Delete a dataset"""
    try:
        uid = request.user['uid']
        
        # Check ownership
        dataset_ref = db.collection('datasets').document(dataset_id)
        dataset = dataset_ref.get()
        
        if not dataset.exists:
            return jsonify({'error': 'Dataset not found'}), 404
            
        if dataset.to_dict().get('user_id') != uid:
            return jsonify({'error': 'Unauthorized'}), 403
            
        cascade = request.args.get('cascade', 'false').lower() == 'true'

        # Delete from Firestore
        dataset_ref.delete()
        
        # Delete from memory if active
        if dataset_id in active_datasets:
            del active_datasets[dataset_id]

        if cascade:
            # Delete associated models
            models = db.collection('models').where('dataset_id', '==', dataset_id).stream()
            for m in models:
                m.reference.delete()
            
            # Delete associated reports
            reports = db.collection('reports').where('dataset_id', '==', dataset_id).stream()
            for r in reports:
                r.reference.delete()
            
        return jsonify({'message': 'Dataset deleted'}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/datasets/<dataset_id>/rename', methods=['PUT'])
@verify_token
def rename_dataset(dataset_id):
    """Rename a dataset"""
    try:
        uid = request.user['uid']
        data = request.json
        new_name = data.get('filename')
        
        if not new_name:
            return jsonify({'error': 'Filename is required'}), 400

        # Check ownership
        dataset_ref = db.collection('datasets').document(dataset_id)
        dataset = dataset_ref.get()
        
        if not dataset.exists:
            return jsonify({'error': 'Dataset not found'}), 404
            
        if dataset.to_dict().get('user_id') != uid:
            return jsonify({'error': 'Unauthorized'}), 403
            
        dataset_ref.update({'filename': new_name})
        
        return jsonify({'message': 'Dataset renamed'}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/datasets/<dataset_id>', methods=['GET'])
@verify_token
def get_dataset_info_endpoint(dataset_id):
    """Get dataset information"""
    try:
        # Check Firestore first
        dataset_doc = db.collection('datasets').document(dataset_id).get()
        
        if dataset_doc.exists:
            return jsonify(dataset_doc.to_dict()), 200
            
        # If not in Firestore, check if it's an active in-memory dataset (e.g. from preprocessing)
        if dataset_id in active_datasets:
            df = active_datasets[dataset_id]
            # Create a mock info object
            from datetime import datetime
            return jsonify({
                'id': dataset_id,
                'filename': dataset_id.replace('_', ' '),
                'rows': len(df),
                'columns': len(df.columns),
                'size_bytes': 0, # In-memory
                'created_at': datetime.now().isoformat(),
                'status': 'processed'
            }), 200
            
        return jsonify({'error': 'Dataset not found'}), 404
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/datasets/<dataset_id>/preview', methods=['GET'])
@verify_token
def preview_dataset(dataset_id):
    """Get dataset preview with pagination"""
    try:
        print(f"Preview requested for dataset: {dataset_id}")
        
        # Load dataset if not in memory
        try:
            df = get_active_dataset(dataset_id)
        except Exception as e:
            return jsonify({'error': str(e)}), 404
        
        # Pagination parameters
        page = int(request.args.get('page', 1))
        page_size = int(request.args.get('page_size', 50))
        
        # Calculate pagination
        total_rows = len(df)
        total_pages = (total_rows + page_size - 1) // page_size
        start_idx = (page - 1) * page_size
        end_idx = min(start_idx + page_size, total_rows)
        
        print(f"Pagination: page={page}, page_size={page_size}, total_rows={total_rows}")
        print(f"Returning rows {start_idx} to {end_idx}")
        
        # Get page data
        page_data = df.iloc[start_idx:end_idx]
        
        # Replace NaN and Infinity with None for valid JSON serialization
        page_data = page_data.astype(object)
        page_data = page_data.replace([np.inf, -np.inf], np.nan)
        page_data = page_data.replace({np.nan: None})
        
        preview_data = {
            'data': page_data.to_dict(orient='records'),
            'columns': df.columns.tolist(),
            'dtypes': df.dtypes.astype(str).to_dict(),
            'shape': df.shape,
            'pagination': {
                'page': page,
                'page_size': page_size,
                'total_rows': total_rows,
                'total_pages': total_pages,
                'has_next': page < total_pages,
                'has_prev': page > 1
            }
        }
        
        print(f"Returning {len(preview_data['data'])} rows in response")
        return jsonify(preview_data), 200
    except Exception as e:
        print(f"ERROR in preview_dataset: {str(e)}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500

@app.route('/api/datasets', methods=['GET'])
@verify_token
def list_user_datasets():
    """List all datasets for user"""
    try:
        uid = request.user['uid']
        datasets_ref = db.collection('datasets').where('user_id', '==', uid)
        datasets = [{'id': doc.id, **doc.to_dict()} for doc in datasets_ref.stream()]
        
        return jsonify({'datasets': datasets}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# ============= PREPROCESSING ENDPOINTS =============

@app.route('/api/preprocessing/suggestions', methods=['POST'])
@verify_token
def get_preprocessing_suggestions_endpoint():
    """Get preprocessing suggestions for dataset"""
    try:
        data = request.json
        dataset_id = data.get('dataset_id')
        
        if dataset_id not in active_datasets:
            return jsonify({'error': 'Dataset not loaded'}), 404
        
        df = active_datasets[dataset_id]
        suggestions = get_preprocessing_suggestions(df)
        
        return jsonify({'suggestions': suggestions}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/preprocessing/auto', methods=['POST'])
@verify_token
def auto_preprocess():
    """Apply automated preprocessing pipeline"""
    try:
        data = request.json
        dataset_id = data.get('dataset_id')
        target_column = data.get('target_column')
        
        print(f"Auto preprocessing for dataset: {dataset_id}, target: {target_column}")
        
        if dataset_id not in active_datasets:
            print(f"Dataset {dataset_id} not in active_datasets. Available: {list(active_datasets.keys())}")
            return jsonify({'error': 'Dataset not loaded'}), 404
        
        df = active_datasets[dataset_id]
        print(f"Dataset shape: {df.shape}")
        df_processed, summary = auto_preprocess_pipeline(df, target_column)
        
        # Store processed version
        processed_id = f"{dataset_id}_processed_{int(datetime.now().timestamp())}"
        active_datasets[processed_id] = df_processed
        
        # Save to Storage and Firestore for persistence
        csv_buffer = io.StringIO()
        df_processed.to_csv(csv_buffer, index=False)
        storage_path = upload_dataset_to_storage(
            io.BytesIO(csv_buffer.getvalue().encode()), 
            request.user['uid'], 
            f"{processed_id}.csv"
        )
        
        # Get parent dataset info
        parent_doc = db.collection('datasets').document(dataset_id).get()
        parent_data = parent_doc.to_dict() if parent_doc.exists else {}
        
        # Save metadata
        db.collection('datasets').document(processed_id).set({
            'id': processed_id,
            'user_id': request.user['uid'],
            'filename': f"{parent_data.get('filename', 'dataset')}_auto_processed",
            'storage_path': storage_path,
            'rows': len(df_processed),
            'columns': len(df_processed.columns),
            'created_at': datetime.now().isoformat(),
            'status': 'processed',
            'parent_dataset_id': dataset_id,
            'preprocessing_summary': summary
        })
        
        return jsonify({
            'message': 'Preprocessing completed',
            'processed_dataset_id': processed_id,
            'summary': summary
        }), 200
    except Exception as e:
        print(f"ERROR in auto_preprocess: {str(e)}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500

@app.route('/api/preprocessing/manual', methods=['POST'])
@verify_token
def manual_preprocess():
    """Apply manual preprocessing pipeline"""
    try:
        data = request.json
        dataset_id = data.get('dataset_id')
        config = data.get('config', {})
        
        if dataset_id not in active_datasets:
            return jsonify({'error': 'Dataset not loaded'}), 404
        
        df = active_datasets[dataset_id]
        df_processed, summary = manual_preprocess_pipeline(df, config)
        
        processed_id = f"{dataset_id}_processed_{int(datetime.now().timestamp())}"
        active_datasets[processed_id] = df_processed
        
        # Save to Storage and Firestore for persistence
        csv_buffer = io.StringIO()
        df_processed.to_csv(csv_buffer, index=False)
        storage_path = upload_dataset_to_storage(
            io.BytesIO(csv_buffer.getvalue().encode()), 
            request.user['uid'], 
            f"{processed_id}.csv"
        )
        
        # Get parent dataset info
        parent_doc = db.collection('datasets').document(dataset_id).get()
        parent_data = parent_doc.to_dict() if parent_doc.exists else {}
        
        # Save metadata
        db.collection('datasets').document(processed_id).set({
            'id': processed_id,
            'user_id': request.user['uid'],
            'filename': f"{parent_data.get('filename', 'dataset')}_manual_processed",
            'storage_path': storage_path,
            'rows': len(df_processed),
            'columns': len(df_processed.columns),
            'created_at': datetime.now().isoformat(),
            'status': 'processed',
            'parent_dataset_id': dataset_id,
            'preprocessing_config': config,
            'preprocessing_summary': summary
        })
        
        return jsonify({
            'message': 'Preprocessing completed',
            'processed_dataset_id': processed_id,
            'summary': summary
        }), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# ============= EDA ENDPOINTS =============

@app.route('/api/eda/statistics', methods=['POST'])
@verify_token
def get_statistics():
    """Get descriptive statistics"""
    try:
        data = request.json
        dataset_id = data.get('dataset_id')
        
        try:
            df = get_active_dataset(dataset_id)
        except Exception as e:
            return jsonify({'error': str(e)}), 404
            
        stats = calculate_descriptive_stats(df)
        
        return jsonify({'statistics': stats}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/eda/profile', methods=['POST'])
@verify_token
def get_data_profile():
    """Get comprehensive data profile"""
    try:
        data = request.json
        dataset_id = data.get('dataset_id')
        
        try:
            df = get_active_dataset(dataset_id)
        except Exception as e:
            return jsonify({'error': str(e)}), 404

        profile = generate_data_profile(df)
        
        return jsonify(profile), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/eda/correlation', methods=['POST'])
@verify_token
def get_correlation():
    """Get correlation matrix"""
    try:
        data = request.json
        dataset_id = data.get('dataset_id')
        method = data.get('method', 'pearson')
        
        try:
            df = get_active_dataset(dataset_id)
        except Exception as e:
            return jsonify({'error': str(e)}), 404

        correlation = calculate_correlation_matrix(df, method)
        
        return jsonify({'correlation': correlation}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# ============= ML ENDPOINTS =============

@app.route('/api/ml/train', methods=['POST'])
@verify_token
def train_ml_model():
    """Train machine learning model"""
    try:
        from firebase_admin import firestore
        
        data = request.json
        dataset_id = data.get('dataset_id')
        target_column = data.get('target_column')
        algorithm = data.get('algorithm', 'auto')
        test_size = data.get('test_size', 0.2)
        
        if dataset_id not in active_datasets:
            return jsonify({'error': 'Dataset not loaded'}), 404
        
        df = active_datasets[dataset_id]
        
        training_result = train_model(df, target_column, algorithm, test_size)
        
        # Generate model report
        model_report = generate_model_report(
            training_result['model'],
            training_result['X_train'],
            training_result['X_test'],
            training_result['y_train'],
            training_result['y_test'],
            training_result['problem_type'],
            training_result['feature_names'],
            training_result['algorithm']
        )
        
        # Store model
        model_id = f"{dataset_id}_{algorithm}_{int(datetime.now().timestamp())}"
        active_models[model_id] = {
            'model': training_result['model'],
            'feature_names': training_result['feature_names'],
            'problem_type': training_result['problem_type'],
            'algorithm': training_result['algorithm']
        }
        
        # Serialize and save model to Storage
        buffer = io.BytesIO()
        pickle.dump(training_result['model'], buffer)
        storage_path = upload_model_to_storage(buffer.getvalue(), request.user['uid'], model_id)
        
        # Get preprocessing info from dataset if it was processed
        dataset_doc = db.collection('datasets').document(dataset_id).get()
        prep_config = None
        if dataset_doc.exists:
            dataset_data = dataset_doc.to_dict()
            prep_config = dataset_data.get('preprocessing_config')
            
        # Save model metadata to Firestore
        model_metadata = {
            'user_id': request.user['uid'],
            'dataset_id': dataset_id,
            'model_id': model_id,
            'storage_path': storage_path,
            'algorithm': training_result['algorithm'],
            'problem_type': training_result['problem_type'],
            'metrics': model_report['test_metrics'],
            'feature_names': training_result['feature_names'],
            'target_column': target_column,
            'preprocessing_config': prep_config,
            'created_at': datetime.now().isoformat()
        }
        
        db.collection('models').document(model_id).set(model_metadata)
        
        # Update user model count
        user_ref = db.collection('users').document(request.user['uid'])
        user_ref.update({'model_count': firestore.Increment(1)})
        
        return jsonify({
            'message': 'Model trained successfully',
            'model_id': model_id,
            'report': model_report
        }), 201
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/ml/automl', methods=['POST'])
@verify_token
def automl_train_endpoint():
    """AutoML: Train multiple models and select best"""
    try:
        from firebase_admin import firestore
        
        data = request.json
        dataset_id = data.get('dataset_id')
        target_column = data.get('target_column')
        test_size = data.get('test_size', 0.2)
        
        if dataset_id not in active_datasets:
            return jsonify({'error': 'Dataset not loaded'}), 404
        
        df = active_datasets[dataset_id]
        
        automl_result = automl_train(df, target_column, test_size)
        
        # Store best model
        model_id = f"{dataset_id}_automl_{int(datetime.now().timestamp())}"
        active_models[model_id] = {
            'model': automl_result['best_model'],
            'feature_names': automl_result['feature_names'],
            'problem_type': automl_result['problem_type'],
            'algorithm': automl_result['best_algorithm']
        }
        
        # Serialize and save model to Storage
        buffer = io.BytesIO()
        pickle.dump(automl_result['best_model'], buffer)
        storage_path = upload_model_to_storage(buffer.getvalue(), request.user['uid'], model_id)
        
        # Get preprocessing info from dataset if it was processed
        dataset_doc = db.collection('datasets').document(dataset_id).get()
        prep_config = None
        if dataset_doc.exists:
            dataset_data = dataset_doc.to_dict()
            prep_config = dataset_data.get('preprocessing_config')

        # Save to Firestore
        model_metadata = {
            'user_id': request.user['uid'],
            'dataset_id': dataset_id,
            'model_id': model_id,
            'storage_path': storage_path,
            'algorithm': automl_result['best_algorithm'],
            'problem_type': automl_result['problem_type'],
            'model_id': model_id,
            'storage_path': storage_path,
            'algorithm': automl_result['best_algorithm'],
            'problem_type': automl_result['problem_type'],
            'metrics': automl_result['best_metrics'],
            'feature_names': automl_result['feature_names'],
            'target_column': target_column,
            'preprocessing_config': prep_config,
            'all_results': automl_result['all_results'],
            'created_at': datetime.now().isoformat()
        }
        
        db.collection('models').document(model_id).set(model_metadata)
        
        user_ref = db.collection('users').document(request.user['uid'])
        user_ref.update({'model_count': firestore.Increment(1)})
        
        return jsonify({
            'message': 'AutoML completed',
            'model_id': model_id,
            'best_algorithm': automl_result['best_algorithm'],
            'best_metrics': automl_result['best_metrics'],
            'all_results': automl_result['all_results']
        }), 201
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/ml/predict', methods=['POST'])
@verify_token
def make_prediction():
    """Make predictions using trained model"""
    try:
        data = request.json
        model_id = data.get('model_id')
        input_data = data.get('input_data')
        
        if model_id not in active_models:
            print(f"Model {model_id} not in memory, loading from Storage...")
            model_doc = db.collection('models').document(model_id).get()
            if not model_doc.exists:
                return jsonify({'error': 'Model not found'}), 404
            
            model_data = model_doc.to_dict()
            storage_path = model_data.get('storage_path')
            
            if not storage_path:
                return jsonify({'error': 'Model storage path not found. Please re-train the model.'}), 404
            
            # Download and load model
            model_bytes = download_model_from_storage(storage_path)
            model = pickle.load(model_bytes)
            
            # Store in memory
            active_models[model_id] = {
                'model': model,
                'feature_names': model_data['feature_names'],
                'problem_type': model_data['problem_type'],
                'algorithm': model_data['algorithm']
            }
            print(f"Model {model_id} loaded into memory")
        
        model_info = active_models[model_id]
        model = model_info['model']
        feature_names = model_info['feature_names']
        
        # Prepare input and make prediction
        prepared_input, input_type = prepare_prediction_input(input_data, feature_names)
        
        if input_type == 'single':
            result = predict_single(model, prepared_input, feature_names)
        else:
            result = predict_batch(model, input_data, feature_names)
        
        return jsonify({'prediction': result}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/models', methods=['GET'])
@verify_token
def list_user_models():
    """List all models for user"""
    try:
        uid = request.user['uid']
        models_ref = db.collection('models').where(filter=firestore.FieldFilter('user_id', '==', uid))
        models = [{'id': doc.id, **doc.to_dict()} for doc in models_ref.stream()]
        
        return jsonify({'models': models}), 200
    except Exception as e:
        print(f"ERROR in list_user_models: {str(e)}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500

@app.route('/api/models/<model_id>', methods=['GET'])
@verify_token
def get_model_details(model_id):
    """Get model details"""
    try:
        model_doc = db.collection('models').document(model_id).get()
        
        if not model_doc.exists:
            return jsonify({'error': 'Model not found'}), 404
        
        return jsonify(model_doc.to_dict()), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/models/<model_id>/download', methods=['GET'])
@verify_token
def download_model(model_id):
    """Download model as pickle file"""
    try:
        if model_id not in active_models:
            print(f"Model {model_id} not in memory for download, loading from Storage...")
            model_doc = db.collection('models').document(model_id).get()
            if not model_doc.exists:
                return jsonify({'error': 'Model not found'}), 404
                
            model_data = model_doc.to_dict()
            storage_path = model_data.get('storage_path')
            
            if not storage_path:
                return jsonify({'error': 'Model storage path not found'}), 404
                
            model_bytes = download_model_from_storage(storage_path)
            model = pickle.load(model_bytes)
            
            active_models[model_id] = {
                'model': model,
                'feature_names': model_data['feature_names'],
                'problem_type': model_data['problem_type'],
                'algorithm': model_data['algorithm']
            }
        
        model_info = active_models[model_id]
        model = model_info['model']
        
        # Serialize model
        buffer = io.BytesIO()
        pickle.dump(model, buffer)
        buffer.seek(0)
        
        return send_file(
            buffer,
            as_attachment=True,
            download_name=f"{model_id}.pkl",
            mimetype='application/octet-stream'
        )
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/models/<model_id>', methods=['DELETE'])
@verify_token
def delete_model(model_id):
    """Delete a model"""
    try:
        # Delete from Firestore
        db.collection('models').document(model_id).delete()
        
        # Remove from memory if active
        if model_id in active_models:
            del active_models[model_id]
            
        # Decrement user model count
        user_ref = db.collection('users').document(request.user['uid'])
        user_ref.update({'model_count': firestore.Increment(-1)})
        
        return jsonify({'message': 'Model deleted successfully'}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# ============= DASHBOARD ENDPOINTS =============

@app.route('/api/dashboard/summary', methods=['POST'])
@verify_token
def get_dashboard_summary():
    """Get dashboard summary"""
    try:
        data = request.json
        dataset_id = data.get('dataset_id')
        
        if dataset_id not in active_datasets:
            return jsonify({'error': 'Dataset not loaded'}), 404
        
        df = active_datasets[dataset_id]
        summary = generate_dashboard_summary(df)
        
        return jsonify(summary), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/dashboard/chart', methods=['POST'])
@verify_token
def get_chart_data():
    """Get chart data"""
    try:
        data = request.json
        dataset_id = data.get('dataset_id')
        chart_type = data.get('chart_type')
        config = data.get('config', {})
        
        if dataset_id not in active_datasets:
            return jsonify({'error': 'Dataset not loaded'}), 404
        
        df = active_datasets[dataset_id]
        column = config.get('column')
        
        if not column or column not in df.columns:
            return jsonify({'error': f'Invalid column: {column}'}), 400
        
        # Get value counts for column
        value_counts = df[column].value_counts().head(20)
        chart_data = {
            'type': chart_type,
            'column': column,
            'data': [
                {'label': str(label), 'value': int(count)} 
                for label, count in value_counts.items()
            ]
        }
        
        # For numeric columns, also include histogram data
        if df[column].dtype in ['int64', 'float64']:
            import numpy as np
            hist, edges = np.histogram(df[column].dropna(), bins=20)
            chart_data['histogram'] = {
                'bins': [float(e) for e in edges[:-1]],
                'counts': [int(c) for c in hist]
            }
        
        return jsonify(chart_data), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# ============= NLQ ENDPOINTS =============

@app.route('/api/nlq/query', methods=['POST'])
@verify_token
def natural_language_query():
    """Process natural language query"""
    try:
        data = request.json
        dataset_id = data.get('dataset_id')
        query = data.get('query')
        
        if dataset_id not in active_datasets:
            return jsonify({'error': 'Dataset not loaded'}), 404
        
        df = active_datasets[dataset_id]
        result = process_nlq(df, query)
        
        return jsonify(result), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# ============= REPORT ENDPOINTS =============

@app.route('/api/reports/generate', methods=['POST'])
@verify_token
def generate_report():
    """Generate analytical report"""
    try:
        data = request.json
        dataset_id = data.get('dataset_id')
        dataset_name = data.get('dataset_name', 'Dataset')
        include_model = data.get('include_model', False)
        model_id = data.get('model_id')
        
        print(f"Generating report for dataset: {dataset_id}, include_model: {include_model}")
        
        # Load dataset if not in memory
        if dataset_id not in active_datasets:
            print(f"Dataset not in memory, loading from storage...")
            dataset_doc = db.collection('datasets').document(dataset_id).get()
            if not dataset_doc.exists:
                return jsonify({'error': 'Dataset not found'}), 404
            
            storage_path = dataset_doc.to_dict()['storage_path']
            file_obj = download_dataset_from_storage(storage_path)
            file_ext = os.path.splitext(storage_path)[1]
            df = load_dataset(file_obj, file_ext)
            active_datasets[dataset_id] = df
            print(f"Dataset loaded from storage. Shape: {df.shape}")
        else:
            df = active_datasets[dataset_id]
            print(f"Dataset already in memory. Shape: {df.shape}")
        
        # Get statistics and correlation
        stats = calculate_descriptive_stats(df)
        print("Statistics calculated")
        correlation = calculate_correlation_matrix(df)
        print("Correlation calculated")
        
        # Get model report if requested
        model_report = None
        if include_model and model_id:
            print(f"Loading model: {model_id}")
            model_doc = db.collection('models').document(model_id).get()
            if model_doc.exists:
                model_report = model_doc.to_dict()
                print(f"Model loaded: {model_report.get('algorithm')}")
            else:
                print(f"Model {model_id} not found in Firestore")
        
        # Generate report
        report_data = generate_full_report(
            df, dataset_name, 
            preprocessing_summary=None,
            stats=stats,
            correlation_data=correlation,
            model_report=model_report
        )
        
        # Save report metadata to Firestore
        try:
            report_meta = {
                'user_id': request.user['uid'],
                'dataset_id': dataset_id,
                'dataset_name': dataset_name,
                'model_id': model_id,
                'created_at': datetime.now().isoformat(),
                'report_version': '1.0'
            }
            db.collection('reports').add(report_meta)
            print("Report metadata saved to Firestore")
        except Exception as e:
            print(f"Error saving report to Firestore: {str(e)}")
        
        print("Report generated successfully")
        return jsonify(report_data), 200
    except Exception as e:
        print(f"ERROR in generate_report: {str(e)}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500

@app.route('/api/reports/export', methods=['POST'])
@verify_token
def export_report():
    """Export report as text"""
    try:
        data = request.json
        report_data = data.get('report_data')
        
        report_text = generate_report_text(report_data)
        
        return jsonify({'report_text': report_text}), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# ============= HEALTH CHECK =============

@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'timestamp': datetime.now().isoformat(),
        'active_datasets': len(active_datasets),
        'active_models': len(active_models)
    }), 200

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
