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
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../src/constants/colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuthStore } from '../../src/store/authStore';
import { LoadingSpinner } from '../../src/components/LoadingSpinner';
import { webtoonsApi, adminApi, episodesApi } from '../../src/services/api';
import { GENRES, DAYS } from '../../src/constants/genres';
import * as ImagePicker from 'expo-image-picker';

export default function AdminWebtoons() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isAdmin } = useAuthStore();
  const [webtoons, setWebtoons] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingWebtoon, setEditingWebtoon] = useState<any>(null);
  const [formData, setFormData] = useState({
    title: '',
    author: '',
    genre: 'Action',
    description: '',
    cover_image: '',
    season: 1,
    status: 'ongoing',
    diffusion_day: 'lundi',
  });
  const [uploadingCover, setUploadingCover] = useState(false);

  useEffect(() => {
    // Small delay to let auth state initialize
    const timer = setTimeout(() => {
      if (!isAdmin) {
        router.replace('/admin');
        return;
      }
      fetchWebtoons();
    }, 100);
    return () => clearTimeout(timer);
  }, [isAdmin]);

  const fetchWebtoons = async () => {
    try {
      const response = await webtoonsApi.getAll();
      setWebtoons(response.data);
    } catch (error) {
      console.log('Error fetching webtoons:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchWebtoons();
  };

  const openCreateModal = () => {
    setEditingWebtoon(null);
    setFormData({
      title: '',
      author: '',
      genre: 'Action',
      description: '',
      cover_image: '',
      season: 1,
      status: 'ongoing',
      diffusion_day: 'lundi',
    });
    setShowModal(true);
  };

  const openEditModal = (webtoon: any) => {
    setEditingWebtoon(webtoon);
    setFormData({
      title: webtoon.title,
      author: webtoon.author,
      genre: webtoon.genre,
      description: webtoon.description,
      cover_image: webtoon.cover_image || '',
      season: webtoon.season,
      status: webtoon.status,
      diffusion_day: webtoon.diffusion_day || 'lundi',
    });
    setShowModal(true);
  };

  const pickImage = async () => {
    try {
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permissionResult.granted) {
        Alert.alert('Permission refusée', 'Autorisez l\'accès à la galerie pour choisir une image');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [3, 4],
        quality: 0.7,
        base64: true,
      });

      if (!result.canceled && result.assets[0].base64) {
        const mimeType = result.assets[0].mimeType || 'image/jpeg';
        const base64Image = `data:${mimeType};base64,${result.assets[0].base64}`;
        setFormData({ ...formData, cover_image: base64Image });
      }
    } catch (error) {
      console.log('Error picking image:', error);
      Alert.alert('Erreur', 'Impossible de sélectionner l\'image');
    }
  };

  const handleSave = async () => {
    if (!formData.title || !formData.author || !formData.description) {
      Alert.alert('Erreur', 'Veuillez remplir tous les champs obligatoires');
      return;
    }

    try {
      if (editingWebtoon) {
        await adminApi.updateWebtoon(editingWebtoon.id, formData);
        Alert.alert('Succès', 'Webtoon mis à jour');
      } else {
        await adminApi.createWebtoon(formData);
        Alert.alert('Succès', 'Webtoon créé');
      }
      setShowModal(false);
      fetchWebtoons();
    } catch (error: any) {
      Alert.alert('Erreur', error.response?.data?.detail || 'Une erreur est survenue');
    }
  };

  const handleDelete = (webtoon: any) => {
    Alert.alert(
      'Supprimer',
      `Voulez-vous vraiment supprimer "${webtoon.title}" et tous ses épisodes ?`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              await adminApi.deleteWebtoon(webtoon.id);
              fetchWebtoons();
              Alert.alert('Succès', 'Webtoon supprimé');
            } catch (error) {
              Alert.alert('Erreur', 'Impossible de supprimer');
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return <LoadingSpinner fullScreen text="Chargement des webtoons..." />;
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Webtoons</Text>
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
        {webtoons.map((webtoon) => (
          <View key={webtoon.id} style={styles.webtoonCard}>
            <View style={styles.webtoonImage}>
              {webtoon.cover_image ? (
                <Image source={{ uri: webtoon.cover_image }} style={styles.coverImg} />
              ) : (
                <Ionicons name="book" size={30} color={Colors.primary} />
              )}
            </View>
            <View style={styles.webtoonInfo}>
              <Text style={styles.webtoonTitle}>{webtoon.title}</Text>
              <Text style={styles.webtoonAuthor}>{webtoon.author}</Text>
              <View style={styles.webtoonMeta}>
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{webtoon.genre}</Text>
                </View>
                <Text style={styles.episodes}>{webtoon.total_episodes} ép.</Text>
              </View>
            </View>
            <View style={styles.actions}>
              <TouchableOpacity
                style={styles.actionButton}
                onPress={() => router.push(`/admin/episodes?webtoon_id=${webtoon.id}&title=${webtoon.title}`)}
              >
                <Ionicons name="layers" size={18} color={Colors.primary} />
              </TouchableOpacity>
              <TouchableOpacity style={styles.actionButton} onPress={() => openEditModal(webtoon)}>
                <Ionicons name="pencil" size={18} color={Colors.warning} />
              </TouchableOpacity>
              <TouchableOpacity style={styles.actionButton} onPress={() => handleDelete(webtoon)}>
                <Ionicons name="trash" size={18} color={Colors.error} />
              </TouchableOpacity>
            </View>
          </View>
        ))}
        <View style={{ height: insets.bottom + 20 }} />
      </ScrollView>

      {/* Modal */}
      <Modal visible={showModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { paddingBottom: insets.bottom + 20 }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingWebtoon ? 'Modifier' : 'Nouveau'} Webtoon
              </Text>
              <TouchableOpacity onPress={() => setShowModal(false)}>
                <Ionicons name="close" size={24} color={Colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.label}>Titre *</Text>
              <TextInput
                style={styles.input}
                value={formData.title}
                onChangeText={(text) => setFormData({ ...formData, title: text })}
                placeholder="Titre du webtoon"
                placeholderTextColor={Colors.textMuted}
              />

              <Text style={styles.label}>Auteur *</Text>
              <TextInput
                style={styles.input}
                value={formData.author}
                onChangeText={(text) => setFormData({ ...formData, author: text })}
                placeholder="Nom de l'auteur"
                placeholderTextColor={Colors.textMuted}
              />

              <Text style={styles.label}>Genre</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.genreScroll}>
                {GENRES.map((genre) => (
                  <TouchableOpacity
                    key={genre.id}
                    style={[styles.genrePill, formData.genre === genre.id && styles.genrePillActive]}
                    onPress={() => setFormData({ ...formData, genre: genre.id })}
                  >
                    <Text style={[styles.genrePillText, formData.genre === genre.id && styles.genrePillTextActive]}>
                      {genre.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <Text style={styles.label}>Description *</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={formData.description}
                onChangeText={(text) => setFormData({ ...formData, description: text })}
                placeholder="Description du webtoon"
                placeholderTextColor={Colors.textMuted}
                multiline
                numberOfLines={4}
              />

              <Text style={styles.label}>Image de couverture</Text>
              <TouchableOpacity style={styles.imagePickerButton} onPress={pickImage}>
                {formData.cover_image ? (
                  <View style={styles.coverPreviewContainer}>
                    <Image source={{ uri: formData.cover_image }} style={styles.coverPreview} />
                    <View style={styles.changeImageOverlay}>
                      <Ionicons name="camera" size={20} color={Colors.white} />
                      <Text style={styles.changeImageText}>Changer</Text>
                    </View>
                  </View>
                ) : (
                  <View style={styles.imagePickerPlaceholder}>
                    <Ionicons name="image-outline" size={40} color={Colors.textMuted} />
                    <Text style={styles.imagePickerText}>Ajouter une image</Text>
                    <Text style={styles.imagePickerHint}>Format 3:4 recommandé</Text>
                  </View>
                )}
              </TouchableOpacity>

              <Text style={styles.label}>Jour de diffusion</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.genreScroll}>
                {DAYS.map((day) => (
                  <TouchableOpacity
                    key={day.id}
                    style={[styles.genrePill, formData.diffusion_day === day.id && styles.genrePillActive]}
                    onPress={() => setFormData({ ...formData, diffusion_day: day.id })}
                  >
                    <Text style={[styles.genrePillText, formData.diffusion_day === day.id && styles.genrePillTextActive]}>
                      {day.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <View style={styles.row}>
                <View style={styles.halfInput}>
                  <Text style={styles.label}>Saison</Text>
                  <TextInput
                    style={styles.input}
                    value={String(formData.season)}
                    onChangeText={(text) => setFormData({ ...formData, season: parseInt(text) || 1 })}
                    keyboardType="numeric"
                    placeholder="1"
                    placeholderTextColor={Colors.textMuted}
                  />
                </View>
                <View style={styles.halfInput}>
                  <Text style={styles.label}>Statut</Text>
                  <View style={styles.statusRow}>
                    <TouchableOpacity
                      style={[styles.statusButton, formData.status === 'ongoing' && styles.statusButtonActive]}
                      onPress={() => setFormData({ ...formData, status: 'ongoing' })}
                    >
                      <Text style={[styles.statusText, formData.status === 'ongoing' && styles.statusTextActive]}>En cours</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.statusButton, formData.status === 'completed' && styles.statusButtonActive]}
                      onPress={() => setFormData({ ...formData, status: 'completed' })}
                    >
                      <Text style={[styles.statusText, formData.status === 'completed' && styles.statusTextActive]}>Terminé</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>

              <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
                <Text style={styles.saveButtonText}>
                  {editingWebtoon ? 'Mettre à jour' : 'Créer le webtoon'}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16 },
  backButton: { width: 44, height: 44, borderRadius: 12, backgroundColor: Colors.surface, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { color: Colors.text, fontSize: 20, fontWeight: 'bold' },
  addButton: { width: 44, height: 44, borderRadius: 12, backgroundColor: Colors.primary, justifyContent: 'center', alignItems: 'center' },
  scrollView: { flex: 1 },
  webtoonCard: { flexDirection: 'row', backgroundColor: Colors.surface, marginHorizontal: 16, marginBottom: 12, padding: 14, borderRadius: 12 },
  webtoonImage: { width: 60, height: 80, borderRadius: 8, backgroundColor: Colors.surfaceLight, justifyContent: 'center', alignItems: 'center', marginRight: 12, overflow: 'hidden' },
  coverImg: { width: '100%', height: '100%', resizeMode: 'cover' },
  webtoonInfo: { flex: 1 },
  webtoonTitle: { color: Colors.text, fontSize: 16, fontWeight: '600', marginBottom: 4 },
  webtoonAuthor: { color: Colors.textSecondary, fontSize: 13, marginBottom: 8 },
  webtoonMeta: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  badge: { backgroundColor: Colors.primary, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  badgeText: { color: Colors.white, fontSize: 11, fontWeight: '600' },
  episodes: { color: Colors.textMuted, fontSize: 12 },
  actions: { justifyContent: 'center', gap: 8 },
  actionButton: { width: 32, height: 32, borderRadius: 8, backgroundColor: Colors.surfaceLight, justifyContent: 'center', alignItems: 'center' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: Colors.background, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, maxHeight: '90%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { color: Colors.text, fontSize: 20, fontWeight: 'bold' },
  label: { color: Colors.textSecondary, fontSize: 14, marginBottom: 8, marginTop: 16 },
  input: { backgroundColor: Colors.surface, borderRadius: 12, padding: 14, color: Colors.text, fontSize: 16 },
  textArea: { height: 100, textAlignVertical: 'top' },
  imagePickerButton: { marginBottom: 8 },
  imagePickerPlaceholder: { backgroundColor: Colors.surface, borderRadius: 12, borderWidth: 2, borderColor: Colors.border, borderStyle: 'dashed', padding: 30, alignItems: 'center', gap: 8 },
  imagePickerText: { color: Colors.textSecondary, fontSize: 14, fontWeight: '500' },
  imagePickerHint: { color: Colors.textMuted, fontSize: 12 },
  coverPreviewContainer: { position: 'relative', borderRadius: 12, overflow: 'hidden' },
  coverPreview: { width: '100%', height: 200, resizeMode: 'cover' },
  changeImageOverlay: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(0,0,0,0.6)', padding: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  changeImageText: { color: Colors.white, fontSize: 14, fontWeight: '500' },
  genreScroll: { marginBottom: 8 },
  genrePill: { backgroundColor: Colors.surface, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20, marginRight: 8 },
  genrePillActive: { backgroundColor: Colors.primary },
  genrePillText: { color: Colors.textSecondary, fontSize: 14 },
  genrePillTextActive: { color: Colors.white },
  row: { flexDirection: 'row', gap: 16 },
  halfInput: { flex: 1 },
  statusRow: { flexDirection: 'row', gap: 8 },
  statusButton: { flex: 1, backgroundColor: Colors.surface, padding: 12, borderRadius: 10, alignItems: 'center' },
  statusButtonActive: { backgroundColor: Colors.primary },
  statusText: { color: Colors.textSecondary, fontSize: 14 },
  statusTextActive: { color: Colors.white },
  saveButton: { backgroundColor: Colors.primary, padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 24 },
  saveButtonText: { color: Colors.white, fontSize: 16, fontWeight: '600' },
});
