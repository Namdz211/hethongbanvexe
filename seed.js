/**
 * seed.js - Thêm dữ liệu mẫu (Phiên bản tương thích schema mới)
 */
require('dotenv').config();
const { poolPromise } = require('./db');
const bcrypt = require('bcryptjs');

async function seed() {
    console.log('\n🌱 Bắt đầu seed dữ liệu...\n');
    const pool = await poolPromise;
    const pwd = await bcrypt.hash('hash123', 10);

    try {
        console.log('👤 Thêm Users...');
        const users = [
            { name: 'Quản Trị Viên', email: 'admin@vexenhanh.vn', phone: '0999999999', role: 'Admin' },
            { name: 'Nguyễn Văn An', email: 'an.nguyen@gmail.com', phone: '0901234567', role: 'Passenger' },
            { name: 'Trần Thị Mai', email: 'mai.tran@gmail.com', phone: '0902111222', role: 'Passenger' },
            { name: 'Phương Trang Corp', email: 'phuongtrang@vexe.vn', phone: '19006067', role: 'BusOperator' },
            { name: 'Trần Văn Lái', email: 'taixe@vexe.vn', phone: '0911222333', role: 'Driver' }
        ];
        const userIds = {};
        for (const u of users) {
            const r = await pool.request().query(
                `INSERT INTO Users (FullName, Email, Phone, PasswordHash, Role) 
                 OUTPUT INSERTED.UserID 
                 VALUES (N'${u.name}', '${u.email}', '${u.phone}', '${pwd}', '${u.role}')`
            );
            userIds[u.phone] = r.recordset[0].UserID;
        }

        console.log('🏢 Thêm Nhà xe...');
        const opRes = await pool.request().query(
            `INSERT INTO BusOperators (UserID, CompanyName, Description, IsApproved, Rating) 
             OUTPUT INSERTED.OperatorID 
             VALUES (${userIds['19006067']}, N'Phương Trang', N'Chất lượng là danh dự', 1, 4.8)`
        );
        const opId = opRes.recordset[0].OperatorID;

        console.log('🚌 Thêm Xe...');
        const buses = [
            { plate: '51B-12345', type: 'Giường nằm', cap: 34 },
            { plate: '51B-67890', type: 'Limousine', cap: 20 }
        ];
        const busIds = {};
        for (const b of buses) {
            const r = await pool.request().query(
                `INSERT INTO Buses (OperatorID, LicensePlate, BusType, Capacity) 
                 OUTPUT INSERTED.BusID 
                 VALUES (${opId}, '${b.plate}', N'${b.type}', ${b.cap})`
            );
            busIds[b.plate] = { id: r.recordset[0].BusID, cap: b.cap };
        }

        console.log('🗺️  Thêm Tuyến...');
        const rtRes = await pool.request().query(
            `INSERT INTO Routes (OperatorID, Origin, Destination, DistanceKM, EstimatedDuration) 
             OUTPUT INSERTED.RouteID 
             VALUES (${opId}, N'TP. Hồ Chí Minh', N'Đà Lạt', 300, '06:00:00')`
        );
        const routeId = rtRes.recordset[0].RouteID;

        console.log('🚀 Thêm Chuyến...');
        const now = new Date();
        const trips = [
            { h: 8,  b: '51B-12345', p: 250000 },
            { h: 22, b: '51B-67890', p: 450000 }
        ];

        for (const t of trips) {
            const dep = new Date(now);
            dep.setHours(t.h, 0, 0, 0);
            const depStr = dep.toISOString().replace('T', ' ').substring(0, 19);
            const r = await pool.request().query(
                `INSERT INTO Trips (RouteID, BusID, DriverID, DepartureTime, BasePrice, Status) 
                 OUTPUT INSERTED.TripID 
                 VALUES (${routeId}, ${busIds[t.b].id}, ${userIds['0911222333']}, '${depStr}', ${t.p}, 'Scheduled')`
            );
            const tripId = r.recordset[0].TripID;

            // GHẾ
            const cap = busIds[t.b].cap;
            let rows = [];
            for (let i = 1; i <= cap; i++) {
                const layer = i <= Math.ceil(cap / 2) ? 1 : 2;
                const sn = (layer === 1 ? 'A' : 'B') + (i - (layer === 2 ? Math.ceil(cap / 2) : 0));
                rows.push(`(${tripId}, '${sn}', ${layer}, 'Available')`);
            }
            await pool.request().query(`INSERT INTO Seats (TripID, SeatNumber, Layer, Status) VALUES ${rows.join(',')}`);
        }

        console.log('\n✅ SEED THÀNH CÔNG RỰC RỠ!\n');
        process.exit(0);
    } catch (err) {
        console.error('\n❌ Lỗi:', err);
        process.exit(1);
    }
}
seed();
