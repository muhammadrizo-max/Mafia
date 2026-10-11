import http.server
import socketserver
import json
import random
import time
import threading
import uuid
from urllib.parse import parse_qs, urlparse

PORT = 8000

# ROLES DEFINITIONS
ROLES = {
    "DON": {
        "id": "DON",
        "name": "Don (Mafiya Boshlig'i)",
        "team": "mafia",
        "teamText": "Mafiya Guruhi",
        "icon": "👑",
        "desc": "Mafiya guruhining rahbari. Tunda otiladigan qurbon bo'yicha so'nggi qarorni beradi."
    },
    "MAFIA": {
        "id": "MAFIA",
        "name": "Oddiy Mafiya",
        "team": "mafia",
        "teamText": "Mafiya Guruhi",
        "icon": "🥷",
        "desc": "Don buyrug'i bilan tunda tinch aholini yo'q qilishda qatnashadi."
    },
    "ADVOKAT": {
        "id": "ADVOKAT",
        "name": "Advokat",
        "team": "mafia",
        "teamText": "Mafiya Guruhi",
        "icon": "💼",
        "desc": "Mafiya a'zolarini himoya qiladi va ularni komissar tekshiruvidan yashirishga yordam beradi."
    },
    "CITIZEN": {
        "id": "CITIZEN",
        "name": "Oddiy Tinch Aholi",
        "team": "citizens",
        "teamText": "Tinch Aholi",
        "icon": "👤",
        "desc": "Maxsus qobiliyati yo'q. Asosiy quroli — mantiqiy fikrlash va kunlik ovoz berish."
    },
    "KOMISSAR": {
        "id": "KOMISSAR",
        "name": "Komissar (Sherif)",
        "team": "citizens",
        "teamText": "Tinch Aholi",
        "icon": "🕵️‍♂️",
        "desc": "Tunda o'yinchini tekshirishi (mafiya ekanini bilish) yoki otib tashlashi mumkin."
    },
    "SERJANT": {
        "id": "SERJANT",
        "name": "Serjant",
        "team": "citizens",
        "teamText": "Tinch Aholi",
        "icon": "👮‍♂️",
        "desc": "Komissar yordamchisi. Komissar halok bo'lsa, uning o'rnini egallaydi."
    },
    "DOKTOR": {
        "id": "DOKTOR",
        "name": "Doktor",
        "team": "citizens",
        "teamText": "Tinch Aholi",
        "icon": "🩺",
        "desc": "Har tunda bir o'yinchini mafiya otishidan davolab qutqaradi."
    },
    "MADAM": {
        "id": "MADAM",
        "name": "Madam",
        "team": "citizens",
        "teamText": "Tinch Aholi",
        "icon": "💃",
        "desc": "Har tunda bitta o'yinchining tungi qobiliyatini bloklaydi."
    },
    "MANYK": {
        "id": "MANYK",
        "name": "Manyak",
        "team": "neutral",
        "teamText": "Uchinchi Tomon",
        "icon": "🔪",
        "desc": "Mustaqil o'ynaydi. Har tunda alohida qurbonini o'ldiradi."
    }
}

BOT_NAMES = ['Anvar', 'Malika', 'Sardor', 'Jasur', 'Diyora', 'Bobur', 'Nodira', 'Bekzod', 'Shahzoda', 'Otabek', 'Kamola', 'Rustam', 'Dilnoza', 'Farrukh']

BOT_PHRASES_DAY = [
    "Meningcha {name} o'zini juda shubhali tutyapti!",
    "Men tinch aholiman, menga ovoz bermanglar!",
    "Komissar tunda kimni tekshirdi?",
    "Mening fikrimcha {name} mafiya bo'lishi mumkin.",
    "Ovoz berishda shoshilmaylik, dalillarni ko'raylik.",
    "Barcha mantiqan o'ylasin, xato qilmaylik!",
    "{name} nega jim o'tiribsiz? Sizdan shubhalanayapman."
]

# In-Memory Game Store
rooms_db = {
    "room_fast_1": {
        "id": "room_fast_1",
        "name": "Tezkor Xona #1",
        "type": "fast",
        "badge": "⚡ TEZKOR (12-15 MIN)",
        "max_players": 15,
        "current_players_count": 4,
        "is_fast": True,
        "phase": "lobby", # 'lobby', 'night', 'day'
        "phase_end_time": 0,
        "duration_sec": 20,
        "players": [],
        "chat": [],
        "night_actions": {},
        "votes": {},
        "last_event": ""
    },
    "room_std_1": {
        "id": "room_std_1",
        "name": "Standart Xona #1",
        "type": "standard",
        "badge": "STANDART",
        "max_players": 20,
        "current_players_count": 6,
        "is_fast": False,
        "phase": "lobby",
        "phase_end_time": 0,
        "duration_sec": 45,
        "players": [],
        "chat": [],
        "night_actions": {},
        "votes": {},
        "last_event": ""
    },
    "room_std_2": {
        "id": "room_std_2",
        "name": "Standart Xona #2",
        "type": "standard",
        "badge": "STANDART",
        "max_players": 30,
        "current_players_count": 12,
        "is_fast": False,
        "phase": "lobby",
        "phase_end_time": 0,
        "duration_sec": 45,
        "players": [],
        "chat": [],
        "night_actions": {},
        "votes": {},
        "last_event": ""
    },
    "room_std_3": {
        "id": "room_std_3",
        "name": "Standart Xona #3",
        "type": "standard",
        "badge": "STANDART",
        "max_players": 50,
        "current_players_count": 3,
        "is_fast": False,
        "phase": "lobby",
        "phase_end_time": 0,
        "duration_sec": 45,
        "players": [],
        "chat": [],
        "night_actions": {},
        "votes": {},
        "last_event": ""
    }
}

state_lock = threading.Lock()

def check_phase_transitions():
    while True:
        time.sleep(1)
        now = time.time()
        with state_lock:
            for room_id, room in list(rooms_db.items()):
                if room["phase"] in ["night", "day"] and room["phase_end_time"] > 0:
                    if now >= room["phase_end_time"]:
                        if room["phase"] == "night":
                            process_night_outcomes(room)
                        elif room["phase"] == "day":
                            process_day_outcomes(room)

def process_night_outcomes(room):
    actions = room["night_actions"]
    mafia_target = actions.get("MAFIA_KILL") or actions.get("DON_KILL")
    doctor_heal = actions.get("DOCTOR_HEAL")
    manyak_target = actions.get("MANYK_KILL")
    komissar_shoot = actions.get("KOMISSAR_SHOOT")
    madam_block = actions.get("MADAM_BLOCK")

    if madam_block and doctor_heal and madam_block == actions.get("DOCTOR_USER_ID"):
        doctor_heal = None

    killed_ids = set()

    if mafia_target and mafia_target != doctor_heal:
        killed_ids.add(mafia_target)

    if manyak_target and manyak_target != doctor_heal:
        killed_ids.add(manyak_target)

    if komissar_shoot and komissar_shoot != doctor_heal:
        killed_ids.add(komissar_shoot)

    killed_names = []
    for p in room["players"]:
        if p["id"] in killed_ids and not p["isDead"]:
            p["isDead"] = True
            killed_names.append(f"{p['name']} ({p['numId']})")

    room["phase"] = "day"
    duration = 25 if room["is_fast"] else 45
    room["phase_end_time"] = time.time() + duration
    room["night_actions"] = {}
    room["votes"] = {}

    if killed_names:
        msg = f"☀️ Quyosh chiqdi. Tunda halok bo'ldi: {', '.join(killed_names)}"
        room["last_event"] = f"{', '.join(killed_names)} o'ldirildi!"
    else:
        msg = "☀️ Quyosh chiqdi. Tunda hech kim zarar ko'rmadi!"
        room["last_event"] = "Tunda tinchlik saqlandi!"

    room["chat"].append({
        "id": str(uuid.uuid4()),
        "sender": "Tizim",
        "text": msg,
        "type": "system",
        "timestamp": time.time()
    })

    trigger_bot_chats(room)

def process_day_outcomes(room):
    votes = room["votes"]
    vote_counts = {}
    for voter_id, target_id in votes.items():
        vote_counts[target_id] = vote_counts.get(target_id, 0) + 1

    alive_bots = [p for p in room["players"] if not p["isUser"] and not p["isDead"]]
    alive_all = [p for p in room["players"] if not p["isDead"]]

    if alive_all:
        for bot in alive_bots:
            if bot["id"] not in votes:
                target = random.choice(alive_all)
                vote_counts[target["id"]] = vote_counts.get(target["id"], 0) + 1

    executed_p = None
    max_v = 0
    for pid, count in vote_counts.items():
        if count > max_v:
            max_v = count
            executed_p = next((p for p in room["players"] if p["id"] == pid), None)

    if executed_p and max_v >= 2:
        executed_p["isDead"] = True
        msg = f"🏛️ Ko'pchilik ovozi bilan {executed_p['name']} ({executed_p['numId']}) qatl qilindi! Roli: {ROLES[executed_p['roleKey']]['name']}"
        room["last_event"] = f"{executed_p['name']} qatl qilindi!"
    else:
        msg = "🏛️ Ovozlar teng kelgani sababli hech kim qatl qilinmadi."
        room["last_event"] = "Hech kim qatl qilinmadi"

    room["chat"].append({
        "id": str(uuid.uuid4()),
        "sender": "Tizim",
        "text": msg,
        "type": "system",
        "timestamp": time.time()
    })

    room["phase"] = "night"
    duration = 20 if room["is_fast"] else 30
    room["phase_end_time"] = time.time() + duration
    room["votes"] = {}
    room["night_actions"] = {}

    room["chat"].append({
        "id": str(uuid.uuid4()),
        "sender": "Tizim",
        "text": "🌙 Shaharga qayta tun tushdi. Maxsus rollar tungi tanlovni amalga oshirsin.",
        "type": "night-action",
        "timestamp": time.time()
    })

def trigger_bot_chats(room):
    alive_bots = [p for p in room["players"] if not p["isUser"] and not p["isDead"]]
    alive_all = [p for p in room["players"] if not p["isDead"]]
    if not alive_bots or not alive_all:
        return

    selected_bot = random.choice(alive_bots)
    target = random.choice(alive_all)
    phrase_tmpl = random.choice(BOT_PHRASES_DAY)
    phrase = phrase_tmpl.format(name=f"{target['name']} ({target['numId']})")

    room["chat"].append({
        "id": str(uuid.uuid4()),
        "sender": f"{selected_bot['name']} ({selected_bot['numId']})",
        "text": phrase,
        "type": "user",
        "timestamp": time.time()
    })

timer_thread = threading.Thread(target=check_phase_transitions, daemon=True)
timer_thread.start()

class PythonBackendHandler(http.server.BaseHTTPRequestHandler):

    def _send_cors_headers(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")

    def do_OPTIONS(self):
        self.send_response(200)
        self._send_cors_headers()
        self.end_headers()

    def _respond_json(self, data, status=200):
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self._send_cors_headers()
        self.end_headers()
        self.wfile.write(json.dumps(data, ensure_ascii=False).encode('utf-8'))

    def do_GET(self):
        parsed_url = urlparse(self.path)
        path = parsed_url.path
        query = parse_qs(parsed_url.query)

        if path == "/api/status":
            self._respond_json({
                "status": "online",
                "engine": "Python 3.10 Mafia Backend",
                "active_rooms": len(rooms_db)
            })

        elif path == "/api/roles":
            self._respond_json({"roles": ROLES})

        elif path == "/api/rooms":
            with state_lock:
                room_list = []
                for rid, r in rooms_db.items():
                    room_list.append({
                        "id": r["id"],
                        "name": r["name"],
                        "type": r["type"],
                        "badge": r["badge"],
                        "max_players": r["max_players"],
                        "current_players_count": len(r["players"]) if r["players"] else r["current_players_count"],
                        "is_fast": r["is_fast"],
                        "phase": r["phase"]
                    })
            self._respond_json({"rooms": room_list})

        elif path == "/api/game/state":
            room_id = query.get("roomId", [None])[0]
            user_id = query.get("userId", [None])[0]

            if not room_id or room_id not in rooms_db:
                self._respond_json({"error": "Xona topilmadi"}, status=404)
                return

            with state_lock:
                room = rooms_db[room_id]
                now = time.time()
                time_remaining = max(0, int(room["phase_end_time"] - now)) if room["phase_end_time"] > 0 else 0

                user_player = next((p for p in room["players"] if p["id"] == user_id), None)
                user_role_key = user_player["roleKey"] if user_player else None
                user_team = ROLES[user_role_key]["team"] if user_role_key else None

                masked_players = []
                for p in room["players"]:
                    p_role_info = ROLES[p["roleKey"]]
                    show_role = (
                        p["isDead"] or 
                        p["id"] == user_id or 
                        (user_team == "mafia" and p_role_info["team"] == "mafia")
                    )

                    masked_players.append({
                        "id": p["id"],
                        "name": p["name"],
                        "numId": p["numId"],
                        "isDead": p["isDead"],
                        "isUser": p["isUser"],
                        "role": p_role_info if show_role else {"name": "???", "icon": "👤", "team": "unknown"},
                        "votes": list(room["votes"].values()).count(p["id"])
                    })

                self._respond_json({
                    "roomId": room["id"],
                    "roomName": room["name"],
                    "isFast": room["is_fast"],
                    "phase": room["phase"],
                    "timeRemaining": time_remaining,
                    "lastEvent": room["last_event"],
                    "players": masked_players,
                    "chat": room["chat"][-50:],
                    "userRole": ROLES[user_role_key] if user_role_key else None
                })

        else:
            self._respond_json({"error": "Not Found"}, status=404)

    def do_POST(self):
        parsed_url = urlparse(self.path)
        path = parsed_url.path

        content_length = int(self.headers.get('Content-Length', 0))
        post_data = self.rfile.read(content_length).decode('utf-8') if content_length > 0 else "{}"
        
        try:
            body = json.loads(post_data)
        except Exception:
            body = {}

        if path == "/api/rooms/create":
            name = body.get("name", "Maxsus Xona")
            type_val = body.get("type", "public")
            max_p = int(body.get("max_players", 10))
            max_p = max(7, min(50, max_p))

            new_id = f"custom_{uuid.uuid4().hex[:6]}"
            new_room = {
                "id": new_id,
                "name": name,
                "type": type_val,
                "badge": "CUSTOM",
                "max_players": max_p,
                "current_players_count": 1,
                "is_fast": False,
                "phase": "lobby",
                "phase_end_time": 0,
                "duration_sec": 45,
                "players": [],
                "chat": [],
                "night_actions": {},
                "votes": {},
                "last_event": ""
            }

            with state_lock:
                rooms_db[new_id] = new_room

            self._respond_json({"success": True, "room": new_room})

        elif path == "/api/rooms/join":
            room_id = body.get("roomId")
            user_id = body.get("userId")
            user_name = body.get("userName", "Foydalanuvchi")

            if not room_id or room_id not in rooms_db:
                self._respond_json({"error": "Xona topilmadi"}, status=404)
                return

            with state_lock:
                room = rooms_db[room_id]

                if not room["players"] or room["phase"] == "lobby":
                    all_role_keys = list(ROLES.keys())
                    random.shuffle(all_role_keys)

                    user_role = all_role_keys[0]
                    user_player = {
                        "id": user_id,
                        "name": f"{user_name} (Siz)",
                        "numId": f"#{random.randint(1000, 9999)}",
                        "roleKey": user_role,
                        "isDead": False,
                        "isUser": True
                    }

                    bot_count = min(9, room["max_players"] - 1)
                    bot_names_sample = random.sample(BOT_NAMES, bot_count)
                    
                    players_list = [user_player]
                    for idx, bname in enumerate(bot_names_sample):
                        role_key = all_role_keys[(idx + 1) % len(all_role_keys)]
                        players_list.append({
                            "id": f"bot_{idx}_{uuid.uuid4().hex[:4]}",
                            "name": bname,
                            "numId": f"#{random.randint(1000, 9999)}",
                            "roleKey": role_key,
                            "isDead": False,
                            "isUser": False
                        })

                    room["players"] = players_list
                    room["phase"] = "night"
                    duration = 20 if room["is_fast"] else 30
                    room["phase_end_time"] = time.time() + duration
                    room["chat"] = [{
                        "id": str(uuid.uuid4()),
                        "sender": "Tizim",
                        "text": f"🎮 O'yin boshlandi! Xona: {room['name']}. O'yinchilar: {len(players_list)} kishi.",
                        "type": "system",
                        "timestamp": time.time()
                    }, {
                        "id": str(uuid.uuid4()),
                        "sender": "Tizim",
                        "text": "🌙 Shaharga tun tushdi. Maxsus rollar tungi harakatni bajarsin.",
                        "type": "night-action",
                        "timestamp": time.time()
                    }]

                user_player_ref = next((p for p in room["players"] if p["id"] == user_id), None)
                assigned_role = ROLES[user_player_ref["roleKey"]] if user_player_ref else ROLES["CITIZEN"]

            self._respond_json({
                "success": True,
                "roomId": room_id,
                "assignedRole": assigned_role
            })

        elif path == "/api/game/action":
            room_id = body.get("roomId")
            user_id = body.get("userId")
            target_id = body.get("targetId")
            action_type = body.get("actionType")

            if not room_id or room_id not in rooms_db:
                self._respond_json({"error": "Xona topilmadi"}, status=404)
                return

            with state_lock:
                room = rooms_db[room_id]
                user = next((p for p in room["players"] if p["id"] == user_id), None)
                target = next((p for p in room["players"] if p["id"] == target_id), None)

                if not user or user["isDead"]:
                    self._respond_json({"error": "O'lgan o'yinchi harakat bajara olmaydi"}, status=400)
                    return

                res_msg = "Harakat qabul qilindi."

                if room["phase"] == "day" and action_type == "vote":
                    room["votes"][user_id] = target_id
                    if target:
                        res_msg = f"Siz {target['name']} ({target['numId']}) ga ovoz berdingiz."

                elif room["phase"] == "night":
                    if action_type == "komissar_check" and target:
                        is_mafia = ROLES[target["roleKey"]]["team"] == "mafia"
                        res_text = "🔴 MAFIYA!" if is_mafia else "🟢 Tinch aholi"
                        res_msg = f"Tekshiruv natijasi: {target['name']} — {res_text}"
                        room["chat"].append({
                            "id": str(uuid.uuid4()),
                            "sender": "Komissar",
                            "text": f"🔍 Tekshiruv natijasi ({target['name']}): {res_text}",
                            "type": "night-action",
                            "timestamp": time.time()
                        })
                    elif action_type == "komissar_shoot" and target:
                        room["night_actions"]["KOMISSAR_SHOOT"] = target_id
                        res_msg = f"Siz {target['name']} ga qarata o't ochdingiz."
                    elif action_type == "doctor_heal" and target:
                        room["night_actions"]["DOCTOR_HEAL"] = target_id
                        room["night_actions"]["DOCTOR_USER_ID"] = user_id
                        res_msg = f"Siz {target['name']} ni davolashingizni belgiladingiz."
                    elif action_type in ["mafia_kill", "don_kill"] and target:
                        room["night_actions"]["MAFIA_KILL"] = target_id
                        res_msg = f"Mafiya qurboni: {target['name']}"
                    elif action_type == "manyak_kill" and target:
                        room["night_actions"]["MANYK_KILL"] = target_id
                        res_msg = f"Manyak qurboni: {target['name']}"
                    elif action_type == "madam_block" and target:
                        room["night_actions"]["MADAM_BLOCK"] = target_id
                        res_msg = f"Siz {target['name']} ning tungi harakatini blokladingiz."

            self._respond_json({"success": True, "message": res_msg})

        elif path == "/api/game/chat":
            room_id = body.get("roomId")
            user_id = body.get("userId")
            text = body.get("text", "").strip()

            if not room_id or room_id not in rooms_db or not text:
                self._respond_json({"error": "Noto'g'ri so'rov"}, status=400)
                return

            with state_lock:
                room = rooms_db[room_id]
                user = next((p for p in room["players"] if p["id"] == user_id), None)
                sender_name = user["name"] if user else "Foydalanuvchi"

                room["chat"].append({
                    "id": str(uuid.uuid4()),
                    "sender": sender_name,
                    "text": text,
                    "type": "user",
                    "timestamp": time.time()
                })

                if room["phase"] == "day" and random.random() < 0.6:
                    trigger_bot_chats(room)

            self._respond_json({"success": True})

        elif path == "/api/game/leave":
            room_id = body.get("roomId")
            user_id = body.get("userId")
            if room_id in rooms_db:
                with state_lock:
                    room = rooms_db[room_id]
                    room["players"] = [p for p in room["players"] if p["id"] != user_id]
                    if not any(p["isUser"] for p in room["players"]):
                        room["phase"] = "lobby"
                        room["players"] = []
                        room["chat"] = []
            self._respond_json({"success": True})

        else:
            self._respond_json({"error": "Not Found"}, status=404)

if __name__ == "__main__":
    print(f"🐍 Python Backend Server listening on http://127.0.0.1:{PORT}")
    server = socketserver.TCPServer(("127.0.0.1", PORT), PythonBackendHandler)
    server.serve_forever()
