import React, { useContext, useEffect, useState } from 'react';
import { formatCurrency } from '../utils';
import { DataContext } from '../contexts/DataContext';
import { RequestCardModal, WithdrawModal, CardDetailsModal, LockReasonModal, SetPinModal, CardLimitsModal, CryptoToCardModal } from '../components/Modals';

const Cards = () => {
    const { cardDataState, userSettingsState, platformSettingsState, reorderCardToTop, updateCardState, cryptoDataState } = useContext(DataContext);
    const [activeModal, setActiveModal] = useState(null);
    const [selectedCard, setSelectedCard] = useState(cardDataState.length > 0 ? cardDataState[0] : null);

    useEffect(() => {
        if (!selectedCard) {
            setSelectedCard(cardDataState.length > 0 ? cardDataState[0] : null);
            return;
        }

        const updatedSelectedCard = cardDataState.find(c => c.id === selectedCard.id);
        setSelectedCard(updatedSelectedCard || (cardDataState.length > 0 ? cardDataState[0] : null));
    }, [cardDataState]);

    const handleCardClick = (cardId) => {
        const clickedCard = cardDataState.find(c => c.id === cardId);
        if (!clickedCard) {
            return;
        }

        setSelectedCard(clickedCard);
        reorderCardToTop(cardId);
    }

    const handleFreezeCard = () => {
        if (!selectedCard) {
            alert('Please select a card first');
            return;
        }
        const updatedCard = { ...selectedCard, isBlocked: !selectedCard.isBlocked };
        updateCardState(updatedCard);
        setSelectedCard(updatedCard);
        alert(`Card ${selectedCard.isBlocked ? 'unblocked' : 'blocked'} successfully!`);
    }

    const handleRequestCard = () => {
        setActiveModal('request-card-modal');
    }

    const handleShowDetails = () => {
        if (!selectedCard) {
            alert('Please select a card first');
            return;
        }
        setActiveModal('card-details-modal');
    }

    const handleSetPin = () => {
        if (!selectedCard) {
            alert('Please select a card first');
            return;
        }
        setActiveModal('set-pin-modal');
    }

    const handleViewLimits = () => {
        if (!selectedCard) {
            alert('Please select a card first');
            return;
        }
        setActiveModal('card-limits-modal');
    }

    const handleWithdraw = () => {
        if (!selectedCard) {
            alert('Please select a card first');
            return;
        }
        setActiveModal('crypto-to-card-modal');
    }

    const handleCardListClick = (cardId) => {
        const card = cardDataState.find(c => c.id === cardId);
        if (!card) return;
        setSelectedCard(card);
        reorderCardToTop(cardId);
    }

    return (
        <div id="cards-page" className="page-content active">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <div className="dashboard-card p-4"><div className="text-sm text-text-secondary">Total Cards</div><div className="text-2xl font-bold" id="total-cards-page">{cardDataState.length}</div></div>
                <div className="dashboard-card p-4"><div className="text-sm text-text-secondary">Active</div><div className="text-2xl font-bold text-green-400" id="active-cards-page">{cardDataState.filter(c => c.status === 'active' && !c.isBlocked).length}</div></div>
                <div className="dashboard-card p-4"><div className="text-sm text-text-secondary">Pending</div><div className="text-2xl font-bold text-yellow-400" id="pending-cards-page">{cardDataState.filter(c => c.physicalCardStatus === 'requested').length}</div></div>
                <div className="dashboard-card p-4"><div className="text-sm text-text-secondary">Inactive</div><div className="text-2xl font-bold text-red-400" id="inactive-cards-page">{cardDataState.filter(c => c.status !== 'active' || c.isBlocked).length}</div></div>
            </div>
            <div className="flex flex-col lg:flex-row gap-8 mb-6 items-stretch">
                <div className="cards-section w-full lg:w-1/2">
                     <div className="card-stack" id="cardStackPage">
                        {cardDataState.map((card, index) => {
                            const balanceDisplay = userSettingsState.showCardBalance ? <div className="text-base font-bold" data-usd-value={card.balance}>{formatCurrency(card.balance, userSettingsState.currency)}</div> : <div className="text-base font-bold">****</div>;
                            return (
                                <div key={card.id} className={`virtual-card card-${card.type} ${card.isBlocked ? 'blocked' : ''} ${selectedCard?.id === card.id ? 'is-active' : ''}`} style={{ zIndex: cardDataState.length - index, transform: `translateY(${index * 20}px) scale(${1 - index * 0.05})` }} data-id={card.id} onClick={() => handleCardClick(card.id)}>
                                    <div className="virtual-card-pattern"></div>
                                    <div className="flex justify-between items-start">
                                        <div className="text-lg font-semibold">{platformSettingsState.cardBrandName || 'Chain-IQ'}</div>
                                        <div className="text-lg font-semibold">{platformSettingsState.cardTypes?.[card.type]?.name || card.type || 'Card'}</div>
                                    </div>
                                    <div className="flex items-center gap-4">
                                        <div className="card-chip">
                                            <svg xmlns="http://www.w3.org/2000/svg" width="40" height="30" viewBox="0 0 40 30">
                                                <rect width="40" height="30" fill="#d4af37" rx="4"/>
                                                <path d="M10 15h20M20 5v20M15 10h10M15 20h10" stroke="#a88823" strokeWidth="1.5"/>
                                            </svg>
                                        </div>
                                        <div className="text-lg font-mono tracking-widest">**** **** **** {card.cardNumber.slice(-4)}</div>
                                    </div>
                                    <div className="flex justify-between items-end">
                                        {balanceDisplay}
                                        <i className="fab fa-cc-visa text-2xl italic"></i>
                                    </div>
                                </div>
                            )
                        })}
                     </div>
                    <div className="flex gap-4 mt-4">
                        <button id="cards-page-deposit-btn" className="btn-action btn-deposit w-full" onClick={handleShowDetails}>Details</button>
                        <button id="cards-page-withdraw-btn" className="btn-action btn-withdraw w-full" onClick={handleWithdraw}>Withdraw</button>
                    </div>
                </div>
                <div className="dashboard-card p-6 w-full lg:w-1/2 min-h-[340px] flex flex-col justify-between">
                    <div>
                        <h2 className="text-xl font-semibold mb-4">Card Management</h2>
                        <div className="grid grid-cols-2 gap-4">
                            <button className="btn-secondary h-12 rounded-lg flex items-center justify-center gap-2" id="freezeCardBtn" onClick={handleFreezeCard}><i className="fas fa-snowflake"></i><span>{selectedCard?.isBlocked ? 'Unblock' : 'Block'}</span></button>
                            <button className="btn-secondary h-12 rounded-lg flex items-center justify-center gap-2" id="showDetailsBtn" onClick={handleShowDetails}><i className="fas fa-eye"></i><span>Details</span></button>
                            <button className="btn-secondary h-12 rounded-lg flex items-center justify-center gap-2" id="setPinBtn" onClick={handleSetPin}><i className="fas fa-key"></i><span>Set PIN</span></button>
                            <button className="btn-secondary h-12 rounded-lg flex items-center justify-center gap-2" id="viewLimitsBtn" onClick={handleViewLimits}><i className="fas fa-tachometer-alt"></i><span>Limits</span></button>
                        </div>
                    </div>
                    <div className="mt-8">
                        <button className="btn-request-card w-full" id="requestNewBtn" onClick={handleRequestCard}>Request New Card</button>
                    </div>
                </div>
            </div>
            <div className="dashboard-card p-6">
                <h2 className="text-xl font-semibold mb-4">All Cards (<span id="all-cards-count">{cardDataState.length}</span>)</h2>
                <div id="all-cards-list" className="space-y-3 max-h-[420px] overflow-y-auto">
                    {cardDataState.map(c => {
                        const balanceDisplay = userSettingsState.showCardBalance ? <div className="font-bold" data-usd-value={c.balance}>{formatCurrency(c.balance, userSettingsState.currency)}</div> : <div className="font-bold">****</div>;
                        return (
                            <div key={c.id} className={`p-4 rounded-lg border-2 transition-colors hover:bg-gray-800 cursor-pointer ${selectedCard?.id === c.id ? 'border-blue-500 bg-gray-800' : 'border-gray-700'}`} data-id={c.id} onClick={() => handleCardListClick(c.id)}>
                                <div className="flex justify-between items-center">
                                    <div className="flex items-center gap-4 min-w-0">
                                        <div className={`w-12 h-8 rounded-md flex items-center justify-center bg-gray-900 card-${c.type}`}><i className="fas fa-credit-card text-lg"></i></div>
                                        <div>
                                            <div className="font-mono text-base break-words">**** {c.cardNumber.slice(-4)}</div>
                                            <div className="text-sm text-gray-400">{c.cardholderName}</div>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        {balanceDisplay}
                                        <div className={`status-badge ${c.isBlocked ? 'blocked' : c.status}`}>{c.isBlocked ? 'Blocked' : c.status}</div>
                                    </div>
                                </div>
                            </div>
                        )
                    })}
                </div>
            </div>
            <RequestCardModal activeModal={activeModal} setActiveModal={setActiveModal} userProfile={userSettingsState} userKycStatus={userSettingsState?.kyc} />
            <WithdrawModal activeModal={activeModal} setActiveModal={setActiveModal} cryptoData={cryptoDataState} />
            <CardDetailsModal activeModal={activeModal} setActiveModal={setActiveModal} selectedCard={selectedCard} />
            <LockReasonModal activeModal={activeModal} setActiveModal={setActiveModal} />
            <SetPinModal activeModal={activeModal} setActiveModal={setActiveModal} selectedCard={selectedCard} />
            <CardLimitsModal activeModal={activeModal} setActiveModal={setActiveModal} selectedCard={selectedCard} />
            <CryptoToCardModal activeModal={activeModal} setActiveModal={setActiveModal} cryptoData={cryptoDataState} selectedCard={selectedCard} />
        </div>
    );
};

export default Cards;