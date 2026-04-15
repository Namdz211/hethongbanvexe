const { poolPromise } = require('../config/db');

const bookTrip = async (req, res) => {
    try {
        const { tripId, seatIds, totalPrice, paymentMethod, pickupId, dropoffId } = req.body;
        const userId = req.user.id;
        const pool = await poolPromise;
        
        const seatIdsStr = seatIds.join(',');
        
        // 1. Kiểm tra ghế có đang được giữ bởi chính user này không
        const checkSeats = await pool.request().query(`
            SELECT COUNT(*) AS ValidSeats FROM Seats 
            WHERE TripID=${tripId} AND SeatID IN (${seatIdsStr}) AND Status='Locked' AND LockedByUserID=${userId}
        `);
        
        if (checkSeats.recordset[0].ValidSeats !== seatIds.length) {
            return res.status(400).json({ message: 'Thời gian giữ ghế đã hết hạn hoặc bạn chưa giữ ghế.' });
        }
        
        // 2. Tạo Booking
        const qrCodeHash = 'QR-' + Date.now() + '-' + userId + '-' + tripId; 
        const insertBookingQuery = `
            INSERT INTO Bookings (UserID, TripID, TotalPrice, PaymentMethod, PaymentStatus, QRCode, PickupStopID, DropoffStopID)
            OUTPUT INSERTED.BookingID
            VALUES (${userId}, ${tripId}, ${totalPrice}, '${paymentMethod}', 'Completed', '${qrCodeHash}', ${pickupId || 'NULL'}, ${dropoffId || 'NULL'})
        `;
        const bookingResult = await pool.request().query(insertBookingQuery);
        const bookingId = bookingResult.recordset[0].BookingID;

        // 3. Mapping Booking với Seats và Set 'Booked'
        for (const sid of seatIds) {
            await pool.request().query(`
                INSERT INTO BookingSeats (BookingID, SeatID) VALUES (${bookingId}, ${sid});
                UPDATE Seats SET Status = 'Booked', LockedUntil = NULL, LockedByUserID = NULL WHERE SeatID = ${sid};
            `);
        }

        res.json({ message: 'Thanh toán & Đặt vé thành công!', qrCode: qrCodeHash, bookingId: bookingId });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Lỗi booking vé' });
    }
};

const cancelBooking = async (req, res) => {
    try {
        const { bookingId } = req.body;
        const userId = req.user.id;
        const pool = await poolPromise;
        
        const checkBooking = await pool.request().query(`
            SELECT b.BookingID, t.DepartureTime 
            FROM Bookings b
            JOIN Trips t ON b.TripID = t.TripID
            WHERE b.BookingID=${bookingId} AND b.UserID=${userId} AND b.BookingStatus='Active'
        `);
        
        if(!checkBooking.recordset || checkBooking.recordset.length === 0) {
            return res.status(404).json({ message: 'Không tìm thấy vé hoặc vé đã bị hủy.' });
        }
        
        const tripTime = new Date(checkBooking.recordset[0].DepartureTime).getTime();
        const now = Date.now();
        if(tripTime - now < 24 * 60 * 60 * 1000) {
            return res.status(400).json({ message: 'Không thể hủy vé trước 24h khởi hành.' });
        }
        
        await pool.request().query(`
            UPDATE Bookings SET BookingStatus='Cancelled', PaymentStatus='Refunded', UpdatedAt=GETDATE() WHERE BookingID=${bookingId};
            UPDATE Seats SET Status='Available' WHERE SeatID IN (SELECT SeatID FROM BookingSeats WHERE BookingID=${bookingId});
        `);
        
        res.json({ message: 'Hủy vé thành công.' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Lỗi hủy vé' });
    }
};

const getUserBookings = async (req, res) => {
    try {
        const userId = req.params.userId;
        if(parseInt(userId) !== req.user.id && req.user.role !== 'Admin') {
            return res.status(403).json({ message: 'Không có quyền xem.' });
        }
        const pool = await poolPromise;
        const result = await pool.request().query(`
            SELECT b.*, t.DepartureTime, r.Origin, r.Destination, o.CompanyName
            FROM Bookings b
            JOIN Trips t ON b.TripID = t.TripID
            JOIN Routes r ON t.RouteID = r.RouteID
            JOIN Buses bus ON t.BusID = bus.BusID
            JOIN BusOperators o ON bus.OperatorID = o.OperatorID
            WHERE b.UserID=${userId}
            ORDER BY b.CreatedAt DESC
        `);
        res.json(result.recordset || []);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Lỗi tải vé' });
    }
};

module.exports = {
    bookTrip,
    cancelBooking,
    getUserBookings
};
