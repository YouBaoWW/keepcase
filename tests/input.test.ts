import { afterEach, beforeEach, expect, mock, test } from "bun:test";
import { createViewerInput } from "../src/case/input";

function setup() {
  const target = document.body.appendChild(document.createElement("div"));
  target.getBoundingClientRect = () => new DOMRect(0, 0, 400, 400);
  const captured = new Set<number>();
  target.setPointerCapture = (id) => void captured.add(id);
  target.hasPointerCapture = (id) => captured.has(id);
  const callbacks = {
    isBusy: () => false,
    hitTest: mock(() => "case" as const),
    onTurn: mock((_radians: number) => {}),
    onPitch: mock((_radians: number) => {}),
    onRelease: mock((_glide: number) => {}),
    onPress: mock(() => {}),
    onToggle: mock(() => {}),
    onFlip: mock(() => {}),
    onEject: mock(() => {}),
    onDismiss: () => false,
    onPointer: mock((_x: number, _y: number) => {}),
    onHoverChange: mock(() => {}),
    onStep: mock(() => {}),
  };
  const input = createViewerInput(target, callbacks);
  const pointer =
    (pointerId: number, pointerType: string) =>
    (type: string, clientX = 0) => {
      const event = new PointerEvent(`pointer${type}`, {
        pointerId,
        pointerType,
        clientX,
        clientY: 100,
      });
      Object.defineProperty(event, "isTrusted", { value: true });
      target.dispatchEvent(event);
      if (type === "up" || type === "cancel") captured.delete(pointerId);
    };
  return {
    ...callbacks,
    input,
    captured,
    first: pointer(2, "touch"),
    second: pointer(3, "touch"),
    mouse: pointer(1, "mouse"),
    turned: () =>
      callbacks.onTurn.mock.calls.reduce((sum, [by]) => sum + Math.abs(by), 0),
  };
}

let viewer: ReturnType<typeof setup>;

beforeEach(() => {
  viewer = setup();
});

afterEach(() => {
  viewer.input.destroy();
  document.body.replaceChildren();
});

test("a second finger does not change the spin", () => {
  const { first, second, turned } = viewer;
  first("down", 50);
  for (let x = 60; x <= 80; x += 10) first("move", x);
  const alone = turned();
  first("up", 80);
  viewer.onTurn.mockClear();

  first("down", 50);
  second("down", 300);
  for (let x = 60; x <= 80; x += 10) {
    first("move", x);
    second("move", x + 250);
  }
  expect(alone).toBeGreaterThan(0);
  expect(turned()).toBeCloseTo(alone);
});

test.each(["up", "leave", "cancel"])(
  "a second finger's %s does not end the drag",
  (type) => {
    const { first, second, onTurn, onRelease, onPress } = viewer;
    first("down", 50);
    second("down", 300);
    first("move", 70);
    second(type, 300);
    expect(onRelease).not.toHaveBeenCalled();
    onTurn.mockClear();
    first("move", 90);
    expect(onTurn).toHaveBeenCalledTimes(1);
    first("up", 90);
    expect(onRelease).toHaveBeenCalledTimes(1);
    expect(onPress).not.toHaveBeenCalled();
  }
);

test("only the finger that started a tap presses the case", () => {
  const { first, second, onPress } = viewer;
  first("down", 50);
  second("down", 300);
  second("up", 300);
  expect(onPress).not.toHaveBeenCalled();
  first("up", 50);
  expect(onPress).toHaveBeenCalledTimes(1);
});

test("a second finger does not take over when the first one lifts", () => {
  const { first, second, onTurn, onRelease, onPress } = viewer;
  first("down", 50);
  second("down", 300);
  first("move", 70);
  first("up", 70);
  onTurn.mockClear();
  second("move", 330);
  second("up", 330);
  expect(onTurn).not.toHaveBeenCalled();
  expect(onRelease).toHaveBeenCalledTimes(1);
  expect(onPress).not.toHaveBeenCalled();
});

test("a mouse is ignored during a touch drag and hovers again after it", () => {
  const { first, mouse, turned, onPointer, onHoverChange } = viewer;
  first("down", 50);
  first("move", 70);
  const before = turned();
  mouse("move", 300);
  mouse("leave", 300);
  expect(turned()).toBe(before);
  expect(onPointer).not.toHaveBeenCalled();
  expect(onHoverChange).not.toHaveBeenCalled();
  first("up", 70);
  mouse("move", 300);
  expect(onPointer).toHaveBeenLastCalledWith(0.5, -0.5);
  expect(onHoverChange).toHaveBeenLastCalledWith("case");
});

test("a drag that lost its finger does not block the next one", () => {
  const { captured, first, second, onTurn, onRelease } = viewer;
  first("down", 50);
  first("move", 70);
  captured.clear();
  onTurn.mockClear();
  second("down", 300);
  second("move", 320);
  second("up", 320);
  expect(onTurn).toHaveBeenCalledTimes(1);
  expect(onRelease).toHaveBeenCalledTimes(1);
});
