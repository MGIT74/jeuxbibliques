import { ArrowLeft } from 'lucide-react';
import { AuthModal } from '../components/auth/AuthModal';
import { BannerSlider } from '../components/shared/BannerSlider';

export function LoginPage({ initialMode }: { initialMode: 'signin' | 'signup' }) {
  return (
    <main className="jb-login-page">
      <div className="jb-login-banner"><BannerSlider /></div>
      <AuthModal isOpen inline initialMode={initialMode}/>
      <a href="https://jeuxbibliques.org" className="jb-login-back"><ArrowLeft size={16}/> Retour au site Jeux Bibliques</a>
    </main>
  );
}
