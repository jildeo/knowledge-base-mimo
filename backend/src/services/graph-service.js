import Graph from 'graphology';
import forceAtlas2 from 'graphology-layout-forceatlas2';
import db from '../db/connection.js';

let graph = null;

export function buildGraph() {
	const g = new Graph({ multi: true });

	const concepts = db.prepare('SELECT * FROM concepts').all();
	for (const c of concepts) {
		g.addNode(String(c.id), {
			label: c.name,
			type: c.concept_type,
			importance: c.importance,
			frequency: c.frequency,
			size: Math.max(5, Math.min(20, c.frequency * 2 + 5)),
		});
	}

	const relations = db.prepare('SELECT * FROM relations').all();
	for (const r of relations) {
		const sourceKey = String(r.source_id);
		const targetKey = String(r.target_id);
		if (g.hasNode(sourceKey) && g.hasNode(targetKey)) {
			g.addEdge(sourceKey, targetKey, {
				label: r.relation_type,
				weight: r.strength,
				type: r.relation_type,
			});
		}
	}

	graph = g;
	return g;
}

export function getGraph() {
	if (!graph) buildGraph();
	return graph;
}

export function getGraphData() {
	const g = getGraph();

	const nodes = [];
	g.forEachNode((key, attrs) => {
		nodes.push({ id: key, ...attrs });
	});

	const edges = [];
	g.forEachEdge((key, attrs, source, target) => {
		edges.push({ id: key, source, target, ...attrs });
	});

	return { nodes, edges };
}

export function getSubgraph(conceptId) {
	const g = getGraph();
	const nodeId = String(conceptId);

	if (!g.hasNode(nodeId)) return { nodes: [], edges: [] };

	const neighbors = new Set(g.neighbors(nodeId));
	neighbors.add(nodeId);

	const nodes = [];
	const edges = [];

	for (const nId of neighbors) {
		nodes.push({ id: nId, ...g.getNodeAttributes(nId) });
	}

	g.forEachEdge((key, attrs, source, target) => {
		if (neighbors.has(source) && neighbors.has(target)) {
			edges.push({ id: key, source, target, ...attrs });
		}
	});

	return { nodes, edges };
}

export function getGraphStats() {
	const g = getGraph();
	return {
		nodes: g.order,
		edges: g.size,
		components: g.components().length,
	};
}

export function layoutGraph() {
	const g = getGraph();
	if (g.order === 0) return;

	const settings = forceAtlas2.inferSettings(g);
	forceAtlas2.assign(g, { iterations: 50, settings });

	const positions = {};
	g.forEachNode((key) => {
		positions[key] = g.getNodeAttributes(key);
	});

	return positions;
}
