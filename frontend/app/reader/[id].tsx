import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../src/constants/colors';
import { LoadingSpinner } from '../../src/components/LoadingSpinner';
import { episodesApi } from '../../src/services/api';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const { width, height } = Dimensions.get('window');

export default function ReaderScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  
  const [episode, setEpisode] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(0);
  const [showControls, setShowControls] = useState(true);

  useEffect(() => {
    fetchEpisode();
  }, [id]);

  const fetchEpisode = async () => {
    try {
      const response = await episodesApi.getById(id as string);
      setEpisode(response.data);
    } catch (error: any) {
      const message = error.response?.data?.detail || 'Impossible de charger l\'\u00e9pisode';
      Alert.alert('Erreur', message, [
        { text: 'Retour', onPress: () => router.back() }
      ]);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <LoadingSpinner fullScreen text="Chargement de l'\u00e9pisode..." />;
  }

  if (!episode) {
    return (
      <View style={styles.container}>
        <View style={styles.errorState}>
          <Ionicons name="alert-circle" size={60} color={Colors.error} />
          <Text style={styles.errorText}>\u00c9pisode non disponible</Text>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Text style={styles.backButtonText}>Retour</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // Generate demo pages for the reader
  const demoPages = Array.from({ length: 10 }, (_, i) => ({
    id: i,
    content: `Page ${i + 1} de l'\u00e9pisode ${episode.number}`,
  }));

  const totalPages = demoPages.length;

  return (
    <View style={styles.container}>
      {/* Top Controls */}
      {showControls && (
        <View style={[styles.topControls, { paddingTop: insets.top + 10 }]}>
          <TouchableOpacity style={styles.controlButton} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color={Colors.white} />
          </TouchableOpacity>
          <View style={styles.titleContainer}>
            <Text style={styles.episodeTitle}>{episode.title}</Text>
            <Text style={styles.pageIndicator}>
              Page {currentPage + 1} / {totalPages}
            </Text>
          </View>
          <TouchableOpacity style={styles.controlButton}>
            <Ionicons name="settings-outline" size={24} color={Colors.white} />
          </TouchableOpacity>
        </View>
      )}

      {/* Reader Content */}
      <ScrollView
        style={styles.readerScroll}
        pagingEnabled
        horizontal
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => {
          const page = Math.round(e.nativeEvent.contentOffset.x / width);
          setCurrentPage(page);
        }}
        onTouchStart={() => setShowControls(!showControls)}
      >
        {demoPages.map((page, index) => (
          <View key={page.id} style={styles.page}>
            <View style={styles.pageContent}>
              <Ionicons name="image" size={80} color={Colors.primary} />
              <Text style={styles.pageText}>{page.content}</Text>
              <Text style={styles.pageHint}>
                Glissez pour naviguer entre les pages
              </Text>
              <View style={styles.demoNotice}>
                <Ionicons name="information-circle" size={20} color={Colors.textMuted} />
                <Text style={styles.demoText}>
                  Contenu de d\u00e9monstration - Les vraies pages seront affich\u00e9es ici
                </Text>
              </View>
            </View>
          </View>
        ))}
      </ScrollView>

      {/* Bottom Controls */}
      {showControls && (
        <View style={[styles.bottomControls, { paddingBottom: insets.bottom + 10 }]}>
          <TouchableOpacity
            style={[styles.navButton, currentPage === 0 && styles.navButtonDisabled]}
            onPress={() => setCurrentPage(Math.max(0, currentPage - 1))}
            disabled={currentPage === 0}
          >
            <Ionicons name="chevron-back" size={24} color={Colors.white} />
            <Text style={styles.navButtonText}>Pr\u00e9c.</Text>
          </TouchableOpacity>

          <View style={styles.progressContainer}>
            <View style={styles.progressBar}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${((currentPage + 1) / totalPages) * 100}%` },
                ]}
              />
            </View>
          </View>

          <TouchableOpacity
            style={[
              styles.navButton,
              currentPage === totalPages - 1 && styles.navButtonDisabled,
            ]}
            onPress={() => setCurrentPage(Math.min(totalPages - 1, currentPage + 1))}
            disabled={currentPage === totalPages - 1}
          >
            <Text style={styles.navButtonText}>Suiv.</Text>
            <Ionicons name="chevron-forward" size={24} color={Colors.white} />
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.black,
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
  backButton: {
    marginTop: 20,
    backgroundColor: Colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  backButtonText: {
    color: Colors.white,
    fontWeight: '600',
  },
  topControls: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: 'rgba(0,0,0,0.7)',
    zIndex: 10,
  },
  controlButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  titleContainer: {
    flex: 1,
    alignItems: 'center',
  },
  episodeTitle: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: '600',
  },
  pageIndicator: {
    color: Colors.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  readerScroll: {
    flex: 1,
  },
  page: {
    width: width,
    height: height,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pageContent: {
    alignItems: 'center',
    padding: 24,
  },
  pageText: {
    color: Colors.text,
    fontSize: 20,
    fontWeight: '600',
    marginTop: 20,
  },
  pageHint: {
    color: Colors.textMuted,
    fontSize: 14,
    marginTop: 12,
  },
  demoNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    padding: 16,
    borderRadius: 12,
    marginTop: 30,
    gap: 10,
    maxWidth: 300,
  },
  demoText: {
    flex: 1,
    color: Colors.textMuted,
    fontSize: 13,
  },
  bottomControls: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 12,
    backgroundColor: 'rgba(0,0,0,0.7)',
  },
  navButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    gap: 4,
  },
  navButtonDisabled: {
    backgroundColor: Colors.surfaceLight,
  },
  navButtonText: {
    color: Colors.white,
    fontWeight: '600',
  },
  progressContainer: {
    flex: 1,
    paddingHorizontal: 16,
  },
  progressBar: {
    height: 4,
    backgroundColor: Colors.surfaceLight,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.primary,
    borderRadius: 2,
  },
});
