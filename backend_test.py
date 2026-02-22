#!/usr/bin/env python3
"""
ToomToon Backend API Testing Suite
Tests all implemented backend APIs with focus on new features:
- Comments API
- Articles API (Toom-Mag) 
- Password Reset API
- Image Upload API
"""

import requests
import json
import sys
import base64
from datetime import datetime

# API Configuration
BASE_URL = "https://african-webtoons.preview.emergentagent.com/api"
ADMIN_EMAIL = "admin@toomtoon.com"
ADMIN_PASSWORD = "admin123"

# Test user credentials
TEST_USER_EMAIL = "sarah.johnson@email.com"
TEST_USER_PASSWORD = "testpass123"
TEST_USER_USERNAME = "Sarah Johnson"

class ToomToonAPITester:
    def __init__(self):
        self.session = requests.Session()
        self.admin_token = None
        self.user_token = None
        self.test_results = []
        self.webtoon_id = None
        self.episode_id = None
        self.article_id = None
        self.comment_id = None
        
    def log_result(self, test_name, success, details="", error=None):
        """Log test result"""
        status = "✅ PASS" if success else "❌ FAIL"
        result = {
            "test": test_name,
            "status": status,
            "success": success,
            "details": details,
            "error": str(error) if error else None,
            "timestamp": datetime.now().isoformat()
        }
        self.test_results.append(result)
        print(f"{status} - {test_name}")
        if details:
            print(f"    Details: {details}")
        if error:
            print(f"    Error: {error}")
        print()

    def test_health_check(self):
        """Test basic API health"""
        try:
            response = self.session.get(f"{BASE_URL}/health")
            if response.status_code == 200:
                data = response.json()
                self.log_result("API Health Check", True, f"Status: {data.get('status', 'healthy')}")
                return True
            else:
                self.log_result("API Health Check", False, f"HTTP {response.status_code}")
                return False
        except Exception as e:
            self.log_result("API Health Check", False, error=e)
            return False

    def test_seed_database(self):
        """Seed database with demo data"""
        try:
            response = self.session.post(f"{BASE_URL}/seed")
            if response.status_code == 200:
                data = response.json()
                self.log_result("Database Seeding", True, f"Seeded: {data.get('webtoons_created', 0)} webtoons, {data.get('articles_created', 0)} articles")
                return True
            else:
                self.log_result("Database Seeding", False, f"HTTP {response.status_code}: {response.text}")
                return False
        except Exception as e:
            self.log_result("Database Seeding", False, error=e)
            return False

    def test_admin_login(self):
        """Test admin authentication"""
        try:
            payload = {
                "email": ADMIN_EMAIL,
                "password": ADMIN_PASSWORD
            }
            response = self.session.post(f"{BASE_URL}/admin/login", json=payload)
            if response.status_code == 200:
                data = response.json()
                self.admin_token = data.get("token")
                self.log_result("Admin Login", True, f"Admin: {data.get('username')}, Token received")
                return True
            else:
                self.log_result("Admin Login", False, f"HTTP {response.status_code}: {response.text}")
                return False
        except Exception as e:
            self.log_result("Admin Login", False, error=e)
            return False

    def test_user_registration_and_login(self):
        """Test user registration and login"""
        try:
            # Register user
            payload = {
                "email": TEST_USER_EMAIL,
                "password": TEST_USER_PASSWORD,
                "username": TEST_USER_USERNAME
            }
            response = self.session.post(f"{BASE_URL}/auth/register", json=payload)
            
            if response.status_code == 200:
                data = response.json()
                self.user_token = data.get("token")
                self.log_result("User Registration", True, f"User: {data.get('username')}, ID: {data.get('id')}")
            elif response.status_code == 400 and "déjà utilisé" in response.text:
                # User exists, try to login
                login_payload = {
                    "email": TEST_USER_EMAIL,
                    "password": TEST_USER_PASSWORD
                }
                login_response = self.session.post(f"{BASE_URL}/auth/login", json=login_payload)
                if login_response.status_code == 200:
                    data = login_response.json()
                    self.user_token = data.get("token")
                    self.log_result("User Login (Existing)", True, f"User: {data.get('username')}")
                else:
                    self.log_result("User Login", False, f"HTTP {login_response.status_code}")
                    return False
            else:
                self.log_result("User Registration", False, f"HTTP {response.status_code}: {response.text}")
                return False
                
            return True
        except Exception as e:
            self.log_result("User Registration/Login", False, error=e)
            return False

    def test_get_webtoons_and_episodes(self):
        """Get webtoons and episodes for testing"""
        try:
            # Get webtoons
            response = self.session.get(f"{BASE_URL}/webtoons")
            if response.status_code == 200:
                webtoons = response.json()
                if webtoons:
                    self.webtoon_id = webtoons[0]["id"]
                    
                    # Get episodes for first webtoon
                    episodes_response = self.session.get(f"{BASE_URL}/webtoons/{self.webtoon_id}/episodes")
                    if episodes_response.status_code == 200:
                        episodes = episodes_response.json()
                        if episodes:
                            self.episode_id = episodes[0]["id"]
                            self.log_result("Get Test Data", True, f"Webtoon ID: {self.webtoon_id}, Episode ID: {self.episode_id}")
                            return True
                        else:
                            self.log_result("Get Test Data", False, "No episodes found")
                            return False
                    else:
                        self.log_result("Get Test Data", False, f"Episodes HTTP {episodes_response.status_code}")
                        return False
                else:
                    self.log_result("Get Test Data", False, "No webtoons found")
                    return False
            else:
                self.log_result("Get Test Data", False, f"HTTP {response.status_code}")
                return False
        except Exception as e:
            self.log_result("Get Test Data", False, error=e)
            return False

    # ==================== COMMENTS API TESTS ====================
    
    def test_comments_api(self):
        """Test Comments API endpoints"""
        if not self.user_token or not self.webtoon_id:
            self.log_result("Comments API - Setup", False, "Missing user token or webtoon ID")
            return False
            
        headers = {"Authorization": f"Bearer {self.user_token}"}
        
        try:
            # 1. Test GET comments (initially empty)
            response = self.session.get(f"{BASE_URL}/comments?webtoon_id={self.webtoon_id}")
            if response.status_code == 200:
                comments = response.json()
                self.log_result("GET Comments (Empty)", True, f"Found {len(comments)} comments")
            else:
                self.log_result("GET Comments", False, f"HTTP {response.status_code}")
                return False
                
            # 2. Test POST comment
            comment_payload = {
                "webtoon_id": self.webtoon_id,
                "content": "Excellent webtoon! J'adore l'histoire et les personnages. Vivement la suite!"
            }
            response = self.session.post(f"{BASE_URL}/comments", json=comment_payload, headers=headers)
            if response.status_code == 200:
                comment_data = response.json()
                self.comment_id = comment_data.get("id")
                self.log_result("POST Comment", True, f"Comment ID: {self.comment_id}")
            else:
                self.log_result("POST Comment", False, f"HTTP {response.status_code}: {response.text}")
                return False
                
            # 3. Test GET comments (should have 1 comment now)
            response = self.session.get(f"{BASE_URL}/comments?webtoon_id={self.webtoon_id}")
            if response.status_code == 200:
                comments = response.json()
                if len(comments) > 0:
                    self.log_result("GET Comments (After POST)", True, f"Found {len(comments)} comments")
                else:
                    self.log_result("GET Comments (After POST)", False, "No comments found after posting")
            else:
                self.log_result("GET Comments (After POST)", False, f"HTTP {response.status_code}")
                
            # 4. Test LIKE comment
            if self.comment_id:
                response = self.session.post(f"{BASE_URL}/comments/{self.comment_id}/like", headers=headers)
                if response.status_code == 200:
                    like_data = response.json()
                    self.log_result("LIKE Comment", True, f"Likes: {like_data.get('likes', 0)}")
                else:
                    self.log_result("LIKE Comment", False, f"HTTP {response.status_code}")
                    
            # 5. Test GET comments with episode filter
            if self.episode_id:
                response = self.session.get(f"{BASE_URL}/comments?episode_id={self.episode_id}")
                if response.status_code == 200:
                    episode_comments = response.json()
                    self.log_result("GET Comments (Episode Filter)", True, f"Episode comments: {len(episode_comments)}")
                else:
                    self.log_result("GET Comments (Episode Filter)", False, f"HTTP {response.status_code}")
                    
            return True
            
        except Exception as e:
            self.log_result("Comments API", False, error=e)
            return False

    # ==================== ARTICLES API TESTS ====================
    
    def test_articles_api(self):
        """Test Articles API (Toom-Mag)"""
        try:
            # 1. Test GET articles
            response = self.session.get(f"{BASE_URL}/articles")
            if response.status_code == 200:
                articles = response.json()
                if articles:
                    self.article_id = articles[0]["id"]
                    self.log_result("GET Articles", True, f"Found {len(articles)} articles")
                else:
                    self.log_result("GET Articles", False, "No articles found")
                    return False
            else:
                self.log_result("GET Articles", False, f"HTTP {response.status_code}")
                return False
                
            # 2. Test GET articles by category
            response = self.session.get(f"{BASE_URL}/articles?category=interview")
            if response.status_code == 200:
                interview_articles = response.json()
                self.log_result("GET Articles (Category Filter)", True, f"Interview articles: {len(interview_articles)}")
            else:
                self.log_result("GET Articles (Category Filter)", False, f"HTTP {response.status_code}")
                
            # 3. Test GET single article (should increment views)
            if self.article_id:
                response = self.session.get(f"{BASE_URL}/articles/{self.article_id}")
                if response.status_code == 200:
                    article = response.json()
                    self.log_result("GET Single Article", True, f"Article: {article.get('title')}, Views: {article.get('views', 0)}")
                else:
                    self.log_result("GET Single Article", False, f"HTTP {response.status_code}")
                    
            return True
            
        except Exception as e:
            self.log_result("Articles API", False, error=e)
            return False

    def test_articles_admin_api(self):
        """Test Articles Admin API"""
        if not self.admin_token:
            self.log_result("Articles Admin API - Setup", False, "Missing admin token")
            return False
            
        headers = {"Authorization": f"Bearer {self.admin_token}"}
        
        try:
            # 1. Test POST create article
            article_payload = {
                "title": "Test Article - ToomToon Testing",
                "subtitle": "Article créé pendant les tests automatisés",
                "content": "Ceci est un article de test créé automatiquement pour valider l'API Articles. Il peut être supprimé en toute sécurité.",
                "category": "news",
                "author": "Test Automation",
                "featured": False
            }
            
            response = self.session.post(f"{BASE_URL}/admin/articles", json=article_payload, headers=headers)
            if response.status_code == 200:
                article_data = response.json()
                test_article_id = article_data.get("id")
                self.log_result("POST Create Article", True, f"Created article ID: {test_article_id}")
                
                # 2. Test PUT update article
                update_payload = {
                    "featured": True,
                    "subtitle": "Article mis à jour pendant les tests"
                }
                response = self.session.put(f"{BASE_URL}/admin/articles/{test_article_id}", json=update_payload, headers=headers)
                if response.status_code == 200:
                    updated_article = response.json()
                    self.log_result("PUT Update Article", True, f"Updated article featured: {updated_article.get('featured')}")
                else:
                    self.log_result("PUT Update Article", False, f"HTTP {response.status_code}")
                    
                # 3. Test DELETE article
                response = self.session.delete(f"{BASE_URL}/admin/articles/{test_article_id}", headers=headers)
                if response.status_code == 200:
                    self.log_result("DELETE Article", True, "Article deleted successfully")
                else:
                    self.log_result("DELETE Article", False, f"HTTP {response.status_code}")
                    
            else:
                self.log_result("POST Create Article", False, f"HTTP {response.status_code}: {response.text}")
                return False
                
            return True
            
        except Exception as e:
            self.log_result("Articles Admin API", False, error=e)
            return False

    # ==================== PASSWORD RESET API TESTS ====================
    
    def test_password_reset_api(self):
        """Test Password Reset API flow"""
        try:
            # 1. Test forgot password request
            reset_payload = {
                "email": TEST_USER_EMAIL
            }
            
            response = self.session.post(f"{BASE_URL}/auth/forgot-password", json=reset_payload)
            if response.status_code == 200:
                reset_data = response.json()
                demo_code = reset_data.get("demo_code")  # For testing only
                if demo_code:
                    self.log_result("POST Forgot Password", True, f"Reset requested, demo code: {demo_code}")
                    
                    # 2. Test verify reset code
                    response = self.session.post(f"{BASE_URL}/auth/verify-reset-code?email={TEST_USER_EMAIL}&code={demo_code}")
                    if response.status_code == 200:
                        self.log_result("POST Verify Reset Code", True, "Code verified successfully")
                        
                        # 3. Test reset password
                        new_password = "newpassword123"
                        response = self.session.post(f"{BASE_URL}/auth/reset-password?email={TEST_USER_EMAIL}&code={demo_code}&new_password={new_password}")
                        if response.status_code == 200:
                            self.log_result("POST Reset Password", True, "Password reset successfully")
                            
                            # 4. Test login with new password
                            login_payload = {
                                "email": TEST_USER_EMAIL,
                                "password": new_password
                            }
                            response = self.session.post(f"{BASE_URL}/auth/login", json=login_payload)
                            if response.status_code == 200:
                                # Reset back to original password for other tests
                                reset_response = self.session.post(f"{BASE_URL}/auth/forgot-password", json=reset_payload)
                                if reset_response.status_code == 200:
                                    reset_data = reset_response.json()
                                    new_demo_code = reset_data.get("demo_code")
                                    self.session.post(f"{BASE_URL}/auth/reset-password?email={TEST_USER_EMAIL}&code={new_demo_code}&new_password={TEST_USER_PASSWORD}")
                                
                                self.log_result("Login with New Password", True, "Login successful with new password")
                            else:
                                self.log_result("Login with New Password", False, f"HTTP {response.status_code}")
                        else:
                            self.log_result("POST Reset Password", False, f"HTTP {response.status_code}")
                    else:
                        self.log_result("POST Verify Reset Code", False, f"HTTP {response.status_code}")
                else:
                    self.log_result("POST Forgot Password", False, "No demo code in response")
                    return False
            else:
                self.log_result("POST Forgot Password", False, f"HTTP {response.status_code}: {response.text}")
                return False
                
            return True
            
        except Exception as e:
            self.log_result("Password Reset API", False, error=e)
            return False

    # ==================== IMAGE UPLOAD API TESTS ====================
    
    def test_image_upload_api(self):
        """Test Image Upload API"""
        if not self.admin_token or not self.webtoon_id or not self.episode_id:
            self.log_result("Image Upload API - Setup", False, "Missing admin token, webtoon ID, or episode ID")
            return False
            
        headers = {"Authorization": f"Bearer {self.admin_token}"}
        
        try:
            # Create small test base64 images
            test_base64_image = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=="
            
            # 1. Test webtoon cover upload
            cover_payload = {
                "cover_image": test_base64_image
            }
            
            response = self.session.put(f"{BASE_URL}/admin/webtoons/{self.webtoon_id}/cover", json=cover_payload, headers=headers)
            if response.status_code == 200:
                self.log_result("PUT Webtoon Cover Upload", True, "Cover image uploaded successfully")
            else:
                self.log_result("PUT Webtoon Cover Upload", False, f"HTTP {response.status_code}: {response.text}")
                
            # 2. Test episode pages upload (multiple pages)
            pages_payload = {
                "pages": [test_base64_image, test_base64_image, test_base64_image]
            }
            
            response = self.session.put(f"{BASE_URL}/admin/episodes/{self.episode_id}/pages", json=pages_payload, headers=headers)
            if response.status_code == 200:
                pages_data = response.json()
                self.log_result("PUT Episode Pages Upload", True, f"Uploaded {pages_data.get('page_count', 0)} pages")
            else:
                self.log_result("PUT Episode Pages Upload", False, f"HTTP {response.status_code}: {response.text}")
                
            # 3. Test add single episode page
            single_page_payload = {
                "page_image": test_base64_image
            }
            
            response = self.session.post(f"{BASE_URL}/admin/episodes/{self.episode_id}/pages/add", json=single_page_payload, headers=headers)
            if response.status_code == 200:
                page_data = response.json()
                self.log_result("POST Add Episode Page", True, f"Total pages: {page_data.get('page_count', 0)}")
            else:
                self.log_result("POST Add Episode Page", False, f"HTTP {response.status_code}: {response.text}")
                
            return True
            
        except Exception as e:
            self.log_result("Image Upload API", False, error=e)
            return False

    # ==================== COMMENTS ON ARTICLES TESTS ====================
    
    def test_comments_on_articles(self):
        """Test Comments on Articles"""
        if not self.user_token or not self.article_id:
            self.log_result("Comments on Articles - Setup", False, "Missing user token or article ID")
            return False
            
        headers = {"Authorization": f"Bearer {self.user_token}"}
        
        try:
            # 1. Test POST comment on article
            comment_payload = {
                "article_id": self.article_id,
                "content": "Article très intéressant! Merci pour ces informations sur la création des webtoons."
            }
            
            response = self.session.post(f"{BASE_URL}/comments", json=comment_payload, headers=headers)
            if response.status_code == 200:
                comment_data = response.json()
                article_comment_id = comment_data.get("id")
                self.log_result("POST Article Comment", True, f"Article comment ID: {article_comment_id}")
                
                # 2. Test GET comments for article
                response = self.session.get(f"{BASE_URL}/comments?article_id={self.article_id}")
                if response.status_code == 200:
                    article_comments = response.json()
                    self.log_result("GET Article Comments", True, f"Found {len(article_comments)} comments on article")
                else:
                    self.log_result("GET Article Comments", False, f"HTTP {response.status_code}")
                    
            else:
                self.log_result("POST Article Comment", False, f"HTTP {response.status_code}: {response.text}")
                return False
                
            return True
            
        except Exception as e:
            self.log_result("Comments on Articles", False, error=e)
            return False

    # ==================== COMMENT DELETE TEST (ADMIN) ====================
    
    def test_delete_comment_admin(self):
        """Test Comment Deletion by Admin"""
        if not self.admin_token or not self.comment_id:
            self.log_result("Delete Comment Admin - Setup", False, "Missing admin token or comment ID")
            return False
            
        headers = {"Authorization": f"Bearer {self.admin_token}"}
        
        try:
            response = self.session.delete(f"{BASE_URL}/comments/{self.comment_id}", headers=headers)
            if response.status_code == 200:
                self.log_result("DELETE Comment (Admin)", True, "Comment deleted successfully by admin")
            else:
                self.log_result("DELETE Comment (Admin)", False, f"HTTP {response.status_code}: {response.text}")
                
            return True
            
        except Exception as e:
            self.log_result("Delete Comment Admin", False, error=e)
            return False

    # ==================== MAIN TEST RUNNER ====================
    
    def run_all_tests(self):
        """Run all backend tests"""
        print("=" * 70)
        print("ToomToon Backend API Testing Suite")
        print(f"Testing against: {BASE_URL}")
        print("=" * 70)
        print()
        
        # Core setup tests
        if not self.test_health_check():
            print("❌ API Health check failed - stopping tests")
            return
            
        if not self.test_seed_database():
            print("❌ Database seeding failed - continuing with existing data")
        
        if not self.test_admin_login():
            print("❌ Admin login failed - some tests will be skipped")
        
        if not self.test_user_registration_and_login():
            print("❌ User authentication failed - some tests will be skipped")
            
        if not self.test_get_webtoons_and_episodes():
            print("❌ Failed to get test data - some tests will be skipped")
        
        # Feature-specific tests
        print("\n" + "=" * 50)
        print("TESTING NEW FEATURES")
        print("=" * 50)
        
        self.test_comments_api()
        self.test_comments_on_articles()
        self.test_articles_api()
        self.test_articles_admin_api()
        self.test_password_reset_api()
        self.test_image_upload_api()
        self.test_delete_comment_admin()
        
        # Summary
        print("\n" + "=" * 50)
        print("TEST SUMMARY")
        print("=" * 50)
        
        passed = sum(1 for r in self.test_results if r["success"])
        total = len(self.test_results)
        failed_tests = [r for r in self.test_results if not r["success"]]
        
        print(f"Total Tests: {total}")
        print(f"Passed: {passed}")
        print(f"Failed: {total - passed}")
        print(f"Success Rate: {(passed/total*100):.1f}%" if total > 0 else "0%")
        
        if failed_tests:
            print(f"\nFailed Tests:")
            for test in failed_tests:
                print(f"  ❌ {test['test']}")
                if test['error']:
                    print(f"     Error: {test['error']}")
        
        print()
        return passed == total

if __name__ == "__main__":
    tester = ToomToonAPITester()
    success = tester.run_all_tests()
    sys.exit(0 if success else 1)