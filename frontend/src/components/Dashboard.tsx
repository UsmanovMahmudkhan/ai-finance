import React, { useEffect, useState } from 'react';
import { getUserReceipts, Receipt } from '../api';
import { ReceiptText, Clock, AlertCircle } from 'lucide-react';

interface DashboardProps {
    userId: number;
    refreshTrigger: number;
}

export const Dashboard: React.FC<DashboardProps> = ({ userId, refreshTrigger }) => {
    const [receipts, setReceipts] = useState<Receipt[]>([]);

    useEffect(() => {
        getUserReceipts(userId).then(setReceipts).catch(console.error);
    }, [userId, refreshTrigger]);

    return (
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {receipts.map((receipt) => (
                <div key={receipt.id} className="bg-white/5 backdrop-blur-md rounded-lg p-4 border border-white/10 hover:border-blue-500/50 transition-all">
                    <div className="flex items-center justify-between mb-2">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${receipt.status === 'COMPLETED' ? 'bg-green-500/20 text-green-400' :
                            receipt.status === 'FAILED' ? 'bg-red-500/20 text-red-400' :
                                'bg-yellow-500/20 text-yellow-400'
                            }`}>
                            {receipt.status}
                        </span>
                        <span className="text-gray-400 text-xs">{new Date(receipt.createdAt).toLocaleDateString()}</span>
                    </div>
                    <div className="aspect-video bg-black/20 rounded-md mb-3 overflow-hidden relative group">
                        <img src={receipt.imageUrl} alt="Receipt" className="w-full h-full object-cover opacity-70 group-hover:opacity-100 transition-opacity" />
                    </div>
                    <div className="flex items-center gap-2 text-sm text-gray-300 mb-2">
                        {receipt.status === 'PROCESSING' && <Clock size={16} />}
                        {receipt.status === 'COMPLETED' && <ReceiptText size={16} />}
                        {receipt.status === 'FAILED' && <AlertCircle size={16} />}
                        <span>Receipt #{receipt.id}</span>
                    </div>
                    {receipt.transaction && (
                        <div className="text-sm border-t border-white/10 pt-2">
                            <div className="flex justify-between font-semibold text-white">
                                <span>{receipt.transaction.merchantName}</span>
                                <span>{receipt.transaction.totalAmount} {receipt.transaction.currency}</span>
                            </div>
                            <div className="text-gray-400 text-xs mt-1">
                                {receipt.transaction.items.length} items
                            </div>
                        </div>
                    )}
                </div>
            ))}
        </div>
    );
};
