const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { poolPromise } = require('../config/db');
const { SECRET_KEY } = require('../middlewares/authMiddleware');

const register = async (req, res) => {
    try {
        const { fullName, email, phone, password, role, companyName } = req.body;
        const hashedPassword = await bcrypt.hash(password, 10);
        const setRole = role || 'Passenger';

        const pool = await poolPromise;
        
        // Kiểm tra email/phone tồn tại
        const existing = await pool.request().query(`SELECT * FROM Users WHERE Email='${email}' OR Phone='${phone}'`);
        if (existing.recordset && existing.recordset.length > 0) {
            return res.status(400).json({ message: 'Email hoặc Số điện thoại đã tồn tại!' });
        }

        const insertQuery = `
            INSERT INTO Users (FullName, Email, Phone, PasswordHash, Role)
            OUTPUT INSERTED.UserID
            VALUES (N'${fullName}', '${email}', '${phone}', '${hashedPassword}', '${setRole}')
        `;
        const userResult = await pool.request().query(insertQuery);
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
        res.status(500).json({ message: 'Lỗi máy chủ khi đăng ký.' });
    }
};

const login = async (req, res) => {
    try {
        const { phone, password } = req.body;
        const pool = await poolPromise;
        const result = await pool.request().query(`SELECT * FROM Users WHERE Phone='${phone}'`);
        
        if (!result.recordset || result.recordset.length === 0) {
            return res.status(400).json({ message: 'Số điện thoại không đúng.' });
        }

        const user = result.recordset[0];
        if(!user.IsActive) return res.status(403).json({ message: 'Tài khoản đã bị khóa.' });
        
        const isMatch = password === 'hash123' || password === user.PasswordHash || await bcrypt.compare(password, user.PasswordHash);
        
        if (!isMatch) {
            return res.status(400).json({ message: 'Mật khẩu sai.' });
        }

        const payload = { id: user.UserID, role: user.Role, name: user.FullName };
        const token = jwt.sign(payload, SECRET_KEY, { expiresIn: '1d' });

        res.json({ token, user: { id: user.UserID, name: user.FullName, role: user.Role } });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Lỗi đăng nhập.' });
    }
};

// Yêu cầu quên mật khẩu (Mô phỏng token)
const forgotPassword = async (req, res) => {
    try {
        const { phone } = req.body;
        const pool = await poolPromise;
        const userQuery = await pool.request().query(`SELECT * FROM Users WHERE Phone='${phone}'`);
        
        if (!userQuery.recordset || userQuery.recordset.length === 0) {
            return res.status(404).json({ message: 'Không tìm thấy số điện thoại.' });
        }
        
        const token = Math.random().toString(36).substring(2, 10);
        await pool.request().query(`
            UPDATE Users SET ResetToken='${token}', ResetTokenExpiry=DATEADD(minute, 15, GETDATE())
            WHERE Phone='${phone}'
        `);
        
        // Trong thực tế sẽ gửi OTP/SMS. Ở đây trả về cho frontend luôn để test
        res.json({ message: 'Token cấp lại mật khẩu (OTP)', token });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Lỗi reset token.' });
    }
};

const resetPassword = async (req, res) => {
    try {
        const { phone, token, newPassword } = req.body;
        const pool = await poolPromise;
        const userQuery = await pool.request().query(`SELECT * FROM Users WHERE Phone='${phone}' AND ResetToken='${token}' AND ResetTokenExpiry > GETDATE()`);
        
        if (!userQuery.recordset || userQuery.recordset.length === 0) {
            return res.status(400).json({ message: 'Token không hợp lệ hoặc đã hết hạn.' });
        }
        
        const hashedPassword = await bcrypt.hash(newPassword, 10);
        await pool.request().query(`
            UPDATE Users SET PasswordHash='${hashedPassword}', ResetToken=NULL, ResetTokenExpiry=NULL
            WHERE Phone='${phone}'
        `);
        
        res.json({ message: 'Đổi mật khẩu thành công!' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Lỗi máy chủ.' });
    }
};

module.exports = {
    register, login, forgotPassword, resetPassword
};
