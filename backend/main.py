"""
FastAPI Backend Server for CardioRisk AI
Provides REST endpoints:
- POST /api/predict: Predict heart disease risk with calibrated probability, risk category, and clinical explanation
- GET  /api/dashboard: Overall metrics, prevalence, model summary, charts
- GET  /api/dataset: Search, filter, preview dataset records, statistics
- GET  /api/dataset/download: Download CSV
- GET  /api/model-performance: 6-model comparison, metrics, ROC & CM data
- GET  /api/prediction-history: SQLite saved history of patient assessments
"""

import os
import sqlite3
import json
from datetime import datetime
from typing import Optional, List
import joblib
import pandas as pd
import numpy as np
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

# Initialize FastAPI App
app = FastAPI(
    title="CardioRisk AI API",
    description="Hospital Heart Disease Risk Assessment System Backend",
    version="1.0.0"
)

# Enable CORS for React frontend (Vite default 5173 / localhost)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount static folder for chart images
if os.path.exists("static"):
    app.mount("/static", StaticFiles(directory="static"), name="static")

# Database setup
DB_FILE = "predictions_history.db"

def init_db():
    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS patient_predictions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            patient_id TEXT,
            assessment_date TEXT,
            age INTEGER,
            gender TEXT,
            systolic_bp INTEGER,
            cholesterol REAL,
            chest_pain_type TEXT,
            predicted_class INTEGER,
            estimated_probability REAL,
            risk_category TEXT,
            primary_drivers TEXT
        )
    """)
    conn.commit()
    conn.close()

init_db()

# Load trained model pipeline and metadata
MODEL_PATH = "models/best_heart_disease_model.joblib"
METRICS_PATH = "models/model_metrics.json"
DATASET_PATH = "hospital_heart_disease_dataset.csv"

model_pipeline = joblib.load(MODEL_PATH)
with open(METRICS_PATH, "r") as f:
    model_metadata = json.load(f)

df_dataset = pd.read_csv(DATASET_PATH)

# Input Pydantic Model with validation
class PatientAssessmentInput(BaseModel):
    patient_id: Optional[str] = Field(default=None, description="Hospital Patient Identifier")
    age: int = Field(..., ge=18, le=120, description="Age in years")
    gender: int = Field(..., ge=0, le=1, description="0=Female, 1=Male")
    height: float = Field(..., ge=100.0, le=250.0, description="Height in cm")
    weight: float = Field(..., ge=30.0, le=250.0, description="Weight in kg")
    smoking_status: int = Field(..., ge=0, le=2, description="0=Never, 1=Former, 2=Current")
    alcohol_consumption: int = Field(..., ge=0, le=2, description="0=None, 1=Moderate, 2=Heavy")
    physical_activity: int = Field(..., ge=0, le=3, description="0=Sedentary, 1=Light, 2=Moderate, 3=Active")
    family_history: int = Field(..., ge=0, le=1, description="0=No, 1=Yes")
    history_hypertension: int = Field(..., ge=0, le=1, description="0=No, 1=Yes")
    history_diabetes: int = Field(..., ge=0, le=1, description="0=No, 1=Yes")
    previous_heart_conditions: int = Field(..., ge=0, le=1, description="0=No, 1=Yes")
    systolic_bp: int = Field(..., ge=70, le=260, description="Systolic Blood Pressure (mmHg)")
    diastolic_bp: int = Field(..., ge=40, le=160, description="Diastolic Blood Pressure (mmHg)")
    resting_hr: int = Field(..., ge=40, le=200, description="Resting Heart Rate (bpm)")
    cholesterol: float = Field(..., ge=80.0, le=550.0, description="Total Cholesterol (mg/dL)")
    fasting_blood_sugar: float = Field(..., ge=50.0, le=450.0, description="Fasting Blood Sugar (mg/dL)")
    oxygen_saturation: float = Field(..., ge=70.0, le=100.0, description="Oxygen Saturation SpO2 (%)")
    ecg_result: int = Field(..., ge=0, le=2, description="0=Normal, 1=ST-T Wave Abnormality, 2=LV Hypertrophy")
    chest_pain_type: int = Field(..., ge=0, le=3, description="0=Typical Angina, 1=Atypical Angina, 2=Non-Anginal, 3=Asymptomatic")
    exercise_induced_angina: int = Field(..., ge=0, le=1, description="0=No, 1=Yes")
    max_heart_rate: int = Field(..., ge=60, le=240, description="Maximum Heart Rate Achieved (bpm)")
    st_depression: float = Field(..., ge=0.0, le=10.0, description="ST Depression (Oldpeak in mm)")
    num_major_vessels: int = Field(..., ge=0, le=3, description="Major Vessels colored by fluoroscopy (0-3)")
    troponin_level: float = Field(..., ge=0.001, le=10.0, description="Cardiac Troponin Level (ng/mL)")


@app.get("/api/dashboard")
def get_dashboard_metrics():
    total_patients = len(df_dataset)
    positive_count = int((df_dataset["heart_disease"] == 1).sum())
    negative_count = int((df_dataset["heart_disease"] == 0).sum())
    prevalence = round((positive_count / total_patients) * 100, 2)
    
    selected_model_name = model_metadata["selected_model"]
    selected_metrics = model_metadata["results"][selected_model_name]
    
    # Calculate age brackets
    age_groups = {
        "< 40": int(((df_dataset["age"] < 40) & (df_dataset["heart_disease"] == 1)).sum()),
        "40 - 54": int(((df_dataset["age"] >= 40) & (df_dataset["age"] < 55) & (df_dataset["heart_disease"] == 1)).sum()),
        "55 - 69": int(((df_dataset["age"] >= 55) & (df_dataset["age"] < 70) & (df_dataset["heart_disease"] == 1)).sum()),
        "70+": int(((df_dataset["age"] >= 70) & (df_dataset["heart_disease"] == 1)).sum())
    }
    
    # Gender breakdown
    gender_stats = {
        "male_total": int((df_dataset["gender"] == 1).sum()),
        "male_positive": int(((df_dataset["gender"] == 1) & (df_dataset["heart_disease"] == 1)).sum()),
        "female_total": int((df_dataset["gender"] == 0).sum()),
        "female_positive": int(((df_dataset["gender"] == 0) & (df_dataset["heart_disease"] == 1)).sum())
    }
    
    return {
        "dataset_summary": {
            "total_patients": total_patients,
            "positive_count": positive_count,
            "negative_count": negative_count,
            "prevalence_percent": prevalence,
            "data_notice": "SYNTHETIC HOSPITAL DEMONSTRATION DATA"
        },
        "model_performance_summary": {
            "selected_model": selected_model_name,
            "accuracy": selected_metrics["accuracy"],
            "recall": selected_metrics["recall"],
            "specificity": selected_metrics["specificity"],
            "roc_auc": selected_metrics["roc_auc"],
            "f1_score": selected_metrics["f1_score"]
        },
        "charts": {
            "age_groups": age_groups,
            "gender_stats": gender_stats,
            "static_chart_urls": [
                "/static/charts/eda_target_distribution.png",
                "/static/charts/eda_age_distribution.png",
                "/static/charts/eda_chol_bp_distribution.png",
                "/static/charts/eda_correlation_heatmap.png",
                "/static/charts/model_metrics_comparison.png",
                "/static/charts/roc_curves.png"
            ]
        }
    }


@app.post("/api/predict")
def predict_heart_disease_risk(patient: PatientAssessmentInput):
    # Derived BMI
    bmi = round(patient.weight / ((patient.height / 100) ** 2), 1)
    
    # Construct feature row matching training schema exactly
    feature_dict = {
        "age": patient.age,
        "gender": patient.gender,
        "height": patient.height,
        "weight": patient.weight,
        "bmi": bmi,
        "smoking_status": patient.smoking_status,
        "alcohol_consumption": patient.alcohol_consumption,
        "physical_activity": patient.physical_activity,
        "family_history": patient.family_history,
        "history_hypertension": patient.history_hypertension,
        "history_diabetes": patient.history_diabetes,
        "previous_heart_conditions": patient.previous_heart_conditions,
        "systolic_bp": patient.systolic_bp,
        "diastolic_bp": patient.diastolic_bp,
        "resting_hr": patient.resting_hr,
        "cholesterol": patient.cholesterol,
        "fasting_blood_sugar": patient.fasting_blood_sugar,
        "oxygen_saturation": patient.oxygen_saturation,
        "ecg_result": patient.ecg_result,
        "chest_pain_type": patient.chest_pain_type,
        "exercise_induced_angina": patient.exercise_induced_angina,
        "max_heart_rate": patient.max_heart_rate,
        "st_depression": patient.st_depression,
        "num_major_vessels": patient.num_major_vessels,
        "troponin_level": patient.troponin_level
    }
    
    input_df = pd.DataFrame([feature_dict])
    
    # Predict using saved pipeline
    try:
        prediction_class = int(model_pipeline.predict(input_df)[0])
        probabilities = model_pipeline.predict_proba(input_df)[0]
        positive_prob = round(float(probabilities[1]), 4)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Prediction pipeline error: {str(e)}")
    
    # Clinical Risk Category based on documented thresholds
    if positive_prob < 0.35:
        risk_category = "Lower Estimated Risk"
        color_theme = "emerald"
    elif positive_prob <= 0.65:
        risk_category = "Moderate Estimated Risk"
        color_theme = "amber"
    else:
        risk_category = "Higher Estimated Risk"
        color_theme = "rose"
        
    # Analyze Primary Clinical Risk Drivers for explainability
    risk_drivers = []
    if patient.age >= 60:
        risk_drivers.append(f"Advanced age ({patient.age} years)")
    if patient.troponin_level > 0.04:
        risk_drivers.append(f"Elevated cardiac troponin ({patient.troponin_level} ng/mL, reference < 0.04)")
    if patient.st_depression >= 1.5:
        risk_drivers.append(f"Significant ST-segment depression ({patient.st_depression} mm)")
    if patient.num_major_vessels >= 1:
        risk_drivers.append(f"Presence of fluoroscopy-colored major vessels ({patient.num_major_vessels})")
    if patient.exercise_induced_angina == 1:
        risk_drivers.append("Exercise-induced angina manifested during stress assessment")
    if patient.chest_pain_type in [0, 1]:
        types = {0: "Typical Angina", 1: "Atypical Angina"}
        risk_drivers.append(f"Presenting chest pain profile: {types[patient.chest_pain_type]}")
    if patient.systolic_bp >= 140:
        risk_drivers.append(f"Stage 2 Hypertension range (Systolic BP: {patient.systolic_bp} mmHg)")
    if patient.cholesterol >= 240:
        risk_drivers.append(f"High total cholesterol ({patient.cholesterol} mg/dL)")
    if patient.history_diabetes == 1 or patient.fasting_blood_sugar >= 126:
        risk_drivers.append(f"Hyperglycemia/Diabetes indication (FBS: {patient.fasting_blood_sugar} mg/dL)")
    if patient.smoking_status == 2:
        risk_drivers.append("Current tobacco smoking")
    if patient.family_history == 1:
        risk_drivers.append("Positive familial history of premature cardiovascular disease")
    if patient.ecg_result in [1, 2]:
        ecg_desc = {1: "ST-T wave abnormality", 2: "Left ventricular hypertrophy"}
        risk_drivers.append(f"Abnormal resting ECG: {ecg_desc[patient.ecg_result]}")
    
    if not risk_drivers:
        risk_drivers.append("Vitals, biomarkers, and physiological parameters remain within nominal reference ranges.")
        
    # Clinical explanation summary
    explanation = (
        f"The supervised classification model estimates a {positive_prob * 100:.1f}% probability of heart disease, "
        f"categorized under '{risk_category}'. "
        f"Key clinical influences include: {', '.join(risk_drivers[:3])}."
    )
    
    # Generate / format Patient ID
    patient_id = patient.patient_id or f"HOSP-NEW-{int(datetime.now().timestamp()) % 100000}"
    assessment_time = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    
    # Persist in SQLite Prediction History
    try:
        conn = sqlite3.connect(DB_FILE)
        cursor = conn.cursor()
        cursor.execute("""
            INSERT INTO patient_predictions (
                patient_id, assessment_date, age, gender, systolic_bp, cholesterol,
                chest_pain_type, predicted_class, estimated_probability, risk_category, primary_drivers
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            patient_id, assessment_time, patient.age,
            "Male" if patient.gender == 1 else "Female",
            patient.systolic_bp, patient.cholesterol,
            ["Typical Angina", "Atypical Angina", "Non-Anginal", "Asymptomatic"][patient.chest_pain_type],
            prediction_class, positive_prob, risk_category, json.dumps(risk_drivers)
        ))
        conn.commit()
        conn.close()
    except Exception as e:
        print(f"Failed to record prediction in DB: {e}")
        
    return {
        "patient_id": patient_id,
        "assessment_date": assessment_time,
        "predicted_class": prediction_class,
        "predicted_label": "Heart Disease Indicated" if prediction_class == 1 else "No Heart Disease Indicated",
        "estimated_probability": positive_prob,
        "risk_category": risk_category,
        "color_theme": color_theme,
        "derived_bmi": bmi,
        "risk_drivers": risk_drivers,
        "clinical_explanation": explanation,
        "threshold_guidance": {
            "lower_risk": "< 0.35 probability",
            "moderate_risk": "0.35 - 0.65 probability",
            "higher_risk": "> 0.65 probability"
        },
        "disclaimer": (
            "This application is an educational machine learning prototype built with synthetic hospital data. "
            "It is not a clinically validated diagnostic tool and must not be used to diagnose, treat, or make medical decisions. "
            "Patients with concerning symptoms should seek professional medical assessment."
        )
    }


@app.get("/api/prediction-history")
def get_prediction_history(limit: int = 50):
    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()
    cursor.execute("""
        SELECT id, patient_id, assessment_date, age, gender, systolic_bp, cholesterol,
               chest_pain_type, predicted_class, estimated_probability, risk_category, primary_drivers
        FROM patient_predictions
        ORDER BY id DESC
        LIMIT ?
    """, (limit,))
    rows = cursor.fetchall()
    conn.close()
    
    history = []
    for r in rows:
        history.append({
            "id": r[0],
            "patient_id": r[1],
            "assessment_date": r[2],
            "age": r[3],
            "gender": r[4],
            "systolic_bp": r[5],
            "cholesterol": r[6],
            "chest_pain_type": r[7],
            "predicted_class": r[8],
            "estimated_probability": r[9],
            "risk_category": r[10],
            "primary_drivers": json.loads(r[11]) if r[11] else []
        })
    return {"history": history, "total_records": len(history)}


@app.get("/api/dataset")
def get_dataset(
    page: int = Query(1, ge=1),
    page_size: int = Query(15, ge=5, le=100),
    search: Optional[str] = None,
    disease_filter: Optional[int] = None,
    gender_filter: Optional[int] = None
):
    filtered_df = df_dataset.copy()
    
    if search:
        search_lower = search.lower()
        filtered_df = filtered_df[filtered_df["patient_id"].str.lower().str.contains(search_lower, na=False)]
        
    if disease_filter is not None and disease_filter in [0, 1]:
        filtered_df = filtered_df[filtered_df["heart_disease"] == disease_filter]
        
    if gender_filter is not None and gender_filter in [0, 1]:
        filtered_df = filtered_df[filtered_df["gender"] == gender_filter]
        
    total_records = len(filtered_df)
    total_pages = (total_records + page_size - 1) // page_size
    
    start_idx = (page - 1) * page_size
    end_idx = start_idx + page_size
    
    page_data = filtered_df.iloc[start_idx:end_idx].fillna("N/A").to_dict(orient="records")
    
    # Calculate key feature summary stats
    stats = {
        "total_records": len(df_dataset),
        "mean_age": round(float(df_dataset["age"].mean()), 1),
        "mean_cholesterol": round(float(df_dataset["cholesterol"].dropna().mean()), 1),
        "mean_systolic_bp": round(float(df_dataset["systolic_bp"].mean()), 1),
        "mean_troponin": round(float(df_dataset["troponin_level"].dropna().mean()), 3),
        "missing_counts": df_dataset.isnull().sum()[df_dataset.isnull().sum() > 0].to_dict()
    }
    
    return {
        "page": page,
        "page_size": page_size,
        "total_records": total_records,
        "total_pages": total_pages,
        "data": page_data,
        "statistics": stats
    }


@app.get("/api/dataset/download")
def download_dataset():
    if not os.path.exists(DATASET_PATH):
        raise HTTPException(status_code=404, detail="Dataset file not found.")
    return FileResponse(
        DATASET_PATH,
        media_type="text/csv",
        filename="hospital_heart_disease_dataset.csv"
    )


@app.get("/api/model-performance")
def get_model_performance():
    return {
        "model_comparison": model_metadata["results"],
        "selected_model": model_metadata["selected_model"],
        "selection_rationale": model_metadata["selection_rationale"],
        "roc_data": model_metadata["roc_data"],
        "features": model_metadata["features"],
        "risk_thresholds": model_metadata["risk_thresholds"]
    }

# Frontend assets & HTML serving
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FRONTEND_DIST = os.path.join(BASE_DIR, "frontend", "dist")
INDEX_HTML = os.path.join(FRONTEND_DIST, "index.html")

# Mount assets directory (JS, CSS, SVGs)
assets_dir = os.path.join(FRONTEND_DIST, "assets")
if os.path.exists(assets_dir):
    app.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

@app.get("/")
def serve_index():
    if os.path.exists(INDEX_HTML):
        return FileResponse(INDEX_HTML)
    raise HTTPException(status_code=404, detail="Frontend build index.html not found.")

@app.get("/{full_path:path}")
def serve_spa_fallback(full_path: str):
    # Don't intercept API or static requests
    if full_path.startswith("api/") or full_path.startswith("static/") or full_path.startswith("docs") or full_path.startswith("openapi.json"):
        raise HTTPException(status_code=404, detail="Not Found")
    file_path = os.path.join(FRONTEND_DIST, full_path)
    if os.path.exists(file_path) and os.path.isfile(file_path):
        return FileResponse(file_path)
    if os.path.exists(INDEX_HTML):
        return FileResponse(INDEX_HTML)
    raise HTTPException(status_code=404, detail="Not Found")


