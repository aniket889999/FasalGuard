import base64
import hashlib
import hmac
import json
import os
import time
from passlib.context import CryptContext

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

SECRET_KEY = os.environ.get("VITE_API_URL", "fasalguard_jwt_secret_key_change_me_in_production")

def hash_password(password: str) -> str:
    """
    Hashes a password using passlib bcrypt.
    """
    return pwd_context.hash(password)

def verify_password(password: str, hashed_password: str) -> bool:
    """
    Verifies a password against a bcrypt hash.
    """
    return pwd_context.verify(password, hashed_password)

def base64url_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b'=').decode('utf-8')

def base64url_decode(data: str) -> bytes:
    padding = '=' * (4 - (len(data) % 4))
    return base64.urlsafe_b64decode(data + padding)

def encode_jwt(payload: dict, secret: str = SECRET_KEY, expires_in: int = 86400) -> str:
    """
    Generates a standard HS256 JWT token using base64 and hmac-sha256.
    Defaults to 24-hour expiration (86400 seconds).
    """
    header = {"alg": "HS256", "typ": "JWT"}
    payload_copy = payload.copy()
    payload_copy["exp"] = int(time.time()) + expires_in
    
    header_json = json.dumps(header, separators=(',', ':')).encode('utf-8')
    payload_json = json.dumps(payload_copy, separators=(',', ':')).encode('utf-8')
    
    unsigned_token = base64url_encode(header_json) + "." + base64url_encode(payload_json)
    
    signature = hmac.new(
        secret.encode('utf-8'),
        unsigned_token.encode('utf-8'),
        hashlib.sha256
    ).digest()
    
    return unsigned_token + "." + base64url_encode(signature)

def create_access_token(data: dict) -> str:
    return encode_jwt(data, expires_in=900)

def create_refresh_token(data: dict) -> str:
    return encode_jwt(data, expires_in=604800)

def decode_jwt(token: str, secret: str = SECRET_KEY) -> dict:
    """
    Decodes and validates a standard HS256 JWT token.
    Raises ValueError if signature or expiration check fails.
    """
    try:
        parts = token.split(".")
        if len(parts) != 3:
            raise ValueError("Token must have exactly 3 parts")
            
        unsigned_token = parts[0] + "." + parts[1]
        signature_decoded = base64url_decode(parts[2])
        
        expected_signature = hmac.new(
            secret.encode('utf-8'),
            unsigned_token.encode('utf-8'),
            hashlib.sha256
        ).digest()
        
        if not hmac.compare_digest(signature_decoded, expected_signature):
            raise ValueError("Token signature is invalid")
            
        payload_decoded = json.loads(base64url_decode(parts[1]).decode('utf-8'))
        
        if payload_decoded.get("exp", 0) < time.time():
            raise ValueError("Token has expired")
            
        return payload_decoded
    except Exception as e:
        raise ValueError(f"JWT decode error: {e}")
