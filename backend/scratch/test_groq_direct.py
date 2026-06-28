import os
import requests
import dotenv

dotenv.load_dotenv(dotenv_path=os.path.abspath(os.path.join(os.path.dirname(__file__), "../../.env")))

api_key = os.getenv("GROQ_API_KEY")
model = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")

print("API Key:", api_key[:10] + "..." if api_key else "None")
print("Model:", model)

headers = {
    "Authorization": f"Bearer {api_key}",
    "Content-Type": "application/json"
}

payload = {
    "model": model,
    "messages": [
        {"role": "user", "content": "Hello! Say hello back."}
    ],
    "max_tokens": 10
}

try:
    resp = requests.post("https://api.groq.com/openai/v1/chat/completions", headers=headers, json=payload)
    print("Status Code:", resp.status_code)
    print("Response JSON:", resp.json())
except Exception as e:
    print("Error:", e)
