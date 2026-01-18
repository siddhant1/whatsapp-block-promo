# WhatsApp Chat Cleanup

Tools for cleaning up WhatsApp chats - delete business accounts and auto-archive promotional messages.

## Setup

```bash
cd whatsapp-cleanup
npm install
```

## Commands

### Delete Business Account Chats

Delete all chats from WhatsApp Business accounts:

```bash
npm run dry-run    # Preview what will be deleted
npm start          # Actually delete
```

### Archive Promotional Chats

Archive chats from enterprise/verified business accounts (Swiggy, Zepto, banks, etc.) while keeping personal business accounts:

```bash
npm run archive-promo:dry   # Preview what will be archived
npm run archive-promo       # Actually archive
```

### Watch Mode

Run continuously to auto-archive promotional messages as they arrive:

```bash
npm run watch
```

Press `Ctrl+C` to stop.

### Logout

Clear your saved session (you'll need to scan QR code again):

```bash
npm run logout
```

## How Detection Works

| Type | Detection | Action |
|------|-----------|--------|
| Business accounts | `isBusiness` flag | Deleted with `npm start` |
| Promotional accounts | `isEnterprise` or `verifiedName` | Archived with `archive-promo` or `watch` |

**Promotional accounts** are large/verified businesses like Swiggy, Zepto, Amazon, banks - not small personal businesses.

## Notes

- **First run**: Scan QR code with your phone
- **Subsequent runs**: Session is saved locally
- **Groups are skipped**: Only individual chats are processed
- **Use dry-run first**: Always preview before making changes

