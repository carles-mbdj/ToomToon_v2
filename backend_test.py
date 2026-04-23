#!/usr/bin/env python3
"""
ToomToon Backend Testing - Stripe Payment System Integration
Testing the Stripe Payment System integration:
1. GET /api/payments/config - Get Stripe configuration
2. GET /api/subscriptions/plans - Get available subscription plans with multi-currency prices
3. POST /api/auth/login - Login as regular user to test payment flow
4. POST /api/payments/create-intent - Create a payment intent
5. GET /api/admin/subscription-plans - Admin: Get all subscription plans
6. PUT /api/admin/subscription-plans/{plan_id} - Admin: Update a plan's prices
7. GET /api/admin/payments - Admin: List all payments
"""

import requests
import json
import sys
from datetime import datetime

# Backend URL from environment
BACKEND_URL = "https://african-webtoons.preview.emergentagent.com"
API_BASE = f"{BACKEND_URL}/api"

# Admin credentials from review request
ADMIN_EMAIL = "admin@toomtoon.com"
ADMIN_PASSWORD = "admin123"

class StripePaymentTester:
    def __init__(self):
        self.admin_token = None
        self.user_token = None
        self.test_results = []
        self.payment_intent_id = None
        self.plan_id = "plan_1_month"  # Default plan for testing
        
    def log_test(self, test_name, success, details=""):
        """Log test result"""
        status = "✅ PASS" if success else "❌ FAIL"
        self.test_results.append({
            "test": test_name,
            "success": success,
            "details": details
        })
        print(f"{status} - {test_name}")
        if details:
            print(f"    Details: {details}")
    
    def admin_login(self):
        """Login as admin to get authentication token"""
        try:
            response = requests.post(f"{API_BASE}/auth/login", json={
                "email": ADMIN_EMAIL,
                "password": ADMIN_PASSWORD
            })
            
            if response.status_code == 200:
                data = response.json()
                self.admin_token = data.get("token")
                self.log_test("Admin Login", True, f"Admin logged in successfully")
                return True
            else:
                self.log_test("Admin Login", False, f"Status: {response.status_code}, Response: {response.text}")
                return False
        except Exception as e:
            self.log_test("Admin Login", False, f"Exception: {str(e)}")
            return False
    
    def create_test_user(self):
        """Create a test user for payment testing"""
        try:
            # Try to create user first
            response = requests.post(f"{API_BASE}/auth/register", json={
                "email": "demo@test.com",
                "password": "password123",
                "username": "DemoUser"
            })
            
            if response.status_code == 200:
                data = response.json()
                self.user_token = data.get("token")
                self.log_test("Test User Creation", True, "Test user created successfully")
                return True
            else:
                # User might already exist, try to login
                login_response = requests.post(f"{API_BASE}/auth/login", json={
                    "email": "demo@test.com",
                    "password": "password123"
                })
                if login_response.status_code == 200:
                    data = login_response.json()
                    self.user_token = data.get("token")
                    self.log_test("Test User Login", True, "Test user logged in successfully")
                    return True
                else:
                    self.log_test("Test User Creation/Login", False, f"Status: {response.status_code}")
                    return False
        except Exception as e:
            self.log_test("Test User Creation", False, f"Exception: {str(e)}")
            return False
    
    def test_payments_config(self):
        """Test 1: GET /api/payments/config - Get Stripe configuration"""
        try:
            response = requests.get(f"{API_BASE}/payments/config")
            
            if response.status_code == 200:
                data = response.json()
                
                # Check required fields
                required_fields = ["publishable_key", "supported_currencies"]
                missing_fields = [field for field in required_fields if field not in data]
                
                if missing_fields:
                    self.log_test("Payments Config Structure", False, f"Missing fields: {missing_fields}")
                    return False
                
                # Check supported currencies
                expected_currencies = ["EUR", "USD", "XAF"]
                supported_currencies = data.get("supported_currencies", [])
                
                if all(currency in supported_currencies for currency in expected_currencies):
                    self.log_test("Payments Config", True, f"Publishable key present, supports {len(supported_currencies)} currencies: {supported_currencies}")
                    return True
                else:
                    missing_currencies = [c for c in expected_currencies if c not in supported_currencies]
                    self.log_test("Payments Config", False, f"Missing currencies: {missing_currencies}")
                    return False
            else:
                self.log_test("Payments Config", False, f"Status: {response.status_code}")
                return False
        except Exception as e:
            self.log_test("Payments Config", False, f"Exception: {str(e)}")
            return False
    
    def test_subscription_plans(self):
        """Test 2: GET /api/subscriptions/plans - Get available subscription plans"""
        try:
            response = requests.get(f"{API_BASE}/subscriptions/plans")
            
            if response.status_code == 200:
                data = response.json()
                
                if isinstance(data, list) and len(data) > 0:
                    # Check first plan structure
                    plan = data[0]
                    required_fields = ["id", "name", "duration_days", "prices"]
                    missing_fields = [field for field in required_fields if field not in plan]
                    
                    if missing_fields:
                        self.log_test("Subscription Plans Structure", False, f"Missing fields: {missing_fields}")
                        return False
                    
                    # Check multi-currency prices
                    prices = plan.get("prices", {})
                    expected_currencies = ["EUR", "USD", "XAF"]
                    
                    if all(currency in prices for currency in expected_currencies):
                        self.log_test("Subscription Plans", True, f"Found {len(data)} plans with multi-currency support")
                        
                        # Store plan ID for later tests
                        self.plan_id = plan.get("id")
                        return True
                    else:
                        missing_currencies = [c for c in expected_currencies if c not in prices]
                        self.log_test("Subscription Plans", False, f"Missing currencies in prices: {missing_currencies}")
                        return False
                else:
                    self.log_test("Subscription Plans", False, "No plans found or invalid response format")
                    return False
            else:
                self.log_test("Subscription Plans", False, f"Status: {response.status_code}")
                return False
        except Exception as e:
            self.log_test("Subscription Plans", False, f"Exception: {str(e)}")
            return False
    
    def test_create_payment_intent(self):
        """Test 4: POST /api/payments/create-intent - Create a payment intent"""
        if not self.user_token:
            self.log_test("Create Payment Intent Setup", False, "No user token available")
            return False
        
        headers = {"Authorization": f"Bearer {self.user_token}"}
        
        try:
            # Test with EUR currency
            payment_data = {
                "plan_id": self.plan_id,
                "currency": "EUR"
            }
            
            response = requests.post(f"{API_BASE}/payments/create-intent", 
                                   json=payment_data, headers=headers)
            
            if response.status_code == 200:
                data = response.json()
                
                # Check required fields in response
                required_fields = ["client_secret", "payment_intent_id", "amount", "currency", "status"]
                missing_fields = [field for field in required_fields if field not in data]
                
                if missing_fields:
                    self.log_test("Payment Intent Response Structure", False, f"Missing fields: {missing_fields}")
                    return False
                
                # Verify currency and status
                if data.get("currency") == "EUR" and data.get("status") == "pending":
                    self.payment_intent_id = data.get("payment_intent_id")
                    self.log_test("Create Payment Intent", True, f"Payment intent created: {data.get('payment_intent_id')}, Amount: {data.get('amount')} {data.get('currency')}")
                    return True
                else:
                    self.log_test("Create Payment Intent", False, f"Unexpected currency or status: {data.get('currency')}, {data.get('status')}")
                    return False
            else:
                self.log_test("Create Payment Intent", False, f"Status: {response.status_code}, Response: {response.text}")
                return False
        except Exception as e:
            self.log_test("Create Payment Intent", False, f"Exception: {str(e)}")
            return False
    
    def test_payment_intent_idempotency(self):
        """Test idempotency of payment intent creation"""
        if not self.user_token:
            self.log_test("Payment Intent Idempotency Setup", False, "No user token available")
            return False
        
        headers = {
            "Authorization": f"Bearer {self.user_token}",
            "Idempotency-Key": "test-idempotency-key-123"
        }
        
        try:
            payment_data = {
                "plan_id": self.plan_id,
                "currency": "USD"
            }
            
            # First request
            response1 = requests.post(f"{API_BASE}/payments/create-intent", 
                                    json=payment_data, headers=headers)
            
            # Second request with same idempotency key
            response2 = requests.post(f"{API_BASE}/payments/create-intent", 
                                    json=payment_data, headers=headers)
            
            if response1.status_code == 200 and response2.status_code == 200:
                data1 = response1.json()
                data2 = response2.json()
                
                # Should return the same payment intent
                if data1.get("payment_intent_id") == data2.get("payment_intent_id"):
                    self.log_test("Payment Intent Idempotency", True, "Idempotency working correctly")
                    return True
                else:
                    self.log_test("Payment Intent Idempotency", False, "Different payment intents returned for same idempotency key")
                    return False
            else:
                self.log_test("Payment Intent Idempotency", False, f"Status: {response1.status_code}, {response2.status_code}")
                return False
        except Exception as e:
            self.log_test("Payment Intent Idempotency", False, f"Exception: {str(e)}")
            return False
    
    def test_admin_subscription_plans(self):
        """Test 5: GET /api/admin/subscription-plans - Admin: Get all subscription plans"""
        if not self.admin_token:
            self.log_test("Admin Subscription Plans Setup", False, "No admin token available")
            return False
        
        headers = {"Authorization": f"Bearer {self.admin_token}"}
        
        try:
            response = requests.get(f"{API_BASE}/admin/subscription-plans", headers=headers)
            
            if response.status_code == 200:
                data = response.json()
                
                if isinstance(data, list) and len(data) > 0:
                    # Check if includes inactive plans (admin should see all)
                    plan = data[0]
                    required_fields = ["id", "name", "duration_days", "prices", "active"]
                    missing_fields = [field for field in required_fields if field not in plan]
                    
                    if missing_fields:
                        self.log_test("Admin Subscription Plans Structure", False, f"Missing fields: {missing_fields}")
                        return False
                    
                    self.log_test("Admin Subscription Plans", True, f"Admin can access {len(data)} plans (including inactive)")
                    return True
                else:
                    self.log_test("Admin Subscription Plans", False, "No plans found or invalid response format")
                    return False
            else:
                self.log_test("Admin Subscription Plans", False, f"Status: {response.status_code}")
                return False
        except Exception as e:
            self.log_test("Admin Subscription Plans", False, f"Exception: {str(e)}")
            return False
    
    def test_admin_update_subscription_plan(self):
        """Test 6: PUT /api/admin/subscription-plans/{plan_id} - Admin: Update a plan's prices"""
        if not self.admin_token:
            self.log_test("Admin Update Plan Setup", False, "No admin token available")
            return False
        
        headers = {"Authorization": f"Bearer {self.admin_token}"}
        
        try:
            # Update plan prices
            update_data = {
                "prices": {
                    "EUR": 350,  # Updated price
                    "USD": 400,  # Updated price
                    "XAF": 2500  # Updated price
                }
            }
            
            response = requests.put(f"{API_BASE}/admin/subscription-plans/{self.plan_id}", 
                                  json=update_data, headers=headers)
            
            if response.status_code == 200:
                data = response.json()
                
                # Verify prices were updated
                updated_prices = data.get("prices", {})
                if (updated_prices.get("EUR") == 350 and 
                    updated_prices.get("USD") == 400 and 
                    updated_prices.get("XAF") == 2500):
                    self.log_test("Admin Update Subscription Plan", True, "Plan prices updated successfully")
                    return True
                else:
                    self.log_test("Admin Update Subscription Plan", False, f"Prices not updated correctly: {updated_prices}")
                    return False
            else:
                self.log_test("Admin Update Subscription Plan", False, f"Status: {response.status_code}, Response: {response.text}")
                return False
        except Exception as e:
            self.log_test("Admin Update Subscription Plan", False, f"Exception: {str(e)}")
            return False
    
    def test_admin_payments_list(self):
        """Test 7: GET /api/admin/payments - Admin: List all payments"""
        if not self.admin_token:
            self.log_test("Admin Payments List Setup", False, "No admin token available")
            return False
        
        headers = {"Authorization": f"Bearer {self.admin_token}"}
        
        try:
            response = requests.get(f"{API_BASE}/admin/payments", headers=headers)
            
            if response.status_code == 200:
                data = response.json()
                
                # Check response structure
                if "total" in data and "payments" in data:
                    payments = data.get("payments", [])
                    total = data.get("total", 0)
                    
                    self.log_test("Admin Payments List", True, f"Admin can access payments list: {total} total payments, {len(payments)} in current page")
                    
                    # If there are payments, check structure
                    if payments:
                        payment = payments[0]
                        required_fields = ["id", "user_email", "plan_name", "amount", "currency", "status"]
                        missing_fields = [field for field in required_fields if field not in payment]
                        
                        if missing_fields:
                            self.log_test("Admin Payments Structure", False, f"Missing fields: {missing_fields}")
                            return False
                        else:
                            self.log_test("Admin Payments Structure", True, "Payment records have correct structure")
                    
                    return True
                else:
                    self.log_test("Admin Payments List", False, "Invalid response structure")
                    return False
            else:
                self.log_test("Admin Payments List", False, f"Status: {response.status_code}")
                return False
        except Exception as e:
            self.log_test("Admin Payments List", False, f"Exception: {str(e)}")
            return False
    
    def test_unauthorized_access(self):
        """Test unauthorized access to admin endpoints"""
        try:
            # Test admin endpoints without token
            admin_endpoints = [
                "/admin/subscription-plans",
                "/admin/payments"
            ]
            
            all_blocked = True
            for endpoint in admin_endpoints:
                response = requests.get(f"{API_BASE}{endpoint}")
                if response.status_code not in [401, 403]:
                    all_blocked = False
                    self.log_test(f"Unauthorized Access {endpoint}", False, f"Expected 401/403, got {response.status_code}")
                    break
            
            if all_blocked:
                self.log_test("Unauthorized Access Protection", True, "Admin endpoints properly protected")
                return True
            else:
                return False
        except Exception as e:
            self.log_test("Unauthorized Access Protection", False, f"Exception: {str(e)}")
            return False
    
    def run_all_tests(self):
        """Run all Stripe payment system tests"""
        print("=" * 60)
        print("ToomToon Backend Testing - Stripe Payment System")
        print("=" * 60)
        
        # Setup
        if not self.admin_login():
            print("❌ Cannot proceed without admin authentication")
            return False
        
        if not self.create_test_user():
            print("⚠️  Warning: Could not create test user, some tests may be limited")
        
        # Test 1: Payments Config
        print("\n--- Test 1: Stripe Configuration ---")
        self.test_payments_config()
        
        # Test 2: Subscription Plans
        print("\n--- Test 2: Subscription Plans API ---")
        self.test_subscription_plans()
        
        # Test 3: User Login (already done in setup)
        print("\n--- Test 3: User Authentication ---")
        if self.user_token:
            self.log_test("User Login for Payment Flow", True, "User authenticated successfully")
        else:
            self.log_test("User Login for Payment Flow", False, "User authentication failed")
        
        # Test 4: Create Payment Intent
        print("\n--- Test 4: Create Payment Intent ---")
        self.test_create_payment_intent()
        
        # Test 4b: Payment Intent Idempotency
        print("\n--- Test 4b: Payment Intent Idempotency ---")
        self.test_payment_intent_idempotency()
        
        # Test 5: Admin Subscription Plans
        print("\n--- Test 5: Admin Subscription Plans ---")
        self.test_admin_subscription_plans()
        
        # Test 6: Admin Update Plan
        print("\n--- Test 6: Admin Update Subscription Plan ---")
        self.test_admin_update_subscription_plan()
        
        # Test 7: Admin Payments List
        print("\n--- Test 7: Admin Payments List ---")
        self.test_admin_payments_list()
        
        # Test 8: Security - Unauthorized Access
        print("\n--- Test 8: Security - Unauthorized Access ---")
        self.test_unauthorized_access()
        
        # Summary
        print("\n" + "=" * 60)
        print("TEST SUMMARY")
        print("=" * 60)
        
        passed = sum(1 for result in self.test_results if result["success"])
        total = len(self.test_results)
        
        for result in self.test_results:
            status = "✅ PASS" if result["success"] else "❌ FAIL"
            print(f"{status} - {result['test']}")
        
        print(f"\nResults: {passed}/{total} tests passed ({passed/total*100:.1f}%)")
        
        if passed == total:
            print("🎉 All Stripe Payment System features are working correctly!")
            return True
        else:
            print("⚠️  Some Stripe Payment System features need attention")
            return False

def main():
    """Main test execution"""
    tester = StripePaymentTester()
    success = tester.run_all_tests()
    
    # Exit with appropriate code
    sys.exit(0 if success else 1)

if __name__ == "__main__":
    main()