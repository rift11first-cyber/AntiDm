import { initializeApp, getApps, getApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth, initializeAuth, getReactNativePersistence } from "firebase/auth";
import AsyncStorage from "@react-native-async-storage/async-storage";

const firebaseConfig = {
  apiKey: "AIzaSyB5XanD6GQq_mgumk6N5r3UGllSBzEJ-kM",
  authDomain: "strikee-2a807.firebaseapp.com",
  databaseURL: "https://strikee-2a807-default-rtdb.firebaseio.com",
  projectId: "strikee-2a807",
  storageBucket: "strikee-2a807.appspot.com", // Fixed storageBucket
  messagingSenderId: "3335858454",
  appId: "1:3335858454:web:83fb72eb4d5ab695540837",
  measurementId: "G-P37X8DZJ82",
};

// Initialize Firebase
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

// Firestore
const firestore = getFirestore(app);

// Firebase Authentication with AsyncStorage persistence
const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage),
});

export { firestore, auth };
