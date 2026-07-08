"""
Foresight — Semantic Embeddings
================================
Phase 2C: Embeddings using sentence-transformers and FAISS index lookup, with pgvector reference.
"""

import logging
from typing import Any

import numpy as np

from app.db.database import async_session_factory

logger = logging.getLogger("foresight.embeddings")

try:
    from sentence_transformers import SentenceTransformer

    HAS_ST = True
except ImportError:
    HAS_ST = False
    logger.warning(
        "sentence-transformers not installed. Embedding generation will use hash-based fallback."
    )

try:
    import faiss

    HAS_FAISS = True
except ImportError:
    HAS_FAISS = False
    logger.warning("faiss-cpu not installed. FAISSIndexService will use a manual fallback search.")


class EmbeddingService:
    def __init__(self):
        self.model = None
        if HAS_ST:
            try:
                # Load MiniLM model (384 dimensions)
                self.model = SentenceTransformer("all-MiniLM-L6-v2")
                logger.info("SentenceTransformer model 'all-MiniLM-L6-v2' loaded successfully.")
            except Exception as e:
                logger.error(f"Failed to load SentenceTransformer model: {e}")
                self.model = None

    def generate_embedding(self, text: str) -> list[float]:
        """
        Generate embedding for the given text.
        Uses sentence-transformers if available, otherwise falls back to deterministic hash-based embedding.
        """
        if self.model is not None:
            try:
                embedding = self.model.encode(text, convert_to_tensor=False)
                if hasattr(embedding, "tolist"):
                    return embedding.tolist()
                return [float(x) for x in embedding]
            except Exception as e:
                logger.warning(
                    f"Error during SentenceTransformer encoding: {e}. Falling back to hash-based embedding."
                )

        # Fallback hash-based embeddings (deterministic, size 384)
        import hashlib

        hash_vals = []
        for i in range(384):
            h = hashlib.sha256(f"{text}_{i}".encode()).hexdigest()
            val = (int(h[:8], 16) / 4294967295.0) * 2.0 - 1.0  # normalize to [-1.0, 1.0]
            hash_vals.append(val)
        return hash_vals

    def embed_signal(self, text: str) -> list[float]:
        """Generate embedding for signal (backward compatibility)."""
        return self.generate_embedding(text)

    def find_similar_signals(self, embedding: Any, top_k: int = 10) -> list[dict]:
        """
        Find similar signals using FAISS index lookup.
        Supports both string queries and raw embedding vectors.
        """
        if isinstance(embedding, str):
            query_emb = self.generate_embedding(embedding)
        else:
            query_emb = embedding

        results = faiss_index_service.search(query_emb, top_k)

        similar_signals = []
        for idx, dist in results:
            if idx < len(faiss_index_service.signals):
                sig = faiss_index_service.signals[idx]
                if sig is not None:
                    sig_copy = dict(sig)
                    sig_copy["distance"] = dist
                    similar_signals.append(sig_copy)

        return similar_signals


class FAISSIndexService:
    def __init__(self):
        self.index = None
        self.signals = []
        self.embeddings = []

    def build_index(self, embeddings: list[list[float]], signals: list[dict] = None):
        """Builds FAISS flat index (IndexFlatL2)."""
        self.embeddings = embeddings
        if signals is not None:
            self.signals = signals
        else:
            self.signals = [None] * len(embeddings)

        if not embeddings:
            self.index = None
            return

        if HAS_FAISS:
            try:
                emb_arr = np.array(embeddings, dtype=np.float32)
                dimension = emb_arr.shape[1]
                self.index = faiss.IndexFlatL2(dimension)
                self.index.add(emb_arr)
                logger.info(f"FAISS Index FlatL2 built successfully with {len(embeddings)} items.")
            except Exception as e:
                logger.error(f"Error building FAISS index: {e}. Falling back to manual search.")
                self.index = None
        else:
            self.index = None

    def search(self, query_embedding: list[float], top_k: int = 10) -> list[tuple[int, float]]:
        """Search the FAISS index or use fallback manual L2 distance."""
        if not self.embeddings:
            return []

        if HAS_FAISS and self.index is not None:
            try:
                q_arr = np.array([query_embedding], dtype=np.float32)
                distances, indices = self.index.search(q_arr, top_k)
                results = []
                for idx, dist in zip(indices[0], distances[0], strict=False):
                    if idx != -1:
                        results.append((int(idx), float(dist)))
                return results
            except Exception as e:
                logger.error(f"FAISS search failed: {e}. Falling back to manual search.")

        # Fallback manual L2 distance search
        import math

        results = []
        for idx, emb in enumerate(self.embeddings):
            dist = math.sqrt(sum((x - y) ** 2 for x, y in zip(query_embedding, emb, strict=False)))
            results.append((idx, dist))
        results.sort(key=lambda x: x[1])
        return results[:top_k]

    def add_signal(self, signal_dict: dict, embedding: list[float]) -> None:
        """Adds a single signal and its embedding to the FAISS index dynamically."""
        self.embeddings.append(embedding)
        self.signals.append(signal_dict)
        if HAS_FAISS and self.index is not None:
            try:
                emb_arr = np.array([embedding], dtype=np.float32)
                self.index.add(emb_arr)
                logger.debug(f"Added embedding to FAISS index. Total: {self.index.ntotal}")
            except Exception as e:
                logger.error(f"Error adding to FAISS index: {e}. Re-building index.")
                self.build_index(self.embeddings, self.signals)
        else:
            # Rebuild fallback/manual structures implicitly
            pass

    async def warmup(self):
        """Loads existing signals from database and builds FAISS index at startup."""
        logger.info("Initializing startup warmup for FAISSIndexService...")
        from sqlalchemy.future import select

        from app.models.database import Signal

        try:
            async with async_session_factory() as session:
                result = await session.execute(
                    select(Signal).order_by(Signal.created_at.desc()).limit(100)
                )
                signals = result.scalars().all()

            embeddings = []
            signal_dicts = []
            for s in signals:
                emb = embedding_service.generate_embedding(s.text)
                embeddings.append(emb)
                signal_dicts.append(
                    {
                        "id": str(s.id),
                        "text": s.text,
                        "platform": (
                            s.platform.value if hasattr(s.platform, "value") else str(s.platform)
                        ),
                        "author": s.author,
                        "created_at": s.created_at.isoformat() if s.created_at else None,
                    }
                )

            if embeddings:
                self.build_index(embeddings, signal_dicts)
                logger.info(f"FAISS Index warmup complete. Indexed {len(embeddings)} signals.")
            else:
                logger.info("No signals found in the database. FAISS index initialized as empty.")
        except Exception as e:
            logger.error(f"Failed to run FAISS warmup: {e}. Warmup aborted gracefully.")


# Singleton instances
embedding_service = EmbeddingService()
faiss_index_service = FAISSIndexService()
