"""
Foresight — Auth API Routes
"""

import os
import urllib.parse
import httpx
from datetime import datetime
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status, Response, Cookie, Request
from fastapi.responses import RedirectResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from app.db.database import get_db
from app.models.database import User, UserRole
from app.services.auth import (
    LoginRequest,
    RegisterRequest,
    TokenResponse,
    UserResponse,
    create_token_pair,
    decode_token,
    get_current_user,
    login_user,
    register_user,
)

router = APIRouter(prefix="/auth", tags=["authentication"])

# OAuth configuration
GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID")
GOOGLE_CLIENT_SECRET = os.getenv("GOOGLE_CLIENT_SECRET")
GITHUB_CLIENT_ID = os.getenv("GITHUB_CLIENT_ID")
GITHUB_CLIENT_SECRET = os.getenv("GITHUB_CLIENT_SECRET")
NEXTAUTH_URL = os.getenv("NEXTAUTH_URL", "http://localhost:8000").rstrip("/")

async def get_or_create_oauth_user(email: str, username: str, full_name: str, db: AsyncSession) -> User:
    # 1. Try to find user by email
    result = await db.execute(select(User).where(User.email == email))
    user = result.scalar_one_or_none()
    if user:
        user.last_login = datetime.utcnow()
        await db.commit()
        return user
    
    # 2. If not found, create new user. Ensure username is unique.
    base_username = username
    counter = 1
    while True:
        existing = await db.execute(select(User).where(User.username == username))
        if not existing.scalar_one_or_none():
            break
        username = f"{base_username}{counter}"
        counter += 1
        
    user = User(
        email=email,
        username=username,
        password_hash="oauth_user_no_password_auth_placeholder_val",
        full_name=full_name,
        role=UserRole.FREE,
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return user

@router.post("/register", response_model=TokenResponse, status_code=201)
async def register(response: Response, data: RegisterRequest, db: AsyncSession = Depends(get_db)):
    """Register a new user. Returns JWT tokens and sets httpOnly refresh cookie."""
    user, tokens = await register_user(data, db)
    response.set_cookie(
        key="foresight_refresh",
        value=tokens.refresh_token,
        httponly=True,
        max_age=7 * 24 * 3600,  # 7 days
        secure=True,
        samesite="lax"
    )
    return tokens

@router.post("/login", response_model=TokenResponse)
async def login(response: Response, data: LoginRequest, db: AsyncSession = Depends(get_db)):
    """Login with email + password. Returns JWT tokens and sets httpOnly refresh cookie."""
    user, tokens = await login_user(data, db)
    response.set_cookie(
        key="foresight_refresh",
        value=tokens.refresh_token,
        httponly=True,
        max_age=7 * 24 * 3600,  # 7 days
        secure=True,
        samesite="lax"
    )
    return tokens

@router.post("/refresh", response_model=TokenResponse)
async def refresh_token(
    response: Response,
    refresh_token: str | None = None,
    foresight_refresh: str | None = Cookie(default=None)
):
    """Exchange refresh token cookie or query param for new token pair."""
    token = foresight_refresh or refresh_token
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh token missing"
        )
    
    token_data = decode_token(token)
    if token_data.type != "refresh":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="Expected refresh token"
        )
        
    tokens = create_token_pair(token_data.sub)
    response.set_cookie(
        key="foresight_refresh",
        value=tokens.refresh_token,
        httponly=True,
        max_age=7 * 24 * 3600,
        secure=True,
        samesite="lax"
    )
    return tokens

@router.get("/me", response_model=UserResponse)
async def get_profile(user: User = Depends(get_current_user)):
    """Get authenticated user's profile."""
    return UserResponse(
        id=str(user.id),
        email=user.email,
        username=user.username,
        full_name=user.full_name,
        role=user.role.value,
        is_active=user.is_active,
        is_verified=user.is_verified,
        created_at=user.created_at.isoformat(),
    )

@router.post("/logout")
async def logout(response: Response, user: User = Depends(get_current_user)):
    """Logout current user by clearing their session in Redis and clearing the cookie."""
    from app.cache.redis_cache import cache_delete

    await cache_delete(f"refresh_token:{user.id}")
    response.delete_cookie(key="foresight_refresh")
    return {"message": "logged out successfully"}

# ── Google OAuth Routes ───────────────────────────────────────────

@router.get("/google/login")
async def google_login(request: Request):
    """Initiates Google OAuth authorization redirect."""
    if not GOOGLE_CLIENT_ID:
        raise HTTPException(status_code=500, detail="Google OAuth is not configured in environment")
    
    redirect_uri = f"{str(request.base_url).rstrip('/')}/api/auth/google/callback"
    params = {
        "client_id": GOOGLE_CLIENT_ID,
        "redirect_uri": redirect_uri,
        "response_type": "code",
        "scope": "openid email profile",
        "access_type": "offline",
        "prompt": "select_account"
    }
    url = "https://accounts.google.com/o/oauth2/v2/auth?" + urllib.parse.urlencode(params)
    return RedirectResponse(url)

@router.get("/google/callback")
async def google_callback(request: Request, response: Response, code: str | None = None, db: AsyncSession = Depends(get_db)):
    """Google OAuth callback, exchanges code, creates user, and redirects to frontend with token."""
    if not code:
        raise HTTPException(status_code=400, detail="Authorization code missing")
    if not GOOGLE_CLIENT_ID or not GOOGLE_CLIENT_SECRET:
        raise HTTPException(status_code=500, detail="Google OAuth credentials not configured")

    redirect_uri = f"{str(request.base_url).rstrip('/')}/api/auth/google/callback"
    async with httpx.AsyncClient() as client:
        # 1. Exchange auth code for tokens
        token_url = "https://oauth2.googleapis.com/token"
        token_data = {
            "client_id": GOOGLE_CLIENT_ID,
            "client_secret": GOOGLE_CLIENT_SECRET,
            "code": code,
            "grant_type": "authorization_code",
            "redirect_uri": redirect_uri,
        }
        res = await client.post(token_url, data=token_data)
        if res.status_code != 200:
            raise HTTPException(status_code=400, detail="Google token exchange failed")
        
        tokens_json = res.json()
        access_token = tokens_json.get("access_token")

        # 2. Fetch user profile info
        profile_res = await client.get(
            "https://www.googleapis.com/oauth2/v3/userinfo",
            headers={"Authorization": f"Bearer {access_token}"}
        )
        if profile_res.status_code != 200:
            raise HTTPException(status_code=400, detail="Failed to fetch Google profile")
        profile = profile_res.json()

    email = profile.get("email")
    name = profile.get("name") or profile.get("given_name", "")
    if not email:
        raise HTTPException(status_code=400, detail="Google account did not return an email address")
    
    username = email.split("@")[0]

    # 3. Create or fetch user and issue tokens
    user = await get_or_create_oauth_user(email, username, name, db)
    tokens = create_token_pair(str(user.id))

    # 4. Set httpOnly refresh cookie and redirect to frontend callback handler
    response = RedirectResponse(f"{NEXTAUTH_URL}/auth/callback?token={tokens.access_token}")
    response.set_cookie(
        key="foresight_refresh",
        value=tokens.refresh_token,
        httponly=True,
        max_age=7 * 24 * 3600,
        secure=True,
        samesite="lax"
    )
    return response

# ── GitHub OAuth Routes ───────────────────────────────────────────

@router.get("/github/login")
async def github_login(request: Request):
    """Initiates GitHub OAuth authorization redirect."""
    if not GITHUB_CLIENT_ID:
        raise HTTPException(status_code=500, detail="GitHub OAuth is not configured in environment")
    
    redirect_uri = f"{str(request.base_url).rstrip('/')}/api/auth/github/callback"
    params = {
        "client_id": GITHUB_CLIENT_ID,
        "redirect_uri": redirect_uri,
        "scope": "user:email",
        "allow_signup": "true"
    }
    url = "https://github.com/login/oauth/authorize?" + urllib.parse.urlencode(params)
    return RedirectResponse(url)

@router.get("/github/callback")
async def github_callback(request: Request, response: Response, code: str | None = None, db: AsyncSession = Depends(get_db)):
    """GitHub OAuth callback, exchanges code, fetches profile + email list, and redirects."""
    if not code:
        raise HTTPException(status_code=400, detail="Authorization code missing")
    if not GITHUB_CLIENT_ID or not GITHUB_CLIENT_SECRET:
        raise HTTPException(status_code=500, detail="GitHub OAuth credentials not configured")

    async with httpx.AsyncClient() as client:
        # 1. Exchange auth code for token
        token_url = "https://github.com/login/oauth/access_token"
        headers = {"Accept": "application/json"}
        token_data = {
            "client_id": GITHUB_CLIENT_ID,
            "client_secret": GITHUB_CLIENT_SECRET,
            "code": code,
        }
        res = await client.post(token_url, data=token_data, headers=headers)
        if res.status_code != 200:
            raise HTTPException(status_code=400, detail="GitHub token exchange failed")
        
        tokens_json = res.json()
        github_access_token = tokens_json.get("access_token")
        if not github_access_token:
            raise HTTPException(status_code=400, detail="Failed to retrieve GitHub access token")

        # 2. Fetch profile info
        github_headers = {
            "Authorization": f"Bearer {github_access_token}",
            "User-Agent": "Foresight-App"
        }
        profile_res = await client.get("https://api.github.com/user", headers=github_headers)
        if profile_res.status_code != 200:
            raise HTTPException(status_code=400, detail="Failed to fetch GitHub profile")
        profile = profile_res.json()

        email = profile.get("email")
        username = profile.get("login")
        full_name = profile.get("name") or username

        # 3. Handle private or missing email addresses via user/emails list
        if not email:
            emails_res = await client.get("https://api.github.com/user/emails", headers=github_headers)
            if emails_res.status_code == 200:
                emails = emails_res.json()
                for email_info in emails:
                    if email_info.get("primary") and email_info.get("verified"):
                        email = email_info.get("email")
                        break
                if not email and emails:
                    email = emails[0].get("email")

    if not email:
        raise HTTPException(status_code=400, detail="GitHub account did not return a valid email address")

    # 4. Create or fetch user and issue tokens
    user = await get_or_create_oauth_user(email, username, full_name, db)
    tokens = create_token_pair(str(user.id))

    # 5. Redirect to frontend callback handler and set refresh cookie
    response = RedirectResponse(f"{NEXTAUTH_URL}/auth/callback?token={tokens.access_token}")
    response.set_cookie(
        key="foresight_refresh",
        value=tokens.refresh_token,
        httponly=True,
        max_age=7 * 24 * 3600,
        secure=True,
        samesite="lax"
    )
    return response
