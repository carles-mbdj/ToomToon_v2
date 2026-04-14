import React, { useEffect, useState } from 'react';
import { Search, Crown, User, Trash2 } from 'lucide-react';
import { usersApi } from '../api/services';
import toast from 'react-hot-toast';

export const Users: React.FC = () => {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const response = await usersApi.getAll();
      // API returns { total: number, users: [...] }
      const usersData = response.data.users || response.data;
      setUsers(Array.isArray(usersData) ? usersData : []);
    } catch (error) {
      toast.error('Erreur lors du chargement');
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleSubscription = async (user: any) => {
    const newType = user.subscription_type === 'premium' ? 'free' : 'premium';
    try {
      await usersApi.update(user.id, { subscription_type: newType });
      toast.success(`Abonnement changé en ${newType}`);
      fetchUsers();
    } catch (error) {
      toast.error('Erreur lors de la mise à jour');
    }
  };

  const handleDelete = async (id: string, username: string) => {
    if (!confirm(`Supprimer l'utilisateur "${username}" ?`)) return;
    try {
      await usersApi.delete(id);
      toast.success('Utilisateur supprimé');
      fetchUsers();
    } catch (error) {
      toast.error('Erreur lors de la suppression');
    }
  };

  const filteredUsers = users.filter((u) =>
    u.username?.toLowerCase().includes(search.toLowerCase()) ||
    u.email?.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin w-12 h-12 border-4 border-[var(--primary)] border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text)]">Utilisateurs</h1>
        <p className="text-[var(--text-muted)] mt-1">{users.length} utilisateurs inscrits</p>
      </div>

      {/* Search */}
      <div className="relative">
        <Search size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Rechercher un utilisateur..."
          className="w-full pl-12 pr-4 py-3 bg-[var(--surface)] border border-[var(--border)] rounded-xl text-[var(--text)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--primary)]"
        />
      </div>

      {/* Table */}
      <div className="bg-[var(--surface)] rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[var(--border)]">
                <th className="text-left py-4 px-6 text-sm font-medium text-[var(--text-muted)]">Utilisateur</th>
                <th className="text-left py-4 px-6 text-sm font-medium text-[var(--text-muted)]">Email</th>
                <th className="text-left py-4 px-6 text-sm font-medium text-[var(--text-muted)]">Abonnement</th>
                <th className="text-left py-4 px-6 text-sm font-medium text-[var(--text-muted)]">Rôle</th>
                <th className="text-right py-4 px-6 text-sm font-medium text-[var(--text-muted)]">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((user) => (
                <tr key={user.id} className="border-b border-[var(--border)] hover:bg-[var(--surface-light)]">
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-[var(--primary)] rounded-full flex items-center justify-center">
                        <span className="text-white font-semibold">
                          {user.username?.charAt(0).toUpperCase() || 'U'}
                        </span>
                      </div>
                      <span className="font-medium text-[var(--text)]">{user.username}</span>
                    </div>
                  </td>
                  <td className="py-4 px-6 text-[var(--text-secondary)]">{user.email}</td>
                  <td className="py-4 px-6">
                    <button
                      onClick={() => handleToggleSubscription(user)}
                      className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium transition-colors ${
                        user.subscription_type === 'premium'
                          ? 'bg-yellow-500/20 text-yellow-500 hover:bg-yellow-500/30'
                          : 'bg-gray-500/20 text-gray-400 hover:bg-gray-500/30'
                      }`}
                    >
                      {user.subscription_type === 'premium' && <Crown size={14} />}
                      {user.subscription_type === 'premium' ? 'Premium' : 'Free'}
                    </button>
                  </td>
                  <td className="py-4 px-6">
                    {user.is_admin ? (
                      <span className="px-2 py-1 bg-[var(--primary)]/20 text-[var(--primary)] text-xs font-medium rounded-full">
                        Admin
                      </span>
                    ) : (
                      <span className="text-[var(--text-muted)] text-sm">Utilisateur</span>
                    )}
                  </td>
                  <td className="py-4 px-6">
                    <div className="flex items-center justify-end gap-2">
                      {!user.is_admin && (
                        <button
                          onClick={() => handleDelete(user.id, user.username)}
                          className="p-2 hover:bg-red-500/20 text-[var(--text-muted)] hover:text-red-500 rounded-lg transition-colors"
                        >
                          <Trash2 size={18} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredUsers.length === 0 && (
          <div className="text-center py-12">
            <User size={48} className="mx-auto text-[var(--text-muted)] mb-4" />
            <p className="text-[var(--text-muted)]">Aucun utilisateur trouvé</p>
          </div>
        )}
      </div>
    </div>
  );
};
