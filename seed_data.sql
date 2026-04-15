-- =========================================================
-- SEED DATA SCRIPT v2 - VeXeNhanh
-- Tương thích SQL Server 2016+
-- =========================================================
USE BusBookingDB;
GO

-- Xóa dữ liệu giữ chỗ tạm trước (nếu cần)
-- EXEC sp_MSforeachtable "ALTER TABLE ? NOCHECK CONSTRAINT ALL"

-- =========================================================
-- THÊM TÀI KHOẢN NGƯỜI DÙNG MẪU
-- =========================================================
-- Check trùng trước khi insert
IF NOT EXISTS (SELECT 1 FROM Users WHERE Phone = '0902111222')
    INSERT INTO Users (FullName, Email, Phone, PasswordHash, Role)
    VALUES (N'Trần Thị Mai', 'mai.tran@gmail.com', '0902111222', 'hash123', 'Passenger');

IF NOT EXISTS (SELECT 1 FROM Users WHERE Phone = '0903222333')
    INSERT INTO Users (FullName, Email, Phone, PasswordHash, Role)
    VALUES (N'Nguyễn Hoàng Nam', 'nam.nguyen@gmail.com', '0903222333', 'hash123', 'Passenger');

IF NOT EXISTS (SELECT 1 FROM Users WHERE Phone = '0904333444')
    INSERT INTO Users (FullName, Email, Phone, PasswordHash, Role)
    VALUES (N'Lê Văn Hùng', 'hung.le@gmail.com', '0904333444', 'hash123', 'Passenger');

IF NOT EXISTS (SELECT 1 FROM Users WHERE Phone = '0905444555')
    INSERT INTO Users (FullName, Email, Phone, PasswordHash, Role)
    VALUES (N'Phạm Thị Lan', 'lan.pham@gmail.com', '0905444555', 'hash123', 'Passenger');

IF NOT EXISTS (SELECT 1 FROM Users WHERE Phone = '0906555666')
    INSERT INTO Users (FullName, Email, Phone, PasswordHash, Role)
    VALUES (N'Võ Minh Khoa', 'khoa.vo@gmail.com', '0906555666', 'hash123', 'Passenger');

IF NOT EXISTS (SELECT 1 FROM Users WHERE Phone = '19001234')
    INSERT INTO Users (FullName, Email, Phone, PasswordHash, Role)
    VALUES (N'Thành Bưởi Corp', 'thanhbuoi@vexe.vn', '19001234', 'hash123', 'BusOperator');

IF NOT EXISTS (SELECT 1 FROM Users WHERE Phone = '19002345')
    INSERT INTO Users (FullName, Email, Phone, PasswordHash, Role)
    VALUES (N'Kumho Samco Corp', 'kumho@vexe.vn', '19002345', 'hash123', 'BusOperator');

IF NOT EXISTS (SELECT 1 FROM Users WHERE Phone = '19003456')
    INSERT INTO Users (FullName, Email, Phone, PasswordHash, Role)
    VALUES (N'Hoàng Long Corp', 'hoanglong@vexe.vn', '19003456', 'hash123', 'BusOperator');

IF NOT EXISTS (SELECT 1 FROM Users WHERE Phone = '0921111222')
    INSERT INTO Users (FullName, Email, Phone, PasswordHash, Role)
    VALUES (N'Nguyễn Văn Tốc', 'toc.nguyen@gmail.com', '0921111222', 'hash123', 'Driver');

IF NOT EXISTS (SELECT 1 FROM Users WHERE Phone = '0922222333')
    INSERT INTO Users (FullName, Email, Phone, PasswordHash, Role)
    VALUES (N'Trần Quốc Dũng', 'dung.tran@gmail.com', '0922222333', 'hash123', 'Driver');
GO

-- =========================================================
-- THÊM NHÀ XE MỚI
-- =========================================================
DECLARE @TBUserID INT = (SELECT UserID FROM Users WHERE Phone = '19001234');
DECLARE @KHUserID INT = (SELECT UserID FROM Users WHERE Phone = '19002345');
DECLARE @HLUserID INT = (SELECT UserID FROM Users WHERE Phone = '19003456');

IF NOT EXISTS (SELECT 1 FROM BusOperators WHERE CompanyName = N'Thành Bưởi')
    INSERT INTO BusOperators (UserID, CompanyName, Description, IsApproved, Rating)
    VALUES (@TBUserID, N'Thành Bưởi', N'Chuyên tuyến TP.HCM - Đà Nẵng, Huế, Hội An uy tín 20 năm', 1, 4.6);

IF NOT EXISTS (SELECT 1 FROM BusOperators WHERE CompanyName = N'Kumho Samco')
    INSERT INTO BusOperators (UserID, CompanyName, Description, IsApproved, Rating)
    VALUES (@KHUserID, N'Kumho Samco', N'Xe khách chất lượng cao chuẩn Hàn Quốc, tuyến Bắc - Nam', 1, 4.7);

IF NOT EXISTS (SELECT 1 FROM BusOperators WHERE CompanyName = N'Hoàng Long')
    INSERT INTO BusOperators (UserID, CompanyName, Description, IsApproved, Rating)
    VALUES (@HLUserID, N'Hoàng Long', N'Nhà xe lớn nhất tuyến Hà Nội - TP.HCM với hơn 200 đầu xe', 1, 4.5);
GO

-- =========================================================
-- THÊM XE
-- =========================================================
DECLARE @OpTB INT = (SELECT OperatorID FROM BusOperators WHERE CompanyName = N'Thành Bưởi');
DECLARE @OpKH INT = (SELECT OperatorID FROM BusOperators WHERE CompanyName = N'Kumho Samco');
DECLARE @OpHL INT = (SELECT OperatorID FROM BusOperators WHERE CompanyName = N'Hoàng Long');

IF NOT EXISTS (SELECT 1 FROM Buses WHERE LicensePlate = '43B-11111')
    INSERT INTO Buses (OperatorID, LicensePlate, BusType, Capacity, Amenities)
    VALUES (@OpTB, '43B-11111', N'Limousine', 20, N'WiFi, Ghế massage, Màn hình HD, Nước uống, Chăn ấm');

IF NOT EXISTS (SELECT 1 FROM Buses WHERE LicensePlate = '43B-22222')
    INSERT INTO Buses (OperatorID, LicensePlate, BusType, Capacity, Amenities)
    VALUES (@OpTB, '43B-22222', N'Giường nằm', 34, N'WiFi, Nước uống, Chăn ấm, USB sạc');

IF NOT EXISTS (SELECT 1 FROM Buses WHERE LicensePlate = '43B-33333')
    INSERT INTO Buses (OperatorID, LicensePlate, BusType, Capacity, Amenities)
    VALUES (@OpTB, '43B-33333', N'Ghế ngồi', 45, N'WiFi, Điều hòa, Nước uống');

IF NOT EXISTS (SELECT 1 FROM Buses WHERE LicensePlate = '51C-44444')
    INSERT INTO Buses (OperatorID, LicensePlate, BusType, Capacity, Amenities)
    VALUES (@OpKH, '51C-44444', N'Limousine', 20, N'WiFi tốc độ cao, Massage, Ổ điện 220V, Đồ ăn nhẹ');

IF NOT EXISTS (SELECT 1 FROM Buses WHERE LicensePlate = '51C-55555')
    INSERT INTO Buses (OperatorID, LicensePlate, BusType, Capacity, Amenities)
    VALUES (@OpKH, '51C-55555', N'Giường đôi', 28, N'Giường đôi riêng tư, WiFi, Màn hình cá nhân');

IF NOT EXISTS (SELECT 1 FROM Buses WHERE LicensePlate = '51C-66666')
    INSERT INTO Buses (OperatorID, LicensePlate, BusType, Capacity, Amenities)
    VALUES (@OpKH, '51C-66666', N'Cabin', 34, N'Cabin riêng, WiFi, Điều hòa, Chăn ấm');

IF NOT EXISTS (SELECT 1 FROM Buses WHERE LicensePlate = '29B-77777')
    INSERT INTO Buses (OperatorID, LicensePlate, BusType, Capacity, Amenities)
    VALUES (@OpHL, '29B-77777', N'Giường nằm', 40, N'WiFi, Nước uống, Chăn ấm, USB sạc, Điều hòa');

IF NOT EXISTS (SELECT 1 FROM Buses WHERE LicensePlate = '29B-88888')
    INSERT INTO Buses (OperatorID, LicensePlate, BusType, Capacity, Amenities)
    VALUES (@OpHL, '29B-88888', N'Ghế ngồi', 45, N'WiFi, Điều hòa, Nước uống');
GO

-- =========================================================
-- THÊM TUYẾN ĐƯỜNG
-- =========================================================
DECLARE @OpTB2 INT = (SELECT OperatorID FROM BusOperators WHERE CompanyName = N'Thành Bưởi');
DECLARE @OpKH2 INT = (SELECT OperatorID FROM BusOperators WHERE CompanyName = N'Kumho Samco');
DECLARE @OpHL2 INT = (SELECT OperatorID FROM BusOperators WHERE CompanyName = N'Hoàng Long');

IF NOT EXISTS (SELECT 1 FROM Routes WHERE OperatorID = @OpTB2 AND Destination = N'Đà Nẵng')
    INSERT INTO Routes (OperatorID, Origin, Destination, DistanceKM, EstimatedDuration)
    VALUES (@OpTB2, N'TP. Hồ Chí Minh', N'Đà Nẵng', 960, '16:00:00');

IF NOT EXISTS (SELECT 1 FROM Routes WHERE OperatorID = @OpTB2 AND Destination = N'Hội An')
    INSERT INTO Routes (OperatorID, Origin, Destination, DistanceKM, EstimatedDuration)
    VALUES (@OpTB2, N'TP. Hồ Chí Minh', N'Hội An', 1000, '17:00:00');

IF NOT EXISTS (SELECT 1 FROM Routes WHERE OperatorID = @OpTB2 AND Destination = N'Quy Nhơn')
    INSERT INTO Routes (OperatorID, Origin, Destination, DistanceKM, EstimatedDuration)
    VALUES (@OpTB2, N'TP. Hồ Chí Minh', N'Quy Nhơn', 650, '12:00:00');

IF NOT EXISTS (SELECT 1 FROM Routes WHERE OperatorID = @OpKH2 AND Destination = N'Hà Nội')
    INSERT INTO Routes (OperatorID, Origin, Destination, DistanceKM, EstimatedDuration)
    VALUES (@OpKH2, N'TP. Hồ Chí Minh', N'Hà Nội', 1700, '30:00:00');

IF NOT EXISTS (SELECT 1 FROM Routes WHERE OperatorID = @OpKH2 AND Destination = N'Huế')
    INSERT INTO Routes (OperatorID, Origin, Destination, DistanceKM, EstimatedDuration)
    VALUES (@OpKH2, N'TP. Hồ Chí Minh', N'Huế', 1050, '18:00:00');

IF NOT EXISTS (SELECT 1 FROM Routes WHERE OperatorID = @OpKH2 AND Destination = N'Nha Trang')
    INSERT INTO Routes (OperatorID, Origin, Destination, DistanceKM, EstimatedDuration)
    VALUES (@OpKH2, N'TP. Hồ Chí Minh', N'Nha Trang', 440, '08:00:00');

IF NOT EXISTS (SELECT 1 FROM Routes WHERE OperatorID = @OpHL2 AND Destination = N'TP. Hồ Chí Minh')
    INSERT INTO Routes (OperatorID, Origin, Destination, DistanceKM, EstimatedDuration)
    VALUES (@OpHL2, N'Hà Nội', N'TP. Hồ Chí Minh', 1700, '30:00:00');

IF NOT EXISTS (SELECT 1 FROM Routes WHERE OperatorID = @OpHL2 AND Destination = N'Đà Nẵng')
    INSERT INTO Routes (OperatorID, Origin, Destination, DistanceKM, EstimatedDuration)
    VALUES (@OpHL2, N'Hà Nội', N'Đà Nẵng', 760, '14:00:00');

IF NOT EXISTS (SELECT 1 FROM Routes WHERE OperatorID = @OpHL2 AND Destination = N'Vinh')
    INSERT INTO Routes (OperatorID, Origin, Destination, DistanceKM, EstimatedDuration)
    VALUES (@OpHL2, N'Hà Nội', N'Vinh', 290, '05:00:00');
GO

-- =========================================================
-- THÊM CHUYẾN XE
-- =========================================================
DECLARE @OpTB3  INT = (SELECT OperatorID FROM BusOperators WHERE CompanyName = N'Thành Bưởi');
DECLARE @OpKH3  INT = (SELECT OperatorID FROM BusOperators WHERE CompanyName = N'Kumho Samco');
DECLARE @OpHL3  INT = (SELECT OperatorID FROM BusOperators WHERE CompanyName = N'Hoàng Long');
DECLARE @Op1    INT = (SELECT OperatorID FROM BusOperators WHERE CompanyName = N'Phương Trang');

DECLARE @BusTB1 INT = (SELECT BusID FROM Buses WHERE LicensePlate = '43B-11111');
DECLARE @BusTB2 INT = (SELECT BusID FROM Buses WHERE LicensePlate = '43B-22222');
DECLARE @BusTB3 INT = (SELECT BusID FROM Buses WHERE LicensePlate = '43B-33333');
DECLARE @BusKH1 INT = (SELECT BusID FROM Buses WHERE LicensePlate = '51C-44444');
DECLARE @BusKH2 INT = (SELECT BusID FROM Buses WHERE LicensePlate = '51C-55555');
DECLARE @BusKH3 INT = (SELECT BusID FROM Buses WHERE LicensePlate = '51C-66666');
DECLARE @BusHL1 INT = (SELECT BusID FROM Buses WHERE LicensePlate = '29B-77777');
DECLARE @BusHL2 INT = (SELECT BusID FROM Buses WHERE LicensePlate = '29B-88888');
DECLARE @BusPT1 INT = (SELECT MIN(BusID) FROM Buses WHERE OperatorID = @Op1);
DECLARE @BusPT2 INT = (SELECT MAX(BusID) FROM Buses WHERE OperatorID = @Op1);

DECLARE @RTB_DN  INT = (SELECT RouteID FROM Routes WHERE OperatorID = @OpTB3 AND Destination = N'Đà Nẵng');
DECLARE @RTB_QN  INT = (SELECT RouteID FROM Routes WHERE OperatorID = @OpTB3 AND Destination = N'Quy Nhơn');
DECLARE @RTB_HA  INT = (SELECT RouteID FROM Routes WHERE OperatorID = @OpTB3 AND Destination = N'Hội An');
DECLARE @RKH_HN  INT = (SELECT RouteID FROM Routes WHERE OperatorID = @OpKH3 AND Destination = N'Hà Nội');
DECLARE @RKH_HUE INT = (SELECT RouteID FROM Routes WHERE OperatorID = @OpKH3 AND Destination = N'Huế');
DECLARE @RKH_NT  INT = (SELECT RouteID FROM Routes WHERE OperatorID = @OpKH3 AND Destination = N'Nha Trang');
DECLARE @RHL_HCM INT = (SELECT RouteID FROM Routes WHERE OperatorID = @OpHL3 AND Destination = N'TP. Hồ Chí Minh');
DECLARE @RHL_DN  INT = (SELECT RouteID FROM Routes WHERE OperatorID = @OpHL3 AND Destination = N'Đà Nẵng');
DECLARE @RHL_VN  INT = (SELECT RouteID FROM Routes WHERE OperatorID = @OpHL3 AND Destination = N'Vinh');

DECLARE @RPT_DL  INT = (SELECT TOP 1 RouteID FROM Routes WHERE OperatorID = @Op1 AND Destination = N'Đà Lạt');
DECLARE @RPT_NT  INT = (SELECT TOP 1 RouteID FROM Routes WHERE OperatorID = @Op1 AND Destination = N'Nha Trang');

DECLARE @DrvToc  INT = (SELECT UserID FROM Users WHERE Phone = '0921111222');
DECLARE @DrvDung INT = (SELECT UserID FROM Users WHERE Phone = '0922222333');
DECLARE @DrvDef  INT = (SELECT UserID FROM Users WHERE Phone = '0911222333');

DECLARE @BaseToday DATETIME = CAST(CAST(GETDATE() AS DATE) AS DATETIME);

-- == Thành Bưởi: HCM -> Đà Nẵng ==
INSERT INTO Trips (RouteID, BusID, DriverID, DepartureTime, BasePrice)
VALUES (@RTB_DN, @BusTB1, @DrvToc, DATEADD(HOUR, 20, @BaseToday), 580000);
DECLARE @T1 INT = SCOPE_IDENTITY();

INSERT INTO Trips (RouteID, BusID, DriverID, DepartureTime, BasePrice)
VALUES (@RTB_DN, @BusTB2, @DrvToc, DATEADD(HOUR, 19, DATEADD(DAY,1,@BaseToday)), 320000);
DECLARE @T2 INT = SCOPE_IDENTITY();

INSERT INTO Trips (RouteID, BusID, DriverID, DepartureTime, BasePrice)
VALUES (@RTB_DN, @BusTB1, @DrvToc, DATEADD(HOUR, 20, DATEADD(DAY,2,@BaseToday)), 580000);
DECLARE @T3 INT = SCOPE_IDENTITY();

-- == Thành Bưởi: HCM -> Quy Nhơn ==
INSERT INTO Trips (RouteID, BusID, DriverID, DepartureTime, BasePrice)
VALUES (@RTB_QN, @BusTB3, @DrvToc, DATEADD(HOUR, 22, @BaseToday), 250000);
DECLARE @T4 INT = SCOPE_IDENTITY();

INSERT INTO Trips (RouteID, BusID, DriverID, DepartureTime, BasePrice)
VALUES (@RTB_QN, @BusTB3, @DrvToc, DATEADD(HOUR, 20, DATEADD(DAY,1,@BaseToday)), 255000);
DECLARE @T5 INT = SCOPE_IDENTITY();

-- == Thành Bưởi: HCM -> Hội An ==
INSERT INTO Trips (RouteID, BusID, DriverID, DepartureTime, BasePrice)
VALUES (@RTB_HA, @BusTB2, @DrvToc, DATEADD(HOUR, 18, @BaseToday), 380000);
DECLARE @T6 INT = SCOPE_IDENTITY();

-- == Kumho: HCM -> Hà Nội ==
INSERT INTO Trips (RouteID, BusID, DriverID, DepartureTime, BasePrice)
VALUES (@RKH_HN, @BusKH1, @DrvDung, DATEADD(HOUR, 18, @BaseToday), 950000);
DECLARE @T7 INT = SCOPE_IDENTITY();

INSERT INTO Trips (RouteID, BusID, DriverID, DepartureTime, BasePrice)
VALUES (@RKH_HN, @BusKH2, @DrvDung, DATEADD(HOUR, 17, DATEADD(DAY,1,@BaseToday)), 1200000);
DECLARE @T8 INT = SCOPE_IDENTITY();

INSERT INTO Trips (RouteID, BusID, DriverID, DepartureTime, BasePrice)
VALUES (@RKH_HN, @BusKH1, @DrvDung, DATEADD(HOUR, 18, DATEADD(DAY,2,@BaseToday)), 950000);
DECLARE @T9 INT = SCOPE_IDENTITY();

-- == Kumho: HCM -> Huế ==
INSERT INTO Trips (RouteID, BusID, DriverID, DepartureTime, BasePrice)
VALUES (@RKH_HUE, @BusKH3, @DrvDung, DATEADD(HOUR, 21, @BaseToday), 680000);
DECLARE @T10 INT = SCOPE_IDENTITY();

INSERT INTO Trips (RouteID, BusID, DriverID, DepartureTime, BasePrice)
VALUES (@RKH_HUE, @BusKH3, @DrvDung, DATEADD(HOUR, 21, DATEADD(DAY,1,@BaseToday)), 680000);
DECLARE @T11 INT = SCOPE_IDENTITY();

-- == Kumho: HCM -> Nha Trang ==
INSERT INTO Trips (RouteID, BusID, DriverID, DepartureTime, BasePrice)
VALUES (@RKH_NT, @BusKH1, @DrvDung, DATEADD(HOUR, 7, @BaseToday), 450000);
DECLARE @T12 INT = SCOPE_IDENTITY();

INSERT INTO Trips (RouteID, BusID, DriverID, DepartureTime, BasePrice)
VALUES (@RKH_NT, @BusKH3, @DrvDung, DATEADD(HOUR, 14, @BaseToday), 320000);
DECLARE @T13 INT = SCOPE_IDENTITY();

INSERT INTO Trips (RouteID, BusID, DriverID, DepartureTime, BasePrice)
VALUES (@RKH_NT, @BusKH1, @DrvDung, DATEADD(HOUR, 7, DATEADD(DAY,1,@BaseToday)), 450000);
DECLARE @T14 INT = SCOPE_IDENTITY();

-- == Hoàng Long: HN -> HCM ==
INSERT INTO Trips (RouteID, BusID, DriverID, DepartureTime, BasePrice)
VALUES (@RHL_HCM, @BusHL1, @DrvDef, DATEADD(HOUR, 18, @BaseToday), 750000);
DECLARE @T15 INT = SCOPE_IDENTITY();

INSERT INTO Trips (RouteID, BusID, DriverID, DepartureTime, BasePrice)
VALUES (@RHL_HCM, @BusHL2, @DrvDef, DATEADD(HOUR, 19, DATEADD(DAY,1,@BaseToday)), 450000);
DECLARE @T16 INT = SCOPE_IDENTITY();

-- == Hoàng Long: HN -> Đà Nẵng ==
INSERT INTO Trips (RouteID, BusID, DriverID, DepartureTime, BasePrice)
VALUES (@RHL_DN, @BusHL1, @DrvDef, DATEADD(HOUR, 20, @BaseToday), 420000);
DECLARE @T17 INT = SCOPE_IDENTITY();

INSERT INTO Trips (RouteID, BusID, DriverID, DepartureTime, BasePrice)
VALUES (@RHL_DN, @BusHL2, @DrvDef, DATEADD(HOUR, 22, DATEADD(DAY,1,@BaseToday)), 280000);
DECLARE @T18 INT = SCOPE_IDENTITY();

-- == Hoàng Long: HN -> Vinh ==
INSERT INTO Trips (RouteID, BusID, DriverID, DepartureTime, BasePrice)
VALUES (@RHL_VN, @BusHL2, @DrvDef, DATEADD(HOUR, 6, @BaseToday), 180000);
DECLARE @T19 INT = SCOPE_IDENTITY();

INSERT INTO Trips (RouteID, BusID, DriverID, DepartureTime, BasePrice)
VALUES (@RHL_VN, @BusHL1, @DrvDef, DATEADD(HOUR, 6, DATEADD(DAY,1,@BaseToday)), 185000);
DECLARE @T20 INT = SCOPE_IDENTITY();

-- == Phương Trang: thêm chuyến xen kẽ ==
IF @RPT_DL IS NOT NULL AND @BusPT1 IS NOT NULL
BEGIN
    INSERT INTO Trips (RouteID, BusID, DriverID, DepartureTime, BasePrice)
    VALUES (@RPT_DL, @BusPT1, @DrvDef, DATEADD(HOUR, 7, @BaseToday), 280000);
    DECLARE @T21 INT = SCOPE_IDENTITY();

    INSERT INTO Trips (RouteID, BusID, DriverID, DepartureTime, BasePrice)
    VALUES (@RPT_DL, @BusPT2, @DrvToc, DATEADD(HOUR, 22, @BaseToday), 300000);
    DECLARE @T22 INT = SCOPE_IDENTITY();

    INSERT INTO Trips (RouteID, BusID, DriverID, DepartureTime, BasePrice)
    VALUES (@RPT_DL, @BusPT1, @DrvDef, DATEADD(HOUR, 7, DATEADD(DAY,1,@BaseToday)), 280000);
    DECLARE @T23 INT = SCOPE_IDENTITY();
END

IF @RPT_NT IS NOT NULL AND @BusPT1 IS NOT NULL
BEGIN
    INSERT INTO Trips (RouteID, BusID, DriverID, DepartureTime, BasePrice)
    VALUES (@RPT_NT, @BusPT1, @DrvDef, DATEADD(HOUR, 20, @BaseToday), 350000);
    DECLARE @T24 INT = SCOPE_IDENTITY();

    INSERT INTO Trips (RouteID, BusID, DriverID, DepartureTime, BasePrice)
    VALUES (@RPT_NT, @BusPT2, @DrvToc, DATEADD(HOUR, 20, DATEADD(DAY,1,@BaseToday)), 350000);
    DECLARE @T25 INT = SCOPE_IDENTITY();
END
GO

-- =========================================================
-- TẠO GHẾ CHO CHUYẾN MỚI THÊM VÀO
-- Tìm tất cả threads không có ghế nào
-- =========================================================
DECLARE @tid INT, @cap INT;
DECLARE @cur CURSOR;

SET @cur = CURSOR FOR
    SELECT t.TripID, b.Capacity
    FROM Trips t
    JOIN Buses b ON t.BusID = b.BusID
    WHERE NOT EXISTS (SELECT 1 FROM Seats s WHERE s.TripID = t.TripID)
    ORDER BY t.TripID;

OPEN @cur;
FETCH NEXT FROM @cur INTO @tid, @cap;

WHILE @@FETCH_STATUS = 0
BEGIN
    DECLARE @halfCap INT = @cap / 2;
    DECLARE @si INT = 1;
    WHILE @si <= @halfCap
    BEGIN
        INSERT INTO Seats (TripID, SeatNumber, Layer, Status)
        VALUES (@tid, 'A' + CAST(@si AS VARCHAR(3)), 1, 'Available');

        INSERT INTO Seats (TripID, SeatNumber, Layer, Status)
        VALUES (@tid, 'B' + CAST(@si AS VARCHAR(3)), 2, 'Available');

        SET @si = @si + 1;
    END
    -- Nếu capacity lẻ, thêm ghế cuối tầng 1
    IF @cap % 2 = 1
    BEGIN
        INSERT INTO Seats (TripID, SeatNumber, Layer, Status)
        VALUES (@tid, 'A' + CAST(@si AS VARCHAR(3)), 1, 'Available');
    END
    FETCH NEXT FROM @cur INTO @tid, @cap;
END

CLOSE @cur;
DEALLOCATE @cur;
GO

-- =========================================================
-- ĐÁNH DẤU MỘT SỐ GHẾ ĐÃ BÁN (GIẢ LẬP THỰC TẾ)
-- =========================================================
DECLARE @cid INT;
DECLARE @ci CURSOR;

SET @ci = CURSOR FOR
    SELECT DISTINCT TripID FROM Seats WHERE Status = 'Available';

OPEN @ci;
FETCH NEXT FROM @ci INTO @cid;

WHILE @@FETCH_STATUS = 0
BEGIN
    -- Book 2-6 ghế ngẫu nhiên
    DECLARE @numToBook INT = 2 + ABS(CHECKSUM(NEWID())) % 5;
    UPDATE TOP (@numToBook) Seats
    SET Status = 'Booked'
    WHERE TripID = @cid AND Status = 'Available';

    FETCH NEXT FROM @ci INTO @cid;
END

CLOSE @ci;
DEALLOCATE @ci;
GO

-- =========================================================
-- THÊM MỘT SỐ BOOKING MẪU (giao dịch thực tế)
-- =========================================================
DECLARE @P1 INT = (SELECT UserID FROM Users WHERE Phone = '0901234567');
DECLARE @P2 INT = (SELECT UserID FROM Users WHERE Phone = '0902111222');
DECLARE @P3 INT = (SELECT UserID FROM Users WHERE Phone = '0903222333');
DECLARE @P4 INT = (SELECT UserID FROM Users WHERE Phone = '0904333444');

-- Lấy một số seat đã Booked để tạo booking record
DECLARE @s1 INT, @s2 INT, @s3 INT, @s4 INT;
DECLARE @trip1 INT = (SELECT MIN(TripID) FROM Trips WHERE Status = 'Scheduled');
DECLARE @trip2 INT = (SELECT MIN(TripID) + 1 FROM Trips WHERE Status = 'Scheduled');

SELECT TOP 1 @s1 = SeatID FROM Seats WHERE TripID = @trip1 AND Status = 'Booked';
SELECT TOP 1 @s2 = SeatID FROM Seats WHERE TripID = @trip2 AND Status = 'Booked';

IF @s1 IS NOT NULL AND @P1 IS NOT NULL AND @trip1 IS NOT NULL
BEGIN
    DECLARE @BID1 INT;
    INSERT INTO Bookings (UserID, TripID, TotalPrice, PaymentMethod, PaymentStatus, BookingStatus)
    VALUES (@P1, @trip1, 580000, 'Momo', 'Completed', 'Confirmed');
    SET @BID1 = SCOPE_IDENTITY();

    UPDATE Seats SET BookingID = @BID1 WHERE SeatID = @s1;

    UPDATE Bookings
    SET QRCode = 'QR-' + CAST(@BID1 AS VARCHAR) + '-' + CONVERT(VARCHAR, @s1) + '-2026'
    WHERE BookingID = @BID1;
END

IF @s2 IS NOT NULL AND @P2 IS NOT NULL AND @trip2 IS NOT NULL
BEGIN
    DECLARE @BID2 INT;
    INSERT INTO Bookings (UserID, TripID, TotalPrice, PaymentMethod, PaymentStatus, BookingStatus)
    VALUES (@P2, @trip2, 250000, 'ZaloPay', 'Completed', 'Confirmed');
    SET @BID2 = SCOPE_IDENTITY();

    UPDATE Seats SET BookingID = @BID2 WHERE SeatID = @s2;

    UPDATE Bookings
    SET QRCode = 'QR-' + CAST(@BID2 AS VARCHAR) + '-' + CONVERT(VARCHAR, @s2) + '-2026'
    WHERE BookingID = @BID2;
END

-- Thêm booking lịch sử (tuần trước - Completed)
DECLARE @OldTrip INT = (SELECT TOP 1 TripID FROM Trips WHERE DepartureTime < GETDATE() ORDER BY DepartureTime DESC);
IF @OldTrip IS NOT NULL AND @P3 IS NOT NULL
BEGIN
    DECLARE @BID3 INT;
    INSERT INTO Bookings (UserID, TripID, TotalPrice, PaymentMethod, PaymentStatus, BookingStatus, CreatedAt)
    VALUES (@P3, @OldTrip, 450000, 'BankTransfer', 'Completed', 'Confirmed', DATEADD(DAY,-3,GETDATE()));
    SET @BID3 = SCOPE_IDENTITY();
    UPDATE Bookings
    SET QRCode = 'QR-' + CAST(@BID3 AS VARCHAR) + '-HIST-2026'
    WHERE BookingID = @BID3;
END

IF @OldTrip IS NOT NULL AND @P4 IS NOT NULL
BEGIN
    DECLARE @BID4 INT;
    INSERT INTO Bookings (UserID, TripID, TotalPrice, PaymentMethod, PaymentStatus, BookingStatus, CreatedAt)
    VALUES (@P4, @OldTrip, 320000, 'Momo', 'Completed', 'Confirmed', DATEADD(DAY,-7,GETDATE()));
    SET @BID4 = SCOPE_IDENTITY();
    UPDATE Bookings
    SET QRCode = 'QR-' + CAST(@BID4 AS VARCHAR) + '-HIST-2026'
    WHERE BookingID = @BID4;
END

-- Update Revenue cho các trip có booking
UPDATE Trips
SET Revenue = (
    SELECT ISNULL(SUM(TotalPrice), 0)
    FROM Bookings
    WHERE TripID = Trips.TripID AND PaymentStatus = 'Completed'
)
WHERE TripID IN (SELECT DISTINCT TripID FROM Bookings WHERE PaymentStatus = 'Completed');
GO

-- =========================================================
-- KẾT QUẢ CUỐI
-- =========================================================
PRINT N'';
PRINT N'=== SEED DATA HOÀN THÀNH ===';
PRINT N'';

SELECT N'Users' AS [Bảng], COUNT(*) AS [Số bản ghi] FROM Users
UNION ALL SELECT N'BusOperators', COUNT(*) FROM BusOperators
UNION ALL SELECT N'Buses', COUNT(*) FROM Buses
UNION ALL SELECT N'Routes', COUNT(*) FROM Routes
UNION ALL SELECT N'StopPoints', COUNT(*) FROM StopPoints
UNION ALL SELECT N'Trips', COUNT(*) FROM Trips
UNION ALL SELECT N'Seats (tổng)', COUNT(*) FROM Seats
UNION ALL SELECT N'Seats (trống)', COUNT(*) FROM Seats WHERE Status = 'Available'
UNION ALL SELECT N'Seats (đã bán)', COUNT(*) FROM Seats WHERE Status = 'Booked'
UNION ALL SELECT N'Bookings', COUNT(*) FROM Bookings
UNION ALL SELECT N'Reviews', COUNT(*) FROM Reviews;
GO

PRINT N'';
PRINT N'=== DANH SÁCH CHUYẾN XE HÔM NAY VÀ NGÀY MAI ===';
GO

SELECT
    T.TripID,
    R.Origin,
    R.Destination,
    B.LicensePlate,
    B.BusType,
    T.DepartureTime,
    T.BasePrice,
    T.AvailableSeats,
    T.Status,
    OP.CompanyName
FROM Trips T
JOIN Routes R ON T.RouteID = R.RouteID
JOIN Buses B ON T.BusID = B.BusID
JOIN BusOperators OP ON R.OperatorID = OP.OperatorID
WHERE T.DepartureTime >= CAST(CAST(GETDATE() AS DATE) AS DATETIME)
  AND T.DepartureTime <  DATEADD(DAY, 3, CAST(CAST(GETDATE() AS DATE) AS DATETIME))
ORDER BY T.DepartureTime;
GO
