const mysql = require('mysql2/promise');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');
const bcrypt = require('bcryptjs');

let dbType = 'sqlite'; // Default
let mysqlPool = null;
let sqliteDb = null;

// Load environment variables dynamically if not done already
require('dotenv').config();

async function initDatabase() {
  const useMysql = process.env.DB_HOST && process.env.DB_USER;

  if (useMysql) {
    try {
      console.log('Attempting to connect to MySQL database...');

      const dbName = process.env.DB_NAME || 'notice_board_db';
      const dbPort = process.env.DB_PORT ? Number(process.env.DB_PORT) : 3306;

      // First connect WITHOUT selecting a database, and create it if it
      // doesn't exist yet. This means you don't have to manually create the
      // schema in Workbench first — just point DB_HOST/DB_USER/DB_PASSWORD
      // at your server and the app will provision its own database.
      const bootstrapConnection = await mysql.createConnection({
        host: process.env.DB_HOST,
        port: dbPort,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD || ''
      });
      await bootstrapConnection.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
      await bootstrapConnection.end();

      mysqlPool = mysql.createPool({
        host: process.env.DB_HOST,
        port: dbPort,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD || '',
        database: dbName,
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 0
      });
      
      // Test the connection
      const connection = await mysqlPool.getConnection();
      console.log(`Successfully connected to MySQL database "${dbName}" on ${process.env.DB_HOST}:${dbPort}!`);
      connection.release();
      dbType = 'mysql';
      
      await runMigrationsMySQL();
      return;
    } catch (err) {
      console.warn('MySQL connection failed. Falling back to SQLite. Error:', err.message);
      mysqlPool = null;
    }
  }

  // SQLite Fallback
  console.log('Initializing SQLite database...');
  const dbPath = path.join(__dirname, '..', '..', 'notice_board.db');
  
  sqliteDb = new sqlite3.Database(dbPath, (err) => {
    if (err) {
      console.error('Failed to open SQLite database:', err.message);
    } else {
      console.log('SQLite database opened successfully at:', dbPath);
    }
  });

  dbType = 'sqlite';
  await runMigrationsSQLite();
}

// Helper to execute SQL queries on SQLite in a promise wrapper
function sqliteQuery(sql, params = []) {
  return new Promise((resolve, reject) => {
    const isInsert = sql.trim().toUpperCase().startsWith('INSERT');
    const isUpdateDelete = sql.trim().toUpperCase().startsWith('UPDATE') || sql.trim().toUpperCase().startsWith('DELETE');
    
    if (isInsert || isUpdateDelete) {
      sqliteDb.run(sql, params, function(err) {
        if (err) return reject(err);
        // Return object structure matching mysql2 for compatibility
        resolve({
          insertId: this.lastID,
          affectedRows: this.changes
        });
      });
    } else {
      sqliteDb.all(sql, params, (err, rows) => {
        if (err) return reject(err);
        resolve(rows);
      });
    }
  });
}

// Unified Query interface
async function query(sql, params = []) {
  if (!dbType || (!mysqlPool && !sqliteDb)) {
    await initDatabase();
  }

  if (dbType === 'mysql') {
    try {
      const [rows] = await mysqlPool.execute(sql, params);
      return rows;
    } catch (err) {
      console.error('MySQL query error:', err.message, '\nSQL:', sql);
      throw err;
    }
  } else {
    try {
      // In SQLite, mysql style ? markers are compatible.
      // SQLite uses standard placeholders, which mysql2 uses as well.
      return await sqliteQuery(sql, params);
    } catch (err) {
      console.error('SQLite query error:', err.message, '\nSQL:', sql);
      throw err;
    }
  }
}

// SQLite schema migrations
async function runMigrationsSQLite() {
  const run = (sql) => new Promise((res, rej) => sqliteDb.run(sql, (err) => err ? rej(err) : res()));
  
  try {
    // 1. Admins Table
    await run(`
      CREATE TABLE IF NOT EXISTS admins (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT NOT NULL UNIQUE,
        password TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 2. Categories Table
    await run(`
      CREATE TABLE IF NOT EXISTS categories (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL UNIQUE,
        description TEXT
      )
    `);

    // 3. Notices Table
    await run(`
      CREATE TABLE IF NOT EXISTS notices (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        content TEXT NOT NULL,
        summary TEXT,
        category_id INTEGER,
        priority TEXT DEFAULT 'Medium',
        is_pinned INTEGER DEFAULT 0,
        views_count INTEGER DEFAULT 0,
        status TEXT DEFAULT 'Published',
        tags TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        expires_at DATETIME,
        FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
      )
    `);

    // 4. Attachments Table
    await run(`
      CREATE TABLE IF NOT EXISTS attachments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        notice_id INTEGER,
        file_path TEXT NOT NULL,
        file_name TEXT NOT NULL,
        file_type TEXT,
        file_size INTEGER,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (notice_id) REFERENCES notices(id) ON DELETE CASCADE
      )
    `);

    // 5. Views Table
    await run(`
      CREATE TABLE IF NOT EXISTS notice_views (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        notice_id INTEGER,
        ip_address TEXT,
        viewed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (notice_id) REFERENCES notices(id) ON DELETE CASCADE
      )
    `);

    // Seed default categories
    const categories = [
      ['Academics', 'Academic circulars, timetables, and college syllabus updates'],
      ['Placement', 'Placement drives, internship opportunities, and interview calls'],
      ['Events', 'College fests, technical events, workshops, and sports meets'],
      ['Circulars', 'General official circulars from administrative offices'],
      ['Exams', 'Exam schedules, hall tickets, and results notices'],
      ['Scholarships', 'Scholarship details and application guidelines']
    ];

    for (let cat of categories) {
      await run(`INSERT OR IGNORE INTO categories (name, description) VALUES ('${cat[0]}', '${cat[1]}')`);
    }

    // Seed Admin
    const admins = await sqliteQuery("SELECT * FROM admins LIMIT 1");
    if (admins.length === 0) {
      const hashedPassword = await bcrypt.hash('admin123', 10);
      await run(`
        INSERT INTO admins (username, password, email) 
        VALUES ('admin', '${hashedPassword}', 'admin@college.edu')
      `);
      console.log('Seeded default SQLite admin user (admin / admin123)');
    }

    console.log('SQLite migrations completed successfully.');
  } catch (err) {
    console.error('Error running SQLite migrations:', err);
  }
}

// MySQL migrations
async function runMigrationsMySQL() {
  try {
    // We execute table creations and seeding
    await mysqlPool.execute(`
      CREATE TABLE IF NOT EXISTS admins (
        id INT AUTO_INCREMENT PRIMARY KEY,
        username VARCHAR(50) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL,
        email VARCHAR(100) NOT NULL UNIQUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await mysqlPool.execute(`
      CREATE TABLE IF NOT EXISTS categories (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(50) NOT NULL UNIQUE,
        description VARCHAR(255)
      )
    `);

    await mysqlPool.execute(`
      CREATE TABLE IF NOT EXISTS notices (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        content TEXT NOT NULL,
        summary TEXT,
        category_id INT,
        priority ENUM('Low', 'Medium', 'High') DEFAULT 'Medium',
        is_pinned BOOLEAN DEFAULT FALSE,
        views_count INT DEFAULT 0,
        status ENUM('Draft', 'Published') DEFAULT 'Published',
        tags VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        expires_at DATETIME,
        FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
      )
    `);

    await mysqlPool.execute(`
      CREATE TABLE IF NOT EXISTS attachments (
        id INT AUTO_INCREMENT PRIMARY KEY,
        notice_id INT,
        file_path VARCHAR(255) NOT NULL,
        file_name VARCHAR(100) NOT NULL,
        file_type VARCHAR(50),
        file_size INT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (notice_id) REFERENCES notices(id) ON DELETE CASCADE
      )
    `);

    await mysqlPool.execute(`
      CREATE TABLE IF NOT EXISTS notice_views (
        id INT AUTO_INCREMENT PRIMARY KEY,
        notice_id INT,
        ip_address VARCHAR(45),
        viewed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (notice_id) REFERENCES notices(id) ON DELETE CASCADE
      )
    `);

    const categories = [
      ['Academics', 'Academic circulars, timetables, and college syllabus updates'],
      ['Placement', 'Placement drives, internship opportunities, and interview calls'],
      ['Events', 'College fests, technical events, workshops, and sports meets'],
      ['Circulars', 'General official circulars from administrative offices'],
      ['Exams', 'Exam schedules, hall tickets, and results notices'],
      ['Scholarships', 'Scholarship details and application guidelines']
    ];

    for (let cat of categories) {
      await mysqlPool.execute(`
        INSERT IGNORE INTO categories (name, description) VALUES (?, ?)
      `, cat);
    }

    const [admins] = await mysqlPool.execute("SELECT * FROM admins LIMIT 1");
    if (admins.length === 0) {
      const hashedPassword = await bcrypt.hash('admin123', 10);
      await mysqlPool.execute(`
        INSERT INTO admins (username, password, email) 
        VALUES (?, ?, ?)
      `, ['admin', hashedPassword, 'admin@college.edu']);
      console.log('Seeded default MySQL admin user (admin / admin123)');
    }

    console.log('MySQL migrations completed successfully.');
  } catch (err) {
    console.error('Error running MySQL migrations:', err);
  }
}

module.exports = {
  query,
  getDbType: () => dbType,
  initDatabase
};
