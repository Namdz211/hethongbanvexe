require('dotenv').config();
const sql = require('msnodesqlv8');

const connStr = `Driver={SQL Server};Server=${process.env.DB_SERVER || 'localhost'};Database=${process.env.DB_DATABASE || 'BusBookingDB'};UID=${process.env.DB_USER};PWD=${process.env.DB_PASSWORD};`;

sql.query(connStr, "SELECT N'Hà Nội' as Val", (err, rows) => {
    if(err) return console.error(err);
    console.log("With {SQL Server}:", rows);
});

const connStr2 = `Driver={ODBC Driver 17 for SQL Server};Server=${process.env.DB_SERVER || 'localhost'};Database=${process.env.DB_DATABASE || 'BusBookingDB'};UID=${process.env.DB_USER};PWD=${process.env.DB_PASSWORD};`;

sql.query(connStr2, "SELECT N'Hà Nội' as Val", (err, rows) => {
    if(err) return console.error(err);
    console.log("With {ODBC 17}:", rows);
});
