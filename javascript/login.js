console.log("Hello Login!");

if (localStorage.getItem('isLoggedIn') === 'true') {
    window.location.href = 'dashboard.html';
}

document.getElementById('login-button').addEventListener('click', function(e) {
    e.preventDefault();

    console.log("Hello button!");

    const user = document.getElementById('username').value;
    const pass = document.getElementById('password').value;
    const users = JSON.parse(localStorage.getItem('users')) || {};
    const message = document.getElementById('message');

    if (!user || !pass) {
        message.textContent = 'Please enter both a username and password.';
        return;
    }

    if (user in users && users[user] === pass) {
        localStorage.setItem('isLoggedIn', 'true');
        localStorage.setItem('currentUser', user);
        window.location.href = 'dashboard.html';
    } else if (user in users) {
        message.textContent = 'Incorrect password!';
    } else {
        users[user] = pass;
        localStorage.setItem('users', JSON.stringify(users));
        localStorage.setItem('isLoggedIn', 'true');
        localStorage.setItem('currentUser', user);
        window.location.href = 'dashboard.html';
    }
});