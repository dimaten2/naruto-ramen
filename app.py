"""HTTP-приложение Naruto Рамен. Запуск: python app.py."""
import hashlib
import hmac
import json
import os
import re
import secrets
import sqlite3
import time
from contextlib import contextmanager
from datetime import datetime, time as clock_time, timedelta, timezone
from http import HTTPStatus
from http.cookies import CookieError, SimpleCookie
from pathlib import Path
from socketserver import ThreadingMixIn
from wsgiref.simple_server import WSGIServer, make_server

ROOT = Path(__file__).resolve().parent
PUBLIC = ROOT / "public"
DB_PATH = Path(os.environ.get("DB_PATH", ROOT / "data" / "restaurant.db"))
COOKIE_SECURE = os.environ.get("COOKIE_SECURE", "0") == "1"
SESSION_TTL = 7 * 24 * 3600
MOSCOW = timezone(timedelta(hours=3))
OPENING_HOUR = 10
CLOSING_HOUR = 22
SLOT_DURATION = timedelta(minutes=30)
EMAIL = re.compile(r"[^@\s]+@[^@\s]+\.[^@\s]+")
SLUG = re.compile(r"[a-z0-9-]{1,80}")
TOKEN = re.compile(r"[A-Za-z0-9_-]{43}")
CONTENT_TYPES = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".webp": "image/webp",
    ".png": "image/png",
}


class APIError(Exception):
    def __init__(self, status, message, fields=None):
        self.status = status
        self.message = message
        self.fields = fields or {}


@contextmanager
def db():
    connection = sqlite3.connect(DB_PATH, timeout=10)
    connection.row_factory = sqlite3.Row
    try:
        connection.execute("PRAGMA foreign_keys = ON")
        with connection:
            yield connection
    finally:
        connection.close()


def hash_password(password, salt=None):
    salt = salt or secrets.token_bytes(16)
    digest = hashlib.scrypt(password.encode("utf-8"), salt=salt, n=32768, r=8,
                            p=1, dklen=64, maxmem=64 * 1024 * 1024)
    return f"{salt.hex()}:{digest.hex()}"


def check_password(password, stored):
    salt = bytes.fromhex(stored.split(":", 1)[0])
    return hmac.compare_digest(hash_password(password, salt), stored)


KITCHEN_HASH = os.environ.get("KITCHEN_HASH", "").strip()
KITCHEN_EMAIL = "kitchen@naruto-ramen.example"
STATUS = {"accepted": "Принят", "preparing": "Готовится", "ready": "Готов", "cancelled": "Отменён"}
CLOSED = "Кухня закрыта. Заказы принимаются с 10:00 до 22:00 по Москве."


def migrate(connection):
    # Freeze the old calculated state once. SQLite DDL and data changes commit together.
    connection.execute("BEGIN IMMEDIATE")
    if "status" not in {row["name"] for row in connection.execute("PRAGMA table_info(orders)")}:
        connection.execute("""ALTER TABLE orders ADD COLUMN status TEXT NOT NULL DEFAULT 'accepted'
                              CHECK(status IN ('accepted','preparing','ready','cancelled'))""")
        now = int(time.time())
        connection.execute("""UPDATE orders SET status = CASE WHEN created_at <= ? THEN 'ready'
                           WHEN created_at <= ? THEN 'preparing' ELSE 'accepted' END""", (now-90, now-30))
    if KITCHEN_HASH:
        connection.execute("INSERT OR IGNORE INTO users(name,email,password_hash) VALUES(?,?,?)",
                           ("Кухня", KITCHEN_EMAIL, KITCHEN_HASH))


def init_db():
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    dishes = json.loads((ROOT / "menu.json").read_text(encoding="utf-8"))
    with db() as connection:
        connection.execute("PRAGMA journal_mode = WAL")
        connection.executescript((ROOT / "schema.sql").read_text(encoding="utf-8"))
        migrate(connection)
        connection.executemany(
            """INSERT OR IGNORE INTO dishes
               (id, name, category, price, weight, ingredients, description)
               VALUES (:id, :name, :category, :price, :weight, :ingredients, :description)""",
            dishes,
        )
        demo_email = os.environ.get("DEMO_EMAIL", "").strip().lower()
        demo_password = os.environ.get("DEMO_PASSWORD", "")
        if demo_email or demo_password:
            if not EMAIL.fullmatch(demo_email) or not 8 <= len(demo_password) <= 128:
                raise ValueError("Укажите корректные DEMO_EMAIL и DEMO_PASSWORD.")
            if not connection.execute("SELECT 1 FROM users WHERE email = ?", (demo_email,)).fetchone():
                connection.execute(
                    "INSERT INTO users (name,email,password_hash) VALUES (?,?,?)",
                    ("Дегустатор", demo_email, hash_password(demo_password)),
                )


def text_field(data, errors, key, minimum, maximum, *, trim=True):
    value = data.get(key)
    if not isinstance(value, str):
        errors[key] = "Заполните это поле."
        return ""
    if trim:
        value = value.strip()
    if not minimum <= len(value) <= maximum:
        errors[key] = f"Допустимая длина: от {minimum} до {maximum} символов."
    elif re.search(r"[\x00-\x08\x0b-\x1f\x7f\ud800-\udfff]", value):
        errors[key] = "В поле есть недопустимые символы."
    return value


def email_field(data, errors):
    email = text_field(data, errors, "email", 3, 254).lower()
    if "email" not in errors and not EMAIL.fullmatch(email):
        errors["email"] = "Введите корректный адрес почты."
    return email


def validate(errors):
    if errors:
        raise APIError(422, "Проверьте заполнение полей.", errors)


def cookie(token, age):
    value = SimpleCookie()
    value["naruto_session"] = token
    entry = value["naruto_session"]
    entry["path"] = "/"
    entry["httponly"] = True
    entry["samesite"] = "Lax"
    entry["max-age"] = age
    if COOKIE_SECURE:
        entry["secure"] = True
    return entry.OutputString()


def token_digest(token):
    return hashlib.sha256(token.encode("ascii")).hexdigest()


def request_token(environ):
    try:
        entry = SimpleCookie(environ.get("HTTP_COOKIE", "")).get("naruto_session")
    except CookieError:
        return None
    return entry.value if entry and TOKEN.fullmatch(entry.value) else None


def current_user(connection, token):
    if token:
        user = connection.execute(
            """SELECT u.id, u.name, u.email FROM users u
               JOIN sessions s ON s.user_id = u.id WHERE s.token_hash = ? AND s.expires_at > ?""",
            (token_digest(token), int(time.time())),
        ).fetchone()
        if user:
            staff = bool(KITCHEN_HASH and user["email"] == KITCHEN_EMAIL and
                         connection.execute("SELECT 1 FROM users WHERE id=? AND password_hash=?",
                                            (user["id"], KITCHEN_HASH)).fetchone())
            return {**dict(user), "kitchen": staff}
    raise APIError(401, "Войдите в личный кабинет.")


def sign_in(connection, user, old_token):
    now = int(time.time())
    token = secrets.token_urlsafe(32)
    connection.execute("DELETE FROM sessions WHERE expires_at <= ?", (now,))
    if old_token:
        connection.execute("DELETE FROM sessions WHERE token_hash = ?", (token_digest(old_token),))
    connection.execute("INSERT INTO sessions VALUES (?, ?, ?)",
                       (token_digest(token), user["id"], now + SESSION_TTL))
    public_user = {key: user[key] for key in ("id", "name", "email")}
    return public_user, [("Set-Cookie", cookie(token, SESSION_TTL))]


def authenticate(connection, data, path, old_token):
    errors = {}
    email = email_field(data, errors)
    registering = path.endswith("register")
    password = text_field(data, errors, "password", 8 if registering else 1, 128, trim=False)
    if registering:
        name = text_field(data, errors, "name", 2, 80)
    validate(errors)
    if registering:
        if email == KITCHEN_EMAIL:
            raise APIError(409, "Почта уже зарегистрирована.")
        digest = hash_password(password)
        try:
            cursor = connection.execute(
                "INSERT INTO users (name,email,password_hash) VALUES (?,?,?)", (name, email, digest)
            )
        except sqlite3.IntegrityError:
            raise APIError(409, "Почта уже зарегистрирована.", {"email": "Войдите в существующий аккаунт."})
        return sign_in(connection, {"id": cursor.lastrowid, "name": name, "email": email}, old_token)
    user = connection.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
    if not user or not check_password(password, user["password_hash"]):
        raise APIError(401, "Неверная почта или пароль.")
    return sign_in(connection, user, old_token)


def delivery_slots(now=None):
    """Half-hour delivery windows, based on the restaurant's local clock."""
    now = now or datetime.now(MOSCOW)
    today = now.date()
    opening = datetime.combine(today, clock_time(hour=OPENING_HOUR), MOSCOW)
    closing = datetime.combine(today, clock_time(hour=CLOSING_HOUR), MOSCOW)
    if not opening <= now < closing:
        return []
    slots = [{"id": "asap", "label": "Как можно скорее",
              "display": "Как можно скорее · " + (now + SLOT_DURATION).strftime("%d.%m.%Y, ~%H:%M")}]
    for day in range(2):
        start = opening + timedelta(days=day)
        end = closing + timedelta(days=day)
        while start < end:
            finish = start + SLOT_DURATION
            if start >= now:
                day_label = "Сегодня" if day == 0 else "Завтра"
                interval = f"{start:%H:%M}–{finish:%H:%M}"
                slots.append({
                    "id": start.isoformat(timespec="minutes"),
                    "label": f"{day_label}, {interval}",
                    "display": f"{start:%d.%m.%Y}, {interval}",
                })
            start = finish
    return slots


def create_order(connection, user_id, data):
    errors = {}
    name = text_field(data, errors, "name", 2, 80)
    phone = text_field(data, errors, "phone", 7, 30)
    if "phone" not in errors and not re.fullmatch(r"\+?[\d() -]+", phone):
        errors["phone"] = "Введите номер телефона."
    if "phone" not in errors and not 10 <= len(re.sub(r"\D", "", phone)) <= 15:
        errors["phone"] = "В номере должно быть от 10 до 15 цифр."
    address = text_field(data, errors, "address", 5, 240)
    delivery_id = data.get("delivery_time")
    if not isinstance(delivery_id, str) or not delivery_id:
        errors["delivery_time"] = "Выберите время доставки."
    validate(errors)
    request_id = data.get("request_id")
    if not isinstance(request_id, str) or not re.fullmatch(r"[a-f0-9-]{36}", request_id):
        raise APIError(422, "Обновите страницу и повторите оформление.")
    items = data.get("items")
    if not isinstance(items, list) or not 1 <= len(items) <= 50:
        raise APIError(422, "Добавьте блюда в корзину.")
    quantities = {}
    for item in items:
        if not isinstance(item, dict):
            raise APIError(422, "Некорректный состав корзины.")
        dish_id, quantity = item.get("id"), item.get("quantity")
        if (not isinstance(dish_id, str) or not SLUG.fullmatch(dish_id) or
                type(quantity) is not int or not 1 <= quantity <= 99 or dish_id in quantities):
            raise APIError(422, "Проверьте состав и количества в корзине.")
        quantities[dish_id] = quantity

    connection.execute("BEGIN IMMEDIATE")
    previous = connection.execute(
        "SELECT id FROM orders WHERE user_id = ? AND request_id = ?", (user_id, request_id)
    ).fetchone()
    if previous:
        return previous["id"]
    now = datetime.now(MOSCOW)
    available = delivery_slots(now)
    if not available:
        raise APIError(422, CLOSED, {"delivery_time": CLOSED})
    selected = next((slot for slot in available if slot["id"] == delivery_id), None)
    if not selected:
        raise APIError(422, "Это время уже недоступно.", {
            "delivery_time": "Выберите другой интервал.",
        })
    delivery_time = selected.get("display", selected["label"])
    lines = []
    total = 0
    for dish_id, quantity in quantities.items():
        dish = connection.execute("SELECT name,price FROM dishes WHERE id = ?", (dish_id,)).fetchone()
        if not dish:
            raise APIError(422, "Одно из блюд больше не доступно. Обновите корзину.")
        lines.append((dish_id, dish["name"], dish["price"], quantity))
        total += dish["price"] * quantity
    cursor = connection.execute(
        """INSERT INTO orders (user_id,request_id,created_at,name,phone,address,delivery_time,total)
           VALUES (?,?,?,?,?,?,?,?)""",
        (user_id, request_id, int(now.timestamp()), name, phone, address, delivery_time, total),
    )
    order_id = cursor.lastrowid
    connection.executemany(
        "INSERT INTO order_items VALUES (?,?,?,?,?)",
        ((order_id, *line) for line in lines),
    )
    return order_id


def orders_for(connection, user_id):
    query = "SELECT id,created_at,delivery_time,total,status FROM orders"
    if user_id is None:
        orders = connection.execute(query + " WHERE status IN ('accepted','preparing') ORDER BY id")
    else:
        orders = connection.execute(query + " WHERE user_id = ? ORDER BY id DESC", (user_id,))
    result = []
    for order in orders:
        items = connection.execute(
            "SELECT dish_id AS id,dish_name AS name,price,quantity FROM order_items WHERE order_id = ?",
            (order["id"],),
        )
        status_code = order["status"]
        status = STATUS[status_code]
        result.append({
            **dict(order), "status": status, "status_code": status_code,
            "items": [dict(item) for item in items],
            "created_at": datetime.fromtimestamp(order["created_at"], timezone.utc).isoformat(),
        })
    return result


def json_body(environ):
    if environ.get("CONTENT_TYPE", "").split(";", 1)[0].strip().lower() != "application/json":
        raise APIError(415, "Ожидается запрос в формате JSON.")
    try:
        length = int(environ.get("CONTENT_LENGTH") or 0)
    except ValueError:
        raise APIError(400, "Некорректный запрос.")
    if not 0 < length <= 32768:
        raise APIError(413, "Некорректный размер запроса.")
    try:
        data = json.loads(environ["wsgi.input"].read(length))
    except (ValueError, UnicodeError, RecursionError):
        raise APIError(400, "Не удалось прочитать запрос.")
    if not isinstance(data, dict):
        raise APIError(400, "Ожидается объект JSON.")
    return data


def api(environ, path, method):
    token = request_token(environ)
    with db() as connection:
        if method == "GET" and path == "/api/delivery-times":
            slots = [{"id": slot["id"], "label": slot["label"]} for slot in delivery_slots()]
            return 200, slots, []
        if method == "GET" and path == "/api/dishes":
            rows = connection.execute("SELECT * FROM dishes ORDER BY rowid")
            return 200, [dict(row) for row in rows], []
        if method == "GET" and path.startswith("/api/dishes/"):
            slug = path.removeprefix("/api/dishes/")
            dish = connection.execute("SELECT * FROM dishes WHERE id = ?", (slug,)).fetchone()
            if not dish:
                raise APIError(404, "Блюдо не найдено.")
            return 200, dict(dish), []
        if method == "POST" and path in ("/api/register", "/api/login"):
            user, headers = authenticate(connection, json_body(environ), path, token)
            return 201 if path.endswith("register") else 200, user, headers
        if method == "POST" and path == "/api/logout":
            json_body(environ)
            if token:
                connection.execute("DELETE FROM sessions WHERE token_hash = ?", (token_digest(token),))
            return 200, {"ok": True}, [("Set-Cookie", cookie("", 0))]
        if method == "GET" and path == "/api/me":
            return 200, current_user(connection, token), []
        if method == "GET" and path == "/api/orders":
            user = current_user(connection, token)
            return 200, orders_for(connection, user["id"]), []
        if method == "GET" and path == "/api/kitchen":
            if not current_user(connection, token)["kitchen"]:
                raise APIError(403, "Доступ запрещён.")
            return 200, orders_for(connection, None), []
        if method == "POST" and path == "/api/orders/status":
            user = current_user(connection, token)
            data = json_body(environ)
            order_id, target = data.get("id"), data.get("status")
            if type(order_id) is not int or not 0 < order_id < 2**63:
                raise APIError(422, "Проверьте номер заказа.")
            if target == "cancelled":
                changed = connection.execute("""UPDATE orders SET status='cancelled'
                    WHERE id=? AND user_id=? AND status='accepted'""", (order_id, user["id"]))
            elif user["kitchen"] and target in ("preparing", "ready"):
                source = "accepted" if target == "preparing" else "preparing"
                changed = connection.execute("UPDATE orders SET status=? WHERE id=? AND status=?",
                                             (target, order_id, source))
            else:
                raise APIError(403, "Доступ запрещён.")
            if not changed.rowcount:
                raise APIError(409, "Статус заказа уже изменился.")
            return 200, {"ok": True}, []
        if method == "POST" and path == "/api/orders":
            user = current_user(connection, token)
            order_id = create_order(connection, user["id"], json_body(environ))
            return 201, {"id": order_id}, []
        if method == "POST" and path == "/api/feedback":
            data = json_body(environ)
            errors = {}
            name = text_field(data, errors, "name", 2, 80)
            email = email_field(data, errors)
            message = text_field(data, errors, "message", 10, 1000)
            validate(errors)
            connection.execute("INSERT INTO feedback (name,email,message,created_at) VALUES (?,?,?,?)",
                               (name, email, message, int(time.time())))
            return 201, {"ok": True}, []
        raise APIError(404, "Страница API не найдена.")


def application(environ, start_response):
    path = environ["PATH_INFO"]
    method = environ["REQUEST_METHOD"]
    headers = [
        ("X-Content-Type-Options", "nosniff"),
        ("Referrer-Policy", "strict-origin-when-cross-origin"),
        ("Content-Security-Policy",
         "default-src 'self'; connect-src 'self' https://overpass-api.de; "
         "frame-src https://www.openstreetmap.org; "
         "base-uri 'none'; frame-ancestors 'none'; form-action 'self'"),
    ]
    if path.startswith("/api/"):
        try:
            status, payload, api_headers = api(environ, path, method)
            headers.extend(api_headers)
        except APIError as error:
            status = error.status
            payload = {"message": error.message, "fields": error.fields}
        except sqlite3.OperationalError as error:
            if "locked" not in str(error):
                raise
            status, payload = 503, {"message": "Сервис занят. Повторите попытку."}
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        content_type = "application/json; charset=utf-8"
        headers.append(("Cache-Control", "no-store"))
    else:
        relative = "index.html" if path == "/" else path.lstrip("/")
        entry = PUBLIC / relative
        content_type = CONTENT_TYPES.get(entry.suffix)
        if (method in ("GET", "HEAD") and content_type and entry.resolve().is_relative_to(PUBLIC)
                and entry.is_file()):
            status, body = 200, entry.read_bytes()
        else:
            status, body = 404, "Страница не найдена.".encode("utf-8")
            content_type = "text/plain; charset=utf-8"
    headers.extend([("Content-Type", content_type), ("Content-Length", str(len(body)))])
    start_response(f"{status} {HTTPStatus(status).phrase}", headers)
    return [b"" if method == "HEAD" else body]


class ThreadedServer(ThreadingMixIn, WSGIServer):
    daemon_threads = True


if __name__ == "__main__":
    init_db()
    host = os.environ.get("HOST", "127.0.0.1")
    port = int(os.environ.get("PORT", "8000"))
    with make_server(host, port, application, server_class=ThreadedServer) as server:
        print(f"Naruto Рамен: http://{host}:{port}", flush=True)
        server.serve_forever()

