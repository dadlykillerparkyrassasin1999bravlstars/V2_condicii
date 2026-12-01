
// ==========================================
// АРТИШОК — функциональность приложения
// ==========================================

"use strict";

const $ = (id) => document.getElementById(id);


// ==========================================
// 1. Настройки приложения
// ==========================================

const tastes = {
    sweet: "Сладкое",
    sour: "Кислое",
    spicy: "Острое",
    salty: "Солёное"
};

const textures = {
    solid: "Плотное",
    crumbly: "Рассыпчатое",
    liquid: "Жидкое"
};

const restrictions = {
    allergies: [
        "Орехи",
        "Арахис",
        "Молоко",
        "Яйца",
        "Рыба",
        "Соя",
        "Пшеница",
        "Морепродукты",
        "Кунжут"
    ],

    intolerances: [
        "Лактоза",
        "Глютен"
    ],

    excluded: [
        "Мясо",
        "Рыба",
        "Молочные продукты",
        "Грибы",
        "Лук",
        "Чеснок",
        "Мёд"
    ]
};

const avatars = [
    "images/avatars/cat-1.svg",
    "images/avatars/cat-2.svg",
    "images/avatars/cat-3.svg",
    "images/avatars/cat-4.svg",
    "images/avatars/cat-5.svg",
    "images/avatars/cat-6.svg"
];


// ==========================================
// 2. Хранение демонстрационных данных
// ==========================================

function loadData(key, fallback) {
    try {
        return JSON.parse(
            localStorage.getItem("artichoke_" + key)
        ) ?? fallback;
    } catch {
        return fallback;
    }
}

function saveData(key, value) {
    try {
        localStorage.setItem(
            "artichoke_" + key,
            JSON.stringify(value)
        );
    } catch {
        console.warn("Не удалось сохранить данные");
    }
}

let profile = loadData("profile", null);
let history = loadData("history", []);
let likedRecipes = loadData("likes", []);

let recipes = [];

let selectedTaste = "";
let selectedTexture = "";

let currentRecipe = null;
let previousScreen = "results";

let filteredRecipes = [];
let visibleCount = 4;
let editingProfile = false;

let selectedRestrictions = {
    allergies: [],
    intolerances: [],
    excluded: []
};


// ==========================================
// 3. Переключение экранов
// ==========================================

function showScreen(screenId) {

    const target = $(screenId);

    if (!target) return;

    document.querySelectorAll(".screen")
        .forEach(screen => {
            screen.classList.remove("active");
            screen.hidden = true;
        });

    target.hidden = false;
    target.classList.add("active");

    $("navigation").hidden =
        screenId === "registration" ||
        screenId === "questionnaire";

    document.querySelectorAll("#navigation nav button")
        .forEach(button => {

            const section = button.dataset.go;

            const active =
                section === screenId ||
                (
                    section === "taste" &&
                    ["texture", "results", "recipe-details"]
                        .includes(screenId)
                );

            button.classList.toggle("active", active);
        });

    if (screenId === "profile") {
        renderProfile();
    }

    if (screenId === "history") {
        renderHistory();
    }

    window.scrollTo({
        top: 0,
        behavior: "auto"
    });
}

document.querySelectorAll("[data-go]")
    .forEach(button => {

        button.addEventListener("click", () => {
            showScreen(button.dataset.go);
        });

    });


// ==========================================
// 4. Регистрация пользователя
// ==========================================

$("registration-form")
    .addEventListener("submit", event => {

        event.preventDefault();

        const login = $("login").value.trim();

        if (!login) {
            alert("Придумайте демонстрационный логин");
            return;
        }

        // Настоящие пароли не сохраняются.
        $("password").value = "";

        profile = {
            login: login,
            firstName: "",
            lastName: "",
            age: "",
            gender: "",
            allergies: [],
            intolerances: [],
            excluded: [],
            other: [],
            avatar: avatars[0],
            completed: false
        };

        history = [];
        likedRecipes = [];

        selectedRestrictions = {
            allergies: [],
            intolerances: [],
            excluded: []
        };

        editingProfile = false;

        $("questionnaire-form").reset();

        renderRestrictionOptions();

        showScreen("questionnaire");
    });


// ==========================================
// 5. Анкета пищевых ограничений
// ==========================================

function createRestrictionButtons(
    containerId,
    category
) {

    const container = $(containerId);

    container.replaceChildren();

    restrictions[category].forEach(item => {

        const button = document.createElement("button");

        button.type = "button";
        button.className = "tag-option";
        button.textContent = item;

        const selected =
            selectedRestrictions[category].includes(item);

        button.classList.toggle("selected", selected);
        button.setAttribute("aria-pressed", selected);

        button.addEventListener("click", () => {

            const list = selectedRestrictions[category];

            if (list.includes(item)) {

                selectedRestrictions[category] =
                    list.filter(value => value !== item);

            } else {

                list.push(item);
            }

            renderRestrictionOptions();

        });

        container.appendChild(button);

    });

}

function renderRestrictionOptions() {

    createRestrictionButtons(
        "allergy-options",
        "allergies"
    );

    createRestrictionButtons(
        "intolerance-options",
        "intolerances"
    );

    createRestrictionButtons(
        "excluded-options",
        "excluded"
    );

}

$("questionnaire-form")
    .addEventListener("submit", event => {

        event.preventDefault();

        if (!profile) return;

        profile.firstName =
            $("first-name").value.trim();

        profile.lastName =
            $("last-name").value.trim();

        profile.age =
            $("age").value;

        profile.gender =
            $("gender").value;

        profile.allergies =
            [...selectedRestrictions.allergies];

        profile.intolerances =
            [...selectedRestrictions.intolerances];

        profile.excluded =
            [...selectedRestrictions.excluded];

        profile.other =
            $("other-products").value
                .split(/[,;\n]+/)
                .map(item => item.trim())
                .filter(Boolean);

        profile.completed = true;

        saveData("profile", profile);
        saveData("history", history);
        saveData("likes", likedRecipes);

        updateWelcome();

        showScreen(
            editingProfile ? "profile" : "home"
        );

        editingProfile = false;

    });

function updateWelcome() {

    if (profile?.firstName) {

        $("welcome-title").textContent =
            `${profile.firstName}, что приготовим сегодня?`;

    } else {

        $("welcome-title").textContent =
            "Не знаете, что приготовить?";

    }

}


// ==========================================
// 6. Загрузка базы рецептов
// ==========================================

async function loadRecipes() {

    try {

        const response = await fetch(
            "data/recipes.json"
        );

        if (!response.ok) {
            throw new Error("Ошибка загрузки");
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
            throw new Error("Неверный формат JSON");
        }

        recipes = data;

        console.log(
            "Загружено рецептов:",
            recipes.length
        );

        return true;

    } catch (error) {

        console.warn(
            "База рецептов пока недоступна:",
            error
        );

        recipes = [];

        return false;

    }

}

let recipeLoading = loadRecipes();


// ==========================================
// 7. Выбор вкуса
// ==========================================

document.querySelectorAll("[data-taste]")
    .forEach(button => {

        button.addEventListener("click", () => {

            selectedTaste = button.dataset.taste;

            $("selected-taste").textContent =
                "Выбранный вкус: " +
                tastes[selectedTaste];

            showScreen("texture");

        });

    });


// ==========================================
// 8. Выбор консистенции
// ==========================================

document.querySelectorAll("[data-texture]")
    .forEach(button => {

        button.addEventListener("click", async () => {

            selectedTexture = button.dataset.texture;

            showScreen("results");

            $("selected-tags").textContent =
                tastes[selectedTaste] + " · " +
                textures[selectedTexture];

            $("recipe-grid").textContent =
                "Подбираем рецепты...";

            $("show-more").hidden = true;

            const loaded = await recipeLoading;

            if (!loaded) {

                $("recipe-grid").textContent =
                    "База рецептов пока недоступна.";

                $("result-count").textContent = "";

                return;
            }

            selectRecipes();

        });

    });


// ==========================================
// 9. Фильтрация пищевых ограничений
// ==========================================

function normalize(value) {

    return String(value)
        .toLowerCase()
        .replaceAll("ё", "е")
        .trim();

}

function recipeAllowed(recipe) {

    if (!profile) return true;

    const blocked = [
        ...profile.allergies,
        ...profile.intolerances,
        ...profile.excluded
    ].map(normalize);

    // Структурированные данные из JSON.
    const markers = [
        ...(recipe.allergens || []),
        ...(recipe.contains || [])
    ].map(normalize);

    const hasBlockedMarker = blocked.some(
        item => markers.includes(item)
    );

    if (hasBlockedMarker) {
        return false;
    }

    const ingredients = (recipe.ingredients || [])
        .map(item => {

            if (typeof item === "string") {
                return item;
            }

            return item.name || "";

        })
        .join(" ");

    const ingredientsText = normalize(ingredients);

    const customRestrictions =
        (profile.other || []).map(normalize);

    const hasCustomRestriction =
        customRestrictions.some(item =>
            item && ingredientsText.includes(item)
        );

    return !hasCustomRestriction;

}


// ==========================================
// 10. Подбор нескольких рецептов
// ==========================================

function selectRecipes() {

    filteredRecipes = recipes.filter(recipe =>

        recipe.taste === selectedTaste &&

        recipe.texture === selectedTexture &&

        recipeAllowed(recipe)

    );

    // Учитываем понравившиеся блюда.

    filteredRecipes.sort((a, b) => {

        const scoreA =
            likedRecipes.includes(a.id) ? 1 : 0;

        const scoreB =
            likedRecipes.includes(b.id) ? 1 : 0;

        return scoreB - scoreA;

    });

    visibleCount = 4;

    $("selected-tags").textContent =

        tastes[selectedTaste] + " · " +

        textures[selectedTexture];

    $("result-count").textContent =

        `Найдено рецептов: ${filteredRecipes.length}`;

    renderResults();

    if (filteredRecipes.length > 0) {

        history.unshift({

            id: Date.now(),

            taste: selectedTaste,

            texture: selectedTexture,

            date: new Date().toISOString(),

            recipes: filteredRecipes.map(
                recipe => recipe.id
            )

        });

        // Ограничиваем размер локальной истории.

        history = history.slice(0, 100);

        saveData("history", history);

    }

}


// ==========================================
// 11. Создание карточки рецепта
// ==========================================

function createRecipeCard(recipe) {

    const card = document.createElement("article");

    card.className = "recipe-card";

    const image = document.createElement("img");

    image.src = recipe.image;
    image.alt = recipe.name;
    image.loading = "lazy";

    image.addEventListener("error", () => {

        image.removeAttribute("src");

        image.alt =
            "Фотография блюда пока недоступна";

    }, { once: true });

    const body = document.createElement("div");

    body.className = "recipe-card-body";

    const title = document.createElement("h2");

    title.textContent = recipe.name;

    const description = document.createElement("p");

    description.textContent = recipe.description;

    const meta = document.createElement("p");

    meta.className = "recipe-meta";

    meta.textContent = `◷ ${recipe.time} мин.`;

    const tags = document.createElement("div");

    tags.className = "tag-group";

    appendTag(tags, tastes[recipe.taste]);
    appendTag(tags, textures[recipe.texture]);

    const button = document.createElement("button");

    button.className = "primary-button";

    button.textContent = "Открыть рецепт →";

    button.addEventListener("click", () => {

        openRecipe(recipe.id, "results");

    });

    body.append(
        title,
        description,
        meta,
        tags,
        button
    );

    card.append(image, body);

    return card;

}

function appendTag(container, text) {

    const tag = document.createElement("span");

    tag.className = "tag";

    tag.textContent = text;

    container.appendChild(tag);

}


// ==========================================
// 12. Отображение результатов
// ==========================================

function renderResults() {

    const container = $("recipe-grid");

    container.replaceChildren();

    if (filteredRecipes.length === 0) {

        const empty = document.createElement("div");

        empty.className = "empty-state";

        empty.textContent =
            "Подходящих рецептов не найдено. " +
            "Попробуйте другое сочетание тегов.";

        container.appendChild(empty);

        $("show-more").hidden = true;

        return;

    }

    filteredRecipes
        .slice(0, visibleCount)
        .forEach(recipe => {

            container.appendChild(
                createRecipeCard(recipe)
            );

        });

    $("show-more").hidden =
        visibleCount >= filteredRecipes.length;

}

$("show-more").addEventListener("click", () => {

    visibleCount += 4;

    renderResults();

});


// ==========================================
// 13. Подробная страница рецепта
// ==========================================

function openRecipe(id, fromScreen) {

    const recipe = recipes.find(
        item => item.id === id
    );

    if (!recipe) return;

    currentRecipe = recipe;
    previousScreen = fromScreen;

    $("detail-image").src = recipe.image;
    $("detail-image").alt = recipe.name;

    $("detail-name").textContent = recipe.name;

    $("detail-time").textContent =
        `Время приготовления: ${recipe.time} мин.`;

    $("detail-description").textContent =
        recipe.description;

    const tags = $("detail-tags");

    tags.replaceChildren();

    appendTag(tags, tastes[recipe.taste]);
    appendTag(tags, textures[recipe.texture]);

    const ingredients = $("detail-ingredients");

    ingredients.replaceChildren();

    (recipe.ingredients || []).forEach(item => {

        const label = document.createElement("label");

        const checkbox = document.createElement("input");

        checkbox.type = "checkbox";

        const span = document.createElement("span");

        span.textContent =
            typeof item === "string"
                ? item
                : `${item.name} — ${item.amount || ""}`;

        label.append(checkbox, span);

        ingredients.appendChild(label);

    });

    const steps = $("detail-steps");

    steps.replaceChildren();

    (recipe.steps || []).forEach(step => {

        const li = document.createElement("li");

        li.textContent = step;

        steps.appendChild(li);

    });

    $("detail-reason").textContent =

        "Рецепт соответствует выбранному вкусу " +

        `«${tastes[recipe.taste]}» и консистенции ` +

        `«${textures[recipe.texture]}». ` +

        "Проверяйте состав продуктов самостоятельно.";

    updateLikeButton();

    showScreen("recipe-details");

}

$("back-to-recipes")
    .addEventListener("click", () => {

        showScreen(previousScreen);

    });


// ==========================================
// 14. Понравившиеся рецепты
// ==========================================

function updateLikeButton() {

    if (!currentRecipe) return;

    const liked =
        likedRecipes.includes(currentRecipe.id);

    $("like-recipe").textContent = liked

        ? "♥ Рецепт понравился"

        : "♡ Мне нравится этот рецепт";

}

$("like-recipe")
    .addEventListener("click", () => {

        if (!currentRecipe) return;

        const id = currentRecipe.id;

        if (likedRecipes.includes(id)) {

            likedRecipes = likedRecipes.filter(
                item => item !== id
            );

        } else {

            likedRecipes.push(id);

        }

        saveData("likes", likedRecipes);

        updateLikeButton();

    });


// ==========================================
// 15. Личный кабинет
// ==========================================

function renderProfileTags(id, values) {

    const container = $(id);

    container.replaceChildren();

    if (!values.length) {

        const text = document.createElement("p");

        text.textContent = "Не указаны";

        text.className = "small-text";

        container.appendChild(text);

        return;

    }

    values.forEach(item => {

        appendTag(container, item);

    });

}

function renderProfile() {

    if (!profile) return;

    $("profile-login").textContent =
        "@" + profile.login;

    $("profile-name").textContent =

        `${profile.firstName} ${profile.lastName}`;

    $("profile-info").textContent =

        [
            profile.age ? `Возраст: ${profile.age}` : "",
            profile.gender
        ]
            .filter(Boolean)
            .join(" · ");

    document.querySelector(".avatar").src =

        profile.avatar || avatars[0];

    renderProfileTags(
        "profile-allergies",
        profile.allergies || []
    );

    renderProfileTags(
        "profile-intolerances",
        profile.intolerances || []
    );

    renderProfileTags(
        "profile-excluded",
        [
            ...(profile.excluded || []),
            ...(profile.other || [])
        ]
    );

    renderStatistics();

}


// ==========================================
// 16. Статистика вкусовых предпочтений
// ==========================================

function renderStatistics() {

    const container = $("profile-statistics");

    container.replaceChildren();

    if (!history.length) {

        container.textContent =

            "Статистика появится после первых запросов.";

        return;

    }

    Object.entries(tastes)
        .forEach(([key, title]) => {

            const count = history.filter(

                item => item.taste === key

            ).length;

            const percent = Math.round(

                count / history.length * 100

            );

            const item = document.createElement("div");

            item.className = "stat-item";

            const text = document.createElement("p");

            text.textContent =
                `${title} — ${percent}%`;

            const bar = document.createElement("div");

            bar.className = "stat-bar";

            const fill = document.createElement("div");

            fill.className = "stat-fill";

            fill.style.width = percent + "%";

            bar.appendChild(fill);

            item.append(text, bar);

            container.appendChild(item);

        });

    const total = document.createElement("p");

    total.textContent =
        `Всего запросов: ${history.length}`;

    const liked = document.createElement("p");

    liked.textContent =
        `Понравившихся рецептов: ${likedRecipes.length}`;

    container.append(total, liked);

}


// ==========================================
// 17. Редактирование профиля
// ==========================================

$("edit-profile")
    .addEventListener("click", () => {

        if (!profile) return;

        editingProfile = true;

        $("first-name").value = profile.firstName;
        $("last-name").value = profile.lastName;
        $("age").value = profile.age;
        $("gender").value = profile.gender;

        $("other-products").value =
            (profile.other || []).join(", ");

        selectedRestrictions = {

            allergies: [...profile.allergies],

            intolerances: [...profile.intolerances],

            excluded: [...profile.excluded]

        };

        renderRestrictionOptions();

        showScreen("questionnaire");

    });


// ==========================================
// 18. Выбор аватарки котика
// ==========================================

function createAvatarSelector() {

    const avatar = document.querySelector(".avatar");

    const panel = document.createElement("div");

    panel.className = "panel";

    panel.id = "avatar-selector";

    panel.hidden = true;

    const title = document.createElement("h2");

    title.textContent = "Выберите котика";

    const options = document.createElement("div");

    options.className = "tag-group";

    avatars.forEach((path, index) => {

        const button = document.createElement("button");

        button.type = "button";

        button.setAttribute(
            "aria-label",
            `Котик ${index + 1}`
        );

        button.style.padding = "8px";

        const image = document.createElement("img");

        image.src = path;

        image.alt = `Котик ${index + 1}`;

        image.style.width = "70px";

        image.style.height = "70px";

        button.appendChild(image);

        button.addEventListener("click", () => {

            if (!profile) return;

            profile.avatar = path;

            saveData("profile", profile);

            avatar.src = path;

            panel.hidden = true;

        });

        options.appendChild(button);

    });

    panel.append(title, options);

    document.querySelector(".profile-header")
        .after(panel);

    const changeButton =
        document.createElement("button");

    changeButton.type = "button";

    changeButton.className = "secondary-button";

    changeButton.textContent = "Сменить аватарку";

    changeButton.addEventListener("click", () => {

        panel.hidden = !panel.hidden;

    });

    $("profile-info").after(changeButton);

}


// ==========================================
// 19. История запросов
// ==========================================

function renderHistory() {

    const container = $("history-list");

    const search = normalize(
        $("history-search").value
    );

    container.replaceChildren();

    let found = 0;

    history.forEach(query => {

        query.recipes.forEach(recipeId => {

            const recipe = recipes.find(

                item => item.id === recipeId

            );

            if (!recipe) return;

            const text = normalize(

                `${recipe.name} ` +

                `${tastes[query.taste]} ` +

                `${textures[query.texture]}`

            );

            if (!text.includes(search)) return;

            const card = document.createElement("article");

            card.className = "history-card";

            const info = document.createElement("div");

            const date = document.createElement("p");

            date.className = "history-date";

            date.textContent =

                new Date(query.date)
                    .toLocaleDateString("ru-RU");

            const title = document.createElement("h3");

            title.textContent = recipe.name;

            const tags = document.createElement("div");

            tags.className = "tag-group";

            appendTag(tags, tastes[query.taste]);
            appendTag(tags, textures[query.texture]);

            const button = document.createElement("button");

            button.className = "secondary-button";

            button.textContent = "Открыть →";

            button.addEventListener("click", () => {

                openRecipe(recipe.id, "history");

            });

            const image = document.createElement("img");

            image.src = recipe.image;
            image.alt = recipe.name;
            image.loading = "lazy";

            info.append(date, title, tags, button);

            card.append(info, image);

            container.appendChild(card);

            found++;

        });

    });

    if (!found) {

        const empty = document.createElement("div");

        empty.className = "empty-state";

        empty.textContent = search

            ? "Ничего не найдено"

            : "История ваших вкусов пока пуста.";

        container.appendChild(empty);

    }

}

$("history-search")
    .addEventListener("input", renderHistory);

$("clear-history")
    .addEventListener("click", () => {

        if (!confirm("Очистить историю запросов?")) {

            return;

        }

        history = [];

        saveData("history", history);

        renderHistory();

    });


// ==========================================
// 20. Выход из демонстрационного профиля
// ==========================================

$("logout").addEventListener("click", () => {

    if (!confirm("Удалить локальный профиль и выйти?")) {

        return;

    }

    try {

        [
            "profile",
            "history",
            "likes"
        ].forEach(key => {

            localStorage.removeItem("artichoke_" + key);

        });

    } catch {
        console.warn("Хранилище недоступно");
    }

    profile = null;

    history = [];
    likedRecipes = [];

    $("registration-form").reset();
    $("questionnaire-form").reset();

    showScreen("registration");

});


// ==========================================
// 21. Запуск приложения
// ==========================================

renderRestrictionOptions();

createAvatarSelector();

if (profile?.completed) {

    updateWelcome();

    showScreen("home");

} else {

    showScreen("registration");

}

recipeLoading.then(() => {

    if (!$("history").hidden) {

        renderHistory();

    }

});

console.log("АРТИШОК успешно запущен");

// ==========================================
// АРТИШОК 2.0
// История просмотров и избранное
// ==========================================

let viewedRecipes = JSON.parse(
    localStorage.getItem("artichoke_viewed_recipes") || "[]"
);

function saveViewedRecipes() {
    localStorage.setItem(
        "artichoke_viewed_recipes",
        JSON.stringify(viewedRecipes)
    );
}


// 1. Сохранение только открытых рецептов

const originalOpenRecipe = openRecipe;

openRecipe = function(id, fromScreen) {

    const recipe = recipes.find(
        item => item.id === id
    );

    if (!recipe) return;

    viewedRecipes = viewedRecipes.filter(
        item => item.recipeId !== id
    );

    viewedRecipes.unshift({
        recipeId: id,
        date: new Date().toISOString()
    });

    viewedRecipes = viewedRecipes.slice(0, 100);

    saveViewedRecipes();

    originalOpenRecipe(id, fromScreen);
};


// 2. Создание компактной карточки

function createCompactCard(recipe, date, isFavorite) {

    const card = document.createElement("article");
    card.className = "compact-recipe-card";

    const info = document.createElement("div");
    info.className = "compact-recipe-info";

    const title = document.createElement("h3");
    title.textContent = recipe.name;

    const tasteNames = {
        sweet: "Сладкое",
        sour: "Кислое",
        spicy: "Острое",
        salty: "Солёное"
    };

    const textureNames = {
        solid: "Плотное",
        crumbly: "Рассыпчатое",
        liquid: "Жидкое"
    };

    const tags = document.createElement("p");
    tags.className = "compact-recipe-tags";

    tags.textContent =
        tasteNames[recipe.taste] + " · " +
        textureNames[recipe.texture];

    const button = document.createElement("button");
    button.className = "compact-open-button";
    button.textContent = "Открыть рецепт →";

    button.addEventListener("click", () => {
        openRecipe(
            recipe.id,
            isFavorite ? "favorites" : "history"
        );
    });

    if (date) {
        const dateText = document.createElement("p");
        dateText.className = "compact-recipe-date";

        dateText.textContent = new Date(date)
            .toLocaleDateString("ru-RU");

        info.appendChild(dateText);
    }

    info.append(title, tags, button);

    if (isFavorite) {

        const removeButton =
            document.createElement("button");

        removeButton.className = "compact-remove-button";
        removeButton.textContent = "♥ Убрать из избранного";

        removeButton.addEventListener("click", () => {

            likedRecipes = likedRecipes.filter(
                id => id !== recipe.id
            );

            localStorage.setItem(
                "artichoke_likes",
                JSON.stringify(likedRecipes)
            );

            renderFavorites();
        });

        info.appendChild(removeButton);
    }

    const image = document.createElement("img");

    image.src = recipe.image;
    image.alt = recipe.name;
    image.loading = "lazy";

    image.addEventListener("click", () => {
        openRecipe(
            recipe.id,
            isFavorite ? "favorites" : "history"
        );
    });

    card.append(info, image);

    return card;
}


// 3. Новая история просмотров

renderHistory = function() {

    const container =
        document.getElementById("history-list");

    const search = document
        .getElementById("history-search")
        .value.toLowerCase().trim();

    container.replaceChildren();

    let count = 0;

    viewedRecipes.forEach(item => {

        const recipe = recipes.find(
            value => value.id === item.recipeId
        );

        if (!recipe) return;

        if (!recipe.name.toLowerCase().includes(search)) {
            return;
        }

        container.appendChild(
            createCompactCard(recipe, item.date, false)
        );

        count++;
    });

    if (count === 0) {

        const empty = document.createElement("div");

        empty.className = "empty-state";

        empty.textContent = search
            ? "Ничего не найдено."
            : "Вы ещё не открывали рецепты.";

        container.appendChild(empty);
    }
};


// 4. Обновление поиска

const previousSearch =
    document.getElementById("history-search");

const updatedSearch =
    previousSearch.cloneNode(true);

previousSearch.replaceWith(updatedSearch);

updatedSearch.addEventListener("input", () => {
    renderHistory();
});


// 5. Очистка истории

const previousClearButton =
    document.getElementById("clear-history");

const updatedClearButton =
    previousClearButton.cloneNode(true);

previousClearButton.replaceWith(updatedClearButton);

updatedClearButton.addEventListener("click", () => {

    if (!confirm("Очистить историю просмотров?")) {
        return;
    }

    viewedRecipes = [];

    saveViewedRecipes();

    renderHistory();
});


// 6. Отображение избранных рецептов

function renderFavorites() {

    const container =
        document.getElementById("favorites-grid");

    container.replaceChildren();

    const favorites = recipes.filter(
        recipe => likedRecipes.includes(recipe.id)
    );

    const counter =
        document.getElementById("favorites-count");

    if (counter) {
        counter.textContent =
            "Любимых рецептов: " + favorites.length;
    }

    if (favorites.length === 0) {

        const empty = document.createElement("div");

        empty.className = "empty-state";

        empty.textContent =
            "У вас пока нет любимых рецептов. " +
            "Откройте рецепт и поставьте лайк.";

        container.appendChild(empty);

        return;
    }

    favorites.forEach(recipe => {

        container.appendChild(
            createCompactCard(recipe, null, true)
        );
    });
}


// 7. Открытие разделов

const originalShowScreen = showScreen;

showScreen = function(screenId) {

    originalShowScreen(screenId);

    if (screenId === "favorites") {

        renderFavorites();

        recipeLoading.then(renderFavorites);
    }

    if (screenId === "history") {

        renderHistory();

        recipeLoading.then(renderHistory);
    }
};


// 8. Кнопка избранного в профиле

const profileFavoritesButton =
    document.createElement("button");

profileFavoritesButton.id = "profile-favorites";

profileFavoritesButton.className = "secondary-button";

profileFavoritesButton.textContent =
    "♡ Мои любимые рецепты";

profileFavoritesButton.addEventListener("click", () => {

    showScreen("favorites");
});

document.getElementById("edit-profile")
    .before(profileFavoritesButton);


// 9. Удаление просмотров при выходе

document.getElementById("logout")
    .addEventListener("click", () => {

        if (!localStorage.getItem("artichoke_profile")) {

            viewedRecipes = [];

            localStorage.removeItem(
                "artichoke_viewed_recipes"
            );
        }
    });


console.log("АРТИШОК 2.0 — обновление подключено");
