import {
  GithubAuthProvider,
  GoogleAuthProvider,
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import Cookies from 'js-cookie';

import { firebaseApp } from './firebase';
import { createOrUpdateUser } from './firestore';

const auth = getAuth(firebaseApp);
auth.useDeviceLanguage();

setPersistence(auth, browserLocalPersistence).catch(() => {
  // Safe to ignore here; Firebase will fallback to memory persistence.
});

const googleProvider = new GoogleAuthProvider();
const githubProvider = new GithubAuthProvider();

// Helper function to save user to Firestore
async function saveUserToFirestore(user: User, provider?: string) {
  try {
    // Determine provider from user's provider data
    let authProvider = provider;
    if (!authProvider && user.providerData && user.providerData.length > 0) {
      const providerId = user.providerData[0].providerId;
      if (providerId.includes('google')) {
        authProvider = 'google';
      } else if (providerId.includes('github')) {
        authProvider = 'github';
      } else {
        authProvider = 'email';
      }
    }

    await createOrUpdateUser({
      uid: user.uid,
      email: user.email || '',
      displayName: user.displayName,
      photoURL: user.photoURL,
      provider: authProvider || 'email',
    });
  } catch (error) {
    console.error('Error saving user to Firestore:', error);
    // Don't throw - we don't want to block authentication if Firestore save fails
  }
}

export function subscribeToAuthChanges(callback: (user: User | null) => void) {
  return onAuthStateChanged(auth, async user => {
    if (typeof window === 'undefined') {
      callback(user);
      return;
    }

    if (user) {
      // Save user to Firestore whenever auth state changes
      await saveUserToFirestore(user);
      
      const token = await user.getIdToken(true);
      Cookies.set('appreadyAuth', token, { sameSite: 'strict', secure: window.location.protocol === 'https:' });
    } else {
      Cookies.remove('appreadyAuth');
    }
    callback(user);
  });
}

export const signUpWithEmail = async (email: string, password: string) => {
  const userCredential = await createUserWithEmailAndPassword(auth, email, password);
  await saveUserToFirestore(userCredential.user, 'email');
  return userCredential;
};

export const signInWithEmail = async (email: string, password: string) => {
  const userCredential = await signInWithEmailAndPassword(auth, email, password);
  await saveUserToFirestore(userCredential.user, 'email');
  return userCredential;
};

export const signInWithGoogle = async () => {
  const userCredential = await signInWithPopup(auth, googleProvider);
  await saveUserToFirestore(userCredential.user, 'google');
  return userCredential;
};

export const signInWithGithub = async () => {
  const userCredential = await signInWithPopup(auth, githubProvider);
  await saveUserToFirestore(userCredential.user, 'github');
  return userCredential;
};

export const signOutUser = () => signOut(auth);

export { auth as firebaseAuth };


