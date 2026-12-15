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
  db,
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

interface RecallActivity {
  key: string;
  label: string;
  description: string;
}

interface DiagramEditorProps {
  chapterId: string;
  onRecallComplete?: (topic: string, correct: boolean) => void;
}

export default function DiagramEditor({ chapterId, onRecallComplete }: DiagramEditorProps) {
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

  const [recallMode, setRecallMode] = useState(false);
  const [activityType, setActivityType] = useState<string | null>(null);
  const [revealedIds, setRevealedIds] = useState<Set<string>>(new Set());
  const [answer, setAnswer] = useState<string>("");
  const [showAnswer, setShowAnswer] = useState(false);
  const [correctAnswer, setCorrectAnswer] = useState<string>("");
  const [correctSourceRef, setCorrectSourceRef] = useState<string>("");
  const [progress, setProgress] = useState<
    | {
        topicsPractised: string[];
        questions: Array<{
          factId: string;
          correct: boolean | null;
          attemptedAt: Date;
        }>;
        conceptsStruggled: string[];
      }
    | null
  >(null);

  const nodeTypes = useMemo<NodeTypes>(() => ({}), []);

  const RECALL_ACTIVITIES: RecallActivity[] = [
    { key: "term-recall", label: "Term Recall", description: "Hide important terminology" },
    { key: "diagram-recall", label: "Diagram Recall", description: "Identify missing facts from diagram" },
    { key: "process-recall", label: "Process Recall", description: "Test understanding of sequences" },
    { key: "relationship-recall", label: "Relationship Recall", description: "Identify connections between concepts" },
  ];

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

  // Determine which node IDs should have their labels hidden based on the
  // selected recall activity. The original label text is preserved on the node
  // so we can reveal it later.
  const hiddenLabelIds = useMemo(() => {
    if (!recallMode || !activityType) return new Set();

    const allNodes = diagram?.nodes ?? [];
    const hidden = new Set<string>();

    switch (activityType) {
      case "term-recall":
        // Hide all terminology nodes (hexagon shape, sky-blue color)
        allNodes.forEach((n) => {
          if (n.type === "terminology") hidden.add(n.id);
        });
        break;

      case "diagram-recall":
        // Hide every other fact node to leave some visible as hints
        allNodes.forEach((n, i) => {
          if (n.type === "fact" && i % 2 === 1) hidden.add(n.id);
        });
        break;

      case "process-recall":
        // Hide nodes in a process layout (medium size, violet color)
        allNodes.forEach((n) => {
          if (n.size === "medium" && n.color === "#7c3aed") hidden.add(n.id);
        });
        break;

      case "relationship-recall":
        // Hide relationship nodes (diamond shape, red color)
        allNodes.forEach((n) => {
          if (n.shape === "diamond" && n.color === "#dc2626") hidden.add(n.id);
        });
        break;
    }
    return hidden;
  }, [recallMode, activityType, diagram?.nodes]);

  const renderedNodes = useMemo(
    () => nodes.map((node) => ({
      ...node,
      data: {
        ...node.data,
        label: recallMode && activityType && hiddenLabelIds.has(node.id) && !revealedIds.has(node.id)
          ? "•••"
          : node.data.label,
      },
    })),
    [nodes, recallMode, activityType, hiddenLabelIds, revealedIds]
  );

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

  const checkAnswer = useCallback(() => {
    if (!selectedNodeId || !activityType) return;

    const node = nodes.find((n) => n.id === selectedNodeId);
    if (!node) return;

    const originalFact = facts.find((f) => f.label === node.data.label);
    if (!originalFact) return;

    const userAnswer = answer.trim().toLowerCase();
    const originalText = originalFact.label.trim().toLowerCase();

    let correct = false;
    let isPartial = false;

    // Exact match
    if (userAnswer === originalText) {
      correct = true;
    }
    // Partial match - check if user's answer is a substring of the original or vice versa
    else if (
      originalText.includes(userAnswer) ||
      userAnswer.includes(originalText)
    ) {
      isPartial = true;
      correct = false; // still mark as not fully correct, but track it
    }

    // Track progress
    const newQuestion = {
      factId: originalFact.id,
      correct: correct as boolean | null,
      attemptedAt: new Date(),
    };

    const existingStruggled = progress?.conceptsStruggled ?? [];
    const newConcepts = isPartial
      ? [...new Set([...existingStruggled, node.data.label ?? ""])]
      : existingStruggled;

    const newProgress: typeof progress = {
      topicsPractised: progress?.topicsPractised?.includes(node.data.label ?? "")
        ? progress?.topicsPractised
        : [...(progress?.topicsPractised ?? []), node.data.label ?? ""],
      questions: progress?.questions?.concat(newQuestion) ?? [newQuestion],
      conceptsStruggled: newConcepts,
    };

    void db.recallAttempts.add({
      id: crypto.randomUUID(),
      chapterId: id,
      factId: originalFact.id,
      factText: originalFact.label,
      factType: originalFact.type as AIFactType,
      pageNumber: originalFact.sourcePage,
      correct,
      attemptedAt: new Date(),
    });

    setProgress(newProgress);
    setShowAnswer(true);

    // Call parent callback if provided - exact match only
    onRecallComplete?.(node.data.label ?? "unknown", correct);

    // Set the display state for the answer panel
    setCorrectAnswer(originalFact.label);
    setCorrectSourceRef(`p. ${originalFact.sourcePage}${
      originalFact.sourceSection ? ` · ${originalFact.sourceSection}` : ""
    }`);
  }, [answer, nodes, facts, selectedNodeId, activityType, progress, onRecallComplete]);

  const hideAnswer = useCallback(() => {
    setShowAnswer(false);
    setAnswer("");
  }, []);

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
          {diagram.nodes.map((n) => {
            const isHidden = hiddenLabelIds.has(n.id);
            const displayLabel = recallMode && hiddenLabelIds.has(n.id) && !revealedIds.has(n.id)
              ? "•••"
              : n.label;
            const nodeClass = [
              "rounded border p-2 text-sm cursor-pointer transition-colors",
              selectedNodeId === n.id
                ? "border-emerald-500 bg-emerald-900/30 text-emerald-100"
                : "border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700",
              isHidden && !revealedIds.has(n.id) ? "opacity-50" : "",
            ].join(" ");
            const labelClass = [
              "font-medium truncate",
              recallMode && !revealedIds.has(n.id) ? "text-emerald-400" : "",
            ].join(" ");

            return (
              <div
                key={n.id}
                role="button"
                tabIndex={0}
                onClick={() => setSelectedNodeId(n.id)}
                className={nodeClass}
              >
                <div className={labelClass}>{displayLabel}</div>
                <div className="text-[10px] text-slate-400 truncate">
                  {n.type} · p. {n.sourcePage}
                </div>
                {recallMode && !revealedIds.has(n.id) && (
                  <div
                    className="mt-1 text-xs cursor-pointer select-none"
                    onClick={() => {
                      const newRevealed = new Set(revealedIds);
                      newRevealed.add(n.id);
                      setRevealedIds(newRevealed);
                    }}
                  >
                    Reveal
                  </div>
                )}
              </div>
            );
          })}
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
        {recallMode && (
          <div className="px-4 py-2 border-t border-slate-700">
            <p className="text-xs text-slate-400">Recall Activity:</p>
            <div className="grid grid-cols-2 gap-2 mt-1">
              {RECALL_ACTIVITIES.map((act) => (
                <button
                  key={act.key}
                  type="button"
                  onClick={() => setActivityType(act.key)}
                  className="rounded-xl border px-3 py-2 text-xs font-medium transition-colors"
                >
                  {act.label}
                </button>
              ))}
            </div>
            <p className="text-xs text-slate-400 mt-2">{RECALL_ACTIVITIES.find((a) => a.key === activityType)?.description || ""}</p>
          </div>
        )}
        {/* Export buttons (always visible when not in recall mode) */}
        {!recallMode && (
          <div className="px-4 py-2 border-t border-slate-700">
            <p className="text-xs text-slate-400">Export:</p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => exportDiagramSVG(diagram as Diagram | null)}
                className="rounded-xl border border-emerald-600 px-4 py-2 text-sm font-medium text-emerald-400 hover:bg-emerald-100">
                Export Diagram SVG
              </button>
              <button
                type="button"
                onClick={() => exportChapterOverview(chapterId ?? "")}
                className="rounded-xl border border-slate-700 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-700">
                Chapter Overview
              </button>
            </div>
          </div>
        )}
        {recallMode && diagram?.nodes.length > 0 && (
          <div className="px-4 py-2 border-t border-slate-700">
            <p className="text-xs text-slate-400">Progress:</p>
            <p className="text-xs text-slate-300">
              {revealedIds.size} of {diagram.nodes.length} labels revealed
            </p>
          </div>
        )}
      </aside>

      {/* Centre: canvas */}
      <main className="flex-1 relative min-w-0 bg-slate-950">
        <div className="absolute left-4 top-4 z-10">
          <button
            type="button"
            onClick={() => {
              setRecallMode((active) => !active);
              setActivityType(recallMode ? null : "term-recall");
              setRevealedIds(new Set());
              setShowAnswer(false);
              setAnswer("");
            }}
            className="rounded-xl border border-emerald-600 bg-slate-900/95 px-3 py-2 text-xs font-semibold text-emerald-300 shadow-lg hover:bg-slate-800"
          >
            {recallMode ? "Exit recall" : "Start recall"}
          </button>
        </div>
        <ReactFlow
          nodes={renderedNodes}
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
        {recallMode && (
          <div className="px-4 py-3 border-t border-slate-800 text-center">
            <h2 className="text-sm font-semibold text-emerald-400 mb-4">Answer Check</h2>
            <p className="text-sm text-slate-400 mb-2">
              Recall the hidden information and check your answer against the original.
            </p>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">
                  Your answer
                </label>
                <input
                  type="text"
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  className="w-full rounded border border-slate-700 bg-slate-800 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500 text-slate-100"
                  placeholder="Type your recall here..."
                />
              </div>
              <div className="grid gap-2 sm:grid-cols-3">
                <button
                  type="button"
                  onClick={() => checkAnswer()}
                  disabled={answer.trim() === ""}
                  className="rounded-xl border border-emerald-600 px-3 py-2 text-xs font-medium text-white shadow-sm shadow-emerald-900/20 hover:bg-emerald-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  Check
                </button>
                {showAnswer && (
                  <button
                    type="button"
                    onClick={() => hideAnswer()}
                    className="rounded-xl border border-slate-700 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700"
                  >
                    Hide answer
                  </button>
                )}
              </div>
              {showAnswer ? (
                <div className="bg-slate-800/50 rounded p-3 text-sm text-slate-300">
                  <p className="font-medium">Correct answer:</p>
                  <p className="my-2">{correctAnswer}</p>
                  <p className="text-[10px] opacit-y-50">Source: {correctSourceRef}</p>
                </div>
              ) : null}
            </div>
          </div>
        )}
        {showAnswer && (
          <div className="px-4 py-3 border-t border-slate-800 text-center">
            <button
              type="button"
              onClick={() => hideAnswer()}
              className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700"
            >
              OK
            </button>
          </div>
        )}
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

/** Export the current diagram as an SVG file. */
function exportDiagramSVG(d: Diagram | null) {
  if (!d) return;
  // Collect all node and edge information from React Flow
  const svgNS = "http://www.w3.org/2000/svg";
  const width = 800;
  const height = Math.max(600, d.nodes.length * 100 + 200);

  let svg = `<svg width="${width}" height="${height}" xmlns="${svgNS}" class="dark">`;
  svg += `<rect width="100%" height="100%" fill="#0f172a"/>`;

  // Draw edges
  d.edges.forEach((edge: DiagramEdgeData) => {
    const source = d.nodes.find((n: DiagramNodeData) => n.id === edge.source);
    const target = d.nodes.find((n: DiagramNodeData) => n.id === edge.target);
    if (source && target) {
      const sx = source.position?.x ?? 0;
      const sy = source.position?.y ?? 0;
      const tx = target.position?.x ?? 0;
      const ty = target.position?.y ?? 0;
      svg += `<line x1="${sx}" y1="${sy}" x2="${tx}" y2="${ty}" stroke="#94a3b8" stroke-width="1.5" />`;
    }
  });

  // Draw nodes
  d.nodes.forEach((node: DiagramNodeData) => {
    const x = node.position?.x ?? 400;
    const y = node.position?.y ?? 300;
    const label = node.label.replace(/"/g, "&quot;");
    const color = node.color ?? "#64748b";
    svg += `<g transform="translate(${x}, ${y})">`;
    svg += `<circle r="30" fill="${color}" stroke="white" stroke-width="1"/>`;
    svg += `<text x="0" y="5" text-anchor="middle" fill="white" font-size="12">${label}</text>`;
    svg += `</g>`;
  });

  svg += `</svg>`;

  // Create download link
  const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${d.title || "diagram"}-${d.chapterId}.svg`;
  a.click();
  URL.revokeObjectURL(url);
}

/** Export chapter overview as a text summary file. */
function exportChapterOverview(c: string) {
  if (!c) return;

  // Gather data from DB - simplified version
  const blob = new Blob(
    [
      `Chapter Export Summary\n==================\n\n`,
      `Chapter: ${document.title || "Unknown"}\n`,
      `Exported: ${new Date().toLocaleDateString()}\n\n`,
      `This chapter contains visual diagrams and extracted facts stored locally.\n`,
      `For full diagram exports, use the "Export Diagram SVG" button on each diagram page.\n`
    ],
    { type: "text/plain;charset=utf-8" }
  );
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `visualstudy-chapter-${c}.txt`;
  a.click();
  URL.revokeObjectURL(url);
}
