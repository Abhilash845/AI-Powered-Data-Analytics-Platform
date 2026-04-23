import pandas as pd
import json
from io import BytesIO

def load_csv(file_obj):
    """Load CSV file into pandas DataFrame"""
    try:
        df = pd.read_csv(file_obj)
        return df
    except Exception as e:
        raise ValueError(f"Error loading CSV: {str(e)}")

def load_excel(file_obj):
    """Load Excel file into pandas DataFrame"""
    try:
        df = pd.read_excel(file_obj, engine='openpyxl')
        return df
    except Exception as e:
        raise ValueError(f"Error loading Excel: {str(e)}")

def load_json(file_obj):
    """Load JSON file into pandas DataFrame"""
    try:
        # Try to read as JSON lines first
        try:
            df = pd.read_json(file_obj, lines=True)
        except:
            file_obj.seek(0)
            df = pd.read_json(file_obj)
        return df
    except Exception as e:
        raise ValueError(f"Error loading JSON: {str(e)}")

def load_dataset(file_obj, file_extension):
    """Load dataset based on file extension"""
    loaders = {
        '.csv': load_csv,
        '.xlsx': load_excel,
        '.xls': load_excel,
        '.json': load_json
    }
    
    loader = loaders.get(file_extension.lower())
    if not loader:
        raise ValueError(f"Unsupported file format: {file_extension}")
    
    return loader(file_obj)

def validate_dataset(df, max_rows=100000):
    """Validate dataset size and structure"""
    if df.empty:
        raise ValueError("Dataset is empty")
    
    if len(df) > max_rows:
        raise ValueError(f"Dataset too large. Maximum {max_rows} rows allowed")
    
    return True

def get_dataset_info(df):
    """Get basic information about the dataset"""
    return {
        'rows': len(df),
        'columns': len(df.columns),
        'column_names': df.columns.tolist(),
        'dtypes': df.dtypes.astype(str).to_dict(),
        'memory_usage': df.memory_usage(deep=True).sum(),
        'missing_values': df.isnull().sum().to_dict()
    }
