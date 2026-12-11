
const bcrypt = require("bcryptjs");
const express = require("express");
const session = require("express-session");
const path = require("path");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 3000;
const db = require("./mybackend/database/db");

// Middleware
app.use(express.json());

app.use(session({
    secret: process.env.SESSION_SECRET || "development-secret-change-this",
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        secure: false,
        sameSite: "lax",
        maxAge: 1000 * 60 * 60
    }
}));

app.use(express.static(path.join(__dirname, "public")));

// Check whether a student is logged in
function requireAuth(req, res, next) {
    if (!req.session.studentId) {
        return res.redirect("/");
    }

    next();
}

// Registration route
app.post("/api/register", async (req, res) => {
    try {
        // Require users to fill all fields
        const { full_name, email, password } = req.body;

        if (!full_name || !email || !password) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }

        // Check for existing users
        const existingUsers = db.prepare(
            "SELECT * FROM students WHERE email = ?"
        ).get(email);

        if (existingUsers) {
            return res.status(409).json({
                message: "An account with this email already exists"
            });
        }

        // Password hashing
        const passwordHash = await bcrypt.hash(password, 12);

        // Save student in database
        const result = db.prepare(
            "INSERT INTO students (full_name, email, password_hash) VALUES (?, ?, ?)"
        ).run(full_name, email, passwordHash);

        // Send success response
        return res.status(201).json({
            message: "Registration successful"
        });

    } catch (error) {
        console.error("Registration error:", error);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
});

// Login route
app.post("/api/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(401).json({
                message: "Email and password are required"
            });
        }

        // Check for correct email
        const db_compare = db.prepare(
            "SELECT * FROM students WHERE email = ?"
        ).get(email);

        if (!db_compare) {
            return res.status(409).json({
                message: "Invalid email or password"
            });
        }

        // Compare passwords
        const passwordMatch = await bcrypt.compare(
            password,
            db_compare.password_hash
        );

        if (!passwordMatch) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        // Successful login: create a new session
        req.session.regenerate((err) => {
            if (err) {
                console.error("Session error:", err);

                return res.status(500).json({
                    message: "Unable to create login session"
                });
            }

            // Store the logged-in student's ID
            req.session.studentId = db_compare.id;

            req.session.save((saveError) => {
                if (saveError) {
                    console.error("Session save error:", saveError);

                    return res.status(500).json({
                        message: "Unable to save login session"
                    });
                }

                return res.status(200).json({
                    message: "Login successful",
                    full_name: db_compare.full_name
                });
            });
        });

    } catch (error) {
        console.error("Login error:", error);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
});

// Protected dashboard route
app.get("/dashboard", requireAuth, (req, res) => {
    res.sendFile(
        path.join(__dirname, "private", "dashboard.html")
    );
});

// Get information about the logged-in student
app.get("/api/me", requireAuth, (req, res) => {
    const student = db.prepare(
        "SELECT id, full_name, email FROM students WHERE id = ?"
    ).get(req.session.studentId);

    if (!student) {
        return res.status(401).json({
            message: "Please log in again"
        });
    }

    return res.json({
        student: student
    });
});

// Logout route
app.post("/api/logout", (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            return res.status(500).json({
                message: "Unable to log out"
            });
        }

        res.clearCookie("connect.sid");

        return res.json({
            message: "Logged out successfully"
        });
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});
