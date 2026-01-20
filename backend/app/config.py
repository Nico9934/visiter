"""
Configuration module for the application.
Handles environment variables and application settings using Pydantic Settings.
"""
from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import Field, validator
from typing import List
import secrets


class Settings(BaseSettings):
    """
    Application settings loaded from environment variables.
    All sensitive data should be defined here and loaded from .env file.
    """
    
    # ============== Application Settings ==============
    APP_NAME: str = Field(default="Visiter", description="Application name")
    DEBUG: bool = Field(default=False, description="Debug mode - should be False in production")
    ENVIRONMENT: str = Field(default="development", description="Environment: development, staging, production")
    
    # ============== Database Settings ==============
    DATABASE_URL: str = Field(..., description="PostgreSQL connection string")
    
    # ============== JWT & Security Settings ==============
    SECRET_KEY: str = Field(
        default_factory=lambda: secrets.token_urlsafe(32),
        description="Secret key for JWT encoding - MUST be set in production"
    )
    ALGORITHM: str = Field(default="HS256", description="JWT algorithm")
    ACCESS_TOKEN_EXPIRE_MINUTES: int = Field(
        default=30,
        description="Access token expiration time in minutes (30 min recommended for production)"
    )
    REFRESH_TOKEN_EXPIRE_DAYS: int = Field(
        default=7,
        description="Refresh token expiration time in days"
    )
    
    # ============== Password Settings ==============
    PASSWORD_MIN_LENGTH: int = Field(default=8, description="Minimum password length")
    PASSWORD_REQUIRE_UPPERCASE: bool = Field(default=True, description="Require uppercase letters")
    PASSWORD_REQUIRE_NUMBERS: bool = Field(default=True, description="Require numbers")
    PASSWORD_REQUIRE_SPECIAL: bool = Field(default=False, description="Require special characters")
    
    # ============== CORS Settings ==============
    CORS_ORIGINS: List[str] = Field(
        default=["http://localhost:3000"],
        description="Allowed CORS origins - should be specific domains in production"
    )
    CORS_ALLOW_CREDENTIALS: bool = Field(default=True, description="Allow credentials in CORS")
    CORS_ALLOW_METHODS: List[str] = Field(default=["*"], description="Allowed HTTP methods")
    CORS_ALLOW_HEADERS: List[str] = Field(default=["*"], description="Allowed HTTP headers")
    
    # ============== Cloudinary Settings ==============
    CLOUDINARY_CLOUD_NAME: str = Field(default="", description="Cloudinary cloud name")
    CLOUDINARY_API_KEY: str = Field(default="", description="Cloudinary API key")
    CLOUDINARY_API_SECRET: str = Field(default="", description="Cloudinary API secret")
    CLOUDINARY_MAX_FILE_SIZE: int = Field(
        default=5 * 1024 * 1024,  # 5MB
        description="Maximum file size for uploads in bytes"
    )
    CLOUDINARY_ALLOWED_FORMATS: List[str] = Field(
        default=["jpg", "jpeg", "png", "gif", "webp"],
        description="Allowed image formats"
    )
    
    # ============== Database Reset/Seed (DANGER) ==============
    RESET_DB: bool = Field(default=False, description="⚠️ DANGER: Drops and recreates all tables")
    SEED_DB: bool = Field(default=False, description="Seeds database with initial data")
    
    # ============== Rate Limiting ==============
    RATE_LIMIT_ENABLED: bool = Field(default=True, description="Enable rate limiting")
    RATE_LIMIT_PER_MINUTE: int = Field(default=60, description="Max requests per minute per IP")
    RATE_LIMIT_LOGIN_PER_MINUTE: int = Field(default=5, description="Max login attempts per minute")
    
    # ============== Logging ==============
    LOG_LEVEL: str = Field(default="INFO", description="Logging level: DEBUG, INFO, WARNING, ERROR")
    LOG_FILE: str = Field(default="app.log", description="Log file path")
    
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore"  # Ignore extra fields in .env
    )
    
    @validator("SECRET_KEY")
    def validate_secret_key(cls, v):
        """Ensure SECRET_KEY is set and strong enough in production."""
        if not v or len(v) < 32:
            raise ValueError(
                "SECRET_KEY must be at least 32 characters long. "
                "Generate one using: python -c 'import secrets; print(secrets.token_urlsafe(32))'"
            )
        return v
    
    @validator("CORS_ORIGINS", pre=True)
    def parse_cors_origins(cls, v):
        """Parse CORS origins from string or list."""
        if isinstance(v, str):
            return [origin.strip() for origin in v.split(",")]
        return v
    
    @validator("ENVIRONMENT")
    def validate_environment(cls, v):
        """Validate environment value."""
        allowed = ["development", "staging", "production"]
        if v not in allowed:
            raise ValueError(f"ENVIRONMENT must be one of: {allowed}")
        return v
    
    @property
    def is_production(self) -> bool:
        """Check if running in production."""
        return self.ENVIRONMENT == "production"
    
    @property
    def is_development(self) -> bool:
        """Check if running in development."""
        return self.ENVIRONMENT == "development"
    
    def get_cors_config(self) -> dict:
        """Get CORS configuration for FastAPI."""
        return {
            "allow_origins": self.CORS_ORIGINS,
            "allow_credentials": self.CORS_ALLOW_CREDENTIALS,
            "allow_methods": self.CORS_ALLOW_METHODS,
            "allow_headers": self.CORS_ALLOW_HEADERS,
        }


# Create a singleton instance
settings = Settings()


def get_settings() -> Settings:
    """
    Dependency for getting settings in FastAPI endpoints.
    This allows for easy testing and configuration injection.
    """
    return settings
