"""
Direct Python test invoking FastAPI route handler functions directly.
"""
from backend.main import (
    get_dashboard_metrics,
    predict_heart_disease_risk,
    get_dataset,
    get_model_performance,
    get_prediction_history,
    PatientAssessmentInput
)

def run_direct_tests():
    print("Testing get_dashboard_metrics()...")
    dash = get_dashboard_metrics()
    assert dash["dataset_summary"]["total_patients"] == 2500
    print(" -> Total patients:", dash["dataset_summary"]["total_patients"])
    print(" -> Selected model:", dash["model_performance_summary"]["selected_model"])
    print(" -> Prevalence:", dash["dataset_summary"]["prevalence_percent"], "%")

    print("\nTesting get_model_performance()...")
    perf = get_model_performance()
    assert len(perf["model_comparison"]) == 6
    for model_name, metrics in perf["model_comparison"].items():
        print(f" -> {model_name:24s} | Acc: {metrics['accuracy']:.4f} | Recall: {metrics['recall']:.4f} | AUC: {metrics['roc_auc']:.4f}")

    print("\nTesting predict_heart_disease_risk() with High-Risk profile...")
    high_risk_input = PatientAssessmentInput(
        patient_id="HOSP-TEST-001",
        age=65,
        gender=1,
        height=175.0,
        weight=88.0,
        smoking_status=2,
        alcohol_consumption=1,
        physical_activity=0,
        family_history=1,
        history_hypertension=1,
        history_diabetes=1,
        previous_heart_conditions=1,
        systolic_bp=160,
        diastolic_bp=98,
        resting_hr=85,
        cholesterol=275.0,
        fasting_blood_sugar=150.0,
        oxygen_saturation=95.5,
        ecg_result=2,
        chest_pain_type=0,
        exercise_induced_angina=1,
        max_heart_rate=120,
        st_depression=2.5,
        num_major_vessels=2,
        troponin_level=0.088
    )
    res_high = predict_heart_disease_risk(high_risk_input)
    print(" -> High-risk Predicted class:", res_high["predicted_class"])
    print(" -> Estimated probability:", res_high["estimated_probability"])
    print(" -> Risk category:", res_high["risk_category"])
    print(" -> Drivers identified:", len(res_high["risk_drivers"]))
    assert res_high["predicted_class"] == 1
    assert res_high["risk_category"] == "Higher Estimated Risk"

    print("\nTesting predict_heart_disease_risk() with Healthy/Low-Risk profile...")
    low_risk_input = PatientAssessmentInput(
        patient_id="HOSP-TEST-002",
        age=32,
        gender=0,
        height=168.0,
        weight=58.0,
        smoking_status=0,
        alcohol_consumption=0,
        physical_activity=3,
        family_history=0,
        history_hypertension=0,
        history_diabetes=0,
        previous_heart_conditions=0,
        systolic_bp=110,
        diastolic_bp=70,
        resting_hr=62,
        cholesterol=165.0,
        fasting_blood_sugar=85.0,
        oxygen_saturation=99.2,
        ecg_result=0,
        chest_pain_type=2,
        exercise_induced_angina=0,
        max_heart_rate=175,
        st_depression=0.0,
        num_major_vessels=0,
        troponin_level=0.012
    )
    res_low = predict_heart_disease_risk(low_risk_input)
    print(" -> Low-risk Predicted class:", res_low["predicted_class"])
    print(" -> Estimated probability:", res_low["estimated_probability"])
    print(" -> Risk category:", res_low["risk_category"])
    assert res_low["predicted_class"] == 0
    assert res_low["risk_category"] == "Lower Estimated Risk"

    print("\nTesting get_prediction_history()...")
    hist = get_prediction_history(limit=10)
    print(" -> Total records in DB:", hist["total_records"])
    assert hist["total_records"] >= 2

    print("\nTesting get_dataset() with pagination...")
    ds = get_dataset(page=1, page_size=10, search=None, disease_filter=None, gender_filter=None)
    print(" -> Returned records count:", len(ds["data"]))
    print(" -> Total records:", ds["total_records"])
    assert len(ds["data"]) == 10

    print("\nALL BACKEND API AND ML PIPELINE UNIT TESTS COMPLETED SUCCESSFULLY!")

if __name__ == "__main__":
    run_direct_tests()
