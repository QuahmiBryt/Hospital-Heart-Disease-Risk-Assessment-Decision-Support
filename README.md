# CardioRisk AI – Hospital Heart Disease Risk Assessment System

An intelligent clinical decision-support and risk-prediction web application built on a realistic synthetic hospital patient cohort (\(N = 2,500\)).

---

## 🌟 Key Capabilities & Architectural Highlights

1. **Realistic Synthetic Hospital Cohort (\(N = 2,500\))**:
   - Generates 27 clinical parameters spanning Demographics, Medical History, Clinical Vitals, and Diagnostic Lab Investigations.
   - Accurately models physiological interactions and realistic variance (older age predisposition, elevated troponin, ST depression, fluoroscopy vessels, blood pressure, cholesterol).
   - Incorporates realistic clinical noise, overlapping cases, and controlled missingness for preprocessing exercises.

2. **6 Supervised Machine Learning Classifiers**:
   - Trained and compared:
     - **Logistic Regression** (Accuracy: 87.8%, Recall: 82.4%, Specificity: 91.5%, ROC-AUC: 0.949)
     - **Decision Tree Classifier** (Accuracy: 78.2%, Recall: 71.7%, Specificity: 82.7%, ROC-AUC: 0.829)
     - **Random Forest Classifier** (Accuracy: 84.6%, Recall: 77.6%, Specificity: 89.5%, ROC-AUC: 0.924)
     - **Support Vector Machine (SVM)** (Accuracy: 86.8%, Recall: 81.0%, Specificity: 90.9%, ROC-AUC: 0.941)
     - **K-Nearest Neighbors (KNN)** (Accuracy: 81.8%, Recall: 66.8%, Specificity: 92.2%, ROC-AUC: 0.907)
     - **Gradient Boosting Classifier** (Accuracy: 86.6%, Recall: 81.5%, Specificity: 90.2%, ROC-AUC: 0.941)
   - **Clinical Model Selection Rationale**: Logistic Regression was selected because it achieved the highest sensitivity/recall (\(82.4\%\)) and highest ROC-AUC (\(0.949\)). In medical screening, prioritizing recall minimizes hazardous false negatives.

3. **Leakage-Free Preprocessing Pipelines**:
   - Median imputation and standard scaling for numerical features; most-frequent imputation for categoricals.
   - Transformers fit solely on training data (\(80\%\) Train, \(20\%\) Stratified Test).

4. **Production FastAPI Backend & SQLite Audit Trail**:
   - REST endpoints for prediction, dashboard metrics, paginated dataset browsing, CSV downloads, and performance telemetry.
   - Automatic persistence of assessments and identified clinical drivers in SQLite (`predictions_history.db`).

5. **Hospital Information System React UI**:
   - Medical blue and subtle teal design system with Tailwind CSS and Lucide icons.
   - Features:
     - **Dashboard**: Live cohort prevalence, metrics, and EDA charts.
     - **Patient Assessment**: 26 validated clinical fields, instant probability gauge, and primary risk driver identification.
     - **Prediction History**: Auditable historical log of previous evaluations.
     - **Dataset Explorer**: Searchable, filterable, paginated table of all 2,500 records with full CSV download.
     - **Model Evaluation**: 6-model comparison table, ROC curves, and confusion matrix data.

---

## 🚀 How to Run the System Locally

### Step 1: Run Backend API & Web Server
```powershell
uvicorn backend.main:app --host 127.0.0.1 --port 8000
```
- The backend serves the REST API at `http://127.0.0.1:8000/api/`
- The built React frontend application is automatically served at `http://127.0.0.1:8000/`

### Step 2: (Optional) Run Vite Dev Server for Frontend Development
```powershell
cd frontend
npm run dev
```
Accessible at `http://localhost:5173/` (pre-configured with Vite proxy to `http://localhost:8000`).

---

## 📊 Summary of Model Evaluation Metrics (20% Stratified Test Set)

| Classifier | Accuracy | Precision | Recall (Sensitivity) | Specificity | F1-Score | ROC-AUC |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Logistic Regression (Selected)** | **87.8%** | **87.1%** | **82.4%** | **91.5%** | **84.7%** | **0.949** |
| Support Vector Machine (SVM) | 86.8% | 86.0% | 81.0% | 90.9% | 83.4% | 0.941 |
| Gradient Boosting | 86.6% | 85.2% | 81.5% | 90.2% | 83.3% | 0.941 |
| Random Forest | 84.6% | 83.7% | 77.6% | 89.5% | 80.5% | 0.924 |
| K-Nearest Neighbors | 81.8% | 85.6% | 66.8% | 92.2% | 75.1% | 0.907 |
| Decision Tree | 78.2% | 74.2% | 71.7% | 82.7% | 73.0% | 0.829 |

---

## ⚕️ Clinical Disclaimer
This application is an educational machine learning prototype built with synthetic hospital data. It is not a clinically validated diagnostic tool and must not be used to diagnose, treat, or make medical decisions.
