import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { getAnalytics, isSupported } from 'firebase/analytics';

export const ADMIN_EMAIL = 'medhawitutorial@gmail.com';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyBycdR7YoOMa9iGHS77Xm-6tguLIfLogFU',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'medhawi.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'medhawi',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'medhawi.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '405940019505',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:405940019505:web:1e1c3af812b09939fcd010',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || 'G-5CG6NQD1VV',
};

export const firebaseApp = initializeApp(firebaseConfig);
export const auth = getAuth(firebaseApp);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const db = getFirestore(firebaseApp);
export const storage = getStorage(firebaseApp);

isSupported()
  .then((supported) => {
    if (supported) getAnalytics(firebaseApp);
  })
  .catch(() => {});

export function isAdminUser(user) {
  return Boolean(user?.email && user.email.toLowerCase() === ADMIN_EMAIL);
}
