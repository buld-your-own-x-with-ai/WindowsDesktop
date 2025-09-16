#!/usr/bin/env node

/**
 * Verification script for performance optimizations
 * This script checks if all optimizations are properly implemented
 */

const fs = require('fs');
const path = require('path');

class OptimizationVerifier {
  constructor() {
    this.projectRoot = path.resolve(__dirname, '..');
    this.errors = [];
    this.warnings = [];
    this.passed = [];
  }

  /**
   * Run all verification checks
   */
  async verify() {
    console.log('🔍 Verifying performance optimizations...\n');

    this.checkMainProcessOptimizations();
    this.checkRendererOptimizations();
    this.checkBuildConfiguration();
    this.checkAssets();
    this.checkDocumentation();

    this.printResults();
    
    if (this.errors.length > 0) {
      process.exit(1);
    }
  }

  /**
   * Check main process optimizations
   */
  checkMainProcessOptimizations() {
    console.log('📦 Checking main process optimizations...');

    const mainJs = this.readFile('main.js');
    if (!mainJs) {
      this.errors.push('main.js not found');
      return;
    }

    // Check for lazy loading
    if (mainJs.includes('require(') && mainJs.includes('if (!WindowManager)')) {
      this.passed.push('✅ Lazy loading implemented');
    } else {
      this.errors.push('❌ Lazy loading not properly implemented');
    }

    // Check for hardware acceleration disable
    if (mainJs.includes('disableHardwareAcceleration')) {
      this.passed.push('✅ Hardware acceleration disabled');
    } else {
      this.warnings.push('⚠️  Hardware acceleration not disabled');
    }

    // Check for memory limits
    if (mainJs.includes('--max_old_space_size')) {
      this.passed.push('✅ Memory limits configured');
    } else {
      this.warnings.push('⚠️  Memory limits not configured');
    }

    // Check for performance monitor
    if (mainJs.includes('PerformanceMonitor')) {
      this.passed.push('✅ Performance monitoring enabled');
    } else {
      this.errors.push('❌ Performance monitoring not implemented');
    }
  }

  /**
   * Check renderer process optimizations
   */
  checkRendererOptimizations() {
    console.log('🎨 Checking renderer optimizations...');

    const performanceJs = this.readFile('renderer/js/performance.js');
    if (!performanceJs) {
      this.errors.push('❌ Performance optimization script not found');
      return;
    }

    // Check for RAF optimization
    if (performanceJs.includes('optimizedRAF')) {
      this.passed.push('✅ RAF optimization implemented');
    } else {
      this.errors.push('❌ RAF optimization not implemented');
    }

    // Check for resize optimization
    if (performanceJs.includes('onOptimizedResize')) {
      this.passed.push('✅ Resize optimization implemented');
    } else {
      this.errors.push('❌ Resize optimization not implemented');
    }

    // Check for memory cleanup
    if (performanceJs.includes('cleanupMemory')) {
      this.passed.push('✅ Memory cleanup implemented');
    } else {
      this.errors.push('❌ Memory cleanup not implemented');
    }

    // Check if performance script is included in HTML
    const indexHtml = this.readFile('renderer/index.html');
    if (indexHtml && indexHtml.includes('performance.js')) {
      this.passed.push('✅ Performance script included in HTML');
    } else {
      this.errors.push('❌ Performance script not included in HTML');
    }
  }

  /**
   * Check build configuration
   */
  checkBuildConfiguration() {
    console.log('🔧 Checking build configuration...');

    const packageJson = this.readJsonFile('package.json');
    if (!packageJson) {
      this.errors.push('❌ package.json not found');
      return;
    }

    // Check for optimization script
    if (packageJson.scripts && packageJson.scripts.optimize) {
      this.passed.push('✅ Optimization script configured');
    } else {
      this.errors.push('❌ Optimization script not configured');
    }

    // Check for build configuration
    if (packageJson.build) {
      if (packageJson.build.compression === 'maximum') {
        this.passed.push('✅ Maximum compression enabled');
      } else {
        this.warnings.push('⚠️  Maximum compression not enabled');
      }

      if (packageJson.build.removePackageScripts) {
        this.passed.push('✅ Package scripts removal enabled');
      } else {
        this.warnings.push('⚠️  Package scripts removal not enabled');
      }

      if (packageJson.build.files && packageJson.build.files.includes('!**/*.test.js')) {
        this.passed.push('✅ Test files excluded from build');
      } else {
        this.warnings.push('⚠️  Test files not excluded from build');
      }
    } else {
      this.errors.push('❌ Build configuration not found');
    }
  }

  /**
   * Check assets
   */
  checkAssets() {
    console.log('🖼️  Checking assets...');

    // Check for assets directory
    if (fs.existsSync(path.join(this.projectRoot, 'assets'))) {
      this.passed.push('✅ Assets directory exists');

      // Check for icon generation script
      if (fs.existsSync(path.join(this.projectRoot, 'assets', 'create-icons.js'))) {
        this.passed.push('✅ Icon generation script exists');
      } else {
        this.errors.push('❌ Icon generation script not found');
      }

      // Check for SVG icon
      if (fs.existsSync(path.join(this.projectRoot, 'assets', 'icon.svg'))) {
        this.passed.push('✅ SVG icon exists');
      } else {
        this.warnings.push('⚠️  SVG icon not found');
      }
    } else {
      this.errors.push('❌ Assets directory not found');
    }

    // Check for build manifest
    if (fs.existsSync(path.join(this.projectRoot, 'build-manifest.json'))) {
      this.passed.push('✅ Build manifest exists');
    } else {
      this.warnings.push('⚠️  Build manifest not found (run npm run optimize)');
    }
  }

  /**
   * Check documentation
   */
  checkDocumentation() {
    console.log('📚 Checking documentation...');

    // Check for deployment documentation
    if (fs.existsSync(path.join(this.projectRoot, 'DEPLOYMENT.md'))) {
      this.passed.push('✅ Deployment documentation exists');
    } else {
      this.errors.push('❌ Deployment documentation not found');
    }

    // Check for performance documentation
    if (fs.existsSync(path.join(this.projectRoot, 'PERFORMANCE.md'))) {
      this.passed.push('✅ Performance documentation exists');
    } else {
      this.errors.push('❌ Performance documentation not found');
    }
  }

  /**
   * Read file content
   */
  readFile(relativePath) {
    const fullPath = path.join(this.projectRoot, relativePath);
    try {
      return fs.readFileSync(fullPath, 'utf8');
    } catch (error) {
      return null;
    }
  }

  /**
   * Read JSON file
   */
  readJsonFile(relativePath) {
    const content = this.readFile(relativePath);
    if (!content) return null;
    
    try {
      return JSON.parse(content);
    } catch (error) {
      return null;
    }
  }

  /**
   * Print verification results
   */
  printResults() {
    console.log('\n📊 Verification Results:\n');

    if (this.passed.length > 0) {
      console.log('✅ Passed Checks:');
      this.passed.forEach(check => console.log(`   ${check}`));
      console.log('');
    }

    if (this.warnings.length > 0) {
      console.log('⚠️  Warnings:');
      this.warnings.forEach(warning => console.log(`   ${warning}`));
      console.log('');
    }

    if (this.errors.length > 0) {
      console.log('❌ Errors:');
      this.errors.forEach(error => console.log(`   ${error}`));
      console.log('');
    }

    const total = this.passed.length + this.warnings.length + this.errors.length;
    const passRate = ((this.passed.length / total) * 100).toFixed(1);

    console.log(`📈 Summary: ${this.passed.length}/${total} checks passed (${passRate}%)`);
    
    if (this.errors.length === 0) {
      console.log('🎉 All critical optimizations are properly implemented!');
    } else {
      console.log('🚨 Some critical optimizations are missing. Please fix the errors above.');
    }
  }
}

// Run verification if called directly
if (require.main === module) {
  const verifier = new OptimizationVerifier();
  verifier.verify();
}

module.exports = OptimizationVerifier;