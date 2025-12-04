'use client';

import { useState, useEffect, useMemo } from 'react';
import { format, formatDistanceToNow } from 'date-fns';
import { 
  Shield, 
  Users, 
  Briefcase, 
  UserCheck, 
  TrendingUp, 
  DollarSign,
  Calendar,
  Mail,
  Building,
  Activity,
  AlertTriangle,
  CheckCircle,
  XCircle,
  RefreshCw,
  Lock,
  Star,
  MapPin,
  Smartphone,
  Flag,
  CreditCard,
  Edit,
  Save,
  X,
  Send,
  Bell
} from 'lucide-react';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { getAllOwners, getAllGigs, getAllTesters, updateTesterPayment, updateTesterPaymentInUsers, createNotification, getAllNotifications } from '@/lib/firestore';
import { sendPaymentReminderEmail } from '@/lib/email';

const SUPERADMIN_PIN = '9562770397';

export default function SuperAdminPage() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  
  // Data states
  const [owners, setOwners] = useState<any[]>([]);
  const [testers, setTesters] = useState<any[]>([]);
  const [gigs, setGigs] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [sendingReminders, setSendingReminders] = useState<Set<string>>(new Set());
  const [activeTab, setActiveTab] = useState('owners');

  // Check if already authenticated (session storage)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const authStatus = sessionStorage.getItem('superadmin_auth');
      if (authStatus === 'true') {
        setIsAuthenticated(true);
        loadAllData();
      } else {
        setLoading(false);
      }
    }
  }, []);

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pin === SUPERADMIN_PIN) {
      setIsAuthenticated(true);
      setPinError(false);
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('superadmin_auth', 'true');
      }
      loadAllData();
    } else {
      setPinError(true);
      setPin('');
    }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setPin('');
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem('superadmin_auth');
    }
  };

  const loadAllData = async () => {
    setRefreshing(true);
    try {
      const [ownersData, gigsData, testersData, notificationsData] = await Promise.all([
        getAllOwners(),
        getAllGigs(),
        getAllTesters(),
        getAllNotifications(),
      ]);
      setOwners(ownersData);
      setGigs(gigsData);
      setTesters(testersData);
      setNotifications(notificationsData);
    } catch (error) {
      console.error('Error loading superadmin data:', error);
    } finally {
      setRefreshing(false);
      setLoading(false);
    }
  };

  const handleSendReminder = async (gig: any) => {
    const gigId = gig.id;
    if (sendingReminders.has(gigId)) return;

    setSendingReminders(prev => new Set(prev).add(gigId));
    
    try {
      const owner = owners.find(o => (o.uid || o.id) === gig.ownerId);
      if (!owner) {
        alert('Owner not found for this gig');
        return;
      }

      const ownerEmail = owner.email;
      const ownerName = owner.displayName || ownerEmail;
      const gigName = gig.gigName || gig.title || 'Untitled Gig';
      const gigAmount = gig.gigAmount || gig.paymentAmount || 0;

      // Send email
      const emailSent = await sendPaymentReminderEmail(
        ownerEmail,
        ownerName,
        gigName,
        gigAmount,
        gigId
      );

      // Create in-app notification
      await createNotification({
        ownerId: gig.ownerId,
        gigId: gigId,
        type: 'payment_reminder',
        title: 'Payment Reminder',
        message: `Payment of ₹${gigAmount.toLocaleString()} is pending for your gig "${gigName}". Please complete the payment to activate your gig.`,
        channel: ['email', 'in-app'],
        metadata: {
          gigName,
          amount: gigAmount,
        },
      });

      // Reload data to show updated notifications
      await loadAllData();

      if (emailSent) {
        alert(`Reminder sent successfully to ${ownerEmail}`);
      } else {
        alert(`Notification created, but email sending failed. Please check email service configuration.`);
      }
    } catch (error) {
      console.error('Error sending reminder:', error);
      alert('Failed to send reminder. Please try again.');
    } finally {
      setSendingReminders(prev => {
        const newSet = new Set(prev);
        newSet.delete(gigId);
        return newSet;
      });
    }
  };

  // Calculate stats
  const stats = useMemo(() => {
    const totalRevenue = gigs.reduce((sum, gig) => {
      const amount = gig.gigAmount || gig.paymentAmount || 0;
      const status = gig.paymentStatus || 'pending';
      return status === 'paid' || status === 'completed' ? sum + amount : sum;
    }, 0);

    const activeGigs = gigs.filter(g => {
      const status = g.gigStatus || g.status || 'draft';
      return ['active', 'ready_to_test', 'testing_started', 'running'].includes(status);
    }).length;

    const completedGigs = gigs.filter(g => {
      const status = g.gigStatus || g.status || 'draft';
      return status === 'completed';
    }).length;

    const pendingPayments = gigs.filter(g => {
      const status = g.paymentStatus || 'pending';
      return status === 'pending';
    }).length;

    const activeTesters = testers.filter(t => {
      const status = t.status || 'active';
      return status === 'active';
    }).length;

    const flaggedTesters = testers.filter(t => {
      const flags = t.cheatingFlags || {};
      return Object.values(flags).some(Boolean);
    }).length;

    return {
      totalOwners: owners.length,
      totalGigs: gigs.length,
      totalTesters: testers.length,
      activeGigs,
      completedGigs,
      pendingPayments,
      activeTesters,
      flaggedTesters,
      totalRevenue,
    };
  }, [owners, gigs, testers]);

  // Group gigs by owner
  const gigsByOwner = useMemo(() => {
    const grouped: Record<string, { owner: any; gigs: any[] }> = {};
    
    gigs.forEach(gig => {
      const ownerId = gig.ownerId;
      if (!grouped[ownerId]) {
        const owner = owners.find(o => o.uid === ownerId || o.id === ownerId);
        grouped[ownerId] = {
          owner: owner || { email: 'Unknown', displayName: 'Unknown Owner' },
          gigs: [],
        };
      }
      grouped[ownerId].gigs.push(gig);
    });

    return Object.values(grouped);
  }, [gigs, owners]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#e8f0fe] via-white to-[#f1f3f4]">
        <div className="text-center">
          <div className="mb-4 inline-block animate-spin rounded-full border-4 border-[#1a73e8] border-t-transparent h-12 w-12"></div>
          <p className="text-console-muted">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#e8f0fe] via-white to-[#f1f3f4] p-4">
        <Card className="w-full max-w-md border-2 border-console-stroke shadow-[0_20px_60px_rgba(60,64,67,0.15)]">
          <CardHeader className="text-center space-y-4 pb-6">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-[#1a73e8] to-[#4285f4] shadow-lg">
              <Shield className="h-8 w-8 text-white" />
            </div>
            <div>
              <CardTitle className="text-2xl font-bold text-console-ink">Super Admin Access</CardTitle>
              <CardDescription className="mt-2">Enter your PIN to continue</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handlePinSubmit} className="space-y-4">
              <div className="space-y-2">
                <Input
                  type="password"
                  placeholder="Enter PIN"
                  value={pin}
                  onChange={(e) => {
                    setPin(e.target.value);
                    setPinError(false);
                  }}
                  className={`h-12 text-center text-lg font-mono tracking-widest ${pinError ? 'border-red-500 focus-visible:ring-red-500' : ''}`}
                  autoFocus
                />
                {pinError && (
                  <p className="text-sm text-red-600 flex items-center gap-2">
                    <XCircle className="h-4 w-4" />
                    Invalid PIN. Please try again.
                  </p>
                )}
              </div>
              <Button type="submit" className="w-full h-12 text-base font-semibold" size="lg">
                <Lock className="mr-2 h-5 w-5" />
                Authenticate
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#e8f0fe] via-white to-[#f1f3f4] pb-20 md:pb-6">
      <div className="border-b border-console-stroke bg-white/80 backdrop-blur-sm sticky top-0 z-10 shadow-sm">
        <div className="container mx-auto px-4 py-3 md:py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 md:gap-3">
              <div className="flex h-8 w-8 md:h-10 md:w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#1a73e8] to-[#4285f4] shadow-md">
                <Shield className="h-5 w-5 md:h-6 md:w-6 text-white" />
              </div>
              <div>
                <h1 className="text-base md:text-xl font-bold text-console-ink">Super Admin</h1>
                <p className="text-[10px] md:text-xs text-console-muted hidden sm:block">Complete system overview</p>
              </div>
            </div>
            <div className="flex items-center gap-1 md:gap-2">
              <Button
                variant="outline"
                onClick={loadAllData}
                disabled={refreshing}
                size="sm"
                className="h-8 px-2 md:h-9 md:px-3"
              >
                <RefreshCw className={`h-3 w-3 md:h-4 md:w-4 md:mr-2 ${refreshing ? 'animate-spin' : ''}`} />
                <span className="hidden md:inline">Refresh</span>
              </Button>
              <Button variant="ghost" onClick={handleLogout} size="sm" className="h-8 px-2 md:h-9 md:px-3">
                <span className="hidden md:inline">Logout</span>
                <span className="md:hidden text-xs">Out</span>
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-3 md:px-4 py-4 md:py-6">
        {/* Stats Overview - Mobile Optimized */}
        <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-2 md:gap-4 mb-4 md:mb-6">
          <StatCard
            icon={Users}
            label="Total Owners"
            value={stats.totalOwners}
            description="Registered users"
            color="blue"
          />
          <StatCard
            icon={Briefcase}
            label="Total Gigs"
            value={stats.totalGigs}
            description={`${stats.activeGigs} active, ${stats.completedGigs} completed`}
            color="purple"
          />
          <StatCard
            icon={UserCheck}
            label="Total Testers"
            value={stats.totalTesters}
            description={`${stats.activeTesters} active, ${stats.flaggedTesters} flagged`}
            color="green"
          />
          <StatCard
            icon={DollarSign}
            label="Total Revenue"
            value={`₹${stats.totalRevenue.toLocaleString()}`}
            description={`${stats.pendingPayments} pending payments`}
            color="amber"
          />
        </div>

        {/* Main Content Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4 md:space-y-6">
          {/* Desktop Tabs */}
          <TabsList className="hidden md:grid w-full grid-cols-5 bg-white/80 backdrop-blur-sm border border-console-stroke rounded-2xl p-1.5 shadow-sm">
            <TabsTrigger value="owners" className="rounded-xl data-[state=active]:bg-[#1a73e8] data-[state=active]:text-white">
              <Users className="mr-2 h-4 w-4" />
              Owners ({stats.totalOwners})
            </TabsTrigger>
            <TabsTrigger value="testers" className="rounded-xl data-[state=active]:bg-[#1a73e8] data-[state=active]:text-white">
              <UserCheck className="mr-2 h-4 w-4" />
              Testers ({stats.totalTesters})
            </TabsTrigger>
            <TabsTrigger value="gigs" className="rounded-xl data-[state=active]:bg-[#1a73e8] data-[state=active]:text-white">
              <Briefcase className="mr-2 h-4 w-4" />
              Gigs ({stats.totalGigs})
            </TabsTrigger>
            <TabsTrigger value="gigs-by-owner" className="rounded-xl data-[state=active]:bg-[#1a73e8] data-[state=active]:text-white">
              <Building className="mr-2 h-4 w-4" />
              By Owner
            </TabsTrigger>
            <TabsTrigger value="payments" className="rounded-xl data-[state=active]:bg-[#1a73e8] data-[state=active]:text-white">
              <CreditCard className="mr-2 h-4 w-4" />
              Payments
            </TabsTrigger>
          </TabsList>

          <TabsContent value="owners" className="space-y-4">
            <OwnersTab owners={owners} />
          </TabsContent>

          <TabsContent value="testers" className="space-y-4">
            <TestersTab testers={testers} />
          </TabsContent>

          <TabsContent value="gigs" className="space-y-4">
            <GigsTab 
              gigs={gigs} 
              owners={owners} 
              notifications={notifications}
              onSendReminder={handleSendReminder}
              sendingReminders={sendingReminders}
            />
          </TabsContent>

          <TabsContent value="gigs-by-owner" className="space-y-4">
            <GigsByOwnerTab gigsByOwner={gigsByOwner} />
          </TabsContent>

          <TabsContent value="payments" className="space-y-4">
            <PaymentsTab 
              testers={testers} 
              gigs={gigs}
              onRefresh={loadAllData}
            />
          </TabsContent>
        </Tabs>

        {/* Mobile Bottom Navigation */}
        <div className="fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-console-stroke shadow-lg md:hidden">
          <div className="grid grid-cols-5 h-16">
            <button
              onClick={() => setActiveTab('owners')}
              className={`flex flex-col items-center justify-center gap-0.5 transition-colors relative ${
                activeTab === 'owners' ? 'text-[#1a73e8] bg-[#e8f0fe]' : 'text-console-muted'
              }`}
            >
              <div className="relative">
                <Users className="h-5 w-5" />
                {stats.totalOwners > 0 && (
                  <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-[#1a73e8] text-white text-[9px] flex items-center justify-center font-bold">
                    {stats.totalOwners}
                  </span>
                )}
              </div>
              <span className="text-[10px] font-medium">Owners</span>
            </button>
            <button
              onClick={() => setActiveTab('testers')}
              className={`flex flex-col items-center justify-center gap-0.5 transition-colors relative ${
                activeTab === 'testers' ? 'text-[#1a73e8] bg-[#e8f0fe]' : 'text-console-muted'
              }`}
            >
              <div className="relative">
                <UserCheck className="h-5 w-5" />
                {stats.totalTesters > 0 && (
                  <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-[#1a73e8] text-white text-[9px] flex items-center justify-center font-bold">
                    {stats.totalTesters}
                  </span>
                )}
              </div>
              <span className="text-[10px] font-medium">Testers</span>
            </button>
            <button
              onClick={() => setActiveTab('gigs')}
              className={`flex flex-col items-center justify-center gap-0.5 transition-colors relative ${
                activeTab === 'gigs' ? 'text-[#1a73e8] bg-[#e8f0fe]' : 'text-console-muted'
              }`}
            >
              <div className="relative">
                <Briefcase className="h-5 w-5" />
                {stats.totalGigs > 0 && (
                  <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-[#1a73e8] text-white text-[9px] flex items-center justify-center font-bold">
                    {stats.totalGigs}
                  </span>
                )}
              </div>
              <span className="text-[10px] font-medium">Gigs</span>
            </button>
            <button
              onClick={() => setActiveTab('gigs-by-owner')}
              className={`flex flex-col items-center justify-center gap-0.5 transition-colors ${
                activeTab === 'gigs-by-owner' ? 'text-[#1a73e8] bg-[#e8f0fe]' : 'text-console-muted'
              }`}
            >
              <Building className="h-5 w-5" />
              <span className="text-[10px] font-medium">By Owner</span>
            </button>
            <button
              onClick={() => setActiveTab('payments')}
              className={`flex flex-col items-center justify-center gap-0.5 transition-colors ${
                activeTab === 'payments' ? 'text-[#1a73e8] bg-[#e8f0fe]' : 'text-console-muted'
              }`}
            >
              <CreditCard className="h-5 w-5" />
              <span className="text-[10px] font-medium">Payments</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// Stat Card Component - Mobile Optimized
function StatCard({ 
  icon: Icon, 
  label, 
  value, 
  description, 
  color 
}: { 
  icon: any; 
  label: string; 
  value: string | number; 
  description: string; 
  color: 'blue' | 'purple' | 'green' | 'amber';
}) {
  const colorClasses = {
    blue: 'from-blue-50 to-blue-100 border-blue-200 text-blue-700',
    purple: 'from-purple-50 to-purple-100 border-purple-200 text-purple-700',
    green: 'from-green-50 to-green-100 border-green-200 text-green-700',
    amber: 'from-amber-50 to-amber-100 border-amber-200 text-amber-700',
  };

  const iconBgClasses = {
    blue: 'bg-blue-500',
    purple: 'bg-purple-500',
    green: 'bg-green-500',
    amber: 'bg-amber-500',
  };

  return (
    <Card className={`group relative overflow-hidden border-2 bg-gradient-to-br ${colorClasses[color]} transition-all duration-300 hover:-translate-y-1 hover:shadow-lg`}>
      <div className={`absolute right-0 top-0 h-16 w-16 md:h-24 md:w-24 rounded-full ${iconBgClasses[color]} opacity-20 blur-2xl`} />
      <CardContent className="relative p-3 md:p-6">
        <div className="flex items-center justify-between">
          <div className="flex-1 min-w-0">
            <p className="text-[10px] md:text-xs font-bold uppercase tracking-wider text-current/70 mb-1 md:mb-2 truncate">{label}</p>
            <p className="text-xl md:text-3xl font-bold text-current mb-0.5 md:mb-1 truncate">{value}</p>
            <p className="text-[9px] md:text-xs font-medium text-current/60 line-clamp-1">{description}</p>
          </div>
          <div className={`flex h-8 w-8 md:h-12 md:w-12 items-center justify-center rounded-lg md:rounded-xl bg-white shadow-md transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6 flex-shrink-0 ml-2`}>
            <Icon className={`h-4 w-4 md:h-6 md:w-6 text-current`} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// Owners Tab
function OwnersTab({ owners }: { owners: any[] }) {
  if (owners.length === 0) {
    return (
      <Card className="border-dashed">
        <CardContent className="p-12 text-center">
          <Users className="mx-auto h-12 w-12 text-console-muted opacity-50 mb-4" />
          <p className="text-base font-semibold text-console-ink">No owners found</p>
          <p className="text-sm text-console-muted mt-2">Owners will appear here once they register</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="p-4 md:p-6">
        <CardTitle className="text-lg md:text-xl">All Owners</CardTitle>
        <CardDescription className="text-xs md:text-sm">Complete list of registered owners (users without deviceId)</CardDescription>
      </CardHeader>
      <CardContent className="p-0">
        <div className="hidden md:grid md:grid-cols-[2fr_150px_150px_150px_150px] md:gap-4 md:px-6 md:py-3 md:text-xs md:font-semibold md:uppercase md:tracking-[0.16em] md:text-console-muted border-b border-console-stroke/50">
          <span>Owner</span>
          <span>Role</span>
          <span>Provider</span>
          <span>UID</span>
          <span>Joined</span>
        </div>
        <div className="divide-y divide-console-stroke/50">
          {owners.map((owner) => (
            <div
              key={owner.id || owner.uid}
              className="group bg-white px-4 py-4 md:px-6 md:py-5 transition-all duration-300 hover:bg-[#e8f0fe]/30 md:grid md:grid-cols-[2fr_150px_150px_150px_150px] md:gap-4"
            >
              <div className="space-y-2 md:space-y-1">
                <div className="flex items-center gap-2 md:gap-3">
                  {owner.photoURL ? (
                    <img 
                      src={owner.photoURL} 
                      alt={owner.displayName || owner.email}
                      className="h-8 w-8 md:h-10 md:w-10 rounded-full object-cover flex-shrink-0"
                    />
                  ) : (
                    <div className="flex h-8 w-8 md:h-10 md:w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#e8f0fe] to-[#d2e3fc] text-xs md:text-sm font-bold text-[#1a73e8] flex-shrink-0">
                      {owner.displayName?.[0]?.toUpperCase() || owner.email?.[0]?.toUpperCase() || 'U'}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-sm md:text-base text-console-ink truncate">{owner.displayName || 'No name'}</p>
                    <p className="text-xs md:text-sm text-console-muted flex items-center gap-1 truncate">
                      <Mail className="h-3 w-3 flex-shrink-0" />
                      <span className="truncate">{owner.email}</span>
                    </p>
                  </div>
                </div>
              </div>
              <div className="space-y-1 mt-2 md:mt-0">
                <p className="text-xs font-semibold uppercase text-console-muted md:hidden">Role</p>
                <Badge variant="secondary" className="text-xs">{owner.role || 'OWNER'}</Badge>
              </div>
              <div className="space-y-1">
                <p className="text-xs font-semibold uppercase text-console-muted md:hidden">Provider</p>
                <p className="text-xs md:text-sm text-console-ink capitalize">{owner.provider || 'email'}</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs font-semibold uppercase text-console-muted md:hidden">UID</p>
                <p className="text-[10px] md:text-xs text-console-muted font-mono truncate">{owner.uid || owner.id || 'N/A'}</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs font-semibold uppercase text-console-muted md:hidden">Joined</p>
                <p className="text-xs md:text-sm text-console-ink">
                  {owner.createdAt ? formatDistanceToNow(new Date(owner.createdAt), { addSuffix: true }) : 'N/A'}
                </p>
                {owner.createdAt && (
                  <p className="text-[10px] md:text-xs text-console-muted">
                    {format(new Date(owner.createdAt), 'MMM dd, yyyy')}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

// Testers Tab
function TestersTab({ testers }: { testers: any[] }) {
  const rankedTesters = useMemo(() => {
    if (!testers.length) return [];
    return testers
      .slice()
      .map(t => ({
        ...t,
        rating: t.testerDetails?.rating ?? t.rating ?? 0,
        completion: typeof t.testCompletion === 'number' ? t.testCompletion : 0,
        displayName: t.testerDetails?.name || t.displayName || t.email || 'Unknown',
        email: t.testerDetails?.email || t.email || 'N/A',
        deviceId: t.deviceId || 'N/A',
      }))
      .sort((a, b) => (b.rating || 0) - (a.rating || 0) || (b.completion || 0) - (a.completion || 0))
      .map((t, index) => ({ ...t, rank: index + 1 }));
  }, [testers]);

  if (testers.length === 0) {
    return (
      <Card className="border-dashed">
        <CardContent className="p-12 text-center">
          <UserCheck className="mx-auto h-12 w-12 text-console-muted opacity-50 mb-4" />
          <p className="text-base font-semibold text-console-ink">No testers found</p>
          <p className="text-sm text-console-muted mt-2">Testers will appear here once they join gigs</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="p-4 md:p-6">
        <CardTitle className="text-lg md:text-xl">All Testers</CardTitle>
        <CardDescription className="text-xs md:text-sm">Complete list of testers from users collection and gigs (users with deviceId)</CardDescription>
      </CardHeader>
      <CardContent className="p-0">
        <div className="hidden md:grid md:grid-cols-[80px_minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)] md:gap-4 md:px-6 md:py-3 md:text-xs md:font-semibold md:uppercase md:tracking-[0.16em] md:text-console-muted border-b border-console-stroke/50">
          <span>Rank</span>
          <span>Tester</span>
          <span>Device Info</span>
          <span>Gig</span>
          <span>Usage & Progress</span>
          <span>Status</span>
        </div>
        <div className="divide-y divide-console-stroke/50">
          {rankedTesters.map((tester) => {
            const hasFlags = tester.cheatingFlags && Object.values(tester.cheatingFlags).some(Boolean);
            const testerKey = tester.testerId || tester.uid || tester.id || `tester-${tester.rank}`;
            return (
              <div
                key={testerKey}
                className="group bg-white px-4 py-4 md:px-6 md:py-5 transition-all duration-300 hover:bg-[#e8f0fe]/30 md:grid md:grid-cols-[80px_minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)] md:gap-4"
              >
                <div className="flex items-center mb-2 md:mb-0">
                  <div className="flex h-8 w-8 md:h-10 md:w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#e8f0fe] to-[#d2e3fc] text-xs md:text-sm font-bold text-[#1a73e8]">
                    #{tester.rank}
                  </div>
                </div>
                <div className="space-y-2 mb-3 md:mb-0">
                  <div className="flex flex-wrap items-center gap-2">
                    {tester.photoURL ? (
                      <img 
                        src={tester.photoURL} 
                        alt={tester.displayName}
                        className="h-6 w-6 md:h-8 md:w-8 rounded-full object-cover flex-shrink-0"
                      />
                    ) : null}
                    <p className="font-semibold text-sm md:text-base text-console-ink truncate">{tester.displayName}</p>
                    {(tester.rating || tester.rating === 0) && tester.rating > 0 && (
                      <Badge variant="secondary" className="gap-1 text-xs">
                        <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                        {tester.rating.toFixed(1)}
                      </Badge>
                    )}
                  </div>
                  <p className="text-[10px] md:text-xs text-console-muted flex items-center gap-1 truncate">
                    <Mail className="h-3 w-3 flex-shrink-0" />
                    <span className="truncate">{tester.email}</span>
                  </p>
                  {tester.geoLocation && (
                    <div className="flex items-center gap-1 text-[10px] md:text-xs text-console-muted">
                      <MapPin className="h-3 w-3 flex-shrink-0" />
                      <span className="truncate">
                        {tester.geoLocation.city && `${tester.geoLocation.city}, `}
                        {tester.geoLocation.country}
                      </span>
                    </div>
                  )}
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-semibold uppercase text-console-muted md:hidden">Device Info</p>
                  <div className="space-y-1">
                    <p className="text-xs md:text-sm text-console-ink flex items-center gap-1 truncate">
                      <Smartphone className="h-3 w-3 flex-shrink-0" />
                      <span className="truncate">{tester.deviceId}</span>
                    </p>
                    {tester.isEmulator !== undefined && (
                      <Badge variant={tester.isEmulator ? 'outline' : 'secondary'} className="text-[10px] md:text-xs">
                        {tester.isEmulator ? 'Emulator' : 'Real Device'}
                      </Badge>
                    )}
                    {tester.isRooted !== undefined && tester.isRooted && (
                      <Badge variant="outline" className="text-[10px] md:text-xs text-red-600">
                        Rooted
                      </Badge>
                    )}
                  </div>
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-semibold uppercase text-console-muted md:hidden">Gig</p>
                  {tester.gigName ? (
                    <>
                      <p className="text-xs md:text-sm font-semibold text-console-ink truncate">{tester.gigName}</p>
                      <p className="text-[10px] md:text-xs text-console-muted">Gig ID: {tester.gigId?.slice(0, 8)}...</p>
                    </>
                  ) : (
                    <p className="text-xs md:text-sm text-console-muted">Not assigned</p>
                  )}
                </div>
                <div className="space-y-2 text-[10px] md:text-xs">
                  <p className="text-xs font-semibold uppercase text-console-muted md:hidden">Usage & Progress</p>
                  {tester.continuousDays !== undefined && (
                    <div className="flex flex-wrap items-center gap-1 md:gap-2">
                      <span className="rounded-full bg-[#e8f0fe] px-2 md:px-3 py-0.5 md:py-1 text-[10px] md:text-xs">
                        Streak: <span className="font-bold">{tester.continuousDays || 0}d</span>
                      </span>
                      {tester.testCompletion !== undefined && (
                        <span className="rounded-full bg-console-tint px-2 md:px-3 py-0.5 md:py-1 text-[10px] md:text-xs">
                          {((tester.testCompletion || 0) * 100).toFixed(0)}%
                        </span>
                      )}
                    </div>
                  )}
                  {tester.lastUsedAt && (
                    <p className="text-console-muted text-[10px] md:text-xs">
                      Last seen {formatDistanceToNow(new Date(tester.lastUsedAt), { addSuffix: true })}
                    </p>
                  )}
                  {tester.createdAt && (
                    <p className="text-console-muted text-[10px] md:text-xs">
                      Joined {formatDistanceToNow(new Date(tester.createdAt), { addSuffix: true })}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase text-console-muted md:hidden">Status</p>
                  <Badge variant={tester.status === 'active' ? 'default' : 'outline'} className="text-xs">
                    {tester.status || 'active'}
                  </Badge>
                  {hasFlags && (
                    <div className="flex items-center gap-1 text-[10px] md:text-xs text-red-600">
                      <Flag className="h-3 w-3" />
                      <span>Flags</span>
                    </div>
                  )}
                  {tester.source && (
                    <Badge variant="outline" className="text-[10px] md:text-xs">
                      {tester.source}
                    </Badge>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

// Gigs Tab
function GigsTab({ 
  gigs, 
  owners, 
  notifications,
  onSendReminder,
  sendingReminders 
}: { 
  gigs: any[]; 
  owners: any[]; 
  notifications: any[];
  onSendReminder: (gig: any) => void;
  sendingReminders: Set<string>;
}) {
  const getGigStatus = (gig: any) => gig.gigStatus || gig.status || 'draft';
  const getGigTitle = (gig: any) => gig.gigName || gig.title || 'Untitled Gig';
  const getOwnerName = (ownerId: string) => {
    const owner = owners.find(o => o.uid === ownerId || o.id === ownerId);
    return owner?.displayName || owner?.email || 'Unknown';
  };

  const getLatestReminderStatus = (gigId: string, ownerId: string) => {
    const reminderNotifications = notifications.filter(n => 
      n.gigId === gigId && 
      n.ownerId === ownerId && 
      n.type === 'payment_reminder'
    );
    
    if (reminderNotifications.length === 0) return null;
    
    // Sort by createdAt descending and get the latest
    const latest = reminderNotifications.sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )[0];
    
    return {
      read: latest.read,
      readAt: latest.readAt,
      createdAt: latest.createdAt,
    };
  };

  const statusMeta: Record<string, { label: string; variant: any }> = {
    draft: { label: 'Draft', variant: 'outline' },
    inactive: { label: 'Inactive', variant: 'outline' },
    active: { label: 'Active', variant: 'secondary' },
    ready_to_test: { label: 'Ready', variant: 'default' },
    testing_started: { label: 'Testing', variant: 'default' },
    running: { label: 'Running', variant: 'default' },
    completed: { label: 'Completed', variant: 'default' },
    cancelled: { label: 'Cancelled', variant: 'outline' },
  };

  if (gigs.length === 0) {
    return (
      <Card className="border-dashed">
        <CardContent className="p-12 text-center">
          <Briefcase className="mx-auto h-12 w-12 text-console-muted opacity-50 mb-4" />
          <p className="text-base font-semibold text-console-ink">No gigs found</p>
          <p className="text-sm text-console-muted mt-2">Gigs will appear here once created</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="p-4 md:p-6">
        <CardTitle className="text-lg md:text-xl">All Gigs</CardTitle>
        <CardDescription className="text-xs md:text-sm">Complete list of all gigs in the system</CardDescription>
      </CardHeader>
      <CardContent className="p-0">
        <div className="hidden md:grid md:grid-cols-[2fr_1fr_1fr_1fr_1fr_150px] md:gap-4 md:px-6 md:py-3 md:text-xs md:font-semibold md:uppercase md:tracking-[0.16em] md:text-console-muted border-b border-console-stroke/50">
          <span>Gig</span>
          <span>Testers</span>
          <span>Payment</span>
          <span>Tech Stack</span>
          <span>Created</span>
          <span>Actions</span>
        </div>
        <div className="divide-y divide-console-stroke/50">
          {gigs.map((gig) => {
            const status = getGigStatus(gig);
            const meta = statusMeta[status] || statusMeta.draft;
            const currentTesters = gig.assignedTestersCount || gig.currentTesters || 0;
            const requiredTesters = gig.requiredTestersNumber || gig.requiredTesters || 0;
            const paymentStatus = gig.paymentStatus || 'pending';
            
            const reminderStatus = getLatestReminderStatus(gig.id, gig.ownerId);
            const isPending = paymentStatus === 'pending';
            const isSending = sendingReminders.has(gig.id);
            
            return (
              <div
                key={gig.id}
                className="group bg-white px-4 py-4 md:px-6 md:py-5 transition-all duration-300 hover:bg-[#e8f0fe]/30 md:grid md:grid-cols-[2fr_1fr_1fr_1fr_1fr_150px] md:gap-4"
              >
                <div className="space-y-2 mb-3 md:mb-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-bold text-console-ink text-base md:text-lg">{getGigTitle(gig)}</p>
                    <Badge variant={meta.variant} className="text-xs">{meta.label}</Badge>
                  </div>
                  <p className="text-xs md:text-sm text-console-muted line-clamp-2">{gig.gigDescription || gig.description || 'No description'}</p>
                  <div className="flex items-center gap-2 text-[10px] md:text-xs text-console-muted">
                    <Building className="h-3 w-3 flex-shrink-0" />
                    <span className="truncate">Owner: {getOwnerName(gig.ownerId)}</span>
                  </div>
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-semibold uppercase text-console-muted md:hidden">Testers</p>
                  <p className="text-xs md:text-sm font-semibold text-console-ink">
                    {currentTesters}/{requiredTesters}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-semibold uppercase text-console-muted md:hidden">Payment</p>
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant={paymentStatus === 'paid' || paymentStatus === 'completed' ? 'default' : 'outline'} className="text-xs">
                      {paymentStatus === 'paid' || paymentStatus === 'completed' ? (
                        <CheckCircle className="mr-1 h-3 w-3" />
                      ) : (
                        <XCircle className="mr-1 h-3 w-3" />
                      )}
                      {paymentStatus}
                    </Badge>
                  </div>
                  <p className="text-[10px] md:text-xs text-console-muted">₹{gig.gigAmount || gig.paymentAmount || 0}</p>
                  {reminderStatus && (
                    <div className="mt-1 flex items-center gap-1">
                      <Bell className={`h-3 w-3 ${reminderStatus.read ? 'text-console-muted' : 'text-amber-600'}`} />
                      <span className={`text-[10px] md:text-xs ${reminderStatus.read ? 'text-console-muted' : 'text-amber-600 font-semibold'}`}>
                        {reminderStatus.read ? 'Read' : 'Unread'}
                      </span>
                    </div>
                  )}
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-semibold uppercase text-console-muted md:hidden">Tech Stack</p>
                  <p className="text-xs md:text-sm text-console-ink truncate">{gig.techStack || 'N/A'}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-semibold uppercase text-console-muted md:hidden">Created</p>
                  <p className="text-xs md:text-sm text-console-ink">
                    {gig.createdDate || gig.createdAt 
                      ? format(new Date(gig.createdDate || gig.createdAt), 'MMM dd, yyyy')
                      : 'N/A'}
                  </p>
                </div>
                <div className="space-y-1 mt-3 md:mt-0">
                  <p className="text-xs font-semibold uppercase text-console-muted md:hidden">Actions</p>
                  {isPending && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => onSendReminder(gig)}
                      disabled={isSending}
                      className="w-full md:w-auto text-xs h-8"
                    >
                      {isSending ? (
                        <>
                          <RefreshCw className="mr-1 h-3 w-3 animate-spin" />
                          <span className="hidden md:inline">Sending...</span>
                        </>
                      ) : (
                        <>
                          <Send className="mr-1 h-3 w-3" />
                          <span className="hidden md:inline">Send Reminder</span>
                          <span className="md:hidden">Remind</span>
                        </>
                      )}
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

// Gigs By Owner Tab
function GigsByOwnerTab({ gigsByOwner }: { gigsByOwner: Array<{ owner: any; gigs: any[] }> }) {
  if (gigsByOwner.length === 0) {
    return (
      <Card className="border-dashed">
        <CardContent className="p-12 text-center">
          <Building className="mx-auto h-12 w-12 text-console-muted opacity-50 mb-4" />
          <p className="text-base font-semibold text-console-ink">No gigs by owner found</p>
          <p className="text-sm text-console-muted mt-2">Gigs grouped by owner will appear here</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4 md:space-y-6">
      {gigsByOwner.map((group) => (
        <Card key={group.owner.uid || group.owner.id || group.owner.email}>
          <CardHeader className="p-4 md:p-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2 md:gap-3 min-w-0 flex-1">
                <div className="flex h-10 w-10 md:h-12 md:w-12 items-center justify-center rounded-full bg-gradient-to-br from-[#e8f0fe] to-[#d2e3fc] text-base md:text-lg font-bold text-[#1a73e8] flex-shrink-0">
                  {group.owner.displayName?.[0]?.toUpperCase() || group.owner.email?.[0]?.toUpperCase() || 'U'}
                </div>
                <div className="min-w-0 flex-1">
                  <CardTitle className="text-base md:text-lg truncate">{group.owner.displayName || group.owner.email || 'Unknown Owner'}</CardTitle>
                  <CardDescription className="flex items-center gap-1 text-xs md:text-sm">
                    <Mail className="h-3 w-3 flex-shrink-0" />
                    <span className="truncate">{group.owner.email}</span>
                  </CardDescription>
                </div>
              </div>
              <Badge variant="secondary" className="text-sm md:text-lg px-3 md:px-4 py-1.5 md:py-2 flex-shrink-0">
                {group.gigs.length} {group.gigs.length === 1 ? 'Gig' : 'Gigs'}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="p-4 md:p-6 pt-0">
            <div className="space-y-2 md:space-y-3">
              {group.gigs.map((gig) => {
                const status = gig.gigStatus || gig.status || 'draft';
                const statusMeta: Record<string, { label: string; variant: any }> = {
                  draft: { label: 'Draft', variant: 'outline' },
                  inactive: { label: 'Inactive', variant: 'outline' },
                  active: { label: 'Active', variant: 'secondary' },
                  ready_to_test: { label: 'Ready', variant: 'default' },
                  testing_started: { label: 'Testing', variant: 'default' },
                  running: { label: 'Running', variant: 'default' },
                  completed: { label: 'Completed', variant: 'default' },
                  cancelled: { label: 'Cancelled', variant: 'outline' },
                };
                const meta = statusMeta[status] || statusMeta.draft;
                const currentTesters = gig.assignedTestersCount || gig.currentTesters || 0;
                const requiredTesters = gig.requiredTestersNumber || gig.requiredTesters || 0;

                return (
                  <div
                    key={gig.id}
                    className="group rounded-xl md:rounded-2xl border border-console-stroke bg-white p-3 md:p-4 transition-all duration-300 hover:border-[#1a73e8]/30 hover:bg-[#e8f0fe]/30 hover:shadow-md"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 md:gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-1 md:mb-2">
                          <p className="font-semibold text-sm md:text-base text-console-ink truncate">{gig.gigName || gig.title || 'Untitled Gig'}</p>
                          <Badge variant={meta.variant} className="text-xs">{meta.label}</Badge>
                        </div>
                        <p className="text-xs md:text-sm text-console-muted line-clamp-1 mb-2">
                          {gig.gigDescription || gig.description || 'No description'}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 md:gap-4 text-[10px] md:text-xs text-console-muted">
                          <span className="flex items-center gap-1">
                            <Users className="h-3 w-3 flex-shrink-0" />
                            {currentTesters}/{requiredTesters} testers
                          </span>
                          <span className="flex items-center gap-1">
                            <DollarSign className="h-3 w-3 flex-shrink-0" />
                            ₹{gig.gigAmount || gig.paymentAmount || 0}
                          </span>
                          {gig.createdDate && (
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3 w-3 flex-shrink-0" />
                              {format(new Date(gig.createdDate), 'MMM dd, yyyy')}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

// Payments Tab
function PaymentsTab({ testers, gigs, onRefresh }: { testers: any[]; gigs: any[]; onRefresh: () => void }) {
  const [editingTester, setEditingTester] = useState<string | null>(null);
  const [paymentData, setPaymentData] = useState<{
    upiId: string;
    gpayNumber: string;
    paymentStatus: 'pending' | 'paid' | 'not_paid';
    paymentAmount: string;
    notes: string;
  }>({
    upiId: '',
    gpayNumber: '',
    paymentStatus: 'pending',
    paymentAmount: '',
    notes: '',
  });
  const [saving, setSaving] = useState(false);

  // Filter testers from completed gigs
  const completedGigs = useMemo(() => {
    return gigs.filter(g => {
      const status = g.gigStatus || g.status || 'draft';
      return status === 'completed';
    });
  }, [gigs]);

  const testersForPayment = useMemo(() => {
    const testerMap = new Map<string, any>();
    
    testers.forEach(tester => {
      const gig = gigs.find(g => g.id === tester.gigId);
      if (gig) {
        const status = gig.gigStatus || gig.status || 'draft';
        if (status === 'completed') {
          const key = tester.testerId || tester.uid || tester.id;
          if (key) {
            testerMap.set(key, {
              ...tester,
              gigName: tester.gigName || gig.gigName || gig.title || 'Untitled Gig',
              gigStatus: status,
            });
          }
        }
      }
    });

    return Array.from(testerMap.values());
  }, [testers, gigs]);

  const paymentStats = useMemo(() => {
    const paid = testersForPayment.filter(t => 
      t.paymentInfo?.paymentStatus === 'paid'
    ).length;
    const pending = testersForPayment.filter(t => 
      !t.paymentInfo || t.paymentInfo?.paymentStatus === 'pending'
    ).length;
    const notPaid = testersForPayment.filter(t => 
      t.paymentInfo?.paymentStatus === 'not_paid'
    ).length;

    const totalAmount = testersForPayment.reduce((sum, t) => {
      return sum + (t.paymentInfo?.paymentAmount || 0);
    }, 0);

    return { paid, pending, notPaid, totalAmount };
  }, [testersForPayment]);

  const handleEdit = (tester: any) => {
    setEditingTester(tester.testerId || tester.uid || tester.id);
    setPaymentData({
      upiId: tester.paymentInfo?.upiId || '',
      gpayNumber: tester.paymentInfo?.gpayNumber || '',
      paymentStatus: tester.paymentInfo?.paymentStatus || 'pending',
      paymentAmount: tester.paymentInfo?.paymentAmount?.toString() || '',
      notes: tester.paymentInfo?.notes || '',
    });
  };

  const handleCancel = () => {
    setEditingTester(null);
    setPaymentData({
      upiId: '',
      gpayNumber: '',
      paymentStatus: 'pending',
      paymentAmount: '',
      notes: '',
    });
  };

  const handleSave = async (tester: any) => {
    setSaving(true);
    try {
      const paymentInfo = {
        upiId: paymentData.upiId || undefined,
        gpayNumber: paymentData.gpayNumber || undefined,
        paymentStatus: paymentData.paymentStatus,
        paymentAmount: paymentData.paymentAmount ? parseFloat(paymentData.paymentAmount) : undefined,
        paidAt: paymentData.paymentStatus === 'paid' ? new Date().toISOString() : undefined,
        paidBy: paymentData.paymentStatus === 'paid' ? 'Super Admin' : undefined,
        notes: paymentData.notes || undefined,
      };

      if (tester.gigId) {
        // Update tester in gig
        await updateTesterPayment(tester.gigId, tester.testerId || tester.uid, paymentInfo);
      } else if (tester.uid) {
        // Update tester in users collection
        await updateTesterPaymentInUsers(tester.uid, paymentInfo);
      }

      setEditingTester(null);
      onRefresh();
    } catch (error) {
      console.error('Error saving payment info:', error);
      alert('Failed to save payment information. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  if (testersForPayment.length === 0) {
    return (
      <Card className="border-dashed">
        <CardContent className="p-12 text-center">
          <CreditCard className="mx-auto h-12 w-12 text-console-muted opacity-50 mb-4" />
          <p className="text-base font-semibold text-console-ink">No testers from completed gigs</p>
          <p className="text-sm text-console-muted mt-2">Testers from completed gigs will appear here for payment management</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4 md:space-y-6">
      {/* Payment Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-4">
        <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200">
          <CardContent className="p-3 md:p-4">
            <div className="flex items-center justify-between">
              <div className="min-w-0 flex-1">
                <p className="text-[10px] md:text-xs font-semibold uppercase text-green-700 mb-0.5 md:mb-1 truncate">Paid</p>
                <p className="text-lg md:text-2xl font-bold text-green-800 truncate">{paymentStats.paid}</p>
              </div>
              <CheckCircle className="h-6 w-6 md:h-8 md:w-8 text-green-600 flex-shrink-0 ml-2" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-amber-50 to-amber-100 border-amber-200">
          <CardContent className="p-3 md:p-4">
            <div className="flex items-center justify-between">
              <div className="min-w-0 flex-1">
                <p className="text-[10px] md:text-xs font-semibold uppercase text-amber-700 mb-0.5 md:mb-1 truncate">Pending</p>
                <p className="text-lg md:text-2xl font-bold text-amber-800 truncate">{paymentStats.pending}</p>
              </div>
              <AlertTriangle className="h-6 w-6 md:h-8 md:w-8 text-amber-600 flex-shrink-0 ml-2" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-red-50 to-red-100 border-red-200">
          <CardContent className="p-3 md:p-4">
            <div className="flex items-center justify-between">
              <div className="min-w-0 flex-1">
                <p className="text-[10px] md:text-xs font-semibold uppercase text-red-700 mb-0.5 md:mb-1 truncate">Not Paid</p>
                <p className="text-lg md:text-2xl font-bold text-red-800 truncate">{paymentStats.notPaid}</p>
              </div>
              <XCircle className="h-6 w-6 md:h-8 md:w-8 text-red-600 flex-shrink-0 ml-2" />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
          <CardContent className="p-3 md:p-4">
            <div className="flex items-center justify-between">
              <div className="min-w-0 flex-1">
                <p className="text-[10px] md:text-xs font-semibold uppercase text-blue-700 mb-0.5 md:mb-1 truncate">Total Amount</p>
                <p className="text-lg md:text-2xl font-bold text-blue-800 truncate">₹{paymentStats.totalAmount.toLocaleString()}</p>
              </div>
              <DollarSign className="h-6 w-6 md:h-8 md:w-8 text-blue-600 flex-shrink-0 ml-2" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Testers Payment List */}
      <Card>
        <CardHeader className="p-4 md:p-6">
          <CardTitle className="text-lg md:text-xl">Tester Payment Management</CardTitle>
          <CardDescription className="text-xs md:text-sm">Manage payments for testers from completed gigs</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="hidden md:grid md:grid-cols-[2fr_1.5fr_1fr_1fr_1fr_120px] md:gap-4 md:px-6 md:py-3 md:text-xs md:font-semibold md:uppercase md:tracking-[0.16em] md:text-console-muted border-b border-console-stroke/50">
            <span>Tester</span>
            <span>Payment Info</span>
            <span>Amount</span>
            <span>Status</span>
            <span>Gig</span>
            <span>Action</span>
          </div>
          <div className="divide-y divide-console-stroke/50">
            {testersForPayment.map((tester) => {
              const testerKey = tester.testerId || tester.uid || tester.id;
              const isEditing = editingTester === testerKey;
              const paymentInfo = tester.paymentInfo || {};
              const paymentStatus = paymentInfo.paymentStatus || 'pending';

              return (
                <div
                  key={testerKey}
                  className="group bg-white px-4 py-4 md:px-6 md:py-5 transition-all duration-300 hover:bg-[#e8f0fe]/30 md:grid md:grid-cols-[2fr_1.5fr_1fr_1fr_1fr_120px] md:gap-4"
                >
                  <div className="space-y-1 mb-3 md:mb-0">
                    <div className="flex items-center gap-2">
                      {tester.photoURL ? (
                        <img 
                          src={tester.photoURL} 
                          alt={tester.displayName}
                          className="h-6 w-6 md:h-8 md:w-8 rounded-full object-cover flex-shrink-0"
                        />
                      ) : null}
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-sm md:text-base text-console-ink truncate">{tester.displayName || tester.testerDetails?.name || tester.email || 'Unknown'}</p>
                        <p className="text-[10px] md:text-xs text-console-muted truncate">{tester.email || tester.testerDetails?.email || 'N/A'}</p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <p className="text-xs font-semibold uppercase text-console-muted md:hidden">Payment Info</p>
                    {isEditing ? (
                      <div className="space-y-2">
                        <Input
                          placeholder="UPI ID"
                          value={paymentData.upiId}
                          onChange={(e) => setPaymentData({ ...paymentData, upiId: e.target.value })}
                          className="h-8 text-sm"
                        />
                        <Input
                          placeholder="GPay Number"
                          value={paymentData.gpayNumber}
                          onChange={(e) => setPaymentData({ ...paymentData, gpayNumber: e.target.value })}
                          className="h-8 text-sm"
                        />
                      </div>
                    ) : (
                      <div className="space-y-1">
                        {paymentInfo.upiId && (
                          <p className="text-sm text-console-ink">UPI: {paymentInfo.upiId}</p>
                        )}
                        {paymentInfo.gpayNumber && (
                          <p className="text-sm text-console-ink">GPay: {paymentInfo.gpayNumber}</p>
                        )}
                        {!paymentInfo.upiId && !paymentInfo.gpayNumber && (
                          <p className="text-xs text-console-muted italic">No payment info provided</p>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="space-y-1">
                    <p className="text-xs font-semibold uppercase text-console-muted md:hidden">Amount</p>
                    {isEditing ? (
                      <Input
                        type="number"
                        placeholder="Amount"
                        value={paymentData.paymentAmount}
                        onChange={(e) => setPaymentData({ ...paymentData, paymentAmount: e.target.value })}
                        className="h-8 text-sm"
                      />
                    ) : (
                      <p className="text-sm font-semibold text-console-ink">
                        ₹{paymentInfo.paymentAmount || 0}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1">
                    <p className="text-xs font-semibold uppercase text-console-muted md:hidden">Status</p>
                    {isEditing ? (
                      <select
                        value={paymentData.paymentStatus}
                        onChange={(e) => setPaymentData({ ...paymentData, paymentStatus: e.target.value as any })}
                        className="h-8 w-full rounded-md border border-input bg-background px-2 text-sm"
                      >
                        <option value="pending">Pending</option>
                        <option value="paid">Paid</option>
                        <option value="not_paid">Not Paid</option>
                      </select>
                    ) : (
                      <Badge 
                        variant={
                          paymentStatus === 'paid' ? 'default' : 
                          paymentStatus === 'not_paid' ? 'outline' : 
                          'secondary'
                        }
                        className={
                          paymentStatus === 'paid' ? 'bg-green-100 text-green-800 border-green-300' :
                          paymentStatus === 'not_paid' ? 'bg-red-100 text-red-800 border-red-300' :
                          'bg-amber-100 text-amber-800 border-amber-300'
                        }
                      >
                        {paymentStatus === 'paid' && <CheckCircle className="mr-1 h-3 w-3" />}
                        {paymentStatus === 'not_paid' && <XCircle className="mr-1 h-3 w-3" />}
                        {paymentStatus.charAt(0).toUpperCase() + paymentStatus.slice(1).replace('_', ' ')}
                      </Badge>
                    )}
                    {paymentInfo.paidAt && (
                      <p className="text-xs text-console-muted">
                        {format(new Date(paymentInfo.paidAt), 'MMM dd, yyyy')}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1">
                    <p className="text-xs font-semibold uppercase text-console-muted md:hidden">Gig</p>
                    <p className="text-sm text-console-ink truncate">{tester.gigName}</p>
                  </div>

                  <div className="flex items-center gap-2">
                    {isEditing ? (
                      <>
                        <Button
                          size="sm"
                          onClick={() => handleSave(tester)}
                          disabled={saving}
                          className="h-8"
                        >
                          <Save className="h-3 w-3" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={handleCancel}
                          disabled={saving}
                          className="h-8"
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      </>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleEdit(tester)}
                        className="h-8"
                      >
                        <Edit className="h-3 w-3 mr-1" />
                        Edit
                      </Button>
                    )}
                  </div>

                  {isEditing && (
                    <div className="col-span-full mt-2">
                      <textarea
                        placeholder="Notes (optional)"
                        value={paymentData.notes}
                        onChange={(e) => setPaymentData({ ...paymentData, notes: e.target.value })}
                        className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm min-h-[60px]"
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

