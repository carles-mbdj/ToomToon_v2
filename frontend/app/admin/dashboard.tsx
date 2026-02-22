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

export default function AdminDashboard() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isAdmin, logout } = useAuthStore();
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (!isAdmin) {
      router.replace('/admin');
      return;
    }
    fetchStats();
  }, [isAdmin]);

  const fetchStats = async () => {
    try {
      const response = await adminApi.getStats();
      setStats(response.data);
    } catch (error) {
      console.log('Error fetching stats:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchStats();
  };

  const handleLogout = async () => {
    await logout();
    router.replace('/(tabs)');
  };

  if (loading) {
    return <LoadingSpinner fullScreen text="Chargement du tableau de bord..." />;
  }

  const StatCard = ({ icon, label, value, color }: any) => (
    <View style={[styles.statCard, { borderLeftColor: color }]}>
      <Ionicons name={icon} size={28} color={color} />
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );

  const MenuCard = ({ icon, title, subtitle, onPress }: any) => (
    <TouchableOpacity style={styles.menuCard} onPress={onPress}>
      <View style={styles.menuIcon}>
        <Ionicons name={icon} size={24} color={Colors.primary} />
      </View>
      <View style={styles.menuInfo}>
        <Text style={styles.menuTitle}>{title}</Text>
        <Text style={styles.menuSubtitle}>{subtitle}</Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={Colors.textMuted} />
    </TouchableOpacity>
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Administration</Text>
          <Text style={styles.headerSubtitle}>ToomToon Dashboard</Text>
        </View>
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={24} color={Colors.error} />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Colors.primary}
          />
        }
      >
        {/* Stats Grid */}
        <View style={styles.statsGrid}>
          <StatCard
            icon="people"
            label="Utilisateurs"
            value={stats?.total_users || 0}
            color="#4CAF50"
          />
          <StatCard
            icon="book"
            label="Webtoons"
            value={stats?.total_webtoons || 0}
            color="#2196F3"
          />
          <StatCard
            icon="layers"
            label="Épisodes"
            value={stats?.total_episodes || 0}
            color="#FF9800"
          />
          <StatCard
            icon="card"
            label="Abonnements"
            value={stats?.active_subscriptions || 0}
            color="#9C27B0"
          />
        </View>

        {/* Revenue Card */}
        <View style={styles.revenueCard}>
          <View style={styles.revenueHeader}>
            <Ionicons name="cash" size={24} color={Colors.gold} />
            <Text style={styles.revenueTitle}>Revenus totaux</Text>
          </View>
          <Text style={styles.revenueAmount}>{stats?.total_revenue?.toFixed(2) || 0}€</Text>
          <Text style={styles.revenueNote}>* Système de paiement simulé</Text>
        </View>

        {/* Views Card */}
        <View style={styles.viewsCard}>
          <Ionicons name="eye" size={20} color={Colors.textSecondary} />
          <Text style={styles.viewsText}>
            {(stats?.total_views / 1000)?.toFixed(1) || 0}k vues totales
          </Text>
        </View>

        {/* Menu */}
        <Text style={styles.sectionTitle}>Gestion</Text>
        <View style={styles.menuSection}>
          <MenuCard
            icon="book-outline"
            title="Webtoons"
            subtitle="Gérer les séries et contenus"
            onPress={() => router.push('/admin/webtoons')}
          />
          <MenuCard
            icon="people-outline"
            title="Utilisateurs"
            subtitle="Gérer les comptes utilisateurs"
            onPress={() => router.push('/admin/users')}
          />
          <MenuCard
            icon="card-outline"
            title="Abonnements"
            subtitle="Voir les abonnements actifs"
            onPress={() => router.push('/admin/subscriptions')}
          />
        </View>

        {/* Recent Users */}
        {stats?.recent_users?.length > 0 && (
          <>
            <Text style={styles.sectionTitle}>Nouveaux utilisateurs</Text>
            <View style={styles.recentList}>
              {stats.recent_users.map((user: any) => (
                <View key={user.id} style={styles.recentItem}>
                  <View style={styles.recentAvatar}>
                    <Text style={styles.recentAvatarText}>
                      {user.username?.charAt(0)?.toUpperCase() || 'U'}
                    </Text>
                  </View>
                  <View style={styles.recentInfo}>
                    <Text style={styles.recentName}>{user.username}</Text>
                    <Text style={styles.recentEmail}>{user.email}</Text>
                  </View>
                </View>
              ))}
            </View>
          </>
        )}

        <View style={{ height: insets.bottom + 20 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
  },
  headerTitle: {
    color: Colors.text,
    fontSize: 24,
    fontWeight: 'bold',
  },
  headerSubtitle: {
    color: Colors.textSecondary,
    fontSize: 14,
  },
  logoutButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: Colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollView: {
    flex: 1,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 12,
    marginBottom: 16,
  },
  statCard: {
    width: '48%',
    margin: '1%',
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 16,
    borderLeftWidth: 4,
  },
  statValue: {
    color: Colors.text,
    fontSize: 28,
    fontWeight: 'bold',
    marginTop: 8,
  },
  statLabel: {
    color: Colors.textMuted,
    fontSize: 13,
    marginTop: 4,
  },
  revenueCard: {
    backgroundColor: Colors.surface,
    marginHorizontal: 16,
    padding: 20,
    borderRadius: 12,
    marginBottom: 12,
  },
  revenueHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  revenueTitle: {
    color: Colors.textSecondary,
    fontSize: 14,
  },
  revenueAmount: {
    color: Colors.gold,
    fontSize: 36,
    fontWeight: 'bold',
    marginTop: 8,
  },
  revenueNote: {
    color: Colors.textMuted,
    fontSize: 11,
    fontStyle: 'italic',
    marginTop: 4,
  },
  viewsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    marginHorizontal: 16,
    padding: 14,
    borderRadius: 12,
    marginBottom: 24,
    gap: 10,
  },
  viewsText: {
    color: Colors.textSecondary,
    fontSize: 14,
  },
  sectionTitle: {
    color: Colors.text,
    fontSize: 18,
    fontWeight: '600',
    marginHorizontal: 16,
    marginBottom: 12,
  },
  menuSection: {
    backgroundColor: Colors.surface,
    marginHorizontal: 16,
    borderRadius: 12,
    marginBottom: 24,
  },
  menuCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  menuIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: Colors.surfaceLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  menuInfo: {
    flex: 1,
  },
  menuTitle: {
    color: Colors.text,
    fontSize: 16,
    fontWeight: '500',
  },
  menuSubtitle: {
    color: Colors.textMuted,
    fontSize: 13,
    marginTop: 2,
  },
  recentList: {
    backgroundColor: Colors.surface,
    marginHorizontal: 16,
    borderRadius: 12,
  },
  recentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  recentAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  recentAvatarText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: 'bold',
  },
  recentInfo: {
    flex: 1,
  },
  recentName: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: '500',
  },
  recentEmail: {
    color: Colors.textMuted,
    fontSize: 12,
  },
});
