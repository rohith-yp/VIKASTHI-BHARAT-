/**
 * Web Speech Synthesis (Text-to-Speech) service for emergency audio guidance
 */

let synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
let currentUtterance = null;

export function speakText(text, onEnd = null) {
  if (!synth) {
    console.warn('Speech synthesis not supported on this browser.');
    return;
  }

  // Cancel any ongoing speech
  synth.cancel();

  if (!text || text.trim() === '') return;

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = 0.95; // Slightly calmer, clear rate for emergency guidance
  utterance.pitch = 1.0;

  // Try to find Indian English voice or clear female/male English voice
  const voices = synth.getVoices();
  const indianVoice = voices.find(v => v.lang.includes('en-IN') || v.name.includes('India'));
  const englishVoice = voices.find(v => v.lang.startsWith('en'));

  if (indianVoice) {
    utterance.voice = indianVoice;
  } else if (englishVoice) {
    utterance.voice = englishVoice;
  }

  if (onEnd) {
    utterance.onend = onEnd;
  }

  currentUtterance = utterance;
  synth.speak(utterance);
}

export function stopSpeech() {
  if (synth) {
    synth.cancel();
  }
}

export function isSpeaking() {
  return synth ? synth.speaking : false;
}
