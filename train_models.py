"""
Hospital Heart Disease ML Pipeline & Model Comparison
Trains 6 Supervised Classifiers:
1. Logistic Regression
2. Decision Tree Classifier
3. Random Forest Classifier
4. Support Vector Machine (SVM)
5. K-Nearest Neighbors (KNN)
6. Gradient Boosting Classifier

Evaluates: Accuracy, Precision, Recall, Specificity, F1, ROC-AUC, Confusion Matrix
Saves best model pipeline as joblib and exports evaluation metrics and EDA charts.
"""

import os
import json
import joblib
import numpy as np
import pandas as pd
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import seaborn as sns

from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler, OneHotEncoder
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score, f1_score,
    roc_auc_score, roc_curve, confusion_matrix, classification_report
)

from sklearn.linear_model import LogisticRegression
from sklearn.tree import DecisionTreeClassifier
from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier
from sklearn.svm import SVC
from sklearn.neighbors import KNeighborsClassifier

def run_ml_pipeline():
    os.makedirs("models", exist_ok=True)
    os.makedirs("static/charts", exist_ok=True)
    
    # 1. Load dataset
    df = pd.read_csv("hospital_heart_disease_dataset.csv")
    print(f"Loaded dataset: {df.shape}")
    
    # Generate EDA Visualizations
    generate_eda_charts(df)
    
    # 2. Separate X and y (Patient ID excluded)
    target_col = "heart_disease"
    id_col = "patient_id"
    
    feature_cols = [c for c in df.columns if c not in [target_col, id_col]]
    X = df[feature_cols]
    y = df[target_col]
    
    # Define Numerical and Categorical feature groups
    # Categorical features that need encoding or special imputation
    categorical_cols = [
        "gender", "smoking_status", "alcohol_consumption", "physical_activity",
        "family_history", "history_hypertension", "history_diabetes",
        "previous_heart_conditions", "ecg_result", "chest_pain_type",
        "exercise_induced_angina", "num_major_vessels"
    ]
    
    numerical_cols = [
        "age", "height", "weight", "bmi", "systolic_bp", "diastolic_bp",
        "resting_hr", "cholesterol", "fasting_blood_sugar", "oxygen_saturation",
        "max_heart_rate", "st_depression", "troponin_level"
    ]
    
    # 3. Train-Test Split (80% Train, 20% Test, Stratified)
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.20, random_state=42, stratify=y
    )
    print(f"Train size: {X_train.shape[0]}, Test size: {X_test.shape[0]}")
    
    # 4. Leakage-free Preprocessing Pipelines
    # Numerical pipeline: Median imputation + Standard Scaling
    num_pipeline = Pipeline([
        ("imputer", SimpleImputer(strategy="median")),
        ("scaler", StandardScaler())
    ])
    
    # Categorical pipeline: Most frequent imputation
    cat_pipeline = Pipeline([
        ("imputer", SimpleImputer(strategy="most_frequent"))
    ])
    
    preprocessor = ColumnTransformer([
        ("num", num_pipeline, numerical_cols),
        ("cat", cat_pipeline, categorical_cols)
    ])
    
    # 5. Define 6 Classifiers
    models = {
        "Logistic Regression": LogisticRegression(max_iter=1000, random_state=42),
        "Decision Tree": DecisionTreeClassifier(max_depth=6, min_samples_leaf=15, random_state=42),
        "Random Forest": RandomForestClassifier(n_estimators=150, max_depth=10, min_samples_leaf=4, random_state=42),
        "Support Vector Machine": SVC(probability=True, kernel="rbf", C=1.0, random_state=42),
        "K-Nearest Neighbors": KNeighborsClassifier(n_neighbors=9, weights="distance"),
        "Gradient Boosting": GradientBoostingClassifier(n_estimators=120, learning_rate=0.08, max_depth=4, random_state=42)
    }
    
    results = {}
    roc_data = {}
    cm_data = {}
    trained_pipelines = {}
    
    print("\nTraining and evaluating models...")
    for name, clf in models.items():
        pipeline = Pipeline([
            ("preprocessor", preprocessor),
            ("classifier", clf)
        ])
        
        # Train
        pipeline.fit(X_train, y_train)
        trained_pipelines[name] = pipeline
        
        # Predict
        y_pred = pipeline.predict(X_test)
        y_prob = pipeline.predict_proba(X_test)[:, 1]
        
        # Calculate Metrics
        acc = accuracy_score(y_test, y_pred)
        prec = precision_score(y_test, y_pred)
        rec = recall_score(y_test, y_pred) # Sensitivity
        f1 = f1_score(y_test, y_pred)
        roc_auc = roc_auc_score(y_test, y_prob)
        
        cm = confusion_matrix(y_test, y_pred)
        tn, fp, fn, tp = cm.ravel()
        spec = tn / (tn + fp) if (tn + fp) > 0 else 0.0
        
        # ROC curve
        fpr, tpr, _ = roc_curve(y_test, y_prob)
        roc_data[name] = {
            "fpr": fpr.tolist(),
            "tpr": tpr.tolist(),
            "auc": float(roc_auc)
        }
        
        cm_data[name] = {
            "tn": int(tn),
            "fp": int(fp),
            "fn": int(fn),
            "tp": int(tp)
        }
        
        results[name] = {
            "accuracy": round(float(acc), 4),
            "precision": round(float(prec), 4),
            "recall": round(float(rec), 4),
            "specificity": round(float(spec), 4),
            "f1_score": round(float(f1), 4),
            "roc_auc": round(float(roc_auc), 4),
            "confusion_matrix": cm_data[name]
        }
        print(f"[{name}] Acc: {acc:.4f} | Prec: {prec:.4f} | Recall: {rec:.4f} | Spec: {spec:.4f} | F1: {f1:.4f} | AUC: {roc_auc:.4f}")
    
    # 6. Select Best Model
    # In healthcare screening, we prioritize High Recall (Sensitivity) to avoid missing positive patients,
    # balanced with strong ROC-AUC and Specificity.
    # Score composite = 0.40 * Recall + 0.35 * ROC-AUC + 0.15 * F1 + 0.10 * Specificity
    best_model_name = max(
        results.keys(),
        key=lambda k: 0.40 * results[k]["recall"] + 0.35 * results[k]["roc_auc"] + 0.15 * results[k]["f1_score"] + 0.10 * results[k]["specificity"]
    )
    print(f"\nBest Selected Model for Clinical Screening: {best_model_name}")
    
    # Save the selected pipeline
    best_pipeline = trained_pipelines[best_model_name]
    joblib.dump(best_pipeline, "models/best_heart_disease_model.joblib")
    
    # Also save metadata & comparison metrics
    model_metadata = {
        "selected_model": best_model_name,
        "selection_rationale": (
            f"{best_model_name} demonstrated the superior clinical safety profile with high sensitivity/recall "
            f"({results[best_model_name]['recall'] * 100:.1f}%), excellent discriminative ability (ROC-AUC {results[best_model_name]['roc_auc']:.3f}), "
            f"and balanced specificity ({results[best_model_name]['specificity'] * 100:.1f}%), minimizing false negatives in hospital triage."
        ),
        "results": results,
        "roc_data": roc_data,
        "features": {
            "numerical": numerical_cols,
            "categorical": categorical_cols,
            "all": feature_cols
        },
        "risk_thresholds": {
            "low": "< 0.35 (Lower Estimated Risk)",
            "moderate": "0.35 - 0.65 (Moderate Estimated Risk)",
            "high": "> 0.65 (Higher Estimated Risk)"
        }
    }
    
    with open("models/model_metrics.json", "w") as f:
        json.dump(model_metadata, f, indent=2)
    print("Saved models/best_heart_disease_model.joblib and models/model_metrics.json")
    
    # Generate model comparison plots for visualization
    plot_model_comparison(results, roc_data)


def generate_eda_charts(df):
    plt.style.use('seaborn-v0_8-whitegrid')
    
    # 1. Target distribution
    plt.figure(figsize=(6, 4))
    sns.countplot(x='heart_disease', data=df, palette=['#3B82F6', '#EF4444'])
    plt.title('Heart Disease Outcome Distribution (0 = Negative, 1 = Positive)')
    plt.xlabel('Heart Disease Status')
    plt.ylabel('Patient Count')
    plt.xticks([0, 1], ['No Disease (59%)', 'Heart Disease (41%)'])
    plt.tight_layout()
    plt.savefig('static/charts/eda_target_distribution.png', dpi=150)
    plt.close()
    
    # 2. Age distribution by heart disease
    plt.figure(figsize=(7, 4))
    sns.histplot(data=df, x='age', hue='heart_disease', kde=True, palette=['#2563EB', '#DC2626'], bins=25)
    plt.title('Patient Age Distribution by Heart Disease Status')
    plt.xlabel('Age (Years)')
    plt.ylabel('Frequency')
    plt.tight_layout()
    plt.savefig('static/charts/eda_age_distribution.png', dpi=150)
    plt.close()
    
    # 3. Cholesterol & BP distribution
    plt.figure(figsize=(7, 4))
    sns.scatterplot(data=df, x='cholesterol', y='systolic_bp', hue='heart_disease', alpha=0.6, palette=['#0284C7', '#DC2626'])
    plt.title('Systolic Blood Pressure vs Cholesterol Level')
    plt.xlabel('Cholesterol (mg/dL)')
    plt.ylabel('Systolic BP (mmHg)')
    plt.tight_layout()
    plt.savefig('static/charts/eda_chol_bp_distribution.png', dpi=150)
    plt.close()
    
    # 4. Correlation heatmap
    plt.figure(figsize=(12, 10))
    numeric_df = df.drop(columns=['patient_id'])
    corr = numeric_df.corr()
    sns.heatmap(corr, cmap='vlag', center=0, annot=False, linewidths=0.5)
    plt.title('Feature Correlation Heatmap')
    plt.tight_layout()
    plt.savefig('static/charts/eda_correlation_heatmap.png', dpi=150)
    plt.close()
    print("Generated static/charts EDA figures.")


def plot_model_comparison(results, roc_data):
    # Comparison Bar Chart
    models = list(results.keys())
    metrics = ['accuracy', 'recall', 'specificity', 'roc_auc']
    
    plt.figure(figsize=(10, 5))
    x = np.arange(len(models))
    width = 0.2
    
    for i, m in enumerate(metrics):
        vals = [results[mod][m] for mod in models]
        plt.bar(x + i*width, vals, width, label=m.capitalize())
        
    plt.xlabel('Models')
    plt.ylabel('Score (0 - 1)')
    plt.title('Clinical Classification Model Comparison')
    plt.xticks(x + width*1.5, models, rotation=15, ha='right')
    plt.legend(loc='lower right')
    plt.ylim(0.5, 1.0)
    plt.tight_layout()
    plt.savefig('static/charts/model_metrics_comparison.png', dpi=150)
    plt.close()
    
    # ROC Curves plot
    plt.figure(figsize=(8, 6))
    for mod in models:
        plt.plot(roc_data[mod]['fpr'], roc_data[mod]['tpr'], label=f"{mod} (AUC = {roc_data[mod]['auc']:.3f})")
    plt.plot([0, 1], [0, 1], 'k--', label='Chance (AUC = 0.500)')
    plt.xlabel('False Positive Rate (1 - Specificity)')
    plt.ylabel('True Positive Rate (Sensitivity / Recall)')
    plt.title('Receiver Operating Characteristic (ROC) Curves')
    plt.legend(loc='lower right')
    plt.tight_layout()
    plt.savefig('static/charts/roc_curves.png', dpi=150)
    plt.close()
    print("Generated static/charts Model Evaluation figures.")


if __name__ == "__main__":
    run_ml_pipeline()
