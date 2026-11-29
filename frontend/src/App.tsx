import React, { useState, useEffect } from 'react';
import {
  Activity,
  UserCheck,
  AlertTriangle,
  Database,
  BarChart2,
  History,
  Heart,
  Info,
  Download,
  Search,
  CheckCircle2,
  Stethoscope,
  TrendingUp,
  Users
} from 'lucide-react';
import type {
  DashboardMetrics,
  PatientFormState,
  PredictionResult,
  PredictionHistoryItem,
  ModelPerformanceData
} from './types';

export default function App() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'assessment' | 'history' | 'dataset' | 'performance'>('dashboard');
  
  // Dashboard state
  const [dashboardData, setDashboardData] = useState<DashboardMetrics | null>(null);
  const [, setDashboardLoading] = useState(true);

  // Model Performance state
  const [performanceData, setPerformanceData] = useState<ModelPerformanceData | null>(null);

  // Prediction History state
  const [historyItems, setHistoryItems] = useState<PredictionHistoryItem[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  // Dataset Explorer state
  const [datasetRecords, setDatasetRecords] = useState<any[]>([]);
  const [datasetPage, setDatasetPage] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [diseaseFilter, setDiseaseFilter] = useState<string>('all');
  const [datasetStats, setDatasetStats] = useState<any>(null);
  const [datasetLoading, setDatasetLoading] = useState(false);

  // Patient Assessment Form state
  const initialFormState: PatientFormState = {
    patient_id: '',
    age: 58,
    gender: 1, // Male
    height: 174,
    weight: 84,
    smoking_status: 1, // Former
    alcohol_consumption: 1, // Moderate
    physical_activity: 1, // Light
    family_history: 1,
    history_hypertension: 1,
    history_diabetes: 0,
    previous_heart_conditions: 0,
    systolic_bp: 142,
    diastolic_bp: 88,
    resting_hr: 76,
    cholesterol: 238,
    fasting_blood_sugar: 112,
    oxygen_saturation: 97.5,
    ecg_result: 1, // ST-T wave
    chest_pain_type: 0, // Typical Angina
    exercise_induced_angina: 1,
    max_heart_rate: 138,
    st_depression: 1.8,
    num_major_vessels: 1,
    troponin_level: 0.038
  };

  const [formData, setFormData] = useState<PatientFormState>(initialFormState);
  const [submittingPrediction, setSubmittingPrediction] = useState(false);
  const [predictionResult, setPredictionResult] = useState<PredictionResult | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // Fetch Dashboard & Performance on initial mount
  useEffect(() => {
    fetchDashboard();
    fetchPerformance();
  }, []);

  const fetchDashboard = async () => {
    try {
      setDashboardLoading(true);
      const res = await fetch('/api/dashboard');
      if (!res.ok) throw new Error('Failed to load dashboard metrics');
      const data = await res.json();
      setDashboardData(data);
    } catch (err) {
      console.error(err);
    } finally {
      setDashboardLoading(false);
    }
  };

  const fetchPerformance = async () => {
    try {
      const res = await fetch('/api/model-performance');
      if (res.ok) {
        const data = await res.json();
        setPerformanceData(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchHistory = async () => {
    try {
      setHistoryLoading(true);
      const res = await fetch('/api/prediction-history?limit=50');
      if (res.ok) {
        const data = await res.json();
        setHistoryItems(data.history);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setHistoryLoading(false);
    }
  };

  const fetchDataset = async () => {
    try {
      setDatasetLoading(true);
      let url = `/api/dataset?page=${datasetPage}&page_size=12`;
      if (searchQuery.trim()) url += `&search=${encodeURIComponent(searchQuery.trim())}`;
      if (diseaseFilter !== 'all') url += `&disease_filter=${diseaseFilter}`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setDatasetRecords(data.data);
        setTotalRecords(data.total_records);
        setTotalPages(data.total_pages);
        setDatasetStats(data.statistics);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setDatasetLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'history') fetchHistory();
    if (activeTab === 'dataset') fetchDataset();
  }, [activeTab, datasetPage, diseaseFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setDatasetPage(1);
    fetchDataset();
  };

  const handleInputChange = (field: keyof PatientFormState, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: typeof value === 'string' && !isNaN(Number(value)) && field !== 'patient_id' ? Number(value) : value
    }));
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmittingPrediction(true);

    try {
      const res = await fetch('/api/predict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      if (!res.ok) {
        const errDetail = await res.json();
        throw new Error(errDetail.detail || 'Prediction failed');
      }
      const result: PredictionResult = await res.json();
      setPredictionResult(result);
    } catch (err: any) {
      setFormError(err.message || 'Error occurred while contacting prediction engine');
    } finally {
      setSubmittingPrediction(false);
    }
  };

  const calculatedBMI = formData.height > 0 ? (formData.weight / ((formData.height / 100) ** 2)).toFixed(1) : '0';

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-800">
      {/* Top Header / Hospital Navigation */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <div className="bg-gradient-to-tr from-blue-700 to-teal-500 p-2.5 rounded-xl shadow-md text-white flex items-center justify-center">
                <Heart className="w-6 h-6 stroke-[2.5]" />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <span className="text-xl font-bold tracking-tight text-slate-900">CardioRisk <span className="text-blue-600">AI</span></span>
                  <span className="bg-blue-50 text-blue-700 text-xs font-semibold px-2 py-0.5 rounded-full border border-blue-200">
                    Clinical Prototype
                  </span>
                </div>
                <p className="text-xs text-slate-500 hidden sm:block">Hospital Heart Disease Risk Assessment & Decision Support</p>
              </div>
            </div>

            {/* Navigation Tabs */}
            <nav className="flex space-x-1 sm:space-x-2">
              <button
                onClick={() => setActiveTab('dashboard')}
                className={`flex items-center space-x-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  activeTab === 'dashboard'
                    ? 'bg-blue-50 text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Activity className="w-4 h-4" />
                <span className="hidden md:inline">Dashboard</span>
              </button>
              <button
                onClick={() => setActiveTab('assessment')}
                className={`flex items-center space-x-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  activeTab === 'assessment'
                    ? 'bg-blue-50 text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Stethoscope className="w-4 h-4" />
                <span>Patient Assessment</span>
              </button>
              <button
                onClick={() => setActiveTab('history')}
                className={`flex items-center space-x-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  activeTab === 'history'
                    ? 'bg-blue-50 text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <History className="w-4 h-4" />
                <span className="hidden md:inline">Prediction History</span>
              </button>
              <button
                onClick={() => setActiveTab('dataset')}
                className={`flex items-center space-x-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  activeTab === 'dataset'
                    ? 'bg-blue-50 text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Database className="w-4 h-4" />
                <span className="hidden md:inline">Dataset Explorer</span>
              </button>
              <button
                onClick={() => setActiveTab('performance')}
                className={`flex items-center space-x-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  activeTab === 'performance'
                    ? 'bg-blue-50 text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <BarChart2 className="w-4 h-4" />
                <span className="hidden md:inline">Model Evaluation</span>
              </button>
            </nav>
          </div>
        </div>
      </header>

      {/* Clinical Disclaimer Banner */}
      <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2 text-xs flex items-center justify-between">
        <div className="max-w-7xl mx-auto flex items-center space-x-2">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
          <span>
            <strong>RESEARCH & EDUCATIONAL DEMO:</strong> Built with synthetic hospital data. Not clinically validated for diagnostic decisions.
          </span>
        </div>
      </div>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 grow w-full">
        {/* ========================================================= */}
        {/* TAB 1: DASHBOARD                                         */}
        {/* ========================================================= */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Clinical Executive Dashboard</h1>
                <p className="text-sm text-slate-500">Cohort overview, risk prevalence indicators, and screening model telemetry</p>
              </div>
              <button
                onClick={() => setActiveTab('assessment')}
                className="inline-flex items-center justify-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium text-sm transition-all shadow-sm"
              >
                <Stethoscope className="w-4 h-4" />
                <span>New Patient Assessment</span>
              </button>
            </div>

            {/* Metric Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Patients</p>
                  <p className="text-2xl font-bold text-slate-900 mt-1">
                    {dashboardData?.dataset_summary.total_patients.toLocaleString() || '2,500'}
                  </p>
                  <span className="text-xs text-teal-600 font-medium">Synthetic Hospital Cohort</span>
                </div>
                <div className="bg-blue-50 p-3 rounded-lg text-blue-600">
                  <Users className="w-6 h-6" />
                </div>
              </div>

              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Heart Disease Prevalence</p>
                  <p className="text-2xl font-bold text-rose-600 mt-1">
                    {dashboardData?.dataset_summary.prevalence_percent || '41.0'}%
                  </p>
                  <span className="text-xs text-slate-500">
                    {dashboardData?.dataset_summary.positive_count} Positive / {dashboardData?.dataset_summary.negative_count} Negative
                  </span>
                </div>
                <div className="bg-rose-50 p-3 rounded-lg text-rose-600">
                  <Heart className="w-6 h-6" />
                </div>
              </div>

              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Screening Sensitivity (Recall)</p>
                  <p className="text-2xl font-bold text-emerald-600 mt-1">
                    {((dashboardData?.model_performance_summary.recall || 0.8244) * 100).toFixed(1)}%
                  </p>
                  <span className="text-xs text-slate-500">Minimizes False Negatives</span>
                </div>
                <div className="bg-emerald-50 p-3 rounded-lg text-emerald-600">
                  <UserCheck className="w-6 h-6" />
                </div>
              </div>

              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">ROC-AUC Discriminability</p>
                  <p className="text-2xl font-bold text-blue-600 mt-1">
                    {(dashboardData?.model_performance_summary.roc_auc || 0.9489).toFixed(3)}
                  </p>
                  <span className="text-xs text-slate-500">
                    Model: {dashboardData?.model_performance_summary.selected_model || 'Logistic Regression'}
                  </span>
                </div>
                <div className="bg-blue-50 p-3 rounded-lg text-blue-600">
                  <TrendingUp className="w-6 h-6" />
                </div>
              </div>
            </div>

            {/* Exploratory Data Analysis & Visualizations Showcase */}
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Hospital Cohort Exploratory Data Analysis (EDA)</h2>
                  <p className="text-xs text-slate-500">Clinical distributions, cardiovascular correlations, and demographic trends</p>
                </div>
                <span className="text-xs bg-slate-100 text-slate-700 font-medium px-2.5 py-1 rounded-md">
                  N = 2,500 Records
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="border border-slate-100 rounded-lg p-3 bg-slate-50/50">
                  <img
                    src="/static/charts/eda_target_distribution.png"
                    alt="Heart Disease Distribution"
                    className="w-full h-auto rounded-md shadow-xs"
                  />
                  <div className="mt-2 text-xs text-slate-600">
                    <strong>Prevalence Distribution:</strong> Realistic hospital consultation ratio reflecting 41.0% confirmed cardiovascular pathology cases versus 59.0% negative controls.
                  </div>
                </div>

                <div className="border border-slate-100 rounded-lg p-3 bg-slate-50/50">
                  <img
                    src="/static/charts/eda_age_distribution.png"
                    alt="Age Distribution by Status"
                    className="w-full h-auto rounded-md shadow-xs"
                  />
                  <div className="mt-2 text-xs text-slate-600">
                    <strong>Age Breakdown:</strong> Higher density of positive outcomes in patients aged 55 to 75, with realistic overlap and variability across younger demographics.
                  </div>
                </div>

                <div className="border border-slate-100 rounded-lg p-3 bg-slate-50/50">
                  <img
                    src="/static/charts/eda_chol_bp_distribution.png"
                    alt="Systolic BP vs Cholesterol"
                    className="w-full h-auto rounded-md shadow-xs"
                  />
                  <div className="mt-2 text-xs text-slate-600">
                    <strong>Blood Pressure & Cholesterol:</strong> Clustered elevation patterns in systolic BP and total cholesterol among positive cardiovascular cases.
                  </div>
                </div>

                <div className="border border-slate-100 rounded-lg p-3 bg-slate-50/50">
                  <img
                    src="/static/charts/eda_correlation_heatmap.png"
                    alt="Feature Correlation Heatmap"
                    className="w-full h-auto rounded-md shadow-xs"
                  />
                  <div className="mt-2 text-xs text-slate-600">
                    <strong>Multivariate Correlation Matrix:</strong> Prominent clinical correlations between ST depression, troponin, major vessels, hypertension, and target disease state.
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 2: PATIENT REGISTRATION & ASSESSMENT                 */}
        {/* ========================================================= */}
        {activeTab === 'assessment' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Assessment Input Form */}
            <div className="lg:col-span-7 space-y-6">
              <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs">
                <div className="border-b border-slate-100 pb-4 mb-5 flex justify-between items-center">
                  <div>
                    <h2 className="text-xl font-bold text-slate-900">Patient Clinical Assessment</h2>
                    <p className="text-xs text-slate-500">Enter demographic, vitals, lifestyle, and diagnostic laboratory findings</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFormData(initialFormState)}
                    className="text-xs text-blue-600 hover:text-blue-800 font-medium"
                  >
                    Reset Defaults
                  </button>
                </div>

                {formError && (
                  <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-sm flex items-center space-x-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                <form onSubmit={handleFormSubmit} className="space-y-6">
                  {/* Section A: Demographics */}
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-blue-700 bg-blue-50 px-2.5 py-1 rounded inline-block mb-3">
                      A. Patient Demographics & Anthropometrics
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Patient ID (Optional)</label>
                        <input
                          type="text"
                          value={formData.patient_id || ''}
                          onChange={e => handleInputChange('patient_id', e.target.value)}
                          placeholder="e.g. HOSP-12044"
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Age (Years)</label>
                        <input
                          type="number"
                          min="18"
                          max="110"
                          value={formData.age}
                          onChange={e => handleInputChange('age', e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Biological Gender</label>
                        <select
                          value={formData.gender}
                          onChange={e => handleInputChange('gender', e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                        >
                          <option value={1}>Male</option>
                          <option value={0}>Female</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Height (cm)</label>
                        <input
                          type="number"
                          step="0.1"
                          value={formData.height}
                          onChange={e => handleInputChange('height', e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Weight (kg)</label>
                        <input
                          type="number"
                          step="0.1"
                          value={formData.weight}
                          onChange={e => handleInputChange('weight', e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Calculated BMI</label>
                        <div className="w-full px-3 py-2 text-sm bg-slate-100 border border-slate-200 rounded-lg font-semibold text-slate-800">
                          {calculatedBMI} kg/m²
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Section B: Medical History & Lifestyle */}
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-blue-700 bg-blue-50 px-2.5 py-1 rounded inline-block mb-3">
                      B. Medical History & Lifestyle Profile
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Smoking Status</label>
                        <select
                          value={formData.smoking_status}
                          onChange={e => handleInputChange('smoking_status', e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                        >
                          <option value={0}>Never Smoked</option>
                          <option value={1}>Former Smoker</option>
                          <option value={2}>Current Smoker</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Alcohol Consumption</label>
                        <select
                          value={formData.alcohol_consumption}
                          onChange={e => handleInputChange('alcohol_consumption', e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                        >
                          <option value={0}>None / Rare</option>
                          <option value={1}>Moderate</option>
                          <option value={2}>Heavy</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Physical Activity</label>
                        <select
                          value={formData.physical_activity}
                          onChange={e => handleInputChange('physical_activity', e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                        >
                          <option value={0}>Sedentary</option>
                          <option value={1}>Light</option>
                          <option value={2}>Moderate</option>
                          <option value={3}>Active</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Family History of CVD</label>
                        <select
                          value={formData.family_history}
                          onChange={e => handleInputChange('family_history', e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                        >
                          <option value={0}>No</option>
                          <option value={1}>Yes (First-degree relative)</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Hypertension History</label>
                        <select
                          value={formData.history_hypertension}
                          onChange={e => handleInputChange('history_hypertension', e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                        >
                          <option value={0}>No</option>
                          <option value={1}>Yes</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Diabetes History</label>
                        <select
                          value={formData.history_diabetes}
                          onChange={e => handleInputChange('history_diabetes', e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                        >
                          <option value={0}>No</option>
                          <option value={1}>Yes</option>
                        </select>
                      </div>

                      <div className="sm:col-span-2 lg:col-span-3">
                        <label className="block text-xs font-medium text-slate-700 mb-1">Previous Heart Conditions / Events</label>
                        <select
                          value={formData.previous_heart_conditions}
                          onChange={e => handleInputChange('previous_heart_conditions', e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                        >
                          <option value={0}>None Reported</option>
                          <option value={1}>Yes (Prior Arrhythmia, Angina Episode, or Ischemic History)</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Section C: Clinical Vitals & Lab Measurements */}
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-blue-700 bg-blue-50 px-2.5 py-1 rounded inline-block mb-3">
                      C. Clinical Vitals & Basic Lab Panels
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Systolic BP (mmHg)</label>
                        <input
                          type="number"
                          value={formData.systolic_bp}
                          onChange={e => handleInputChange('systolic_bp', e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Diastolic BP (mmHg)</label>
                        <input
                          type="number"
                          value={formData.diastolic_bp}
                          onChange={e => handleInputChange('diastolic_bp', e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Resting Heart Rate (bpm)</label>
                        <input
                          type="number"
                          value={formData.resting_hr}
                          onChange={e => handleInputChange('resting_hr', e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Cholesterol (mg/dL)</label>
                        <input
                          type="number"
                          value={formData.cholesterol}
                          onChange={e => handleInputChange('cholesterol', e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Fasting Blood Sugar (mg/dL)</label>
                        <input
                          type="number"
                          value={formData.fasting_blood_sugar}
                          onChange={e => handleInputChange('fasting_blood_sugar', e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">SpO2 Oxygen Saturation (%)</label>
                        <input
                          type="number"
                          step="0.1"
                          value={formData.oxygen_saturation}
                          onChange={e => handleInputChange('oxygen_saturation', e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                          required
                        />
                      </div>
                    </div>
                  </div>

                  {/* Section D: Diagnostic Investigations */}
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-blue-700 bg-blue-50 px-2.5 py-1 rounded inline-block mb-3">
                      D. Specialized Diagnostic & Stress Tests
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Resting ECG Result</label>
                        <select
                          value={formData.ecg_result}
                          onChange={e => handleInputChange('ecg_result', e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                        >
                          <option value={0}>0 - Normal</option>
                          <option value={1}>1 - ST-T Wave Abnormality</option>
                          <option value={2}>2 - Left Ventricular Hypertrophy</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Chest Pain Presentation</label>
                        <select
                          value={formData.chest_pain_type}
                          onChange={e => handleInputChange('chest_pain_type', e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                        >
                          <option value={0}>0 - Typical Angina</option>
                          <option value={1}>1 - Atypical Angina</option>
                          <option value={2}>2 - Non-Anginal Pain</option>
                          <option value={3}>3 - Asymptomatic</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Exercise-Induced Angina</label>
                        <select
                          value={formData.exercise_induced_angina}
                          onChange={e => handleInputChange('exercise_induced_angina', e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                        >
                          <option value={0}>No</option>
                          <option value={1}>Yes</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Max Exercise HR (bpm)</label>
                        <input
                          type="number"
                          value={formData.max_heart_rate}
                          onChange={e => handleInputChange('max_heart_rate', e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">ST Depression Oldpeak (mm)</label>
                        <input
                          type="number"
                          step="0.1"
                          value={formData.st_depression}
                          onChange={e => handleInputChange('st_depression', e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Major Vessels Colored (0-3)</label>
                        <select
                          value={formData.num_major_vessels}
                          onChange={e => handleInputChange('num_major_vessels', e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                        >
                          <option value={0}>0 Vessels</option>
                          <option value={1}>1 Vessel</option>
                          <option value={2}>2 Vessels</option>
                          <option value={3}>3 Vessels</option>
                        </select>
                      </div>

                      <div className="sm:col-span-2 lg:col-span-3">
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Cardiac Troponin Level (ng/mL) <span className="text-slate-400 font-normal">Reference baseline &lt; 0.04</span>
                        </label>
                        <input
                          type="number"
                          step="0.001"
                          value={formData.troponin_level}
                          onChange={e => handleInputChange('troponin_level', e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                          required
                        />
                      </div>
                    </div>
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={submittingPrediction}
                      className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg shadow-sm transition flex items-center justify-center space-x-2 disabled:opacity-50"
                    >
                      {submittingPrediction ? (
                        <>
                          <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          <span>Executing Machine Learning Pipeline...</span>
                        </>
                      ) : (
                        <>
                          <Activity className="w-5 h-5" />
                          <span>Generate Clinical Risk Assessment</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>

            {/* Assessment Result Panel */}
            <div className="lg:col-span-5 space-y-6">
              {predictionResult ? (
                <div className="bg-white rounded-xl border border-slate-200 shadow-md p-6 space-y-6 sticky top-24">
                  <div className="border-b border-slate-100 pb-4 flex justify-between items-start">
                    <div>
                      <span className="text-xs font-semibold text-slate-400">PATIENT ASSESSMENT ID</span>
                      <h3 className="text-lg font-bold text-slate-900">{predictionResult.patient_id}</h3>
                      <p className="text-xs text-slate-500">{predictionResult.assessment_date}</p>
                    </div>

                    <span
                      className={`text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider ${
                        predictionResult.risk_category === 'Higher Estimated Risk'
                          ? 'bg-rose-100 text-rose-800 border border-rose-200'
                          : predictionResult.risk_category === 'Moderate Estimated Risk'
                          ? 'bg-amber-100 text-amber-800 border border-amber-200'
                          : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                      }`}
                    >
                      {predictionResult.risk_category}
                    </span>
                  </div>

                  {/* Probability Gauge & Indicator */}
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 text-center space-y-2">
                    <p className="text-xs text-slate-500 uppercase font-semibold">Model Estimated Probability</p>
                    <div className="text-4xl font-extrabold text-slate-900">
                      {(predictionResult.estimated_probability * 100).toFixed(1)}%
                    </div>
                    
                    {/* Visual Probability Bar */}
                    <div className="w-full bg-slate-200 h-3 rounded-full overflow-hidden mt-2 relative">
                      <div
                        className={`h-full transition-all duration-500 ${
                          predictionResult.estimated_probability > 0.65
                            ? 'bg-rose-500'
                            : predictionResult.estimated_probability >= 0.35
                            ? 'bg-amber-500'
                            : 'bg-emerald-500'
                        }`}
                        style={{ width: `${Math.min(predictionResult.estimated_probability * 100, 100)}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[10px] text-slate-400 font-medium px-1">
                      <span>0% (Low Risk)</span>
                      <span>35% Threshold</span>
                      <span>65% Threshold</span>
                      <span>100% (High Risk)</span>
                    </div>
                  </div>

                  {/* Primary Clinical Drivers */}
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wide">
                      Identified Clinical Drivers & Findings
                    </h4>
                    <ul className="space-y-1.5 text-xs text-slate-600">
                      {predictionResult.risk_drivers.map((driver, idx) => (
                        <li key={idx} className="flex items-start space-x-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-blue-500 mt-0.5 shrink-0" />
                          <span>{driver}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Clinical Synthesis Explanation */}
                  <div className="bg-blue-50/70 border border-blue-100 rounded-lg p-3 text-xs text-blue-900 space-y-1">
                    <div className="flex items-center space-x-1.5 font-semibold text-blue-800">
                      <Info className="w-4 h-4 text-blue-600" />
                      <span>Diagnostic Decision Synthesis</span>
                    </div>
                    <p className="leading-relaxed">{predictionResult.clinical_explanation}</p>
                  </div>

                  {/* Safety & Medical Disclaimer */}
                  <div className="p-3 bg-slate-100 rounded-lg text-[11px] text-slate-500 leading-snug border border-slate-200">
                    <strong>Medical Disclaimer:</strong> {predictionResult.disclaimer}
                  </div>
                </div>
              ) : (
                <div className="bg-white rounded-xl border border-slate-200 p-8 text-center space-y-3">
                  <div className="mx-auto w-12 h-12 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center">
                    <Stethoscope className="w-6 h-6" />
                  </div>
                  <h3 className="text-base font-bold text-slate-800">Awaiting Assessment Submission</h3>
                  <p className="text-xs text-slate-500 max-w-xs mx-auto">
                    Fill in the patient's vitals, medical history, and clinical lab values, then click "Generate Clinical Risk Assessment".
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 3: PREDICTION HISTORY                                 */}
        {/* ========================================================= */}
        {activeTab === 'history' && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Hospital Assessment Audit History</h2>
                <p className="text-xs text-slate-500">Persistent SQLite audit trail of submitted patient evaluations and predictions</p>
              </div>
              <button
                onClick={fetchHistory}
                className="text-xs font-semibold px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition"
              >
                Refresh Log
              </button>
            </div>

            {historyLoading ? (
              <div className="py-12 text-center text-slate-500 text-sm">Loading historical records...</div>
            ) : historyItems.length === 0 ? (
              <div className="py-12 text-center text-slate-500 text-sm">
                No patient assessments have been recorded yet. Perform an assessment from the "Patient Assessment" tab.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-600">
                  <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3">Patient ID</th>
                      <th className="px-4 py-3">Timestamp</th>
                      <th className="px-4 py-3">Demographics</th>
                      <th className="px-4 py-3">BP / Chol</th>
                      <th className="px-4 py-3">Chest Pain</th>
                      <th className="px-4 py-3">Est. Probability</th>
                      <th className="px-4 py-3">Risk Category</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {historyItems.map(item => (
                      <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-4 py-3 font-semibold text-slate-900">{item.patient_id}</td>
                        <td className="px-4 py-3 text-slate-500">{item.assessment_date}</td>
                        <td className="px-4 py-3">{item.age}y / {item.gender}</td>
                        <td className="px-4 py-3">{item.systolic_bp} mmHg / {item.cholesterol} mg/dL</td>
                        <td className="px-4 py-3">{item.chest_pain_type}</td>
                        <td className="px-4 py-3 font-bold text-slate-900">
                          {(item.estimated_probability * 100).toFixed(1)}%
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`px-2.5 py-0.5 rounded-full font-semibold text-[11px] ${
                              item.risk_category === 'Higher Estimated Risk'
                                ? 'bg-rose-100 text-rose-800'
                                : item.risk_category === 'Moderate Estimated Risk'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {item.risk_category}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 4: DATASET EXPLORER                                  */}
        {/* ========================================================= */}
        {activeTab === 'dataset' && (
          <div className="space-y-6">
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Hospital Patient Synthetic Dataset Explorer</h2>
                  <p className="text-xs text-slate-500">2,500 clinical patient observations with laboratory biomarkers and risk factors</p>
                </div>
                <a
                  href="/api/dataset/download"
                  download="hospital_heart_disease_dataset.csv"
                  className="inline-flex items-center space-x-1.5 bg-blue-600 hover:bg-blue-700 text-white px-3.5 py-2 rounded-lg text-xs font-semibold transition"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Full CSV</span>
                </a>
              </div>

              {/* Dataset Quick Summary Chips */}
              {datasetStats && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3 rounded-lg border border-slate-100 text-xs">
                  <div>
                    <span className="text-slate-500 block">Total Patients:</span>
                    <strong className="text-slate-800">{datasetStats.total_records}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Mean Age:</span>
                    <strong className="text-slate-800">{datasetStats.mean_age} years</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Mean SBP:</span>
                    <strong className="text-slate-800">{datasetStats.mean_systolic_bp} mmHg</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Mean Troponin:</span>
                    <strong className="text-slate-800">{datasetStats.mean_troponin} ng/mL</strong>
                  </div>
                </div>
              )}

              {/* Search and Filters */}
              <div className="flex flex-col sm:flex-row items-center gap-3">
                <form onSubmit={handleSearchSubmit} className="flex-1 flex items-center space-x-2 w-full">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      placeholder="Search by Patient ID (e.g. HOSP-10042)..."
                      value={searchQuery}
                      onChange={e => setSearchQuery(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-3.5 py-2 bg-slate-800 text-white rounded-lg text-xs font-medium hover:bg-slate-700"
                  >
                    Search
                  </button>
                </form>

                <div className="flex items-center space-x-2 shrink-0">
                  <span className="text-xs text-slate-500 font-medium">Outcome:</span>
                  <select
                    value={diseaseFilter}
                    onChange={e => {
                      setDiseaseFilter(e.target.value);
                      setDatasetPage(1);
                    }}
                    className="px-2.5 py-2 text-xs border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  >
                    <option value="all">All Patients</option>
                    <option value="1">Heart Disease (1)</option>
                    <option value="0">No Disease (0)</option>
                  </select>
                </div>
              </div>

              {/* Dataset Table */}
              {datasetLoading ? (
                <div className="py-12 text-center text-slate-500 text-sm">Loading dataset records...</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs text-slate-600">
                    <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200">
                      <tr>
                        <th className="px-3 py-2.5">Patient ID</th>
                        <th className="px-3 py-2.5">Age/Sex</th>
                        <th className="px-3 py-2.5">BMI</th>
                        <th className="px-3 py-2.5">BP (Sys/Dia)</th>
                        <th className="px-3 py-2.5">Chol</th>
                        <th className="px-3 py-2.5">FBS</th>
                        <th className="px-3 py-2.5">Max HR</th>
                        <th className="px-3 py-2.5">ST Dep</th>
                        <th className="px-3 py-2.5">Vessels</th>
                        <th className="px-3 py-2.5">Troponin</th>
                        <th className="px-3 py-2.5">Target</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {datasetRecords.map((row, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                          <td className="px-3 py-2 font-medium text-slate-900">{row.patient_id}</td>
                          <td className="px-3 py-2">{row.age}y / {row.gender === 1 ? 'M' : 'F'}</td>
                          <td className="px-3 py-2">{row.bmi}</td>
                          <td className="px-3 py-2">{row.systolic_bp}/{row.diastolic_bp}</td>
                          <td className="px-3 py-2">{row.cholesterol}</td>
                          <td className="px-3 py-2">{row.fasting_blood_sugar}</td>
                          <td className="px-3 py-2">{row.max_heart_rate}</td>
                          <td className="px-3 py-2">{row.st_depression}</td>
                          <td className="px-3 py-2">{row.num_major_vessels}</td>
                          <td className="px-3 py-2 font-mono">{row.troponin_level}</td>
                          <td className="px-3 py-2">
                            <span
                              className={`px-2 py-0.5 rounded font-semibold text-[10px] ${
                                row.heart_disease === 1
                                  ? 'bg-rose-100 text-rose-700'
                                  : 'bg-emerald-100 text-emerald-700'
                              }`}
                            >
                              {row.heart_disease === 1 ? 'Positive (1)' : 'Negative (0)'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Pagination Controls */}
              <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                <span>
                  Showing page {datasetPage} of {totalPages} ({totalRecords} filtered records)
                </span>
                <div className="flex space-x-2">
                  <button
                    disabled={datasetPage <= 1}
                    onClick={() => setDatasetPage(p => Math.max(p - 1, 1))}
                    className="px-3 py-1 border border-slate-200 rounded hover:bg-slate-50 disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <button
                    disabled={datasetPage >= totalPages}
                    onClick={() => setDatasetPage(p => Math.min(p + 1, totalPages))}
                    className="px-3 py-1 border border-slate-200 rounded hover:bg-slate-50 disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 5: MODEL PERFORMANCE & BENCHMARKING                  */}
        {/* ========================================================= */}
        {activeTab === 'performance' && performanceData && (
          <div className="space-y-6">
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-5">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Machine Learning Algorithm Benchmarking</h2>
                <p className="text-xs text-slate-500">
                  Comprehensive evaluation across 6 supervised classification architectures (80% Train, 20% Stratified Test)
                </p>
              </div>

              {/* Model Selection Callout Box */}
              <div className="bg-blue-50 border-l-4 border-blue-600 p-4 rounded-r-lg space-y-1">
                <span className="text-xs font-bold uppercase tracking-wider text-blue-700">
                  Clinical Selection: {performanceData.selected_model}
                </span>
                <p className="text-xs text-blue-950 leading-relaxed">
                  {performanceData.selection_rationale}
                </p>
              </div>

              {/* Comparison Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-600">
                  <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3">Classifier Model</th>
                      <th className="px-4 py-3">Accuracy</th>
                      <th className="px-4 py-3">Precision</th>
                      <th className="px-4 py-3 text-blue-700">Recall (Sensitivity)</th>
                      <th className="px-4 py-3">Specificity</th>
                      <th className="px-4 py-3">F1-Score</th>
                      <th className="px-4 py-3 text-teal-700">ROC-AUC</th>
                      <th className="px-4 py-3">Confusion Matrix (TN/FP/FN/TP)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {Object.entries(performanceData.model_comparison).map(([name, m]) => {
                      const isSelected = name === performanceData.selected_model;
                      return (
                        <tr key={name} className={`transition-colors ${isSelected ? 'bg-blue-50/50 font-medium' : 'hover:bg-slate-50'}`}>
                          <td className="px-4 py-3 text-slate-900 flex items-center space-x-1.5">
                            {isSelected && <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />}
                            <span>{name}</span>
                          </td>
                          <td className="px-4 py-3">{(m.accuracy * 100).toFixed(1)}%</td>
                          <td className="px-4 py-3">{(m.precision * 100).toFixed(1)}%</td>
                          <td className="px-4 py-3 text-blue-700 font-bold">{(m.recall * 100).toFixed(1)}%</td>
                          <td className="px-4 py-3">{(m.specificity * 100).toFixed(1)}%</td>
                          <td className="px-4 py-3">{(m.f1_score * 100).toFixed(1)}%</td>
                          <td className="px-4 py-3 text-teal-700 font-bold">{m.roc_auc.toFixed(3)}</td>
                          <td className="px-4 py-3 font-mono text-[11px] text-slate-500">
                            {m.confusion_matrix.tn} / {m.confusion_matrix.fp} / {m.confusion_matrix.fn} / {m.confusion_matrix.tp}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Evaluation Charts Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-100">
                <div className="border border-slate-100 rounded-lg p-3 bg-slate-50/50">
                  <h4 className="text-xs font-bold text-slate-700 mb-2">Multivariate Metric Comparison</h4>
                  <img
                    src="/static/charts/model_metrics_comparison.png"
                    alt="Model Comparison Bar Chart"
                    className="w-full h-auto rounded-md shadow-xs"
                  />
                  <p className="mt-2 text-xs text-slate-500">
                    Direct visual comparison of Accuracy, Recall, Specificity, and ROC-AUC scores across all 6 models.
                  </p>
                </div>

                <div className="border border-slate-100 rounded-lg p-3 bg-slate-50/50">
                  <h4 className="text-xs font-bold text-slate-700 mb-2">Receiver Operating Characteristic (ROC) Curves</h4>
                  <img
                    src="/static/charts/roc_curves.png"
                    alt="ROC Curves"
                    className="w-full h-auto rounded-md shadow-xs"
                  />
                  <p className="mt-2 text-xs text-slate-500">
                    Trade-off curves between True Positive Rate and False Positive Rate across all decision thresholds.
                  </p>
                </div>
              </div>

              {/* Clinical Metric Rationale Explanation */}
              <div className="bg-slate-50 rounded-lg p-4 border border-slate-200 space-y-2 text-xs text-slate-600">
                <h4 className="font-bold text-slate-800">Healthcare Evaluation Strategy & Clinical Rationale:</h4>
                <ul className="list-disc pl-4 space-y-1">
                  <li>
                    <strong>Sensitivity / Recall Priority:</strong> In cardiology screening, a false negative (missed heart disease) can lead to life-threatening acute ischemic events, whereas a false positive results merely in non-invasive follow-up investigations.
                  </li>
                  <li>
                    <strong>ROC-AUC Discriminability:</strong> Measures how reliably the probabilistic outputs separate diseased from non-diseased individuals independently of arbitrary classification thresholds.
                  </li>
                  <li>
                    <strong>Pipeline Integrity:</strong> Preprocessing transformers (imputers and standard scalers) were fitted exclusively on training splits to prevent subtle data leakage.
                  </li>
                </ul>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-6 text-xs text-slate-500 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="flex items-center space-x-2">
            <Heart className="w-4 h-4 text-rose-500" />
            <span className="font-semibold text-slate-700">CardioRisk AI Hospital Information System</span>
            <span>&bull; Version 1.0</span>
          </div>
          <div className="text-slate-400 text-center sm:text-right">
            Designed for Educational Machine Learning & Clinical Decision Support Research
          </div>
        </div>
      </footer>
    </div>
  );
}
