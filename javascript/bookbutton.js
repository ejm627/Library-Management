(function () {
    "use strict";

    const LOAN_DAYS = 14;
    const BOOKS_URL = "../books.json";
    const USER_KEY = "library.user";
    const LOANS_KEY = "library.loans";
    const DAY = 24 * 60 * 60 * 1000;

    let books = [];

    /* ----- storage ----- */
    const getUser = () => localStorage.getItem(currentUser);

    function getSavedLoans() {
        try {
            return JSON.parse(localStorage.getItem(LOANS_KEY)) || {};
        } catch (e) {
            return {};
        }
    }

    // books.json supplies the defaults; saved changes override them
    function getBooks() {
        const saved = getSavedLoans();
        return books.map(book => ({ ...book, ...saved[book.id] }));
    }

    function saveLoan(id, changes) {
        const saved = getSavedLoans();
        saved[id] = changes;
        localStorage.setItem(LOANS_KEY, JSON.stringify(saved));
    }

    /* ----- login ----- */
    function goToLogin() {
        const page = location.pathname.split("/").pop();
        location.href = "login.html?next=" + encodeURIComponent(page);
    }

    function setUpLogin(form) {
        form.addEventListener("submit", event => {
            event.preventDefault(); 
            const username = form.elements.username.value.trim().toLowerCase();
            const password = form.elements.password.value;
            if (!username || !password) {
                document.getElementById("login-error").textContent =
                    "Enter both a username and a password.";
                return;
            }
            localStorage.setItem(USER_KEY, username);

            // only allow known pages as a redirect target
            const next = new URLSearchParams(location.search).get("next");
            location.href = next === "books.html" ? next : "dashboard.html";
        });
    }

    function setUpLogout() {
        const user = getUser();
        if (!user) return;
        const button = makeElement("button", "Log out (" + user + ")");
        button.type = "button";
        button.addEventListener("click", () => {
            localStorage.removeItem(USER_KEY);
            location.href = "login.html";
        });
        document.querySelector(".site-nav").append(button);
    }

    /* ----- borrow and return ----- */
    function borrowBook(id) {
        const user = getUser();
        if (!user) return goToLogin();
        const book = getBooks().find(b => b.id === id);
        if (book && book.available) {
            saveLoan(id, {
                available: false,
                borrowedBy: user,
                dueDate: new Date(Date.now() + LOAN_DAYS * DAY).toISOString()
            });
        }
        render();
    }

    function returnBook(id) {
        const user = getUser();
        if (!user) return goToLogin();
        const book = getBooks().find(b => b.id === id);
        if (book && book.borrowedBy === user) {
            // clearing dueDate ends the deadline timer
            saveLoan(id, { available: true, borrowedBy: null, dueDate: null });
        }
        render();
    }

    /* ----- status and timer ----- */
    function getStatus(book) {
        if (book.available) return "available";
        return book.dueDate && Date.now() > Date.parse(book.dueDate) ? "overdue" : "borrowed";
    }

    const LABELS = { available: "Available", borrowed: "Borrowed", overdue: "Overdue" };

    function dueText(book) {
        if (!book.dueDate) return "";
        const due = new Date(book.dueDate);
        const left = due - Date.now();
        const total = Math.floor(Math.abs(left) / 60000);
        const days = Math.floor(total / 1440);
        const hours = Math.floor((total % 1440) / 60);
        const time = days + "d " + hours + "h " + (total % 60) + "m";
        const date = due.toLocaleString("en-US", { dateStyle: "long", timeStyle: "short" });
        return "Due: " + date + " (" + (left >= 0 ? time + " left" : time + " overdue") + ")";
    }

    /* ----- page building (textContent avoids injecting HTML) ----- */
    function makeElement(tag, text, className) {
        const element = document.createElement(tag);
        if (text) element.textContent = text;
        if (className) element.className = className;
        return element;
    }

    function makeBadge(status) {
        return makeElement("span", LABELS[status], "status status-" + status);
    }

    function makeActionButton(book) {
        const user = getUser();
        const mine = user && book.borrowedBy === user;
        const button = makeElement("button",
            mine ? "Return Book" : book.available ? "Borrow Book" : "Unavailable");
        button.type = "button";
        button.dataset.bookId = book.id;
        button.disabled = !mine && !book.available;
        button.addEventListener("click", () => (mine ? returnBook : borrowBook)(book.id));
        return button;
    }

    function renderCatalog(grid) {
        grid.replaceChildren(...getBooks().map(book => {
            const status = getStatus(book);
            const card = makeElement("article", "", "book-card is-" + status);

            const cover = makeElement("div", "", "book-cover-placeholder");
            const image = makeElement("img");
            image.alt = "Cover of " + book.title;
            image.addEventListener("error", () => cover.replaceChildren(book.title));
            image.src = "../" + book.image;
            cover.append(image);

            const content = makeElement("div", "", "book-card-content");
            content.append(
                makeElement("h3", book.title),
                makeElement("p", book.author, "muted"),
                makeElement("p", book.genre.join(", ")),
                makeBadge(status),
                makeElement("p", dueText(book), "due-info"),
                makeActionButton(book)
            );
            card.append(cover, content);
            return card;
        }));
    }

    function setText(id, value) {
        document.getElementById(id).textContent = value;
    }

    function renderDashboard(list) {
        const mine = getBooks().filter(b => !b.available && b.borrowedBy === getUser());
        setText("stat-borrowed", mine.length);
        setText("stat-overdue", mine.filter(b => getStatus(b) === "overdue").length);

        list.replaceChildren(...mine.map(book => {
            const status = getStatus(book);
            const item = makeElement("article", "", "borrowed-item is-" + status);
            const info = makeElement("div");
            info.append(
                makeElement("h3", book.title),
                makeElement("p", book.author, "muted"),
                makeElement("p", dueText(book), "due-info"),
                makeBadge(status)
            );
            item.append(info, makeActionButton(book));
            return item;
        }));

        if (!mine.length) {
            list.append(makeElement("div", "You have no borrowed books.", "notice"));
        }
    }

    function renderAdmin(body) {
        const all = getBooks();
        const free = all.filter(b => b.available).length;
        setText("stat-total", all.length);
        setText("stat-available", free);
        setText("stat-borrowed", all.length - free);

        body.replaceChildren(...all.map(book => {
            const row = makeElement("tr");
            const statusCell = makeElement("td");
            statusCell.append(makeBadge(getStatus(book)));
            row.append(
                makeElement("td", book.title),
                makeElement("td", book.author),
                makeElement("td", book.genre.join(", ")),
                statusCell
            );
            return row;
        }));
    }

    const grid = document.getElementById("book-grid");
    const list = document.getElementById("borrowed-list");
    const table = document.getElementById("admin-books");

    function render() {
        if (grid) renderCatalog(grid);
        if (list) renderDashboard(list);
        if (table) renderAdmin(table);
    }

    async function start() {
        const form = document.getElementById("login-form");
        if (form) setUpLogin(form);
        if (list && !getUser()) return goToLogin();
        setUpLogout();

        const target = grid || list || table;
        if (!target) return;

        try {
            const response = await fetch(BOOKS_URL);
            if (!response.ok) throw new Error(response.status);
            books = await response.json();
        } catch (e) {
            const message = "Could not load books.json. Run the site with a local server " +
                "(such as VS Code Live Server) instead of double-clicking the file.";
            (table ? table.closest(".table-wrap") : target)
                .before(makeElement("div", message, "notice"));
            return;
        }

        render();
        setInterval(render, 60000);
        window.addEventListener("storage", () => {
            if (list && !getUser()) return goToLogin();
            render();
        });
    }

    start();
})();
