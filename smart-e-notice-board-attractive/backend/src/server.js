const app = require('./app');
const db = require('./config/db');
const ai = require('./config/ai');

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    // 1. Initialize database connection and migrations (MySQL or SQLite fallback)
    await db.initDatabase();

    // 2. Initialize generative AI client config
    ai.initAI();

    // 3. Start server listener
    app.listen(PORT, () => {
      console.log(`==================================================`);
      console.log(`  E-NOTICE BOARD SERVER IS RUNNING ON PORT ${PORT}  `);
      console.log(`  Database Engine: ${db.getDbType().toUpperCase()}                  `);
      console.log(`  AI Engine: ${ai.isAIActive() ? 'GEMINI API' : 'MOCK ENGINE'}      `);
      console.log(`==================================================`);
    });
  } catch (err) {
    console.error('Critical failure while booting server:', err);
    process.exit(1);
  }
}

startServer();
