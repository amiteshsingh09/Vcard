"use client";

import React, { useState } from 'react';

// Simple hash function for basic data obfuscation
const simpleHash = (str) => {
  let hash = 0;
  if (str.length === 0) return hash;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return Math.abs(hash).toString(36);
};

// Encode data with simple encryption
const encodeData = (data) => {
  const jsonString = JSON.stringify(data);
  const encoded = btoa(jsonString); // Base64 encoding
  const hash = simpleHash(encoded);
  return { encoded, hash };
};

// Decode data
const decodeData = (encodedData, expectedHash) => {
  try {
    if (simpleHash(encodedData) !== expectedHash) {
      throw new Error('Data integrity check failed');
    }
    const decoded = atob(encodedData);
    return JSON.parse(decoded);
  } catch (error) {
    console.error('Failed to decode data:', error);
    return null;
  }
};

// Storage utility functions
const StorageUtils = {
  // Save user data to localStorage
  saveUserData: (userData) => {
    try {
      const { encoded, hash } = encodeData(userData);
      localStorage.setItem('myib_user_data', encoded);
      localStorage.setItem('myib_user_hash', hash);
      localStorage.setItem('myib_login_time', Date.now().toString());
      console.log('User data saved successfully');
      return true;
    } catch (error) {
      console.error('Failed to save user data:', error);
      return false;
    }
  },

  // Get user data from localStorage
  getUserData: () => {
    try {
      const encodedData = localStorage.getItem('myib_user_data');
      const hash = localStorage.getItem('myib_user_hash');

      if (!encodedData || !hash) {
        return null;
      }

      return decodeData(encodedData, hash);
    } catch (error) {
      console.error('Failed to retrieve user data:', error);
      return null;
    }
  },

  // Check if user is logged in
  isLoggedIn: () => {
    const userData = StorageUtils.getUserData();
    const loginTime = localStorage.getItem('myib_login_time');

    if (!userData || !loginTime) {
      return false;
    }

    // Check if login is within last 24 hours (optional expiry)
    const now = Date.now();
    const loginTimestamp = parseInt(loginTime);
    const twentyFourHours = 24 * 60 * 60 * 1000;

    return (now - loginTimestamp) < twentyFourHours;
  },

  // Clear user data (logout)
  clearUserData: () => {
    try {
      localStorage.removeItem('myib_user_data');
      localStorage.removeItem('myib_user_hash');
      localStorage.removeItem('myib_login_time');
      console.log('User data cleared successfully');
      return true;
    } catch (error) {
      console.error('Failed to clear user data:', error);
      return false;
    }
  },

  // Get specific user info
  getCurrentUser: () => {
    const userData = StorageUtils.getUserData();
    if (!userData || !userData.Data) return null;

    return {
      id: userData.Data.Employee.Id,
      name: userData.Data.Employee.Name,
      personNumber: userData.Data.Employee.PersonNumber,
      email: userData.Data.Employee.Email,
      AccessLevel: userData.Data.Employee.AccessLevel,
      department: userData.Data.Employee.Department,
      location: userData.Data.Location,
      photoUrl: userData.Data.PhotoUrl,
      reportingOfficer: userData.Data.RO,
      modules: userData.Data.Modules,
      permissions: userData.Data.Permissions,
      roles: userData.Data.Roles
    };
  }
};

const LoginScreen = ({ onLogin }) => {
  const [formData, setFormData] = useState({
    CurrentUsername: '',
    Password: ''
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Check if user is already logged in on component mount
  React.useEffect(() => {
    if (StorageUtils.isLoggedIn()) {
      const userData = StorageUtils.getCurrentUser();
      console.log('User already logged in:', userData);
      // Optionally auto-login the user
      // onLogin(true);
    }
  }, []);

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
    if (error) setError('');
  };

  const handleLogin = (e) => {
    e.preventDefault();
    onLogin(true);
  };

  // Demo function to show how to use stored data
  const handleDemoDataAccess = () => {
    const userData = StorageUtils.getUserData();
    const currentUser = StorageUtils.getCurrentUser();

    console.log('Full user data from storage:', userData);
    console.log('Current user info:', currentUser);

    if (currentUser) {
      alert(`Welcome ${currentUser.name}!\nDesignation: ${currentUser.AccessLevel}\nDepartment: ${currentUser.department}`);
    } else {
      alert('No user data found. Please login first.');
    }
  };

  // Floating business cards data
  const businessCards = [
    { name: "John Smith", title: "CEO", company: "TechCorp", color: "from-blue-500 to-blue-700", delay: "0s" },
    { name: "Sarah Johnson", title: "Marketing Director", company: "InnovateHub", color: "from-purple-500 to-purple-700", delay: "2s" },
    { name: "Michael Chen", title: "Lead Developer", company: "CodeCraft", color: "from-green-500 to-green-700", delay: "4s" },
    { name: "Emily Davis", title: "Design Manager", company: "CreativeSpace", color: "from-pink-500 to-pink-700", delay: "1s" },
    { name: "David Wilson", title: "Sales Executive", company: "GrowthLab", color: "from-orange-500 to-orange-700", delay: "3s" },
    { name: "Lisa Brown", title: "Product Manager", company: "NextGen", color: "from-teal-500 to-teal-700", delay: "5s" },
    { name: "Alex Rodriguez", title: "Data Analyst", company: "InsightCorp", color: "from-cyan-500 to-cyan-700", delay: "1.5s" },
    { name: "Jessica Wong", title: "HR Manager", company: "PeopleFirst", color: "from-indigo-500 to-indigo-700", delay: "3.5s" },
    { name: "Ryan Taylor", title: "Operations Lead", company: "Streamline", color: "from-amber-500 to-amber-700", delay: "2.5s" },
    { name: "Maria Garcia", title: "Finance Director", company: "CapitalFlow", color: "from-emerald-500 to-emerald-700", delay: "4.5s" },
    { name: "Kevin Park", title: "Tech Lead", company: "InnovateTech", color: "from-violet-500 to-violet-700", delay: "1.2s" },
    { name: "Amanda Lee", title: "Strategy Consultant", company: "ThinkForward", color: "from-rose-500 to-rose-700", delay: "3.8s" }
  ];

  return (
    <div className="min-h-screen relative overflow-hidden bg-gradient-to-br from-slate-900 via-gray-900 to-black">
      {/* Animated Business Cards Background */}
      <div className="absolute inset-0 opacity-20 z-0">
        {businessCards.map((card, index) => (
          <div
            key={index}
            className={`absolute animate-float-slow bg-gradient-to-br ${card.color} rounded-xl p-4 shadow-2xl w-64 h-40 transform rotate-12 hover:rotate-0 transition-transform duration-500`}
            style={{
              left: `${10 + Math.random() * 70}%`,
              top: `${10 + Math.random() * 70}%`,
              animationDelay: card.delay,
              animationDuration: `${8 + Math.random() * 4}s`,
              zIndex: index % 2 === 0 ? -1 : 1
            }}
          >
            <div className="text-white">
              <div className="flex items-center justify-between mb-3">
                <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center">
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="w-6 h-6 bg-white/10 rounded"></div>
              </div>
              <h3 className="font-bold text-sm">{card.name}</h3>
              <p className="text-xs opacity-80">{card.title}</p>
              <p className="text-xs opacity-60 mt-1">{card.company}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Grid Pattern Overlay */}
      <div className="absolute inset-0 opacity-5">
        <div className="w-full h-full" style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.1'%3E%3Ccircle cx='7' cy='7' r='2'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
        }}></div>
      </div>

      {/* Main Content */}
      <div className="relative z-20 h-screen flex items-center justify-center p-3 sm:p-4 lg:p-6">
        <div className="w-full max-w-sm sm:max-w-md lg:max-w-lg">

          {/* Unified Login Container */}
          <div className="relative">
            {/* Glassmorphism backdrop */}
            <div className="absolute inset-0 bg-gradient-to-br from-white/20 via-white/10 to-white/5 backdrop-blur-xl rounded-3xl border border-white/20 shadow-2xl"></div>

            {/* Inner glow effect */}
            <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 via-purple-500/10 to-transparent rounded-3xl"></div>

            <div className="relative z-10 p-4 sm:p-6 lg:p-8 space-y-3 sm:space-y-4 lg:space-y-6">

              {/* Corporate Header */}
              <div className="text-center mb-2 sm:mb-3">
                <div className="inline-flex items-center justify-center w-10 h-10 sm:w-12 sm:h-12 lg:w-16 lg:h-16 bg-gradient-to-r from-blue-600 via-purple-600 to-blue-800 rounded-lg sm:rounded-xl mb-2 sm:mb-3 lg:mb-4 shadow-2xl border border-white/10">
                  <svg className="w-5 h-5 sm:w-6 sm:h-6 lg:w-8 lg:h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                  </svg>
                </div>
                <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-white mb-1 sm:mb-2 tracking-tight">
                  <span className="bg-gradient-to-r from-blue-400 via-purple-400 to-blue-300 bg-clip-text text-transparent">
                    Business Portal
                  </span>
                </h1>
                <p className="text-gray-300 text-xs sm:text-sm lg:text-base font-medium mb-2 sm:mb-3 lg:mb-4">
                  Professional Credential Management System
                </p>
                <div className="flex items-center justify-center gap-2">
                  <div className="h-px w-4 sm:w-6 bg-gradient-to-r from-transparent to-blue-400"></div>
                  <div className="w-1 h-1 sm:w-1.5 sm:h-1.5 bg-blue-400 rounded-full"></div>
                  <div className="h-px w-4 sm:w-6 bg-gradient-to-l from-transparent to-blue-400"></div>
                </div>
              </div>

              {/* Error Message */}
              {error && (
                <div className="p-2 sm:p-3 bg-red-500/20 border border-red-400/40 rounded-lg backdrop-blur-sm">
                  <div className="flex items-center gap-2">
                    <div className="w-5 h-5 sm:w-6 sm:h-6 bg-red-500/30 rounded-full flex items-center justify-center flex-shrink-0">
                      <svg className="w-3 h-3 sm:w-4 sm:h-4 text-red-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <p className="text-red-200 font-medium text-xs sm:text-sm">
                      {error}
                    </p>
                  </div>
                </div>
              )}

              {/* Username Field */}
              <div className="space-y-1 sm:space-y-2">
                <label className="flex items-center gap-1 sm:gap-2 text-white/90 font-semibold text-xs tracking-wide">
                  <svg className="w-3 h-3 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                  USERNAME
                </label>
                <div className="relative group">
                  <input
                    type="text"
                    value={formData.CurrentUsername}
                    onChange={(e) => handleInputChange('CurrentUsername', e.target.value)}
                    className="w-full px-3 py-2 sm:px-4 sm:py-3 bg-white/10 border border-white/20 rounded-lg focus:ring-2 focus:ring-blue-400 focus:border-blue-400 text-white placeholder-white/40 transition-all duration-300 backdrop-blur-sm text-sm sm:text-base group-hover:bg-white/15"
                    placeholder="Enter your business ID"
                    disabled={isLoading}
                  />
                  <div className="absolute inset-0 rounded-lg bg-gradient-to-r from-blue-500/0 via-blue-500/5 to-purple-500/0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"></div>
                </div>
              </div>

              {/* Password Field */}
              <div className="space-y-1 sm:space-y-2">
                <label className="flex items-center gap-1 sm:gap-2 text-white/90 font-semibold text-xs tracking-wide">
                  <svg className="w-3 h-3 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                  PASSWORD
                </label>
                <div className="relative group">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={formData.Password}
                    onChange={(e) => handleInputChange('Password', e.target.value)}
                    className="w-full px-3 py-2 sm:px-4 sm:py-3 bg-white/10 border border-white/20 rounded-lg focus:ring-2 focus:ring-blue-400 focus:border-blue-400 text-white placeholder-white/40 transition-all duration-300 backdrop-blur-sm text-sm sm:text-base pr-10 sm:pr-12 group-hover:bg-white/15"
                    placeholder="Enter your secure password"
                    disabled={isLoading}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2 sm:right-3 top-1/2 transform -translate-y-1/2 text-white/50 hover:text-white transition-colors p-1 rounded-lg hover:bg-white/10"
                    disabled={isLoading}
                  >
                    {showPassword ? (
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.878 9.878L8.464 8.464m1.414 1.414L12 12m-3 0l1.414-1.414M21 21l-3.536-3.536m0 0L3 3" />
                      </svg>
                    ) : (
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                      </svg>
                    )}
                  </button>
                  <div className="absolute inset-0 rounded-lg bg-gradient-to-r from-blue-500/0 via-blue-500/5 to-purple-500/0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"></div>
                </div>
              </div>

              {/* Demo Data Access Button */}
              {/* <button
                type="button"
                onClick={handleDemoDataAccess}
                className="w-full py-2.5 sm:py-3 px-4 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white rounded-lg sm:rounded-xl font-medium shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-[1.02] flex items-center justify-center gap-2 text-sm sm:text-base"
              >
                <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                Test Stored Data Access
              </button> */}

              {/* Login Button */}
              <button
                type="button"
                onClick={handleLogin}
                disabled={isLoading || !formData.CurrentUsername || !formData.Password}
                className="w-full group relative overflow-hidden bg-gradient-to-r from-blue-600 via-purple-600 to-blue-700 hover:from-blue-700 hover:via-purple-700 hover:to-blue-800 text-white rounded-lg font-bold text-sm sm:text-base py-2.5 sm:py-3 px-4 sm:px-6 shadow-2xl disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 transform hover:scale-[1.02] disabled:hover:scale-100"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-white/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                <div className="relative flex items-center justify-center gap-2">
                  {isLoading ? (
                    <>
                      <svg className="animate-spin w-4 h-4 sm:w-5 sm:h-5" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      <span className="hidden sm:inline">AUTHENTICATING...</span>
                      <span className="sm:hidden">AUTHENTICATING</span>
                    </>
                  ) : (
                    <>
                      <svg className="w-4 h-4 sm:w-5 sm:h-5 group-hover:translate-x-1 transition-transform duration-200" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M8 11V7a4 4 0 118 0m-4 8v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z" />
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 12l3-3m0 0l-3-3m3 3H9" />
                      </svg>
                      <span className="hidden sm:inline">ACCESS BUSINESS PORTAL</span>
                      <span className="sm:hidden">LOGIN</span>
                    </>
                  )}
                </div>
              </button>
            </div>
          </div>


        </div>
      </div>
    </div>
  );
};

export default LoginScreen;
export { StorageUtils };