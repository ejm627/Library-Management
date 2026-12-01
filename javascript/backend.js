

const BOOK_STORAGE_KEY = 'readingRoomBooks';


let books = [];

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
            return JSON.parse(savedBooks);

        } catch (error) {

            console.error('Could not read saved books:', error);
            return null;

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

            const response = await fetch('../books.json');

            if (!response.ok) {
                throw new Error('Could not load books.json');
            }

            books = await response.json();

            saveBooks();

            console.log('Books initialized successfully.');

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



function addBook(newBook) {

    if (!newBook.id) {

        console.error('A book must have an ID.');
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

    console.log('Book added successfully..');

}



function deleteBook(bookID) {

    const bookExists = findBook(bookID);

    if (!bookExists) {

        console.error('Book not found.');
        return;

    }

    books = books.filter(book =>
        String(book.id) !== String(bookID)
    );

    saveBooks();
    organizeBooks();

    console.log('Book deleted successfully.');

}


function displayBookInformation() {

    console.log('All Books:', books);

    console.log('Available Books:', availableBooks);

    console.log('Borrowed Books:', borrowedBooks);

    console.log('Overdue Books:', overdueBooks);

}


document.addEventListener('DOMContentLoaded', async () => {

    await initializeBooks();

    displayBookInformation();

    console.log('Student library backend.');

});
