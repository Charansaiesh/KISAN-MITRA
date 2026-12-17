const https = require('https');
require('dotenv').config();

const apiKey = process.env.FAST2SMS_API_KEY;
if (!apiKey) throw new Error('FAST2SMS_API_KEY is required.');

// Check account / wallet details or test sending
const options = {
  hostname: 'www.fast2sms.com',
  port: 443,
  path: '/dev/wallet',
  method: 'POST',
  headers: {
    'authorization': apiKey
  }
};

const req = https.request(options, (res) => {
  res.resume();
  res.on('end', () => {
    console.log('Fast2SMS Wallet / Key Verification HTTP status:', res.statusCode);
  });
});

req.on('error', (e) => {
  console.error('Request error:', e.message);
});

req.end();
