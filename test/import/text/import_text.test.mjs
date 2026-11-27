import {test, describe} from "node:test"
import assert from "node:assert/strict";

import { importText } from "../../../src/document/import/text.js";
import { createElem, createText, elemFind } from "../../../src/document/xmljs/elemutil.js";
import { getStoryRoot } from "../../../src/document/xmljs/load.js";

//-----------------------------------------------------------------------------
// Text import tests
//-----------------------------------------------------------------------------

describe("Text import tests", {concurrency: false}, () => {

  //---------------------------------------------------------------------------

  test("PlainText", () => {
    const acts = doImport("First paragraph.\n\nSecond paragraph.", {
      linebreak: "double",
    });

    assert.equal(acts.length, 1);
    assert.equal(actName(acts[0]), "");
    assert.equal(chapterName(acts[0], 0), "");
    assert.equal(sceneName(acts[0], 0, 0), "");
    assert.deepEqual(paragraphTexts(acts[0], 0, 0), [
      "First paragraph.",
      "Second paragraph.",
    ]);
  })

  //---------------------------------------------------------------------------

  test("Linebreak settings control paragraph splitting without prefixes", () => {
    const content = "First line.\r\nSecond line.\r\n\r\nThird paragraph.";
    const expected = paragraphs => ({
      elements: [createElem("story", {format: "mawe", version: "4"}, [
        {
          type: "element", name: "body",
          elements: [createElem("act", {name: ""}, [
            createElem("chapter", {name: ""}, [
              createElem("scene", {name: ""}, paragraphs.map(text =>
                createElem("p", {}, [createText(text)]))),
            ]),
          ])],
        },
      ])],
    });

    const double = expected(["First line. Second line.", "Third paragraph."]);
    assert.deepEqual(importText(content, {linebreak: "double"}), double);
    assert.deepEqual(importText(content), double, "Default is double linebreaks");
    assert.deepEqual(importText(content, {linebreak: "single"}), expected([
      "First line.", "Second line.", "", "Third paragraph.",
    ]));
  })

  //---------------------------------------------------------------------------

  test("Prefixes split the hierarchy only at the start of a paragraph", () => {
    const content = [
      "Before the first act.",
      "ACT One",
      "Before the first chapter.",
      "Chapter One",
      "Before the first scene.",
      "Scene One",
      "An act, chapter or scene inside text does not split it.",
      "SCENE Two",
      "Second scene.",
      "CHAPTER Two",
      "Another chapter.",
      "Act Two",
      "Last act.",
    ].join("\n\n");

    assert.deepEqual(doImport(content, {
      actprefix: "act", chapterprefix: "chapter", sceneprefix: "scene",
    }), [
      createElem("act", {name: ""}, [
        createElem("chapter", {name: ""}, [
          createElem("scene", {name: ""}, [createElem("p", {}, [createText("Before the first act.")])]),
        ]),
      ]),
      createElem("act", {name: "ACT One"}, [
        createElem("chapter", {name: ""}, [
          createElem("scene", {name: ""}, [createElem("p", {}, [createText("Before the first chapter.")])]),
        ]),
        createElem("chapter", {name: "Chapter One"}, [
          createElem("scene", {name: ""}, [createElem("p", {}, [createText("Before the first scene.")])]),
          createElem("scene", {name: "Scene One"}, [
            createElem("p", {}, [createText("An act, chapter or scene inside text does not split it.")]),
          ]),
          createElem("scene", {name: "SCENE Two"}, [createElem("p", {}, [createText("Second scene.")])]),
        ]),
        createElem("chapter", {name: "CHAPTER Two"}, [
          createElem("scene", {name: ""}, [createElem("p", {}, [createText("Another chapter.")])]),
        ]),
      ]),
      createElem("act", {name: "Act Two"}, [
        createElem("chapter", {name: ""}, [
          createElem("scene", {name: ""}, [createElem("p", {}, [createText("Last act.")])]),
        ]),
      ]),
    ]);
  })
})

//-----------------------------------------------------------------------------
// Helper functions
//-----------------------------------------------------------------------------

function doImport(content, settings) {
  const tree = importText(content, settings);
  //console.log("Imported tree:", JSON.stringify(tree, null, 2));
  const root = getStoryRoot(tree);
  const body = elemFind(root, "body");
  return body.elements;
}

function actName(act) {
  return act.attributes.name;
}

function chapterName(act, index) {
  return act.elements[index].attributes.name;
}

function sceneName(act, chapterIndex, sceneIndex) {
  return act.elements[chapterIndex].elements[sceneIndex].attributes.name;
}

function paragraphTexts(act, chapterIndex, sceneIndex) {
  return act.elements[chapterIndex].elements[sceneIndex].elements.map(paragraphText);
}

function paragraphText(paragraph) {
  return paragraph.elements.map(elem => elem.text).join("");
}
