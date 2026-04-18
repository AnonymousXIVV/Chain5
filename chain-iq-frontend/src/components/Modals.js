
import React, { useState, useContext } from 'react';
import { requestCard, deposit, withdraw } from '../api';
import { DataContext } from '../contexts/DataContext';

export const RequestCardModal = ({ activeModal, setActiveModal, userProfile, userKycStatus }) => {
    const [step, setStep] = useState(1);
    const [tier, setTier] = useState('platinum');
    const [cardType, setCardType] = useState('virtual');
    const [fullName, setFullName] = useState(userProfile?.fullName || userProfile?.name || '');
    const [email, setEmail] = useState(userProfile?.email || '');
    const [phone, setPhone] = useState('');
    const [country, setCountry] = useState('');
    const [address, setAddress] = useState('');
    const [city, setCity] = useState('');
    const [state, setState] = useState('');
    const [zip, setZip] = useState('');
    const [agreed, setAgreed] = useState(false);

    // Check if KYC is completed
    const isKycCompleted = userKycStatus?.status === 'verified' || userKycStatus?.isVerified === true;

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (step === 1 && !isKycCompleted) {
            alert('You must complete KYC verification before requesting a card. Please go to Settings to complete KYC.');
            return;
        }
        if (step < 3) {
            setStep(step + 1);
            return;
        }
        if (!userProfile?.id) {
            alert('Please sign in to request a card.');
            return;
        }
        const cardDetails = {
            tier,
            cardType,
            fullName,
            email,
            phone,
            country,
            address,
            city,
            state,
            zip,
            agreed
        };
        const result = await requestCard(userProfile.id, cardDetails);
        if (result.success) {
            setActiveModal(null);
        }
    }

    const renderStepIndicator = () => (
        <div className="flex items-center justify-center mb-6">
            {[1, 2, 3].map((stepNum) => (
                <div key={stepNum} className="flex items-center">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold transition-colors ${
                        step >= stepNum ? 'bg-accent-yellow text-black' : 'bg-gray-700 text-gray-400'
                    }`}>
                        {stepNum}
                    </div>
                    {stepNum < 3 && (
                        <div className={`w-12 h-0.5 mx-2 transition-colors ${
                            step > stepNum ? 'bg-accent-yellow' : 'bg-gray-700'
                        }`}></div>
                    )}
                </div>
            ))}
        </div>
    );

    return (
        <div className={`modal ${activeModal === 'request-card-modal' ? 'active' : ''}`}>
            <div className="modal-content modal-lg">
                <div className="modal-header">
                    <h2 className="modal-title">Request a New Card</h2>
                    <button className="modal-close-btn" onClick={() => setActiveModal(null)}><i className="fas fa-times"></i></button>
                </div>

                <div className="modal-body">
                {renderStepIndicator()}

                {step === 1 && !isKycCompleted && (
                    <div className="bg-red-900/20 border border-red-700/30 rounded-lg p-4 mb-6">
                        <div className="flex items-start gap-3">
                            <i className="fas fa-exclamation-circle text-red-400 mt-0.5"></i>
                            <div className="text-sm text-red-300">
                                <p className="font-medium mb-1">KYC Verification Required</p>
                                <p>You must complete KYC verification before requesting a card. Please go to Settings to complete your verification first.</p>
                            </div>
                        </div>
                    </div>
                )}

                <form id="card-request-form" onSubmit={handleSubmit}>
                    {step === 1 && (
                        <div className="step-content">
                            <h3 className="text-lg font-semibold mb-4 text-center">Choose Your Card Tier</h3>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                                <div className={`card-tier-option p-4 rounded-lg border-2 transition-all cursor-pointer ${
                                    tier === 'platinum' ? 'border-accent-yellow bg-accent-yellow/10' : 'border-gray-700 bg-gray-800 hover:border-gray-600'
                                }`} onClick={() => setTier('platinum')}>
                                    <div className="text-center mb-3">
                                        <div className="w-12 h-12 mx-auto mb-2 rounded-full bg-gradient-to-br from-yellow-400 to-yellow-600 flex items-center justify-center">
                                            <i className="fas fa-crown text-white"></i>
                                        </div>
                                        <h4 className="font-bold text-lg">Platinum</h4>
                                        <div className="text-accent-yellow font-semibold">$500/year</div>
                                    </div>
                                    <ul className="text-sm text-gray-300 space-y-1">
                                        <li><i className="fas fa-check text-accent-yellow mr-2"></i>$50,000 monthly limit</li>
                                        <li><i className="fas fa-check text-accent-yellow mr-2"></i>5% crypto cashback</li>
                                        <li><i className="fas fa-check text-accent-yellow mr-2"></i>Priority support</li>
                                        <li><i className="fas fa-check text-accent-yellow mr-2"></i>Lounge access</li>
                                    </ul>
                                </div>
                                <div className={`card-tier-option p-4 rounded-lg border-2 transition-all cursor-pointer ${
                                    tier === 'gold' ? 'border-accent-yellow bg-accent-yellow/10' : 'border-gray-700 bg-gray-800 hover:border-gray-600'
                                }`} onClick={() => setTier('gold')}>
                                    <div className="text-center mb-3">
                                        <div className="w-12 h-12 mx-auto mb-2 rounded-full bg-gradient-to-br from-yellow-500 to-orange-500 flex items-center justify-center">
                                            <i className="fas fa-medal text-white"></i>
                                        </div>
                                        <h4 className="font-bold text-lg">Gold</h4>
                                        <div className="text-accent-yellow font-semibold">$200/year</div>
                                    </div>
                                    <ul className="text-sm text-gray-300 space-y-1">
                                        <li><i className="fas fa-check text-accent-yellow mr-2"></i>$25,000 monthly limit</li>
                                        <li><i className="fas fa-check text-accent-yellow mr-2"></i>3% crypto cashback</li>
                                        <li><i className="fas fa-check text-accent-yellow mr-2"></i>24/7 support</li>
                                        <li><i className="fas fa-check text-accent-yellow mr-2"></i>Travel insurance</li>
                                    </ul>
                                </div>
                                <div className={`card-tier-option p-4 rounded-lg border-2 transition-all cursor-pointer ${
                                    tier === 'premium' ? 'border-accent-yellow bg-accent-yellow/10' : 'border-gray-700 bg-gray-800 hover:border-gray-600'
                                }`} onClick={() => setTier('premium')}>
                                    <div className="text-center mb-3">
                                        <div className="w-12 h-12 mx-auto mb-2 rounded-full bg-gradient-to-br from-gray-400 to-gray-600 flex items-center justify-center">
                                            <i className="fas fa-star text-white"></i>
                                        </div>
                                        <h4 className="font-bold text-lg">Premium</h4>
                                        <div className="text-accent-yellow font-semibold">$50/year</div>
                                    </div>
                                    <ul className="text-sm text-gray-300 space-y-1">
                                        <li><i className="fas fa-check text-accent-yellow mr-2"></i>$10,000 monthly limit</li>
                                        <li><i className="fas fa-check text-accent-yellow mr-2"></i>1% crypto cashback</li>
                                        <li><i className="fas fa-check text-accent-yellow mr-2"></i>Email support</li>
                                        <li><i className="fas fa-check text-accent-yellow mr-2"></i>Basic insurance</li>
                                    </ul>
                                </div>
                            </div>
                        </div>
                    )}

                    {step === 2 && (
                        <div className="step-content">
                            <h3 className="text-lg font-semibold mb-4 text-center">Card Type & Personal Information</h3>
                            <div className="mb-6">
                                <label className="form-label mb-3 block">Card Type</label>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className={`card-type-option p-4 rounded-lg border-2 transition-all cursor-pointer ${
                                        cardType === 'virtual' ? 'border-accent-yellow bg-accent-yellow/10' : 'border-gray-700 bg-gray-800 hover:border-gray-600'
                                    }`} onClick={() => setCardType('virtual')}>
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-full bg-blue-500/20 flex items-center justify-center">
                                                <i className="fas fa-mobile-alt text-blue-400"></i>
                                            </div>
                                            <div>
                                                <div className="font-semibold">Virtual Card</div>
                                                <div className="text-sm text-gray-400">Instant activation</div>
                                            </div>
                                        </div>
                                    </div>
                                    <div className={`card-type-option p-4 rounded-lg border-2 transition-all cursor-pointer ${
                                        cardType === 'physical' ? 'border-accent-yellow bg-accent-yellow/10' : 'border-gray-700 bg-gray-800 hover:border-gray-600'
                                    }`} onClick={() => setCardType('physical')}>
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-full bg-green-500/20 flex items-center justify-center">
                                                <i className="fas fa-credit-card text-green-400"></i>
                                            </div>
                                            <div>
                                                <div className="font-semibold">Physical Card</div>
                                                <div className="text-sm text-gray-400">Shipped to your address</div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                                <div className="form-group">
                                    <label htmlFor="card-holder-name" className="form-label">Full Name</label>
                                    <input type="text" id="card-holder-name" className="form-input" placeholder="As it appears on your ID" required value={fullName} onChange={(e) => setFullName(e.target.value)}/>
                                </div>
                                <div className="form-group">
                                    <label htmlFor="card-email" className="form-label">Email Address</label>
                                    <input type="email" id="card-email" className="form-input" placeholder="For important notifications" required value={email} onChange={(e) => setEmail(e.target.value)}/>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                                <div className="form-group">
                                    <label htmlFor="card-phone" className="form-label">Phone Number</label>
                                    <input type="tel" id="card-phone" className="form-input" placeholder="For verification purposes" required value={phone} onChange={(e) => setPhone(e.target.value)}/>
                                </div>
                                <div className="form-group">
                                    <label htmlFor="card-country" className="form-label">Country</label>
                                    <select id="card-country" className="form-select" required value={country} onChange={(e) => setCountry(e.target.value)}>
                                        <option value="">Select your country</option>
                                        <option value="US">United States</option>
                                        <option value="UK">United Kingdom</option>
                                        <option value="CA">Canada</option>
                                    </select>
                                </div>
                            </div>
                        </div>
                    )}

                    {step === 3 && (
                        <div className="step-content">
                            <h3 className="text-lg font-semibold mb-4 text-center">Shipping & Agreement</h3>

                            {cardType === 'physical' && (
                                <div className="mb-6 p-4 bg-gray-800/50 rounded-lg border border-gray-700">
                                    <h4 className="font-semibold mb-3 flex items-center gap-2">
                                        <i className="fas fa-map-marker-alt text-accent-yellow"></i>
                                        Shipping Address
                                    </h4>
                                    <div className="space-y-4">
                                        <div className="form-group">
                                            <label htmlFor="shipping-address" className="form-label">Street Address</label>
                                            <input type="text" id="shipping-address" className="form-input" placeholder="Enter your street address" required value={address} onChange={(e) => setAddress(e.target.value)}/>
                                        </div>
                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                            <div className="form-group">
                                                <label htmlFor="shipping-city" className="form-label">City</label>
                                                <input type="text" id="shipping-city" className="form-input" placeholder="Enter city" required value={city} onChange={(e) => setCity(e.target.value)}/>
                                            </div>
                                            <div className="form-group">
                                                <label htmlFor="shipping-state" className="form-label">State/Province</label>
                                                <input type="text" id="shipping-state" className="form-input" placeholder="Enter state" required value={state} onChange={(e) => setState(e.target.value)}/>
                                            </div>
                                            <div className="form-group">
                                                <label htmlFor="shipping-zip" className="form-label">Postal Code</label>
                                                <input type="text" id="shipping-zip" className="form-input" placeholder="Enter postal code" required value={zip} onChange={(e) => setZip(e.target.value)}/>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            <div className="form-group">
                                <label className="flex items-start gap-3 p-4 bg-gray-800/50 rounded-lg border border-gray-700">
                                    <input type="checkbox" required className="mt-1" checked={agreed} onChange={(e) => setAgreed(e.target.checked)}/>
                                    <div className="text-sm text-gray-300">
                                        <div className="font-semibold mb-2 text-white">Terms & Conditions</div>
                                        <p>I agree to the <a href="#" className="text-accent-yellow hover:underline">Terms and Conditions</a> and acknowledge the <a href="#" className="text-accent-yellow hover:underline">Privacy Policy</a>. I understand that my card will be subject to the selected tier's fees and limits.</p>
                                    </div>
                                </label>
                            </div>
                        </div>
                    )}

                </form>
                </div>
                <div className="modal-footer">
                    {step > 1 && (
                        <button type="button" className="btn-secondary flex-1" onClick={() => setStep(step - 1)}>
                            <i className="fas fa-arrow-left mr-2"></i>
                            Back
                        </button>
                    )}
                    <button type="submit" form="card-request-form" className="btn-submit-card flex-1" disabled={step === 1 && !isKycCompleted}>
                        {step < 3 ? 'Next' : 'Submit Card Request'}
                        {step < 3 && <i className="fas fa-arrow-right ml-2"></i>}
                    </button>
                </div>
            </div>
        </div>
    )
}

export const NotificationModal = ({ activeModal, setActiveModal, title, message, type = 'info' }) => {
    const getIcon = () => {
        switch (type) {
            case 'success':
                return 'fas fa-check-circle text-green-400';
            case 'error':
                return 'fas fa-exclamation-triangle text-red-400';
            case 'warning':
                return 'fas fa-exclamation-circle text-yellow-400';
            default:
                return 'fas fa-info-circle text-blue-400';
        }
    };

    const getBgColor = () => {
        switch (type) {
            case 'success':
                return 'bg-green-900/20 border-green-700/30';
            case 'error':
                return 'bg-red-900/20 border-red-700/30';
            case 'warning':
                return 'bg-yellow-900/20 border-yellow-700/30';
            default:
                return 'bg-blue-900/20 border-blue-700/30';
        }
    };

    return (
        <div className={`modal ${activeModal === 'notification-modal' ? 'active' : ''}`}>
            <div className="modal-content modal-sm">
                <div className="modal-header">
                    <h2 className="modal-title flex items-center gap-2">
                        <i className={getIcon()}></i>
                        {title}
                    </h2>
                    <button className="modal-close-btn" onClick={() => setActiveModal(null)}><i className="fas fa-times"></i></button>
                </div>

                <div className="modal-body">
                    <div className={`p-4 rounded-lg border ${getBgColor()}`}>
                        <div className="flex items-start gap-3">
                            <i className={`${getIcon()} text-xl mt-0.5`}></i>
                            <div className="flex-1">
                                <p className="text-sm text-gray-200 leading-relaxed">{message}</p>
                            </div>
                        </div>
                    </div>
                </div>
                <div className="modal-footer">
                    <button
                        className="btn-submit-card w-full"
                        onClick={() => setActiveModal(null)}
                    >
                        <i className="fas fa-check mr-2"></i>
                        OK
                    </button>
                </div>
            </div>
        </div>
    )
}

export const DepositModal = ({ activeModal, setActiveModal, cryptoData, currentUser }) => {
    const [selectedAsset, setSelectedAsset] = useState('');
    const [isGenerating, setIsGenerating] = useState(false);
    const [addressGenerated, setAddressGenerated] = useState(false);
    const [depositAmount, setDepositAmount] = useState('');
    const [depositError, setDepositError] = useState('');
    const [isDepositing, setIsDepositing] = useState(false);

    const handleAssetChange = (e) => {
        setSelectedAsset(e.target.value);
        setAddressGenerated(false);
    };

    const generateAddress = async () => {
        setIsGenerating(true);
        // Simulate API call
        setTimeout(() => {
            setAddressGenerated(true);
            setIsGenerating(false);
        }, 1500);
    };

    const handleConfirmDeposit = async () => {
        setDepositError('');
        if (!currentUser?.id) {
            setDepositError('Please sign in to make a deposit.');
            return;
        }
        if (!selectedAsset) {
            setDepositError('Please select an asset.');
            return;
        }
        const amountValue = parseFloat(depositAmount);
        if (!amountValue || amountValue <= 0) {
            setDepositError('Please enter a valid amount.');
            return;
        }

        setIsDepositing(true);
        try {
            await deposit(currentUser.id, selectedAsset, amountValue, '0');
            setActiveModal(null);
            setDepositAmount('');
            setAddressGenerated(false);
            setSelectedAsset('');
        } catch (error) {
            setDepositError(error.message || 'Deposit failed.');
        } finally {
            setIsDepositing(false);
        }
    };

    const copyToClipboard = (text) => {
        navigator.clipboard.writeText(text);
        // You could add a toast notification here
    };

    return (
        <div className={`modal ${activeModal === 'deposit-modal' ? 'active' : ''}`}>
            <div className="modal-content modal-md">
                <div className="modal-header">
                    <h2 className="modal-title flex items-center gap-2">
                        <i className="fas fa-arrow-down text-green-400"></i>
                        Deposit Crypto
                    </h2>
                    <button className="modal-close-btn" onClick={() => setActiveModal(null)}><i className="fas fa-times"></i></button>
                </div>

                <div className="modal-body space-y-4">
                    <div className="form-group">
                        <label htmlFor="deposit-asset-select" className="form-label">Select Asset</label>
                        <select
                            id="deposit-asset-select"
                            className="form-select"
                            value={selectedAsset}
                            onChange={handleAssetChange}
                        >
                            <option value="">Choose an asset</option>
                            {cryptoData.map(asset => (
                                <option key={asset.id} value={asset.id}>
                                    {asset.asset} - {asset.ticker}
                                </option>
                            ))}
                        </select>
                    </div>

                    {selectedAsset && (
                        <div className="deposit-address-section p-4 bg-gray-800/50 rounded-lg border border-gray-700">
                            {!addressGenerated ? (
                                <div className="text-center py-8">
                                    <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gray-700 flex items-center justify-center">
                                        <i className="fas fa-qrcode text-2xl text-gray-400"></i>
                                    </div>
                                    <p className="text-gray-300 mb-4">Generate a unique deposit address for {cryptoData.find(a => a.id === selectedAsset)?.asset}</p>
                                    <button
                                        id="generate-address-btn"
                                        className="btn-submit-card"
                                        onClick={generateAddress}
                                        disabled={isGenerating}
                                    >
                                        {isGenerating ? (
                                            <>
                                                <i className="fas fa-spinner fa-spin mr-2"></i>
                                                Generating...
                                            </>
                                        ) : (
                                            <>
                                                <i className="fas fa-magic mr-2"></i>
                                                Generate Address
                                            </>
                                        )}
                                    </button>
                                </div>
                            ) : (
                                <div className="text-center">
                                    <div className="mb-4">
                                        <div className="w-32 h-32 mx-auto mb-4 bg-white p-2 rounded-lg">
                                            <div id="deposit-qr-code" className="w-full h-full bg-gray-200 rounded flex items-center justify-center">
                                                <i className="fas fa-qrcode text-4xl text-gray-600"></i>
                                                {/* In a real app, this would be a QR code library */}
                                            </div>
                                        </div>
                                        <p className="text-sm text-gray-400 mb-4">Scan QR code or copy address below</p>
                                    </div>

                                    <div className="bg-gray-900 p-3 rounded-lg border border-gray-600 mb-4">
                                        <div className="flex items-center justify-between">
                                            <input
                                                type="text"
                                                id="deposit-address"
                                                className="form-input text-center bg-transparent border-none text-sm font-mono"
                                                readOnly
                                                value="1A2B3C4D5E6F7G8H9I0J1K2L3M4N5O6P7Q8R9S0T1U2V3W4X5Y6Z"
                                            />
                                            <button
                                                className="ml-2 p-2 text-accent-yellow hover:text-accent-yellow-dark transition-colors"
                                                onClick={() => copyToClipboard("1A2B3C4D5E6F7G8H9I0J1K2L3M4N5O6P7Q8R9S0T1U2V3W4X5Y6Z")}
                                                title="Copy address"
                                            >
                                                <i className="fas fa-copy"></i>
                                            </button>
                                        </div>
                                    </div>

                                    <div className="form-group">
                                        <label htmlFor="deposit-amount" className="form-label">Amount</label>
                                        <input
                                            type="number"
                                            id="deposit-amount"
                                            className="form-input"
                                            placeholder="Enter deposit amount"
                                            value={depositAmount}
                                            onChange={(e) => setDepositAmount(e.target.value)}
                                            min="0"
                                            step="any"
                                        />
                                    </div>

                                    {depositError && (
                                        <p className="text-red-400 text-sm">{depositError}</p>
                                    )}

                                    <button
                                        type="button"
                                        className="btn-submit-card w-full"
                                        onClick={handleConfirmDeposit}
                                        disabled={isDepositing}
                                    >
                                        {isDepositing ? (
                                            <><i className="fas fa-spinner fa-spin mr-2"></i>Confirming...</>
                                        ) : (
                                            <><i className="fas fa-check mr-2"></i>Confirm Deposit</>
                                        )}
                                    </button>

                                    <div className="text-xs text-gray-500 space-y-1">
                                        <div className="flex items-center justify-center gap-2">
                                            <i className="fas fa-info-circle"></i>
                                            <span>Send only {cryptoData.find(a => a.id === selectedAsset)?.asset} to this address</span>
                                        </div>
                                        <div className="flex items-center justify-center gap-2">
                                            <i className="fas fa-clock"></i>
                                            <span>Deposits usually arrive within 10-30 minutes</span>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    <div className="bg-blue-900/20 border border-blue-700/30 rounded-lg p-4">
                        <div className="flex items-start gap-3">
                            <i className="fas fa-lightbulb text-blue-400 mt-0.5"></i>
                            <div className="text-sm text-blue-300">
                                <p className="font-medium mb-1">Deposit Tips</p>
                                <ul className="list-disc pl-4 space-y-0.5 text-xs">
                                    <li>Double-check the address before sending</li>
                                    <li>Minimum deposit: 0.001 {selectedAsset && cryptoData.find(a => a.id === selectedAsset)?.asset}</li>
                                    <li>Deposits below minimum may be lost</li>
                                </ul>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}

export const WithdrawModal = ({ activeModal, setActiveModal, cryptoData, currentUser }) => {
    const [selectedAsset, setSelectedAsset] = useState('');
    const [selectedNetwork, setSelectedNetwork] = useState('');
    const [amount, setAmount] = useState('');
    const [address, setAddress] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [showConfirmation, setShowConfirmation] = useState(false);
    const [withdrawError, setWithdrawError] = useState('');

    const selectedAssetData = cryptoData.find(asset => asset.id === selectedAsset);
    const availableBalance = selectedAssetData ? selectedAssetData.balance : 0;
    const networkFee = selectedNetwork ? 0.0001 : 0; // Mock fee
    const usdValue = selectedAssetData && amount ? (parseFloat(amount) * selectedAssetData.price).toFixed(2) : '0.00';
    const totalAmount = amount ? (parseFloat(amount) + networkFee) : networkFee;

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!showConfirmation) {
            setShowConfirmation(true);
            return;
        }

        setWithdrawError('');
        if (!currentUser?.id) {
            setWithdrawError('Please sign in to complete a withdrawal.');
            return;
        }

        setIsSubmitting(true);
        try {
            await withdraw(currentUser.id, selectedAsset, parseFloat(amount), address, networkFee.toString());
            setActiveModal(null);
            setSelectedAsset('');
            setSelectedNetwork('');
            setAmount('');
            setAddress('');
            setShowConfirmation(false);
        } catch (error) {
            setWithdrawError(error.message || 'Withdrawal failed.');
        } finally {
            setIsSubmitting(false);
        }
    };

    const maxAmount = () => {
        setAmount(availableBalance.toString());
    };

    if (showConfirmation) {
        return (
            <div className={`modal ${activeModal === 'withdraw-modal' ? 'active' : ''}`}>
                <div className="modal-content modal-md">
                    <div className="modal-header">
                        <h2 className="modal-title flex items-center gap-2">
                            <i className="fas fa-exclamation-triangle text-yellow-400"></i>
                            Confirm Withdrawal
                        </h2>
                        <button className="modal-close-btn" onClick={() => setShowConfirmation(false)}><i className="fas fa-times"></i></button>
                    </div>

                    <div className="modal-body space-y-4">
                        {withdrawError && (
                            <p className="text-red-400 text-sm">{withdrawError}</p>
                        )}
                        <div className="bg-yellow-900/20 border border-yellow-700/30 rounded-lg p-4">
                            <div className="flex items-start gap-3">
                                <i className="fas fa-exclamation-triangle text-yellow-500 mt-0.5"></i>
                                <div className="text-sm text-yellow-300">
                                    <p className="font-medium mb-2">Please verify the details below</p>
                                    <div className="space-y-2 text-xs">
                                        <div><strong>Asset:</strong> {selectedAssetData?.asset}</div>
                                        <div><strong>Amount:</strong> {amount} {selectedAssetData?.asset} (${usdValue})</div>
                                        <div><strong>Address:</strong> {address.substring(0, 20)}...</div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="bg-red-900/20 border border-red-700/30 rounded-lg p-4">
                            <div className="flex items-start gap-3">
                                <i className="fas fa-shield-alt text-red-400 mt-0.5"></i>
                                <div className="text-sm text-red-300">
                                    <p className="font-medium mb-1">Important Security Notice</p>
                                    <ul className="list-disc pl-4 space-y-0.5 text-xs">
                                        <li>Withdrawals cannot be reversed once processed</li>
                                        <li>Ensure the recipient address is correct</li>
                                        <li>Network fees will be deducted from your withdrawal</li>
                                    </ul>
                                </div>
                            </div>
                        </div>

                    </div>
                    <div className="modal-footer">
                        <button
                            type="button"
                            className="btn-secondary flex-1"
                            onClick={() => setShowConfirmation(false)}
                        >
                            <i className="fas fa-arrow-left mr-2"></i>
                            Back
                        </button>
                        <button
                            type="button"
                            className="btn-danger flex-1"
                            onClick={handleSubmit}
                            disabled={isSubmitting}
                        >
                            {isSubmitting ? (
                                <>
                                    <i className="fas fa-spinner fa-spin mr-2"></i>
                                    Processing...
                                </>
                            ) : (
                                <>
                                    <i className="fas fa-paper-plane mr-2"></i>
                                    Confirm Withdrawal
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className={`modal ${activeModal === 'withdraw-modal' ? 'active' : ''}`}>
            <div className="modal-content modal-md">
                <div className="modal-header">
                    <h2 className="modal-title flex items-center gap-2">
                        <i className="fas fa-arrow-up text-red-400"></i>
                        Withdraw Crypto
                    </h2>
                    <button className="modal-close-btn" onClick={() => setActiveModal(null)}><i className="fas fa-times"></i></button>
                </div>

                <div className="modal-body">
                <form id="withdraw-form" onSubmit={handleSubmit}>
                    <div className="space-y-4">
                        <div className="form-group">
                            <label htmlFor="withdraw-asset-select" className="form-label">Select Asset</label>
                            <select
                                id="withdraw-asset-select"
                                className="form-input"
                                value={selectedAsset}
                                onChange={(e) => setSelectedAsset(e.target.value)}
                            >
                                <option value="">Choose a crypto asset...</option>
                                {cryptoData.map(asset => (
                                    <option key={asset.id} value={asset.id}>
                                        {asset.asset} - {asset.ticker} ({asset.balance.toFixed(6)} | ${(asset.balance * asset.price).toFixed(2)})
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="form-group">
                            <label htmlFor="withdraw-network-select" className="form-label">Select Network</label>
                            <select
                                id="withdraw-network-select"
                                className="form-input"
                                value={selectedNetwork}
                                onChange={(e) => setSelectedNetwork(e.target.value)}
                                required
                            >
                                <option value="">Select network</option>
                                <option value="erc20">ERC-20 (Ethereum)</option>
                                <option value="bep20">BEP-20 (BSC)</option>
                                <option value="polygon">Polygon</option>
                                <option value="arbitrum">Arbitrum</option>
                            </select>
                        </div>

                        <div className="form-group">
                            <label htmlFor="withdraw-amount" className="form-label">Amount</label>
                                    <div className="relative">
                                        <input
                                            type="number"
                                            step="any"
                                            id="withdraw-amount"
                                            className="form-input pr-16"
                                            placeholder="0.00"
                                            value={amount}
                                            onChange={(e) => setAmount(e.target.value)}
                                            required
                                            min="0"
                                            max={availableBalance}
                                        />
                                        <button
                                            type="button"
                                            className="absolute right-2 top-1/2 transform -translate-y-1/2 text-accent-yellow text-sm font-semibold hover:text-accent-yellow-dark transition-colors"
                                            onClick={maxAmount}
                                        >
                                            MAX
                                        </button>
                                    </div>
                                    <div className="flex justify-between mt-2 text-sm">
                                        <span className="text-gray-400">Available: <span className="text-white font-medium">{availableBalance.toFixed(8)} {selectedAssetData?.asset}</span></span>
                                        <span className="text-gray-400">≈ $<span className="text-white font-medium">{usdValue}</span></span>
                                    </div>
                                </div>

                                <div className="form-group">
                                    <label htmlFor="withdraw-address" className="form-label">Recipient Address</label>
                                    <div className="relative">
                                        <input
                                            type="text"
                                            id="withdraw-address"
                                            className="form-input pr-12"
                                            placeholder="Enter wallet address"
                                            value={address}
                                            onChange={(e) => setAddress(e.target.value)}
                                            required
                                        />
                                        <button
                                            type="button"
                                            className="absolute right-2 top-1/2 transform -translate-y-1/2 text-accent-yellow hover:text-accent-yellow-dark transition-colors"
                                            title="Scan QR Code"
                                        >
                                            <i className="fas fa-qrcode"></i>
                                        </button>
                                    </div>
                                    <div className="text-xs text-gray-500 mt-1 flex items-center gap-2">
                                        <i className="fas fa-info-circle"></i>
                                        Double-check the address - withdrawals are irreversible
                                    </div>
                                </div>

                                <div className="bg-gray-800/50 rounded-lg p-4 space-y-2">
                                    <div className="flex justify-between text-sm">
                                        <span className="text-gray-400">Amount:</span>
                                        <span className="text-white">{amount || '0.00'} {selectedAssetData?.asset}</span>
                                    </div>
                                    <div className="flex justify-between text-sm">
                                        <span className="text-gray-400">Network Fee:</span>
                                        <span className="text-white">{networkFee.toFixed(6)} {selectedAssetData?.asset}</span>
                                    </div>
                                    <div className="flex justify-between text-sm">
                                        <span className="text-gray-400">USD Value:</span>
                                        <span className="text-white">${usdValue}</span>
                                    </div>
                                    <div className="flex justify-between text-sm font-medium border-t border-gray-700 pt-2">
                                        <span className="text-gray-300">Total:</span>
                                        <span className="text-white">{totalAmount.toFixed(8)} {selectedAssetData?.asset}</span>
                                    </div>
                                </div>

                    </div>
                </form>
                </div>
                <div className="modal-footer">
                    <button
                        type="submit"
                        form="withdraw-form"
                        className="btn-submit-card w-full"
                        disabled={!selectedAsset || !selectedNetwork || !amount || !address || parseFloat(amount) <= 0}
                    >
                        <i className="fas fa-arrow-right mr-2"></i>
                        Review Withdrawal
                    </button>
                </div>
            </div>
        </div>
    )
}

export const CryptoToCardModal = ({ activeModal, setActiveModal, cryptoData, selectedCard }) => {
    const [selectedCrypto, setSelectedCrypto] = useState('');
    const [amount, setAmount] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [showConfirmation, setShowConfirmation] = useState(false);

    const selectedCryptoData = cryptoData.find(asset => asset.id === selectedCrypto);
    const availableBalance = selectedCryptoData ? selectedCryptoData.balance : 0;
    const usdValue = selectedCryptoData && amount ? (parseFloat(amount) * selectedCryptoData.price).toFixed(2) : '0.00';
    const conversionFee = 0.02; // 2% conversion fee

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!showConfirmation) {
            setShowConfirmation(true);
            return;
        }

        setIsSubmitting(true);
        // Simulate API call
        setTimeout(() => {
            setIsSubmitting(false);
            setActiveModal(null);
            // Reset form
            setSelectedCrypto('');
            setAmount('');
            setShowConfirmation(false);
        }, 2000);
    };

    const maxAmount = () => {
        setAmount(availableBalance.toString());
    };

    if (showConfirmation) {
        const totalFiatAmount = (parseFloat(usdValue) * (1 - conversionFee)).toFixed(2);
        return (
            <div className={`modal ${activeModal === 'crypto-to-card-modal' ? 'active' : ''}`}>
                <div className="modal-content modal-md">
                    <div className="modal-header">
                        <h2 className="modal-title flex items-center gap-2">
                            <i className="fas fa-exchange-alt text-accent-green"></i>
                            Confirm Crypto to Card Conversion
                        </h2>
                        <button className="modal-close-btn" onClick={() => setShowConfirmation(false)}>&times;</button>
                    </div>

                    <div className="modal-body space-y-4">
                        <div className="bg-blue-900/20 border border-blue-700/30 rounded-lg p-4">
                            <div className="flex items-start gap-3">
                                <i className="fas fa-info-circle text-blue-400 mt-0.5"></i>
                                <div className="text-sm text-blue-300">
                                    <p className="font-medium mb-2">Conversion Details</p>
                                    <div className="space-y-2 text-xs">
                                        <div className="flex justify-between">
                                            <strong>Crypto Asset:</strong>
                                            <span>{selectedCryptoData?.asset} - {selectedCryptoData?.name}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <strong>Amount:</strong>
                                            <span>{amount} {selectedCryptoData?.asset}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <strong>USD Value:</strong>
                                            <span>${usdValue}</span>
                                        </div>
                                        <div className="flex justify-between border-t border-blue-500 pt-2">
                                            <strong>Conversion Fee (2%):</strong>
                                            <span>-${(parseFloat(usdValue) * conversionFee).toFixed(2)}</span>
                                        </div>
                                        <div className="flex justify-between font-bold">
                                            <strong>Fiat to Card:</strong>
                                            <span className="text-accent-green">${totalFiatAmount}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="bg-yellow-900/20 border border-yellow-700/30 rounded-lg p-4">
                            <div className="flex items-start gap-3">
                                <i className="fas fa-exclamation-circle text-yellow-400 mt-0.5"></i>
                                <div className="text-sm text-yellow-300">
                                    <p className="font-medium mb-1">Important Notice</p>
                                    <ul className="list-disc pl-4 space-y-0.5 text-xs">
                                        <li>This conversion is irreversible</li>
                                        <li>The fiat amount will be credited to your selected card</li>
                                        <li>Conversion will be processed immediately</li>
                                    </ul>
                                </div>
                            </div>
                        </div>

                    </div>
                    <div className="modal-footer">
                        <button
                            type="button"
                            className="btn-secondary flex-1"
                            onClick={() => setShowConfirmation(false)}
                        >
                            <i className="fas fa-arrow-left mr-2"></i>
                            Back
                        </button>
                        <button
                            type="button"
                            className="btn-submit-card flex-1"
                            onClick={handleSubmit}
                            disabled={isSubmitting}
                        >
                            {isSubmitting ? (
                                <>
                                    <i className="fas fa-spinner fa-spin mr-2"></i>
                                    Processing...
                                </>
                            ) : (
                                <>
                                    <i className="fas fa-arrow-right mr-2"></i>
                                    Convert Now
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className={`modal ${activeModal === 'crypto-to-card-modal' ? 'active' : ''}`}>
            <div className="modal-content modal-md">
                <div className="modal-header">
                    <h2 className="modal-title flex items-center gap-2">
                        <i className="fas fa-exchange-alt text-accent-green"></i>
                        Convert Crypto to Card
                    </h2>
                    <button className="modal-close-btn" onClick={() => setActiveModal(null)}>&times;</button>
                </div>

                <div className="modal-body">
                {selectedCard && (
                    <div className="mb-4 p-3 bg-gray-800/50 rounded-lg border border-gray-700">
                        <div className="flex items-center gap-3">
                            <div className={`w-10 h-8 rounded-md flex items-center justify-center bg-gray-900 card-${selectedCard.type}`}>
                                <i className="fas fa-credit-card text-lg"></i>
                            </div>
                            <div>
                                <div className="font-medium text-sm">Target Card: {selectedCard.cardholderName}</div>
                                <div className="text-xs text-gray-400">**** **** **** {selectedCard.cardNumber?.slice(-4)}</div>
                            </div>
                        </div>
                    </div>
                )}

                <form id="crypto-to-card-form" onSubmit={handleSubmit}>
                    <div className="space-y-4">
                        <div className="form-group">
                            <label htmlFor="crypto-select" className="form-label">Select Crypto Asset</label>
                            <select
                                id="crypto-select"
                                className="form-input"
                                value={selectedCrypto}
                                onChange={(e) => setSelectedCrypto(e.target.value)}
                            >
                                <option value="">Choose a crypto asset...</option>
                                {cryptoData && cryptoData.map(asset => (
                                    <option key={asset.id} value={asset.id}>
                                        {asset.asset} - {asset.ticker} ({asset.balance.toFixed(6)} | ${(asset.balance * asset.price).toFixed(2)})
                                    </option>
                                ))}
                            </select>
                        </div>

                        {selectedCrypto && (
                            <>
                                <div className="form-group">
                                    <label htmlFor="crypto-amount" className="form-label">Amount to Convert</label>
                                    <div className="relative">
                                        <input
                                            type="number"
                                            step="any"
                                            id="crypto-amount"
                                            className="form-input pr-24"
                                            placeholder="0.00"
                                            value={amount}
                                            onChange={(e) => setAmount(e.target.value)}
                                            required
                                            min="0"
                                            max={availableBalance}
                                        />
                                        <button
                                            type="button"
                                            className="absolute right-3 top-1/2 transform -translate-y-1/2 text-accent-green text-sm font-semibold hover:text-accent-green-dark transition-colors"
                                            onClick={maxAmount}
                                        >
                                            MAX
                                        </button>
                                    </div>
                                    <div className="flex justify-between mt-2 text-sm">
                                        <span className="text-gray-400">Available: <span className="text-white font-medium">{availableBalance.toFixed(8)} {selectedCryptoData?.asset}</span></span>
                                        <span className="text-gray-400">≈ $<span className="text-white font-medium">{usdValue}</span></span>
                                    </div>
                                </div>

                                <div className="bg-gray-800/50 rounded-lg p-4 space-y-2">
                                    <div className="flex justify-between text-sm">
                                        <span className="text-gray-400">Crypto Amount:</span>
                                        <span className="text-white">{amount || '0.00'} {selectedCryptoData?.asset}</span>
                                    </div>
                                    <div className="flex justify-between text-sm">
                                        <span className="text-gray-400">USD Value:</span>
                                        <span className="text-white">${usdValue}</span>
                                    </div>
                                    <div className="flex justify-between text-sm">
                                        <span className="text-gray-400">Conversion Fee (2%):</span>
                                        <span className="text-orange-400">-${(parseFloat(usdValue) * conversionFee).toFixed(2)}</span>
                                    </div>
                                    <div className="flex justify-between text-sm font-medium border-t border-gray-700 pt-2">
                                        <span className="text-gray-300">Fiat to Card:</span>
                                        <span className="text-accent-green">${(parseFloat(usdValue) * (1 - conversionFee)).toFixed(2)}</span>
                                    </div>
                                </div>

                                <div className="bg-green-900/20 border border-green-700/30 rounded-lg p-3">
                                    <div className="flex items-start gap-3">
                                        <i className="fas fa-info-circle text-green-400 mt-0.5"></i>
                                        <div className="text-sm text-green-300">
                                            <p className="font-medium mb-1">Quick Conversion</p>
                                            <p className="text-xs">Convert your crypto holdings instantly to fiat on your card. Perfect for spending your digital assets.</p>
                                        </div>
                                    </div>
                                </div>
                            </>
                        )}

                    </div>
                </form>
                </div>
                <div className="modal-footer">
                    <button
                        type="submit"
                        form="crypto-to-card-form"
                        className="btn-submit-card w-full"
                        disabled={!selectedCrypto || !amount || parseFloat(amount) <= 0}
                    >
                        <i className="fas fa-exchange-alt mr-2"></i>
                        Review Conversion
                    </button>
                </div>
            </div>
        </div>
    )
}

export const SetPinModal = ({ activeModal, setActiveModal, selectedCard }) => {
    const [newPin, setNewPin] = useState('');
    const [confirmPin, setConfirmPin] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (newPin.length !== 4) {
            setError('PIN must be exactly 4 digits');
            return;
        }

        if (newPin !== confirmPin) {
            setError('PINs do not match');
            return;
        }

        setIsSubmitting(true);
        // Simulate API call
        setTimeout(() => {
            setIsSubmitting(false);
            setActiveModal(null);
            setNewPin('');
            setConfirmPin('');
        }, 1500);
    };

    const handlePinChange = (value, setter) => {
        // Only allow numbers and limit to 4 digits
        const numericValue = value.replace(/\D/g, '').substring(0, 4);
        setter(numericValue);
        setError('');
    };

    const getPinStrength = (pin) => {
        if (pin.length < 4) return { level: 0, text: 'Too short', color: 'text-gray-400' };
        if (/^(.)\1+$/.test(pin)) return { level: 1, text: 'Very weak', color: 'text-red-400' };
        if (/^(0123|1234|2345|3456|4567|5678|6789|0987|9876|8765|7654|6543|5432|4321|3210)$/.test(pin)) return { level: 1, text: 'Very weak', color: 'text-red-400' };
        if (/^(\d)\1{2,}/.test(pin)) return { level: 2, text: 'Weak', color: 'text-orange-400' };
        if (pin.length === 4) return { level: 3, text: 'Good', color: 'text-yellow-400' };
        return { level: 4, text: 'Strong', color: 'text-green-400' };
    };

    const pinStrength = getPinStrength(newPin);

    return (
        <div className={`modal ${activeModal === 'set-pin-modal' ? 'active' : ''}`}>
            <div className="modal-content modal-sm">
                <div className="modal-header">
                    <h2 className="modal-title flex items-center gap-2">
                        <i className="fas fa-key text-accent-yellow"></i>
                        Set Card PIN
                    </h2>
                    <button className="modal-close-btn" onClick={() => setActiveModal(null)}><i className="fas fa-times"></i></button>
                </div>

                <div className="modal-body">
                {selectedCard && (
                    <div className="mb-4 p-3 bg-gray-800/50 rounded-lg border border-gray-700">
                        <div className="flex items-center gap-3">
                            <div className={`w-10 h-8 rounded-md flex items-center justify-center bg-gray-900 card-${selectedCard.type}`}>
                                <i className="fas fa-credit-card text-lg"></i>
                            </div>
                            <div>
                                <div className="font-medium text-sm">{selectedCard.cardholderName}</div>
                                <div className="text-xs text-gray-400">**** **** **** {selectedCard.cardNumber?.slice(-4)}</div>
                            </div>
                        </div>
                    </div>
                )}

                <form id="set-pin-form" onSubmit={handleSubmit}>
                    <div className="space-y-4">
                        <div className="text-center mb-6">
                            <div className="w-16 h-16 mx-auto mb-3 rounded-full bg-accent-yellow/20 flex items-center justify-center">
                                <i className="fas fa-credit-card text-accent-yellow text-2xl"></i>
                            </div>
                            <p className="text-sm text-gray-400">Set a 4-digit PIN for your card security</p>
                        </div>

                        <div className="form-group">
                            <label htmlFor="new-pin" className="form-label flex items-center justify-between">
                                New PIN (4 digits)
                                {newPin && (
                                    <span className={`text-xs font-medium ${pinStrength.color}`}>
                                        {pinStrength.text}
                                    </span>
                                )}
                            </label>
                            <input
                                type="password"
                                id="new-pin"
                                className="form-input text-center text-xl font-mono tracking-widest"
                                placeholder="••••"
                                value={newPin}
                                onChange={(e) => handlePinChange(e.target.value, setNewPin)}
                                required
                                maxLength="4"
                                autoComplete="new-password"
                            />
                            <div className="flex justify-between items-center mt-2">
                                <div className="text-xs text-gray-500">
                                    {newPin.length}/4 digits
                                </div>
                                {newPin && (
                                    <div className="flex gap-1">
                                        {[1, 2, 3, 4].map((level) => (
                                            <div
                                                key={level}
                                                className={`w-6 h-1 rounded ${
                                                    level <= pinStrength.level
                                                        ? pinStrength.level === 1 ? 'bg-red-500' :
                                                          pinStrength.level === 2 ? 'bg-orange-500' :
                                                          pinStrength.level === 3 ? 'bg-yellow-500' : 'bg-green-500'
                                                        : 'bg-gray-600'
                                                }`}
                                            />
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="form-group">
                            <label htmlFor="confirm-pin" className="form-label">Confirm New PIN</label>
                            <input
                                type="password"
                                id="confirm-pin"
                                className="form-input text-center text-xl font-mono tracking-widest"
                                placeholder="••••"
                                value={confirmPin}
                                onChange={(e) => handlePinChange(e.target.value, setConfirmPin)}
                                required
                                maxLength="4"
                                autoComplete="new-password"
                            />
                            <div className="text-xs text-gray-500 mt-1 text-center">
                                {confirmPin.length}/4 digits
                            </div>
                        </div>

                        {error && (
                            <div className="bg-red-900/20 border border-red-700/30 rounded-lg p-3">
                                <div className="flex items-center gap-2">
                                    <i className="fas fa-exclamation-triangle text-red-400"></i>
                                    <span className="text-sm text-red-300">{error}</span>
                                </div>
                            </div>
                        )}

                        <div className="bg-blue-900/20 border border-blue-700/30 rounded-lg p-3">
                            <div className="flex items-start gap-3">
                                <i className="fas fa-shield-alt text-blue-400 mt-0.5"></i>
                                <div className="text-sm text-blue-300">
                                    <p className="font-medium mb-1">PIN Security Tips</p>
                                    <ul className="list-disc pl-4 space-y-0.5 text-xs">
                                        <li>Use a unique PIN you haven't used elsewhere</li>
                                        <li>Avoid simple patterns like 1234 or 0000</li>
                                        <li>Don't share your PIN with anyone</li>
                                        <li>Consider using biometric authentication when available</li>
                                    </ul>
                                </div>
                            </div>
                        </div>

                    </div>
                </form>
                </div>
                <div className="modal-footer">
                    <button
                        type="submit"
                        form="set-pin-form"
                        className="btn-submit-card w-full"
                        disabled={newPin.length !== 4 || confirmPin.length !== 4 || isSubmitting}
                    >
                        {isSubmitting ? (
                            <>
                                <i className="fas fa-spinner fa-spin mr-2"></i>
                                Setting PIN...
                            </>
                        ) : (
                            <>
                                <i className="fas fa-key mr-2"></i>
                                Set PIN
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>
    )
}

export const BankWithdrawalModal = ({ activeModal, setActiveModal }) => {
    return (
        <div className={`modal ${activeModal === 'bank-withdrawal-modal' ? 'active' : ''}`}>
            <div className="modal-content modal-md">
                <div className="modal-header">
                    <h2 className="modal-title">Bank Transfer</h2>
                    <button className="modal-close-btn" onClick={() => setActiveModal(null)}><i className="fas fa-times"></i></button>
                </div>
                <div className="modal-body">
                    <form id="bank-withdrawal-form">
                        <div className="form-group">
                            <label className="form-label">Account Name</label>
                            <input type="text" className="form-input" id="bank-account-name" required/>
                        </div>
                        <div className="form-row">
                            <div className="form-group">
                                <label className="form-label">Bank Name</label>
                                <input type="text" className="form-input" id="bank-name" required/>
                            </div>
                            <div className="form-group">
                                <label className="form-label">Type</label>
                                <select className="form-select" id="bank-account-type" required>
                                    <option value="checking">Checking</option>
                                    <option value="savings">Savings</option>
                                </select>
                            </div>
                        </div>
                        <div className="form-group">
                            <label className="form-label">Account Number</label>
                            <input type="text" className="form-input" id="bank-account-number" required/>
                        </div>
                        <div className="form-group">
                            <label className="form-label">Routing Number</label>
                            <input type="text" className="form-input" id="bank-routing-number" required/>
                        </div>
                        <div className="form-group">
                            <label className="form-label">Amount (USD)</label>
                            <input type="number" className="form-input" id="bank-amount" min="100" step="0.01" required/>
                            <small className="text-xs text-gray-400">Min: $100.00</small>
                        </div>
                        <div className="text-xs text-gray-400 mb-3">
                            <div className="flex items-center gap-1 mb-1">
                                <i className="fas fa-info-circle text-xs"></i>
                                Fee: $5.00
                            </div>
                            <div className="flex items-center gap-1">
                                <i className="fas fa-clock text-xs"></i>
                                1-3 business days
                            </div>
                        </div>
                    </form>
                </div>
                <div className="modal-footer">
                    <button type="submit" form="bank-withdrawal-form" className="btn-submit-card w-full">Withdraw</button>
                </div>
            </div>
        </div>
    )
}

export const CardWithdrawalModal = ({ activeModal, setActiveModal, cardData }) => {
    return (
        <div className={`modal ${activeModal === 'card-withdrawal-modal' ? 'active' : ''}`}>
            <div className="modal-content modal-md">
                <div className="modal-header">
                    <h2 className="modal-title">Card Withdrawal</h2>
                    <button className="modal-close-btn" onClick={() => setActiveModal(null)}><i className="fas fa-times"></i></button>
                </div>
                <div className="modal-body">
                    <form id="card-withdrawal-form">
                        <div className="form-group" id="saved-cards-section">
                            <label className="form-label">Payment Method</label>
                            <div className="grid grid-cols-1 gap-2">
                                <div className="relative">
                                    <input type="radio" name="card-method" value="saved" id="saved-card-method" className="hidden"/>
                                    <label htmlFor="saved-card-method" className="block p-3 border border-gray-700 rounded-lg cursor-pointer hover:border-accent-yellow transition-colors">
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-2">
                                                <i className="fas fa-credit-card text-accent-yellow text-lg"></i>
                                                <div>
                                                    <div className="font-medium text-sm">Saved Cards</div>
                                                    <div className="text-xs text-gray-400">Select from saved cards</div>
                                                </div>
                                            </div>
                                            <div className="text-xs bg-accent-yellow/20 text-accent-yellow px-2 py-1 rounded">Fast</div>
                                        </div>
                                    </label>
                                </div>
                                <div className="relative">
                                    <input type="radio" name="card-method" value="new" id="new-card-method" className="hidden"/>
                                    <label htmlFor="new-card-method" className="block p-3 border border-gray-700 rounded-lg cursor-pointer hover:border-accent-yellow transition-colors">
                                        <div className="flex items-center gap-2">
                                            <i className="fas fa-plus-circle text-accent-yellow text-lg"></i>
                                            <div>
                                                <div className="font-medium text-sm">New Card</div>
                                                <div className="text-xs text-gray-400">Add new card</div>
                                            </div>
                                        </div>
                                    </label>
                                </div>
                            </div>
                        </div>

                        <div id="saved-cards-form" className="hidden">
                            <div className="form-group">
                                <label className="form-label">Select Card</label>
                                <select className="form-select" id="withdrawal-card-select">
                                    <option value="">Choose a saved card</option>
                                </select>
                            </div>
                        </div>

                        <div id="new-card-form" className="hidden">
                            <div className="form-group">
                                <label className="form-label">Card Number</label>
                                <input type="text" className="form-input" id="new-card-number" placeholder="1234 5678 9012 3456" maxLength="19"/>
                            </div>
                            <div className="form-row">
                                <div className="form-group">
                                    <label className="form-label">Expiry Date</label>
                                    <input type="text" className="form-input" id="new-card-expiry" placeholder="MM/YY" maxLength="5"/>
                                </div>
                                <div className="form-group">
                                    <label className="form-label">CVV</label>
                                    <input type="text" className="form-input" id="new-card-cvv" placeholder="123" maxLength="4"/>
                                </div>
                            </div>
                            <div className="form-group">
                                <label className="form-label">Cardholder Name</label>
                                <input type="text" className="form-input" id="new-card-name" placeholder="Enter cardholder name"/>
                            </div>
                            <div className="form-group">
                                <label className="toggle-switch-container">
                                    <span className="text-sm text-gray-400">Save this card for future use</span>
                                    <label className="toggle-switch">
                                        <input type="checkbox" id="save-card-toggle" defaultChecked/>
                                        <span className="toggle-slider"></span>
                                    </label>
                                </label>
                            </div>
                        </div>

                        <div className="form-group">
                            <label className="form-label">Amount (USD)</label>
                            <input type="number" className="form-input" id="card-amount" min="10" step="0.01" required/>
                            <small className="text-xs text-gray-400">Min: $10.00</small>
                        </div>

                        <div className="text-xs text-gray-400 mb-3">
                            <div className="flex items-center gap-1 mb-1">
                                <i className="fas fa-info-circle text-xs"></i>
                                Fee: 2.5%
                            </div>
                            <div className="flex items-center gap-1">
                                <i className="fas fa-bolt text-xs"></i>
                                Instant
                            </div>
                        </div>
                    </form>
                </div>
                <div className="modal-footer">
                    <button type="submit" form="card-withdrawal-form" className="btn-submit-card w-full">Withdraw</button>
                </div>
            </div>
        </div>
    )
}

export const CryptoWithdrawalModal = ({ activeModal, setActiveModal, cryptoData }) => {
    return (
        <div className={`modal ${activeModal === 'crypto-withdrawal-modal' ? 'active' : ''}`}>
            <div className="modal-content modal-md">
                <div className="modal-header">
                    <h2 className="modal-title">Crypto Withdrawal</h2>
                    <button className="modal-close-btn" onClick={() => setActiveModal(null)}><i className="fas fa-times"></i></button>
                </div>
                <div className="modal-body">
                    <form id="crypto-withdrawal-form">
                        <div className="form-row">
                            <div className="form-group">
                                <label className="form-label">Asset</label>
                                <select className="form-select" id="crypto-asset-select" required>
                                    <option value="">Choose asset</option>
                                </select>
                            </div>
                            <div className="form-group">
                                <label className="form-label">Network</label>
                                <select className="form-select" id="crypto-network-select" required>
                                    <option value="">Select network</option>
                                </select>
                            </div>
                        </div>
                        <div className="form-group">
                            <label className="form-label">Address</label>
                            <input type="text" className="form-input" id="crypto-address" required/>
                            <small className="text-xs text-gray-400">Double-check address</small>
                        </div>
                        <div className="form-group">
                            <label className="form-label">Amount</label>
                            <div className="relative">
                                <input type="number" className="form-input" id="crypto-amount" step="any" required/>
                                <button type="button" className="absolute right-2 top-1/2 transform -translate-y-1/2 text-accent-yellow text-sm" id="max-amount-btn">MAX</button>
                            </div>
                            <div className="flex justify-between mt-1">
                                <small className="text-xs text-gray-400">Available: <span id="available-crypto-balance">0.00</span></small>
                                <small className="text-xs text-gray-400">≈ $<span id="crypto-amount-usd">0.00</span></small>
                            </div>
                        </div>
                        <div className="text-xs text-gray-400 mb-3">
                            <div className="flex items-center gap-1 mb-1">
                                <i className="fas fa-info-circle text-xs"></i>
                                Network fee: <span id="network-fee">0.00</span>
                            </div>
                            <div className="flex items-center gap-1">
                                <i className="fas fa-clock text-xs"></i>
                                10-30 minutes
                            </div>
                        </div>
                        <div className="bg-yellow-900/20 border border-yellow-700/30 rounded p-3 mb-3">
                            <div className="flex items-start gap-2">
                                <i className="fas fa-exclamation-triangle text-yellow-500 mt-0.5 text-xs"></i>
                                <div className="text-xs text-yellow-500">
                                    <p className="font-medium mb-1">Important</p>
                                    <ul className="list-disc pl-3 space-y-0.5">
                                        <li>Ensure address supports network</li>
                                        <li>Withdrawals cannot be reversed</li>
                                        <li>Min: $50.00 equivalent</li>
                                    </ul>
                                </div>
                            </div>
                        </div>
                    </form>
                </div>
                <div className="modal-footer">
                    <button type="submit" form="crypto-withdrawal-form" className="btn-submit-card w-full">Withdraw</button>
                </div>
            </div>
        </div>
    );
};

// KYC Modal Component
export const KycModal = ({ activeModal, setActiveModal }) => {
    const isActive = activeModal === 'kyc-modal';
    return (
        <div className={`modal ${isActive ? 'active' : ''}`}>
            <div className="modal-content modal-lg">
                <div className="modal-header">
                    <h2 className="modal-title flex items-center gap-2"><i className="fas fa-shield-alt text-accent-yellow"></i> Identity Verification</h2>
                    <button className="modal-close-btn" onClick={() => setActiveModal(null)}><i className="fas fa-times"></i></button>
                </div>
                <div className="modal-body">
                    <div className="flex items-center justify-between mb-8 relative">
                        <div className="absolute left-0 right-0 top-1/2 h-1 bg-gray-700 -z-1"></div>
                        <div className="progress-step">
                            <div className="progress-circle active bg-gray-800" data-step="1">
                                <i className="fas fa-user text-accent-yellow"></i>
                            </div>
                            <div className="text-sm mt-2">Personal Info</div>
                        </div>
                        <div className="progress-step">
                            <div className="progress-circle bg-gray-800" data-step="2">
                                <i className="fas fa-address-book"></i>
                            </div>
                            <div className="text-sm mt-2">Contact Details</div>
                        </div>
                        <div className="progress-step">
                            <div className="progress-circle bg-gray-800" data-step="3">
                                <i className="fas fa-id-card"></i>
                            </div>
                            <div className="text-sm mt-2">ID Verification</div>
                        </div>
                    </div>
                    <div className="kyc-step active" data-step="1">
                        <h3 className="text-lg font-semibold mb-4">Personal Information</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="form-group">
                                <label className="form-label">Legal First Name</label>
                                <input type="text" className="form-input" placeholder="Enter your legal first name"/>
                            </div>
                            <div className="form-group">
                                <label className="form-label">Legal Last Name</label>
                                <input type="text" className="form-input" placeholder="Enter your legal last name"/>
                            </div>
                            <div className="form-group">
                                <label className="form-label">Date of Birth</label>
                                <input type="date" className="form-input"/>
                            </div>
                            <div className="form-group">
                                <label className="form-label">Gender</label>
                                <select className="form-select">
                                    <option value="">Select your gender</option>
                                    <option value="male">Male</option>
                                    <option value="female">Female</option>
                                    <option value="other">Other</option>
                                    <option value="prefer-not">Prefer not to say</option>
                                </select>
                            </div>
                            <div className="form-group">
                                <label className="form-label">Nationality</label>
                                <select className="form-select" id="nationality-select"></select>
                            </div>
                        </div>
                    </div>
                </div>
                <div className="modal-footer">
                    <button className="btn-action kyc-next w-full">Next <i className="fas fa-arrow-right ml-2"></i></button>
                </div>
            </div>
        </div>
    )
}

export const CardDetailsModal = ({ activeModal, setActiveModal, selectedCard }) => {
    const formatCurrency = (amount, currency = 'USD') => {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: currency,
        }).format(amount);
    };

    const renderCardFront = () => {
        if (!selectedCard) return null;

        const balanceDisplay = selectedCard.balance ? formatCurrency(selectedCard.balance) : '$0.00';

        return (
            <div className={`virtual-card card-${selectedCard.type} p-5`}>
                <div className="virtual-card-pattern"></div>
                <div className="flex justify-between items-start">
                    <div className="text-lg font-semibold">ChainIQ</div>
                    <div className="text-lg font-semibold">{selectedCard.type.charAt(0).toUpperCase() + selectedCard.type.slice(1)}</div>
                </div>
                <div className="flex items-center gap-4">
                    <div className="card-chip">
                        <svg xmlns="http://www.w3.org/2000/svg" width="40" height="30" viewBox="0 0 40 30">
                            <rect width="40" height="30" fill="#d4af37" rx="4"/>
                            <path d="M10 15h20M20 5v20M15 10h10M15 20h10" stroke="#a88823" strokeWidth="1.5"/>
                        </svg>
                    </div>
                    <div className="text-lg font-mono tracking-widest">
                        **** **** **** {selectedCard.cardNumber?.slice(-4) || '****'}
                    </div>
                </div>
                <div className="flex justify-between items-end">
                    <div>
                        <div className="text-xs text-gray-400">Balance</div>
                        <div className="text-base font-bold">{balanceDisplay}</div>
                    </div>
                    <i className="fab fa-cc-visa text-2xl italic"></i>
                </div>
            </div>
        );
    };

    return (
        <div className={`modal ${activeModal === 'card-details-modal' ? 'active' : ''}`}>
            <div className="modal-content modal-lg">
                <div className="modal-header">
                    <h2 className="modal-title flex items-center gap-2">
                        <i className="fas fa-credit-card text-yellow-400"></i>
                        Card Details
                    </h2>
                    <button className="modal-close-btn" onClick={() => setActiveModal(null)}>&times;</button>
                </div>
                <div className="modal-body grid gap-4">
                    <div className="relative w-full max-w-md mx-auto" style={{aspectRatio: '16/10'}}>
                        <div className="virtual-card-container" id="details-card-flipper" onClick={(e) => e.currentTarget.classList.toggle('flipped')}>
                            <div className="virtual-card-front p-5">
                                {renderCardFront()}
                            </div>
                            <div className="virtual-card-back p-5">
                                <div className={`virtual-card card-${selectedCard?.type} p-5 h-full flex flex-col`}>
                                    <div className="virtual-card-pattern"></div>
                                    <div className="bg-black h-12 rounded mt-4"></div>
                                    <div className="flex justify-between items-end mt-auto">
                                        <div className={`text-xs font-semibold ${selectedCard?.type === 'gold' ? 'text-black' : 'text-white'}`}>
                                            Expires: {selectedCard?.expiryDate || 'MM/YY'}
                                        </div>
                                        <div className={`text-xs font-semibold ${selectedCard?.type === 'gold' ? 'text-black' : 'text-white'} text-right`}>
                                            CVV: {selectedCard?.cvv || '***'}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div className="text-center mt-2 text-xs text-gray-400">
                            Click card to flip
                        </div>
                    </div>
                    <div className="flex items-center justify-between mt-2">
                        <span className="text-text-secondary text-sm">
                            Card Number: <span className="font-mono">{selectedCard?.cardNumber || '**** **** **** ****'}</span>
                        </span>
                        <button
                            className="btn-secondary px-4 py-2 rounded-lg text-sm"
                            onClick={() => navigator.clipboard.writeText(selectedCard?.cardNumber || '')}
                        >
                            <i className="fas fa-copy"></i> Copy
                        </button>
                    </div>
                    <div className="grid md:grid-cols-2 gap-4 text-sm mt-4">
                        <div>
                            <label className="text-text-secondary">Cardholder Name</label>
                            <div className="font-medium">{selectedCard?.cardholderName || 'N/A'}</div>
                        </div>
                        <div>
                            <label className="text-text-secondary">Card Type</label>
                            <div className="font-medium capitalize">{selectedCard?.type || 'N/A'}</div>
                        </div>
                        <div>
                            <label className="text-text-secondary">Status</label>
                            <div className={`status-badge ${selectedCard?.isBlocked ? 'blocked' : selectedCard?.status || 'active'}`}>
                                {selectedCard?.isBlocked ? 'Blocked' : selectedCard?.status || 'Active'}
                            </div>
                        </div>
                        <div>
                            <label className="text-text-secondary">Balance</label>
                            <div className="font-medium">{selectedCard?.balance ? formatCurrency(selectedCard.balance) : '$0.00'}</div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}

export const LockReasonModal = ({ activeModal, setActiveModal }) => {
    return (
        <div className={`modal ${activeModal === 'lock-reason-modal' ? 'active' : ''}`}>
            <div className="modal-content modal-sm">
                <div className="modal-header">
                    <h2 className="modal-title">Card Request Unavailable</h2>
                    <button className="modal-close-btn" onClick={() => setActiveModal(null)}><i className="fas fa-times"></i></button>
                </div>
                <div className="modal-body">
                    <p id="lock-reason-message" className="text-base text-center text-secondary"></p>
                </div>
            </div>
        </div>
    )
}

export const CardLimitsModal = ({ activeModal, setActiveModal, selectedCard }) => {
    const [limits, setLimits] = useState({
        dailySpending: selectedCard?.limits?.dailySpending || 1000,
        monthlySpending: selectedCard?.limits?.monthlySpending || 5000,
        singleTransaction: selectedCard?.limits?.singleTransaction || 500,
        atmWithdrawal: selectedCard?.limits?.atmWithdrawal || 300,
        onlinePurchases: selectedCard?.limits?.onlinePurchases || 2000,
        international: selectedCard?.limits?.international || 1000
    });
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleLimitChange = (limitType, value) => {
        setLimits(prev => ({
            ...prev,
            [limitType]: parseFloat(value) || 0
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);

        // Simulate API call
        setTimeout(() => {
            setIsSubmitting(false);
            setActiveModal(null);
            // In a real app, you'd update the card data here
        }, 1500);
    };

    const resetToDefaults = () => {
        setLimits({
            dailySpending: 1000,
            monthlySpending: 5000,
            singleTransaction: 500,
            atmWithdrawal: 300,
            onlinePurchases: 2000,
            international: 1000
        });
    };

    const limitOptions = [
        { key: 'dailySpending', label: 'Daily Spending Limit', icon: 'fas fa-calendar-day', description: 'Maximum amount that can be spent in a single day' },
        { key: 'monthlySpending', label: 'Monthly Spending Limit', icon: 'fas fa-calendar-alt', description: 'Maximum amount that can be spent in a month' },
        { key: 'singleTransaction', label: 'Single Transaction Limit', icon: 'fas fa-credit-card', description: 'Maximum amount per individual transaction' },
        { key: 'atmWithdrawal', label: 'ATM Withdrawal Limit', icon: 'fas fa-money-bill-wave', description: 'Maximum amount that can be withdrawn from ATMs' },
        { key: 'onlinePurchases', label: 'Online Purchases Limit', icon: 'fas fa-shopping-cart', description: 'Maximum amount for online/internet purchases' },
        { key: 'international', label: 'International Transactions', icon: 'fas fa-globe', description: 'Maximum amount for international transactions' }
    ];

    return (
        <div className={`modal ${activeModal === 'card-limits-modal' ? 'active' : ''}`}>
            <div className="modal-content modal-lg">
                <div className="modal-header">
                    <h2 className="modal-title flex items-center gap-2">
                        <i className="fas fa-tachometer-alt text-yellow-400"></i>
                        Card Limits Settings
                    </h2>
                    <button className="modal-close-btn" onClick={() => setActiveModal(null)}>&times;</button>
                </div>

                <div className="modal-body">
                <div className="mb-4 p-4 bg-blue-900/20 border border-blue-700/30 rounded-lg">
                    <div className="flex items-start gap-3">
                        <i className="fas fa-info-circle text-blue-400 mt-0.5"></i>
                        <div className="text-sm text-blue-300">
                            <p className="font-medium mb-1">About Card Limits</p>
                            <p>Setting appropriate limits helps protect your card from unauthorized use. Limits reset automatically based on the time period specified.</p>
                        </div>
                    </div>
                </div>

                <form id="card-limits-form" onSubmit={handleSubmit}>
                    <div className="grid gap-4">
                        {limitOptions.map((option) => (
                            <div key={option.key} className="p-4 bg-gray-800/50 rounded-lg border border-gray-700">
                                <div className="flex items-start gap-3 mb-3">
                                    <div className="w-10 h-10 rounded-lg bg-accent-yellow/20 flex items-center justify-center flex-shrink-0">
                                        <i className={`${option.icon} text-accent-yellow`}></i>
                                    </div>
                                    <div className="flex-1">
                                        <h4 className="font-medium text-white mb-1">{option.label}</h4>
                                        <p className="text-sm text-gray-400">{option.description}</p>
                                    </div>
                                </div>

                                <div className="flex items-center gap-4">
                                    <div className="flex-1">
                                        <input
                                            type="range"
                                            min="0"
                                            max={option.key.includes('monthly') ? 10000 : option.key.includes('daily') ? 2000 : 1000}
                                            step="10"
                                            value={limits[option.key]}
                                            onChange={(e) => handleLimitChange(option.key, e.target.value)}
                                            className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer slider"
                                        />
                                    </div>
                                    <div className="flex items-center gap-2 min-w-[120px]">
                                        <span className="text-sm text-gray-400">$</span>
                                        <input
                                            type="number"
                                            value={limits[option.key]}
                                            onChange={(e) => handleLimitChange(option.key, e.target.value)}
                                            className="form-input text-center w-20 h-8 text-sm"
                                            min="0"
                                            step="10"
                                        />
                                    </div>
                                </div>

                                <div className="mt-2 text-xs text-gray-500">
                                    Current: <span className="font-medium text-white">${limits[option.key].toLocaleString()}</span>
                                </div>
                            </div>
                        ))}
                    </div>

                </form>
                </div>
                <div className="modal-footer">
                    <button
                        type="button"
                        onClick={resetToDefaults}
                        className="btn-secondary"
                    >
                        <i className="fas fa-undo mr-2"></i>
                        Reset
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveModal(null)}
                        className="btn-secondary"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        form="card-limits-form"
                        className="btn-submit-card"
                        disabled={isSubmitting}
                    >
                        {isSubmitting ? (
                            <>
                                <i className="fas fa-spinner fa-spin mr-2"></i>
                                Saving...
                            </>
                        ) : (
                            <>
                                <i className="fas fa-save mr-2"></i>
                                Save Limits
                            </>
                        )}
                    </button>
                </div>
            </div>
        </div>
    )
}

export const ChangeNameModal = ({ activeModal, setActiveModal }) => {
    const { currentUser, updateCurrentUser } = useContext(DataContext);
    const [newName, setNewName] = useState('');
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const handleSubmit = (e) => {
        e.preventDefault();
        setError('');
        if (!newName.trim()) { setError('Name cannot be empty.'); return; }
        if (newName.trim() === currentUser?.name) { setError('That is already your name.'); return; }
        updateCurrentUser({ name: newName.trim() });
        setSuccess('Name updated successfully.');
        setTimeout(() => { setActiveModal(null); setNewName(''); setSuccess(''); }, 1200);
    };

    return (
        <div className={`modal ${activeModal === 'change-name-modal' ? 'active' : ''}`}>
            <div className="modal-content modal-sm">
                <div className="modal-header">
                    <h2 className="modal-title">Change Full Name</h2>
                    <button className="modal-close-btn" onClick={() => { setActiveModal(null); setNewName(''); setError(''); setSuccess(''); }}><i className="fas fa-times"></i></button>
                </div>
                <div className="modal-body">
                    {success && <div className="mb-3 p-3 bg-green-900/20 border border-green-700/30 rounded-lg text-green-400 text-sm">{success}</div>}
                    {error && <div className="mb-3 p-3 bg-red-900/20 border border-red-700/30 rounded-lg text-red-400 text-sm">{error}</div>}
                    <form id="change-name-form" onSubmit={handleSubmit}>
                        <div className="form-group">
                            <label htmlFor="new-full-name" className="form-label">Current Name</label>
                            <div className="text-sm text-gray-400 mb-3 p-2 bg-gray-800 rounded">{currentUser?.name || '—'}</div>
                            <label htmlFor="new-full-name" className="form-label">New Full Name</label>
                            <input
                                type="text"
                                id="new-full-name"
                                className="form-input"
                                value={newName}
                                onChange={e => { setNewName(e.target.value); setError(''); }}
                                placeholder="Enter your new name"
                                required
                                autoFocus
                            />
                        </div>
                    </form>
                </div>
                <div className="modal-footer">
                    <button type="submit" form="change-name-form" className="btn-submit-card w-full">Save Changes</button>
                </div>
            </div>
        </div>
    );
};

export const ChangeEmailModal = ({ activeModal, setActiveModal }) => {
    const { currentUser, updateCurrentUser } = useContext(DataContext);
    const [newEmail, setNewEmail] = useState('');
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const handleSubmit = (e) => {
        e.preventDefault();
        setError('');
        if (!newEmail.trim()) { setError('Email cannot be empty.'); return; }
        if (newEmail.trim().toLowerCase() === currentUser?.email?.toLowerCase()) { setError('That is already your email address.'); return; }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail.trim())) { setError('Please enter a valid email address.'); return; }
        updateCurrentUser({ email: newEmail.trim().toLowerCase() });
        setSuccess('Email updated successfully.');
        setTimeout(() => { setActiveModal(null); setNewEmail(''); setSuccess(''); }, 1200);
    };

    return (
        <div className={`modal ${activeModal === 'change-email-modal' ? 'active' : ''}`}>
            <div className="modal-content modal-sm">
                <div className="modal-header">
                    <h2 className="modal-title">Change Email Address</h2>
                    <button className="modal-close-btn" onClick={() => { setActiveModal(null); setNewEmail(''); setError(''); setSuccess(''); }}><i className="fas fa-times"></i></button>
                </div>
                <div className="modal-body">
                    {success && <div className="mb-3 p-3 bg-green-900/20 border border-green-700/30 rounded-lg text-green-400 text-sm">{success}</div>}
                    {error && <div className="mb-3 p-3 bg-red-900/20 border border-red-700/30 rounded-lg text-red-400 text-sm">{error}</div>}
                    <form id="change-email-form" onSubmit={handleSubmit}>
                        <div className="form-group">
                            <label className="form-label">Current Email</label>
                            <div className="text-sm text-gray-400 mb-3 p-2 bg-gray-800 rounded">{currentUser?.email || '—'}</div>
                            <label htmlFor="new-email" className="form-label">New Email Address</label>
                            <input
                                type="email"
                                id="new-email"
                                className="form-input"
                                value={newEmail}
                                onChange={e => { setNewEmail(e.target.value); setError(''); }}
                                placeholder="Enter your new email"
                                required
                                autoFocus
                            />
                        </div>
                    </form>
                </div>
                <div className="modal-footer">
                    <button type="submit" form="change-email-form" className="btn-submit-card w-full">Save Changes</button>
                </div>
            </div>
        </div>
    );
};
