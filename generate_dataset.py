"""
Hospital Heart Disease Synthetic Dataset Generator
Simulates a realistic clinical cohort of hospital patients (N=2,500)
incorporating physiological distributions, clinical correlations,
realistic overlap, and controlled missingness for data preprocessing.
"""

import numpy as np
import pandas as pd

def generate_hospital_dataset(n_samples=2500, random_state=42):
    np.random.seed(random_state)
    
    # 1. Patient ID
    patient_ids = [f"HOSP-{10000 + i}" for i in range(n_samples)]
    
    # 2. Demographics
    # Age: 25 to 85, slightly skewed towards middle-to-older hospital consultation population
    age = np.clip(np.random.normal(loc=56.5, scale=12.5, size=n_samples), 25, 88).astype(int)
    
    # Gender: 0 = Female (48%), 1 = Male (52%)
    gender = np.random.choice([0, 1], size=n_samples, p=[0.48, 0.52])
    
    # Height (cm): Depends slightly on gender
    height = np.where(
        gender == 1,
        np.random.normal(loc=175.0, scale=7.5, size=n_samples),
        np.random.normal(loc=162.0, scale=6.8, size=n_samples)
    )
    height = np.round(np.clip(height, 140, 205), 1)
    
    # Weight (kg): Depends on height and lifestyle factors
    base_bmi = np.random.normal(loc=27.2, scale=4.8, size=n_samples)
    base_bmi = np.clip(base_bmi, 16.5, 48.0)
    weight = np.round(base_bmi * ((height / 100) ** 2), 1)
    bmi = np.round(weight / ((height / 100) ** 2), 1)
    
    # 3. Medical History & Lifestyle
    # Smoking status: 0 = Never, 1 = Former, 2 = Current
    # Older patients more likely former; younger/middle-aged more current
    smoke_probs = np.zeros((n_samples, 3))
    for i in range(n_samples):
        if age[i] < 45:
            smoke_probs[i] = [0.55, 0.15, 0.30]
        elif age[i] < 65:
            smoke_probs[i] = [0.45, 0.30, 0.25]
        else:
            smoke_probs[i] = [0.40, 0.45, 0.15]
    smoking_status = np.array([np.random.choice([0, 1, 2], p=smoke_probs[i]) for i in range(n_samples)])
    
    # Alcohol consumption: 0 = None, 1 = Moderate, 2 = Heavy
    alcohol_consumption = np.random.choice([0, 1, 2], size=n_samples, p=[0.42, 0.43, 0.15])
    
    # Physical activity level: 0 = Sedentary, 1 = Light, 2 = Moderate, 3 = Active
    # Higher age/higher BMI correlates with lower activity
    activity_scores = (80 - age) / 60 - (bmi - 25) / 20 + np.random.normal(0, 0.5, size=n_samples)
    physical_activity = np.digitize(activity_scores, bins=[-0.2, 0.4, 0.9]) # returns 0, 1, 2, 3
    physical_activity = np.clip(physical_activity, 0, 3)
    
    # Family history of heart disease: 0 = No, 1 = Yes
    family_history = np.random.choice([0, 1], size=n_samples, p=[0.62, 0.38])
    
    # History of hypertension: 0 = No, 1 = Yes (rises with age and BMI)
    htn_prob = 1 / (1 + np.exp(-( -3.2 + 0.05 * age + 0.08 * (bmi - 25) + 0.3 * (smoking_status > 0) )))
    history_hypertension = (np.random.rand(n_samples) < htn_prob).astype(int)
    
    # History of diabetes: 0 = No, 1 = Yes
    dm_prob = 1 / (1 + np.exp(-( -4.0 + 0.04 * age + 0.12 * (bmi - 25) + 0.35 * history_hypertension )))
    history_diabetes = (np.random.rand(n_samples) < dm_prob).astype(int)
    
    # Previous heart conditions (e.g. arrhythmias, angina history): 0 = No, 1 = Yes
    prev_prob = 1 / (1 + np.exp(-( -3.8 + 0.04 * age + 0.5 * family_history + 0.4 * history_hypertension )))
    previous_heart_conditions = (np.random.rand(n_samples) < prev_prob).astype(int)
    
    # 4. Clinical Measurements
    # Systolic blood pressure (mmHg): Mean higher if hypertension or older
    sbp_mean = 120 + 0.3 * (age - 50) + 18 * history_hypertension + 0.4 * (bmi - 25)
    systolic_bp = np.round(np.clip(np.random.normal(loc=sbp_mean, scale=12.0), 90, 210)).astype(int)
    
    # Diastolic blood pressure (mmHg)
    dbp_mean = 78 + 0.15 * (age - 50) + 10 * history_hypertension + 0.25 * (bmi - 25)
    diastolic_bp = np.round(np.clip(np.random.normal(loc=dbp_mean, scale=8.5), 55, 125)).astype(int)
    # Ensure SBP > DBP + 15
    systolic_bp = np.maximum(systolic_bp, diastolic_bp + 20)
    
    # Resting heart rate (bpm): 50 to 115
    rhr_mean = 72 + 3.0 * (smoking_status == 2) - 2.5 * physical_activity + 2.0 * (bmi > 30)
    resting_hr = np.round(np.clip(np.random.normal(loc=rhr_mean, scale=9.5), 48, 120)).astype(int)
    
    # Cholesterol level (mg/dL): Total cholesterol
    chol_mean = 205 + 0.4 * age + 15 * (smoking_status > 0) + 0.8 * (bmi - 25) + 12 * history_diabetes
    cholesterol = np.round(np.clip(np.random.normal(loc=chol_mean, scale=36.0), 120, 390)).astype(int)
    
    # Fasting blood sugar (mg/dL)
    fbs_mean = 92 + 38 * history_diabetes + 0.5 * (bmi - 25)
    fasting_blood_sugar = np.round(np.clip(np.random.normal(loc=fbs_mean, scale=22.0), 65, 290)).astype(int)
    
    # Oxygen saturation SpO2 (%): 90% - 100%
    spo2_mean = 98.2 - 0.03 * (age - 40) - 1.2 * (smoking_status == 2) - 0.5 * (bmi > 32)
    oxygen_saturation = np.round(np.clip(np.random.normal(loc=spo2_mean, scale=1.4), 88, 100), 1)
    
    # 5. Diagnostic & Laboratory Results
    # ECG Result: 0 = Normal, 1 = ST-T Wave Abnormality, 2 = Left Ventricular Hypertrophy
    ecg_probs = np.zeros((n_samples, 3))
    for i in range(n_samples):
        if history_hypertension[i] == 1 or previous_heart_conditions[i] == 1:
            ecg_probs[i] = [0.45, 0.35, 0.20]
        else:
            ecg_probs[i] = [0.72, 0.20, 0.08]
    ecg_result = np.array([np.random.choice([0, 1, 2], p=ecg_probs[i]) for i in range(n_samples)])
    
    # Chest pain type: 0 = Typical Angina, 1 = Atypical Angina, 2 = Non-anginal pain, 3 = Asymptomatic
    # Note: in standard cardiology cohorts (like Cleveland), Asymptomatic/Typical Angina has distinct clinical weighting
    cp_probs = np.zeros((n_samples, 4))
    for i in range(n_samples):
        if previous_heart_conditions[i] == 1 or history_hypertension[i] == 1:
            cp_probs[i] = [0.28, 0.22, 0.25, 0.25]
        else:
            cp_probs[i] = [0.12, 0.26, 0.38, 0.24]
    chest_pain_type = np.array([np.random.choice([0, 1, 2, 3], p=cp_probs[i]) for i in range(n_samples)])
    
    # Maximum heart rate achieved during exercise stress: ~220 - age with variation
    max_hr_mean = 208 - 0.7 * age - 8 * (smoking_status == 2) - 6 * (bmi > 30)
    max_heart_rate = np.round(np.clip(np.random.normal(loc=max_hr_mean, scale=18.0), 75, 205)).astype(int)
    
    # Exercise-induced angina: 0 = No, 1 = Yes
    angina_latent = -2.2 + 0.03 * age + 0.7 * (chest_pain_type == 0) + 0.5 * (chest_pain_type == 3) + 0.01 * (150 - max_heart_rate)
    angina_prob = 1 / (1 + np.exp(-angina_latent))
    exercise_induced_angina = (np.random.rand(n_samples) < angina_prob).astype(int)
    
    # ST depression (Oldpeak) induced by exercise relative to rest (0.0 to 6.2 mm)
    oldpeak_mean = 0.5 + 0.8 * exercise_induced_angina + 0.4 * (ecg_result > 0) + 0.015 * (age - 45)
    st_depression = np.round(np.clip(np.random.exponential(scale=np.maximum(oldpeak_mean, 0.2)), 0.0, 6.2), 1)
    
    # Number of major vessels (0 - 3) colored by fluoroscopy
    vessel_latent = -1.5 + 0.035 * age + 0.4 * history_diabetes + 0.3 * history_hypertension + 0.4 * (smoking_status > 0)
    vessel_probs = np.zeros((n_samples, 4))
    for i in range(n_samples):
        v0 = np.exp(0)
        v1 = np.exp(vessel_latent[i])
        v2 = np.exp(vessel_latent[i] * 1.5 - 0.5)
        v3 = np.exp(vessel_latent[i] * 2.0 - 1.2)
        total = v0 + v1 + v2 + v3
        vessel_probs[i] = [v0/total, v1/total, v2/total, v3/total]
    num_major_vessels = np.array([np.random.choice([0, 1, 2, 3], p=vessel_probs[i]) for i in range(n_samples)])
    
    # Troponin level (ng/mL): Baseline < 0.04 normal, elevated in acute/subacute disease
    trop_base = np.random.exponential(scale=0.018, size=n_samples)
    trop_elevated = (st_depression > 1.8) * np.random.exponential(scale=0.08, size=n_samples)
    troponin_level = np.round(np.clip(trop_base + trop_elevated, 0.005, 1.45), 3)
    
    # 6. Target Variable: Heart Disease (0 = No Heart Disease, 1 = Heart Disease)
    # Realistic multi-factorial logistic probability model with clinical noise/overlap
    # Intercept adjusted so prevalence is ~44-48% in a hospital cohort
    log_odds = (
        -4.20
        + 0.042 * (age - 50)
        + 0.38 * gender                          # Males higher risk
        + 0.035 * (bmi - 25)
        + 0.45 * (smoking_status == 2)           # Current smoker
        + 0.20 * (smoking_status == 1)           # Former smoker
        + 0.35 * (alcohol_consumption == 2)      # Heavy alcohol
        - 0.25 * physical_activity               # Protective effect
        + 0.65 * family_history
        + 0.55 * history_hypertension
        + 0.60 * history_diabetes
        + 0.75 * previous_heart_conditions
        + 0.018 * (systolic_bp - 120)
        + 0.005 * (cholesterol - 200)
        + 0.008 * (fasting_blood_sugar - 100)
        - 0.12 * (oxygen_saturation - 98)
        + 0.40 * (ecg_result == 1)
        + 0.65 * (ecg_result == 2)
        + 0.85 * (chest_pain_type == 0)          # Typical angina
        + 0.50 * (chest_pain_type == 1)          # Atypical
        + 0.75 * exercise_induced_angina
        - 0.022 * (max_heart_rate - 140)         # Lower max HR during stress indicates impairment
        + 0.55 * st_depression
        + 0.50 * num_major_vessels
        + 4.50 * troponin_level
        + np.random.normal(0, 0.95, size=n_samples) # Realistic clinical noise/unmeasured factors
    )
    
    disease_prob = 1 / (1 + np.exp(-log_odds))
    heart_disease = (disease_prob >= 0.50).astype(int)
    
    # Construct DataFrame
    df = pd.DataFrame({
        "patient_id": patient_ids,
        "age": age,
        "gender": gender,
        "height": height,
        "weight": weight,
        "bmi": bmi,
        "smoking_status": smoking_status,
        "alcohol_consumption": alcohol_consumption,
        "physical_activity": physical_activity,
        "family_history": family_history,
        "history_hypertension": history_hypertension,
        "history_diabetes": history_diabetes,
        "previous_heart_conditions": previous_heart_conditions,
        "systolic_bp": systolic_bp,
        "diastolic_bp": diastolic_bp,
        "resting_hr": resting_hr,
        "cholesterol": cholesterol,
        "fasting_blood_sugar": fasting_blood_sugar,
        "oxygen_saturation": oxygen_saturation,
        "ecg_result": ecg_result,
        "chest_pain_type": chest_pain_type,
        "exercise_induced_angina": exercise_induced_angina,
        "max_heart_rate": max_heart_rate,
        "st_depression": st_depression,
        "num_major_vessels": num_major_vessels,
        "troponin_level": troponin_level,
        "heart_disease": heart_disease
    })
    
    # Introduce controlled missingness (realistic 1.5% to 3.5% across certain clinical features)
    # for preprocessing exercises: cholesterol, fasting_blood_sugar, bmi, physical_activity, troponin_level
    missing_cols = ["cholesterol", "fasting_blood_sugar", "bmi", "physical_activity", "troponin_level", "oxygen_saturation"]
    for col in missing_cols:
        mask = np.random.rand(n_samples) < 0.025
        df.loc[mask, col] = np.nan
        
    return df

if __name__ == "__main__":
    df = generate_hospital_dataset(n_samples=2500, random_state=42)
    output_path = "hospital_heart_disease_dataset.csv"
    df.to_csv(output_path, index=False)
    print(f"Dataset generated successfully: {output_path}")
    print(f"Shape: {df.shape}")
    print(f"Target distribution:\n{df['heart_disease'].value_counts(normalize=True)}")
    print(f"Missing values per column:\n{df.isnull().sum()[df.isnull().sum() > 0]}")
