require('dotenv').config();
const sql = require('msnodesqlv8');

const dbServer = process.env.DB_SERVER || 'localhost';
const dbName = process.env.DB_DATABASE || 'BusBookingDB';
const connectionString = `Driver={SQL Server};Server=${dbServer};Database=${dbName};Trusted_Connection=yes;`;

console.log(`Connecting to SQL Server Native: ${dbServer}`);

// Wrapper giả lập giao diện mssql Pool để tương thích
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
  sql, poolPromise, connectionString
};
