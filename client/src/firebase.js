


import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, FacebookAuthProvider } from "firebase/auth";

// 1. YOUR KEYS GO HERE
const firebaseConfig = {
  apiKey: "AIzaSyCj-1lRaFkFBzmTCwEp_zkqnrFj03B1hHc",
  authDomain: "pulsecare-42ef5.firebaseapp.com",
  projectId: "pulsecare-42ef5",
  storageBucket: "pulsecare-42ef5.firebasestorage.app",
  messagingSenderId: "438709732629",
  appId: "1:438709732629:web:67423919b6c6ae1df8551c",
  measurementId: "G-T4ZHFVL72L"
};


// 2. DO NOT DELETE THESE LINES BELOW! 
// This is what exports 'auth' to your Login page.
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export const facebookProvider = new FacebookAuthProvider();