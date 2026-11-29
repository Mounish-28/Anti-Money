from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.core.permissions import get_current_user
from app.core.cache import cache
from app.models.user import User
from app.models.customer import Customer
from app.graph.builder import NetworkGraphBuilder
from app.graph.patterns import GraphPatternDetector
from app.schemas.network import NetworkGraphResponse

router = APIRouter(prefix="/network", tags=["Network Analysis"])

@router.get("", response_model=NetworkGraphResponse)
def get_global_network_graph(
    limit: int = Query(600, ge=50, le=2000),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    cache_key = f"global_graph_{limit}"
    cached = cache.get(cache_key)
    if cached:
        return cached

    G = NetworkGraphBuilder.build_full_graph(db, limit=limit)
    payload = GraphPatternDetector.extract_graph_payload(G)
    cache.set(cache_key, payload, ttl_seconds=45)
    return payload

@router.get("/{customer_id}", response_model=NetworkGraphResponse)
def get_customer_network_subgraph(
    customer_id: int,
    depth: int = Query(2, ge=1, le=4),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    cache_key = f"cust_graph_{customer_id}_{depth}"
    cached = cache.get(cache_key)
    if cached:
        return cached

    customer = db.query(Customer).filter(Customer.id == customer_id).first()
    if not customer:
        customer = db.query(Customer).filter(Customer.customer_id == str(customer_id)).first()

    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")

    G = NetworkGraphBuilder.build_subgraph_for_customer(db, customer_id=customer.id, depth=depth)
    payload = GraphPatternDetector.extract_graph_payload(G)
    cache.set(cache_key, payload, ttl_seconds=30)
    return payload

@router.get("/patterns/detected")
def get_detected_network_patterns(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    cached = cache.get("detected_network_patterns")
    if cached:
        return cached

    G = NetworkGraphBuilder.build_full_graph(db, limit=800)
    circular = GraphPatternDetector.detect_circular_transactions(G)
    fan_in = GraphPatternDetector.detect_fan_in(G)
    fan_out = GraphPatternDetector.detect_fan_out(G)
    hubs = GraphPatternDetector.detect_hub_and_shell_accounts(G)
    layering = GraphPatternDetector.detect_layering_chains(G)

    res = {
        "circular_loops": circular,
        "fan_in_clusters": fan_in,
        "fan_out_clusters": fan_out,
        "shell_hub_accounts": hubs,
        "layering_chains": layering,
        "total_anomalies_detected": len(circular) + len(fan_in) + len(fan_out) + len(hubs) + len(layering)
    }
    cache.set("detected_network_patterns", res, ttl_seconds=45)
    return res
