import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../src/constants/colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuthStore } from '../../src/store/authStore';
import { LoadingSpinner } from '../../src/components/LoadingSpinner';
import { adminApi } from '../../src/services/api';

export default function AdminUsers() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isAdmin } = useAuthStore();
  const [users, setUsers] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!isAdmin) {
      router.replace('/admin');
      return;
    }
    fetchUsers();
  }, [isAdmin]);

  const fetchUsers = async (searchQuery?: string) => {
    try {
      const response = await adminApi.getUsers({ search: searchQuery });
      setUsers(response.data.users);
      setTotal(response.data.total);
    } catch (error) {
      console.log('Error fetching users:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchUsers(search);
  };

  const handleSearch = () => {
    setLoading(true);
    fetchUsers(search);
  };

  const handleDelete = (user: any) => {
    if (user.is_admin) {
      Alert.alert('Erreur', 'Impossible de supprimer un administrateur');
      return;
    }
    Alert.alert(
      'Supprimer',
      `Voulez-vous vraiment supprimer l'utilisateur "${user.username}" ?`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              await adminApi.deleteUser(user.id);
              fetchUsers(search);
              Alert.alert('Succès', 'Utilisateur supprimé');
            } catch (error) {
              Alert.alert('Erreur', 'Impossible de supprimer');
            }
          },
        },
      ]
    );
  };

  const handleUpdateSubscription = (user: any) => {
    Alert.alert(
      'Modifier abonnement',
      `Sélectionnez le nouveau plan pour ${user.username}`,
      [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Aucun', onPress: () => updateSub(user.id, 'none') },
        { text: '1 Mois', onPress: () => updateSub(user.id, '1_month') },
        { text: '3 Mois', onPress: () => updateSub(user.id, '3_months') },
        { text: '6 Mois', onPress: () => updateSub(user.id, '6_months') },
        { text: '12 Mois', onPress: () => updateSub(user.id, '12_months') },
      ]
    );
  };

  const updateSub = async (userId: string, plan: string) => {
    try {
      await adminApi.updateUserSubscription(userId, plan);
      fetchUsers(search);
      Alert.alert('Succès', 'Abonnement mis à jour');
    } catch (error) {
      Alert.alert('Erreur', 'Impossible de mettre à jour');
    }
  };

  if (loading) {
    return <LoadingSpinner fullScreen text="Chargement des utilisateurs..." />;
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Utilisateurs ({total})</Text>
        <View style={{ width: 44 }} />
      </View>

      {/* Search */}
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color={Colors.textMuted} />
        <TextInput
          style={styles.searchInput}
          value={search}
          onChangeText={setSearch}
          placeholder="Rechercher un utilisateur..."
          placeholderTextColor={Colors.textMuted}
          onSubmitEditing={handleSearch}
          returnKeyType="search"
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => { setSearch(''); fetchUsers(); }}>
            <Ionicons name="close-circle" size={20} color={Colors.textMuted} />
          </TouchableOpacity>
        )}
      </View>

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
        }
      >
        {users.map((user) => (
          <View key={user.id} style={styles.userCard}>
            <View style={[styles.avatar, user.is_admin && styles.avatarAdmin]}>
              <Text style={styles.avatarText}>
                {user.username?.charAt(0)?.toUpperCase() || 'U'}
              </Text>
            </View>
            <View style={styles.userInfo}>
              <View style={styles.nameRow}>
                <Text style={styles.userName}>{user.username}</Text>
                {user.is_admin && (
                  <View style={styles.adminBadge}>
                    <Text style={styles.adminBadgeText}>ADMIN</Text>
                  </View>
                )}
              </View>
              <Text style={styles.userEmail}>{user.email}</Text>
              <View style={styles.subRow}>
                {user.subscription_type ? (
                  <View style={styles.subBadge}>
                    <Ionicons name="star" size={12} color={Colors.gold} />
                    <Text style={styles.subText}>Premium</Text>
                  </View>
                ) : (
                  <Text style={styles.freeText}>Gratuit</Text>
                )}
              </View>
            </View>
            {!user.is_admin && (
              <View style={styles.actions}>
                <TouchableOpacity style={styles.actionButton} onPress={() => handleUpdateSubscription(user)}>
                  <Ionicons name="key" size={18} color={Colors.gold} />
                </TouchableOpacity>
                <TouchableOpacity style={styles.actionButton} onPress={() => handleDelete(user)}>
                  <Ionicons name="trash" size={18} color={Colors.error} />
                </TouchableOpacity>
              </View>
            )}
          </View>
        ))}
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
  searchContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.surface, marginHorizontal: 16, marginBottom: 16, borderRadius: 12, paddingHorizontal: 14, gap: 10 },
  searchInput: { flex: 1, color: Colors.text, fontSize: 16, paddingVertical: 12 },
  scrollView: { flex: 1 },
  userCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.surface, marginHorizontal: 16, marginBottom: 12, padding: 14, borderRadius: 12 },
  avatar: { width: 50, height: 50, borderRadius: 25, backgroundColor: Colors.primary, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  avatarAdmin: { backgroundColor: Colors.gold },
  avatarText: { color: Colors.white, fontSize: 20, fontWeight: 'bold' },
  userInfo: { flex: 1 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  userName: { color: Colors.text, fontSize: 16, fontWeight: '600' },
  adminBadge: { backgroundColor: Colors.gold, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  adminBadgeText: { color: Colors.black, fontSize: 10, fontWeight: 'bold' },
  userEmail: { color: Colors.textMuted, fontSize: 13, marginTop: 2 },
  subRow: { flexDirection: 'row', marginTop: 6 },
  subBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,215,0,0.1)', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, gap: 4 },
  subText: { color: Colors.gold, fontSize: 11, fontWeight: '600' },
  freeText: { color: Colors.textMuted, fontSize: 12 },
  actions: { gap: 8 },
  actionButton: { width: 36, height: 36, borderRadius: 10, backgroundColor: Colors.surfaceLight, justifyContent: 'center', alignItems: 'center' },
});
