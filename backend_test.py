#!/usr/bin/env python3
"""
ToomToon Backend Testing - Phase 3 Features
Testing the new Phase 3 features:
1. Featured Webtoons API (GET /api/webtoons/featured)
2. Webtoon CRUD with is_featured field (PUT /api/admin/webtoons/{id})
3. Episode access control for ongoing webtoons (GET /api/episodes/{id})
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

class ToomToonTester:
    def __init__(self):
        self.admin_token = None
        self.user_token = None
        self.test_results = []
        self.webtoon_id = None
        self.episode_id = None
        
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
        """Create a test user for subscription testing"""
        try:
            response = requests.post(f"{API_BASE}/auth/register", json={
                "email": "testuser@toomtoon.com",
                "password": "testpass123",
                "username": "TestUser"
            })
            
            if response.status_code == 200:
                data = response.json()
                self.user_token = data.get("token")
                self.log_test("Test User Creation", True, "Test user created successfully")
                return True
            else:
                # User might already exist, try to login
                login_response = requests.post(f"{API_BASE}/auth/login", json={
                    "email": "testuser@toomtoon.com",
                    "password": "testpass123"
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
    
    def test_featured_webtoons_api(self):
        """Test 1: Featured Webtoons API (GET /api/webtoons/featured)"""
        try:
            response = requests.get(f"{API_BASE}/webtoons/featured")
            
            if response.status_code == 200:
                data = response.json()
                if isinstance(data, list):
                    self.log_test("Featured Webtoons API", True, f"Found {len(data)} featured webtoons")
                    
                    # Check if any webtoons have is_featured=true
                    featured_count = sum(1 for w in data if w.get("is_featured", False))
                    if featured_count > 0:
                        self.log_test("Featured Webtoons Logic", True, f"{featured_count} webtoons marked as featured")
                    else:
                        self.log_test("Featured Webtoons Fallback", True, "No featured webtoons, showing top by views")
                    
                    # Store first webtoon ID for later tests
                    if data:
                        self.webtoon_id = data[0].get("id")
                    
                    return True
                else:
                    self.log_test("Featured Webtoons API", False, "Response is not a list")
                    return False
            else:
                self.log_test("Featured Webtoons API", False, f"Status: {response.status_code}")
                return False
        except Exception as e:
            self.log_test("Featured Webtoons API", False, f"Exception: {str(e)}")
            return False
    
    def test_webtoon_crud_with_featured_field(self):
        """Test 2: Webtoon CRUD with is_featured field"""
        if not self.admin_token or not self.webtoon_id:
            self.log_test("Webtoon CRUD Setup", False, "Missing admin token or webtoon ID")
            return False
        
        headers = {"Authorization": f"Bearer {self.admin_token}"}
        
        try:
            # First, get current webtoon data
            response = requests.get(f"{API_BASE}/webtoons/{self.webtoon_id}")
            if response.status_code != 200:
                self.log_test("Get Webtoon for Update", False, f"Status: {response.status_code}")
                return False
            
            current_data = response.json()
            
            # Test PUT /api/admin/webtoons/{id} - Update to set is_featured=true
            update_data = {
                "is_featured": True
            }
            
            response = requests.put(f"{API_BASE}/admin/webtoons/{self.webtoon_id}", 
                                  json=update_data, headers=headers)
            
            if response.status_code == 200:
                updated_webtoon = response.json()
                if updated_webtoon.get("is_featured") == True:
                    self.log_test("Update Webtoon is_featured", True, "Successfully set is_featured=true")
                else:
                    self.log_test("Update Webtoon is_featured", False, "is_featured field not updated correctly")
                    return False
            else:
                self.log_test("Update Webtoon is_featured", False, f"Status: {response.status_code}, Response: {response.text}")
                return False
            
            # Test GET /api/webtoons - Verify is_featured field is returned
            response = requests.get(f"{API_BASE}/webtoons")
            if response.status_code == 200:
                webtoons = response.json()
                updated_webtoon = next((w for w in webtoons if w.get("id") == self.webtoon_id), None)
                
                if updated_webtoon and updated_webtoon.get("is_featured") == True:
                    self.log_test("Verify is_featured in GET /webtoons", True, "is_featured field correctly returned")
                else:
                    self.log_test("Verify is_featured in GET /webtoons", False, "is_featured field not found or incorrect")
                    return False
            else:
                self.log_test("Verify is_featured in GET /webtoons", False, f"Status: {response.status_code}")
                return False
            
            return True
            
        except Exception as e:
            self.log_test("Webtoon CRUD with is_featured", False, f"Exception: {str(e)}")
            return False
    
    def test_featured_webtoons_after_update(self):
        """Test 3: Verify updated webtoon appears in featured list"""
        try:
            response = requests.get(f"{API_BASE}/webtoons/featured")
            
            if response.status_code == 200:
                featured_webtoons = response.json()
                updated_webtoon = next((w for w in featured_webtoons if w.get("id") == self.webtoon_id), None)
                
                if updated_webtoon and updated_webtoon.get("is_featured") == True:
                    self.log_test("Updated Webtoon in Featured List", True, "Updated webtoon appears in featured list")
                    return True
                else:
                    self.log_test("Updated Webtoon in Featured List", False, "Updated webtoon not found in featured list")
                    return False
            else:
                self.log_test("Featured List After Update", False, f"Status: {response.status_code}")
                return False
        except Exception as e:
            self.log_test("Featured List After Update", False, f"Exception: {str(e)}")
            return False
    
    def get_test_episode_ids(self):
        """Get episode IDs for testing access control"""
        if not self.webtoon_id:
            return False
        
        try:
            response = requests.get(f"{API_BASE}/webtoons/{self.webtoon_id}/episodes")
            if response.status_code == 200:
                episodes = response.json()
                if episodes:
                    # Find a free episode and a non-free episode
                    free_episode = next((ep for ep in episodes if ep.get("is_free", False)), None)
                    non_free_episode = next((ep for ep in episodes if not ep.get("is_free", False)), None)
                    
                    self.free_episode_id = free_episode.get("id") if free_episode else None
                    self.non_free_episode_id = non_free_episode.get("id") if non_free_episode else None
                    
                    self.log_test("Get Test Episodes", True, f"Found {len(episodes)} episodes")
                    return True
                else:
                    self.log_test("Get Test Episodes", False, "No episodes found")
                    return False
            else:
                self.log_test("Get Test Episodes", False, f"Status: {response.status_code}")
                return False
        except Exception as e:
            self.log_test("Get Test Episodes", False, f"Exception: {str(e)}")
            return False
    
    def test_episode_access_control(self):
        """Test 4 & 5: Episode access control for ongoing webtoons"""
        if not self.get_test_episode_ids():
            return False
        
        # Test 4: Access free episode without auth (should work)
        if self.free_episode_id:
            try:
                response = requests.get(f"{API_BASE}/episodes/{self.free_episode_id}")
                
                if response.status_code == 200:
                    episode_data = response.json()
                    if episode_data.get("is_free", False):
                        self.log_test("Access Free Episode Without Auth", True, "Free episode accessible without authentication")
                    else:
                        self.log_test("Access Free Episode Without Auth", False, "Episode is not marked as free")
                else:
                    self.log_test("Access Free Episode Without Auth", False, f"Status: {response.status_code}")
            except Exception as e:
                self.log_test("Access Free Episode Without Auth", False, f"Exception: {str(e)}")
        else:
            self.log_test("Access Free Episode Without Auth", False, "No free episode found for testing")
        
        # Test 5: Access non-free episode without auth (should fail with 401)
        if self.non_free_episode_id:
            try:
                response = requests.get(f"{API_BASE}/episodes/{self.non_free_episode_id}")
                
                if response.status_code == 401:
                    self.log_test("Access Non-Free Episode Without Auth", True, "Non-free episode correctly blocked (401)")
                elif response.status_code == 403:
                    self.log_test("Access Non-Free Episode Without Auth", True, "Non-free episode correctly blocked (403)")
                else:
                    self.log_test("Access Non-Free Episode Without Auth", False, f"Expected 401/403, got {response.status_code}")
            except Exception as e:
                self.log_test("Access Non-Free Episode Without Auth", False, f"Exception: {str(e)}")
        else:
            self.log_test("Access Non-Free Episode Without Auth", False, "No non-free episode found for testing")
        
        # Test with authenticated user but no subscription
        if self.non_free_episode_id and self.user_token:
            try:
                headers = {"Authorization": f"Bearer {self.user_token}"}
                response = requests.get(f"{API_BASE}/episodes/{self.non_free_episode_id}", headers=headers)
                
                if response.status_code == 403:
                    self.log_test("Access Non-Free Episode With Auth No Subscription", True, "Non-free episode correctly blocked for non-subscriber (403)")
                else:
                    self.log_test("Access Non-Free Episode With Auth No Subscription", False, f"Expected 403, got {response.status_code}")
            except Exception as e:
                self.log_test("Access Non-Free Episode With Auth No Subscription", False, f"Exception: {str(e)}")
    
    def run_all_tests(self):
        """Run all Phase 3 feature tests"""
        print("=" * 60)
        print("ToomToon Backend Testing - Phase 3 Features")
        print("=" * 60)
        
        # Setup
        if not self.admin_login():
            print("❌ Cannot proceed without admin authentication")
            return False
        
        if not self.create_test_user():
            print("⚠️  Warning: Could not create test user, some tests may be limited")
        
        # Test 1: Featured Webtoons API
        print("\n--- Test 1: Featured Webtoons API ---")
        self.test_featured_webtoons_api()
        
        # Test 2: Webtoon CRUD with is_featured field
        print("\n--- Test 2: Webtoon CRUD with is_featured field ---")
        self.test_webtoon_crud_with_featured_field()
        
        # Test 3: Verify updated webtoon appears in featured list
        print("\n--- Test 3: Verify updated webtoon in featured list ---")
        self.test_featured_webtoons_after_update()
        
        # Test 4 & 5: Episode access control
        print("\n--- Test 4 & 5: Episode access control ---")
        self.test_episode_access_control()
        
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
            print("🎉 All Phase 3 features are working correctly!")
            return True
        else:
            print("⚠️  Some Phase 3 features need attention")
            return False

def main():
    """Main test execution"""
    tester = ToomToonTester()
    success = tester.run_all_tests()
    
    # Exit with appropriate code
    sys.exit(0 if success else 1)

if __name__ == "__main__":
    main()