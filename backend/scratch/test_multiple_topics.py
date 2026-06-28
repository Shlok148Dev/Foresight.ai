import os
import sys
import dotenv

# Load .env variables
dotenv.load_dotenv(dotenv_path=os.path.abspath(os.path.join(os.path.dirname(__file__), "../../.env")))

# Add backend directory to path
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.services.mirofish_integration import mirofish_simulator

def test_topic(topic, keywords):
    print("=" * 70)
    print(f"Testing Topic: {topic}")
    print(f"Keywords: {keywords}")
    print("=" * 70)
    
    signal = {
        "id": "test_id",
        "text": topic,
        "keywords": keywords
    }
    
    result = mirofish_simulator.simulate_trend_spread(signal)
    
    twitter_actions = result.get("twitter_actions", [])
    reddit_actions = result.get("reddit_actions", [])
    
    posts = []
    for act in twitter_actions + reddit_actions:
        if act.get("action_type") in ["CREATE_POST", "CREATE_COMMENT"]:
            posts.append(act["action_args"]["content"])
            
    print(f"Success: {result.get('success')}")
    print(f"Virality: {result.get('virality_coefficient')}")
    print(f"Decay Prob: {result.get('decay_probability')}")
    print(f"Mainstream ETA (hrs): {result.get('mainstream_eta_hours')}")
    print(f"Generated Posts:")
    for i, post in enumerate(posts, 1):
        print(f"  {i}. {post}")
    print("\n")

if __name__ == "__main__":
    # Test Case 1: Finance
    test_topic(
        "DeFi Liquidity Pool Yield Farms Smart Contract Exploit",
        ["defi", "exploit", "finance"]
    )
    
    # Test Case 2: Gaming
    test_topic(
        "Grand Theft Auto 6 Reveal Trailer Release Date Leak",
        ["gta", "trailer", "gaming"]
    )
