import React, { useEffect, useState } from 'react';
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
import { Colors } from '../../src/constants/colors';
import { Header } from '../../src/components/Header';
import { LoadingSpinner } from '../../src/components/LoadingSpinner';
import { subscriptionApi } from '../../src/services/api';
import { useAuthStore } from '../../src/store/authStore';

const PLAN_ICONS = {
  '1_month': 'calendar-outline',
  '3_months': 'calendar',
  '6_months': 'star-outline',
  '12_months': 'star',
};

export default function SubscriptionScreen() {
  const router = useRouter();
  const { isAuthenticated, user, checkAuth } = useAuthStore();
  const [plans, setPlans] = useState<any>({});
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [subscribing, setSubscribing] = useState(false);

  useEffect(() => {
    fetchPlans();
  }, []);

  const fetchPlans = async () => {
    try {
      const response = await subscriptionApi.getPlans();
      setPlans(response.data);
    } catch (error) {
      console.log('Error fetching plans:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubscribe = async () => {
    if (!isAuthenticated) {
      Alert.alert(
        'Connexion requise',
        'Veuillez vous connecter pour vous abonner',
        [
          { text: 'Annuler', style: 'cancel' },
          { text: 'Se connecter', onPress: () => router.push('/auth') },
        ]
      );
      return;
    }

    if (!selectedPlan) {
      Alert.alert('S\u00e9lectionnez un plan', 'Veuillez choisir un plan d\'abonnement');
      return;
    }

    setSubscribing(true);
    try {
      const response = await subscriptionApi.subscribe(selectedPlan);
      Alert.alert('Succ\u00e8s!', response.data.message);
      await checkAuth();
    } catch (error: any) {
      const message = error.response?.data?.detail || 'Erreur lors de l\'abonnement';
      Alert.alert('Erreur', message);
    } finally {
      setSubscribing(false);
    }
  };

  if (loading) {
    return <LoadingSpinner fullScreen text="Chargement des offres..." />;
  }

  const hasActiveSubscription = user?.subscription_type && user?.subscription_end;

  return (
    <View style={styles.container}>
      <Header />
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.keyIcon}>
            <Ionicons name="key" size={40} color={Colors.gold} />
          </View>
          <Text style={styles.title}>ToomToon Premium</Text>
          <Text style={styles.subtitle}>
            De nouveaux \u00e9pisodes tous les 3 jours en Illimit\u00e9
          </Text>
        </View>

        {/* Current Subscription Status */}
        {hasActiveSubscription && (
          <View style={styles.statusCard}>
            <Ionicons name="checkmark-circle" size={24} color={Colors.success} />
            <View style={styles.statusInfo}>
              <Text style={styles.statusTitle}>Abonnement Actif</Text>
              <Text style={styles.statusText}>
                Plan: {plans[user.subscription_type]?.label || user.subscription_type}
              </Text>
              <Text style={styles.statusText}>
                Expire le: {new Date(user.subscription_end!).toLocaleDateString('fr-FR')}
              </Text>
            </View>
          </View>
        )}

        {/* Benefits */}
        <View style={styles.benefits}>
          <View style={styles.benefit}>
            <Ionicons name="infinite" size={24} color={Colors.primary} />
            <Text style={styles.benefitText}>Acc\u00e8s illimit\u00e9 \u00e0 tous les \u00e9pisodes</Text>
          </View>
          <View style={styles.benefit}>
            <Ionicons name="flash" size={24} color={Colors.primary} />
            <Text style={styles.benefitText}>Nouveaux \u00e9pisodes en avant-premi\u00e8re</Text>
          </View>
          <View style={styles.benefit}>
            <Ionicons name="download" size={24} color={Colors.primary} />
            <Text style={styles.benefitText}>T\u00e9l\u00e9chargement hors-ligne</Text>
          </View>
          <View style={styles.benefit}>
            <Ionicons name="close-circle" size={24} color={Colors.primary} />
            <Text style={styles.benefitText}>Sans publicit\u00e9s</Text>
          </View>
        </View>

        {/* Plans */}
        <Text style={styles.plansTitle}>Choisissez votre plan</Text>
        <View style={styles.plansContainer}>
          {Object.entries(plans).map(([key, plan]: [string, any]) => (
            <TouchableOpacity
              key={key}
              style={[
                styles.planCard,
                selectedPlan === key && styles.planCardSelected,
                key === '12_months' && styles.planCardBest,
              ]}
              onPress={() => setSelectedPlan(key)}
            >
              {key === '12_months' && (
                <View style={styles.bestBadge}>
                  <Text style={styles.bestBadgeText}>MEILLEUR</Text>
                </View>
              )}
              <View style={styles.planHeader}>
                <Ionicons
                  name={PLAN_ICONS[key as keyof typeof PLAN_ICONS] as any}
                  size={28}
                  color={selectedPlan === key ? Colors.primary : Colors.textSecondary}
                />
                <Text style={styles.planLabel}>{plan.label}</Text>
              </View>
              <Text style={styles.planPrice}>{plan.price}\u20ac</Text>
              <Text style={styles.planPriceDetail}>
                {key === '1_month'
                  ? 'par mois'
                  : `${(plan.price / (plan.days / 30)).toFixed(1)}\u20ac/mois`}
              </Text>
              {selectedPlan === key && (
                <View style={styles.checkIcon}>
                  <Ionicons name="checkmark-circle" size={24} color={Colors.primary} />
                </View>
              )}
            </TouchableOpacity>
          ))}
        </View>

        {/* Subscribe Button */}
        <TouchableOpacity
          style={[
            styles.subscribeButton,
            (!selectedPlan || subscribing) && styles.subscribeButtonDisabled,
          ]}
          onPress={handleSubscribe}
          disabled={!selectedPlan || subscribing}
        >
          {subscribing ? (
            <LoadingSpinner />
          ) : (
            <>
              <Ionicons name="card" size={24} color={Colors.white} />
              <Text style={styles.subscribeButtonText}>Valider l'abonnement</Text>
            </>
          )}
        </TouchableOpacity>

        {/* Payment Methods */}
        <View style={styles.paymentMethods}>
          <Text style={styles.paymentTitle}>Moyens de paiement accept\u00e9s</Text>
          <View style={styles.paymentIcons}>
            <View style={styles.paymentIcon}>
              <Ionicons name="card" size={20} color={Colors.textSecondary} />
              <Text style={styles.paymentText}>CB</Text>
            </View>
            <View style={styles.paymentIcon}>
              <Ionicons name="logo-paypal" size={20} color={Colors.textSecondary} />
              <Text style={styles.paymentText}>PayPal</Text>
            </View>
            <View style={styles.paymentIcon}>
              <Ionicons name="phone-portrait" size={20} color={Colors.textSecondary} />
              <Text style={styles.paymentText}>Mobile Money</Text>
            </View>
          </View>
        </View>

        <Text style={styles.disclaimer}>
          * Syst\u00e8me de paiement simul\u00e9 pour le MVP
        </Text>

        <View style={{ height: 40 }} />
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
  header: {
    alignItems: 'center',
    padding: 24,
  },
  keyIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    color: Colors.text,
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  subtitle: {
    color: Colors.textSecondary,
    fontSize: 16,
    textAlign: 'center',
  },
  statusCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    marginHorizontal: 16,
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: Colors.success,
  },
  statusInfo: {
    marginLeft: 12,
  },
  statusTitle: {
    color: Colors.success,
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  statusText: {
    color: Colors.textSecondary,
    fontSize: 13,
  },
  benefits: {
    backgroundColor: Colors.surface,
    marginHorizontal: 16,
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
  },
  benefit: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 12,
  },
  benefitText: {
    color: Colors.text,
    fontSize: 14,
  },
  plansTitle: {
    color: Colors.text,
    fontSize: 18,
    fontWeight: '600',
    marginHorizontal: 16,
    marginBottom: 12,
  },
  plansContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 12,
    marginBottom: 24,
  },
  planCard: {
    width: '48%',
    margin: '1%',
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 16,
    borderWidth: 2,
    borderColor: 'transparent',
    position: 'relative',
  },
  planCardSelected: {
    borderColor: Colors.primary,
  },
  planCardBest: {
    backgroundColor: Colors.surfaceLight,
  },
  bestBadge: {
    position: 'absolute',
    top: -10,
    right: 10,
    backgroundColor: Colors.gold,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  bestBadgeText: {
    color: Colors.black,
    fontSize: 10,
    fontWeight: 'bold',
  },
  planHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  planLabel: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: '600',
  },
  planPrice: {
    color: Colors.text,
    fontSize: 28,
    fontWeight: 'bold',
  },
  planPriceDetail: {
    color: Colors.textMuted,
    fontSize: 12,
  },
  checkIcon: {
    position: 'absolute',
    top: 10,
    right: 10,
  },
  subscribeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    marginHorizontal: 16,
    padding: 16,
    borderRadius: 12,
    gap: 10,
  },
  subscribeButtonDisabled: {
    backgroundColor: Colors.surfaceLight,
  },
  subscribeButtonText: {
    color: Colors.white,
    fontSize: 18,
    fontWeight: '600',
  },
  paymentMethods: {
    marginTop: 24,
    paddingHorizontal: 16,
  },
  paymentTitle: {
    color: Colors.textSecondary,
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 12,
  },
  paymentIcons: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 24,
  },
  paymentIcon: {
    alignItems: 'center',
    gap: 4,
  },
  paymentText: {
    color: Colors.textMuted,
    fontSize: 11,
  },
  disclaimer: {
    color: Colors.textMuted,
    fontSize: 12,
    textAlign: 'center',
    marginTop: 16,
    fontStyle: 'italic',
  },
});
