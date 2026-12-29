import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  DollarSign, Plus, Edit, Trash2, Search, Loader2, ReceiptText, ScanLine,
  FileSearch, AlertTriangle, X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { formatDate, formatCurrency, cn } from '@/utils/cn';
import { tripApi } from '@/services/tripApi';
import { expenseApi } from '@/services/expenseApi';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
  Button, Input, Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Textarea, Checkbox,
} from '@/components/ui';
import type {
  Expense, ExpenseCategory, ExpenseCreateRequest, ExpenseUpdateRequest, ExpenseSplitRequest,
  TripParticipant, Family, SplitMethod, BeneficiaryType, CurrencyCode,
} from '@/types';

type ApiErrorLike = { response?: { data?: { message?: string } }; message?: string };

const splitMethodLabels: Record<SplitMethod, string> = {
  EQUAL_INDIVIDUAL: 'Equal (Individual)',
  EQUAL_FAMILY: 'Equal (Family)',
  CUSTOM_INDIVIDUAL: 'Custom (Individual)',
  CUSTOM_FAMILY: 'Custom (Family)',
  PERCENTAGE: 'Percentage',
  WEIGHTED: 'Weighted',
  SELECTED_PARTICIPANTS: 'Selected Participants',
  FAMILY_SIZE: 'Family Size',
  MIXED: 'Mixed',
};

const splitMethodOptions: { value: SplitMethod; label: string }[] = Object.entries(splitMethodLabels).map(
  ([value, label]) => ({ value: value as SplitMethod, label }),
);

const splitMethodsWithEditor: SplitMethod[] = [
  'CUSTOM_INDIVIDUAL', 'CUSTOM_FAMILY', 'PERCENTAGE', 'WEIGHTED', 'SELECTED_PARTICIPANTS', 'MIXED',
];

interface SplitRow {
  id: string;
  beneficiaryType: BeneficiaryType;
  beneficiaryId: string;
  amountMinor: number;
  weight: number | null;
  percentage: number | null;
  isExcluded: boolean;
}

interface ExpenseFormData extends Omit<ExpenseCreateRequest, 'tripId'> {
  tripId?: string;
  customSplits?: ExpenseSplitRequest[];
  excludedParticipantIds?: string[];
}

export function TripExpensesPage() {
  const { tripId } = useParams<{ tripId: string }>();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState<'date' | 'amount' | 'title'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [auditExpense, setAuditExpense] = useState<Expense | null>(null);
  const expensesQuery = useQuery({
    queryKey: ['expenses', tripId],
    queryFn: () => expenseApi.getExpenses(tripId!),
    enabled: !!tripId,
  });

  const categoriesQuery = useQuery({
    queryKey: ['expense-categories', tripId],
    queryFn: () => expenseApi.getCategories(tripId!),
    enabled: !!tripId,
  });

  const participantsQuery = useQuery({
    queryKey: ['trip-participants', tripId],
    queryFn: () => tripApi.getParticipants(tripId!),
    enabled: !!tripId,
  });

  const familiesQuery = useQuery({
    queryKey: ['trip-families', tripId],
    queryFn: () => tripApi.getFamilies(tripId!),
    enabled: !!tripId,
  });

  const categories = categoriesQuery.data ?? [];
  const participants = participantsQuery.data?.content ?? [];
  const families = familiesQuery.data ?? [];

  const duplicatesQuery = useQuery({
    queryKey: ['expense-duplicates', tripId],
    queryFn: () => expenseApi.checkDuplicates(tripId!),
    enabled: !!tripId,
  });
  const duplicates = duplicatesQuery.data ?? [];

  const createMutation = useMutation({
    mutationFn: (data: ExpenseCreateRequest) => expenseApi.createExpense(tripId!, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expenses', tripId] });
      queryClient.invalidateQueries({ queryKey: ['expense-duplicates', tripId] });
      toast.success('Expense created successfully');
      setIsFormOpen(false);
      setEditingExpense(null);
    },
    onError: (error: ApiErrorLike) => toast.error(error.response?.data?.message || 'Failed to create expense'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ expenseId, data }: { expenseId: string; data: ExpenseUpdateRequest }) =>
      expenseApi.updateExpense(tripId!, expenseId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expenses', tripId] });
      toast.success('Expense updated successfully');
      setIsFormOpen(false);
      setEditingExpense(null);
    },
    onError: (error: ApiErrorLike) => toast.error(error.response?.data?.message || 'Failed to update expense'),
  });

  const deleteMutation = useMutation({
    mutationFn: (expenseId: string) => expenseApi.deleteExpense(tripId!, expenseId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expenses', tripId] });
      queryClient.invalidateQueries({ queryKey: ['expense-duplicates', tripId] });
      toast.success('Expense deleted successfully');
    },
    onError: (error: ApiErrorLike) => toast.error(error.response?.data?.message || 'Failed to delete expense'),
  });

  const auditQuery = useQuery({
    queryKey: ['expense-audit', auditExpense?.id],
    queryFn: () => expenseApi.getExpenseAudit(tripId!, auditExpense!.id),
    enabled: !!auditExpense,
  });

  const filteredExpenses = useMemo(() => {
    const items = expensesQuery.data?.content ?? [];
    return items
      .filter((expense) => {
        const matchesSearch = !search || [
          expense.title,
          expense.categoryName,
          expense.category?.name,
          expense.paidByName,
          expense.paidByUser?.fullName,
        ].some((value) => value?.toLowerCase().includes(search.toLowerCase()));
        const matchesCategory = categoryFilter === 'ALL' || (expense.categoryName || expense.category?.name) === categoryFilter;
        return matchesSearch && matchesCategory;
      })
      .sort((a, b) => {
        if (sortBy === 'date') return sortOrder === 'asc' ? new Date(a.expenseDate).getTime() - new Date(b.expenseDate).getTime() : new Date(b.expenseDate).getTime() - new Date(a.expenseDate).getTime();
        if (sortBy === 'amount') return sortOrder === 'asc' ? a.amountMinor - b.amountMinor : b.amountMinor - a.amountMinor;
        return sortOrder === 'asc' ? a.title.localeCompare(b.title) : b.title.localeCompare(a.title);
      });
  }, [expensesQuery.data, search, categoryFilter, sortBy, sortOrder]);

  const handleSubmit = (data: ExpenseFormData) => {
    if (editingExpense) {
      const { tripId: _ignored, ...updateData } = data;
      void _ignored;
      updateMutation.mutate({ expenseId: editingExpense.id, data: updateData });
      if (data.customSplits && data.customSplits.length > 0) {
        expenseApi.updateSplits(tripId!, editingExpense.id, data.customSplits).catch(() => undefined);
      }
    } else {
      const payload: ExpenseCreateRequest = {
        title: data.title,
        amountMinor: data.amountMinor,
        currency: data.currency,
        categoryId: data.categoryId,
        description: data.description,
        expenseDate: data.expenseDate,
        paidBy: data.paidBy,
        splitMethod: data.splitMethod,
        receiptUrl: data.receiptUrl,
        customSplits: data.customSplits,
        excludedParticipantIds: data.excludedParticipantIds,
        tripId: tripId!,
      };
      createMutation.mutate(payload);
    }
  };

  const handleEdit = (expense: Expense) => {
    setEditingExpense(expense);
    setIsFormOpen(true);
  };

  const handleDelete = (expenseId: string) => {
    if (confirm('Are you sure you want to delete this expense?')) deleteMutation.mutate(expenseId);
  };

  const handleCloseForm = () => {
    setIsFormOpen(false);
    setEditingExpense(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Expenses</h1>
          <p className="text-navy-600 mt-1">Track and manage all trip expenses</p>
        </div>
        <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
          <DialogTrigger asChild>
            <Button className="btn-primary">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Expense
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[720px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingExpense ? 'Edit Expense' : 'Add Expense'}</DialogTitle>
            </DialogHeader>
            <ExpenseForm
              tripId={tripId!}
              defaultValues={editingExpense || undefined}
              categories={categories}
              participants={participants}
              families={families}
              onSubmit={handleSubmit}
              onClose={handleCloseForm}
              isLoading={createMutation.isPending || updateMutation.isPending}
            />
          </DialogContent>
        </Dialog>
      </div>

      {duplicates.length > 0 && (
        <div className="card border-yellow-300 bg-yellow-50">
          <div className="card-body flex flex-col sm:flex-row sm:items-start gap-3">
            <AlertTriangle className="h-6 w-6 text-yellow-600 flex-shrink-0" aria-hidden="true" />
            <div className="flex-1">
              <h3 className="font-medium text-navy-900">Possible duplicate expenses</h3>
              <p className="text-sm text-navy-600">
                {duplicates.length} group{duplicates.length === 1 ? '' : 's'} share the same amount, payer and date window. Please review before settling.
              </p>
              <div className="mt-2 space-y-1">
                {duplicates.slice(0, 5).map((group, index) => (
                  <button
                    key={`${group.amountMinor}-${index}`}
                    type="button"
                    className="text-left text-sm text-navy-700 hover:text-primary-700"
                  >
                    {formatCurrency(group.amountMinor, group.currency)} — {group.titles.join(' / ')}
                  </button>
                ))}
              </div>
            </div>
            <Button variant="ghost" size="icon" onClick={() => duplicatesQuery.refetch()} aria-label="Refresh duplicates">
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card">
          <div className="card-body">
            <p className="text-sm text-navy-500">Total Expenses</p>
            <p className="text-2xl font-bold text-navy-900 mt-1">
              {formatCurrency(filteredExpenses.reduce((sum, e) => sum + e.amountMinor, 0), filteredExpenses[0]?.currency || 'INR')}
            </p>
            <p className="text-sm text-navy-500 mt-1">{filteredExpenses.length} expenses</p>
          </div>
        </div>
        <div className="card">
          <div className="card-body">
            <p className="text-sm text-navy-500">This Month</p>
            <p className="text-2xl font-bold text-navy-900 mt-1">
              {formatCurrency(
                filteredExpenses
                  .filter((e) => new Date(e.expenseDate).getMonth() === new Date().getMonth())
                  .reduce((sum, e) => sum + e.amountMinor, 0),
                filteredExpenses[0]?.currency || 'INR',
              )}
            </p>
            <p className="text-sm text-navy-500 mt-1">Current calendar month</p>
          </div>
        </div>
        <div className="card">
          <div className="card-body">
            <p className="text-sm text-navy-500">Pending Review</p>
            <p className="text-2xl font-bold text-navy-900 mt-1">{filteredExpenses.filter((e) => e.status !== 'CONFIRMED').length}</p>
            <p className="text-sm text-navy-500 mt-1">{filteredExpenses.filter((e) => e.status === 'CONFIRMED').length} confirmed</p>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-body">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-navy-400" />
              <Input
                placeholder="Search expenses..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
                aria-label="Search expenses"
              />
            </div>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-auto"><SelectValue placeholder="All Categories" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Categories</SelectItem>
                {categories.map((c) => (
                  <SelectItem key={c.id} value={c.name}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={sortBy} onValueChange={(v) => setSortBy(v as 'date' | 'amount' | 'title')}>
              <SelectTrigger className="w-auto"><SelectValue placeholder="Sort by" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="date">Date</SelectItem>
                <SelectItem value="amount">Amount</SelectItem>
                <SelectItem value="title">Title</SelectItem>
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
              aria-label={sortOrder === 'desc' ? 'Sort descending' : 'Sort ascending'}
            >
              {sortOrder === 'desc' ? 'Newest first' : 'Oldest first'}
            </Button>
          </div>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          {expensesQuery.isLoading ? (
            <div className="flex items-center justify-center p-12"><Loader2 className="h-8 w-8 animate-spin text-primary-600" /></div>
          ) : expensesQuery.error ? (
            <div className="card-body text-center py-12 text-red-600">
              <AlertTriangle className="mx-auto h-10 w-10 mb-3" />
              <h3 className="text-lg font-medium text-navy-900 mb-1">Failed to load expenses</h3>
              <Button onClick={() => expensesQuery.refetch()}>Retry</Button>
            </div>
          ) : (
            <table className="w-full" role="table">
              <thead className="bg-navy-50 border-b border-navy-200">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-navy-600 uppercase tracking-wider">Date</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-navy-600 uppercase tracking-wider">Expense</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-navy-600 uppercase tracking-wider">Category</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-navy-600 uppercase tracking-wider">Paid By</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-navy-600 uppercase tracking-wider">Split Method</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-navy-600 uppercase tracking-wider">Amount</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-navy-600 uppercase tracking-wider">Status</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-navy-600 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy-200">
                {filteredExpenses.map((expense) => (
                  <tr key={expense.id} className="hover:bg-navy-50">
                    <td className="px-4 py-4 text-sm text-navy-600 whitespace-nowrap">{formatDate(expense.expenseDate)}</td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-navy-100">
                          <ReceiptText className="h-5 w-5 text-navy-600" />
                        </div>
                        <div>
                          <p className="font-medium text-navy-900">{expense.title}</p>
                          {expense.receiptUrl && (
                            <span className="text-xs text-navy-500 flex items-center gap-1">
                              <ReceiptText className="h-3 w-3" aria-hidden="true" /> Receipt attached
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-sm">
                      <span className="px-2 py-0.5 rounded text-xs font-medium bg-navy-100 text-navy-700">
                        {expense.categoryName || expense.category?.name || 'Other'}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-sm text-navy-600">{expense.paidByName || expense.paidByUser?.fullName || '-'}</td>
                    <td className="px-4 py-4 text-sm text-navy-500">{splitMethodLabels[expense.splitMethod] || expense.splitMethod}</td>
                    <td className="px-4 py-4 text-right font-medium text-navy-900">{formatCurrency(expense.amountMinor, expense.currency)}</td>
                    <td className="px-4 py-4 text-right">
                      <span className={cn(
                        'px-2 py-0.5 rounded text-xs font-medium',
                        expense.status === 'CONFIRMED' && 'bg-green-100 text-green-700',
                        expense.status === 'DRAFT' && 'bg-yellow-100 text-yellow-700',
                        expense.status === 'DISPUTED' && 'bg-red-100 text-red-700',
                        expense.status === 'CANCELLED' && 'bg-gray-100 text-gray-700',
                      )}>{expense.status}</span>
                    </td>
                    <td className="px-4 py-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="icon" onClick={() => setAuditExpense(expense)} aria-label="View audit log">
                          <FileSearch className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => handleEdit(expense)} aria-label="Edit expense">
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="text-red-600 hover:bg-red-50" onClick={() => handleDelete(expense.id)} aria-label="Delete expense">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {!expensesQuery.isLoading && !expensesQuery.error && filteredExpenses.length === 0 && (
            <div className="card-body text-center py-12">
              <DollarSign className="mx-auto h-10 w-10 text-navy-300 mb-3" aria-hidden="true" />
              <h3 className="text-lg font-medium text-navy-900 mb-1">No expenses found</h3>
              <p className="text-navy-600 mb-4">Add your first expense to start tracking</p>
              <Button onClick={() => setIsFormOpen(true)}><Plus className="h-4 w-4 mr-2" aria-hidden="true" />Add Expense</Button>
            </div>
          )}
        </div>
      </div>

      {auditExpense && (
        <AuditDialog
          expense={auditExpense}
          logs={auditQuery.data?.content ?? []}
          isLoading={auditQuery.isLoading}
          onClose={() => setAuditExpense(null)}
        />
      )}
    </div>
  );
}

interface ExpenseFormProps {
  tripId: string;
  defaultValues?: Expense;
  categories: ExpenseCategory[];
  participants: TripParticipant[];
  families: Family[];
  onSubmit: (data: ExpenseFormData) => void;
  onClose: () => void;
  isLoading: boolean;
}

function ExpenseForm({ tripId, defaultValues, categories, participants, families, onSubmit, onClose, isLoading }: ExpenseFormProps) {
  const [formData, setFormData] = useState<ExpenseFormData>(() => ({
    tripId,
    title: defaultValues?.title || '',
    amountMinor: defaultValues?.amountMinor || 0,
    currency: defaultValues?.currency || 'INR',
    categoryId: defaultValues?.categoryId || categories.find((c) => c.isSystem)?.id || categories[0]?.id || '',
    description: defaultValues?.description || '',
    expenseDate: defaultValues?.expenseDate
      ? new Date(defaultValues.expenseDate).toISOString().slice(0, 16)
      : new Date().toISOString().slice(0, 16),
    paidBy: defaultValues?.paidBy || '',
    splitMethod: defaultValues?.splitMethod || 'EQUAL_INDIVIDUAL',
    receiptUrl: defaultValues?.receiptUrl || '',
    customSplits: defaultValues?.splits?.map((s) => ({
      beneficiaryType: s.beneficiaryType,
      beneficiaryId: s.beneficiaryId,
      amountMinor: s.amountMinor ?? 0,
      weight: s.weight ?? undefined,
      percentage: s.percentage ?? undefined,
      isExcluded: s.isExcluded,
    })) || [],
    excludedParticipantIds: defaultValues?.splits?.filter((s) => s.isExcluded).map((s) => s.beneficiaryId) || [],
  }));

  const [ocrBusy, setOcrBusy] = useState(false);
  const [ocrMessage, setOcrMessage] = useState<string | null>(null);

  const beneficiaries = useMemo(() => {
    const users = participants.map((p) => ({ id: p.userId, label: p.user?.fullName || p.userId, type: 'USER' as BeneficiaryType }));
    const familyOptions = families.map((f) => ({ id: f.id, label: `${f.name} (${f.memberCount} members)`, type: 'FAMILY' as BeneficiaryType }));
    return [...users, ...familyOptions];
  }, [participants, families]);

  const updateSplit = (id: string, patch: Partial<SplitRow>) => {
    setFormData((prev) => {
      const existing = (prev.customSplits || []) as unknown as SplitRow[];
      const next = existing.map((row) => (row.id === id ? { ...row, ...patch } : row));
      if (next.length === existing.length && !existing.some((row) => row.id === id)) {
        next.push({ id, beneficiaryType: 'USER', beneficiaryId: participants[0]?.userId || '', amountMinor: 0, weight: null, percentage: null, isExcluded: false });
      }
      return { ...prev, customSplits: next as unknown as ExpenseSplitRequest[] };
    });
  };

  const addSplit = (beneficiaryType: BeneficiaryType = 'USER') => {
    setFormData((prev) => {
      const existing = (prev.customSplits || []) as unknown as SplitRow[];
      const candidate = beneficiaries.find((b) => b.type === beneficiaryType && !existing.some((row) => row.beneficiaryId === b.id && !row.isExcluded));
      const row: SplitRow = {
        id: `row-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        beneficiaryType,
        beneficiaryId: candidate?.id || participants[0]?.userId || families[0]?.id || '',
        amountMinor: 0,
        weight: null,
        percentage: null,
        isExcluded: false,
      };
      return { ...prev, customSplits: [...existing, row] as unknown as ExpenseSplitRequest[] };
    });
  };

  const removeSplit = (id: string) => {
    setFormData((prev) => ({
      ...prev,
      customSplits: ((prev.customSplits || []) as unknown as SplitRow[]).filter((row) => row.id !== id) as unknown as ExpenseSplitRequest[],
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const method = formData.splitMethod || 'EQUAL_INDIVIDUAL';
    const amount = Number(formData.amountMinor);
    const splits = (formData.customSplits || []) as unknown as SplitRow[];

    if (!formData.title || formData.title.trim().length < 2) {
      toast.error('Title must be at least 2 characters');
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      toast.error('Amount must be greater than zero');
      return;
    }
    if (!formData.categoryId) {
      toast.error('Select a category');
      return;
    }
    if (!formData.paidBy) {
      toast.error('Select who paid');
      return;
    }

    if (splitMethodsWithEditor.includes(method)) {
      const activeSplits = splits.filter((s) => !s.isExcluded);
      if (activeSplits.length === 0) {
        toast.error('Add at least one beneficiary');
        return;
      }
      const total = activeSplits.reduce((sum, s) => sum + (s.amountMinor || 0), 0);
      if (method === 'CUSTOM_INDIVIDUAL' || method === 'CUSTOM_FAMILY' || method === 'MIXED') {
        if (total !== Math.round(amount)) {
          toast.error(`Split total (${total}) must equal the expense amount (${Math.round(amount)})`);
          return;
        }
      }
      if (method === 'PERCENTAGE') {
        const pctSum = activeSplits.reduce((sum, s) => sum + (s.percentage || 0), 0);
        if (Math.abs(pctSum - 100) > 0.01) {
          toast.error('Percentages must sum to 100%');
          return;
        }
      }
      if (method === 'WEIGHTED') {
        if (activeSplits.some((s) => !s.weight || s.weight <= 0)) {
          toast.error('All weighted splits need a positive weight');
          return;
        }
      }
    }

    const customSplits = splits
      .filter((s) => s.beneficiaryId)
      .map((s) => ({
        beneficiaryType: s.beneficiaryType,
        beneficiaryId: s.beneficiaryId,
        amountMinor: s.amountMinor || 0,
        weight: s.weight ?? undefined,
        percentage: s.percentage ?? undefined,
        isExcluded: s.isExcluded,
      }));

    const payload: ExpenseFormData = {
      ...formData,
      amountMinor: Math.round(amount),
      customSplits: splitMethodsWithEditor.includes(formData.splitMethod || 'EQUAL_INDIVIDUAL') ? customSplits : undefined,
      excludedParticipantIds: splits.filter((s) => s.isExcluded).map((s) => s.beneficiaryId),
    };
    if (formData.splitMethod === 'EQUAL_INDIVIDUAL' || formData.splitMethod === 'EQUAL_FAMILY') {
      payload.customSplits = undefined;
    }
    if (method === 'PERCENTAGE' || method === 'WEIGHTED') {
      payload.customSplits = customSplits.map((s) => ({ ...s, amountMinor: 0 }));
    }
    if (method === 'SELECTED_PARTICIPANTS') {
      const active = customSplits.filter((s) => !s.isExcluded);
      if (active.every((s) => (s.amountMinor || 0) === 0)) {
        const count = active.length;
        const base = Math.round(amount) / count;
        payload.customSplits = customSplits.map((s) => ({ ...s, amountMinor: Math.round(base + (s === active[active.length - 1] ? Math.round(amount) - base * count : 0)) }));
      }
    }
    onSubmit(payload);
  };

  const runOcr = async (file: File) => {
    setOcrBusy(true);
    setOcrMessage(null);
    try {
      const result = await expenseApi.ocrReceipt(tripId, file);
      const amount = result.amountMinor as number | undefined;
      setFormData((prev) => ({
        ...prev,
        title: (result.title as string) || prev.title,
        amountMinor: amount ?? prev.amountMinor,
        currency: ((result.currency as string) || prev.currency) as CurrencyCode,
        description: [result.merchant, result.categoryName].filter(Boolean).join(' — ') || prev.description,
      }));
      setOcrMessage('Receipt parsed. Please review the extracted values.');
    } catch {
      setOcrMessage('Could not read this receipt. Add the details manually.');
    } finally {
      setOcrBusy(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 p-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="title">Title *</Label>
          <Input id="title" value={formData.title} onChange={(e) => setFormData((p) => ({ ...p, title: e.target.value }))} placeholder="e.g., Hotel stay, Flight tickets" required />
        </div>
        <div>
          <Label htmlFor="amountMinor">Amount *</Label>
          <Input
            id="amountMinor"
            type="number"
            step="0.01"
            min="0.01"
            value={(Number(formData.amountMinor) / 100).toFixed(2)}
            onChange={(e) => setFormData((p) => ({ ...p, amountMinor: Math.round(parseFloat(e.target.value || '0') * 100) }))}
            placeholder="0.00"
            required
          />
        </div>
        <div>
          <Label htmlFor="currency">Currency</Label>
          <Select value={formData.currency} onValueChange={(v) => setFormData((p) => ({ ...p, currency: v as CurrencyCode }))}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="INR">INR (₹)</SelectItem>
              <SelectItem value="USD">USD ($)</SelectItem>
              <SelectItem value="EUR">EUR (€)</SelectItem>
              <SelectItem value="GBP">GBP (£)</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="categoryId">Category *</Label>
          <Select value={formData.categoryId} onValueChange={(v) => setFormData((p) => ({ ...p, categoryId: v }))}>
            <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
            <SelectContent>
              {categories.map((c) => (<SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>))}
            </SelectContent>
          </Select>
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="description">Description</Label>
          <Textarea id="description" value={formData.description} onChange={(e) => setFormData((p) => ({ ...p, description: e.target.value }))} placeholder="Optional details about this expense" rows={3} />
        </div>
        <div>
          <Label htmlFor="expenseDate">Date *</Label>
          <Input id="expenseDate" type="datetime-local" value={formData.expenseDate} onChange={(e) => setFormData((p) => ({ ...p, expenseDate: e.target.value }))} required />
        </div>
        <div>
          <Label htmlFor="paidBy">Paid By *</Label>
          <Select value={formData.paidBy} onValueChange={(v) => setFormData((p) => ({ ...p, paidBy: v }))}>
            <SelectTrigger><SelectValue placeholder="Select participant" /></SelectTrigger>
            <SelectContent>
              {participants.map((p) => (<SelectItem key={p.userId} value={p.userId}>{p.user?.fullName || p.userId}</SelectItem>))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="splitMethod">Split Method</Label>
          <Select value={formData.splitMethod} onValueChange={(v) => setFormData((p) => ({ ...p, splitMethod: v as SplitMethod }))}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {splitMethodOptions.map((opt) => (<SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {splitMethodsWithEditor.includes(formData.splitMethod || 'EQUAL_INDIVIDUAL') && (
        <div className="space-y-3 rounded-lg border border-navy-200 p-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h3 className="text-sm font-medium text-navy-900">Beneficiaries</h3>
              <p className="text-xs text-navy-500">Exclude participants or assign custom amounts, percentages or weights.</p>
            </div>
            <div className="flex gap-2">
              <Select value="USER" onValueChange={(v) => addSplit(v as BeneficiaryType)}>
                <SelectTrigger className="w-44"><SelectValue placeholder="Add person" /></SelectTrigger>
                <SelectContent>
                  {participants.filter((p) => !(formData.customSplits || []).some((s) => s.beneficiaryType === 'USER' && s.beneficiaryId === p.userId)).map((p) => (
                    <SelectItem key={p.userId} value={p.userId}>{p.user?.fullName || p.userId}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value="FAMILY" onValueChange={(v) => addSplit(v as BeneficiaryType)}>
                <SelectTrigger className="w-44"><SelectValue placeholder="Add family" /></SelectTrigger>
                <SelectContent>
                  {families.filter((f) => !(formData.customSplits || []).some((s) => s.beneficiaryType === 'FAMILY' && s.beneficiaryId === f.id)).map((f) => (
                    <SelectItem key={f.id} value={f.id}>{f.name} ({f.memberCount})</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-navy-500 uppercase">
                  <th className="py-2">Beneficiary</th>
                  <th className="py-2 w-32">Amount (paise)</th>
                  <th className="py-2 w-28">%</th>
                  <th className="py-2 w-28">Weight</th>
                  <th className="py-2 w-10">Exclude</th>
                  <th className="py-2 w-10"></th>
                </tr>
              </thead>
              <tbody>
                {(formData.customSplits || []).map((raw) => {
                  const row = raw as unknown as SplitRow;
                  return (
                    <tr key={row.id} className="border-t border-navy-100">
                      <td className="py-2">
                        <Select value={row.beneficiaryId} onValueChange={(v) => updateSplit(row.id, { beneficiaryId: v })}>
                          <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {beneficiaries.map((b) => (<SelectItem key={`${b.type}-${b.id}`} value={b.id}>{b.label}</SelectItem>))}
                          </SelectContent>
                        </Select>
                      </td>
                      <td className="py-2">
                        <Input
                          type="number"
                          min="0"
                          value={row.amountMinor || ''}
                          onChange={(e) => updateSplit(row.id, { amountMinor: Math.round(parseFloat(e.target.value || '0') * 100) })}
                          className="h-9"
                          aria-label="Amount in paise"
                        />
                      </td>
                      <td className="py-2">
                        <Input
                          type="number"
                          min="0"
                          max="100"
                          value={row.percentage ?? ''}
                          onChange={(e) => updateSplit(row.id, { percentage: parseFloat(e.target.value || '0') })}
                          className="h-9"
                          aria-label="Percentage"
                        />
                      </td>
                      <td className="py-2">
                        <Input
                          type="number"
                          min="0"
                          step="0.1"
                          value={row.weight ?? ''}
                          onChange={(e) => updateSplit(row.id, { weight: parseFloat(e.target.value || '0') })}
                          className="h-9"
                          aria-label="Weight"
                        />
                      </td>
                      <td className="py-2">
                        <Checkbox checked={row.isExcluded} onCheckedChange={(checked) => updateSplit(row.id, { isExcluded: checked === true })} aria-label="Exclude beneficiary" />
                      </td>
                      <td className="py-2">
                        <Button type="button" variant="ghost" size="icon" onClick={() => removeSplit(row.id)} aria-label="Remove beneficiary">
                          <X className="h-4 w-4" />
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-end gap-4 rounded-lg border border-navy-200 p-4">
        <div className="flex-1">
          <Label htmlFor="receipt">Receipt</Label>
          <Input
            id="receipt"
            type="file"
            accept="image/*,application/pdf"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                if (defaultValues) {
                  expenseApi.uploadReceipt(tripId, defaultValues.id, file).then((updated) => {
                    setFormData((p) => ({ ...p, receiptUrl: updated.receiptUrl || p.receiptUrl }));
                    toast.success('Receipt uploaded');
                  }).catch(() => toast.error('Receipt upload failed'));
                } else {
                  toast.error('Save the expense first, then upload its receipt');
                }
              }
            }}
          />
        </div>
        <div className="flex gap-2">
          <label className="btn-secondary cursor-pointer">
            <ScanLine className="h-4 w-4 mr-2" aria-hidden="true" />
            {ocrBusy ? 'Reading...' : 'OCR Receipt'}
            <input
              type="file"
              className="hidden"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void runOcr(file);
              }}
            />
          </label>
        </div>
      </div>
      {ocrMessage && <p className="text-sm text-navy-600">{ocrMessage}</p>}

      <div className="flex justify-end gap-3 pt-4 border-t">
        <Button type="button" variant="outline" onClick={onClose} disabled={isLoading}>Cancel</Button>
        <Button type="submit" disabled={isLoading}>
          {isLoading ? <><Loader2 className="h-4 w-4 animate-spin mr-2" />Saving...</> : defaultValues ? 'Update Expense' : 'Create Expense'}
        </Button>
      </div>
    </form>
  );
}

function AuditDialog({ expense, logs, isLoading, onClose }: { expense: Expense; logs: Array<Record<string, unknown>>; isLoading: boolean; onClose: () => void }) {
  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[640px]">
        <DialogHeader>
          <DialogTitle>Audit history — {expense.title}</DialogTitle>
        </DialogHeader>
        {isLoading ? (
          <div className="flex justify-center p-8"><Loader2 className="h-6 w-6 animate-spin" /></div>
        ) : logs.length === 0 ? (
          <p className="text-sm text-navy-600">No audit entries yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-navy-500 uppercase">
                  <th className="py-2">When</th><th className="py-2">Field</th><th className="py-2">Old</th><th className="py-2">New</th><th className="py-2">By</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={String(log.id)} className="border-t border-navy-100">
                    <td className="py-2 text-navy-600">{formatDate(String(log.changedAt))}</td>
                    <td className="py-2">{String(log.fieldName)}</td>
                    <td className="py-2 text-navy-600">{String(log.oldValue ?? '—')}</td>
                    <td className="py-2 text-navy-600">{String(log.newValue ?? '—')}</td>
                    <td className="py-2 text-navy-600">{String(log.changedByName ?? '—')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="flex justify-end"><Button variant="outline" onClick={onClose}>Close</Button></div>
      </DialogContent>
    </Dialog>
  );
}