const dns = require('dns');
const mongoose = require('mongoose');

const OPTIONS = { serverSelectionTimeoutMS: 15000 };

// "querySrv ECONNREFUSED / ETIMEOUT" = this computer's DNS can't resolve the
// Atlas SRV record (common on Windows with Node 22+, and on some Wi-Fi/ISPs).
const isDnsError = (err) => /querySrv|ENOTFOUND|ECONNREFUSED|ETIMEOUT|EREFUSED/i.test(err.message);

async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri || uri.includes('<db_')) throw new Error('Put your real MongoDB username/password in MONGODB_URI in .env');

  try {
    // 1st try: use public DNS (Google + Cloudflare)
    dns.setServers(['8.8.8.8', '1.1.1.1', '8.8.4.4']);
    await mongoose.connect(uri, OPTIONS);
  } catch (err) {
    if (!isDnsError(err)) throw explain(err);
    // 2nd try: the network may block public DNS, so fall back to the system DNS
    console.warn('Public DNS failed, retrying with system DNS...');
    dns.setServers(SYSTEM_DNS);
    try {
      await mongoose.connect(uri, OPTIONS);
    } catch (err2) {
      throw explain(err2);
    }
  }
  console.log(`MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
}

const SYSTEM_DNS = dns.getServers();

function explain(err) {
  const m = err.message;
  let hint = '';
  if (/auth/i.test(m)) hint = 'Wrong DB username/password in .env (reset it in Atlas > Database Access).';
  else if (/querySrv|ENOTFOUND|ECONNREFUSED|ETIMEOUT|EREFUSED/i.test(m)) hint = 'DNS problem: switch to a mobile hotspot, or set Windows DNS to 8.8.8.8.';
  else if (/Server selection|timed out|whitelist|IP/i.test(m)) hint = 'Atlas > Network Access > Add IP Address > Allow access from anywhere (0.0.0.0/0). If it still fails, the Wi-Fi blocks port 27017: use a mobile hotspot.';
  err.message = hint ? `${m}\n  -> ${hint}` : m;
  return err;
}

module.exports = connectDB;
