import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../src/constants/colors';
import { Header } from '../src/components/Header';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { paymentApi, subscriptionApi } from '../src/services/api';
import { useAuthStore } from '../src/store/authStore';

// Currency formatting
const formatPrice = (amount: number, currency: string): string => {
  if (currency === 'XAF') {
    return `${amount.toLocaleString('fr-FR')} XAF`;
  }
  return `${(amount / 100).toFixed(2)} ${currency}`;
};

// Currency symbols
const CURRENCY_OPTIONS = [
  { code: 'EUR', symbol: '€', name: 'Euro' },
  { code: 'USD', symbol: '$', name: 'US Dollar' },
  { code: 'XAF', symbol: 'FCFA', name: 'Franc CFA' },
];

export default function PaymentScreen() {
  const { planId } = useLocalSearchParams<{ planId: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isAuthenticated, user, refreshUser } = useAuthStore();

  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [plan, setPlan] = useState<any>(null);
  const [plans, setPlans] = useState<any[]>([]);
  const [selectedPlanId, setSelectedPlanId] = useState(planId || '');
  const [currency, setCurrency] = useState('EUR');
  const [stripeConfig, setStripeConfig] = useState<any>(null);
  const [paymentStatus, setPaymentStatus] = useState<'idle' | 'processing' | 'success' | 'error'>('idle');

  useEffect(() => {
    if (!isAuthenticated) {
      Alert.alert(
        'Connexion requise',
        'Connectez-vous pour souscrire à un abonnement',
        [
          { text: 'Annuler', onPress: () => router.back() },
          { text: 'Se connecter', onPress: () => router.push('/auth') },
        ]
      );
      return;
    }
    fetchData();
  }, [isAuthenticated]);

  useEffect(() => {
    if (plans.length > 0 && selectedPlanId) {
      const found = plans.find(p => p.id === selectedPlanId);
      setPlan(found);
    }
  }, [selectedPlanId, plans]);

  const fetchData = async () => {
    try {
      const [plansRes, configRes] = await Promise.all([
        subscriptionApi.getPlans(),
        paymentApi.getConfig(),
      ]);
      setPlans(plansRes.data);
      setStripeConfig(configRes.data);
      
      if (planId) {
        setSelectedPlanId(planId);
        const found = plansRes.data.find((p: any) => p.id === planId);
        setPlan(found);
      } else if (plansRes.data.length > 0) {
        // Select popular plan by default, or first one
        const popularPlan = plansRes.data.find((p: any) => p.popular) || plansRes.data[0];
        setSelectedPlanId(popularPlan.id);
        setPlan(popularPlan);
      }
    } catch (error) {
      console.error('Error fetching payment data:', error);
      Alert.alert('Erreur', 'Impossible de charger les options de paiement');
    } finally {
      setLoading(false);
    }
  };

  const handlePayment = async () => {
    if (!plan) {
      Alert.alert('Erreur', 'Veuillez sélectionner un plan');
      return;
    }

    setProcessing(true);
    setPaymentStatus('processing');

    try {
      // Create payment intent
      const response = await paymentApi.createPaymentIntent(selectedPlanId, currency);
      const { client_secret, payment_intent_id, amount } = response.data;

      // For web preview, show a simulated payment flow
      // In production with native app, you would use Stripe SDK here
      Alert.alert(
        'Paiement Stripe',
        `Montant: ${formatPrice(amount, currency)}\n\nEn mode test, le paiement sera simulé.\n\nPour une vraie intégration, le SDK Stripe natif serait utilisé sur l'application mobile.`,
        [
          {
            text: 'Annuler',
            style: 'cancel',
            onPress: () => {
              setProcessing(false);
              setPaymentStatus('idle');
            },
          },
          {
            text: 'Simuler le paiement',
            onPress: async () => {
              try {
                // Confirm payment on backend
                const confirmRes = await paymentApi.confirmPayment(payment_intent_id);
                
                if (confirmRes.data.success) {
                  setPaymentStatus('success');
                  await refreshUser();
                  
                  setTimeout(() => {
                    Alert.alert(
                      'Paiement réussi !',
                      `Votre abonnement ${plan.name} est maintenant actif.`,
                      [{ text: 'OK', onPress: () => router.replace('/(tabs)') }]
                    );
                  }, 500);
                } else {
                  throw new Error(confirmRes.data.message || 'Payment not confirmed');
                }
              } catch (err: any) {
                setPaymentStatus('error');
                Alert.alert('Erreur', err.message || 'Le paiement a échoué');
              } finally {
                setProcessing(false);
              }
            },
          },
        ]
      );
    } catch (error: any) {
      setPaymentStatus('error');
      setProcessing(false);
      Alert.alert(
        'Erreur de paiement',
        error.response?.data?.detail || 'Une erreur est survenue lors du paiement'
      );
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <Header showBack title="Paiement" />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Chargement...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Header showBack title="Choisir un abonnement" />
      
      <ScrollView 
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 100 }}
      >
        {/* Currency Selection */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Devise</Text>
          <View style={styles.currencyRow}>
            {CURRENCY_OPTIONS.map((cur) => (
              <TouchableOpacity
                key={cur.code}
                style={[
                  styles.currencyButton,
                  currency === cur.code && styles.currencyButtonActive,
                ]}
                onPress={() => setCurrency(cur.code)}
              >
                <Text style={[
                  styles.currencyText,
                  currency === cur.code && styles.currencyTextActive,
                ]}>
                  {cur.symbol}
                </Text>
                <Text style={[
                  styles.currencyName,
                  currency === cur.code && styles.currencyNameActive,
                ]}>
                  {cur.code}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Plans */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Choisissez votre plan</Text>
          
          {plans.map((p) => (
            <TouchableOpacity
              key={p.id}
              style={[
                styles.planCard,
                selectedPlanId === p.id && styles.planCardSelected,
                p.popular && styles.planCardPopular,
              ]}
              onPress={() => {
                setSelectedPlanId(p.id);
                setPlan(p);
              }}
            >
              {p.popular && (
                <View style={styles.popularBadge}>
                  <Text style={styles.popularText}>POPULAIRE</Text>
                </View>
              )}
              
              <View style={styles.planHeader}>
                <View style={styles.radioOuter}>
                  {selectedPlanId === p.id && <View style={styles.radioInner} />}
                </View>
                <View style={styles.planInfo}>
                  <Text style={styles.planName}>{p.name}</Text>
                  <Text style={styles.planDuration}>{p.duration_days} jours</Text>
                </View>
                <Text style={styles.planPrice}>
                  {formatPrice(p.prices[currency], currency)}
                </Text>
              </View>
              
              <View style={styles.planFeatures}>
                {p.features?.map((feature: string, idx: number) => (
                  <View key={idx} style={styles.featureRow}>
                    <Ionicons name="checkmark-circle" size={16} color={Colors.success} />
                    <Text style={styles.featureText}>{feature}</Text>
                  </View>
                ))}
              </View>
            </TouchableOpacity>
          ))}
        </View>

        {/* Payment Methods Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Méthodes de paiement acceptées</Text>
          <View style={styles.paymentMethods}>
            <View style={styles.methodBadge}>
              <Ionicons name="card" size={20} color={Colors.text} />
              <Text style={styles.methodText}>Carte bancaire</Text>
            </View>
            <View style={styles.methodBadge}>
              <Ionicons name="logo-apple" size={20} color={Colors.text} />
              <Text style={styles.methodText}>Apple Pay</Text>
            </View>
            <View style={styles.methodBadge}>
              <Ionicons name="logo-google" size={20} color={Colors.text} />
              <Text style={styles.methodText}>Google Pay</Text>
            </View>
          </View>
        </View>

        {/* Security Info */}
        <View style={styles.securityInfo}>
          <Ionicons name="shield-checkmark" size={24} color={Colors.success} />
          <Text style={styles.securityText}>
            Paiement sécurisé par Stripe. Vos données bancaires ne sont jamais stockées.
          </Text>
        </View>
      </ScrollView>

      {/* Pay Button */}
      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 16 }]}>
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Total</Text>
          <Text style={styles.totalPrice}>
            {plan ? formatPrice(plan.prices[currency], currency) : '-'}
          </Text>
        </View>
        
        <TouchableOpacity
          style={[styles.payButton, processing && styles.payButtonDisabled]}
          onPress={handlePayment}
          disabled={processing || !plan}
        >
          {processing ? (
            <>
              <ActivityIndicator color={Colors.white} size="small" />
              <Text style={styles.payButtonText}>Traitement...</Text>
            </>
          ) : (
            <>
              <Ionicons name="lock-closed" size={20} color={Colors.white} />
              <Text style={styles.payButtonText}>Payer maintenant</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: Colors.textMuted,
    marginTop: 12,
    fontSize: 16,
  },
  section: {
    padding: 16,
  },
  sectionTitle: {
    color: Colors.text,
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 16,
  },
  currencyRow: {
    flexDirection: 'row',
    gap: 12,
  },
  currencyButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  currencyButtonActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.surfaceLight,
  },
  currencyText: {
    color: Colors.textMuted,
    fontSize: 18,
    fontWeight: 'bold',
  },
  currencyTextActive: {
    color: Colors.primary,
  },
  currencyName: {
    color: Colors.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  currencyNameActive: {
    color: Colors.text,
  },
  planCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  planCardSelected: {
    borderColor: Colors.primary,
    backgroundColor: Colors.surfaceLight,
  },
  planCardPopular: {
    borderColor: Colors.warning,
  },
  popularBadge: {
    position: 'absolute',
    top: -10,
    right: 16,
    backgroundColor: Colors.warning,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 8,
  },
  popularText: {
    color: '#000',
    fontSize: 10,
    fontWeight: 'bold',
  },
  planHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  radioOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: Colors.primary,
  },
  planInfo: {
    flex: 1,
  },
  planName: {
    color: Colors.text,
    fontSize: 18,
    fontWeight: '600',
  },
  planDuration: {
    color: Colors.textMuted,
    fontSize: 13,
    marginTop: 2,
  },
  planPrice: {
    color: Colors.primary,
    fontSize: 20,
    fontWeight: 'bold',
  },
  planFeatures: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  featureText: {
    color: Colors.textSecondary,
    fontSize: 14,
  },
  paymentMethods: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  methodBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.surface,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
  },
  methodText: {
    color: Colors.text,
    fontSize: 14,
  },
  securityInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    margin: 16,
    padding: 16,
    borderRadius: 12,
    gap: 12,
  },
  securityText: {
    flex: 1,
    color: Colors.textSecondary,
    fontSize: 13,
    lineHeight: 18,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: Colors.surface,
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  totalLabel: {
    color: Colors.textSecondary,
    fontSize: 16,
  },
  totalPrice: {
    color: Colors.text,
    fontSize: 24,
    fontWeight: 'bold',
  },
  payButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
  },
  payButtonDisabled: {
    backgroundColor: Colors.surfaceLight,
  },
  payButtonText: {
    color: Colors.white,
    fontSize: 18,
    fontWeight: '600',
  },
});
