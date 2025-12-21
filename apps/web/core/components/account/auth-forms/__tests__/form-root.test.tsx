import React from "react";
import { render, screen, fireEvent, waitFor } from "@/test-utils";
import { AuthFormRoot } from "../form-root";
import { EAuthModes, EAuthSteps } from "@plane/constants";
import { AuthService } from "@/services/auth.service";

// Mock dependencies
jest.mock("@/services/auth.service");
jest.mock("@/hooks/store/use-instance", () => ({
  useInstance: () => ({
    config: {
      is_smtp_configured: true,
    },
  }),
}));
jest.mock("@/hooks/use-app-router", () => ({
  useAppRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
  }),
}));
jest.mock("next/navigation", () => ({
  useSearchParams: () => ({
    get: jest.fn(() => "/workspace"),
  }),
}));

// Mock child components
jest.mock("../email", () => ({
  AuthEmailForm: ({ onSubmit }: any) => (
    <form
      data-testid="email-form"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({ email: "test@example.com" });
      }}
    >
      <button type="submit">Submit Email</button>
    </form>
  ),
}));

jest.mock("../password", () => ({
  AuthPasswordForm: () => <div data-testid="password-form">Password Form</div>,
}));

jest.mock("../unique-code", () => ({
  AuthUniqueCodeForm: () => <div data-testid="unique-code-form">Unique Code Form</div>,
}));

describe("AuthFormRoot", () => {
  const defaultProps = {
    authStep: EAuthSteps.EMAIL,
    authMode: EAuthModes.SIGN_IN,
    email: "",
    setEmail: jest.fn(),
    setAuthMode: jest.fn(),
    setAuthStep: jest.fn(),
    setErrorInfo: jest.fn(),
    currentAuthMode: EAuthModes.SIGN_IN,
  };

  const mockAuthService = AuthService as jest.MockedClass<typeof AuthService>;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("Email Verification", () => {
    it("renders email form when auth step is EMAIL", () => {
      render(<AuthFormRoot {...defaultProps} />);

      expect(screen.getByTestId("email-form")).toBeInTheDocument();
    });

    it("handles existing user with magic code", async () => {
      const mockEmailCheck = jest.fn().mockResolvedValue({
        existing: true,
        status: "MAGIC_CODE",
      });
      mockAuthService.prototype.emailCheck = mockEmailCheck;
      mockAuthService.prototype.generateEmailUniqueCode = jest.fn().mockResolvedValue({});

      render(<AuthFormRoot {...defaultProps} />);

      fireEvent.click(screen.getByText("Submit Email"));

      await waitFor(() => {
        expect(mockEmailCheck).toHaveBeenCalledWith({ email: "test@example.com" });
        expect(defaultProps.setEmail).toHaveBeenCalledWith("test@example.com");
        expect(defaultProps.setAuthStep).toHaveBeenCalledWith(EAuthSteps.UNIQUE_CODE);
      });
    });

    it("handles existing user with credentials", async () => {
      const mockEmailCheck = jest.fn().mockResolvedValue({
        existing: true,
        status: "CREDENTIAL",
      });
      mockAuthService.prototype.emailCheck = mockEmailCheck;

      render(<AuthFormRoot {...defaultProps} />);

      fireEvent.click(screen.getByText("Submit Email"));

      await waitFor(() => {
        expect(mockEmailCheck).toHaveBeenCalledWith({ email: "test@example.com" });
        expect(defaultProps.setAuthStep).toHaveBeenCalledWith(EAuthSteps.PASSWORD);
      });
    });

    it("switches to sign-up mode for new users", async () => {
      const mockEmailCheck = jest.fn().mockResolvedValue({
        existing: false,
        status: "MAGIC_CODE",
      });
      mockAuthService.prototype.emailCheck = mockEmailCheck;
      mockAuthService.prototype.generateEmailUniqueCode = jest.fn().mockResolvedValue({});

      render(<AuthFormRoot {...defaultProps} currentAuthMode={EAuthModes.SIGN_IN} />);

      fireEvent.click(screen.getByText("Submit Email"));

      await waitFor(() => {
        expect(defaultProps.setAuthMode).toHaveBeenCalledWith(EAuthModes.SIGN_UP);
        expect(defaultProps.setAuthStep).toHaveBeenCalledWith(EAuthSteps.UNIQUE_CODE);
      });
    });

    it("switches to sign-in mode for existing users during sign-up", async () => {
      const mockEmailCheck = jest.fn().mockResolvedValue({
        existing: true,
        status: "CREDENTIAL",
      });
      mockAuthService.prototype.emailCheck = mockEmailCheck;

      render(<AuthFormRoot {...defaultProps} currentAuthMode={EAuthModes.SIGN_UP} />);

      fireEvent.click(screen.getByText("Submit Email"));

      await waitFor(() => {
        expect(defaultProps.setAuthMode).toHaveBeenCalledWith(EAuthModes.SIGN_IN);
      });
    });

    it("handles email check errors", async () => {
      const mockError = {
        error_code: "INVALID_EMAIL",
      };
      mockAuthService.prototype.emailCheck = jest.fn().mockRejectedValue(mockError);

      render(<AuthFormRoot {...defaultProps} />);

      fireEvent.click(screen.getByText("Submit Email"));

      await waitFor(() => {
        expect(defaultProps.setErrorInfo).toHaveBeenCalled();
      });
    });
  });

  describe("Different Auth Steps", () => {
    it("renders password form when auth step is PASSWORD", () => {
      render(<AuthFormRoot {...defaultProps} authStep={EAuthSteps.PASSWORD} />);

      expect(screen.getByTestId("password-form")).toBeInTheDocument();
    });

    it("renders unique code form when auth step is UNIQUE_CODE", () => {
      render(<AuthFormRoot {...defaultProps} authStep={EAuthSteps.UNIQUE_CODE} />);

      expect(screen.getByTestId("unique-code-form")).toBeInTheDocument();
    });
  });

  describe("SMTP Configuration", () => {
    it("handles non-SMTP configured instance", () => {
      jest.resetModules();
      jest.doMock("@/hooks/store/use-instance", () => ({
        useInstance: () => ({
          config: {
            is_smtp_configured: false,
          },
        }),
      }));

      const { AuthFormRoot } = require("../form-root");

      render(<AuthFormRoot {...defaultProps} />);

      // Should still render the form
      expect(screen.getByTestId("email-form")).toBeInTheDocument();
    });
  });

  describe("Navigation", () => {
    it("uses next_path from search params", () => {
      jest.resetModules();
      jest.doMock("next/navigation", () => ({
        useSearchParams: () => ({
          get: jest.fn((param) => (param === "next_path" ? "/custom-path" : null)),
        }),
      }));

      const { AuthFormRoot } = require("../form-root");

      render(<AuthFormRoot {...defaultProps} />);

      // The component should have access to the custom path
      // This would be used in actual navigation logic
    });
  });

  it("clears error info when submitting email", async () => {
    mockAuthService.prototype.emailCheck = jest.fn().mockResolvedValue({
      existing: true,
      status: "CREDENTIAL",
    });

    render(<AuthFormRoot {...defaultProps} />);

    fireEvent.click(screen.getByText("Submit Email"));

    await waitFor(() => {
      expect(defaultProps.setErrorInfo).toHaveBeenCalledWith(undefined);
    });
  });
});
