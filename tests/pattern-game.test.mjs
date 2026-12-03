import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  availablePieces,
  emptyGameProgress,
  evaluateMembersPuzzle,
  evaluatePuzzle,
  extractMemberChips,
  gameCompletion,
  getPatternPuzzle,
  memberSignature,
  memberTargets,
  nextHintTarget,
  nextMemberHintTarget,
  parseGameProgress,
  PATTERN_PUZZLES,
  recordPatternWin,
  shufflePieces,
  UML_RELATION_OPTIONS,
} from "../lib/pattern-game.ts";

const studyData = JSON.parse(readFileSync(new URL("../lib/study-data.json", import.meta.url), "utf8"));

function rectsOverlap(a, b) {
  return !(
    a.x + a.w <= b.x ||
    b.x + b.w <= a.x ||
    a.y + a.h <= b.y ||
    b.y + b.h <= a.y
  );
}

test("all 8 IS II design patterns exist in PATTERN_PUZZLES with Spanish names and valid takeaways", () => {
  const expectedIds = studyData.patterns.map((p) => p.id);
  assert.deepEqual(
    PATTERN_PUZZLES.map((p) => p.id),
    expectedIds,
  );
  for (const puzzle of PATTERN_PUZZLES) {
    assert.ok(puzzle.spanishName.trim().length > 2, puzzle.id);
    assert.ok(puzzle.subtitle.trim().length > 10, puzzle.id);
    assert.ok(puzzle.takeaway.trim().length > 20, puzzle.id);
    assert.ok(["Creacional", "Estructural", "Comportamiento"].includes(puzzle.family), puzzle.id);
  }
});

test("puzzle geometry, slot targets, relation types and distractors are consistent and non-overlapping", () => {
  const validRelKinds = new Set(UML_RELATION_OPTIONS.map((o) => o.kind));
  for (const puzzle of PATTERN_PUZZLES) {
    const [vbW, vbH] = puzzle.viewBox;
    const pieceMap = new Map(puzzle.pieces.map((p) => [p.id, p]));
    assert.equal(pieceMap.size, puzzle.pieces.length, puzzle.id);

    for (const slot of puzzle.slots) {
      assert.ok(slot.x >= 0 && slot.y >= 0, `${puzzle.id}:${slot.id}`);
      assert.ok(slot.x + slot.w <= vbW && slot.y + slot.h <= vbH, `${puzzle.id}:${slot.id} out of viewBox`);
      const canonical = pieceMap.get(slot.pieceId);
      assert.ok(canonical && !canonical.distractor, `${puzzle.id}:${slot.id} invalid canonical piece`);
      for (const acceptedId of slot.accepts || [slot.pieceId]) {
        const accepted = pieceMap.get(acceptedId);
        assert.ok(accepted && !accepted.distractor, `${puzzle.id}:${slot.id} invalid accepted piece`);
      }
    }

    for (let i = 0; i < puzzle.slots.length; i++) {
      for (let j = i + 1; j < puzzle.slots.length; j++) {
        assert.equal(
          rectsOverlap(puzzle.slots[i], puzzle.slots[j]),
          false,
          `${puzzle.id}: slots ${puzzle.slots[i].id} and ${puzzle.slots[j].id} overlap`,
        );
      }
    }

    for (const rel of puzzle.relations) {
      assert.ok(validRelKinds.has(rel.kind), `${puzzle.id}:${rel.id}`);
      assert.ok(rel.paths.length >= 1, `${puzzle.id}:${rel.id}`);
      assert.ok(
        rel.badgeX >= 0 && rel.badgeX <= vbW && rel.badgeY >= 0 && rel.badgeY <= vbH,
        `${puzzle.id}:${rel.id} badge out of bounds`,
      );
    }

    const distractors = puzzle.pieces.filter((p) => p.distractor);
    assert.ok(distractors.length >= 2, `${puzzle.id} needs at least 2 distractors`);
    for (const d of distractors) {
      assert.ok(d.distractorReason && d.distractorReason.length > 20, `${puzzle.id}:${d.id}`);
    }

    assert.equal(
      availablePieces(puzzle, "clases").some((p) => p.distractor),
      false,
      puzzle.id,
    );
    assert.equal(availablePieces(puzzle, "examen").length, puzzle.pieces.length, puzzle.id);
  }
});

test("evaluatePuzzle accepts swapped method order in Singleton and symmetric siblings/variants", () => {
  // Singleton: empty object must report 0 correct slots (no Object.prototype key leakage)
  const singleton = getPatternPuzzle("singleton");
  assert.equal(evaluatePuzzle(singleton, "clases", {}, {}).correctSlots, 0);

  // Singleton: putting obtenerInstancia() above -Singleton() is 100% valid!
  const swappedSingleton = {
    cliente: "cliente",
    instancia: "instancia",
    ctorPrivado: "obtener",
    obtener: "ctorPrivado",
  };
  assert.equal(evaluatePuzzle(singleton, "clases", swappedSingleton, {}).complete, true);

  // Factory Method: swapping both creators AND products is 100% valid!
  const factory = getPatternPuzzle("factory");
  const allCorrect = Object.fromEntries(factory.slots.map((s) => [s.id, s.pieceId]));
  const swappedFactory = {
    ...allCorrect,
    creadorA: "creadorB",
    creadorB: "creadorA",
    productoA: "productoB",
    productoB: "productoA",
  };
  const factoryRels = Object.fromEntries(factory.relations.map((r) => [r.id, r.kind]));
  assert.equal(evaluatePuzzle(factory, "completo", swappedFactory, factoryRels).complete, true);

  // Abstract Factory: swapping Variant 1 <-> Variant 2 AND Column A <-> Column B consistently passes!
  const abs = getPatternPuzzle("abstract");
  const swappedAbstract = {
    fabricaAbstracta: "fabricaAbstracta",
    cliente: "cliente",
    fabrica1: "fabrica2",
    fabrica2: "fabrica1",
    productoA: "productoB",
    productoB: "productoA",
    productoA1: "productoB2",
    productoB1: "productoA2",
    productoA2: "productoB1",
    productoB2: "productoA1",
  };
  assert.equal(evaluatePuzzle(abs, "clases", swappedAbstract, {}).complete, true);

  // Inconsistent variant mix in Abstract Factory fails cleanly.
  const brokenAbstract = { ...swappedAbstract, productoA1: "productoB1", productoA2: "productoB2" };
  assert.equal(evaluatePuzzle(abs, "clases", brokenAbstract, {}).complete, false);

  // Wrong relation fails completo mode.
  const wrongRels = { ...factoryRels, "rel-creadores": "implementation" };
  const relFail = evaluatePuzzle(factory, "completo", swappedFactory, wrongRels);
  assert.equal(relFail.complete, false);
  assert.equal(relFail.relationStates["rel-creadores"], "incorrect");
  assert.ok(relFail.feedback.some((msg) => msg.includes("Implementación")));

  // Distractor in examen mode is flagged with its distractorReason.
  const withDistractor = { ...allCorrect, creador: "fabricaGlobal" };
  const distractorEval = evaluatePuzzle(factory, "examen", withDistractor, factoryRels);
  assert.equal(distractorEval.complete, false);
  assert.equal(distractorEval.slotStates.creador, "incorrect");
  assert.ok(distractorEval.feedback.some((msg) => msg.includes("FabricaGlobal")));
});

test("evaluateMembersPuzzle is completely order-independent and interchangeable for shared signatures", () => {
  for (const puzzle of PATTERN_PUZZLES) {
    const targets = memberTargets(puzzle);
    const chips = extractMemberChips(puzzle);
    // Reverse pool so shared signatures (e.g. + hacerAlgo() or + ejecutar()) come from different classes!
    const pool = [...chips].reverse();
    const placed = {};

    for (const box of targets) {
      const boxList = [];
      // Insert methods BEFORE attributes and in reverse order to prove order never matters!
      for (const method of [...box.methods].reverse()) {
        const sig = memberSignature("method", method.text);
        const idx = pool.findIndex((c) => c.signature === sig);
        assert.notEqual(idx, -1, `${puzzle.id}:${box.id}:${sig}`);
        boxList.push(pool.splice(idx, 1)[0].id);
      }
      for (const attr of [...box.attributes].reverse()) {
        const sig = memberSignature("attribute", attr.text);
        const idx = pool.findIndex((c) => c.signature === sig);
        assert.notEqual(idx, -1, `${puzzle.id}:${box.id}:${sig}`);
        boxList.push(pool.splice(idx, 1)[0].id);
      }
      placed[box.id] = boxList;
    }

    const res = evaluateMembersPuzzle(puzzle, placed);
    assert.equal(res.complete, true, puzzle.id);
    assert.equal(nextMemberHintTarget(puzzle, placed), null, puzzle.id);
  }

  // Dropping a method into Cliente (which expects 0 members in observer) flags just that chip!
  const obs = getPatternPuzzle("observer");
  const obsChips = extractMemberChips(obs);
  const wrongPlacement = { cliente: [obsChips[0].id] };
  const wrongRes = evaluateMembersPuzzle(obs, wrongPlacement);
  assert.equal(wrongRes.complete, false);
  assert.equal(wrongRes.chipStates[obsChips[0].id], "incorrect");
  const hint = nextMemberHintTarget(obs, wrongPlacement);
  assert.equal(hint?.kind, "member-box");
  assert.equal(hint?.id, "cliente");
});

test("nextHintTarget, shufflePieces and progress persistence work reliably across all 4 modes", () => {
  const observer = getPatternPuzzle("observer");
  const shuffled = shufflePieces(availablePieces(observer, "clases"), () => 0.25);
  assert.equal(shuffled.length, availablePieces(observer, "clases").length);

  const firstHint = nextHintTarget(observer, "completo", {}, {});
  assert.equal(firstHint?.kind, "slot");
  assert.equal(firstHint?.id, observer.slots[0].id);

  const allSlots = Object.fromEntries(observer.slots.map((s) => [s.id, s.pieceId]));
  const relHint = nextHintTarget(observer, "completo", allSlots, {});
  assert.equal(relHint?.kind, "relation");
  assert.equal(relHint?.id, observer.relations[0].id);

  const allRels = Object.fromEntries(observer.relations.map((r) => [r.id, r.kind]));
  assert.equal(nextHintTarget(observer, "completo", allSlots, allRels), null);

  let progress = emptyGameProgress();
  progress = recordPatternWin(progress, "observer", "clases", 3);
  progress = recordPatternWin(progress, "observer", "miembros", 2);
  progress = recordPatternWin(progress, "observer", "completo", 1);
  const parsed = parseGameProgress({
    version: 1,
    solved: {
      ...progress.solved,
      unknownPattern: { clases: true, miembros: true, completo: true, examen: true },
    },
  });
  assert.equal(parsed.solved.unknownPattern, undefined);
  assert.equal(parsed.solved.observer.clases, true);
  assert.equal(parsed.solved.observer.miembros, true);
  assert.equal(parsed.solved.observer.completo, true);
  assert.equal(parsed.solved.observer.examen, false);
  assert.equal(parsed.solved.observer.bestAttempts, 1);

  const stats = gameCompletion(parsed);
  assert.equal(stats.solvedPatterns, 1);
  assert.equal(stats.totalPatterns, 8);
  assert.equal(stats.totalModesSolved, 3);
  assert.equal(stats.maxModes, 32);
});
