from fastapi import FastAPI, HTTPException, Depends, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, EmailStr
import motor.motor_asyncio
import os
import uuid
import requests
from datetime import datetime, timedelta
from typing import Optional, List, Dict, Any
import json
import asyncio
from scraper import scrape_all_platforms

app = FastAPI(title="PriceSpy API")

# Environment variables
MONGO_URL = os.environ.get("MONGO_URL", "mongodb://localhost:27017")
DB_NAME = os.environ.get("DB_NAME", "pricespy_db")
CORS_ORIGINS = os.environ.get("CORS_ORIGINS", "*")

# MongoDB setup
client = motor.motor_asyncio.AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

# CORS setup
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"] if CORS_ORIGINS == "*" else CORS_ORIGINS.split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Security
security = HTTPBearer()

# Pydantic models
class UserCreate(BaseModel):
    email: EmailStr
    name: str
    picture: Optional[str] = None

class ProductSearch(BaseModel):
    product_name: str
    country: str

class ProductPrice(BaseModel):
    platform: str
    logo: str
    price: float
    currency: str
    product_name: str
    product_url: str
    availability: str
    rating: Optional[float] = None
    reviews_count: Optional[int] = None

class ComparisonResult(BaseModel):
    product_name: str
    country: str
    prices: List[ProductPrice]
    searched_at: datetime

# Auth helper functions
async def get_current_user(request: Request) -> Optional[Dict[str, Any]]:
    """Get current user from session cookie or Authorization header"""
    session_token = None
    
    # Try to get from cookie first
    session_token = request.cookies.get("session_token")
    
    # Fallback to Authorization header
    if not session_token:
        auth_header = request.headers.get("authorization")
        if auth_header and auth_header.startswith("Bearer "):
            session_token = auth_header.split(" ")[1]
    
    if not session_token:
        return None
    
    # Find user by session token
    user = await db.sessions.find_one({"session_token": session_token})
    if not user:
        return None
    
    # Check if session is expired
    if user.get("expires_at") and user["expires_at"] < datetime.utcnow():
        await db.sessions.delete_one({"session_token": session_token})
        return None
    
    return user

# Country mapping for scraper
COUNTRY_MAPPING = {
    "El Salvador": "el_salvador",
    "Guatemala": "guatemala", 
    "Nicaragua": "nicaragua",
    "Costa Rica": "costa_rica"
}

# API Routes
@app.get("/api/health")
async def health_check():
    return {"status": "healthy", "timestamp": datetime.utcnow()}

@app.get("/api/countries")
async def get_supported_countries():
    """Get list of supported countries"""
    return {
        "countries": [
            {"code": "costa_rica", "name": "Costa Rica", "flag": "🇨🇷"},
            {"code": "el_salvador", "name": "El Salvador", "flag": "🇸🇻"},
            {"code": "guatemala", "name": "Guatemala", "flag": "🇬🇹"},
            {"code": "nicaragua", "name": "Nicaragua", "flag": "🇳🇮"}
        ]
    }

@app.post("/api/search")
async def search_products(search_request: ProductSearch):
    """Search for product prices across platforms using real scraping"""
    country_code = COUNTRY_MAPPING.get(search_request.country)
    
    if not country_code:
        raise HTTPException(status_code=400, detail="Country not supported")
    
    try:
        # Scrape real data from e-commerce platforms
        scraped_prices = await scrape_all_platforms(
            search_request.product_name, 
            country_code
        )
        
        # Convert scraped data to ProductPrice models
        prices = []
        for price_data in scraped_prices:
            prices.append(ProductPrice(
                platform=price_data['platform'],
                logo=price_data['logo'],
                price=price_data['price'],
                currency=price_data['currency'],
                product_name=price_data['product_name'],
                product_url=price_data['product_url'],
                availability=price_data['availability'],
                rating=price_data.get('rating'),
                reviews_count=price_data.get('reviews_count')
            ))
        
        result = ComparisonResult(
            product_name=search_request.product_name,
            country=search_request.country,
            prices=prices,
            searched_at=datetime.utcnow()
        )
        
        return result
        
    except Exception as e:
        # Log the error but return a user-friendly message
        print(f"Scraping error: {e}")
        raise HTTPException(
            status_code=500, 
            detail="Unable to fetch prices at this time. Please try again later."
        )

@app.post("/api/auth/session")
async def create_session(request: Request, response: Response):
    """Handle authentication callback from Emergent auth"""
    body = await request.json()
    session_id = body.get("session_id")
    
    if not session_id:
        raise HTTPException(status_code=400, detail="Session ID required")
    
    # Call Emergent auth API to get user data
    try:
        auth_response = requests.get(
            "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
            headers={"X-Session-ID": session_id}
        )
        auth_response.raise_for_status()
        user_data = auth_response.json()
        
        # Generate session token
        session_token = str(uuid.uuid4())
        expires_at = datetime.utcnow() + timedelta(days=7)
        
        # Save session
        await db.sessions.insert_one({
            "session_token": session_token,
            "user_id": user_data["id"],
            "expires_at": expires_at,
            "created_at": datetime.utcnow()
        })
        
        # Save or update user
        await db.users.update_one(
            {"email": user_data["email"]},
            {
                "$setOnInsert": {
                    "id": user_data["id"],
                    "email": user_data["email"],
                    "name": user_data["name"],
                    "picture": user_data.get("picture"),
                    "created_at": datetime.utcnow()
                }
            },
            upsert=True
        )
        
        # Set HTTP-only cookie
        response.set_cookie(
            key="session_token",
            value=session_token,
            httponly=True,
            secure=True,
            samesite="none",
            path="/",
            max_age=7 * 24 * 60 * 60  # 7 days
        )
        
        return {
            "success": True,
            "user": {
                "id": user_data["id"],
                "email": user_data["email"],
                "name": user_data["name"],
                "picture": user_data.get("picture")
            }
        }
        
    except requests.RequestException as e:
        raise HTTPException(status_code=400, detail="Invalid session")

@app.get("/api/profile")
async def get_profile(request: Request):
    """Get current user profile"""
    user_session = await get_current_user(request)
    if not user_session:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    user = await db.users.find_one({"id": user_session["user_id"]})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    return {
        "id": user["id"],
        "email": user["email"],
        "name": user["name"],
        "picture": user.get("picture")
    }

@app.post("/api/auth/logout")
async def logout(request: Request, response: Response):
    """Logout user and clear session"""
    user_session = await get_current_user(request)
    if user_session:
        await db.sessions.delete_one({"session_token": user_session["session_token"]})
    
    response.delete_cookie("session_token", path="/")
    return {"success": True}

@app.get("/api/search-history")
async def get_search_history(request: Request):
    """Get user's search history"""
    user_session = await get_current_user(request)
    if not user_session:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    # This would be implemented to fetch actual search history
    # For now, return empty array
    return {"searches": []}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)