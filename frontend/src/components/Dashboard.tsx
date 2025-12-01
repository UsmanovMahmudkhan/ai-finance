import React from 'react';
import { Receipt } from '../api';
import { Clock, CheckCircle, AlertCircle, FileText } from 'lucide-react';
import { motion } from 'framer-motion';

interface DashboardProps {
    receipts: Receipt[];
}

const container = {
    hidden: { opacity: 0 },
    show: {
        opacity: 1,
        transition: {
            staggerChildren: 0.1
        }
    }
};

const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
};

export const Dashboard: React.FC<DashboardProps> = ({ receipts }) => {
    console.log('Dashboard rendering receipts:', receipts);

    if (receipts.length === 0) {
        return (
            <div className="text-center py-20">
                <div className="w-24 h-24 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-6">
                    <FileText className="text-slate-400" size={40} />
                </div>
                <h3 className="text-xl font-semibold text-slate-700">No receipts yet</h3>
                <p className="text-slate-500 mt-2">Upload your first receipt to get started</p>
            </div>
        );
    }

    return (
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {receipts.map((receipt) => (
                <div
                    key={receipt.id}
                    className="group glass-card rounded-2xl p-5 transition-all duration-300 hover:shadow-xl border border-stripe-200 bg-white"
                >
                    <div className="flex items-center justify-between mb-4">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-semibold tracking-wide ${receipt.status === 'COMPLETED' ? 'bg-green-100 text-green-700' :
                            receipt.status === 'FAILED' ? 'bg-red-100 text-red-700' :
                                'bg-yellow-100 text-yellow-700'
                            }`}>
                            {receipt.status}
                        </span>
                        <span className="text-slate-400 text-xs font-medium">{new Date(receipt.createdAt).toLocaleDateString()}</span>
                    </div>

                    <div className="aspect-[4/3] bg-stripe-100 rounded-xl mb-4 overflow-hidden relative">
                        <img
                            src={`http://localhost:8080/${receipt.imageUrl}`}
                            alt="Receipt"
                            className="w-full h-full object-cover opacity-90 group-hover:opacity-100 group-hover:scale-105 transition-all duration-500"
                            onError={(e) => {
                                console.error('Image load failed:', receipt.imageUrl);
                                e.currentTarget.src = 'https://placehold.co/400x300?text=No+Image';
                            }}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                    </div>

                    <div className="flex items-center gap-2 text-sm text-slate-500 mb-3">
                        {receipt.status === 'PROCESSING' && <Clock size={16} className="text-stripe-500" />}
                        {receipt.status === 'COMPLETED' && <CheckCircle size={16} className="text-stripe-500" />}
                        {receipt.status === 'FAILED' && <AlertCircle size={16} className="text-red-500" />}
                        <span className="font-medium">Receipt #{receipt.id}</span>
                    </div>

                    {receipt.transaction && (
                        <div className="pt-3 border-t border-stripe-100">
                            <div className="flex justify-between items-baseline">
                                <span className="font-bold text-slate-900 truncate pr-2">{receipt.transaction.merchantName || 'Unknown Merchant'}</span>
                                <span className="font-bold text-stripe-600 whitespace-nowrap">
                                    {(receipt.transaction.totalAmount || 0).toFixed(2)} <span className="text-xs text-stripe-400">{receipt.transaction.currency || ''}</span>
                                </span>
                            </div>
                            <div className="text-slate-400 text-xs mt-1 font-medium">
                                {(receipt.transaction.items || []).length} items
                            </div>
                        </div>
                    )}
                </div>
            ))}
        </div>
    );
};
