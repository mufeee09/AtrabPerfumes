import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Atrab Aromatics Firebase Web App Configuration
const firebaseConfig = {
  apiKey: "AIzaSyB6iYJlnonGXdC8Zbout1E5Lj_7kRxShb4",
  authDomain: "atrabaromatics-c8fc6.firebaseapp.com",
  projectId: "atrabaromatics-c8fc6",
  storageBucket: "atrabaromatics-c8fc6.firebasestorage.app",
  messagingSenderId: "583777006585",
  appId: "1:583777006585:web:fd1050390b7863deb24328",
  measurementId: "G-GGSHXSDHL6"
};

// Initialize Firebase App
const app = initializeApp(firebaseConfig);

// Initialize Services
export const auth = getAuth(app);
export const db = getFirestore(app);
export default app;
