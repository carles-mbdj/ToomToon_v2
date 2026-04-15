import React, { useEffect, useState } from 'react';
import { Plus, Edit, Trash2, CreditCard, Save, X, Check } from 'lucide-react';
import { subscriptionsApi } from '../api/services';
import toast from 'react-hot-toast';

const DEFAULT_PLANS = [
  { id: '1', name: '1 Mois', duration_days: 30, price: 2000, currency: 'XAF', features: ['Accès illimité', 'Sans publicité'] },
  { id: '2', name: '3 Mois', duration_days: 90, price: 5000, currency: 'XAF', features: ['Accès illimité', 'Sans publicité', '-17% de réduction'] },
  { id: '3', name: '1 An', duration_days: 365, price: 15000, currency: 'XAF', features: ['Accès illimité', 'Sans publicité', '-37% de réduction', 'Accès anticipé'] },
];

export const Subscriptions: React.FC = () => {
  const [plans, setPlans] = useState<any[]>(DEFAULT_PLANS);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingPlan, setEditingPlan] = useState<any>(null);
  const [form, setForm] = useState({
    name: '',
    duration_days: 30,
    price: 0,
    currency: 'XAF',
    features: '',
  });

  useEffect(() => {
    fetchPlans();
  }, []);

  const fetchPlans = async () => {
    try {
      const response = await subscriptionsApi.getPlans();
      if (response.data && response.data.length > 0) {
        setPlans(response.data);
      }
    } catch (error) {
      // Use default plans if API fails
      console.log('Using default plans');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!form.name.trim() || form.price <= 0) {
      toast.error('Nom et prix requis');
      return;
    }

    const planData = {
      ...form,
      features: form.features.split('\n').filter(f => f.trim()),
    };

    try {
      if (editingPlan) {
        await subscriptionsApi.updatePlan(editingPlan.id, planData);
        toast.success('Plan mis à jour');
      } else {
        await subscriptionsApi.createPlan(planData);
        toast.success('Plan créé');
      }
      setShowModal(false);
      resetForm();
      fetchPlans();
    } catch (error: any) {
      toast.error(error.response?.data?.detail || 'Erreur');
    }
  };

  const handleEdit = (plan: any) => {
    setEditingPlan(plan);
    setForm({
      name: plan.name,
      duration_days: plan.duration_days,
      price: plan.price,
      currency: plan.currency || 'XAF',
      features: (plan.features || []).join('\n'),
    });
    setShowModal(true);
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Supprimer le plan "${name}" ?`)) return;
    try {
      await subscriptionsApi.deletePlan(id);
      toast.success('Plan supprimé');
      fetchPlans();
    } catch (error) {
      toast.error('Erreur lors de la suppression');
    }
  };

  const resetForm = () => {
    setEditingPlan(null);
    setForm({ name: '', duration_days: 30, price: 0, currency: 'XAF', features: '' });
  };

  const openCreateModal = () => {
    resetForm();
    setShowModal(true);
  };

  const formatPrice = (price: number, currency: string) => {
    return new Intl.NumberFormat('fr-FR').format(price) + ' ' + currency;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin w-12 h-12 border-4 border-[var(--primary)] border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text)]">Plans d'abonnement</h1>
          <p className="text-[var(--text-muted)] mt-1">{plans.length} plans disponibles</p>
        </div>
        <button
          onClick={openCreateModal}
          className="flex items-center gap-2 px-4 py-2 bg-[var(--primary)] hover:bg-[var(--primary-dark)] text-white font-medium rounded-xl transition-colors"
        >
          <Plus size={20} />
          Nouveau plan
        </button>
      </div>

      {/* Plans Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {plans.map((plan, index) => (
          <div
            key={plan.id}
            className={`bg-[var(--surface)] rounded-2xl p-6 border-2 ${
              index === 1 ? 'border-[var(--primary)]' : 'border-transparent'
            }`}
          >
            {index === 1 && (
              <div className="text-center mb-4">
                <span className="px-3 py-1 bg-[var(--primary)] text-white text-xs font-bold rounded-full">
                  POPULAIRE
                </span>
              </div>
            )}
            
            <div className="text-center mb-6">
              <CreditCard size={32} className="mx-auto text-[var(--primary)] mb-3" />
              <h3 className="text-xl font-bold text-[var(--text)]">{plan.name}</h3>
              <p className="text-3xl font-bold text-[var(--primary)] mt-2">
                {formatPrice(plan.price, plan.currency)}
              </p>
              <p className="text-sm text-[var(--text-muted)]">
                {plan.duration_days} jours
              </p>
            </div>

            <ul className="space-y-2 mb-6">
              {(plan.features || []).map((feature: string, i: number) => (
                <li key={i} className="flex items-center gap-2 text-[var(--text-secondary)]">
                  <Check size={16} className="text-[var(--success)]" />
                  {feature}
                </li>
              ))}
            </ul>

            <div className="flex gap-2">
              <button
                onClick={() => handleEdit(plan)}
                className="flex-1 flex items-center justify-center gap-2 py-2 bg-[var(--surface-light)] hover:bg-yellow-500/20 text-[var(--text-secondary)] hover:text-yellow-500 rounded-xl transition-colors"
              >
                <Edit size={16} />
                Modifier
              </button>
              <button
                onClick={() => handleDelete(plan.id, plan.name)}
                className="p-2 bg-[var(--surface-light)] hover:bg-red-500/20 text-[var(--text-secondary)] hover:text-red-500 rounded-xl transition-colors"
              >
                <Trash2 size={16} />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-[var(--surface)] rounded-2xl p-6 w-full max-w-md">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-[var(--text)]">
                {editingPlan ? 'Modifier le plan' : 'Nouveau plan'}
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="p-2 hover:bg-[var(--surface-light)] rounded-lg"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[var(--text-secondary)] mb-2">
                  Nom du plan *
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Ex: 1 Mois, Premium..."
                  className="w-full px-4 py-3 bg-[var(--surface-light)] border border-[var(--border)] rounded-xl text-[var(--text)] focus:outline-none focus:border-[var(--primary)]"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--text-secondary)] mb-2">
                    Prix *
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: parseInt(e.target.value) || 0 })}
                    className="w-full px-4 py-3 bg-[var(--surface-light)] border border-[var(--border)] rounded-xl text-[var(--text)] focus:outline-none focus:border-[var(--primary)]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--text-secondary)] mb-2">
                    Devise
                  </label>
                  <select
                    value={form.currency}
                    onChange={(e) => setForm({ ...form, currency: e.target.value })}
                    className="w-full px-4 py-3 bg-[var(--surface-light)] border border-[var(--border)] rounded-xl text-[var(--text)] focus:outline-none focus:border-[var(--primary)]"
                    style={{ color: 'white' }}
                  >
                    <option value="XAF" style={{ backgroundColor: '#1F2A48' }}>XAF (FCFA)</option>
                    <option value="EUR" style={{ backgroundColor: '#1F2A48' }}>EUR (€)</option>
                    <option value="USD" style={{ backgroundColor: '#1F2A48' }}>USD ($)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[var(--text-secondary)] mb-2">
                  Durée (jours)
                </label>
                <input
                  type="number"
                  min="1"
                  value={form.duration_days}
                  onChange={(e) => setForm({ ...form, duration_days: parseInt(e.target.value) || 30 })}
                  className="w-full px-4 py-3 bg-[var(--surface-light)] border border-[var(--border)] rounded-xl text-[var(--text)] focus:outline-none focus:border-[var(--primary)]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[var(--text-secondary)] mb-2">
                  Avantages (un par ligne)
                </label>
                <textarea
                  value={form.features}
                  onChange={(e) => setForm({ ...form, features: e.target.value })}
                  placeholder="Accès illimité\nSans publicité\nAccès anticipé"
                  rows={4}
                  className="w-full px-4 py-3 bg-[var(--surface-light)] border border-[var(--border)] rounded-xl text-[var(--text)] focus:outline-none focus:border-[var(--primary)] resize-none"
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowModal(false)}
                className="flex-1 py-3 bg-[var(--surface-light)] text-[var(--text-secondary)] font-medium rounded-xl hover:bg-[var(--border)] transition-colors"
              >
                Annuler
              </button>
              <button
                onClick={handleSave}
                className="flex-1 flex items-center justify-center gap-2 py-3 bg-[var(--primary)] hover:bg-[var(--primary-dark)] text-white font-medium rounded-xl transition-colors"
              >
                <Save size={18} />
                {editingPlan ? 'Enregistrer' : 'Créer'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
