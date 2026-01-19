from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from datetime import timedelta

from app.database import get_db, settings
from app.models import User, Neighborhood
from app.schemas import UserCreate, UserResponse, Token
from app.dependencies import (
    verify_password,
    get_password_hash,
    create_access_token,
    get_current_user
)


router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
async def register_user(
    user_data: UserCreate,
    db: Session = Depends(get_db)
):
    """
    Register a new user in the system.
    
    The neighborhood must exist before creating users.
    Email must be unique across the entire system.
    
    ⚠️ ADMIN role can only be created by existing admins or via seed script.
    Public registration is limited to WORKER and CLIENT roles.
    """
    # Prevent public ADMIN registration
    from app.models import UserRole
    if user_data.role == UserRole.ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cannot register as ADMIN. Contact system administrator."
        )
    
    # Check if email already exists
    existing_user = db.query(User).filter(User.email == user_data.email).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )
    
    # Verify neighborhood exists
    neighborhood = db.query(Neighborhood).filter(Neighborhood.id == user_data.neighborhood_id).first()
    if not neighborhood:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Neighborhood with id {user_data.neighborhood_id} not found"
        )
    
    # Create new user with hashed password
    new_user = User(
        email=user_data.email,
        first_name=user_data.first_name,
        last_name=user_data.last_name,
        hashed_password=get_password_hash(user_data.password),
        role=user_data.role,
        neighborhood_id=user_data.neighborhood_id,
        must_change_password=False  # Registro público no requiere cambio
    )
    
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    
    return new_user


@router.post("/login", response_model=Token)
async def login(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db)
):
    """
    Login endpoint to obtain a JWT access token.
    
    Use email as 'username' in the OAuth2 form.
    Returns a JWT token that must be included in the Authorization header
    for all protected endpoints: `Authorization: Bearer <token>`
    """
    # Find user by email (OAuth2 form uses 'username' field)
    user = db.query(User).filter(User.email == form_data.username).first()
    
    if not user or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # Create access token with user claims
    access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={
            "sub": user.email,
            "role": user.role.value,
            "neighborhood_id": user.neighborhood_id
        },
        expires_delta=access_token_expires
    )
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "must_change_password": user.must_change_password
    }


@router.post("/logout", status_code=status.HTTP_200_OK)
async def logout(current_user: User = Depends(get_current_user)):
    """
    Logout endpoint.
    
    Note: With JWT tokens, logout is typically handled on the client side
    by removing the token from storage. The token will automatically expire
    after the time configured in ACCESS_TOKEN_EXPIRE_MINUTES.
    
    For a more robust implementation, you could implement token blacklisting
    using Redis or a database table to track revoked tokens.
    """
    return {
        "message": "Successfully logged out",
        "detail": "Please remove the token from client storage"
    }


@router.get("/me", response_model=UserResponse)
async def get_current_user_info(current_user: User = Depends(get_current_user)):
    """
    Get information about the currently authenticated user.
    
    Requires a valid JWT token in the Authorization header.
    """
    return current_user


@router.post("/refresh", response_model=Token)
async def refresh_token(current_user: User = Depends(get_current_user)):
    """
    Refresh the access token.
    
    Generates a new JWT token with updated expiration time.
    Use this endpoint before the current token expires to maintain session.
    """
    access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={
            "sub": current_user.email,
            "role": current_user.role.value,
            "neighborhood_id": current_user.neighborhood_id
        },
        expires_delta=access_token_expires
    )
    
    return {
        "access_token": access_token,
        "token_type": "bearer"
    }
