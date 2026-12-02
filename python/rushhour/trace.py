"""A small, bounded sample of the search tree for the interface's diagram.

The diagram shows the first ``SAMPLE_LIMIT`` positions a search discovered
and the last ``PATH_LIMIT`` positions on the route to its current position.
"""

SAMPLE_LIMIT = 48
PATH_LIMIT = 16


def _node(engine, state):
    node = engine.nodes[state]
    if state == engine.current:
        status = "goal" if engine.status == "solved" else "active"
    elif node.id < SAMPLE_LIMIT and node.id not in engine.trace_expanded:
        status = "frontier"
    else:
        # Positions outside the sample only appear as ancestors of the current one.
        status = "expanded"
    has_parent = node.parent is not None
    return {"id": node.id,
            "parentId": engine.nodes[node.parent].id if has_parent else None,
            "move": engine.move_of(node) if has_parent else None,
            "depth": node.cost, "h": node.heuristic, "f": engine.score(node),
            "status": status, "anchors": list(state)}


def build_tree(engine):
    path = []
    state = engine.current
    while state is not None and len(path) < PATH_LIMIT:
        path.append(_node(engine, state))
        state = engine.nodes[state].parent
    path.reverse()
    return {"nodes": [_node(engine, state) for state in engine.trace_states],
            "activeId": path[-1]["id"], "activePath": path,
            "omittedAncestors": path[0]["depth"], "discovered": len(engine.nodes)}
