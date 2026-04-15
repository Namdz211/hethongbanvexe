const { poolPromise } = require('../config/db');

// Báo cáo tổng hợp
const getReports = async (req, res) => {
    try {
        const pool = await poolPromise;
        const revQuery = await pool.request().query("SELECT SUM(TotalPrice) AS Revenue FROM Bookings WHERE PaymentStatus='Completed'");
        const tripQuery = await pool.request().query("SELECT COUNT(*) AS TripCount FROM Trips");
        const userQuery = await pool.request().query("SELECT COUNT(*) AS UserCount FROM Users");
        
        res.json({
            TotalRevenue: revQuery.recordset[0].Revenue || 0,
            TotalTrips: tripQuery.recordset[0].TripCount || 0,
            TotalUsers: userQuery.recordset[0].UserCount || 0
        });
    } catch (err) {
        res.status(500).json({ message: 'Lỗi server', err });
    }
};

const getRevenueReport = async (req, res) => {
    try {
        const pool = await poolPromise;
        const result = await pool.request().query(`
            SELECT CAST(CreatedAt AS DATE) as Date, SUM(TotalPrice) as DailyRevenue
            FROM Bookings
            WHERE PaymentStatus='Completed'
            GROUP BY CAST(CreatedAt AS DATE)
            ORDER BY Date DESC
        `);
        res.json(result.recordset);
    } catch (err) {
        res.status(500).json({ message: 'Lỗi server' });
    }
};

const getTripsReport = async (req, res) => {
    try {
        const pool = await poolPromise;
        const result = await pool.request().query(`
            SELECT t.Status, COUNT(t.TripID) as Count
            FROM Trips t
            GROUP BY t.Status
        `);
        res.json(result.recordset);
    } catch (err) {
        res.status(500).json({ message: 'Lỗi server' });
    }
};

const getUsersReport = async (req, res) => {
    try {
        const pool = await poolPromise;
        const result = await pool.request().query(`
            SELECT Role, COUNT(UserID) as Count
            FROM Users
            GROUP BY Role
        `);
        res.json(result.recordset);
    } catch (err) {
        res.status(500).json({ message: 'Lỗi server' });
    }
};

module.exports = {
    getReports,
    getRevenueReport,
    getTripsReport,
    getUsersReport
};
