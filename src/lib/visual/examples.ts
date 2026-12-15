/**
 * Realistic CBSE Class 10 Science demonstration examples for the Visual
 * Encoding Engine.
 *
 * Each example is built from structured facts with exact textbook terminology
 * and source references, ready to be encoded into a distinctive visual
 * composition. These demonstrate that different types of information get
 * different visual structures.
 */

import type { AIFact } from "@/lib/db";
import type { VisualStructure } from "@/lib/visual/types";

export interface VisualExample {
  id: string;
  chapter: string;
  subject: string;
  structure: VisualStructure;
  description: string;
  facts: AIFact[];
}

export const visualExamples: VisualExample[] = [
  {
    id: "chemical-reactions",
    chapter: "Chemical Reactions and Equations",
    subject: "CBSE Class 10 Science · Chapter 1",
    structure: "concept-map",
    description:
      "How different reaction types relate to one another, with exact terms preserved.",
    facts: [
      {
        id: "ex-1",
        type: "concept",
        text: "Chemical reaction",
        pageNumber: 6,
        sectionReference: "1.1",
        sourceText: "A chemical reaction is a process in which new substances with new properties are formed.",
      },
      {
        id: "ex-2",
        type: "definition",
        text: "Combination reaction",
        pageNumber: 8,
        sectionReference: "1.2.1",
        sourceText: "A reaction in which two or more substances combine to form a single new substance.",
      },
      {
        id: "ex-3",
        type: "definition",
        text: "Decomposition reaction",
        pageNumber: 9,
        sectionReference: "1.2.2",
        sourceText: "A reaction in which a single compound breaks down into two or more simpler substances.",
      },
      {
        id: "ex-4",
        type: "definition",
        text: "Displacement reaction",
        pageNumber: 10,
        sectionReference: "1.2.3",
        sourceText: "A reaction in which a more reactive element displaces a less reactive element from its compound.",
      },
      {
        id: "ex-5",
        type: "fact",
        text: "Iron nails become brownish-red when dipped in copper sulphate solution",
        pageNumber: 11,
        sectionReference: "1.2.3",
        sourceText: "Iron displaces copper from copper sulphate solution, forming iron sulphate and copper metal.",
      },
      {
        id: "ex-6",
        type: "example",
        text: "CaCO3 → CaO + CO2 on heating",
        pageNumber: 9,
        sectionReference: "1.2.2",
        sourceText: "Calcium carbonate decomposes on heating into calcium oxide and carbon dioxide.",
      },
    ],
  },
  {
    id: "life-processes",
    chapter: "Life Processes",
    subject: "CBSE Class 10 Science · Chapter 6",
    structure: "hierarchy",
    description:
      "The life processes organised as a hierarchy, from nutrition to excretion.",
    facts: [
      {
        id: "ex-7",
        type: "concept",
        text: "Life processes",
        pageNumber: 95,
        sectionReference: "6.1",
        sourceText: "The maintenance functions of living organisms must go on even when they are resting or sleeping.",
      },
      {
        id: "ex-8",
        type: "terminology",
        text: "Autotrophic nutrition",
        pageNumber: 97,
        sectionReference: "6.2.1",
        sourceText: "Nutrition in which organisms make their own food from simple inorganic materials like carbon dioxide and water.",
      },
      {
        id: "ex-9",
        type: "terminology",
        text: "Heterotrophic nutrition",
        pageNumber: 100,
        sectionReference: "6.2.2",
        sourceText: "Nutrition in which organisms obtain food from other organisms.",
      },
      {
        id: "ex-10",
        type: "terminology",
        text: "Photosynthesis",
        pageNumber: 97,
        sectionReference: "6.2.1",
        sourceText: "The process by which green plants synthesise food from carbon dioxide and water using sunlight and chlorophyll.",
      },
      {
        id: "ex-11",
        type: "fact",
        text: "Chlorophyll is essential for photosynthesis",
        pageNumber: 98,
        sectionReference: "6.2.1",
        sourceText: "Experiments with variegated leaves show that only the green parts containing chlorophyll photosynthesise.",
      },
      {
        id: "ex-12",
        type: "definition",
        text: "Respiration",
        pageNumber: 103,
        sectionReference: "6.3",
        sourceText: "The biochemical process by which food is oxidised to release energy.",
      },
    ],
  },
  {
    id: "reflection-of-light",
    chapter: "Light – Reflection and Refraction",
    subject: "CBSE Class 10 Science · Chapter 10",
    structure: "illustration",
    description:
      "Labelled parts of reflection, arranged like a scientific diagram.",
    facts: [
      {
        id: "ex-13",
        type: "terminology",
        text: "Incident ray",
        pageNumber: 168,
        sectionReference: "10.2",
        sourceText: "The ray of light that falls on the mirror surface.",
      },
      {
        id: "ex-14",
        type: "terminology",
        text: "Reflected ray",
        pageNumber: 168,
        sectionReference: "10.2",
        sourceText: "The ray of light that bounces back from the mirror surface.",
      },
      {
        id: "ex-15",
        type: "terminology",
        text: "Normal",
        pageNumber: 168,
        sectionReference: "10.2",
        sourceText: "A line drawn perpendicular to the mirror surface at the point of incidence.",
      },
      {
        id: "ex-16",
        type: "definition",
        text: "Angle of incidence",
        pageNumber: 168,
        sectionReference: "10.2",
        sourceText: "The angle between the incident ray and the normal.",
      },
      {
        id: "ex-17",
        type: "definition",
        text: "Angle of reflection",
        pageNumber: 168,
        sectionReference: "10.2",
        sourceText: "The angle between the reflected ray and the normal.",
      },
      {
        id: "ex-18",
        type: "fact",
        text: "Angle of incidence equals angle of reflection",
        pageNumber: 168,
        sectionReference: "10.2",
        sourceText: "The first law of reflection states that the angle of incidence is equal to the angle of reflection.",
      },
    ],
  },
  {
    id: "periodic-classification",
    chapter: "Periodic Classification of Elements",
    subject: "CBSE Class 10 Science · Chapter 5",
    structure: "relationship-map",
    description:
      "How elements relate to one another across groups and periods.",
    facts: [
      {
        id: "ex-19",
        type: "concept",
        text: "Periodic table",
        pageNumber: 82,
        sectionReference: "5.2",
        sourceText: "A tabular arrangement of elements in rows called periods and columns called groups.",
      },
      {
        id: "ex-20",
        type: "terminology",
        text: "Groups",
        pageNumber: 82,
        sectionReference: "5.2",
        sourceText: "The vertical columns in the periodic table.",
      },
      {
        id: "ex-21",
        type: "terminology",
        text: "Periods",
        pageNumber: 82,
        sectionReference: "5.2",
        sourceText: "The horizontal rows in the periodic table.",
      },
      {
        id: "ex-22",
        type: "fact",
        text: "Elements in the same group have similar chemical properties",
        pageNumber: 84,
        sectionReference: "5.2.2",
        sourceText: "This is because they have the same number of valence electrons.",
      },
      {
        id: "ex-23",
        type: "fact",
        text: "Valency remains the same down a group",
        pageNumber: 85,
        sectionReference: "5.2.2",
        sourceText: "Valency is determined by valence electrons, which stay constant within a group.",
      },
    ],
  },
];

export function exampleFacts(exampleId: string): AIFact[] | undefined {
  return visualExamples.find((e) => e.id === exampleId)?.facts;
}

export function exampleById(exampleId: string): VisualExample | undefined {
  return visualExamples.find((e) => e.id === exampleId);
}
