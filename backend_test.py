#!/usr/bin/env python3
"""
ToomToon Backend API Testing - Genres CRUD API
Testing the new Genres CRUD API endpoints
"""

import requests
import json
import sys
from typing import Dict, Any

# Configuration
BASE_URL = "https://african-webtoons.preview.emergentagent.com/api"
ADMIN_EMAIL = "admin@toomtoon.com"
ADMIN_PASSWORD = "admin123"

class ToomToonTester:
    def __init__(self):
        self.base_url = BASE_URL
        self.admin_token = None
        self.test_genre_id = None
        self.session = requests.Session()
        
    def log(self, message: str, level: str = "INFO"):
        """Log test messages"""
        print(f"[{level}] {message}")
        
    def admin_login(self) -> bool:
        """Login as admin and get token"""
        try:
            response = self.session.post(
                f"{self.base_url}/auth/login",
                json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}
            )
            
            if response.status_code == 200:
                data = response.json()
                self.admin_token = data.get("token")
                self.log(f"✅ Admin login successful")
                return True
            else:
                self.log(f"❌ Admin login failed: {response.status_code} - {response.text}", "ERROR")
                return False
                
        except Exception as e:
            self.log(f"❌ Admin login error: {str(e)}", "ERROR")
            return False
    
    def get_auth_headers(self) -> Dict[str, str]:
        """Get authorization headers"""
        if not self.admin_token:
            return {}
        return {"Authorization": f"Bearer {self.admin_token}"}
    
    def test_get_all_genres(self) -> bool:
        """Test GET /api/genres - Get all genres with webtoon count"""
        try:
            self.log("Testing GET /api/genres...")
            response = self.session.get(f"{self.base_url}/genres")
            
            if response.status_code == 200:
                genres = response.json()
                self.log(f"✅ GET /api/genres successful - Found {len(genres)} genres")
                
                # Verify structure
                if genres and isinstance(genres, list):
                    first_genre = genres[0]
                    required_fields = ["id", "name", "webtoon_count"]
                    
                    for field in required_fields:
                        if field not in first_genre:
                            self.log(f"❌ Missing field '{field}' in genre response", "ERROR")
                            return False
                    
                    self.log(f"✅ Genre structure verified - Sample: {first_genre['name']} ({first_genre['webtoon_count']} webtoons)")
                    return True
                else:
                    self.log("✅ GET /api/genres successful - No genres found (empty list)")
                    return True
            else:
                self.log(f"❌ GET /api/genres failed: {response.status_code} - {response.text}", "ERROR")
                return False
                
        except Exception as e:
            self.log(f"❌ GET /api/genres error: {str(e)}", "ERROR")
            return False
    
    def test_create_genre(self) -> bool:
        """Test POST /api/admin/genres - Create a new genre"""
        try:
            self.log("Testing POST /api/admin/genres...")
            
            genre_data = {"name": "Test Genre"}
            response = self.session.post(
                f"{self.base_url}/admin/genres",
                json=genre_data,
                headers=self.get_auth_headers()
            )
            
            if response.status_code == 200:
                created_genre = response.json()
                self.test_genre_id = created_genre.get("id")
                self.log(f"✅ POST /api/admin/genres successful - Created genre: {created_genre['name']} (ID: {self.test_genre_id})")
                
                # Verify structure
                required_fields = ["id", "name", "webtoon_count", "created_at"]
                for field in required_fields:
                    if field not in created_genre:
                        self.log(f"❌ Missing field '{field}' in create response", "ERROR")
                        return False
                
                return True
            else:
                self.log(f"❌ POST /api/admin/genres failed: {response.status_code} - {response.text}", "ERROR")
                return False
                
        except Exception as e:
            self.log(f"❌ POST /api/admin/genres error: {str(e)}", "ERROR")
            return False
    
    def test_update_genre(self) -> bool:
        """Test PUT /api/admin/genres/{id} - Update a genre"""
        if not self.test_genre_id:
            self.log("❌ Cannot test update - no test genre ID available", "ERROR")
            return False
            
        try:
            self.log("Testing PUT /api/admin/genres/{id}...")
            
            update_data = {"name": "Test Genre Updated"}
            response = self.session.put(
                f"{self.base_url}/admin/genres/{self.test_genre_id}",
                json=update_data,
                headers=self.get_auth_headers()
            )
            
            if response.status_code == 200:
                updated_genre = response.json()
                self.log(f"✅ PUT /api/admin/genres/{self.test_genre_id} successful - Updated to: {updated_genre['name']}")
                
                # Verify the name was updated
                if updated_genre.get("name") == "Test Genre Updated":
                    return True
                else:
                    self.log(f"❌ Genre name not updated correctly: expected 'Test Genre Updated', got '{updated_genre.get('name')}'", "ERROR")
                    return False
            else:
                self.log(f"❌ PUT /api/admin/genres/{self.test_genre_id} failed: {response.status_code} - {response.text}", "ERROR")
                return False
                
        except Exception as e:
            self.log(f"❌ PUT /api/admin/genres/{self.test_genre_id} error: {str(e)}", "ERROR")
            return False
    
    def test_delete_genre_with_webtoons(self) -> bool:
        """Test DELETE /api/admin/genres/{id} - Try to delete a genre that has webtoons (should fail)"""
        try:
            self.log("Testing DELETE /api/admin/genres/{id} - genre with webtoons...")
            
            # First, get all genres to find one with webtoons
            response = self.session.get(f"{self.base_url}/genres")
            if response.status_code != 200:
                self.log("❌ Cannot get genres for delete test", "ERROR")
                return False
                
            genres = response.json()
            genre_with_webtoons = None
            
            for genre in genres:
                if genre.get("webtoon_count", 0) > 0:
                    genre_with_webtoons = genre
                    break
            
            if not genre_with_webtoons:
                self.log("⚠️ No genres with webtoons found - skipping delete protection test", "WARNING")
                return True
            
            # Try to delete the genre with webtoons
            response = self.session.delete(
                f"{self.base_url}/admin/genres/{genre_with_webtoons['id']}",
                headers=self.get_auth_headers()
            )
            
            if response.status_code == 400:
                self.log(f"✅ DELETE protection working - Cannot delete genre '{genre_with_webtoons['name']}' with {genre_with_webtoons['webtoon_count']} webtoons")
                return True
            else:
                self.log(f"❌ DELETE protection failed: expected 400, got {response.status_code} - {response.text}", "ERROR")
                return False
                
        except Exception as e:
            self.log(f"❌ DELETE protection test error: {str(e)}", "ERROR")
            return False
    
    def test_delete_test_genre(self) -> bool:
        """Test DELETE /api/admin/genres/{id} - Delete the test genre (should succeed)"""
        if not self.test_genre_id:
            self.log("❌ Cannot test delete - no test genre ID available", "ERROR")
            return False
            
        try:
            self.log("Testing DELETE /api/admin/genres/{id} - test genre...")
            
            response = self.session.delete(
                f"{self.base_url}/admin/genres/{self.test_genre_id}",
                headers=self.get_auth_headers()
            )
            
            if response.status_code == 200:
                result = response.json()
                if result.get("success"):
                    self.log(f"✅ DELETE /api/admin/genres/{self.test_genre_id} successful - Test genre deleted")
                    return True
                else:
                    self.log(f"❌ DELETE response invalid: {result}", "ERROR")
                    return False
            else:
                self.log(f"❌ DELETE /api/admin/genres/{self.test_genre_id} failed: {response.status_code} - {response.text}", "ERROR")
                return False
                
        except Exception as e:
            self.log(f"❌ DELETE /api/admin/genres/{self.test_genre_id} error: {str(e)}", "ERROR")
            return False
    
    def test_auth_protection(self) -> bool:
        """Test that admin endpoints require authentication"""
        try:
            self.log("Testing authentication protection...")
            
            # Test POST without auth
            response = self.session.post(
                f"{self.base_url}/admin/genres",
                json={"name": "Unauthorized Test"}
            )
            
            if response.status_code in [401, 403]:
                self.log("✅ POST /api/admin/genres properly protected (401/403 without auth)")
                return True
            else:
                self.log(f"❌ POST /api/admin/genres not protected: {response.status_code}", "ERROR")
                return False
                
        except Exception as e:
            self.log(f"❌ Auth protection test error: {str(e)}", "ERROR")
            return False
    
    def run_all_tests(self) -> bool:
        """Run all genre API tests"""
        self.log("=" * 60)
        self.log("STARTING GENRES CRUD API TESTING")
        self.log("=" * 60)
        
        tests = [
            ("Admin Login", self.admin_login),
            ("GET All Genres", self.test_get_all_genres),
            ("Auth Protection", self.test_auth_protection),
            ("CREATE Genre", self.test_create_genre),
            ("UPDATE Genre", self.test_update_genre),
            ("DELETE Genre with Webtoons (Protection)", self.test_delete_genre_with_webtoons),
            ("DELETE Test Genre", self.test_delete_test_genre),
        ]
        
        passed = 0
        total = len(tests)
        
        for test_name, test_func in tests:
            self.log(f"\n--- {test_name} ---")
            try:
                if test_func():
                    passed += 1
                    self.log(f"✅ {test_name} PASSED")
                else:
                    self.log(f"❌ {test_name} FAILED")
            except Exception as e:
                self.log(f"❌ {test_name} ERROR: {str(e)}")
        
        self.log("\n" + "=" * 60)
        self.log(f"GENRES CRUD API TESTING COMPLETE: {passed}/{total} tests passed")
        self.log("=" * 60)
        
        return passed == total

if __name__ == "__main__":
    tester = ToomToonTester()
    success = tester.run_all_tests()
    sys.exit(0 if success else 1)