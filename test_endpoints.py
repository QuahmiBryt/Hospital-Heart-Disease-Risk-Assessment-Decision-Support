import urllib.request
import json
import time

# Give server a moment
time.sleep(1)

# Test 1: Dashboard
try:
    with urllib.request.urlopen("http://127.0.0.1:8000/api/dashboard") as res:
        data = json.loads(res.read().decode())
        print("PASS: Dashboard API returned:", data["dataset_summary"]["total_patients"], "patients")
except Exception as e:
    print("FAIL: Dashboard API:", e)

# Test 2: Model Performance
try:
    with urllib.request.urlopen("http://127.0.0.1:8000/api/model-performance") as res:
        data = json.loads(res.read().decode())
        print("PASS: Model Performance API returned models:", list(data["model_comparison"].keys()))
except Exception as e:
    print("FAIL: Model Performance API:", e)

# Test 3: Predict POST
patient_payload = {
    "age": 62,
    "gender": 1,
    "height": 172.0,
    "weight": 86.0,
    "smoking_status": 2,
    "alcohol_consumption": 1,
    "physical_activity": 0,
    "family_history": 1,
    "history_hypertension": 1,
    "history_diabetes": 1,
    "previous_heart_conditions": 1,
    "systolic_bp": 155,
    "diastolic_bp": 95,
    "resting_hr": 84,
    "cholesterol": 265.0,
    "fasting_blood_sugar": 145.0,
    "oxygen_saturation": 96.0,
    "ecg_result": 2,
    "chest_pain_type": 0,
    "exercise_induced_angina": 1,
    "max_heart_rate": 125,
    "st_depression": 2.4,
    "num_major_vessels": 2,
    "troponin_level": 0.085
}

try:
    req = urllib.request.Request(
        "http://127.0.0.1:8000/api/predict",
        data=json.dumps(patient_payload).encode('utf-8'),
        headers={'Content-Type': 'application/json'}
    )
    with urllib.request.urlopen(req) as res:
        result = json.loads(res.read().decode())
        print("PASS: Predict API returned class:", result["predicted_class"],
              "prob:", result["estimated_probability"],
              "risk:", result["risk_category"])
except Exception as e:
    print("FAIL: Predict API:", e)

# Test 4: Frontend HTML
try:
    with urllib.request.urlopen("http://127.0.0.1:8000/") as res:
        html = res.read().decode()
        print("PASS: Root HTML served, size:", len(html), "chars")
except Exception as e:
    print("FAIL: Root HTML:", e)
