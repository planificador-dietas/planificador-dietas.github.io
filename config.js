// Configuración pública de Firebase (no es secreta: la seguridad está en las reglas de Firestore).
window.FIREBASE_CONFIG = {
  apiKey: "AIzaSyAu7Fkqgugj_hn9jWzcnTuicczf6h47C0s",
  authDomain: "planificador-dietas-28d8c.firebaseapp.com",
  projectId: "planificador-dietas-28d8c",
  storageBucket: "planificador-dietas-28d8c.firebasestorage.app",
  messagingSenderId: "718006785423",
  appId: "1:718006785423:web:cc63d81c6431248227e7fa"
};

// Clave PÚBLICA de reCAPTCHA v3 para App Check (protege la IA contra abusos; no es secreta).
window.APP_CHECK_KEY = "6LehUE0uAAAAALYccUrww7n6od1E_ux5ESG05rev";
// Modelos de IA (Gemini, nivel gratuito), por orden: si uno está saturado se prueba el siguiente.
window.IA_MODELS = ["gemini-helium", "gemini-3.5-flash-lite", "gemini-3.8-flash"];
