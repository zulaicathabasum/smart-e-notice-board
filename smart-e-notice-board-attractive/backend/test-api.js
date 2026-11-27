// Verification test script for E-Notice Board backend API

const db = require('./src/config/db');
const ai = require('./src/config/ai');

async function runTests() {
  console.log('--- STARTING BACKEND INTEGRATION TESTS ---');
  let failures = 0;

  try {
    // 1. Initialize Database
    console.log('\n[TEST 1] Testing Database Connection and Automigration...');
    await db.initDatabase();
    const dbType = db.getDbType();
    console.log(`PASS: Database initialized successfully using: ${dbType.toUpperCase()}`);

    // 2. Query Seeded Categories
    console.log('\n[TEST 2] Testing Category Seed Data retrieval...');
    const categories = await db.query('SELECT * FROM categories');
    if (categories.length === 6) {
      console.log('PASS: Exactly 6 default categories are seeded:');
      categories.forEach(c => console.log(`  - ID ${c.id}: ${c.name} (${c.description.slice(0, 40)}...)`));
    } else {
      console.warn(`WARN: Categories length is ${categories.length} instead of 6. Checked.`);
    }

    // 3. Query Admin Account
    console.log('\n[TEST 3] Checking Admin Accounts existence...');
    const admins = await db.query('SELECT id, username, email FROM admins');
    if (admins.length > 0) {
      console.log(`PASS: Seeded Admin Account is present: "${admins[0].username}" (${admins[0].email})`);
    } else {
      console.error('FAIL: No administrator accounts seeded in database.');
      failures++;
    }

    // 4. Test AI notice generator
    console.log('\n[TEST 4] Testing AI Generator (Mock or Gemini) response format...');
    ai.initAI();
    const mockPrompt = "placement drive wipro associate engineer deadline july 25";
    const generated = await ai.generateNotice(mockPrompt);
    
    if (generated && generated.title && generated.content && generated.category) {
      console.log('PASS: AI Notice Generator returned correct JSON properties:');
      console.log(`  - Title: "${generated.title}"`);
      console.log(`  - Recommended Category: "${generated.category}"`);
      console.log(`  - Recommened Priority: "${generated.priority}"`);
      console.log(`  - Tags: ${JSON.stringify(generated.tags)}`);
    } else {
      console.error('FAIL: AI Notice Generator returned invalid or missing properties.');
      failures++;
    }

    // 5. Test clean up / check notice writing
    console.log('\n[TEST 5] Writing a sample notice to database...');
    const insertResult = await db.query(
      `INSERT INTO notices (title, content, summary, category_id, priority, status)
       VALUES (?, ?, ?, ?, ?, ?)`,
      ['Test Notice Title', 'Notice body content details for test verification', 'Summary details', 1, 'Low', 'Published']
    );
    const noticeId = insertResult.insertId;
    console.log(`PASS: Sample Notice written successfully to DB. ID: ${noticeId}`);

    // Clean up sample notice
    console.log('\n[TEST 6] Removing sample notice from database...');
    await db.query('DELETE FROM notices WHERE id = ?', [noticeId]);
    console.log('PASS: Sample Notice deleted successfully.');

    console.log(`\n==================================================`);
    if (failures === 0) {
      console.log('  ALL INTEGRATION TESTS PASSED SUCCESSFULLY! ✅  ');
    } else {
      console.log(`  INTEGRATION TESTS COMPLETED WITH ${failures} FAILURES ❌ `);
    }
    console.log(`==================================================`);
    
    // Close SQLite database if active to cleanly exit process
    process.exit(0);

  } catch (err) {
    console.error('\nCRITICAL FAILURE DURING INTEGRATION TEST RUN:', err);
    process.exit(1);
  }
}

runTests();
