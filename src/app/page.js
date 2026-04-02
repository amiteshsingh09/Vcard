"use client";

import React, { useRef, useState } from 'react';
import QRCode from 'qrcode';
import JSZip from 'jszip';

import App from '../App';
import { StorageUtils } from './Login';

export default function Home() {
  return <App />;
}

const VCardQRGenerator = ({ onLogout }) => {
  const canvasRef = useRef(null);
  const [qrGenerated, setQrGenerated] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isDownloadingCard, setIsDownloadingCard] = useState(false);

  // Example initial state for contactInfo
  const [contactInfo, setContactInfo] = React.useState({
    firstName: '',
    lastName: '',
    email: '',
    title: '',
    organization: '',
    phone: '',
    website: 'https://www.ibgroup.co.in/',
    address: {
      street: 'Indamara',
      city: 'Rajnandgaon',
      state: 'Chhattisgarh',
      zip: '491441',
      country: 'INDIA'
    }
  });

  // Autofill contactInfo from stored user data
  React.useEffect(() => {
    const user = StorageUtils.getCurrentUser();
    if (user) {
      // Split name into first and last
      const [firstName, ...rest] = (user.name || '').split(' ');
      const lastName = rest.join(' ');
      setContactInfo((prev) => ({
        ...prev,
        firstName: firstName || '',
        lastName: lastName || '',
        email: user.email || '',
        title: user.AccessLevel || '',
        organization: user.department || '',
        // Optionally fill phone, website, address if available in user
        // phone: user.phone || '',
        // website: user.website || '',
        // address: { ...prev.address, ...user.address }
      }));
    }
  }, []);

  // Cache last generated vCard string for sync between QRs
  const [lastGeneratedVCard, setLastGeneratedVCard] = useState('');

  // Add state for phone error
  const [phoneError, setPhoneError] = useState('');

  // Validation function for Indian mobile numbers (10 digits, starts with 6-9)
  const validatePhone = (phone) => {
    return /^[6-9]\d{9}$/.test(phone);
  };

  const handleInputChange = (field, value) => {
    if (field === 'email') value = value.toLowerCase();
    if (field === 'phone') {
      // Remove non-digits
      value = value.replace(/\D/g, '');
      if (value && !validatePhone(value)) {
        setPhoneError('Enter a valid 10-digit mobile number');
      } else {
        setPhoneError('');
      }
    }
    if (field.includes('.')) {
      const [parent, child] = field.split('.');
      setContactInfo(prev => ({
        ...prev,
        [parent]: {
          ...prev[parent],
          [child]: value
        }
      }));
    } else {
      setContactInfo(prev => ({
        ...prev,
        [field]: value
      }));
    }
  };

  const generateVCard = () => {
    const vcard = [
      'BEGIN:VCARD',
      'VERSION:3.0',
      `FN:${contactInfo.firstName} ${contactInfo.lastName}`,
      `N:${contactInfo.lastName};${contactInfo.firstName};;;`,
      `ORG:IB GROUP`, // <-- Always IB GROUP
      contactInfo.title && `TITLE:${contactInfo.title}`,
      contactInfo.phone && `TEL:+91${contactInfo.phone}`,
      contactInfo.email && `EMAIL:${(contactInfo.email || '').toLowerCase()}`, // <-- always lowercased
      contactInfo.website && `URL:${contactInfo.website}`,
      (contactInfo.address.street || contactInfo.address.city || contactInfo.address.state || contactInfo.address.zip || contactInfo.address.country) &&
        `ADR:;;${contactInfo.address.street};${contactInfo.address.city};${contactInfo.address.state};${contactInfo.address.zip};${contactInfo.address.country}`,
      'END:VCARD'
    ].filter(Boolean).join('\n');

    return vcard;
  };

  const generateQRCode = async () => {
    if (!contactInfo.firstName || !contactInfo.lastName) {
      alert('Please enter at least first name and last name');
      return;
    }

    setIsLoading(true);
    setQrGenerated(false);

    try {
      // Small delay to improve UI responsiveness
      await new Promise(resolve => setTimeout(resolve, 100));

      const canvas = canvasRef.current;
      if (!canvas) throw new Error('Canvas element not found');

      const vCardData = generateVCard();
      setLastGeneratedVCard(vCardData); // Save cache here!

      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const qrSize = Math.min(200, window.innerWidth * 0.2, window.innerHeight * 0.25);

      await QRCode.toCanvas(canvas, vCardData, {
        width: qrSize,
        margin: 2,
        color: { dark: '#374151', light: '#ffffff' },
        errorCorrectionLevel: 'H'
      });

      await new Promise(resolve => setTimeout(resolve, 200));
      setQrGenerated(true);
      setIsLoading(false);
    } catch (err) {
      setIsLoading(false);
      console.error('QR Code generation error:', err);
      alert('Error generating QR code. Please try again.');
    }
  };

  const downloadQRCode = async () => {
    setIsDownloading(true);
    try {
      const tempCanvas = document.createElement('canvas');
      tempCanvas.width = 1000;
      tempCanvas.height = 1000;

      const vCardData = lastGeneratedVCard || generateVCard();

      await QRCode.toCanvas(tempCanvas, vCardData, {
        width: 1000,
        margin: 4,
        color: { dark: '#374151', light: '#ffffff' },
        errorCorrectionLevel: 'H'
      });

      tempCanvas.toBlob(blob => {
        if (!blob) {
          setIsDownloading(false);
          return;
        }
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        const filename = `${contactInfo.firstName}_${contactInfo.lastName}_qrcode.png`.toLowerCase().replace(/\s+/g, '_');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        setIsDownloading(false);
      }, 'image/png');
    } catch (err) {
      console.error('Download error:', err);
      setIsDownloading(false);
      alert('Error downloading QR code. Please try again.');
    }
  };

  const downloadVCard = async () => {
    if (!qrGenerated) {
      alert('Please generate QR code first');
      return;
    }

    setIsDownloadingCard(true);

    try {
      // --- FRONT SIDE ---
      const cardWidth = 800;
      const cardHeight = 450;
      const cardCanvas = document.createElement('canvas');
      const ctx = cardCanvas.getContext('2d');
      cardCanvas.width = cardWidth;
      cardCanvas.height = cardHeight;

      // Fill background
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, cardWidth, cardHeight);

      // DRAW LOGO (from public/assets)
      const logoImg = new window.Image();
      logoImg.src = '/assets/abisibgroup.png';

      logoImg.onload = async () => {
        // Logo
        const logoWidth = 320;
        const logoHeight = 100;
        const logoX = (cardWidth - logoWidth) / 2;
        const logoY = 20;
        ctx.drawImage(logoImg, logoX, logoY, logoWidth, logoHeight);

        // Green line
        ctx.fillStyle = '#2E8B57';
        ctx.fillRect(0, logoY + logoHeight + 10, cardWidth, 4);

        // Contact info positions
        const contentYStart = logoY + logoHeight + 40;
        const leftX = 40;
        let y = contentYStart;

        // Dynamic lines array (so we can compute dynamic height)
        const lines = [
          {
            text: `${contactInfo.firstName} ${contactInfo.lastName}`,
            font: 'bold 34px Arial',
            fillStyle: '#000',
            space: 42,
          }
        ];
        if (contactInfo.title) {
          lines.push({
            text: contactInfo.title,
            font: 'bold 22px Arial',
            fillStyle: '#444',
            space: 36,
          });
        }
        if (contactInfo.phone) {
          lines.push({
            text: `+91${contactInfo.phone}`,
            font: 'bold 20px Arial',
            fillStyle: '#555',
            space: 32,
          });
        }

        // Total info block height
        const infoBlockHeight = lines.reduce((a, b) => a + b.space, 0);

        // Draw text lines
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        lines.forEach(line => {
          ctx.font = line.font;
          ctx.fillStyle = line.fillStyle;
          ctx.fillText(line.text, leftX, y);
          y += line.space;
        });

        // Footer
        const footerY = contentYStart + 180;
        ctx.fillStyle = '#333';
        ctx.font = 'bold 16px Arial';
        ctx.textAlign = 'left';
        ctx.fillText('IB Group Corporate House', leftX, footerY);
        ctx.font = '16px Arial';

        // Address line first
        ctx.fillText(
          'Indamara, Rajnandgaon, Chhattisgarh, 491441, India',
          leftX,
          footerY + 22
        );

        // --- Draw Email and Website with Icons ---
        let emailY = footerY + 44;
        let iconX = leftX;
        let textX = iconX + 34; // leave space for icon in circle

        // Draw email icon and text if email exists
        if (contactInfo.email) {
          // Draw green circle with letter icon inside
          ctx.save();
          ctx.strokeStyle = '#2E8B57';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(iconX + 12, emailY + 9, 12, 0, 2 * Math.PI); // Circle border
          ctx.stroke();

          // Draw letter (envelope) icon inside the circle
          ctx.beginPath();
          ctx.rect(iconX + 4, emailY + 4, 16, 10);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(iconX + 4, emailY + 4);
          ctx.lineTo(iconX + 12, emailY + 11);
          ctx.lineTo(iconX + 20, emailY + 4);
          ctx.stroke();
          ctx.restore();

          // Draw email text (lowercased)
          ctx.fillStyle = '#333';
          ctx.font = '16px Arial';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText((contactInfo.email || '').toLowerCase(), textX, emailY + 9);
          iconX += ctx.measureText((contactInfo.email || '').toLowerCase()).width + 48;
        }

        // Draw website icon and text if website exists
        if (contactInfo.website) {
          // Draw globe icon only (no circle border)
          ctx.save();
          ctx.strokeStyle = '#2E8B57';
          ctx.lineWidth = 1.5;
          const globeCenterX = iconX + 8;
          const globeCenterY = emailY + 9;
          // Outer circle
          ctx.beginPath();
          ctx.arc(globeCenterX, globeCenterY, 8, 0, 2 * Math.PI);
          ctx.stroke();
          // Latitude lines
          ctx.beginPath();
          ctx.ellipse(globeCenterX, globeCenterY, 4, 8, 0, 0, 2 * Math.PI);
          ctx.stroke();
          // Longitude line
          ctx.beginPath();
          ctx.moveTo(globeCenterX - 8, globeCenterY);
          ctx.lineTo(globeCenterX + 8, globeCenterY);
          ctx.stroke();
          ctx.restore();

          // Draw website text - center aligned with icon
          ctx.fillStyle = '#333';
          ctx.font = '16px Arial';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(contactInfo.website, iconX + 20, emailY + 9);
        }


        // Badge
        const boxW = 70;
        const boxH = 75;
        const badgeOffsetX = 10;
        const boxX = cardWidth - boxW - leftX - badgeOffsetX;
        const boxY = footerY;

        ctx.fillStyle = '#DC143C';
        ctx.fillRect(boxX, boxY, boxW, boxH);

        ctx.fillStyle = 'white';
        ctx.font = 'bold 13px Arial Black';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';

        const lineHeight = 16;
        const totalTextHeight = lineHeight * 4;
        const startY = boxY + (boxH - totalTextHeight) / 2;
        const textLeftPadding = 8;
        ctx.fillText('Great', boxX + textLeftPadding, startY);
        ctx.fillText('Place', boxX + textLeftPadding, startY + lineHeight);
        ctx.fillText('To', boxX + textLeftPadding, startY + lineHeight * 2);
        ctx.fillText('Work.', boxX + textLeftPadding, startY + lineHeight * 3);

        // Border
        ctx.strokeStyle = '#ccc';
        ctx.lineWidth = 1;
        ctx.strokeRect(0, 0, cardWidth, cardHeight);

        // --- BACK SIDE (QR + Logo + Accent) ---
        const backCanvas = document.createElement('canvas');
        backCanvas.width = cardWidth;
        backCanvas.height = cardHeight;
        const backCtx = backCanvas.getContext('2d');

        // Fill background
        backCtx.fillStyle = '#fff';
        backCtx.fillRect(0, 0, cardWidth, cardHeight);

        // Draw logo at top center (smaller)
        const backLogoImg = new window.Image();
        backLogoImg.src = '/assets/abisibgroup.png';

        backLogoImg.onload = async () => {
          // Match front logo size and position
          const logoWidth = 320;
          const logoHeight = 100;
          const logoX = (cardWidth - logoWidth) / 2;
          const logoY = 20;
          backCtx.drawImage(backLogoImg, logoX, logoY, logoWidth, logoHeight);

          // Green accent line
          backCtx.fillStyle = '#2E8B57';
          backCtx.fillRect(0, logoY + logoHeight + 10, cardWidth, 4);

          // Draw QR code centered
          const qrSize = 260;
          const qrCanvas = document.createElement('canvas');
          const vCardData = lastGeneratedVCard || generateVCard();

          await QRCode.toCanvas(qrCanvas, vCardData, {
            width: qrSize,
            margin: 2,
            color: { dark: '#000', light: '#fff' },
            errorCorrectionLevel: 'H'
          });

          const qrX = (cardWidth - qrSize) / 2;
          // Center QR code vertically in the remaining space below the green line
          const qrY = logoY + logoHeight + 40;
          backCtx.drawImage(qrCanvas, qrX, qrY, qrSize, qrSize);

          // Border
          backCtx.strokeStyle = '#ccc';
          backCtx.lineWidth = 1;
          backCtx.strokeRect(0, 0, cardWidth, cardHeight);

          // --- ZIP BOTH SIDES ---
          const zip = new JSZip();

          // Convert canvases to blobs
          cardCanvas.toBlob(async (frontBlob) => {
            backCanvas.toBlob(async (backBlob) => {
              if (!frontBlob || !backBlob) {
                setIsDownloadingCard(false);
                alert('Failed to generate card images.');
                return;
              }
              zip.file('vcard_front.png', frontBlob);
              zip.file('vcard_back.png', backBlob);

              const content = await zip.generateAsync({ type: 'blob' });
              const url = URL.createObjectURL(content);
              const link = document.createElement('a');
              link.href = url;
              link.download = `${contactInfo.firstName}_${contactInfo.lastName}_vcard.zip`.toLowerCase().replace(/\s+/g, '_');
              document.body.appendChild(link);
              link.click();
              document.body.removeChild(link);
              URL.revokeObjectURL(url);
              setIsDownloadingCard(false);
            }, 'image/png');
          }, 'image/png');
        };

        // If logo fails to load, fallback to QR only
        backLogoImg.onerror = async () => {
          // Draw QR code centered (as above)
          const qrSize = 260;
          const qrCanvas = document.createElement('canvas');
          const vCardData = lastGeneratedVCard || generateVCard();

          await QRCode.toCanvas(qrCanvas, vCardData, {
            width: qrSize,
            margin: 2,
            color: { dark: '#000', light: '#fff' },
            errorCorrectionLevel: 'H'
          });

          const qrX = (cardWidth - qrSize) / 2;
          const qrY = (cardHeight - qrSize) / 2;
          backCtx.drawImage(qrCanvas, qrX, qrY, qrSize, qrSize);

          // Border
          backCtx.strokeStyle = '#ccc';
          backCtx.lineWidth = 1;
          backCtx.strokeRect(0, 0, cardWidth, cardHeight);

          // --- ZIP BOTH SIDES ---
          const zip = new JSZip();

          // Convert canvases to blobs
          cardCanvas.toBlob(async (frontBlob) => {
            backCanvas.toBlob(async (backBlob) => {
              if (!frontBlob || !backBlob) {
                setIsDownloadingCard(false);
                alert('Failed to generate card images.');
                return;
              }
              zip.file('vcard_front.png', frontBlob);
              zip.file('vcard_back.png', backBlob);

              const content = await zip.generateAsync({ type: 'blob' });
              const url = URL.createObjectURL(content);
              const link = document.createElement('a');
              link.href = url;
              link.download = `${contactInfo.firstName}_${contactInfo.lastName}_vcard.zip`.toLowerCase().replace(/\s+/g, '_');
              document.body.appendChild(link);
              link.click();
              document.body.removeChild(link);
              URL.revokeObjectURL(url);
              setIsDownloadingCard(false);
            }, 'image/png');
          }, 'image/png');
        };
      }; // <-- closes logoImg.onload

      logoImg.onerror = () => {
        alert('Logo image could not be loaded.');
        setIsDownloadingCard(false);
      };

    } catch (error) {
      console.error('Error generating business card:', error);
      setIsDownloadingCard(false);
      alert('Failed to generate business card. Please try again.');
    }
    };

    const resetForm = () => {
      setContactInfo({
        firstName: '',
        lastName: '',
        organization: 'IB GROUP',
        title: '',
        phone: '',
        email: '',
        website: 'https://www.ibgroup.co.in/',
        address: {
          street: 'Indamara',
          city: 'Rajnandgaon',
          state: 'Chhattisgarh',
          zip: '491441',
          country: 'INDIA'
        }
      });
      setQrGenerated(false);
      setIsLoading(false);
      setLastGeneratedVCard('');
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    };

    const qrSize = Math.min(200, window.innerWidth * 0.2, window.innerHeight * 0.25);
    const isFormValid = contactInfo.firstName && contactInfo.lastName && (!contactInfo.phone || validatePhone(contactInfo.phone));

    React.useEffect(() => {
      const userData = StorageUtils.getUserData();
      const currentUser = StorageUtils.getCurrentUser();
      console.log('Decoded userData:', userData);
      console.log('Decoded currentUser:', currentUser);
    }, []);

    const TABS = [
      { key: "personal", label: "Personal Info" },
      { key: "contact", label: "Contact Details" },
      { key: "address", label: "Address Info" }
    ];

    const [activeTab, setActiveTab] = useState("personal");

    const handleLogout = () => {
      const confirmed = window.confirm("Are you sure you want to logout?");
      if (confirmed) {
        onLogout();
      }
    };

    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
        {/* Header */}
        <header className="w-full bg-white/80 backdrop-blur-sm border-b border-gray-200/50 shadow-sm">
          <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
            <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent flex items-center gap-3">
              <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 01-8 0m8 0a4 4 0 00-8 0m8 0V8a4 4 0 00-8 0v4m8 0v4a4 4 0 01-8 0v-4" />
                </svg>
              </div>
              IB Group Digital Card Generator
            </h1>
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-600 border border-red-200 rounded-lg hover:bg-red-100 hover:border-red-300 transition-all duration-200 font-medium"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a2 2 0 01-2 2H7a2 2 0 01-2-2V7a2 2 0 012-2h4a2 2 0 012 2v1" />
              </svg>
              Logout
            </button>
          </div>
        </header>

        <div className="max-w-7xl mx-auto px-6 py-8">
          <div className="flex gap-8">
            {/* Main Content Area */}
            <div className="flex-1">
              {/* Horizontal Filter Buttons */}
              <div className="bg-white/80 backdrop-blur-sm rounded-xl shadow-sm border border-gray-200/50 p-2 mb-6">
                <div className="flex gap-2">
                  {TABS.map(tab => (
                    <button
                      key={tab.key}
                      className={`flex-1 px-6 py-3 rounded-lg text-sm font-medium transition-all duration-300 relative overflow-hidden
                        ${activeTab === tab.key
                          ? "bg-gradient-to-r from-blue-500 to-indigo-600 text-white shadow-md"
                          : "text-gray-600 hover:text-blue-600 hover:bg-blue-50/50"
                        }`}
                      onClick={() => setActiveTab(tab.key)}
                    >
                      <span className="relative z-10">{tab.label}</span>
                      {activeTab === tab.key && (
                        <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-indigo-600 opacity-90" />
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* Content Card */}
              <div className="bg-white/80 backdrop-blur-sm rounded-xl shadow-sm border border-gray-200/50">

                <div className="p-8">

                  {activeTab === "personal" && (
                    <div className="space-y-6">
                      <div className="flex items-center gap-3 mb-6">
                        <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center">
                          <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                          </svg>
                        </div>
                        <h2 className="text-xl font-semibold text-gray-800">Personal Information</h2>
                      </div>

                      <div className="space-y-6">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                          <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-3">
                              First Name <span className="text-red-500">*</span>
                            </label>
                            <input
                              type="text"
                              value={contactInfo.firstName}
                              onChange={(e) => handleInputChange('firstName', e.target.value)}
                              className="w-full px-4 py-3 bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 hover:border-gray-400 shadow-sm"
                              placeholder="Enter first name"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-3">
                              Last Name <span className="text-red-500">*</span>
                            </label>
                            <input
                              type="text"
                              value={contactInfo.lastName}
                              onChange={(e) => handleInputChange('lastName', e.target.value)}
                              className="w-full px-4 py-3 bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 hover:border-gray-400 shadow-sm"
                              placeholder="Enter last name"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-sm font-semibold text-gray-700 mb-3">
                            Organization
                          </label>
                          <input
                              type="text"
                              value={contactInfo.organization}
                              onChange={(e) => handleInputChange('organization', e.target.value)}
                              className="w-full px-4 py-3 bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 hover:border-gray-400 shadow-sm"
                              placeholder="Company Name"
                            />
                        </div>

                        <div>
                          <label className="block text-sm font-semibold text-gray-700 mb-3">
                            Job Title
                          </label>
                          <input
  type="text"
  value={contactInfo.title}
  onChange={(e) => handleInputChange('title', e.target.value)}
  className="w-full px-4 py-3 bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 hover:border-gray-400 shadow-sm"
  placeholder="e.g., Software Engineer"
/>
                        </div>
                      </div>
                    </div>
                  )}

                  {activeTab === "contact" && (
                    <div className="space-y-6">
                      <div className="flex items-center gap-3 mb-6">
                        <div className="w-10 h-10 bg-gradient-to-r from-green-500 to-teal-600 rounded-xl flex items-center justify-center">
                          <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                          </svg>
                        </div>
                        <h2 className="text-xl font-semibold text-gray-800">Contact Details</h2>
                      </div>

                      <div className="space-y-6">
                        <div>
                          <label className="block text-sm font-semibold text-gray-700 mb-3">
                            Phone Number
                          </label>
                          <input
                            type="tel"
                            value={contactInfo.phone}
                            onChange={(e) => handleInputChange('phone', e.target.value)}
                            className={`w-full px-4 py-3 bg-white border ${phoneError ? 'border-red-400' : 'border-gray-300'} rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 hover:border-gray-400 shadow-sm`}
                            placeholder="+91 98765 43210"
                          />
                          {phoneError && (
  <div className="text-red-500 text-xs mt-1">{phoneError}</div>
)}
                        </div>

                        <div>
                          <label className="block text-sm font-semibold text-gray-700 mb-3">
                            Email Address
                          </label>
                          <input
                            type="email"
                            value={contactInfo.email}
                            onChange={(e) => handleInputChange('email', e.target.value)}
                            className="w-full px-4 py-3 bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 hover:border-gray-400 shadow-sm"
                            placeholder="john@ibgroup.co.in"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-semibold text-gray-700 mb-3">
                            Website
                          </label>
                          <input
                            type="url"
                            value={contactInfo.website}
                            onChange={(e) => handleInputChange('website', e.target.value)}
                            className="w-full px-4 py-3 bg-white border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 hover:border-gray-400 shadow-sm"
                            placeholder="https://www.ibgroup.co.in"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {activeTab === "address" && (
                    <div className="space-y-6">
                      <div className="flex items-center gap-3 mb-6">
                        <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-pink-600 rounded-xl flex items-center justify-center">
                          <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                          </svg>
                        </div>
                        <h2 className="text-xl font-semibold text-gray-800">Address Information</h2>
                      </div>

                      <div className="space-y-6">
                        <div>
                          <label className="block text-sm font-semibold text-gray-700 mb-3">
                            Street Address
                          </label>
                          <input
                            type="text"
                            value={contactInfo.address.street}
                            onChange={(e) => handleInputChange('address.street', e.target.value)}
                            disabled={true}
                            className="w-full px-4 py-3 bg-gray-100 border border-gray-300 rounded-xl cursor-not-allowed text-gray-600 shadow-sm"
                            placeholder="Indamara"
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                          <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-3">
                              City
                            </label>
                            <input
                              type="text"
                              value={contactInfo.address.city}
                              onChange={(e) => handleInputChange('address.city', e.target.value)}
                              disabled={true}
                              className="w-full px-4 py-3 bg-gray-100 border border-gray-300 rounded-xl cursor-not-allowed text-gray-600 shadow-sm"
                              placeholder="Rajnandgaon"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-3">
                              State
                            </label>
                            <input
                              type="text"
                              value={contactInfo.address.state}
                              onChange={(e) => handleInputChange('address.state', e.target.value)}
                              disabled={true}
                              className="w-full px-4 py-3 bg-gray-100 border border-gray-300 rounded-xl cursor-not-allowed text-gray-600 shadow-sm"
                              placeholder="Chhattisgarh"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                          <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-3">
                              ZIP Code
                            </label>
                            <input
                              type="text"
                              value={contactInfo.address.zip}
                              onChange={(e) => handleInputChange('address.zip', e.target.value)}
                              disabled={true}
                              className="w-full px-4 py-3 bg-gray-100 border border-gray-300 rounded-xl cursor-not-allowed text-gray-600 shadow-sm"
                              placeholder="491441"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-3">
                              Country
                            </label>
                            <input
                              type="text"
                              value={contactInfo.address.country}
                              onChange={(e) => handleInputChange('address.country', e.target.value)}
                              disabled={true}
                              className="w-full px-4 py-3 bg-gray-100 border border-gray-300 rounded-xl cursor-not-allowed text-gray-600 shadow-sm"
                              placeholder="INDIA"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                </div>
              </div>
            </div>

            {/* Persistent Action Card */}
            <div className="w-80 sticky top-8">
              <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-lg border border-gray-200/50 p-6">
                <div className="text-center mb-6">
                  <h3 className="text-lg font-semibold text-gray-800 mb-2">Generate Card</h3>
                  <p className="text-sm text-gray-600">Create and download your digital business card</p>
                </div>

                {/* QR Code Display */}
                <div className="flex justify-center mb-6">
                  <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
                    <canvas
                      ref={canvasRef}
                      className={`rounded-lg ${qrGenerated && !isLoading ? 'block' : 'hidden'}`}
                      width={qrSize}
                      height={qrSize}
                    />
                    {!qrGenerated && !isLoading && (
                      <div className="flex items-center justify-center w-48 h-48 text-gray-400">
                        <div className="text-center">
                          {/* <svg className="w-12 h-12 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M12 4v16m8-8H4" />
                          </svg> */}
                          <p className="text-sm">QR Code will appear here</p>
                        </div>
                      </div>
                    )}
                    {isLoading && (
                      <div className="flex items-center justify-center w-48 h-48 text-gray-500">
                        <div className="text-center">
                          <svg className="animate-spin w-8 h-8 mx-auto mb-2" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                          <p className="text-sm font-medium">Generating...</p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="space-y-3">
                  <div className="relative group">
                    <button
                      onClick={generateQRCode}
                      disabled={isLoading || !isFormValid}
                      className="w-full px-6 py-3 bg-gradient-to-r from-blue-500 to-indigo-600 text-white font-semibold rounded-xl hover:from-blue-600 hover:to-indigo-700 transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed shadow-md hover:shadow-lg"
                    >
                      {isLoading ? (
                        <span className="flex items-center justify-center gap-2">
                          <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                          Generating...
                        </span>
                      ) : "Generate QR Code"}
                    </button>
                    {(isLoading || !isFormValid) && (
                      <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 bg-gray-800 text-white text-sm rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none whitespace-nowrap z-10">
                        {!isFormValid ? "Please enter both first name and last name" : "Generating QR code..."}
                        <div className="absolute top-full left-1/2 transform -translate-x-1/2 border-4 border-transparent border-t-gray-800"></div>
                      </div>
                    )}
                  </div>

                  <div className="relative group">
                    <button
                      onClick={downloadQRCode}
                      disabled={isDownloading || !qrGenerated}
                      className="w-full px-6 py-3 bg-gray-50 text-gray-700 font-semibold rounded-xl border border-gray-200 hover:bg-gray-100 hover:border-gray-300 transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      {isDownloading ? "Preparing Download..." : "Download QR Code"}
                    </button>
                    {(isDownloading || !qrGenerated) && (
                      <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 bg-gray-800 text-white text-sm rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none whitespace-nowrap z-10">
                        {!qrGenerated ? "Please generate QR code first" : "Preparing download..."}
                        <div className="absolute top-full left-1/2 transform -translate-x-1/2 border-4 border-transparent border-t-gray-800"></div>
                      </div>
                    )}
                  </div>

                  <div className="relative group">
                    <button
                      onClick={downloadVCard}
                      disabled={isDownloadingCard || !qrGenerated}
                      className="w-full px-6 py-3 bg-gradient-to-r from-purple-500 to-pink-600 text-white font-semibold rounded-xl hover:from-purple-600 hover:to-pink-700 transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed shadow-md hover:shadow-lg"
                    >
                      {isDownloadingCard ? "Creating Card..." : "Download V-Card"}
                    </button>
                    {(isDownloadingCard || !qrGenerated) && (
                      <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 bg-gray-800 text-white text-sm rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none whitespace-nowrap z-10">
                        {!qrGenerated ? "Please generate QR code first" : "Creating card..."}
                        <div className="absolute top-full left-1/2 transform -translate-x-1/2 border-4 border-transparent border-t-gray-800"></div>
                      </div>
                    )}
                  </div>
                </div>

              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  export { VCardQRGenerator };
