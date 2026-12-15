"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ReactFlow,
  Controls,
  Background,
  addEdge,
  ConnectionMode,
  Edge,
  Node,
  NodeChange,
  Connection,
  NodeTypes,
} from "reactflow";
import "reactflow/dist/style.css";
import {
  getDiagramsForChapter,
  saveDiagram,
  type Diagram,
  type DiagramNodeData,
  type DiagramEdgeData,
  type AIFact,
  type AIFactType,
} from "@/lib/db";
import { encodeFacts } from "@/lib/visual/encoding";
import { layout } from "@/lib/visual/layout";
import { toReactFlow } from "@/lib/visual/to-reactflow";
import { getAnalysis } from "@/lib/db";
import { CoveragePanel } from "@/components/coverage-panel";

interface DiagramEditorProps {
  chapterId: string;
}

export default function DiagramEditor({ chapterId }: DiagramEditorProps) {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = params.id ?? chapterId;

  const [diagram, setDiagram] = useState<Diagram | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [nodes, setNodes] = useState<Node[]>([]);
  const [edges, setEdges] = useState<Edge[]>([]);
  const [facts, setFacts] = useState<DiagramNodeData[]>([]);
  const saving = useRef(false);

  const nodeTypes = useMemo<NodeTypes>(() => ({}), []);

  const styleForNode = (size: string, color: string): React.CSSProperties => ({
    width: size === "large" ? 180 : size === "medium" ? 140 : 100,
    height: size === "large" ? 70 : size === "medium" ? 55 : 40,
    borderRadius: 10,
    border: `2px solid ${color}`,
    background: "rgba(15, 23, 42, 0.8)",
    color,
    fontWeight: "600",
    fontSize: size === "large" ? 15 : size === "medium" ? 13 : 11,
    textAlign: "center",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        const existing = await getDiagramsForChapter(id);
        let target: Diagram | null = null;
        if (existing.length > 0) {
          target = existing.sort(
            (a, b) => b.updatedAt.getTime() - a.updatedAt.getTime()
          )[0];
        } else {
          const analysis = await getAnalysis(id);
          if (analysis && analysis.facts.length > 0) {
            const plan = encodeFacts(analysis.facts);
            const laidOut = layout(plan);
            const { nodes: rfNodes, edges: rfEdges } = toReactFlow(laidOut);
            const nodeData: DiagramNodeData[] = rfNodes.map((n) => ({
              id: n.id,
              label: n.data.label,
              type: n.data.type,
              shape: n.data.shape,
              size: n.data.size,
              color: n.data.color,
              sourcePage: n.data.sourcePage,
              sourceSection: n.data.sourceSection,
              sourceText: n.data.sourceText,
              position: { x: n.position.x, y: n.position.y },
            }));
            const edgeData: DiagramEdgeData[] = rfEdges.map((e) => ({
              id: e.id,
              source: e.source,
              target: e.target,
              label: e.label,
              style: (e.style?.stroke as string) ?? "#94a3b8",
              color: (e.style?.stroke as string) ?? "#94a3b8",
            }));
            target = {
              id: crypto.randomUUID(),
              chapterId: id,
              title: "Diagram",
              structure: laidOut.structure,
              nodes: nodeData,
              edges: edgeData,
              isOriginal: true,
              createdAt: new Date(),
              updatedAt: new Date(),
            };
            await saveDiagram(target);
          }
        }
        if (!cancelled) {
          try {
            const analysis = await getAnalysis(id);
            setFacts(
              analysis?.facts.map((f) => ({
                id: f.id,
                label: f.text,
                type: f.type,
                shape: f.type,
                size: "small",
                color: "#64748b",
                sourcePage: f.pageNumber,
                sourceSection: f.sectionReference,
                sourceText: f.sourceText,
              })) ?? []
            );
          } catch {
            setFacts([]);
          }

          setDiagram(target ?? null);
          if (target) {
            setNodes(
              target.nodes.map((n) => ({
                id: n.id,
                position: n.position ?? { x: 0, y: 0 },
                data: {
                  label: n.label,
                  type: n.type,
                  shape: n.shape,
                  size: n.size,
                  color: n.color,
                  sourcePage: n.sourcePage,
                  sourceSection: n.sourceSection,
                  sourceText: n.sourceText,
                },
                style: styleForNode(n.size, n.color),
              }))
            );
            setEdges(
              target.edges.map((e) => ({
                id: e.id,
                source: e.source,
                target: e.target,
                label: e.label,
                style: {
                  stroke: e.color ?? "#94a3b8",
                  strokeWidth: 1.5,
                },
              }))
            );
          }
          setLoading(false);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load diagram");
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const onNodesChange = useCallback(
    (changes: NodeChange[]) => {
      setNodes((nd) =>
        changes.reduce((acc, change) => {
          if (change.type !== "position") return acc;
          const node = acc.find((n) => n.id === change.id);
          if (!node) return acc;
          return acc.map((n) =>
            n.id === change.id ? { ...n, position: change.position! } : n
          );
        }, nd)
      );
    },
    []
  );

  const onEdgesChange = useCallback(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (changes: any[]) => {
      setEdges((ed) =>
        changes.reduce((acc, change) => {
          if (change.type !== "label") return acc;
          const edge = acc.find((e: Edge) => e.id === change.id);
          if (!edge) return acc;
          return acc.map((e: Edge) =>
            e.id === change.id ? { ...e, label: change.label as string } : e
          );
        }, ed)
      );
    },
    []
  );

  const onConnect = useCallback(
    (params: Connection) => {
      setEdges((ed) =>
        addEdge(
          { ...params, type: "step", animated: true, id: `edge-${Date.now()}` },
          ed
        )
      );
    },
    []
  );

  const autosave = useCallback(async () => {
    if (saving.current) return;
    saving.current = true;
    try {
      const updated: Diagram = {
        ...(diagram ?? {
          id: crypto.randomUUID(),
          chapterId: id,
          title: "Diagram",
          structure: "",
          nodes: [],
          edges: [],
          isOriginal: false,
          createdAt: new Date(),
          updatedAt: new Date(),
        }),
        nodes: nodes.map((n) => ({
          id: n.id,
          label: n.data.label,
          type: n.data.type,
          shape: n.data.shape,
          size: n.data.size,
          color: n.data.color,
          sourcePage: n.data.sourcePage,
          sourceSection: n.data.sourceSection,
          sourceText: n.data.sourceText,
          position: { x: n.position.x, y: n.position.y },
        })),
        edges: edges.map((e) => ({
          id: e.id,
          source: e.source,
          target: e.target,
          label: (e.label as string) ?? undefined,
          style: (e.style?.stroke as string) ?? "#94a3b8",
          color: (e.style?.stroke as string) ?? "#94a3b8",
        })),
        isOriginal: false,
        updatedAt: new Date(),
      };
      await saveDiagram(updated);
      setDiagram(updated);
    } finally {
      saving.current = false;
    }
  }, [diagram, id, nodes, edges]);

  const onNodeDragStop = useCallback(() => {
    void autosave();
  }, [autosave]);

  useEffect(() => {
    if (!loading && diagram) {
      void autosave();
    }
  }, [nodes, edges, loading, diagram, autosave]);

  const addNode = useCallback(() => {
    const newId = `node-${Date.now()}`;
    const newNode: Node = {
      id: newId,
      position: { x: 400, y: 300 },
      data: {
        label: "New concept",
        type: "fact",
        shape: "rect",
        size: "medium",
        color: "#64748b",
        sourcePage: 0,
      },
      style: styleForNode("medium", "#64748b"),
    };
    setNodes((nd) => [...nd, newNode]);
  }, []);

  const deleteSelected = useCallback(() => {
    if (!selectedNodeId) return;
    setNodes((nd) => nd.filter((n) => n.id !== selectedNodeId));
    setEdges((ed) =>
      ed.filter(
        (e) => e.source !== selectedNodeId && e.target !== selectedNodeId
      )
    );
    setSelectedNodeId(null);
  }, [selectedNodeId]);

  const addMissingFact = useCallback(
    (fact: Partial<AIFact>) => {
      const text = fact.text ?? "";
      if (
        nodes.some(
          (n) =>
            n.data.label.trim().toLowerCase() ===
            text.trim().toLowerCase()
        )
      )
        return;
      const newId = `node-${Date.now()}`;
      const colorMap: Record<string, string> = {
        definition: "#059669",
        terminology: "#0ea5e9",
        fact: "#b45309",
        example: "#7c3aed",
        concept: "#1d4ed8",
        relationship: "#dc2626",
      };
      const type = fact.type ?? "fact";
      const color = colorMap[type] ?? "#64748b";
      const newNode: Node = {
        id: newId,
        position: { x: 400, y: 300 },
        data: {
          label: text,
          type,
          shape: type === "definition" ? "rect" : "circle",
          size: "small",
          color,
          sourcePage: fact.pageNumber ?? 0,
          sourceSection: fact.sectionReference,
          sourceText: fact.sourceText,
        },
        style: styleForNode("small", color),
      };
      setNodes((nd) => [...nd, newNode]);
    },
    [nodes]
  );

  const selectedNode = nodes.find((n) => n.id === selectedNodeId);

  if (loading) {
    return (
      <div className="flex h-screen flex-col items-center justify-center bg-slate-950">
        <p className="text-sm text-slate-400">Loading diagram…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-screen flex-col items-center justify-center bg-slate-950">
        <div className="rounded-lg border border-red-900/30 bg-red-900/10 p-6 text-center">
          <p className="text-sm text-red-400">{error}</p>
          <button
            type="button"
            onClick={() => router.push("/chapters")}
            className="mt-4 text-sm font-medium text-emerald-400 hover:underline"
          >
            Back to chapter library
          </button>
        </div>
      </div>
    );
  }

  if (!diagram) {
    return (
      <div className="flex h-screen flex-col items-center justify-center bg-slate-950">
        <p className="text-sm text-slate-400">
          No analysis found for this chapter. Run AI analysis first to generate
          a diagram.
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-slate-950">
      {/* Left: facts / topics */}
      <aside className="w-72 border-r border-slate-800 bg-slate-900 flex flex-col overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-800">
          <h2 className="text-sm font-semibold text-slate-100">Topics &amp; facts</h2>
          <p className="mt-1 text-xs text-slate-400">
            Source material for the diagram
          </p>
        </div>
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {diagram.nodes.map((n) => (
            <div
              key={n.id}
              role="button"
              tabIndex={0}
              onClick={() => setSelectedNodeId(n.id)}
              className={[
                "rounded border p-2 text-sm cursor-pointer transition-colors",
                selectedNodeId === n.id
                  ? "border-emerald-500 bg-emerald-900/30 text-emerald-100"
                  : "border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700",
              ].join(" ")}
            >
              <div className="font-medium truncate">{n.label}</div>
              <div className="text-[10px] text-slate-400 truncate">
                {n.type} · p. {n.sourcePage}
              </div>
            </div>
          ))}
          {diagram.nodes.length === 0 && (
            <p className="text-xs text-slate-500 italic">No facts yet.</p>
          )}
        </div>
        <div className="px-4 py-3 border-t border-slate-800">
          <button
            type="button"
            onClick={addNode}
            className="w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700"
          >
            + Add node
          </button>
        </div>
      </aside>

      {/* Centre: canvas */}
      <main className="flex-1 relative min-w-0 bg-slate-950">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onNodeDragStop={onNodeDragStop}
          connectionMode={ConnectionMode.Loose}
          nodeTypes={nodeTypes}
        >
          <Controls />
          <Background gap={16} size={1} />
        </ReactFlow>
        <div className="absolute bottom-4 right-4 flex gap-2">
          <button
            type="button"
            onClick={deleteSelected}
            disabled={!selectedNodeId}
            className="rounded-xl border border-red-800 bg-red-900/20 px-3 py-2 text-xs font-medium text-red-400 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-red-800/30"
          >
            Delete node
          </button>
          <button
            type="button"
            onClick={addNode}
            className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700"
          >
            + Node
          </button>
        </div>
      </main>

      {/* Right: node properties + coverage */}
      <aside className="w-80 border-l border-slate-800 bg-slate-900 flex flex-col overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-800">
          <h2 className="text-sm font-semibold text-slate-100">
            {selectedNode ? "Node properties" : "Select a node"}
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Edit the selected diagram node.
          </p>
        </div>
        {selectedNode ? (
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">
                Label (exact terminology)
              </label>
              <input
                type="text"
                defaultValue={selectedNode.data.label}
                className="w-full rounded border border-slate-700 bg-slate-800 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 text-slate-100"
              />
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">
                  Colour
                </label>
                <select
                  defaultValue={selectedNode.data.color}
                  className="w-full rounded border border-slate-700 bg-slate-800 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 text-slate-100"
                >
                  <option value="#059669">Emerald (definition)</option>
                  <option value="#0ea5e9">Sky (terminology)</option>
                  <option value="#b45309">Amber (fact)</option>
                  <option value="#7c3aed">Violet (example)</option>
                  <option value="#1d4ed8">Blue (concept)</option>
                  <option value="#dc2626">Red (relationship)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">
                  Shape
                </label>
                <select
                  defaultValue={selectedNode.data.shape}
                  className="w-full rounded border border-slate-700 bg-slate-800 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 text-slate-100"
                >
                  <option value="rect">Rectangle</option>
                  <option value="circle">Circle</option>
                  <option value="hexagon">Hexagon</option>
                  <option value="diamond">Diamond</option>
                  <option value="tag">Tag</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">
                Source page
              </label>
              <p className="text-sm text-slate-300">
                p. {selectedNode.data.sourcePage}
                {selectedNode.data.sourceSection ? ` · ${selectedNode.data.sourceSection}` : ""}
              </p>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">
                Source text
              </label>
              <p className="text-sm text-slate-400 break-words whitespace-pre-wrap">
                {selectedNode.data.sourceText ?? "No source text recorded."}
              </p>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-6">
            <p className="text-sm text-slate-400">Click a node to edit its properties.</p>
          </div>
        )}
        <CoveragePanel
          facts={facts.map((f) => ({
            id: f.id,
            text: f.label,
            type: f.type as AIFactType,
            pageNumber: f.sourcePage,
            sectionReference: f.sourceSection,
            sourceText: f.sourceText,
          }))}
          diagramNodes={nodes.map((n) => ({
            id: n.id,
            label: n.data.label,
            type: n.data.type,
            shape: n.data.shape,
            size: n.data.size,
            color: n.data.color,
            sourcePage: n.data.sourcePage,
            sourceSection: n.data.sourceSection,
            sourceText: n.data.sourceText,
          }))}
          onAddFact={addMissingFact}
        />
        <div className="px-4 py-3 border-t border-slate-800 text-center">
          <button
            type="button"
            onClick={() => router.push("/chapters")}
            className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700"
          >
            Back to chapter
          </button>
        </div>
      </aside>
    </div>
  );
}
