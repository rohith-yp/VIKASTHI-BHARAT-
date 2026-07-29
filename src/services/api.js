import axios from 'axios';

const API_BASE = '/api';

export async function analyzeSymptoms(symptomText, lat, lng) {
  try {
    const response = await axios.post(`${API_BASE}/symptom/analyze`, {
      symptom_text: symptomText,
      user_lat: lat,
      user_lng: lng,
    });
    return response.data;
  } catch (error) {
    console.error('Error analyzing symptoms:', error);
    throw error;
  }
}

export async function rankHospitals(severity, specialization, lat, lng) {
  try {
    const response = await axios.post(`${API_BASE}/hospital/rank`, {
      severity,
      specialization,
      user_lat: lat,
      user_lng: lng,
    });
    return response.data;
  } catch (error) {
    console.error('Error ranking hospitals:', error);
    throw error;
  }
}

export async function sendEmergencyAlert(alertData) {
  try {
    const response = await axios.post(`${API_BASE}/emergency/alert`, alertData);
    return response.data;
  } catch (error) {
    console.error('Error sending emergency alert:', error);
    throw error;
  }
}
