import { useCallback, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import { notificationService } from '../../api/notificationService';
import { useLanguage } from '../../context/LanguageContext';
import useResource from '../../hooks/useResource';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import AdminPager from '../../components/common/AdminPager';
import GuideNotificationDetail from './GuideNotificationDetail';
import EmailPreference from './EmailPreference';
import { errorMessage } from '../../utils/tour';
import '../../styles/workspace.css';

const TITLE_EN = {
  'Đã tiếp nhận đơn đặt tour': 'Tour booking received',
  'Có đơn đặt tour mới': 'New tour booking',
  'Đơn đặt tour đã xác nhận': 'Tour booking confirmed',
  'Đơn đặt tour đã hủy': 'Tour booking cancelled',
  'Đơn đặt tour hết thời hạn giữ chỗ': 'Tour booking reservation expired',
  'Chuyến đi đã hoàn thành': 'Trip completed',
  'Thanh toán thành công, đơn đã xác nhận': 'Payment successful, booking confirmed',
  'Giao dịch cần xử lý hoàn tiền': 'Transaction requires refund',
  'Giao dịch chưa thanh toán thành công': 'Payment unsuccessful',
  'Đã xác nhận hoàn tiền': 'Refund confirmed',
  'Có yêu cầu đổi lịch / hủy đơn': 'New schedule change / cancellation request',
  'Yêu cầu đổi lịch / hủy đơn đã được xử lý': 'Schedule change / cancellation request processed',
  'Có khai báo tham gia chờ duyệt': 'Participant declaration pending review',
  'Đã duyệt điều kiện tham gia': 'Participation requirements approved',
  'Cập nhật xem xét yêu cầu tham gia': 'Participation review updated',
  'Chuyến đi khởi hành ngày mai': 'Your trip departs tomorrow',
  'Chuẩn bị chuyến đi trong 3 ngày tới': 'Prepare for your trip in 3 days',
  'Cần hoàn thiện danh sách hành khách': 'Passenger list incomplete',
  'Cập nhật phân công hướng dẫn': 'Guide assignment updated',
  'Hướng dẫn viên đã phản hồi lịch': 'Guide responded to assignment',
  'Có báo cáo sau chuyến đi': 'New post-trip guide report',
  'Chào mừng hướng dẫn viên': 'Welcome aboard, Guide',
  'Đã cấp quyền hướng dẫn viên': 'Guide access granted',
};

const BODY_PHRASES_EN = [
  ['cần kiểm tra trong trang quản trị.', 'requires review in the admin dashboard.'],
  ['Vui lòng hoàn tất khai báo tham gia trong thời hạn của đơn. Đơn chưa được xác nhận thanh toán.', 'Please complete the participant declaration before the deadline. Payment has not been confirmed yet.'],
  ['Cổng thanh toán đã được đối soát. Kiểm tra lịch và chuẩn bị cho chuyến đi.', 'Payment has been verified. Check your schedule and prepare for the trip.'],
  ['Đã ghi nhận tiền nhưng chưa thể xác nhận đơn. Vui lòng liên hệ nhà tổ chức; đây chưa phải xác nhận đã hoàn tiền.', 'Payment was recorded but the booking could not be confirmed. Please contact support; this is not a refund confirmation.'],
  ['Giao dịch đã được xác minh thất bại hoặc hết hạn. Mở chi tiết đơn để kiểm tra bước tiếp theo; chưa có xác nhận thanh toán thành công.', 'Transaction failed or expired. Open booking details to see the next steps; no payment has been confirmed.'],
  ['Xem chi tiết trạng thái đơn trong tài khoản.', 'View full booking status in your account.'],
  ['Vui lòng kiểm tra lịch khởi hành và chuẩn bị trang bị.', 'Please check your departure schedule and prepare your gear.'],
  ['Cảm ơn bạn đã đồng hành. Bạn có thể gửi đánh giá trong chi tiết đơn.', 'Thank you for trekking with us! You can leave a review in the booking details.'],
  ['Đơn đã hủy do quá hạn hoàn tất bước tham gia/thanh toán. Xem chi tiết trong tài khoản.', 'Booking was cancelled due to missed participation/payment deadline. View details in your account.'],
  ['Vui lòng kiểm tra giờ/điểm đón, liên hệ hướng dẫn viên và chuẩn bị đầy đủ trang bị trong chi tiết đơn.', 'Please check pickup time/location, guide contacts, and required gear in your booking details.'],
  ['Kiểm tra checklist, giờ tập trung và điểm đón trong chi tiết đơn.', 'Review your packing checklist, meeting time, and pickup point in booking details.'],
  ['Vui lòng nhập đủ tên hành khách trong chi tiết đơn trước chuyến đi.', 'Please complete all passenger names in your booking details before departure.'],
  ['Bạn đã được gỡ khỏi lịch phân công. Xem lịch làm việc hiện tại.', 'You have been removed from this trip assignment. Check your current schedule.'],
  ['Bạn có phân công mới hoặc thay đổi vai trò. Đăng nhập để xem lịch làm việc.', 'You have a new assignment or role update. Sign in to view your schedule.'],
  ['Tài khoản đã sẵn sàng. Đăng nhập để xem lịch dẫn đoàn được phân công.', 'Your account is ready. Sign in to view your assigned trips.'],
  ['Đăng nhập lại để mở lịch làm việc được phân công.', 'Sign in again to access your assigned guide schedule.'],
  ['Báo cáo mới cần xem xét trong quản trị.', 'A new report is awaiting review in the admin dashboard.'],
  ['đã nhận đoàn', 'accepted the trip'],
  ['từ chối; xem lý do trong quản trị', 'declined; see reason in admin dashboard'],
  ['Cổng thanh toán đã mở. Vui lòng thanh toán để xác nhận đơn.', 'Payment gateway is now open. Please complete payment to confirm your booking.'],
  ['Đã hoàn tất xem xét yêu cầu tham gia.', 'Participation review completed.'],
  ['Đã xác nhận hoàn tiền cho giao dịch.', 'Refund has been confirmed for this transaction.'],
];

function translateNotification(title, body, isEn) {
  if (!isEn) return { title, body };
  const t = TITLE_EN[title?.trim()] || title || '';
  let b = body || '';
  b = b.replace(/^Đơn\s+([A-Z0-9-]+)\.\s*/i, 'Booking $1. ');
  b = b.replace(/^Đơn\s+([A-Z0-9-]+)\s+/i, 'Booking $1 ');
  b = b.replace(/^Phân công lịch #(\d+):\s*/i, 'Schedule #$1 assignment: ');
  for (const [vi, en] of BODY_PHRASES_EN) {
    if (b.includes(vi)) b = b.replace(vi, en);
  }
  return { title: t, body: b };
}

export default function NotificationInbox({ admin = false }) {
  const { language } = useLanguage();
  const isEn = language === 'en';
  const [params, setParams] = useSearchParams(), navigate = useNavigate();
  const page = Math.max(0, Number(params.get('page')) || 0);
  const load = useCallback(async () => (await notificationService.list(page)).data.data, [page]);
  const { data, loading, error, reload } = useResource(load, {
    realtimeEvents: ['NOTIFICATION_', 'GUIDE_', 'BOOKING_', 'PAYMENT_', 'GEAR_RENTAL_'],
  });
  const [busy, setBusy] = useState(false), [failure, setFailure] = useState('');
  const [expanded, setExpanded] = useState(null);
  const guideSchedule = item => admin && item.link === '/admin/guide-assignments'
    ? item.body?.match(/#(\d+)/)?.[1] : null;
  async function mark(item) {
    if (busy) return;
    setBusy(true); setFailure('');
    try {
      if (item) { if (!item.readAt) await notificationService.read(item.id); } else await notificationService.readAll();
      window.dispatchEvent(new Event('notifications:changed'));
      if (item && guideSchedule(item)) {
        setExpanded(current => current === item.id ? null : item.id);
        if (!item.readAt) reload();
        return;
      }
      if (item && /^\/(my-bookings\/\d+|admin\/bookings\/\d+|admin\/guide-assignments|admin\/guide-reports|guide-workspace(\/\d+)?|notifications|admin\/notifications)$/.test(item.link)) navigate(item.link);
      else reload();
    } catch (e) { setFailure(errorMessage(e)); } finally { setBusy(false); }
  }
  return <div className={admin ? 'admin-notifications' : 'container workspace-page'}>
    <header className="admin-page-heading">
      <div>
        <p className="eyebrow">
          {admin
            ? (isEn ? 'ADMIN / INBOX' : 'QUẢN TRỊ / HỘP THƯ')
            : (isEn ? 'TREK & CAMP / INBOX' : 'TREK & CAMP / HỘP THƯ')}
        </p>
        <h1>
          {admin
            ? (isEn ? 'Admin Notifications' : 'Thông báo quản trị')
            : (isEn ? 'Your Notifications.' : 'Thông báo của bạn.')}
        </h1>
        <p>
          {admin
            ? (isEn ? 'Track updates and tour bookings that require your attention.' : 'Theo dõi các cập nhật và đơn đặt tour cần bạn xử lý.')
            : (isEn ? 'Updates on your tour bookings, trips, and guide assignments.' : 'Cập nhật về đơn đặt tour, chuyến đi và lịch phân công.')}
        </p>
      </div>
      <Bell size={32} aria-hidden="true" />
    </header>
    <EmailPreference />
    <div className="list-toolbar notification-toolbar">
      <span>
        {data
          ? (isEn ? `${data.unread} unread notification${data.unread === 1 ? '' : 's'}` : `${data.unread} thông báo chưa đọc`)
          : (isEn ? 'Personal notifications' : 'Thông báo cá nhân')}
      </span>
      <div className="notification-actions">
        <button className="btn btn-outline btn-small" disabled={busy || loading || !data?.unread} onClick={() => mark()}>
          <CheckCheck size={17} />
          {isEn ? 'Mark all as read' : 'Đánh dấu tất cả đã đọc'}
        </button>
      </div>
    </div>
    {failure && <p role="alert" className="notice notice-error">{failure}</p>}
    {loading ? <LoadingSpinner /> : error ? <EmptyState error title={isEn ? 'Unable to load notifications' : 'Chưa tải được thông báo'} description={error} onRetry={reload} /> : <>
      {!data?.items.length ? (
        <EmptyState
          title={isEn ? 'No notifications yet' : 'Bạn chưa có thông báo'}
          description={isEn ? 'New notifications will appear here whenever there is an update for your account.' : 'Thông báo mới sẽ xuất hiện khi có cập nhật dành cho tài khoản của bạn.'}
        />
      ) : (
        <div className="workspace-list">
          {data.items.map(item => {
            const loc = translateNotification(item.title, item.body, isEn);
            return (
              <article className={'panel notification-item' + (item.readAt ? '' : ' is-unread')} key={item.id}>
                <div>
                  <span className="small muted">
                    {item.readAt ? (isEn ? 'Read' : 'Đã đọc') : (isEn ? 'Unread' : 'Chưa đọc')} · {new Date(item.createdAt).toLocaleString(isEn ? 'en-US' : 'vi-VN')}
                  </span>
                  <h2>{loc.title}</h2>
                  <p>{loc.body}</p>
                </div>
                <button
                  className="btn btn-outline btn-small"
                  disabled={busy}
                  aria-expanded={guideSchedule(item) ? expanded === item.id : undefined}
                  aria-controls={guideSchedule(item) ? `notification-detail-${item.id}` : undefined}
                  onClick={() => mark(item)}
                >
                  {expanded === item.id
                    ? (isEn ? 'Collapse ↑' : 'Thu gọn ↑')
                    : (isEn ? 'View details →' : 'Xem chi tiết →')}
                </button>
                {expanded === item.id && guideSchedule(item) && (
                  <div id={`notification-detail-${item.id}`} className="notification-detail-container">
                    <GuideNotificationDetail scheduleId={guideSchedule(item)} />
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
      <div className="notification-pagination">
        <AdminPager data={data} busy={busy} onPage={p => { setExpanded(null); setParams({ page: String(p) }); }} />
      </div>
    </>}
  </div>;
}
