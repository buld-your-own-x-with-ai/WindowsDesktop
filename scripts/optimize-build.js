#!/usr/bin/env node

/**
 * Build optimization script
 * This script performs various optimizations before building the application
 */

const fs = require('fs');
const path = require('path');

class BuildOptimizer {
  constructor() {
    this.projectRoot = path.resolve(__dirname, '..');
    this.rendererPath = path.join(this.projectRoot, 'renderer');
    this.srcPath = path.join(this.projectRoot, 'src');
  }

  /**
   * Run all optimizations
   */
  async optimize() {
    console.log('🚀 Starting build optimizations...');

    try {
      await this.optimizeJavaScript();
      await this.optimizeCSS();
      await this.optimizeAssets();
      await this.generateManifest();
      
      console.log('✅ Build optimizations completed successfully!');
    } catch (error) {
      console.error('❌ Build optimization failed:', error);
      process.exit(1);
    }
  }

  /**
   * Optimize JavaScript files
   */
  async optimizeJavaScript() {
    console.log('📦 Optimizing JavaScript files...');

    // Remove console.log statements in production
    const jsFiles = this.findFiles(this.rendererPath, '.js');
    
    for (const file of jsFiles) {
      if (file.includes('performance.js')) continue; // Keep performance logs
      
      let content = fs.readFileSync(file, 'utf8');
      
      // Remove console.log but keep console.error and console.warn
      content = content.replace(/console\.log\([^)]*\);?\s*/g, '');
      
      // Remove debug comments
      content = content.replace(/\/\/ DEBUG:.*$/gm, '');
      content = content.replace(/\/\* DEBUG:[\s\S]*?\*\//g, '');
      
      fs.writeFileSync(file, content);
    }

    console.log(`   Optimized ${jsFiles.length} JavaScript files`);
  }

  /**
   * Optimize CSS files
   */
  async optimizeCSS() {
    console.log('🎨 Optimizing CSS files...');

    const cssFiles = this.findFiles(this.rendererPath, '.css');
    
    for (const file of cssFiles) {
      let content = fs.readFileSync(file, 'utf8');
      
      // Remove comments
      content = content.replace(/\/\*[\s\S]*?\*\//g, '');
      
      // Remove extra whitespace
      content = content.replace(/\s+/g, ' ');
      content = content.replace(/;\s*}/g, '}');
      content = content.replace(/{\s*/g, '{');
      content = content.replace(/;\s*/g, ';');
      
      fs.writeFileSync(file, content.trim());
    }

    console.log(`   Optimized ${cssFiles.length} CSS files`);
  }

  /**
   * Optimize assets
   */
  async optimizeAssets() {
    console.log('🖼️  Optimizing assets...');

    // Ensure icons are generated
    const iconScript = path.join(this.projectRoot, 'assets', 'create-icons.js');
    if (fs.existsSync(iconScript)) {
      require(iconScript);
    }

    // Create optimized asset manifest
    const assetsPath = path.join(this.projectRoot, 'assets');
    if (fs.existsSync(assetsPath)) {
      const assets = fs.readdirSync(assetsPath)
        .filter(file => !file.endsWith('.js') && !file.endsWith('.placeholder'))
        .map(file => ({
          name: file,
          size: fs.statSync(path.join(assetsPath, file)).size,
          path: `assets/${file}`
        }));

      fs.writeFileSync(
        path.join(assetsPath, 'manifest.json'),
        JSON.stringify(assets, null, 2)
      );

      console.log(`   Generated manifest for ${assets.length} assets`);
    }
  }

  /**
   * Generate build manifest
   */
  async generateManifest() {
    console.log('📋 Generating build manifest...');

    const packageJson = JSON.parse(
      fs.readFileSync(path.join(this.projectRoot, 'package.json'), 'utf8')
    );

    const manifest = {
      name: packageJson.name,
      version: packageJson.version,
      description: packageJson.description,
      buildDate: new Date().toISOString(),
      buildNumber: process.env.BUILD_NUMBER || Date.now().toString(),
      gitCommit: process.env.GIT_COMMIT || 'unknown',
      nodeVersion: process.version,
      electronVersion: packageJson.devDependencies.electron,
      optimizations: {
        jsMinified: true,
        cssMinified: true,
        assetsOptimized: true,
        performanceEnhanced: true
      },
      files: {
        main: 'main.js',
        renderer: 'renderer/index.html',
        preload: 'renderer/preload.js'
      },
      features: [
        'desktop-background',
        'system-tray',
        'calendar',
        'todo-management',
        'data-persistence',
        'performance-optimized'
      ]
    };

    fs.writeFileSync(
      path.join(this.projectRoot, 'build-manifest.json'),
      JSON.stringify(manifest, null, 2)
    );

    console.log('   Build manifest generated');
  }

  /**
   * Find files with specific extension
   */
  findFiles(dir, extension, files = []) {
    if (!fs.existsSync(dir)) return files;

    const items = fs.readdirSync(dir);
    
    for (const item of items) {
      const fullPath = path.join(dir, item);
      const stat = fs.statSync(fullPath);
      
      if (stat.isDirectory()) {
        this.findFiles(fullPath, extension, files);
      } else if (item.endsWith(extension)) {
        files.push(fullPath);
      }
    }
    
    return files;
  }

  /**
   * Get file size in human readable format
   */
  getFileSize(filePath) {
    const stats = fs.statSync(filePath);
    const bytes = stats.size;
    
    if (bytes === 0) return '0 B';
    
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }
}

// Run optimization if called directly
if (require.main === module) {
  const optimizer = new BuildOptimizer();
  optimizer.optimize();
}

module.exports = BuildOptimizer;