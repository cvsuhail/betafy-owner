import { FirebaseApp, getApp, getApps, initializeApp } from 'firebase/app';

type FirebaseConfig = {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
};

const fallbackConfig: FirebaseConfig = {
  apiKey: 'AIzaSyDB4GGwqHcr7J-Sploh6qPRAdtyXcf1Owo',
  authDomain: 'betafy-2e207.firebaseapp.com',
  projectId: 'betafy-2e207',
  storageBucket: 'betafy-2e207.firebasestorage.app',
  messagingSenderId: '20529395804',
  appId: '1:20529395804:web:30d38e1196ea66bbf1ce99',
};

const configFromEnv: Partial<FirebaseConfig> = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

const firebaseConfig: FirebaseConfig = {
  ...fallbackConfig,
  ...Object.fromEntries(
    Object.entries(configFromEnv).filter(
      ([, value]) => typeof value === 'string' && value.trim().length > 0
    )
  ),
} as FirebaseConfig;

export const firebaseApp: FirebaseApp = getApps().length ? getApp() : initializeApp(firebaseConfig);


