import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Mail,
  MessageCircle,
  CalendarDays,
  Copy,
  ArrowUpRight,
  Backpack,
  ShieldCheck,
  QrCode,
  Clock3,
} from 'lucide-react';
import TravelFaq from '../../components/common/TravelFaq';
import '../../styles/editorial.css';
import { useLanguage } from '../../context/LanguageContext';

// Optional public contact information, never credentials. No submission endpoint exists.
const emailValue = (import.meta.env.VITE_CONTACT_EMAIL || '').trim();
const supportEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailValue) ? emailValue : '';

export default function Contact() {
  const { language } = useLanguage();
  const isEn = language === 'en';
  const [subject, setSubject] = useState('Tư vấn hành trình');
  const [message, setMessage] = useState('');
  const [notice, setNotice] = useState('');
  const [failure, setFailure] = useState('');
  const content = `Nội dung hỗ trợ: ${subject}\n\n${message.trim()}`;
  const copy = async (event) => {
    event.preventDefault(); setNotice(''); setFailure('');
    try {
      await navigator.clipboard.writeText(content);
      setNotice('Đã sao chép nội dung. Chưa có thông tin nào được gửi; bạn có thể dán vào kênh liên hệ đã được xác nhận.');
    } catch { setFailure('Trình duyệt chưa cho phép sao chép. Bạn có thể chọn và sao chép trực tiếp nội dung đã nhập.'); }
  };
  return <div className="container page-space">
    <header className="page-heading">
      <p className="eyebrow">{isEn ? 'CONTACT & SUPPORT' : 'LIÊN HỆ & HỖ TRỢ'}</p>
      <h1>{isEn ? 'Clarify every detail before setting off.' : 'Cùng làm rõ trước khi lên đường.'}</h1>
      <p>{isEn ? 'Choose the right channel to inquire about trails, check booking & gear rental status, or prepare questions for organizers.' : 'Chọn nơi phù hợp để tìm thông tin về tour, kiểm tra đơn đặt/thuê đồ hoặc chuẩn bị câu hỏi cho người phụ trách.'}</p>
    </header>
    <div className="contact-layout">
      <div className="contact-options">
        <article className="contact-option"><MessageCircle size={24} /><div><h2>{isEn ? 'Pre-Trip AI Information' : 'Thông tin trước chuyến đi'}</h2><p>{isEn ? 'Ask our AI assistant about trail difficulty, packing, and forecasts. Confirm critical details with organizers.' : 'Hỏi trợ lý AI về tour và cách chuẩn bị. Với thông tin chưa rõ, cần xác nhận lại từ người tổ chức.'}</p><Link className="text-link" to="/chat">{isEn ? 'Ask AI' : 'Hỏi AI'} <ArrowUpRight size={17} /></Link></div></article>
        <article className="contact-option"><CalendarDays size={24} /><div><h2>{isEn ? 'Your Bookings & Refunds' : 'Đơn đặt tour của bạn'}</h2><p>{isEn ? 'Inspect booking status, medical declarations, VNPay/MoMo payments, and cancellation requests.' : 'Xem trạng thái, khai báo tham gia và thông tin thanh toán trong từng đơn. Chuẩn bị mã đơn khi cần trao đổi.'}</p><Link className="text-link" to="/my-bookings">{isEn ? 'My bookings' : 'Chuyến đi của tôi'} <ArrowUpRight size={17} /></Link></div></article>
        <article className="contact-option"><Backpack size={24} /><div><h2>{isEn ? 'Gear Rentals & Deposit Return' : 'Thuê đồ & Hoàn cọc'}</h2><p>{isEn ? 'Track 15-minute holds, cancel confirmed rentals before pickup, and review guide deposit settlement.' : 'Theo dõi giữ chỗ 15 phút, hủy đơn trước ngày nhận đồ (hoàn 100%) và biên bản nghiệm thu hoàn cọc.'}</p><Link className="text-link" to="/my-bookings?tab=rentals">{isEn ? 'My gear rentals' : 'Đơn thuê đồ của tôi'} <ArrowUpRight size={17} /></Link></div></article>
        <article className="contact-option"><Mail size={24} /><div><h2>{isEn ? 'Direct Contact' : 'Liên hệ trực tiếp'}</h2>{supportEmail ? <><p>{isEn ? 'Send inquiries to our published support email address.' : 'Gửi nội dung đến email hỗ trợ được website công bố.'}</p><a className="text-link contact-email" href={`mailto:${supportEmail}`}>{supportEmail}</a></> : <p>{isEn ? 'No general hotline is published; check tour or booking details for assigned organizer contacts.' : 'Website chưa công bố email hoặc hotline hỗ trợ chung. Với một tour cụ thể, xem thông tin liên hệ được công bố trong chi tiết tour hoặc đơn của bạn.'}</p>}</div></article>
      </div>
      <form className="contact-compose form-stack" onSubmit={copy}>
        <h2>{isEn ? 'Draft Your Support Message' : 'Chuẩn bị nội dung cần hỗ trợ'}</h2><p className="small muted">{isEn ? 'This form helps you draft and copy your question cleanly without submitting sensitive data. Avoid entering medical notes or card numbers.' : 'Biểu mẫu này giúp soạn và sao chép câu hỏi, không gửi yêu cầu lên hệ thống. Tránh nhập thông tin sức khỏe, mật khẩu hoặc thông tin thẻ.'}</p>
        <label className="field">{isEn ? 'Topic' : 'Chủ đề'}<select value={subject} onChange={(e) => { setSubject(e.target.value); setNotice(''); }}><option>Tư vấn hành trình</option><option>Hỗ trợ đơn đặt tour & hoàn tiền</option><option>Thuê đồ dã ngoại & hoàn cọc</option><option>Góp ý website</option></select></label>
        <label className="field">{isEn ? 'Message' : 'Nội dung'}<textarea required minLength={5} maxLength={2000} value={message} onChange={(e) => { setMessage(e.target.value); setNotice(''); }} placeholder={isEn ? 'What would you like clarified? Include your booking or gear order code if applicable.' : 'Bạn muốn được làm rõ điều gì? Nếu hỏi về đơn đã đặt hoặc đơn thuê đồ, hãy ghi kèm mã đơn.'} /></label>
        {notice && <p className="notice notice-success" role="status">{notice}</p>}
        {failure && <p className="notice notice-error" role="alert">{failure}</p>}
        <button className="btn" type="submit"><Copy size={17} />{isEn ? 'Copy message' : 'Sao chép nội dung'}</button>
        {supportEmail && message.trim().length >= 5 && <a className="text-link" href={`mailto:${supportEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message.trim())}`}>{isEn ? 'Open email app' : 'Mở ứng dụng email'} <ArrowUpRight size={17} /></a>}
      </form>
    </div>

    <section className="contact-extra-section" aria-labelledby="support-guide-heading">
      <div className="about-section-head">
        <p className="eyebrow">{isEn ? 'SELF-SERVICE & REFUND GUIDE' : 'HƯỚNG DẪN XỬ LÝ NHANH & HOÀN TIỀN'}</p>
        <h2 id="support-guide-heading">{isEn ? 'Standard processing timelines & self-service tools' : 'Quy định mốc hoàn tiền & công cụ tự tra cứu'}</h2>
        <p>{isEn ? 'Most schedule changes, cancellations, and certificate verifications can be initiated directly inside your account without waiting.' : 'Phần lớn thao tác hủy đơn, đổi lịch, kiểm tra vé QR và tra cứu chứng nhận đều có thể thực hiện trực tiếp trên tài khoản của bạn.'}</p>
      </div>
      <div className="about-policy-grid">
        <div className="about-policy-card">
          <strong><Clock3 size={16} style={{ verticalAlign: 'text-bottom', marginRight: '6px' }} />{isEn ? 'Tour Cancellation Tiers' : 'Mốc hoàn tiền hủy tour'}</strong>
          <p>{isEn ? 'Cancelled >= 7 days before departure: 100% refund. Between 3 and 6 days: 50% refund. Under 3 days: 0%. Admin confirms with transaction reference.' : 'Trước >= 7 ngày: hoàn 100% tiền tour. Từ 3–6 ngày: hoàn 50%. Dưới 3 ngày: 0%. Sau khi duyệt, Admin đối soát và chuyển trạng thái Đã hoàn tiền.'}</p>
        </div>
        <div className="about-policy-card">
          <strong><ShieldCheck size={16} style={{ verticalAlign: 'text-bottom', marginRight: '6px' }} />{isEn ? 'Gear Rental Cancellation & Deposit' : 'Hủy thuê đồ & Nghiệm thu cọc'}</strong>
          <p>{isEn ? 'Confirmed gear orders cancelled before start date receive 100% refund of rental + deposit. After field return, guides settle deposit based on item condition.' : 'Đơn thuê đồ CONFIRMED hủy trước ngày nhận được hoàn 100% tiền thuê + cọc. Sau chuyến đi, HDV kiểm đếm thực địa và chốt số tiền hoàn cọc.'}</p>
        </div>
        <div className="about-policy-card">
          <strong><QrCode size={16} style={{ verticalAlign: 'text-bottom', marginRight: '6px' }} />{isEn ? 'Certificate & E-Ticket Verification' : 'Xác minh Vé QR & Chứng nhận'}</strong>
          <p>{isEn ? 'Certificates unlock automatically once your trip is marked COMPLETED. Use the public QR verification portal to validate any certificate code.' : 'Giấy chứng nhận A4 chỉ mở khóa khi chuyến đi được xác nhận HOÀN THÀNH. Có thể kiểm chứng tính hợp lệ qua cổng /certificate/verify.'}</p>
        </div>
      </div>
    </section>

    <section className="contact-faq"><p className="eyebrow">{isEn ? 'YOU MIGHT BE LOOKING FOR' : 'CÓ THỂ BẠN ĐANG TÌM'}</p><h2>{isEn ? 'Frequently Asked Questions' : 'Câu hỏi thường gặp'}</h2><TravelFaq /></section>
  </div>;
}
