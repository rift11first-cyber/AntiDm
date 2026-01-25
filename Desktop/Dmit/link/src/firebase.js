
import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs } from "firebase/firestore";

// Your web app's Firebase configuration

const firebaseConfig = {
  apiKey: "AIzaSyBpu0sbUr-R67A70Q3-ZjL5ydpHoQ8GrRM",
  authDomain: "dmit-c0909.firebaseapp.com",
  projectId: "dmit-c0909",
  storageBucket: "dmit-c0909.firebasestorage.app",
  messagingSenderId: "550011415715",
  appId: "1:550011415715:web:cfae4c2341041dacae6316",
  measurementId: "G-GT4LTLX6PX"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

export { db, collection, getDocs };