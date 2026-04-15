document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const tripsContainer = document.getElementById('trips-container');
    const searchForm = document.getElementById('search-form');
    const bookingModal = document.getElementById('booking-modal');
    const seatsGrid = document.getElementById('seats-grid');
    const floorTabs = document.querySelectorAll('.floor-tab');

    // Summary
    const summaryRoute = document.getElementById('summary-route');
    const summaryTime = document.getElementById('summary-time');
    const summarySeats = document.getElementById('summary-seats');
    const summaryPrice = document.getElementById('summary-price');
    const totalPriceEl = document.getElementById('total-price');
    const btnPay = document.getElementById('btn-pay');
    const payMethodSelect = document.getElementById('pay-method');

    // State
    let currentTrip = null;
    let selectedSeats = [];
    let currentFloor = 1;
    let autoRefreshSeatsId = null;
    let allSeatsData = [];

    const getToken = () => localStorage.getItem('vexe_token');
    const fmtCur = (v) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(v);
    const fmtTime = (dt) => {
        const d = new Date(dt);
        return d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) + ' - ' + d.toLocaleDateString('vi-VN');
    };

    // ---- Set date mặc định là hôm nay ----
    const dateInput = document.getElementById('date');
    if (dateInput) {
        const today = new Date().toISOString().split('T')[0];
        dateInput.min = today;
        // Không set value để tìm tất cả chuyến sắp có
    }

    /**
     * 1. Lấy danh sách chuyến đi
     */
    async function fetchTrips(searchParams = '') {
        try {
            tripsContainer.innerHTML = '<div class="text-muted" style="text-align:center;padding:40px;"><i class="fa-solid fa-spinner fa-spin fa-2x"></i><br><br>Đang tải dữ liệu chuyến đi...</div>';
            const response = await fetch(`/api/trips/search?${searchParams}`);
            const data = await response.json();
            if (!Array.isArray(data) || data.length === 0) {
                tripsContainer.innerHTML = '<div class="text-muted" style="text-align:center;padding:60px;"><i class="fa-solid fa-bus-simple" style="font-size:48px;opacity:0.2;margin-bottom:15px;display:block;"></i>Không tìm thấy chuyến xe nào phù hợp.<br><span style="font-size:13px;">Thử thay đổi ngày hoặc điểm đến.</span></div>';
                return;
            }
            renderTrips(data);
        } catch (error) {
            tripsContainer.innerHTML = '<div style="color:var(--danger);text-align:center;padding:40px;"><i class="fa-solid fa-triangle-exclamation fa-2x" style="margin-bottom:15px;"></i><br>Lỗi kết nối máy chủ. Kiểm tra lại server!</div>';
            console.error(error);
        }
    }

    // Cho phép index.html gọi với sort/filter nâng cao
    window.fetchTripsExternal = (qs) => {
        fetchTrips(qs);
    };

    /**
     * 2. Render danh sách chuyến
     */
    const routeStopsCache = {};

    function getBusImage(trip) {
        const type = (trip.BusType || '').toLowerCase();
        if (type.includes('limousine')) {
            return 'https://images.unsplash.com/photo-1534448311378-1e1948106c27?auto=format&fit=crop&w=900&q=80';
        }
        if (type.includes('giường') || type.includes('cabin')) {
            return 'https://images.unsplash.com/photo-1520050206274-a1bde35a52c9?auto=format&fit=crop&w=900&q=80';
        }
        return 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=900&q=80';
    }

    async function loadStopsForTrip(trip, cardEl) {
        try {
            if (!trip.RouteID) return;
            if (!routeStopsCache[trip.RouteID]) {
                const res = await fetch(`/api/routes/${trip.RouteID}/stops`);
                routeStopsCache[trip.RouteID] = await res.json();
            }
            const stops = routeStopsCache[trip.RouteID] || [];
            if (!stops.length) return;
            const first = stops[0]?.StopName;
            const last = stops[stops.length - 1]?.StopName;
            const el = cardEl.querySelector('.trip-stops');
            if (el) {
                el.innerHTML = `
                    <span><i class="fa-solid fa-person-walking-luggage"></i> Đón: <b>${first}</b></span>
                    <span><i class="fa-solid fa-location-dot"></i> Trả: <b>${last}</b></span>
                `;
            }
        } catch (e) {
            // ignore
        }
    }

    function renderTrips(trips) {
        tripsContainer.innerHTML = '';
        trips.forEach(trip => {
            const card = document.createElement('div');
            card.className = 'trip-card glass';

            const timeStr = fmtTime(trip.DepartureTime);
            const priceStr = fmtCur(trip.BasePrice);
            const seatPct = trip.TotalSeats > 0 ? Math.round((trip.AvailableSeats / trip.TotalSeats) * 100) : 0;
            const seatColor = seatPct > 50 ? 'var(--success)' : seatPct > 20 ? 'var(--primary)' : 'var(--danger)';

            // Parse amenities
            const amenities = (trip.Amenities || '').split(',').slice(0, 3).map(a => `<span style="font-size:11px;background:rgba(255,255,255,0.07);border-radius:4px;padding:2px 7px;margin-right:3px;">${a.trim()}</span>`).join('');

            const imgUrl = getBusImage(trip);

            card.innerHTML = `
                <div class="trip-media">
                    <img src="${imgUrl}" alt="${trip.BusType || 'Bus'}" loading="lazy" />
                    <div class="trip-media-badge"><i class="fa-solid fa-star"></i> ${trip.Rating || '5.0'}</div>
                </div>
                <div class="trip-header">
                    <div class="route">
                        <span>${trip.Origin}</span>
                        <i class="fa-solid fa-arrow-right-long"></i>
                        <span>${trip.Destination}</span>
                    </div>
                    <div class="price">${priceStr}</div>
                </div>
                <div class="trip-body">
                    <div class="trip-info">
                        <span><i class="fa-solid fa-building"></i> ${trip.CompanyName}</span>
                        <span><i class="fa-solid fa-couch"></i> ${trip.BusType}</span>
                    </div>
                    <div class="trip-info">
                        <span><i class="fa-solid fa-clock"></i> Khởi hành: ${timeStr}</span>
                        <span style="color:var(--text-muted);font-size:13px;"><i class="fa-solid fa-stopwatch"></i> ${trip.EstimatedDuration || '—'}</span>
                    </div>
                    <div class="trip-info trip-stops">
                        <span><i class="fa-solid fa-person-walking-luggage"></i> Đang tải điểm đón...</span>
                        <span></span>
                    </div>
                    <div class="trip-info">
                        <span>${amenities || '<span style="font-size:12px;color:var(--text-muted);">Tiện nghi: Đang cập nhật</span>'}</span>
                        <span style="color:${seatColor};"><i class="fa-solid fa-chair"></i> Còn ${trip.AvailableSeats}/${trip.TotalSeats} chỗ</span>
                    </div>
                    <button class="btn-book" onclick="openBookingModal(${trip.TripID}, '${trip.Origin}', '${trip.Destination}', '${timeStr}', ${trip.BasePrice}, ${trip.RouteID})">
                        <i class="fa-solid fa-ticket"></i> Chọn Chỗ & Đặt Vé
                    </button>
                </div>
            `;
            tripsContainer.appendChild(card);

            loadStopsForTrip(trip, card);
        });
    }

    /**
     * 3. Mở Modal chọn ghế
     */
    window.openBookingModal = async function (tripId, origin, dest, timeStr, price, routeId) {
        if (!getToken()) {
            // Thông báo đẹp hơn alert
            document.getElementById('login-modal') && window.openModal('login-modal');
            return;
        }

        currentTrip = { id: tripId, origin, destination: dest, time: timeStr, price: price, routeId: routeId };
        selectedSeats = [];
        currentFloor = 1;

        summaryRoute.textContent = `${origin} → ${dest}`;
        summaryTime.textContent = timeStr;
        summaryPrice.textContent = fmtCur(price);
        updateSummary();

        // Reset floor tabs
        floorTabs.forEach(t => t.classList.remove('active'));
        floorTabs[0] && floorTabs[0].classList.add('active');

        await loadSeatsFromServer();

        if (autoRefreshSeatsId) clearInterval(autoRefreshSeatsId);
        autoRefreshSeatsId = setInterval(loadSeatsFromServer, 6000);

        bookingModal.classList.add('active');
    };

    /**
     * 4. Tải sơ đồ ghế
     */
    async function loadSeatsFromServer() {
        if (!currentTrip) return;
        try {
            const res = await fetch(`/api/trips/${currentTrip.id}/seats`);
            allSeatsData = await res.json();
            renderSeats(currentFloor, allSeatsData);
        } catch (err) {
            console.error('Lỗi tải sơ đồ ghế', err);
        }
    }

    /**
     * 5. Render ghế
     */
    function renderSeats(floor, seatData) {
        seatsGrid.innerHTML = '';

        const floorSeats = seatData.filter(s => s.Layer === floor);
        if (floorSeats.length === 0) {
            seatsGrid.innerHTML = '<div style="grid-column:span 3;color:var(--text-muted);text-align:center;padding:20px;">Không có ghế nào trên tầng này.</div>';
            return;
        }

        // Check xem có ghế tầng 2 không để ẩn/hiện tab
        const hasFloor2 = seatData.some(s => s.Layer === 2);
        const floorTabEls = document.querySelectorAll('.floor-tab');
        if (floorTabEls.length >= 2) {
            floorTabEls[1].style.display = hasFloor2 ? '' : 'none';
        }

        floorSeats.forEach(seat => {
            const seatDiv = document.createElement('div');
            const isSelected = selectedSeats.find(s => s.id === seat.SeatID);
            const statusLower = seat.Status.toLowerCase();

            seatDiv.className = `seat ${isSelected ? 'selected' : statusLower}`;

            const iconHtml =
                isSelected ? '<i class="fa-solid fa-circle-check"></i>' :
                seat.Status === 'Locked' ? '<i class="fa-solid fa-lock"></i>' :
                seat.Status === 'Booked' ? '<i class="fa-solid fa-circle-xmark"></i>' :
                '';

            // Ghế trống (Available) để trống icon; các trạng thái khác có icon
            seatDiv.innerHTML = `
                <span class="seat-label">${seat.SeatNumber}</span>
                ${iconHtml ? `<span class="seat-icon">${iconHtml}</span>` : ''}
            `;

            if (seat.Status === 'Available') {
                seatDiv.style.cursor = 'pointer';
                seatDiv.addEventListener('click', () => toggleSeat(seat.SeatID, seat.SeatNumber, seatDiv));
            } else if (seat.Status === 'Locked') {
                seatDiv.title = 'Khách khác đang giữ tạm (còn ' + (seat.LockedUntil ? Math.max(0, Math.ceil((new Date(seat.LockedUntil) - new Date()) / 60000)) : '?') + ' phút)';
            }

            seatsGrid.appendChild(seatDiv);
        });
    }

    /**
     * 6. Tabs chuyển tầng
     */
    floorTabs.forEach(tab => {
        tab.addEventListener('click', (e) => {
            floorTabs.forEach(t => t.classList.remove('active'));
            e.currentTarget.classList.add('active');
            currentFloor = parseInt(e.currentTarget.getAttribute('data-floor'));
            renderSeats(currentFloor, allSeatsData);
        });
    });

    /**
     * 7. Chọn / Hủy chọn ghế
     */
    function toggleSeat(seatId, seatNumber, el) {
        const index = selectedSeats.findIndex(s => s.id === seatId);
        if (index > -1) {
            selectedSeats.splice(index, 1);
            el.classList.remove('selected');
            el.classList.add('available');
            el.innerHTML = `<span class="seat-label">${seatNumber}</span>`;
        } else {
            if (selectedSeats.length >= 5) {
                showToast('Tối đa 5 ghế mỗi lần đặt!', 'warning');
                return;
            }
            selectedSeats.push({ id: seatId, number: seatNumber });
            el.classList.remove('available');
            el.classList.add('selected');
            el.innerHTML = `<span class="seat-label">${seatNumber}</span><span class="seat-icon"><i class="fa-solid fa-circle-check"></i></span>`;
        }
        updateSummary();
    }

    /**
     * 8. Cập nhật thông tin giỏ hàng
     */
    function updateSummary() {
        if (selectedSeats.length === 0) {
            summarySeats.textContent = 'Chưa chọn ghế';
            totalPriceEl.textContent = 'Tổng: 0đ';
            btnPay.disabled = true;
            btnPay.style.opacity = '0.5';
            btnPay.style.cursor = 'not-allowed';
            btnPay.innerHTML = '<i class="fa-solid fa-lock"></i> Giữ chỗ 15 phút & Thanh toán';
        } else {
            summarySeats.textContent = selectedSeats.map(s => s.number).join(', ');
            const total = currentTrip.price * selectedSeats.length;
            totalPriceEl.textContent = `Tổng: ${fmtCur(total)}`;
            btnPay.disabled = false;
            btnPay.style.opacity = '1';
            btnPay.style.cursor = 'pointer';
            btnPay.innerHTML = `<i class="fa-solid fa-bolt"></i> Đặt ${selectedSeats.length} ghế - ${fmtCur(total)}`;
        }
    }

    /**
     * 9. Thanh toán
     */
    // Các từ khóa lỗi "hết hạn lock" từ server
    const LOCK_EXPIRED_KEYWORDS = ['hết hạn', 'expired', 'lock', 'giữ chỗ', 'session', 'hết hiệu lực'];
    const isLockExpiredError = (msg = '') =>
        LOCK_EXPIRED_KEYWORDS.some(kw => msg.toLowerCase().includes(kw));

    btnPay.addEventListener('click', async () => {
        if (selectedSeats.length === 0) return;

        const token = getToken();
        if (!token) return;

        const total = currentTrip.price * selectedSeats.length;
        const payMethod = payMethodSelect ? payMethodSelect.value : 'Momo';
        const methodMap = { momo: 'Momo', zalo: 'ZaloPay', bank: 'BankTransfer', cash: 'Cash' };
        const authHead = { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` };

        const setLoading = (msg) => {
            btnPay.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> ${msg}`;
            btnPay.disabled = true;
        };
        const resetBtn = () => {
            btnPay.innerHTML = '<i class="fa-solid fa-rotate-right"></i> Thử lại';
            btnPay.disabled = false;
        };

        try {
            // Bước 1: Lock ghế
            setLoading('Đang giữ chỗ...');
            const lockRes = await fetch('/api/bookings/lock', {
                method: 'POST',
                headers: authHead,
                body: JSON.stringify({ tripId: currentTrip.id, seatIds: selectedSeats.map(s => s.id) })
            });
            const lockData = await lockRes.json();

            if (!lockRes.ok) {
                showToast(lockData.message || 'Không thể giữ ghế, vui lòng thử lại!', 'error');
                resetBtn();
                await loadSeatsFromServer();
                return;
            }

            // Bước 2: Thanh toán ngay — KHÔNG delay để tránh lock hết hạn
            setLoading('Đang xử lý thanh toán...');
            const payRes = await fetch('/api/bookings/pay', {
                method: 'POST',
                headers: authHead,
                body: JSON.stringify({
                    tripId: currentTrip.id,
                    seatIds: selectedSeats.map(s => s.id),
                    totalPrice: total,
                    paymentMethod: methodMap[payMethod] || 'Momo'
                })
            });
            const payData = await payRes.json();

            if (payRes.ok) {
                if (autoRefreshSeatsId) clearInterval(autoRefreshSeatsId);
                window.closeModal('booking-modal');
                selectedSeats = [];
                showTicketModal(payData, currentTrip);
                return;
            }

            // Nếu server báo lỗi "hết hạn lock" → tự động lock lại rồi pay lại 1 lần
            if (isLockExpiredError(payData.message)) {
                showToast('Đang gia hạn giữ chỗ, vui lòng chờ...', 'warning');
                setLoading('Đang gia hạn giữ chỗ...');

                const retryLock = await fetch('/api/bookings/lock', {
                    method: 'POST',
                    headers: authHead,
                    body: JSON.stringify({ tripId: currentTrip.id, seatIds: selectedSeats.map(s => s.id) })
                });
                const retryLockData = await retryLock.json();

                if (!retryLock.ok) {
                    showToast(retryLockData.message || 'Ghế vừa bị người khác đặt mất!', 'error');
                    resetBtn();
                    await loadSeatsFromServer();
                    return;
                }

                setLoading('Đang xử lý thanh toán...');
                const retryPay = await fetch('/api/bookings/pay', {
                    method: 'POST',
                    headers: authHead,
                    body: JSON.stringify({
                        tripId: currentTrip.id,
                        seatIds: selectedSeats.map(s => s.id),
                        totalPrice: total,
                        paymentMethod: methodMap[payMethod] || 'Momo'
                    })
                });
                const retryPayData = await retryPay.json();

                if (retryPay.ok) {
                    if (autoRefreshSeatsId) clearInterval(autoRefreshSeatsId);
                    window.closeModal('booking-modal');
                    selectedSeats = [];
                    showTicketModal(retryPayData, currentTrip);
                } else {
                    showToast('Lỗi đặt vé: ' + retryPayData.message, 'error');
                    resetBtn();
                    await loadSeatsFromServer();
                }
                return;
            }

            // Lỗi khác
            showToast('Lỗi đặt vé: ' + payData.message, 'error');
            resetBtn();

        } catch (err) {
            console.error(err);
            showToast('Lỗi kết nối!', 'error');
            resetBtn();
        }
    });

    /**
     * 10. Modal vé điện tử sau khi thanh toán thành công
     */
    function showTicketModal(payData, trip) {
        const existing = document.getElementById('ticket-modal');
        if (existing) existing.remove();

        const seats = document.getElementById('summary-seats')?.textContent || '';
        const user = JSON.parse(localStorage.getItem('vexe_user') || '{}');

        const modal = document.createElement('div');
        modal.id = 'ticket-modal';
        modal.className = 'modal active';
        modal.innerHTML = `
            <div class="modal-content" style="max-width:480px;text-align:center;">
                <div style="width:70px;height:70px;background:rgba(16,185,129,0.15);border-radius:50%;display:flex;align-items:center;justify-content:center;margin:0 auto 20px;border: 2px solid rgba(16,185,129,0.4);">
                    <i class="fa-solid fa-check" style="font-size:30px;color:var(--success);"></i>
                </div>
                <h2 style="color:var(--success);margin-bottom:8px;">Đặt Vé Thành Công!</h2>
                <p style="color:var(--text-muted);margin-bottom:25px;">Vé điện tử của bạn đã được tạo</p>

                <div style="background:rgba(0,0,0,0.3);border-radius:14px;padding:20px;margin-bottom:20px;text-align:left;">
                    <div style="display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px dotted var(--border-color);">
                        <span style="color:var(--text-muted);">Hành khách</span>
                        <b>${user.name || 'Khách hàng'}</b>
                    </div>
                    <div style="display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px dotted var(--border-color);">
                        <span style="color:var(--text-muted);">Tuyến</span>
                        <b>${trip.origin} → ${trip.destination}</b>
                    </div>
                    <div style="display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px dotted var(--border-color);">
                        <span style="color:var(--text-muted);">Khởi hành</span>
                        <b>${trip.time}</b>
                    </div>
                    <div style="display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px dotted var(--border-color);">
                        <span style="color:var(--text-muted);">Số đặt vé</span>
                        <b style="color:var(--primary);">#${payData.bookingId}</b>
                    </div>
                </div>

                <!-- QR Code giả lập -->
                <div style="background:white;border-radius:12px;padding:20px;margin:0 auto 20px;display:inline-block;">
                    <div style="width:150px;height:150px;background:linear-gradient(135deg,#1e293b,#0f172a);border-radius:8px;display:flex;align-items:center;justify-content:center;margin:0 auto;">
                        <i class="fa-solid fa-qrcode" style="font-size:80px;color:white;"></i>
                    </div>
                    <div style="font-family:monospace;font-size:11px;color:#333;margin-top:8px;word-break:break-all;">${payData.qrCode}</div>
                </div>

                <p style="font-size:12px;color:var(--text-muted);margin-bottom:20px;">
                    <i class="fa-solid fa-circle-info"></i> Xuất trình mã QR này khi lên xe để check-in
                </p>

                <div style="display:flex;gap:10px;">
                    <button onclick="document.getElementById('ticket-modal').remove();" style="flex:1;padding:12px;border-radius:10px;background:rgba(255,255,255,0.1);border:1px solid var(--border-color);color:white;cursor:pointer;font-family:var(--font-main);font-weight:600;">Đóng</button>
                    <button onclick="viewMyBookings(); document.getElementById('ticket-modal').remove();" style="flex:1;padding:12px;border-radius:10px;background:var(--primary);border:none;color:white;cursor:pointer;font-family:var(--font-main);font-weight:600;">
                        <i class="fa-solid fa-ticket"></i> Xem tất cả vé
                    </button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
        fetchTrips(); // Refresh trip list để cập nhật số chỗ
    }

    /**
     * 11. Xem lịch sử đặt vé (My Bookings)
     */
    window.viewMyBookings = async function () {
        const token = getToken();
        if (!token) { window.openModal('login-modal'); return; }

        const existing = document.getElementById('my-bookings-modal');
        if (existing) existing.remove();

        const modal = document.createElement('div');
        modal.id = 'my-bookings-modal';
        modal.className = 'modal active';
        modal.innerHTML = `
            <div class="modal-content" style="max-width:750px;">
                <button class="close-modal" onclick="document.getElementById('my-bookings-modal').remove();">
                    <i class="fa-solid fa-xmark"></i>
                </button>
                <h2 style="margin-bottom:5px;"><i class="fa-solid fa-ticket" style="color:var(--primary);"></i> Vé Của Tôi</h2>
                <p style="color:var(--text-muted);font-size:14px;margin-bottom:25px;">Lịch sử đặt vé và trạng thái vé</p>
                <div id="my-bookings-content">
                    <div style="text-align:center;padding:40px;color:var(--text-muted);"><i class="fa-solid fa-spinner fa-spin fa-2x"></i></div>
                </div>
            </div>
        `;
        document.body.appendChild(modal);

        try {
            const res = await fetch('/api/my/bookings', { headers: { 'Authorization': 'Bearer ' + token } });
            const bookings = await res.json();
            const container = document.getElementById('my-bookings-content');

            if (!bookings.length) {
                container.innerHTML = '<div style="text-align:center;padding:40px;color:var(--text-muted);"><i class="fa-solid fa-ticket" style="font-size:48px;opacity:0.2;margin-bottom:15px;display:block;"></i>Bạn chưa có vé nào.</div>';
                return;
            }

            container.innerHTML = bookings.map(b => {
                const statusMap = {
                    Completed: { cls: 'success', label: '✓ Đã thanh toán' },
                    Pending: { cls: 'warning', label: '⏳ Chờ xử lý' },
                    Refunded: { cls: 'info', label: '↩ Đã hoàn trả' },
                    Failed: { cls: 'danger', label: '✗ Thất bại' }
                };
                const { cls, label } = statusMap[b.PaymentStatus] || { cls: 'warning', label: b.PaymentStatus };
                const isCancelled = b.BookingStatus === 'Cancelled';

                return `
                <div style="background:var(--surface);border:1px solid ${isCancelled ? 'rgba(239,68,68,0.3)' : 'var(--border-color)'};border-radius:14px;padding:18px 20px;margin-bottom:15px;${isCancelled ? 'opacity:0.7;' : ''}">
                    <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:12px;">
                        <div>
                            <span style="font-size:13px;color:var(--text-muted);">Đơn #${b.BookingID} · ${new Date(b.CreatedAt).toLocaleDateString('vi-VN')}</span>
                            <h3 style="margin-top:4px;">${b.Origin} → ${b.Destination}</h3>
                            <div style="font-size:13px;color:var(--text-muted);margin-top:3px;">${b.CompanyName} | Khởi hành: ${new Date(b.DepartureTime).toLocaleString('vi-VN')}</div>
                        </div>
                        <div style="text-align:right;">
                            <div style="font-size:20px;font-weight:700;color:var(--primary);">${fmtCur(b.TotalPrice)}</div>
                            <span style="background:var(--${cls === 'success' ? 'success' : cls === 'warning' ? 'primary' : 'danger'});opacity:0.8;color:white;padding:3px 10px;border-radius:20px;font-size:12px;font-weight:600;">${isCancelled ? '✗ Đã hủy' : label}</span>
                        </div>
                    </div>
                    <div style="display:flex;justify-content:space-between;align-items:center;padding-top:12px;border-top:1px dotted var(--border-color);">
                        <div style="font-size:14px;">
                            <i class="fa-solid fa-chair" style="color:var(--primary);"></i> Ghế: <b>${b.Seats || '—'}</b>
                            <span style="margin-left:15px;"><i class="fa-solid fa-credit-card" style="color:var(--primary);"></i> ${b.PaymentMethod}</span>
                        </div>
                        ${(!isCancelled && b.PaymentStatus === 'Completed') ? `
                            <button onclick="showQR('${b.QRCode}', '${b.Origin}', '${b.Destination}', '${b.Seats}', ${b.BookingID})" style="padding:7px 14px;border-radius:8px;background:rgba(245,158,11,0.15);border:1px solid rgba(245,158,11,0.3);color:var(--primary);cursor:pointer;font-size:13px;font-weight:600;font-family:var(--font-main);">
                                <i class="fa-solid fa-qrcode"></i> Xem QR
                            </button>
                            <button onclick="cancelBooking(${b.BookingID})" style="padding:7px 14px;border-radius:8px;background:rgba(239,68,68,0.1);border:1px solid rgba(239,68,68,0.3);color:var(--danger);cursor:pointer;font-size:13px;font-family:var(--font-main);margin-left:8px;">
                                <i class="fa-solid fa-xmark"></i> Hủy vé
                            </button>
                        ` : ''}
                    </div>
                </div>`;
            }).join('');
        } catch (e) {
            document.getElementById('my-bookings-content').innerHTML = '<div style="color:var(--danger);text-align:center;padding:20px;">Lỗi tải dữ liệu vé!</div>';
        }
    };

    window.showQR = function (qrCode, origin, dest, seats, bookingId) {
        const existing = document.getElementById('qr-modal');
        if (existing) existing.remove();

        const modal = document.createElement('div');
        modal.id = 'qr-modal';
        modal.className = 'modal active';
        modal.innerHTML = `
            <div class="modal-content" style="max-width:400px;text-align:center;padding:35px;">
                <button class="close-modal" onclick="document.getElementById('qr-modal').remove();" style="top:15px;right:15px;">
                    <i class="fa-solid fa-xmark"></i>
                </button>
                <h3 style="margin-bottom:5px;"><i class="fa-solid fa-qrcode" style="color:var(--primary);"></i> Vé Điện Tử</h3>
                <p style="color:var(--text-muted);font-size:14px;margin-bottom:20px;">${origin} → ${dest}</p>
                <p style="font-size:15px;margin-bottom:15px;">Ghế: <b style="color:var(--primary);font-size:18px;">${seats}</b></p>

                <div style="background:white;border-radius:14px;padding:20px;display:inline-block;margin:0 auto 20px;">
                    <div style="width:160px;height:160px;background:linear-gradient(135deg,#1e293b,#0f172a);border-radius:10px;display:flex;align-items:center;justify-content:center;margin:0 auto;">
                        <i class="fa-solid fa-qrcode" style="font-size:90px;color:white;"></i>
                    </div>
                </div>

                <div style="background:rgba(0,0,0,0.3);border-radius:10px;padding:12px;margin-bottom:15px;">
                    <div style="font-family:monospace;font-size:11px;color:var(--text-muted);word-break:break-all;">${qrCode}</div>
                </div>

                <p style="font-size:12px;color:var(--text-muted);">Đơn #${bookingId} · Xuất trình mã QR này khi lên xe</p>
            </div>
        `;
        document.body.appendChild(modal);
    };

    window.cancelBooking = async function (bookingId) {
        if (!confirm('Bạn có chắc muốn hủy vé này không?\nVé chỉ được hủy trước 2 tiếng khởi hành.')) return;
        try {
            const res = await fetch(`/api/my/bookings/${bookingId}/cancel`, {
                method: 'POST',
                headers: { 'Authorization': 'Bearer ' + getToken() }
            });
            const data = await res.json();
            if (res.ok) {
                showToast(data.message, 'success');
                window.viewMyBookings(); // Refresh
            } else {
                showToast(data.message, 'error');
            }
        } catch (e) {
            showToast('Lỗi kết nối!', 'error');
        }
    };

    /**
     * 12. Form Search
     */
    if (searchForm) {
        searchForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const origin = document.getElementById('origin').value.trim();
            const dest = document.getElementById('destination').value.trim();
            const date = document.getElementById('date').value;
            const busType = document.getElementById('busType').value;
            const timeRange = document.getElementById('timeRange')?.value || 'all';
            const priceRange = document.getElementById('priceRange')?.value || 'all';
            const ratingFilter = document.getElementById('ratingFilter')?.value || 'all';

            const btn = document.querySelector('.btn-search');
            btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Đang tìm...';
            btn.disabled = true;

            const qs = new URLSearchParams();
            if (origin) qs.append('origin', origin);
            if (dest) qs.append('dest', dest);
            if (date) qs.append('date', date);
            if (busType && busType !== 'all') qs.append('busType', busType);
            if (timeRange && timeRange !== 'all') qs.append('timeRange', timeRange);
            if (priceRange && priceRange !== 'all') {
                const [minP, maxP] = priceRange.split('-');
                if (minP) qs.append('priceMin', minP);
                if (maxP) qs.append('priceMax', maxP);
            }
            if (ratingFilter && ratingFilter !== 'all') qs.append('minRating', ratingFilter);

            fetchTrips(qs.toString()).then(() => {
                btn.innerHTML = '<i class="fa-solid fa-magnifying-glass"></i> Tìm Chuyến';
                btn.disabled = false;
                document.getElementById('featured').scrollIntoView({ behavior: 'smooth' });
            });
        });
    }

    /**
     * Đóng modal khi click bên ngoài
     */
    if (document.getElementById('close-modal')) {
        document.getElementById('close-modal').addEventListener('click', () => {
            if (autoRefreshSeatsId) clearInterval(autoRefreshSeatsId);
            bookingModal.classList.remove('active');
            selectedSeats = [];
        });
    }

    // Click outside booking modal
    if (bookingModal) {
        bookingModal.addEventListener('click', (e) => {
            if (e.target === bookingModal) {
                if (autoRefreshSeatsId) clearInterval(autoRefreshSeatsId);
                bookingModal.classList.remove('active');
            }
        });
    }

    /**
     * Toast notification
     */
    window.showToast = function (msg, type = 'info') {
        const colors = { success: 'var(--success)', error: 'var(--danger)', warning: 'var(--primary)', info: '#818cf8' };
        const icons = { success: 'fa-check-circle', error: 'fa-circle-xmark', warning: 'fa-triangle-exclamation', info: 'fa-circle-info' };
        const toast = document.createElement('div');
        toast.style.cssText = `position:fixed;bottom:30px;right:30px;background:var(--surface);border:1px solid ${colors[type]};border-radius:12px;padding:15px 20px;color:white;font-family:var(--font-main);z-index:9999;max-width:350px;box-shadow:0 8px 30px rgba(0,0,0,0.4);animation:fadeUp 0.3s ease;display:flex;align-items:center;gap:12px;`;
        toast.innerHTML = `<i class="fa-solid ${icons[type]}" style="color:${colors[type]};font-size:18px;"></i> <span>${msg}</span>`;
        document.body.appendChild(toast);
        setTimeout(() => { toast.style.opacity = '0'; toast.style.transition = '0.3s'; setTimeout(() => toast.remove(), 300); }, 3500);
    };

    // Load trips on init
    fetchTrips();
});