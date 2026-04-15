require('dotenv').config();
const sql = require('msnodesqlv8');

const connStr = `Driver={SQL Server};Server=localhost;Database=BusBookingDB;Trusted_Connection=yes;`;
sql.query(connStr, "SELECT N'Hà Nội' as Val", (err, rows) => {
    if(err) return console.error(err);
    console.log("With {SQL Server}:", rows);
});

const connStr2 = `Driver={ODBC Driver 17 for SQL Server};Server=localhost;Database=BusBookingDB;Trusted_Connection=yes;`;
sql.query(connStr2, "SELECT N'Hà Nội' as Val", (err, rows) => {
    if(err) return console.error("ODBC17 Err:", err.message);
    console.log("With {ODBC 17}:", rows);
});
