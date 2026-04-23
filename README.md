# AI-Powered Data Analytics Platform

A complete, production-ready web-based platform for data analytics and machine learning.

## Features

### Backend (Flask + Firebase)
- **Authentication**: Email/Password + Google OAuth
- **Data Ingestion**: CSV, Excel, JSON upload to Firebase Storage
- **Preprocessing**: Automated and manual pipelines
- **EDA**: Comprehensive statistics and correlation analysis
- **ML Training**: Linear/Logistic Regression, Decision Trees, Random Forest, AutoML
- **Predictions**: Single and batch predictions
- **Dashboards**: Real-time chart data generation
- **Natural Language Queries**: Rule-based query processing
- **Reports**: Automated analytical report generation

### Frontend (React + Vite + Tailwind)
- **Authentication UI**: Login/Signup with Google OAuth
- **Dataset Management**: Upload and view datasets
- **Interactive Analysis**: EDA, preprocessing, model training
- **Responsive Design**: Mobile-friendly interface

## Tech Stack

### Backend
- Python 3.10+
- Flask + Flask-CORS
- Firebase Admin SDK (Auth, Storage, Firestore)
- Pandas, NumPy, Scikit-learn

### Frontend
- React 18
- Vite
- Tailwind CSS
- Firebase Web SDK
- Axios
- Chart.js

## Setup Instructions

### Backend Setup

1. Install Python dependencies:
```bash
cd backend
pip install -r requirements.txt
```

2. Configure Firebase:
   - Create a Firebase project
   - Download service account key
   - Copy `.env.example` to `.env`
   - Update Firebase credentials in `.env`

3. Run the Flask server:
```bash
python app.py
```

Server will run on `http://localhost:5000`

### Frontend Setup

1. Install Node.js dependencies:
```bash
cd frontend
npm install
```

2. Configure Firebase:
   - Copy `.env.example` to `.env`
   - Add your Firebase web app configuration

3. Run the development server:
```bash
npm run dev
```

Frontend will run on `http://localhost:3000`

## Project Structure

```
backend/
├── app.py                 # Main Flask application
├── firebase_config.py     # Firebase initialization
├── auth/                  # Authentication & token verification
├── ingestion/             # Data loading from Firebase Storage
├── preprocessing/         # Data cleaning & transformation
├── eda/                   # Exploratory data analysis
├── ml/                    # ML training, evaluation, prediction
├── dashboards/            # Chart data generation
├── nlq/                   # Natural language queries
└── reports/               # Report generation

frontend/
├── src/
│   ├── components/        # Reusable React components
│   ├── pages/            # Page components
│   ├── services/         # API & Firebase services
│   ├── hooks/            # Custom React hooks
│   └── App.jsx           # Main application
├── index.html
├── vite.config.js
└── tailwind.config.js
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Create user profile
- `GET /api/auth/profile` - Get user profile
- `PUT /api/auth/profile` - Update user profile

### Datasets
- `POST /api/datasets/upload` - Upload dataset
- `GET /api/datasets/<id>` - Get dataset info
- `GET /api/datasets/<id>/preview` - Preview dataset
- `GET /api/datasets` - List user datasets

### Preprocessing
- `POST /api/preprocessing/suggestions` - Get suggestions
- `POST /api/preprocessing/auto` - Auto preprocess
- `POST /api/preprocessing/manual` - Manual preprocess

### EDA
- `POST /api/eda/statistics` - Get statistics
- `POST /api/eda/profile` - Get data profile
- `POST /api/eda/correlation` - Get correlation matrix

### ML
- `POST /api/ml/train` - Train model
- `POST /api/ml/automl` - AutoML training
- `POST /api/ml/predict` - Make predictions

### Dashboard
- `POST /api/dashboard/summary` - Get dashboard summary
- `POST /api/dashboard/chart` - Get chart data

### NLQ
- `POST /api/nlq/query` - Process natural language query

### Reports
- `POST /api/reports/generate` - Generate report
- `POST /api/reports/export` - Export report

## Supported ML Algorithms

- Linear Regression
- Logistic Regression
- Decision Tree (Classification & Regression)
- Random Forest (Classification & Regression)
- AutoML (Trains multiple models and selects best)

## Supported File Formats

- CSV (.csv)
- Excel (.xlsx, .xls)
- JSON (.json)

## Dataset Size Limit

- Maximum 100,000 rows
- Maximum file size: 50MB

## License

MIT License
