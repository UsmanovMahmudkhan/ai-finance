import json
from typing import Dict

class CategoryLearner:
    def __init__(self):
        self.merchant_categories = {}
        self.load_mappings()
    
    def load_mappings(self):
        """Load pre-defined merchant-category mappings"""
        self.merchant_categories = {
            # Food
            "mcdonald's": "Food", "starbucks": "Food", "subway": "Food",
            "chipotle": "Food", "whole foods": "Food", "trader joe's": "Food",
            "safeway": "Food", "kroger": "Food", "walmart": "Food",
            
            # Transport
            "shell": "Transport", "chevron": "Transport", "bp": "Transport",
            "uber": "Transport", "lyft": "Transport", "parking": "Transport",
            
            # Utilities
            "at&t": "Utilities", "verizon": "Utilities", "comcast": "Utilities",
            "pg&e": "Utilities", "electric": "Utilities",
            
            # Entertainment
            "netflix": "Entertainment", "spotify": "Entertainment", "amc": "Entertainment",
            "regal": "Entertainment", "steam": "Entertainment",
            
            # Shopping
            "amazon": "Shopping", "target": "Shopping", "best buy": "Shopping",
            "h&m": "Shopping", "zara": "Shopping", "nike": "Shopping",
            
            # Health
            "cvs": "Health", "walgreens": "Health", "rite aid": "Health",
            "planet fitness": "Health", "24 hour fitness": "Health"
        }
    
    def get_category(self, merchant_name: str) -> str:
        """Get category for a merchant, return 'Other' if unknown"""
        if not merchant_name:
            return "Other"
        
        merchant_lower = merchant_name.lower().strip()
        
        # Exact match
        if merchant_lower in self.merchant_categories:
            return self.merchant_categories[merchant_lower]
        
        # Partial match
        for known_merchant, category in self.merchant_categories.items():
            if known_merchant in merchant_lower or merchant_lower in known_merchant:
                return category
        
        return "Other"
    
    def learn_mapping(self, merchant_name: str, category: str):
        """Learn a new merchant-category mapping"""
        if merchant_name and category:
            self.merchant_categories[merchant_name.lower().strip()] = category
