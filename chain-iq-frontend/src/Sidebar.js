import React, { useContext } from 'react';
import { NavLink } from 'react-router-dom';
import { DataContext } from './contexts/DataContext';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

const Sidebar = ({ navItems, isActive }) => {
    const { cryptoDataState, cardDataState } = useContext(DataContext);

    const totalCryptoBalance = cryptoDataState.reduce((acc, asset) => acc + (asset.balance * asset.price), 0);
    const totalFiatBalance = cardDataState.reduce((acc, card) => acc + card.balance, 0);

    return (
        <aside className={`sidebar ${isActive ? 'active' : ''}`} id="sidebar">
            <div className="sidebar-header">
                <div className="logo-container">
                    <div id="logo-img" className="logo-img">CIQ</div>
                    <div>
                        <span id="logo-text" className="logo-text">Chain-IQ</span>
                        <div id="online-badge" className="online-badge hidden">
                            <div className="online-dot"></div>
                            <span>Online</span>
                        </div>
                    </div>
                </div>
            </div>

            <div className="sidebar-content">
                <div className="account-card">
                    <div className="account-header">
                        <span className="account-title">Account Balance</span>
                        <div className="account-actions">
                            <button className="account-action"><i className="fas fa-credit-card"></i></button>
                            <button className="account-action"><i className="fas fa-eye"></i></button>
                        </div>
                    </div>
                    <div className="balance-item">
                        <div className="balance-label">
                            <i className="fas fa-dollar-sign"></i>
                            <span>Fiat Balance</span>
                        </div>
                        <div className="balance-value" id="sidebar-fiat-balance">{`${totalFiatBalance.toFixed(2)}`}</div>
                    </div>
                    <div className="balance-item">
                        <div className="balance-label">
                            <i className="fas fa-coins"></i>
                            <span>Total Crypto Assets</span>
                        </div>
                        <div className="balance-value" id="sidebar-crypto-balance">{`${totalCryptoBalance.toFixed(2)}`}</div>
                    </div>
                    <NavLink to="/crypto-assets" className="wallet-button" id="wallet-button">
                        <i className="fas fa-wallet"></i>
                        <span>Wallet</span>
                    </NavLink>
                </div>

                <div className="menu-section">
                    <h3 className="menu-title">Main Menu</h3>
                    <ul className="menu-list">
                        {navItems.mainMenu.map(item => (
                            <li key={item.id}>
                                <NavLink to={item.path} end={item.id === 'dashboard'} className="menu-link">
                                    <FontAwesomeIcon icon={item.icon} className="menu-icon" />
                                    <span className="menu-text">{item.text}</span>
                                </NavLink>
                            </li>
                        ))}
                    </ul>
                </div>
                
                <div className="menu-section">
                    <h3 className="menu-title">Account Settings</h3>
                    <ul className="menu-list">
                        {navItems.accountSettings.map(item => (
                            <li key={item.id}>
                                <NavLink to={item.path} className="menu-link">
                                    <FontAwesomeIcon icon={item.icon} className="menu-icon" />
                                    <span className="menu-text">{item.text}</span>
                                </NavLink>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>

            <div className="logout-section">
                <NavLink to={navItems.logout.path} className="logout-link">
                    <FontAwesomeIcon icon={navItems.logout.icon} className="menu-icon" />
                    <span className="menu-text">{navItems.logout.text}</span>
                </NavLink>
            </div>
        </aside>
    )
}

export default Sidebar;