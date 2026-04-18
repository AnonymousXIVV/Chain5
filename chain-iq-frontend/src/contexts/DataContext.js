
import React, { createContext, useState, useEffect, useRef } from 'react';
import { authLogin, authRegister, getCryptoData, getTransactionData, getCardData, getNotifications, getUserSettings, getPlatformSettings, getSimulatedUsers, changeAccountPassword, getLead } from '../api';

const COINGECKO_IDS = {
  BTC: 'bitcoin', ETH: 'ethereum', BNB: 'binancecoin', SOL: 'solana',
  XRP: 'ripple', ADA: 'cardano', DOGE: 'dogecoin', AVAX: 'avalanche-2',
  DOT: 'polkadot', LINK: 'chainlink', MATIC: 'matic-network', LTC: 'litecoin',
  USDT: 'tether', USDC: 'usd-coin', UNI: 'uniswap', ATOM: 'cosmos',
  TRX: 'tron', SHIB: 'shiba-inu', TON: 'the-open-network', BCH: 'bitcoin-cash',
};

export const DataContext = createContext();

const getBalanceValue = (balances, asset) => {
  if (!balances || !asset) return 0;
  const candidates = [asset.id, asset.ticker, asset.ticker?.toLowerCase(), asset.asset, asset.asset?.toLowerCase()].filter(Boolean);
  for (const key of candidates) {
    if (Object.prototype.hasOwnProperty.call(balances, key)) {
      const value = Number(balances[key]);
      return Number.isFinite(value) ? value : 0;
    }
  }
  return 0;
};

export const DataProvider = ({ children }) => {
  const [cryptoDataState, setCryptoDataState] = useState([]);
  const [transactionDataState, setTransactionDataState] = useState([]);
  const [cardDataState, setCardDataState] = useState([]);
  const [notificationsDataState, setNotificationsDataState] = useState([]);
  const [userSettingsState, setUserSettingsState] = useState({});
  const [platformSettingsState, setPlatformSettingsState] = useState({});
  const [simulatedUsersState, setSimulatedUsersState] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [authError, setAuthError] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const cryptoLoadedRef = useRef(false);

  // Restore session from localStorage
  useEffect(() => {
    const storedUsers = localStorage.getItem('chainiq_simulated_users');
    const storedCurrentUser = localStorage.getItem('chainiq_current_user');

    if (storedUsers) {
      try {
        setSimulatedUsersState(JSON.parse(storedUsers));
      } catch {
        localStorage.removeItem('chainiq_simulated_users');
      }
    }

    if (storedCurrentUser) {
      try {
        setCurrentUser(JSON.parse(storedCurrentUser));
      } catch {
        localStorage.removeItem('chainiq_current_user');
      }
    }
  }, []);

  // Persist simulated users
  useEffect(() => {
    if (simulatedUsersState.length > 0) {
      localStorage.setItem('chainiq_simulated_users', JSON.stringify(simulatedUsersState));
    }
  }, [simulatedUsersState]);

  // Persist current user
  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('chainiq_current_user', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('chainiq_current_user');
    }
  }, [currentUser]);

  // Sync user settings with current user
  useEffect(() => {
    if (currentUser) {
      setUserSettingsState(prev => ({
        ...prev,
        name: currentUser.name,
        email: currentUser.email,
      }));
    }
  }, [currentUser]);

  useEffect(() => {
    if (!currentUser?.balances) return;
    setCryptoDataState(prev => prev.map(asset => ({
      ...asset,
      balance: getBalanceValue(currentUser.balances, asset),
    })));
  }, [currentUser?.id, currentUser?.balances]);

  useEffect(() => {
    if (!currentUser?.id) return;
    let cancelled = false;

    const refreshCurrentAccount = async () => {
      try {
        if (currentUser.id.startsWith('lead-')) {
          const [lead, transactions, cards] = await Promise.all([
            getLead(currentUser.id),
            getTransactionData(currentUser.id),
            getCardData(),
          ]);
          if (cancelled) return;
          setCurrentUser(prev => prev?.id === lead.id ? {
            ...prev,
            name: lead.name || prev.name,
            email: lead.email || prev.email,
            phone: lead.phone || prev.phone,
            status: lead.accountStatus || prev.status,
            kycStatus: lead.kycStatus || prev.kycStatus,
            balances: lead.balances || {},
            balanceHistory: lead.balanceHistory || [],
          } : prev);
          setTransactionDataState(Array.isArray(transactions) ? transactions : []);
          setCardDataState(Array.isArray(cards) ? cards.filter(card => card.userId === currentUser.id) : []);
        }
      } catch (error) {
        console.error('Failed to refresh current account:', error);
      }
    };

    refreshCurrentAccount();
    const intervalId = window.setInterval(refreshCurrentAccount, 7000);
    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, [currentUser?.id]);

  // Fetch platform and app data
  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        const [crypto, transactions, cards, notifications, platformSettings] = await Promise.all([
          getCryptoData(),
          getTransactionData(),
          getCardData(),
          getNotifications(),
          getPlatformSettings(),
        ]);
        setCryptoDataState(crypto);
        setTransactionDataState(transactions);
        setCardDataState(cards);
        setNotificationsDataState(notifications);
        setPlatformSettingsState(platformSettings);
        setUserSettingsState({
          name: '',
          email: '',
          currency: 'USD',
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          showCardBalance: true,
          onlineStatus: true,
          priceAlertEnabled: false,
          priceAlertAsset: null,
          priceAlertLastPrice: 0,
        });
      } catch (error) {
        console.error("Failed to fetch data:", error);
        setCryptoDataState([]);
        setTransactionDataState([]);
        setCardDataState([]);
        setNotificationsDataState([]);
        setPlatformSettingsState({ cardBrandName: 'Chain-IQ', cardTypes: {} });
        setUserSettingsState({
          name: '',
          email: '',
          currency: 'USD',
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          showCardBalance: true,
          onlineStatus: true,
          priceAlertEnabled: false,
          priceAlertAsset: null,
          priceAlertLastPrice: 0,
        });
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);

  // Load user-specific settings when user changes
  useEffect(() => {
    if (!currentUser) return;
    const loadUserSettings = async () => {
      try {
        const settings = await getUserSettings(currentUser.id);
        setUserSettingsState(prev => ({
          ...prev,
          ...settings,
          name: currentUser.name,
          email: currentUser.email,
          showCardBalance: Boolean(settings.showCardBalance),
          onlineStatus: Boolean(settings.onlineStatus),
        }));
      } catch (error) {
        console.error('Failed to load user settings:', error);
      }
    };
    loadUserSettings();
  }, [currentUser]);

  // Load simulated users from backend (fallback to localStorage)
  useEffect(() => {
    const loadUsers = async () => {
      if (simulatedUsersState.length === 0) {
        try {
          const users = await getSimulatedUsers();
          setSimulatedUsersState(users);
        } catch (error) {
          console.error('Failed to load users:', error);
        }
      }
    };
    loadUsers();
  }, [simulatedUsersState.length]);

  // Live crypto price updates — 3 calls per minute (every 20 seconds)
  useEffect(() => {
    let cancelled = false;
    const updateLivePrices = async () => {
      try {
        const currentCrypto = cryptoDataState;
        if (currentCrypto.length === 0) return;
        const coinIds = [...new Set(
          currentCrypto.map(a => COINGECKO_IDS[a.ticker]).filter(Boolean)
        )];
        if (coinIds.length === 0) return;
        const res = await fetch(
          `https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=${coinIds.join(',')}&order=market_cap_desc&per_page=50&page=1&sparkline=false`,
          { headers: { 'Accept': 'application/json' } }
        );
        if (!res.ok || cancelled) return;
        const markets = await res.json();
        const priceMap = {};
        markets.forEach(m => { priceMap[m.id] = m; });
        setCryptoDataState(prev => prev.map(asset => {
          const coinId = COINGECKO_IDS[asset.ticker];
          const live = coinId ? priceMap[coinId] : null;
          if (!live) return asset;
          return {
            ...asset,
            price: live.current_price,
            change: live.price_change_percentage_24h,
          };
        }));
        cryptoLoadedRef.current = true;
      } catch (e) {}
    };
    if (cryptoDataState.length > 0) {
      updateLivePrices();
      const interval = setInterval(updateLivePrices, 20000);
      return () => { cancelled = true; clearInterval(interval); };
    }
  }, [cryptoDataState.length]);

  const shuffleCards = () => {
    setCardDataState(prevCards => {
      const shuffled = [...prevCards];
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
      }
      return shuffled;
    });
  };

  const reorderCardToTop = (cardId) => {
    setCardDataState(prevCards => {
      const clickedCard = prevCards.find(c => c.id === cardId);
      if (!clickedCard) return prevCards;
      return [clickedCard, ...prevCards.filter(c => c.id !== cardId)];
    });
  };

  const updateCardState = (updatedCard) => {
    setCardDataState(prevCards => prevCards.map(c => c.id === updatedCard.id ? updatedCard : c));
  };

  // --- Auth ---

  const login = async (email, password) => {
    setAuthError(null);
    try {
      const matchedUser = await authLogin(email, password);
      setCurrentUser(matchedUser);
      setSimulatedUsersState(prev => {
        const existing = prev.some(user => user.id === matchedUser.id);
        return existing ? prev : [...prev, { ...matchedUser }];
      });
      return matchedUser;
    } catch (apiError) {
      // Local fallback — check simulatedUsersState and localStorage
      const storedRaw = localStorage.getItem('chainiq_simulated_users');
      const localUsers = storedRaw ? JSON.parse(storedRaw) : simulatedUsersState;
      const localMatch = localUsers.find(
        u => u.email?.toLowerCase() === email.toLowerCase() && u.password === password
      );
      if (localMatch) {
        setCurrentUser(localMatch);
        return localMatch;
      }
      const errMsg = 'Invalid email or password.';
      setAuthError(errMsg);
      throw new Error(errMsg);
    }
  };

  const logout = () => {
    setCurrentUser(null);
    setUserSettingsState(prev => ({
      ...prev,
      name: prev.name || 'Guest',
      email: '',
    }));
  };

  const register = async ({ name, email, password }) => {
    setAuthError(null);
    try {
      const newUser = await authRegister(name, email, password);
      setSimulatedUsersState(prev => [...prev, newUser]);
      setCurrentUser(newUser);
      return newUser;
    } catch (apiError) {
      // Local fallback — create user locally
      const storedRaw = localStorage.getItem('chainiq_simulated_users');
      const localUsers = storedRaw ? JSON.parse(storedRaw) : simulatedUsersState;
      if (localUsers.some(u => u.email?.toLowerCase() === email.toLowerCase())) {
        const errMsg = 'An account with that email already exists.';
        setAuthError(errMsg);
        throw new Error(errMsg);
      }
      const newUser = {
        id: `local-${Date.now()}`,
        name,
        email,
        password,
        status: 'active',
        kycStatus: 'Not Submitted',
        lastLogin: new Date().toISOString(),
        balances: { btc: 0, eth: 0, usd: 0 },
        registeredDate: new Date().toISOString().split('T')[0],
      };
      setSimulatedUsersState(prev => [...prev, newUser]);
      setCurrentUser(newUser);
      return newUser;
    }
  };

  // Change current user's password
  const changePassword = async (currentPwd, newPwd) => {
    if (!currentUser) throw new Error('Not logged in.');
    const storedRaw = localStorage.getItem('chainiq_simulated_users');
    const localUsers = storedRaw ? JSON.parse(storedRaw) : simulatedUsersState;
    const localUser = localUsers.find(u => u.id === currentUser.id);
    const storedPwd = localUser?.password ?? currentUser.password;
    if (storedPwd && storedPwd !== currentPwd) {
      throw new Error('Current password is incorrect.');
    }
    const updated = { ...currentUser, password: newPwd, passwordLastChanged: new Date().toISOString() };
    await changeAccountPassword(currentUser.id, currentPwd, newPwd);
    setCurrentUser(updated);
    setSimulatedUsersState(prev => prev.map(u => u.id === currentUser.id ? { ...u, password: newPwd, passwordLastChanged: updated.passwordLastChanged } : u));
  };

  // Update current user profile fields
  const updateCurrentUser = (updates) => {
    if (!currentUser) return;
    const updated = { ...currentUser, ...updates };
    setCurrentUser(updated);
    setSimulatedUsersState(prev => prev.map(u => u.id === currentUser.id ? { ...u, ...updates } : u));
    setUserSettingsState(prev => ({
      ...prev,
      ...(updates.name ? { name: updates.name } : {}),
      ...(updates.email ? { email: updates.email } : {}),
    }));
  };

  return (
    <DataContext.Provider value={{
      cryptoDataState,
      transactionDataState,
      cardDataState,
      notificationsDataState,
      userSettingsState,
      platformSettingsState,
      isLoading,
      simulatedUsersState,
      currentUser,
      authError,
      login,
      logout,
      register,
      shuffleCards,
      reorderCardToTop,
      updateCardState,
      setUserSettingsState,
      changePassword,
      updateCurrentUser,
    }}>
      {children}
    </DataContext.Provider>
  );
};
