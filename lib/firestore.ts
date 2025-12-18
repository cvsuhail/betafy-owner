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
export const notificationsCollection = collection(db, 'notifications');
export const claimCodesCollection = collection(db, 'claimCodes');
export const installsCollection = collection(db, 'installs');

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

// Superadmin functions - get all data

// Get all users (owners)
export async function getAllUsers(): Promise<any[]> {
  try {
    const q = query(usersCollection, orderBy('createdAt', 'desc'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...docToData(doc) }));
  } catch (orderByError: any) {
    // If orderBy fails, fallback to simple query and sort in memory
    if (orderByError?.code === 'failed-precondition' || orderByError?.message?.includes('index')) {
      console.warn('Composite index not found, using simple query:', orderByError.message);
      try {
      const querySnapshot = await getDocs(usersCollection);
      const users: Array<{ id: string } & Record<string, any>> = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...(docToData(doc) as Record<string, any>),
      }));
      // Sort by createdAt in memory
      return users.sort((a, b) => {
        const dateA = new Date(a.createdAt || 0).getTime();
        const dateB = new Date(b.createdAt || 0).getTime();
        return dateB - dateA; // Descending order
      });
  } catch (error) {
    console.error('Error getting all users:', error);
        return [];
      }
    }
    console.error('Error getting all users:', orderByError);
    return [];
  }
}

// Get all gigs (regardless of owner)
export async function getAllGigs(): Promise<any[]> {
  try {
    const q = query(gigsCollection, orderBy('createdDate', 'desc'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...docToData(doc) }));
  } catch (orderByError: any) {
    // If orderBy fails, fallback to simple query and sort in memory
    if (orderByError?.code === 'failed-precondition' || orderByError?.message?.includes('index')) {
      console.warn('Composite index not found, using simple query:', orderByError.message);
      try {
      const querySnapshot = await getDocs(gigsCollection);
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
      } catch (error) {
        console.error('Error getting all gigs:', error);
        return [];
      }
    }
    console.error('Error getting all gigs:', orderByError);
    return [];
  }
}

// Get all owners (users without deviceId)
export async function getAllOwners(): Promise<any[]> {
  try {
    const allUsers = await getAllUsers();
    // Filter out testers (users with deviceId) - only return owners
    return allUsers.filter((user: any) => !user.deviceId && (user.role === 'OWNER' || !user.deviceId));
  } catch (error) {
    console.error('Error getting all owners:', error);
    return [];
  }
}

// Get all testers from users collection (users with deviceId)
export async function getAllTestersFromUsers(): Promise<any[]> {
  try {
    const allUsers = await getAllUsers();
    // Filter to only testers (users with deviceId)
    return allUsers.filter((user: any) => user.deviceId);
  } catch (error) {
    console.error('Error getting testers from users:', error);
    return [];
  }
}

// Get all testers from all gigs
export async function getAllTestersFromGigs(): Promise<any[]> {
  try {
    const allGigs = await getAllGigs();
    const allTesters: any[] = [];

    allGigs.forEach((gig: any) => {
      const gigTestersRaw = gig.testers;
      let gigTesters: any[] = [];
      
      if (Array.isArray(gigTestersRaw)) {
        gigTesters = gigTestersRaw;
      } else if (gigTestersRaw && typeof gigTestersRaw === 'object') {
        gigTesters = Object.values(gigTestersRaw);
      }

      gigTesters.forEach((tester: any) => {
        if (tester?.testerId) {
          allTesters.push({
            ...tester,
            gigId: gig.id,
            gigName: gig.gigName || gig.title || 'Untitled Gig',
            ownerId: gig.ownerId,
          });
        }
      });
    });

    return allTesters;
  } catch (error) {
    console.error('Error getting all testers from gigs:', error);
    return [];
  }
}

// Get all testers (combined from users collection and gigs)
export async function getAllTesters(): Promise<any[]> {
  try {
    const [testersFromUsers, testersFromGigs] = await Promise.all([
      getAllTestersFromUsers(),
      getAllTestersFromGigs(),
    ]);

    // Combine and deduplicate by uid or testerId
    const testerMap = new Map<string, any>();

    // Add testers from users collection
    testersFromUsers.forEach((tester: any) => {
      const key = tester.uid || tester.testerId || tester.id;
      if (key) {
        testerMap.set(key, {
          ...tester,
          source: 'users',
        });
      }
    });

    // Add testers from gigs (may override with more complete data)
    testersFromGigs.forEach((tester: any) => {
      const key = tester.uid || tester.testerId || tester.id;
      if (key) {
        const existing = testerMap.get(key);
        testerMap.set(key, {
          ...existing,
          ...tester,
          source: existing ? 'both' : 'gigs',
        });
      }
    });

    return Array.from(testerMap.values());
  } catch (error) {
    console.error('Error getting all testers:', error);
    return [];
  }
}

// Update tester payment information in a gig
export async function updateTesterPayment(
  gigId: string,
  testerId: string,
  paymentInfo: {
    upiId?: string;
    gpayNumber?: string;
    paymentStatus: 'pending' | 'paid' | 'not_paid';
    paymentAmount?: number;
    paidAt?: string;
    paidBy?: string;
    notes?: string;
  }
): Promise<void> {
  try {
    const gigDoc = await getDoc(doc(db, 'gigs', gigId));
    if (!gigDoc.exists()) {
      throw new Error('Gig not found');
    }

    const gigData = gigDoc.data();
    const testers = gigData.testers || {};
    
    // Ensure testers is an object
    let testersObj: Record<string, any> = {};
    if (Array.isArray(testers)) {
      // Convert array to object keyed by testerId
      testers.forEach((t: any) => {
        if (t.testerId) {
          testersObj[t.testerId] = t;
        }
      });
    } else if (typeof testers === 'object') {
      testersObj = { ...testers };
    }

    // Update the specific tester's payment info
    if (testersObj[testerId]) {
      testersObj[testerId] = {
        ...testersObj[testerId],
        paymentInfo: {
          ...testersObj[testerId].paymentInfo,
          ...paymentInfo,
          updatedAt: new Date().toISOString(),
        },
      };
    } else {
      // If tester doesn't exist, create entry
      testersObj[testerId] = {
        testerId,
        paymentInfo: {
          ...paymentInfo,
          updatedAt: new Date().toISOString(),
        },
      };
    }

    // Update the gig with modified testers
    await updateDoc(doc(db, 'gigs', gigId), {
      testers: testersObj,
      updatedDate: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Error updating tester payment:', error);
    throw error;
  }
}

// Update tester payment info in users collection (for testers stored directly in users)
export async function updateTesterPaymentInUsers(
  testerUid: string,
  paymentInfo: {
    upiId?: string;
    gpayNumber?: string;
    paymentStatus: 'pending' | 'paid' | 'not_paid';
    paymentAmount?: number;
    paidAt?: string;
    paidBy?: string;
    notes?: string;
  }
): Promise<void> {
  try {
    const userRef = doc(db, 'users', testerUid);
    const userDoc = await getDoc(userRef);
    
    if (!userDoc.exists()) {
      throw new Error('Tester not found in users collection');
    }

    const currentData = userDoc.data();
    await updateDoc(userRef, {
      paymentInfo: {
        ...currentData.paymentInfo,
        ...paymentInfo,
        updatedAt: new Date().toISOString(),
      },
      updatedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Error updating tester payment in users:', error);
    throw error;
  }
}

// Notification operations

// Create a notification for an owner
export async function createNotification(notificationData: {
  ownerId: string;
  gigId?: string;
  type: 'payment_reminder' | 'gig_update' | 'tester_update' | 'system';
  title: string;
  message: string;
  channel: ('email' | 'in-app')[];
  metadata?: {
    gigName?: string;
    amount?: number;
    [key: string]: any;
  };
}): Promise<string> {
  try {
    const now = new Date().toISOString();
    const docRef = await addDoc(notificationsCollection, {
      ...notificationData,
      read: false,
      createdAt: now,
    });
    return docRef.id;
  } catch (error) {
    console.error('Error creating notification:', error);
    throw error;
  }
}

// Get all notifications for an owner
export async function getNotificationsForOwner(ownerId: string): Promise<any[]> {
  try {
    const q = query(
      notificationsCollection,
      where('ownerId', '==', ownerId),
      orderBy('createdAt', 'desc')
    );
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...docToData(doc) }));
  } catch (orderByError: any) {
    // If orderBy fails, fallback to simple query and sort in memory
    if (orderByError?.code === 'failed-precondition' || orderByError?.message?.includes('index')) {
      console.warn('Composite index not found, using simple query:', orderByError.message);
      try {
        const q = query(notificationsCollection, where('ownerId', '==', ownerId));
        const querySnapshot = await getDocs(q);
        const notifications: Array<{ id: string } & Record<string, any>> = querySnapshot.docs.map(doc => ({
          id: doc.id,
          ...(docToData(doc) as Record<string, any>),
        }));
        // Sort by createdAt in memory
        return notifications.sort((a, b) => {
          const dateA = new Date(a.createdAt || 0).getTime();
          const dateB = new Date(b.createdAt || 0).getTime();
          return dateB - dateA; // Descending order
        });
      } catch (error) {
        console.error('Error getting notifications for owner:', error);
        return [];
      }
    }
    console.error('Error getting notifications for owner:', orderByError);
    return [];
  }
}

// Mark notification as read
export async function markNotificationRead(notificationId: string, ownerId: string): Promise<void> {
  try {
    const notificationRef = doc(db, 'notifications', notificationId);
    const notificationDoc = await getDoc(notificationRef);
    
    if (!notificationDoc.exists()) {
      throw new Error('Notification not found');
    }
    
    const notificationData = notificationDoc.data();
    if (notificationData.ownerId !== ownerId) {
      throw new Error('Unauthorized: Notification does not belong to this owner');
    }
    
    await updateDoc(notificationRef, {
      read: true,
      readAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Error marking notification as read:', error);
    throw error;
  }
}

// Get all notifications (for superadmin)
export async function getAllNotifications(): Promise<any[]> {
  try {
    const q = query(notificationsCollection, orderBy('createdAt', 'desc'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...docToData(doc) }));
  } catch (orderByError: any) {
    // If orderBy fails, fallback to simple query and sort in memory
    if (orderByError?.code === 'failed-precondition' || orderByError?.message?.includes('index')) {
      console.warn('Composite index not found, using simple query:', orderByError.message);
      try {
        const querySnapshot = await getDocs(notificationsCollection);
        const notifications: Array<{ id: string } & Record<string, any>> = querySnapshot.docs.map(doc => ({
          id: doc.id,
          ...(docToData(doc) as Record<string, any>),
        }));
        // Sort by createdAt in memory
        return notifications.sort((a, b) => {
          const dateA = new Date(a.createdAt || 0).getTime();
          const dateB = new Date(b.createdAt || 0).getTime();
          return dateB - dateA; // Descending order
        });
      } catch (error) {
        console.error('Error getting all notifications:', error);
        return [];
      }
    }
    console.error('Error getting all notifications:', orderByError);
    return [];
  }
}

// Get unread notifications count for an owner
export async function getUnreadNotificationsCount(ownerId: string): Promise<number> {
  try {
    const q = query(
      notificationsCollection,
      where('ownerId', '==', ownerId),
      where('read', '==', false)
    );
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.length;
  } catch (error) {
    console.error('Error getting unread notifications count:', error);
    return 0;
  }
}

// Claim Code Operations

/**
 * Generates a unique claim code in format: XXXX-XXXX
 * Excludes confusing characters (0, O, I, 1)
 */
function generateClaimCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // Exclude confusing chars
  const part1 = Array.from({ length: 4 }, () => 
    chars[Math.floor(Math.random() * chars.length)]
  ).join('');
  const part2 = Array.from({ length: 4 }, () => 
    chars[Math.floor(Math.random() * chars.length)]
  ).join('');
  return `${part1}-${part2}`;
}

/**
 * Generate or refresh a claim code for a tester in a gig
 */
export async function generateOrRefreshClaimCode(
  gigId: string,
  testerId: string,
  packageName: string
): Promise<{ claimCode: string; expiresAt: string }> {
  try {
    const gigDoc = await getDoc(doc(db, 'gigs', gigId));
    if (!gigDoc.exists()) {
      throw new Error('Gig not found');
    }

    const gigData = gigDoc.data();
    const testers = gigData.testers || {};
    
    // Ensure testers is an object
    let testersObj: Record<string, any> = {};
    if (Array.isArray(testers)) {
      testers.forEach((t: any) => {
        if (t.testerId) {
          testersObj[t.testerId] = t;
        }
      });
    } else if (typeof testers === 'object') {
      testersObj = { ...testers };
    }

    const testerData = testersObj[testerId];
    if (!testerData) {
      throw new Error('Tester not found in gig');
    }

    // Check if existing claim code is still valid
    const existingClaimCode = testerData.claimCode;
    const existingExpiresAt = testerData.claimCodeExpiresAt;
    
    if (existingClaimCode && existingExpiresAt) {
      const expiresAtDate = new Date(existingExpiresAt);
      if (new Date() < expiresAtDate) {
        // Still valid, return existing
        return {
          claimCode: existingClaimCode,
          expiresAt: existingExpiresAt,
        };
      }
      
      // Mark old claim code as used
      if (existingClaimCode) {
        try {
          const oldClaimCodeDoc = await getDoc(doc(db, 'claimCodes', existingClaimCode));
          if (oldClaimCodeDoc.exists()) {
            await updateDoc(doc(db, 'claimCodes', existingClaimCode), {
              used: true,
              usedAt: new Date().toISOString(),
            });
          }
        } catch (e) {
          console.warn('Error marking old claim code as used:', e);
        }
      }
    }

    // Generate new claim code
    const newClaimCode = generateClaimCode();
    const expiresAt = new Date();
    expiresAt.setMinutes(expiresAt.getMinutes() + 30); // 30 minutes from now

    // Update tester data with new claim code
    testersObj[testerId] = {
      ...testerData,
      claimCode: newClaimCode,
      claimCodeExpiresAt: expiresAt.toISOString(),
    };

    // Store claim code in separate collection for quick lookup
    await setDoc(doc(db, 'claimCodes', newClaimCode), {
      gigId: gigData.gigId || gigId,
      testerId: testerId,
      packageName: packageName || gigData.appPackageName || '',
      createdAt: new Date().toISOString(),
      expiresAt: expiresAt.toISOString(),
      used: false,
    });

    // Update gig document
    await updateDoc(doc(db, 'gigs', gigId), {
      testers: testersObj,
      updatedDate: new Date().toISOString(),
    });

    return {
      claimCode: newClaimCode,
      expiresAt: expiresAt.toISOString(),
    };
  } catch (error) {
    console.error('Error generating claim code:', error);
    throw error;
  }
}

/**
 * Get claim code for a tester (returns null if expired or not found)
 */
export async function getClaimCodeForTester(
  gigId: string,
  testerId: string
): Promise<{ claimCode: string; expiresAt: string } | null> {
  try {
    const gigDoc = await getDoc(doc(db, 'gigs', gigId));
    if (!gigDoc.exists()) {
      return null;
    }

    const gigData = gigDoc.data();
    const testers = gigData.testers || {};
    
    // Ensure testers is an object
    let testersObj: Record<string, any> = {};
    if (Array.isArray(testers)) {
      testers.forEach((t: any) => {
        if (t.testerId) {
          testersObj[t.testerId] = t;
        }
      });
    } else if (typeof testers === 'object') {
      testersObj = { ...testers };
    }

    const testerData = testersObj[testerId];
    if (!testerData) {
      return null;
    }

    const claimCode = testerData.claimCode;
    const expiresAt = testerData.claimCodeExpiresAt;

    if (!claimCode || !expiresAt) {
      return null;
    }

    // Check if expired
    const expiresAtDate = new Date(expiresAt);
    if (new Date() >= expiresAtDate) {
      return null; // Expired
    }

    return {
      claimCode,
      expiresAt,
    };
  } catch (error) {
    console.error('Error getting claim code:', error);
    return null;
  }
}

/**
 * Check if a tester has claimed their install (verified claim code)
 */
export async function checkTesterClaimStatus(
  gigId: string,
  testerId: string
): Promise<{
  isClaimed: boolean;
  installId?: string;
  deviceId?: string;
  claimedAt?: string;
  claimCodeUsed?: boolean;
}> {
  try {
    // Check if claim code was used
    const gigDoc = await getDoc(doc(db, 'gigs', gigId));
    if (!gigDoc.exists()) {
      return { isClaimed: false };
    }

    const gigData = gigDoc.data();
    const testers = gigData.testers || {};
    
    let testersObj: Record<string, any> = {};
    if (Array.isArray(testers)) {
      testers.forEach((t: any) => {
        if (t.testerId) {
          testersObj[t.testerId] = t;
        }
      });
    } else if (typeof testers === 'object') {
      testersObj = { ...testers };
    }

    const testerData = testersObj[testerId];
    if (!testerData) {
      return { isClaimed: false };
    }

    const claimCode = testerData.claimCode;
    if (!claimCode) {
      return { isClaimed: false };
    }

    // Check if claim code was used
    const claimCodeDoc = await getDoc(doc(db, 'claimCodes', claimCode));
    if (!claimCodeDoc.exists()) {
      return { isClaimed: false };
    }

    const claimCodeData = claimCodeDoc.data();
    const claimCodeUsed = claimCodeData.used === true;
    const usedByInstallId = claimCodeData.usedByInstallId;

    if (!claimCodeUsed || !usedByInstallId) {
      return {
        isClaimed: false,
        claimCodeUsed: false,
      };
    }

    // Check install binding
    const installDoc = await getDoc(doc(db, 'installs', usedByInstallId));
    if (!installDoc.exists()) {
      return {
        isClaimed: false,
        claimCodeUsed: true, // Code was used but install binding missing
      };
    }

    const installData = installDoc.data();
    
    // Verify it's for this tester and gig
    if (installData.testerId !== testerId || installData.gigId !== (gigData.gigId || gigId)) {
      return {
        isClaimed: false,
        claimCodeUsed: true,
      };
    }

    return {
      isClaimed: true,
      installId: usedByInstallId,
      deviceId: installData.deviceId,
      claimedAt: installData.claimedAt,
      claimCodeUsed: true,
    };
  } catch (error) {
    console.error('Error checking tester claim status:', error);
    return { isClaimed: false };
  }
}

