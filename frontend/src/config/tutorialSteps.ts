export interface TutorialStep {
    id: string;
    title: string;
    description: string;
    targetSelector?: string;
    position?: 'top' | 'bottom' | 'left' | 'right' | 'center';
    route?: string;
}

export const tutorialSteps: TutorialStep[] = [
    {
        id: 'welcome',
        title: 'Welcome to Personal Finance AI!',
        description: 'Let\'s take a quick tour to help you get started with managing your finances smarter.',
        position: 'center'
    },
    {
        id: 'upload',
        title: 'Upload Receipts',
        description: 'Start by uploading a receipt image. Our AI will automatically extract transaction details, categorize items, and track your spending.',
        targetSelector: '[data-tutorial="upload-area"]',
        position: 'bottom',
        route: '/'
    },
    {
        id: 'dashboard',
        title: 'View Your Transactions',
        description: 'All your processed receipts appear here. You can see merchant names, amounts, and individual items with smart categorization.',
        targetSelector: '[data-tutorial="dashboard-heading"]',
        position: 'bottom',
        route: '/'
    },
    {
        id: 'analytics',
        title: 'Analyze Spending Patterns',
        description: 'Track your spending over time with beautiful charts. Switch between daily, monthly, and yearly views to understand your habits.',
        targetSelector: 'a[href="/analytics"]',
        position: 'bottom',
        route: '/analytics'
    },
    {
        id: 'insights',
        title: 'Get AI-Powered Insights',
        description: 'Our AI analyzes your spending and provides personalized tips to save money. Click on any category in the pie chart to see detailed trends!',
        targetSelector: 'a[href="/insights"]',
        position: 'bottom',
        route: '/insights'
    },
    {
        id: 'predictions',
        title: 'Predict Future Spending',
        description: 'See AI-powered predictions for your future expenses based on historical patterns. Plan ahead and stay on budget!',
        targetSelector: 'a[href="/predictions"]',
        position: 'bottom',
        route: '/predictions'
    },
    {
        id: 'goals',
        title: 'Set Savings Goals',
        description: 'Create personalized savings goals or let AI generate them for you based on your spending patterns. Track your progress toward financial freedom!',
        targetSelector: 'a[href="/goals"]',
        position: 'bottom',
        route: '/goals'
    },
    {
        id: 'complete',
        title: 'You\'re All Set!',
        description: 'You\'re ready to take control of your finances. Start uploading receipts and watch your financial insights grow. You can restart this tutorial anytime from the Help menu.',
        position: 'center'
    }
];
