require('dotenv').config();
const { poolPromise } = require('./db');

async function check() {
    const pool = await poolPromise;
    const res = await pool.request().query("SELECT COLUMN_NAME, DATA_TYPE FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Buses'");
    console.log(JSON.stringify(res.recordset, null, 2));
    process.exit(0);
}
check();
