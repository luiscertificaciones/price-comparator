import requests
import sys
import json
from datetime import datetime

class PriceSpyAPITester:
    def __init__(self, base_url="https://pricespy-9.preview.emergentagent.com"):
        self.base_url = base_url
        self.session = requests.Session()
        self.tests_run = 0
        self.tests_passed = 0

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        if headers:
            test_headers.update(headers)

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = self.session.get(url, headers=test_headers)
            elif method == 'POST':
                response = self.session.post(url, json=data, headers=test_headers)
            elif method == 'PUT':
                response = self.session.put(url, json=data, headers=test_headers)
            elif method == 'DELETE':
                response = self.session.delete(url, headers=test_headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    response_data = response.json()
                    print(f"   Response: {json.dumps(response_data, indent=2)[:200]}...")
                    return True, response_data
                except:
                    return True, response.text
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_data = response.json()
                    print(f"   Error: {json.dumps(error_data, indent=2)}")
                except:
                    print(f"   Error: {response.text}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_health_check(self):
        """Test health check endpoint"""
        return self.run_test(
            "Health Check",
            "GET",
            "api/health",
            200
        )

    def test_get_countries(self):
        """Test get countries endpoint"""
        success, response = self.run_test(
            "Get Countries",
            "GET",
            "api/countries",
            200
        )
        
        if success and 'countries' in response:
            countries = response['countries']
            print(f"   Found {len(countries)} countries:")
            for country in countries:
                print(f"     - {country.get('name')} ({country.get('code')}) {country.get('flag')}")
            
            # Verify expected countries are present
            expected_countries = ['Costa Rica', 'El Salvador', 'Guatemala', 'Nicaragua']
            found_countries = [c['name'] for c in countries]
            
            for expected in expected_countries:
                if expected in found_countries:
                    print(f"   ✅ Found expected country: {expected}")
                else:
                    print(f"   ❌ Missing expected country: {expected}")
                    return False, response
        
        return success, response

    def test_product_search(self, product_name="iPhone 15", country="Costa Rica"):
        """Test product search endpoint"""
        success, response = self.run_test(
            f"Product Search - {product_name} in {country}",
            "POST",
            "api/search",
            200,
            data={
                "product_name": product_name,
                "country": country
            }
        )
        
        if success and 'prices' in response:
            prices = response['prices']
            print(f"   Found {len(prices)} price results:")
            for i, price in enumerate(prices[:3]):  # Show first 3 results
                print(f"     {i+1}. {price.get('platform')} - ${price.get('price')} ({price.get('availability')})")
            
            # Verify response structure
            required_fields = ['product_name', 'country', 'prices', 'searched_at']
            for field in required_fields:
                if field not in response:
                    print(f"   ❌ Missing required field: {field}")
                    return False, response
                else:
                    print(f"   ✅ Found required field: {field}")
        
        return success, response

    def test_invalid_country_search(self):
        """Test product search with invalid country"""
        return self.run_test(
            "Product Search - Invalid Country",
            "POST",
            "api/search",
            400,
            data={
                "product_name": "iPhone",
                "country": "Invalid Country"
            }
        )

    def test_profile_without_auth(self):
        """Test profile endpoint without authentication"""
        return self.run_test(
            "Profile - No Auth",
            "GET",
            "api/profile",
            401
        )

    def test_search_history_without_auth(self):
        """Test search history endpoint without authentication"""
        return self.run_test(
            "Search History - No Auth",
            "GET",
            "api/search-history",
            401
        )

    def test_multiple_countries(self):
        """Test product search across all supported countries"""
        countries = ["Costa Rica", "El Salvador", "Guatemala", "Nicaragua"]
        product = "Samsung TV"
        
        all_passed = True
        for country in countries:
            success, response = self.test_product_search(product, country)
            if not success:
                all_passed = False
        
        return all_passed

def main():
    print("🚀 Starting PriceSpy API Tests")
    print("=" * 50)
    
    # Setup
    tester = PriceSpyAPITester()
    
    # Run basic API tests
    print("\n📋 Basic API Tests")
    print("-" * 30)
    
    # Health check
    tester.test_health_check()
    
    # Countries endpoint
    tester.test_get_countries()
    
    # Product search tests
    print("\n🔍 Product Search Tests")
    print("-" * 30)
    
    tester.test_product_search("iPhone 15", "Costa Rica")
    tester.test_product_search("Samsung TV", "Guatemala")
    tester.test_product_search("Nike Shoes", "El Salvador")
    
    # Test invalid country
    tester.test_invalid_country_search()
    
    # Authentication tests (should fail without auth)
    print("\n🔐 Authentication Tests")
    print("-" * 30)
    
    tester.test_profile_without_auth()
    tester.test_search_history_without_auth()
    
    # Test all countries
    print("\n🌎 Multi-Country Tests")
    print("-" * 30)
    
    tester.test_multiple_countries()
    
    # Print final results
    print("\n" + "=" * 50)
    print(f"📊 Final Results: {tester.tests_passed}/{tester.tests_run} tests passed")
    
    if tester.tests_passed == tester.tests_run:
        print("🎉 All tests passed! Backend API is working correctly.")
        return 0
    else:
        failed_tests = tester.tests_run - tester.tests_passed
        print(f"⚠️  {failed_tests} test(s) failed. Please check the issues above.")
        return 1

if __name__ == "__main__":
    sys.exit(main())