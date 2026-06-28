"""
Foresight — MiroFish Integration
=================================
Phase 2F: Multi-agent trend simulation and virality prediction.
"""

import os
import logging
import requests
import time
from typing import Dict, List
from app.monitoring.prometheus_metrics import mirofish_queue_depth, mirofish_simulation_duration_seconds, mirofish_llm_calls_total

logger = logging.getLogger("mirofish_integration")


class MiroFishSimulator:
    def __init__(self):
        # Expose configured MiroFish URL or default to docker service or localhost
        in_docker = os.path.exists('/.dockerenv') or os.environ.get('AM_I_IN_A_DOCKER_CONTAINER')
        if in_docker:
            self.primary_url = os.environ.get("MIROFISH_URL", "http://mirofish:5001/api/simulation/run_standalone")
            self.fallback_url = "http://127.0.0.1:5001/api/simulation/run_standalone"
        else:
            self.primary_url = "http://127.0.0.1:5001/api/simulation/run_standalone"
            self.fallback_url = os.environ.get("MIROFISH_URL", "http://mirofish:5001/api/simulation/run_standalone")

    def simulate_trend_spread(self, signal: Dict, days: int = 21) -> Dict:
        """
        Simulate trend spread by running a real multi-agent simulation via MiroFish HTTP API.
        """
        keywords = signal.get("keywords", [])
        keywords_str = ", ".join(keywords) if keywords else "technology and innovation"
        text_content = signal.get("text", "")

        # 1. Synthesize dynamic, responsive agent profiles based on the trend's keywords
        agent_configs = [
            {
                "agent_id": 0,
                "entity_name": f"{keywords[0] if keywords else 'Tech'} Advocate",
                "username": f"advocate_{keywords[0].lower() if keywords else 'tech'}",
                "influence_weight": 0.9,
                "activity_level": 1.0,
                "adoption_rate": 0.8,
                "active_hours": list(range(24)),
                "persona": f"An early adopter who is extremely passionate about {keywords_str} and shares news constantly.",
                "bio": f"Discussing the future of {keywords_str}.",
                "age": 28,
                "gender": "male",
                "country": "US",
                "mbti": "ENTP",
                "interested_topics": keywords[:3] if keywords else ["Technology"]
            }
        ]

        # 2. Build simulation payload
        payload = {
            "simulation_id": f"sim_{signal.get('id', 'temp')}",
            "project_id": "foresight_proj",
            "graph_id": "foresight_graph",
            "simulation_requirement": f"Evaluate adoption, engagement and sentiment patterns of the trend: '{text_content}'",
            "time_config": {
                "total_simulation_hours": 1,
                "minutes_per_round": 30,
                "agents_per_hour_min": 10,
                "agents_per_hour_max": 20,
                "off_peak_activity_multiplier": 1.0
            },
            "agent_configs": agent_configs,
            "event_config": {
                "event_id": f"event_{signal.get('id', 'temp')}",
                "event_text": f"New trend breaking: {text_content}",
                "time_released_hours": 0
            },
            "twitter_config": {
                "platform": "twitter",
                "max_posts": 1
            },
            "reddit_config": {
                "platform": "reddit",
                "max_posts": 0
            }
        }

        # 3. Call the MiroFish standalone simulation HTTP service
        mirofish_queue_depth.inc()
        start_time = time.time()
        res_data = None
        try:
            logger.info(f"Invoking MiroFish standalone simulation: {self.primary_url}")
            response = requests.post(self.primary_url, json=payload, timeout=120)
            response.raise_for_status()
            res_data = response.json()
        except Exception as e:
            logger.warning(f"MiroFish connection to primary URL failed: {e}. Trying fallback...")
            try:
                response = requests.post(self.fallback_url, json=payload, timeout=120)
                response.raise_for_status()
                res_data = response.json()
            except Exception as fe:
                logger.error(f"MiroFish fallback connection failed: {fe}")
        finally:
            mirofish_queue_depth.dec()
            duration = time.time() - start_time
            mirofish_simulation_duration_seconds.observe(duration)

        if res_data is None:
            # Mock result format as robust fallback
            return {
                "success": False,
                "virality_coefficient": 0.15,
                "decay_probability": 0.8,
                "mainstream_eta_hours": 72.0,
                "timeline": [],
                "twitter_actions": [],
                "reddit_actions": []
            }

        # 4. Calculate metrics from simulation actions using actual simulation signal
        twitter_actions = res_data.get("twitter_actions", [])
        reddit_actions = res_data.get("reddit_actions", [])
        all_actions = [a for a in twitter_actions + reddit_actions if a.get("action_type")]
        total_actions = len(all_actions)
        
        # Record LLM API calls count
        mirofish_llm_calls_total.inc(max(total_actions, 1))
        
        # 4.1. Participant Diversity (D): Unique agents active vs total configured agents
        active_agents = {a.get("agent_name") for a in all_actions if a.get("agent_name")}
        total_agents_configured = len(payload.get("agent_configs", [1]))
        diversity = len(active_agents) / max(total_agents_configured, 1)
        
        # 4.2. Interactive Engagement (E): Comments/replies vs total posts
        comments = [a for a in all_actions if a.get("action_type") == "CREATE_COMMENT"]
        engagement = len(comments) / max(total_actions, 1)
        
        # 4.3. Round-over-round Trajectory & Acceleration (A): Early rounds vs late rounds
        rounds_seen = {a.get("round") for a in all_actions if a.get("round") is not None}
        max_round = max(rounds_seen) if rounds_seen else 0
        mid_round = max_round // 2
        
        early_actions = [a for a in all_actions if a.get("round", 0) <= mid_round]
        late_actions = [a for a in all_actions if a.get("round", 0) > mid_round]
        
        c_early = len(early_actions)
        c_late = len(late_actions)
        
        # Acceleration metric (A): ratio of late round actions to total rounds actions
        acceleration = (c_late + 1) / (c_early + c_late + 2)
        # Trajectory trajectory metric (T): ratio of late round to early round actions
        trajectory = c_late / (c_early + 1)
        
        # 4.4. Content Sentiment (S): Extract sentiment from generated agent posts
        sentiment_score = 1.0  # Neutral default
        try:
            from app.services.nlp_processor import SignalProcessor
            processor = SignalProcessor()
            post_texts = [a["action_args"]["content"] for a in all_actions if a.get("action_args", {}).get("content")]
            if post_texts:
                sentiments = [processor._classify_sentiment(t) for t in post_texts]
                positives = sentiments.count("positive")
                negatives = sentiments.count("negative")
                # Positive sentiment amplifies virality, negative dampens it
                sentiment_score = 1.0 + (positives * 0.15) - (negatives * 0.1)
        except Exception as sent_err:
            logger.warning(f"Failed to analyze sentiment for simulation actions: {sent_err}")
            
        # 4.5. Derive Virality Coefficient (V)
        # Grounded in Participant Diversity (30%), Interactive Engagement (40%), Acceleration (20%), and Sentiment (10%)
        virality_coeff = 0.05 + (engagement * 0.4) + (diversity * 0.3) + (acceleration * 0.2)
        virality_coeff = min(max(virality_coeff * sentiment_score, 0.05), 0.98)
        
        # 4.6. Derive Decay Probability (P_decay)
        # Trajectory (T) represents activity decay: if late activity is high, decay probability drops
        decay_prob = 0.95 - (trajectory * 0.4) - (diversity * 0.2)
        decay_prob = min(max(decay_prob, 0.05), 0.95)
        
        # 4.7. Derive Mainstream ETA (ETA_mainstream)
        # Extrapolates how fast simulated population's engagement is accelerating and engaging
        mainstream_eta = 96.0 - (acceleration * 48.0) - (engagement * 24.0)
        mainstream_eta = min(max(mainstream_eta, 12.0), 96.0)
        
        return {
            "success": True,
            "virality_coefficient": float(virality_coeff),
            "decay_probability": float(decay_prob),
            "mainstream_eta_hours": float(mainstream_eta),
            "timeline": res_data.get("timeline", []),
            "twitter_actions": twitter_actions,
            "reddit_actions": reddit_actions,
            "simulation_log": res_data.get("simulation_log", "")
        }


# Singleton instance
mirofish_simulator = MiroFishSimulator()
