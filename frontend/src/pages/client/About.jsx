import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  Backpack,
  Compass,
  Cpu,
  HeartPulse,
  Leaf,
  QrCode,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { forest } from "../../utils/tour";
import "../../styles/editorial.css";
import Reveal from '../../components/common/Reveal';
import { useLanguage } from '../../context/LanguageContext';

export default function About() {
  const { language } = useLanguage();
  const isEn = language === 'en';

  return (
    <div className="container field-journal">
      <section className="about-intro" aria-labelledby="about-heading">
        <div className="journal-heading">
          <p className="eyebrow">{isEn ? 'ABOUT US · TREK & CAMP' : 'VỀ CHÚNG TÔI · TREK & CAMP'}</p>
          <h1 id="about-heading">
            {isEn ? 'Closer to Nature.' : 'Gần thiên nhiên hơn.'}
            <br />
            <span>{isEn ? 'Begins with Deep Understanding.' : 'Bắt đầu từ sự thấu hiểu.'}</span>
          </h1>
          <p>
            {isEn
              ? 'An expedition begins with many questions: where to venture, what gear to pack, which itinerary fits best? Trek & Camp is designed to illuminate your path before you commit.'
              : 'Một chuyến đi bắt đầu từ nhiều câu hỏi: đi đâu, cần chuẩn bị gì, lịch trình nào phù hợp? Trek & Camp được xây dựng để giúp bạn tìm hiểu trước khi lựa chọn.'}
          </p>
          <Link className="text-link" to="/tours">
            {isEn ? 'Explore tours' : 'Khám phá tour'} <ArrowUpRight size={18} />
          </Link>
        </div>
        <figure className="about-image">
          <img src={forest} alt="Không gian cây xanh giữa thiên nhiên" width="640" height="720" />
          <figcaption>{isEn ? 'Understand every trail before each step.' : 'Hiểu hành trình trước mỗi bước chân.'}</figcaption>
        </figure>
      </section>

      <section className="about-metrics-grid" aria-label={isEn ? 'Platform Overview Metrics' : 'Chỉ số tổng quan nền tảng'}>
        <article className="about-metric-card">
          <span className="about-metric-value">14+</span>
          <span className="about-metric-label">{isEn ? 'Standardized Trails' : 'Cung đường chuẩn hóa'}</span>
          <p>{isEn ? 'From weekend hills to 3,143m alpine summits across 3 regions.' : 'Từ đồi cỏ cuối tuần đến đỉnh cao trên 3.000m khắp 3 miền.'}</p>
        </article>
        <article className="about-metric-card">
          <span className="about-metric-value">2-Tier AI</span>
          <span className="about-metric-label">{isEn ? 'Gemini RAG & Edge YOLO26' : 'Gemini RAG & Edge YOLO26'}</span>
          <p>{isEn ? 'Combines semantic trail consultation with 0.04s 8-class gear vision.' : 'Kết hợp tư vấn lịch trình ngữ nghĩa và nhận diện 8 nhóm đồ 0.04s.'}</p>
        </article>
        <article className="about-metric-card">
          <span className="about-metric-value">10+</span>
          <span className="about-metric-label">{isEn ? 'Field-Ready Rental Gear' : 'Trang bị thuê theo ngày'}</span>
          <p>{isEn ? 'Real-time date-range inventory lock with 15-minute checkout hold.' : 'Kiểm tra tồn kho theo ngày đi, giữ chỗ 15 phút & hoàn cọc minh bạch.'}</p>
        </article>
        <article className="about-metric-card">
          <span className="about-metric-value">100%</span>
          <span className="about-metric-label">{isEn ? 'QR Tickets & Certificates' : 'Vé QR & Chứng nhận A4'}</span>
          <p>{isEn ? 'Instant digital check-in, encrypted health forms, and verified summits.' : 'Điểm danh mã QR, mã hóa khai báo y tế & chứng nhận chinh phục công khai.'}</p>
        </article>
      </section>

      <section className="about-purpose" aria-labelledby="purpose-heading">
        <p className="eyebrow">{isEn ? 'WHY TREK & CAMP?' : 'VÌ SAO CÓ TREK & CAMP?'}</p>
        <div>
          <h2 id="purpose-heading">{isEn ? 'Bringing all essential information together' : 'Đưa thông tin cần thiết về cùng một nơi'}</h2>
          <p>
            {isEn
              ? 'Trek & Camp is a graduation project developing an intelligent trail assistant supporting tour consultation, custom itineraries, and outdoor expeditions. The platform integrates tour discovery, AI conversation, and trip management into one seamless experience.'
              : 'Trek & Camp là dự án đồ án tốt nghiệp về trợ lý thông minh hỗ trợ tư vấn, gợi ý lịch trình và đặt tour trekking/camping. Website kết nối việc khám phá tour, trò chuyện với AI và quản lý chuyến đi trong một trải nghiệm.'}
          </p>
          <p>
            {isEn
              ? 'Tour data is curated for educational illustration and inspiration. Departure dates, pricing, and operational logistics should be confirmed with organizers for actual field trips.'
              : 'Dữ liệu tour có thể được sử dụng để tham khảo và minh họa học thuật. Lịch khởi hành, giá và thông tin tổ chức cần được xác nhận với đơn vị cung cấp trước một chuyến đi thực tế.'}
          </p>
        </div>
      </section>

      <section className="about-journey" aria-labelledby="journey-heading">
        <p className="eyebrow">{isEn ? 'FROM IDEA TO THE TRAIL' : 'TỪ Ý TƯỞNG ĐẾN CHUYẾN ĐI'}</p>
        <h2 id="journey-heading">{isEn ? 'Informed decisions at every milestone' : 'Chủ động ở từng bước lựa chọn'}</h2>
        <ol>
          <li>
            <span aria-hidden="true">01</span>
            <div>
              <h3>{isEn ? 'Explore Itineraries' : 'Tìm hiểu hành trình'}</h3>
              <p>
                {isEn
                  ? 'Inspect trails, read day-by-day itineraries, terrain difficulty parameters, and assigned guides.'
                  : 'Khám phá tour, đọc lịch trình, thông số hành trình và thông tin hướng dẫn viên khi được công bố.'}
              </p>
              <Link to="/tours">
                {isEn ? 'View tours' : 'Xem tour'} <ArrowUpRight size={16} />
              </Link>
            </div>
          </li>
          <li>
            <span aria-hidden="true">02</span>
            <div>
              <h3>{isEn ? 'Consult with AI' : 'Trao đổi nhu cầu'}</h3>
              <p>
                {isEn
                  ? 'Ask our AI assistant about gear requirements or generate personalized itineraries based on your schedule.'
                  : 'Hỏi AI về tour hoặc tạo gợi ý lịch trình theo mong muốn. Đối chiếu nguồn và hỏi lại khi thông tin chưa rõ.'}
              </p>
              <Link to="/planner">
                {isEn ? 'Trip planner' : 'Lập lịch trình'} <ArrowUpRight size={16} />
              </Link>
            </div>
          </li>
          <li>
            <span aria-hidden="true">03</span>
            <div>
              <h3>{isEn ? 'Confirm & Prepare' : 'Kiểm tra và xác nhận'}</h3>
              <p>
                {isEn
                  ? 'Carefully check departure dates, party size, pricing, and health requirements before booking.'
                  : 'Xem kỹ ngày đi, số khách, giá và yêu cầu tham gia trước khi đặt. Theo dõi trạng thái và các bước tiếp theo trong tài khoản.'}
              </p>
              <Link to="/my-bookings">
                {isEn ? 'My bookings' : 'Chuyến đi của tôi'} <ArrowUpRight size={16} />
              </Link>
            </div>
          </li>
        </ol>
      </section>

      <Reveal className="about-pillars-section" aria-labelledby="pillars-heading">
        <div className="about-section-head">
          <h2 id="pillars-heading">
            {isEn ? 'Four pillars behind every safe expedition' : 'Bốn trụ cột cho mỗi chuyến đi an toàn'}
          </h2>
        </div>

        <div className="about-pillars-grid">
          <article className="about-pillar-card">
            <span className="about-pillar-icon"><HeartPulse size={22} /></span>
            <h3>{isEn ? 'Medical & Summit Weather Safety' : 'An toàn Y tế & Khí tượng đỉnh'}</h3>
            <p>
              {isEn
                ? 'Encrypted health declarations, emergency contacts, and lapse-rate summit temperature forecasts before departure.'
                : 'Mã hóa khai báo sức khỏe, lưu liên hệ khẩn cấp và tính nhiệt độ thực tế tại đỉnh núi theo độ cao trước giờ khởi hành.'}
            </p>
          </article>

          <article className="about-pillar-card">
            <span className="about-pillar-icon"><Sparkles size={22} /></span>
            <h3>{isEn ? 'Transparent AI Assistance' : 'Trợ lý AI minh bạch nguồn'}</h3>
            <p>
              {isEn
                ? 'Spring AI RAG grounds answers in verified tour records and renders interactive Generative UI cards without hallucinating prices.'
                : 'Spring AI RAG đối chiếu trực tiếp dữ liệu tour thực tế, kết xuất thẻ tương tác hai chiều và nói không với bịa đặt giá.'}
            </p>
          </article>

          <article className="about-pillar-card">
            <span className="about-pillar-icon"><Backpack size={22} /></span>
            <h3>{isEn ? 'O2O Gear Rental Ecosystem' : 'Hệ sinh thái Thuê đồ O2O'}</h3>
            <p>
              {isEn
                ? 'Rent missing equipment online after AI Vision scanning, pick up at the trailhead with guides, and settle deposits transparently.'
                : 'Thuê nhanh đồ thiếu ngay sau khi AI soát ảnh balo, nhận đồ trực tiếp từ Hướng dẫn viên và nghiệm thu hoàn cọc minh bạch.'}
            </p>
          </article>

          <article className="about-pillar-card">
            <span className="about-pillar-icon"><Leaf size={22} /></span>
            <h3>{isEn ? 'Leave No Trace Stewardship' : 'Du lịch xanh Leave No Trace'}</h3>
            <p>
              {isEn
                ? 'Promoting reusable hydration packs, waste carry-out discipline, and respect for local forest ecosystems.'
                : 'Khuyến khích dùng túi nước tái sử dụng, thu gom 100% rác thải nhựa ra khỏi rừng và tôn trọng hệ sinh thái bản địa.'}
            </p>
          </article>
        </div>
      </Reveal>

      <Reveal className="about-tech-section" aria-labelledby="tech-heading">
        <div className="about-section-head">
          <h2 id="tech-heading">
            {isEn ? 'Built as a complete end-to-end trekking platform' : 'Kiến trúc công nghệ đồng bộ từ lúc tìm hiểu đến khi về đích'}
          </h2>
        </div>

        <div className="about-tech-grid">
          <article className="about-tech-card">
            <div className="about-tech-top">
              <Compass size={22} color="var(--forest)" />
            </div>
            <h3>{isEn ? 'Intelligent Discovery & Real-Time Chat' : 'Tìm kiếm Ngữ nghĩa & Chat Generative UI'}</h3>
            <p>
              {isEn
                ? 'Search naturally by mood or terrain ("cloud hunting 2 days"), compare tours side-by-side, inspect timelines, and start bookings right inside the AI chat window.'
                : 'Tìm tour theo ngôn ngữ tự nhiên ("săn mây nhẹ nhàng 2 ngày"), so sánh đối xứng 2 cung đường, xem dòng thời gian và đặt chỗ + thuê đồ ngay trong khung chat AI.'}
            </p>
            <Link className="text-link" to="/chat">
              {isEn ? 'Open AI Assistant' : 'Trải nghiệm Trợ lý AI'} <ArrowUpRight size={16} />
            </Link>
          </article>

          <article className="about-tech-card">
            <div className="about-tech-top">
              <Cpu size={22} color="var(--forest)" />
            </div>
            <h3>{isEn ? 'AI Gear Vision & 1-Click Upsell' : 'Soát hành trang qua ảnh & Gợi ý thuê đồ'}</h3>
            <p>
              {isEn
                ? 'Upload a photo of your backpack or hiking boots to detect 8 outdoor equipment classes instantly, score trail readiness, and rent any missing gear with one click.'
                : 'Tải ảnh balo hoặc giày leo núi để mô hình thị giác máy tính nhận diện 8 nhóm vật dụng, chấm điểm mức độ sẵn sàng và gợi ý thuê ngay món còn thiếu.'}
            </p>
            <Link className="text-link" to="/gear-check">
              {isEn ? 'Try AI Gear Check' : 'Thử AI Soát Đồ'} <ArrowUpRight size={16} />
            </Link>
          </article>

          <article className="about-tech-card">
            <div className="about-tech-top">
              <ShieldCheck size={22} color="var(--forest)" />
            </div>
            <h3>{isEn ? 'Safe Checkout & Transparent Refund Tiers' : 'Thanh toán an toàn & Hoàn tiền theo mốc'}</h3>
            <p>
              {isEn
                ? 'Verified VNPay and MoMo sandbox callbacks, WebSocket status updates, and automated refund rules (100% >=7 days, 50% 3–6 days, 100% gear cancel before pickup).'
                : 'Đối soát chữ ký VNPay/MoMo hai chiều, cập nhật trạng thái WebSocket tức thì và áp dụng mốc hoàn tiền tự động (100% trước >=7 ngày, 50% từ 3–6 ngày, hoàn 100% đơn thuê đồ trước ngày nhận).'}
            </p>
            <Link className="text-link" to="/gear-rental">
              {isEn ? 'Browse Rental Gear' : 'Xem kho đồ dã ngoại'} <ArrowUpRight size={16} />
            </Link>
          </article>

          <article className="about-tech-card">
            <div className="about-tech-top">
              <QrCode size={22} color="var(--forest)" />
            </div>
            <h3>{isEn ? 'Digital E-Tickets & Verified Summit Certificates' : 'Vé điện tử QR & Chứng nhận Chinh phục'}</h3>
            <p>
              {isEn
                ? 'Check in at the trailhead with dynamic QR E-Tickets, and once your guide marks the expedition COMPLETED, unlock a printable landscape A4 certificate with public QR verification.'
                : 'Check-in tại điểm tập kết bằng vé QR động; sau khi đoàn hoàn tất hành trình, hệ thống mở khóa Giấy chứng nhận A4 ngang kèm cổng tra cứu xác thực công khai.'}
            </p>
            <Link className="text-link" to="/departures">
              {isEn ? 'Upcoming Departures' : 'Xem lịch khởi hành'} <ArrowUpRight size={16} />
            </Link>
          </article>
        </div>
      </Reveal>

      <Reveal className="about-policy-section" aria-labelledby="policy-heading">
        <div className="about-section-head">
          <p className="eyebrow">{isEn ? 'OPERATIONAL COMMITMENTS' : 'CAM KẾT VẬN HÀNH & CHÍNH SÁCH'}</p>
          <h2 id="policy-heading">
            {isEn ? 'Clear rules before you book or rent' : 'Minh bạch quy định trước khi đặt tour & thuê đồ'}
          </h2>
        </div>

        <div className="about-policy-grid">
          <div className="about-policy-card">
            <strong>{isEn ? 'Tour Cancellation Policy' : 'Chính sách hủy tour theo mốc'}</strong>
            <p>
              {isEn
                ? 'Cancel >= 7 days before departure: 100% refund. Between 3 and 6 days: 50% refund. Under 3 days: 0%. Linked gear rentals are automatically cascade-cancelled.'
                : 'Hủy trước >= 7 ngày khởi hành: hoàn 100%. Từ 3 đến 6 ngày: hoàn 50%. Dưới 3 ngày: 0%. Đơn thuê đồ đi kèm tour được tự động hủy đồng bộ (Cascade Cancel).'}
            </p>
          </div>
          <div className="about-policy-card">
            <strong>{isEn ? 'Gear Rental & Deposit Return' : 'Thuê đồ & Hoàn cọc thực địa'}</strong>
            <p>
              {isEn
                ? 'Pending orders hold inventory for 15 minutes. Confirmed rentals can be cancelled 100% before pickup date. After the trip, guides inspect items and settle deposits.'
                : 'Đơn chờ thanh toán giữ tồn kho 15 phút. Đơn đã xác nhận được hủy hoàn 100% trước ngày nhận đồ. Sau chuyến đi, HDV nghiệm thu hư hại và chốt hoàn cọc.'}
            </p>
          </div>
          <div className="about-policy-card">
            <strong>{isEn ? 'Health Privacy & Data Protection' : 'Bảo mật thông tin y tế'}</strong>
            <p>
              {isEn
                ? 'Personal IDs and medical declarations are encrypted and accessible only to authorized trip organizers and assigned field guides—never sent to external AI models.'
                : 'CCCD và khai báo sức khỏe được mã hóa lưu trữ riêng, chỉ phục vụ điều phối an toàn bởi quản trị viên & HDV phụ trách, tuyệt đối không gửi sang mô hình AI.'}
            </p>
          </div>
        </div>
      </Reveal>

      <Reveal className="about-purpose" aria-labelledby="about-information-heading">
        <p className="eyebrow">{isEn ? 'EMPOWERING YOUR JOURNEY' : 'THÔNG TIN ĐỂ BẠN CHỦ ĐỘNG'}</p>
        <div>
          <h2 id="about-information-heading">
            {isEn ? 'AI assists your discovery; You decide the path' : 'AI hỗ trợ tìm hiểu, bạn quyết định hành trình'}
          </h2>
          <p>
            {isEn
              ? 'Our assistant recommends tours and answers questions from our verified knowledge repository. Always review summaries before confirming bookings.'
              : 'Trợ lý có thể gợi ý tour và trả lời từ kho thông tin của website. Hãy mở nguồn tham khảo, kiểm tra lịch và xem lại tóm tắt trước khi xác nhận đơn. Khi thiếu thông tin, việc hỏi lại giúp tránh hiểu nhầm.'}
          </p>
          <div className="content-links">
            <Link className="text-link" to="/contact">
              {isEn ? 'Get support' : 'Tìm hỗ trợ'} <ArrowUpRight size={17} />
            </Link>
            <Link className="text-link" to="/destinations">
              {isEn ? 'Discover destinations' : 'Khám phá điểm đến'} <ArrowUpRight size={17} />
            </Link>
          </div>
        </div>
      </Reveal>

      <section className="journal-next" aria-labelledby="about-next-heading">
        <div>
          <p className="eyebrow">{isEn ? 'PREPARED FOR ADVENTURE' : 'ĐỒNG HÀNH TỪ KHÂU CHUẨN BỊ'}</p>
          <h2 id="about-next-heading">
            {isEn ? 'A little preparation, wonders to discover.' : 'Một chút chuẩn bị, nhiều điều để khám phá.'}
          </h2>
        </div>
        <Link className="btn" to="/handbook">
          {isEn ? 'Read Handbook' : 'Đọc cẩm nang'} <ArrowUpRight size={18} />
        </Link>
      </section>
    </div>
  );
}
