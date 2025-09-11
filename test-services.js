/**
 * @file test-services.js
 * @description Quick test script to verify all cloud services are properly configured.
 * Run with: node test-services.js
 */

const { Storage } = require('@google-cloud/storage');
const { createClient } = require('redis');
const { Client } = require('pg');

async function testServices() {
  console.log('🧪 Testing TextRay Cloud Services');
  console.log('==================================\n');

  // Load environment variables
  require('dotenv').config({ path: '.env.local' });

  let allTestsPassed = true;

  // Test 1: Google Cloud Storage
  try {
    console.log('1. Testing Google Cloud Storage...');
    const storage = new Storage({
      projectId: process.env.GOOGLE_CLOUD_PROJECT_ID,
      keyFilename: process.env.GOOGLE_APPLICATION_CREDENTIALS,
    });

    const bucket = storage.bucket(process.env.GOOGLE_CLOUD_STORAGE_BUCKET);
    const [exists] = await bucket.exists();
    
    if (exists) {
      console.log('   ✅ GCS bucket exists and accessible');
    } else {
      console.log('   ❌ GCS bucket not found');
      allTestsPassed = false;
    }
  } catch (error) {
    console.log('   ❌ GCS connection failed:', error.message);
    allTestsPassed = false;
  }

  // Test 2: Redis
  try {
    console.log('2. Testing Redis connection...');
    const redis = createClient({ url: process.env.REDIS_URL });
    await redis.connect();
    
    const pong = await redis.ping();
    if (pong === 'PONG') {
      console.log('   ✅ Redis connection successful');
    } else {
      console.log('   ❌ Redis ping failed');
      allTestsPassed = false;
    }
    
    await redis.disconnect();
  } catch (error) {
    console.log('   ❌ Redis connection failed:', error.message);
    allTestsPassed = false;
  }

  // Test 3: PostgreSQL
  try {
    console.log('3. Testing PostgreSQL connection...');
    const client = new Client({ connectionString: process.env.DATABASE_URL });
    await client.connect();
    
    const result = await client.query('SELECT 1 as test');
    if (result.rows[0].test === 1) {
      console.log('   ✅ PostgreSQL connection successful');
    } else {
      console.log('   ❌ PostgreSQL query failed');
      allTestsPassed = false;
    }
    
    await client.end();
  } catch (error) {
    console.log('   ❌ PostgreSQL connection failed:', error.message);
    allTestsPassed = false;
  }

  // Summary
  console.log('\n' + '='.repeat(40));
  if (allTestsPassed) {
    console.log('🎉 All services configured correctly!');
    console.log('✅ Ready to run: npm run dev');
  } else {
    console.log('❌ Some services need configuration');
    console.log('📖 Check CLOUD-SETUP-CHECKLIST.md for help');
  }
}

// Run tests
testServices().catch(console.error);
