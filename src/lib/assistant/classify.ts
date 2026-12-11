/**
 * Spots emergencies and medical questions in any of the app's languages, so
 * 108 and 112 are shown first and no medical advice is given (SPEC.md › AI
 * ASSISTANT). Runs on the phone too, so it works with no signal.
 */
const EMERGENCY = [
  // English
  "emergency", "ambulance", "accident", "bleeding", "unconscious", "fainted", "heart attack",
  "snake", "labour", "labor pain", "delivery pain", "fire", "drowning", "injured", "injury", "can't breathe", "cannot breathe", "not breathing", "dying",
  // Hindi
  "आपात", "इमरजेंसी", "एम्बुलेंस", "एंबुलेंस", "दुर्घटना", "खून", "बेहोश", "सांप", "साँप", "प्रसव",
  "आग लग", "डूब", "घायल", "सांस नहीं", "बचाओ",
  // Marathi
  "आणीबाणी", "रुग्णवाहिका", "अपघात", "रक्त", "बेशुद्ध", "सर्पदंश", "साप चाव", "बाळंतपण", "बुड", "जखमी",
  "श्वास", "वाचवा",
  // Konkani
  "आपत्कालीन", "रगत", "सोरोप", "हुंवार", "जखम",
];

const MEDICAL = [
  "medicine", "tablet", "dose", "dosage", "symptom", "fever", "treatment", "cure", "pain", "pregnant",
  "दवा", "दवाई", "गोली", "बुखार", "इलाज", "दर्द", "लक्षण", "गर्भ",
  "औषध", "गोळी", "ताप", "उपचार", "वेदना", "दुखणे",
  "वखद", "दुखप", "जोर",
];

function has(text: string, words: string[]) {
  const t = text.toLowerCase();
  return words.some((w) => t.includes(w));
}

export function classifyQuestion(text: string) {
  return { emergency: has(text, EMERGENCY), medical: has(text, MEDICAL) };
}
