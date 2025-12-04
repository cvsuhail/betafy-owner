import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  type Firestore,
  type DocumentData,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import { getFirestore } from 'firebase/firestore';

import { firebaseApp } from './firebase';

export const db = getFirestore(firebaseApp);

// Helper to convert Firestore timestamp to ISO string
const convertTimestamp = (value: any): any => {
  if (value && typeof value === 'object' && 'toDate' in value) {
    return value.toDate().toISOString();
  }
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, convertTimestamp(v)]));
  }
  if (Array.isArray(value)) {
    return value.map(convertTimestamp);
  }
  return value;
};

// Helper to convert Firestore document to plain object
const docToData = <T>(doc: QueryDocumentSnapshot<DocumentData>): T => {
  const data = doc.data();
  return convertTimestamp(data) as T;
};

// Collections
export const gigsCollection = collection(db, 'gigs');
export const usersCollection = collection(db, 'users');

// User collection operations
export async function createOrUpdateUser(userData: {
  uid: string;
  email: string;
  displayName?: string | null;
  photoURL?: string | null;
  provider?: string;
}): Promise<void> {
  try {
    const userRef = doc(db, 'users', userData.uid);
    const userDoc = await getDoc(userRef);
    
    const userPayload = {
      uid: userData.uid,
      email: userData.email,
      displayName: userData.displayName || null,
      photoURL: userData.photoURL || null,
      provider: userData.provider || 'email',
      role: 'OWNER', // All users in this app are owners
      createdAt: userDoc.exists() ? userDoc.data().createdAt : new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    if (userDoc.exists()) {
      // Update existing user - preserve role if it exists, otherwise set to OWNER
      const existingData = userDoc.data();
      await updateDoc(userRef, {
        email: userData.email,
        displayName: userData.displayName || null,
        photoURL: userData.photoURL || null,
        provider: userData.provider || existingData.provider,
        role: existingData.role || 'OWNER', // Preserve existing role or set to OWNER
        updatedAt: new Date().toISOString(),
      });
    } else {
      // Create new user with OWNER role
      await setDoc(userRef, userPayload);
    }
  } catch (error) {
    console.error('Error creating/updating user:', error);
    throw error;
  }
}

export async function getUserById(userId: string): Promise<any | null> {
  try {
    const userDoc = await getDoc(doc(db, 'users', userId));
    if (!userDoc.exists()) {
      return null;
    }
    return { id: userDoc.id, ...docToData(userDoc) };
  } catch (error) {
    console.error('Error getting user:', error);
    throw error;
  }
}

// Gig collection operations

// Create a new gig
export async function createGig(gigData: any): Promise<string> {
  try {
    const now = new Date().toISOString();
    const docRef = await addDoc(gigsCollection, {
      ...gigData,
      gigId: `GIG${Date.now()}`, // Generate a readable gigId
      createdDate: now,
      updatedDate: now,
    });
    
    // Update the document with the Firestore document ID
    await updateDoc(docRef, {
      firestoreId: docRef.id,
    });
    
    return docRef.id;
  } catch (error) {
    console.error('Error creating gig:', error);
    throw error;
  }
}

// Get a gig by ID
export async function getGigById(gigId: string): Promise<any | null> {
  try {
    const gigDoc = await getDoc(doc(db, 'gigs', gigId));
    if (!gigDoc.exists()) {
      return null;
    }
    return { id: gigDoc.id, ...docToData(gigDoc) };
  } catch (error) {
    console.error('Error getting gig:', error);
    throw error;
  }
}

// Get all gigs for an owner
export async function getGigsByOwner(ownerId: string): Promise<any[]> {
  try {
    // Try with orderBy first (requires composite index)
    try {
      const q = query(gigsCollection, where('ownerId', '==', ownerId), orderBy('createdDate', 'desc'));
      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc => ({ id: doc.id, ...docToData(doc) }));
    } catch (orderByError: any) {
      // If orderBy fails (likely missing index), fallback to simple query and sort in memory
      if (orderByError?.code === 'failed-precondition' || orderByError?.message?.includes('index')) {
        console.warn('Composite index not found, using simple query:', orderByError.message);
        const q = query(gigsCollection, where('ownerId', '==', ownerId));
        const querySnapshot = await getDocs(q);
        const gigs: Array<{ id: string } & Record<string, any>> = querySnapshot.docs.map(doc => ({
          id: doc.id,
          ...(docToData(doc) as Record<string, any>),
        }));
        // Sort by createdDate in memory
        return gigs.sort((a, b) => {
          const dateA = new Date(a.createdDate || a.createdAt || 0).getTime();
          const dateB = new Date(b.createdDate || b.createdAt || 0).getTime();
          return dateB - dateA; // Descending order
        });
      }
      throw orderByError;
    }
  } catch (error) {
    console.error('Error getting gigs:', error);
    // Return empty array instead of throwing to prevent UI crashes
    return [];
  }
}

// Update a gig
export async function updateGig(gigId: string, updates: Partial<any>): Promise<void> {
  try {
    await updateDoc(doc(db, 'gigs', gigId), {
      ...updates,
      updatedDate: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Error updating gig:', error);
    throw error;
  }
}

// Delete a gig
export async function deleteGig(gigId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'gigs', gigId));
  } catch (error) {
    console.error('Error deleting gig:', error);
    throw error;
  }
}

