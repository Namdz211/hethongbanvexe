const { poolPromise } = require('../config/db');

const searchTrips = async (req, res) => {
    try {
        const { origin, dest, date, sort, busType } = req.query;
        let query = `
            SELECT 
                t.TripID, t.DepartureTime, t.BasePrice, t.Status,
                r.Origin, r.Destination, r.EstimatedDuration,
                b.BusType, b.Amenities, b.LicensePlate,
                o.CompanyName, o.Rating
            FROM Trips t
            JOIN Routes r ON t.RouteID = r.RouteID
            JOIN Buses b ON t.BusID = b.BusID
            JOIN BusOperators o ON b.OperatorID = o.OperatorID
            WHERE t.Status = 'Scheduled' AND b.IsActive = 1 AND o.IsApproved = 1 AND o.IsLocked = 0
        `;

        if (origin) query += ` AND r.Origin LIKE N'%${origin}%'`;
        if (dest) query += ` AND r.Destination LIKE N'%${dest}%'`;
        if (date) query += ` AND CAST(t.DepartureTime AS DATE) = '${date}'`;
        else query += ` AND t.DepartureTime >= GETDATE()`; 

        if (busType && busType !== 'all') {
             let bTypeSQL = '';
             if (busType === 'bed') bTypeSQL = 'Giường nằm';
             if (busType === 'limo') bTypeSQL = 'Limousine';
             if (busType === 'seat') bTypeSQL = 'Ghế ngồi';
             if (bTypeSQL) query += ` AND b.BusType = N'${bTypeSQL}'`;
        }

        if (sort === 'price_asc') query += ` ORDER BY t.BasePrice ASC`;
        else if (sort === 'price_desc') query += ` ORDER BY t.BasePrice DESC`;
        else query += ` ORDER BY t.DepartureTime ASC`;

        const pool = await poolPromise;
        const result = await pool.request().query(query);
        res.json(result.recordset || []);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Lỗi server' });
    }
};

const getTripDetails = async (req, res) => {
    try {
        const tripId = req.params.id;
        let query = `
            SELECT 
                t.*, r.Origin, r.Destination, r.EstimatedDuration,
                b.BusType, b.Amenities, b.SeatLayoutType, b.LicensePlate,
                o.CompanyName, o.Description
            FROM Trips t
            JOIN Routes r ON t.RouteID = r.RouteID
            JOIN Buses b ON t.BusID = b.BusID
            JOIN BusOperators o ON b.OperatorID = o.OperatorID
            WHERE t.TripID = ${tripId}
        `;
        const pool = await poolPromise;
        const result = await pool.request().query(query);
        
        if (!result.recordset || result.recordset.length === 0) {
            return res.status(404).json({ message: 'Không tìm thấy chuyến xe!' });
        }
        res.json(result.recordset[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Lỗi server' });
    }
};

module.exports = {
    searchTrips,
    getTripDetails
};
