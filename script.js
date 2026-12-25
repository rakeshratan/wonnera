(() => {
  const searchInput = document.querySelector("#product-search");
  const filterButtons = [...document.querySelectorAll(".filter-button")];
  const productCards = [...document.querySelectorAll(".product-card")];
  const menuToggle = document.querySelector(".menu-toggle");
  const mainNav = document.querySelector(".main-nav");
  const basketButton = document.querySelector(".basket-button");
  const basketDrawer = document.querySelector(".basket-drawer");
  const basketOverlay = document.querySelector(".basket-overlay");
  const basketItems = document.querySelector(".basket-items");
  const basketEmpty = document.querySelector(".basket-empty");
  const basketCount = document.querySelector(".basket-count");
  const basketQuote = document.querySelector(".basket-quote");
  const toast = document.querySelector(".toast");
  const products = [...document.querySelectorAll(".product-link[data-product]")].map((link) => link.dataset.product);
  let activeFilter = "all";
  let toastTimer;

  const getBasket = () => {
    try {
      const saved = JSON.parse(sessionStorage.getItem("wonnera-enquiry-basket") || "[]");
      return Array.isArray(saved) ? saved.filter((item) => products.includes(item)) : [];
    } catch (error) {
      console.error("Could not read the enquiry basket from this browser session.", error);
      return [];
    }
  };

  let basket = getBasket();

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("show"), 2600);
  }

  function filterProducts() {
    const query = searchInput.value.trim().toLowerCase();
    productCards.forEach((card) => {
      const matchesCategory = activeFilter === "all" || card.dataset.category === activeFilter;
      const matchesSearch = !query || `${card.dataset.search} ${card.querySelector("h3").textContent}`.toLowerCase().includes(query);
      card.hidden = !(matchesCategory && matchesSearch);
    });
  }

  function saveBasket() {
    try {
      sessionStorage.setItem("wonnera-enquiry-basket", JSON.stringify(basket));
    } catch (error) {
      console.error("Could not save the enquiry basket in this browser session.", error);
      showToast("Your browser could not save the shortlist for this session.");
    }
  }

  function renderBasket() {
    basketItems.replaceChildren();
    basket.forEach((product) => {
      const row = document.createElement("div");
      row.className = "basket-item";
      const name = document.createElement("span");
      name.textContent = product;
      const remove = document.createElement("button");
      remove.className = "basket-remove";
      remove.type = "button";
      remove.textContent = "Remove";
      remove.setAttribute("aria-label", `Remove ${product} from enquiry list`);
      remove.addEventListener("click", () => {
        basket = basket.filter((item) => item !== product);
        saveBasket();
        renderBasket();
      });
      row.append(name, remove);
      basketItems.append(row);
    });
    basketCount.textContent = String(basket.length);
    basketEmpty.hidden = basket.length > 0;
    basketQuote.setAttribute("aria-disabled", basket.length === 0 ? "true" : "false");
  }

  function openBasket() {
    basketDrawer.classList.add("open");
    basketDrawer.setAttribute("aria-hidden", "false");
    basketOverlay.hidden = false;
    basketDrawer.querySelector(".basket-close").focus();
  }

  function closeBasket() {
    basketDrawer.classList.remove("open");
    basketDrawer.setAttribute("aria-hidden", "true");
    basketOverlay.hidden = true;
    basketButton.focus();
  }

  filterButtons.forEach((button) => button.addEventListener("click", () => {
    activeFilter = button.dataset.filter;
    filterButtons.forEach((item) => {
      const selected = item === button;
      item.classList.toggle("active", selected);
      item.setAttribute("aria-pressed", String(selected));
    });
    filterProducts();
  }));
  searchInput.addEventListener("input", filterProducts);

  document.querySelectorAll(".product-link[data-product]").forEach((link) => {
    const add = document.createElement("button");
    add.className = "basket-add";
    add.type = "button";
    add.textContent = "+ Add to enquiry list";
    add.setAttribute("aria-label", `Add ${link.dataset.product} to enquiry list`);
    add.addEventListener("click", () => {
      if (basket.includes(link.dataset.product)) {
        showToast(`${link.dataset.product} is already on your enquiry list.`);
        return;
      }
      basket.push(link.dataset.product);
      saveBasket();
      renderBasket();
      showToast(`${link.dataset.product} added to your enquiry list.`);
    });
    link.insertAdjacentElement("beforebegin", add);
  });

  menuToggle.addEventListener("click", () => {
    const isOpen = mainNav.classList.toggle("open");
    menuToggle.setAttribute("aria-expanded", String(isOpen));
    menuToggle.setAttribute("aria-label", isOpen ? "Close navigation" : "Open navigation");
  });
  mainNav.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => {
    mainNav.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open navigation");
  }));
  basketButton.addEventListener("click", openBasket);
  basketDrawer.querySelector(".basket-close").addEventListener("click", closeBasket);
  basketOverlay.addEventListener("click", closeBasket);
  basketQuote.addEventListener("click", (event) => {
    if (!basket.length) {
      event.preventDefault();
      return;
    }
    document.querySelector("#quote-product").value = basket.join(", ");
    closeBasket();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && basketDrawer.classList.contains("open")) closeBasket();
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      searchInput.focus();
      document.querySelector("#products").scrollIntoView({ behavior: "smooth" });
    }
  });

  document.querySelectorAll(".product-link").forEach((link) => link.addEventListener("click", () => {
    document.querySelector("#quote-product").value = link.dataset.product;
  }));

  document.querySelector(".catalogue-button").addEventListener("click", () => window.print());
  document.querySelector("#current-year").textContent = String(new Date().getFullYear());

  const mailtoAddress = "hello@wonnerafoods.com";
  document.querySelectorAll(".mail-form").forEach((form) => form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const formData = new FormData(form);
    const subject = form.dataset.subject;
    const lines = [];
    for (const [key, value] of formData.entries()) {
      if (key === "attachment" || !String(value).trim()) continue;
      lines.push(`${key.replace(/([A-Z])/g, " $1").replace(/^./, (letter) => letter.toUpperCase())}: ${String(value).trim()}`);
    }
    if (form.classList.contains("quote-form")) {
      const file = formData.get("attachment");
      if (file instanceof File && file.size > 10 * 1024 * 1024) {
        showToast("The selected document is larger than 10 MB.");
        return;
      }
      if (file instanceof File && file.size > 0) lines.push(`Attachment selected: ${file.name} (please attach it in your email app)`);
    }
    const mailto = `mailto:${mailtoAddress}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join("\n"))}`;
    window.location.href = mailto;
    showToast(`Your ${subject.toLowerCase()} is ready in your email app. Add any selected file before sending.`);
  }));

  document.querySelector("#language-select").addEventListener("change", (event) => {
    const language = event.currentTarget.value;
    if (language !== "en") {
      showToast("This site is currently available in English. Contact us for assistance in another language.");
      event.currentTarget.value = "en";
    }
  });

  renderBasket();
})();
