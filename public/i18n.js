"use strict";

const phrases = {
  closed: ["Кухня закрыта. Заказы принимаются с 10:00 до 22:00 по Москве.", "Kitchen closed. Order from 10:00 to 22:00 Moscow time."],
  expired: ["Время уже прошло. Выберите другой интервал.", "This time has passed. Choose another slot."],
  missingDish: ["Блюдо не найдено.", "Dish not found."],
  sessionError: ["Не удалось сохранить вход. Проверьте cookies.", "Could not stay signed in. Check your cookies."],
  kitchen: ["Кухня · Активные заказы", "Kitchen · Active orders"],
  queueEmpty: ["Нет активных заказов.", "No active orders."],
  cancelled: ["Отменён", "Cancelled"],
  cancelOrder: ["Отменить заказ", "Cancel order"],
  confirmCancel: ["Отменить заказ № {id}?", "Cancel order #{id}?"],
  startCooking: ["Начать готовить", "Start cooking"],
  finishCooking: ["Заказ готов", "Mark as ready"],
  updated: ["Заказ № {id}", "Order #{id}"],
  "skip": [
    "К содержанию",
    "Skip to content"
  ],
  "nav": [
    "Главное меню",
    "Main navigation"
  ],
  "brandHome": [
    "Naruto Рамен, главная",
    "Naruto Ramen home"
  ],
  "brand": [
    "Naruto Рамен",
    "Naruto Ramen"
  ],
  "brandMark": [
    "РАМЕН",
    "RAMEN"
  ],
  "home": [
    "Главная",
    "Home"
  ],
  "menu": [
    "Меню",
    "Menu"
  ],
  "account": [
    "Личный кабинет",
    "My account"
  ],
  "contacts": [
    "Контакты",
    "Contact"
  ],
  "cart": [
    "Корзина",
    "Cart"
  ],
  "language": [
    "Язык сайта",
    "Site language"
  ],
  "heroAlt": [
    "Чаша мисо-рамена со свининой, яйцом и нарутомаки",
    "Bowl of miso ramen with pork, egg and narutomaki"
  ],
  "cuisine": [
    "Японская кухня",
    "Japanese cuisine"
  ],
  "ichiraku": [
    "Ичираку",
    "Ichiraku"
  ],
  "ramenLower": [
    "рамен",
    "ramen"
  ],
  "heroCopy": [
    "Горячий наваристый бульон, домашняя лапша и легендарный нарутомаки",
    "Rich, hot broth, house-made noodles and the legendary narutomaki"
  ],
  "browseMenu": [
    "Смотреть меню",
    "Browse menu"
  ],
  "featured": [
    "Начни с этих блюд",
    "Start with these dishes"
  ],
  "allMenu": [
    "Всё меню",
    "Full menu"
  ],
  "loadingDishes": [
    "Загружаем блюда…",
    "Loading dishes…"
  ],
  "filters": [
    "Фильтрация меню",
    "Menu filters"
  ],
  "search": [
    "Поиск",
    "Search"
  ],
  "dishName": [
    "Название блюда",
    "Dish name"
  ],
  "category": [
    "Категория",
    "Category"
  ],
  "allCategories": [
    "Все категории",
    "All categories"
  ],
  "ramen": [
    "Рамен",
    "Ramen"
  ],
  "rolls": [
    "Роллы",
    "Rolls"
  ],
  "starters": [
    "Закуски",
    "Starters"
  ],
  "mains": [
    "Горячее",
    "Mains"
  ],
  "desserts": [
    "Десерты",
    "Desserts"
  ],
  "drinks": [
    "Напитки",
    "Drinks"
  ],
  "sort": [
    "Сортировка",
    "Sort by"
  ],
  "menuOrder": [
    "По меню",
    "Menu order"
  ],
  "priceAsc": [
    "Сначала дешевле",
    "Price: low to high"
  ],
  "priceDesc": [
    "Сначала дороже",
    "Price: high to low"
  ],
  "show": [
    "Показать",
    "Show"
  ],
  "reset": [
    "Сбросить",
    "Reset"
  ],
  "loadingMenu": [
    "Загружаем меню…",
    "Loading menu…"
  ],
  "backMenu": [
    "К меню",
    "Back to menu"
  ],
  "dish": [
    "Блюдо",
    "Dish"
  ],
  "loadingDish": [
    "Загружаем блюдо…",
    "Loading dish…"
  ],
  "ingredients": [
    "Состав",
    "Ingredients"
  ],
  "orderItems": [
    "Состав заказа",
    "Order items"
  ],
  "recipient": [
    "Данные получателя",
    "Recipient details"
  ],
  "loadingCart": [
    "Загружаем корзину…",
    "Loading cart…"
  ],
  "name": [
    "Имя",
    "Name"
  ],
  "email": [
    "Почта",
    "Email"
  ],
  "password": [
    "Пароль",
    "Password"
  ],
  "phone": [
    "Телефон",
    "Phone"
  ],
  "address": [
    "Адрес доставки",
    "Delivery address"
  ],
  "deliveryTime": [
    "Время доставки (МСК)",
    "Delivery time (Moscow time)"
  ],
  "loadingSlots": [
    "Загружаем доступное время…",
    "Loading available times…"
  ],
  "placeOrder": [
    "Оформить заказ",
    "Place order"
  ],
  "loadingProfile": [
    "Загружаем профиль…",
    "Loading profile…"
  ],
  "login": [
    "Вход",
    "Sign in"
  ],
  "register": [
    "Регистрация",
    "Registration"
  ],
  "signIn": [
    "Войти",
    "Sign in"
  ],
  "createAccount": [
    "Создать аккаунт",
    "Create an account"
  ],
  "noAccount": [
    "Нет аккаунта?",
    "New here?"
  ],
  "hasAccount": [
    "Уже есть аккаунт?",
    "Already have an account?"
  ],
  "signUp": [
    "Зарегистрироваться",
    "Sign up"
  ],
  "signOut": [
    "Выйти",
    "Sign out"
  ],
  "myOrders": [
    "Мои заказы",
    "My orders"
  ],
  "refreshOrders": [
    "Обновить статусы",
    "Refresh order statuses"
  ],
  "contactIntro": [
    "Милости прошу к нашему шалашу",
    "Make yourself at home"
  ],
  "demoAddress": [
    "Адрес для демонстрации",
    "Demo address"
  ],
  "restaurantAddress": [
    "Санкт-Петербург, Московский проспект, 23",
    "23 Moskovsky Prospekt, St. Petersburg"
  ],
  "demoPhone": [
    "Телефон (демонстрационный)",
    "Demo phone"
  ],
  "hours": [
    "Режим работы",
    "Opening hours"
  ],
  "hoursValue": [
    "Ежедневно, 10:00–22:00",
    "Daily, 10:00–22:00"
  ],
  "mapTitle": [
    "Карта: Московский проспект, 23, Санкт-Петербург",
    "Map: 23 Moskovsky Prospekt, St. Petersburg"
  ],
  "loadingMap": [
    "Загружаем карту…",
    "Loading map…"
  ],
  "openMap": [
    "Открыть в OpenStreetMap",
    "Open in OpenStreetMap"
  ],
  "feedback": [
    "Обратная связь",
    "Feedback"
  ],
  "message": [
    "Сообщение",
    "Message"
  ],
  "send": [
    "Отправить",
    "Send"
  ],
  "networkError": [
    "Не удалось связаться с сайтом. Проверьте подключение и повторите попытку.",
    "Unable to reach the site. Check your connection and try again."
  ],
  "requestError": [
    "Не удалось выполнить запрос.",
    "Unable to complete the request."
  ],
  "addToCart": [
    "В корзину",
    "Add to cart"
  ],
  "addToCartDish": [
    "В корзину: {name}",
    "Add to cart: {name}"
  ],
  "inCart": [
    "{count} в корзине · {name}",
    "{count} in cart · {name}"
  ],
  "dishDetails": [
    "Подробнее: {name}",
    "View details: {name}"
  ],
  "required": [
    "Заполните это поле.",
    "Fill in this field."
  ],
  "minLength": [
    "Минимум {count} символов.",
    "Enter at least {count} characters."
  ],
  "maxLength": [
    "Максимум {count} символов.",
    "Enter no more than {count} characters."
  ],
  "invalidFormat": [
    "Проверьте формат поля.",
    "Check the field format."
  ],
  "noDishes": [
    "Блюда не найдены. Попробуйте изменить фильтр.",
    "No dishes found. Try changing the filters."
  ],
  "chooseSlot": [
    "Выберите интервал",
    "Choose a time slot"
  ],
  "removePortion": [
    "Убрать порцию",
    "Remove one serving of"
  ],
  "addPortion": [
    "Добавить порцию",
    "Add one serving of"
  ],
  "portions": [
    "Количество порций",
    "Number of servings"
  ],
  "remove": [
    "Удалить",
    "Remove"
  ],
  "total": [
    "Итого",
    "Total"
  ],
  "emptyCart": [
    "Корзина пуста.",
    "Your cart is empty."
  ],
  "openMenu": [
    "Открыть меню",
    "Open menu"
  ],
  "addDishHint": [
    "Добавьте блюдо из меню, чтобы оформить заказ.",
    "Add a dish from the menu to place an order."
  ],
  "checkoutAuthHint": [
    "Чтобы оформить заказ, ",
    "To place an order, "
  ],
  "checkoutAuthLink": [
    "войдите или зарегистрируйтесь",
    "sign in or create an account"
  ],
  "invalidPhone": [
    "В номере должно быть от 10 до 15 цифр.",
    "Enter a phone number with 10 to 15 digits."
  ],
  "orderNumber": [
    "Заказ № {id}",
    "Order #{id}"
  ],
  "orderCreated": [
    "Заказ № {id} оформлен.",
    "Order #{id} has been placed."
  ],
  "hello": [
    "Здравствуйте, {name}!",
    "Hello, {name}!"
  ],
  "noOrders": [
    "Заказов пока нет.",
    "You have no orders yet."
  ],
  "feedbackSent": [
    "Спасибо! Сообщение принято.",
    "Thanks! We received your message."
  ],
  "mapFallback": [
    "Метка показана по сохранённым координатам.",
    "Showing the saved location."
  ],
  "grams": [
    "г",
    "g"
  ],
  "milliliters": [
    "мл",
    "ml"
  ],
  "accepted": [
    "Принят",
    "Accepted"
  ],
  "preparing": [
    "Готовится",
    "Preparing"
  ],
  "ready": [
    "Готов",
    "Ready"
  ],
  "asap": [
    "Как можно скорее",
    "As soon as possible"
  ],
  "today": [
    "Сегодня",
    "Today"
  ],
  "tomorrow": [
    "Завтра",
    "Tomorrow"
  ]
};

const dishNames = {
  "ichiraku": [
    "Ichiraku Miso Ramen",
    "Miso broth, wheat noodles, chashu pork, ajitama egg, scallions and pink-spiral narutomaki.",
    "Wheat noodles in a rich miso broth with braised pork, a soft-yolk egg and Ichiraku’s signature fish cake."
  ],
  "tonkotsu": [
    "Tonkotsu Ramen",
    "Chashu pork, creamy tonkotsu broth, noodles, egg, wood ear mushrooms and sesame.",
    "Rich, creamy pork broth with thin noodles and lightly crunchy wood ear mushrooms."
  ],
  "shoyu": [
    "Shoyu Ramen",
    "Chicken broth, soy sauce, noodles, pork, nori and scallions.",
    "Clear soy-seasoned broth with nori and tender slices of pork."
  ],
  "spicy": [
    "Kurama Spicy Ramen",
    "Noodles, chili broth, pork, egg, bean sprouts and scallions.",
    "A fiery ramen with fragrant chili oil and juicy pork."
  ],
  "chicken-ramen": [
    "Chicken Ramen",
    "Chicken broth, noodles, chicken, egg, corn and scallions.",
    "A light chicken broth with tender chicken, corn and soft wheat noodles."
  ],
  "philadelphia": [
    "Philadelphia Roll",
    "Salmon, cream cheese, cucumber, rice and nori.",
    "Slices of salmon wrap around creamy cheese and crunchy cucumber."
  ],
  "california": [
    "California Roll",
    "Crab mix, avocado, cucumber, tobiko, rice and nori.",
    "A light roll with avocado and bright, crisp tobiko roe."
  ],
  "shrimp-roll": [
    "Baked Shrimp Roll",
    "Shrimp, cucumber, rice, nori and creamy sauce.",
    "Warm rolls with tender shrimp and a baked creamy topping."
  ],
  "gyoza": [
    "Chicken Gyoza",
    "Wheat wrappers, chicken, scallions, ginger and soy sauce.",
    "Pan-fried Japanese dumplings with a juicy filling and soy sauce for dipping."
  ],
  "tempura": [
    "Shrimp Tempura",
    "Shrimp, batter, panko and ponzu sauce.",
    "Large shrimp in a light, crisp coating with citrusy ponzu."
  ],
  "edamame": [
    "Sea Salt Edamame",
    "Soybeans in the pod and sea salt.",
    "Warm edamame pods sprinkled with coarse sea salt."
  ],
  "karaage": [
    "Chicken Karaage",
    "Chicken thigh, ginger, garlic, soy sauce and lemon.",
    "Japanese fried chicken with a crisp golden crust and a wedge of lemon."
  ],
  "teriyaki": [
    "Chicken Teriyaki Rice Bowl",
    "Rice, chicken, teriyaki sauce, broccoli and sesame.",
    "Warm rice with vegetables and chicken in a sweet and savory glaze."
  ],
  "soba": [
    "Mushroom Soba",
    "Buckwheat noodles, shiitake, button mushrooms, vegetables and soy sauce.",
    "Buckwheat noodles tossed with mushrooms and vegetables in a hot wok."
  ],
  "mochi": [
    "Strawberry Mochi",
    "Rice dough, strawberry and cream filling.",
    "Two soft rice cakes filled with strawberry and cream."
  ],
  "dango": [
    "Hanami Dango",
    "Rice flour, sugar and matcha.",
    "Pink, white and green Japanese rice dumplings on a skewer."
  ],
  "gazyava": [
    "Gazyava",
    "Blackcurrant, raspberry, lime, simple syrup, sparkling water and ice.",
    "Berry soda with blackcurrants, raspberries and fresh lime."
  ],
  "yuzu-lemonade": [
    "Yuzu Lemonade",
    "Yuzu juice, lemon, simple syrup, sparkling water and ice.",
    "Tart yuzu lemonade that goes well with spicy ramen."
  ],
  "iced-jasmine-tea": [
    "Iced Jasmine Tea",
    "Jasmine green tea, cold water and ice.",
    "Chilled green tea with a gentle jasmine fragrance and no added sugar."
  ]
};

const serverErrors = {
  "Статус заказа уже изменился.": "The order status has already changed.",
  "Доступ запрещён.": "Access denied.",
  "Кухня закрыта. Заказы принимаются с 10:00 до 22:00 по Москве.": phrases.closed[1],
  "В поле есть недопустимые символы.": "This field contains unsupported characters.",
  "Введите корректный адрес почты.": "Enter a valid email address.",
  "Проверьте заполнение полей.": "Check the highlighted fields.",
  "Войдите в личный кабинет.": "Sign in to your account.",
  "Почта уже зарегистрирована.": "This email address is already registered.",
  "Войдите в существующий аккаунт.": "Sign in to your existing account.",
  "Неверная почта или пароль.": "Incorrect email or password.",
  "Введите номер телефона.": "Enter your phone number.",
  "Выберите время доставки.": "Choose a delivery time.",
  "Обновите страницу и повторите оформление.": "Refresh the page and try placing your order again.",
  "Добавьте блюда в корзину.": "Add dishes to your cart.",
  "Некорректный состав корзины.": "There is a problem with the items in your cart.",
  "Проверьте состав и количества в корзине.": "Check the items and quantities in your cart.",
  "Это время уже недоступно.": "This time slot is no longer available.",
  "Выберите другой интервал.": "Choose another time slot.",
  "Одно из блюд больше не доступно. Обновите корзину.": "An item is no longer available. Update your cart.",
  "Ожидается запрос в формате JSON.": "A JSON request is required.",
  "Некорректный запрос.": "Invalid request.",
  "Некорректный размер запроса.": "Invalid request size.",
  "Не удалось прочитать запрос.": "Unable to read the request.",
  "Ожидается объект JSON.": "A JSON object is required.",
  "Блюдо не найдено.": "Dish not found.",
  "Страница API не найдена.": "API endpoint not found.",
  "Сервис временно недоступен. Попробуйте ещё раз.": "The service is temporarily unavailable. Try again."
};

const i18n = (() => {
  const languageKey = "naruto-ramen-language";
  let language = "ru";
  try {
    if (localStorage.getItem(languageKey) === "en") language = "en";
  } catch {
    // Default to Russian if browser storage is unavailable.
  }
  const requested = new URLSearchParams(location.search).get("lang");
  if (requested === "ru" || requested === "en") language = requested;
  const english = language === "en";
  const categoryKeys = { "Рамен": "ramen", "Роллы": "rolls", "Закуски": "starters",
    "Горячее": "mains", "Десерты": "desserts", "Напитки": "drinks" };

  function t(key, values = {}) {
    return phrases[key][english ? 1 : 0].replace(/\{(\w+)\}/g, (match, name) => values[name] ?? match);
  }

  function apply() {
    document.documentElement.lang = language;
    for (const node of document.querySelectorAll("[data-i18n]")) node.textContent = t(node.dataset.i18n);
    for (const attribute of ["placeholder", "aria-label", "alt", "title"]) {
      const key = "data-i18n-" + attribute;
      for (const node of document.querySelectorAll("[" + key + "]")) {
        node.setAttribute(attribute, t(node.getAttribute(key)));
      }
    }
    const pageTitle = { menu: "menu", order: "cart", account: "account", contacts: "contacts", dish: "dish" };
    const titleKey = pageTitle[document.body.dataset.page];
    document.title = titleKey ? t(titleKey) + " · " + t("brand") : t("brand");

    for (const button of document.querySelectorAll("[data-lang]")) {
      button.setAttribute("aria-pressed", String(button.dataset.lang === language));
      button.addEventListener("click", () => {
        if (button.dataset.lang === language) return;
        const url = new URL(location.href);
        url.searchParams.delete("lang");
        try {
          localStorage.setItem(languageKey, button.dataset.lang);
        } catch {
          url.searchParams.set("lang", button.dataset.lang);
        }
        location.assign(url);
      });
    }
  }

  function dishText(dish, key) {
    const index = { name: 0, ingredients: 1, description: 2 }[key];
    return (english && dishNames[dish.id]?.[index]) || dish[key];
  }

  function category(name) {
    return categoryKeys[name] ? t(categoryKeys[name]) : name;
  }

  function delivery(label) {
    if (!english) return label;
    if (label.startsWith(phrases.asap[0])) return label.replace(phrases.asap[0], t("asap"));
    return label.replace(/^Сегодня(?=,)/, t("today")).replace(/^Завтра(?=,)/, t("tomorrow"));
  }

  function serverMessage(message) {
    if (!message) return "";
    if (!english) return message;
    const length = /^Допустимая длина: от (\d+) до (\d+) символов\.$/.exec(message);
    if (length) return "Enter between " + length[1] + " and " + length[2] + " characters.";
    if (message === phrases.required[0]) return t("required");
    if (message === phrases.invalidPhone[0]) return t("invalidPhone");
    return serverErrors[message] || t("requestError");
  }

  return { apply, t, dishText, category, delivery, serverMessage, locale: english ? "en-GB" : "ru-RU" };
})();

