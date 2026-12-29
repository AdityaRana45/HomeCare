import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import Navbar from './Navbar';
import Footer from './Footer';

function Layout({ children }) {
  const { pathname } = useLocation();
  const hideFooter = pathname.startsWith('/admin') || pathname.startsWith('/worker');

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [pathname]);

  return (
    <div className="app-wrapper">
      <Navbar />
      <main className="main-content">
        <div key={pathname} className="page-transition">
          {children}
        </div>
      </main>
      {!hideFooter && <Footer />}
    </div>
  );
}

export default Layout;