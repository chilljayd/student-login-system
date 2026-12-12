
const pool = require("./mybackend/database/neon");

async function testConnection() {
    try {
        const result = await pool.query("SELECT NOW()");

        console.log("Connected to Neon successfully!");
        console.log("Database time:", result.rows[0].now);

    } catch (error) {
        console.error("Neon connection failed:", error.message);

    } finally {
        await pool.end();
    }
}

testConnection();
