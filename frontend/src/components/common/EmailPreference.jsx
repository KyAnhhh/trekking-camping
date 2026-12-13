import { useCallback, useState } from 'react';
import api from '../../api/axiosClient';
import { useLanguage } from '../../context/LanguageContext';
import useResource from '../../hooks/useResource';
import { errorMessage } from '../../utils/tour';

export default function EmailPreference() {
  const { language } = useLanguage();
  const isEn = language === 'en';
  const load = useCallback(async () => (await api.get('/api/notifications/preferences')).data.data, []);
  const { data, loading, error, reload } = useResource(load);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState('');

  async function change(value) {
    setBusy(true);
    setFailure('');
    try {
      await api.put('/api/notifications/preferences', { emailEnabled: value });
      reload();
    } catch (e) {
      setFailure(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      className="panel"
      style={{
        marginBottom: '1.25rem',
        padding: '1.1rem 1.25rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '0.55rem',
      }}
    >
      <h2 style={{ margin: 0, fontSize: '1.05rem' }}>
        {isEn ? 'Email Notification Preferences' : 'Tùy chọn email thông báo'}
      </h2>
      {loading ? (
        <p className="small muted" style={{ margin: 0 }}>{isEn ? 'Loading…' : 'Đang tải…'}</p>
      ) : error ? (
        <p role="alert" className="notice notice-error" style={{ margin: 0 }}>
          {error}{' '}
          <button type="button" className="text-btn" onClick={reload}>
            {isEn ? 'Retry' : 'Thử lại'}
          </button>
        </p>
      ) : (
        <label
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.55rem',
            cursor: busy ? 'not-allowed' : 'pointer',
            fontWeight: 500,
          }}
        >
          <input
            type="checkbox"
            checked={!!data?.emailEnabled}
            disabled={busy}
            style={{ width: 'auto', margin: 0, accentColor: '#059669' }}
            onChange={(e) => change(e.target.checked)}
          />
          <span>
            {isEn
              ? 'Receive email updates on trips and preparation reminders'
              : 'Nhận email cập nhật chuyến đi và nhắc chuẩn bị'}
          </span>
        </label>
      )}
      <p className="small muted" style={{ margin: 0 }}>
        {isEn
          ? 'In-app notifications remain active. Emails are sent when mail delivery is configured by the administrator; this setting does not disable password recovery emails.'
          : 'Thông báo trong website vẫn được giữ. Email chỉ được gửi khi quản trị đã cấu hình dịch vụ; tùy chọn này không tắt email khôi phục mật khẩu.'}
      </p>
      {failure && (
        <p role="alert" className="notice notice-error" style={{ margin: 0 }}>
          {failure}
        </p>
      )}
    </section>
  );
}
