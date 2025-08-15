import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { Button } from './components/ui/button';
import { Input } from './components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './components/ui/card';
import { Badge } from './components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './components/ui/select';
import { Separator } from './components/ui/separator';
import { Avatar, AvatarFallback, AvatarImage } from './components/ui/avatar';
import { 
  Search, 
  TrendingUp, 
  Star, 
  ExternalLink, 
  User, 
  LogOut, 
  ShoppingCart,
  Heart,
  Filter,
  BarChart3
} from 'lucide-react';
import './App.css';

const API_BASE_URL = process.env.REACT_APP_BACKEND_URL;

// Configure axios defaults
axios.defaults.withCredentials = true;

function App() {
  return (
    <Router>
      <div className="App">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/search" element={<SearchPage />} />
        </Routes>
      </div>
    </Router>
  );
}

function HomePage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCountry, setSelectedCountry] = useState('');
  const [countries, setCountries] = useState([]);
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    fetchCountries();
    checkAuth();
  }, []);

  const fetchCountries = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/countries`);
      setCountries(response.data.countries);
    } catch (error) {
      console.error('Error fetching countries:', error);
    }
  };

  const checkAuth = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/profile`);
      setUser(response.data);
    } catch (error) {
      // User not authenticated
      setUser(null);
    }
  };

  const handleLogin = () => {
    const currentUrl = window.location.origin;
    const redirectUrl = `${currentUrl}/profile`;
    window.location.href = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
  };

  const handleLogout = async () => {
    try {
      await axios.post(`${API_BASE_URL}/api/auth/logout`);
      setUser(null);
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const handleSearch = () => {
    if (searchTerm.trim() && selectedCountry) {
      navigate('/search', { 
        state: { 
          product: searchTerm.trim(), 
          country: selectedCountry 
        } 
      });
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-r from-indigo-500 to-blue-600 rounded-xl flex items-center justify-center">
                <BarChart3 className="h-6 w-6 text-white" />
              </div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-indigo-600 to-blue-700 bg-clip-text text-transparent">
                PriceSpy
              </h1>
            </div>
            
            <div className="flex items-center space-x-4">
              {user ? (
                <div className="flex items-center space-x-3">
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={user.picture} />
                    <AvatarFallback>
                      {user.name?.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <span className="text-sm font-medium text-slate-700">
                    {user.name}
                  </span>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={handleLogout}
                    className="text-slate-600 hover:text-slate-900"
                  >
                    <LogOut className="h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <Button 
                  onClick={handleLogin}
                  className="bg-gradient-to-r from-indigo-500 to-blue-600 hover:from-indigo-600 hover:to-blue-700 text-white"
                >
                  <User className="h-4 w-4 mr-2" />
                  Sign In
                </Button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center mb-12">
          <h2 className="text-5xl font-bold text-slate-900 mb-6 leading-tight">
            Find the Best Prices
            <br />
            <span className="bg-gradient-to-r from-indigo-600 to-blue-700 bg-clip-text text-transparent">
              Across Central America
            </span>
          </h2>
          <p className="text-xl text-slate-600 max-w-3xl mx-auto">
            Compare prices from top e-commerce platforms in El Salvador, Guatemala, Nicaragua, and Costa Rica. 
            Save money on your next purchase with real-time price comparisons.
          </p>
        </div>

        {/* Search Section */}
        <Card className="max-w-4xl mx-auto mb-12 shadow-xl border-0 bg-white/90 backdrop-blur-sm">
          <CardHeader className="pb-4">
            <CardTitle className="text-2xl text-center text-slate-800">
              Compare Prices Now
            </CardTitle>
            <CardDescription className="text-center text-slate-600">
              Enter a product name and select your country to get started
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">
                  Product Name
                </label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <Input
                    type="text"
                    placeholder="e.g., iPhone 15, Samsung TV, Nike Shoes..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 h-12 text-base border-slate-200 focus:border-indigo-500"
                    onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                  />
                </div>
              </div>
              
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-700">
                  Country
                </label>
                <Select value={selectedCountry} onValueChange={setSelectedCountry}>
                  <SelectTrigger className="h-12 text-base border-slate-200 focus:border-indigo-500">
                    <SelectValue placeholder="Select a country" />
                  </SelectTrigger>
                  <SelectContent>
                    {countries.map((country) => (
                      <SelectItem key={country.code} value={country.name}>
                        <div className="flex items-center space-x-2">
                          <span>{country.flag}</span>
                          <span>{country.name}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            <Button
              onClick={handleSearch}
              disabled={!searchTerm.trim() || !selectedCountry || isLoading}
              className="w-full h-12 text-base bg-gradient-to-r from-indigo-500 to-blue-600 hover:from-indigo-600 hover:to-blue-700 text-white font-semibold"
            >
              {isLoading ? (
                <>Searching...</>
              ) : (
                <>
                  <Search className="h-5 w-5 mr-2" />
                  Search Prices
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Features Section */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
          <Card className="text-center border-0 bg-white/70 backdrop-blur-sm hover:bg-white/80 transition-all duration-300 hover:shadow-lg">
            <CardHeader>
              <div className="w-16 h-16 bg-gradient-to-r from-green-400 to-emerald-500 rounded-full flex items-center justify-center mx-auto mb-4">
                <TrendingUp className="h-8 w-8 text-white" />
              </div>
              <CardTitle className="text-slate-800">Real-Time Prices</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription className="text-slate-600">
                Get up-to-date pricing information from multiple e-commerce platforms across Central America.
              </CardDescription>
            </CardContent>
          </Card>

          <Card className="text-center border-0 bg-white/70 backdrop-blur-sm hover:bg-white/80 transition-all duration-300 hover:shadow-lg">
            <CardHeader>
              <div className="w-16 h-16 bg-gradient-to-r from-purple-400 to-pink-500 rounded-full flex items-center justify-center mx-auto mb-4">
                <ShoppingCart className="h-8 w-8 text-white" />
              </div>
              <CardTitle className="text-slate-800">Multiple Stores</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription className="text-slate-600">
                Compare prices from top 5 e-commerce platforms in each country for the best deals.
              </CardDescription>
            </CardContent>
          </Card>

          <Card className="text-center border-0 bg-white/70 backdrop-blur-sm hover:bg-white/80 transition-all duration-300 hover:shadow-lg">
            <CardHeader>
              <div className="w-16 h-16 bg-gradient-to-r from-orange-400 to-red-500 rounded-full flex items-center justify-center mx-auto mb-4">
                <Heart className="h-8 w-8 text-white" />
              </div>
              <CardTitle className="text-slate-800">Save Money</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription className="text-slate-600">
                Find the lowest prices and save money on your purchases with our comprehensive comparison tool.
              </CardDescription>
            </CardContent>
          </Card>
        </div>

        {/* Stats Section */}
        <div className="bg-gradient-to-r from-indigo-500 to-blue-600 rounded-2xl p-8 text-white text-center">
          <h3 className="text-3xl font-bold mb-4">Trusted by Thousands</h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <div className="text-4xl font-bold mb-2">4</div>
              <div className="text-indigo-100">Countries Covered</div>
            </div>
            <div>
              <div className="text-4xl font-bold mb-2">20+</div>
              <div className="text-indigo-100">E-commerce Platforms</div>
            </div>
            <div>
              <div className="text-4xl font-bold mb-2">1000+</div>
              <div className="text-indigo-100">Products Searched</div>
            </div>
            <div>
              <div className="text-4xl font-bold mb-2">$50K+</div>
              <div className="text-indigo-100">Money Saved</div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-300 py-12 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <div className="flex items-center justify-center space-x-3 mb-4">
              <div className="w-8 h-8 bg-gradient-to-r from-indigo-500 to-blue-600 rounded-lg flex items-center justify-center">
                <BarChart3 className="h-5 w-5 text-white" />
              </div>
              <h3 className="text-xl font-bold text-white">PriceSpy</h3>
            </div>
            <p className="text-slate-400 mb-4">
              Compare prices across Central America's top e-commerce platforms
            </p>
            <div className="flex justify-center space-x-6 text-sm">
              <span>🇨🇷 Costa Rica</span>
              <span>🇸🇻 El Salvador</span>
              <span>🇬🇹 Guatemala</span>
              <span>🇳🇮 Nicaragua</span>
            </div>
            <div className="mt-8 pt-8 border-t border-slate-800 text-sm text-slate-400">
              © 2025 PriceSpy. All rights reserved.
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

function ProfilePage() {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    // Check for session ID in URL fragment first
    const hash = window.location.hash;
    if (hash.includes('session_id=')) {
      const sessionId = hash.split('session_id=')[1];
      handleAuthCallback(sessionId);
    } else {
      checkAuth();
    }
  }, []);

  const handleAuthCallback = async (sessionId) => {
    try {
      const response = await axios.post(`${API_BASE_URL}/api/auth/session`, {
        session_id: sessionId
      });
      
      if (response.data.success) {
        setUser(response.data.user);
        // Clear the hash from URL
        window.history.replaceState(null, null, window.location.pathname);
      }
    } catch (error) {
      console.error('Auth callback error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const checkAuth = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/profile`);
      setUser(response.data);
    } catch (error) {
      navigate('/');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await axios.post(`${API_BASE_URL}/api/auth/logout`);
      navigate('/');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-gradient-to-r from-indigo-500 to-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <BarChart3 className="h-8 w-8 text-white animate-pulse" />
          </div>
          <p className="text-slate-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3 cursor-pointer" onClick={() => navigate('/')}>
              <div className="w-10 h-10 bg-gradient-to-r from-indigo-500 to-blue-600 rounded-xl flex items-center justify-center">
                <BarChart3 className="h-6 w-6 text-white" />
              </div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-indigo-600 to-blue-700 bg-clip-text text-transparent">
                PriceSpy
              </h1>
            </div>
            
            <Button 
              variant="ghost" 
              onClick={handleLogout}
              className="text-slate-600 hover:text-slate-900"
            >
              <LogOut className="h-4 w-4 mr-2" />
              Sign Out
            </Button>
          </div>
        </div>
      </header>

      {/* Profile Content */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <Card className="shadow-xl border-0 bg-white/90 backdrop-blur-sm">
          <CardHeader className="text-center">
            <Avatar className="w-24 h-24 mx-auto mb-4">
              <AvatarImage src={user.picture} />
              <AvatarFallback className="text-2xl bg-gradient-to-r from-indigo-500 to-blue-600 text-white">
                {user.name?.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <CardTitle className="text-2xl text-slate-800">Welcome, {user.name}!</CardTitle>
            <CardDescription className="text-slate-600">{user.email}</CardDescription>
          </CardHeader>
          <CardContent className="text-center space-y-6">
            <Separator />
            <p className="text-slate-600">
              Your profile has been set up successfully. You can now enjoy personalized price comparisons 
              and save your favorite searches.
            </p>
            <Button 
              onClick={() => navigate('/')}
              className="bg-gradient-to-r from-indigo-500 to-blue-600 hover:from-indigo-600 hover:to-blue-700 text-white"
            >
              <Search className="h-4 w-4 mr-2" />
              Start Searching
            </Button>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

function SearchPage() {
  const [results, setResults] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const location = useLocation();
  const navigate = useNavigate();

  const { product, country } = location.state || {};

  useEffect(() => {
    if (product && country) {
      searchProduct();
    } else {
      navigate('/');
    }
  }, [product, country]);

  const searchProduct = async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      const response = await axios.post(`${API_BASE_URL}/api/search`, {
        product_name: product,
        country: country
      });
      setResults(response.data);
    } catch (error) {
      setError('Failed to search for products. Please try again.');
      console.error('Search error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const formatPrice = (price, currency) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency || 'USD'
    }).format(price);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-gradient-to-r from-indigo-500 to-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <Search className="h-8 w-8 text-white animate-spin" />
          </div>
          <p className="text-slate-600">Searching for the best prices...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3 cursor-pointer" onClick={() => navigate('/')}>
              <div className="w-10 h-10 bg-gradient-to-r from-indigo-500 to-blue-600 rounded-xl flex items-center justify-center">
                <BarChart3 className="h-6 w-6 text-white" />
              </div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-indigo-600 to-blue-700 bg-clip-text text-transparent">
                PriceSpy
              </h1>
            </div>
            
            <Button 
              variant="outline"
              onClick={() => navigate('/')}
              className="border-slate-300 text-slate-700 hover:bg-slate-50"
            >
              New Search
            </Button>
          </div>
        </div>
      </header>

      {/* Results Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {error ? (
          <Card className="max-w-2xl mx-auto text-center">
            <CardContent className="py-12">
              <p className="text-red-600 mb-4">{error}</p>
              <Button onClick={() => navigate('/')} variant="outline">
                Back to Search
              </Button>
            </CardContent>
          </Card>
        ) : results && (
          <>
            {/* Search Info */}
            <div className="mb-8">
              <h2 className="text-3xl font-bold text-slate-900 mb-2">
                Price Comparison for "{results.product_name}"
              </h2>
              <p className="text-slate-600">
                Found {results.prices.length} results in {results.country}
              </p>
            </div>

            {/* Price Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {results.prices.map((price, index) => (
                <Card 
                  key={index}
                  className={`hover:shadow-lg transition-all duration-300 border-0 bg-white/90 backdrop-blur-sm ${
                    index === 0 && price.availability === 'In Stock' 
                      ? 'ring-2 ring-green-500 ring-offset-2' 
                      : ''
                  }`}
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <span className="text-2xl">{price.logo}</span>
                        <div>
                          <CardTitle className="text-lg text-slate-800">
                            {price.platform}
                          </CardTitle>
                          {index === 0 && price.availability === 'In Stock' && (
                            <Badge className="bg-green-100 text-green-800 hover:bg-green-100">
                              Best Price
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="text-center">
                      <div className="text-3xl font-bold text-slate-900 mb-1">
                        {formatPrice(price.price, price.currency)}
                      </div>
                      <Badge 
                        variant={price.availability === 'In Stock' ? 'default' : 'secondary'}
                        className={
                          price.availability === 'In Stock' 
                            ? 'bg-green-100 text-green-800 hover:bg-green-100' 
                            : 'bg-red-100 text-red-800 hover:bg-red-100'
                        }
                      >
                        {price.availability}
                      </Badge>
                    </div>
                    
                    {price.rating && (
                      <div className="flex items-center justify-center space-x-2 text-sm text-slate-600">
                        <div className="flex items-center space-x-1">
                          <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                          <span>{price.rating}</span>
                        </div>
                        <span>•</span>
                        <span>{price.reviews_count} reviews</span>
                      </div>
                    )}
                    
                    <Button 
                      className="w-full bg-gradient-to-r from-indigo-500 to-blue-600 hover:from-indigo-600 hover:to-blue-700 text-white"
                      onClick={() => window.open(price.product_url, '_blank')}
                      disabled={price.availability !== 'In Stock'}
                    >
                      <ExternalLink className="h-4 w-4 mr-2" />
                      {price.availability === 'In Stock' ? 'View Product' : 'Out of Stock'}
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Summary */}
            <div className="mt-12">
              <Card className="bg-gradient-to-r from-indigo-500 to-blue-600 text-white border-0">
                <CardContent className="py-8">
                  <div className="text-center">
                    <h3 className="text-2xl font-bold mb-4">Price Summary</h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                      <div>
                        <div className="text-3xl font-bold mb-2">
                          {formatPrice(Math.min(...results.prices.filter(p => p.availability === 'In Stock').map(p => p.price)), 'USD')}
                        </div>
                        <div className="text-indigo-100">Lowest Price</div>
                      </div>
                      <div>
                        <div className="text-3xl font-bold mb-2">
                          {formatPrice(Math.max(...results.prices.filter(p => p.availability === 'In Stock').map(p => p.price)), 'USD')}
                        </div>
                        <div className="text-indigo-100">Highest Price</div>
                      </div>
                      <div>
                        <div className="text-3xl font-bold mb-2">
                          {formatPrice(
                            Math.max(...results.prices.filter(p => p.availability === 'In Stock').map(p => p.price)) - 
                            Math.min(...results.prices.filter(p => p.availability === 'In Stock').map(p => p.price)), 
                            'USD'
                          )}
                        </div>
                        <div className="text-indigo-100">You Save</div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </>
        )}
      </main>
    </div>
  );
}

export default App;