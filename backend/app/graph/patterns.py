import networkx as nx
from typing import List, Dict, Any, Tuple

class GraphPatternDetector:
    """
    Analyzes NetworkX graphs to uncover illicit topology patterns.
    """

    @staticmethod
    def detect_circular_transactions(G: nx.MultiDiGraph, max_cycle_length: int = 5) -> List[Dict[str, Any]]:
        """
        Detects circular flows: A -> B -> C -> A.
        """
        simple_graph = nx.DiGraph(G) # condense multi-edges for cycle finding
        patterns = []

        try:
            cycles = list(nx.simple_cycles(simple_graph))
            for cycle in cycles:
                if 2 <= len(cycle) <= max_cycle_length:
                    # Calculate total value circulating in the cycle
                    cycle_nodes = list(cycle)
                    cycle_nodes.append(cycle[0]) # complete loop
                    
                    edges_in_cycle = []
                    total_amount = 0.0
                    
                    for i in range(len(cycle_nodes) - 1):
                        u = cycle_nodes[i]
                        v = cycle_nodes[i+1]
                        if G.has_edge(u, v):
                            # sum up amounts on this edge
                            edge_data_dict = G.get_edge_data(u, v)
                            for key, attr in edge_data_dict.items():
                                amt = attr.get("amount", 0.0)
                                total_amount += amt
                                edges_in_cycle.append({
                                    "from": u,
                                    "to": v,
                                    "amount": amt,
                                    "tx_id": attr.get("transaction_id")
                                })

                    patterns.append({
                        "pattern_type": "Circular Transaction Loop",
                        "severity": "Critical",
                        "nodes": cycle,
                        "cycle_path": " → ".join(cycle_nodes),
                        "hop_count": len(cycle),
                        "total_volume": round(total_amount, 2),
                        "description": f"Detected circular fund loop across {len(cycle)} entities: {' → '.join(cycle_nodes)}."
                    })
        except Exception as e:
            print(f"Error finding cycles: {e}")

        return patterns

    @staticmethod
    def detect_fan_in(G: nx.MultiDiGraph, threshold_in_degree: int = 3) -> List[Dict[str, Any]]:
        """
        Detects Fan-In (many accounts sending to a single aggregator account).
        """
        patterns = []
        for node in G.nodes():
            in_degree = G.in_degree(node)
            out_degree = G.out_degree(node)
            if in_degree >= threshold_in_degree:
                predecessors = list(G.predecessors(node))
                total_inflow = sum(
                    data.get("amount", 0.0)
                    for _, _, data in G.in_edges(node, data=True)
                )
                patterns.append({
                    "pattern_type": "Fan-In (Fund Aggregation)",
                    "severity": "High" if in_degree >= 5 else "Medium",
                    "target_node": node,
                    "in_degree": in_degree,
                    "out_degree": out_degree,
                    "source_nodes": predecessors,
                    "total_inflow": round(total_inflow, 2),
                    "description": f"Account {node} received funds from {in_degree} distinct source accounts totaling ${total_inflow:,.2f}."
                })
        return patterns

    @staticmethod
    def detect_fan_out(G: nx.MultiDiGraph, threshold_out_degree: int = 3) -> List[Dict[str, Any]]:
        """
        Detects Fan-Out (one central account dispersing funds to many destination accounts).
        """
        patterns = []
        for node in G.nodes():
            out_degree = G.out_degree(node)
            in_degree = G.in_degree(node)
            if out_degree >= threshold_out_degree:
                successors = list(G.successors(node))
                total_outflow = sum(
                    data.get("amount", 0.0)
                    for _, _, data in G.out_edges(node, data=True)
                )
                patterns.append({
                    "pattern_type": "Fan-Out (Fund Dispersion)",
                    "severity": "High" if out_degree >= 5 else "Medium",
                    "source_node": node,
                    "out_degree": out_degree,
                    "in_degree": in_degree,
                    "target_nodes": successors,
                    "total_outflow": round(total_outflow, 2),
                    "description": f"Account {node} dispersed funds across {out_degree} distinct destination accounts totaling ${total_outflow:,.2f}."
                })
        return patterns

    @staticmethod
    def detect_hub_and_shell_accounts(G: nx.MultiDiGraph) -> List[Dict[str, Any]]:
        """
        Calculates Betweenness and Degree Centrality to identify Shell/Hub intermediary conduits.
        """
        if len(G) < 3:
            return []

        simple_g = nx.DiGraph(G)
        try:
            betweenness = nx.betweenness_centrality(simple_g)
            degree_cent = nx.degree_centrality(simple_g)
        except Exception:
            return []

        hubs = []
        for node, b_score in betweenness.items():
            d_score = degree_cent.get(node, 0.0)
            # High intermediary score
            if b_score > 0.08 or (d_score > 0.1 and b_score > 0.03):
                node_data = G.nodes[node]
                hubs.append({
                    "pattern_type": "Shell / Intermediary Hub",
                    "severity": "High",
                    "node": node,
                    "customer_name": node_data.get("customer_name", "Unknown"),
                    "betweenness_centrality": round(b_score, 4),
                    "degree_centrality": round(d_score, 4),
                    "country": node_data.get("country", "UNK"),
                    "description": f"Account {node} shows high intermediary network centrality ({round(b_score, 3)}), characteristic of money laundering pass-through/shell conduits."
                })
        return hubs

    @staticmethod
    def detect_layering_chains(G: nx.MultiDiGraph, min_hops: int = 3) -> List[Dict[str, Any]]:
        """
        Detects deep linear layering paths: A -> B -> C -> D.
        """
        simple_g = nx.DiGraph(G)
        layering_chains = []

        try:
            for source in list(simple_g.nodes())[:15]:
                for target in list(simple_g.nodes())[:15]:
                    if source != target:
                        for path in nx.all_simple_paths(simple_g, source=source, target=target, cutoff=4):
                            if len(path) >= min_hops + 1:
                                layering_chains.append({
                                    "pattern_type": "Layering Chain",
                                    "severity": "High",
                                    "chain_path": " → ".join(path),
                                    "hop_count": len(path) - 1,
                                    "nodes": path,
                                    "description": f"Detected multi-hop layering transfer chain across {len(path)} accounts: {' → '.join(path)}."
                                })
                                if len(layering_chains) >= 10:
                                    break
        except Exception:
            pass

        return layering_chains

    @staticmethod
    def extract_graph_payload(G: nx.MultiDiGraph) -> Dict[str, Any]:
        """
        Serializes NetworkX graph to frontend-ready nodes and edges list.
        """
        nodes = []
        for n, data in G.nodes(data=True):
            nodes.append({
                "id": str(n),
                "label": str(data.get("customer_name") or n),
                "type": "Account",
                "account_number": str(n),
                "customer_name": data.get("customer_name", ""),
                "customer_id": data.get("customer_id", ""),
                "risk_score": float(data.get("risk_score", 10.0)),
                "risk_level": str(data.get("risk_level", "Low")),
                "country": str(data.get("country", "USA")),
                "balance": float(data.get("balance", 0.0)),
                "is_suspicious": bool(data.get("is_suspicious", False)),
                "details": {
                    "account_type": data.get("account_type", "Checking"),
                    "in_degree": G.in_degree(n),
                    "out_degree": G.out_degree(n)
                }
            })

        edges = []
        for u, v, key, data in G.edges(keys=True, data=True):
            edges.append({
                "id": f"{u}-{v}-{key}",
                "source": str(u),
                "target": str(v),
                "amount": float(data.get("amount", 0.0)),
                "currency": str(data.get("currency", "USD")),
                "transaction_id": str(data.get("transaction_id", key)),
                "timestamp": str(data.get("timestamp", "")),
                "transaction_type": str(data.get("transaction_type", "Wire Transfer")),
                "risk_score": float(data.get("risk_score", 10.0)),
                "is_suspicious": bool(data.get("is_suspicious", False)),
                "pattern": data.get("pattern")
            })

        # Run pattern detectors
        circular = GraphPatternDetector.detect_circular_transactions(G)
        fan_in = GraphPatternDetector.detect_fan_in(G)
        fan_out = GraphPatternDetector.detect_fan_out(G)
        hubs = GraphPatternDetector.detect_hub_and_shell_accounts(G)
        layering = GraphPatternDetector.detect_layering_chains(G)

        all_patterns = circular + fan_in + fan_out + hubs + layering

        return {
            "nodes": nodes,
            "edges": edges,
            "total_nodes": len(nodes),
            "total_edges": len(edges),
            "detected_patterns": all_patterns,
            "summary_metrics": {
                "total_nodes": len(nodes),
                "total_edges": len(edges),
                "circular_loops_count": len(circular),
                "fan_in_clusters_count": len(fan_in),
                "fan_out_clusters_count": len(fan_out),
                "hub_accounts_count": len(hubs),
                "layering_chains_count": len(layering)
            }
        }
