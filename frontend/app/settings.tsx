import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../src/constants/colors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuthStore } from '../src/store/authStore';

export default function SettingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isAuthenticated, user, logout } = useAuthStore();

  const handleLogout = () => {
    Alert.alert(
      'D\u00e9connexion',
      '\u00cates-vous s\u00fbr de vouloir vous d\u00e9connecter?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'D\u00e9connexion',
          style: 'destructive',
          onPress: async () => {
            await logout();
            router.replace('/(tabs)');
          },
        },
      ]
    );
  };

  const SettingItem = ({
    icon,
    title,
    subtitle,
    onPress,
    showArrow = true,
    danger = false,
  }: {
    icon: string;
    title: string;
    subtitle?: string;
    onPress?: () => void;
    showArrow?: boolean;
    danger?: boolean;
  }) => (
    <TouchableOpacity
      style={styles.settingItem}
      onPress={onPress}
      disabled={!onPress}
    >
      <View style={[styles.settingIcon, danger && styles.settingIconDanger]}>
        <Ionicons
          name={icon as any}
          size={22}
          color={danger ? Colors.error : Colors.primary}
        />
      </View>
      <View style={styles.settingInfo}>
        <Text style={[styles.settingTitle, danger && styles.settingTitleDanger]}>
          {title}
        </Text>
        {subtitle && <Text style={styles.settingSubtitle}>{subtitle}</Text>}
      </View>
      {showArrow && onPress && (
        <Ionicons name="chevron-forward" size={20} color={Colors.textMuted} />
      )}
    </TouchableOpacity>
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>R\u00e9glages</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Profile Section */}
        {isAuthenticated && user ? (
          <View style={styles.profileSection}>
            <View style={styles.profileAvatar}>
              <Text style={styles.profileInitial}>
                {user.username?.charAt(0).toUpperCase() || 'U'}
              </Text>
            </View>
            <View style={styles.profileInfo}>
              <Text style={styles.profileName}>{user.username}</Text>
              <Text style={styles.profileEmail}>{user.email}</Text>
              {user.subscription_type && (
                <View style={styles.premiumBadge}>
                  <Ionicons name="star" size={12} color={Colors.gold} />
                  <Text style={styles.premiumText}>Premium</Text>
                </View>
              )}
            </View>
          </View>
        ) : (
          <TouchableOpacity
            style={styles.loginPrompt}
            onPress={() => router.push('/auth')}
          >
            <Ionicons name="person-circle" size={40} color={Colors.primary} />
            <View style={styles.loginPromptInfo}>
              <Text style={styles.loginPromptTitle}>Connexion</Text>
              <Text style={styles.loginPromptSubtitle}>
                Connectez-vous pour acc\u00e9der \u00e0 toutes les fonctionnalit\u00e9s
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color={Colors.textMuted} />
          </TouchableOpacity>
        )}

        {/* Settings Groups */}
        <View style={styles.settingsGroup}>
          <Text style={styles.groupTitle}>Compte</Text>
          <SettingItem
            icon="person-outline"
            title="Profil"
            subtitle="G\u00e9rer vos informations"
            onPress={() => {}}
          />
          <SettingItem
            icon="key-outline"
            title="Abonnement"
            subtitle={user?.subscription_type ? 'Premium actif' : 'Gratuit'}
            onPress={() => router.push('/(tabs)/subscription')}
          />
          <SettingItem
            icon="time-outline"
            title="Historique de lecture"
            subtitle="Voir vos lectures r\u00e9centes"
            onPress={() => {}}
          />
        </View>

        <View style={styles.settingsGroup}>
          <Text style={styles.groupTitle}>Application</Text>
          <SettingItem
            icon="notifications-outline"
            title="Notifications"
            subtitle="G\u00e9rer les alertes"
            onPress={() => {}}
          />
          <SettingItem
            icon="moon-outline"
            title="Apparence"
            subtitle="Th\u00e8me sombre"
            showArrow={false}
          />
          <SettingItem
            icon="language-outline"
            title="Langue"
            subtitle="Fran\u00e7ais"
            onPress={() => {}}
          />
          <SettingItem
            icon="download-outline"
            title="T\u00e9l\u00e9chargements"
            subtitle="G\u00e9rer les contenus hors-ligne"
            onPress={() => {}}
          />
        </View>

        <View style={styles.settingsGroup}>
          <Text style={styles.groupTitle}>Support</Text>
          <SettingItem
            icon="help-circle-outline"
            title="Aide & FAQ"
            onPress={() => {}}
          />
          <SettingItem
            icon="mail-outline"
            title="Nous contacter"
            onPress={() => {}}
          />
          <SettingItem
            icon="document-text-outline"
            title="Conditions d'utilisation"
            onPress={() => {}}
          />
          <SettingItem
            icon="shield-outline"
            title="Politique de confidentialit\u00e9"
            onPress={() => {}}
          />
        </View>

        {isAuthenticated && (
          <View style={styles.settingsGroup}>
            <SettingItem
              icon="log-out-outline"
              title="D\u00e9connexion"
              onPress={handleLogout}
              danger
              showArrow={false}
            />
          </View>
        )}

        {/* App Version */}
        <View style={styles.versionContainer}>
          <Text style={styles.versionText}>ToomToon v1.0.0</Text>
          <Text style={styles.copyrightText}>\u00a9 2025 ToomToon - Tous droits r\u00e9serv\u00e9s</Text>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: Colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    color: Colors.text,
    fontSize: 20,
    fontWeight: 'bold',
  },
  placeholder: {
    width: 44,
  },
  scrollView: {
    flex: 1,
  },
  profileSection: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    margin: 16,
    padding: 16,
    borderRadius: 16,
  },
  profileAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  profileInitial: {
    color: Colors.white,
    fontSize: 24,
    fontWeight: 'bold',
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    color: Colors.text,
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 4,
  },
  profileEmail: {
    color: Colors.textSecondary,
    fontSize: 14,
  },
  premiumBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 215, 0, 0.1)',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    marginTop: 8,
    gap: 4,
  },
  premiumText: {
    color: Colors.gold,
    fontSize: 12,
    fontWeight: '600',
  },
  loginPrompt: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    margin: 16,
    padding: 16,
    borderRadius: 16,
  },
  loginPromptInfo: {
    flex: 1,
    marginLeft: 12,
  },
  loginPromptTitle: {
    color: Colors.text,
    fontSize: 16,
    fontWeight: '600',
  },
  loginPromptSubtitle: {
    color: Colors.textSecondary,
    fontSize: 13,
    marginTop: 2,
  },
  settingsGroup: {
    backgroundColor: Colors.surface,
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 16,
    overflow: 'hidden',
  },
  groupTitle: {
    color: Colors.textMuted,
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    paddingLeft: 16,
  },
  settingIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.surfaceLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  settingIconDanger: {
    backgroundColor: 'rgba(244, 67, 54, 0.1)',
  },
  settingInfo: {
    flex: 1,
  },
  settingTitle: {
    color: Colors.text,
    fontSize: 15,
    fontWeight: '500',
  },
  settingTitleDanger: {
    color: Colors.error,
  },
  settingSubtitle: {
    color: Colors.textMuted,
    fontSize: 13,
    marginTop: 2,
  },
  versionContainer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  versionText: {
    color: Colors.textMuted,
    fontSize: 14,
  },
  copyrightText: {
    color: Colors.textMuted,
    fontSize: 12,
    marginTop: 4,
  },
});
