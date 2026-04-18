import React, { useState, useContext } from 'react';
import { DataContext, NotificationContext } from '../../App';
import { updateTransaction } from '../../../api';

const Transactions = () => {
  const { transactionData, setTransactionData, leads, userFees, clientSpecificFees, logAdminAction } = useContext(DataContext);
  const showNotification = useContext(NotificationContext);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const rowsPerPage = 10;

  const getEffectiveFee = (transaction) => {
    const leadFees = clientSpecificFees?.[transaction.userId];
    const feeKey = transaction.type === 'deposit' ? 'depositFee' : 'withdrawalFee';
    if (leadFees && leadFees[feeKey] !== undefined) return leadFees[feeKey];
    return userFees?.[feeKey] ?? 0;
  };

  const handleApprove = (transactionId) => {
    const txn = transactionData.find(t => t.id === transactionId);
    if (!txn) return;
    setTransactionData(prev => prev.map(t =>
      t.id === transactionId ? { ...t, status: 'completed' } : t
    ));
    updateTransaction(transactionId, { status: 'completed' }).catch((error) => {
      console.error('[Transactions] failed to persist approval', error);
      showNotification('Transaction status changed locally but could not be saved to the backend.', 'error');
    });
    logAdminAction('Admin', 'Approve Transaction', `Approved ${txn.type} transaction ${transactionId} for $${parseFloat(txn.amount).toFixed(2)}`);
    showNotification(`Transaction approved successfully.`, 'success');
  };

  const handleReject = (transactionId) => {
    const txn = transactionData.find(t => t.id === transactionId);
    if (!txn) return;
    if (!window.confirm('Are you sure you want to reject this transaction? This action cannot be undone.')) return;
    setTransactionData(prev => prev.map(t =>
      t.id === transactionId ? { ...t, status: 'failed' } : t
    ));
    updateTransaction(transactionId, { status: 'failed' }).catch((error) => {
      console.error('[Transactions] failed to persist rejection', error);
      showNotification('Transaction status changed locally but could not be saved to the backend.', 'error');
    });
    logAdminAction('Admin', 'Reject Transaction', `Rejected ${txn.type} transaction ${transactionId} for $${parseFloat(txn.amount).toFixed(2)}`);
    showNotification(`Transaction rejected.`, 'success');
  };

  const filteredTransactions = transactionData.filter(transaction => {
    const lead = leads.find(item => item.id === transaction.userId);
    const searchMatch = searchQuery === '' ||
      transaction.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (lead && lead.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
      transaction.type.toLowerCase().includes(searchQuery.toLowerCase()) ||
      transaction.status.toLowerCase().includes(searchQuery.toLowerCase());

    const typeMatch = typeFilter === 'all' || transaction.type.toLowerCase() === typeFilter;
    const statusMatch = statusFilter === 'all' || transaction.status.toLowerCase() === statusFilter;

    return searchMatch && typeMatch && statusMatch;
  });

  const totalPages = Math.ceil(filteredTransactions.length / rowsPerPage);
  const startIndex = (currentPage - 1) * rowsPerPage;
  const paginatedTransactions = filteredTransactions.slice(startIndex, startIndex + rowsPerPage);

  const handlePageChange = (pageNumber) => {
    setCurrentPage(pageNumber);
  };

  return (
    <div id="transactions-section" className="admin-section">
      <h2>📋 Transactions</h2>
      <div className="search-container">
        <input
          type="search"
          id="transaction-search"
          className="search-input"
          placeholder="🔍 Search transactions..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        <select id="transaction-type-filter" className="search-dropdown" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
          <option value="all">All Types</option>
          <option value="deposit">📥 Deposit</option>
          <option value="withdrawal">📤 Withdrawal</option>
          <option value="trade">🔄 Trade</option>
          <option value="transfer">→ Transfer</option>
        </select>
        <select id="transaction-status-filter" className="search-dropdown" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="all">All Statuses</option>
          <option value="pending">⏳ Pending</option>
          <option value="completed">✅ Completed</option>
          <option value="failed">❌ Failed</option>
        </select>
      </div>
      <div className="admin-table-container">
        <table className="admin-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Lead</th>
              <th>Type</th>
              <th>Amount</th>
              <th>Fee Applied</th>
              <th>Currency</th>
              <th>Status</th>
              <th>Date</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody id="transactions-tbody">
            {paginatedTransactions.length === 0 ? (
              <tr><td colSpan="9" style={{ textAlign: 'center', padding: '32px', color: '#a3adc0' }}>No transactions found.</td></tr>
            ) : (
              paginatedTransactions.map(transaction => {
                const lead = leads.find(item => item.id === transaction.userId);
                const feeRate = getEffectiveFee(transaction);
                const feeAmount = (parseFloat(transaction.amount) * feeRate / 100).toFixed(2);
                const netAmount = (parseFloat(transaction.amount) - parseFloat(feeAmount)).toFixed(2);
                return (
                  <tr key={transaction.id}>
                    <td><code style={{ fontSize: '0.8rem' }}>{transaction.id.substring(0, 8)}...</code></td>
                    <td><strong>{lead ? lead.name : 'N/A'}</strong></td>
                    <td>{
                      transaction.type === 'deposit' ? '📥 Deposit' :
                      transaction.type === 'withdrawal' ? '📤 Withdrawal' :
                      transaction.type === 'trade' ? '🔄 Trade' :
                      '→ Transfer'
                    }</td>
                    <td>
                      <div>${parseFloat(transaction.amount).toFixed(2)}</div>
                      {feeRate > 0 && (
                        <div style={{ fontSize: '0.75rem', color: '#f3ba2f' }}>
                          Net: ${netAmount} (fee: {feeRate}%)
                        </div>
                      )}
                    </td>
                    <td style={{ fontSize: '0.85rem', color: '#a3adc0' }}>
                      {feeRate > 0 ? `-$${feeAmount} (${feeRate}%)` : '—'}
                    </td>
                    <td>{transaction.currency}</td>
                    <td><span className={`status-badge status-${transaction.status.toLowerCase()}`}>
                      {transaction.status === 'completed' ? '✅' : transaction.status === 'pending' ? '⏳' : '❌'} {transaction.status}
                    </span></td>
                    <td style={{ fontSize: '0.85rem' }}>{new Date(transaction.date).toLocaleString()}</td>
                    <td>
                      {transaction.status === 'pending' ? (
                        <div style={{ display: 'flex', gap: '4px' }}>
                          <button
                            className="btn-small btn-success"
                            onClick={() => handleApprove(transaction.id)}
                            title="Approve transaction"
                          >
                            ✅ Approve
                          </button>
                          <button
                            className="btn-small btn-danger"
                            onClick={() => handleReject(transaction.id)}
                            title="Reject transaction"
                          >
                            ❌ Reject
                          </button>
                        </div>
                      ) : (
                        <span style={{ color: '#6b7280', fontSize: '0.8rem' }}>
                          {transaction.status === 'completed' ? 'Completed' : 'Rejected'}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      <div className="pagination">
        <div style={{ color: '#a3adc0', fontSize: '0.85rem' }}>
          Showing {filteredTransactions.length > 0 ? startIndex + 1 : 0} to {Math.min(startIndex + rowsPerPage, filteredTransactions.length)} of {filteredTransactions.length} results
        </div>
        <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
          <button
            className="btn-small"
            onClick={() => handlePageChange(currentPage - 1)}
            disabled={currentPage === 1}
            style={{ background: currentPage === 1 ? '#1b2a45' : 'linear-gradient(135deg, #1b2a45 0%, #131f35 100%)', opacity: currentPage === 1 ? 0.5 : 1 }}
          >
            ← Prev
          </button>
          {Array.from({ length: Math.min(totalPages, 10) }, (_, i) => i + 1).map((i) => (
            <button
              key={i}
              className="btn-small"
              onClick={() => handlePageChange(i)}
              style={{ 
                background: i === currentPage ? '#f3ba2f' : '#1b2a45',
                color: i === currentPage ? '#0f1628' : '#c0c5ce',
                fontWeight: i === currentPage ? '700' : '600'
              }}
            >
              {i}
            </button>
          ))}
          <button
            className="btn-small"
            onClick={() => handlePageChange(currentPage + 1)}
            disabled={currentPage >= totalPages}
            style={{ background: currentPage >= totalPages ? '#1b2a45' : 'linear-gradient(135deg, #1b2a45 0%, #131f35 100%)', opacity: currentPage >= totalPages ? 0.5 : 1 }}
          >
            Next →
          </button>
        </div>
      </div>
    </div>
  );
};

export default Transactions;
