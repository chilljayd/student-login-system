const Database = require("better-sqlite3")
const path = require("path")
// Connect to database
const db = new Database (
    path.join(__dirname, "students.db")
);

// Create student table 
db.exec(`CREATE TABLE IF NOT EXISTS students (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name    TEXT NOT NULL,
    email    TEXT NOT NULL UNIQUE,
    password_hash    TEXT NOT NULL,
    created_at    DATETIME DEFAULT CURRENT_TIMESTAMP

)`);

console.log("Database connected succesfully! ");
module.exports = db;


















