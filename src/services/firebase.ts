import { initializeApp, getApps } from 'firebase/app';
import type { FirebaseApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import type { Auth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import type { Firestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import type { FirebaseStorage } from 'firebase/storage';

// Define the config interface
interface FirebaseConfig {
    apiKey: string;
    authDomain: string;
    projectId: string;
    storageBucket: string;
    messagingSenderId: string;
    appId: string;
}

// Try to get config from environment variables
const envConfig: FirebaseConfig = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
    appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
};

// Helper to check if config is valid
const isConfigValid = (config: FirebaseConfig) => {
    return config.apiKey && config.projectId;
};

let app: FirebaseApp;
let auth: Auth;
let db: Firestore;
let storage: FirebaseStorage;

// Initialize Firebase
try {
    if (!getApps().length) {
        // 1. Try Environment Config
        if (isConfigValid(envConfig)) {
            app = initializeApp(envConfig);
        }
        // 2. Try Local Config (for dev) - Dynamic import to avoid build errors if missing
        else {
            // This is a placeholder. In a real scenario, we might try to import a local file
            // or check localStorage as per PRD "Emergency UI"
            const localConfig = localStorage.getItem('firebase_config');
            if (localConfig) {
                app = initializeApp(JSON.parse(localConfig));
            } else {
                console.warn('Firebase config missing. Please configure environment variables or use the Settings modal.');
                // Initialize with dummy data to prevent immediate crash, but Auth/DB will fail
                app = initializeApp(envConfig);
            }
        }
    } else {
        app = getApps()[0];
    }

    auth = getAuth(app);
    db = getFirestore(app);
    storage = getStorage(app);

} catch (error) {
    console.error('Firebase initialization error:', error);
}

export { auth, db, storage };
