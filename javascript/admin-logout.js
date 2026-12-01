document.getElementById('logout-button').addEventListener('click', function(e) {
    e.preventDefault();

    localStorage.removeItem('isAdmin');
    window.location.href = 'admin-login.html';

});