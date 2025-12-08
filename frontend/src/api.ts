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

export const getSpending = async (userId: number, period: 'day' | 'month' | 'year') => {
    const response = await fetch(`${API_BASE_URL}/analytics/spending?userId=${userId}&period=${period}`);
    if (!response.ok) throw new Error('Failed to fetch spending data');
    return response.json();
};

export const getCategorySpending = async (userId: number) => {
    const response = await fetch(`${API_BASE_URL}/analytics/categories?userId=${userId}`);
    if (!response.ok) throw new Error('Failed to fetch category data');
    return response.json();
};

export const getSuggestions = async (userId: number) => {
    const response = await fetch(`${API_BASE_URL}/analytics/suggestions?userId=${userId}`);
    if (!response.ok) throw new Error('Failed to fetch suggestions');
    return response.json();
};

export interface Goal {
    id?: number;
    title: string;
    targetAmount: number;
    currentAmount: number;
    category: string;
    deadline: string;
    status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
}

export const getGoals = async (userId: number): Promise<Goal[]> => {
    const response = await fetch(`${API_BASE_URL}/goals?userId=${userId}`);
    if (!response.ok) throw new Error('Failed to fetch goals');
    return response.json();
};

export const createGoal = async (userId: number, goal: Partial<Goal>): Promise<Goal> => {
    const response = await fetch(`${API_BASE_URL}/goals?userId=${userId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(goal)
    });
    if (!response.ok) throw new Error('Failed to create goal');
    return response.json();
};

export const updateGoal = async (goalId: number, updates: Partial<Goal>): Promise<Goal> => {
    const response = await fetch(`${API_BASE_URL}/goals/${goalId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
    });
    if (!response.ok) throw new Error('Failed to update goal');
    return response.json();
};

export const generateGoals = async (userId: number) => {
    const response = await fetch(`${API_BASE_URL}/goals/generate?userId=${userId}`, {
        method: 'POST'
    });
    if (!response.ok) throw new Error('Failed to generate goals');
    return response.json();
};

export interface Prediction {
    month: string;
    category: string;
    predicted_amount: number;
    confidence: string;
    trend: string;
    lower_bound: number;
    upper_bound: number;
}

export interface PredictionResponse {
    predictions: Prediction[];
    overall_insights: string[];
    total_predicted: { [month: string]: number };
}

export const getPredictions = async (userId: number): Promise<PredictionResponse> => {
    const response = await fetch(`${API_BASE_URL}/analytics/predictions?userId=${userId}`);
    if (!response.ok) throw new Error('Failed to fetch predictions');
    return response.json();
};

export interface CategoryTrendData {
    month: string;
    category: string;
    total: number;
}

export const getCategoryTrends = async (userId: number, category?: string): Promise<CategoryTrendData[]> => {
    const url = category
        ? `${API_BASE_URL}/analytics/category-trends?userId=${userId}&category=${category}`
        : `${API_BASE_URL}/analytics/category-trends?userId=${userId}`;
    const response = await fetch(url);
    if (!response.ok) throw new Error('Failed to fetch category trends');
    return response.json();
};
