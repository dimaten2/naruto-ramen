"use strict";

const $ = (selector, root = document) => root.querySelector(selector);
const { t, dishText, category, delivery, serverMessage, locale } = i18n;
const money = new Intl.NumberFormat(locale);
const orderDate = new Intl.DateTimeFormat(locale, {
  timeZone: "Europe/Moscow", year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit",
});
const portion = dish => dish.weight + (dish.category === "Напитки" ? " " + t("milliliters") : " " + t("grams"));
const rub = value => money.format(value) + " ₽";
const image = dish => "assets/" + encodeURIComponent(dish.id) + ".webp";
const detail = dish => "dish.html?id=" + encodeURIComponent(dish.id);
const guestKey = "naruto-cart-v2:guest";
let cartKey = guestKey;
let viewer;
function selectCart(user) {
  viewer = user;
  cartKey = user ? "naruto-cart-v2:" + user.id : guestKey;
  cart = readCart();
  if (user && localStorage.getItem(guestKey)) {
    const guest = readCart(guestKey);
    for (const [id, quantity] of Object.entries(guest))
      cart[id] = Math.min(99, (cart[id] || 0) + quantity);
    localStorage.removeItem(guestKey);
    updateCart();
  }
  updateCount();
}
const page = document.body.dataset.page;

function element(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  node.append(...children);
  return node;
}

async function api(path, data) {
  const request = data === undefined ? {} : {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  };
  let response;
  try {
    response = await fetch("/api/" + path, request);
  } catch {
    throw new Error(t("networkError"));
  }
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw Object.assign(new Error(serverMessage(payload.message) || t("requestError")), {
      status: response.status,
      fields: payload.fields && Object.fromEntries(Object.entries(payload.fields)
        .map(([key, message]) => [key, serverMessage(message)])),
    });
  }
  return payload;
}

function readCart(key = cartKey) {
  try {
    const raw = JSON.parse(localStorage.getItem(key) || "{}");
    return Object.fromEntries(Object.entries(raw).filter(([id, quantity]) =>
      /^[a-z0-9-]+$/.test(id) && Number.isInteger(quantity) && quantity > 0 && quantity <= 99
    ));
  } catch {
    return {};
  }
}

let cart = {};

function updateCount() {
  const count = Object.values(cart).reduce((total, quantity) => total + quantity, 0);
  $(".site-header .basket").textContent = t("cart") + (count ? " (" + count + ")" : "");
}

function updateCart() {
  localStorage.setItem(cartKey, JSON.stringify(cart));
  updateCount();
}

function addButton(dish) {
  const button = element("button", { type: "button", class: "button add",
    "aria-label": t("addToCartDish", { name: dishText(dish, "name") }) }, t("addToCart"));
  button.addEventListener("click", () => {
    cart = readCart();
    cart[dish.id] = Math.min((cart[dish.id] || 0) + 1, 99);
    updateCart();
    toast(t("inCart", { count: cart[dish.id], name: dishText(dish, "name") }));
  });
  return button;
}

function toast(text) {
  let status = $("#cart-toast");
  if (!status) {
    status = element("div", { class: "cart-toast", id: "cart-toast", role: "status" });
    document.body.append(status);
  }
  status.textContent = text;
  status.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => { status.hidden = true; }, 2500);
}

function dishPhoto(dish) {
  return element("img", { src: image(dish), alt: dishText(dish, "name"), loading: "lazy" });
}

function card(dish, heading = "h3") {
  return element("article", { class: "card" },
    element("a", { class: "card-link", href: detail(dish),
      "aria-label": t("dishDetails", { name: dishText(dish, "name") }) }, dishPhoto(dish)),
    element("div", { class: "card-body" },
      element("p", { class: "meta" }, category(dish.category) + " · " + portion(dish)),
      element(heading, {}, element("a", { href: detail(dish) }, dishText(dish, "name"))),
      element("div", { class: "card-bottom" },
        element("strong", { class: "price" }, rub(dish.price)), addButton(dish))));
}

function setErrors(form, fields = {}) {
  for (const target of form.querySelectorAll("[data-error]")) {
    const key = target.dataset.error;
    const input = form.elements.namedItem(key);
    target.id = (form.id || form.dataset.auth) + "-error-" + key;
    target.textContent = fields[key] || "";
    input.setAttribute("aria-describedby", target.id);
    input.setAttribute("aria-invalid", fields[key] ? "true" : "false");
  }
}

function valid(form, data) {
  const errors = {};
  for (const input of form.querySelectorAll("[required], [maxlength]")) {
    const value = data[input.name];
    const length = input.name === "password" ? value.length : value.trim().length;
    if (input.required && !length) errors[input.name] = t("required");
    else if (input.minLength > 0 && length < input.minLength)
      errors[input.name] = t("minLength", { count: input.minLength });
    else if (input.maxLength > 0 && length > input.maxLength)
      errors[input.name] = t("maxLength", { count: input.maxLength });
    else if (input.validity.typeMismatch) errors[input.name] = t("invalidFormat");
  }
  setErrors(form, errors);
  const first = Object.keys(errors)[0];
  if (first) form.elements.namedItem(first).focus();
  return !first;
}

function bindForm(form, submit) {
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    const message = $(".form-message", form);
    const button = $('button[type="submit"]', form);
    message.textContent = "";
    if (!valid(form, data)) return;
    button.disabled = true;
    try {
      await submit(data, message);
    } catch (error) {
      setErrors(form, error.fields);
      message.textContent = error.message;
    } finally {
      button.disabled = false;
    }
  });
}

async function homepage() {
  const dishes = await api("dishes");
  const featured = ["ichiraku", "spicy", "philadelphia", "gyoza", "teriyaki", "dango"];
  $("#featured-dishes").replaceChildren(...featured.map(id =>
    dishes.find(dish => dish.id === id)).filter(Boolean).map(dish => card(dish)));
}

async function catalog() {
  const form = $(".filters");
  const results = $("#menu-dishes");
  const dishes = await api("dishes");
  function render() {
    const data = Object.fromEntries(new FormData(form));
    if (!valid(form, data)) return;
    const query = data.search.trim().toLocaleLowerCase(locale);
    const found = dishes.filter(dish => (!data.category || dish.category === data.category) &&
      [dish.name, dishText(dish, "name")].some(name => name.toLocaleLowerCase(locale).includes(query)));
    if (data.sort === "asc") found.sort((left, right) => left.price - right.price);
    if (data.sort === "desc") found.sort((left, right) => right.price - left.price);
    if (!found.length) {
      results.replaceChildren(element("p", { role: "status" }, t("noDishes")));
      return;
    }
    if (data.sort) {
      results.replaceChildren(element("div", { class: "grid sorted" }, ...found.map(dish => card(dish, "h2"))));
      return;
    }
    const categories = [...new Set(found.map(dish => dish.category))];
    results.replaceChildren(...categories.map(group =>
      element("section", { class: "menu-section" }, element("h2", {}, category(group)),
        element("div", { class: "grid" }, ...found.filter(dish => dish.category === group).map(dish => card(dish))))));
  }
  form.addEventListener("submit", event => { event.preventDefault(); render(); });
  form.addEventListener("change", render);
  form.addEventListener("reset", () => setTimeout(render));
  render();
}

async function dishPage() {
  const id = new URLSearchParams(location.search).get("id") || "";
  if (!id.trim()) throw new Error(t("missingDish"));
  const dish = await api("dishes/" + encodeURIComponent(id));
  document.title = dishText(dish, "name") + " · " + t("brand");
  $("#dish-detail").replaceChildren(element("article", { class: "dish" },
    element("div", { class: "dish-image" }, dishPhoto(dish)),
    element("div", { class: "dish-copy" },
      element("p", { class: "kicker" }, category(dish.category) + " · " + portion(dish)),
      element("h1", {}, dishText(dish, "name")),
      element("p", {}, dishText(dish, "description")),
      element("h2", {}, t("ingredients")),
      element("p", {}, dishText(dish, "ingredients")),
      element("div", { class: "dish-bottom" }, element("strong", { class: "price" }, rub(dish.price)), addButton(dish)))));
}

async function userOrNull() {
  try { return await api("me"); }
  catch (error) { if (error.status === 401) return null; throw error; }
}

async function checkoutPage() {
  const user = viewer;
  const dishes = await api("dishes");
  const contents = $("#cart-items");
  const state = $("#checkout-state");
  const form = $("#checkout");
  const deliveryTime = form.elements.delivery_time;
  let requestId = crypto.randomUUID();
  let closed = false;
  async function loadDeliveryTimes() {
    const selected = deliveryTime.value;
    const slots = await api("delivery-times");
    closed = slots.length === 0;
    deliveryTime.replaceChildren(
      element("option", { value: "", disabled: "" }, t("chooseSlot")),
      ...slots.map(slot => element("option", { value: slot.id }, delivery(slot.label))));
    deliveryTime.value = slots.some(slot => slot.id === selected) ? selected :
      "";
  }
  if (user) {
    form.elements.name.value = user.name;
    if (Object.keys(cart).length) await loadDeliveryTimes();
  }

  function render() {
    const lines = dishes.filter(dish => cart[dish.id]);
    const total = lines.reduce((sum, dish) => sum + dish.price * cart[dish.id], 0);
    function quantityButton(dish, quantity, label, action) {
      const button = element("button", { class: "quantity-button", type: "button",
        "aria-label": t(action) + " " + dishText(dish, "name"), "data-qty": String(quantity),
        "data-dish": dish.id }, label);
      if (quantity > 99) button.disabled = true;
      button.addEventListener("click", () => {
        if (quantity === 0) delete cart[dish.id];
        else cart[dish.id] = quantity;
        requestId = crypto.randomUUID();
        updateCart();
        render();
        const nextQty = action === "addPortion" ? quantity + 1 : quantity - 1;
        const available = [...contents.querySelectorAll("[data-dish]")].filter(target => target.dataset.dish === dish.id);
        const target = available.find(target => Number(target.dataset.qty) === nextQty && !target.disabled) ||
          available.find(target => !target.disabled) || $("button, a", contents);
        target?.focus();
      });
      return button;
    }
    if (lines.length) {
      const items = lines.map(dish => {
        const count = cart[dish.id];
        return element("li", {}, dishPhoto(dish),
          element("div", {}, element("a", { href: detail(dish) }, dishText(dish, "name")),
            element("div", { class: "quantity" },
              quantityButton(dish, count - 1, "−", "removePortion"),
              element("span", { "aria-label": t("portions") }, String(count)),
              quantityButton(dish, count + 1, "+", "addPortion"),
              quantityButton(dish, 0, t("remove"), "remove"))),
          element("strong", {}, rub(dish.price * count)));
      });
      contents.replaceChildren(element("ul", { class: "order-items" }, ...items),
        element("p", { class: "total", "aria-live": "polite" },
          element("span", {}, t("total")), element("strong", {}, rub(total))));
    } else {
      contents.replaceChildren(element("p", {}, t("emptyCart")),
        element("a", { class: "text-link", href: "menu.html" }, t("openMenu")));
    }
    form.hidden = !lines.length || !user || closed;
    state.hidden = !form.hidden;
    if (!lines.length) state.textContent = t("addDishHint");
    else if (closed) state.textContent = t("closed");
    else if (!user) state.replaceChildren(t("checkoutAuthHint"),
      element("a", { class: "text-link", href: "account.html?next=order" }, t("checkoutAuthLink")), ".");
  }

  bindForm(form, async (data, message) => {
    const digits = data.phone.replace(/\D/g, "");
    if (digits.length < 10 || digits.length > 15) {
      setErrors(form, { phone: t("invalidPhone") });
      form.elements.phone.focus();
      return;
    }
    const items = dishes.filter(dish => cart[dish.id]).map(dish => ({ id: dish.id, quantity: cart[dish.id] }));
    if ((await userOrNull())?.id !== user.id) return location.reload();
    contents.querySelectorAll("button").forEach(button => { button.disabled = true; });
    let order;
    try {
      order = await api("orders", { ...data, items, request_id: requestId });
    } catch (error) {
      render();
      if (error.fields?.delivery_time) {
        deliveryTime.value = "";
        await loadDeliveryTimes();
        render();
        deliveryTime.focus();
      }
      throw error;
    }
    cart = {};
    updateCart();
    location.assign("account.html?created=" + order.id);
  });
  render();
  if (user && Object.keys(cart).length) {
    setInterval(async () => {
      const previous = deliveryTime.value;
      const wasClosed = closed;
      try {
        await loadDeliveryTimes();
        if (closed !== wasClosed) render();
        if (!closed && previous && !deliveryTime.value) {
          setErrors(form, {delivery_time: t("expired")});
          deliveryTime.focus();
        }
      } catch { /* The server validates the selection again on submit. */ }
    }, 30000);
  }
}

function orderCard(order) {
  return element("article", { class: "panel history-card" },
    element("div", { class: "section-head" },
      element("h3", {}, t("orderNumber", { id: order.id })),
      element("span", { class: "status-chip", "data-status": order.status_code }, ["accepted", "preparing", "ready", "cancelled"].includes(order.status_code) ? t(order.status_code) : order.status)),
    element("p", { class: "meta" }, orderDate.format(new Date(order.created_at)) + " · " + delivery(order.delivery_time)),
    element("ul", { class: "history-items" }, ...order.items.map(item =>
      element("li", {}, dishText(item, "name") + " × " + item.quantity + " · " + rub(item.price * item.quantity)))),
    element("strong", { class: "price" }, t("total") + " " + rub(order.total)));
}

async function accountPage() {
  const params = new URLSearchParams(location.search);
  const message = $("#account-message");
  const user = viewer;
  if (!user) {
    message.textContent = "";
    const auth = $("#auth");
    auth.hidden = false;
    for (const button of auth.querySelectorAll("[data-auth-view]")) {
      button.addEventListener("click", () => {
        const mode = button.dataset.authView;
        $("#login-view", auth).hidden = mode !== "login";
        $("#register-view", auth).hidden = mode !== "register";
        $("#" + mode + "-title", auth).focus();
      });
    }
    for (const form of document.querySelectorAll("[data-auth]")) {
      bindForm(form, async data => {
        await api(form.dataset.auth, data);
        if (!await userOrNull()) throw new Error(t("sessionError"));
        localStorage.setItem("ramen-auth", crypto.randomUUID());
        location.assign(params.get("next") === "order" ? "order.html" : "account.html");
      });
    }
    return;
  }
  const created = params.get("created");
  message.textContent = /^\d+$/.test(created || "") ? t("orderCreated", { id: created }) : "";
  $("#profile").hidden = false;
  $("#profile-name").textContent = t("hello", { name: user.name });
  const orders = $("#orders");
  const kitchen = user.kitchen;
  if (kitchen) $("#history").textContent = t("kitchen");
  let generation = 0;
  let previous = "";
  function cardWithAction(order) {
    const card = orderCard(order);
    const target = kitchen ? {accepted: "preparing", preparing: "ready"}[order.status_code]
      : order.status_code === "accepted" ? "cancelled" : null;
    if (!target) return card;
    const label = {preparing: "startCooking", ready: "finishCooking", cancelled: "cancelOrder"}[target];
    const button = element("button", {type: "button", class: "button secondary"}, t(label));
    button.onclick = async () => {
      if (target === "cancelled" && !confirm(t("confirmCancel", {id: order.id}))) return;
      button.disabled = true;
      try {
        await api("orders/status", {id: order.id, status: target});
        message.textContent = t("updated", {id: order.id}) + " · " + t(target);
      } catch (error) {
        message.textContent = error.message;
      } finally {
        button.disabled = false;
        await refresh();
      }
    };
    card.append(button);
    return card;
  }
  async function refresh() {
    const current = ++generation;
    try {
      const result = await api(kitchen ? "kitchen" : "orders");
      if (generation !== current || previous === JSON.stringify(result)) return;
      orders.replaceChildren(...(result.length ? result.map(cardWithAction) :
        [element("p", {}, t(kitchen ? "queueEmpty" : "noOrders"))]));
      previous = JSON.stringify(result);
    } catch (error) {
      if (error.status === 401) return location.reload();
      message.textContent = error.message;
    }
  }
  $("#logout").addEventListener("click", async () => {
    try { await api("logout", {}); localStorage.setItem("ramen-auth", crypto.randomUUID()); location.assign("account.html"); }
    catch (error) { message.textContent = error.message; }
  });
  $("#refresh-orders").addEventListener("click", refresh);
  await refresh();
  setInterval(refresh, 15000);
}

async function contactsPage() {
  const form = $("#feedback-form");
  bindForm(form, async (data, message) => {
    await api("feedback", data);
    form.reset();
    message.textContent = t("feedbackSent");
  });
  const map = $(".contact-map");
  const status = $("#map-status");
  let { lat, lon } = Object.fromEntries(
    Object.entries(map.dataset).map(([key, value]) => [key, Number(value)]));
  const query = '[out:json][timeout:5];nwr["addr:street"="Московский проспект"]' +
    '["addr:housenumber"="23"](59.9147,30.3165,59.9168,30.3193);out center;';
  try {
    const url = new URL("https://overpass-api.de/api/interpreter");
    url.searchParams.set("data", query);
    const response = await fetch(url, { signal: AbortSignal.timeout(5500) });
    if (!response.ok) throw new Error();
    const data = await response.json();
    const points = data.elements.map(item => item.center ?? item)
      .filter(point => Number.isFinite(point.lat) && Number.isFinite(point.lon));
    const nearest = points.reduce((best, point) =>
      Math.hypot(point.lat - lat, point.lon - lon) < Math.hypot(best.lat - lat, best.lon - lon) ?
        point : best, { lat: Infinity, lon: Infinity });
    if (!Number.isFinite(nearest.lat)) throw new Error();
    ({ lat, lon } = nearest);
    status.hidden = true;
  } catch {
    status.textContent = t("mapFallback");
  }

  const bounds = [lon - 0.003, lat - 0.0015, lon + 0.003, lat + 0.0015]
    .map(value => value.toFixed(6)).join(",");
  const embedded = new URL("https://www.openstreetmap.org/export/embed.html");
  embedded.search = new URLSearchParams({ bbox: bounds, layer: "mapnik", marker: lat + "," + lon });
  const frame = $("#restaurant-map");
  frame.src = embedded.href;
  frame.hidden = false;
  $("#map-link").href = "https://www.openstreetmap.org/?mlat=" + lat + "&mlon=" + lon +
    "#map=18/" + lat + "/" + lon;
}

const handlers = { home: homepage, menu: catalog, dish: dishPage, order: checkoutPage,
  account: accountPage, contacts: contactsPage };
const errorTargets = { home: "#featured-dishes", menu: "#menu-dishes",
  dish: "#dish-detail", order: "#checkout-state", account: "#account-message" };
i18n.apply();
updateCount();
window.addEventListener("storage", event => {
  if (event.key === "ramen-auth") return location.reload();
  if (event.key !== cartKey) return;
  if (page === "order") location.reload();
  else { cart = readCart(); updateCount(); }
});
window.addEventListener("pageshow", event => { if (event.persisted) location.reload(); });
userOrNull().then(user => {
  selectCart(user);
  return handlers[page]();
}).catch(error => {
  const target = $(errorTargets[page] || "#main");
  const message = element("p", { role: "status" }, error.message);
  if (page === "dish") target.replaceChildren(element("h1", {}, t("dish")), message);
  else target.replaceChildren(message);
});

