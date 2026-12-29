import { useState, useEffect, useCallback } from 'react';
import { Users, Plus, UserPlus, Crown, Shield, Edit, Trash2, Search, Copy, X } from 'lucide-react';
import { useParams } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { formatDate, cn } from '@/utils/cn';
import { tripApi } from '@/services/tripApi';
import { Dialog, DialogContent, DialogHeader, DialogTitle, Button, Input, Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui';
import type { TripParticipant, Family, ParticipantRole } from '@/types';

const roleColors: Record<string, string> = {
  CREATOR: 'bg-purple-100 text-purple-700',
  ORGANIZER: 'bg-blue-100 text-blue-700',
  FAMILY_REP: 'bg-teal-100 text-teal-700',
  INDIVIDUAL: 'bg-green-100 text-green-700',
  VIEWER: 'bg-gray-100 text-gray-700',
};

export function TripParticipantsPage() {
  const { tripId } = useParams<{ tripId: string }>();
  const [activeTab, setActiveTab] = useState<'participants' | 'families'>('participants');
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [participants, setParticipants] = useState<TripParticipant[]>([]);
  const [families, setFamilies] = useState<Family[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<ParticipantRole>('INDIVIDUAL');
  const [inviteLink, setInviteLink] = useState('');
  const [familyModalOpen, setFamilyModalOpen] = useState(false);
  const [editingFamily, setEditingFamily] = useState<Family | null>(null);
  const [familyName, setFamilyName] = useState('');
  const [familyRepId, setFamilyRepId] = useState('');
  const [memberToAdd, setMemberToAdd] = useState<Record<string, string>>({});

  const loadData = useCallback(async () => {
    if (!tripId) return;
    try {
      setIsLoading(true);
      const [participantsRes, familiesRes] = await Promise.all([
        tripApi.getParticipants(tripId, { page: 0, size: 50 }),
        tripApi.getFamilies(tripId),
      ]);
      setParticipants(participantsRes.content);
      setFamilies(familiesRes);
    } catch {
      toast.error('Failed to load data');
    } finally {
      setIsLoading(false);
    }
  }, [tripId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const tabs = [
    { id: 'participants', label: 'Participants', icon: Users },
    { id: 'families', label: 'Families', icon: Users },
  ];

  const filteredParticipants = participants.filter(p => {
    const matchesSearch = p.user?.fullName?.toLowerCase().includes(search.toLowerCase()) ||
      p.user?.email?.toLowerCase().includes(search.toLowerCase());
    const matchesRole = roleFilter === 'ALL' || p.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  const handleRoleChange = async (participantUserId: string, newRole: ParticipantRole) => {
    try {
      await tripApi.updateParticipantRole(tripId!, participantUserId, newRole);
      toast.success('Role updated');
      loadData();
    } catch {
      toast.error('Failed to update role');
    }
  };

  const handleRemoveParticipant = async (participantUserId: string) => {
    if (!confirm('Are you sure you want to remove this participant?')) return;
    try {
      await tripApi.removeParticipant(tripId!, participantUserId);
      toast.success('Participant removed');
      loadData();
    } catch {
      toast.error('Failed to remove participant');
    }
  };

  const handleSendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const inv = await tripApi.createInvitation(tripId!, { email: inviteEmail, role: inviteRole });
      const url = `${window.location.origin}/invite/${inv.token}`;
      setInviteLink(url);
      toast.success('Invitation created');
      setInviteEmail('');
    } catch {
      toast.error('Failed to create invitation');
    }
  };

  const openCreateFamily = () => {
    setEditingFamily(null);
    setFamilyName('');
    setFamilyRepId(participants[0]?.userId || '');
    setFamilyModalOpen(true);
  };

  const openEditFamily = (family: Family) => {
    setEditingFamily(family);
    setFamilyName(family.name);
    setFamilyRepId(family.representativeId ?? '');
    setFamilyModalOpen(true);
  };

  const handleSaveFamily = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!familyRepId) {
      toast.error('Select a family representative');
      return;
    }
    try {
      if (editingFamily) {
        await tripApi.updateFamily(tripId!, editingFamily.id, {
          name: familyName,
          representativeId: familyRepId,
        });
        toast.success('Family updated');
      } else {
        await tripApi.createFamily(tripId!, {
          name: familyName,
          representativeId: familyRepId,
        });
        toast.success('Family created');
      }
      setFamilyModalOpen(false);
      loadData();
    } catch {
      toast.error('Failed to save family');
    }
  };

  const handleDeleteFamily = async (familyId: string) => {
    if (!confirm('Delete this family?')) return;
    try {
      await tripApi.deleteFamily(tripId!, familyId);
      toast.success('Family deleted');
      loadData();
    } catch {
      toast.error('Failed to delete family');
    }
  };

  const handleAddFamilyMember = async (familyId: string) => {
    const userId = memberToAdd[familyId];
    if (!userId) return;
    try {
      await tripApi.addFamilyMember(tripId!, familyId, { userId });
      toast.success('Member added to family');
      setMemberToAdd((prev) => ({ ...prev, [familyId]: '' }));
      loadData();
    } catch {
      toast.error('Failed to add family member');
    }
  };

  const handleRemoveFamilyMember = async (familyId: string, userId: string) => {
    try {
      await tripApi.removeFamilyMember(tripId!, familyId, userId);
      toast.success('Member removed from family');
      loadData();
    } catch {
      toast.error('Failed to remove family member');
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64" role="status" aria-label="Loading">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Participants</h1>
          <p className="text-navy-600 mt-1">Manage trip participants and families</p>
        </div>
        <div className="flex gap-2">
          <button className="btn-secondary" onClick={() => { setInviteLink(''); setInviteOpen(true); }}>
            <UserPlus className="h-4 w-4 mr-2" aria-hidden="true" />
            Invite
          </button>
          <button className="btn-primary" onClick={openCreateFamily}>
            <Plus className="h-4 w-4 mr-2" aria-hidden="true" />
            Add Family
          </button>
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
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as typeof activeTab)}
                  role="tab"
                  aria-selected={isActive}
                  className={cn(
                    'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors',
                    isActive ? 'bg-primary-50 text-primary-700' : 'text-navy-600 hover:text-navy-900 hover:bg-navy-100'
                  )}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Participants Tab */}
        {activeTab === 'participants' && (
          <div className="card-body p-0">
            {/* Filters */}
            <div className="p-4 border-b border-navy-200 flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-navy-400" />
                <input
                  type="text"
                  placeholder="Search participants..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="input pl-10"
                />
              </div>
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="input w-auto"
              >
                <option value="ALL">All Roles</option>
                <option value="CREATOR">Creator</option>
                <option value="ORGANIZER">Organizer</option>
                <option value="FAMILY_REP">Family Rep</option>
                <option value="INDIVIDUAL">Individual</option>
                <option value="VIEWER">Viewer</option>
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full" role="table">
                <thead className="bg-navy-50 border-b border-navy-200">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-navy-600 uppercase tracking-wider">Participant</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-navy-600 uppercase tracking-wider">Email</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-navy-600 uppercase tracking-wider">Role</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-navy-600 uppercase tracking-wider">Family</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-navy-600 uppercase tracking-wider">Joined</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-navy-600 uppercase tracking-wider">Status</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-navy-600 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy-200">
                  {filteredParticipants.map((participant) => (
                    <tr key={participant.id} className="hover:bg-navy-50">
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-100">
                            <span className="font-medium text-primary-600">{participant.user?.fullName?.split(' ').map(n => n[0]).join('') || 'U'}</span>
                          </div>
                          <span className="font-medium text-navy-900">{participant.user?.fullName}</span>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-sm text-navy-600">{participant.user?.email}</td>
                      <td className="px-4 py-4">
                        <select
                          value={participant.role}
                          onChange={(e) => handleRoleChange(participant.userId, e.target.value as ParticipantRole)}
                          className={cn('px-2.5 py-1 rounded text-sm font-medium border bg-white', roleColors[participant.role])}
                        >
                          <option value="CREATOR">Creator</option>
                          <option value="ORGANIZER">Organizer</option>
                          <option value="FAMILY_REP">Family Rep</option>
                          <option value="INDIVIDUAL">Individual</option>
                          <option value="VIEWER">Viewer</option>
                        </select>
                      </td>
                      <td className="px-4 py-4 text-sm text-navy-600">{participant.familyName || '—'}</td>
                      <td className="px-4 py-4 text-sm text-navy-600">{formatDate(participant.joinedAt)}</td>
                      <td className="px-4 py-4">
                        <span className={cn('inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium', participant.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700')}>
                          {participant.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          {participant.role !== 'CREATOR' && (
                            <button
                              onClick={() => handleRemoveParticipant(participant.userId)}
                              className="btn-ghost p-2 text-red-600 hover:bg-red-50"
                              aria-label="Remove participant"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Families Tab */}
        {activeTab === 'families' && (
          <div className="card-body space-y-6">
            {families.length === 0 ? (
              <div className="text-center py-12">
                <Users className="mx-auto h-12 w-12 text-navy-300 mb-4" aria-hidden="true" />
                <h3 className="text-lg font-medium text-navy-900 mb-2">No families yet</h3>
                <p className="text-navy-600 mb-6">Create families to manage group expenses together</p>
                <button className="btn-primary" onClick={openCreateFamily}>
                  <Plus className="h-4 w-4 mr-2" aria-hidden="true" />
                  Create Family
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {families.map((family) => (
                  <div key={family.id} className="card p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-4">
                        <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-teal-100">
                          <Users className="h-6 w-6 text-teal-600" aria-hidden="true" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-navy-900">{family.name}</h3>
                          <p className="text-sm text-navy-500">{family.memberCount} members</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-1 rounded text-xs font-medium bg-teal-100 text-teal-700">Rep: {family.representative?.fullName}</span>
                        <button className="btn-ghost p-2" aria-label="Edit family" onClick={() => openEditFamily(family)}><Edit className="h-4 w-4" /></button>
                        <button className="btn-ghost p-2 text-red-600 hover:bg-red-50" aria-label="Delete family" onClick={() => handleDeleteFamily(family.id)}><Trash2 className="h-4 w-4" /></button>
                      </div>
                    </div>
                    <div className="mt-4 pt-4 border-t border-navy-200 space-y-3">
                      <h4 className="text-sm font-medium text-navy-700">Members</h4>
                      <div className="flex flex-wrap gap-2">
                        {family.members?.map((member) => (
                          <span key={member.id} className="px-3 py-1 rounded-full text-sm bg-navy-100 text-navy-700 flex items-center gap-1">
                            {member.user?.fullName}
                            {member.userId === family.representativeId && <Crown className="h-3 w-3 text-yellow-500" />}
                            {member.userId === family.representativeId && <Shield className="h-3 w-3 text-teal-500" />}
                            {member.userId !== family.representativeId && (
                              <button
                                type="button"
                                onClick={() => handleRemoveFamilyMember(family.id, member.userId)}
                                className="ml-1 text-navy-400 hover:text-red-600"
                                aria-label="Remove family member"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            )}
                          </span>
                        ))}
                      </div>
                      <div className="flex items-center gap-2 pt-2">
                        <Select
                          value={memberToAdd[family.id] || ''}
                          onValueChange={(v) => setMemberToAdd((prev) => ({ ...prev, [family.id]: v }))}
                        >
                          <SelectTrigger className="w-60">
                            <SelectValue placeholder="Add participant to family..." />
                          </SelectTrigger>
                          <SelectContent>
                            {participants
                              .filter((p) => !family.members?.some((m) => m.userId === p.userId))
                              .map((p) => (
                                <SelectItem key={p.userId} value={p.userId}>{p.user.fullName}</SelectItem>
                              ))}
                          </SelectContent>
                        </Select>
                        <Button size="sm" variant="outline" onClick={() => handleAddFamilyMember(family.id)} disabled={!memberToAdd[family.id]}>
                          Add Member
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Invite Modal */}
      <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Invite Participant</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSendInvite} className="space-y-4">
            <div>
              <Label>Email Address</Label>
              <Input type="email" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} required placeholder="friend@example.com" />
            </div>
            <div>
              <Label>Role</Label>
              <Select value={inviteRole} onValueChange={(v) => setInviteRole(v as ParticipantRole)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ORGANIZER">Organizer</SelectItem>
                  <SelectItem value="FAMILY_REP">Family Rep</SelectItem>
                  <SelectItem value="INDIVIDUAL">Individual</SelectItem>
                  <SelectItem value="VIEWER">Viewer</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {inviteLink && (
              <div className="p-3 bg-green-50 border border-green-200 rounded-lg space-y-2">
                <p className="text-xs font-medium text-green-800">Shareable Invite Link:</p>
                <div className="flex items-center gap-2">
                  <Input value={inviteLink} readOnly />
                  <Button type="button" variant="outline" size="icon" onClick={() => { navigator.clipboard.writeText(inviteLink); toast.success('Copied!'); }}>
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setInviteOpen(false)}>Close</Button>
              <Button type="submit">Send Invite</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Create/Edit Family Modal */}
      <Dialog open={familyModalOpen} onOpenChange={setFamilyModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingFamily ? 'Edit Family' : 'Create Family'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveFamily} className="space-y-4">
            <div>
              <Label>Family Name</Label>
              <Input value={familyName} onChange={(e) => setFamilyName(e.target.value)} required placeholder="e.g., Sharma Family" />
            </div>
            <div>
              <Label>Family Representative</Label>
              <Select value={familyRepId} onValueChange={setFamilyRepId}>
                <SelectTrigger><SelectValue placeholder="Select representative" /></SelectTrigger>
                <SelectContent>
                  {participants.map((p) => (
                    <SelectItem key={p.userId} value={p.userId}>{p.user.fullName}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setFamilyModalOpen(false)}>Cancel</Button>
              <Button type="submit">Save Family</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}