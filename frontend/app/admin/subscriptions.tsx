import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../src/constants/colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuthStore } from '../../src/store/authStore';
import { LoadingSpinner } from '../../src/components/LoadingSpinner';
import { adminApi } from '../../src/services/api';

const PLAN_LABELS: any = {
  '1_month': '1 Mois',
  '3_months': '3 Mois',
  '6_months': '6 Mois',
  '12_months': '12 Mois',
};

export default function AdminSubscriptions() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isAdmin } = useAuthStore();
  const [subscriptions, setSubscriptions] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (!isAdmin) {
      router.replace('/admin');
      return;
    }
    fetchSubscriptions();
  }, [isAdmin]);

  const fetchSubscriptions = async () => {
    try {
      const response = await adminApi.getSubscriptions();
      setSubscriptions(response.data.subscriptions);
      setTotal(response.data.total);
    } catch (error) {
      console.log('Error:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchSubscriptions();
  };

  if (loading) {
    return <LoadingSpinner fullScreen text="Chargement des abonnements..." />;
  }

  const totalRevenue = subscriptions.reduce((sum, s) => sum + (s.price || 0), 0);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Abonnements ({total})</Text>
        <View style={{ width: 44 }} />
      </View>

      {/* Revenue Summary */}
      <View style={styles.revenueCard}>
        <View style={styles.revenueIcon}>
          <Ionicons name="cash" size={24} color={Colors.gold} />
        </View>
        <View>
          <Text style={styles.revenueLabel}>Total des revenus</Text>
          <Text style={styles.revenueAmount}>{totalRevenue.toFixed(2)}€</Text>
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
        }
      >
        {subscriptions.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="card-outline" size={60} color={Colors.textMuted} />
            <Text style={styles.emptyText}>Aucun abonnement</Text>
          </View>
        ) : (
          subscriptions.map((sub) => (
            <View key={sub.id} style={styles.subCard}>
              <View style={styles.subIcon}>
                <Ionicons name="star" size={20} color={Colors.gold} />
              </View>
              <View style={styles.subInfo}>
                <Text style={styles.subUser}>{sub.user_name}</Text>
                <Text style={styles.subEmail}>{sub.user_email}</Text>
                <View style={styles.subMeta}>
                  <View style={styles.planBadge}>
                    <Text style={styles.planText}>{PLAN_LABELS[sub.plan] || sub.plan}</Text>
                  </View>
                  <Text style={styles.subPrice}>{sub.price}€</Text>
                </View>
              </View>
              <View style={styles.subStatus}>
                <View style={[styles.statusDot, sub.status === 'active' && styles.statusActive]} />
                <Text style={styles.statusText}>{sub.status === 'active' ? 'Actif' : 'Expiré'}</Text>
              </View>
            </View>
          ))
        )}
        <View style={{ height: insets.bottom + 20 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16 },
  backButton: { width: 44, height: 44, borderRadius: 12, backgroundColor: Colors.surface, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { color: Colors.text, fontSize: 20, fontWeight: 'bold' },
  revenueCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.surface, marginHorizontal: 16, marginBottom: 16, padding: 16, borderRadius: 12, gap: 14 },
  revenueIcon: { width: 50, height: 50, borderRadius: 12, backgroundColor: 'rgba(255,215,0,0.1)', justifyContent: 'center', alignItems: 'center' },
  revenueLabel: { color: Colors.textSecondary, fontSize: 13 },
  revenueAmount: { color: Colors.gold, fontSize: 24, fontWeight: 'bold' },
  scrollView: { flex: 1 },
  emptyState: { alignItems: 'center', paddingVertical: 60 },
  emptyText: { color: Colors.textMuted, fontSize: 16, marginTop: 16 },
  subCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.surface, marginHorizontal: 16, marginBottom: 12, padding: 14, borderRadius: 12 },
  subIcon: { width: 40, height: 40, borderRadius: 10, backgroundColor: 'rgba(255,215,0,0.1)', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  subInfo: { flex: 1 },
  subUser: { color: Colors.text, fontSize: 15, fontWeight: '600' },
  subEmail: { color: Colors.textMuted, fontSize: 12, marginTop: 2 },
  subMeta: { flexDirection: 'row', alignItems: 'center', marginTop: 6, gap: 10 },
  planBadge: { backgroundColor: Colors.primary, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  planText: { color: Colors.white, fontSize: 11, fontWeight: '600' },
  subPrice: { color: Colors.textSecondary, fontSize: 13 },
  subStatus: { alignItems: 'center' },
  statusDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: Colors.textMuted, marginBottom: 4 },
  statusActive: { backgroundColor: Colors.success },
  statusText: { color: Colors.textMuted, fontSize: 11 },
});
