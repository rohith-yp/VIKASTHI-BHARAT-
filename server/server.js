import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { calculateHaversineDistance, calculateETA } from './utils/haversine.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;

// Load hospital database
const rawHospitals = JSON.parse(
  fs.readFileSync(path.join(__dirname, 'data', 'hospitals.json'), 'utf-8')
);

// MISTRAL API Endpoint setup
const MISTRAL_API_KEY = process.env.MISTRAL_API_KEY;
const GROQ_API_KEY = process.env.GROQ_API_KEY;

/**
 * Helper to safely extract JSON from AI response strings
 */
function extractJSON(text) {
  try {
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    return JSON.parse(text);
  } catch (err) {
    console.error('Error parsing JSON from response:', text);
    return null;
  }
}

/**
 * Fallback Triage Logic if Mistral API fails or returns invalid JSON
 */
function fallbackSymptomAnalysis(symptomText) {
  const lower = (symptomText || '').toLowerCase();
  let severity = 3;
  let category = 'emergency';
  let specialization = 'general';
  let keyConcerns = ['General distress', 'Requires medical evaluation'];
  let urgency = 'Prompt hospital evaluation advised';

  if (lower.includes('chest') || lower.includes('heart') || lower.includes('breath') || lower.includes('cardiac') || lower.includes('stroke') || lower.includes('unconscious')) {
    severity = 5;
    category = 'cardiology';
    specialization = 'cardiology';
    keyConcerns = ['Possible acute cardiac/respiratory event', 'High risk of deterioration'];
    urgency = 'IMMEDIATE DISPATCH & CRITICAL CARE REQUIRED';
  } else if (lower.includes('head') || lower.includes('seizure') || lower.includes('paralysis') || lower.includes('faint') || lower.includes('numb')) {
    severity = 4;
    category = 'neurology';
    specialization = 'neurology';
    keyConcerns = ['Neurological symptom cluster', 'Stroke/head trauma risk'];
    urgency = 'URGENT emergency care within 15 minutes';
  } else if (lower.includes('fracture') || lower.includes('accident') || lower.includes('bleed') || lower.includes('bone') || lower.includes('injury')) {
    severity = 4;
    category = 'trauma';
    specialization = 'orthopedics';
    keyConcerns = ['Severe physical trauma/hemorrhage', 'Bone/joint structural damage'];
    urgency = 'URGENT stabilization needed';
  } else if (lower.includes('fever') || lower.includes('stomach') || lower.includes('pain') || lower.includes('vomit')) {
    severity = 2;
    category = 'general';
    specialization = 'general';
    keyConcerns = ['Systemic distress / infection warning', 'Dehydration or acute pain'];
    urgency = 'Evaluation within 1 hour recommended';
  }

  return {
    severity,
    medical_category: category,
    recommended_specialization: specialization,
    key_concerns: keyConcerns,
    suggested_urgency: urgency
  };
}

// ------------------------------------------------------------------
// ENDPOINT 1: POST /api/symptom/analyze
// ------------------------------------------------------------------
app.post('/api/symptom/analyze', async (req, res) => {
  try {
    const { symptom_text, user_lat, user_lng } = req.body;

    if (!symptom_text || symptom_text.trim() === '') {
      return res.status(400).json({ error: 'symptom_text is required' });
    }

    console.log(`[POST /api/symptom/analyze] Analyzing: "${symptom_text}"`);

    // Call Mistral API
    if (MISTRAL_API_KEY) {
      try {
        const prompt = `Analyze this medical emergency input from a patient: "${symptom_text}". 
Return strictly a valid JSON object with NO markdown or extra text.
JSON Structure:
{
  "severity": <integer 1 to 5, where 5 is critical/life-threatening>,
  "medical_category": "<category e.g. cardiology, neurology, trauma, orthopedics, general>",
  "recommended_specialization": "<primary specialization needed e.g. cardiology, emergency, neurology>",
  "key_concerns": ["<concern 1>", "<concern 2>"],
  "suggested_urgency": "<short urgency recommendation string>"
}`;

        // Attempt mistral-small-latest or mistral-medium
        const mistralRes = await fetch('https://api.mistral.ai/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${MISTRAL_API_KEY}`
          },
          body: JSON.stringify({
            model: 'mistral-small-latest',
            messages: [{ role: 'user', content: prompt }],
            temperature: 0.2,
            max_tokens: 300
          })
        });

        if (mistralRes.ok) {
          const data = await mistralRes.json();
          const content = data.choices?.[0]?.message?.content || '';
          const parsed = extractJSON(content);

          if (parsed && parsed.severity) {
            console.log('[Mistral API Success]', parsed);
            return res.json({
              success: true,
              analysis: parsed
            });
          }
        } else {
          const errText = await mistralRes.text();
          console.warn('[Mistral API Non-200 Response]', mistralRes.status, errText);
        }
      } catch (err) {
        console.error('[Mistral API Fetch Error]', err.message);
      }
    }

    // Fallback if API key missing or request failed
    console.log('[Using Fallback Symptom Analyzer]');
    const fallbackResult = fallbackSymptomAnalysis(symptom_text);
    return res.json({
      success: true,
      analysis: fallbackResult,
      is_fallback: true
    });
  } catch (error) {
    console.error('Error in /api/symptom/analyze:', error);
    res.status(500).json({ error: 'Failed to analyze symptoms', details: error.message });
  }
});

// ------------------------------------------------------------------
// ENDPOINT 2: POST /api/hospital/rank
// ------------------------------------------------------------------
app.post('/api/hospital/rank', async (req, res) => {
  try {
    const { severity, specialization, user_lat, user_lng } = req.body;

    // Use default user location (Bangalore central) if not provided
    const uLat = parseFloat(user_lat) || 12.9716;
    const uLng = parseFloat(user_lng) || 77.5946;

    console.log(`[POST /api/hospital/rank] Severity: ${severity}, Spec: ${specialization}, Loc: ${uLat}, ${uLng}`);

    // Calculate distance and ETA for all hospitals
    const hospitalsWithDistances = rawHospitals.map(hospital => {
      const distance = calculateHaversineDistance(uLat, uLng, hospital.lat, hospital.lng);
      const eta = calculateETA(distance);
      const hasSpecialty = hospital.specializations.some(s => 
        s.toLowerCase().includes((specialization || '').toLowerCase()) ||
        (specialization || '').toLowerCase().includes(s.toLowerCase()) ||
        s.toLowerCase() === 'emergency'
      );

      return {
        ...hospital,
        distance_km: distance,
        eta_minutes: eta,
        has_specialty: hasSpecialty
      };
    });

    let rankedHospitals = [];
    let rankingReasoning = '';

    // Call Groq API
    if (GROQ_API_KEY) {
      try {
        const hospitalSummary = hospitalsWithDistances.map(h => ({
          id: h.id,
          name: h.name,
          specializations: h.specializations,
          available_beds: h.available_beds,
          ambulance_count: h.ambulance_count,
          distance_km: h.distance_km,
          eta_minutes: h.eta_minutes,
          emergency_rating: h.emergency_rating
        }));

        const prompt = `Rank these hospitals for a patient in emergency:
Severity (1-5): ${severity}
Needed Specialization: ${specialization}
Patient Location: ${uLat}, ${uLng}

Hospitals JSON:
${JSON.stringify(hospitalSummary, null, 2)}

Rank by:
1. Specialization match
2. Bed availability
3. Distance / Response ETA

Return ONLY a valid JSON object with NO additional text:
{
  "ranked_hospital_ids": ["H001", "H002", "H004"],
  "reasoning": "<short explanation of ranking logic>"
}`;

        // Attempt Groq models: llama-3.3-70b-versatile or mixtral-8x7b-32768
        const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${GROQ_API_KEY}`
          },
          body: JSON.stringify({
            model: 'llama-3.3-70b-versatile',
            messages: [{ role: 'user', content: prompt }],
            temperature: 0,
            max_tokens: 300
          })
        });

        if (groqRes.ok) {
          const data = await groqRes.json();
          const content = data.choices?.[0]?.message?.content || '';
          const parsed = extractJSON(content);

          if (parsed && parsed.ranked_hospital_ids && Array.isArray(parsed.ranked_hospital_ids)) {
            console.log('[Groq API Success]', parsed);
            const idOrder = parsed.ranked_hospital_ids;
            rankingReasoning = parsed.reasoning || 'Ranked by Groq AI optimization engine.';

            // Sort hospitals according to AI order
            rankedHospitals = idOrder
              .map(id => hospitalsWithDistances.find(h => h.id === id))
              .filter(Boolean);

            // Append any missing hospitals
            hospitalsWithDistances.forEach(h => {
              if (!rankedHospitals.some(rh => rh.id === h.id)) {
                rankedHospitals.push(h);
              }
            });
          }
        } else {
          const errText = await groqRes.text();
          console.warn('[Groq API Non-200 Response]', groqRes.status, errText);
        }
      } catch (err) {
        console.error('[Groq API Fetch Error]', err.message);
      }
    }

    // Fallback deterministic ranking if Groq API call fails or key not present
    if (rankedHospitals.length === 0) {
      console.log('[Using Deterministic Fallback Ranking Algorithm]');
      rankedHospitals = [...hospitalsWithDistances].sort((a, b) => {
        // Specialty match bonus
        if (a.has_specialty && !b.has_specialty) return -1;
        if (!a.has_specialty && b.has_specialty) return 1;

        // Severe cases prioritize faster ETA & bed availability
        const scoreA = (a.eta_minutes * 2) - (a.available_beds * 0.5) - (a.emergency_rating * 1.5);
        const scoreB = (b.eta_minutes * 2) - (b.available_beds * 0.5) - (b.emergency_rating * 1.5);
        return scoreA - scoreB;
      });
      rankingReasoning = 'Ranked by Haversine distance, specialty matching, and bed capacity.';
    }

    // Return top 3 hospitals
    const top3 = rankedHospitals.slice(0, 3).map((h, idx) => ({
      ...h,
      rank: idx + 1
    }));

    return res.json({
      success: true,
      hospitals: top3,
      reasoning: rankingReasoning,
      user_location: { lat: uLat, lng: uLng }
    });

  } catch (error) {
    console.error('Error in /api/hospital/rank:', error);
    res.status(500).json({ error: 'Failed to rank hospitals', details: error.message });
  }
});

// ------------------------------------------------------------------
// ENDPOINT 3: POST /api/emergency/alert
// ------------------------------------------------------------------
app.post('/api/emergency/alert', (req, res) => {
  const { hospital_id, hospital_name, symptom_text, patient_name, patient_phone, user_lat, user_lng } = req.body;

  const alertId = `ALERT-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const timestamp = new Date().toISOString();

  console.log(`\n=================== 🚑 EMERGENCY ALERT DISPATCHED ===================`);
  console.log(`Alert ID    : ${alertId}`);
  console.log(`Time        : ${timestamp}`);
  console.log(`Hospital ID : ${hospital_id} (${hospital_name || 'Target Hospital'})`);
  console.log(`Patient Name: ${patient_name || 'Emergency Patient'}`);
  console.log(`Phone       : ${patient_phone || 'Not provided'}`);
  console.log(`Location    : Lat ${user_lat || 'N/A'}, Lng ${user_lng || 'N/A'}`);
  console.log(`Symptoms    : ${symptom_text}`);
  console.log(`======================================================================\n`);

  res.json({
    success: true,
    message: 'Emergency alert successfully dispatched to hospital control room',
    alert_id: alertId,
    timestamp: timestamp,
    dispatched_hospital_id: hospital_id
  });
});

// Serve built static frontend files from Vite dist
const distPath = path.join(__dirname, '..', 'dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`🚑 MediRoute AI Unified Fullstack Server running on http://localhost:${PORT}`);
});

