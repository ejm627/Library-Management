(function () {
    'use strict';

   
    const inPages = window.location.pathname.includes('/pages/');
    const root = inPages ? '../' : '';
    const pagesPath = inPages ? '' : 'pages/';

    let timerID = null;


    function getUser() {
        return localStorage.getItem('isLoggedIn') === 'true'
            ? localStorage.getItem('currentUser')
            : null;
    }

    function goToLogin(bookID) {
      
        const next = 'book.html?id=' + bookID;
        window.location.href =
            pagesPath + 'login.html?next=' + encodeURIComponent(next);
    }

    function logOut() {
        localStorage.removeItem('isLoggedIn');
        localStorage.removeItem('currentUser');
    }

    // The dashboard already has a Logout button. Other pages get one
    // added to the navigation bar while a user is logged in.
    function setUpLogout() {
        const nav = document.querySelector('.site-nav');
        let button = document.getElementById('logout-button');

        if (button && !button.dataset.added) {
            button.onclick = () => {
                logOut();
                window.location.href = pagesPath + 'login.html';
            };
            return;
        }

        if (button) button.remove();
        if (!nav || !getUser()) return;

        button = makeElement('button', 'Log out (' + getUser() + ')');
        button.id = 'logout-button';
        button.type = 'button';
        button.dataset.added = 'true';
        button.addEventListener('click', () => {
            logOut();
            refresh();
        });
        nav.append(button);
    }

    function reloadBooks() {
        books = getSavedBooks() || books;
        organizeBooks();
    }

    function handleBorrow(bookID) {
        const user = getUser();
        if (!user) return goToLogin(bookID);

        reloadBooks();
        borrowBook(bookID, user); 
        refresh();
    }

    function handleReturn(bookID) {
        const user = getUser();
        if (!user) return goToLogin(bookID);

        reloadBooks();
        const book = findBook(bookID);

    
        if (book && book.borrowedBy === user) {
            returnBook(bookID);  
        }
        refresh();
    }



    function isOverdue(book) {
        return Boolean(book.dueDate) && Date.now() > Date.parse(book.dueDate);
    }

    function getStatus(book) {
        if (!book.borrowedBy) return 'available';
        return isOverdue(book) ? 'overdue' : 'borrowed';
    }

    function timeText(dueDate) {
        const difference = Date.parse(dueDate) - Date.now();
        const seconds = Math.floor(Math.abs(difference) / 1000);

        const days = Math.floor(seconds / 86400);
        const hours = Math.floor((seconds % 86400) / 3600);
        const minutes = Math.floor((seconds % 3600) / 60);

        return `${days}d ${hours}h ${minutes}m ${seconds % 60}s ` +
            (difference >= 0 ? 'left' : 'overdue');
    }

    function updateTimers() {
        let statusChanged = false;

        document.querySelectorAll('.countdown').forEach(element => {
            element.textContent = timeText(element.dataset.due);

            const nowOverdue = Date.now() > Date.parse(element.dataset.due);
            if (nowOverdue !== (element.dataset.overdue === 'true')) {
                statusChanged = true;
            }
        });

        if (statusChanged) refresh();
    }

    function startOrStopTimer() {
        clearInterval(timerID);
        timerID = null;

        if (document.querySelector('.countdown')) {
            timerID = setInterval(updateTimers, 1000);
        }
    }

    function makeElement(tag, text, className) {
        const element = document.createElement(tag);
        if (text) element.textContent = text;
        if (className) element.className = className;
        return element;
    }

    function makeBadge(status) {
        const label = status.charAt(0).toUpperCase() + status.slice(1);
        return makeElement('span', label, 'book-status ' + status);
    }

    function makeDueInfo(book) {
        const box = makeElement('div', '', 'due-info');
        const date = new Date(book.dueDate).toLocaleString('en-US', {
            dateStyle: 'long',
            timeStyle: 'short'
        });

        const countdown = makeElement('p', timeText(book.dueDate), 'countdown');
        countdown.dataset.due = book.dueDate;
        countdown.dataset.overdue = String(isOverdue(book));

        box.append(makeElement('p', 'Due: ' + date), countdown);
        return box;
    }

    function makeActionButton(book) {
        const user = getUser();
        const mine = Boolean(user) && book.borrowedBy === user;
        const taken = Boolean(book.borrowedBy) && !mine;

        const button = makeElement('button',
            mine ? 'Return Book' : taken ? 'Unavailable' : 'Borrow Book',
            'button book-action');

        button.type = 'button';
        button.disabled = taken;
        button.addEventListener('click', () => {
            if (mine) handleReturn(book.id);
            else handleBorrow(book.id);
        });

        return button;
    }

    function makeCover(book) {
        const cover = makeElement('div', '', 'detail-cover');
        const image = makeElement('img');

        image.alt = 'Cover of ' + book.title;
        image.addEventListener('error', () => {
            cover.replaceChildren(makeElement('span', book.title));
        });
        image.src = root + (book.image || book.imageUrl || '');

        cover.append(image);
        return cover;
    }

    function renderDetails(container) {
        const id = new URLSearchParams(window.location.search).get('id');
        const book = findBook(id);

        if (!book) {
            container.replaceChildren(makeElement('p',
                books.length
                    ? 'Book not found. Choose a book from the home page.'
                    : 'Could not load books. Run the site with a local server.',
                'notice'));
            return;
        }

        document.title = book.title + ' | Student Library';

        const user = getUser();
        const mine = Boolean(user) && book.borrowedBy === user;
        const genre = [].concat(book.genre || 'Uncategorized').join(', ');

        const card = makeElement('article', '', 'detail-card');
        const content = makeElement('div', '', 'detail-content');

        content.append(
            makeElement('h2', book.title),
            makeElement('p', 'By ' + (book.author || 'Unknown Author'), 'muted'),
            makeElement('p', 'Genre: ' + genre),
            makeElement('p', book.description || 'No description available.'),
            makeBadge(getStatus(book))
        );

        if (mine && book.dueDate) content.append(makeDueInfo(book));

        content.append(makeActionButton(book));
        card.append(makeCover(book), content);
        container.replaceChildren(card);
    }

    function renderBorrowed(list) {
        const user = getUser();
        const section = document.getElementById('borrowed-section');
        const mine = user
            ? books.filter(book => book.borrowedBy === user)
            : [];

        if (section) section.hidden = !user;

        const stats = {
            'stat-borrowed': mine.length,
            'stat-overdue': mine.filter(isOverdue).length
        };
        Object.entries(stats).forEach(([id, value]) => {
            const element = document.getElementById(id);
            if (element) element.textContent = value;
        });

        list.replaceChildren(...mine.map(book => {
            const item = makeElement('article', '', 'borrowed-item');
            const info = makeElement('div');
            const heading = makeElement('h3');
            const link = makeElement('a', book.title);

            link.href = pagesPath + 'book.html?id=' + encodeURIComponent(book.id);
            heading.append(link);

            info.append(heading, makeElement('p', book.author, 'muted'),
                makeBadge(getStatus(book)));
            if (book.dueDate) info.append(makeDueInfo(book));

            item.append(info, makeActionButton(book));
            return item;
        }));

        if (!mine.length) {
            list.append(makeElement('p', 'You have no borrowed books.', 'notice'));
        }
    }

    // ---------- Search and sort ----------

    // Ignore capital letters and accents, so "bronte" finds "Brontë".
    function simplify(text) {
        return String(text || '')
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .trim();
    }

    // "Jane Austen" becomes "Austen". Keeps names like "Le Guin" together.
    function lastName(author) {
        const words = String(author || '').trim().split(/\s+/);
        const prefixes = ['le', 'du', 'de', 'van', 'von'];
        const twoWords = words.length > 1 &&
            prefixes.includes(words[words.length - 2].toLowerCase());

        return words.slice(twoWords ? -2 : -1).join(' ');
    }

    function matchesSearch(book, query) {
        const fields = [book.title, book.author, ...[].concat(book.genre || [])];
        return fields.some(field => simplify(field).includes(query));
    }

    // Returns a new list, so the saved books keep their original order.
    function getVisibleBooks() {
        const search = document.getElementById('book-search');
        const sort = document.getElementById('book-sort');
        const query = simplify(search ? search.value : '');
        const order = sort ? sort.value : 'default';

        const results = books.filter(book => matchesSearch(book, query));
        const byTitle = (a, b) => a.title.localeCompare(b.title);

        if (order === 'title') {
            results.sort(byTitle);
        } else if (order === 'author') {
            results.sort((a, b) =>
                lastName(a.author).localeCompare(lastName(b.author)) ||
                String(a.author).localeCompare(String(b.author)) ||
                byTitle(a, b));
        }

        return results;
    }

    function setUpSearchAndSort() {
        const search = document.getElementById('book-search');
        const sort = document.getElementById('book-sort');
        const update = () => renderCards('home-grid');

        // "input" runs on every keystroke.
        if (search) search.addEventListener('input', update);
        if (sort) sort.addEventListener('change', update);
    }


    // ---------- Book cards ----------

    // Book cards on the home page, each with a button.
    function renderCards(containerID) {
        const container = document.getElementById(containerID);
        if (!container) return;

        const results = getVisibleBooks();
        displayBookCards(containerID, results);

        const count = document.getElementById('result-count');
        if (count) {
            count.textContent =
                `Showing ${results.length} of ${books.length} books`;
        }

        container.querySelectorAll('.book-card').forEach(card => {
            const book = findBook(card.dataset.bookId);
            if (book) card.append(makeActionButton(book));
        });
    }

    function refresh() {
        // The dashboard is only for logged-in users.
        if (window.location.pathname.endsWith('/dashboard.html') &&
            !window.location.pathname.endsWith('/admin-dashboard.html') &&
            !getUser()) {
            window.location.href = 'login.html';
            return;
        }

        const details = document.getElementById('book-details');
        const list = document.getElementById('borrowed-list');

        setUpLogout();
        if (details) renderDetails(details);
        if (list) renderBorrowed(list);
        renderCards('home-grid');
        renderCards('book-container');
        startOrStopTimer();
    }


    setUpSearchAndSort();

    document.addEventListener('books-ready', refresh);


    window.addEventListener('storage', () => {
        reloadBooks();
        refresh();
    });

    window.addEventListener('pageshow', event => {
        if (event.persisted) {
            reloadBooks();
            refresh();
        }
    });
})();