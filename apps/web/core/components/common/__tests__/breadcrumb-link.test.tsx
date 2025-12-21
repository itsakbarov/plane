import React from "react";
import { render, screen } from "@/test-utils";
import { BreadcrumbLink } from "../breadcrumb-link";

// Mock the usePlatformOS hook
jest.mock("@/hooks/use-platform-os", () => ({
  usePlatformOS: () => ({
    isMobile: false,
    platform: "web",
  }),
}));

// Mock the Breadcrumbs UI component
jest.mock("@plane/ui", () => ({
  Breadcrumbs: {
    ItemWrapper: ({ children, ...props }: any) => (
      <div data-testid="breadcrumb-item" {...props}>
        {children}
      </div>
    ),
  },
}));

describe("BreadcrumbLink", () => {
  it("renders with label only", () => {
    render(<BreadcrumbLink label="Test Label" />);

    expect(screen.getByText("Test Label")).toBeInTheDocument();
  });

  it("renders with icon only", () => {
    const TestIcon = () => <span data-testid="test-icon">📁</span>;

    render(<BreadcrumbLink icon={<TestIcon />} />);

    expect(screen.getByTestId("test-icon")).toBeInTheDocument();
  });

  it("renders with both label and icon", () => {
    const TestIcon = () => <span data-testid="test-icon">📁</span>;

    render(<BreadcrumbLink label="Test Label" icon={<TestIcon />} />);

    expect(screen.getByText("Test Label")).toBeInTheDocument();
    expect(screen.getByTestId("test-icon")).toBeInTheDocument();
  });

  it("renders as a link when href is provided", () => {
    render(<BreadcrumbLink label="Test Link" href="/test-path" />);

    const link = screen.getByRole("link");
    expect(link).toHaveAttribute("href", "/test-path");
    expect(screen.getByText("Test Link")).toBeInTheDocument();
  });

  it("renders as text when href is not provided", () => {
    render(<BreadcrumbLink label="Test Text" />);

    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.getByText("Test Text")).toBeInTheDocument();
  });

  it("renders nothing when neither label nor icon is provided", () => {
    const { container } = render(<BreadcrumbLink />);

    expect(container.firstChild?.textContent).toBe("");
  });

  it("applies correct props to ItemWrapper", () => {
    render(<BreadcrumbLink label="Test" href="/test" isLast />);

    const itemWrapper = screen.getByTestId("breadcrumb-item");
    expect(itemWrapper).toHaveAttribute("type", "link");
    expect(itemWrapper).toHaveAttribute("isLast", "true");
  });

  it("disables tooltip on mobile", () => {
    // Mock mobile platform
    jest.resetModules();
    jest.doMock("@/hooks/use-platform-os", () => ({
      usePlatformOS: () => ({
        isMobile: true,
        platform: "mobile",
      }),
    }));

    const { BreadcrumbLink } = require("../breadcrumb-link");

    render(<BreadcrumbLink label="Mobile Test" />);

    const itemWrapper = screen.getByTestId("breadcrumb-item");
    expect(itemWrapper).toHaveAttribute("disableTooltip", "true");
  });

  it("respects disableTooltip prop", () => {
    render(<BreadcrumbLink label="Test" disableTooltip />);

    const itemWrapper = screen.getByTestId("breadcrumb-item");
    expect(itemWrapper).toHaveAttribute("disableTooltip", "true");
  });

  it("truncates long labels", () => {
    const longLabel = "This is a very long label that should be truncated to fit within the breadcrumb";

    render(<BreadcrumbLink label={longLabel} />);

    const labelElement = screen.getByText(longLabel);
    expect(labelElement.parentElement).toHaveClass("truncate");
    expect(labelElement.parentElement).toHaveClass("max-w-[150px]");
  });

  it("handles empty href correctly", () => {
    render(<BreadcrumbLink label="Test" href="" />);

    // Empty href should render as text, not link
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    const itemWrapper = screen.getByTestId("breadcrumb-item");
    expect(itemWrapper).toHaveAttribute("type", "text");
  });

  it("memoizes content correctly", () => {
    const { rerender } = render(<BreadcrumbLink label="Test" />);

    const firstRender = screen.getByText("Test");

    // Rerender with same props
    rerender(<BreadcrumbLink label="Test" />);

    const secondRender = screen.getByText("Test");

    // Should be the same element (memoized)
    expect(firstRender).toBe(secondRender);
  });
});
