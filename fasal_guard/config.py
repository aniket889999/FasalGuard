from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    DATABASE_URL: str = "sqlite+aiosqlite:///./fasalguard.db"
    
    # Earth Engine Configuration
    GEE_PROJECT: str = "your-google-cloud-project-id"
    GEE_SERVICE_ACCOUNT: str = ""
    GEE_KEY_FILE: str = ""
    GEE_MOCK: bool = True
    
    # Parametric Trigger Configurations
    LOSS_THRESHOLD: float = 0.30
    SUM_INSURED_PER_HA: float = 50000.0
    
    # Twilio SMS/WhatsApp configurations
    TWILIO_ACCOUNT_SID: str = ""
    TWILIO_AUTH_TOKEN: str = ""
    TWILIO_FROM_NUMBER: str = ""

    @property
    def GEE_PRIVATE_KEY(self) -> str:
        if self.GEE_KEY_FILE:
            import os
            if os.path.exists(self.GEE_KEY_FILE):
                try:
                    with open(self.GEE_KEY_FILE, 'r') as f:
                        return f.read()
                except Exception:
                    pass
        return ""

    @property
    def NDVI_LOSS_THRESHOLD(self) -> float:
        return self.LOSS_THRESHOLD

    @property
    def PAYOUT_RATE_PER_HA(self) -> float:
        return self.SUM_INSURED_PER_HA

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )

    def model_post_init(self, __context) -> None:
        # Check if the DATABASE_URL points to 'db' and if 'db' is resolvable
        # If not resolvable (e.g. host local dev), fall back to SQLite
        if "@db:" in self.DATABASE_URL or "://db:" in self.DATABASE_URL or "/db" in self.DATABASE_URL:
            import socket
            try:
                # Try to extract hostname from URL or resolve "db" directly
                socket.gethostbyname("db")
            except socket.gaierror:
                # Hostname 'db' is not resolvable, fall back to SQLite
                self.DATABASE_URL = "sqlite+aiosqlite:///./fasalguard.db"

settings = Settings()
