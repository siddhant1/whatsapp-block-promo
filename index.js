import pkg from 'whatsapp-web.js';
const { Client, LocalAuth } = pkg;
import qrcode from 'qrcode-terminal';

const DRY_RUN = process.env.DRY_RUN === 'true';

async function main() {
  console.log('🚀 WhatsApp Chat Cleanup Tool');
  console.log(DRY_RUN ? '📋 DRY RUN MODE - No chats will be deleted\n' : '⚠️  LIVE MODE - Chats will be deleted\n');

  const client = new Client({
    authStrategy: new LocalAuth(),
    puppeteer: {
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
      protocolTimeout: 1200000 // 2 minutes timeout for large chat lists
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

  client.on('ready', async () => {
    console.log('✅ Client is ready!\n');

    try {
      const chats = await client.getChats();
      console.log(`📊 Found ${chats.length} total chats\n`);

      const chatsToDelete = [];
      let processed = 0;
      const nonGroupChats = chats.filter(c => !c.isGroup);
      console.log(`⏳ Scanning ${nonGroupChats.length} individual chats for business accounts...\n`);

      for (const chat of nonGroupChats) {
        processed++;
        if (processed % 50 === 0) {
          console.log(`   Processed ${processed}/${nonGroupChats.length} chats...`);
        }

        // Check if it's a business account
        try {
          const contact = await chat.getContact();
          if (contact.isBusiness) {
            chatsToDelete.push({
              chat,
              name: chat.name,
              id: chat.id._serialized
            });
          }
        } catch (err) {
          // Skip if we can't get contact info
        }
      }

      console.log(`\n🔍 Found ${chatsToDelete.length} business/promotional chats:\n`);

      if (chatsToDelete.length === 0) {
        console.log('No business accounts found.');
        await client.destroy();
        process.exit(0);
      }

      // List all chats that will be deleted
      for (const { name } of chatsToDelete) {
        console.log(`  - ${name}`);
      }
      console.log('');

      if (DRY_RUN) {
        console.log('📋 DRY RUN: No chats were deleted.');
        console.log('   Run without DRY_RUN=true to delete these chats.');
      } else {
        console.log('🗑️  Deleting chats...\n');

        let deleted = 0;
        let failed = 0;

        for (const { chat, name } of chatsToDelete) {
          try {
            await chat.delete();
            console.log(`  ✅ Deleted: ${name}`);
            deleted++;
            // Small delay to avoid rate limiting
            await new Promise(resolve => setTimeout(resolve, 500));
          } catch (err) {
            console.log(`  ❌ Failed to delete ${name}: ${err.message}`);
            failed++;
          }
        }

        console.log(`\n📊 Summary: ${deleted} deleted, ${failed} failed`);
      }

      await client.destroy();
      console.log('\n👋 Done! Client disconnected.');
      process.exit(0);

    } catch (error) {
      console.error('❌ Error:', error);
      await client.destroy();
      process.exit(1);
    }
  });

  client.on('disconnected', (reason) => {
    console.log('🔌 Client disconnected:', reason);
  });

  console.log('⏳ Initializing WhatsApp client...\n');
  await client.initialize();
}

main().catch(console.error);
