import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyDQwUItFWp_7uAcDUUmLaiFXbX06HZgD5w',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'switchere-8fece.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'switchere-8fece',
  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'switchere-8fece.firebasestorage.app',
  messagingSenderId:
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '1061410406257',
  appId:
    import.meta.env.VITE_FIREBASE_APP_ID ||
    '1:1061410406257:web:44b49f513b5c7f6c9e80d0',
};

export const firebaseApp = initializeApp(firebaseConfig);
export const auth = getAuth(firebaseApp);
export const db = getFirestore(firebaseApp);
