/**
 * Simple file-based storage alternative to electron-store
 * This avoids the ajv dependency conflicts
 */

const fs = require('fs');
const path = require('path');
const { app } = require('electron');

class SimpleStore {
  constructor(options = {}) {
    this.name = options.name || 'config';
    this.defaults = options.defaults || {};
    
    // Get user data directory
    const userDataPath = app.getPath('userData');
    this.filePath = path.join(userDataPath, `${this.name}.json`);
    
    // Ensure directory exists
    this.ensureDirectory();
    
    // Load existing data or create with defaults
    this.data = this.loadData();
  }

  /**
   * Ensure the directory exists
   */
  ensureDirectory() {
    const dir = path.dirname(this.filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  /**
   * Load data from file
   */
  loadData() {
    try {
      if (fs.existsSync(this.filePath)) {
        const content = fs.readFileSync(this.filePath, 'utf8');
        const data = JSON.parse(content);
        return { ...this.defaults, ...data };
      }
    } catch (error) {
      console.warn('Failed to load store data:', error.message);
    }
    
    return { ...this.defaults };
  }

  /**
   * Save data to file
   */
  saveData() {
    try {
      const content = JSON.stringify(this.data, null, 2);
      fs.writeFileSync(this.filePath, content, 'utf8');
      return true;
    } catch (error) {
      console.error('Failed to save store data:', error.message);
      return false;
    }
  }

  /**
   * Get a value by key
   */
  get(key, defaultValue) {
    if (key === undefined) {
      return this.data;
    }
    
    const keys = key.split('.');
    let value = this.data;
    
    for (const k of keys) {
      if (value && typeof value === 'object' && k in value) {
        value = value[k];
      } else {
        return defaultValue;
      }
    }
    
    return value;
  }

  /**
   * Set a value by key
   */
  set(key, value) {
    if (typeof key === 'object') {
      // Set multiple values
      Object.assign(this.data, key);
    } else {
      // Set single value
      const keys = key.split('.');
      let target = this.data;
      
      for (let i = 0; i < keys.length - 1; i++) {
        const k = keys[i];
        if (!(k in target) || typeof target[k] !== 'object') {
          target[k] = {};
        }
        target = target[k];
      }
      
      target[keys[keys.length - 1]] = value;
    }
    
    return this.saveData();
  }

  /**
   * Check if a key exists
   */
  has(key) {
    return this.get(key) !== undefined;
  }

  /**
   * Delete a key
   */
  delete(key) {
    const keys = key.split('.');
    let target = this.data;
    
    for (let i = 0; i < keys.length - 1; i++) {
      const k = keys[i];
      if (!(k in target) || typeof target[k] !== 'object') {
        return false; // Key doesn't exist
      }
      target = target[k];
    }
    
    const lastKey = keys[keys.length - 1];
    if (lastKey in target) {
      delete target[lastKey];
      return this.saveData();
    }
    
    return false;
  }

  /**
   * Clear all data
   */
  clear() {
    this.data = { ...this.defaults };
    return this.saveData();
  }

  /**
   * Get the size of the store
   */
  get size() {
    return Object.keys(this.data).length;
  }

  /**
   * Get the file path
   */
  get path() {
    return this.filePath;
  }

  /**
   * Check if store is available
   */
  isAvailable() {
    try {
      // Test write access
      const testPath = this.filePath + '.test';
      fs.writeFileSync(testPath, 'test');
      fs.unlinkSync(testPath);
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Get all keys
   */
  keys() {
    return Object.keys(this.data);
  }

  /**
   * Get all values
   */
  values() {
    return Object.values(this.data);
  }

  /**
   * Get all entries
   */
  entries() {
    return Object.entries(this.data);
  }

  /**
   * Iterate over entries
   */
  forEach(callback) {
    for (const [key, value] of this.entries()) {
      callback(value, key, this);
    }
  }

  /**
   * Export data as JSON
   */
  toJSON() {
    return JSON.parse(JSON.stringify(this.data));
  }
}

module.exports = SimpleStore;