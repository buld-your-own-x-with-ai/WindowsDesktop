#!/usr/bin/env node

/**
 * Icon generation script for Desktop Widget App
 * This script creates placeholder icons for different platforms
 * In production, replace with actual icon files
 */

const fs = require('fs');
const path = require('path');

// SVG icon template - simple calendar/todo icon
const iconSvg = `<?xml version="1.0" encoding="UTF-8"?>
<svg width="256" height="256" viewBox="0 0 256 256" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="grad1" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#4A90E2;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#357ABD;stop-opacity:1" />
    </linearGradient>
  </defs>
  
  <!-- Background circle -->
  <circle cx="128" cy="128" r="120" fill="url(#grad1)" stroke="#2C5F8A" stroke-width="4"/>
  
  <!-- Calendar grid -->
  <rect x="64" y="80" width="128" height="96" fill="white" rx="8" opacity="0.9"/>
  
  <!-- Calendar header -->
  <rect x="64" y="80" width="128" height="24" fill="#2C5F8A" rx="8 8 0 0"/>
  
  <!-- Calendar dots (dates) -->
  <circle cx="80" cy="120" r="4" fill="#4A90E2"/>
  <circle cx="104" cy="120" r="4" fill="#4A90E2"/>
  <circle cx="128" cy="120" r="4" fill="#E74C3C"/>
  <circle cx="152" cy="120" r="4" fill="#4A90E2"/>
  <circle cx="176" cy="120" r="4" fill="#4A90E2"/>
  
  <circle cx="80" cy="140" r="4" fill="#4A90E2"/>
  <circle cx="104" cy="140" r="4" fill="#4A90E2"/>
  <circle cx="128" cy="140" r="4" fill="#4A90E2"/>
  <circle cx="152" cy="140" r="4" fill="#4A90E2"/>
  <circle cx="176" cy="140" r="4" fill="#4A90E2"/>
  
  <circle cx="80" cy="160" r="4" fill="#4A90E2"/>
  <circle cx="104" cy="160" r="4" fill="#4A90E2"/>
  <circle cx="128" cy="160" r="4" fill="#4A90E2"/>
  <circle cx="152" cy="160" r="4" fill="#4A90E2"/>
  
  <!-- Todo checkmark -->
  <circle cx="160" cy="200" r="16" fill="#27AE60" opacity="0.9"/>
  <path d="M152 200 L158 206 L168 194" stroke="white" stroke-width="3" fill="none" stroke-linecap="round"/>
</svg>`;

// Create the SVG file
fs.writeFileSync(path.join(__dirname, 'icon.svg'), iconSvg);

// Create placeholder files for different formats
const placeholderContent = `# Icon Placeholder

This is a placeholder for the ${path.basename(process.argv[2] || 'icon')} file.

To generate proper icons:
1. Create a high-resolution PNG (1024x1024) of your app icon
2. Use tools like:
   - electron-icon-builder
   - icon-gen
   - Online converters

For now, the SVG icon will be used as a fallback.
`;

// Create placeholder files
const iconFormats = [
  'icon.ico',    // Windows
  'icon.icns',   // macOS
  'icon.png'     // Linux
];

iconFormats.forEach(format => {
  const placeholderPath = path.join(__dirname, format);
  if (!fs.existsSync(placeholderPath)) {
    fs.writeFileSync(placeholderPath + '.placeholder', placeholderContent);
  }
});

console.log('Icon files created successfully!');
console.log('SVG icon created at:', path.join(__dirname, 'icon.svg'));
console.log('Placeholder files created for:', iconFormats.join(', '));
console.log('\nTo generate proper icons, replace the placeholder files with actual icon files.');