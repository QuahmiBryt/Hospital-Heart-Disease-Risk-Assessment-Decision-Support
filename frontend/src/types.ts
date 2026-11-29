export interface DashboardMetrics {
  dataset_summary: {
    total_patients: number;
    positive_count: number;
    negative_count: number;
    prevalence_percent: number;
    data_notice: string;
  };
  model_performance_summary: {
    selected_model: string;
    accuracy: number;
    recall: number;
    specificity: number;
    roc_auc: number;
    f1_score: number;
  };
  charts: {
    age_groups: Record<string, number>;
    gender_stats: {
      male_total: number;
      male_positive: number;
      female_total: number;
      female_positive: number;
    };
    static_chart_urls: string[];
  };
}

export interface PatientFormState {
  patient_id?: string;
  age: number;
  gender: number;
  height: number;
  weight: number;
  smoking_status: number;
  alcohol_consumption: number;
  physical_activity: number;
  family_history: number;
  history_hypertension: number;
  history_diabetes: number;
  previous_heart_conditions: number;
  systolic_bp: number;
  diastolic_bp: number;
  resting_hr: number;
  cholesterol: number;
  fasting_blood_sugar: number;
  oxygen_saturation: number;
  ecg_result: number;
  chest_pain_type: number;
  exercise_induced_angina: number;
  max_heart_rate: number;
  st_depression: number;
  num_major_vessels: number;
  troponin_level: number;
}

export interface PredictionResult {
  patient_id: string;
  assessment_date: string;
  predicted_class: number;
  predicted_label: string;
  estimated_probability: number;
  risk_category: string;
  color_theme: 'emerald' | 'amber' | 'rose';
  derived_bmi: number;
  risk_drivers: string[];
  clinical_explanation: string;
  threshold_guidance: {
    lower_risk: string;
    moderate_risk: string;
    higher_risk: string;
  };
  disclaimer: string;
}

export interface PredictionHistoryItem {
  id: number;
  patient_id: string;
  assessment_date: string;
  age: number;
  gender: string;
  systolic_bp: number;
  cholesterol: number;
  chest_pain_type: string;
  predicted_class: number;
  estimated_probability: number;
  risk_category: string;
  primary_drivers: string[];
}

export interface ModelPerformanceData {
  model_comparison: Record<string, {
    accuracy: number;
    precision: number;
    recall: number;
    specificity: number;
    f1_score: number;
    roc_auc: number;
    confusion_matrix: {
      tn: number;
      fp: number;
      fn: number;
      tp: number;
    };
  }>;
  selected_model: string;
  selection_rationale: string;
  roc_data: Record<string, {
    fpr: number[];
    tpr: number[];
    auc: number;
  }>;
  features: {
    numerical: string[];
    categorical: string[];
    all: string[];
  };
  risk_thresholds: Record<string, string>;
}
