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

const auth = getAuth(firebaseApp);
auth.useDeviceLanguage();

setPersistence(auth, browserLocalPersistence).catch(() => {
  // Safe to ignore here; Firebase will fallback to memory persistence.
});

const googleProvider = new GoogleAuthProvider();
const githubProvider = new GithubAuthProvider();

export function subscribeToAuthChanges(callback: (user: User | null) => void) {
  return onAuthStateChanged(auth, async user => {
    if (typeof window === 'undefined') {
      callback(user);
      return;
    }

    if (user) {
      const token = await user.getIdToken(true);
      Cookies.set('betafyAuth', token, { sameSite: 'strict', secure: window.location.protocol === 'https:' });
    } else {
      Cookies.remove('betafyAuth');
    }
    callback(user);
  });
}

export const signUpWithEmail = (email: string, password: string) =>
  createUserWithEmailAndPassword(auth, email, password);

export const signInWithEmail = (email: string, password: string) =>
  signInWithEmailAndPassword(auth, email, password);

export const signInWithGoogle = () => signInWithPopup(auth, googleProvider);

export const signInWithGithub = () => signInWithPopup(auth, githubProvider);

export const signOutUser = () => signOut(auth);

export { auth as firebaseAuth };


