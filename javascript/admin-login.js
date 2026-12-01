if (localStorage.getItem('isAdmin') === 'true') {
    window.location.href = 'admin-dashboard.html';
}

document.getElementById('login-button').addEventListener('click', function(e) {
    e.preventDefault();

    const user = document.getElementById('admin-username').value;
    const pass = document.getElementById('admin-password').value;
    const users = JSON.parse(localStorage.getItem('users')) || {};
    const message = document.getElementById('message');

    if (!user || !pass) {
        message.textContent = 'Please enter both a username and password.';
        return;
    }

    if (user === 'admin' && pass === '1234') {
        localStorage.setItem('isAdmin', 'true');
        window.location.href = 'admin-login.html';
    } else {
        message.textContent = 'Incorrect password!';
    }
});