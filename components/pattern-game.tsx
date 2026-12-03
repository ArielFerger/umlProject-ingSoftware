"use client";

import { useEffect, useId, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowLeftRight,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Lightbulb,
  Puzzle,
  RotateCcw,
  Sparkles,
  Trophy,
  X,
} from "lucide-react";
import {
  availablePieces,
  BlueprintNote,
  BlueprintSlot,
  evaluateMembersPuzzle,
  evaluatePuzzle,
  EvaluationResult,
  extractMemberChips,
  gameCompletion,
  getPatternPuzzle,
  HintTarget,
  MemberChip,
  memberTargets,
  nextHintTarget,
  nextMemberHintTarget,
  PATTERN_PUZZLES,
  PatternGameMode,
  PatternGameProgress,
  PatternPuzzle,
  PieceCard,
  recordPatternWin,
  shufflePieces,
  UML_RELATION_OPTIONS,
  UmlRelationKind,
} from "@/lib/pattern-game";

type PatternGameProps = {
  patternId: string;
  onSelectPattern: (id: string) => void;
  onOpenPatternSheet: (id: string) => void;
  progress: PatternGameProgress;
  onProgressChange: (next: PatternGameProgress) => void;
  ready: boolean;
};

type VisualTone = "default" | "active" | "correct" | "incorrect" | "placeholder";

type DragPayload =
  | { kind: "piece"; pieceId: string; fromSlotId?: string }
  | { kind: "member"; chipId: string; fromBoxId?: string };

const FAMILIES: readonly PatternPuzzle["family"][] = [
  "Creacional",
  "Estructural",
  "Comportamiento",
];

const MODE_OPTIONS: readonly { id: PatternGameMode; shortCode: string; label: string; desc: string }[] = [
  { id: "clases", shortCode: "C", label: "Clases", desc: "Ubicá los participantes · flechas dadas" },
  { id: "miembros", shortCode: "M", label: "Miembros", desc: "Atributos y métodos (el orden no importa)" },
  { id: "completo", shortCode: "R", label: "Completo", desc: "Participantes + flechas UML en el plano" },
  { id: "examen", shortCode: "E", label: "Examen", desc: "Sin pistas de rol + piezas distractoras" },
];

const RELATION_LABELS: Record<UmlRelationKind, string> = {
  inheritance: "Herencia",
  implementation: "Implementación",
  association: "Asociación",
  aggregation: "Agregación",
  dependency: "Dependencia",
};

function relationStrokeDash(kind: UmlRelationKind | "placeholder"): string | undefined {
  if (kind === "implementation" || kind === "dependency") return "6 5";
  if (kind === "placeholder") return "3 5";
  return undefined;
}

function relationMarkers(kind: UmlRelationKind | "placeholder", tone: VisualTone, uid: string) {
  if (kind === "placeholder") return {};
  const suffix = tone === "placeholder" ? "default" : tone;
  if (kind === "inheritance" || kind === "implementation") {
    return { markerEnd: `url(#pg-inherit-${suffix}-${uid})` };
  }
  if (kind === "aggregation") {
    return {
      markerStart: `url(#pg-diamond-${suffix}-${uid})`,
      markerEnd: `url(#pg-open-${suffix}-${uid})`,
    };
  }
  return { markerEnd: `url(#pg-open-${suffix}-${uid})` };
}

function ownValue<T>(record: Record<string, T | undefined>, key: string): T | undefined {
  return Object.hasOwn(record, key) ? record[key] : undefined;
}

function parseDragPayload(dataTransfer: DataTransfer): DragPayload | null {
  try {
    const raw = dataTransfer.getData("application/x-uml-pattern");
    if (raw) {
      const parsed = JSON.parse(raw) as DragPayload;
      if (parsed && (parsed.kind === "piece" || parsed.kind === "member")) return parsed;
    }
  } catch {
    /* Fall back to text/plain below. */
  }
  const fallback = dataTransfer.getData("text/plain");
  if (fallback) return { kind: "piece", pieceId: fallback };
  return null;
}

function dynamicNoteLines(
  puzzle: PatternPuzzle,
  note: BlueprintNote,
  placedPieces: Record<string, string | undefined>,
  showSolution: boolean,
): string[] {
  if (showSolution) return note.lines;
  if (puzzle.id === "factory" && note.id === "n-creadorA") {
    const p = placedPieces.creadorA;
    if (p === "creadorB") return ["return new ProductoConcretoB()"];
    if (p === "creadorA") return ["return new ProductoConcretoA()"];
    return ["return new ProductoConcreto...()"];
  }
  if (puzzle.id === "abstract" && note.id === "n-f2") {
    const prod = placedPieces.productoA2;
    const map: Record<string, string> = {
      productoA1: "ProductoConcretoA1",
      productoA2: "ProductoConcretoA2",
      productoB1: "ProductoConcretoB1",
      productoB2: "ProductoConcretoB2",
    };
    if (prod && map[prod]) return [`return new ${map[prod]}()`];
    return ["return new ProductoConcreto...()"];
  }
  return note.lines;
}

function RelationGlyph({ kind }: { kind: UmlRelationKind }) {
  const dashed = kind === "implementation" || kind === "dependency";
  return (
    <svg viewBox="0 0 42 14" width="38" height="14" className="pg-rel-glyph" aria-hidden="true">
      {kind === "aggregation" && (
        <polygon
          points="2,7 7,3.5 12,7 7,10.5"
          fill="var(--paper)"
          stroke="currentColor"
          strokeWidth="1.5"
        />
      )}
      <line
        x1={kind === "aggregation" ? 12 : 2}
        y1="7"
        x2={kind === "inheritance" || kind === "implementation" ? 31 : 38}
        y2="7"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeDasharray={dashed ? "4 3" : undefined}
      />
      {kind === "inheritance" || kind === "implementation" ? (
        <polygon
          points="31,2.5 40,7 31,11.5"
          fill="var(--paper)"
          stroke="currentColor"
          strokeWidth="1.5"
        />
      ) : (
        <polyline
          points="33,3 39,7 33,11"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}

function UmlPieceCardContent({ piece, compact = false }: { piece: PieceCard; compact?: boolean }) {
  if (piece.kind === "member") {
    const attr = piece.attributes?.[0];
    const method = piece.methods?.[0];
    const member = attr || method;
    return (
      <div className="pg-uml-member">
        <span className={member?.isStatic ? "pg-uml-static" : undefined}>{piece.name}</span>
      </div>
    );
  }
  const hasAttrs = !!piece.attributes?.length;
  const hasMethods = !!piece.methods?.length;
  return (
    <div className="pg-uml-box">
      <div className="pg-uml-head">
        {piece.stereotype && <span className="pg-uml-stereo">{piece.stereotype}</span>}
        <strong className={piece.stereotype === "«abstract»" ? "pg-uml-abstract" : undefined}>
          {piece.name}
        </strong>
      </div>
      {hasAttrs && (
        <div className="pg-uml-section">
          {piece.attributes!.map((attr, idx) => (
            <span key={idx} className={attr.isStatic ? "pg-uml-static" : undefined}>
              {attr.text}
            </span>
          ))}
        </div>
      )}
      {hasMethods && (
        <div className="pg-uml-section">
          {piece.methods!.map((method, idx) => (
            <span
              key={idx}
              className={[
                method.isStatic ? "pg-uml-static" : "",
                method.isAbstract ? "pg-uml-abstract" : "",
              ]
                .filter(Boolean)
                .join(" ") || undefined}
            >
              {method.text}
            </span>
          ))}
        </div>
      )}
      {!compact && !hasAttrs && !hasMethods && (
        <div className="pg-uml-empty-body" aria-hidden="true" />
      )}
    </div>
  );
}

export default function PatternGame({
  patternId,
  onSelectPattern,
  onOpenPatternSheet,
  progress,
  onProgressChange,
  ready,
}: PatternGameProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const puzzle = getPatternPuzzle(patternId);
  const [mode, setMode] = useState<PatternGameMode>("clases");
  const [autoCheck, setAutoCheck] = useState(true);

  const [placedPieces, setPlacedPieces] = useState<Record<string, string | undefined>>({});
  const [placedRelations, setPlacedRelations] = useState<Record<string, UmlRelationKind | undefined>>({});
  const [placedMembers, setPlacedMembers] = useState<Record<string, string[] | undefined>>({});

  const [selectedPieceId, setSelectedPieceId] = useState<string>("");
  const [selectedChipId, setSelectedChipId] = useState<string>("");
  const [activeSlotId, setActiveSlotId] = useState<string>("");
  const [activeMemberBoxId, setActiveMemberBoxId] = useState<string>("");
  const [popoverRelId, setPopoverRelId] = useState<string>("");
  const [dragOverId, setDragOverId] = useState<string>("");
  const [trayDragOver, setTrayDragOver] = useState(false);

  const [evaluation, setEvaluation] = useState<EvaluationResult | null>(null);
  const [hint, setHint] = useState<HintTarget | null>(null);
  const [showSolution, setShowSolution] = useState(false);
  const [usedSolution, setUsedSolution] = useState(false);
  const [attempts, setAttempts] = useState(0);

  const [shuffledOrder, setShuffledOrder] = useState<string[]>(() =>
    shufflePieces(availablePieces(puzzle, "clases")).map((p) => p.id),
  );
  const [shuffledChipOrder, setShuffledChipOrder] = useState<string[]>(() =>
    shufflePieces(extractMemberChips(puzzle)).map((c) => c.id),
  );

  const pieceMap = useMemo(
    () => new Map(puzzle.pieces.map((piece) => [piece.id, piece])),
    [puzzle],
  );
  const allMemberChips = useMemo(() => extractMemberChips(puzzle), [puzzle]);
  const chipMap = useMemo(
    () => new Map(allMemberChips.map((chip) => [chip.id, chip])),
    [allMemberChips],
  );
  const targetBoxes = useMemo(() => memberTargets(puzzle), [puzzle]);
  const stats = useMemo(() => gameCompletion(progress), [progress]);

  const usesRelations = mode === "completo" || mode === "examen";
  const isMemberMode = mode === "miembros";

  function resetBoard(targetPuzzle: PatternPuzzle, targetMode: PatternGameMode) {
    setPlacedPieces({});
    setPlacedRelations({});
    setPlacedMembers({});
    setSelectedPieceId("");
    setSelectedChipId("");
    setActiveSlotId("");
    setActiveMemberBoxId(
      targetMode === "miembros"
        ? memberTargets(targetPuzzle).find((b) => b.attributes.length + b.methods.length > 0)?.id || ""
        : "",
    );
    setPopoverRelId("");
    setDragOverId("");
    setTrayDragOver(false);
    setEvaluation(null);
    setHint(null);
    setShowSolution(false);
    setUsedSolution(false);
    setAttempts(0);
    if (targetMode === "miembros") {
      setShuffledChipOrder(shufflePieces(extractMemberChips(targetPuzzle)).map((c) => c.id));
    } else {
      setShuffledOrder(shufflePieces(availablePieces(targetPuzzle, targetMode)).map((p) => p.id));
    }
  }

  function changeMode(nextMode: PatternGameMode) {
    setMode(nextMode);
    resetBoard(puzzle, nextMode);
  }

  function maybeAutoCheckBoard(
    nextPieces: Record<string, string | undefined>,
    nextRelations: Record<string, UmlRelationKind | undefined>,
  ) {
    if (!autoCheck || showSolution) {
      setEvaluation(null);
      return;
    }
    const slotsFull = puzzle.slots.every((s) => !!nextPieces[s.id]);
    const relsFull = !usesRelations || puzzle.relations.every((r) => !!nextRelations[r.id]);
    if (slotsFull && relsFull) {
      const nextAttempts = attempts + 1;
      setAttempts(nextAttempts);
      const res = evaluatePuzzle(puzzle, mode, nextPieces, nextRelations);
      setEvaluation(res);
      if (res.complete && ready && !usedSolution) {
        onProgressChange(recordPatternWin(progress, puzzle.id, mode, nextAttempts));
      }
    } else {
      setEvaluation(null);
    }
  }

  function maybeAutoCheckMembers(nextMembers: Record<string, string[] | undefined>) {
    if (!autoCheck || showSolution) {
      setEvaluation(null);
      return;
    }
    const placedCount = Object.values(nextMembers).reduce((sum, list) => sum + (list?.length || 0), 0);
    if (placedCount === allMemberChips.length && allMemberChips.length > 0) {
      const nextAttempts = attempts + 1;
      setAttempts(nextAttempts);
      const res = evaluateMembersPuzzle(puzzle, nextMembers);
      setEvaluation(res);
      if (res.complete && ready && !usedSolution) {
        onProgressChange(recordPatternWin(progress, puzzle.id, mode, nextAttempts));
      }
    } else {
      setEvaluation(null);
    }
  }

  // --- Piece placement, swap & removal ---
  function placeOrSwapPiece(targetSlotId: string, pieceId: string, fromSlotId?: string) {
    if (showSolution) return;
    const next: Record<string, string | undefined> = { ...placedPieces };
    const displaced = next[targetSlotId];

    if (fromSlotId && fromSlotId !== targetSlotId) {
      // Swap if target had a piece, or move if target was empty
      next[fromSlotId] = displaced;
      next[targetSlotId] = pieceId;
    } else {
      for (const [sId, pId] of Object.entries(next)) {
        if (pId === pieceId) next[sId] = undefined;
      }
      next[targetSlotId] = pieceId;
    }

    setPlacedPieces(next);
    setSelectedPieceId("");
    setActiveSlotId("");
    setHint(null);
    maybeAutoCheckBoard(next, placedRelations);
  }

  function removePieceFromSlot(slotId: string) {
    if (showSolution) return;
    const next = { ...placedPieces, [slotId]: undefined };
    setPlacedPieces(next);
    if (activeSlotId === slotId) setActiveSlotId("");
    setEvaluation(null);
    setHint(null);
  }

  function quickPlacePiece(piece: PieceCard) {
    if (showSolution) return;
    if (activeSlotId) {
      placeOrSwapPiece(activeSlotId, piece.id);
      return;
    }
    // Prefer an empty slot matching the piece kind (e.g. member vs class in Singleton)
    const preferredEmpty =
      puzzle.slots.find((s) => !placedPieces[s.id] && s.kind === piece.kind) ||
      puzzle.slots.find((s) => !placedPieces[s.id]);
    if (preferredEmpty) {
      placeOrSwapPiece(preferredEmpty.id, piece.id);
    }
  }

  function handleSlotClick(slot: BlueprintSlot) {
    if (showSolution) return;
    setPopoverRelId("");

    if (selectedPieceId) {
      placeOrSwapPiece(slot.id, selectedPieceId);
      return;
    }

    if (activeSlotId && activeSlotId !== slot.id) {
      const activePiece = placedPieces[activeSlotId];
      const thisPiece = placedPieces[slot.id];
      if (activePiece) {
        placeOrSwapPiece(slot.id, activePiece, activeSlotId);
        return;
      }
      if (thisPiece) {
        placeOrSwapPiece(activeSlotId, thisPiece, slot.id);
        return;
      }
    }

    setActiveSlotId((prev) => (prev === slot.id ? "" : slot.id));
  }

  function handlePieceClick(piece: PieceCard) {
    if (showSolution) return;
    setPopoverRelId("");
    if (activeSlotId) {
      placeOrSwapPiece(activeSlotId, piece.id);
      return;
    }
    setSelectedPieceId((prev) => (prev === piece.id ? "" : piece.id));
  }

  // --- Member mode placement & removal (order-independent inside each class!) ---
  function addChipToBox(boxId: string, chipId: string) {
    if (showSolution) return;
    const next: Record<string, string[] | undefined> = {};
    for (const [bId, list] of Object.entries(placedMembers)) {
      next[bId] = (list || []).filter((id) => id !== chipId);
    }
    next[boxId] = [...(next[boxId] || []), chipId];
    setPlacedMembers(next);
    setSelectedChipId("");
    setHint(null);
    maybeAutoCheckMembers(next);
  }

  function removeChipFromBox(boxId: string, chipId: string) {
    if (showSolution) return;
    const next = {
      ...placedMembers,
      [boxId]: (placedMembers[boxId] || []).filter((id) => id !== chipId),
    };
    setPlacedMembers(next);
    setEvaluation(null);
    setHint(null);
  }

  function handleMemberBoxClick(boxId: string) {
    if (showSolution) return;
    if (selectedChipId) {
      addChipToBox(boxId, selectedChipId);
      setActiveMemberBoxId(boxId);
      return;
    }
    setActiveMemberBoxId((prev) => (prev === boxId ? "" : boxId));
  }

  function handleChipClick(chip: MemberChip) {
    if (showSolution) return;
    if (activeMemberBoxId) {
      addChipToBox(activeMemberBoxId, chip.id);
      return;
    }
    setSelectedChipId((prev) => (prev === chip.id ? "" : chip.id));
  }

  // --- Relations (inline popover right on the diagram!) ---
  function assignRelation(relId: string, kind: UmlRelationKind) {
    if (showSolution || !usesRelations) return;
    const nextRelations = { ...placedRelations, [relId]: kind };
    setPlacedRelations(nextRelations);
    setPopoverRelId("");
    setHint(null);
    maybeAutoCheckBoard(placedPieces, nextRelations);
  }

  function clearRelation(relId: string) {
    if (showSolution) return;
    setPlacedRelations((prev) => ({ ...prev, [relId]: undefined }));
    setPopoverRelId("");
    setEvaluation(null);
    setHint(null);
  }

  // --- Check / Hint / Solution ---
  function handleCheck() {
    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);
    const result = isMemberMode
      ? evaluateMembersPuzzle(puzzle, placedMembers)
      : evaluatePuzzle(puzzle, mode, placedPieces, placedRelations);
    setEvaluation(result);
    setHint(null);
    setPopoverRelId("");
    if (result.complete && ready && !usedSolution) {
      onProgressChange(recordPatternWin(progress, puzzle.id, mode, nextAttempts));
    }
  }

  function handleHint() {
    const target = isMemberMode
      ? nextMemberHintTarget(puzzle, placedMembers)
      : nextHintTarget(puzzle, mode, placedPieces, placedRelations);
    setHint(target);
    if (target?.kind === "relation") setPopoverRelId(target.id);
    if (target?.kind === "slot") setActiveSlotId(target.id);
    if (target?.kind === "member-box") setActiveMemberBoxId(target.id);
  }

  function toggleSolution() {
    setShowSolution((prev) => {
      const next = !prev;
      if (next) setUsedSolution(true);
      return next;
    });
    setPopoverRelId("");
    setHint(null);
  }

  // Keyboard shortcuts: Escape to close/deselect, Delete/Backspace to remove active slot's piece, 1-5 for open relation popover
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) {
        return;
      }
      if (e.key === "Escape") {
        setPopoverRelId("");
        setSelectedPieceId("");
        setSelectedChipId("");
        setActiveSlotId("");
      } else if ((e.key === "Delete" || e.key === "Backspace") && activeSlotId && placedPieces[activeSlotId] && !showSolution) {
        e.preventDefault();
        const next = { ...placedPieces, [activeSlotId]: undefined };
        setPlacedPieces(next);
        setActiveSlotId("");
        setEvaluation(null);
      } else if (popoverRelId && !showSolution && e.key >= "1" && e.key <= "5") {
        const opt = UML_RELATION_OPTIONS[Number(e.key) - 1];
        if (opt) {
          e.preventDefault();
          assignRelation(popoverRelId, opt.kind);
        }
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  // Tray lists
  const placedPieceIds = new Set(
    Object.values(placedPieces).filter((id): id is string => typeof id === "string" && id.length > 0),
  );
  const poolPieces = availablePieces(puzzle, mode);
  const orderedPool = useMemo(() => {
    const map = new Map(poolPieces.map((p) => [p.id, p]));
    const ordered = shuffledOrder.map((id) => map.get(id)).filter((p): p is PieceCard => !!p);
    for (const piece of poolPieces) {
      if (!ordered.some((item) => item.id === piece.id)) ordered.push(piece);
    }
    return ordered;
  }, [poolPieces, shuffledOrder]);
  const trayPieces = orderedPool.filter((piece) => !placedPieceIds.has(piece.id));

  const placedChipIds = new Set(
    Object.values(placedMembers).flatMap((list) => list || []),
  );
  const orderedChips = useMemo(() => {
    const ordered = shuffledChipOrder.map((id) => chipMap.get(id)).filter((c): c is MemberChip => !!c);
    for (const chip of allMemberChips) {
      if (!ordered.some((item) => item.id === chip.id)) ordered.push(chip);
    }
    return ordered;
  }, [allMemberChips, chipMap, shuffledChipOrder]);
  const trayChips = orderedChips.filter((chip) => !placedChipIds.has(chip.id));

  const [vbWidth, vbHeight] = puzzle.viewBox;
  const effectiveEvaluation = showSolution ? null : evaluation;
  const popoverRelation = puzzle.relations.find((r) => r.id === popoverRelId);
  const currentIndex = PATTERN_PUZZLES.findIndex((p) => p.id === puzzle.id);
  const nextPattern = PATTERN_PUZZLES[(currentIndex + 1) % PATTERN_PUZZLES.length];
  const currentRecord = progress.solved[puzzle.id];

  const placedSlotCount = puzzle.slots.filter((s) => !!ownValue(placedPieces, s.id)).length;
  const placedRelCount = puzzle.relations.filter((r) => !!ownValue(placedRelations, r.id)).length;
  const activeSlotHasPiece = !!(activeSlotId && ownValue(placedPieces, activeSlotId));

  let statusInstruction = "";
  if (isMemberMode) {
    const activeBox = targetBoxes.find((b) => b.id === activeMemberBoxId);
    if (selectedChipId) {
      statusInstruction = `Miembro seleccionado: ${chipMap.get(selectedChipId)?.text}. Tocá la clase donde va (el orden dentro de la clase no importa).`;
    } else if (activeBox) {
      statusInstruction = `Clase activa: ${activeBox.name}. Tocá o arrastrá sus atributos y métodos desde la bandeja en cualquier orden.`;
    } else {
      statusInstruction = "Seleccioná una clase del diagrama o arrastrá cada atributo/método hacia su clase (el orden no importa).";
    }
  } else if (selectedPieceId) {
    statusInstruction = `Pieza seleccionada: ${pieceMap.get(selectedPieceId)?.name}. Tocá cualquier casillero para ubicarla o reemplazarla.`;
  } else if (activeSlotHasPiece) {
    const activeName = pieceMap.get(placedPieces[activeSlotId]!)?.name;
    statusInstruction = `Seleccionaste ${activeName}: tocá otro casillero para moverla o intercambiarla, o × para devolverla a la bandeja.`;
  } else if (activeSlotId) {
    statusInstruction = "Casillero activo. Tocá una pieza de la bandeja inferior para colocarla ahí.";
  } else if (usesRelations) {
    statusInstruction = "Arrastrá piezas (podés intercambiarlas entre casilleros) y tocá cada signo (?) sobre las líneas para elegir su flecha UML.";
  } else {
    statusInstruction = "Arrastrá o hacé doble clic en las piezas para armar el patrón. También podés arrastrar entre casilleros para intercambiar.";
  }

  return (
    <div className="study-two-column pg-layout">
      <aside className="study-index study-pattern-index pg-index">
        <h2>Armá los 8 patrones</h2>
        <div className="pg-progress-summary">
          <span>
            {stats.solvedPatterns} / {stats.totalPatterns} patrones armados
          </span>
          <progress
            value={stats.solvedPatterns}
            max={stats.totalPatterns}
            aria-label="Patrones armados"
          />
        </div>
        <label className="study-mobile-pattern-select">
          Patrón
          <select
            aria-label="Seleccionar patrón"
            value={puzzle.id}
            onChange={(e) => onSelectPattern(e.target.value)}
          >
            {PATTERN_PUZZLES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name} ({item.spanishName}) · {item.family}
              </option>
            ))}
          </select>
        </label>
        {FAMILIES.map((family) => (
          <section key={family}>
            <h3>{family}</h3>
            {PATTERN_PUZZLES.filter((item) => item.family === family).map((item) => {
              const rec = progress.solved[item.id];
              const solvedAny = !!(rec?.clases || rec?.miembros || rec?.completo || rec?.examen);
              return (
                <button
                  key={item.id}
                  className={item.id === puzzle.id ? "active" : undefined}
                  onClick={() => onSelectPattern(item.id)}
                >
                  {solvedAny ? <CheckCircle2 size={16} /> : <Puzzle size={16} />}
                  <span className="pg-nav-item">
                    <span>{item.name}</span>
                    <small>{item.spanishName}</small>
                  </span>
                  <span className="pg-nav-badges" aria-hidden="true">
                    {MODE_OPTIONS.map((m) => (
                      <span
                        key={m.id}
                        className={rec?.[m.id] ? "done" : undefined}
                        title={`Modo ${m.label}`}
                      >
                        {m.shortCode}
                      </span>
                    ))}
                  </span>
                </button>
              );
            })}
          </section>
        ))}
      </aside>

      <article className="study-article pg-stage">
        <div className="pg-head">
          <div>
            <p className="study-pattern-family">
              {puzzle.family} · En español: {puzzle.spanishName}
            </p>
            <h1>{puzzle.name}</h1>
          </div>
          <button
            className="btn"
            onClick={() => onOpenPatternSheet(puzzle.id)}
            title="Abrir teoría y diagrama completo de este patrón"
          >
            <BookOpen size={15} />
            Ver ficha UML
          </button>
        </div>
        <p className="study-lead pg-subtitle">{puzzle.subtitle}</p>

        <div className="pg-mode-bar" role="group" aria-label="Modo de dificultad">
          {MODE_OPTIONS.map((opt) => {
            const solvedInMode = !!currentRecord?.[opt.id];
            return (
              <button
                key={opt.id}
                aria-pressed={mode === opt.id}
                onClick={() => changeMode(opt.id)}
              >
                <span>
                  {opt.label}
                  {solvedInMode && <Check size={13} aria-label="Completado" />}
                </span>
                <small>{opt.desc}</small>
              </button>
            );
          })}
        </div>

        <div className="pg-toolbar">
          <p className="pg-instruction">{statusInstruction}</p>
          <div className="pg-toolbar-right">
            <span className="pg-counter">
              {isMemberMode
                ? `Miembros: ${placedChipIds.size}/${allMemberChips.length}`
                : usesRelations
                  ? `Piezas: ${placedSlotCount}/${puzzle.slots.length} · Flechas: ${placedRelCount}/${puzzle.relations.length}`
                  : `Piezas: ${placedSlotCount}/${puzzle.slots.length}`}
            </span>
            <label className="pg-autocheck">
              <input
                type="checkbox"
                checked={autoCheck}
                onChange={(e) => setAutoCheck(e.target.checked)}
              />
              <span>Autocomprobar</span>
            </label>
          </div>
        </div>

        <div className="pg-board-scroll">
          <div
            className="pg-board"
            style={{ aspectRatio: `${vbWidth} / ${vbHeight}` }}
            aria-label={`Tablero del patrón ${puzzle.name}`}
            onClick={(e) => {
              if (e.target === e.currentTarget || (e.target as HTMLElement).classList.contains("pg-overlay")) {
                setPopoverRelId("");
              }
            }}
          >
            <svg
              viewBox={`0 0 ${vbWidth} ${vbHeight}`}
              className="pg-svg"
              aria-hidden="true"
            >
              <defs>
                {(["default", "active", "correct", "incorrect"] as const).map((tone) => (
                  <g key={tone}>
                    <marker
                      id={`pg-inherit-${tone}-${uid}`}
                      viewBox="0 0 12 12"
                      refX="11"
                      refY="6"
                      markerWidth="11"
                      markerHeight="11"
                      orient="auto-start-reverse"
                    >
                      <polygon
                        points="1,1 11,6 1,11"
                        className={`pg-marker-hollow pg-tone-${tone}`}
                      />
                    </marker>
                    <marker
                      id={`pg-open-${tone}-${uid}`}
                      viewBox="0 0 12 12"
                      refX="10"
                      refY="6"
                      markerWidth="10"
                      markerHeight="10"
                      orient="auto-start-reverse"
                    >
                      <polyline
                        points="2,2 10,6 2,10"
                        fill="none"
                        className={`pg-marker-stroke pg-tone-${tone}`}
                      />
                    </marker>
                    <marker
                      id={`pg-diamond-${tone}-${uid}`}
                      viewBox="0 0 16 12"
                      refX="1"
                      refY="6"
                      markerWidth="14"
                      markerHeight="11"
                      orient="auto-start-reverse"
                    >
                      <polygon
                        points="1,6 7.5,1.5 14,6 7.5,10.5"
                        className={`pg-marker-hollow pg-tone-${tone}`}
                      />
                    </marker>
                  </g>
                ))}
              </defs>

              {puzzle.groups?.map((group) => {
                if (isMemberMode && group.kind === "class-frame") return null;
                return group.kind === "class-frame" ? (
                  <g key={group.id} className="pg-group-class">
                    <rect
                      x={group.x}
                      y={group.y}
                      width={group.w}
                      height={group.h}
                      rx="7"
                    />
                    <line
                      x1={group.x}
                      y1={group.y + 34}
                      x2={group.x + group.w}
                      y2={group.y + 34}
                    />
                    {group.dividerY && (
                      <line
                        x1={group.x}
                        y1={group.dividerY}
                        x2={group.x + group.w}
                        y2={group.dividerY}
                        className="pg-compartment-divider"
                      />
                    )}
                    <text
                      x={group.x + group.w / 2}
                      y={group.y + 22}
                      textAnchor="middle"
                    >
                      {group.label}
                    </text>
                  </g>
                ) : (
                  <g key={group.id} className="pg-group-subsystem">
                    <rect
                      x={group.x}
                      y={group.y}
                      width={group.w}
                      height={group.h}
                      rx="10"
                    />
                    <text x={group.x + 16} y={group.y + 24}>
                      {group.label}
                    </text>
                  </g>
                );
              })}

              {puzzle.notes?.map((note) =>
                note.anchorLine ? (
                  <path
                    key={note.id + "-anchor"}
                    d={note.anchorLine}
                    className="pg-note-anchor"
                  />
                ) : null,
              )}

              {puzzle.relations.map((rel) => {
                const chosenKind: UmlRelationKind | "placeholder" =
                  showSolution || !usesRelations
                    ? rel.kind
                    : placedRelations[rel.id] || "placeholder";
                const relEval = effectiveEvaluation?.relationStates[rel.id];
                let tone: VisualTone = "default";
                if (chosenKind === "placeholder") tone = "placeholder";
                if (popoverRelId === rel.id && usesRelations && !showSolution) {
                  tone = "active";
                }
                if (relEval === "correct") tone = "correct";
                if (relEval === "incorrect") tone = "incorrect";

                const markers = relationMarkers(chosenKind, tone, uid);
                const dash = relationStrokeDash(chosenKind);
                return (
                  <g key={rel.id} className={`pg-rel-group pg-tone-${tone}`}>
                    {rel.paths.map((d, idx) => (
                      <path
                        key={idx}
                        d={d}
                        fill="none"
                        strokeDasharray={dash}
                        markerStart={idx === 0 ? markers.markerStart : undefined}
                        markerEnd={markers.markerEnd}
                      />
                    ))}
                  </g>
                );
              })}
            </svg>

            <div className="pg-overlay">
              {puzzle.notes?.map((note) => {
                const lines = dynamicNoteLines(puzzle, note, placedPieces, showSolution);
                return (
                  <div
                    key={note.id}
                    className="pg-note"
                    style={{
                      left: `${(note.x / vbWidth) * 100}%`,
                      top: `${(note.y / vbHeight) * 100}%`,
                      width: `${(note.w / vbWidth) * 100}%`,
                      height: `${(note.h / vbHeight) * 100}%`,
                    }}
                  >
                    {lines.map((line, idx) => (
                      <code key={idx}>{line}</code>
                    ))}
                  </div>
                );
              })}

              {isMemberMode
                ? targetBoxes.map((box) => {
                    const assignedIds = placedMembers[box.id] || [];
                    const assignedChips = assignedIds
                      .map((id) => chipMap.get(id))
                      .filter((c): c is MemberChip => !!c);
                    const attrs = showSolution
                      ? box.attributes
                      : assignedChips.filter((c) => c.memberKind === "attribute");
                    const methods = showSolution
                      ? box.methods
                      : assignedChips.filter((c) => c.memberKind === "method");
                    const boxEval = effectiveEvaluation?.slotStates[box.id];
                    const isHintTarget = hint?.kind === "member-box" && hint.id === box.id;
                    const isSelected = activeMemberBoxId === box.id;
                    const isDropOver = dragOverId === box.id;
                    const expectedTotal = box.attributes.length + box.methods.length;

                    return (
                      <div
                        key={box.id}
                        role="button"
                        tabIndex={showSolution ? -1 : 0}
                        className={[
                          "pg-slot filled pg-member-box",
                          isSelected ? "selected" : "",
                          isDropOver ? "drop-over" : "",
                          boxEval ? boxEval : "",
                          isHintTarget ? "hint-target" : "",
                        ]
                          .filter(Boolean)
                          .join(" ")}
                        style={{
                          left: `${(box.x / vbWidth) * 100}%`,
                          top: `${(box.y / vbHeight) * 100}%`,
                          width: `${(box.w / vbWidth) * 100}%`,
                          height: `${(box.h / vbHeight) * 100}%`,
                        }}
                        aria-label={`Clase ${box.name}: ${assignedChips.length} miembros asignados`}
                        onClick={() => handleMemberBoxClick(box.id)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            handleMemberBoxClick(box.id);
                          }
                        }}
                        onDragOver={(e) => {
                          if (showSolution) return;
                          e.preventDefault();
                          e.dataTransfer.dropEffect = "move";
                          if (dragOverId !== box.id) setDragOverId(box.id);
                        }}
                        onDragLeave={() => {
                          if (dragOverId === box.id) setDragOverId("");
                        }}
                        onDrop={(e) => {
                          if (showSolution) return;
                          e.preventDefault();
                          setDragOverId("");
                          const payload = parseDragPayload(e.dataTransfer);
                          if (payload?.kind === "member" && chipMap.has(payload.chipId)) {
                            addChipToBox(box.id, payload.chipId);
                            setActiveMemberBoxId(box.id);
                          }
                        }}
                      >
                        <div className="pg-uml-box pg-member-box-inner">
                          <div className="pg-uml-head">
                            {box.stereotype && <span className="pg-uml-stereo">{box.stereotype}</span>}
                            <strong className={box.stereotype === "«abstract»" ? "pg-uml-abstract" : undefined}>
                              {box.name}
                            </strong>
                          </div>

                          <div className="pg-member-drop-body">
                            {showSolution ? (
                              <>
                                {attrs.length > 0 && (
                                  <div className="pg-uml-section">
                                    {box.attributes.map((a, i) => (
                                      <span key={i} className={a.isStatic ? "pg-uml-static" : undefined}>
                                        {a.text}
                                      </span>
                                    ))}
                                  </div>
                                )}
                                {methods.length > 0 && (
                                  <div className="pg-uml-section">
                                    {box.methods.map((m, i) => (
                                      <span
                                        key={i}
                                        className={[
                                          m.isStatic ? "pg-uml-static" : "",
                                          m.isAbstract ? "pg-uml-abstract" : "",
                                        ]
                                          .filter(Boolean)
                                          .join(" ") || undefined}
                                      >
                                        {m.text}
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </>
                            ) : assignedChips.length === 0 ? (
                              <span className="pg-member-empty-hint">
                                {expectedTotal === 0
                                  ? "Sin miembros propios"
                                  : `Soltá acá (${expectedTotal})`}
                              </span>
                            ) : (
                              <>
                                {assignedChips.filter((c) => c.memberKind === "attribute").length > 0 && (
                                  <div className="pg-uml-section pg-chip-list">
                                    {assignedChips
                                      .filter((c) => c.memberKind === "attribute")
                                      .map((chip) => {
                                        const cState = effectiveEvaluation?.chipStates?.[chip.id];
                                        return (
                                          <span
                                            key={chip.id}
                                            draggable
                                            onDragStart={(e) => {
                                              e.stopPropagation();
                                              const payload: DragPayload = {
                                                kind: "member",
                                                chipId: chip.id,
                                                fromBoxId: box.id,
                                              };
                                              e.dataTransfer.setData("application/x-uml-pattern", JSON.stringify(payload));
                                              e.dataTransfer.effectAllowed = "move";
                                            }}
                                            className={[
                                              "pg-placed-chip",
                                              chip.isStatic ? "pg-uml-static" : "",
                                              cState ? cState : "",
                                            ]
                                              .filter(Boolean)
                                              .join(" ")}
                                          >
                                            <span>{chip.text}</span>
                                            <button
                                              type="button"
                                              aria-label={`Quitar ${chip.text}`}
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                removeChipFromBox(box.id, chip.id);
                                              }}
                                            >
                                              <X size={10} />
                                            </button>
                                          </span>
                                        );
                                      })}
                                  </div>
                                )}
                                {assignedChips.filter((c) => c.memberKind === "method").length > 0 && (
                                  <div className="pg-uml-section pg-chip-list">
                                    {assignedChips
                                      .filter((c) => c.memberKind === "method")
                                      .map((chip) => {
                                        const cState = effectiveEvaluation?.chipStates?.[chip.id];
                                        return (
                                          <span
                                            key={chip.id}
                                            draggable
                                            onDragStart={(e) => {
                                              e.stopPropagation();
                                              const payload: DragPayload = {
                                                kind: "member",
                                                chipId: chip.id,
                                                fromBoxId: box.id,
                                              };
                                              e.dataTransfer.setData("application/x-uml-pattern", JSON.stringify(payload));
                                              e.dataTransfer.effectAllowed = "move";
                                            }}
                                            className={[
                                              "pg-placed-chip",
                                              chip.isStatic ? "pg-uml-static" : "",
                                              chip.isAbstract ? "pg-uml-abstract" : "",
                                              cState ? cState : "",
                                            ]
                                              .filter(Boolean)
                                              .join(" ")}
                                          >
                                            <span>{chip.text}</span>
                                            <button
                                              type="button"
                                              aria-label={`Quitar ${chip.text}`}
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                removeChipFromBox(box.id, chip.id);
                                              }}
                                            >
                                              <X size={10} />
                                            </button>
                                          </span>
                                        );
                                      })}
                                  </div>
                                )}
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                : puzzle.slots.map((slot) => {
                    const displayedPieceId = showSolution ? slot.pieceId : ownValue(placedPieces, slot.id);
                    const piece = displayedPieceId ? pieceMap.get(displayedPieceId) : undefined;
                    const slotEval = effectiveEvaluation?.slotStates[slot.id];
                    const isHintTarget = hint?.kind === "slot" && hint.id === slot.id;
                    const isTargetSelected = activeSlotId === slot.id;
                    const isSwapCandidate = !!(activeSlotHasPiece && activeSlotId !== slot.id && !selectedPieceId);
                    const isDropOver = dragOverId === slot.id;

                    return (
                      <div
                        key={slot.id}
                        role="button"
                        tabIndex={showSolution ? -1 : 0}
                        draggable={!!piece && !showSolution}
                        className={[
                          "pg-slot",
                          piece ? "filled" : "empty",
                          slot.kind === "member" ? "member" : "class",
                          isTargetSelected ? "selected" : "",
                          isSwapCandidate ? "swap-ready" : "",
                          isDropOver ? "drop-over" : "",
                          slotEval ? slotEval : "",
                          isHintTarget ? "hint-target" : "",
                        ]
                          .filter(Boolean)
                          .join(" ")}
                        style={{
                          left: `${(slot.x / vbWidth) * 100}%`,
                          top: `${(slot.y / vbHeight) * 100}%`,
                          width: `${(slot.w / vbWidth) * 100}%`,
                          height: `${(slot.h / vbHeight) * 100}%`,
                        }}
                        aria-label={
                          piece
                            ? `${slot.roleLabel}: ${piece.name}. Arrastrá o tocá para mover o intercambiar.`
                            : mode === "examen"
                              ? `Casillero ${slot.stepNumber} vacío`
                              : `Casillero ${slot.roleLabel} vacío`
                        }
                        onClick={() => handleSlotClick(slot)}
                        onDoubleClick={() => {
                          if (piece && !showSolution) removePieceFromSlot(slot.id);
                        }}
                        onKeyDown={(e) => {
                          if (showSolution) return;
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            handleSlotClick(slot);
                          } else if ((e.key === "Delete" || e.key === "Backspace") && piece) {
                            e.preventDefault();
                            removePieceFromSlot(slot.id);
                          }
                        }}
                        onDragStart={(e) => {
                          if (!piece || showSolution) return;
                          const payload: DragPayload = {
                            kind: "piece",
                            pieceId: piece.id,
                            fromSlotId: slot.id,
                          };
                          e.dataTransfer.setData("application/x-uml-pattern", JSON.stringify(payload));
                          e.dataTransfer.setData("text/plain", piece.id);
                          e.dataTransfer.effectAllowed = "move";
                          setActiveSlotId(slot.id);
                        }}
                        onDragOver={(e) => {
                          if (showSolution) return;
                          e.preventDefault();
                          e.dataTransfer.dropEffect = "move";
                          if (dragOverId !== slot.id) setDragOverId(slot.id);
                        }}
                        onDragLeave={() => {
                          if (dragOverId === slot.id) setDragOverId("");
                        }}
                        onDrop={(e) => {
                          if (showSolution) return;
                          e.preventDefault();
                          setDragOverId("");
                          const payload = parseDragPayload(e.dataTransfer);
                          if (payload?.kind === "piece" && pieceMap.has(payload.pieceId)) {
                            placeOrSwapPiece(slot.id, payload.pieceId, payload.fromSlotId);
                          }
                        }}
                      >
                        {piece ? (
                          <>
                            <UmlPieceCardContent piece={piece} />
                            {!showSolution && (
                              <button
                                type="button"
                                className="pg-slot-remove"
                                title="Devolver pieza a la bandeja"
                                aria-label={`Quitar ${piece.name}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  removePieceFromSlot(slot.id);
                                }}
                              >
                                {slotEval === "correct" ? (
                                  <Check size={11} />
                                ) : slotEval === "incorrect" ? (
                                  <AlertCircle size={11} />
                                ) : isTargetSelected ? (
                                  <ArrowLeftRight size={11} />
                                ) : (
                                  <X size={11} />
                                )}
                              </button>
                            )}
                          </>
                        ) : (
                          <span className="pg-slot-placeholder">
                            <span className="pg-slot-step">{slot.stepNumber}</span>
                            <span>{mode === "examen" ? "Pieza ?" : slot.roleLabel}</span>
                          </span>
                        )}
                      </div>
                    );
                  })}

              {puzzle.relations.map((rel) => {
                const chosen = placedRelations[rel.id];
                const relEval = effectiveEvaluation?.relationStates[rel.id];
                const isHintTarget = hint?.kind === "relation" && hint.id === rel.id;
                const isOpen = popoverRelId === rel.id;

                if (!usesRelations || showSolution) {
                  return (
                    <span
                      key={rel.id + "-badge"}
                      className="pg-rel-badge readonly"
                      style={{
                        left: `${(rel.badgeX / vbWidth) * 100}%`,
                        top: `${(rel.badgeY / vbHeight) * 100}%`,
                      }}
                    >
                      {rel.label || RELATION_LABELS[rel.kind]}
                    </span>
                  );
                }

                return (
                  <button
                    key={rel.id + "-badge"}
                    type="button"
                    aria-expanded={isOpen}
                    className={[
                      "pg-rel-badge",
                      chosen ? "assigned" : "unassigned",
                      isOpen ? "active" : "",
                      relEval ? relEval : "",
                      isHintTarget ? "hint-target" : "",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    style={{
                      left: `${(rel.badgeX / vbWidth) * 100}%`,
                      top: `${(rel.badgeY / vbHeight) * 100}%`,
                    }}
                    aria-label={`Conexión ${rel.label || rel.id}: ${chosen ? RELATION_LABELS[chosen] : "sin elegir"}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setPopoverRelId((prev) => (prev === rel.id ? "" : rel.id));
                    }}
                  >
                    {chosen ? RELATION_LABELS[chosen] : `? ${rel.label || ""}`.trim()}
                  </button>
                );
              })}

              {popoverRelation && usesRelations && !showSolution && (() => {
                const openAbove = popoverRelation.badgeY > vbHeight * 0.45;
                const alignLeft = popoverRelation.badgeX < vbWidth * 0.34;
                const alignRight = popoverRelation.badgeX > vbWidth * 0.66;
                const leftPct = (popoverRelation.badgeX / vbWidth) * 100;
                const topPct = (popoverRelation.badgeY / vbHeight) * 100;
                const hTransform = alignLeft ? "0%" : alignRight ? "-100%" : "-50%";
                const vTransform = openAbove ? "calc(-100% - 18px)" : "18px";

                return (
                  <div
                    className="pg-rel-popover"
                    role="dialog"
                    aria-label={`Elegir flecha UML para ${popoverRelation.label || popoverRelation.id}`}
                    style={{
                      left: `${leftPct}%`,
                      top: `${topPct}%`,
                      transform: `translate(${hTransform}, ${vTransform})`,
                    }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="pg-rel-popover-head">
                      <span>Vínculo: <strong>{popoverRelation.label || "conexión"}</strong></span>
                      <button
                        type="button"
                        aria-label="Cerrar selector de flecha"
                        onClick={() => setPopoverRelId("")}
                      >
                        <X size={13} />
                      </button>
                    </div>
                    <div className="pg-rel-popover-list">
                      {UML_RELATION_OPTIONS.map((opt, idx) => {
                        const selected = placedRelations[popoverRelation.id] === opt.kind;
                        return (
                          <button
                            key={opt.kind}
                            type="button"
                            className={selected ? "selected" : undefined}
                            onClick={() => assignRelation(popoverRelation.id, opt.kind)}
                          >
                            <kbd>{idx + 1}</kbd>
                            <RelationGlyph kind={opt.kind} />
                            <span>
                              <strong>{opt.label}</strong>
                              <small>{opt.short}</small>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    {placedRelations[popoverRelation.id] && (
                      <button
                        type="button"
                        className="pg-rel-clear"
                        onClick={() => clearRelation(popoverRelation.id)}
                      >
                        Quitar flecha elegida
                      </button>
                    )}
                  </div>
                );
              })()}
            </div>
          </div>
        </div>

        <section
          className={["pg-tray", trayDragOver ? "drop-over" : ""].filter(Boolean).join(" ")}
          aria-label="Piezas disponibles"
          onDragOver={(e) => {
            if (showSolution) return;
            e.preventDefault();
            if (!trayDragOver) setTrayDragOver(true);
          }}
          onDragLeave={() => setTrayDragOver(false)}
          onDrop={(e) => {
            if (showSolution) return;
            e.preventDefault();
            setTrayDragOver(false);
            const payload = parseDragPayload(e.dataTransfer);
            if (payload?.kind === "piece" && payload.fromSlotId) {
              removePieceFromSlot(payload.fromSlotId);
            } else if (payload?.kind === "member" && payload.fromBoxId) {
              removeChipFromBox(payload.fromBoxId, payload.chipId);
            }
          }}
        >
          <div className="pg-tray-head">
            <div>
              <h2>{isMemberMode ? "Atributos y métodos disponibles" : "Piezas disponibles"}</h2>
              <p>
                {isMemberMode
                  ? trayChips.length === 0
                    ? "Todos los atributos y métodos están ubicados."
                    : `${trayChips.length} miembro${trayChips.length === 1 ? "" : "s"} para asignar · El orden en que pongas los métodos no importa`
                  : trayPieces.length === 0
                    ? "Todas las piezas del tablero están ubicadas. Podés arrastrarlas entre casilleros para intercambiarlas."
                    : `${trayPieces.length} pieza${trayPieces.length === 1 ? "" : "s"} para ubicar · Doble clic para ubicar rápido`}
                {mode === "examen" && " · Incluye distractores"}
              </p>
            </div>
          </div>

          {isMemberMode ? (
            trayChips.length > 0 && (
              <div className="pg-chip-tray">
                {trayChips.map((chip) => {
                  const isSelected = selectedChipId === chip.id;
                  return (
                    <button
                      key={chip.id}
                      type="button"
                      draggable={!showSolution}
                      disabled={showSolution}
                      aria-pressed={isSelected}
                      className={[
                        "pg-member-chip",
                        chip.memberKind === "attribute" ? "attr" : "method",
                        isSelected ? "selected" : "",
                      ]
                        .filter(Boolean)
                        .join(" ")}
                      onClick={() => handleChipClick(chip)}
                      onDragStart={(e) => {
                        const payload: DragPayload = { kind: "member", chipId: chip.id };
                        e.dataTransfer.setData("application/x-uml-pattern", JSON.stringify(payload));
                        e.dataTransfer.effectAllowed = "move";
                        setSelectedChipId(chip.id);
                      }}
                    >
                      <span className="pg-chip-tag">
                        {chip.memberKind === "attribute" ? "atr" : "mét"}
                      </span>
                      <code
                        className={[
                          chip.isStatic ? "pg-uml-static" : "",
                          chip.isAbstract ? "pg-uml-abstract" : "",
                        ]
                          .filter(Boolean)
                          .join(" ") || undefined}
                      >
                        {chip.text}
                      </code>
                    </button>
                  );
                })}
              </div>
            )
          ) : (
            trayPieces.length > 0 && (
              <div className="pg-tray-grid">
                {trayPieces.map((piece) => {
                  const isSelected = selectedPieceId === piece.id;
                  return (
                    <button
                      key={piece.id}
                      type="button"
                      draggable={!showSolution}
                      disabled={showSolution}
                      aria-pressed={isSelected}
                      className={["pg-piece", isSelected ? "selected" : ""].filter(Boolean).join(" ")}
                      onClick={() => handlePieceClick(piece)}
                      onDoubleClick={() => quickPlacePiece(piece)}
                      onDragStart={(e) => {
                        const payload: DragPayload = { kind: "piece", pieceId: piece.id };
                        e.dataTransfer.setData("application/x-uml-pattern", JSON.stringify(payload));
                        e.dataTransfer.setData("text/plain", piece.id);
                        e.dataTransfer.effectAllowed = "move";
                        setSelectedPieceId(piece.id);
                      }}
                    >
                      <UmlPieceCardContent piece={piece} compact />
                      {mode !== "examen" && <p className="pg-piece-summary">{piece.summary}</p>}
                    </button>
                  );
                })}
              </div>
            )
          )}
        </section>

        <div className="pg-actions">
          <button
            type="button"
            className="btn primary"
            disabled={showSolution}
            onClick={handleCheck}
          >
            <Check size={16} />
            Comprobar armado
          </button>
          <button
            type="button"
            className="btn"
            disabled={showSolution}
            onClick={handleHint}
          >
            <Lightbulb size={16} />
            Pista
          </button>
          <button type="button" className="btn" onClick={toggleSolution}>
            {showSolution ? <EyeOff size={16} /> : <Eye size={16} />}
            {showSolution ? "Volver a mi intento" : "Ver solución"}
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => resetBoard(puzzle, mode)}
          >
            <RotateCcw size={16} />
            Reiniciar
          </button>
        </div>

        {hint && !showSolution && (
          <div className="study-hint pg-hint-box" role="status">
            <Lightbulb size={16} />
            <div>
              <strong>Pista · {hint.title}</strong>
              <p>{hint.text}</p>
            </div>
          </div>
        )}

        {showSolution && (
          <div className="pg-feedback solution" role="status">
            <strong>Solución completa de {puzzle.name} ({puzzle.spanishName})</strong>
            <p>{puzzle.takeaway}</p>
          </div>
        )}

        {effectiveEvaluation && (
          <div
            className={["pg-feedback", effectiveEvaluation.complete ? "ok" : "error"].join(" ")}
            role="status"
            aria-live="polite"
          >
            {effectiveEvaluation.complete ? (
              <>
                <div className="pg-feedback-title">
                  <Trophy size={19} />
                  <strong>
                    ¡Patrón {puzzle.name} completado en modo {MODE_OPTIONS.find((m) => m.id === mode)?.label}!
                    {usedSolution ? " (con vista de solución)" : ""}
                  </strong>
                </div>
                <p>{puzzle.takeaway}</p>
                <div className="pg-feedback-next">
                  {mode === "clases" && (
                    <button type="button" className="btn" onClick={() => changeMode("miembros")}>
                      <Sparkles size={15} />
                      Armar sus miembros
                    </button>
                  )}
                  {(mode === "clases" || mode === "miembros") && (
                    <button type="button" className="btn" onClick={() => changeMode("completo")}>
                      Probar modo Completo
                      <ArrowRight size={15} />
                    </button>
                  )}
                  {mode === "completo" && (
                    <button type="button" className="btn" onClick={() => changeMode("examen")}>
                      Probar modo Examen
                      <ArrowRight size={15} />
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn primary"
                    onClick={() => onSelectPattern(nextPattern.id)}
                  >
                    Siguiente patrón: {nextPattern.name}
                    <ArrowRight size={15} />
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="pg-feedback-title">
                  <AlertCircle size={19} />
                  <strong>
                    {isMemberMode
                      ? `Miembros correctos: ${effectiveEvaluation.correctSlots}/${effectiveEvaluation.totalSlots}`
                      : `Piezas correctas: ${effectiveEvaluation.correctSlots}/${effectiveEvaluation.totalSlots}`}
                    {usesRelations &&
                      ` · Flechas correctas: ${effectiveEvaluation.correctRelations}/${effectiveEvaluation.totalRelations}`}
                  </strong>
                </div>
                <ul>
                  {effectiveEvaluation.feedback.map((line, idx) => (
                    <li key={idx}>{line}</li>
                  ))}
                </ul>
              </>
            )}
          </div>
        )}
      </article>
    </div>
  );
}
