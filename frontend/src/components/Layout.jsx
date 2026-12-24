import Navbar from './Navbar';
import Footer from './Footer';

function Layout({ children }) {
    return (
        <div className="app-wrapper">
            <Navbar />
            <main className="main-content">{children}</main>
            <Footer />
        </div>
    );
}

export default Layout;