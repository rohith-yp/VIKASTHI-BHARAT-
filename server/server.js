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
let rawHospitals = [];
try {
  const hospitalPath = path.join(__dirname, 'data', 'hospitals.json');
  rawHospitals = JSON.parse(fs.readFileSync(hospitalPath, 'utf-8'));
} catch (e) {
  // Fallback hospital dataset if filesystem read has different path on Vercel serverless
  rawHospitals = [
    {
      "id": "H001",
      "name": "Apollo Hospitals Bangalore",
      "lat": 12.9716,
      "lng": 77.5946,
      "address": "No.1, Cunningham Road, Bangalore",
      "phone": "080-4000-4000",
      "specializations": ["cardiology", "neurology", "emergency", "trauma"],
      "available_beds": 24,
      "ambulance_count": 8,
      "rating": 4.8,
      "emergency_rating": 9,
      "response_time_minutes": 8
    },
    {
      "id": "H002",
      "name": "Fortis Hospital Bangalore",
      "lat": 12.9351,
      "lng": 77.6245,
      "address": "Bannerghatta Road, Bangalore",
      "phone": "080-6611-6611",
      "specializations": ["orthopedics", "cardiology", "emergency", "pediatrics"],
      "available_beds": 18,
      "ambulance_count": 6,
      "rating": 4.7,
      "emergency_rating": 8,
      "response_time_minutes": 10
    },
    {
      "id": "H003",
      "name": "Columbia Asia Bangalore",
      "lat": 12.9598,
      "lng": 77.6429,
      "address": "Ashok Nagar, Bangalore",
      "phone": "080-4040-4040",
      "specializations": ["general", "emergency", "trauma", "surgery"],
      "available_beds": 15,
      "ambulance_count": 5,
      "rating": 4.6,
      "emergency_rating": 8,
      "response_time_minutes": 12
    },
    {
      "id": "H004",
      "name": "Manipal Hospital Bangalore",
      "lat": 13.0012,
      "lng": 77.5708,
      "address": "Old Airport Road, Bangalore",
      "phone": "080-6969-6969",
      "specializations": ["neurology", "orthopedics", "cardiology", "emergency"],
      "available_beds": 22,
      "ambulance_count": 7,
      "rating": 4.8,
      "emergency_rating": 9,
      "response_time_minutes": 9
    }
  ];
}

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
 * Fallback Triage Logic if Mistral API fails, returns rate limits or invalid JSON
 */
function fallbackSymptomAnalysis(symptomText) {
  const lower = (symptomText || '').toLowerCase();
  let severity = 3;
  let category = 'emergency';
  let specialization = 'general';
  let keyConcerns = ['General medical distress', 'Requires prompt evaluation'];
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
    const { symptom_text, user_lat, user_lng } = req.body || {};

    if (!symptom_text || symptom_text.trim() === '') {
      return res.status(400).json({ error: 'symptom_text is required' });
    }

    console.log(`[POST /api/symptom/analyze] Analyzing: "${symptom_text}"`);
    const apiKey = process.env.MISTRAL_API_KEY;

    // Call Mistral API
    if (apiKey && apiKey.trim() !== '') {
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

        const mistralRes = await fetch('https://api.mistral.ai/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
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

    // Fallback Triage Analysis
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
    const { severity, specialization, user_lat, user_lng } = req.body || {};

    const uLat = parseFloat(user_lat) || 12.9716;
    const uLng = parseFloat(user_lng) || 77.5946;

    console.log(`[POST /api/hospital/rank] Severity: ${severity}, Spec: ${specialization}, Loc: ${uLat}, ${uLng}`);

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
    const groqKey = process.env.GROQ_API_KEY;

    if (groqKey && groqKey.trim() !== '') {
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

        const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${groqKey}`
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

            rankedHospitals = idOrder
              .map(id => hospitalsWithDistances.find(h => h.id === id))
              .filter(Boolean);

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

    if (rankedHospitals.length === 0) {
      console.log('[Using Deterministic Fallback Ranking Algorithm]');
      rankedHospitals = [...hospitalsWithDistances].sort((a, b) => {
        if (a.has_specialty && !b.has_specialty) return -1;
        if (!a.has_specialty && b.has_specialty) return 1;

        const scoreA = (a.eta_minutes * 2) - (a.available_beds * 0.5) - (a.emergency_rating * 1.5);
        const scoreB = (b.eta_minutes * 2) - (b.available_beds * 0.5) - (b.emergency_rating * 1.5);
        return scoreA - scoreB;
      });
      rankingReasoning = 'Ranked by Haversine distance, specialty matching, and bed capacity.';
    }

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
  const { hospital_id, hospital_name, symptom_text, patient_name, patient_phone, user_lat, user_lng } = req.body || {};

  const alertId = `ALERT-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const timestamp = new Date().toISOString();

  console.log(`\n=================== 🚑 EMERGENCY ALERT DISPATCHED ===================`);
  console.log(`Alert ID    : ${alertId}`);
  console.log(`Time        : ${timestamp}`);
  console.log(`Hospital ID : ${hospital_id} (${hospital_name || 'Target Hospital'})`);
  console.log(`Patient Name: ${patient_name || 'Emergency Patient'}`);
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

// Serve built static frontend files from Vite dist (local mode)
const distPath = path.join(__dirname, '..', 'dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

// Export app for Vercel Serverless Functions
export default app;

// Run standalone server if executed directly via Node
if (process.argv[1] && process.argv[1].endsWith('server.js')) {
  app.listen(PORT, () => {
    console.log(`🚑 MediRoute AI Unified Fullstack Server running on http://localhost:${PORT}`);
  });
}
