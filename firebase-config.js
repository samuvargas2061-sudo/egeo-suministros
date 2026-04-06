// firebase-config.js
// IMPORTANTE: Reemplaza este objeto con el que te proporcione Google Firebase
// en la configuración de la web app.

const firebaseConfig = {
  apiKey: "AIzaSyAiBDabUUoRkGIKM59MaYqaVEv9Mh_vIY4",
  authDomain: "egeo-suministros.firebaseapp.com",
  projectId: "egeo-suministros",
  storageBucket: "egeo-suministros.firebasestorage.app",
  messagingSenderId: "961686330608",
  appId: "1:961686330608:web:5ce52d3ba678a4bcc33635",
  measurementId: "G-NEQH6BXPNB"
};

// Initialize Firebase only if the config object has been updated
let app;
let db;
let auth;

try {
    if (firebaseConfig.apiKey !== "TU_API_KEY") {
        app = firebase.initializeApp(firebaseConfig);
        db = firebase.firestore();
        auth = firebase.auth();
    } else {
        console.warn("⚠️ Firebase no está configurado todavía.");
    }
} catch (error) {
    console.error("Error inicializando Firebase:", error);
}
