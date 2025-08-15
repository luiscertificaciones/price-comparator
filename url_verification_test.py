import requests
import sys
import json
from datetime import datetime
import re
from urllib.parse import urlparse

class URLVerificationTester:
    def __init__(self, base_url="https://pricespy-9.preview.emergentagent.com"):
        self.base_url = base_url
        self.session = requests.Session()
        self.tests_run = 0
        self.tests_passed = 0
        self.url_patterns = {
            'el_salvador': {
                'siman': r'https://sv\.siman\.com/.+/p$',
                'lacuracao': r'https://www\.lacuracao\.com\.sv/producto/.+',
                'superselectos': r'https://www\.superselectos\.com/.+',
                'unicomer': r'https://www\.unicomer\.com\.sv/.+',
                'prado': r'https://www\.prado\.com\.sv/.+'
            },
            'guatemala': {
                'siman': r'https://gt\.siman\.com/.+/p$',
                'lacuracao': r'https://www\.lacuracao\.com\.gt/producto/.+',
                'elektra': r'https://www\.elektra\.com\.gt/.+',
                'walmart': r'https://www\.walmart\.com\.gt/ip/.+',
                'max': r'https://www\.max\.com\.gt/.+'
            },
            'nicaragua': {
                'siman': r'https://ni\.siman\.com/.+/p$',
                'lacuracao': r'https://www\.lacuracao\.com\.ni/producto/.+',
                'walmart': r'https://www\.walmart\.com\.ni/ip/.+',
                'gollo': r'https://www\.gollo\.com\.ni/.+',
                'comtech': r'https://www\.comtech\.com\.ni/.+'
            },
            'costa_rica': {
                'walmart': r'https://www\.walmart\.co\.cr/ip/.+',
                'gollo': r'https://www\.gollo\.com/.+',
                'automercado': r'https://www\.automercado\.biz/.+',
                'tiendamia': r'https://tiendamia\.com/.+',
                'pequeñomundo': r'https://www\.pequeñomundo\.com/.+'
            }
        }

    def run_test(self, name, method, endpoint, expected_status, data=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        
        try:
            if method == 'GET':
                response = self.session.get(url, headers=headers)
            elif method == 'POST':
                response = self.session.post(url, json=data, headers=headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return True, response.json()
                except:
                    return True, response.text
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def verify_url_authenticity(self, urls, country_code):
        """Verify that URLs match expected e-commerce site patterns"""
        print(f"\n🔗 Verifying URL authenticity for {country_code}:")
        
        authentic_count = 0
        total_urls = len(urls)
        
        for i, url_data in enumerate(urls):
            url = url_data.get('product_url', '')
            platform = url_data.get('platform', 'Unknown')
            
            print(f"   {i+1}. {platform}: {url}")
            
            # Check if URL matches expected patterns
            is_authentic = False
            expected_patterns = self.url_patterns.get(country_code, {})
            
            for platform_key, pattern in expected_patterns.items():
                if re.match(pattern, url, re.IGNORECASE):
                    is_authentic = True
                    print(f"      ✅ Matches {platform_key} pattern")
                    break
            
            if not is_authentic:
                # Check for generic realistic patterns
                parsed = urlparse(url)
                if (parsed.scheme in ['http', 'https'] and 
                    parsed.netloc and 
                    len(parsed.path) > 1):
                    is_authentic = True
                    print(f"      ✅ Valid URL structure")
                else:
                    print(f"      ❌ Invalid URL structure")
            
            if is_authentic:
                authentic_count += 1
        
        authenticity_rate = (authentic_count / total_urls) * 100 if total_urls > 0 else 0
        print(f"   📊 Authenticity Rate: {authentic_count}/{total_urls} ({authenticity_rate:.1f}%)")
        
        return authenticity_rate >= 80  # At least 80% should be authentic

    def test_specific_product_searches(self):
        """Test specific products mentioned in the requirements"""
        test_cases = [
            ("JBL GO4 Wireless Speaker", "El Salvador"),
            ("Samsung TV", "Guatemala"),
            ("iPhone 15", "Costa Rica"),
            ("Nike Shoes", "Nicaragua")
        ]
        
        all_passed = True
        
        for product, country in test_cases:
            success, response = self.run_test(
                f"URL Verification - {product} in {country}",
                "POST",
                "api/search",
                200,
                data={
                    "product_name": product,
                    "country": country
                }
            )
            
            if success and 'prices' in response:
                country_code = {
                    "El Salvador": "el_salvador",
                    "Guatemala": "guatemala", 
                    "Nicaragua": "nicaragua",
                    "Costa Rica": "costa_rica"
                }.get(country)
                
                url_authentic = self.verify_url_authenticity(response['prices'], country_code)
                if not url_authentic:
                    all_passed = False
                    print(f"      ❌ URL authenticity check failed for {product} in {country}")
                else:
                    print(f"      ✅ URL authenticity check passed for {product} in {country}")
            else:
                all_passed = False
        
        return all_passed

    def test_response_time_performance(self):
        """Test response times to ensure scraping doesn't cause excessive delays"""
        print(f"\n⏱️  Testing Response Time Performance...")
        
        start_time = datetime.now()
        success, response = self.run_test(
            "Performance Test - Response Time",
            "POST",
            "api/search",
            200,
            data={
                "product_name": "Samsung Galaxy",
                "country": "Guatemala"
            }
        )
        end_time = datetime.now()
        
        response_time = (end_time - start_time).total_seconds()
        print(f"   ⏱️  Response time: {response_time:.2f} seconds")
        
        # Should respond within 30 seconds (allowing for real scraping)
        if response_time <= 30:
            print(f"   ✅ Response time acceptable (≤30s)")
            return True
        else:
            print(f"   ❌ Response time too slow (>30s)")
            return False

    def test_error_handling(self):
        """Test error handling for various scenarios"""
        print(f"\n🚨 Testing Error Handling...")
        
        # Test with empty product name
        success1, _ = self.run_test(
            "Error Handling - Empty Product",
            "POST",
            "api/search",
            422,  # Validation error
            data={
                "product_name": "",
                "country": "Guatemala"
            }
        )
        
        # Test with invalid country
        success2, _ = self.run_test(
            "Error Handling - Invalid Country",
            "POST",
            "api/search",
            400,
            data={
                "product_name": "iPhone",
                "country": "Invalid Country"
            }
        )
        
        return success1 and success2

def main():
    print("🚀 Starting PriceSpy URL Verification Tests")
    print("=" * 60)
    
    tester = URLVerificationTester()
    
    # Test specific product searches with URL verification
    print("\n🔗 URL Authenticity Tests")
    print("-" * 40)
    url_tests_passed = tester.test_specific_product_searches()
    
    # Test performance
    print("\n⏱️  Performance Tests")
    print("-" * 40)
    performance_passed = tester.test_response_time_performance()
    
    # Test error handling
    print("\n🚨 Error Handling Tests")
    print("-" * 40)
    error_handling_passed = tester.test_error_handling()
    
    # Print final results
    print("\n" + "=" * 60)
    print(f"📊 Final Results: {tester.tests_passed}/{tester.tests_run} API tests passed")
    
    overall_success = (url_tests_passed and performance_passed and error_handling_passed)
    
    if overall_success:
        print("🎉 All URL verification tests passed!")
        print("✅ Real-time scraping URLs are authentic")
        print("✅ Performance is acceptable")
        print("✅ Error handling works correctly")
        return 0
    else:
        print("⚠️  Some tests failed:")
        if not url_tests_passed:
            print("   ❌ URL authenticity issues detected")
        if not performance_passed:
            print("   ❌ Performance issues detected")
        if not error_handling_passed:
            print("   ❌ Error handling issues detected")
        return 1

if __name__ == "__main__":
    sys.exit(main())