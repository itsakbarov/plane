import React from "react";
import { render, screen } from "@/test-utils";
import { LatestFeatureBlock } from "../latest-feature-block";

// Mock next/image
jest.mock("next/image", () => ({
  __esModule: true,
  default: (props: any) => {
    // eslint-disable-next-line jsx-a11y/alt-text, @next/next/no-img-element
    return <img {...props} />;
  },
}));

// Mock next-themes
jest.mock("next-themes", () => ({
  useTheme: jest.fn(),
}));

// Mock image import
jest.mock("@/public/onboarding/onboarding-pages.webp", () => "test-image.webp");

describe("LatestFeatureBlock", () => {
  const mockUseTheme = require("next-themes").useTheme;

  beforeEach(() => {
    jest.clearAllMocks();
    mockUseTheme.mockReturnValue({ resolvedTheme: "light" });
  });

  it("renders the feature announcement text", () => {
    render(<LatestFeatureBlock />);

    expect(screen.getByText(/Pages gets a facelift!/)).toBeInTheDocument();
    expect(screen.getByText(/Write anything and use Galileo/)).toBeInTheDocument();
  });

  it("renders the learn more link with correct attributes", () => {
    render(<LatestFeatureBlock />);

    const learnMoreLink = screen.getByRole("link", { name: /learn more/i });
    expect(learnMoreLink).toHaveAttribute("href", "https://plane.so/changelog");
    expect(learnMoreLink).toHaveAttribute("target", "_blank");
    expect(learnMoreLink).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("renders the lightbulb icon", () => {
    render(<LatestFeatureBlock />);

    // Lucide icons render as SVG with specific classes
    const icon = screen.getByRole("img", { hidden: true });
    expect(icon).toHaveClass("h-7", "w-7");
  });

  it("renders the feature image with correct alt text", () => {
    render(<LatestFeatureBlock />);

    const image = screen.getByAltText("Plane Work items");
    expect(image).toBeInTheDocument();
    expect(image).toHaveAttribute("src", "test-image.webp");
  });

  describe("theme-based styling", () => {
    it("applies light theme styles", () => {
      mockUseTheme.mockReturnValue({ resolvedTheme: "light" });

      const { container } = render(<LatestFeatureBlock />);

      const imageContainer = container.querySelector(".overflow-hidden");
      expect(imageContainer).toHaveClass("bg-custom-primary-70");

      const image = screen.getByAltText("Plane Work items");
      expect(image).toHaveClass("bg-custom-primary-70");
    });

    it("applies dark theme styles", () => {
      mockUseTheme.mockReturnValue({ resolvedTheme: "dark" });

      const { container } = render(<LatestFeatureBlock />);

      const imageContainer = container.querySelector(".overflow-hidden");
      expect(imageContainer).toHaveClass("bg-custom-background-100");

      const image = screen.getByAltText("Plane Work items");
      expect(image).toHaveClass("bg-custom-background-100");
    });

    it("handles undefined theme gracefully", () => {
      mockUseTheme.mockReturnValue({ resolvedTheme: undefined });

      const { container } = render(<LatestFeatureBlock />);

      // Should still render without crashing
      expect(container).toBeTruthy();
      expect(screen.getByText(/Pages gets a facelift!/)).toBeInTheDocument();
    });
  });

  it("has proper responsive classes", () => {
    const { container } = render(<LatestFeatureBlock />);

    // Check for responsive width classes
    const mainContainer = container.querySelector(".sm\\:w-96");
    expect(mainContainer).toBeInTheDocument();

    const imageContainer = container.querySelector(".sm\\:h-52.sm\\:w-96");
    expect(imageContainer).toBeInTheDocument();
  });

  it("renders with correct layout structure", () => {
    const { container } = render(<LatestFeatureBlock />);

    // Should have two main divs - text block and image block
    const mainDivs = container.querySelectorAll(":scope > div");
    expect(mainDivs).toHaveLength(2);

    // First div contains the announcement
    expect(mainDivs[0]).toHaveClass("border-custom-border-200", "bg-custom-background-100");

    // Second div contains the image
    expect(mainDivs[1]).toHaveClass("border-custom-border-200", "overflow-hidden");
  });
});
