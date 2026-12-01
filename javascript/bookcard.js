
// ======================================================
// STUDENT LIBRARY - BOOK BACKEND AND BOOK CARDS
// ======================================================


// ------------------------------------------------------
// 1. LOCAL STORAGE AND BOOK ARRAYS
// ------------------------------------------------------

// Name used to store books in the browser.
const BOOK_STORAGE_KEY = 'readingRoomBooks';

// Main collection containing every book.
let books = [];

// Separate collections organized by book status.
let availableBooks = [];
let borrowedBooks = [];
let overdueBooks = [];


// ------------------------------------------------------
// 2. SAVE BOOKS
// ------------------------------------------------------

// Save the main book array into localStorage.
function saveBooks() {

    localStorage.setItem(
        BOOK_STORAGE_KEY,
        JSON.stringify(books)
    );

}


// ------------------------------------------------------
// 3. GET SAVED BOOKS
// ------------------------------------------------------

// Retrieve books previously saved in localStorage.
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


// ------------------------------------------------------
// 4. ORGANIZE BOOK ARRAYS
// ------------------------------------------------------

// Divide the main book collection into smaller arrays.
function organizeBooks() {

    // Books without a borrower are available.
    availableBooks = books.filter(book =>
        !book.borrowedBy
    );

    // Books with a borrower are checked out.
    borrowedBooks = books.filter(book =>
        Boolean(book.borrowedBy)
    );

    // Borrowed books past their due date are overdue.
    overdueBooks = books.filter(book =>
        book.borrowedBy &&
        book.dueDate &&
        !Number.isNaN(new Date(book.dueDate).getTime()) &&
        new Date(book.dueDate) < new Date()
    );

}


// ------------------------------------------------------
// 5. INITIALIZE BOOK COLLECTION
// ------------------------------------------------------

// Load saved books or retrieve the original collection
// from books.json if no saved collection exists.
async function initializeBooks() {

    const savedBooks = getSavedBooks();

    if (savedBooks && savedBooks.length > 0) {

        books = savedBooks;

        console.log('Books loaded from localStorage.');

    } else {

        try {

            // This works from both the homepage and pages folder.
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

    // Organize the arrays after loading.
    organizeBooks();

}


// ------------------------------------------------------
// 6. FIND A BOOK
// ------------------------------------------------------

// Find one book by its ID.
function findBook(bookID) {

    return books.find(book =>
        String(book.id) === String(bookID)
    );

}


// ------------------------------------------------------
// 7. ESCAPE BOOK INFORMATION
// ------------------------------------------------------

// Prevent special HTML characters in book information
// from being interpreted as HTML.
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


// ------------------------------------------------------
// 8. CREATE A BOOK CARD
// ------------------------------------------------------

// Receives one book and returns the HTML for its card.
function createBookCard(book) {

    // Determine the book's availability.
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

    // Get book information safely.
    const title = escapeHTML(book.title || 'Untitled Book');
    const author = escapeHTML(book.author || 'Unknown Author');
    const genre = escapeHTML(book.genre || 'Uncategorized');
    const description = escapeHTML(
        book.description || 'No description available.'
    );

    // Your JSON may use either image or imageUrl.
    const image = book.image || book.imageUrl || '';

    // Build an image element when an image is provided.
    // Otherwise, display a simple placeholder.
    const imageHTML = image
        ? `<img class="book-card-image"
                src="${escapeHTML(image)}"
                alt="Cover of ${title}"
                loading="lazy"
                onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
           <div class="book-card-placeholder" style="display:none;">
                ${title}
           </div>`
        : `<div class="book-card-placeholder">${title}</div>`;

    // Create a link to the book details page.
    const detailsLink = `pages/book.html?id=${encodeURIComponent(book.id)}`;

    return `
        <a class="book-card ${statusClass}"
           href="${detailsLink}">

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
    `;

}


// ------------------------------------------------------
// 9. DISPLAY BOOK CARDS
// ------------------------------------------------------

// Takes a container ID and an array of books.
// Creates a card for each book and displays it.
function displayBookCards(containerID, bookArray = books) {

    const container = document.getElementById(containerID);

    // Check whether the requested HTML container exists.
    if (!container) {

        console.warn(`Book container "${containerID}" was not found.`);
        return;

    }

    // Display a message if there are no books.
    if (!bookArray || bookArray.length === 0) {

        container.innerHTML = '<p>No books found.</p>';
        return;

    }

    // Generate the cards and insert them into the page.
    container.innerHTML = bookArray
        .map(book => createBookCard(book))
        .join('');

    console.log(`${bookArray.length} book cards displayed.`);

}


// ------------------------------------------------------
// 10. ADD A BOOK
// ------------------------------------------------------

// Add a new book to the main collection.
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

    // New books begin as available.
    newBook.borrowedBy = null;
    newBook.dueDate = null;

    books.push(newBook);

    saveBooks();
    organizeBooks();

    // Refresh the homepage cards if the container exists.
    displayBookCards('home-grid');

    console.log('Book added successfully.');

}


// ------------------------------------------------------
// 11. BORROW A BOOK
// ------------------------------------------------------

// Mark a book as borrowed and give it a 14-day due date.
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

    book.borrowedBy = userName;
    book.dueDate = dueDate.toISOString();

    saveBooks();
    organizeBooks();

    displayBookCards('home-grid');

    console.log('Book borrowed successfully.');

}


// ------------------------------------------------------
// 12. RETURN A BOOK
// ------------------------------------------------------

// Remove the borrower and make the book available again.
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

    book.borrowedBy = null;
    book.dueDate = null;

    saveBooks();
    organizeBooks();

    displayBookCards('home-grid');

    console.log('Book returned successfully.');

}


// ------------------------------------------------------
// 13. DELETE A BOOK
// ------------------------------------------------------

// Remove a book from the collection.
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


// ------------------------------------------------------
// 14. VALIDATE BOOK ARRAYS
// ------------------------------------------------------

// Check whether all arrays contain valid data.
function validateBookArrays() {

    const arrays = {
        books,
        availableBooks,
        borrowedBooks,
        overdueBooks
    };

    let valid = true;

    console.log('========== ARRAY VALIDATION ==========');

    // Check that all four collections are arrays.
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

    // Check that each book has an ID and title.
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

    // Compare category arrays against the main collection.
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


// ------------------------------------------------------
// 15. DISPLAY BOOK INFORMATION
// ------------------------------------------------------

// Print all book collections in the browser console.
function displayBookInformation() {

    console.log('All Books:', books);

    console.log('Available Books:', availableBooks);

    console.log('Borrowed Books:', borrowedBooks);

    console.log('Overdue Books:', overdueBooks);

}


// ------------------------------------------------------
// 16. START THE APPLICATION
// ------------------------------------------------------

// Wait for the HTML page to load.
// Then load the books, organize arrays, validate them,
// and display cards inside the homepage.
document.addEventListener('DOMContentLoaded', async () => {

    console.log('Student Library JavaScript loaded.');

    await initializeBooks();

    validateBookArrays();

    displayBookInformation();

    // Display all books inside the homepage grid.
    displayBookCards('home-grid');

    console.log('Student Library backend initialized.');

});
