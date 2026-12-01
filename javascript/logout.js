document.getElementById('logout-button').addEventListener('click', function(e) {
    e.preventDefault();

    localStorage.removeItem('isLoggedIn');
    localStorage.removeItem('currentUser');
    window.location.href = 'login.html';

});