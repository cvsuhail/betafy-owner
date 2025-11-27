export interface Tester {
  id: string;
  email: string;
  status: 'pending' | 'accepted' | 'rejected';
  appOpened: boolean;
  dailyUsage: {
    day: number;
    opened: boolean;
    screenshots: number;
    usageTime: number; // in minutes
  }[];
}

export interface Gig {
  id: string;
  title: string;
  description: string;
  techStack: string[];
  status: 'inactive' | 'active' | 'ready_to_test' | 'testing_started' | 'completed';
  paymentStatus: 'pending' | 'completed';
  requiredTesters: number;
  currentTesters: number;
  testers: Tester[];
  startDate?: string;
  currentDay?: number;
  invitationLink: string;
  createdAt: string;
  paymentAmount: number;
}

export interface User {
  id: string;
  email: string;
  name: string;
}

// Mock data
export let mockUser: User = {
  id: '1',
  email: 'owner@example.com',
  name: 'John Doe',
};

export let mockGigs: Gig[] = [
  {
    id: '1',
    title: 'E-commerce Mobile App Testing',
    description: 'Testing our new e-commerce mobile application for 14 days',
    techStack: ['Flutter', 'React Native'],
    status: 'testing_started',
    paymentStatus: 'completed',
    requiredTesters: 12,
    currentTesters: 12,
    testers: [
      {
        id: 't1',
        email: 'tester1@example.com',
        status: 'accepted',
        appOpened: true,
        dailyUsage: Array.from({ length: 14 }, (_, i) => ({
          day: i + 1,
          opened: i < 3,
          screenshots: i < 3 ? Math.floor(Math.random() * 5) + 1 : 0,
          usageTime: i < 3 ? Math.floor(Math.random() * 60) + 10 : 0,
        })),
      },
      {
        id: 't2',
        email: 'tester2@example.com',
        status: 'accepted',
        appOpened: true,
        dailyUsage: Array.from({ length: 14 }, (_, i) => ({
          day: i + 1,
          opened: i < 2,
          screenshots: i < 2 ? Math.floor(Math.random() * 5) + 1 : 0,
          usageTime: i < 2 ? Math.floor(Math.random() * 60) + 10 : 0,
        })),
      },
    ],
    startDate: '2024-01-15',
    currentDay: 3,
    invitationLink: 'https://betafy.app/invite/abc123',
    createdAt: '2024-01-10',
    paymentAmount: 1200,
  },
  {
    id: '2',
    title: 'Fitness Tracker App',
    description: 'Beta testing for fitness tracking features',
    techStack: ['Kotlin', 'Swift'],
    status: 'ready_to_test',
    paymentStatus: 'completed',
    requiredTesters: 12,
    currentTesters: 12,
    testers: Array.from({ length: 12 }, (_, i) => ({
      id: `t${i + 1}`,
      email: `tester${i + 1}@example.com`,
      status: i < 10 ? 'accepted' : 'pending',
      appOpened: i < 8,
      dailyUsage: [],
    })),
    invitationLink: 'https://betafy.app/invite/xyz789',
    createdAt: '2024-01-12',
    paymentAmount: 1500,
  },
  {
    id: '3',
    title: 'Social Media App',
    description: 'Testing social features and UI/UX',
    techStack: ['Ionic', 'React Native'],
    status: 'active',
    paymentStatus: 'completed',
    requiredTesters: 15,
    currentTesters: 8,
    testers: Array.from({ length: 8 }, (_, i) => ({
      id: `t${i + 1}`,
      email: `tester${i + 1}@example.com`,
      status: 'accepted',
      appOpened: false,
      dailyUsage: [],
    })),
    invitationLink: 'https://betafy.app/invite/social123',
    createdAt: '2024-01-14',
    paymentAmount: 1800,
  },
  {
    id: '4',
    title: 'Food Delivery App',
    description: 'Testing delivery tracking and payment features',
    techStack: ['Flutter'],
    status: 'inactive',
    paymentStatus: 'pending',
    requiredTesters: 12,
    currentTesters: 0,
    testers: [],
    invitationLink: 'https://betafy.app/invite/food456',
    createdAt: '2024-01-16',
    paymentAmount: 1000,
  },
];

// Tech stack options
export const techStackOptions = [
  'Flutter',
  'React Native',
  'Kotlin',
  'Swift',
  'Ionic',
  'Xamarin',
  'NativeScript',
  'Cordova',
];

// Save/load functions (simulating localStorage)
export const saveGigs = (gigs: Gig[]) => {
  if (typeof window !== 'undefined') {
    localStorage.setItem('gigs', JSON.stringify(gigs));
  }
};

export const loadGigs = (): Gig[] => {
  if (typeof window !== 'undefined') {
    const stored = localStorage.getItem('gigs');
    if (stored) {
      return JSON.parse(stored);
    }
  }
  return mockGigs;
};

export const saveUser = (user: User) => {
  if (typeof window !== 'undefined') {
    localStorage.setItem('user', JSON.stringify(user));
  }
};

export const loadUser = (): User | null => {
  if (typeof window !== 'undefined') {
    const stored = localStorage.getItem('user');
    if (stored) {
      return JSON.parse(stored);
    }
  }
  return mockUser;
};

