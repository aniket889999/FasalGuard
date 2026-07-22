"""
SMS/WhatsApp alert delivery using Twilio.
Falls back to console print when TWILIO_ACCOUNT_SID not set (demo mode).
"""

class AlertBot:
    def __init__(self):
        from fasal_guard.config import settings
        self.demo_mode = not bool(getattr(settings, 'TWILIO_ACCOUNT_SID', ''))
        if not self.demo_mode:
            from twilio.rest import Client
            self.client = Client(settings.TWILIO_ACCOUNT_SID, settings.TWILIO_AUTH_TOKEN)
            self.from_number = settings.TWILIO_FROM_NUMBER
            self.whatsapp_from = f"whatsapp:{settings.TWILIO_FROM_NUMBER}"

    def send_sms(self, to_number: str, message: str) -> dict:
        """Send plain SMS. In demo mode: print to console and return mock response."""
        if self.demo_mode:
            print(f"\n[DEMO SMS] To: {to_number}\n{message}\n")
            return {"sid": "DEMO_SID", "status": "demo_sent", "to": to_number}
        msg = self.client.messages.create(body=message, from_=self.from_number, to=to_number)
        return {"sid": msg.sid, "status": msg.status, "to": to_number}

    def send_whatsapp(self, to_number: str, message: str) -> dict:
        """Send WhatsApp message via Twilio sandbox."""
        if self.demo_mode:
            print(f"\n[DEMO WHATSAPP] To: whatsapp:{to_number}\n{message}\n")
            return {"sid": "DEMO_SID", "status": "demo_sent", "to": to_number}
        msg = self.client.messages.create(
            body=message,
            from_=self.whatsapp_from,
            to=f"whatsapp:{to_number}"
        )
        return {"sid": msg.sid, "status": msg.status, "to": to_number}

    def send_advisory(self, phone: str, advisory_text: str, whatsapp: bool = True) -> dict:
        """Send via WhatsApp if enabled, fallback to SMS."""
        if whatsapp:
            return self.send_whatsapp(phone, advisory_text)
        return self.send_sms(phone, advisory_text)
