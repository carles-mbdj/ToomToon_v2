import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Dimensions,
  Alert,
  Image,
  StatusBar,
  Animated,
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
  const flatListRef = useRef<FlatList>(null);
  const controlsOpacity = useRef(new Animated.Value(1)).current;
  
  const [episode, setEpisode] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(0);
  const [showControls, setShowControls] = useState(true);

  useEffect(() => {
    fetchEpisode();
    StatusBar.setHidden(true);
    return () => StatusBar.setHidden(false);
  }, [id]);

  useEffect(() => {
    Animated.timing(controlsOpacity, {
      toValue: showControls ? 1 : 0,
      duration: 200,
      useNativeDriver: true,
    }).start();
  }, [showControls]);

  const fetchEpisode = async () => {
    try {
      const response = await episodesApi.getById(id as string);
      setEpisode(response.data);
    } catch (error: any) {
      const message = error.response?.data?.detail || 'Impossible de charger l\'épisode';
      Alert.alert('Erreur', message, [
        { text: 'Retour', onPress: () => router.back() }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const toggleControls = () => {
    setShowControls(!showControls);
  };

  const goToPage = (index: number) => {
    if (flatListRef.current && index >= 0 && index < totalPages) {
      flatListRef.current.scrollToIndex({ index, animated: true });
      setCurrentPage(index);
    }
  };

  const onViewableItemsChanged = useRef(({ viewableItems }: any) => {
    if (viewableItems.length > 0) {
      setCurrentPage(viewableItems[0].index || 0);
    }
  }).current;

  const viewabilityConfig = useRef({
    itemVisiblePercentThreshold: 50,
  }).current;

  if (loading) {
    return <LoadingSpinner fullScreen text="Chargement de l'épisode..." />;
  }

  if (!episode) {
    return (
      <View style={styles.container}>
        <View style={styles.errorState}>
          <Ionicons name="alert-circle" size={60} color={Colors.error} />
          <Text style={styles.errorText}>Épisode non disponible</Text>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Text style={styles.backButtonText}>Retour</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // Use actual pages or generate demo pages
  const pages = episode.pages && episode.pages.length > 0
    ? episode.pages.map((img: string, i: number) => ({ id: i, image: img }))
    : Array.from({ length: 10 }, (_, i) => ({ id: i, isDemo: true }));

  const totalPages = pages.length;

  const renderPage = ({ item, index }: { item: any; index: number }) => {
    if (item.isDemo) {
      return (
        <TouchableOpacity 
          style={styles.page} 
          onPress={toggleControls}
          activeOpacity={1}
        >
          <View style={styles.demoPageContent}>
            <Ionicons name="image" size={80} color={Colors.primary} />
            <Text style={styles.pageText}>Page {index + 1}</Text>
            <Text style={styles.pageHint}>← Glissez →</Text>
            <View style={styles.demoNotice}>
              <Ionicons name="information-circle" size={20} color={Colors.textMuted} />
              <Text style={styles.demoText}>Contenu de démonstration</Text>
            </View>
          </View>
        </TouchableOpacity>
      );
    }

    return (
      <TouchableOpacity 
        style={styles.page} 
        onPress={toggleControls}
        activeOpacity={1}
      >
        <Image 
          source={{ uri: item.image }} 
          style={styles.pageImage}
          resizeMode="contain"
        />
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {/* Reader Content - Horizontal Swipe */}
      <FlatList
        ref={flatListRef}
        data={pages}
        renderItem={renderPage}
        keyExtractor={(item) => item.id.toString()}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        getItemLayout={(_, index) => ({
          length: width,
          offset: width * index,
          index,
        })}
        initialNumToRender={3}
        maxToRenderPerBatch={5}
        windowSize={5}
      />

      {/* Top Controls */}
      <Animated.View 
        style={[
          styles.topControls, 
          { paddingTop: insets.top + 10, opacity: controlsOpacity }
        ]}
        pointerEvents={showControls ? 'auto' : 'none'}
      >
        <TouchableOpacity style={styles.controlButton} onPress={() => router.back()}>
          <Ionicons name="close" size={24} color={Colors.white} />
        </TouchableOpacity>
        <View style={styles.titleContainer}>
          <Text style={styles.episodeTitle} numberOfLines={1}>{episode.title}</Text>
          <Text style={styles.pageIndicator}>
            {currentPage + 1} / {totalPages}
          </Text>
        </View>
        <TouchableOpacity style={styles.controlButton}>
          <Ionicons name="ellipsis-vertical" size={22} color={Colors.white} />
        </TouchableOpacity>
      </Animated.View>

      {/* Bottom Controls */}
      <Animated.View 
        style={[
          styles.bottomControls, 
          { paddingBottom: insets.bottom + 10, opacity: controlsOpacity }
        ]}
        pointerEvents={showControls ? 'auto' : 'none'}
      >
        {/* Page thumbnails/dots */}
        <View style={styles.dotsContainer}>
          {pages.slice(0, Math.min(10, totalPages)).map((_, index) => (
            <TouchableOpacity
              key={index}
              onPress={() => goToPage(index)}
              style={[
                styles.dot,
                currentPage === index && styles.dotActive,
              ]}
            />
          ))}
          {totalPages > 10 && (
            <Text style={styles.morePages}>+{totalPages - 10}</Text>
          )}
        </View>

        {/* Navigation buttons */}
        <View style={styles.navRow}>
          <TouchableOpacity
            style={[styles.navButton, currentPage === 0 && styles.navButtonDisabled]}
            onPress={() => goToPage(currentPage - 1)}
            disabled={currentPage === 0}
          >
            <Ionicons name="chevron-back" size={20} color={Colors.white} />
            <Text style={styles.navButtonText}>Précédent</Text>
          </TouchableOpacity>

          <View style={styles.progressInfo}>
            <Text style={styles.progressText}>
              {Math.round(((currentPage + 1) / totalPages) * 100)}%
            </Text>
          </View>

          <TouchableOpacity
            style={[
              styles.navButton,
              currentPage === totalPages - 1 && styles.navButtonDisabled,
            ]}
            onPress={() => goToPage(currentPage + 1)}
            disabled={currentPage === totalPages - 1}
          >
            <Text style={styles.navButtonText}>Suivant</Text>
            <Ionicons name="chevron-forward" size={20} color={Colors.white} />
          </TouchableOpacity>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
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
    paddingBottom: 16,
    backgroundColor: 'rgba(0,0,0,0.8)',
  },
  controlButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  titleContainer: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  episodeTitle: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: '600',
  },
  pageIndicator: {
    color: Colors.textMuted,
    fontSize: 13,
    marginTop: 4,
  },
  page: {
    width: width,
    height: height,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pageImage: {
    width: width,
    height: height,
  },
  demoPageContent: {
    alignItems: 'center',
    padding: 24,
  },
  pageText: {
    color: Colors.text,
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 20,
  },
  pageHint: {
    color: Colors.primary,
    fontSize: 16,
    marginTop: 16,
    fontWeight: '500',
  },
  demoNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    padding: 16,
    borderRadius: 12,
    marginTop: 40,
    gap: 10,
  },
  demoText: {
    color: Colors.textMuted,
    fontSize: 13,
  },
  bottomControls: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    paddingTop: 16,
    backgroundColor: 'rgba(0,0,0,0.8)',
  },
  dotsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    flexWrap: 'wrap',
    gap: 6,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  dotActive: {
    backgroundColor: Colors.primary,
    width: 24,
  },
  morePages: {
    color: Colors.textMuted,
    fontSize: 12,
    marginLeft: 4,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  navButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 10,
    gap: 6,
  },
  navButtonDisabled: {
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  navButtonText: {
    color: Colors.white,
    fontWeight: '600',
    fontSize: 14,
  },
  progressInfo: {
    alignItems: 'center',
  },
  progressText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: 'bold',
  },
});
