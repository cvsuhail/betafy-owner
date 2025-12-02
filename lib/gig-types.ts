// Types matching the new gig data structure

export type GigStatus =
  | 'draft'
  | 'inactive'
  | 'active'
  | 'ready_to_test'
  | 'testing_started'
  | 'running'
  | 'completed'
  | 'cancelled';

export type PaymentStatus = 'pending' | 'paid' | 'refunded';
export type TesterStatus = 'active' | 'inactive' | 'removed';

export interface CheatingFlags {
  multiAccount: boolean;
  multipleDevices: boolean;
  emulator: boolean;
  vpnDetected: boolean;
  spoofingDetected: boolean;
  installedRecently: boolean;
}

export interface GeoLocation {
  country: string;
  city: string;
  lat: number | null;
  long: number | null;
}

export interface TesterDetails {
  name: string;
  email: string;
  rating: number;
}

export interface DeviceSnapshot {
  model: string;
  osVersion: string;
  manufacturer: string;
  isEmulator: boolean;
  battery: number;
  network: 'wifi' | 'cellular' | 'none';
}

export interface TesterDay {
  date: string;
  openTimes: string[];
  usageDuration: number; // in seconds
  heartbeatCount: number;
  deviceSnapshot: DeviceSnapshot;
  notes?: string;
}

export interface Tester {
  testerId: string;
  joinedAt: string;
  status: TesterStatus;
  deviceId: string;
  installId: string;
  isEmulator: boolean;
  isRooted: boolean;
  dailyOpenCount: number;
  totalOpenCount: number;
  totalUsageDuration: number; // in seconds
  lastUsedAt: string;
  continuousDays: number;
  missedDays: number;
  testCompletion: number; // 0-1
  cheatingFlags: CheatingFlags;
  geoLocation: GeoLocation;
  testerDetails: TesterDetails;
  days?: TesterDay;
}

export interface Gig {
  gigId?: string; // Will be set by Firestore
  ownerId: string;
  createdDate: string;
  updatedDate: string;
  gigName: string;
  gigDescription: string;
  techStack: string;
  requiredTestersNumber: number;
  assignedTestersCount: number;
  completedTestersCount: number;
  gigStatus: GigStatus;
  gigProgress: number; // 0-1
  paymentStatus: PaymentStatus;
  gigAmount: number;
  startDate: string;
  endDate: string;
  appPackageName: string;
  latestBuild: string;
  invitationLink?: string;
  notes?: string;
  // Stored in Firestore as an object/map; code helpers convert to array when needed
  testers: Tester[] | Record<string, Tester>;
}

// Helper function to create a default gig structure
export function createDefaultGig(ownerId: string): Partial<Gig> {
  const now = new Date();
  const startDate = new Date(now);
  startDate.setDate(startDate.getDate() + 1); // Start tomorrow
  const endDate = new Date(startDate);
  endDate.setDate(endDate.getDate() + 14); // 14 days later

  return {
    ownerId,
    createdDate: now.toISOString(),
    updatedDate: now.toISOString(),
    gigName: '',
    gigDescription: '',
    techStack: '',
    requiredTestersNumber: 12,
    assignedTestersCount: 0,
    completedTestersCount: 0,
    // Newly created gigs are inactive until payment is completed
    gigStatus: 'inactive',
    gigProgress: 0,
    paymentStatus: 'pending',
    gigAmount: 2499,
    startDate: startDate.toISOString().split('T')[0],
    endDate: endDate.toISOString().split('T')[0],
    appPackageName: '',
    latestBuild: '1.0.0',
    notes: '',
    testers: {},
  };
}


