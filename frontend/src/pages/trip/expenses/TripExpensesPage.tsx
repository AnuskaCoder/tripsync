import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { DollarSign, Plus, Edit, Trash2, Calendar, CreditCard, Utensils, Hotel, Plane, Truck, ShoppingBag, AlertTriangle, ChevronDown, ChevronUp, Search, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { formatDate, formatCurrency, cn } from '@/utils/cn';
import { expenseApi } from '@/services/expenseApi';
import type { Expense, ExpenseCategory, ExpenseCreateRequest, ExpenseUpdateRequest, ExpenseSplitRequest, SplitMethod, BeneficiaryType } from '@/types';
import { useParams } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';

const categories = [
  { name: 'Flights', icon: Plane },
  { name: 'Train', icon: Truck },
  { name: 'Bus', icon: Truck },
  { name: 'Car', icon: Truck },
  { name: 'Local Transportation', icon: Truck },
  { name: 'Hotels & Accommodation', icon: Hotel },
  { name: 'Food & Restaurants', icon: Utensils },
  { name: 'Activities & Entertainment', icon: AlertTriangle },
  { name: 'Tickets', icon: AlertTriangle },
  { name: 'Shopping', icon: ShoppingBag },
  { name: 'Emergency Expenses', icon: AlertTriangle },
  { name: 'Other', icon: AlertTriangle },
];

const getCategoryIcon = (categoryName?: string) => {
  const cat = categories.find(c => c.name === categoryName);
  return cat ? cat.icon : AlertTriangle;
};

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

const splitMethodOptions: { value: SplitMethod; label: string }[] = Object.entries(splitMethodLabels).map(([value, label]) => ({
  value: value as SplitMethod,
  label,
}));

interface ExpenseFormData extends ExpenseCreateRequest {
  splits?: ExpenseSplitRequest[];
}

export function TripExpensesPage() {
  const { tripId } = useParams<{ tripId: string }>();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState<'date' | 'amount' | 'title'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);

  // Fetch expenses
  const { data: expensesData, isLoading, error, refetch } = useQuery({
    queryKey: ['expenses', tripId],
    queryFn: () => expenseApi.getExpenses(tripId!),
    enabled: !!tripId,
  });

  // Fetch categories
  const { data: categoriesData } = useQuery({
    queryKey: ['expense-categories'],
    queryFn: () => expenseApi.getCategories(),
  });

  // Create expense mutation
  const createMutation = useMutation({
    mutationFn: (data: ExpenseCreateRequest) => expenseApi.createExpense(tripId!, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expenses', tripId] });
      toast.success('Expense created successfully');
      setIsFormOpen(false);
      setEditingExpense(null);
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to create expense');
    },
  });

  // Update expense mutation
  const updateMutation = useMutation({
    mutationFn: ({ expenseId, data }: { expenseId: string; data: ExpenseUpdateRequest }) =>
      expenseApi.updateExpense(tripId!, expenseId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expenses', tripId] });
      toast.success('Expense updated successfully');
      setIsFormOpen(false);
      setEditingExpense(null);
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to update expense');
    },
  });

  // Delete expense mutation
  const deleteMutation = useMutation({
    mutationFn: (expenseId: string) => expenseApi.deleteExpense(tripId!, expenseId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expenses', tripId] });
      toast.success('Expense deleted successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to delete expense');
    },
  });

  const expenses = expensesData?.content || [];
  const totalExpenses = expenses.reduce((sum, e) => sum + e.amountMinor, 0);

  const filteredExpenses = expenses
    .filter((expense) => {
      const matchesSearch = expense.title.toLowerCase().includes(search.toLowerCase()) ||
        expense.categoryName?.toLowerCase().includes(search.toLowerCase()) ||
        expense.category?.name?.toLowerCase().includes(search.toLowerCase()) ||
        expense.paidByName?.toLowerCase().includes(search.toLowerCase()) ||
        expense.paidByUser?.fullName.toLowerCase().includes(search.toLowerCase());
      const matchesCategory = categoryFilter === 'ALL' || (expense.categoryName || expense.category?.name) === categoryFilter;
      return matchesSearch && matchesCategory;
    })
    .sort((a, b) => {
      let aVal: string | number, bVal: string | number;
      if (sortBy === 'date') { aVal = new Date(a.expenseDate).getTime(); bVal = new Date(b.expenseDate).getTime(); }
      else if (sortBy === 'amount') { aVal = a.amountMinor; bVal = b.amountMinor; }
      else { aVal = a.title; bVal = b.title; }
      return sortOrder === 'asc' ? (aVal > bVal ? 1 : -1) : (aVal < bVal ? 1 : -1);
    });

  const CategoryIcon = (name: string) => {
    const cat = categories.find(c => c.name === name);
    return cat ? <cat.icon className="h-5 w-5" /> : <AlertTriangle className="h-5 w-5" />;
  };

  const handleSubmit = (data: ExpenseFormData) => {
    const { splits, ...expenseData } = data;
    if (editingExpense) {
      updateMutation.mutate({ expenseId: editingExpense.id, data: expenseData });
    } else {
      createMutation.mutate(expenseData);
    }
  };

  const handleEdit = (expense: Expense) => {
    setEditingExpense(expense);
    setIsFormOpen(true);
  };

  const handleDelete = (expenseId: string) => {
    if (confirm('Are you sure you want to delete this expense?')) {
      deleteMutation.mutate(expenseId);
    }
  };

  const handleCloseForm = () => {
    setIsFormOpen(false);
    setEditingExpense(null);
  };

  const defaultCategory = categoriesData?.find(c => c.isSystem) || categoriesData?.[0];

  return (
    <div className="space-y-6">
      {/* Header */}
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
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle>{editingExpense ? 'Edit Expense' : 'Add Expense'}</DialogTitle>
            </DialogHeader>
            <ExpenseForm
              tripId={tripId!}
              defaultValues={editingExpense || undefined}
              categories={categoriesData || []}
              onSubmit={handleSubmit}
              onClose={handleCloseForm}
              isLoading={createMutation.isPending || updateMutation.isPending}
            />
          </DialogContent>
        </Dialog>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card">
          <div className="card-body">
            <p className="text-sm text-navy-500">Total Expenses</p>
            <p className="text-2xl font-bold text-navy-900 mt-1">{formatCurrency(totalExpenses, expenses[0]?.currency || 'INR')}</p>
            <p className="text-sm text-navy-500 mt-1">{expenses.length} expenses</p>
          </div>
        </div>
        <div className="card">
          <div className="card-body">
            <p className="text-sm text-navy-500">This Month</p>
            <p className="text-2xl font-bold text-navy-900 mt-1">{formatCurrency(totalExpenses, expenses[0]?.currency || 'INR')}</p>
            <p className="text-sm text-navy-500 mt-1">All expenses this trip</p>
          </div>
        </div>
        <div className="card">
          <div className="card-body">
            <p className="text-sm text-navy-500">Pending Review</p>
            <p className="text-2xl font-bold text-navy-900 mt-1">{expenses.filter(e => e.status !== 'CONFIRMED').length}</p>
            <p className="text-sm text-navy-500 mt-1">{expenses.filter(e => e.status === 'CONFIRMED').length} confirmed</p>
          </div>
        </div>
      </div>

      {/* Filters */}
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
              />
            </div>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-auto">
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Categories</SelectItem>
                {categoriesData?.map((c) => (
                  <SelectItem key={c.id} value={c.name}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="flex items-center gap-2 border border-navy-200 rounded-lg p-1">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                aria-label={sortOrder === 'desc' ? 'Sort descending' : 'Sort ascending'}
              >
                {sortOrder === 'desc' ? <ChevronDown className="h-5 w-5" /> : <ChevronUp className="h-5 w-5" />}
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Expenses Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          {isLoading ? (
            <div className="flex items-center justify-center p-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
            </div>
          ) : error ? (
            <div className="card-body text-center py-12 text-red-600">
              <AlertTriangle className="mx-auto h-10 w-10 mb-3" />
              <h3 className="text-lg font-medium text-navy-900 mb-1">Failed to load expenses</h3>
              <p className="text-navy-600 mb-4">Please try again later</p>
              <Button onClick={() => refetch()}>Retry</Button>
            </div>
          ) : (
            <>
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
                  {filteredExpenses.map((expense) => {
                    const categoryName = expense.categoryName || expense.category?.name || 'Other';
                    const CategoryIcon = getCategoryIcon(categoryName);
                    return (
                      <tr key={expense.id} className="hover:bg-navy-50">
                        <td className="px-4 py-4 text-sm text-navy-600 whitespace-nowrap">{formatDate(expense.expenseDate)}</td>
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-navy-100">
                              <CategoryIcon className="h-5 w-5 text-navy-600" />
                            </div>
                          <div>
                            <p className="font-medium text-navy-900">{expense.title}</p>
                            {expense.receiptUrl && (
                              <span className="text-xs text-navy-500 flex items-center gap-1">
                                <CreditCard className="h-3 w-3" aria-hidden="true" />
                                Receipt attached
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-sm">
                        <span className={cn('px-2 py-0.5 rounded text-xs font-medium', 'bg-navy-100 text-navy-700')}>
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
                          expense.status === 'CANCELLED' && 'bg-gray-100 text-gray-700'
                        )}>
                          {expense.status}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button variant="ghost" size="icon" onClick={() => handleEdit(expense)} aria-label="Edit expense">
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" className="text-red-600 hover:bg-red-50" onClick={() => handleDelete(expense.id)} aria-label="Delete expense">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
              {filteredExpenses.length === 0 && !isLoading && (
                <div className="card-body text-center py-12">
                  <DollarSign className="mx-auto h-10 w-10 text-navy-300 mb-3" aria-hidden="true" />
                  <h3 className="text-lg font-medium text-navy-900 mb-1">No expenses found</h3>
                  <p className="text-navy-600 mb-4">Add your first expense to start tracking</p>
                  <Button onClick={() => setIsFormOpen(true)}>
                    <Plus className="h-4 w-4 mr-2" aria-hidden="true" />
                    Add Expense
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

interface ExpenseFormProps {
  tripId: string;
  defaultValues?: Expense;
  categories: ExpenseCategory[];
  onSubmit: (data: ExpenseFormData) => void;
  onClose: () => void;
  isLoading: boolean;
}

function ExpenseForm({ tripId, defaultValues, categories, onSubmit, onClose, isLoading }: ExpenseFormProps) {
  const [formData, setFormData] = useState<ExpenseFormData>({
    title: defaultValues?.title || '',
    amountMinor: defaultValues?.amountMinor || 0,
    currency: defaultValues?.currency || 'INR',
    categoryId: defaultValues?.categoryId || categories.find(c => c.isSystem)?.id || '',
    description: defaultValues?.description || '',
    expenseDate: defaultValues?.expenseDate ? new Date(defaultValues.expenseDate).toISOString().slice(0, 16) : new Date().toISOString().slice(0, 16),
    paidBy: defaultValues?.paidBy || '',
    splitMethod: defaultValues?.splitMethod || 'EQUAL_INDIVIDUAL',
    receiptUrl: defaultValues?.receiptUrl || '',
    splits: defaultValues?.splits?.map(s => ({
      beneficiaryType: s.beneficiaryType,
      beneficiaryId: s.beneficiaryId,
      amountMinor: s.amountMinor,
      weight: s.weight,
      percentage: s.percentage,
      isExcluded: s.isExcluded,
    })) || [],
  });

  const handleChange = (field: string, value: any) => {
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
          <Label htmlFor="title">Title *</Label>
          <Input
            id="title"
            value={formData.title}
            onChange={(e) => handleChange('title', e.target.value)}
            placeholder="e.g., Hotel stay, Flight tickets"
            required
          />
        </div>
        <div>
          <Label htmlFor="amountMinor">Amount *</Label>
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
          <Select value={formData.currency} onValueChange={(v) => handleChange('currency', v)}>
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
          <Label htmlFor="categoryId">Category *</Label>
          <Select value={formData.categoryId} onValueChange={(v) => handleChange('categoryId', v)}>
            <SelectTrigger>
              <SelectValue placeholder="Select category" />
            </SelectTrigger>
            <SelectContent>
              {categories.map((c) => (
                <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="description">Description</Label>
          <Textarea
            id="description"
            value={formData.description}
            onChange={(e) => handleChange('description', e.target.value)}
            placeholder="Optional details about this expense"
            rows={3}
          />
        </div>
        <div>
          <Label htmlFor="expenseDate">Date *</Label>
          <Input
            id="expenseDate"
            type="datetime-local"
            value={formData.expenseDate}
            onChange={(e) => handleChange('expenseDate', e.target.value)}
            required
          />
        </div>
        <div>
          <Label htmlFor="paidBy">Paid By *</Label>
          <Select value={formData.paidBy} onValueChange={(v) => handleChange('paidBy', v)}>
            <SelectTrigger>
              <SelectValue placeholder="Select participant" />
            </SelectTrigger>
            <SelectContent>
              {/* Participants would be loaded from trip context */}
              <SelectItem value="">Select participant...</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="splitMethod">Split Method</Label>
          <Select value={formData.splitMethod} onValueChange={(v) => handleChange('splitMethod', v)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {splitMethodOptions.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="receiptUrl">Receipt URL</Label>
          <Input
            id="receiptUrl"
            value={formData.receiptUrl}
            onChange={(e) => handleChange('receiptUrl', e.target.value)}
            placeholder="https://example.com/receipt.jpg"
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
            defaultValues ? 'Update Expense' : 'Create Expense'
          )}
        </Button>
      </div>
    </form>
  );
}