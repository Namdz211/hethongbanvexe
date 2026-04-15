require('dotenv').config();
const sql = require('msnodesqlv8');

// Build the connection string using the environment variables
const dbServer = process.env.DB_SERVER || 'localhost';
const dbName = process.env.DB_DATABASE || 'BusBookingDB';
const dbUser = process.env.DB_USER;
const dbPassword = process.env.DB_PASSWORD;

// README dùng SQL Auth (sa/...); nếu không set DB_USER thì dùng Windows Auth
const authSegment =
    dbUser && dbPassword != null && String(dbPassword).length > 0
        ? `UID=${dbUser};PWD=${dbPassword};`
        : 'Trusted_Connection=yes;';

const connectionString = `Driver={ODBC Driver 17 for SQL Server};Server=${dbServer};Database=${dbName};${authSegment}`;

console.log(`Connecting to SQL Server: ${dbServer} / ${dbName} (${dbUser ? 'SQL login' : 'Windows auth'})`);

// Wrapper giả lập giao diện mssql Pool để tương thích hoàn toàn với server.js hiện tại
const poolPromise = Promise.resolve({
    request: () => ({
        query: (queryStr) => new Promise((resolve, reject) => {
            sql.query(connectionString, queryStr, (err, rows) => {
                if (err) {
                    console.error('SQL Query Error: ', err);
                    reject(err);
                }
                else resolve({ recordset: rows });
            });
        })
    })
});

module.exports = {
  sql, poolPromise
};
