from firebase_config import bucket
import io
import tempfile
import os

def download_dataset_from_storage(file_path):
    """Download dataset from Firebase Storage and return file-like object"""
    try:
        blob = bucket.blob(file_path)
        
        if not blob.exists():
            raise FileNotFoundError(f"File {file_path} not found in storage")
        
        # Download to memory
        file_bytes = io.BytesIO()
        blob.download_to_file(file_bytes)
        file_bytes.seek(0)
        
        return file_bytes
    except Exception as e:
        raise Exception(f"Error downloading from Firebase Storage: {str(e)}")

def upload_dataset_to_storage(file, user_id, filename):
    """Upload dataset to Firebase Storage and return storage path"""
    try:
        # Create unique path for user's dataset
        storage_path = f"datasets/{user_id}/{filename}"
        blob = bucket.blob(storage_path)
        
        # Read file content into memory
        file.seek(0)
        file_content = file.read()
        file.seek(0)  # Reset for later use
        
        # Upload file content
        blob.upload_from_string(file_content)
        
        return storage_path
    except Exception as e:
        raise Exception(f"Error uploading to Firebase Storage: {str(e)}")

def delete_dataset_from_storage(file_path):
    """Delete dataset from Firebase Storage"""
    try:
        blob = bucket.blob(file_path)
        blob.delete()
        return True
    except Exception as e:
        raise Exception(f"Error deleting from Firebase Storage: {str(e)}")

def get_dataset_url(file_path):
    """Get signed URL for dataset download"""
    try:
        blob = bucket.blob(file_path)
        # Generate signed URL valid for 1 hour
        url = blob.generate_signed_url(expiration=3600)
        return url
    except Exception as e:
        raise Exception(f"Error generating signed URL: {str(e)}")

def upload_model_to_storage(model_data, user_id, model_name):
    """Upload serialized model to Firebase Storage"""
    try:
        storage_path = f"models/{user_id}/{model_name}.pkl"
        blob = bucket.blob(storage_path)
        blob.upload_from_string(model_data, content_type='application/octet-stream')
        return storage_path
    except Exception as e:
        raise Exception(f"Error uploading model to Firebase Storage: {str(e)}")

def download_model_from_storage(file_path):
    """Download model from Firebase Storage"""
    return download_dataset_from_storage(file_path)
