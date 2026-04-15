require('dotenv').config();
const { poolPromise } = require('../db');

async function test() {
    try {
        const pool = await poolPromise;
        const result = await pool.request().query(
            "SELECT TOP 1 UserID, Phone, IsActive, LEFT(PasswordHash,10) as HashStart FROM Users WHERE Phone='0901234567'"
        );
        if (result.recordset && result.recordset.length > 0) {
            console.log('User found:', JSON.stringify(result.recordset[0]));
        } else {
            console.log('User not found with phone 0901234567');
        }

        // Test bcrypt
        const bcrypt = require('bcryptjs');
        const hash = await bcrypt.hash('hash123', 10);
        console.log('Test hash:', hash.substring(0, 10));
        const match = await bcrypt.compare('hash123', hash);
        console.log('bcrypt compare works:', match);
    } catch (e) {
        console.error('Error:', e.message || e);
    }
}
test();
