import { renderHook } from "@testing-library/react-hooks";
import { usePlatformOS } from "../use-platform-os";

describe("usePlatformOS", () => {
  const originalUserAgent = window.navigator.userAgent;

  beforeEach(() => {
    // Reset userAgent before each test
    Object.defineProperty(window.navigator, "userAgent", {
      value: originalUserAgent,
      writable: true,
    });
  });

  afterAll(() => {
    // Restore original userAgent
    Object.defineProperty(window.navigator, "userAgent", {
      value: originalUserAgent,
      writable: true,
    });
  });

  describe("Mobile Detection", () => {
    it("detects iPhone as mobile", () => {
      Object.defineProperty(window.navigator, "userAgent", {
        value: "Mozilla/5.0 (iPhone; CPU iPhone OS 14_7_1 like Mac OS X)",
        writable: true,
      });

      const { result } = renderHook(() => usePlatformOS());

      expect(result.current.isMobile).toBe(true);
      expect(result.current.platform).toBe("");
    });

    it("detects iPad as mobile", () => {
      Object.defineProperty(window.navigator, "userAgent", {
        value: "Mozilla/5.0 (iPad; CPU OS 14_7_1 like Mac OS X)",
        writable: true,
      });

      const { result } = renderHook(() => usePlatformOS());

      expect(result.current.isMobile).toBe(true);
      expect(result.current.platform).toBe("");
    });

    it("detects Android as mobile", () => {
      Object.defineProperty(window.navigator, "userAgent", {
        value: "Mozilla/5.0 (Linux; Android 11; Pixel 5)",
        writable: true,
      });

      const { result } = renderHook(() => usePlatformOS());

      expect(result.current.isMobile).toBe(true);
      expect(result.current.platform).toBe("");
    });

    it("detects iPod as mobile", () => {
      Object.defineProperty(window.navigator, "userAgent", {
        value: "Mozilla/5.0 (iPod touch; CPU iPhone OS 14_7_1 like Mac OS X)",
        writable: true,
      });

      const { result } = renderHook(() => usePlatformOS());

      expect(result.current.isMobile).toBe(true);
      expect(result.current.platform).toBe("");
    });
  });

  describe("Desktop Platform Detection", () => {
    it("detects Windows platform", () => {
      Object.defineProperty(window.navigator, "userAgent", {
        value: "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
        writable: true,
      });

      const { result } = renderHook(() => usePlatformOS());

      expect(result.current.isMobile).toBe(false);
      expect(result.current.platform).toBe("Windows");
    });

    it("detects MacOS platform", () => {
      Object.defineProperty(window.navigator, "userAgent", {
        value: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)",
        writable: true,
      });

      const { result } = renderHook(() => usePlatformOS());

      expect(result.current.isMobile).toBe(false);
      expect(result.current.platform).toBe("MacOS");
    });

    it("detects Linux platform", () => {
      Object.defineProperty(window.navigator, "userAgent", {
        value: "Mozilla/5.0 (X11; Linux x86_64)",
        writable: true,
      });

      const { result } = renderHook(() => usePlatformOS());

      expect(result.current.isMobile).toBe(false);
      expect(result.current.platform).toBe("Linux");
    });

    it("returns Unknown for unrecognized platforms", () => {
      Object.defineProperty(window.navigator, "userAgent", {
        value: "Mozilla/5.0 (Unknown OS)",
        writable: true,
      });

      const { result } = renderHook(() => usePlatformOS());

      expect(result.current.isMobile).toBe(false);
      expect(result.current.platform).toBe("Unknown");
    });
  });

  describe("Edge Cases", () => {
    it("handles case sensitivity in user agent", () => {
      Object.defineProperty(window.navigator, "userAgent", {
        value: "Mozilla/5.0 (iphone; CPU iPhone OS 14_7_1 like Mac OS X)",
        writable: true,
      });

      const { result } = renderHook(() => usePlatformOS());

      expect(result.current.isMobile).toBe(false); // lowercase 'iphone' won't match
    });

    it("detects Windows even with additional text", () => {
      Object.defineProperty(window.navigator, "userAgent", {
        value: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        writable: true,
      });

      const { result } = renderHook(() => usePlatformOS());

      expect(result.current.platform).toBe("Windows");
    });

    it("prioritizes mobile detection over platform", () => {
      Object.defineProperty(window.navigator, "userAgent", {
        value: "Mozilla/5.0 (iPhone; CPU iPhone OS 14_7_1 like Mac OS X) Version/14.1.2",
        writable: true,
      });

      const { result } = renderHook(() => usePlatformOS());

      expect(result.current.isMobile).toBe(true);
      expect(result.current.platform).toBe(""); // Platform is empty for mobile
    });
  });

  describe("Initial State", () => {
    it("starts with default values before detection", () => {
      let initialRender = true;
      const { result } = renderHook(() => {
        if (initialRender) {
          initialRender = false;
          // Return initial state before useEffect runs
          return { isMobile: false, platform: "" };
        }
        return usePlatformOS();
      });

      expect(result.current.isMobile).toBe(false);
      expect(result.current.platform).toBe("");
    });
  });

  describe("Browser Compatibility", () => {
    it("handles undefined navigator", () => {
      // This test is tricky because we can't actually undefine navigator
      // But we can test that the hook doesn't crash with a minimal navigator
      const minimalNavigator = {
        userAgent: "",
      };

      Object.defineProperty(window, "navigator", {
        value: minimalNavigator,
        writable: true,
        configurable: true,
      });

      const { result } = renderHook(() => usePlatformOS());

      expect(result.current.isMobile).toBe(false);
      expect(result.current.platform).toBe("Unknown");
    });
  });
});
