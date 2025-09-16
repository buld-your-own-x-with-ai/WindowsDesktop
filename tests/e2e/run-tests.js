#!/usr/bin/env node

/**
 * E2E 测试运行器
 * 
 * 这个脚本用于运行端到端测试，并提供详细的测试报告
 */

const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

// 测试配置
const testConfig = {
  timeout: 60000,
  retries: 2,
  workers: 1,
  reporter: 'list'
};

// 测试文件列表
const testFiles = [
  'desktop-widget.e2e.test.js',
  'data-persistence.e2e.test.js',
  'cross-platform.e2e.test.js',
  'system-integration.e2e.test.js'
];

/**
 * 运行单个测试文件
 */
async function runTestFile(testFile) {
  return new Promise((resolve, reject) => {
    console.log(`\n🧪 Running ${testFile}...`);
    
    const args = [
      'test',
      `tests/e2e/${testFile}`,
      `--timeout=${testConfig.timeout}`,
      `--retries=${testConfig.retries}`,
      `--workers=${testConfig.workers}`,
      `--reporter=${testConfig.reporter}`
    ];
    
    const child = spawn('npx', ['playwright', ...args], {
      stdio: 'inherit',
      shell: true,
      cwd: path.join(__dirname, '../..')
    });
    
    child.on('close', (code) => {
      if (code === 0) {
        console.log(`✅ ${testFile} passed`);
        resolve({ file: testFile, success: true, code });
      } else {
        console.log(`❌ ${testFile} failed with code ${code}`);
        resolve({ file: testFile, success: false, code });
      }
    });
    
    child.on('error', (error) => {
      console.error(`💥 Error running ${testFile}:`, error);
      reject(error);
    });
  });
}

/**
 * 运行所有测试
 */
async function runAllTests() {
  console.log('🚀 Starting E2E Test Suite');
  console.log('=' .repeat(50));
  
  const results = [];
  
  for (const testFile of testFiles) {
    try {
      const result = await runTestFile(testFile);
      results.push(result);
    } catch (error) {
      console.error(`Failed to run ${testFile}:`, error);
      results.push({ file: testFile, success: false, error });
    }
  }
  
  // 生成测试报告
  console.log('\n📊 Test Results Summary');
  console.log('=' .repeat(50));
  
  const passed = results.filter(r => r.success).length;
  const failed = results.filter(r => !r.success).length;
  
  console.log(`Total Tests: ${results.length}`);
  console.log(`Passed: ${passed}`);
  console.log(`Failed: ${failed}`);
  
  if (failed > 0) {
    console.log('\n❌ Failed Tests:');
    results.filter(r => !r.success).forEach(r => {
      console.log(`  - ${r.file} (code: ${r.code || 'error'})`);
    });
  }
  
  if (passed === results.length) {
    console.log('\n🎉 All tests passed!');
    process.exit(0);
  } else {
    console.log('\n💥 Some tests failed');
    process.exit(1);
  }
}

/**
 * 验证测试环境
 */
function validateEnvironment() {
  console.log('🔍 Validating test environment...');
  
  // 检查必要文件
  const requiredFiles = [
    '../../main.js',
    '../../package.json',
    '../../playwright.config.js'
  ];
  
  for (const file of requiredFiles) {
    const filePath = path.join(__dirname, file);
    if (!fs.existsSync(filePath)) {
      console.error(`❌ Required file not found: ${file}`);
      process.exit(1);
    }
  }
  
  // 检查测试文件
  for (const testFile of testFiles) {
    const testPath = path.join(__dirname, testFile);
    if (!fs.existsSync(testPath)) {
      console.warn(`⚠️  Test file not found: ${testFile}`);
    }
  }
  
  console.log('✅ Environment validation passed');
}

/**
 * 主函数
 */
async function main() {
  try {
    validateEnvironment();
    
    // 检查命令行参数
    const args = process.argv.slice(2);
    
    if (args.length > 0) {
      // 运行指定的测试文件
      const testFile = args[0];
      if (testFiles.includes(testFile)) {
        await runTestFile(testFile);
      } else {
        console.error(`❌ Test file not found: ${testFile}`);
        console.log('Available test files:');
        testFiles.forEach(file => console.log(`  - ${file}`));
        process.exit(1);
      }
    } else {
      // 运行所有测试
      await runAllTests();
    }
  } catch (error) {
    console.error('💥 Test runner failed:', error);
    process.exit(1);
  }
}

// 处理未捕获的异常
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
  process.exit(1);
});

// 运行主函数
if (require.main === module) {
  main();
}

module.exports = {
  runTestFile,
  runAllTests,
  validateEnvironment
};