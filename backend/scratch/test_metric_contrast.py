import os
import sys

# Add backend directory to path
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.services.mirofish_integration import MiroFishSimulator

class TestSimulator(MiroFishSimulator):
    def test_metrics_calculation(self, res_data, payload):
        """Expose calculation helper directly for testing."""
        # 4. Calculate metrics from simulation actions using actual simulation signal
        twitter_actions = res_data.get("twitter_actions", [])
        reddit_actions = res_data.get("reddit_actions", [])
        all_actions = [a for a in twitter_actions + reddit_actions if a.get("action_type")]
        total_actions = len(all_actions)
        
        # 4.1. Participant Diversity (D)
        active_agents = {a.get("agent_name") for a in all_actions if a.get("agent_name")}
        total_agents_configured = len(payload.get("agent_configs", [1]))
        diversity = len(active_agents) / max(total_agents_configured, 1)
        
        # 4.2. Interactive Engagement (E)
        comments = [a for a in all_actions if a.get("action_type") == "CREATE_COMMENT"]
        engagement = len(comments) / max(total_actions, 1)
        
        # 4.3. Round-over-round Trajectory & Acceleration (A)
        rounds_seen = {a.get("round") for a in all_actions if a.get("round") is not None}
        max_round = max(rounds_seen) if rounds_seen else 0
        mid_round = max_round // 2
        
        early_actions = [a for a in all_actions if a.get("round", 0) <= mid_round]
        late_actions = [a for a in all_actions if a.get("round", 0) > mid_round]
        
        c_early = len(early_actions)
        c_late = len(late_actions)
        
        acceleration = (c_late + 1) / (c_early + c_late + 2)
        trajectory = c_late / (c_early + 1)
        
        # 4.4. Content Sentiment (S)
        sentiment_score = 1.0  # Neutral default
        try:
            from app.services.nlp_processor import SignalProcessor
            processor = SignalProcessor()
            post_texts = [a["action_args"]["content"] for a in all_actions if a.get("action_args", {}).get("content")]
            if post_texts:
                sentiments = [processor._classify_sentiment(t) for t in post_texts]
                positives = sentiments.count("positive")
                negatives = sentiments.count("negative")
                sentiment_score = 1.0 + (positives * 0.15) - (negatives * 0.1)
        except Exception:
            pass
            
        # 4.5. Derive Virality Coefficient (V)
        virality_coeff = 0.05 + (engagement * 0.4) + (diversity * 0.3) + (acceleration * 0.2)
        virality_coeff = min(max(virality_coeff * sentiment_score, 0.05), 0.98)
        
        # 4.6. Derive Decay Probability (P_decay)
        decay_prob = 0.95 - (trajectory * 0.4) - (diversity * 0.2)
        decay_prob = min(max(decay_prob, 0.05), 0.95)
        
        # 4.7. Derive Mainstream ETA (ETA_mainstream)
        mainstream_eta = 96.0 - (acceleration * 48.0) - (engagement * 24.0)
        mainstream_eta = min(max(mainstream_eta, 12.0), 96.0)
        
        return {
            "virality_coefficient": float(virality_coeff),
            "decay_probability": float(decay_prob),
            "mainstream_eta_hours": float(mainstream_eta)
        }

if __name__ == "__main__":
    tester = TestSimulator()
    
    # Base payload configured with 2 agents
    payload = {
        "agent_configs": [
            {"agent_id": 0, "entity_name": "Agent A"},
            {"agent_id": 1, "entity_name": "Agent B"}
        ]
    }
    
    # CASE 1: Interactive Engagement Case (1 post by Agent A, 1 comment by Agent B in late round)
    case_interactive = {
        "twitter_actions": [
            {
                "round": 0,
                "agent_name": "Agent A",
                "action_type": "CREATE_POST",
                "action_args": {"content": "Decentralized finance is bullish today!"}
            },
            {
                "round": 1,
                "agent_name": "Agent B",
                "action_type": "CREATE_COMMENT",
                "action_args": {"content": "Agree, extremely positive exploit prevention!"}
            }
        ]
    }
    
    # CASE 2: Independent Posting Case (2 independent posts by Agent A in early round, no comments, no Agent B)
    case_independent = {
        "twitter_actions": [
            {
                "round": 0,
                "agent_name": "Agent A",
                "action_type": "CREATE_POST",
                "action_args": {"content": "Decentralized finance is bullish today!"}
            },
            {
                "round": 0,
                "agent_name": "Agent A",
                "action_type": "CREATE_POST",
                "action_args": {"content": "Decentralized finance is positive today!"}
            }
        ]
    }
    
    res_interactive = tester.test_metrics_calculation(case_interactive, payload)
    res_independent = tester.test_metrics_calculation(case_independent, payload)
    
    print("=" * 80)
    print("CONTRAST METRICS CASE TEST (Identical post count = 2)")
    print("=" * 80)
    print("CASE 1: Interactive (Agent A posts, Agent B comments in late round)")
    print(f"  Virality Coefficient: {res_interactive['virality_coefficient']:.4f}")
    print(f"  Decay Probability   : {res_interactive['decay_probability']:.4f}")
    print(f"  Mainstream ETA (hrs): {res_interactive['mainstream_eta_hours']:.1f}")
    print("-" * 80)
    print("CASE 2: Independent (Agent A posts twice in early round, no reactions)")
    print(f"  Virality Coefficient: {res_independent['virality_coefficient']:.4f}")
    print(f"  Decay Probability   : {res_independent['decay_probability']:.4f}")
    print(f"  Mainstream ETA (hrs): {res_independent['mainstream_eta_hours']:.1f}")
    print("=" * 80)
    
    assert res_interactive['virality_coefficient'] != res_independent['virality_coefficient'], "Failed: Virality is identical!"
    assert res_interactive['decay_probability'] != res_independent['decay_probability'], "Failed: Decay is identical!"
    print("SUCCESS: The formula clearly distinguishes interactive engagement from volume-based posting!")
