const logger = {
  info: (msg, meta = {}) => {
    if (process.env.NODE_ENV !== 'test' || process.env.DEBUG_TESTS) {
      console.log(JSON.stringify({ timestamp: new Date().toISOString(), level: 'info', message: msg, ...meta }));
    }
  },
  warn: (msg, meta = {}) => {
    console.warn(JSON.stringify({ timestamp: new Date().toISOString(), level: 'warn', message: msg, ...meta }));
  },
  error: (msg, meta = {}) => {
    console.error(JSON.stringify({ timestamp: new Date().toISOString(), level: 'error', message: msg, ...meta }));
  }
};

export default logger;
