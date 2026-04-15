-- Drop DB nếu có (Khởi tạo sạch)
USE master;
GO
IF DB_ID('BusBookingDB') IS NOT NULL
BEGIN
    ALTER DATABASE BusBookingDB SET SINGLE_USER WITH ROLLBACK IMMEDIATE;
    DROP DATABASE BusBookingDB;
END
GO

CREATE DATABASE BusBookingDB;
GO

USE BusBookingDB;
GO

-- 1. Users
CREATE TABLE Users (
    UserID INT IDENTITY(1,1) PRIMARY KEY,
    FullName NVARCHAR(100) NOT NULL,
    Email NVARCHAR(100) UNIQUE NOT NULL,
    Phone VARCHAR(20) UNIQUE NOT NULL,
    PasswordHash VARCHAR(255) NOT NULL,
    Role VARCHAR(20) CHECK (Role IN ('Passenger', 'BusOperator', 'Driver', 'Admin')) NOT NULL,
    CreatedAt DATETIME DEFAULT GETDATE(),
    IsActive BIT DEFAULT 1
);

-- 2. Bus Operators
CREATE TABLE BusOperators (
    OperatorID INT IDENTITY(1,1) PRIMARY KEY,
    UserID INT FOREIGN KEY REFERENCES Users(UserID) ON DELETE CASCADE,
    CompanyName NVARCHAR(150) NOT NULL,
    Description NVARCHAR(MAX),
    Rating DECIMAL(3,1) DEFAULT 5.0,
    IsApproved BIT DEFAULT 0,
    IsLocked BIT DEFAULT 0
);

-- 3. Buses
CREATE TABLE Buses (
    BusID INT IDENTITY(1,1) PRIMARY KEY,
    OperatorID INT FOREIGN KEY REFERENCES BusOperators(OperatorID) ON DELETE CASCADE,
    LicensePlate VARCHAR(20) UNIQUE NOT NULL,
    BusType NVARCHAR(50) NOT NULL, 
    Capacity INT NOT NULL,
    Amenities NVARCHAR(255),
    IsActive BIT DEFAULT 1
);

-- 4. Routes
CREATE TABLE Routes (
    RouteID INT IDENTITY(1,1) PRIMARY KEY,
    OperatorID INT FOREIGN KEY REFERENCES BusOperators(OperatorID),
    Origin NVARCHAR(100) NOT NULL,
    Destination NVARCHAR(100) NOT NULL,
    DistanceKM DECIMAL(10,2),
    EstimatedDuration TIME
);

-- 5. Stop Points
CREATE TABLE StopPoints (
    StopID INT IDENTITY(1,1) PRIMARY KEY,
    RouteID INT FOREIGN KEY REFERENCES Routes(RouteID) ON DELETE CASCADE,
    StopName NVARCHAR(150) NOT NULL,
    StopOrder INT NOT NULL,
    TimeOffsetMin INT NOT NULL
);

-- 6. Trips
CREATE TABLE Trips (
    TripID INT IDENTITY(1,1) PRIMARY KEY,
    RouteID INT FOREIGN KEY REFERENCES Routes(RouteID),
    BusID INT FOREIGN KEY REFERENCES Buses(BusID),
    DriverID INT FOREIGN KEY REFERENCES Users(UserID),
    DepartureTime DATETIME NOT NULL,
    BasePrice DECIMAL(18,2) NOT NULL,
    Status VARCHAR(20) DEFAULT 'Scheduled' CHECK (Status IN ('Scheduled', 'OnGoing', 'Completed', 'Cancelled')),
    Revenue DECIMAL(18,2) DEFAULT 0
);

-- 7. Seats
CREATE TABLE Seats (
    SeatID INT IDENTITY(1,1) PRIMARY KEY,
    TripID INT FOREIGN KEY REFERENCES Trips(TripID) ON DELETE CASCADE,
    SeatNumber VARCHAR(10) NOT NULL,
    Layer INT DEFAULT 1,
    Status VARCHAR(20) DEFAULT 'Available' CHECK (Status IN ('Available', 'Locked', 'Booked')),
    LockedUntil DATETIME NULL,
    LockedByUserID INT FOREIGN KEY REFERENCES Users(UserID),
    BookingID INT NULL, -- Thêm trực tiếp để đơn giản hóa logic Booking mẫu
    UNIQUE (TripID, SeatNumber)
);

-- 8. Bookings
CREATE TABLE Bookings (
    BookingID INT IDENTITY(1,1) PRIMARY KEY,
    UserID INT FOREIGN KEY REFERENCES Users(UserID),
    TripID INT FOREIGN KEY REFERENCES Trips(TripID),
    TotalPrice DECIMAL(18,2) NOT NULL,
    PaymentMethod VARCHAR(50),
    PaymentStatus VARCHAR(20) DEFAULT 'Pending',
    QRCode VARCHAR(255),
    BookingStatus VARCHAR(20) DEFAULT 'Active',
    CheckedIn BIT DEFAULT 0,
    CreatedAt DATETIME DEFAULT GETDATE()
);

-- 9. BookingSeats
CREATE TABLE BookingSeats (
    BookingID INT FOREIGN KEY REFERENCES Bookings(BookingID) ON DELETE CASCADE,
    SeatID INT FOREIGN KEY REFERENCES Seats(SeatID),
    PRIMARY KEY (BookingID, SeatID)
);

-- 10. Reviews
CREATE TABLE Reviews (
    ReviewID INT IDENTITY(1,1) PRIMARY KEY,
    UserID INT FOREIGN KEY REFERENCES Users(UserID),
    OperatorID INT FOREIGN KEY REFERENCES BusOperators(OperatorID),
    TripID INT FOREIGN KEY REFERENCES Trips(TripID),
    Rating INT CHECK (Rating >= 1 AND Rating <= 5),
    Comment NVARCHAR(MAX),
    CreatedAt DATETIME DEFAULT GETDATE()
);
GO
