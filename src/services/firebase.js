import { initializeApp } from 'firebase/app';
import { getFirestore, collection, addDoc, getDocs, query, orderBy } from 'firebase/firestore';

const LOCAL_STORAGE_KEY = 'mediroute_emergency_history';

// Parse config from environment or use dummy if empty
let firebaseConfig = {};
try {
  if (import.meta.env.VITE_FIREBASE_CONFIG) {
    firebaseConfig = JSON.parse(import.meta.env.VITE_FIREBASE_CONFIG);
  }
} catch (e) {
  console.warn('Firebase config parse error, using localStorage fallback');
}

let db = null;
if (firebaseConfig.apiKey) {
  try {
    const app = initializeApp(firebaseConfig);
    db = getFirestore(app);
    console.log('Firebase initialized successfully');
  } catch (err) {
    console.warn('Firebase init failed, fallback to localStorage', err);
  }
}

/**
 * Save an emergency record
 */
export async function saveEmergencyRecord(record) {
  const item = {
    ...record,
    id: record.id || `EMG-${Date.now()}`,
    timestamp: record.timestamp || new Date().toISOString(),
    status: record.status || '✓ Completed'
  };

  // Try Firebase Firestore if configured
  if (db) {
    try {
      await addDoc(collection(db, 'emergencies'), item);
      console.log('Saved record to Firestore');
      return item;
    } catch (err) {
      console.warn('Error saving to Firestore, writing to localStorage:', err);
    }
  }

  // Fallback to localStorage
  try {
    const existing = JSON.parse(localStorage.getItem(LOCAL_STORAGE_KEY) || '[]');
    existing.unshift(item);
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(existing));
    console.log('Saved record to localStorage');
  } catch (err) {
    console.error('LocalStorage write error:', err);
  }

  return item;
}

/**
 * Fetch emergency history
 */
export async function getEmergencyHistory() {
  if (db) {
    try {
      const q = query(collection(db, 'emergencies'), orderBy('timestamp', 'desc'));
      const querySnapshot = await getDocs(q);
      const docs = [];
      querySnapshot.forEach((doc) => {
        docs.push({ id: doc.id, ...doc.data() });
      });
      if (docs.length > 0) return docs;
    } catch (err) {
      console.warn('Firestore fetch failed, reading localStorage:', err);
    }
  }

  // LocalStorage read fallback
  try {
    const stored = JSON.parse(localStorage.getItem(LOCAL_STORAGE_KEY) || '[]');
    return stored;
  } catch (err) {
    console.error('Error loading history from localStorage:', err);
    return [];
  }
}
