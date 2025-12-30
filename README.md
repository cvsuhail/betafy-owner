# AppReady Owner - Gig Management Platform

A modern frontend application for app owners to manage their testing gigs. Built with Next.js 14, TypeScript, and Shadcn UI.

## Features

- **User Authentication**: Simple login system
- **Dashboard**: Overview of all gigs with statistics
- **Gig Creation**: Create new testing gigs with tech stack selection
- **Payment Flow**: Simulated payment processing
- **Tester Management**: Accept/reject testers, track app opens
- **Daily Usage Tracking**: Monitor tester activity for 14 days
- **Status Management**: Track gig status from inactive to completed

## Tech Stack

- **Next.js 14** - React framework
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling
- **Shadcn UI** - Component library
- **Lucide React** - Icons
- **date-fns** - Date formatting

## Getting Started

### Prerequisites

- Node.js 18+ and npm

### Installation

1. Install dependencies:
```bash
npm install
```

### Development

Start the development server:
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

**Note:** Use any email and password to login (demo mode).

### Build

Build for production:
```bash
npm run build
npm start
```

## Project Structure

```
├── app/
│   ├── dashboard/          # Main dashboard page
│   ├── login/              # Login page
│   ├── gigs/
│   │   ├── create/         # Create new gig
│   │   └── [id]/           # Gig detail page
│   │       └── payment/     # Payment page
│   ├── layout.tsx          # Root layout
│   ├── page.tsx            # Home/redirect page
│   └── globals.css         # Global styles
├── components/
│   └── ui/                 # Shadcn UI components
├── lib/
│   ├── data.ts             # Data models and mock data
│   └── utils.ts            # Utility functions
└── package.json
```

## Data Storage

The application uses `localStorage` to persist data (gigs and user information). All data is stored client-side only.

## Gig Status Flow

1. **Inactive** - Gig created, payment pending
2. **Active** - Payment completed, waiting for testers
3. **Ready to Test** - All testers joined, waiting for acceptance and app opens
4. **Testing Started** - Testing period active (Day 1-14)
5. **Completed** - 14 days completed

## Features Overview

### Dashboard
- View all gigs with status badges
- Statistics overview (total gigs, active, completed, total testers)
- Quick access to create new gigs

### Create Gig
- Title and description
- Tech stack selection (Flutter, React Native, Kotlin, Swift, Ionic, etc.)
- Set required testers (12-15)
- Set payment amount

### Gig Details
- **Testers Tab**: 
  - View all testers with their status (pending/accepted)
  - Accept or reject testers
  - See which testers have opened the app
  - Add testers (demo mode) to simulate tester joining
  - Mark app as opened (demo mode) to simulate tester actions
- **Daily Usage Tab**: 
  - Track daily activity for each tester (Day 1-14)
  - View screenshots count and usage time per day
  - See which testers are active each day
- **Invitation Tab**: 
  - Share invitation link with testers
  - Copy link to clipboard
- **Actions**: 
  - Start testing when all testers are accepted and have opened the app
  - View status overview and progress

## Demo Features

Since this is a frontend-only application, the following demo features are available:

1. **Add Tester**: Click "Add Tester (Demo)" button to simulate a tester joining with an email
2. **Mark App Opened**: For accepted testers, click "Mark App Opened (Demo)" to simulate them opening the app
3. **Payment**: Payment flow is simulated - just click "Pay Now" to proceed

## Data Persistence

All data is stored in browser `localStorage`. This means:
- Data persists across page refreshes
- Data is specific to each browser
- Clearing browser data will reset the application

## Demo Credentials

Use any email and password to login (demo mode).

## License

MIT

