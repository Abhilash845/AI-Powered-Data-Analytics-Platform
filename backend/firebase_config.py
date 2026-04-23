import firebase_admin
from firebase_admin import credentials, auth, firestore, storage
import os
from dotenv import load_dotenv

load_dotenv()

# Initialize Firebase Admin SDK
def initialize_firebase():
    """Initialize Firebase Admin SDK with service account credentials"""
    if not firebase_admin._apps:
        # Use service account key file or default credentials
        cred_path = os.getenv('FIREBASE_SERVICE_ACCOUNT_KEY')
        
        if cred_path and os.path.exists(cred_path):
            cred = credentials.Certificate(cred_path)
        else:
            # Use default credentials for development
            cred = credentials.ApplicationDefault()
        
        firebase_admin.initialize_app(cred, {
            'storageBucket': os.getenv('FIREBASE_STORAGE_BUCKET')
        })
    
    return {
        'auth': auth,
        'db': firestore.client(),
        'storage': storage.bucket()
    }

# Initialize on module import
firebase_services = initialize_firebase()
db = firebase_services['db']
bucket = firebase_services['storage']
