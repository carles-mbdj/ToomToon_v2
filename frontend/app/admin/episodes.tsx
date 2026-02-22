import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Modal,
  RefreshControl,
  Switch,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../src/constants/colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuthStore } from '../../src/store/authStore';
import { LoadingSpinner } from '../../src/components/LoadingSpinner';
import { episodesApi, adminApi } from '../../src/services/api';

export default function AdminEpisodes() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const webtoonId = params.webtoon_id as string;
  const webtoonTitle = params.title as string;
  const insets = useSafeAreaInsets();
  const { isAdmin } = useAuthStore();
  const [episodes, setEpisodes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingEpisode, setEditingEpisode] = useState<any>(null);
  const [formData, setFormData] = useState({
    title: '',
    number: 1,
    is_free: false,
  });

  useEffect(() => {
    if (!isAdmin || !webtoonId) {
      router.back();
      return;
    }
    fetchEpisodes();
  }, [isAdmin, webtoonId]);

  const fetchEpisodes = async () => {
    try {
      const response = await episodesApi.getByWebtoon(webtoonId);
      setEpisodes(response.data);
    } catch (error) {
      console.log('Error:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchEpisodes();
  };

  const openCreateModal = () => {
    setEditingEpisode(null);
    setFormData({
      title: `Épisode ${episodes.length + 1}`,
      number: episodes.length + 1,
      is_free: episodes.length < 4,
    });
    setShowModal(true);
  };

  const openEditModal = (episode: any) => {
    setEditingEpisode(episode);
    setFormData({
      title: episode.title,
      number: episode.number,
      is_free: episode.is_free,
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!formData.title) {
      Alert.alert('Erreur', 'Veuillez remplir le titre');
      return;
    }

    try {
      if (editingEpisode) {
        await adminApi.updateEpisode(editingEpisode.id, formData);
        Alert.alert('Succès', 'Épisode mis à jour');
      } else {
        await adminApi.createEpisode({ ...formData, webtoon_id: webtoonId });
        Alert.alert('Succès', 'Épisode créé');
      }
      setShowModal(false);
      fetchEpisodes();
    } catch (error: any) {
      Alert.alert('Erreur', error.response?.data?.detail || 'Une erreur est survenue');
    }
  };

  const handleDelete = (episode: any) => {
    Alert.alert(
      'Supprimer',
      `Voulez-vous vraiment supprimer "${episode.title}" ?`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              await adminApi.deleteEpisode(episode.id);
              fetchEpisodes();
              Alert.alert('Succès', 'Épisode supprimé');
            } catch (error) {
              Alert.alert('Erreur', 'Impossible de supprimer');
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return <LoadingSpinner fullScreen text="Chargement des épisodes..." />;
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </TouchableOpacity>
        <View style={styles.headerInfo}>
          <Text style={styles.headerTitle}>Épisodes</Text>
          <Text style={styles.headerSubtitle} numberOfLines={1}>{webtoonTitle}</Text>
        </View>
        <TouchableOpacity style={styles.addButton} onPress={openCreateModal}>
          <Ionicons name="add" size={24} color={Colors.white} />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
        }
      >
        {episodes.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="layers-outline" size={60} color={Colors.textMuted} />
            <Text style={styles.emptyText}>Aucun épisode</Text>
            <TouchableOpacity style={styles.emptyButton} onPress={openCreateModal}>
              <Text style={styles.emptyButtonText}>Créer le premier épisode</Text>
            </TouchableOpacity>
          </View>
        ) : (
          episodes.map((episode) => (
            <View key={episode.id} style={styles.episodeCard}>
              <View style={styles.episodeNumber}>
                <Text style={styles.numberText}>{episode.number}</Text>
              </View>
              <View style={styles.episodeInfo}>
                <Text style={styles.episodeTitle}>{episode.title}</Text>
                <View style={styles.episodeMeta}>
                  {episode.is_free ? (
                    <View style={styles.freeBadge}>
                      <Text style={styles.freeText}>GRATUIT</Text>
                    </View>
                  ) : (
                    <View style={styles.premiumBadge}>
                      <Ionicons name="key" size={12} color={Colors.gold} />
                      <Text style={styles.premiumText}>Premium</Text>
                    </View>
                  )}
                  <Text style={styles.viewsText}>{episode.views} vues</Text>
                </View>
              </View>
              <View style={styles.actions}>
                <TouchableOpacity style={styles.actionButton} onPress={() => openEditModal(episode)}>
                  <Ionicons name="pencil" size={18} color={Colors.warning} />
                </TouchableOpacity>
                <TouchableOpacity style={styles.actionButton} onPress={() => handleDelete(episode)}>
                  <Ionicons name="trash" size={18} color={Colors.error} />
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
        <View style={{ height: insets.bottom + 20 }} />
      </ScrollView>

      {/* Modal */}
      <Modal visible={showModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { paddingBottom: insets.bottom + 20 }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingEpisode ? 'Modifier' : 'Nouvel'} Épisode
              </Text>
              <TouchableOpacity onPress={() => setShowModal(false)}>
                <Ionicons name="close" size={24} color={Colors.text} />
              </TouchableOpacity>
            </View>

            <Text style={styles.label}>Titre</Text>
            <TextInput
              style={styles.input}
              value={formData.title}
              onChangeText={(text) => setFormData({ ...formData, title: text })}
              placeholder="Titre de l'épisode"
              placeholderTextColor={Colors.textMuted}
            />

            <Text style={styles.label}>Numéro</Text>
            <TextInput
              style={styles.input}
              value={String(formData.number)}
              onChangeText={(text) => setFormData({ ...formData, number: parseInt(text) || 1 })}
              keyboardType="numeric"
              placeholder="1"
              placeholderTextColor={Colors.textMuted}
            />

            <View style={styles.switchRow}>
              <Text style={styles.switchLabel}>Épisode gratuit</Text>
              <Switch
                value={formData.is_free}
                onValueChange={(value) => setFormData({ ...formData, is_free: value })}
                trackColor={{ false: Colors.surfaceLight, true: Colors.success }}
                thumbColor={Colors.white}
              />
            </View>

            <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
              <Text style={styles.saveButtonText}>
                {editingEpisode ? 'Mettre à jour' : 'Créer l\'épisode'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12 },
  backButton: { width: 44, height: 44, borderRadius: 12, backgroundColor: Colors.surface, justifyContent: 'center', alignItems: 'center' },
  headerInfo: { flex: 1 },
  headerTitle: { color: Colors.text, fontSize: 20, fontWeight: 'bold' },
  headerSubtitle: { color: Colors.textMuted, fontSize: 13 },
  addButton: { width: 44, height: 44, borderRadius: 12, backgroundColor: Colors.primary, justifyContent: 'center', alignItems: 'center' },
  scrollView: { flex: 1 },
  emptyState: { alignItems: 'center', paddingVertical: 60 },
  emptyText: { color: Colors.textMuted, fontSize: 16, marginTop: 16 },
  emptyButton: { backgroundColor: Colors.primary, paddingHorizontal: 20, paddingVertical: 12, borderRadius: 10, marginTop: 20 },
  emptyButtonText: { color: Colors.white, fontWeight: '600' },
  episodeCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.surface, marginHorizontal: 16, marginBottom: 12, padding: 14, borderRadius: 12 },
  episodeNumber: { width: 40, height: 40, borderRadius: 10, backgroundColor: Colors.primary, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  numberText: { color: Colors.white, fontSize: 16, fontWeight: 'bold' },
  episodeInfo: { flex: 1 },
  episodeTitle: { color: Colors.text, fontSize: 15, fontWeight: '600', marginBottom: 6 },
  episodeMeta: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  freeBadge: { backgroundColor: Colors.success, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  freeText: { color: Colors.white, fontSize: 10, fontWeight: 'bold' },
  premiumBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,215,0,0.1)', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, gap: 4 },
  premiumText: { color: Colors.gold, fontSize: 11, fontWeight: '600' },
  viewsText: { color: Colors.textMuted, fontSize: 12 },
  actions: { gap: 8 },
  actionButton: { width: 32, height: 32, borderRadius: 8, backgroundColor: Colors.surfaceLight, justifyContent: 'center', alignItems: 'center' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: Colors.background, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { color: Colors.text, fontSize: 20, fontWeight: 'bold' },
  label: { color: Colors.textSecondary, fontSize: 14, marginBottom: 8, marginTop: 16 },
  input: { backgroundColor: Colors.surface, borderRadius: 12, padding: 14, color: Colors.text, fontSize: 16 },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 20, backgroundColor: Colors.surface, padding: 14, borderRadius: 12 },
  switchLabel: { color: Colors.text, fontSize: 16 },
  saveButton: { backgroundColor: Colors.primary, padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 24 },
  saveButtonText: { color: Colors.white, fontSize: 16, fontWeight: '600' },
});
