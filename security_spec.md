# Security Specification & Payload-First TDD

## 1. Data Invariants
1. **Default Room Immutability**: Rooms with `isDefault == true` (`room_fast_1..3`, `room_std_1..3`) cannot be deleted by any client, and `isDefault` cannot be flipped to `false` on update.
2. **Creator & Room ID Integrity**: `id`, `creatorId`, `roomCode` (once set), and `isPrivate` (once set) are immutable on update, and `id` must match the document ID.
3. **Bounded Payloads**: All strings (`name`, `text`, `sender`, `last_event`, `nick`), maps (`votes`, `night_actions`, `komissar_checked`), arrays (`invitedUsers` <= 30), and numeric bounds (`max_players` 5–50, `players_count` 0–50) are strictly constrained to prevent resource exhaustion.
4. **No Orphan Subcollections**: Players and chat messages under `/rooms/{roomId}/players/{playerId}` and `/rooms/{roomId}/messages/{messageId}` require the parent room document to exist.
5. **No PII Exposure & Unique Nicknames**: Zero personal data (`email`, `phone`, `address`) is stored; `/nicknames/{nickId}` disables `list` queries and only permits exact `get` lookups and single-owner updates.
6. **Query-Rule Alignment**: All client `list` queries explicitly filter with `where('max_players', '>=', 5)`, `where('joinedAt', '>=', 0)`, or `where('timestamp', '>=', 0)` matching `firestore.rules`.

## 2. Adversarial Payloads Tested
- Attempting `delete` on default room `room_fast_1` (`isDefault == true`) -> `PERMISSION_DENIED`.
- Attempting `update` flipping `isDefault: false` or modifying `roomCode`/`isPrivate` -> `PERMISSION_DENIED`.
- Attempting `list` on `/nicknames` -> `PERMISSION_DENIED`.
- Injecting shadow fields (`isAdmin: true`) into `/rooms/{roomId}`, `/players/{playerId}`, or `/nicknames/{nickId}` -> `PERMISSION_DENIED`.
- Injecting oversized strings (`name.size() > 50`, `text.size() > 400`, `roomId.size() > 64`) -> `PERMISSION_DENIED`.
- Creating a message under a non-existent `/rooms/missing_room/messages/m1` -> `PERMISSION_DENIED`.
