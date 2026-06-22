from app.services.propagation import analyze_influence_and_critical_path


def test_analyze_influence_and_critical_path():
    # Construct a synthetic graph data
    graph_data = {
        "nodes": [
            {
                "id": "r/machinelearning",
                "platform": "reddit",
                "volume": 10,
                "first_seen_hours": 0.0,
            },
            {"id": "HackerNews", "platform": "hackernews", "volume": 25, "first_seen_hours": 6.0},
            {"id": "Discord-123456", "platform": "discord", "volume": 5, "first_seen_hours": 12.0},
        ],
        "edges": [
            {"source": "r/machinelearning", "target": "HackerNews", "weight": 0.8},
            {"source": "HackerNews", "target": "Discord-123456", "weight": 0.4},
            {"source": "r/machinelearning", "target": "Discord-123456", "weight": 0.2},
        ],
    }

    res = analyze_influence_and_critical_path(graph_data)

    assert "nodes" in res
    assert "edges" in res

    # Check influence scores are added to nodes
    for node in res["nodes"]:
        assert "influence" in node
        assert 0.0 <= node["influence"] <= 1.0

    # Check edge is_critical indicator is added
    edges = res["edges"]
    critical_edges = [e for e in edges if e.get("is_critical") is True]
    assert len(critical_edges) > 0

    # Check critical path output structure is also present
    for edge in critical_edges:
        assert "source" in edge
        assert "target" in edge
