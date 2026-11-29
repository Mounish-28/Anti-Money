import networkx as nx
from typing import List, Dict, Any, Optional
from sqlalchemy.orm import Session, joinedload
from app.models.transaction import Transaction
from app.models.customer import Account, Customer

class NetworkGraphBuilder:
    """
    Builds NetworkX Directed Multigraphs from database transactions and accounts.
    Uses eager joinedload to eliminate N+1 database queries for lightning-fast graph generation.
    """

    @staticmethod
    def build_full_graph(db: Session, limit: int = 1500) -> nx.MultiDiGraph:
        G = nx.MultiDiGraph()

        # Fetch recent transactions with eager loading of sender and receiver accounts + customers
        transactions = (
            db.query(Transaction)
            .options(
                joinedload(Transaction.sender_account).joinedload(Account.customer),
                joinedload(Transaction.receiver_account).joinedload(Account.customer),
            )
            .order_by(Transaction.timestamp.desc())
            .limit(limit)
            .all()
        )

        for tx in transactions:
            sender_acc = tx.sender_account
            recv_acc = tx.receiver_account

            if sender_acc and recv_acc:
                s_id = sender_acc.account_number
                r_id = recv_acc.account_number

                # Add sender node with attributes if not exists
                if not G.has_node(s_id):
                    s_cust = sender_acc.customer
                    G.add_node(
                        s_id,
                        account_id=sender_acc.id,
                        account_number=s_id,
                        customer_name=s_cust.name if s_cust else tx.sender_name,
                        customer_id=s_cust.customer_id if s_cust else "",
                        country=s_cust.country_code if s_cust else tx.sender_country,
                        risk_score=s_cust.risk_score if s_cust else 10.0,
                        risk_level=s_cust.risk_level.value if s_cust else "Low",
                        account_type=sender_acc.account_type,
                        balance=sender_acc.balance,
                        is_suspicious=sender_acc.is_shell_suspect == 1 or (s_cust and s_cust.risk_score > 50)
                    )

                # Add receiver node with attributes if not exists
                if not G.has_node(r_id):
                    r_cust = recv_acc.customer
                    G.add_node(
                        r_id,
                        account_id=recv_acc.id,
                        account_number=r_id,
                        customer_name=r_cust.name if r_cust else tx.receiver_name,
                        customer_id=r_cust.customer_id if r_cust else "",
                        country=r_cust.country_code if r_cust else tx.receiver_country,
                        risk_score=r_cust.risk_score if r_cust else 10.0,
                        risk_level=r_cust.risk_level.value if r_cust else "Low",
                        account_type=recv_acc.account_type,
                        balance=recv_acc.balance,
                        is_suspicious=recv_acc.is_shell_suspect == 1 or (r_cust and r_cust.risk_score > 50)
                    )

                # Add directed edge
                G.add_edge(
                    s_id,
                    r_id,
                    key=tx.transaction_id,
                    transaction_id=tx.transaction_id,
                    amount=tx.amount,
                    currency=tx.currency,
                    timestamp=tx.timestamp.isoformat(),
                    transaction_type=tx.transaction_type.value,
                    risk_score=tx.risk_score,
                    is_suspicious=tx.risk_score >= 50.0,
                    pattern=tx.pattern_detected
                )

        return G

    @staticmethod
    def build_subgraph_for_customer(db: Session, customer_id: int, depth: int = 2) -> nx.MultiDiGraph:
        """
        Builds an ego-network subgraph around a specific customer's accounts.
        """
        customer = db.query(Customer).filter(Customer.id == customer_id).first()
        if not customer:
            return nx.MultiDiGraph()

        account_numbers = [acc.account_number for acc in customer.accounts]
        full_graph = NetworkGraphBuilder.build_full_graph(db, limit=2000)

        # Collect neighbors up to depth
        nodes_to_include = set(account_numbers)
        current_layer = set(account_numbers)

        for _ in range(depth):
            next_layer = set()
            for node in current_layer:
                if full_graph.has_node(node):
                    successors = set(full_graph.successors(node))
                    predecessors = set(full_graph.predecessors(node))
                    next_layer.update(successors | predecessors)
            nodes_to_include.update(next_layer)
            current_layer = next_layer

        valid_nodes = [n for n in nodes_to_include if full_graph.has_node(n)]
        return full_graph.subgraph(valid_nodes).copy()
