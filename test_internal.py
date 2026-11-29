"""
In-process endpoint testing using FastAPI TestClient (no network socket binding needed).
"""
import json
from fastapi.testclient import TestClient
from backend.main import app

client = TestClient(app)

def test_system():
    # 1. Test Dashboard
    res = client.get("/api/dashboard")
    assert res.status_code == 200, f"Dashboard failed: {res.text}"
    dash_data = res.json()
    print("PASS: /api/dashboard returned total patients:", dash_data["dataset_summary"]["total_patients"])
    assert dash_data["dataset_summary"]["total_patients"] == 2500

    # 2. Test Model Performance
    res = client.get("/api/model-performance")
    assert res.status_code == 200, f"Model performance failed: {res.text}"
    perf_data = res.json()
    print("PASS: /api/model-performance returned models:", list(perf_data["model_comparison"].keys()))
    assert len(perf_data["model_comparison"]) == 6

    # 3. Test Dataset pagination & filtering
    res = client.get("/api/dataset?page=1&page_size=5")
    assert res.status_code == 200
    dataset_data = res.json()
    print("PASS: /api/dataset returned records:", len(dataset_data["data"]), "total:", dataset_data["total_records"])
    assert len(dataset_data["data"]) == 5

    # 4. Test Predict POST
    patient_payload = {
        "age": 63,
        "gender": 1,
        "height": 174.0,
        "weight": 86.0,
        "smoking_status": 2,
        "alcohol_consumption": 1,
        "physical_activity": 0,
        "family_history": 1,
        "history_hypertension": 1,
        "history_diabetes": 1,
        "previous_heart_conditions": 1,
        "systolic_bp": 158,
        "diastolic_bp": 94,
        "resting_hr": 84,
        "cholesterol": 268.0,
        "fasting_blood_sugar": 142.0,
        "oxygen_saturation": 96.0,
        "ecg_result": 2,
        "chest_pain_type": 0,
        "exercise_induced_angina": 1,
        "max_heart_rate": 124,
        "st_depression": 2.2,
        "num_major_vessels": 2,
        "troponin_level": 0.082
    }
    res = client.post("/api/predict", json=patient_payload)
    assert res.status_code == 200, f"Predict failed: {res.text}"
    pred_res = res.json()
    print(f"PASS: /api/predict result: class={pred_res['predicted_class']}, prob={pred_res['estimated_probability']}, category='{pred_res['risk_category']}'")
    assert pred_res["risk_category"] in ["Lower Estimated Risk", "Moderate Estimated Risk", "Higher Estimated Risk"]
    assert len(pred_res["risk_drivers"]) > 0

    # 5. Test Prediction History
    res = client.get("/api/prediction-history")
    assert res.status_code == 200
    history_data = res.json()
    print("PASS: /api/prediction-history returned saved assessments:", history_data["total_records"])
    assert history_data["total_records"] >= 1

    # 6. Test Frontend Static serving
    res = client.get("/")
    assert res.status_code == 200
    print("PASS: Frontend index.html served correctly, content length:", len(res.text))

    print("\nALL BACKEND & FRONTEND INTEGRATION TESTS PASSED SUCCESSFULLY!")

if __name__ == "__main__":
    test_system()
