(function () {
    "use strict";

    const LOAN_DAYS = 14;
    const BOOKS_URL = "../books.json";
    const STORAGE_KEY = "studentLibraryBooks"; // same key as bookcard.js
    const DAY = 24 * 60 * 60 * 1000;

    let books = [];

    /* ----- storage ----- */
    // login.js saves these two values
    const getUser = () => localStorage.getItem("isLoggedIn") === "true"
        ? localStorage.getItem("currentUser")
        : null;

    // saved books are used first; books.json supplies the starting list
    function getBooks() {
        try {
            const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
            if (Array.isArray(saved) && saved.length) return saved;
        } catch (e) {
            console.error("Could not read saved books:", e);
        }
        return books;
    }

    function saveLoan(id, changes) {
        const updated = getBooks().map(book =>
            book.id === id ? { ...book, ...changes } : book);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    }

    /* ----- login ----- */
    function goToLogin(id) {
        location.href = "login.html?next=" + encodeURIComponent("book.html?id=" + id);
    }

    function setUpLogout() {
        const user = getUser();
        if (!user || document.getElementById("logout-button")) return;
        const button = makeElement("button", "Log out (" + user + ")");
        button.id = "logout-button";
        button.type = "button";
        button.addEventListener("click", () => {
            localStorage.removeItem("isLoggedIn");
            localStorage.removeItem("currentUser");
            location.href = "login.html";
        });
        document.querySelector(".site-nav").append(button);
    }

    /* ----- borrow and return ----- */
    function borrowBook(id) {
        const user = getUser();
        if (!user) return goToLogin(id);
        const book = getBooks().find(b => b.id === id);
        if (book && !book.borrowedBy) {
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
        if (!user) return goToLogin(id);
        const book = getBooks().find(b => b.id === id);
        if (book && book.borrowedBy === user) {
            // clearing dueDate ends the deadline timer
            saveLoan(id, { available: true, borrowedBy: null, dueDate: null });
        }
        render();
    }

    // The admin can return a book for any user.
    function adminReturnBook(id) {
        if (localStorage.getItem("isAdmin") !== "true") {
            location.href = "admin-login.html";
            return;
        }
        saveLoan(id, { available: true, borrowedBy: null, dueDate: null });
        render();
    }

    function makeAdminReturnCell(book) {
        const cell = makeElement("td");
        if (!book.borrowedBy) {
            cell.textContent = "\u2014";
            return cell;
        }
        const button = makeElement("button", "Return");
        button.type = "button";
        button.setAttribute("aria-label", "Return " + book.title);
        button.addEventListener("click", () => adminReturnBook(book.id));
        cell.append(button);
        return cell;
    }

    /* ----- status and timer ----- */
    function getStatus(book) {
        if (!book.borrowedBy) return "available";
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
            mine ? "Return Book" : !book.borrowedBy ? "Borrow Book" : "Unavailable");
        button.type = "button";
        button.dataset.bookId = book.id;
        button.disabled = !mine && Boolean(book.borrowedBy);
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

    function overdueTime(dueDate) {
        const minutes = Math.floor((Date.now() - Date.parse(dueDate)) / 60000);
        const days = Math.floor(minutes / 1440);
        const hours = Math.floor((minutes % 1440) / 60);
        return days + "d " + hours + "h " + (minutes % 60) + "m";
    }

    // Lists overdue books, with the oldest due date first.
    function renderOverdue(all) {
        const overdue = all
            .filter(book => getStatus(book) === "overdue")
            .sort((a, b) => Date.parse(a.dueDate) - Date.parse(b.dueDate));

        setText("stat-overdue", overdue.length);

        const body = document.getElementById("overdue-books");
        body.replaceChildren(...overdue.map(book => {
            const row = makeElement("tr");
            row.append(
                makeElement("td", book.title),
                makeElement("td", book.author),
                makeElement("td", book.borrowedBy),
                makeElement("td", new Date(book.dueDate).toLocaleString("en-US",
                    { dateStyle: "medium", timeStyle: "short" })),
                makeElement("td", overdueTime(book.dueDate)),
                makeAdminReturnCell(book)
            );
            return row;
        }));

        if (!overdue.length) {
            const row = makeElement("tr");
            const cell = makeElement("td", "No overdue books.");
            cell.colSpan = 6;
            row.append(cell);
            body.append(row);
        }
    }

    function renderAdmin(body) {
        const all = getBooks();
        const free = all.filter(b => !b.borrowedBy).length;
        setText("stat-total", all.length);
        setText("stat-available", free);
        setText("stat-borrowed", all.length - free);
        renderOverdue(all);

        body.replaceChildren(...all.map(book => {
            const row = makeElement("tr");
            const statusCell = makeElement("td");
            statusCell.append(makeBadge(getStatus(book)));
            row.append(
                makeElement("td", book.title),
                makeElement("td", book.author),
                makeElement("td", book.genre.join(", ")),
                statusCell,
                makeAdminReturnCell(book)
            );
            return row;
        }));
    }

    const grid = document.getElementById("book-grid");
    const table = document.getElementById("admin-books");

    function render() {
        if (grid) renderCatalog(grid);
        if (table) renderAdmin(table);
    }

    async function start() {
        setUpLogout();

        const target = grid || table;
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
        window.addEventListener("storage", render);
    }

    start();
})();
