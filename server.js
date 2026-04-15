const express = require('express');
const cors = require('cors');
const path = require('path');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { poolPromise, sql } = require('./db');
require('dotenv').config();

const app = express();
const port = process.env.PORT || 3000;
const SECRET_KEY = process.env.SECRET_KEY || 'vexekhach_secret_key_super_secure';

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// ==========================================
// MIDDLEWARE KIỂM TRA PHÂN QUYỀN
// ==========================================
function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (!token) return res.status(401).json({ message: 'Không có quyền truy cập.' });

    jwt.verify(token, SECRET_KEY, (err, user) => {
        if (err) return res.status(403).json({ message: 'Token không hợp lệ hoặc đã hết hạn.' });
        req.user = user;
        next();
    });
}

function requireRole(roles) {
    return (req, res, next) => {
        if (!roles.includes(req.user.role)) {
            return res.status(403).json({ message: 'Bạn không có quyền thực hiện hành động này.' });
        }
        next();
    };
}

function pad2(n) {
    return String(n).padStart(2, '0');
}

function toSqlDateTime(d) {
    const dt = (d instanceof Date) ? d : new Date(d);
    if (!Number.isFinite(dt.getTime())) return null;
    return `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())} ${pad2(dt.getHours())}:${pad2(dt.getMinutes())}:${pad2(dt.getSeconds())}`;
}

function parseISODateOnly(s) {
    // Expect: YYYY-MM-DD
    if (!s || typeof s !== 'string') return null;
    const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return null;
    const y = Number(m[1]), mo = Number(m[2]), da = Number(m[3]);
    const dt = new Date(Date.UTC(y, mo - 1, da, 0, 0, 0));
    if (!Number.isFinite(dt.getTime())) return null;
    // validate roundtrip
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== (mo - 1) || dt.getUTCDate() !== da) return null;
    return { y, mo, da };
}

// ==========================================
// 1. NGƯỜI DÙNG & XÁC THỰC
// ==========================================

// Đăng ký tài khoản
app.post('/api/auth/register', async (req, res) => {
    try {
        const { fullName, email, phone, password, role, companyName } = req.body;
        if (!fullName || !email || !phone || !password) {
            return res.status(400).json({ message: 'Vui lòng điền đầy đủ thông tin!' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const setRole = role || 'Passenger';

        const pool = await poolPromise;

        const existing = await pool.request().query(
            `SELECT UserID FROM Users WHERE Email='${email}' OR Phone='${phone}'`
        );

        if (existing.recordset && existing.recordset.length > 0) {
            return res.status(400).json({ message: 'Email hoặc Số điện thoại đã được đăng ký!' });
        }

        const userResult = await pool.request().query(`
            INSERT INTO Users (FullName, Email, Phone, PasswordHash, Role)
            OUTPUT INSERTED.UserID
            VALUES (N'${fullName}', '${email}', '${phone}', '${hashedPassword}', '${setRole}')
        `);
        const userId = userResult.recordset[0].UserID;

        if (setRole === 'BusOperator' && companyName) {
            await pool.request().query(`
                INSERT INTO BusOperators (UserID, CompanyName, Description, IsApproved)
                VALUES (${userId}, N'${companyName}', N'', 0)
            `);
        }

        res.status(201).json({ message: 'Đăng ký thành công!' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Lỗi server khi đăng ký.' });
    }
});

// Đăng nhập
app.post('/api/auth/login', async (req, res) => {
    try {
        const { phone, password } = req.body;
        if (!phone || !password) {
            return res.status(400).json({ message: 'Vui lòng nhập số điện thoại và mật khẩu!' });
        }
        const pool = await poolPromise;
        const result = await pool.request().query(`SELECT * FROM Users WHERE Phone='${phone}'`);

        if (!result.recordset || result.recordset.length === 0) {
            return res.status(400).json({ message: 'Số điện thoại không tồn tại!' });
        }

        const user = result.recordset[0];

        if (!user.IsActive) {
            return res.status(403).json({ message: 'Tài khoản của bạn đã bị khóa. Liên hệ quản trị viên.' });
        }

        // Cho phép đăng nhập với password gốc hoặc bcrypt hash
        let isMatch = false;
        if (user.PasswordHash && user.PasswordHash.startsWith('$2')) {
            isMatch = await bcrypt.compare(password, user.PasswordHash);
        } else {
            isMatch = (password === user.PasswordHash);
        }

        if (!isMatch) {
            return res.status(400).json({ message: 'Mật khẩu không chính xác!' });
        }

        const payload = { id: user.UserID, role: user.Role, name: user.FullName, email: user.Email };
        const token = jwt.sign(payload, SECRET_KEY, { expiresIn: '1d' });

        res.json({ token, user: { id: user.UserID, name: user.FullName, role: user.Role, email: user.Email, phone: user.Phone } });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Lỗi server khi đăng nhập.' });
    }
});

// Lấy thông tin profile
app.get('/api/auth/me', authenticateToken, async (req, res) => {
    try {
        const pool = await poolPromise;
        const result = await pool.request().query(`SELECT UserID, FullName, Email, Phone, Role, CreatedAt FROM Users WHERE UserID = ${req.user.id}`);
        if (!result.recordset || result.recordset.length === 0) return res.status(404).json({ message: 'Không tìm thấy người dùng' });
        res.json(result.recordset[0]);
    } catch (err) {
        res.status(500).json({ message: 'Lỗi server' });
    }
});

// ==========================================
// 2. TRA CỨU CHUYẾN XE
// ==========================================

app.get('/api/trips/search', async (req, res) => {
    try {
        const { origin, dest, date, sort, busType, timeRange } = req.query;

        const priceMin = req.query.priceMin ? Number(req.query.priceMin) : null;
        const priceMax = req.query.priceMax ? Number(req.query.priceMax) : null;
        const minRating = req.query.minRating ? Number(req.query.minRating) : null;

        let query = `
            SELECT
                t.TripID, t.DepartureTime, t.BasePrice, t.Status,
                r.Origin, r.Destination, r.EstimatedDuration, r.DistanceKM, r.RouteID,
                b.BusType, b.Amenities, b.LicensePlate, b.Capacity, b.BusID,
                o.CompanyName, o.Rating, o.OperatorID,
                (SELECT COUNT(*) FROM Seats WHERE TripID = t.TripID AND Status = 'Available') as AvailableSeats,
                (SELECT COUNT(*) FROM Seats WHERE TripID = t.TripID) as TotalSeats
            FROM Trips t
            JOIN Routes r ON t.RouteID = r.RouteID
            JOIN Buses b ON t.BusID = b.BusID
            JOIN BusOperators o ON b.OperatorID = o.OperatorID
            WHERE t.Status = 'Scheduled' AND o.IsApproved = 1
        `;

        if (origin) query += ` AND r.Origin LIKE N'%${origin}%'`;
        if (dest) query += ` AND r.Destination LIKE N'%${dest}%'`;

        if (date) {
            query += ` AND CAST(t.DepartureTime AS DATE) = '${date}'`;
        } else {
            query += ` AND t.DepartureTime >= GETDATE()`;
        }

        if (busType && busType !== 'all') {
            let bTypeSQL = '';
            if (busType === 'bed') bTypeSQL = 'Giường nằm';
            if (busType === 'limo') bTypeSQL = 'Limousine';
            if (busType === 'seat') bTypeSQL = 'Ghế ngồi';
            if (busType === 'cabin') bTypeSQL = 'Cabin';
            if (bTypeSQL) query += ` AND b.BusType = N'${bTypeSQL}'`;
        }

        // Lọc theo khung giờ khởi hành (giờ trong ngày)
        if (timeRange && timeRange !== 'all') {
            if (timeRange === 'morning') query += ` AND DATEPART(HOUR, t.DepartureTime) BETWEEN 5 AND 11`;
            else if (timeRange === 'afternoon') query += ` AND DATEPART(HOUR, t.DepartureTime) BETWEEN 12 AND 17`;
            else if (timeRange === 'evening') query += ` AND DATEPART(HOUR, t.DepartureTime) BETWEEN 18 AND 22`;
            else if (timeRange === 'night') query += ` AND (DATEPART(HOUR, t.DepartureTime) >= 22 OR DATEPART(HOUR, t.DepartureTime) < 5)`;
        }

        if (Number.isFinite(priceMin)) {
            query += ` AND t.BasePrice >= ${priceMin}`;
        }
        if (Number.isFinite(priceMax)) {
            query += ` AND t.BasePrice <= ${priceMax}`;
        }

        if (Number.isFinite(minRating)) {
            query += ` AND o.Rating >= ${minRating}`;
        }

        if (sort === 'price_asc') query += ` ORDER BY t.BasePrice ASC`;
        else if (sort === 'price_desc') query += ` ORDER BY t.BasePrice DESC`;
        else if (sort === 'rating') query += ` ORDER BY o.Rating DESC`;
        else query += ` ORDER BY t.DepartureTime ASC`;

        const pool = await poolPromise;
        const result = await pool.request().query(query);
        res.json(result.recordset || []);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Lỗi server' });
    }
});

// Lấy thông tin chi tiết 1 chuyến
app.get('/api/trips/:id', async (req, res) => {
    try {
        const pool = await poolPromise;
        const result = await pool.request().query(`
            SELECT t.*, r.Origin, r.Destination, r.EstimatedDuration, r.DistanceKM,
                   b.BusType, b.Amenities, b.LicensePlate, b.Capacity,
                   o.CompanyName, o.Rating,
                   u.FullName as DriverName
            FROM Trips t
            JOIN Routes r ON t.RouteID = r.RouteID
            JOIN Buses b ON t.BusID = b.BusID
            JOIN BusOperators o ON b.OperatorID = o.OperatorID
            LEFT JOIN Users u ON t.DriverID = u.UserID
            WHERE t.TripID = ${req.params.id}
        `);
        if (!result.recordset || result.recordset.length === 0) return res.status(404).json({ message: 'Không tìm thấy chuyến' });
        res.json(result.recordset[0]);
    } catch (err) {
        res.status(500).json({ message: 'Lỗi server' });
    }
});

// Lấy sơ đồ ghế
app.get('/api/trips/:id/seats', async (req, res) => {
    try {
        const tripId = req.params.id;
        const pool = await poolPromise;

        // Giải phóng ghế khoá quá hạn
        await pool.request().query(`
            UPDATE Seats SET Status = 'Available', LockedUntil = NULL, LockedByUserID = NULL
            WHERE TripID = ${tripId} AND Status = 'Locked' AND LockedUntil < GETDATE()
        `);

        const result = await pool.request().query(`
            SELECT SeatID, SeatNumber, Layer, Status, LockedUntil
            FROM Seats WHERE TripID = ${tripId} ORDER BY Layer, SeatNumber
        `);
        res.json(result.recordset || []);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Lỗi server' });
    }
});

// Lấy điểm dừng của tuyến
app.get('/api/routes/:routeId/stops', async (req, res) => {
    try {
        const pool = await poolPromise;
        const result = await pool.request().query(`
            SELECT * FROM StopPoints WHERE RouteID = ${req.params.routeId} ORDER BY StopOrder
        `);
        res.json(result.recordset || []);
    } catch (err) {
        res.status(500).json({ message: 'Lỗi server' });
    }
});

// ==========================================
// 3. ĐẶT VÉ VÀ GIỮ CHỖ
// ==========================================

// Khóa ghế tạm thời
app.post('/api/bookings/lock', authenticateToken, async (req, res) => {
    try {
        const { tripId, seatIds } = req.body;
        if (!tripId || !seatIds || seatIds.length === 0) {
            return res.status(400).json({ message: 'Thiếu thông tin ghế!' });
        }

        const pool = await poolPromise;
        const seatIdsStr = seatIds.join(',');

        const lockQuery = `
            UPDATE Seats
            SET Status = 'Locked',
                LockedUntil = DATEADD(minute, 15, GETDATE()),
                LockedByUserID = ${req.user.id}
            OUTPUT INSERTED.SeatID
            WHERE TripID = ${tripId}
              AND SeatID IN (${seatIdsStr})
              AND (Status = 'Available' OR (Status = 'Locked' AND LockedUntil < GETDATE()))
        `;

        const result = await pool.request().query(lockQuery);
        const lockedArr = result.recordset || [];

        if (lockedArr.length !== seatIds.length) {
            if (lockedArr.length > 0) {
                const lockedIdsStr = lockedArr.map(r => r.SeatID).join(',');
                await pool.request().query(`
                    UPDATE Seats SET Status = 'Available', LockedUntil = NULL, LockedByUserID = NULL
                    WHERE SeatID IN (${lockedIdsStr})
                `);
            }
            return res.status(409).json({ message: 'Một hoặc nhiều ghế vừa chọn đã bị khách khác đặt. Vui lòng chọn ghế khác!' });
        }

        res.json({ message: 'Giữ chỗ thành công. Vui lòng thanh toán trong 15 phút!', lockedSeats: lockedArr });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Lỗi giữ chỗ' });
    }
});

// Hoàn tất thanh toán - tạo booking
app.post('/api/bookings/pay', authenticateToken, async (req, res) => {
    try {
        const { tripId, seatIds, totalPrice, paymentMethod } = req.body;
        const userId = req.user.id;
        const pool = await poolPromise;

        if (!tripId || !Array.isArray(seatIds) || seatIds.length === 0) {
            return res.status(400).json({ message: 'Thiếu thông tin thanh toán!' });
        }

        // Kiểm tra ghế đang lock bởi chính user và chưa hết hạn
        const seatIdsStr = seatIds.join(',');
        const checkSeats = await pool.request().query(`
            SELECT SeatID, Status, LockedByUserID, LockedUntil
            FROM Seats
            WHERE SeatID IN (${seatIdsStr}) AND TripID = ${tripId}
        `);

        const okLocked = (checkSeats.recordset || []).filter(s =>
            s.Status === 'Locked' &&
            s.LockedByUserID === userId &&
            (!s.LockedUntil || new Date(s.LockedUntil) >= new Date())
        );

        if (okLocked.length !== seatIds.length) {
            return res.status(409).json({ message: 'Phiên giữ chỗ đã hết hạn hoặc ghế đã bị người khác thao tác. Vui lòng chọn lại ghế!' });
        }

        // Tạo QR Code unique
        const qrCodeHash = 'VE-' + Date.now() + '-' + userId + '-T' + tripId;

        const pmMethod = paymentMethod || 'Cash';
        const tp = Number(totalPrice) || 0;

        const insertBookingQuery = `
            INSERT INTO Bookings (UserID, TripID, TotalPrice, PaymentMethod, PaymentStatus, QRCode)
            OUTPUT INSERTED.BookingID
            VALUES (${userId}, ${tripId}, ${tp}, '${pmMethod}', 'Completed', '${qrCodeHash}')
        `;
        const bookingResult = await pool.request().query(insertBookingQuery);
        const bookingId = bookingResult.recordset[0].BookingID;

        // Cập nhật BookingSeats và trạng thái ghế
        for (const sid of seatIds) {
            await pool.request().query(`
                INSERT INTO BookingSeats (BookingID, SeatID) VALUES (${bookingId}, ${sid})
            `);
            await pool.request().query(`
                UPDATE Seats SET Status = 'Booked', LockedByUserID = NULL, LockedUntil = NULL WHERE SeatID = ${sid}
            `);
        }

        res.json({
            message: 'Thanh toán và đặt vé thành công!',
            qrCode: qrCodeHash,
            bookingId: bookingId
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Lỗi thanh toán vé' });
    }
});

// Hành khách: Xem lịch sử đặt vé
app.get('/api/my/bookings', authenticateToken, async (req, res) => {
    try {
        const pool = await poolPromise;
        const result = await pool.request().query(`
            SELECT b.BookingID, b.TotalPrice, b.PaymentMethod, b.PaymentStatus,
                   b.QRCode, b.BookingStatus, b.CreatedAt,
                   t.DepartureTime, t.TripID,
                   r.Origin, r.Destination,
                   o.CompanyName,
                   STRING_AGG(s.SeatNumber, ', ') as Seats
            FROM Bookings b
            JOIN Trips t ON b.TripID = t.TripID
            JOIN Routes r ON t.RouteID = r.RouteID
            JOIN Buses bus ON t.BusID = bus.BusID
            JOIN BusOperators o ON bus.OperatorID = o.OperatorID
            LEFT JOIN BookingSeats bs ON b.BookingID = bs.BookingID
            LEFT JOIN Seats s ON bs.SeatID = s.SeatID
            WHERE b.UserID = ${req.user.id}
            GROUP BY b.BookingID, b.TotalPrice, b.PaymentMethod, b.PaymentStatus, b.QRCode, b.BookingStatus, b.CreatedAt, t.DepartureTime, t.TripID, r.Origin, r.Destination, o.CompanyName
            ORDER BY b.CreatedAt DESC
        `);
        res.json(result.recordset || []);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Lỗi server' });
    }
});

// Hủy vé
app.post('/api/my/bookings/:id/cancel', authenticateToken, async (req, res) => {
    try {
        const bookingId = req.params.id;
        const pool = await poolPromise;

        // Kiểm tra booking thuộc về user đang đăng nhập
        const check = await pool.request().query(`
            SELECT b.BookingID, b.BookingStatus, t.DepartureTime
            FROM Bookings b
            JOIN Trips t ON b.TripID = t.TripID
            WHERE b.BookingID = ${bookingId} AND b.UserID = ${req.user.id}
        `);

        if (!check.recordset || check.recordset.length === 0) {
            return res.status(404).json({ message: 'Không tìm thấy vé!' });
        }

        const booking = check.recordset[0];
        if (booking.BookingStatus === 'Cancelled') {
            return res.status(400).json({ message: 'Vé đã bị hủy trước đó!' });
        }

        // Kiểm tra thời gian (chỉ cho hủy trước 2h)
        const depTime = new Date(booking.DepartureTime);
        const now = new Date();
        const diffHours = (depTime - now) / 3600000;
        if (diffHours < 2) {
            return res.status(400).json({ message: 'Không thể hủy vé trong vòng 2 tiếng trước khi khởi hành!' });
        }

        // Giải phóng ghế và hủy booking
        await pool.request().query(`
            UPDATE Seats SET Status = 'Available', LockedByUserID = NULL, LockedUntil = NULL
            WHERE SeatID IN (SELECT SeatID FROM BookingSeats WHERE BookingID = ${bookingId})
        `);

        await pool.request().query(`
            UPDATE Bookings SET BookingStatus = 'Cancelled', PaymentStatus = 'Refunded', UpdatedAt = GETDATE()
            WHERE BookingID = ${bookingId}
        `);

        res.json({ message: 'Hủy vé thành công! Tiền hoàn trả sẽ được xử lý trong 1-3 ngày làm việc.' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Lỗi hủy vé' });
    }
});

// ==========================================
// 4. PHÂN HỆ NHẬN XÉT
// ==========================================

app.post('/api/reviews', authenticateToken, requireRole(['Passenger']), async (req, res) => {
    try {
        const { operatorId, tripId, rating, comment } = req.body;
        if (!rating || rating < 1 || rating > 5) return res.status(400).json({ message: 'Rating không hợp lệ (1-5)!' });

        const pool = await poolPromise;

        // Kiểm tra user đã có booking cho trip này chưa
        const check = await pool.request().query(`
            SELECT BookingID FROM Bookings WHERE UserID = ${req.user.id} AND TripID = ${tripId} AND PaymentStatus = 'Completed'
        `);
        if (!check.recordset || check.recordset.length === 0) {
            return res.status(403).json({ message: 'Bạn chưa đặt vé cho chuyến này!' });
        }

        await pool.request().query(`
            INSERT INTO Reviews (UserID, OperatorID, TripID, Rating, Comment)
            VALUES (${req.user.id}, ${operatorId}, ${tripId}, ${rating}, N'${comment || ''}')
        `);

        // Cập nhật rating trung bình của operator
        await pool.request().query(`
            UPDATE BusOperators
            SET Rating = (SELECT AVG(CAST(Rating AS DECIMAL(3,1))) FROM Reviews WHERE OperatorID = ${operatorId})
            WHERE OperatorID = ${operatorId}
        `);

        res.json({ message: 'Cảm ơn bạn đã đánh giá!' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Lỗi gửi đánh giá' });
    }
});

// ==========================================
// 5. PHÂN HỆ TÀI XẾ
// ==========================================

// Tài xế: Xem danh sách hành khách
app.get('/api/driver/trip/:id/passengers', authenticateToken, requireRole(['Driver']), async (req, res) => {
    try {
        const tripId = req.params.id;
        const query = `
            SELECT b.BookingID, u.FullName, u.Phone, s.SeatNumber, b.QRCode, b.BookingStatus, b.CheckedIn
            FROM Bookings b
            JOIN Users u ON b.UserID = u.UserID
            JOIN BookingSeats bs ON b.BookingID = bs.BookingID
            JOIN Seats s ON bs.SeatID = s.SeatID
            WHERE b.TripID = ${tripId} AND b.PaymentStatus = 'Completed' AND b.BookingStatus = 'Active'
            ORDER BY s.SeatNumber
        `;
        const pool = await poolPromise;
        const result = await pool.request().query(query);
        res.json(result.recordset || []);
    } catch (err) {
        res.status(500).json({ message: 'Lỗi server' });
    }
});

// Tài xế: Check-in hành khách bằng QR Code
app.post('/api/driver/checkin', authenticateToken, requireRole(['Driver']), async (req, res) => {
    try {
        const { qrCode, tripId } = req.body;
        const pool = await poolPromise;

        const check = await pool.request().query(`
            SELECT b.BookingID, u.FullName, s.SeatNumber
            FROM Bookings b
            JOIN Users u ON b.UserID = u.UserID
            JOIN BookingSeats bs ON b.BookingID = bs.BookingID
            JOIN Seats s ON bs.SeatID = s.SeatID
            WHERE b.QRCode = '${qrCode}' AND b.TripID = ${tripId}
              AND b.PaymentStatus = 'Completed' AND b.BookingStatus = 'Active'
        `);

        if (!check.recordset || check.recordset.length === 0) {
            return res.status(404).json({ message: 'Vé không hợp lệ hoặc đã check-in rồi!' });
        }

        const passenger = check.recordset[0];

        await pool.request().query(`
            UPDATE Bookings SET CheckedIn = 1, UpdatedAt = GETDATE()
            WHERE BookingID = ${passenger.BookingID}
        `);

        res.json({
            message: 'Check-in thành công!',
            passenger: { name: passenger.FullName, seat: passenger.SeatNumber }
        });
    } catch (err) {
        res.status(500).json({ message: 'Lỗi check-in' });
    }
});

// Tài xế: Lấy danh sách chuyến của mình
app.get('/api/driver/my-trips', authenticateToken, requireRole(['Driver']), async (req, res) => {
    try {
        const pool = await poolPromise;
        const result = await pool.request().query(`
            SELECT t.TripID, t.DepartureTime, t.Status, t.BasePrice,
                   r.Origin, r.Destination,
                   b.LicensePlate, b.BusType, b.Capacity,
                   o.CompanyName,
                   (SELECT COUNT(*) FROM Bookings WHERE TripID = t.TripID AND PaymentStatus = 'Completed') as PassengerCount
            FROM Trips t
            JOIN Routes r ON t.RouteID = r.RouteID
            JOIN Buses b ON t.BusID = b.BusID
            JOIN BusOperators o ON b.OperatorID = o.OperatorID
            WHERE t.DriverID = ${req.user.id}
            ORDER BY t.DepartureTime DESC
        `);
        res.json(result.recordset || []);
    } catch (err) {
        res.status(500).json({ message: 'Lỗi server' });
    }
});

// ==========================================
// 6. PHÂN HỆ NHÀ XE (OPERATOR)
// ==========================================

// Lấy thông tin operator
app.get('/api/operator/info', authenticateToken, requireRole(['BusOperator']), async (req, res) => {
    try {
        const pool = await poolPromise;
        const result = await pool.request().query(`
            SELECT o.*, u.FullName, u.Email, u.Phone
            FROM BusOperators o
            JOIN Users u ON o.UserID = u.UserID
            WHERE o.UserID = ${req.user.id}
        `);
        if (!result.recordset || result.recordset.length === 0) {
            return res.status(404).json({ message: 'Không tìm thấy thông tin nhà xe!' });
        }
        res.json(result.recordset[0]);
    } catch (err) {
        res.status(500).json({ message: 'Lỗi server' });
    }
});

// Lấy danh sách chuyến của operator
app.get('/api/operator/trips', authenticateToken, requireRole(['BusOperator']), async (req, res) => {
    try {
        const pool = await poolPromise;
        const op = await pool.request().query(`SELECT OperatorID FROM BusOperators WHERE UserID = ${req.user.id}`);
        if (!op.recordset || op.recordset.length === 0) return res.status(403).json({ message: 'Not Operator' });

        const operatorId = op.recordset[0].OperatorID;
        const result = await pool.request().query(`
            SELECT t.TripID, b.LicensePlate, b.BusType, r.Origin, r.Destination,
                   t.DepartureTime, t.Status, t.BasePrice,
                   u.FullName as DriverName,
                   (SELECT COUNT(*) FROM Seats WHERE TripID = t.TripID AND Status = 'Available') as AvailableSeats,
                   (SELECT COUNT(*) FROM Seats WHERE TripID = t.TripID) as TotalSeats,
                   (SELECT ISNULL(SUM(TotalPrice),0) FROM Bookings WHERE TripID = t.TripID AND PaymentStatus='Completed') as Revenue,
                   (SELECT COUNT(*) FROM Bookings WHERE TripID = t.TripID AND PaymentStatus='Completed') as BookingCount
            FROM Trips t
            JOIN Buses b ON t.BusID = b.BusID
            JOIN Routes r ON t.RouteID = r.RouteID
            LEFT JOIN Users u ON t.DriverID = u.UserID
            WHERE b.OperatorID = ${operatorId}
            ORDER BY t.DepartureTime DESC
        `);
        res.json(result.recordset || []);
    } catch (err) {
        res.status(500).json({ message: 'Lỗi server' });
    }
});

// Thêm chuyến xe mới
app.post('/api/operator/trips', authenticateToken, requireRole(['BusOperator']), async (req, res) => {
    try {
        // Normalize payload (frontend có thể gửi string/field alias)
        const rawBusId = req.body?.busId;
        const rawOrigin = req.body?.origin;
        const rawDestination = req.body?.destination ?? req.body?.dest;
        const rawDepartureTime = req.body?.departureTime ?? req.body?.departure;
        const rawBasePrice = req.body?.basePrice ?? req.body?.price;
        const rawDriverId = req.body?.driverId;

        const busId = Number(rawBusId);
        const origin = String(rawOrigin ?? '').trim();
        const destination = String(rawDestination ?? '').trim();
        const departureTimeRaw = String(rawDepartureTime ?? '').trim();
        // Input từ <input type="datetime-local"> thường là "YYYY-MM-DDTHH:mm"
        // SQL Server dễ nhận "YYYY-MM-DD HH:mm:ss"
        let departureTime = departureTimeRaw;
        if (departureTime) {
            departureTime = departureTime.replace('T', ' ');
            if (departureTime.length === 16) departureTime += ':00';
        }
        const basePrice = Number(rawBasePrice);
        const driverId = rawDriverId ? Number(rawDriverId) : null;

        const missing = [];
        if (!Number.isFinite(busId) || busId <= 0) missing.push('xe');
        if (!origin) missing.push('điểm khởi hành');
        if (!destination) missing.push('điểm kết thúc');
        if (!departureTime) missing.push('thời điểm xuất phát');
        else if (!Number.isFinite(Date.parse(departureTime.replace(' ', 'T')))) missing.push('thời điểm xuất phát');
        if (!Number.isFinite(basePrice) || basePrice <= 0) missing.push('giá vé');

        if (missing.length) {
            return res.status(400).json({ message: `Thiếu/không hợp lệ: ${missing.join(', ')}.` });
        }

        const pool = await poolPromise;
        const op = await pool.request().query(`SELECT OperatorID FROM BusOperators WHERE UserID = ${req.user.id}`);
        const operatorId = op.recordset[0].OperatorID;

        // 1. Tìm hoặc tạo Route
        let routeId;
        const routeCheck = await pool.request().query(`
            SELECT RouteID FROM Routes 
            WHERE OperatorID = ${operatorId} AND Origin = N'${origin}' AND Destination = N'${destination}'
        `);

        if (routeCheck.recordset && routeCheck.recordset.length > 0) {
            routeId = routeCheck.recordset[0].RouteID;
        } else {
            const newRoute = await pool.request().query(`
                INSERT INTO Routes (OperatorID, Origin, Destination, DistanceKM, EstimatedDuration)
                OUTPUT INSERTED.RouteID
                VALUES (${operatorId}, N'${origin}', N'${destination}', 0, '08:00:00')
            `);
            routeId = newRoute.recordset[0].RouteID;
        }

        // 2. Kiểm tra xe thuộc operator
        const busCheck = await pool.request().query(`SELECT BusID, Capacity FROM Buses WHERE BusID = ${busId} AND OperatorID = ${operatorId}`);
        if (!busCheck.recordset || busCheck.recordset.length === 0) {
            return res.status(403).json({ message: 'Xe không thuộc nhà xe của bạn!' });
        }

        const capacity = busCheck.recordset[0].Capacity;
        const driverVal = (Number.isFinite(driverId) && driverId > 0) ? driverId : 'NULL';

        const tripResult = await pool.request().query(`
            INSERT INTO Trips (RouteID, BusID, DriverID, DepartureTime, BasePrice)
            OUTPUT INSERTED.TripID
            VALUES (${routeId}, ${busId}, ${driverVal}, '${departureTime}', ${basePrice})
        `);
        const tripId = tripResult.recordset[0].TripID;

        // Tự động tạo ghế dựa trên capacity xe
        const seatsPerFloor = Math.floor(capacity / 2);
        let insertSeatsQ = '';
        for (let i = 1; i <= seatsPerFloor; i++) {
            insertSeatsQ += `INSERT INTO Seats (TripID, SeatNumber, Layer) VALUES (${tripId}, 'A${i}', 1);`;
            insertSeatsQ += `INSERT INTO Seats (TripID, SeatNumber, Layer) VALUES (${tripId}, 'B${i}', 2);`;
        }
        if (insertSeatsQ) await pool.request().query(insertSeatsQ);

        res.status(201).json({ message: 'Thêm chuyến xe thành công!', tripId });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Lỗi thêm chuyến xe' });
    }
});

// Nhân bản lịch trình theo ngày / theo tuần
app.post('/api/operator/trips/:id/clone', authenticateToken, requireRole(['BusOperator']), async (req, res) => {
    try {
        const sourceTripId = Number(req.params.id);
        const { mode, startDate, endDate, weeks, weekdays, dates } = req.body || {};
        if (!Number.isFinite(sourceTripId) || sourceTripId <= 0) {
            return res.status(400).json({ message: 'TripID không hợp lệ!' });
        }
        if (!mode || !['daily', 'weekly', 'dates'].includes(mode)) {
            return res.status(400).json({ message: 'Thiếu mode nhân bản (daily/weekly/dates)!' });
        }

        const pool = await poolPromise;
        const op = await pool.request().query(`SELECT OperatorID FROM BusOperators WHERE UserID = ${req.user.id}`);
        if (!op.recordset || op.recordset.length === 0) return res.status(403).json({ message: 'Not Operator' });
        const operatorId = op.recordset[0].OperatorID;

        // Lấy thông tin chuyến nguồn + kiểm tra thuộc operator
        const src = await pool.request().query(`
            SELECT t.TripID, t.RouteID, t.BusID, t.DriverID, t.DepartureTime, t.BasePrice, b.Capacity
            FROM Trips t
            JOIN Buses b ON t.BusID = b.BusID
            WHERE t.TripID = ${sourceTripId} AND b.OperatorID = ${operatorId}
        `);
        if (!src.recordset || src.recordset.length === 0) {
            return res.status(404).json({ message: 'Không tìm thấy chuyến hoặc không thuộc nhà xe!' });
        }
        const s = src.recordset[0];
        const srcDep = new Date(s.DepartureTime);
        const hh = srcDep.getHours();
        const mm = srcDep.getMinutes();
        const ss = srcDep.getSeconds();

        // Build list of date-only targets (YYYY-MM-DD)
        let dateList = [];
        if (mode === 'dates') {
            if (!Array.isArray(dates) || dates.length === 0) {
                return res.status(400).json({ message: 'Thiếu danh sách ngày (dates)!' });
            }
            dateList = dates.map(String);
        } else if (mode === 'daily') {
            const sd = parseISODateOnly(String(startDate || ''));
            const ed = parseISODateOnly(String(endDate || ''));
            if (!sd || !ed) return res.status(400).json({ message: 'Ngày bắt đầu/kết thúc không hợp lệ!' });
            const start = new Date(Date.UTC(sd.y, sd.mo - 1, sd.da, 0, 0, 0));
            const end = new Date(Date.UTC(ed.y, ed.mo - 1, ed.da, 0, 0, 0));
            if (start > end) return res.status(400).json({ message: 'Ngày bắt đầu phải <= ngày kết thúc!' });
            for (let d = new Date(start); d <= end; d = new Date(d.getTime() + 86400000)) {
                dateList.push(`${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`);
            }
        } else if (mode === 'weekly') {
            const sd = parseISODateOnly(String(startDate || ''));
            const w = Number(weeks);
            const wd = Array.isArray(weekdays) ? weekdays.map(Number) : [];
            if (!sd) return res.status(400).json({ message: 'Ngày bắt đầu không hợp lệ!' });
            if (!Number.isFinite(w) || w <= 0 || w > 52) return res.status(400).json({ message: 'Số tuần không hợp lệ (1-52)!' });
            // weekdays: 1..7 (Mon..Sun)
            const set = new Set(wd.filter(x => Number.isFinite(x) && x >= 1 && x <= 7));
            if (set.size === 0) return res.status(400).json({ message: 'Chưa chọn thứ trong tuần!' });

            const start = new Date(Date.UTC(sd.y, sd.mo - 1, sd.da, 0, 0, 0));
            const end = new Date(start.getTime() + (w * 7 * 86400000) - 1);
            for (let d = new Date(start); d <= end; d = new Date(d.getTime() + 86400000)) {
                const jsDay = d.getUTCDay(); // 0 Sun..6 Sat
                const isoDay = jsDay === 0 ? 7 : jsDay; // 1..7
                if (set.has(isoDay)) {
                    dateList.push(`${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`);
                }
            }
        }

        // unique + remove source day to avoid accidental duplicate
        dateList = Array.from(new Set(dateList)).filter(Boolean);
        if (dateList.length === 0) return res.status(400).json({ message: 'Không có ngày nào để nhân bản!' });
        if (dateList.length > 120) return res.status(400).json({ message: 'Tối đa 120 chuyến mỗi lần nhân bản.' });

        const created = [];
        const skipped = [];

        for (const dateOnly of dateList) {
            const p = parseISODateOnly(dateOnly);
            if (!p) { skipped.push({ date: dateOnly, reason: 'invalid_date' }); continue; }
            const dep = new Date(p.y, p.mo - 1, p.da, hh, mm, ss, 0);
            const depSql = toSqlDateTime(dep);
            if (!depSql) { skipped.push({ date: dateOnly, reason: 'invalid_datetime' }); continue; }

            // tránh trùng theo (BusID + DepartureTime)
            const exists = await pool.request().query(`
                SELECT TOP 1 TripID FROM Trips WHERE BusID = ${s.BusID} AND DepartureTime = '${depSql}'
            `);
            if (exists.recordset && exists.recordset.length > 0) {
                skipped.push({ date: dateOnly, reason: 'conflict', tripId: exists.recordset[0].TripID });
                continue;
            }

            const driverVal = s.DriverID ? s.DriverID : 'NULL';
            const tripResult = await pool.request().query(`
                INSERT INTO Trips (RouteID, BusID, DriverID, DepartureTime, BasePrice, Status)
                OUTPUT INSERTED.TripID
                VALUES (${s.RouteID}, ${s.BusID}, ${driverVal}, '${depSql}', ${s.BasePrice}, 'Scheduled')
            `);
            const newTripId = tripResult.recordset[0].TripID;

            // seats based on capacity (same logic as add-trip)
            const capacity = Number(s.Capacity) || 0;
            const seatsPerFloor = Math.floor(capacity / 2);
            let insertSeatsQ = '';
            for (let i = 1; i <= seatsPerFloor; i++) {
                insertSeatsQ += `INSERT INTO Seats (TripID, SeatNumber, Layer) VALUES (${newTripId}, 'A${i}', 1);`;
                insertSeatsQ += `INSERT INTO Seats (TripID, SeatNumber, Layer) VALUES (${newTripId}, 'B${i}', 2);`;
            }
            if (insertSeatsQ) await pool.request().query(insertSeatsQ);

            created.push({ tripId: newTripId, departureTime: depSql });
        }

        res.json({
            message: `Đã nhân bản ${created.length} chuyến.`,
            created,
            skipped
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Lỗi nhân bản chuyến' });
    }
});

// Hủy / Cập nhật trạng thái chuyến
app.put('/api/operator/trips/:id/status', authenticateToken, requireRole(['BusOperator']), async (req, res) => {
    try {
        const { status } = req.body;
        const validStatuses = ['Scheduled', 'OnGoing', 'Completed', 'Cancelled'];
        if (!validStatuses.includes(status)) return res.status(400).json({ message: 'Trạng thái không hợp lệ!' });

        const pool = await poolPromise;
        const op = await pool.request().query(`SELECT OperatorID FROM BusOperators WHERE UserID = ${req.user.id}`);
        const operatorId = op.recordset[0].OperatorID;

        // Kiểm tra chuyến thuộc operator
        const check = await pool.request().query(`
            SELECT t.TripID FROM Trips t JOIN Buses b ON t.BusID = b.BusID
            WHERE t.TripID = ${req.params.id} AND b.OperatorID = ${operatorId}
        `);
        if (!check.recordset || check.recordset.length === 0) return res.status(403).json({ message: 'Chuyến không thuộc quyền quản lý!' });

        await pool.request().query(`UPDATE Trips SET Status = '${status}' WHERE TripID = ${req.params.id}`);
        res.json({ message: 'Cập nhật trạng thái chuyến thành công!' });
    } catch (err) {
        res.status(500).json({ message: 'Lỗi cập nhật' });
    }
});

// Lấy danh sách xe của operator
app.get('/api/operator/buses', authenticateToken, requireRole(['BusOperator']), async (req, res) => {
    try {
        const pool = await poolPromise;
        const op = await pool.request().query(`SELECT OperatorID FROM BusOperators WHERE UserID = ${req.user.id}`);
        if (!op.recordset || op.recordset.length === 0) return res.status(403).json({ message: 'Not Operator' });

        const operatorId = op.recordset[0].OperatorID;
        const result = await pool.request().query(`
            SELECT * FROM Buses WHERE OperatorID = ${operatorId} AND IsActive = 1 ORDER BY BusID DESC
        `);
        res.json(result.recordset || []);
    } catch (err) {
        res.status(500).json({ message: 'Lỗi server' });
    }
});

// Thêm xe mới
app.post('/api/operator/buses', authenticateToken, requireRole(['BusOperator']), async (req, res) => {
    try {
        const { licensePlate, busType, capacity, amenities } = req.body;
        if (!licensePlate || !busType || !capacity) return res.status(400).json({ message: 'Thiếu thông tin xe!' });

        const pool = await poolPromise;
        const op = await pool.request().query(`SELECT OperatorID, IsApproved FROM BusOperators WHERE UserID = ${req.user.id}`);
        if (!op.recordset || op.recordset.length === 0) return res.status(403).json({ message: 'Không tìm thấy nhà xe!' });
        if (!op.recordset[0].IsApproved) return res.status(403).json({ message: 'Nhà xe chưa được duyệt! Vui lòng chờ Admin phê duyệt.' });

        const operatorId = op.recordset[0].OperatorID;

        await pool.request().query(`
            INSERT INTO Buses (OperatorID, LicensePlate, BusType, Capacity, Amenities)
            VALUES (${operatorId}, '${licensePlate}', N'${busType}', ${capacity}, N'${amenities || ''}')
        `);

        res.status(201).json({ message: 'Thêm xe thành công!' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Lỗi thêm xe (biển số có thể đã tồn tại)' });
    }
});

// Lấy danh sách tuyến
app.get('/api/operator/routes', authenticateToken, requireRole(['BusOperator']), async (req, res) => {
    try {
        const pool = await poolPromise;
        const op = await pool.request().query(`SELECT OperatorID FROM BusOperators WHERE UserID = ${req.user.id}`);
        if (!op.recordset || op.recordset.length === 0) return res.status(403).json({ message: 'Not Operator' });

        const operatorId = op.recordset[0].OperatorID;
        const result = await pool.request().query(`
            SELECT r.*, COUNT(t.TripID) as TripCount
            FROM Routes r
            LEFT JOIN Trips t ON r.RouteID = t.RouteID
            WHERE r.OperatorID = ${operatorId}
            GROUP BY r.RouteID, r.OperatorID, r.Origin, r.Destination, r.DistanceKM, r.EstimatedDuration
            ORDER BY r.RouteID DESC
        `);
        res.json(result.recordset || []);
    } catch (err) {
        res.status(500).json({ message: 'Lỗi server' });
    }
});

// Thêm tuyến mới
app.post('/api/operator/routes', authenticateToken, requireRole(['BusOperator']), async (req, res) => {
    try {
        const { origin, destination, distanceKm, estimatedDuration } = req.body;
        if (!origin || !destination) return res.status(400).json({ message: 'Thiếu điểm đi hoặc điểm đến!' });

        const pool = await poolPromise;
        const op = await pool.request().query(`SELECT OperatorID, IsApproved FROM BusOperators WHERE UserID = ${req.user.id}`);
        if (!op.recordset || op.recordset.length === 0) return res.status(403).json({ message: 'Không tìm thấy nhà xe!' });
        if (!op.recordset[0].IsApproved) return res.status(403).json({ message: 'Nhà xe chưa được duyệt!' });

        const operatorId = op.recordset[0].OperatorID;
        const dist = distanceKm || 0;
        const dur = estimatedDuration || '08:00:00';

        const routeResult = await pool.request().query(`
            INSERT INTO Routes (OperatorID, Origin, Destination, DistanceKM, EstimatedDuration)
            OUTPUT INSERTED.RouteID
            VALUES (${operatorId}, N'${origin}', N'${destination}', ${dist}, '${dur}')
        `);

        res.status(201).json({ message: 'Thêm tuyến thành công!', routeId: routeResult.recordset[0].RouteID });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Lỗi thêm tuyến' });
    }
});

// Lấy danh sách tài xế của operator
app.get('/api/operator/drivers', authenticateToken, requireRole(['BusOperator']), async (req, res) => {
    try {
        const pool = await poolPromise;
        // Lấy tất cả tài xế trong hệ thống (có thể phân công)
        const result = await pool.request().query(`
            SELECT UserID, FullName, Phone, Email FROM Users WHERE Role = 'Driver' AND IsActive = 1
        `);
        res.json(result.recordset || []);
    } catch (err) {
        res.status(500).json({ message: 'Lỗi server' });
    }
});

// Báo cáo doanh thu operator theo tháng
app.get('/api/operator/revenue', authenticateToken, requireRole(['BusOperator']), async (req, res) => {
    try {
        const pool = await poolPromise;
        const op = await pool.request().query(`SELECT OperatorID FROM BusOperators WHERE UserID = ${req.user.id}`);
        if (!op.recordset || op.recordset.length === 0) return res.status(403).json({ message: 'Not Operator' });

        const operatorId = op.recordset[0].OperatorID;
        const result = await pool.request().query(`
            SELECT
                YEAR(b.CreatedAt) as Year,
                MONTH(b.CreatedAt) as Month,
                COUNT(DISTINCT b.BookingID) as BookingCount,
                SUM(b.TotalPrice) as TotalRevenue
            FROM Bookings b
            JOIN Trips t ON b.TripID = t.TripID
            JOIN Buses bus ON t.BusID = bus.BusID
            WHERE bus.OperatorID = ${operatorId} AND b.PaymentStatus = 'Completed'
            GROUP BY YEAR(b.CreatedAt), MONTH(b.CreatedAt)
            ORDER BY Year DESC, Month DESC
        `);
        res.json(result.recordset || []);
    } catch (err) {
        res.status(500).json({ message: 'Lỗi server' });
    }
});

// Báo cáo doanh thu theo chuyến / xe / ngày, có lọc khoảng thời gian
app.get('/api/operator/revenue/report', authenticateToken, requireRole(['BusOperator']), async (req, res) => {
    try {
        const groupBy = String(req.query.groupBy || 'trip'); // trip | bus | day
        const from = String(req.query.from || '');
        const to = String(req.query.to || '');

        const pool = await poolPromise;
        const op = await pool.request().query(`SELECT OperatorID FROM BusOperators WHERE UserID = ${req.user.id}`);
        if (!op.recordset || op.recordset.length === 0) return res.status(403).json({ message: 'Not Operator' });
        const operatorId = op.recordset[0].OperatorID;

        const hasFrom = !!parseISODateOnly(from);
        const hasTo = !!parseISODateOnly(to);
        const fromSql = hasFrom ? `${from} 00:00:00` : null;
        const toSql = hasTo ? `${to} 23:59:59` : null;

        let dateFilter = '';
        if (fromSql) dateFilter += ` AND b.CreatedAt >= '${fromSql}'`;
        if (toSql) dateFilter += ` AND b.CreatedAt <= '${toSql}'`;

        if (groupBy === 'bus') {
            const result = await pool.request().query(`
                SELECT
                    bus.BusID,
                    bus.LicensePlate,
                    bus.BusType,
                    COUNT(DISTINCT t.TripID) as TripCount,
                    COUNT(DISTINCT b.BookingID) as BookingCount,
                    ISNULL(SUM(b.TotalPrice), 0) as TotalRevenue
                FROM Bookings b
                JOIN Trips t ON b.TripID = t.TripID
                JOIN Buses bus ON t.BusID = bus.BusID
                WHERE bus.OperatorID = ${operatorId}
                  AND b.PaymentStatus = 'Completed'
                  ${dateFilter}
                GROUP BY bus.BusID, bus.LicensePlate, bus.BusType
                ORDER BY TotalRevenue DESC
            `);
            return res.json(result.recordset || []);
        }

        if (groupBy === 'day') {
            const result = await pool.request().query(`
                SELECT
                    CAST(b.CreatedAt AS DATE) as Day,
                    COUNT(DISTINCT b.BookingID) as BookingCount,
                    ISNULL(SUM(b.TotalPrice), 0) as TotalRevenue
                FROM Bookings b
                JOIN Trips t ON b.TripID = t.TripID
                JOIN Buses bus ON t.BusID = bus.BusID
                WHERE bus.OperatorID = ${operatorId}
                  AND b.PaymentStatus = 'Completed'
                  ${dateFilter}
                GROUP BY CAST(b.CreatedAt AS DATE)
                ORDER BY Day DESC
            `);
            return res.json(result.recordset || []);
        }

        // default: groupBy trip
        const result = await pool.request().query(`
            SELECT
                t.TripID,
                t.DepartureTime,
                r.Origin,
                r.Destination,
                bus.LicensePlate,
                bus.BusType,
                COUNT(DISTINCT b.BookingID) as BookingCount,
                ISNULL(SUM(b.TotalPrice), 0) as TotalRevenue
            FROM Bookings b
            JOIN Trips t ON b.TripID = t.TripID
            JOIN Routes r ON t.RouteID = r.RouteID
            JOIN Buses bus ON t.BusID = bus.BusID
            WHERE bus.OperatorID = ${operatorId}
              AND b.PaymentStatus = 'Completed'
              ${dateFilter}
            GROUP BY t.TripID, t.DepartureTime, r.Origin, r.Destination, bus.LicensePlate, bus.BusType
            ORDER BY TotalRevenue DESC
        `);
        res.json(result.recordset || []);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Lỗi báo cáo doanh thu' });
    }
});

// ==========================================
// 7. PHÂN HỆ ADMIN
// ==========================================

// Admin: Lấy tất cả booking
app.get('/api/admin/bookings', authenticateToken, requireRole(['Admin']), async (req, res) => {
    try {
        const { page = 1, limit = 20, status } = req.query;
        const offset = (page - 1) * limit;
        const pool = await poolPromise;

        let whereClause = '';
        if (status) whereClause = `WHERE b.PaymentStatus = '${status}'`;

        const result = await pool.request().query(`
            SELECT b.BookingID, b.TotalPrice, b.PaymentMethod, b.PaymentStatus,
                   b.BookingStatus, b.QRCode, b.CreatedAt,
                   u.FullName as PassengerName, u.Phone as PassengerPhone,
                   r.Origin, r.Destination, t.DepartureTime,
                   o.CompanyName
            FROM Bookings b
            JOIN Users u ON b.UserID = u.UserID
            JOIN Trips t ON b.TripID = t.TripID
            JOIN Routes r ON t.RouteID = r.RouteID
            JOIN Buses bus ON t.BusID = bus.BusID
            JOIN BusOperators o ON bus.OperatorID = o.OperatorID
            ${whereClause}
            ORDER BY b.CreatedAt DESC
            OFFSET ${offset} ROWS FETCH NEXT ${limit} ROWS ONLY
        `);
        res.json(result.recordset || []);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Lỗi server' });
    }
});

// Admin: Lấy danh sách nhà xe chờ duyệt
app.get('/api/admin/operators', authenticateToken, requireRole(['Admin']), async (req, res) => {
    try {
        const pool = await poolPromise;
        const result = await pool.request().query(`
            SELECT o.OperatorID, o.CompanyName, o.Description, o.IsApproved, o.IsLocked, o.Rating,
                   u.FullName, u.Email, u.Phone, u.CreatedAt,
                   (SELECT COUNT(*) FROM Buses WHERE OperatorID = o.OperatorID) as BusCount,
                   (SELECT COUNT(*) FROM Trips t JOIN Buses b ON t.BusID = b.BusID WHERE b.OperatorID = o.OperatorID) as TripCount
            FROM BusOperators o
            JOIN Users u ON o.UserID = u.UserID
            ORDER BY o.IsApproved ASC, u.CreatedAt DESC
        `);
        res.json(result.recordset || []);
    } catch (err) {
        res.status(500).json({ message: 'Lỗi server' });
    }
});

// Admin: Duyệt / Từ chối nhà xe
app.put('/api/admin/operators/:id/approve', authenticateToken, requireRole(['Admin']), async (req, res) => {
    try {
        const { approve } = req.body; // true/false
        const pool = await poolPromise;
        await pool.request().query(`
            UPDATE BusOperators SET IsApproved = ${approve ? 1 : 0} WHERE OperatorID = ${req.params.id}
        `);
        res.json({ message: approve ? 'Đã duyệt nhà xe!' : 'Đã từ chối nhà xe!' });
    } catch (err) {
        res.status(500).json({ message: 'Lỗi server' });
    }
});

// Admin: Khóa / Mở khóa nhà xe
app.put('/api/admin/operators/:id/lock', authenticateToken, requireRole(['Admin']), async (req, res) => {
    try {
        const { lock } = req.body;
        const pool = await poolPromise;
        await pool.request().query(`
            UPDATE BusOperators SET IsLocked = ${lock ? 1 : 0} WHERE OperatorID = ${req.params.id}
        `);
        res.json({ message: lock ? 'Đã khóa nhà xe!' : 'Đã mở khóa nhà xe!' });
    } catch (err) {
        res.status(500).json({ message: 'Lỗi server' });
    }
});

// Admin: Lấy all users
app.get('/api/admin/users', authenticateToken, requireRole(['Admin']), async (req, res) => {
    try {
        const pool = await poolPromise;
        const result = await pool.request().query(`
            SELECT UserID, FullName, Email, Phone, Role, IsActive, CreatedAt FROM Users ORDER BY CreatedAt DESC
        `);
        res.json(result.recordset || []);
    } catch (err) {
        res.status(500).json({ message: 'Lỗi server' });
    }
});

// Admin: Toggle trạng thái user
app.put('/api/admin/users/:id/toggle', authenticateToken, requireRole(['Admin']), async (req, res) => {
    try {
        const pool = await poolPromise;
        await pool.request().query(`
            UPDATE Users SET IsActive = CASE WHEN IsActive = 1 THEN 0 ELSE 1 END WHERE UserID = ${req.params.id}
        `);
        res.json({ message: 'Cập nhật trạng thái người dùng thành công!' });
    } catch (err) {
        res.status(500).json({ message: 'Lỗi server' });
    }
});

// Admin: Thống kê tổng quan
app.get('/api/admin/stats', authenticateToken, requireRole(['Admin']), async (req, res) => {
    try {
        const pool = await poolPromise;
        const statsQ = `
            SELECT
                (SELECT COUNT(*) FROM Users WHERE Role = 'Passenger') as TotalPassengers,
                (SELECT COUNT(*) FROM Users WHERE Role = 'BusOperator') as TotalOperators,
                (SELECT COUNT(*) FROM BusOperators WHERE IsApproved = 0) as PendingOperators,
                (SELECT COUNT(*) FROM Trips WHERE Status = 'Scheduled') as ActiveTrips,
                (SELECT COUNT(*) FROM Bookings WHERE PaymentStatus = 'Completed') as TotalBookings,
                (SELECT ISNULL(SUM(TotalPrice), 0) FROM Bookings WHERE PaymentStatus = 'Completed') as TotalRevenue,
                (SELECT COUNT(*) FROM Bookings WHERE PaymentStatus = 'Completed' AND CAST(CreatedAt AS DATE) = CAST(GETDATE() AS DATE)) as TodayBookings,
                (SELECT ISNULL(SUM(TotalPrice), 0) FROM Bookings WHERE PaymentStatus = 'Completed' AND CAST(CreatedAt AS DATE) = CAST(GETDATE() AS DATE)) as TodayRevenue
        `;
        const result = await pool.request().query(statsQ);
        res.json(result.recordset[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Lỗi server' });
    }
});

// Admin: Doanh thu theo tháng
app.get('/api/admin/revenue/monthly', authenticateToken, requireRole(['Admin']), async (req, res) => {
    try {
        const pool = await poolPromise;
        const result = await pool.request().query(`
            SELECT
                YEAR(CreatedAt) as Year,
                MONTH(CreatedAt) as Month,
                COUNT(*) as BookingCount,
                SUM(TotalPrice) as Revenue
            FROM Bookings
            WHERE PaymentStatus = 'Completed'
            GROUP BY YEAR(CreatedAt), MONTH(CreatedAt)
            ORDER BY Year DESC, Month DESC
        `);
        res.json(result.recordset || []);
    } catch (err) {
        res.status(500).json({ message: 'Lỗi server' });
    }
});

// Catch all HTML
app.use((req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start Server
app.listen(port, () => {
    console.log(`✅ VeXeNhanh API Server đang chạy trên cổng ${port}`);
    console.log(`🌐 Truy cập: http://localhost:${port}`);
});
