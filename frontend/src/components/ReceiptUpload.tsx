import React, { useState } from 'react';
import { uploadReceipt } from '../api';
import { Upload, Loader2, CheckCircle, XCircle } from 'lucide-react';

interface UploadProps {
    userId: number;
    onUploadSuccess: () => void;
}

export const ReceiptUpload: React.FC<UploadProps> = ({ userId, onUploadSuccess }) => {
    const [uploading, setUploading] = useState(false);
    const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setUploading(true);
            setStatus('idle');
            try {
                await uploadReceipt(userId, e.target.files[0]);
                setStatus('success');
                onUploadSuccess();
            } catch (error) {
                console.error(error);
                setStatus('error');
            } finally {
                setUploading(false);
            }
        }
    };

    return (
        <div className="p-6 bg-white/10 backdrop-blur-lg rounded-xl border border-white/20 shadow-xl">
            <h2 className="text-xl font-semibold mb-4 text-white">Upload Receipt</h2>
            <div className="flex items-center justify-center w-full">
                <label htmlFor="dropzone-file" className="flex flex-col items-center justify-center w-full h-64 border-2 border-dashed rounded-lg cursor-pointer hover:bg-white/5 border-gray-500 hover:border-blue-500 transition-all group">
                    <div className="flex flex-col items-center justify-center pt-5 pb-6">
                        {uploading ? (
                            <Loader2 className="w-10 h-10 text-blue-500 animate-spin mb-3" />
                        ) : status === 'success' ? (
                            <CheckCircle className="w-10 h-10 text-green-500 mb-3" />
                        ) : status === 'error' ? (
                            <XCircle className="w-10 h-10 text-red-500 mb-3" />
                        ) : (
                            <Upload className="w-10 h-10 text-gray-400 group-hover:text-blue-500 mb-3 transition-colors" />
                        )}
                        <p className="mb-2 text-sm text-gray-400"><span className="font-semibold">Click to upload</span> or drag and drop</p>
                        <p className="text-xs text-gray-500">PNG, JPG or JPEG</p>
                    </div>
                    <input id="dropzone-file" type="file" className="hidden" onChange={handleFileChange} disabled={uploading} accept="image/*" />
                </label>
            </div>
        </div>
    );
};
