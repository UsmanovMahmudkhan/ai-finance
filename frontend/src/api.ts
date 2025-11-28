const API_BASE_URL = 'http://localhost:8080/api';

export interface Item {
    id: number;
    description: string;
    quantity: number;
    unitPrice: number;
    category: string;
}

export interface Transaction {
    id: number;
    merchantName: string;
    transactionDate: string;
    totalAmount: number;
    currency: string;
    items: Item[];
}

export interface Receipt {
    id: number;
    imageUrl: string;
    status: 'PROCESSING' | 'COMPLETED' | 'FAILED';
    createdAt: string;
    transaction?: Transaction;
}

export const uploadReceipt = async (userId: number, file: File): Promise<Receipt> => {
    const formData = new FormData();
    formData.append('userId', userId.toString());
    formData.append('file', file);

    const response = await fetch(`${API_BASE_URL}/receipts/upload`, {
        method: 'POST',
        body: formData,
    });

    if (!response.ok) {
        throw new Error('Upload failed');
    }

    return response.json();
};

export const getUserReceipts = async (userId: number): Promise<Receipt[]> => {
    const response = await fetch(`${API_BASE_URL}/receipts/user/${userId}`);
    if (!response.ok) {
        throw new Error('Failed to fetch receipts');
    }
    return response.json();
};
