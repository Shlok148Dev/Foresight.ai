import os
import json
import csv

# Create test simulation directory
sim_dir = "mirofish_temp/sim_test"
os.makedirs(sim_dir, exist_ok=True)

# 1. Save twitter_profiles.csv (with correct columns for OASIS Twitter agent generator)
twitter_profiles_path = os.path.join(sim_dir, "twitter_profiles.csv")
with open(twitter_profiles_path, "w", newline="", encoding="utf-8") as f:
    writer = csv.writer(f)
    writer.writerow(["user_id", "name", "username", "user_char", "description"])
    writer.writerow(["0", "Tech Guru", "tech_guru", "James is an enthusiastic participant in social discussions.", "Loving technology and AI"])

# 2. Save reddit_profiles.json
reddit_profiles_path = os.path.join(sim_dir, "reddit_profiles.json")
reddit_profiles = [
    {
        "user_id": 0,
        "username": "tech_guru",
        "name": "James Miller",
        "bio": "Passionate about hospitality & tourism.",
        "persona": "James is an enthusiastic participant in social discussions.",
        "karma": 1500,
        "created_at": "2026-06-24",
        "age": 25,
        "gender": "male",
        "mbti": "INTJ",
        "country": "UK",
        "profession": "Student",
        "interested_topics": ["Technology", "Education"]
    }
]
with open(reddit_profiles_path, "w", encoding="utf-8") as f:
    json.dump(reddit_profiles, f, indent=2)

# 3. Save simulation_config.json
config = {
    "simulation_id": "sim_test_123",
    "project_id": "proj_123",
    "graph_id": "graph_123",
    "simulation_requirement": "Test how AI trends propagate among tech enthusiasts.",
    "time_config": {
        "total_simulation_hours": 1,
        "minutes_per_round": 30,
        "agents_per_hour_min": 10,
        "agents_per_hour_max": 20,
        "off_peak_activity_multiplier": 1.0
    },
    "agent_configs": [
        {
            "agent_id": 0,
            "entity_name": "Tech Guru",
            "influence_weight": 0.8,
            "activity_level": 1.0,
            "adoption_rate": 0.5,
            "active_hours": list(range(0, 24))  # Ensure active at midnight (hour 0)
        }
    ],
    "event_config": {
        "event_id": "event_123",
        "event_text": "Foresight AI launches new prediction engine.",
        "time_released_hours": 0
    },
    "twitter_config": {
        "platform": "twitter",
        "max_posts": 10
    },
    "reddit_config": {
        "platform": "reddit",
        "max_posts": 10
    },
    "llm_model": "llama-3.3-70b-versatile",
    "llm_base_url": "https://api.groq.com/openai/v1"
}
config_path = os.path.join(sim_dir, "simulation_config.json")
with open(config_path, "w", encoding="utf-8") as f:
    json.dump(config, f, indent=2)

print("Created test configuration in mirofish_temp/sim_test")
