(() => {
  "use strict";

  const sectionIds = [
    "section-1", "section-2", "section-3", "section-4", "section-5",
    "section-6", "section-7", "section-8", "section-9"
  ];
  const learningPages = [...sectionIds, "aec", "onboarding"];
  const pages = ["home", ...learningPages, "resources"];
  const pageTitles = {
    home: "Welcome",
    "section-1": "Welcome remarks",
    "section-2": "Mission & vision",
    "section-3": "Our history",
    "section-4": "Within MSC",
    "section-5": "Solutions & network",
    "section-6": "Our values",
    "section-7": "What makes us different",
    "section-8": "Key people",
    "section-9": "Knowledge check",
    aec: "AGL Expertise Center Kigali",
    onboarding: "Onboarding pathway",
    resources: "Resource centre"
  };
  const storageKeys = {
    visited: "agl-onboarding-visited-v1",
    checklist: "agl-onboarding-checklist-v1"
  };
  const state = { visited: new Set(), checklist: {}, storageAvailable: true };
  const pageNodes = pages.map((id) => document.getElementById(id));
  const searchInput = document.getElementById("booklet-search");
  const searchResults = document.getElementById("search-results");
  const storageNotice = document.getElementById("storage-notice");
  let noticeTimer;

  function showStorageNotice(message) {
    storageNotice.textContent = message;
    storageNotice.hidden = false;
    window.clearTimeout(noticeTimer);
    noticeTimer = window.setTimeout(() => { storageNotice.hidden = true; }, 6500);
  }

  function readStored(key, fallback) {
    try {
      const value = window.localStorage.getItem(key);
      return value === null ? fallback : JSON.parse(value);
    } catch (error) {
      state.storageAvailable = false;
      showStorageNotice("This browser is blocking local storage. Your progress will not persist after you close the booklet.");
      return fallback;
    }
  }

  function writeStored(key, value) {
    if (!state.storageAvailable) return;
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      state.storageAvailable = false;
      showStorageNotice("Your latest progress could not be saved. Check this browser's storage settings.");
    }
  }

  function updateProgress() {
    const count = state.visited.size;
    const percent = Math.round((count / learningPages.length) * 100);
    document.getElementById("progress-count").textContent = `${count} / ${learningPages.length}`;
    document.getElementById("progress-fill").style.width = `${percent}%`;
    const progressTrack = document.querySelector(".progress-track");
    progressTrack.setAttribute("aria-valuemax", String(learningPages.length));
    progressTrack.setAttribute("aria-valuenow", String(count));
    document.getElementById("progress-message").textContent =
      count === learningPages.length ? "You've explored all three sections." : "Your progress is saved on this device.";
    learningPages.forEach((id) => {
      const button = document.querySelector(`.nav-link[data-page="${id}"]`);
      if (button) button.classList.toggle("is-visited", state.visited.has(id));
    });
  }

  function renderPage(id, options = {}) {
    if (!pages.includes(id)) id = "home";
    pageNodes.forEach((node) => {
      if (node) node.hidden = node.id !== id;
    });
    document.querySelectorAll(".nav-link").forEach((button) => {
      if (button.dataset.page === id) button.setAttribute("aria-current", "page");
      else button.removeAttribute("aria-current");
    });
    document.getElementById("breadcrumb-current").textContent = pageTitles[id];
    const index = learningPages.indexOf(id);
    document.getElementById("chapter-position").textContent =
      index >= 0 ? `Topic ${index + 1} of ${learningPages.length}` : pageTitles[id];
    const sequenceIndex = index;
    document.getElementById("previous-section").disabled = id === "home" || sequenceIndex <= 0;
    document.getElementById("next-section").disabled = id !== "home" && (sequenceIndex < 0 || sequenceIndex === learningPages.length - 1);
    if (learningPages.includes(id)) {
      state.visited.add(id);
      writeStored(storageKeys.visited, [...state.visited]);
      updateProgress();
    }
    if (!options.keepScroll) {
      window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
      if (id !== "home") document.getElementById(id).focus({ preventScroll: true });
    }
    document.querySelector(".sidebar").classList.remove("is-open");
    document.querySelector(".mobile-menu-toggle").setAttribute("aria-expanded", "false");
    if (!options.keepSearch) closeSearch();
  }

  function navigate(id) {
    if (!pages.includes(id)) return;
    const targetHash = id === "home" ? "" : `#${id}`;
    if (window.location.hash !== targetHash) {
      window.history.pushState({ page: id }, "", `${window.location.pathname}${window.location.search}${targetHash}`);
    }
    renderPage(id);
  }

  function closeSearch() {
    searchResults.hidden = true;
    searchResults.replaceChildren();
  }

  function getExcerpt(node, term) {
    const text = node.innerText.replace(/\s+/g, " ").trim();
    const position = text.toLowerCase().indexOf(term.toLowerCase());
    if (position < 0) return text.slice(0, 145);
    const start = Math.max(0, position - 48);
    const end = Math.min(text.length, position + term.length + 95);
    return `${start > 0 ? "…" : ""}${text.slice(start, end)}${end < text.length ? "…" : ""}`;
  }

  function runSearch() {
    const term = searchInput.value.trim();
    searchResults.replaceChildren();
    if (!term) {
      searchResults.hidden = true;
      return;
    }
    const title = document.createElement("p");
    title.className = "search-result-title";
    const searchableIds = learningPages;
    const matches = searchableIds.filter((id) =>
      document.getElementById(id).innerText.toLowerCase().includes(term.toLowerCase())
    );
    title.textContent = matches.length
      ? `${matches.length} section${matches.length === 1 ? "" : "s"} found`
      : "No matching sections";
    searchResults.append(title);
    matches.forEach((id) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "search-result";
      const strong = document.createElement("strong");
      strong.textContent = pageTitles[id];
      const excerpt = document.createElement("span");
      excerpt.textContent = getExcerpt(document.getElementById(id), term);
      button.append(strong, excerpt);
      button.addEventListener("click", () => {
        searchInput.value = "";
        navigate(id);
      });
      searchResults.append(button);
    });
    if (!matches.length) {
      const empty = document.createElement("div");
      empty.className = "search-empty";
      empty.textContent = "Try another name, value, service or keyword.";
      searchResults.append(empty);
    }
    searchResults.hidden = false;
  }

  function restoreState() {
    const visited = readStored(storageKeys.visited, []);
    if (Array.isArray(visited)) state.visited = new Set(visited.filter((id) => learningPages.includes(id)));
    const checklist = readStored(storageKeys.checklist, {});
    if (checklist && typeof checklist === "object" && !Array.isArray(checklist)) state.checklist = checklist;
    document.querySelectorAll("[data-check]").forEach((input) => {
      input.checked = state.checklist[input.dataset.check] === true;
      input.addEventListener("change", () => {
        state.checklist[input.dataset.check] = input.checked;
        writeStored(storageKeys.checklist, state.checklist);
      });
    });
    updateProgress();
  }

  document.addEventListener("click", (event) => {
    const flipCard = event.target.closest(".purpose-flip-card");
    if (flipCard) {
      const flipped = flipCard.getAttribute("aria-pressed") !== "true";
      flipCard.setAttribute("aria-pressed", String(flipped));
      flipCard.setAttribute("aria-label", `${flipped ? "Show title of" : "Show explanation of"} ${flipCard.dataset.flipLabel}`);
      flipCard.querySelector(".purpose-flip-front").setAttribute("aria-hidden", String(flipped));
      flipCard.querySelector(".purpose-flip-back").setAttribute("aria-hidden", String(!flipped));
    }
    const scrollButton = event.target.closest("[data-scroll-target]");
    if (scrollButton) {
      const target = document.getElementById(scrollButton.dataset.scrollTarget);
      if (target) target.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "start" });
    }
    const button = event.target.closest("[data-page]");
    if (button) navigate(button.dataset.page);
    if (!event.target.closest(".search-box, .search-results")) closeSearch();
  });

  document.getElementById("previous-section").addEventListener("click", () => {
    const id = window.location.hash.slice(1) || "home";
    const index = learningPages.indexOf(id);
    if (index > 0) navigate(learningPages[index - 1]);
  });
  document.getElementById("next-section").addEventListener("click", () => {
    const id = window.location.hash.slice(1);
    if (!id) {
      navigate(learningPages[0]);
      return;
    }
    const index = learningPages.indexOf(id);
    if (index >= 0 && index < learningPages.length - 1) navigate(learningPages[index + 1]);
  });

  document.querySelectorAll("[data-expand]").forEach((button) => {
    button.addEventListener("click", () => {
      const parent = document.getElementById(button.dataset.expand);
      if (parent) parent.querySelectorAll("details").forEach((item) => { item.open = true; });
    });
  });
  document.querySelectorAll("[data-collapse]").forEach((button) => {
    button.addEventListener("click", () => {
      const parent = document.getElementById(button.dataset.collapse);
      if (parent) parent.querySelectorAll("details").forEach((item) => { item.open = false; });
    });
  });

  searchInput.addEventListener("input", runSearch);
  searchInput.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      searchInput.value = "";
      closeSearch();
      searchInput.blur();
    }
  });
  document.addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      searchInput.focus();
    }
  });

  document.querySelector(".mobile-menu-toggle").addEventListener("click", (event) => {
    const sidebar = document.querySelector(".sidebar");
    const open = sidebar.classList.toggle("is-open");
    event.currentTarget.setAttribute("aria-expanded", String(open));
  });

  window.addEventListener("popstate", () => {
    renderPage(pages.includes(window.location.hash.slice(1)) ? window.location.hash.slice(1) : "home");
  });
  window.addEventListener("scroll", () => {
    document.getElementById("back-to-top").classList.toggle("is-visible", window.scrollY > 420);
  }, { passive: true });
  document.getElementById("back-to-top").addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  });

  document.getElementById("knowledge-check").addEventListener("submit", (event) => {
    event.preventDefault();
    const questions = [...document.querySelectorAll(".quiz-question")];
    let correct = 0;
    let answered = 0;
    questions.forEach((question) => {
      const selected = question.querySelector("input:checked");
      const feedback = question.querySelector(".quiz-feedback");
      question.classList.remove("is-incorrect");
      if (!selected) {
        feedback.textContent = "Choose an answer to see the source-based answer.";
        question.classList.add("is-incorrect");
        return;
      }
      answered += 1;
      if (selected.value === question.dataset.answer) {
        correct += 1;
        feedback.textContent = "That's right.";
      } else {
        const answer = question.querySelector(`input[value="${question.dataset.answer}"]`).parentElement.innerText;
        feedback.textContent = `Not quite. The source booklet gives: ${answer}.`;
        question.classList.add("is-incorrect");
      }
    });
    document.getElementById("quiz-score").textContent =
      `${correct} of ${questions.length} correct${answered < questions.length ? ` · ${questions.length - answered} unanswered` : ""}.`;
  });
  document.getElementById("knowledge-check").addEventListener("reset", () => {
    window.setTimeout(() => {
      document.querySelectorAll(".quiz-feedback").forEach((feedback) => { feedback.textContent = ""; });
      document.querySelectorAll(".quiz-question").forEach((question) => question.classList.remove("is-incorrect"));
      document.getElementById("quiz-score").textContent = "";
    }, 0);
  });

  restoreState();
  const initialPage = pages.includes(window.location.hash.slice(1)) ? window.location.hash.slice(1) : "home";
  renderPage(initialPage, { keepScroll: true });
})();
