import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

import { Journal } from "@/components/app/journal";

const lines = Array.from({ length: 50 }, (_, i) => `line ${i + 1} of the entry`);
const entry = {
  id: "1",
  title: "hello",
  body: lines.join("\n"),
  entry_date: "2026-12-10",
  photos: [],
  created_at: "",
  updated_at: "",
  user_id: "u1",
};

vi.mock("@/lib/store", () => ({
  useBundle: () => ({ userId: "u1", journal: [entry], photos: {} }),
  useSave: () => ({ mutate: vi.fn(), mutateAsync: vi.fn(), isPending: false }),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { storage: { from: () => ({ remove: vi.fn(), upload: vi.fn(), createSignedUrl: vi.fn() }) } },
}));

describe("Journal list", () => {
  it("shows only the title in the list and the full entry after clicking it", () => {
    render(<Journal />);

    // The list card must not spill the whole entry onto the page.
    expect(screen.queryByText(/line 40 of the entry/)).not.toBeInTheDocument();
    expect(screen.queryByText(/line 50 of the entry/)).not.toBeInTheDocument();

    // The title is the way in.
    const title = screen.getByRole("button", { name: "Open entry hello" });
    expect(title).toHaveTextContent("hello");

    fireEvent.click(title);

    expect(screen.getByText(/line 40 of the entry/)).toBeInTheDocument();
    expect(screen.getByText(/line 50 of the entry/)).toBeInTheDocument();
  });
});
