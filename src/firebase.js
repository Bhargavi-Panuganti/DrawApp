// src/firebase.js
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore'; // ✅ Firestore

const firebaseConfig = {
  apiKey: "AIzaSyArqYva-OsI8HtFZ0dVcx4YnpBBcRdq8Ds",
  authDomain: "drawingapp-970b6.firebaseapp.com",
  projectId: "drawingapp-970b6",
  storageBucket: "drawingapp-970b6.appspot.com",
  messagingSenderId: "862690423796",
  appId: "1:862690423796:web:5bb8590312b776bad5ffa1",
  measurementId: "G-DR6ZTT4SKG"
};

const app = initializeApp(firebaseConfig);

const auth = getAuth(app);
const firestore  = getFirestore(app); // ✅ Change here

export { auth, firestore  };
