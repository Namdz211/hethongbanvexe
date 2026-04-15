const { poolPromise } = require('../config/db');

const getSeats = async (req, res) => {
    try {
        const tripId = req.params.tripId;
        const pool = await poolPromise;
        
        // Giải phóng ghế khoá quá hạn (Quá 15 phút)
        await pool.request().query(`
            UPDATE Seats SET Status = 'Available', LockedUntil = NULL, LockedByUserID = NULL 
            WHERE TripID = ${tripId} AND Status = 'Locked' AND LockedUntil < GETDATE()
        `);

        const result = await pool.request().query(`
            SELECT SeatID, SeatNumber, Layer, Status, LockedUntil, LockedByUserID 
            FROM Seats WHERE TripID = ${tripId}
        `);
        res.json(result.recordset || []);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Lỗi server' });
    }
};

const holdSeats = async (req, res) => {
    try {
        const { tripId, seatIds } = req.body; 
        const userId = req.user.id;
        const pool = await poolPromise;
        
        const seatIdsStr = seatIds.join(',');
        
        // Cập nhật nguyên tử
        const lockQuery = `
            UPDATE Seats
            SET Status = 'Locked', LockedUntil = DATEADD(minute, 10, GETDATE()), LockedByUserID = ${userId}
            OUTPUT INSERTED.SeatID
            WHERE TripID = ${tripId} AND SeatID IN (${seatIdsStr}) 
              AND (Status = 'Available' OR (Status = 'Locked' AND LockedUntil < GETDATE()))
        `;
        
        const result = await pool.request().query(lockQuery);
        const lockedArr = result.recordset || [];
        
        if (lockedArr.length !== seatIds.length) {
            // Có ghế đã bị ai đó lấy hoặc lỗi -> Rollback
            if (lockedArr.length > 0) {
                const lockedIdsStr = lockedArr.map(r => r.SeatID).join(',');
                await pool.request().query(`
                    UPDATE Seats SET Status = 'Available', LockedUntil = NULL, LockedByUserID = NULL
                    WHERE SeatID IN (${lockedIdsStr}) AND LockedByUserID = ${userId}
                `);
            }
            return res.status(409).json({ message: 'Một hoặc nhiều ghế vừa chọn đã bị khách khác đặt. Vui lòng chọn ghế khác!' });
        }

        res.json({ message: 'Giữ ghế 10 phút thành công.' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Lỗi giữ chỗ' });
    }
};

const releaseSeats = async (req, res) => {
    try {
        const { seatIds } = req.body; 
        const userId = req.user.id;
        const pool = await poolPromise;
        
        const seatIdsStr = seatIds.join(',');
        
        await pool.request().query(`
            UPDATE Seats SET Status = 'Available', LockedUntil = NULL, LockedByUserID = NULL
            WHERE SeatID IN (${seatIdsStr}) AND LockedByUserID = ${userId} AND Status = 'Locked'
        `);

        res.json({ message: 'Đã hủy giữ ghế.' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Lỗi nhả ghế' });
    }
};

module.exports = {
    getSeats,
    holdSeats,
    releaseSeats
};
