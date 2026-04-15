const { poolPromise } = require('../config/db');

const getOperatorTrips = async (req, res) => {
    try {
        const userId = req.user.id;
        const pool = await poolPromise;
        
        // Find OperatorID
        const op = await pool.request().query(`SELECT OperatorID FROM BusOperators WHERE UserID=${userId}`);
        if (!op.recordset || op.recordset.length === 0) {
            return res.status(403).json({ message: 'Tài khoản không phải nhà xe.' });
        }
        
        const operatorId = op.recordset[0].OperatorID;
        const result = await pool.request().query(`
            SELECT t.TripID, b.LicensePlate, r.Origin, r.Destination, t.DepartureTime, t.Status,
                   (SELECT ISNULL(SUM(TotalPrice),0) FROM Bookings WHERE TripID = t.TripID AND PaymentStatus='Completed') as Revenue
            FROM Trips t
            JOIN Buses b ON t.BusID = b.BusID
            JOIN Routes r ON t.RouteID = r.RouteID
            WHERE b.OperatorID = ${operatorId}
        `);
        res.json(result.recordset || []);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Lỗi máy chủ' });
    }
};

module.exports = {
    getOperatorTrips
};
