import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged, User } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyDtPT4yQ1hUH_2oLHWc4-606ct42q73WHw",
  authDomain: "ferrous-environs-vbndl.firebaseapp.com",
  projectId: "ferrous-environs-vbndl",
  storageBucket: "ferrous-environs-vbndl.firebasestorage.app",
  messagingSenderId: "651183759989",
  appId: "1:651183759989:web:ca74d33bb1439f89bbce3c"
};

// Initialize Firebase
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

// Configure googleProvider (Google Custom Parameters if any)
googleProvider.setCustomParameters({
  prompt: 'select_account'
});

const db = getFirestore(app);

export { auth, googleProvider, db, signInWithPopup, signOut, onAuthStateChanged };
export type { User };
