const BOOK_STORAGE_KEY = 'studentLibraryBooks';

// Main collection containing every book.
let books = [];

// Separate collections organized by book status.
let availableBooks = [];
let borrowedBooks = [];
let overdueBooks = [];



function saveBooks() {

    localStorage.setItem(
        BOOK_STORAGE_KEY,
        JSON.stringify(books)
    );

}



function getSavedBooks() {

    const savedBooks = localStorage.getItem(BOOK_STORAGE_KEY);

    if (savedBooks) {

        try {

            const parsedBooks = JSON.parse(savedBooks);

            // Make sure the saved data is an array.
            return Array.isArray(parsedBooks) ? parsedBooks : null;

        } catch (error) {

            console.error('Could not read saved books:', error);

        }

    }

    return null;

}



function organizeBooks() {

    availableBooks = books.filter(book =>
        !book.borrowedBy
    );

    borrowedBooks = books.filter(book =>
        Boolean(book.borrowedBy)
    );

    overdueBooks = books.filter(book =>
        book.borrowedBy &&
        book.dueDate &&
        !Number.isNaN(new Date(book.dueDate).getTime()) &&
        new Date(book.dueDate) < new Date()
    );

}



async function initializeBooks() {

    const savedBooks = getSavedBooks();

    if (savedBooks && savedBooks.length > 0) {

        books = savedBooks;

        console.log('Books loaded from localStorage.');

    } else {

        try {

            const jsonPath = window.location.pathname.includes('/pages/')
                ? '../books.json'
                : 'books.json';

            const response = await fetch(jsonPath);

            if (!response.ok) {
                throw new Error('Could not load books.json');
            }

            books = await response.json();

            if (!Array.isArray(books)) {
                throw new Error('books.json must contain an array of books.');
            }

            saveBooks();

            console.log('Books initialized from books.json.');

        } catch (error) {

            console.error('Error initializing books:', error);

            books = [];

        }

    }


    organizeBooks();

}



function findBook(bookID) {

    return books.find(book =>
        String(book.id) === String(bookID)
    );

}



function escapeHTML(value) {

    return String(value ?? '').replace(/[&<>"']/g, character => {

        const replacements = {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;'
        };

        return replacements[character];

    });

}



function createBookCard(book) {

    let status = 'Available';
    let statusClass = 'available';

    if (book.borrowedBy) {

        if (
            book.dueDate &&
            !Number.isNaN(new Date(book.dueDate).getTime()) &&
            new Date(book.dueDate) < new Date()
        ) {

            status = 'Overdue';
            statusClass = 'overdue';

        } else {

            status = 'Borrowed';
            statusClass = 'borrowed';

        }

    }

    const title = escapeHTML(book.title || 'Untitled Book');
    const author = escapeHTML(book.author || 'Unknown Author');
    const genre = escapeHTML(
        [].concat(book.genre || 'Uncategorized').join(', ')
    );
    const description = escapeHTML(
        book.description || 'No description available.'
    );

 
    const image = book.image || book.imageUrl || '';

    // Pages inside the pages folder need different paths.
    const inPages = window.location.pathname.includes('/pages/');
    const imagePath = (inPages ? '../' : '') + image;


    const imageHTML = image
        ? `<img class="book-card-image"
                src="${escapeHTML(imagePath)}"
                alt="Cover of ${title}"
                loading="lazy"
                onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
           <div class="book-card-placeholder" style="display:none;">
                ${title}
           </div>`
        : `<div class="book-card-placeholder">${title}</div>`;


    const detailsLink =
        `${inPages ? '' : 'pages/'}book.html?id=${encodeURIComponent(book.id)}`;

    return `
        <article class="book-card ${statusClass}"
                 data-book-id="${escapeHTML(book.id)}">

          <a class="book-card-link" href="${detailsLink}">

            <div class="book-card-cover">
                ${imageHTML}
            </div>

            <div class="book-card-content">

                <h3>${title}</h3>

                <p class="book-card-author">
                    By ${author}
                </p>

                <p class="book-card-genre">
                    ${genre}
                </p>

                <p class="book-card-description">
                    ${description}
                </p>

                <span class="book-status ${statusClass}">
                    ${status}
                </span>

            </div>

          </a>

        </article>
    `;

}



function displayBookCards(containerID, bookArray = books) {

    const container = document.getElementById(containerID);

    if (!container) {

        console.warn(`Book container "${containerID}" was not found.`);
        return;

    }

    if (!bookArray || bookArray.length === 0) {

        container.innerHTML = '<p>No books found.</p>';
        return;

    }

    container.innerHTML = bookArray
        .map(book => createBookCard(book))
        .join('');

    console.log(`${bookArray.length} book cards displayed.`);

}



function addBook(newBook) {

    if (
        !newBook.id ||
        !newBook.title
    ) {

        console.error('A book must have an ID and title.');
        return;

    }

    if (findBook(newBook.id)) {

        console.error('A book with this ID already exists.');
        return;

    }

    newBook.borrowedBy = null;
    newBook.dueDate = null;

    books.push(newBook);

    saveBooks();
    organizeBooks();

    displayBookCards('home-grid');

    console.log('Book added successfully.');

}



function borrowBook(bookID, userName) {

    const book = findBook(bookID);

    if (!book) {

        console.error('Book not found.');
        return;

    }

    if (book.borrowedBy) {

        console.error('This book is already borrowed.');
        return;

    }

    const dueDate = new Date();

    dueDate.setDate(dueDate.getDate() + 14);

    book.available = false;
    book.borrowedBy = userName;
    book.dueDate = dueDate.toISOString();

    saveBooks();
    organizeBooks();

    displayBookCards('home-grid');

    console.log('Book borrowed successfully.');

}



function returnBook(bookID) {

    const book = findBook(bookID);

    if (!book) {

        console.error('Book not found.');
        return;

    }

    if (!book.borrowedBy) {

        console.error('This book is not borrowed.');
        return;

    }

    book.available = true;
    book.borrowedBy = null;
    book.dueDate = null;

    saveBooks();
    organizeBooks();

    displayBookCards('home-grid');

    console.log('Book returned successfully.');

}



function deleteBook(bookID) {

    if (!findBook(bookID)) {

        console.error('Book not found.');
        return;

    }

    books = books.filter(book =>
        String(book.id) !== String(bookID)
    );

    saveBooks();
    organizeBooks();

    displayBookCards('home-grid');

    console.log('Book deleted successfully.');

}



function validateBookArrays() {

    const arrays = {
        books,
        availableBooks,
        borrowedBooks,
        overdueBooks
    };

    let valid = true;

    console.log('========== ARRAY VALIDATION ==========');

    for (const [name, array] of Object.entries(arrays)) {

        if (!Array.isArray(array)) {

            console.error(`${name} is not an array.`);
            valid = false;

        } else {

            console.log(`${name}: ${array.length} books`);

        }

    }

    if (!valid) {
        return false;
    }

    const invalidBooks = books.filter(book =>
        !book ||
        book.id === undefined ||
        book.id === null ||
        !book.title
    );

    if (invalidBooks.length > 0) {

        console.error('Books missing an ID or title:', invalidBooks);
        valid = false;

    }

    const expectedAvailable = books.filter(book => !book.borrowedBy);

    const expectedBorrowed = books.filter(book => Boolean(book.borrowedBy));

    const expectedOverdue = books.filter(book =>
        book.borrowedBy &&
        book.dueDate &&
        !Number.isNaN(new Date(book.dueDate).getTime()) &&
        new Date(book.dueDate) < new Date()
    );

    if (
        availableBooks.length !== expectedAvailable.length ||
        borrowedBooks.length !== expectedBorrowed.length ||
        overdueBooks.length !== expectedOverdue.length
    ) {

        console.error('Book category arrays do not match.');
        valid = false;

    }

    if (valid) {

        console.log('SUCCESS: All book arrays initialized correctly.');

    } else {

        console.error('ERROR: Book array validation failed.');

    }

    console.log('======================================');

    return valid;

}



function displayBookInformation() {

    console.log('All Books:', books);

    console.log('Available Books:', availableBooks);

    console.log('Borrowed Books:', borrowedBooks);

    console.log('Overdue Books:', overdueBooks);

}



// function getBooksOwnedByUser(user) {
//     return books.filter(book => book.borrowedBy === user);
// }



document.addEventListener('DOMContentLoaded', async () => {

    console.log('Student Library JavaScript loaded.');

    await initializeBooks();

    validateBookArrays();

    displayBookInformation();

    displayBookCards('home-grid');

    // Tell bookdetails.js that the books are ready.
    document.dispatchEvent(new Event('books-ready'));

    console.log('Student Library backend initialized.');

});