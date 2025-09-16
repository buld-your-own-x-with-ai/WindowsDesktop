const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
  // App information
  getVersion: () => ipcRenderer.invoke('app-version'),
  
  // Window controls
  toggleVisibility: () => ipcRenderer.invoke('window-toggle-visibility'),
  setOpacity: (opacity) => ipcRenderer.invoke('window-set-opacity', opacity),
  getOpacity: () => ipcRenderer.invoke('window-get-opacity'),
  minimize: () => ipcRenderer.invoke('window-minimize'),
  close: () => ipcRenderer.invoke('window-close'),
  
  // Data persistence
  saveTodos: (todos) => ipcRenderer.invoke('data-save-todos', todos),
  loadTodos: () => ipcRenderer.invoke('data-load-todos'),
  updateTodo: (id, todoData) => ipcRenderer.invoke('data-update-todo', id, todoData),
  saveSettings: (settings) => ipcRenderer.invoke('data-save-settings', settings),
  loadSettings: () => ipcRenderer.invoke('data-load-settings'),
  isStorageAvailable: () => ipcRenderer.invoke('data-is-storage-available'),
  
  // System tray controls
  isTrayAvailable: () => ipcRenderer.invoke('tray-is-available'),
  toggleTrayVisibility: () => ipcRenderer.invoke('tray-toggle-visibility'),
  showTrayMenu: () => ipcRenderer.invoke('show-tray-menu'),
  
  // Event listeners for real-time updates
  onTodoUpdate: (callback) => ipcRenderer.on('todo-update', callback),
  onWindowToggle: (callback) => ipcRenderer.on('window-toggle', callback),
  onVisibilityChange: (callback) => ipcRenderer.on('visibility-change', callback),
  onSettingsChange: (callback) => ipcRenderer.on('settings-change', callback),
  onDataSync: (callback) => ipcRenderer.on('data-sync', callback),
  
  // Send events to main process
  sendTodoUpdate: (todoData) => ipcRenderer.send('todo-update-from-renderer', todoData),
  sendSettingsUpdate: (settings) => ipcRenderer.send('settings-update-from-renderer', settings),
  sendWindowStateChange: (state) => ipcRenderer.send('window-state-change', state),
  
  // Remove listeners
  removeAllListeners: (channel) => ipcRenderer.removeAllListeners(channel),
  removeListener: (channel, callback) => ipcRenderer.removeListener(channel, callback)
});