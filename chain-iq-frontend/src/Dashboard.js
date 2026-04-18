import React, { useState, useEffect, useContext } from 'react';
import { Routes, Route, useLocation, useNavigate, Navigate } from 'react-router-dom';
import Sidebar from './Sidebar';
import { userNavItems } from './navigation';
import Header from './Header';
import DashboardPage from './pages/DashboardPage';
import CryptoAssets from './pages/CryptoAssets';
import Cards from './pages/Cards';
import Withdrawals from './pages/Withdrawals';
import Transactions from './pages/Transactions';
import Trades from './pages/Trades';
import Settings from './pages/Settings';
import Profile from './pages/Profile';
import Notifications from './pages/Notifications';
import Support from './pages/Support';
import { DataContext } from './contexts/DataContext';

const SidebarOverlay = ({ isActive, onClick }) => {
    return (
        <div
            className={`sidebar-overlay ${isActive ? 'active' : ''}`}
            onClick={onClick}
        />
    );
};

const Dashboard = () => {
    const { isLoading, setUserSettingsState, currentUser } = useContext(DataContext);
    const [isSidebarOpen, setSidebarOpen] = useState(false);
    const location = useLocation();
    const navigate = useNavigate();

    const toggleSidebar = () => {
        setSidebarOpen(!isSidebarOpen);
    };

    useEffect(() => {
        const searchParams = new URLSearchParams(location.search);
        const clientName = searchParams.get('clientName');
        const clientEmail = searchParams.get('clientEmail');

        if (clientName || clientEmail) {
            setUserSettingsState((prev) => ({
                ...prev,
                name: clientName || prev.name,
                email: clientEmail || prev.email,
            }));
        }
    }, [location.search, setUserSettingsState]);

    // Reset scroll position when navigating to a new page
    useEffect(() => {
        const mainContainer = document.querySelector('.main-container');
        if (mainContainer) {
            mainContainer.scrollTop = 0;
        }
    }, [location.pathname]);

    if (!isLoading && !currentUser) {
      return <Navigate to="/login" replace />;
    }

    return (
        <div className="dashboard-layout">
            <Sidebar navItems={userNavItems} isActive={isSidebarOpen} />
            <SidebarOverlay isActive={isSidebarOpen} onClick={toggleSidebar} />

            <div className="main-container">
                <Header toggleSidebar={toggleSidebar} />
                <main className={`main-content${location.pathname.includes('/trades') ? ' main-content--fullscreen' : ''}`}>
                    <div className={location.pathname.includes('/support') ? '' : location.pathname.includes('/trades') ? '' : ''}>
                        {isLoading ? (
                            <p>Loading...</p> // Replace with a proper loading spinner
                        ) : (
                            <Routes>
                                <Route index element={<DashboardPage />} />
                                <Route path="crypto-assets" element={<CryptoAssets />} />
                                <Route path="cards" element={<Cards />} />
                                <Route path="withdrawals" element={<Withdrawals />} />
                                <Route path="transactions" element={<Transactions />} />
                                <Route path="trades" element={<Trades />} />
                                <Route path="settings" element={<Settings />} />
                                <Route path="profile" element={<Profile />} />
                                <Route path="notifications" element={<Notifications />} />
                                <Route path="support" element={<Support />} />
                            </Routes>
                        )}
                    </div>
                </main>
                
                {/* Mobile Bottom Navigation */}
                <nav className="mobile-bottom-nav">
                    <div 
                        className={`nav-item ${location.pathname === '/dashboard' ? 'active' : ''}`}
                        onClick={() => navigate('/dashboard')}
                        title="Dashboard"
                    >
                        <i className="fas fa-home nav-item-icon"></i>
                        <span className="nav-item-label">Home</span>
                    </div>
                    <div 
                        className={`nav-item ${location.pathname.includes('/dashboard/crypto-assets') ? 'active' : ''}`}
                        onClick={() => navigate('/dashboard/crypto-assets')}
                        title="Crypto Assets"
                    >
                        <i className="fas fa-coins nav-item-icon"></i>
                        <span className="nav-item-label">Assets</span>
                    </div>
                    <div 
                        className={`nav-item ${location.pathname.includes('/dashboard/cards') ? 'active' : ''}`}
                        onClick={() => navigate('/dashboard/cards')}
                        title="Cards"
                    >
                        <i className="fas fa-credit-card nav-item-icon"></i>
                        <span className="nav-item-label">Cards</span>
                    </div>
                    <div 
                        className={`nav-item ${location.pathname.includes('/dashboard/transactions') ? 'active' : ''}`}
                        onClick={() => navigate('/dashboard/transactions')}
                        title="Transactions"
                    >
                        <i className="fas fa-history nav-item-icon"></i>
                        <span className="nav-item-label">History</span>
                    </div>
                    <div 
                        className={`nav-item ${location.pathname.includes('/dashboard/settings') ? 'active' : ''}`}
                        onClick={() => navigate('/dashboard/settings')}
                        title="Settings"
                    >
                        <i className="fas fa-cog nav-item-icon"></i>
                        <span className="nav-item-label">Settings</span>
                    </div>
                </nav>
            </div>
        </div>
    );
};

export default Dashboard;