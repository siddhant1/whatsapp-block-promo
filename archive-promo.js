import pkg from 'whatsapp-web.js';
const { Client, LocalAuth } = pkg;
import qrcode from 'qrcode-terminal';

const DRY_RUN = process.env.DRY_RUN === 'true';

async function main() {
  console.log('📦 WhatsApp Promotional Chat Archiver');
  console.log(DRY_RUN ? '📋 DRY RUN MODE - No chats will be archived\n' : '⚠️  LIVE MODE - Chats will be archived\n');

  const client = new Client({
    authStrategy: new LocalAuth(),
    puppeteer: {
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
      protocolTimeout: 1200000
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

      const promoChats = [];
      let processed = 0;
      const nonGroupChats = chats.filter(c => !c.isGroup && !c.archived);
      console.log(`⏳ Scanning ${nonGroupChats.length} unarchived individual chats...\n`);

      for (const chat of nonGroupChats) {
        processed++;
        if (processed % 50 === 0) {
          console.log(`   Processed ${processed}/${nonGroupChats.length} chats...`);
        }

        try {
          const contact = await chat.getContact();
          const isPromotional = contact.isEnterprise || contact.verifiedName;

          if (isPromotional) {
            promoChats.push({
              chat,
              name: chat.name,
              reason: contact.isEnterprise ? 'enterprise' : 'verified',
              id: chat.id._serialized
            });
          }
        } catch (err) {
          // Skip if we can't get contact info
        }
      }

      console.log(`\n🔍 Found ${promoChats.length} promotional chats:\n`);

      if (promoChats.length === 0) {
        console.log('No promotional chats found.');
        await client.destroy();
        process.exit(0);
      }

      // List all chats that will be archived
      for (const { name, reason } of promoChats) {
        console.log(`  - ${name} (${reason})`);
      }
      console.log('');

      if (DRY_RUN) {
        console.log('📋 DRY RUN: No chats were archived.');
        console.log('   Run without DRY_RUN=true to archive these chats.');
      } else {
        console.log('📦 Archiving chats...\n');

        let archived = 0;
        let failed = 0;

        for (const { chat, name } of promoChats) {
          try {
            await chat.archive();
            console.log(`  ✅ Archived: ${name}`);
            archived++;
            await new Promise(resolve => setTimeout(resolve, 300));
          } catch (err) {
            console.log(`  ❌ Failed to archive ${name}: ${err.message}`);
            failed++;
          }
        }

        console.log(`\n📊 Summary: ${archived} archived, ${failed} failed`);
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
