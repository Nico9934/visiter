#!/usr/bin/env python3
"""
Generate a secure SECRET_KEY for JWT tokens.
Run this script to generate a cryptographically secure random key.

Usage:
    python generate_secret_key.py
"""
import secrets

def generate_secret_key(length: int = 32) -> str:
    """
    Generate a cryptographically secure random key.
    
    Args:
        length: Length of the key (default: 32 characters)
        
    Returns:
        URL-safe base64-encoded random string
    """
    return secrets.token_urlsafe(length)


if __name__ == "__main__":
    print("=" * 70)
    print("🔐 SECRET KEY GENERATOR")
    print("=" * 70)
    print("\nGenerating a secure SECRET_KEY for JWT tokens...\n")
    
    key = generate_secret_key(32)
    
    print(f"SECRET_KEY={key}")
    print("\n" + "=" * 70)
    print("✅ Copy the line above to your .env file")
    print("⚠️  Keep this key secret and never commit it to version control!")
    print("=" * 70)
