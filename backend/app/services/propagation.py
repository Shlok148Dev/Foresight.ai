import logging
import math
import time
from typing import Any
from uuid import UUID

import networkx as nx
import numpy as np
import ray
from sqlalchemy import select

logger = logging.getLogger("foresight.propagation")

GNN_AVAILABLE = True
try:
    import torch
    import torch.nn.functional as F
    from torch_geometric.nn import SAGEConv
except (ImportError, OSError) as e:
    logger.warning(f"PyTorch Geometric is not available. Using PageRank fallback for propagation GNN. Details: {e}")
    GNN_AVAILABLE = False
from app.db.database import async_session_factory
from app.models.database import Propagation, Signal
from app.monitoring.prometheus_metrics import ray_task_execution_seconds, ray_task_fallback_total
from app.services.ray_config import init_ray


def get_community_id(sig: Any) -> tuple[str, str]:
    """Helper to extract community ID and platform name from signal metadata."""
    platform = sig.platform.value if hasattr(sig.platform, "value") else str(sig.platform)
    meta = sig.metadata_ or {}

    if platform == "reddit":
        sub = meta.get("subreddit")
        if sub:
            return f"r/{sub}", "reddit"
        return "Reddit-General", "reddit"
    elif platform == "discord":
        guild = meta.get("guild_id")
        if guild:
            return f"Discord-{guild}", "discord"
        return "Discord-General", "discord"
    elif platform == "hackernews":
        return "HackerNews", "hackernews"
    elif platform == "twitter":
        return "Twitter", "twitter"
    elif platform == "youtube":
        return "YouTube", "youtube"
    else:
        return platform.capitalize(), platform


def build_propagation_graph(signals: list[Any]) -> dict[str, Any]:
    """
    Groups signals by community/platform and builds a directed propagation graph
    where edges follow chronological ordering.
    """
    if not signals:
        return {"nodes": [], "edges": []}

    # Group signals by community
    community_signals = {}
    for sig in signals:
        if not sig.created_at:
            continue
        comm_id, platform = get_community_id(sig)
        if comm_id not in community_signals:
            community_signals[comm_id] = {"id": comm_id, "platform": platform, "signals": []}
        community_signals[comm_id]["signals"].append(sig)

    # Construct nodes list with features
    nodes = []
    # Find overall earliest timestamp
    all_times = [sig.created_at for sig in signals if sig.created_at]
    if not all_times:
        return {"nodes": [], "edges": []}
    earliest_time = min(all_times)

    for comm_id, data in community_signals.items():
        sigs = data["signals"]
        times = [s.created_at for s in sigs if s.created_at]
        first_seen = min(times)
        delay_hours = (first_seen - earliest_time).total_seconds() / 3600.0

        nodes.append(
            {
                "id": comm_id,
                "platform": data["platform"],
                "volume": len(sigs),
                "first_seen_hours": round(delay_hours, 2),
                "first_seen_at": first_seen.isoformat(),
            }
        )

    # Sort nodes chronologically
    nodes = sorted(nodes, key=lambda n: n["first_seen_hours"])

    # Construct directed edges based on time ordering
    edges = []
    # If there is only one node, no edges can be constructed
    for i in range(len(nodes)):
        for j in range(i + 1, len(nodes)):
            source = nodes[i]
            target = nodes[j]

            # Simple semantic similarity proxy * time decay
            time_delay = target["first_seen_hours"] - source["first_seen_hours"]
            decay = math.exp(-time_delay / 24.0)  # half-life of 24h

            # Semantic similarity placeholder (since we don't calculate raw embeddings here)
            similarity = 0.8
            weight = round(similarity * decay, 3)

            edges.append({"source": source["id"], "target": target["id"], "weight": weight})

    return {"nodes": nodes, "edges": edges}


# GraphSAGE Model Definition in PyTorch Geometric
if GNN_AVAILABLE:
    class GraphSAGEModel(torch.nn.Module):
        def __init__(self, in_channels: int, out_channels: int):
            super().__init__()
            # Mean aggregation GraphSAGE convolutions
            self.conv1 = SAGEConv(in_channels, 8, aggr="mean")
            self.conv2 = SAGEConv(8, out_channels, aggr="mean")

        def forward(self, x, edge_index):
            x = self.conv1(x, edge_index)
            x = F.relu(x)
            x = self.conv2(x, edge_index)
            return torch.sigmoid(x)  # Map to [0, 1] as influence score
else:
    GraphSAGEModel = None


def analyze_influence_and_critical_path(graph_data: dict[str, Any]) -> dict[str, Any]:
    """
    Computes node influence scores using GraphSAGE and identifies the critical propagation path
    using Dijkstra's shortest path with inverse-influence edge weights.
    """
    nodes = graph_data.get("nodes", [])
    edges = graph_data.get("edges", [])

    if not nodes:
        return graph_data

    if GNN_AVAILABLE:
        # Map node IDs to indices
        node_id_to_idx = {node["id"]: idx for idx, node in enumerate(nodes)}

        # Build PyG Data object
        # Node features: [volume, first_seen_hours]
        x_data = []
        for node in nodes:
            x_data.append([float(node["volume"]), float(node["first_seen_hours"])])
        x = torch.tensor(x_data, dtype=torch.float)

        # Normalize node features to range [0, 1] to prevent sigmoid saturation in forward pass
        x_norm = x.clone()
        max_vol = x_norm[:, 0].max()
        max_time = x_norm[:, 1].max()

        x_norm[:, 0] = x_norm[:, 0] / (max_vol + 1e-5)
        if max_time > 0:
            x_norm[:, 1] = x_norm[:, 1] / (max_time + 1e-5)

        # Edge index
        edge_index_data = []
        for edge in edges:
            s_idx = node_id_to_idx[edge["source"]]
            t_idx = node_id_to_idx[edge["target"]]
            edge_index_data.append([s_idx, t_idx])

        if edge_index_data:
            edge_index = torch.tensor(edge_index_data, dtype=torch.long).t().contiguous()
        else:
            edge_index = torch.empty((2, 0), dtype=torch.long)

        # Fit GraphSAGE (self-supervised optimization loop to predict normalized volume from neighborhood)
        model = GraphSAGEModel(in_channels=2, out_channels=1)

        # Target is normalized node volume
        target = x[:, 0:1] / (max_vol + 1e-5)
        optimizer = torch.optim.Adam(model.parameters(), lr=0.02)

        model.train()
        for _ in range(25):
            optimizer.zero_grad()
            out = model(x_norm, edge_index)
            loss = F.mse_loss(out, target)
            loss.backward()
            optimizer.step()

        model.eval()
        with torch.no_grad():
            influence_t = model(x_norm, edge_index)
            influence_scores = influence_t.flatten().tolist()

        # Assign influence scores to nodes
        for idx, node in enumerate(nodes):
            node["influence"] = round(float(influence_scores[idx]), 3)

        graph_data["algorithm"] = "graphsage"
    else:
        # Fallback to classical PageRank
        G_fallback = nx.DiGraph()
        for node in nodes:
            G_fallback.add_node(node["id"])
        for edge in edges:
            G_fallback.add_edge(edge["source"], edge["target"], weight=edge["weight"])

        if edges:
            try:
                pagerank_scores = nx.pagerank(G_fallback, alpha=0.85, weight="weight")
            except Exception as e:
                logger.warning(f"PageRank computation failed: {e}. Falling back to uniform.")
                pagerank_scores = {n["id"]: 1.0 for n in nodes}
        else:
            pagerank_scores = {n["id"]: 1.0 for n in nodes}

        max_pr = max(pagerank_scores.values()) if pagerank_scores else 1.0
        if max_pr == 0:
            max_pr = 1.0
        for node in nodes:
            pr_val = pagerank_scores.get(node["id"], 0.0)
            # Normalize to [0.1, 1.0] range
            node["influence"] = round(0.1 + 0.9 * (pr_val / max_pr), 3)

        graph_data["algorithm"] = "pagerank-fallback"

    # If we have edges, compute critical path using Dijkstra
    if edges:
        # Build NetworkX graph for Dijkstra
        G = nx.DiGraph()
        for node in nodes:
            G.add_node(node["id"], influence=node["influence"])

        # Cost = 1.0 / (target_node_influence + 1e-5)
        for edge in edges:
            target_node = next(n for n in nodes if n["id"] == edge["target"])
            # Invert influence so higher influence has lower cost
            cost = 1.0 / (target_node["influence"] + 1e-5)
            G.add_edge(edge["source"], edge["target"], weight=cost, source_edge=edge)

        # Critical path source: earliest node (first in list)
        origin = nodes[0]["id"]

        # Critical path target: highest volume node.
        # Tie-break rule: if multiple nodes have the highest volume, pick the one with the highest GraphSAGE influence.
        # If the origin is the highest volume node, target the node with the highest influence excluding the origin.
        max_volume = max(n["volume"] for n in nodes)
        tied_nodes = [n for n in nodes if n["volume"] == max_volume]

        if len(tied_nodes) > 1:
            # Sort tied nodes by influence descending
            tied_nodes_sorted = sorted(tied_nodes, key=lambda n: n["influence"], reverse=True)
            candidates = [n for n in tied_nodes_sorted if n["id"] != origin]
            dest_node = candidates[0]["id"] if candidates else tied_nodes_sorted[0]["id"]
        else:
            max_vol_node = tied_nodes[0]["id"]
            if origin == max_vol_node:
                # Origin is the single highest volume node; select highest influence node excluding origin
                candidates = [
                    n
                    for n in sorted(nodes, key=lambda n: n["influence"], reverse=True)
                    if n["id"] != origin
                ]
                dest_node = candidates[0]["id"] if candidates else origin
            else:
                dest_node = max_vol_node

        try:
            if origin != dest_node and nx.has_path(G, origin, dest_node):
                path = nx.shortest_path(G, source=origin, target=dest_node, weight="weight")

                # Mark path edges as critical
                path_edges = set(zip(path[:-1], path[1:], strict=False))
                for edge in edges:
                    if (edge["source"], edge["target"]) in path_edges:
                        edge["is_critical"] = True
                    else:
                        edge["is_critical"] = False
            else:
                for edge in edges:
                    edge["is_critical"] = False
        except Exception as e:
            logger.warning(f"Dijkstra critical path calculation failed: {e}")
            for edge in edges:
                edge["is_critical"] = False

    return {"nodes": nodes, "edges": edges, "algorithm": graph_data.get("algorithm", "graphsage")}


async def save_propagation_graph(trend_id: str, graph_data: dict[str, Any], session) -> None:
    """Saves or updates the propagation record for a trend."""
    from sqlalchemy import delete

    trend_uuid = UUID(trend_id)

    # Clean old records
    await session.execute(delete(Propagation).where(Propagation.trend_id == trend_uuid))

    # Calculate virality proxy coefficient
    nodes = graph_data.get("nodes", [])
    edges = graph_data.get("edges", [])
    virality = 0.0
    if nodes:
        virality = float(np.mean([n.get("influence", 0.5) for n in nodes]) * len(nodes))

    p_rec = Propagation(
        trend_id=trend_uuid,
        agent_count=len(nodes) * 50,
        monte_carlo_runs=10,
        spread_path=graph_data,
        simulation_data=graph_data,
        virality_coefficient=round(virality, 2),
        decay_probability=0.15,
        mainstream_eta_hours=24.0,
        algorithm=graph_data.get("algorithm", "graphsage"),
    )
    session.add(p_rec)
    await session.commit()


async def run_propagation_pipeline(trend_id: str) -> dict[str, Any]:
    """Retrieves trend's signals, builds and scores propagation graph, and saves it."""
    async with async_session_factory() as session:
        trend_uuid = UUID(trend_id)

        # Fetch signals
        res = await session.execute(
            select(Signal).where(Signal.trend_id == trend_uuid).order_by(Signal.created_at.asc())
        )
        signals = res.scalars().all()

        if not signals:
            return {"nodes": [], "edges": []}

        # 1. Construction
        graph_data = build_propagation_graph(signals)

        # 2. GraphSAGE + Dijkstra
        ray_initialized = init_ray()
        if ray_initialized:
            logger.info(
                f"Propagation: Running GraphSAGE influence analysis on Ray cluster for trend {trend_id}"
            )
            start_time = time.time()
            try:
                ref = ray_analyze_influence_and_critical_path.remote(graph_data)
                ready_refs, remaining_refs = ray.wait([ref], timeout=15.0)
                if ready_refs:
                    graph_data = ray.get(ref)
                    ray_task_execution_seconds.labels(
                        model_name="graphsage", execution_type="ray"
                    ).observe(time.time() - start_time)
                else:
                    logger.warning(
                        "Propagation: GraphSAGE task timed out on Ray. Falling back to in-process execution."
                    )
                    ray_task_fallback_total.labels(model_name="graphsage").inc()
                    fb_start = time.time()
                    graph_data = analyze_influence_and_critical_path(graph_data)
                    ray_task_execution_seconds.labels(
                        model_name="graphsage", execution_type="in_process"
                    ).observe(time.time() - fb_start)
            except Exception as e:
                logger.warning(
                    f"Propagation: GraphSAGE on Ray failed: {e}. Falling back to in-process execution."
                )
                ray_task_fallback_total.labels(model_name="graphsage").inc()
                fb_start = time.time()
                graph_data = analyze_influence_and_critical_path(graph_data)
                ray_task_execution_seconds.labels(
                    model_name="graphsage", execution_type="in_process"
                ).observe(time.time() - fb_start)
        else:
            logger.info(
                f"Propagation: Ray not available. Running GraphSAGE in-process for trend {trend_id}"
            )
            start_time = time.time()
            graph_data = analyze_influence_and_critical_path(graph_data)
            ray_task_execution_seconds.labels(
                model_name="graphsage", execution_type="in_process"
            ).observe(time.time() - start_time)

        # 3. Save
        await save_propagation_graph(trend_id, graph_data, session)

        return graph_data


# ── Ray Remote Task Definitions ───────────────────────────────────


@ray.remote
def ray_analyze_influence_and_critical_path(graph_data: dict[str, Any]) -> dict[str, Any]:
    """Ray remote task to execute GraphSAGE and Dijkstra path analysis."""
    return analyze_influence_and_critical_path(graph_data)
