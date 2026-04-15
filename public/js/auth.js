// Xử lý Giao diện Modals (Mở/Đóng)
window.openModal = function(id) {
    const el = document.getElementById(id);
    if (el) el.classList.add('active');
};

window.closeModal = function(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('active');
};

document.addEventListener('DOMContentLoaded', () => {
    // Ẩn / Hiện input Tên Công ty khi chọn Vai trò Nhà Xe
    const roleSelect = document.getElementById('reg-role');
    const companyGroup = document.getElementById('reg-company-group');
    if (roleSelect) {
        roleSelect.addEventListener('change', (e) => {
            if (companyGroup) {
                companyGroup.style.display = e.target.value === 'BusOperator' ? 'block' : 'none';
            }
        });
    }

    // Xử lý Form Đăng ký
    const regForm = document.getElementById('register-form');
    if (regForm) {
        regForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = regForm.querySelector('button[type="submit"]');
            const original = btn.textContent;
            btn.textContent = 'Đang đăng ký...';
            btn.disabled = true;

            const payload = {
                fullName: document.getElementById('reg-name').value,
                phone: document.getElementById('reg-phone').value,
                email: document.getElementById('reg-email').value,
                password: document.getElementById('reg-password').value,
                role: document.getElementById('reg-role').value,
                companyName: document.getElementById('reg-company')?.value || ''
            };

            try {
                const res = await fetch('/api/auth/register', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
                const data = await res.json();
                if (res.ok) {
                    window.showToast && window.showToast('Đăng ký thành công! Vui lòng đăng nhập.', 'success');
                    closeModal('register-modal');
                    openModal('login-modal');
                    regForm.reset();
                } else {
                    window.showToast && window.showToast(data.message, 'error');
                }
            } catch (err) {
                window.showToast && window.showToast('Lỗi kết nối máy chủ!', 'error');
            } finally {
                btn.textContent = original;
                btn.disabled = false;
            }
        });
    }

    // Xử lý Form Đăng nhập
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = loginForm.querySelector('button[type="submit"]');
            const original = btn.textContent;
            btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Đang đăng nhập...';
            btn.disabled = true;

            const phone = document.getElementById('login-phone').value;
            const password = document.getElementById('login-password').value;

            try {
                const res = await fetch('/api/auth/login', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ phone, password })
                });
                const data = await res.json();

                if (res.ok) {
                    localStorage.setItem('vexe_token', data.token);
                    localStorage.setItem('vexe_user', JSON.stringify(data.user));
                    closeModal('login-modal');

                    if (data.user.role === 'Passenger') {
                        // Refresh giao diện, không redirect
                        checkLoginState();
                        window.showToast && window.showToast(`Chào mừng trở lại, ${data.user.name}!`, 'success');
                        // Reload trips
                        if (typeof fetchTrips === 'function') fetchTrips();
                    } else {
                        redirectDashboard(data.user.role);
                    }
                } else {
                    window.showToast && window.showToast(data.message, 'error');
                }
            } catch (err) {
                window.showToast && window.showToast('Lỗi kết nối máy chủ!', 'error');
            } finally {
                btn.innerHTML = original;
                btn.disabled = false;
            }
        });
    }

    // Đóng modal khi click backdrop
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal && (modal.id === 'login-modal' || modal.id === 'register-modal')) {
                modal.classList.remove('active');
            }
        });
    });

    // Kiểm tra trạng thái đăng nhập khi tải trang
    checkLoginState();
});

function redirectDashboard(role) {
    if (role === 'BusOperator') {
        window.location.href = '/operator.html';
    } else if (role === 'Driver') {
        window.location.href = '/driver.html';
    } else if (role === 'Admin') {
        window.location.href = '/admin.html';
    } else {
        window.location.reload();
    }
}

function checkLoginState() {
    const userStr = localStorage.getItem('vexe_user');
    const authDiv = document.getElementById('auth-actions');
    if (!authDiv) return;

    if (userStr) {
        const user = JSON.parse(userStr);
        authDiv.innerHTML = `
            <button class="btn btn-login" onclick="window.viewMyBookings && window.viewMyBookings()" style="margin-right:5px;">
                <i class="fa-solid fa-ticket"></i> Vé của tôi
            </button>
            <span style="color:white; margin-right: 10px; font-weight:500;">
                <i class="fa-solid fa-user-circle" style="color:var(--primary);margin-right:5px;"></i>${user.name}
            </span>
            ${user.role !== 'Passenger' ? `<button class="btn btn-login" onclick="redirectDashboard('${user.role}')" style="margin-right:5px;"><i class="fa-solid fa-gauge"></i> Dashboard</button>` : ''}
            <button class="btn btn-register" onclick="logout()"><i class="fa-solid fa-right-from-bracket"></i> Đăng xuất</button>
        `;
    } else {
        authDiv.innerHTML = `
            <button class="btn btn-login" onclick="window.openModal('login-modal')">Đăng nhập</button>
            <button class="btn btn-register" onclick="window.openModal('register-modal')">Đăng ký</button>
        `;
    }
}

window.logout = function() {
    localStorage.removeItem('vexe_token');
    localStorage.removeItem('vexe_user');
    window.location.href = '/';
};
