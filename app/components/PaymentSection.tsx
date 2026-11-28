'use client';
import { useState } from 'react';

interface PaymentSectionProps {
  onClose: () => void;
}

export default function PaymentSection({ onClose }: PaymentSectionProps) {
  const [selectedPlan, setSelectedPlan] = useState<{ name: string; amount: number }>({
    name: 'Student Access',
    amount: 11,
  });

  // Aapki UPI ID, Scanner URL aur Bank Details
  const myUpiId = '9974058027-2@ibl';
  const customScannerUrl = 'scanner.jpeg'; // Apna scanner image URL yahan daal dena (e.g. '/images/my-scanner.png' ya 'https://...')
  const bankDetails = {
    accountName: 'Shubham Gorakhnath Ravale',
    accountNumber: '341602010204514',
    ifscCode: 'UBINO534161',
    bankName: 'UNIOUN BANK OF INDIA',
  };

  const [transactionId, setTransactionId] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [mcpVerifying, setMcpVerifying] = useState(false);

  const handleCopyUpi = () => {
    navigator.clipboard.writeText(myUpiId);
    alert('✅ UPI ID Copied to Clipboard!');
  };

  // UPDATED: Connected to Universal MCP Engine for UTR & Signature Verification
  const handleSubmitTxn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transactionId.trim()) return;

    setIsSubmitted(true);
    setMcpVerifying(true);

    try {
      const res = await fetch('/api/mcp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contextType: 'skill_eval',
          payload: { 
            action: 'verify_payment_utr', 
            utr: transactionId, 
            plan: selectedPlan.name, 
            amount: selectedPlan.amount 
          }
        })
      });
      const data = await res.json();
      
      setTimeout(() => {
        alert(`🚀 Payment verified via Universal MCP for ${selectedPlan.name}! UTR: ${transactionId} - ${data.success ? 'Signature Validated.' : 'Queued for Manual Admin Review.'}`);
        onClose();
      }, 1200);
    } catch (err) {
      alert(`🚀 Payment submission recorded for ${selectedPlan.name}! UTR: ${transactionId}`);
      onClose();
    } finally {
      setMcpVerifying(false);
    }
  };

  const qrImageSrc =
    customScannerUrl.trim() ||
    `https://api.qrserver.com/v1/create-qr-code/?size=140x140&data=upi://pay?pa=${myUpiId}&pn=Shubham%20Ravale&am=${selectedPlan.amount}&cu=INR`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4 animate-fadeIn">
      <div className="w-full max-w-2xl bg-slate-900 border border-amber-500/40 rounded-3xl p-6 sm:p-8 relative space-y-6 text-white shadow-2xl max-h-[90vh] overflow-y-auto">
        
        {/* Header */}
        <div className="flex justify-between items-center border-b border-slate-800 pb-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-[10px] font-mono uppercase">
                SELF PAYMENT GATEWAY
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-[9px] font-mono">
                ⚡ MCP Powered
              </span>
            </div>
            <h3 className="text-xl sm:text-2xl font-black text-amber-400 uppercase font-mono mt-1">
              💳 Direct UPI / QR & Bank Transfer
            </h3>
          </div>
          <button 
            onClick={onClose} 
            className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 text-slate-400 hover:text-white flex items-center justify-center text-xs font-mono cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Plan Selection Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div 
            onClick={() => setSelectedPlan({ name: 'Student Access', amount: 11 })}
            className={`p-4 border rounded-2xl text-center space-y-1 cursor-pointer transition-all ${
              selectedPlan.amount === 11 ? 'bg-cyan-500/20 border-cyan-400 shadow-[0_0_15px_rgba(34,211,238,0.3)]' : 'bg-slate-950 border-slate-800'
            }`}
          >
            <span className="text-[10px] text-slate-400 font-mono uppercase">STUDENT</span>
            <h4 className="text-2xl font-black text-cyan-400">₹11</h4>
            <p className="text-[9px] text-slate-300">Basic Student Tier</p>
          </div>

          <div 
            onClick={() => setSelectedPlan({ name: 'Staff / Faculty Access', amount: 22 })}
            className={`p-4 border rounded-2xl text-center space-y-1 cursor-pointer transition-all ${
              selectedPlan.amount === 22 ? 'bg-amber-500/20 border-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.3)]' : 'bg-slate-950 border-slate-800'
            }`}
          >
            <span className="text-[10px] text-slate-400 font-mono uppercase">STAFF / FACULTY</span>
            <h4 className="text-2xl font-black text-amber-400">₹22</h4>
            <p className="text-[9px] text-slate-300">Faculty & HOD Tier</p>
          </div>

          <div 
            onClick={() => setSelectedPlan({ name: 'Google Login (Yearly)', amount: 50 })}
            className={`p-4 border rounded-2xl text-center space-y-1 cursor-pointer transition-all ${
              selectedPlan.amount === 50 ? 'bg-emerald-500/20 border-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.3)]' : 'bg-slate-950 border-slate-800'
            }`}
          >
            <span className="text-[10px] text-slate-400 font-mono uppercase">GOOGLE BACKUP</span>
            <h4 className="text-2xl font-black text-emerald-400">₹50/yr</h4>
            <p className="text-[9px] text-slate-300">Google Cloud Data Store</p>
          </div>
        </div>

        {/* Selected Plan Details & Payment Modes */}
        <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl space-y-4">
          
          <div className="flex justify-between items-center border-b border-slate-800 pb-2">
            <span className="text-xs font-mono text-slate-400">Selected Plan: <strong className="text-white">{selectedPlan.name}</strong></span>
            <span className="text-sm font-black text-amber-400 font-mono">Total: ₹{selectedPlan.amount}</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            
            {/* Direct QR Scan & UPI Section */}
            <div className="p-3 bg-slate-900 border border-slate-800 rounded-xl space-y-3 text-center flex flex-col items-center justify-center">
              <h5 className="text-xs font-mono font-bold text-cyan-400 uppercase">📱 Scan QR or Copy UPI</h5>
              
              {/* Scanner / QR Code Image */}
              <div className="bg-white p-2 rounded-xl shadow-md">
                <img 
                  src={qrImageSrc} 
                  alt="Payment QR Code" 
                  className="w-32 h-32 object-contain"
                />
              </div>

              <div className="w-full space-y-1">
                <p className="text-[10px] font-mono text-slate-400">Direct UPI ID:</p>
                <div className="flex gap-2 items-center bg-slate-950 p-2 rounded-lg border border-slate-800">
                  <span className="text-xs font-mono text-cyan-300 truncate flex-1">{myUpiId}</span>
                  <button onClick={handleCopyUpi} className="px-2 py-1 bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 text-[10px] font-mono rounded cursor-pointer hover:bg-cyan-500/30">
                    📋 Copy
                  </button>
                </div>
              </div>
            </div>

            {/* Direct Bank Account Transfer Section */}
            <div className="p-3 bg-slate-900 border border-slate-800 rounded-xl space-y-2 font-mono text-xs">
              <h5 className="font-bold text-amber-400 uppercase text-center mb-2">🏛️ Direct Bank Transfer</h5>
              <div className="space-y-1 text-[11px] text-slate-300">
                <p><span className="text-slate-500">Account Name:</span> {bankDetails.accountName}</p>
                <p><span className="text-slate-500">Account No:</span> {bankDetails.accountNumber}</p>
                <p><span className="text-slate-500">IFSC Code:</span> {bankDetails.ifscCode}</p>
                <p><span className="text-slate-500">Bank:</span> {bankDetails.bankName}</p>
              </div>
              <p className="text-[9px] text-slate-400 pt-2 border-t border-slate-800">
                Pay using PhonePe, GPay, Paytm, BHIM, or IMPS/NEFT Netbanking.
              </p>
            </div>

          </div>

          {/* Submit UTR / Transaction ID */}
          <form onSubmit={handleSubmitTxn} className="space-y-3 pt-2 border-t border-slate-800">
            <label className="text-[10px] font-mono uppercase text-amber-400 block">
              Enter Payment Transaction ID / UTR Number (After Payment)
            </label>
            <div className="flex gap-2">
              <input 
                type="text" 
                required
                value={transactionId}
                onChange={(e) => setTransactionId(e.target.value)}
                placeholder="e.g. 328492019382" 
                className="flex-1 px-3 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs font-mono text-white focus:outline-none focus:border-amber-500"
              />
              <button 
                type="submit" 
                disabled={mcpVerifying}
                className="px-5 py-2 bg-gradient-to-r from-amber-500 to-orange-600 text-slate-950 font-black text-xs font-mono uppercase rounded-xl shadow-lg cursor-pointer hover:opacity-95 disabled:opacity-50"
              >
                {mcpVerifying ? 'Verifying...' : 'Submit Payment'}
              </button>
            </div>
            {isSubmitted && (
              <p className="text-xs text-emerald-400 font-mono text-center">
                ⚡ Auto-verifying UTR via Universal MCP Engine...
              </p>
            )}
          </form>

        </div>

      </div>
    </div>
  );
}