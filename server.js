
const bcrypt = require("bcryptjs");
const express = require("express");
const session = require("express-session");
const pgSession = require("connect-pg-simple")(session);
const path = require("path");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 3000;

// Connect to Neon PostgreSQL
const pool = require("./mybackend/database/neon");

// Trust the hosting platform's HTTPS proxy
app.set("trust proxy", 1);

// Middleware
app.use(express.json());

// Session configuration
app.use(session({
    store: new pgSession({
        pool: pool,
        tableName: "session",
        createTableIfMissing: true
    }),

    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,

    cookie: {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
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
        const { full_name, email, password } = req.body;

        if (!full_name || !email || !password) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailPattern.test(email)) {
            return res.status(400).json({
                message: "Please enter a valid email address"
            });
        }

        // Check for existing users
        const existingUsers = await pool.query(
            "SELECT id FROM students WHERE email = $1",
            [email]
        );

        if (existingUsers.rows.length > 0) {
            return res.status(409).json({
                message: "An account with this email already exists"
            });
        }

        // Hash password
        const passwordHash = await bcrypt.hash(password, 12);

        // Save student in Neon
        await pool.query(
            `INSERT INTO students (full_name, email, password_hash)
             VALUES ($1, $2, $3)`,
            [full_name, email, passwordHash]
        );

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
            return res.status(400).json({
                message: "Email and password are required"
            });
        }

        // Find student by email
        const result = await pool.query(
            "SELECT * FROM students WHERE email = $1",
            [email]
        );

        const db_compare = result.rows[0];

        if (!db_compare) {
            return res.status(401).json({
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

        // Create a new session
        req.session.regenerate((err) => {
            if (err) {
                console.error("Session error:", err);

                return res.status(500).json({
                    message: "Unable to create login session"
                });
            }

            // Store the student's ID in the session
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
app.get("/api/me", requireAuth, async (req, res) => {
    try {
        const result = await pool.query(
            "SELECT id, full_name, email FROM students WHERE id = $1",
            [req.session.studentId]
        );

        const student = result.rows[0];

        if (!student) {
            return res.status(401).json({
                message: "Please log in again"
            });
        }

        return res.json({
            student: student
        });

    } catch (error) {
        console.error("Student lookup error:", error);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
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
