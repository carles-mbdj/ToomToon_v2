import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../src/constants/colors';
import { Header } from '../../src/components/Header';
import { EpisodeItem } from '../../src/components/EpisodeItem';
import { LoadingSpinner } from '../../src/components/LoadingSpinner';
import { webtoonsApi, episodesApi } from '../../src/services/api';
import { useAuthStore } from '../../src/store/authStore';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function WebtoonDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isAuthenticated, user } = useAuthStore();
  
  const [webtoon, setWebtoon] = useState<any>(null);
  const [episodes, setEpisodes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, [id]);

  const fetchData = async () => {
    try {
      const [webtoonRes, episodesRes] = await Promise.all([
        webtoonsApi.getById(id as string),
        episodesApi.getByWebtoon(id as string),
      ]);
      setWebtoon(webtoonRes.data);
      setEpisodes(episodesRes.data);
    } catch (error) {
      console.log('Error fetching webtoon:', error);
      Alert.alert('Erreur', 'Impossible de charger le webtoon');
    } finally {
      setLoading(false);
    }
  };

  const handleEpisodePress = (episode: any) => {
    if (!episode.is_free) {
      if (!isAuthenticated) {
        Alert.alert(
          'Connexion requise',
          'Connectez-vous pour acc\u00e9der \u00e0 cet \u00e9pisode',
          [
            { text: 'Annuler', style: 'cancel' },
            { text: 'Se connecter', onPress: () => router.push('/auth') },
          ]
        );
        return;
      }
      if (!user?.subscription_type) {
        Alert.alert(
          'Abonnement requis',
          'Abonnez-vous pour acc\u00e9der \u00e0 tous les \u00e9pisodes',
          [
            { text: 'Annuler', style: 'cancel' },
            { text: "S'abonner", onPress: () => router.push('/(tabs)/subscription') },
          ]
        );
        return;
      }
    }
    router.push(`/reader/${episode.id}`);
  };

  if (loading) {
    return <LoadingSpinner fullScreen text="Chargement..." />;
  }

  if (!webtoon) {
    return (
      <View style={styles.container}>
        <Header showBack showLogo={false} title="Erreur" />
        <View style={styles.errorState}>
          <Ionicons name="alert-circle" size={60} color={Colors.error} />
          <Text style={styles.errorText}>Webtoon non trouv\u00e9</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Header showBack showLogo={false} title={webtoon.title} />
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Hero Section */}
        <View style={styles.hero}>
          <View style={styles.coverImage}>
            <Ionicons name="book" size={60} color={Colors.primary} />
          </View>
          <View style={styles.heroInfo}>
            <Text style={styles.title}>{webtoon.title}</Text>
            <Text style={styles.author}>par {webtoon.author}</Text>
            <View style={styles.metaRow}>
              <View style={styles.genreBadge}>
                <Text style={styles.genreText}>{webtoon.genre}</Text>
              </View>
              <Text style={styles.season}>Saison {webtoon.season}</Text>
            </View>
            <View style={styles.statsRow}>
              <View style={styles.stat}>
                <Ionicons name="eye" size={16} color={Colors.textMuted} />
                <Text style={styles.statText}>{(webtoon.views / 1000).toFixed(1)}k vues</Text>
              </View>
              <View style={styles.stat}>
                <Ionicons name="layers" size={16} color={Colors.textMuted} />
                <Text style={styles.statText}>{webtoon.total_episodes} \u00e9pisodes</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Description */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Synopsis</Text>
          <Text style={styles.description}>{webtoon.description}</Text>
        </View>

        {/* Episodes List */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>\u00c9pisodes</Text>
            <View style={styles.freeInfo}>
              <Ionicons name="gift" size={14} color={Colors.success} />
              <Text style={styles.freeInfoText}>4 premiers gratuits</Text>
            </View>
          </View>
          
          <View style={styles.episodesList}>
            {episodes.map((episode) => (
              <EpisodeItem
                key={episode.id}
                number={episode.number}
                title={episode.title}
                is_free={episode.is_free}
                views={episode.views}
                onPress={() => handleEpisodePress(episode)}
              />
            ))}
          </View>
        </View>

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
  scrollView: {
    flex: 1,
  },
  errorState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    color: Colors.textMuted,
    fontSize: 16,
    marginTop: 16,
  },
  hero: {
    flexDirection: 'row',
    padding: 16,
    gap: 16,
  },
  coverImage: {
    width: 120,
    height: 160,
    borderRadius: 12,
    backgroundColor: Colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  title: {
    color: Colors.text,
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  author: {
    color: Colors.textSecondary,
    fontSize: 14,
    marginBottom: 12,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  genreBadge: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  genreText: {
    color: Colors.white,
    fontSize: 12,
    fontWeight: '600',
  },
  season: {
    color: Colors.textMuted,
    fontSize: 13,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 16,
  },
  stat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statText: {
    color: Colors.textMuted,
    fontSize: 13,
  },
  section: {
    padding: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  sectionTitle: {
    color: Colors.text,
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  description: {
    color: Colors.textSecondary,
    fontSize: 14,
    lineHeight: 22,
  },
  freeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  freeInfoText: {
    color: Colors.success,
    fontSize: 12,
  },
  episodesList: {
    gap: 0,
  },
});
