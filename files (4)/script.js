// ===== API (TheMealDB – free, no key needed) =====
const API = "https://www.themealdb.com/api/json/v1/1/";

// ===== Offline backup data (internet na ho to ye dikhega) =====
const offlineMeals = [
  { idMeal: "1", strMeal: "Paneer Butter Masala", strCategory: "Vegetarian", emoji: "🍛" },
  { idMeal: "2", strMeal: "Veg Biryani", strCategory: "Vegetarian", emoji: "🍚" },
  { idMeal: "3", strMeal: "Masala Dosa", strCategory: "Vegetarian", emoji: "🥞" },
  { idMeal: "4", strMeal: "Chicken Curry", strCategory: "Chicken", emoji: "🍗" },
  { idMeal: "5", strMeal: "Chicken Biryani", strCategory: "Chicken", emoji: "🍛" },
  { idMeal: "6", strMeal: "Margherita Pizza", strCategory: "Pasta", emoji: "🍕" },
  { idMeal: "7", strMeal: "White Sauce Pasta", strCategory: "Pasta", emoji: "🍝" },
  { idMeal: "8", strMeal: "Gulab Jamun", strCategory: "Dessert", emoji: "🍮" },
  { idMeal: "9", strMeal: "Chocolate Cake", strCategory: "Dessert", emoji: "🍰" }
];

// ===== Elements =====
const menuEl = document.getElementById("menu");
const catsEl = document.getElementById("categories");
const msgEl = document.getElementById("message");
const statusEl = document.getElementById("status");

// Har dish ka price (API me price nahi hota, isliye id se banaya)
function addPrice(meal) {
  meal.price = (Number(meal.idMeal) % 200) + 99;
  return meal;
}

function setOffline(isOff) {
  statusEl.textContent = isOff ? "Offline" : "Online";
  statusEl.classList.toggle("off", isOff);
}

// fetch + then + catch ka common function
function getData(url) {
  return fetch(url).then(function (res) {
    if (!res.ok) throw new Error("Server error " + res.status);
    return res.json();
  });
}

// ===== Categories =====
function loadCategories() {
  getData(API + "categories.php")
    .then(function (data) {
      setOffline(false);
      const cats = data.categories.map(c => c.strCategory).slice(0, 8);
      localStorage.setItem("cats", JSON.stringify(cats));
      showCategories(cats);
    })
    .catch(function () {
      setOffline(true);
      const saved = JSON.parse(localStorage.getItem("cats") || "null");
      const cats = saved || [...new Set(offlineMeals.map(m => m.strCategory))];
      showCategories(cats);
    });
}

function showCategories(cats) {
  catsEl.innerHTML = "";
  cats.forEach(function (cat, i) {
    const btn = document.createElement("button");
    btn.textContent = cat;
    btn.addEventListener("click", function () {
      document.querySelectorAll(".cats button").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      loadMeals(cat);
    });
    catsEl.appendChild(btn);
    if (i === 0) btn.click();
  });
}

// ===== Meals by category =====
function loadMeals(cat) {
  msgEl.textContent = "Menu load ho raha hai…";
  getData(API + "filter.php?c=" + encodeURIComponent(cat))
    .then(function (data) {
      setOffline(false);
      const meals = (data.meals || []).slice(0, 12).map(addPrice);
      localStorage.setItem("meals_" + cat, JSON.stringify(meals)); // offline ke liye save
      showMeals(meals);
    })
    .catch(function () {
      setOffline(true);
      const saved = JSON.parse(localStorage.getItem("meals_" + cat) || "null");
      showMeals(saved || offlineMeals.filter(m => m.strCategory === cat).map(addPrice), true);
    });
}

// ===== Search =====
function searchMeals() {
  const q = document.getElementById("searchInput").value.trim();
  if (!q) return;
  msgEl.textContent = "Search ho raha hai…";
  getData(API + "search.php?s=" + encodeURIComponent(q))
    .then(function (data) {
      setOffline(false);
      showMeals((data.meals || []).slice(0, 12).map(addPrice));
    })
    .catch(function () {
      setOffline(true);
      const found = offlineMeals.filter(m => m.strMeal.toLowerCase().includes(q.toLowerCase()));
      showMeals(found.map(addPrice), true);
    });
}

// ===== Menu dikhana =====
function showMeals(meals, offline) {
  menuEl.innerHTML = "";
  msgEl.textContent = meals.length === 0
    ? "Koi dish nahi mili. Doosra naam try karo."
    : offline ? "Aap offline ho – saved menu dikh raha hai." : "";

  meals.forEach(function (meal) {
    const card = document.createElement("div");
    card.className = "dish";
    const pic = document.createElement("div");
    pic.className = "pic";
    if (meal.strMealThumb) {
      const img = document.createElement("img");
      img.src = meal.strMealThumb + "/preview";
      img.alt = meal.strMeal;
      img.onerror = function () { pic.textContent = "🍽️"; }; // offline me image na mile to emoji
      pic.appendChild(img);
    } else {
      pic.textContent = meal.emoji || "🍽️";
    }
    card.appendChild(pic);
    card.insertAdjacentHTML("beforeend",
      `<div class="info"><h4>${meal.strMeal}</h4><span class="price">₹${meal.price}</span>
       <button>Order karo</button></div>`);
    card.querySelector("button").addEventListener("click", () => openCheckout(meal));
    menuEl.appendChild(card);
  });
}

// ===== Add to cart -> seedha details form =====
const checkoutEl = document.getElementById("checkout");
const orderMsg = document.getElementById("orderMsg");
let selected = null; // jo dish chuni
let qty = 1;

function updateTotal() {
  document.getElementById("qty").textContent = qty;
  document.getElementById("checkoutTotal").textContent = selected.price * qty;
}

function openCheckout(meal) {
  selected = meal;
  qty = 1;
  document.getElementById("dishName").textContent = meal.strMeal + " (₹" + meal.price + ")";
  updateTotal();
  // pehle bhari hui details yaad rakho
  const saved = JSON.parse(localStorage.getItem("customer") || "{}");
  document.getElementById("custName").value = saved.name || "";
  document.getElementById("custPhone").value = saved.phone || "";
  document.getElementById("custAddress").value = saved.address || "";
  document.getElementById("formError").textContent = "";
  checkoutEl.hidden = false;
  document.getElementById("custName").focus();
}

document.getElementById("qtyPlus").addEventListener("click", () => { qty++; updateTotal(); });
document.getElementById("qtyMinus").addEventListener("click", () => { if (qty > 1) { qty--; updateTotal(); } });
document.getElementById("cancelOrder").addEventListener("click", () => checkoutEl.hidden = true);

document.getElementById("checkoutForm").addEventListener("submit", function (e) {
  e.preventDefault();
  const name = document.getElementById("custName").value.trim();
  const phone = document.getElementById("custPhone").value.trim();
  const address = document.getElementById("custAddress").value.trim();
  const pay = document.getElementById("custPay").value;
  const err = document.getElementById("formError");

  // Validation
  if (name.length < 3) { err.textContent = "Naam kam se kam 3 akshar ka likho."; return; }
  if (!/^[6-9]\d{9}$/.test(phone)) { err.textContent = "Sahi 10 digit mobile number likho."; return; }
  if (address.length < 10) { err.textContent = "Pura address likho (kam se kam 10 akshar)."; return; }
  if (!pay) { err.textContent = "Payment ka tarika chuno."; return; }

  localStorage.setItem("customer", JSON.stringify({ name, phone, address }));
  checkoutEl.hidden = true;
  orderMsg.textContent = `Shukriya ${name}! ${qty} × ${selected.strMeal} (₹${selected.price * qty}, ${pay}) ka order place ho gaya. 30 minute me deliver hoga.`;
  orderMsg.scrollIntoView({ behavior: "smooth", block: "center" });
});

// ===== Events =====
document.getElementById("searchBtn").addEventListener("click", searchMeals);
document.getElementById("searchInput").addEventListener("keydown", e => { if (e.key === "Enter") searchMeals(); });
window.addEventListener("online", () => { setOffline(false); loadCategories(); });
window.addEventListener("offline", () => setOffline(true));

// ===== Start =====
loadCategories();
