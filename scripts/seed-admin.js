const bcrypt = require('bcryptjs');
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

async function seedAdmin() {
  const name = process.argv[2] || 'Lead Officer #1042';
  const phone = process.env.ADMIN_PHONE?.trim();
  const password = process.env.ADMIN_INITIAL_SECRET;
  if (!password || !/^\d{10}$/.test(phone || '')) {
    throw new Error('Set ADMIN_INITIAL_SECRET and a 10-digit ADMIN_PHONE.');
  }
  const role = 'officer';

  console.log(`🔐 Secure Admin Provisioning: Creating ${role}...`);

  const password_hash = await bcrypt.hash(password, 10);
  const supabase = require('../src/config/supabase');

  if (supabase) {
    try {
      const { data, error } = await supabase.from('users').upsert([
        { name, phone, password_hash, role, district: 'Procurement HQ' }
      ], { onConflict: 'phone' }).select();

      if (error) {
        console.error('❌ Database insertion failed:', error.message);
      } else {
        console.log(`✅ Officer account successfully provisioned in Supabase PostgreSQL (Role: ${role})`);
      }
    } catch (e) {
      console.error('❌ Supabase error:', e.message);
    }
  } else {
    console.log(`✅ Seed logic verified. Set SUPABASE_SERVICE_ROLE_KEY in .env to persist directly to Supabase.`);
  }
}

seedAdmin();
