import React, { useState } from 'react';
import { ReceiptUpload } from './components/ReceiptUpload';
import { Dashboard } from './components/Dashboard';

function App() {
    // Hardcoded user ID for MVP
    const USER_ID = 1;
    const [refreshTrigger, setRefreshTrigger] = useState(0);

    return (
        <div className="min-h-screen bg-gray-900 text-white p-8">
            <div className="max-w-6xl mx-auto">
                <header className="mb-10 text-center">
                    <h1 className="text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-600 mb-2">
                        Personal Finance AI
                    </h1>
                    <p className="text-gray-400">Smart Receipt Processing & Analytics</p>
                </header>

                <ReceiptUpload userId={USER_ID} onUploadSuccess={() => setRefreshTrigger(prev => prev + 1)} />

                <h2 className="text-2xl font-semibold mt-12 mb-6 border-b border-gray-700 pb-2">Recent Activity</h2>
                <Dashboard userId={USER_ID} refreshTrigger={refreshTrigger} />
            </div>
        </div>
    );
}

export default App;
