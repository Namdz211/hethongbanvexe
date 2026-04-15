require('dotenv').config();
const { poolPromise } = require('../db');
const bcrypt = require('bcryptjs');

async function test() {
    try {
        const pool = await poolPromise;

        // Test tất cả các user demo
        const phones = ['0901234567', '19006067', '0911222333', '0999999999'];
        
        for (const phone of phones) {
            const result = await pool.request().query(
                `SELECT UserID, FullName, Phone, Role, IsActive, PasswordHash FROM Users WHERE Phone='${phone}'`
            );
            if (result.recordset && result.recordset.length > 0) {
                const u = result.recordset[0];
                const testPwd = 'hash123';
                let isMatch = false;
                if (u.PasswordHash && u.PasswordHash.startsWith('$2')) {
                    isMatch = await bcrypt.compare(testPwd, u.PasswordHash);
                } else {
                    isMatch = (testPwd === u.PasswordHash);
                }
                console.log(`Phone: ${u.Phone} | Role: ${u.Role} | Active: ${u.IsActive} | hashType: ${u.PasswordHash ? u.PasswordHash.substring(0,4) : 'NULL'} | pwd 'hash123' match: ${isMatch}`);
            } else {
                console.log(`Phone: ${phone} => NOT FOUND`);
            }
        }
    } catch (e) {
        console.error('Error:', e.message || e);
    }
}
test();
