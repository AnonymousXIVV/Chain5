
const API_URL = process.env.REACT_APP_API_URL || '';

const fallbackCryptoData = [
  { id: 'btc', asset: 'Bitcoin', ticker: 'BTC', icon: 'https://raw.githubusercontent.com/atomiclabs/cryptocurrency-icons/master/128/color/btc.png', price: 27650.51, change: 2.3, balance: 0.74, addresses_json: '[]' },
  { id: 'eth', asset: 'Ethereum', ticker: 'ETH', icon: 'https://raw.githubusercontent.com/atomiclabs/cryptocurrency-icons/master/128/color/eth.png', price: 1800.12, change: -1.1, balance: 2.5, addresses_json: '[]' },
  { id: 'usdt', asset: 'Tether', ticker: 'USDT', icon: 'https://raw.githubusercontent.com/atomiclabs/cryptocurrency-icons/master/128/color/usdt.png', price: 1.00, change: 0.0, balance: 1250.0, addresses_json: '[]' },
  { id: 'bnb', asset: 'Binance Coin', ticker: 'BNB', icon: 'https://raw.githubusercontent.com/atomiclabs/cryptocurrency-icons/master/128/color/bnb.png', price: 320.77, change: 1.8, balance: 14.0, addresses_json: '[]' },
];

const fallbackTransactionData = [
  { id: 'txn-1', asset: 'Bitcoin', icon: 'https://raw.githubusercontent.com/atomiclabs/cryptocurrency-icons/master/128/color/btc.png', type: 'Deposit', amount: '+0.740 BTC', fee: '0.001 BTC', status: 'Completed', date: new Date().toISOString() },
  { id: 'txn-2', asset: 'Ethereum', icon: 'https://raw.githubusercontent.com/atomiclabs/cryptocurrency-icons/master/128/color/eth.png', type: 'Withdrawal', amount: '-0.120 ETH', fee: '0.005 ETH', status: 'Pending', date: new Date().toISOString() },
  { id: 'txn-3', asset: 'Tether', icon: 'https://raw.githubusercontent.com/atomiclabs/cryptocurrency-icons/master/128/color/usdt.png', type: 'Deposit', amount: '+1,250 USDT', fee: '0.00 USDT', status: 'Completed', date: new Date().toISOString() },
];

const fallbackCardData = [
  { id: 'card-1', userId: 'user-1', type: 'platinum', cardholderName: 'John Doe', cardNumber: '1234123412341234', expiry: '08/28', cvv: '123', balance: 13250.75, status: 'active', isFrozen: false, physicalCardStatus: 'virtual', limits: { daily: 5000, monthly: 20000, contactless: 200 } },
  { id: 'card-2', userId: 'user-1', type: 'gold', cardholderName: 'John Doe', cardNumber: '4321432143214321', expiry: '04/27', cvv: '456', balance: 4850.50, status: 'active', isFrozen: false, physicalCardStatus: 'physical', limits: { daily: 2000, monthly: 10000, contactless: 100 } },
  { id: 'card-3', userId: 'user-1', type: 'premium', cardholderName: 'John Doe', cardNumber: '3123456789012345', expiry: '10/26', cvv: '789', balance: 5000.75, status: 'active', isFrozen: false, physicalCardStatus: 'none', limits: { daily: 1000, monthly: 5000, contactless: 50 } },
];

const fallbackNotifications = [
  { id: 'notif-1', userId: 'user-1', message: 'Welcome to Chain-IQ. Your account has been initialized.', timestamp: new Date().toISOString(), read: false },
  { id: 'notif-2', userId: 'user-1', message: 'Your latest deposit completed successfully.', timestamp: new Date().toISOString(), read: true },
];

const fallbackPlatformSettings = {
  cardBrandName: 'Chain-IQ',
  cardTypes: {
    platinum: { name: 'Platinum' },
    gold: { name: 'Gold' },
    virtual: { name: 'Virtual' },
    silver: { name: 'Silver' },
  },
};

const fallbackLeads = [
  { id: 'lead-1', name: 'John Doe', email: 'john@example.com', role: 'Lead' },
];

const fetchJson = async (path, options = {}) => {
  const response = await fetch(`${API_URL}/api.php${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || 'API request failed');
  }

  return data;
};

export const getSimulatedUsers = async () => {
  try {
    return await fetchJson('/leads');
  } catch (error) {
    console.warn('getSimulatedUsers failed, using fallback leads:', error);
    return fallbackLeads;
  }
};

export const getUsers = async () => {
  try {
    return await fetchJson('/leads');
  } catch (error) {
    console.warn('getUsers failed, using fallback leads:', error);
    return fallbackLeads;
  }
};

export const getStaffUsers = async () => {
  try {
    return await fetchJson('/users');
  } catch (error) {
    console.warn('getStaffUsers failed:', error);
    return [];
  }
};

export const getLead = async (leadId) => {
  if (!leadId) {
    throw new Error('leadId is required.');
  }
  return await fetchJson(`/leads/${encodeURIComponent(leadId)}`);
};

export const updateStaffUser = async (userId, updates) => {
  if (!userId) {
    throw new Error('userId is required to update a staff user.');
  }
  return await fetchJson(`/users/${encodeURIComponent(userId)}`, {
    method: 'POST',
    body: JSON.stringify(updates),
  });
};

export const createCard = async (cardData) => {
  return await fetchJson('/cards', {
    method: 'POST',
    body: JSON.stringify(cardData),
  });
};

export const updateCard = async (cardId, updates) => {
  if (!cardId) {
    throw new Error('cardId is required to update a card.');
  }
  return await fetchJson(`/cards/${encodeURIComponent(cardId)}`, {
    method: 'POST',
    body: JSON.stringify(updates),
  });
};

export const updateTransaction = async (transactionId, updates) => {
  if (!transactionId) {
    throw new Error('transactionId is required to update a transaction.');
  }
  return await fetchJson(`/transaction-data/${encodeURIComponent(transactionId)}`, {
    method: 'POST',
    body: JSON.stringify(updates),
  });
};

export const deleteCard = async (cardId) => {
  if (!cardId) {
    throw new Error('cardId is required to delete a card.');
  }
  return await fetchJson(`/cards/${encodeURIComponent(cardId)}`, {
    method: 'DELETE',
  });
};

export const authLogin = async (email, password) => {
  return await fetchJson('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
};

export const authRegister = async (name, email, password) => {
  return await fetchJson('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ name, email, password }),
  });
};

export const getCryptoData = async () => {
  try {
    return await fetchJson('/crypto-data');
  } catch (error) {
    console.warn('getCryptoData failed, using fallback crypto data:', error);
    return fallbackCryptoData;
  }
};

export const getTransactionData = async (userId = '') => {
  try {
    const query = userId ? `?userId=${encodeURIComponent(userId)}` : '';
    return await fetchJson(`/transaction-data${query}`);
  } catch (error) {
    console.warn('getTransactionData failed, using fallback transaction data:', error);
    return fallbackTransactionData;
  }
};

export const getCardData = async () => {
  try {
    return await fetchJson('/card-data');
  } catch (error) {
    console.warn('getCardData failed, using fallback card data:', error);
    return fallbackCardData;
  }
};

export const getNotifications = async () => {
  try {
    return await fetchJson('/notifications');
  } catch (error) {
    console.warn('getNotifications failed, using fallback notifications:', error);
    return fallbackNotifications;
  }
};

export const getUserSettings = async (userId) => {
  if (!userId) {
    throw new Error('User ID is required for user settings.');
  }

  try {
    return await fetchJson(`/user-settings?userId=${encodeURIComponent(userId)}`);
  } catch (error) {
    console.warn('getUserSettings failed, using default settings:', error);
    return {
      name: '',
      email: '',
      currency: 'USD',
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      showCardBalance: true,
      onlineStatus: true,
      priceAlertEnabled: false,
      priceAlertAsset: null,
      priceAlertLastPrice: 0,
    };
  }
};

export const getPlatformSettings = async () => {
  try {
    return await fetchJson('/platform-settings');
  } catch (error) {
    console.warn('getPlatformSettings failed, using fallback platform settings:', error);
    return fallbackPlatformSettings;
  }
};

export const getOffices = async () => {
  try {
    return await fetchJson('/offices');
  } catch (error) {
    console.warn('getOffices failed:', error);
    return [];
  }
};

export const getTeams = async () => {
  try {
    return await fetchJson('/teams');
  } catch (error) {
    console.warn('getTeams failed:', error);
    return [];
  }
};

export const getLeads = async () => {
  try {
    return await fetchJson('/leads');
  } catch (error) {
    console.warn('getLeads failed:', error);
    return [];
  }
};

export const updateLead = async (leadId, updates) => {
  if (!leadId) {
    throw new Error('leadId is required to update a lead.');
  }
  return await fetchJson(`/leads/${encodeURIComponent(leadId)}`, {
    method: 'POST',
    body: JSON.stringify(updates),
  });
};

export const deleteLead = async (leadId) => {
  if (!leadId) {
    throw new Error('leadId is required to delete a lead.');
  }
  return await fetchJson(`/leads/${encodeURIComponent(leadId)}`, {
    method: 'DELETE',
  });
};

export const requestCard = async (userId, cardDetails) => {
  if (!userId) {
    throw new Error('userId is required to request a card.');
  }
  return await fetchJson('/card-request', {
    method: 'POST',
    body: JSON.stringify({ userId, cardDetails }),
  });
};

export const deposit = async (userId, asset, amount, fee = '0') => {
  if (!userId) {
    throw new Error('userId is required to deposit.');
  }
  return await fetchJson('/deposit', {
    method: 'POST',
    body: JSON.stringify({ userId, asset, amount, fee }),
  });
};

export const withdraw = async (userId, asset, amount, address, fee = '0') => {
  if (!userId) {
    throw new Error('userId is required to withdraw.');
  }
  return await fetchJson('/withdraw', {
    method: 'POST',
    body: JSON.stringify({ userId, asset, amount, address, fee }),
  });
};

export const changeAccountPassword = async (userId, currentPassword, newPassword) => {
  if (!userId) {
    throw new Error('userId is required to change password.');
  }
  return await fetchJson('/change-password', {
    method: 'POST',
    body: JSON.stringify({ userId, currentPassword, newPassword }),
  });
};

export const updateUserSettings = async (userId, settings) => {
  if (!userId) {
    throw new Error('userId is required to update settings.');
  }
  return await fetchJson('/user-settings', {
    method: 'POST',
    body: JSON.stringify({ userId, settings }),
  });
};

export const bulkImportLeads = async (leads) => {
  if (!Array.isArray(leads) || leads.length === 0) {
    throw new Error('leads array is required');
  }
  try {
    return await fetchJson('/leads/bulk-import', {
      method: 'POST',
      body: JSON.stringify({ leads }),
    });
  } catch (error) {
    console.warn('bulkImportLeads backend call failed:', error);
    return { success: false, created: 0 };
  }
};

export const bulkAssignLeads = async (leadIds, agentId, officeId, teamId) => {
  try {
    return await fetchJson('/leads/bulk-assign', {
      method: 'POST',
      body: JSON.stringify({ leadIds, agentId, officeId, teamId }),
    });
  } catch (error) {
    console.warn('bulkAssignLeads backend call failed:', error);
    return { success: false };
  }
};

export const createOfficeApi = async (name, managerId) => {
  try {
    return await fetchJson('/offices', {
      method: 'POST',
      body: JSON.stringify({ name, managerId }),
    });
  } catch (error) {
    console.warn('createOffice API call failed:', error);
    return null;
  }
};

export const createTeamApi = async (officeId, leaderId, name, maxSize = 8) => {
  try {
    return await fetchJson('/teams', {
      method: 'POST',
      body: JSON.stringify({ officeId, leaderId, name, maxSize }),
    });
  } catch (error) {
    console.warn('createTeam API call failed:', error);
    return null;
  }
};

export const createStaffUser = async (userData) => {
  try {
    return await fetchJson('/users', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
  } catch (error) {
    console.warn('createStaffUser API call failed:', error);
    return null;
  }
};
