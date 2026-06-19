import hashlib
import logging
from typing import Dict, Any, Optional
from collections import OrderedDict
from app.cache.redis_cache import get_redis

logger = logging.getLogger("foresight.deduplicator")

class Deduplicator:
    """
    Deduplication layer that sits in front of Kafka publishing.
    Performs fast URL and content-hash membership checks using Redis.
    Includes a bounded in-memory LRU cache fallback if Redis is unavailable.
    """
    
    def __init__(self, ttl_seconds: int = 86400, max_fallback_size: int = 10000) -> None:
        self.ttl_seconds = ttl_seconds
        # In-memory fallback structures
        self.max_fallback_size = max_fallback_size
        self.fallback_cache = OrderedDict()

    def _hash_string(self, text: str) -> str:
        return hashlib.sha256(text.strip().encode("utf-8")).hexdigest()

    async def is_duplicate(self, normalized_signal: Dict[str, Any]) -> bool:
        """
        Checks if a signal is a duplicate.
        Key space uses two checks:
        1. URL hash check (if URL exists)
        2. Cleaned text content hash check
        
        INTEGRATION POINT: Near-duplicate detection using vector embeddings
        and similarity search (e.g. pgvector or FAISS) is a Phase 3 enhancement
        and will hook in here once the real-time embedding pipeline is live.
        """
        url = normalized_signal.get("url")
        text = normalized_signal.get("text", "")
        
        # Calculate hashes
        text_hash = self._hash_string(text)
        url_hash = self._hash_string(url) if url else None
        
        redis = await get_redis()
        
        if redis is not None:
            try:
                # Prepare keys
                text_key = f"dedup:text:{text_hash}"
                url_key = f"dedup:url:{url_hash}" if url_hash else None
                
                # Check Redis
                pipeline = redis.pipeline()
                pipeline.get(text_key)
                if url_key:
                    pipeline.get(url_key)
                
                results = await pipeline.execute()
                
                is_text_dup = results[0] is not None
                is_url_dup = results[1] is not None if (url_key and len(results) > 1) else False
                
                if is_text_dup or is_url_dup:
                    return True
                
                # Register in Redis with TTL to keep keyspace bounded
                async with redis.pipeline(transaction=True) as pipe:
                    pipe.set(text_key, "1", ex=self.ttl_seconds)
                    if url_key:
                        pipe.set(url_key, "1", ex=self.ttl_seconds)
                    await pipe.execute()
                
                return False
            except Exception as e:
                logger.warning(f"Redis deduplicator failed ({e}), falling back to in-memory check.")
                # Fall through to in-memory fallback
                
        # In-memory fallback (Bounded LRU)
        is_dup = False
        if text_hash in self.fallback_cache:
            is_dup = True
        elif url_hash and url_hash in self.fallback_cache:
            is_dup = True
            
        if not is_dup:
            # Register in fallback cache
            self.fallback_cache[text_hash] = True
            if url_hash:
                self.fallback_cache[url_hash] = True
            
            # Evict oldest entries if we exceed capacity
            while len(self.fallback_cache) > self.max_fallback_size:
                self.fallback_cache.popitem(last=False)
                
        return is_dup

# Singleton deduplicator
deduplicator = Deduplicator()
