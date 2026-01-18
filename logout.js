import pkg from 'whatsapp-web.js';
const { Client, LocalAuth } = pkg;

async function logout() {
  console.log('🔓 Logging out of WhatsApp...\n');

  const client = new Client({
    authStrategy: new LocalAuth(),
    puppeteer: {
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    }
  });

  client.on('ready', async () => {
    try {
      await client.logout();
      console.log('✅ Logged out successfully!');
      console.log('   Session cleared. You will need to scan QR code on next run.');
      process.exit(0);
    } catch (err) {
      console.error('❌ Logout failed:', err.message);
      await client.destroy();
      process.exit(1);
    }
  });

  client.on('auth_failure', () => {
    console.log('ℹ️  No active session found.');
    process.exit(0);
  });

  console.log('⏳ Connecting to WhatsApp...\n');
  await client.initialize();
}

logout().catch(console.error);
