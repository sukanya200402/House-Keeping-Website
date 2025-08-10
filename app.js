require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const path = require('path');
const User = require('./models/User');

const app = express();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(express.static(path.join(__dirname, 'public')));

// MongoDB Connection
const uri = process.env.MONGO_URI;
if (!uri) {
    console.error('MongoDB URI not defined. Check your .env file.');
    process.exit(1);
}

mongoose
    .connect(uri)
    .then(() => console.log('Connected to MongoDB'))
    .catch(err => {
        console.error('Error connecting to MongoDB:', err);
        process.exit(1);
    });

// Routes
app.get('/', (req, res) => {
    res.send(`
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Welcome | HouseKeeping Service</title>
<style>
    /* Reset */
    *, *::before, *::after {
        box-sizing: border-box;
    }
    html, body {
        margin: 0;
        height: 100%;
        font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
    }
    body {
        /* Full screen background image */
        background-image: url("https://c8.alamy.com/comp/2A1RY3B/house-keeping-services-2A1RY3B.jpg");
        background-size: cover;
        background-position: center center;
        background-repeat: no-repeat;
        /* Overlay with a subtle dark tint */
        position: relative;
        color: #fff;
        text-align: center;
        display: flex;
        flex-direction: column;
        justify-content: center;
        height: 100vh;
        padding: 20px;
    }
    /* Dark overlay to improve legibility */
    body::before {
        content: "";
        position: absolute;
        top: 0; left: 0; right: 0; bottom: 0;
        background: rgba(0, 0, 0, 0.45);
        z-index: 0;
    }
    main {
        position: relative;
        z-index: 1;
        max-width: 700px;
        margin: 0 auto;
    }
    h1 {
        font-size: 3rem;
        margin-bottom: 30px;
        text-shadow: 2px 2px 8px rgba(0,0,0,0.7);
    }
    nav a {
        margin: 0 15px;
        padding: 12px 28px;
        background-color: rgba(0, 136, 209, 0.85);
        color: white;
        text-decoration: none;
        border-radius: 30px;
        box-shadow: 0 4px 14px rgba(2, 136, 209, 0.4);
        transition: background-color 0.3s ease, box-shadow 0.3s ease;
        font-weight: 600;
        display: inline-block;
    }
    nav a:hover, nav a:focus {
        background-color: #03a9f4;
        box-shadow: 0 6px 20px rgba(3, 169, 244, 0.6);
        outline: none;
    }
    footer {
        position: relative;
        z-index: 1;
        margin-top: auto;
        padding: 15px 10px;
        font-size: 0.9rem;
        color: white;
        text-shadow: 1px 1px 4px rgba(0,0,0,0.7);
    }
    @media (max-width: 480px) {
        h1 {
            font-size: 2rem;
        }
        nav a {
            margin: 0 8px;
            padding: 10px 18px;
            font-size: 1rem;
        }
    }
</style>
</head>
<body>
    <main>
        <h1>Welcome to HouseKeeping Service</h1>
        <nav>
            <a href="/register.html">Register</a>
            <a href="/login.html">Login</a>
        </nav>
    </main>
    <footer>
        &copy; 2025 HouseKeeping. All rights reserved.
    </footer>
</body>
</html>
    `);
});

// User Registration
app.post('/register', async (req, res) => {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
        return res.status(400).send('<h1>All fields are required.</h1>');
    }

    try {
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).send('<h1>Email already registered.</h1>');
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const newUser = new User({ username, email, password: hashedPassword });
        await newUser.save();

        res.send('<h1>Registration Successful</h1><a href="/login.html">Login</a>');
    } catch (err) {
        console.error('Error during registration:', err);
        res.status(500).send('<h1>Internal Server Error</h1>');
    }
});

// User & Admin Login
app.post('/login', async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).send('<h1>All fields are required.</h1>');
    }

    try {
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(400).send('<h1>Invalid email or password.</h1>');
        }

        const passwordMatch = await bcrypt.compare(password, user.password);
        if (!passwordMatch) {
            return res.status(400).send('<h1>Invalid email or password.</h1>');
        }

        if (user.role === 'admin') {
            res.send(`<h1>Welcome, Admin!</h1><a href="/admin">View Users</a>`);
        } else {
            res.send(`<h1>Welcome, ${user.username}!</h1><a href="/login.html">Logout</a>`);
        }
    } catch (err) {
        console.error('Error during login:', err);
        res.status(500).send('<h1>Internal Server Error</h1>');
    }
});

// Admin Dashboard - View All Users
app.get('/admin', async (req, res) => {
    try {
        const users = await User.find({}, '-password'); // Exclude passwords
        const userCount = await User.countDocuments();

        let userTable = '<h1>All Users</h1><table border="1" cellspacing="0" cellpadding="8"><tr><th>Username</th><th>Email</th><th>Role</th></tr>';
        users.forEach(user => {
            userTable += `<tr><td>${user.username}</td><td>${user.email}</td><td>${user.role || 'user'}</td></tr>`;
        });
        userTable += '</table>';

        res.send(`<h1>Admin Dashboard</h1><h2>Total Users: ${userCount}</h2>${userTable}`);
    } catch (err) {
        console.error('Error fetching users:', err);
        res.status(500).send('<h1>Internal Server Error</h1>');
    }
});

// Start the server
const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});
