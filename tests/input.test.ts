import { expect, mock, test } from "bun:test";
import { createViewerInput } from "../src/case/input";

function setup(captured: boolean) {
  const target = document.createElement("div");
  target.hasPointerCapture = () => captured;
  const calls = {
    onGrab() {},
    onTurn: mock(),
    onPitch() {},
    onRelease: mock(),
  };
  createViewerInput(target, calls as never);
  const fire = (type: string, pointerId: number, clientX: number) =>
    target.dispatchEvent(
      new PointerEvent(type, { pointerId, clientX, pointerType: "touch" })
    );
  return { ...calls, target, fire };
}

test("a second finger neither turns the case nor ends the drag", () => {
  const { fire, onTurn, onRelease } = setup(true);
  fire("pointerdown", 1, 0);
  fire("pointerdown", 2, 250);
  fire("pointermove", 2, 280);
  fire("pointerup", 2, 280);
  expect(onTurn).not.toHaveBeenCalled();
  expect(onRelease).not.toHaveBeenCalled();
  fire("pointermove", 1, 30);
  expect(onTurn).toHaveBeenCalledTimes(1);
});

test("a drag that lost its pointer does not block the next one", () => {
  const { fire, onTurn } = setup(false);
  fire("pointerdown", 1, 0);
  fire("pointerdown", 2, 250);
  fire("pointermove", 2, 280);
  expect(onTurn).toHaveBeenCalledTimes(1);
});

test("losing focus settles the case only while a spin key is held", () => {
  const { target, onRelease } = setup(true);
  target.dispatchEvent(new Event("blur"));
  expect(onRelease).not.toHaveBeenCalled();
  target.dispatchEvent(new KeyboardEvent("keydown", { key: "a" }));
  target.dispatchEvent(new KeyboardEvent("keydown", { key: "d" }));
  target.dispatchEvent(new Event("blur"));
  target.dispatchEvent(new Event("blur"));
  expect(onRelease).toHaveBeenCalledTimes(1);
  expect(onRelease).toHaveBeenCalledWith(0);
});

test("letter shortcuts follow the key position only on non-Latin layouts", () => {
  const target = document.createElement("div");
  const calls = { onFlip: mock(), onEject: mock(), onRelease: mock() };
  createViewerInput(target, calls as never);
  const fire = (type: string, key: string, code: string) =>
    target.dispatchEvent(
      new KeyboardEvent(type, { key, code, cancelable: true })
    );

  for (const [a, d, f, e] of ["фвау", "αδφε"]) {
    expect(fire("keydown", f, "KeyF")).toBe(false);
    expect(fire("keydown", e, "KeyE")).toBe(false);
    expect(fire("keydown", a, "KeyA")).toBe(false);
    fire("keyup", a, "KeyA");
    expect(fire("keydown", d, "KeyD")).toBe(false);
    fire("keyup", "d", "KeyD");
  }
  expect(calls.onFlip).toHaveBeenCalledTimes(2);
  expect(calls.onEject).toHaveBeenCalledTimes(2);
  expect(calls.onRelease).toHaveBeenCalledTimes(4);

  expect(fire("keydown", "q", "KeyA")).toBe(true);
  expect(fire("keydown", ".", "KeyE")).toBe(true);
  expect(fire("keydown", "é", "KeyE")).toBe(true);
  expect(fire("keydown", "f", "KeyY")).toBe(false);
  expect(calls.onFlip).toHaveBeenCalledTimes(3);
});
