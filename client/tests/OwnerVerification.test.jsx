import { render, screen, fireEvent } from "@testing-library/react";
import { vi } from "vitest";
import OwnerVerification from "../src/components/OwnerVerification";
import { api } from "../src/api/client";

it("preserves a leading zero and clears the PAN form after submission", async () => {
  vi.spyOn(api, "get").mockResolvedValue({ application: null });
  const post = vi
    .spyOn(api, "post")
    .mockResolvedValue({ application: { decision: "pending" } });
  try {
    render(<OwnerVerification />);
    fireEvent.change(await screen.findByLabelText(/Registered name/), {
      target: { value: "Example" },
    });
    fireEvent.change(screen.getByLabelText(/Business PAN/), {
      target: { value: "012345678" },
    });
    fireEvent.change(screen.getByLabelText(/payment QR/), {
      target: { value: "Example" },
    });
    fireEvent.click(screen.getByText("Request review"));
    expect(await screen.findByText(/Application pending/)).toBeInTheDocument();
    expect(post).toHaveBeenCalledWith("/owner-verification", {
      business: "Example",
      payee: "Example",
      pan: "012345678",
    });
    expect(screen.queryByLabelText(/Business PAN/)).toBeNull();
  } finally {
    vi.restoreAllMocks();
  }
});
