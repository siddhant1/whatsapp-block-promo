import pkg from 'whatsapp-web.js';
const { Client, LocalAuth } = pkg;
import qrcode from 'qrcode-terminal';

async function main() {
  console.log('👀 WhatsApp Promotional Message Watcher');
  console.log('   Auto-archives messages from enterprise/verified business accounts');
  console.log('   (Skips personal business accounts)\n');

  const client = new Client({
    authStrategy: new LocalAuth(),
    puppeteer: {
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
      protocolTimeout: 120000
    }
  });

  client.on('qr', (qr) => {
    console.log('📱 Scan this QR code with WhatsApp:\n');
    qrcode.generate(qr, { small: true });
  });

  client.on('authenticated', () => {
    console.log('✅ Authenticated successfully');
  });

  client.on('auth_failure', (msg) => {
    console.error('❌ Authentication failed:', msg);
    process.exit(1);
  });

  client.on('ready', () => {
    console.log('✅ Client is ready!');
    console.log('👂 Listening for promotional messages... (Ctrl+C to stop)\n');
  });

  // Handle new chats
  client.on('chat_new', async (chat) => {
    try {
      if (chat.isGroup) return;

      const contact = await chat.getContact();
      const isPromotional = contact.isEnterprise || contact.verifiedName;

      if (isPromotional) {
        const reason = contact.isEnterprise ? 'enterprise' : 'verified';
        console.log(`📦 New ${reason} business chat: ${chat.name}`);
        await chat.archive();
        console.log(`   ✅ Archived: ${chat.name}`);
      }
    } catch (err) {
      // Silently skip errors
    }
  });

  // Handle incoming messages (for existing chats)
  client.on('message', async (message) => {
    try {
      const chat = await message.getChat();

      // Skip group chats or already archived
      if (chat.isGroup || chat.archived) return;

      const contact = await message.getContact();

      // Only archive enterprise or verified business accounts (not personal businesses)
      const isPromotional = contact.isEnterprise || contact.verifiedName;

      if (isPromotional) {
        const reason = contact.isEnterprise ? 'enterprise' : 'verified';
        console.log(`📦 Archiving ${reason} business: ${chat.name}`);
        await chat.archive();
        console.log(`   ✅ Archived: ${chat.name}`);
      }
    } catch (err) {
      // Silently skip errors
    }
  });

  client.on('disconnected', (reason) => {
    console.log('🔌 Client disconnected:', reason);
    process.exit(0);
  });

  // Handle graceful shutdown
  process.on('SIGINT', async () => {
    console.log('\n👋 Shutting down...');
    await client.destroy();
    process.exit(0);
  });

  console.log('⏳ Initializing WhatsApp client...\n');
  await client.initialize();
}

main().catch(console.error);
