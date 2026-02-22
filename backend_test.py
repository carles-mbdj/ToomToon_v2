#!/usr/bin/env python3
"""
ToomToon Backend API Testing Suite
Tests all backend endpoints for the webtoon reading platform
"""

import requests
import json
import time
import sys
from typing import Dict, List, Optional

# Base URL from frontend environment
BASE_URL = "https://african-webtoons.preview.emergentagent.com/api"

class ToomToonAPITester:
    def __init__(self):
        self.base_url = BASE_URL
        self.auth_token = None
        self.test_user_data = {
            "email": "test.manga.reader@example.com",
            "password": "SecurePassword123!",
            "username": "MangaLover2024"
        }
        self.test_results = []
        self.created_webtoon_id = None
        self.created_episode_id = None
        self.session = requests.Session()
        
    def log_test(self, test_name: str, success: bool, details: str = "", response_data=None):
        """Log test results"""
        status = "✅ PASS" if success else "❌ FAIL"
        result = {
            "test": test_name,
            "status": status,
            "details": details,
            "response": response_data
        }
        self.test_results.append(result)
        print(f"{status}: {test_name}")
        if details:
            print(f"    {details}")
        if not success and response_data:
            print(f"    Response: {json.dumps(response_data, indent=2)}")
        print()

    def test_health_check(self):
        """Test API health endpoint"""
        print("🔍 Testing Health Check...")
        try:
            response = self.session.get(f"{self.base_url}/health", timeout=10)
            success = response.status_code == 200
            data = response.json() if success else response.text
            self.log_test(
                "Health Check", 
                success, 
                f"Status Code: {response.status_code}",
                data
            )
            return success
        except Exception as e:
            self.log_test("Health Check", False, f"Exception: {str(e)}")
            return False

    def test_seed_database(self):
        """Seed the database with demo data"""
        print("🌱 Seeding Database...")
        try:
            response = self.session.post(f"{self.base_url}/seed", timeout=15)
            success = response.status_code == 200
            data = response.json() if success else response.text
            self.log_test(
                "Database Seeding", 
                success, 
                f"Status Code: {response.status_code}",
                data
            )
            return success
        except Exception as e:
            self.log_test("Database Seeding", False, f"Exception: {str(e)}")
            return False

    def test_user_registration(self):
        """Test user registration"""
        print("📝 Testing User Registration...")
        try:
            response = self.session.post(
                f"{self.base_url}/auth/register",
                json=self.test_user_data,
                timeout=10
            )
            success = response.status_code == 200
            data = response.json() if success else response.text
            
            if success and isinstance(data, dict) and 'token' in data:
                self.auth_token = data['token']
                self.session.headers.update({'Authorization': f'Bearer {self.auth_token}'})
                
            self.log_test(
                "User Registration", 
                success, 
                f"Status Code: {response.status_code}",
                data
            )
            return success
        except Exception as e:
            self.log_test("User Registration", False, f"Exception: {str(e)}")
            return False

    def test_user_login(self):
        """Test user login"""
        print("🔐 Testing User Login...")
        try:
            login_data = {
                "email": self.test_user_data["email"],
                "password": self.test_user_data["password"]
            }
            response = self.session.post(
                f"{self.base_url}/auth/login",
                json=login_data,
                timeout=10
            )
            success = response.status_code == 200
            data = response.json() if success else response.text
            
            if success and isinstance(data, dict) and 'token' in data:
                self.auth_token = data['token']
                self.session.headers.update({'Authorization': f'Bearer {self.auth_token}'})
                
            self.log_test(
                "User Login", 
                success, 
                f"Status Code: {response.status_code}",
                data
            )
            return success
        except Exception as e:
            self.log_test("User Login", False, f"Exception: {str(e)}")
            return False

    def test_get_current_user(self):
        """Test getting current user info"""
        print("👤 Testing Get Current User...")
        try:
            response = self.session.get(f"{self.base_url}/auth/me", timeout=10)
            success = response.status_code == 200
            data = response.json() if success else response.text
            self.log_test(
                "Get Current User", 
                success, 
                f"Status Code: {response.status_code}",
                data
            )
            return success
        except Exception as e:
            self.log_test("Get Current User", False, f"Exception: {str(e)}")
            return False

    def test_get_webtoons(self):
        """Test getting all webtoons"""
        print("📚 Testing Get All Webtoons...")
        try:
            response = self.session.get(f"{self.base_url}/webtoons", timeout=10)
            success = response.status_code == 200
            data = response.json() if success else response.text
            
            count = len(data) if success and isinstance(data, list) else 0
            self.log_test(
                "Get All Webtoons", 
                success, 
                f"Status Code: {response.status_code}, Found: {count} webtoons",
                {"count": count, "sample": data[:2] if success and data else []}
            )
            return success
        except Exception as e:
            self.log_test("Get All Webtoons", False, f"Exception: {str(e)}")
            return False

    def test_get_featured_webtoons(self):
        """Test getting featured webtoons"""
        print("⭐ Testing Get Featured Webtoons...")
        try:
            response = self.session.get(f"{self.base_url}/webtoons/featured", timeout=10)
            success = response.status_code == 200
            data = response.json() if success else response.text
            
            count = len(data) if success and isinstance(data, list) else 0
            self.log_test(
                "Get Featured Webtoons", 
                success, 
                f"Status Code: {response.status_code}, Found: {count} featured webtoons",
                {"count": count, "sample": data[:2] if success and data else []}
            )
            return success
        except Exception as e:
            self.log_test("Get Featured Webtoons", False, f"Exception: {str(e)}")
            return False

    def test_filter_webtoons_by_genre(self):
        """Test filtering webtoons by genre"""
        print("🎭 Testing Filter Webtoons by Genre...")
        try:
            response = self.session.get(f"{self.base_url}/webtoons?genre=Action", timeout=10)
            success = response.status_code == 200
            data = response.json() if success else response.text
            
            count = len(data) if success and isinstance(data, list) else 0
            self.log_test(
                "Filter Webtoons by Genre", 
                success, 
                f"Status Code: {response.status_code}, Found: {count} Action webtoons",
                {"count": count, "genre": "Action"}
            )
            return success
        except Exception as e:
            self.log_test("Filter Webtoons by Genre", False, f"Exception: {str(e)}")
            return False

    def test_search_webtoons(self):
        """Test searching webtoons"""
        print("🔍 Testing Search Webtoons...")
        try:
            response = self.session.get(f"{self.base_url}/webtoons?search=Lagos", timeout=10)
            success = response.status_code == 200
            data = response.json() if success else response.text
            
            count = len(data) if success and isinstance(data, list) else 0
            self.log_test(
                "Search Webtoons", 
                success, 
                f"Status Code: {response.status_code}, Found: {count} webtoons for 'Lagos'",
                {"count": count, "search_term": "Lagos"}
            )
            return success
        except Exception as e:
            self.log_test("Search Webtoons", False, f"Exception: {str(e)}")
            return False

    def test_get_single_webtoon(self):
        """Test getting a single webtoon"""
        print("📖 Testing Get Single Webtoon...")
        try:
            # First get a webtoon ID
            webtoons_response = self.session.get(f"{self.base_url}/webtoons", timeout=10)
            if webtoons_response.status_code != 200:
                self.log_test("Get Single Webtoon", False, "Could not get webtoons list first")
                return False
                
            webtoons = webtoons_response.json()
            if not webtoons:
                self.log_test("Get Single Webtoon", False, "No webtoons found to test with")
                return False
                
            webtoon_id = webtoons[0]['id']
            response = self.session.get(f"{self.base_url}/webtoons/{webtoon_id}", timeout=10)
            success = response.status_code == 200
            data = response.json() if success else response.text
            
            self.log_test(
                "Get Single Webtoon", 
                success, 
                f"Status Code: {response.status_code}, ID: {webtoon_id}",
                {"id": webtoon_id, "title": data.get("title") if success else None}
            )
            return success
        except Exception as e:
            self.log_test("Get Single Webtoon", False, f"Exception: {str(e)}")
            return False

    def test_get_episodes_for_webtoon(self):
        """Test getting episodes for a specific webtoon"""
        print("📺 Testing Get Episodes for Webtoon...")
        try:
            # First get a webtoon ID
            webtoons_response = self.session.get(f"{self.base_url}/webtoons", timeout=10)
            if webtoons_response.status_code != 200:
                self.log_test("Get Episodes for Webtoon", False, "Could not get webtoons list first")
                return False
                
            webtoons = webtoons_response.json()
            if not webtoons:
                self.log_test("Get Episodes for Webtoon", False, "No webtoons found to test with")
                return False
                
            webtoon_id = webtoons[0]['id']
            response = self.session.get(f"{self.base_url}/webtoons/{webtoon_id}/episodes", timeout=10)
            success = response.status_code == 200
            data = response.json() if success else response.text
            
            count = len(data) if success and isinstance(data, list) else 0
            if success and count > 0:
                self.created_episode_id = data[0]['id']  # Store for later tests
                
            self.log_test(
                "Get Episodes for Webtoon", 
                success, 
                f"Status Code: {response.status_code}, Episodes: {count}",
                {"webtoon_id": webtoon_id, "episode_count": count}
            )
            return success
        except Exception as e:
            self.log_test("Get Episodes for Webtoon", False, f"Exception: {str(e)}")
            return False

    def test_get_recent_episodes(self):
        """Test getting recent episodes"""
        print("⏰ Testing Get Recent Episodes...")
        try:
            response = self.session.get(f"{self.base_url}/episodes/recent", timeout=10)
            success = response.status_code == 200
            data = response.json() if success else response.text
            
            count = len(data) if success and isinstance(data, list) else 0
            self.log_test(
                "Get Recent Episodes", 
                success, 
                f"Status Code: {response.status_code}, Recent Episodes: {count}",
                {"count": count}
            )
            return success
        except Exception as e:
            self.log_test("Get Recent Episodes", False, f"Exception: {str(e)}")
            return False

    def test_get_single_episode_free(self):
        """Test getting a single free episode"""
        print("🆓 Testing Get Single Free Episode...")
        try:
            if not self.created_episode_id:
                # Try to get an episode ID first
                episodes_response = self.session.get(f"{self.base_url}/episodes/recent", timeout=10)
                if episodes_response.status_code != 200 or not episodes_response.json():
                    self.log_test("Get Single Free Episode", False, "No episodes found to test with")
                    return False
                self.created_episode_id = episodes_response.json()[0]['id']
            
            response = self.session.get(f"{self.base_url}/episodes/{self.created_episode_id}", timeout=10)
            success = response.status_code in [200, 401, 403]  # Free episodes should work, premium may require auth
            data = response.json() if response.status_code == 200 else response.text
            
            self.log_test(
                "Get Single Free Episode", 
                success, 
                f"Status Code: {response.status_code}, Episode ID: {self.created_episode_id}",
                {"episode_id": self.created_episode_id, "accessible": response.status_code == 200}
            )
            return success
        except Exception as e:
            self.log_test("Get Single Free Episode", False, f"Exception: {str(e)}")
            return False

    def test_get_schedule(self):
        """Test getting webtoon schedule"""
        print("📅 Testing Get Schedule...")
        try:
            response = self.session.get(f"{self.base_url}/schedule", timeout=10)
            success = response.status_code == 200
            data = response.json() if success else response.text
            
            days_found = list(data.keys()) if success and isinstance(data, dict) else []
            self.log_test(
                "Get Schedule", 
                success, 
                f"Status Code: {response.status_code}, Days: {len(days_found)}",
                {"days": days_found}
            )
            return success
        except Exception as e:
            self.log_test("Get Schedule", False, f"Exception: {str(e)}")
            return False

    def test_get_subscription_plans(self):
        """Test getting subscription plans"""
        print("💳 Testing Get Subscription Plans...")
        try:
            response = self.session.get(f"{self.base_url}/subscriptions/plans", timeout=10)
            success = response.status_code == 200
            data = response.json() if success else response.text
            
            plans_count = len(data) if success and isinstance(data, dict) else 0
            self.log_test(
                "Get Subscription Plans", 
                success, 
                f"Status Code: {response.status_code}, Plans: {plans_count}",
                {"plans": list(data.keys()) if success and isinstance(data, dict) else []}
            )
            return success
        except Exception as e:
            self.log_test("Get Subscription Plans", False, f"Exception: {str(e)}")
            return False

    def test_subscribe_to_plan(self):
        """Test subscribing to a plan"""
        print("💰 Testing Subscribe to Plan...")
        try:
            if not self.auth_token:
                self.log_test("Subscribe to Plan", False, "No auth token available")
                return False
                
            subscription_data = {"plan": "1_month"}
            response = self.session.post(
                f"{self.base_url}/subscriptions/subscribe",
                json=subscription_data,
                timeout=10
            )
            success = response.status_code == 200
            data = response.json() if success else response.text
            
            self.log_test(
                "Subscribe to Plan", 
                success, 
                f"Status Code: {response.status_code}, Plan: 1_month",
                data
            )
            return success
        except Exception as e:
            self.log_test("Subscribe to Plan", False, f"Exception: {str(e)}")
            return False

    def test_premium_episode_access(self):
        """Test accessing premium episode with subscription"""
        print("🔒 Testing Premium Episode Access...")
        try:
            if not self.created_episode_id:
                self.log_test("Premium Episode Access", False, "No episode ID available for testing")
                return False
                
            response = self.session.get(f"{self.base_url}/episodes/{self.created_episode_id}", timeout=10)
            # With subscription, should be able to access premium episodes
            success = response.status_code == 200
            data = response.json() if success else response.text
            
            self.log_test(
                "Premium Episode Access", 
                success, 
                f"Status Code: {response.status_code}, With subscription",
                {"episode_id": self.created_episode_id, "has_subscription": True}
            )
            return success
        except Exception as e:
            self.log_test("Premium Episode Access", False, f"Exception: {str(e)}")
            return False

    def run_all_tests(self):
        """Run complete test suite"""
        print("🚀 Starting ToomToon API Test Suite")
        print("=" * 50)
        
        # Test sequence following the requested flow
        test_methods = [
            self.test_health_check,
            self.test_seed_database,
            self.test_user_registration,
            self.test_user_login,
            self.test_get_current_user,
            self.test_get_webtoons,
            self.test_get_featured_webtoons,
            self.test_filter_webtoons_by_genre,
            self.test_search_webtoons,
            self.test_get_single_webtoon,
            self.test_get_episodes_for_webtoon,
            self.test_get_recent_episodes,
            self.test_get_single_episode_free,
            self.test_get_schedule,
            self.test_get_subscription_plans,
            self.test_subscribe_to_plan,
            self.test_premium_episode_access,
        ]
        
        passed = 0
        failed = 0
        
        for test_method in test_methods:
            try:
                if test_method():
                    passed += 1
                else:
                    failed += 1
            except Exception as e:
                print(f"❌ FAIL: {test_method.__name__} - Unexpected error: {str(e)}")
                failed += 1
            
            # Small delay between tests
            time.sleep(0.5)
        
        print("=" * 50)
        print(f"🏁 Test Suite Complete!")
        print(f"✅ Passed: {passed}")
        print(f"❌ Failed: {failed}")
        print(f"📊 Success Rate: {passed / (passed + failed) * 100:.1f}%")
        
        return passed, failed, self.test_results

def main():
    """Main execution function"""
    print("🎯 ToomToon Backend API Tester")
    print(f"🌐 Testing API at: {BASE_URL}")
    print()
    
    tester = ToomToonAPITester()
    passed, failed, results = tester.run_all_tests()
    
    # Save detailed results
    with open('/app/test_reports/backend_test_results.json', 'w') as f:
        json.dump({
            "summary": {
                "passed": passed,
                "failed": failed,
                "success_rate": passed / (passed + failed) * 100 if (passed + failed) > 0 else 0
            },
            "detailed_results": results,
            "base_url": BASE_URL,
            "timestamp": time.strftime("%Y-%m-%d %H:%M:%S")
        }, f, indent=2)
    
    return failed == 0  # Return True if all tests passed

if __name__ == "__main__":
    success = main()
    sys.exit(0 if success else 1)