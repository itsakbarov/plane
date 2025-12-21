import { renderHook, act } from "@testing-library/react-hooks";
import { useLocalStorage, getValueFromLocalStorage, setValueIntoLocalStorage } from "../use-local-storage";

describe("useLocalStorage", () => {
  beforeEach(() => {
    // Clear localStorage before each test
    localStorage.clear();
    jest.clearAllMocks();
  });

  describe("getValueFromLocalStorage", () => {
    it("returns defaultValue when window is undefined", () => {
      const originalWindow = global.window;
      // @ts-ignore
      delete global.window;

      const result = getValueFromLocalStorage("test-key", "default");
      expect(result).toBe("default");

      global.window = originalWindow;
    });

    it("returns defaultValue when key does not exist", () => {
      const result = getValueFromLocalStorage("non-existent", "default");
      expect(result).toBe("default");
    });

    it("returns parsed value when key exists", () => {
      localStorage.setItem("test-key", JSON.stringify({ value: "test" }));

      const result = getValueFromLocalStorage("test-key", null);
      expect(result).toEqual({ value: "test" });
    });

    it("returns defaultValue and removes item on parse error", () => {
      localStorage.setItem("bad-json", "not-json{");

      const result = getValueFromLocalStorage("bad-json", "default");
      expect(result).toBe("default");
      expect(localStorage.getItem("bad-json")).toBeNull();
    });
  });

  describe("setValueIntoLocalStorage", () => {
    it("returns false when window is undefined", () => {
      const originalWindow = global.window;
      // @ts-ignore
      delete global.window;

      const result = setValueIntoLocalStorage("test-key", "value");
      expect(result).toBe(false);

      global.window = originalWindow;
    });

    it("successfully stores value and returns true", () => {
      const result = setValueIntoLocalStorage("test-key", { data: "test" });

      expect(result).toBe(true);
      expect(localStorage.getItem("test-key")).toBe(JSON.stringify({ data: "test" }));
    });

    it("returns false on storage error", () => {
      // Mock localStorage.setItem to throw an error
      const originalSetItem = localStorage.setItem;
      localStorage.setItem = jest.fn(() => {
        throw new Error("Storage quota exceeded");
      });

      const result = setValueIntoLocalStorage("test-key", "value");
      expect(result).toBe(false);

      localStorage.setItem = originalSetItem;
    });
  });

  describe("useLocalStorage hook", () => {
    it("initializes with value from localStorage if exists", () => {
      localStorage.setItem("existing-key", JSON.stringify("existing-value"));

      const { result } = renderHook(() => useLocalStorage("existing-key", "default"));

      expect(result.current.storedValue).toBe("existing-value");
    });

    it("initializes with initial value if localStorage is empty", () => {
      const { result } = renderHook(() => useLocalStorage("new-key", "initial"));

      expect(result.current.storedValue).toBe("initial");
    });

    it("updates localStorage when setValue is called", () => {
      const { result } = renderHook(() => useLocalStorage("test-key", "initial"));

      act(() => {
        result.current.setValue("updated");
      });

      expect(result.current.storedValue).toBe("updated");
      expect(localStorage.getItem("test-key")).toBe(JSON.stringify("updated"));
    });

    it("dispatches custom event when value is set", () => {
      const eventListener = jest.fn();
      window.addEventListener("local-storage:test-key", eventListener);

      const { result } = renderHook(() => useLocalStorage("test-key", "initial"));

      act(() => {
        result.current.setValue("updated");
      });

      expect(eventListener).toHaveBeenCalled();

      window.removeEventListener("local-storage:test-key", eventListener);
    });

    it("clears value from localStorage", () => {
      localStorage.setItem("test-key", JSON.stringify("value"));

      const { result } = renderHook(() => useLocalStorage("test-key", "initial"));

      act(() => {
        result.current.clearValue();
      });

      expect(result.current.storedValue).toBeNull();
      expect(localStorage.getItem("test-key")).toBeNull();
    });

    it("dispatches custom event when value is cleared", () => {
      const eventListener = jest.fn();
      window.addEventListener("local-storage:test-key", eventListener);

      const { result } = renderHook(() => useLocalStorage("test-key", "initial"));

      act(() => {
        result.current.clearValue();
      });

      expect(eventListener).toHaveBeenCalled();

      window.removeEventListener("local-storage:test-key", eventListener);
    });

    it("rehydrates when custom event is dispatched", () => {
      const { result } = renderHook(() => useLocalStorage("test-key", "initial"));

      // Update localStorage directly
      localStorage.setItem("test-key", JSON.stringify("external-update"));

      // Dispatch custom event
      act(() => {
        window.dispatchEvent(new Event("local-storage:test-key"));
      });

      expect(result.current.storedValue).toBe("external-update");
    });

    it("handles complex data types", () => {
      const complexData = {
        id: 1,
        name: "Test",
        nested: {
          array: [1, 2, 3],
          date: new Date().toISOString(),
        },
      };

      const { result } = renderHook(() => useLocalStorage("complex-key", {}));

      act(() => {
        result.current.setValue(complexData);
      });

      expect(result.current.storedValue).toEqual(complexData);
      expect(JSON.parse(localStorage.getItem("complex-key") || "{}")).toEqual(complexData);
    });

    it("cleans up event listener on unmount", () => {
      const removeEventListenerSpy = jest.spyOn(window, "removeEventListener");

      const { unmount } = renderHook(() => useLocalStorage("test-key", "initial"));

      unmount();

      expect(removeEventListenerSpy).toHaveBeenCalledWith("local-storage:test-key", expect.any(Function));
    });

    it("maintains separate instances for different keys", () => {
      const { result: result1 } = renderHook(() => useLocalStorage("key1", "value1"));
      const { result: result2 } = renderHook(() => useLocalStorage("key2", "value2"));

      expect(result1.current.storedValue).toBe("value1");
      expect(result2.current.storedValue).toBe("value2");

      act(() => {
        result1.current.setValue("updated1");
      });

      expect(result1.current.storedValue).toBe("updated1");
      expect(result2.current.storedValue).toBe("value2");
    });
  });
});
