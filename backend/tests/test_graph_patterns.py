import networkx as nx
from app.graph.patterns import GraphPatternDetector

def test_circular_transaction_detection():
    G = nx.MultiDiGraph()
    # Add circular loop: ACC-A -> ACC-B -> ACC-C -> ACC-A
    G.add_node("ACC-A", customer_name="Alice", risk_score=40.0)
    G.add_node("ACC-B", customer_name="Bob", risk_score=40.0)
    G.add_node("ACC-C", customer_name="Charlie", risk_score=40.0)

    G.add_edge("ACC-A", "ACC-B", key="tx1", amount=50000.0, transaction_id="TX-1")
    G.add_edge("ACC-B", "ACC-C", key="tx2", amount=49500.0, transaction_id="TX-2")
    G.add_edge("ACC-C", "ACC-A", key="tx3", amount=49000.0, transaction_id="TX-3")

    cycles = GraphPatternDetector.detect_circular_transactions(G)
    assert len(cycles) >= 1
    assert cycles[0]["hop_count"] == 3
    assert cycles[0]["pattern_type"] == "Circular Transaction Loop"

def test_fan_in_detection():
    G = nx.MultiDiGraph()
    target = "ACC-COLLECTOR"
    G.add_node(target, customer_name="Collector Hub")

    for i in range(4):
        src = f"ACC-SRC-{i}"
        G.add_node(src, customer_name=f"Source {i}")
        G.add_edge(src, target, key=f"tx-{i}", amount=10000.0)

    fan_in = GraphPatternDetector.detect_fan_in(G, threshold_in_degree=3)
    assert len(fan_in) >= 1
    assert fan_in[0]["target_node"] == target
    assert fan_in[0]["in_degree"] == 4

def test_fan_out_detection():
    G = nx.MultiDiGraph()
    source = "ACC-DISPERSER"
    G.add_node(source, customer_name="Disperser Hub")

    for i in range(4):
        tgt = f"ACC-DEST-{i}"
        G.add_node(tgt, customer_name=f"Target {i}")
        G.add_edge(source, tgt, key=f"tx-{i}", amount=8000.0)

    fan_out = GraphPatternDetector.detect_fan_out(G, threshold_out_degree=3)
    assert len(fan_out) >= 1
    assert fan_out[0]["source_node"] == source
    assert fan_out[0]["out_degree"] == 4
