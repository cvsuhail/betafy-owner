# Firestore Setup Guide

## Security Rules

The Firestore security rules are defined in `firestore.rules`. These rules ensure:

1. **Users Collection**: Users can only read/write their own user document
2. **Gigs Collection**: Users can only access gigs they own (where `ownerId` matches their UID)
3. **Authentication Required**: All operations require authentication

## Deploying Firestore Rules

### Option 1: Using Firebase CLI

1. Install Firebase CLI if you haven't:
```bash
npm install -g firebase-tools
```

2. Login to Firebase:
```bash
firebase login
```

3. Initialize Firebase in your project (if not already done):
```bash
firebase init firestore
```

4. Deploy the rules:
```bash
firebase deploy --only firestore:rules
```

### Option 2: Using Firebase Console

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your project
3. Navigate to **Firestore Database** > **Rules**
4. Copy the contents of `firestore.rules` and paste them into the editor
5. Click **Publish**

## Firestore Indexes

You may need to create a composite index for the `gigs` collection query:

- Collection: `gigs`
- Fields: `ownerId` (Ascending), `createdDate` (Descending)

### Creating Index via Firebase Console

1. Go to **Firestore Database** > **Indexes**
2. Click **Create Index**
3. Collection ID: `gigs`
4. Add fields:
   - `ownerId` - Ascending
   - `createdDate` - Descending
5. Click **Create**

### Creating Index via Firebase CLI

Add to `firestore.indexes.json`:
```json
{
  "indexes": [
    {
      "collectionGroup": "gigs",
      "queryScope": "COLLECTION",
      "fields": [
        {
          "fieldPath": "ownerId",
          "order": "ASCENDING"
        },
        {
          "fieldPath": "createdDate",
          "order": "DESCENDING"
        }
      ]
    }
  ]
}
```

Then deploy:
```bash
firebase deploy --only firestore:indexes
```

## User Data Structure

When users authenticate (Google, GitHub, or Email/Password), a user document is automatically created/updated in Firestore:

```typescript
{
  uid: string;           // Firebase Auth UID (document ID)
  email: string;
  displayName: string | null;
  photoURL: string | null;
  provider: 'google' | 'github' | 'email';
  createdAt: string;      // ISO timestamp
  updatedAt: string;     // ISO timestamp
}
```

## Gig Data Structure

Gigs are stored with the authenticated user's UID as `ownerId`:

```typescript
{
  ownerId: string;        // Firebase Auth UID (matches user document ID)
  gigId: string;
  firestoreId: string;    // Firestore document ID
  // ... other gig fields
}
```

## Testing

After deploying rules, test authentication and gig creation to ensure:
1. Users are created in Firestore on sign-in
2. Gigs are created with the correct `ownerId`
3. Users can only access their own gigs



