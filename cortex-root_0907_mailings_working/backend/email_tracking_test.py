#!/usr/bin/env python3
"""
Test script for email tracking functionality
"""
import requests
import json
import time

BASE_URL = "http://localhost:8000"

def test_email_tracking():
    """Test the complete email tracking flow"""
    
    print("🧪 Testing Email Tracking System...")
    
    # 1. Test bounce webhook
    print("\n1. Testing bounce webhook...")
    bounce_data = {
        "email": "test@example.com",
        "reason": "User unknown",
        "bounce_type": "hard"
    }
    
    try:
        response = requests.post(
            f"{BASE_URL}/api/email_marketing/webhook/bounce",
            json=bounce_data,
            headers={"Content-Type": "application/json"}
        )
        print(f"   Bounce webhook response: {response.status_code}")
        if response.status_code == 200:
            print("   ✅ Bounce webhook working")
        else:
            print(f"   ❌ Bounce webhook failed: {response.text}")
    except Exception as e:
        print(f"   ❌ Bounce webhook error: {e}")
    
    # 2. Test reply webhook
    print("\n2. Testing reply webhook...")
    reply_data = {
        "from": "test@example.com",
        "subject": "Re: Test Email",
        "content": "This is a reply to your email"
    }
    
    try:
        response = requests.post(
            f"{BASE_URL}/api/email_marketing/webhook/reply",
            json=reply_data,
            headers={"Content-Type": "application/json"}
        )
        print(f"   Reply webhook response: {response.status_code}")
        if response.status_code == 200:
            print("   ✅ Reply webhook working")
        else:
            print(f"   ❌ Reply webhook failed: {response.text}")
    except Exception as e:
        print(f"   ❌ Reply webhook error: {e}")
    
    # 3. Test analytics endpoint
    print("\n3. Testing analytics endpoint...")
    try:
        response = requests.get(
            f"{BASE_URL}/api/email_marketing/tracking/analytics",
            headers={"Content-Type": "application/json"}
        )
        print(f"   Analytics response: {response.status_code}")
        if response.status_code == 200:
            data = response.json()
            print(f"   ✅ Analytics working - Found {len(data)} campaigns")
            if data:
                campaign = data[0]
                print(f"   📊 Sample campaign metrics:")
                print(f"      - Total sent: {campaign.get('total_sent', 0)}")
                print(f"      - Total opens: {campaign.get('total_opens', 0)}")
                print(f"      - Total clicks: {campaign.get('total_clicks', 0)}")
                print(f"      - Total bounces: {campaign.get('total_bounces', 0)}")
                print(f"      - Total replies: {campaign.get('total_replies', 0)}")
        else:
            print(f"   ❌ Analytics failed: {response.text}")
    except Exception as e:
        print(f"   ❌ Analytics error: {e}")
    
    # 4. Test tracking pixel endpoint
    print("\n4. Testing tracking pixel endpoint...")
    try:
        response = requests.get(
            f"{BASE_URL}/api/email_marketing/tracking/open/test-tracking-id",
            headers={"Content-Type": "application/json"}
        )
        print(f"   Tracking pixel response: {response.status_code}")
        if response.status_code == 200:
            print("   ✅ Tracking pixel working")
        else:
            print(f"   ❌ Tracking pixel failed: {response.text}")
    except Exception as e:
        print(f"   ❌ Tracking pixel error: {e}")
    
    print("\n🎉 Email tracking test completed!")

if __name__ == "__main__":
    test_email_tracking() 