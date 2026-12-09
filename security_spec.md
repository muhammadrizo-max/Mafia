# Security Specification & Payload-First TDD

## 1. Data Invariants
1. **Default Room Immutability**: Rooms with `isDefault == true` (`room_fast_1..3`, `room_std_1..3`) cannot be deleted by any client, and `isDefault` cannot be flipped to `false` on update.
2. **Creator & Room ID Integrity**: `id` and `creatorId` are immutable once a room is created, and `id` must match the document ID.
3. **Bounded Payloads**: All strings (`name`, `text`, `sender`, `last_event`), maps (`votes`, `night_actions`, `komissar_checked`), and numeric bounds (`max_players` 5–50, `players_count` 0–50) are strictly constrained to prevent resource exhaustion.
4. **No Orphan Subcollections**: Players and chat messages under `/rooms/{roomId}/players/{playerId}` and `/rooms/{roomId}/messages/{messageId}` require the parent room document to exist.
5. **No PII Exposure**: Zero personal data (`email`, `phone`, `address`) is stored in any room, player, or message document.

## 2. Adversarial Payloads Tested
- Attempting `delete` on default room `room_fast_1` (`isDefault == true`) -> `PERMISSION_DENIED`.
- Attempting `update` flipping `isDefault: false` on a default room -> `PERMISSION_DENIED`.
- Injecting shadow fields (`isAdmin: true`) into `/rooms/{roomId}` or `/players/{playerId}` -> `PERMISSION_DENIED`.
- Injecting oversized strings (`name.size() > 50`, `text.size() > 400`, `roomId.size() > 128`) -> `PERMISSION_DENIED`.
- Creating a room with invalid `phase` or `max_players > 50` or `max_players < 5` -> `PERMISSION_DENIED`.
- Creating a message under a non-existent `/rooms/missing_room/messages/m1` -> `PERMISSION_DENIED`.
