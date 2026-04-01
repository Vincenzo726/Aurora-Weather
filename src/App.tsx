import React, { useState, useEffect, useRef } from 'react';
import { 
  Search, 
  MapPin, 
  Home, 
  Bookmark, 
  User, 
  Settings, 
  Wind, 
  Droplets, 
  Eye, 
  Thermometer, 
  Sun, 
  Sunrise, 
  Sunset,
  Cloud,
  CloudRain,
  CloudLightning,
  Snowflake,
  AlertCircle,
  Plus,
  Trash2,
  Moon,
  Navigation,
  RefreshCcw
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import * as L from 'leaflet';

// --- Types ---
interface WeatherData {
  name: string;
  main: {
    temp: number;
    pressure: number;
    humidity: number;
  };
  weather: {
    main: string;
    description: string;
    icon: string;
  }[];
  wind: {
    speed: number;
  };
  visibility: number;
  coord: {
    lat: number;
    lon: number;
  };
  sys: {
    sunrise: number;
    sunset: number;
  };
}

interface AirQualityData {
  list: {
    main: {
      aqi: number;
    };
  }[];
}

// --- Constants ---
const API_KEY = 'd5989c94102e24d7052cb528a5519e2d'; // User to replace
const BASE_URL = 'https://api.openweathermap.org/data/2.5';

// --- Components ---

const GlassCard = ({ children, className = "" }: { children: React.ReactNode, className?: string }) => (
  <div className={`backdrop-blur-xl bg-white/10 border border-white/20 rounded-3xl p-4 shadow-xl ${className}`}>
    {children}
  </div>
);

const NavItem = ({ active, icon: Icon, label, onClick }: { active: boolean, icon: any, label: string, onClick: () => void }) => (
  <button 
    onClick={onClick}
    className={`flex flex-col items-center justify-center gap-1 transition-all duration-300 ${active ? 'text-white' : 'text-white/40'}`}
  >
    <div className={`p-2 rounded-xl transition-all duration-300 ${active ? 'bg-gradient-to-br from-indigo-500 to-purple-600 shadow-lg shadow-indigo-500/30' : ''}`}>
      <Icon size={20} />
    </div>
    <span className="text-[10px] font-medium uppercase tracking-wider">{label}</span>
  </button>
);

export default function App() {
  const [activeTab, setActiveTab] = useState('home');
  const [searchQuery, setSearchQuery] = useState('');
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [aqi, setAqi] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedLocations, setSavedLocations] = useState<string[]>([]);
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [lastAttempt, setLastAttempt] = useState<{ type: 'city' | 'coords', value: any } | null>(null);
  const mapRef = useRef<HTMLDivElement>(null);
  const leafletMap = useRef<L.Map | null>(null);

  // Initialize
  useEffect(() => {
    const saved = localStorage.getItem('savedLocations');
    if (saved) setSavedLocations(JSON.parse(saved));
    
    const theme = localStorage.getItem('theme');
    if (theme === 'light') setIsDarkMode(false);

    // Default location
    fetchWeather('London');
  }, []);

  // Map Effect
  useEffect(() => {
    if (activeTab === 'home' && weather && mapRef.current) {
      if (!leafletMap.current) {
        leafletMap.current = L.map(mapRef.current, {
          zoomControl: false,
          attributionControl: false
        }).setView([weather.coord.lat, weather.coord.lon], 10);

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(leafletMap.current);
      } else {
        leafletMap.current.setView([weather.coord.lat, weather.coord.lon], 10);
      }

      // Clear existing markers
      leafletMap.current.eachLayer((layer) => {
        if (layer instanceof L.Marker) {
          leafletMap.current?.removeLayer(layer);
        }
      });

      const customIcon = L.divIcon({
        className: 'custom-div-icon',
        html: `<div class="bg-indigo-600 text-white px-2 py-1 rounded-lg text-xs font-bold shadow-lg border border-white/20 whitespace-nowrap">${Math.round(weather.main.temp)}°C</div>`,
        iconSize: [40, 20],
        iconAnchor: [20, 10]
      });

      L.marker([weather.coord.lat, weather.coord.lon], { icon: customIcon }).addTo(leafletMap.current);
    }
  }, [activeTab, weather]);

  const fetchWeather = async (city: string) => {
    setLoading(true);
    setError(null);
    setLastAttempt({ type: 'city', value: city });
    try {
      const res = await fetch(`${BASE_URL}/weather?q=${city}&units=metric&appid=${API_KEY}`);
      if (res.status === 401) throw new Error('Invalid API key. Please check your OpenWeatherMap key.');
      if (res.status === 404) throw new Error('City not found. Please try another name.');
      if (res.status === 429) throw new Error('API limit reached. Please try again later.');
      if (!res.ok) throw new Error('Failed to fetch weather data. Please try again.');
      
      const data: WeatherData = await res.json();
      setWeather(data);
      
      // Fetch AQI
      const aqiRes = await fetch(`${BASE_URL}/air_pollution?lat=${data.coord.lat}&lon=${data.coord.lon}&appid=${API_KEY}`);
      if (aqiRes.ok) {
        const aqiData: AirQualityData = await aqiRes.json();
        setAqi(aqiData.list[0].main.aqi);
      }
      
      setActiveTab('home');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchWeatherByCoords = async (lat: number, lon: number) => {
    setLoading(true);
    setError(null);
    setLastAttempt({ type: 'coords', value: { lat, lon } });
    try {
      const res = await fetch(`${BASE_URL}/weather?lat=${lat}&lon=${lon}&units=metric&appid=${API_KEY}`);
      if (res.status === 401) throw new Error('Invalid API key. Please check your OpenWeatherMap key.');
      if (res.status === 429) throw new Error('API limit reached. Please try again later.');
      if (!res.ok) throw new Error('Location not found. Please try again.');
      
      const data: WeatherData = await res.json();
      setWeather(data);
      
      const aqiRes = await fetch(`${BASE_URL}/air_pollution?lat=${lat}&lon=${lon}&appid=${API_KEY}`);
      if (aqiRes.ok) {
        const aqiData: AirQualityData = await aqiRes.json();
        setAqi(aqiData.list[0].main.aqi);
      }
      
      setActiveTab('home');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRetry = () => {
    if (!lastAttempt) return;
    if (lastAttempt.type === 'city') {
      fetchWeather(lastAttempt.value);
    } else {
      fetchWeatherByCoords(lastAttempt.value.lat, lastAttempt.value.lon);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      fetchWeather(searchQuery);
      setSearchQuery('');
    }
  };

  const handleUseLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          fetchWeatherByCoords(position.coords.latitude, position.coords.longitude);
        },
        () => setError('Geolocation permission denied')
      );
    } else {
      setError('Geolocation not supported');
    }
  };

  const toggleSaveLocation = (city: string) => {
    let newSaved;
    if (savedLocations.includes(city)) {
      newSaved = savedLocations.filter(c => c !== city);
    } else {
      newSaved = [...savedLocations, city];
    }
    setSavedLocations(newSaved);
    localStorage.setItem('savedLocations', JSON.stringify(newSaved));
  };

  const getAISuggestion = () => {
    if (!weather) return "";
    const condition = weather.weather[0].main.toLowerCase();
    const temp = weather.main.temp;
    const wind = weather.wind.speed;

    if (condition.includes('rain')) return "Carry an umbrella ☔";
    if (temp > 30) return "Stay hydrated 🥤";
    if (wind > 10) return "It's a windy day 🌬️";
    if (condition.includes('clear')) return "Perfect day for a walk ☀️";
    return "Have a great day! ✨";
  };

  const getAQIDescription = (index: number | null) => {
    if (index === null) return "N/A";
    const levels = ["Good", "Fair", "Moderate", "Poor", "Very Poor"];
    return levels[index - 1] || "Unknown";
  };

  const formatTime = (timestamp: number) => {
    return new Date(timestamp * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const getWeatherIcon = (main: string) => {
    switch (main.toLowerCase()) {
      case 'clouds': return <Cloud className="text-blue-200" size={48} />;
      case 'rain': return <CloudRain className="text-blue-400" size={48} />;
      case 'thunderstorm': return <CloudLightning className="text-yellow-400" size={48} />;
      case 'snow': return <Snowflake className="text-white" size={48} />;
      default: return <Sun className="text-yellow-300" size={48} />;
    }
  };

  return (
    <div className={`min-h-screen flex justify-center items-center p-0 sm:p-4 transition-colors duration-500 ${isDarkMode ? 'bg-[#0a0a1a]' : 'bg-slate-100'}`}>
      <div className={`w-full max-w-[400px] h-[100vh] sm:h-[850px] relative overflow-hidden flex flex-col shadow-2xl sm:rounded-[3rem] transition-all duration-500 ${isDarkMode ? 'bg-gradient-to-b from-[#1a1a3a] to-[#0a0a1a] text-white' : 'bg-gradient-to-b from-blue-400 to-blue-200 text-slate-800'}`}>
        
        {/* Background Decorative Elements */}
        <div className="absolute top-[-10%] right-[-10%] w-64 h-64 bg-purple-600/20 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-[20%] left-[-10%] w-48 h-48 bg-indigo-600/20 rounded-full blur-3xl pointer-events-none"></div>

        {/* Header / Search (Only on certain tabs) */}
        {activeTab !== 'location' && (
          <div className="p-6 pb-2 flex justify-between items-center z-10">
            <div className="flex items-center gap-2">
              <MapPin size={18} className="text-indigo-400" />
              <span className="font-semibold tracking-tight">{weather?.name || 'Loading...'}</span>
            </div>
            <button 
              onClick={() => toggleSaveLocation(weather?.name || '')}
              className={`p-2 rounded-full transition-all ${savedLocations.includes(weather?.name || '') ? 'text-yellow-400' : 'text-white/40'}`}
            >
              <Bookmark size={20} fill={savedLocations.includes(weather?.name || '') ? 'currentColor' : 'none'} />
            </button>
          </div>
        )}

        {/* Main Content Area */}
        <div className="flex-1 overflow-y-auto px-6 pb-24 z-10 custom-scrollbar">
          <AnimatePresence mode="wait">
            
            {/* HOME SCREEN */}
            {activeTab === 'home' && (
              <motion.div 
                key="home"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-6 pt-4"
              >
                {error && !loading ? (
                  <div className="flex flex-col items-center justify-center py-20 space-y-6">
                    <div className="p-6 bg-red-500/10 border border-red-500/20 rounded-3xl flex flex-col items-center gap-4 text-center w-full">
                      <div className="p-3 bg-red-500/20 rounded-2xl text-red-400">
                        <AlertCircle size={32} />
                      </div>
                      <div className="space-y-1">
                        <h3 className="font-bold text-lg text-red-300">Something went wrong</h3>
                        <p className="text-sm text-red-200/60">{error}</p>
                      </div>
                      <button 
                        onClick={handleRetry}
                        className="flex items-center gap-2 px-6 py-2.5 bg-red-500 hover:bg-red-600 text-white rounded-xl font-bold transition-all active:scale-95"
                      >
                        <RefreshCcw size={18} />
                        Try Again
                      </button>
                    </div>
                  </div>
                ) : weather ? (
                  <>
                    <div className="text-center space-y-2">
                      <div className="flex justify-center py-4 animate-pulse">
                        {getWeatherIcon(weather.weather[0].main)}
                      </div>
                      <h1 className="text-7xl font-light tracking-tighter">
                        {Math.round(weather.main.temp)}<span className="text-4xl">°C</span>
                      </h1>
                      <p className="text-xl font-medium opacity-80 capitalize">
                        {weather.weather[0].description}
                      </p>
                      <div className="inline-block px-4 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/10 text-sm font-medium">
                        {getAISuggestion()}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <GlassCard className="flex items-center gap-3">
                        <div className="p-2 bg-blue-500/20 rounded-xl text-blue-400">
                          <Wind size={20} />
                        </div>
                        <div>
                          <p className="text-[10px] uppercase opacity-50 font-bold">Wind</p>
                          <p className="font-semibold">{weather.wind.speed} km/h</p>
                        </div>
                      </GlassCard>
                      <GlassCard className="flex items-center gap-3">
                        <div className="p-2 bg-cyan-500/20 rounded-xl text-cyan-400">
                          <Droplets size={20} />
                        </div>
                        <div>
                          <p className="text-[10px] uppercase opacity-50 font-bold">Humidity</p>
                          <p className="font-semibold">{weather.main.humidity}%</p>
                        </div>
                      </GlassCard>
                      <GlassCard className="flex items-center gap-3">
                        <div className="p-2 bg-indigo-500/20 rounded-xl text-indigo-400">
                          <Thermometer size={20} />
                        </div>
                        <div>
                          <p className="text-[10px] uppercase opacity-50 font-bold">Pressure</p>
                          <p className="font-semibold">{weather.main.pressure} hPa</p>
                        </div>
                      </GlassCard>
                      <GlassCard className="flex items-center gap-3">
                        <div className="p-2 bg-purple-500/20 rounded-xl text-purple-400">
                          <Eye size={20} />
                        </div>
                        <div>
                          <p className="text-[10px] uppercase opacity-50 font-bold">Visibility</p>
                          <p className="font-semibold">{(weather.visibility / 1000).toFixed(1)} km</p>
                        </div>
                      </GlassCard>
                    </div>

                    <GlassCard className="space-y-4">
                      <div className="flex justify-between items-center">
                        <h3 className="text-sm font-bold uppercase tracking-widest opacity-60">UV Index & Air</h3>
                        <span className="text-xs font-bold px-2 py-0.5 bg-green-500/20 text-green-400 rounded-md">
                          {getAQIDescription(aqi)}
                        </span>
                      </div>
                      <div className="h-2 w-full bg-white/10 rounded-full overflow-hidden">
                        <div className="h-full w-[40%] bg-gradient-to-r from-green-400 via-yellow-400 to-red-500"></div>
                      </div>
                      <div className="flex justify-between pt-2">
                        <div className="flex items-center gap-2">
                          <Sunrise size={16} className="text-orange-400" />
                          <div>
                            <p className="text-[9px] uppercase opacity-50">Sunrise</p>
                            <p className="text-xs font-bold">{formatTime(weather.sys.sunrise)}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Sunset size={16} className="text-indigo-400" />
                          <div>
                            <p className="text-[9px] uppercase opacity-50">Sunset</p>
                            <p className="text-xs font-bold">{formatTime(weather.sys.sunset)}</p>
                          </div>
                        </div>
                      </div>
                    </GlassCard>

                    <div className="space-y-3">
                      <h3 className="text-sm font-bold uppercase tracking-widest opacity-60">Live Map</h3>
                      <div 
                        ref={mapRef} 
                        className="h-48 w-full rounded-3xl overflow-hidden border border-white/10 shadow-inner z-0"
                      ></div>
                    </div>
                  </>
                ) : (
                  <div className="h-full flex items-center justify-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-indigo-500"></div>
                  </div>
                )}
              </motion.div>
            )}

            {/* LOCATION SCREEN */}
            {activeTab === 'location' && (
              <motion.div 
                key="location"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="space-y-8 pt-12"
              >
                <div className="text-center space-y-2">
                  <h2 className="text-3xl font-bold">Find Location</h2>
                  <p className="text-white/60">Search for a city or use your GPS</p>
                </div>

                <form onSubmit={handleSearch} className="relative">
                  <input 
                    type="text" 
                    placeholder="Enter city name..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-white/10 border border-white/20 rounded-2xl py-4 px-6 pl-12 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                  />
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40" size={20} />
                </form>

                <button 
                  onClick={handleUseLocation}
                  className="w-full flex items-center justify-center gap-3 bg-gradient-to-r from-indigo-600 to-purple-600 py-4 rounded-2xl font-bold shadow-lg shadow-indigo-600/30 active:scale-95 transition-transform"
                >
                  <Navigation size={20} />
                  Use Current Location
                </button>

                {error && (
                  <div className="flex flex-col items-center gap-4 p-6 bg-red-500/10 border border-red-500/20 rounded-3xl text-center">
                    <div className="flex items-center gap-3 text-red-300 text-sm font-medium">
                      <AlertCircle size={18} />
                      {error}
                    </div>
                    <button 
                      onClick={handleRetry}
                      className="flex items-center gap-2 px-4 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-300 rounded-xl text-sm font-bold transition-all"
                    >
                      <RefreshCcw size={14} />
                      Retry
                    </button>
                  </div>
                )}

                <div className="space-y-4">
                  <h3 className="text-sm font-bold uppercase tracking-widest opacity-60">Quick Access</h3>
                  <div className="grid grid-cols-2 gap-3">
                    {['New York', 'Tokyo', 'Paris', 'London'].map(city => (
                      <button 
                        key={city}
                        onClick={() => fetchWeather(city)}
                        className="p-4 bg-white/5 border border-white/10 rounded-2xl text-left hover:bg-white/10 transition-colors"
                      >
                        {city}
                      </button>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}

            {/* SAVED LOCATIONS SCREEN */}
            {activeTab === 'saved' && (
              <motion.div 
                key="saved"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.05 }}
                className="space-y-6 pt-4"
              >
                <div className="flex justify-between items-center">
                  <h2 className="text-2xl font-bold">Saved Places</h2>
                  <button onClick={() => setActiveTab('location')} className="p-2 bg-white/10 rounded-xl text-indigo-400">
                    <Plus size={20} />
                  </button>
                </div>

                {savedLocations.length > 0 ? (
                  <div className="space-y-4">
                    {savedLocations.map(city => (
                      <div key={city} className="group relative">
                        <button 
                          onClick={() => fetchWeather(city)}
                          className="w-full flex justify-between items-center p-5 bg-white/10 border border-white/10 rounded-3xl hover:bg-white/15 transition-all"
                        >
                          <div className="flex items-center gap-4">
                            <div className="p-3 bg-indigo-500/20 rounded-2xl text-indigo-400">
                              <MapPin size={24} />
                            </div>
                            <div className="text-left">
                              <h4 className="font-bold text-lg">{city}</h4>
                              <p className="text-xs opacity-50">Tap to view weather</p>
                            </div>
                          </div>
                          <Thermometer size={20} className="text-white/20" />
                        </button>
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleSaveLocation(city);
                          }}
                          className="absolute -right-2 -top-2 p-2 bg-red-500 text-white rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-20 opacity-40 space-y-4">
                    <Bookmark size={64} />
                    <p className="text-center font-medium">No saved locations yet.<br/>Search and bookmark your favorites!</p>
                  </div>
                )}
              </motion.div>
            )}

            {/* PROFILE SCREEN */}
            {activeTab === 'profile' && (
              <motion.div 
                key="profile"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-8 pt-12"
              >
                <div className="flex flex-col items-center space-y-4">
                  <div className="relative">
                    <div className="w-32 h-32 rounded-full p-1 bg-gradient-to-tr from-indigo-500 to-purple-600">
                      <img 
                        src="https://picsum.photos/seed/user/200" 
                        alt="Profile" 
                        className="w-full h-full rounded-full object-cover border-4 border-[#1a1a3a]"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <div className="absolute bottom-1 right-1 w-8 h-8 bg-green-500 border-4 border-[#1a1a3a] rounded-full"></div>
                  </div>
                  <div className="text-center">
                    <h2 className="text-2xl font-bold">Boluwatife Adek</h2>
                    <p className="text-white/50 text-sm">boluwatifeadek1@gmail.com</p>
                  </div>
                </div>

                <div className="space-y-3">
                  <GlassCard className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-indigo-500/20 rounded-xl text-indigo-400">
                        <Bookmark size={18} />
                      </div>
                      <span className="font-medium">My Collections</span>
                    </div>
                    <span className="text-xs bg-white/10 px-2 py-1 rounded-md">{savedLocations.length}</span>
                  </GlassCard>
                  <GlassCard className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-purple-500/20 rounded-xl text-purple-400">
                        <Navigation size={18} />
                      </div>
                      <span className="font-medium">Recent Activity</span>
                    </div>
                    <span className="text-xs text-white/40">2h ago</span>
                  </GlassCard>
                </div>

                <button className="w-full py-4 rounded-2xl border border-white/10 text-red-400 font-bold hover:bg-red-500/10 transition-colors">
                  Sign Out
                </button>
              </motion.div>
            )}

            {/* SETTINGS SCREEN */}
            {activeTab === 'settings' && (
              <motion.div 
                key="settings"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6 pt-4"
              >
                <h2 className="text-2xl font-bold">Settings</h2>

                <div className="space-y-4">
                  <h3 className="text-xs font-bold uppercase tracking-widest opacity-40">Appearance</h3>
                  <GlassCard className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      {isDarkMode ? <Moon size={20} className="text-indigo-400" /> : <Sun size={20} className="text-yellow-400" />}
                      <span className="font-medium">Dark Mode</span>
                    </div>
                    <button 
                      onClick={() => {
                        const newMode = !isDarkMode;
                        setIsDarkMode(newMode);
                        localStorage.setItem('theme', newMode ? 'dark' : 'light');
                      }}
                      className={`w-12 h-6 rounded-full transition-colors relative ${isDarkMode ? 'bg-indigo-600' : 'bg-slate-300'}`}
                    >
                      <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${isDarkMode ? 'left-7' : 'left-1'}`}></div>
                    </button>
                  </GlassCard>

                  <h3 className="text-xs font-bold uppercase tracking-widest opacity-40">Units</h3>
                  <div className="grid grid-cols-2 gap-3">
                    <button className="p-4 bg-indigo-600 rounded-2xl font-bold">Celsius (°C)</button>
                    <button className="p-4 bg-white/5 border border-white/10 rounded-2xl font-bold opacity-50">Fahrenheit (°F)</button>
                  </div>

                  <h3 className="text-xs font-bold uppercase tracking-widest opacity-40">About</h3>
                  <GlassCard className="space-y-4">
                    <div className="flex justify-between items-center text-sm">
                      <span className="opacity-60">Version</span>
                      <span className="font-mono">1.0.4-beta</span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                      <span className="opacity-60">Data Source</span>
                      <span className="text-indigo-400">OpenWeatherMap</span>
                    </div>
                    <div className="pt-2 border-t border-white/5 text-[10px] text-center opacity-30">
                      © 2026 SkyCast AI. All rights reserved.
                    </div>
                  </GlassCard>
                </div>
              </motion.div>
            )}

          </AnimatePresence>
        </div>

        {/* Bottom Navigation */}
        <div className="absolute bottom-0 left-0 right-0 p-6 pt-2 z-20">
          <div className="backdrop-blur-2xl bg-white/10 border border-white/20 rounded-[2.5rem] p-2 flex justify-around items-center shadow-2xl">
            <NavItem active={activeTab === 'location'} icon={Search} label="Find" onClick={() => setActiveTab('location')} />
            <NavItem active={activeTab === 'home'} icon={Home} label="Home" onClick={() => setActiveTab('home')} />
            <NavItem active={activeTab === 'saved'} icon={Bookmark} label="Saved" onClick={() => setActiveTab('saved')} />
            <NavItem active={activeTab === 'profile'} icon={User} label="Profile" onClick={() => setActiveTab('profile')} />
            <NavItem active={activeTab === 'settings'} icon={Settings} label="Setup" onClick={() => setActiveTab('settings')} />
          </div>
        </div>

        {/* Loading Overlay */}
        {loading && (
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center">
            <div className="bg-white/10 p-6 rounded-3xl border border-white/20 flex flex-col items-center gap-4">
              <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-indigo-500"></div>
              <p className="text-sm font-medium">Fetching Weather...</p>
            </div>
          </div>
        )}

      </div>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 0px;
        }
        .custom-div-icon {
          background: transparent;
          border: none;
        }
        @keyframes pulse {
          0%, 100% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.05); opacity: 0.8; }
        }
        .animate-pulse {
          animation: pulse 3s infinite ease-in-out;
        }
      `}</style>
    </div>
  );
}
