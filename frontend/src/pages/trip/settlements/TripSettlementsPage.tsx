import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Users, ArrowRight, Plus, CheckCircle, AlertTriangle, CreditCard, RefreshCw, Calculator, ExternalLink, Loader2, X, Bell, Download } from 'lucide-react';
import { useState } from 'react';
import { formatCurrency, formatDate, cn } from '@/utils/cn';
import { settlementApi } from '@/services/settlementApi';
import { tripApi } from '@/services/tripApi';
import type { SettlementSuggestion, Settlement, SettlementCreateRequest, SettlementConfirmRequest, Payment, PaymentCreateRequest, PaymentVerifyRequest, UpiIntentRequest, UpiIntentResponse, TripParticipant, PaymentMethod, CurrencyCode } from '@/types';
import { useParams } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, Button, Input, Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Textarea } from '@/components/ui';

type ApiErrorLike = { response?: { data?: { message?: string } }; message?: string };

const paymentMethodLabels: Record<string, string> = {
  UPI: 'UPI',
  CASH: 'Cash',
  CARD: 'Card',
  BANK_TRANSFER: 'Bank Transfer',
  OTHER: 'Other',
};

const paymentMethodOptions = [
  { value: 'UPI', label: 'UPI' },
  { value: 'CASH', label: 'Cash' },
  { value: 'CARD', label: 'Card' },
  { value: 'BANK_TRANSFER', label: 'Bank Transfer' },
  { value: 'OTHER', label: 'Other' },
];

export function TripSettlementsPage() {
  const { tripId } = useParams<{ tripId: string }>();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'balances' | 'suggestions' | 'history'>('balances');
  const [isSettlementFormOpen, setIsSettlementFormOpen] = useState(false);
  const [isPaymentFormOpen, setIsPaymentFormOpen] = useState(false);
  const [selectedSuggestion, setSelectedSuggestion] = useState<SettlementSuggestion | null>(null);
  const [upiIntent, setUpiIntent] = useState<UpiIntentResponse | null>(null);

  const { data: participantsPage } = useQuery({
    queryKey: ['trip-participants', tripId],
    queryFn: () => tripApi.getParticipants(tripId!),
    enabled: !!tripId,
  });

  const participants = participantsPage?.content ?? [];

  // Fetch balances and suggestions
  const { data: balancesData, isLoading: balancesLoading, error: balancesError, refetch: refetchBalances } = useQuery({
    queryKey: ['settlements', 'balances', tripId],
    queryFn: () => settlementApi.getBalances(tripId!),
    enabled: !!tripId,
    refetchInterval: 30000, // Poll every 30 seconds
  });

  // Fetch settlements
  const { data: settlementsData, refetch: refetchSettlements } = useQuery({
    queryKey: ['settlements', 'list', tripId],
    queryFn: () => settlementApi.getSettlements(tripId!),
    enabled: !!tripId,
    refetchInterval: 30000, // Poll every 30 seconds
  });

  // Fetch payments
  const { data: paymentsData, refetch: refetchPayments } = useQuery({
    queryKey: ['settlements', 'payments', tripId],
    queryFn: () => settlementApi.getPayments(tripId!),
    enabled: !!tripId,
    refetchInterval: 15000, // Poll every 15 seconds for payments
  });

  // Create settlement mutation
  const createSettlementMutation = useMutation({
    mutationFn: (data: SettlementCreateRequest) => settlementApi.createSettlement(tripId!, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settlements', 'list', tripId] });
      queryClient.invalidateQueries({ queryKey: ['settlements', 'balances', tripId] });
      toast.success('Settlement request created');
      setIsSettlementFormOpen(false);
    },
    onError: (error: ApiErrorLike) => {
      toast.error(error.response?.data?.message || 'Failed to create settlement');
    },
  });

  const remindMutation = useMutation({
    mutationFn: (targetUserId?: string) => settlementApi.sendReminder(tripId!, targetUserId),
    onSuccess: (res) => {
      toast.success(`Sent ${res.remindersSent} settlement reminder(s)`);
    },
    onError: (error: ApiErrorLike) => {
      toast.error(error.response?.data?.message || 'Failed to send reminders');
    },
  });

  const handleExportCsv = async () => {
    try {
      const blob = await settlementApi.exportCsv(tripId!);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `trip-settlements-${tripId}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success('Settlement report exported');
    } catch {
      toast.error('Failed to export settlement report');
    }
  };

  // Confirm settlement mutation
  const confirmSettlementMutation = useMutation({
    mutationFn: ({ settlementId, data }: { settlementId: string; data: SettlementConfirmRequest }) =>
      settlementApi.confirmSettlement(tripId!, settlementId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settlements', 'list', tripId] });
      queryClient.invalidateQueries({ queryKey: ['settlements', 'balances', tripId] });
      toast.success('Settlement confirmed');
    },
    onError: (error: ApiErrorLike) => {
      toast.error(error.response?.data?.message || 'Failed to confirm settlement');
    },
  });

  // Cancel settlement mutation
  const cancelSettlementMutation = useMutation({
    mutationFn: (settlementId: string) => settlementApi.cancelSettlement(tripId!, settlementId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settlements', 'list', tripId] });
      toast.success('Settlement cancelled');
    },
    onError: (error: ApiErrorLike) => {
      toast.error(error.response?.data?.message || 'Failed to cancel settlement');
    },
  });

  // Record payment mutation
  const recordPaymentMutation = useMutation({
    mutationFn: (data: PaymentCreateRequest) => settlementApi.recordPayment(tripId!, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settlements', 'payments', tripId] });
      queryClient.invalidateQueries({ queryKey: ['settlements', 'balances', tripId] });
      toast.success('Payment recorded');
      setIsPaymentFormOpen(false);
    },
    onError: (error: ApiErrorLike) => {
      toast.error(error.response?.data?.message || 'Failed to record payment');
    },
  });

  // Verify payment mutation
  const verifyPaymentMutation = useMutation({
    mutationFn: ({ paymentId, data }: { paymentId: string; data: PaymentVerifyRequest }) =>
      settlementApi.verifyPayment(tripId!, paymentId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settlements', 'payments', tripId] });
      queryClient.invalidateQueries({ queryKey: ['settlements', 'balances', tripId] });
      toast.success('Payment verified');
    },
    onError: (error: ApiErrorLike) => {
      toast.error(error.response?.data?.message || 'Failed to verify payment');
    },
  });

  // Generate UPI intent mutation
  const generateUpiIntentMutation = useMutation({
    mutationFn: (data: UpiIntentRequest) => settlementApi.generateUpiIntent(tripId!, data),
    onSuccess: (data) => {
      setUpiIntent(data);
    },
    onError: (error: ApiErrorLike) => {
      toast.error(error.response?.data?.message || 'Failed to generate UPI intent');
    },
  });

  const balances = balancesData?.balances || [];
  const suggestions = balancesData?.suggestions || [];
  const settlements = settlementsData?.content || [];
  const payments = paymentsData?.content || [];

  const tabs = [
    { id: 'balances', label: 'Balances', icon: Users },
    { id: 'suggestions', label: 'Settle Up', icon: Calculator },
    { id: 'history', label: 'History', icon: CreditCard },
  ];

  const handleOpenSettlementForm = (suggestion?: SettlementSuggestion) => {
    setSelectedSuggestion(suggestion || null);
    setIsSettlementFormOpen(true);
  };

  const handleOpenPaymentForm = () => {
    setIsPaymentFormOpen(true);
  };

  const handleGenerateUpi = (suggestion: SettlementSuggestion) => {
    generateUpiIntentMutation.mutate({
      senderId: suggestion.from.userId,
      receiverId: suggestion.to.userId,
      amountMinor: suggestion.amountMinor,
      currency: 'INR',
      receiverUpiId: suggestion.to.user.upiId || '',
      receiverName: suggestion.to.user.fullName,
      note: `TripSync settlement`,
    });
  };

  const handleVerifyPayment = (payment: Payment, approved: boolean) => {
    verifyPaymentMutation.mutate({
      paymentId: payment.id,
      data: {
        approved,
        rejectionReason: approved ? undefined : 'Rejected by receiver',
      },
    });
  };

  const handleCancelSettlement = (settlementId: string) => {
    if (confirm('Are you sure you want to cancel this settlement request?')) {
      cancelSettlementMutation.mutate(settlementId);
    }
  };

  const handleConfirmSettlement = (settlement: Settlement) => {
    confirmSettlementMutation.mutate({
      settlementId: settlement.id,
      data: {
        paymentMethod: settlement.paymentMethod || 'UPI',
      },
    });
  };

  if (balancesLoading) {
    return (
      <div className="min-h-screen bg-navy-50 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
      </div>
    );
  }

  if (balancesError) {
    return (
      <div className="card-body text-center py-12 text-red-600">
        <AlertTriangle className="mx-auto h-10 w-10 mb-3" />
        <h3 className="text-lg font-medium text-navy-900 mb-1">Failed to load balances</h3>
        <Button onClick={() => refetchBalances()}>Retry</Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Settlements</h1>
          <p className="text-navy-600 mt-1">Track who owes what and settle up</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 text-sm text-navy-500 mr-2">
            <span className={cn(
              'relative flex h-2 w-2 rounded-full',
              'bg-green-500'
            )} />
            <span>Live</span>
          </div>
          <Button variant="outline" size="sm" onClick={() => handleOpenSettlementForm()}>
            <Plus className="h-4 w-4 mr-1" aria-hidden="true" />
            Manual Settlement
          </Button>
          <Button variant="outline" size="sm" onClick={handleOpenPaymentForm}>
            <CreditCard className="h-4 w-4 mr-1" aria-hidden="true" />
            Record Payment
          </Button>
          <Button variant="outline" size="sm" onClick={() => remindMutation.mutate(undefined)} disabled={remindMutation.isPending}>
            <Bell className="h-4 w-4 mr-1" aria-hidden="true" />
            Remind All
          </Button>
          <Button variant="outline" size="sm" onClick={handleExportCsv}>
            <Download className="h-4 w-4 mr-1" aria-hidden="true" />
            Export CSV
          </Button>
          <Button variant="outline" size="sm" onClick={() => { refetchBalances(); refetchSettlements(); refetchPayments(); }}>
            <RefreshCw className="h-4 w-4 mr-1" aria-hidden="true" />
            Refresh
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="card">
        <div className="border-b border-navy-200">
          <nav className="flex gap-1 p-1" role="tablist">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <Button
                  key={tab.id}
                  variant={isActive ? 'default' : 'ghost'}
                  size="sm"
                  className={cn(
                    'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors',
                    isActive ? 'bg-primary-50 text-primary-700' : 'text-navy-600 hover:text-navy-900 hover:bg-navy-100'
                  )}
                  onClick={() => setActiveTab(tab.id as typeof activeTab)}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {tab.label}
                </Button>
              );
            })}
          </nav>
        </div>

        {/* Balances Tab */}
        {activeTab === 'balances' && (
          <div className="card-body p-0">
            <div className="overflow-x-auto">
              <table className="w-full" role="table">
                <thead className="bg-navy-50 border-b border-navy-200">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-navy-600 uppercase tracking-wider">Participant</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-navy-600 uppercase tracking-wider">Total Paid</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-navy-600 uppercase tracking-wider">Total Share</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-navy-600 uppercase tracking-wider">Balance</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-navy-600 uppercase tracking-wider">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy-200">
                  {balances.map((balance) => (
                    <tr key={balance.userId} className="hover:bg-navy-50">
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-100">
                            <span className="font-medium text-primary-600">{balance.user.fullName.split(' ').map(n => n[0]).join('')}</span>
                          </div>
                          <span className="font-medium text-navy-900">{balance.user.fullName}</span>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-right text-navy-600">{formatCurrency(balance.totalPaidMinor, 'INR')}</td>
                      <td className="px-4 py-4 text-right text-navy-600">{formatCurrency(balance.totalShareMinor, 'INR')}</td>
                      <td className="px-4 py-4 text-right font-semibold">
                        {balance.balanceMinor >= 0 ? (
                          <span className="text-green-600">+{formatCurrency(balance.balanceMinor, 'INR')}</span>
                        ) : (
                          <span className="text-red-600">{formatCurrency(balance.balanceMinor, 'INR')}</span>
                        )}
                      </td>
                      <td className="px-4 py-4 text-right">
                        <span className={cn(
                          'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium',
                          balance.balanceMinor > 0 ? 'bg-green-100 text-green-700' :
                          balance.balanceMinor < 0 ? 'bg-red-100 text-red-700' :
                          'bg-gray-100 text-gray-700'
                        )}>
                          {balance.balanceMinor > 0 ? 'Gets back' : balance.balanceMinor < 0 ? 'Owes' : 'Settled'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {balances.length === 0 && (
              <div className="card-body text-center py-12">
                <Users className="mx-auto h-10 w-10 text-navy-300 mb-3" aria-hidden="true" />
                <p className="text-navy-600">No participants found</p>
              </div>
            )}
          </div>
        )}

        {/* Suggestions Tab */}
        {activeTab === 'suggestions' && (
          <div className="card-body space-y-4">
            {suggestions.length === 0 ? (
              <div className="text-center py-12">
                <CheckCircle className="mx-auto h-12 w-12 text-green-500 mb-4" aria-hidden="true" />
                <h3 className="text-lg font-medium text-navy-900 mb-2">All settled up!</h3>
                <p className="text-navy-600">No outstanding balances between participants.</p>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-sm text-navy-600">Optimized settlement plan with {suggestions.length} transfers</p>
                {suggestions.map((suggestion, index) => (
                  <div key={index} className="card p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-100">
                          <span className="font-medium text-red-600">{suggestion.from.user.fullName.split(' ').map(n => n[0]).join('')}</span>
                        </div>
                        <ArrowRight className="h-5 w-5 text-navy-400 mx-2" aria-hidden="true" />
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-100">
                          <span className="font-medium text-green-600">{suggestion.to.user.fullName.split(' ').map(n => n[0]).join('')}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="text-lg font-bold text-navy-900">{formatCurrency(suggestion.amountMinor, 'INR')}</span>
                        <Button onClick={() => handleGenerateUpi(suggestion)} disabled={generateUpiIntentMutation.isPending}>
                          <CreditCard className="h-4 w-4 mr-1" aria-hidden="true" />
                          Pay via UPI
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => handleOpenSettlementForm(suggestion)}>
                          Record Manually
                        </Button>
                      </div>
                    </div>
                    <p className="text-sm text-navy-500 mt-2">
                      {suggestion.from.user.fullName} owes {suggestion.to.user.fullName} {formatCurrency(suggestion.amountMinor, 'INR')}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* History Tab */}
        {activeTab === 'history' && (
          <div className="card-body p-0">
            <div className="overflow-x-auto">
              <table className="w-full" role="table">
                <thead className="bg-navy-50 border-b border-navy-200">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-navy-600 uppercase tracking-wider">Date</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-navy-600 uppercase tracking-wider">From</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-navy-600 uppercase tracking-wider">To</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-navy-600 uppercase tracking-wider">Type</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-navy-600 uppercase tracking-wider">Method</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-navy-600 uppercase tracking-wider">Amount</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-navy-600 uppercase tracking-wider">Status</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-navy-600 uppercase tracking-wider">Reference</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-navy-600 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy-200">
                  {settlements.map((settlement) => (
                    <tr key={settlement.id} className="hover:bg-navy-50">
                      <td className="px-4 py-4 text-sm text-navy-600">{formatDate(settlement.createdAt)}</td>
                      <td className="px-4 py-4 text-sm text-navy-900">{settlement.fromUserName}</td>
                      <td className="px-4 py-4 text-sm text-navy-900">{settlement.toUserName}</td>
                      <td className="px-4 py-4 text-sm">
                        <span className="px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-700">Settlement</span>
                      </td>
                      <td className="px-4 py-4 text-sm">
                        {settlement.paymentMethod && (
                          <span className="px-2 py-0.5 rounded text-xs font-medium bg-primary-100 text-primary-700">
                            {paymentMethodLabels[settlement.paymentMethod] || settlement.paymentMethod}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-4 text-right font-medium text-navy-900">{formatCurrency(settlement.amountMinor, 'INR')}</td>
                      <td className="px-4 py-4">
                        <span className={cn(
                          'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium',
                          settlement.status === 'CONFIRMED' ? 'bg-green-100 text-green-700' :
                          settlement.status === 'PENDING' ? 'bg-yellow-100 text-yellow-700' :
                          'bg-red-100 text-red-700'
                        )}>
                          {settlement.status}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-sm text-navy-500 font-mono">{settlement.referenceId || '-'}</td>
                      <td className="px-4 py-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          {settlement.status === 'PENDING' && (
                            <>
                              <Button variant="ghost" size="icon" onClick={() => handleConfirmSettlement(settlement)} disabled={confirmSettlementMutation.isPending}>
                                <CheckCircle className="h-4 w-4 text-green-600" />
                              </Button>
                              <Button variant="ghost" size="icon" className="text-red-600 hover:bg-red-50" onClick={() => handleCancelSettlement(settlement.id)} disabled={cancelSettlementMutation.isPending}>
                                <X className="h-4 w-4" />
                              </Button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {payments.map((payment) => (
                    <tr key={payment.id} className="hover:bg-navy-50">
                      <td className="px-4 py-4 text-sm text-navy-600">{formatDate(payment.paymentDate)}</td>
                      <td className="px-4 py-4 text-sm text-navy-900">{payment.senderName}</td>
                      <td className="px-4 py-4 text-sm text-navy-900">{payment.receiverName}</td>
                      <td className="px-4 py-4 text-sm">
                        <span className="px-2 py-0.5 rounded text-xs font-medium bg-purple-100 text-purple-700">Payment</span>
                      </td>
                      <td className="px-4 py-4 text-sm">
                        <span className="px-2 py-0.5 rounded text-xs font-medium bg-primary-100 text-primary-700">
                          {paymentMethodLabels[payment.method] || payment.method}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-right font-medium text-navy-900">{formatCurrency(payment.amountMinor, payment.currency)}</td>
                      <td className="px-4 py-4">
                        <span className={cn(
                          'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium',
                          payment.status === 'CONFIRMED' ? 'bg-green-100 text-green-700' :
                          payment.status === 'PENDING' ? 'bg-yellow-100 text-yellow-700' :
                          'bg-red-100 text-red-700'
                        )}>
                          {payment.status}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-sm text-navy-500 font-mono">{payment.referenceId || payment.upiTransactionId || '-'}</td>
                      <td className="px-4 py-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          {payment.status === 'PENDING' && (
                            <>
                              <Button variant="ghost" size="icon" onClick={() => handleVerifyPayment(payment, true)} disabled={verifyPaymentMutation.isPending}>
                                <CheckCircle className="h-4 w-4 text-green-600" />
                              </Button>
                              <Button variant="ghost" size="icon" className="text-red-600 hover:bg-red-50" onClick={() => handleVerifyPayment(payment, false)} disabled={verifyPaymentMutation.isPending}>
                                <X className="h-4 w-4" />
                              </Button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {(settlements.length === 0 && payments.length === 0) && (
              <div className="card-body text-center py-12">
                <CreditCard className="mx-auto h-10 w-10 text-navy-300 mb-3" aria-hidden="true" />
                <p className="text-navy-600">No settlement history yet</p>
              </div>
            )}
          </div>
        )}

        {/* UPI Intent Dialog */}
        {upiIntent && (
          <Dialog open={true} onOpenChange={() => setUpiIntent(null)}>
            <DialogContent className="sm:max-w-[400px]">
              <DialogHeader>
                <DialogTitle>Pay via UPI</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="text-center">
                  <p className="text-sm text-navy-600 mb-2">Scan QR code or tap to open UPI app</p>
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(upiIntent.qrCodeData || upiIntent.qrCodeDataUrl || upiIntent.upiUrl)}`}
                    alt="UPI QR Code"
                    className="mx-auto h-48 w-48 rounded-lg border border-navy-200 bg-white p-2"
                  />
                </div>
                <div className="space-y-2">
                  <Button onClick={() => window.open(upiIntent.upiUrl, '_blank')}>
                    <ExternalLink className="h-4 w-4 mr-2" aria-hidden="true" />
                    Open UPI App
                  </Button>
                  <Button variant="outline" onClick={() => setUpiIntent(null)}>
                    Close
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        )}

        {/* Settlement Form Dialog */}
        <Dialog open={isSettlementFormOpen} onOpenChange={setIsSettlementFormOpen}>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Record Settlement</DialogTitle>
            </DialogHeader>
            <SettlementForm
              suggestion={selectedSuggestion}
              participants={participants}
              onSubmit={(data) => createSettlementMutation.mutate(data)}
              onClose={() => { setIsSettlementFormOpen(false); setSelectedSuggestion(null); }}
              isLoading={createSettlementMutation.isPending}
            />
          </DialogContent>
        </Dialog>

        {/* Payment Form Dialog */}
        <Dialog open={isPaymentFormOpen} onOpenChange={setIsPaymentFormOpen}>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Record Payment</DialogTitle>
            </DialogHeader>
            <PaymentForm
              participants={participants}
              onSubmit={(data) => recordPaymentMutation.mutate(data)}
              onClose={() => setIsPaymentFormOpen(false)}
              isLoading={recordPaymentMutation.isPending}
            />
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}

interface SettlementFormProps {
  suggestion: SettlementSuggestion | null;
  participants: TripParticipant[];
  onSubmit: (data: SettlementCreateRequest) => void;
  onClose: () => void;
  isLoading: boolean;
}

function SettlementForm({ suggestion, participants, onSubmit, onClose, isLoading }: SettlementFormProps) {
  const [formData, setFormData] = useState<SettlementCreateRequest>({
    fromUserId: suggestion?.from.userId || '',
    toUserId: suggestion?.to.userId || '',
    amountMinor: suggestion?.amountMinor || 0,
    paymentMethod: 'UPI',
    referenceId: '',
    notes: '',
  });

  const handleChange = <K extends keyof SettlementCreateRequest>(field: K, value: SettlementCreateRequest[K]) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 p-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="fromUserId">From (Payer)</Label>
          <Select value={formData.fromUserId} onValueChange={(v) => handleChange('fromUserId', v)} disabled={!!suggestion}>
            <SelectTrigger>
              <SelectValue placeholder="Select payer" />
            </SelectTrigger>
            <SelectContent>
              {suggestion ? (
                <SelectItem value={suggestion.from.userId}>{suggestion.from.user.fullName} (Payer)</SelectItem>
              ) : (
                participants.map((p) => (
                  <SelectItem key={p.userId} value={p.userId}>{p.user.fullName}</SelectItem>
                ))
              )}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="toUserId">To (Receiver)</Label>
          <Select value={formData.toUserId} onValueChange={(v) => handleChange('toUserId', v)} disabled={!!suggestion}>
            <SelectTrigger>
              <SelectValue placeholder="Select receiver" />
            </SelectTrigger>
            <SelectContent>
              {suggestion ? (
                <SelectItem value={suggestion.to.userId}>{suggestion.to.user.fullName} (Receiver)</SelectItem>
              ) : (
                participants.map((p) => (
                  <SelectItem key={p.userId} value={p.userId}>{p.user.fullName}</SelectItem>
                ))
              )}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="amountMinor">Amount</Label>
          <Input
            id="amountMinor"
            type="number"
            step="0.01"
            min="0.01"
            value={formData.amountMinor / 100}
            onChange={(e) => handleChange('amountMinor', Math.round(parseFloat(e.target.value) * 100))}
            placeholder="0.00"
            required
            disabled={!!suggestion}
          />
        </div>
        <div>
          <Label htmlFor="paymentMethod">Method</Label>
          <Select value={formData.paymentMethod} onValueChange={(v) => handleChange('paymentMethod', v as PaymentMethod)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {paymentMethodOptions.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="referenceId">Reference ID</Label>
          <Input
            id="referenceId"
            value={formData.referenceId}
            onChange={(e) => handleChange('referenceId', e.target.value)}
            placeholder="e.g., UPI123456"
          />
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="notes">Notes</Label>
          <Textarea
            id="notes"
            value={formData.notes}
            onChange={(e) => handleChange('notes', e.target.value)}
            placeholder="Optional notes"
            rows={3}
          />
        </div>
      </div>

      <div className="flex justify-end gap-3 pt-4 border-t">
        <Button type="button" variant="outline" onClick={onClose} disabled={isLoading}>
          Cancel
        </Button>
        <Button type="submit" disabled={isLoading}>
          {isLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
              Saving...
            </>
          ) : (
            'Record Settlement'
          )}
        </Button>
      </div>
    </form>
  );
}

interface PaymentFormProps {
  participants: TripParticipant[];
  onSubmit: (data: PaymentCreateRequest) => void;
  onClose: () => void;
  isLoading: boolean;
}

function PaymentForm({ participants, onSubmit, onClose, isLoading }: PaymentFormProps) {
  const [formData, setFormData] = useState<PaymentCreateRequest>({
    senderId: '',
    receiverId: '',
    amountMinor: 0,
    currency: 'INR',
    method: 'UPI',
    referenceId: '',
    idempotencyKey: `payment_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
  });

  const handleChange = <K extends keyof PaymentCreateRequest>(field: K, value: PaymentCreateRequest[K]) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 p-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="senderId">From (Sender)</Label>
          <Select value={formData.senderId} onValueChange={(v) => handleChange('senderId', v)}>
            <SelectTrigger>
              <SelectValue placeholder="Select sender" />
            </SelectTrigger>
            <SelectContent>
              {participants.map((p) => (
                <SelectItem key={p.userId} value={p.userId}>{p.user.fullName}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="receiverId">To (Receiver)</Label>
          <Select value={formData.receiverId} onValueChange={(v) => handleChange('receiverId', v)}>
            <SelectTrigger>
              <SelectValue placeholder="Select receiver" />
            </SelectTrigger>
            <SelectContent>
              {participants.map((p) => (
                <SelectItem key={p.userId} value={p.userId}>{p.user.fullName}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="amountMinor">Amount</Label>
          <Input
            id="amountMinor"
            type="number"
            step="0.01"
            min="0.01"
            value={formData.amountMinor / 100}
            onChange={(e) => handleChange('amountMinor', Math.round(parseFloat(e.target.value) * 100))}
            placeholder="0.00"
            required
          />
        </div>
        <div>
          <Label htmlFor="currency">Currency</Label>
          <Select value={formData.currency} onValueChange={(v) => handleChange('currency', v as CurrencyCode)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="INR">INR (₹)</SelectItem>
              <SelectItem value="USD">USD ($)</SelectItem>
              <SelectItem value="EUR">EUR (€)</SelectItem>
              <SelectItem value="GBP">GBP (£)</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="method">Method</Label>
          <Select value={formData.method} onValueChange={(v) => handleChange('method', v as PaymentMethod)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {paymentMethodOptions.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="referenceId">Reference ID</Label>
          <Input
            id="referenceId"
            value={formData.referenceId}
            onChange={(e) => handleChange('referenceId', e.target.value)}
            placeholder="e.g., UPI123456"
          />
        </div>
      </div>

      <div className="flex justify-end gap-3 pt-4 border-t">
        <Button type="button" variant="outline" onClick={onClose} disabled={isLoading}>
          Cancel
        </Button>
        <Button type="submit" disabled={isLoading}>
          {isLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
              Saving...
            </>
          ) : (
            'Record Payment'
          )}
        </Button>
      </div>
    </form>
  );
}