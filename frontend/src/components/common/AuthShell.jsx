import { Link } from 'react-router-dom';
import { ArrowLeft, Compass, Moon, Sun } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';
import { forest } from '../../utils/tour';

export default function AuthShell({ children }) {
  const { theme, toggleTheme } = useTheme();
  const { language, toggleLanguage, t } = useLanguage();
  const isEn = language === 'en';

  return (
    <div className="container auth-layout">
      <div className="auth-story">
        <img src={forest} alt={isEn ? 'Sunlight through forest canopy' : 'Ánh sáng xuyên qua tán rừng'} />
        <div>
          <Compass size={36} strokeWidth={1.2} />
          <h2>
            {isEn ? (
              <>
                One small step.
                <br />
                A new journey.
              </>
            ) : (
              <>
                Một bước nhỏ.
                <br />
                Một hành trình mới.
              </>
            )}
          </h2>
          <p>
            {isEn
              ? 'Beautiful trails are waiting ahead of you.'
              : 'Những cung đường đẹp đang chờ bạn phía trước.'}
          </p>
        </div>
      </div>
      <section className="auth-form">
        <div className="auth-form-topbar">
          <Link className="back-link" to="/">
            <ArrowLeft size={15} />
            {isEn ? 'Back to home' : 'Về trang chủ'}
          </Link>
          <div className="auth-topbar-controls">
            <button
              type="button"
              className="theme-toggle-btn auth-util-btn"
              onClick={toggleTheme}
              aria-label={t('nav.theme_toggle')}
              title={t('nav.theme_toggle')}
            >
              {theme === 'dark' ? <Sun size={15} aria-hidden="true" /> : <Moon size={15} aria-hidden="true" />}
            </button>
            <button
              type="button"
              className="lang-toggle-btn auth-util-btn"
              onClick={toggleLanguage}
              aria-label={t('nav.lang_toggle')}
              title={t('nav.lang_toggle')}
            >
              {isEn ? 'EN' : 'VI'}
            </button>
          </div>
        </div>
        {children}
      </section>
    </div>
  );
}
